import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  BASES,
  MIX_INS,
  SIGNATURE_RECIPES,
  evaluateCup,
} from './src/data/ingredients.ts';
import { BaseId, MixInId, Temperature } from './src/types/game.ts';
import {
  ClientMessage,
  MpCustomer,
  MpFloatingEvent,
  MpPlayer,
  MpTicket,
  RoomPhase,
  RoomSnapshot,
  RoundDuration,
  ServerMessage,
} from './src/types/multiplayer.ts';
import { CustomerAppearance, Vec2 } from './src/types/sim.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const TICK_MS = 100; // 10 Hz authoritative server tick
const MAX_PLAYERS_PER_ROOM = 6;
const MAX_CLAIMED_PER_PLAYER = 2;
const RUSH_SURGE_SEC = 15;
const BREW_DURATION_SEC = 1.25;

const ALLOWED_APRONS = new Set([
  '#487355',
  '#C47724',
  '#566F82',
  '#A15E52',
  '#8A6A7C',
  '#6E5546',
]);

const VALID_BASES = new Set(BASES.map((b) => b.id));
const VALID_MIXINS = new Set(MIX_INS.map((m) => m.id));
const VALID_DURATIONS = new Set<RoundDuration>([60, 90, 120]);

const DOOR_POS: Vec2 = { x: 84, y: 92 };
const REGISTER_POS: Vec2 = { x: 64, y: 22 };
const ESPRESSO_POS: Vec2 = { x: 30, y: 22 };
const PICKUP_POS: Vec2 = { x: 16, y: 22 };

const QUEUE_SLOTS: Vec2[] = [
  { x: 64, y: 40 },
  { x: 64, y: 52 },
  { x: 64, y: 64 },
  { x: 64, y: 76 },
];

const TABLE_SLOTS = [
  { id: 1, x: 19, y: 48, seatX: 19, seatY: 56.5 },
  { id: 2, x: 42, y: 48, seatX: 42, seatY: 56.5 },
  { id: 3, x: 19, y: 73, seatX: 19, seatY: 81.5 },
  { id: 4, x: 42, y: 73, seatX: 42, seatY: 81.5 },
  { id: 5, x: 84, y: 46, seatX: 84, seatY: 54.5 },
  { id: 6, x: 84, y: 68, seatX: 84, seatY: 76.5 },
];

const CUSTOMER_POOL: CustomerAppearance[] = [
  { name: 'Maya', shirtColor: '#6C8C57', hairColor: '#2E2019', skinColor: '#D8A47F', hairStyle: 'bun' },
  { name: 'Theo', shirtColor: '#8B6546', hairColor: '#CFCAC3', skinColor: '#E5BFA1', hairStyle: 'short' },
  { name: 'Nadia', shirtColor: '#566F82', hairColor: '#241812', skinColor: '#8B5B3E', hairStyle: 'bob' },
  { name: 'Kenji', shirtColor: '#5C7691', hairColor: '#231F20', skinColor: '#E2B48D', hairStyle: 'short' },
  { name: 'Claire', shirtColor: '#C48A2F', hairColor: '#8E3E22', skinColor: '#ECC7AD', hairStyle: 'bob' },
  { name: 'Sora', shirtColor: '#A15E52', hairColor: '#2B201A', skinColor: '#E4B894', hairStyle: 'curly' },
  { name: 'Omar', shirtColor: '#487355', hairColor: '#1E1815', skinColor: '#B57F56', hairStyle: 'short' },
  { name: 'Elena', shirtColor: '#8A6A7C', hairColor: '#5A3825', skinColor: '#E6BDA0', hairStyle: 'bun' },
  { name: 'Lucas', shirtColor: '#6E6254', hairColor: '#7A5434', skinColor: '#E2BA98', hairStyle: 'curly' },
  { name: 'Hana', shirtColor: '#B57C47', hairColor: '#2B1F1B', skinColor: '#E8C2A2', hairStyle: 'bob' },
];

