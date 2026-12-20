import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  FastForward,
  Pause,
  Play,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { BrewStation } from './components/BrewStation';
import { CafeFloor } from './components/CafeFloor';
import { DayLedgerCard } from './components/DayLedgerCard';
import { SunlitMotes } from './components/SunlitMotes';
import { UpgradesDrawer } from './components/UpgradesDrawer';
import {
  CLOSE_MINUTE,
  CUSTOMER_POOL,
  DOOR_POS,
  ESPRESSO_BARISTA_POS,
  HELPER_IDLE_POS,
  MINUTES_PER_SEC,
  OPEN_MINUTE,
  PICKUP_BARISTA_POS,
  QUEUE_SLOTS,
  REGISTER_BARISTA_POS,
  TABLE_SLOTS,
  UPGRADE_CATALOG,
  createDefaultSimSave,
  formatClock,
  getBrewDuration,
  getRecipePrice,
  loadSimSave,
  persistSimSave,
} from './data/cafeSim';
import { SIGNATURE_RECIPES, evaluateCup } from './data/ingredients';
import { CupDraft } from './types/game';
import {
  ActiveBrewJob,
  BaristaEntity,
  CustomerEntity,
  DayReport,
  DrawerTab,
  FloatingNote,
  OrderTicket,
  SimPhase,
  SimSaveState,
  SimSpeed,
  UpgradeLevels,
  Vec2,
} from './types/sim';
import { cafeAudio } from './utils/audio';

const CAFE_BACKDROP_URL =
  '/src/assets/images/cafe_sunlit_backdrop_1797758069951.jpg';

const EMPTY_DRAFT: CupDraft = {
  base: null,
  mixIns: [],
  temperature: 'hot',
  latteArt: 'heart',
};

let idCounter = 1;
const nextId = (prefix: string) => `${prefix}_${idCounter++}`;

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

function sameMixIns(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  return [...a].sort().join(',') === [...b].sort().join(',');
}

interface DayStats {
  cupsServed: number;
  perfectCups: number;
  revenue: number;
  tips: number;
  walkouts: number;
  drinkCounts: Record<string, number>;
}

function emptyDayStats(): DayStats {
  return {
    cupsServed: 0,
    perfectCups: 0,
    revenue: 0,
    tips: 0,
    walkouts: 0,
    drinkCounts: {},
  };
}

interface SimWorld {
  clockMinute: number;
  spawnTimer: number;
  customers: CustomerEntity[];
  baristas: BaristaEntity[];
  tickets: OrderTicket[];
  floatingNotes: FloatingNote[];
  playerBrew: ActiveBrewJob | null;
  helperBrew: { ticketId: string; elapsed: number; duration: number } | null;
  stats: DayStats;
  lastCustomerIdx: number;
}

function createInitialWorld(hasHelper: boolean): SimWorld {
  const baristas: BaristaEntity[] = [
    {
      id: 'player',
      name: 'You',
      pos: { x: 52, y: 22 },
      target: { x: 52, y: 22 },
      task: 'IDLE',
      apronColor: '#487355',
      hairColor: '#2E2019',
      skinColor: '#DFAC86',
      carryingColor: null,
      facing: 'right',
    },
  ];
  if (hasHelper) {
    baristas.push({
      id: 'helper',
      name: 'Sam',
      pos: { ...HELPER_IDLE_POS },
      target: { ...HELPER_IDLE_POS },
      task: 'IDLE',
      apronColor: '#A6723B',
      hairColor: '#4F3424',
      skinColor: '#C9966E',
      carryingColor: null,
      facing: 'left',
    });
  }
  return {
    clockMinute: OPEN_MINUTE,
    spawnTimer: 1.4,
    customers: [],
    baristas,
    tickets: [],
    floatingNotes: [],
    playerBrew: null,
    helperBrew: null,
    stats: emptyDayStats(),
    lastCustomerIdx: -1,
  };
}

