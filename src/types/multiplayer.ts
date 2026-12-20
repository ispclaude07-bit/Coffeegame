import { BaseId, MixInId, Temperature } from './game';
import { CustomerAppearance, Vec2 } from './sim';

export type RoomPhase = 'LOBBY' | 'COUNTDOWN' | 'PLAYING' | 'RESULTS';

export type RoundDuration = 60 | 90 | 120;

export interface MpPlayer {
  id: string;
  name: string;
  apronColor: string;
  hairColor: string;
  skinColor: string;
  isHost: boolean;
  connected: boolean;
  score: number;
  cupsServed: number;
  perfectCups: number;
  streak: number;
  bestStreak: number;
  pos: Vec2;
  target: Vec2;
  facing: 'left' | 'right';
  carryingColor: string | null;
  status: 'IDLE' | 'CLAIMING' | 'BREWING' | 'READY';
  brewingTicketId: string | null;
  brewElapsed: number;
  brewDuration: number;
  lastServeMs: number | null;
}

export interface MpCustomer {
  id: string;
  appearance: CustomerAppearance;
  state: 'ENTERING' | 'WAITING_ORDER' | 'WALKING_TO_SEAT' | 'WAITING_DRINK' | 'DRINKING' | 'LEAVING';
  pos: Vec2;
  target: Vec2;
  queueIndex: number;
  tableId: number | null;
  patience: number; // 0..100
  maxPatience: number;
  facing: 'left' | 'right';
  holdingDrinkColor: string | null;
  moodIcon: 'none' | 'order' | 'waiting' | 'love' | 'happy' | 'meh' | 'bye';
  ticketId: string | null;
}

export interface MpTicket {
  id: string;
  customerId: string;
  customerName: string;
  recipeId: string;
  recipeName: string;
  base: BaseId;
  mixIns: MixInId[];
  temperature: Temperature;
  basePoints: number;
  claimedByPlayerId: string | null;
  claimedByName: string | null;
  claimedByColor: string | null;
  createdAtMs: number;
  status: 'OPEN' | 'CLAIMED' | 'BREWING' | 'READY' | 'SERVED';
  brewCorrectness: 'exact' | 'close' | 'miss' | null;
  brewedCupColor: string | null;
  brewedDrinkName: string | null;
}

export interface MpFloatingEvent {
  id: string;
  x: number;
  y: number;
  text: string;
  tone: 'gold' | 'sage' | 'muted' | 'rush';
  createdAt: number;
  ageMs?: number;
}

export interface RoomSnapshot {
  code: string;
  phase: RoomPhase;
  roundDuration: RoundDuration;
  timeRemainingSec: number;
  countdownSec: number;
  isRushSurge: boolean;
  players: MpPlayer[];
  customers: MpCustomer[];
  tickets: MpTicket[];
  events: MpFloatingEvent[];
  hostId: string;
  showRecipeGuides: boolean;
  serverTime: number;
}

export type ClientMessage =
  | {
      type: 'room:create';
      name: string;
      apronColor: string;
      roundDuration: RoundDuration;
      showRecipeGuides: boolean;
    }
  | {
      type: 'room:join';
      code: string;
      name: string;
      apronColor: string;
      playerId?: string;
    }
  | {
      type: 'room:config';
      roundDuration: RoundDuration;
      showRecipeGuides: boolean;
    }
  | { type: 'room:start' }
  | { type: 'room:rematch' }
  | { type: 'room:leave' }
  | { type: 'order:claim'; customerId?: string }
  | {
      type: 'brew:start';
      ticketId: string;
      base: BaseId;
      mixIns: MixInId[];
      temperature: Temperature;
    }
  | { type: 'order:serve'; ticketId: string };

export type ServerMessage =
  | { type: 'room:joined'; code: string; playerId: string; snapshot: RoomSnapshot }
  | { type: 'room:state'; snapshot: RoomSnapshot }
  | { type: 'room:error'; message: string }
  | { type: 'toast'; message: string; tone?: 'gold' | 'sage' | 'muted' }
  | {
      type: 'sfx';
      cue: 'door' | 'claim' | 'brew' | 'serve_exact' | 'serve_close' | 'serve_miss' | 'rush' | 'finish' | 'tick';
    };