interface RoomState {
  code: string;
  phase: RoomPhase;
  roundDuration: RoundDuration;
  timeRemainingSec: number;
  countdownSec: number;
  rushAnnounced: boolean;
  showRecipeGuides: boolean;
  hostId: string;
  players: Map<string, MpPlayer>;
  sockets: Map<string, WebSocket>;
  customers: MpCustomer[];
  tickets: MpTicket[];
  events: MpFloatingEvent[];
  spawnTimer: number;
  lastCustIdx: number;
  nextIdNum: number;
  emptySinceMs: number | null;
  disconnectedAt: Map<string, number>;
}

const rooms = new Map<string, RoomState>();

function makeCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 40; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `C${Math.floor(100 + Math.random() * 899)}`;
}

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Barista';
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 16);
  return cleaned || 'Barista';
}

function sanitizeApron(raw: unknown, fallbackIdx: number): string {
  if (typeof raw === 'string' && ALLOWED_APRONS.has(raw)) return raw;
  const list = [...ALLOWED_APRONS];
  return list[fallbackIdx % list.length];
}

function moveToward(pos: Vec2, target: Vec2, speed: number, dt: number): Vec2 {
  const dx = target.x - pos.x;
  const dy = target.y - pos.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= 0.4) return { x: target.x, y: target.y };
  const step = Math.min(dist, speed * dt);
  return {
    x: pos.x + (dx / dist) * step,
    y: pos.y + (dy / dist) * step,
  };
}

function sameMixIns(a: MixInId[], b: MixInId[]): boolean {
  if (a.length !== b.length) return false;
  return [...a].sort().join(',') === [...b].sort().join(',');
}

function roomSnapshot(room: RoomState): RoomSnapshot {
  return {
    code: room.code,
    phase: room.phase,
    roundDuration: room.roundDuration,
    timeRemainingSec: Math.max(0, room.timeRemainingSec),
    countdownSec: Math.max(0, room.countdownSec),
    isRushSurge: room.phase === 'PLAYING' && room.timeRemainingSec <= RUSH_SURGE_SEC,
    players: [...room.players.values()].map((p) => ({
      ...p,
      pos: { ...p.pos },
      target: { ...p.target },
    })),
    customers: room.customers.map((c) => ({
      ...c,
      pos: { ...c.pos },
      target: { ...c.target },
    })),
    tickets: room.tickets
      .filter((t) => t.status !== 'SERVED')
      .map((t) => ({ ...t, mixIns: [...t.mixIns] })),
    events: room.events.map((e) => ({ ...e, ageMs: Math.max(0, Date.now() - e.createdAt) })),
    hostId: room.hostId,
    showRecipeGuides: room.showRecipeGuides,
    serverTime: Date.now(),
  };
}

function send(ws: WebSocket | undefined, msg: ServerMessage): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify(msg));
}