export default function App() {
  const [save, setSave] = useState<SimSaveState>(() => loadSimSave());
  const [phase, setPhase] = useState<SimPhase>('TITLE');
  const [speed, setSpeed] = useState<SimSpeed>(1);
  const [drawer, setDrawer] = useState<DrawerTab>('none');
  const [bgError, setBgError] = useState(false);

  const [draft, setDraft] = useState<CupDraft>(EMPTY_DRAFT);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [dayReport, setDayReport] = useState<DayReport | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);

  const worldRef = useRef<SimWorld>(createInitialWorld(save.upgrades.helper > 0));
  const saveRef = useRef<SimSaveState>(save);
  const speedRef = useRef<SimSpeed>(speed);
  const phaseRef = useRef<SimPhase>(phase);
  const drawerRef = useRef<DrawerTab>(drawer);
  const toastTimerRef = useRef<number | null>(null);

  const [snapshot, setSnapshot] = useState(() => ({
    clockMinute: OPEN_MINUTE,
    customers: [] as CustomerEntity[],
    baristas: worldRef.current.baristas,
    tickets: [] as OrderTicket[],
    floatingNotes: [] as FloatingNote[],
    playerBrew: null as ActiveBrewJob | null,
    dayRevenue: 0,
    dayCups: 0,
  }));

  useEffect(() => {
    saveRef.current = save;
    persistSimSave(save);
  }, [save]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    drawerRef.current = drawer;
  }, [drawer]);

  useEffect(() => {
    cafeAudio.setMuted(save.soundMuted);
  }, [save.soundMuted]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastText(null), 2600);
  }, []);

  const pushSnapshot = useCallback(() => {
    const w = worldRef.current;
    setSnapshot({
      clockMinute: w.clockMinute,
      customers: w.customers.map((c) => ({ ...c, pos: { ...c.pos }, target: { ...c.target } })),
      baristas: w.baristas.map((b) => ({ ...b, pos: { ...b.pos }, target: { ...b.target } })),
      tickets: w.tickets.map((t) => ({ ...t })),
      floatingNotes: w.floatingNotes.map((n) => ({ ...n })),
      playerBrew: w.playerBrew ? { ...w.playerBrew } : null,
      dayRevenue: w.stats.revenue + w.stats.tips,
      dayCups: w.stats.cupsServed,
    });
  }, []);

  const addFloatingNote = useCallback(
    (x: number, y: number, text: string, tone: FloatingNote['tone']) => {
      worldRef.current.floatingNotes.push({
        id: nextId('note'),
        x,
        y,
        text,
        tone,
        age: 0,
      });
    },
    []
  );

  const finishDay = useCallback(() => {
    const w = worldRef.current;
    const s = saveRef.current;
    const topEntry = Object.entries(w.stats.drinkCounts).sort(
      (a, b) => b[1] - a[1]
    )[0];
    const bestDrink = topEntry ? topEntry[0] : 'None yet';
    const dayTotal = w.stats.revenue + w.stats.tips;

    const report: DayReport = {
      dayNumber: s.dayNumber,
      cupsServed: w.stats.cupsServed,
      perfectCups: w.stats.perfectCups,
      revenue: w.stats.revenue,
      tips: w.stats.tips,
      walkouts: w.stats.walkouts,
      bestDrink,
      endReputation: s.reputation,
    };

    cafeAudio.playChime(true);
    setDayReport(report);
    setPhase('DAY_END');
    setSave((prev) => ({
      ...prev,
      bestDayRevenue: Math.max(prev.bestDayRevenue, dayTotal),
    }));
  }, []);

  const spawnCustomer = useCallback(() => {
    const w = worldRef.current;
    const s = saveRef.current;
    const queuing = w.customers.filter(
      (c) =>
        c.state === 'ENTERING' ||
        c.state === 'QUEUING' ||
        c.state === 'WAITING_ORDER'
    );
    if (queuing.length >= QUEUE_SLOTS.length) return;

    const idx =
      (w.lastCustomerIdx + 1 + Math.floor(Math.random() * 2)) %
      CUSTOMER_POOL.length;
    w.lastCustomerIdx = idx;
    const appearance = CUSTOMER_POOL[idx];

    const queueIndex = queuing.length;
    const slot = QUEUE_SLOTS[queueIndex];
    const patienceBoost = 1 + s.upgrades.decor * 0.3;
    const maxPatience = 100 * patienceBoost;

    const customer: CustomerEntity = {
      id: nextId('cust'),
      appearance,
      state: 'ENTERING',
      pos: { ...DOOR_POS },
      target: { ...slot },
      queueIndex,
      tableId: null,
      patience: maxPatience,
      maxPatience,
      drinkTimer: 0,
      orderId: '',
      moodIcon: 'none',
      holdingDrinkColor: null,
      facing: 'left',
    };

    w.customers.push(customer);
    cafeAudio.playDoorBell();
  }, []);

  const reassignQueueTargets = useCallback(() => {
    const w = worldRef.current;
    const line = w.customers.filter(
      (c) =>
        c.state === 'ENTERING' ||
        c.state === 'QUEUING' ||
        c.state === 'WAITING_ORDER'
    );
    line.forEach((c, idx) => {
      c.queueIndex = idx;
      c.target = { ...QUEUE_SLOTS[Math.min(idx, QUEUE_SLOTS.length - 1)] };
    });
  }, []);

  const completeServe = useCallback(
    (ticketId: string, byHelper: boolean) => {
      const w = worldRef.current;
      const s = saveRef.current;
      const ticket = w.tickets.find((t) => t.id === ticketId);
      if (!ticket || ticket.status === 'SERVED') return;
      const customer = w.customers.find((c) => c.id === ticket.customerId);
      if (!customer) return;

      ticket.status = 'SERVED';
      const exact = byHelper ? true : ticket.brewedCorrectly;
      const patienceRatio = customer.patience / customer.maxPatience;

      const tipBase = exact
        ? 1.0 + patienceRatio * 1.75 + s.upgrades.beans * 0.6
        : 0.25;
      const tip = Number(tipBase.toFixed(2));
      const paidPrice = exact
        ? ticket.price
        : Number((ticket.price * 0.75).toFixed(2));

      w.stats.cupsServed += 1;
      if (exact) w.stats.perfectCups += 1;
      w.stats.revenue += paidPrice;
      w.stats.tips += tip;
      w.stats.drinkCounts[ticket.recipeName] =
        (w.stats.drinkCounts[ticket.recipeName] ?? 0) + 1;

      const recipeColor =
        evaluateCup({
          base: ticket.base,
          mixIns: ticket.mixIns,
          temperature: ticket.temperature,
          latteArt: 'heart',
        }).cupColor;

      customer.holdingDrinkColor = recipeColor;
      customer.state = 'DRINKING';
      customer.drinkTimer = 7 + Math.random() * 4;
      customer.moodIcon = exact ? 'love' : 'happy';

      // Move barista briefly to pickup pass then idle
      const actor = w.baristas.find(
        (b) => b.id === (byHelper ? 'helper' : 'player')
      );
      if (actor) {
        actor.target = { ...PICKUP_BARISTA_POS };
        actor.carryingColor = null;
        actor.task = 'IDLE';
      }

      addFloatingNote(
        customer.pos.x,
        customer.pos.y - 6,
        `+$${(paidPrice + tip).toFixed(2)}`,
        exact ? 'gold' : 'sage'
      );
      cafeAudio.playCashDing();

      setSave((prev) => ({
        ...prev,
        cash: Number((prev.cash + paidPrice + tip).toFixed(2)),
        totalServed: prev.totalServed + 1,
        reputation: Number(
          Math.min(5, Math.max(1, prev.reputation + (exact ? 0.06 : -0.02))).toFixed(2)
        ),
      }));

      // Auto-select next open ticket for effortless flow
      setSelectedTicketId((prevSel) => {
        if (prevSel !== ticketId) return prevSel;
        const nextOpen = w.tickets.find((t) => t.status !== 'SERVED');
        return nextOpen ? nextOpen.id : null;
      });

      if (!byHelper) {
        setDraft(EMPTY_DRAFT);
      }

      pushSnapshot();
    },
    [addFloatingNote, pushSnapshot]
  );

  // Main real-time simulation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiAccum = 0;

    const tick = (now: number) => {
      const rawDt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (phaseRef.current === 'PLAYING' && drawerRef.current === 'none') {
        const mult = speedRef.current;
        if (mult > 0) {
          const dt = rawDt * mult;
          const w = worldRef.current;
          const s = saveRef.current;

          // Advance café clock
          w.clockMinute += dt * MINUTES_PER_SEC;

          // Spawn customers until 4:35 PM (last call!)
          if (w.clockMinute < CLOSE_MINUTE - 25) {
            w.spawnTimer -= dt;
            if (w.spawnTimer <= 0) {
              spawnCustomer();
              const isMorningRush = w.clockMinute >= 540 && w.clockMinute <= 660;
              const isAfternoonRush = w.clockMinute >= 840 && w.clockMinute <= 930;
              const dayFactor = Math.max(0.68, 1 - (s.dayNumber - 1) * 0.06);
              const baseGap = isMorningRush || isAfternoonRush ? 6.8 : 9.4;
              w.spawnTimer = baseGap * dayFactor + Math.random() * 2.2;
            }
          }

          // Update baristas movement
          for (const b of w.baristas) {
            const dx = b.target.x - b.pos.x;
            if (Math.abs(dx) > 0.5) b.facing = dx >= 0 ? 'right' : 'left';
            b.pos = moveToward(b.pos, b.target, 32, dt);
          }

          // Update player active brew job
          if (w.playerBrew) {
            w.playerBrew.elapsed += dt;
            if (w.playerBrew.elapsed >= w.playerBrew.duration) {
              const finished = w.playerBrew;
              const ticket = w.tickets.find((t) => t.id === finished.ticketId);
              if (ticket) {
                ticket.status = 'READY';
                ticket.brewProgress = 1;
                ticket.brewedCorrectly = finished.isExact;
                ticket.brewedCupName = finished.drinkName;
                const player = w.baristas.find((b) => b.id === 'player');
                if (player) {
                  player.carryingColor = finished.cupColor;
                  player.target = { ...PICKUP_BARISTA_POS };
                  player.task = 'IDLE';
                }
                cafeAudio.playOrderTake();
                showToast(`${finished.drinkName} ready for ${ticket.customerName}`);
              }
              w.playerBrew = null;
            }
          }

          // Update autonomous helper barista (Sam)
          const helper = w.baristas.find((b) => b.id === 'helper');
          if (helper) {
            if (w.helperBrew) {
              w.helperBrew.elapsed += dt;
              const ticket = w.tickets.find(
                (t) => t.id === w.helperBrew?.ticketId
              );
              if (ticket) {
                ticket.brewProgress = Math.min(
                  1,
                  w.helperBrew.elapsed / w.helperBrew.duration
                );
              }
              if (w.helperBrew.elapsed >= w.helperBrew.duration) {
                const doneId = w.helperBrew.ticketId;
                w.helperBrew = null;
                completeServe(doneId, true);
                helper.target = { ...HELPER_IDLE_POS };
              }
            } else {
              // Pick up any unassigned pending ticket if player isn't brewing it
              const candidate = w.tickets.find(
                (t) =>
                  t.status === 'PENDING' &&
                  w.playerBrew?.ticketId !== t.id &&
                  !t.assignedToHelper
              );
              if (candidate) {
                candidate.status = 'BREWING';
                candidate.assignedToHelper = true;
                candidate.brewProgress = 0;
                const duration = Math.max(2.6, getBrewDuration(s.upgrades.espressoMachine) + 2.2);
                w.helperBrew = { ticketId: candidate.id, elapsed: 0, duration };
                helper.task = 'BREWING';
                helper.target = { x: ESPRESSO_BARISTA_POS.x + 8, y: ESPRESSO_BARISTA_POS.y };
              }
            }
          }

          // Update customers lifecycle
          let queueChanged = false;
          for (const c of w.customers) {
            const dx = c.target.x - c.pos.x;
            if (Math.abs(dx) > 0.5) c.facing = dx >= 0 ? 'right' : 'left';

            if (
              c.state === 'ENTERING' ||
              c.state === 'QUEUING' ||
              c.state === 'WALKING_TO_SEAT' ||
              c.state === 'LEAVING'
            ) {
              c.pos = moveToward(c.pos, c.target, 20, dt);
              const arrived =
                Math.hypot(c.target.x - c.pos.x, c.target.y - c.pos.y) < 0.8;

              if (arrived) {
                if (c.state === 'ENTERING' || c.state === 'QUEUING') {
                  if (c.queueIndex === 0) {
                    c.state = 'WAITING_ORDER';
                    c.moodIcon = 'order';
                  } else {
                    c.state = 'QUEUING';
                  }
                } else if (c.state === 'WALKING_TO_SEAT') {
                  c.state = 'WAITING_DRINK';
                  c.moodIcon = 'waiting';
                }
              }
            } else if (c.state === 'WAITING_ORDER' || c.state === 'WAITING_DRINK') {
              // Gentle forgiving patience drain
              const drainRate = c.state === 'WAITING_ORDER' ? 2.1 : 1.7;
              c.patience -= dt * drainRate;
              if (c.patience <= 0) {
                const ticket = w.tickets.find((t) => t.id === c.orderId);
                if (ticket && ticket.status !== 'SERVED') {
                  ticket.status = 'SERVED';
                }
                c.state = 'LEAVING';
                c.moodIcon = 'meh';
                c.tableId = null;
                c.target = { ...DOOR_POS };
                w.stats.walkouts += 1;
                addFloatingNote(c.pos.x, c.pos.y - 5, 'Left early', 'muted');
                setSave((prev) => ({
                  ...prev,
                  reputation: Number(Math.max(1, prev.reputation - 0.1).toFixed(2)),
                }));
                queueChanged = true;
              }
            } else if (c.state === 'DRINKING') {
              c.drinkTimer -= dt;
              if (c.drinkTimer <= 0) {
                c.state = 'LEAVING';
                c.moodIcon = 'bye';
                c.tableId = null;
                c.holdingDrinkColor = null;
                c.target = { ...DOOR_POS };
              }
            }
          }

          // Remove customers who exited through door
          w.customers = w.customers.filter(
            (c) =>
              !(
                c.state === 'LEAVING' &&
                Math.hypot(DOOR_POS.x - c.pos.x, DOOR_POS.y - c.pos.y) < 1.2
              )
          );

          if (queueChanged) reassignQueueTargets();

          // Update floating notes
          w.floatingNotes = w.floatingNotes
            .map((n) => ({ ...n, age: n.age + rawDt }))
            .filter((n) => n.age < 1.4);

          // Check closing bell
          if (w.clockMinute >= CLOSE_MINUTE) {
            finishDay();
          }
        }
      }

      uiAccum += rawDt;
      if (uiAccum >= 0.05) {
        uiAccum = 0;
        pushSnapshot();
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    addFloatingNote,
    completeServe,
    finishDay,
    pushSnapshot,
    reassignQueueTargets,
    showToast,
    spawnCustomer,
  ]);

  const handleOpenDay = useCallback(() => {
    cafeAudio.playWoodTap();
    if (saveRef.current.ambienceOn && !saveRef.current.soundMuted) {
      cafeAudio.setAmbience(true);
    }
    worldRef.current = createInitialWorld(saveRef.current.upgrades.helper > 0);
    setDraft(EMPTY_DRAFT);
    setSelectedTicketId(null);
    setDayReport(null);
    setSpeed(1);
    setPhase('PLAYING');
    // Greet player immediately with one arriving guest so the floor comes alive right away
    spawnCustomer();
    pushSnapshot();
  }, [pushSnapshot, spawnCustomer]);

  const handleTakeOrder = useCallback(
    (customerId?: string) => {
      const w = worldRef.current;
      const s = saveRef.current;
      const customer = customerId
        ? w.customers.find(
            (c) => c.id === customerId && c.state === 'WAITING_ORDER'
          )
        : w.customers.find((c) => c.state === 'WAITING_ORDER');
      if (!customer) return;

      // Pick a real-world menu drink
      const recipe =
        SIGNATURE_RECIPES[Math.floor(Math.random() * SIGNATURE_RECIPES.length)];
      const price = getRecipePrice(recipe.id, s.upgrades.beans);
      const ticket: OrderTicket = {
        id: nextId('tkt'),
        customerId: customer.id,
        customerName: customer.appearance.name,
        recipeId: recipe.id,
        recipeName: recipe.name,
        base: recipe.base,
        mixIns: [...recipe.mixIns],
        temperature: recipe.temperature,
        price,
        takenAtMinute: w.clockMinute,
        status: 'PENDING',
        assignedToHelper: false,
        brewProgress: 0,
        brewedCorrectly: false,
      };
      w.tickets.push(ticket);

      // Find an open unlocked table, otherwise stand politely near pickup pass
      const unlockedTables = TABLE_SLOTS.filter(
        (t) => t.requiresSeatingLevel <= s.upgrades.seating
      );
      const occupiedIds = new Set(
        w.customers.map((c) => c.tableId).filter((id): id is number => id !== null)
      );
      const openTable = unlockedTables.find((t) => !occupiedIds.has(t.id));

      customer.orderId = ticket.id;
      customer.state = 'WALKING_TO_SEAT';
      customer.moodIcon = 'waiting';
      customer.patience = Math.min(customer.maxPatience, customer.patience + 28);
      if (openTable) {
        customer.tableId = openTable.id;
        customer.target = {
          x: openTable.x + openTable.seatOffsetX,
          y: openTable.y + openTable.seatOffsetY,
        };
      } else {
        customer.tableId = null;
        customer.target = {
          x: 14 + Math.random() * 14,
          y: 39 + Math.random() * 3,
        };
      }

      // Send player barista to register
      const player = w.baristas.find((b) => b.id === 'player');
      if (player && !w.playerBrew) {
        player.target = { ...REGISTER_BARISTA_POS };
      }

      reassignQueueTargets();
      setSelectedTicketId((prev) => prev ?? ticket.id);
      cafeAudio.playOrderTake();
      pushSnapshot();
    },
    [pushSnapshot, reassignQueueTargets]
  );

  const handleStartBrew = useCallback(() => {
    const w = worldRef.current;
    const s = saveRef.current;
    if (w.playerBrew || !draft.base) return;
    const ticket = w.tickets.find(
      (t) => t.id === selectedTicketId && t.status === 'PENDING'
    );
    if (!ticket) return;

    const evaluated = evaluateCup(draft);
    const isExact =
      draft.base === ticket.base &&
      draft.temperature === ticket.temperature &&
      sameMixIns(draft.mixIns, ticket.mixIns);

    const duration = getBrewDuration(s.upgrades.espressoMachine);
    ticket.status = 'BREWING';
    ticket.assignedToHelper = false;
    ticket.brewProgress = 0;

    w.playerBrew = {
      ticketId: ticket.id,
      draft: { ...draft, mixIns: [...draft.mixIns] },
      elapsed: 0,
      duration,
      isExact,
      drinkName: evaluated.name,
      cupColor: evaluated.cupColor,
      latteArt: draft.latteArt,
    };

    const player = w.baristas.find((b) => b.id === 'player');
    if (player) {
      player.task = 'BREWING';
      player.target = { ...ESPRESSO_BARISTA_POS };
    }

    cafeAudio.playBrewStart();
    pushSnapshot();
  }, [draft, pushSnapshot, selectedTicketId]);

  const handleBuyUpgrade = useCallback(
    (id: keyof UpgradeLevels) => {
      const def = UPGRADE_CATALOG.find((u) => u.id === id);
      if (!def) return;
      const lvl = saveRef.current.upgrades[id];
      const cost = def.costs[lvl];
      if (cost === undefined || saveRef.current.cash < cost) return;

      cafeAudio.playCashDing();
      setSave((prev) => {
        const next: SimSaveState = {
          ...prev,
          cash: Number((prev.cash - cost).toFixed(2)),
          upgrades: {
            ...prev.upgrades,
            [id]: prev.upgrades[id] + 1,
          },
        };
        return next;
      });

      // Spawn helper mini figure right away if hired mid-shift
      if (id === 'helper') {
        const hasHelper = worldRef.current.baristas.some(
          (b) => b.id === 'helper'
        );
        if (!hasHelper) {
          worldRef.current.baristas.push({
            id: 'helper',
            name: 'Sam',
            pos: { ...HELPER_IDLE_POS },
            target: { ...HELPER_IDLE_POS },
            task: 'IDLE',
            apronColor: '#A6723B',
            hairColor: '#4F3424',
            skinColor: '#C9966E',
            carryingColor: null,
            facing: 'left',
          });
          pushSnapshot();
        }
      }

      showToast(`Upgraded: ${def.name}`);
    },
    [pushSnapshot, showToast]
  );

  const handleNextDay = useCallback(() => {
    setSave((prev) => ({ ...prev, dayNumber: prev.dayNumber + 1 }));
    handleOpenDay();
  }, [handleOpenDay]);

  const handleResetSave = useCallback(() => {
    cafeAudio.playWoodTap();
    const fresh = createDefaultSimSave();
    setSave(fresh);
    worldRef.current = createInitialWorld(false);
    setDrawer('none');
    setPhase('TITLE');
    setDayReport(null);
    showToast('Café reset to Day 1.');
  }, [showToast]);

  const toggleSound = useCallback(() => {
    setSave((prev) => {
      const nextMuted = !prev.soundMuted;
      cafeAudio.setMuted(nextMuted);
      if (!nextMuted && prev.ambienceOn) cafeAudio.setAmbience(true);
      return { ...prev, soundMuted: nextMuted };
    });
  }, []);

  const toggleAmbience = useCallback(() => {
    setSave((prev) => {
      const nextAmb = !prev.ambienceOn;
      cafeAudio.setAmbience(nextAmb);
      if (nextAmb && prev.soundMuted) {
        cafeAudio.setMuted(false);
        return { ...prev, ambienceOn: true, soundMuted: false };
      }
      return { ...prev, ambienceOn: nextAmb };
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawer !== 'none') setDrawer('none');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer]);

  const waitingOrderCount = snapshot.customers.filter(
    (c) => c.state === 'WAITING_ORDER'
  ).length;
  const brewProgress = snapshot.playerBrew
    ? snapshot.playerBrew.elapsed / snapshot.playerBrew.duration
    : null;

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#2B1B12] text-[#F7F2E8]">
      {/* Sunlit Café Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
        {!bgError ? (
          <img
            src={CAFE_BACKDROP_URL}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBgError(true)}
            className="h-full w-full object-cover object-center"
          />
        ) : (
          <div className="h-full w-full bg-[radial-gradient(circle_at_68%_22%,#C98A42_0%,#5C3A23_48%,#2B1B12_100%)]" />
        )}
        <div
          className={`absolute inset-0 transition-opacity duration-500 ${
            phase === 'TITLE'
              ? 'bg-gradient-to-r from-[#21130B]/82 via-[#2A1910]/52 to-[#21130B]/28'
              : 'bg-gradient-to-b from-[#23150C]/78 via-[#2A1A10]/64 to-[#21120A]/86'
          }`}
        />
        <SunlitMotes />
      </div>

      {/* Subtle Floating Toast */}
      {toastText && (
        <div
          role="status"
          aria-live="polite"
          className="animate-toast fixed top-16 left-1/2 z-40 -translate-x-1/2 rounded-xl bg-[#2D1E17]/95 px-5 py-2 text-xs font-medium text-[#FFF6E6] shadow-xl backdrop-blur-sm whitespace-nowrap"
        >
          {toastText}
        </div>
      )}

      {/* Three-Zone Top Bar */}
      <header className="relative z-20 flex items-center justify-between gap-8 border-b border-[#F3DFC1]/18 bg-[#23150C]/62 px-5 py-3 backdrop-blur-md lg:px-8">
        {/* Zone 1: Wordmark */}
        <button
          type="button"
          onClick={() => {
            cafeAudio.playWoodTap();
            setPhase('TITLE');
          }}
          className="font-display cursor-pointer text-xl font-semibold tracking-tight text-[#FFF6E6] hover:opacity-85 whitespace-nowrap shrink-0"
        >
          Sunlit Counter
        </button>

        {/* Zone 2: Single-line nav actions */}
        <nav className="hidden items-center gap-6 text-sm font-medium text-[#F0DFC6]/90 md:flex">
          <button
            type="button"
            onClick={() => {
              cafeAudio.playWoodTap();
              setDrawer('upgrades');
            }}
            className="cursor-pointer transition-colors hover:text-[#FFF8EC] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            Upgrades
          </button>
          <button
            type="button"
            onClick={() => {
              cafeAudio.playWoodTap();
              setDrawer('menu');
            }}
            className="cursor-pointer transition-colors hover:text-[#FFF8EC] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            Menu
          </button>
          <button
            type="button"
            onClick={toggleAmbience}
            className={`inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-[#FFF8EC] whitespace-nowrap shrink-0 ${
              save.ambienceOn ? 'text-[#FFD58A]' : ''
            }`}
          >
            <Wind className="h-3.5 w-3.5" aria-hidden="true" />
            {save.ambienceOn ? 'Ambience On' : 'Ambience'}
          </button>
          <button
            type="button"
            onClick={toggleSound}
            className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-[#FFF8EC] whitespace-nowrap shrink-0"
          >
            {save.soundMuted ? (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {save.soundMuted ? 'Muted' : 'Sound'}
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-2 shrink-0">
          {phase === 'TITLE' ? (
            <button
              type="button"
              onClick={handleOpenDay}
              className="min-h-[38px] cursor-pointer rounded-xl bg-[#C47724] px-4 py-2 text-xs font-semibold text-[#FFFBF4] shadow-sm transition-colors hover:bg-[#A9631A] whitespace-nowrap shrink-0"
            >
              Open Café
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                cafeAudio.playWoodTap();
                setDrawer('upgrades');
              }}
              className="min-h-[38px] cursor-pointer rounded-xl bg-[#C47724] px-4 py-2 text-xs font-semibold text-[#FFFBF4] shadow-sm transition-colors hover:bg-[#A9631A] whitespace-nowrap shrink-0 tabular-nums"
            >
              Shop · ${save.cash.toFixed(2)}
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex flex-1 flex-col">
        {phase === 'TITLE' ? (
          <div className="mx-auto flex w-full max-w-[1220px] flex-1 items-center px-6 py-12 lg:px-10">
            <div className="animate-fade-up max-w-xl">
              <p className="text-sm text-[#F3D7A6] tabular-nums">
                Day {save.dayNumber}
                <span className="mx-2" aria-hidden="true">
                  ·
                </span>
                ${save.cash.toFixed(2)} cash
                <span className="mx-2" aria-hidden="true">
                  ·
                </span>
                {save.reputation.toFixed(1)} rating
              </p>

              <h1
                className="font-display mt-4 text-5xl font-semibold leading-[1.06] tracking-tight text-[#FFF8EC] sm:text-6xl"
                style={{ textWrap: 'balance' }}
              >
                Run Your Own Sunlit Café
              </h1>

              <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-[#F2E5D2]/92 sm:text-lg">
                Welcome mini guests through the door, walk over to take their
                orders, brew real espresso and tea recipes behind the bar, and
                grow your shop with extra tables, faster gear, and a helper
                barista.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleOpenDay}
                  className="inline-flex min-h-[50px] cursor-pointer items-center gap-2.5 rounded-xl bg-[#C47724] px-7 py-3 text-base font-semibold text-[#FFFBF4] shadow-lg transition-all hover:bg-[#A9631A] active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  Open Day {save.dayNumber}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    cafeAudio.playWoodTap();
                    setDrawer('upgrades');
                  }}
                  className="min-h-[50px] cursor-pointer px-3 py-3 text-sm font-medium text-[#F6E8D2] underline-offset-4 hover:text-white hover:underline whitespace-nowrap shrink-0"
                >
                  Upgrades & Menu
                </button>
              </div>
            </div>
          </div>
        ) : phase === 'DAY_END' && dayReport ? (
          <div className="mx-auto flex w-full max-w-[1220px] flex-1 items-center justify-center px-5 py-10">
            <DayLedgerCard
              report={dayReport}
              totalCash={save.cash}
              bestDayRevenue={save.bestDayRevenue}
              onNextDay={handleNextDay}
              onOpenUpgrades={() => setDrawer('upgrades')}
            />
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-[1380px] flex-1 flex-col gap-3 px-4 pt-3 pb-5 sm:px-6 lg:px-8">
            {/* Compact Shift Status & Speed Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#F5E4CA]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                <span className="font-semibold text-[#FFF8EC]">
                  Day {save.dayNumber} · {formatClock(snapshot.clockMinute)}
                </span>
                <span aria-hidden="true">·</span>
                <span>Today ${snapshot.dayRevenue.toFixed(2)}</span>
                <span aria-hidden="true">·</span>
                <span>{snapshot.dayCups} served</span>
                <span aria-hidden="true">·</span>
                <span>Rating {save.reputation.toFixed(1)}/5</span>
              </div>

              <div className="flex items-center gap-2">
                {/* Speed Controls */}
                <div className="flex items-center gap-0.5 rounded-lg bg-[#23150C]/75 p-0.5">
                  <button
                    type="button"
                    onClick={() => setSpeed(0)}
                    aria-label="Pause simulation"
                    className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors ${
                      speed === 0
                        ? 'bg-[#C47724] text-white'
                        : 'text-[#EAD6B7] hover:bg-white/10'
                    }`}
                  >
                    <Pause className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpeed(1)}
                    aria-label="Normal speed"
                    className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                      speed === 1
                        ? 'bg-[#C47724] text-white'
                        : 'text-[#EAD6B7] hover:bg-white/10'
                    }`}
                  >
                    <Play className="h-3 w-3" />
                    1x
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpeed(2)}
                    aria-label="Fast speed"
                    className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                      speed === 2
                        ? 'bg-[#C47724] text-white'
                        : 'text-[#EAD6B7] hover:bg-white/10'
                    }`}
                  >
                    <FastForward className="h-3 w-3" />
                    2x
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    cafeAudio.playWoodTap();
                    setDrawer('menu');
                  }}
                  className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium text-[#F5E4CA] hover:bg-white/10 md:hidden whitespace-nowrap"
                >
                  Menu
                </button>
                <button
                  type="button"
                  onClick={finishDay}
                  className="cursor-pointer rounded-lg border border-[#F3DFC1]/25 bg-[#23150C]/55 px-2.5 py-1 text-xs font-medium text-[#F5E4CA] hover:bg-[#3A2416] whitespace-nowrap"
                >
                  Close Shift
                </button>
              </div>
            </div>

            {/* Two-Column Café Simulation Stage */}
            <div className="grid flex-1 items-start gap-4 lg:grid-cols-[1.28fr_0.92fr] xl:grid-cols-[1.35fr_0.85fr]">
              {/* Left: Live Mini-Figure Café Floorplan */}
              <div className="space-y-2">
                <CafeFloor
                  customers={snapshot.customers}
                  baristas={snapshot.baristas}
                  tickets={snapshot.tickets}
                  floatingNotes={snapshot.floatingNotes}
                  seatingLevel={save.upgrades.seating}
                  decorLevel={save.upgrades.decor}
                  selectedTicketId={selectedTicketId}
                  brewingProgress={brewProgress}
                  onTakeOrder={handleTakeOrder}
                  onSelectTicket={(tId) => setSelectedTicketId(tId)}
                />
                <p className="text-center text-xs text-[#F2E0C4]/80">
                  Click guests with an Order bubble (or the brass register) to take orders, then brew &amp; serve on the right.
                </p>
              </div>

              {/* Right: Order Tickets & Tactile Barista Brew Station */}
              <BrewStation
                tickets={snapshot.tickets}
                selectedTicketId={selectedTicketId}
                draft={draft}
                brewJob={snapshot.playerBrew}
                waitingOrderCount={waitingOrderCount}
                showRecipeGuides={save.showRecipeGuides}
                onTakeNextOrder={() => handleTakeOrder()}
                onSelectTicket={(id) => setSelectedTicketId(id)}
                onChangeDraft={setDraft}
                onToggleRecipeGuides={() =>
                  setSave((prev) => ({
                    ...prev,
                    showRecipeGuides: !prev.showRecipeGuides,
                  }))
                }
                onStartBrew={handleStartBrew}
                onServeReadyTicket={(id) => completeServe(id, false)}
              />
            </div>
          </div>
        )}
      </main>

      {/* Upgrades & Menu Drawer */}
      <UpgradesDrawer
        drawer={drawer}
        save={save}
        onClose={() => setDrawer('none')}
        onSwitchTab={setDrawer}
        onBuyUpgrade={handleBuyUpgrade}
        onResetSave={handleResetSave}
      />
    </div>
  );
}