function broadcast(room: RoomState, msg: ServerMessage): void {
  const payload = JSON.stringify(msg);
  for (const ws of room.sockets.values()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

function broadcastState(room: RoomState): void {
  broadcast(room, { type: 'room:state', snapshot: roomSnapshot(room) });
}

function pushEvent(
  room: RoomState,
  x: number,
  y: number,
  text: string,
  tone: MpFloatingEvent['tone']
): void {
  room.events.push({
    id: `ev_${room.nextIdNum++}`,
    x,
    y,
    text,
    tone,
    createdAt: Date.now(),
  });
}

function reassignQueue(room: RoomState): void {
  const line = room.customers.filter(
    (c) => c.state === 'ENTERING' || c.state === 'WAITING_ORDER'
  );
  line.forEach((c, idx) => {
    c.queueIndex = idx;
    c.target = { ...QUEUE_SLOTS[Math.min(idx, QUEUE_SLOTS.length - 1)] };
  });
}

function spawnCustomer(room: RoomState): void {
  const queuing = room.customers.filter(
    (c) => c.state === 'ENTERING' || c.state === 'WAITING_ORDER'
  );
  if (queuing.length >= QUEUE_SLOTS.length) return;

  room.lastCustIdx =
    (room.lastCustIdx + 1 + Math.floor(Math.random() * 2)) %
    CUSTOMER_POOL.length;
  const appearance = CUSTOMER_POOL[room.lastCustIdx];
  const slot = QUEUE_SLOTS[queuing.length];
  const maxPatience = 100;

  room.customers.push({
    id: `c_${room.nextIdNum++}`,
    appearance,
    state: 'ENTERING',
    pos: { ...DOOR_POS },
    target: { ...slot },
    queueIndex: queuing.length,
    tableId: null,
    patience: maxPatience,
    maxPatience,
    facing: 'left',
    holdingDrinkColor: null,
    moodIcon: 'none',
    ticketId: null,
  });

  broadcast(room, { type: 'sfx', cue: 'door' });
}

function homePosForIndex(idx: number): Vec2 {
  const xs = [54, 42, 34, 48, 22, 60];
  return { x: xs[idx % xs.length], y: 22 };
}

function resetMatchState(room: RoomState): void {
  room.customers = [];
  room.tickets = [];
  room.events = [];
  room.rushAnnounced = false;
  room.timeRemainingSec = room.roundDuration;
  room.countdownSec = 3.0;
  room.spawnTimer = 0.6;
  room.phase = 'COUNTDOWN';

  let idx = 0;
  for (const player of room.players.values()) {
    const home = homePosForIndex(idx++);
    player.score = 0;
    player.cupsServed = 0;
    player.perfectCups = 0;
    player.streak = 0;
    player.bestStreak = 0;
    player.pos = { ...home };
    player.target = { ...home };
    player.carryingColor = null;
    player.status = 'IDLE';
    player.brewingTicketId = null;
    player.brewElapsed = 0;
    player.brewDuration = BREW_DURATION_SEC;
    player.lastServeMs = null;
  }
}

function evaluateBrew(
  ticket: MpTicket,
  base: BaseId,
  mixIns: MixInId[],
  temperature: Temperature
): 'exact' | 'close' | 'miss' {
  if (
    base === ticket.base &&
    temperature === ticket.temperature &&
    sameMixIns(mixIns, ticket.mixIns)
  ) {
    return 'exact';
  }
  const sameBase = base === ticket.base;
  const sharedMix = mixIns.some((m) => ticket.mixIns.includes(m));
  if ((sameBase && temperature === ticket.temperature && sharedMix) || (sameBase && sameMixIns(mixIns, ticket.mixIns))) {
    return 'close';
  }
  return 'miss';
}

function stepRoom(room: RoomState, dt: number): void {
  const now = Date.now();
  // Expire old floating events
  room.events = room.events.filter((e) => now - e.createdAt < 1500);

  if (room.phase === 'COUNTDOWN') {
    const prevInt = Math.ceil(room.countdownSec);
    room.countdownSec -= dt;
    const nextInt = Math.ceil(room.countdownSec);
    if (nextInt !== prevInt && nextInt >= 1) {
      broadcast(room, { type: 'sfx', cue: 'tick' });
    }
    if (room.countdownSec <= 0) {
      room.phase = 'PLAYING';
      room.countdownSec = 0;
      spawnCustomer(room);
      if (room.players.size >= 2) {
        spawnCustomer(room);
      }
      broadcast(room, { type: 'toast', message: 'Rush started! Claim guests to race!', tone: 'gold' });
      broadcast(room, { type: 'sfx', cue: 'door' });
    }
    return;
  }

  if (room.phase !== 'PLAYING') return;

  room.timeRemainingSec -= dt;

  // Trigger final 15s Golden Rush Surge
  if (!room.rushAnnounced && room.timeRemainingSec <= RUSH_SURGE_SEC) {
    room.rushAnnounced = true;
    broadcast(room, { type: 'sfx', cue: 'rush' });
    broadcast(room, {
      type: 'toast',
      message: 'Final 15s! Golden Rush — 2x Points!',
      tone: 'gold',
    });
  }

  // Spawn customers scaled by player count & rush surge
  room.spawnTimer -= dt;
  if (room.spawnTimer <= 0 && room.timeRemainingSec > 2) {
    spawnCustomer(room);
    const activeCount = Math.max(1, [...room.players.values()].filter((p) => p.connected).length);
    const surgeFactor = room.timeRemainingSec <= RUSH_SURGE_SEC ? 0.65 : 1;
    const baseGap = Math.max(2.6, 6.2 - (activeCount - 1) * 0.9);
    room.spawnTimer = baseGap * surgeFactor + Math.random() * 1.1;
  }

  // Update player baristas
  for (const player of room.players.values()) {
    const dx = player.target.x - player.pos.x;
    if (Math.abs(dx) > 0.5) player.facing = dx >= 0 ? 'right' : 'left';
    player.pos = moveToward(player.pos, player.target, 38, dt);

    if (player.status === 'BREWING' && player.brewingTicketId) {
      player.brewElapsed += dt;
      if (player.brewElapsed >= player.brewDuration) {
        const ticket = room.tickets.find((t) => t.id === player.brewingTicketId);
        if (ticket && ticket.status === 'BREWING') {
          ticket.status = 'READY';
          player.status = 'READY';
          player.carryingColor = ticket.brewedCupColor;
          player.target = { ...PICKUP_POS };
          const ws = room.sockets.get(player.id);
          send(ws, { type: 'sfx', cue: 'claim' });
        } else {
          player.status = 'IDLE';
          player.brewingTicketId = null;
        }
      }
    }
  }

  // Update customers
  let queueChanged = false;
  for (const c of room.customers) {
    const dx = c.target.x - c.pos.x;
    if (Math.abs(dx) > 0.5) c.facing = dx >= 0 ? 'right' : 'left';

    if (c.state === 'ENTERING' || c.state === 'WALKING_TO_SEAT' || c.state === 'LEAVING') {
      c.pos = moveToward(c.pos, c.target, 28, dt);
      const arrived = Math.hypot(c.target.x - c.pos.x, c.target.y - c.pos.y) < 0.8;
      if (arrived) {
        if (c.state === 'ENTERING' && c.queueIndex === 0) {
          c.state = 'WAITING_ORDER';
          c.moodIcon = 'order';
        } else if (c.state === 'WALKING_TO_SEAT') {
          c.state = 'WAITING_DRINK';
          c.moodIcon = 'waiting';
        }
      }
    } else if (c.state === 'WAITING_ORDER' || c.state === 'WAITING_DRINK') {
      // Slightly faster competitive patience decay
      c.patience -= dt * (c.state === 'WAITING_ORDER' ? 2.6 : 2.3);
      if (c.patience <= 0) {
        if (c.ticketId) {
          const t = room.tickets.find((tk) => tk.id === c.ticketId);
          if (t && t.status !== 'SERVED') {
            t.status = 'SERVED';
            if (t.claimedByPlayerId) {
              const p = room.players.get(t.claimedByPlayerId);
              if (p) {
                p.streak = 0;
                if (p.brewingTicketId === t.id) {
                  p.status = 'IDLE';
                  p.brewingTicketId = null;
                  p.carryingColor = null;
                }
              }
            }
          }
        }
        c.state = 'LEAVING';
        c.moodIcon = 'meh';
        c.tableId = null;
        c.target = { ...DOOR_POS };
        pushEvent(room, c.pos.x, c.pos.y - 5, 'Left!', 'muted');
        queueChanged = true;
      }
    } else if (c.state === 'DRINKING') {
      // Finish walking to table seat smoothly while holding and sipping their cup
      if (Math.hypot(c.target.x - c.pos.x, c.target.y - c.pos.y) > 0.8) {
        c.pos = moveToward(c.pos, c.target, 26, dt);
      }
      // Use patience as brief sip timer (repurposed to keep payload slim)
      c.patience -= dt * 20;
      if (c.patience <= 0) {
        c.state = 'LEAVING';
        c.moodIcon = 'bye';
        c.tableId = null;
        c.holdingDrinkColor = null;
        c.target = { ...DOOR_POS };
      }
    }
  }

  room.customers = room.customers.filter(
    (c) => !(c.state === 'LEAVING' && Math.hypot(DOOR_POS.x - c.pos.x, DOOR_POS.y - c.pos.y) < 1.2)
  );
  room.tickets = room.tickets.filter((t) => t.status !== 'SERVED');
  if (queueChanged) reassignQueue(room);

  // Check end of timed match
  if (room.timeRemainingSec <= 0) {
    room.timeRemainingSec = 0;
    room.phase = 'RESULTS';
    for (const p of room.players.values()) {
      p.status = 'IDLE';
      p.brewingTicketId = null;
      p.carryingColor = null;
    }
    broadcast(room, { type: 'sfx', cue: 'finish' });
  }
}

function detachSocket(ws: WebSocket, roomCode: string | null, playerId: string | null, permanent: boolean): void {
  if (!roomCode || !playerId) return;
  const room = rooms.get(roomCode);
  if (!room) return;
  const currentWs = room.sockets.get(playerId);
  if (currentWs && currentWs !== ws) return;

  room.sockets.delete(playerId);
  const player = room.players.get(playerId);
  if (player) {
    player.connected = false;
    if (!permanent) {
      room.disconnectedAt.set(playerId, Date.now());
    }
  }

  if (permanent) {
    room.disconnectedAt.delete(playerId);
    // Release any tickets claimed by this departing player
    for (const t of room.tickets) {
      if (t.claimedByPlayerId === playerId && t.status !== 'SERVED') {
        t.status = 'SERVED';
        const c = room.customers.find((cust) => cust.id === t.customerId);
        if (c) {
          c.state = 'LEAVING';
          c.tableId = null;
          c.target = { ...DOOR_POS };
        }
      }
    }
    room.players.delete(playerId);
  }

  // Reassign host if needed
  const connectedPlayers = [...room.players.values()].filter((p) => p.connected);
  if (connectedPlayers.length === 0) {
    if (permanent) {
      rooms.delete(roomCode);
      return;
    }
    room.emptySinceMs = Date.now();
  } else {
    room.emptySinceMs = null;
    if (!room.players.get(room.hostId)?.connected) {
      const nextHost = connectedPlayers[0];
      for (const p of room.players.values()) p.isHost = p.id === nextHost.id;
      room.hostId = nextHost.id;
    }
  }

  broadcastState(room);
}

// Authoritative global room tick loop
setInterval(() => {
  const dt = TICK_MS / 1000;
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (room.emptySinceMs && now - room.emptySinceMs > 5 * 60 * 1000) {
      rooms.delete(code);
      continue;
    }
    // Remove players who closed their tab in the lobby after a 12s reconnect grace period
    if (room.phase === 'LOBBY') {
      let pruned = false;
      for (const [pid, disconnectedMs] of room.disconnectedAt.entries()) {
        if (now - disconnectedMs > 12000) {
          room.disconnectedAt.delete(pid);
          room.players.delete(pid);
          pruned = true;
        }
      }
      if (pruned) {
        const connected = [...room.players.values()].filter((p) => p.connected);
        if (connected.length > 0 && !room.players.get(room.hostId)?.connected) {
          const nextHost = connected[0];
          for (const p of room.players.values()) p.isHost = p.id === nextHost.id;
          room.hostId = nextHost.id;
        }
        broadcastState(room);
      }
    }
    if (room.sockets.size > 0) {
      stepRoom(room, dt);
      broadcastState(room);
    }
  }
}, TICK_MS);

export async function createHttpServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  app.get('/api/rooms', (_req, res) => {
    res.set('Access-Control-Allow-Origin', '*'); // read by the GitHub Pages copy of the client
    const openRooms = [...rooms.values()]
      .filter((r) => r.phase === 'LOBBY' && r.players.size < MAX_PLAYERS_PER_ROOM)
      .map((r) => ({
        code: r.code,
        playerCount: [...r.players.values()].filter((p) => p.connected).length,
        roundDuration: r.roundDuration,
      }));
    res.json({ rooms: openRooms });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: process.env.VERCEL ? '/api/ws' : '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    let activeRoomCode: string | null = null;
    let activePlayerId: string | null = null;

    ws.on('message', (raw) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientMessage;
      } catch {
        return;
      }

      if (msg.type === 'room:create') {
        if (activeRoomCode) detachSocket(ws, activeRoomCode, activePlayerId, true);
        const code = makeCode();
        const playerId = `p_${Math.random().toString(36).slice(2, 9)}`;
        const duration: RoundDuration = VALID_DURATIONS.has(msg.roundDuration)
          ? msg.roundDuration
          : 90;
        const player: MpPlayer = {
          id: playerId,
          name: sanitizeName(msg.name),
          apronColor: sanitizeApron(msg.apronColor, 0),
          hairColor: '#2E2019',
          skinColor: '#DFAC86',
          isHost: true,
          connected: true,
          score: 0,
          cupsServed: 0,
          perfectCups: 0,
          streak: 0,
          bestStreak: 0,
          pos: homePosForIndex(0),
          target: homePosForIndex(0),
          facing: 'right',
          carryingColor: null,
          status: 'IDLE',
          brewingTicketId: null,
          brewElapsed: 0,
          brewDuration: BREW_DURATION_SEC,
          lastServeMs: null,
        };

        const room: RoomState = {
          code,
          phase: 'LOBBY',
          roundDuration: duration,
          timeRemainingSec: duration,
          countdownSec: 3,
          rushAnnounced: false,
          showRecipeGuides: Boolean(msg.showRecipeGuides),
          hostId: playerId,
          players: new Map([[playerId, player]]),
          sockets: new Map([[playerId, ws]]),
          customers: [],
          tickets: [],
          events: [],
          spawnTimer: 1,
          lastCustIdx: -1,
          nextIdNum: 1,
          emptySinceMs: null,
          disconnectedAt: new Map(),
        };

        rooms.set(code, room);
        activeRoomCode = code;
        activePlayerId = playerId;

        send(ws, {
          type: 'room:joined',
          code,
          playerId,
          snapshot: roomSnapshot(room),
        });
        return;
      }

      if (msg.type === 'room:join') {
        const code = String(msg.code ?? '').trim().toUpperCase().slice(0, 4);
        const room = rooms.get(code);
        if (!room) {
          send(ws, { type: 'room:error', message: `Room ${code || '????'} not found.` });
          return;
        }

        // Support seamless reconnect by existing playerId
        if (msg.playerId && room.players.has(msg.playerId)) {
          const existing = room.players.get(msg.playerId)!;
          existing.connected = true;
          existing.name = sanitizeName(msg.name || existing.name);
          room.disconnectedAt.delete(existing.id);
          room.sockets.set(existing.id, ws);
          room.emptySinceMs = null;
          activeRoomCode = code;
          activePlayerId = existing.id;
          send(ws, {
            type: 'room:joined',
            code,
            playerId: existing.id,
            snapshot: roomSnapshot(room),
          });
          broadcastState(room);
          return;
        }

        if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
          send(ws, { type: 'room:error', message: 'This café room is full (6/6).' });
          return;
        }

        const playerId = `p_${Math.random().toString(36).slice(2, 9)}`;
        const home = homePosForIndex(room.players.size);
        const skins = ['#DFAC86', '#C9966E', '#E8C2A2', '#A87450', '#ECC7AD'];
        const hairs = ['#2E2019', '#4F3424', '#8E3E22', '#231F20', '#7A5434'];
        const pIdx = room.players.size;

        const player: MpPlayer = {
          id: playerId,
          name: sanitizeName(msg.name),
          apronColor: sanitizeApron(msg.apronColor, pIdx),
          hairColor: hairs[pIdx % hairs.length],
          skinColor: skins[pIdx % skins.length],
          isHost: false,
          connected: true,
          score: 0,
          cupsServed: 0,
          perfectCups: 0,
          streak: 0,
          bestStreak: 0,
          pos: { ...home },
          target: { ...home },
          facing: 'right',
          carryingColor: null,
          status: 'IDLE',
          brewingTicketId: null,
          brewElapsed: 0,
          brewDuration: BREW_DURATION_SEC,
          lastServeMs: null,
        };

        room.players.set(playerId, player);
        room.sockets.set(playerId, ws);
        room.emptySinceMs = null;
        activeRoomCode = code;
        activePlayerId = playerId;

        send(ws, {
          type: 'room:joined',
          code,
          playerId,
          snapshot: roomSnapshot(room),
        });
        broadcast(room, {
          type: 'toast',
          message: `${player.name} joined the counter!`,
          tone: 'sage',
        });
        broadcastState(room);
        return;
      }

      if (!activeRoomCode || !activePlayerId) return;
      const room = rooms.get(activeRoomCode);
      const player = room?.players.get(activePlayerId);
      if (!room || !player) return;

      if (msg.type === 'room:leave') {
        detachSocket(ws, activeRoomCode, activePlayerId, true);
        activeRoomCode = null;
        activePlayerId = null;
        return;
      }

      if (msg.type === 'room:config' && player.isHost && room.phase === 'LOBBY') {
        if (VALID_DURATIONS.has(msg.roundDuration)) {
          room.roundDuration = msg.roundDuration;
          room.timeRemainingSec = msg.roundDuration;
        }
        room.showRecipeGuides = Boolean(msg.showRecipeGuides);
        broadcastState(room);
        return;
      }

      if (msg.type === 'room:start' && player.isHost && room.phase === 'LOBBY') {
        // Drop any offline lobby ghosts before starting
        for (const [pid] of room.disconnectedAt.entries()) {
          room.disconnectedAt.delete(pid);
          room.players.delete(pid);
        }
        resetMatchState(room);
        broadcastState(room);
        return;
      }

      if (msg.type === 'room:rematch' && room.phase === 'RESULTS') {
        resetMatchState(room);
        broadcast(room, { type: 'toast', message: 'Rematch starting!', tone: 'gold' });
        broadcastState(room);
        return;
      }

      if (room.phase !== 'PLAYING') return;

      if (msg.type === 'order:claim') {
        const myActiveCount = room.tickets.filter(
          (t) =>
            t.claimedByPlayerId === player.id &&
            t.status !== 'SERVED'
        ).length;
        if (myActiveCount >= MAX_CLAIMED_PER_PLAYER) {
          send(ws, {
            type: 'toast',
            message: 'Serve one of your 2 orders first!',
            tone: 'muted',
          });
          return;
        }

        // Find specific waiting guest OR any guest waiting to order
        const customer = msg.customerId
          ? room.customers.find(
              (c) =>
                c.id === msg.customerId &&
                (c.state === 'WAITING_ORDER' || (c.state === 'ENTERING' && c.queueIndex === 0))
            )
          : room.customers.find((c) => c.state === 'WAITING_ORDER');

        if (!customer) return;

        const recipe =
          SIGNATURE_RECIPES[Math.floor(Math.random() * SIGNATURE_RECIPES.length)];
        const ticket: MpTicket = {
          id: `t_${room.nextIdNum++}`,
          customerId: customer.id,
          customerName: customer.appearance.name,
          recipeId: recipe.id,
          recipeName: recipe.name,
          base: recipe.base,
          mixIns: [...recipe.mixIns],
          temperature: recipe.temperature,
          basePoints: 100,
          claimedByPlayerId: player.id,
          claimedByName: player.name,
          claimedByColor: player.apronColor,
          createdAtMs: Date.now(),
          status: 'CLAIMED',
          brewCorrectness: null,
          brewedCupColor: null,
          brewedDrinkName: null,
        };

        room.tickets.push(ticket);
        customer.ticketId = ticket.id;
        customer.state = 'WALKING_TO_SEAT';
        customer.moodIcon = 'waiting';
        customer.patience = Math.min(customer.maxPatience, customer.patience + 25);

        const occupied = new Set(
          room.customers.map((c) => c.tableId).filter((id): id is number => id !== null)
        );
        const freeTable = TABLE_SLOTS.find((t) => !occupied.has(t.id));
        if (freeTable) {
          customer.tableId = freeTable.id;
          customer.target = { x: freeTable.seatX, y: freeTable.seatY };
        } else {
          customer.tableId = null;
          customer.target = { x: 14 + Math.random() * 14, y: 39 + Math.random() * 3 };
        }

        if (player.status === 'IDLE') {
          player.target = { ...REGISTER_POS };
        }

        reassignQueue(room);
        send(ws, { type: 'sfx', cue: 'claim' });
        broadcastState(room);
        return;
      }

      if (msg.type === 'brew:start') {
        if (player.status === 'BREWING') {
          send(ws, { type: 'toast', message: 'Finish brewing your current cup first!', tone: 'muted' });
          return;
        }
        if (player.status === 'READY') {
          send(ws, { type: 'toast', message: 'Serve your ready cup first!', tone: 'muted' });
          return;
        }
        const ticket = room.tickets.find(
          (t) =>
            t.id === msg.ticketId &&
            t.claimedByPlayerId === player.id &&
            t.status === 'CLAIMED'
        );
        if (!ticket) return;
        if (!VALID_BASES.has(msg.base)) return;
        const cleanMix = Array.isArray(msg.mixIns)
          ? [...new Set(msg.mixIns.filter((m) => VALID_MIXINS.has(m)))].slice(0, 2)
          : [];
        const temp: Temperature = msg.temperature === 'iced' ? 'iced' : 'hot';

        const evaluated = evaluateCup({
          base: msg.base,
          mixIns: cleanMix,
          temperature: temp,
          latteArt: 'heart',
        });

        ticket.status = 'BREWING';
        ticket.brewCorrectness = evaluateBrew(ticket, msg.base, cleanMix, temp);
        ticket.brewedCupColor = evaluated.cupColor;
        ticket.brewedDrinkName = evaluated.name;

        player.status = 'BREWING';
        player.brewingTicketId = ticket.id;
        player.brewElapsed = 0;
        player.brewDuration = BREW_DURATION_SEC;
        player.target = { ...ESPRESSO_POS };

        send(ws, { type: 'sfx', cue: 'brew' });
        broadcastState(room);
        return;
      }

      if (msg.type === 'order:serve') {
        const ticket = room.tickets.find(
          (t) =>
            t.id === msg.ticketId &&
            t.claimedByPlayerId === player.id &&
            t.status === 'READY'
        );
        if (!ticket) return;

        const customer = room.customers.find((c) => c.id === ticket.customerId);
        const correctness = ticket.brewCorrectness ?? 'miss';
        const isRush = room.timeRemainingSec <= RUSH_SURGE_SEC;
        const serveMs = Math.max(500, Date.now() - ticket.createdAtMs);
        const speedBonus = Math.max(0, Math.round(60 - serveMs / 250));

        let gained = 0;
        if (correctness === 'exact') {
          player.streak += 1;
          player.bestStreak = Math.max(player.bestStreak, player.streak);
          player.perfectCups += 1;
          const streakMult = Math.min(2.0, 1 + (player.streak - 1) * 0.25);
          gained = Math.round((ticket.basePoints + speedBonus) * streakMult);
          if (isRush) gained *= 2;
          send(ws, { type: 'sfx', cue: 'serve_exact' });
        } else if (correctness === 'close') {
          player.streak = 0;
          gained = isRush ? 90 : 45;
          send(ws, { type: 'sfx', cue: 'serve_close' });
        } else {
          player.streak = 0;
          gained = 0;
          send(ws, { type: 'sfx', cue: 'serve_miss' });
        }

        player.score += gained;
        player.cupsServed += 1;
        player.lastServeMs = serveMs;
        player.status = 'IDLE';
        player.brewingTicketId = null;
        player.carryingColor = null;
        player.target = { ...homePosForIndex([...room.players.keys()].indexOf(player.id)) };

        ticket.status = 'SERVED';

        if (customer) {
          customer.state = 'DRINKING';
          customer.patience = 100; // Reused as brief sip countdown
          customer.holdingDrinkColor = ticket.brewedCupColor;
          customer.moodIcon =
            correctness === 'exact'
              ? 'love'
              : correctness === 'close'
                ? 'happy'
                : 'meh';
          pushEvent(
            room,
            customer.pos.x,
            customer.pos.y - 6,
            gained > 0
              ? `${isRush && correctness === 'exact' ? '2x ' : ''}+${gained}`
              : 'Wrong cup!',
            isRush && correctness === 'exact'
              ? 'rush'
              : correctness === 'exact'
                ? 'gold'
                : correctness === 'close'
                  ? 'sage'
                  : 'muted'
          );
        }

        broadcastState(room);
      }
    });

    ws.on('close', () => {
      detachSocket(ws, activeRoomCode, activePlayerId, false);
    });
  });

  // Mount Vite middleware in dev, or serve static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  // Vercel exports this HTTP server from api/ws.ts so the WebSocket upgrade
  // is handled by a Function. Local development keeps the standalone listener.
  if (!process.env.VERCEL) {
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`Sunlit Counter multiplayer server listening on http://localhost:${PORT}`);
    });
  }
  return server;
}

if (!process.env.VERCEL) {
  createHttpServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
