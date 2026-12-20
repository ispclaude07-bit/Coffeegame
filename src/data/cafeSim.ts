import {
  CustomerAppearance,
  SimSaveState,
  TableSlot,
  UpgradeLevels,
  Vec2,
} from '../types/sim';

export const SIM_SAVE_KEY = 'sunlit_counter_sim_v1';

// Café clock runs 8:00 AM (480) to 5:00 PM (1020) = 540 in-game minutes
export const OPEN_MINUTE = 480;
export const CLOSE_MINUTE = 1020;
// 1 real second at 1x speed = 3.2 in-game minutes (~2.8 min full cozy shift; ~84s at 2x)
export const MINUTES_PER_SEC = 3.2;

export const DOOR_POS: Vec2 = { x: 84, y: 92 };
export const REGISTER_BARISTA_POS: Vec2 = { x: 64, y: 22 };
export const ESPRESSO_BARISTA_POS: Vec2 = { x: 30, y: 22 };
export const SYRUP_BARISTA_POS: Vec2 = { x: 46, y: 22 };
export const PICKUP_BARISTA_POS: Vec2 = { x: 16, y: 22 };
export const HELPER_IDLE_POS: Vec2 = { x: 44, y: 21 };

export const QUEUE_SLOTS: Vec2[] = [
  { x: 64, y: 40 },
  { x: 64, y: 52 },
  { x: 64, y: 64 },
  { x: 64, y: 76 },
];

export const TABLE_SLOTS: TableSlot[] = [
  {
    id: 1,
    x: 19,
    y: 48,
    seatOffsetX: 0,
    seatOffsetY: 8.5,
    requiresSeatingLevel: 0,
    label: 'Window Table',
  },
  {
    id: 2,
    x: 42,
    y: 48,
    seatOffsetX: 0,
    seatOffsetY: 8.5,
    requiresSeatingLevel: 0,
    label: 'Sunbeam Table',
  },
  {
    id: 3,
    x: 19,
    y: 73,
    seatOffsetX: 0,
    seatOffsetY: 8.5,
    requiresSeatingLevel: 0,
    label: 'Cedar Corner',
  },
  {
    id: 4,
    x: 42,
    y: 73,
    seatOffsetX: 0,
    seatOffsetY: 8.5,
    requiresSeatingLevel: 0,
    label: 'Oak Table',
  },
  {
    id: 5,
    x: 84,
    y: 46,
    seatOffsetX: 0,
    seatOffsetY: 8.5,
    requiresSeatingLevel: 1,
    label: 'East Nook',
  },
  {
    id: 6,
    x: 84,
    y: 68,
    seatOffsetX: 0,
    seatOffsetY: 8.5,
    requiresSeatingLevel: 2,
    label: 'Fern Booth',
  },
];

export const CUSTOMER_POOL: CustomerAppearance[] = [
  {
    name: 'Maya',
    shirtColor: '#6C8C57',
    hairColor: '#2E2019',
    skinColor: '#D8A47F',
    hairStyle: 'bun',
  },
  {
    name: 'Theo',
    shirtColor: '#8B6546',
    hairColor: '#CFCAC3',
    skinColor: '#E5BFA1',
    hairStyle: 'short',
  },
  {
    name: 'Nadia',
    shirtColor: '#566F82',
    hairColor: '#241812',
    skinColor: '#8B5B3E',
    hairStyle: 'bob',
  },
  {
    name: 'Kenji',
    shirtColor: '#5C7691',
    hairColor: '#231F20',
    skinColor: '#E2B48D',
    hairStyle: 'short',
  },
  {
    name: 'Claire',
    shirtColor: '#C48A2F',
    hairColor: '#8E3E22',
    skinColor: '#ECC7AD',
    hairStyle: 'bob',
  },
  {
    name: 'Sora',
    shirtColor: '#A15E52',
    hairColor: '#2B201A',
    skinColor: '#E4B894',
    hairStyle: 'curly',
  },
  {
    name: 'Omar',
    shirtColor: '#487355',
    hairColor: '#1E1815',
    skinColor: '#B57F56',
    hairStyle: 'short',
  },
  {
    name: 'Elena',
    shirtColor: '#8A6A7C',
    hairColor: '#5A3825',
    skinColor: '#E6BDA0',
    hairStyle: 'bun',
  },
  {
    name: 'Lucas',
    shirtColor: '#6E6254',
    hairColor: '#7A5434',
    skinColor: '#E2BA98',
    hairStyle: 'curly',
  },
  {
    name: 'Hana',
    shirtColor: '#B57C47',
    hairColor: '#2B1F1B',
    skinColor: '#E8C2A2',
    hairStyle: 'bob',
  },
];

export const RECIPE_PRICES: Record<string, number> = {
  spiced_honey_latte: 5.5,
  cinnamon_morning_brew: 5.0,
  ginger_lemon_tea: 4.5,
  sunlit_matcha: 6.0,
  golden_chamomile: 4.5,
  velvet_mocha: 5.75,
  caramel_espresso_tonic: 6.25,
  amber_honey_tea: 4.75,
  spiced_matcha_warm: 6.0,
  vanilla_cocoa_cloud: 5.5,
  lemon_chamomile_iced: 4.75,
  caramel_ginger_brew: 5.75,
};

export interface UpgradeDef {
  id: keyof UpgradeLevels;
  name: string;
  description: string;
  effectLabel: (level: number) => string;
  costs: number[];
}

export const UPGRADE_CATALOG: UpgradeDef[] = [
  {
    id: 'espressoMachine',
    name: 'Espresso Machine',
    description: 'Pulls smoother shots and steams milk faster behind the bar.',
    effectLabel: (lvl) =>
      lvl === 0
        ? '1.6s brew time'
        : lvl === 1
          ? '1.1s brew time'
          : lvl === 2
            ? '0.75s brew time'
            : '0.5s master brew',
    costs: [35, 70, 120],
  },
  {
    id: 'helper',
    name: 'Hire Helper Barista (Sam)',
    description:
      'Adds a second mini figure behind the bar who brews waiting tickets automatically.',
    effectLabel: (lvl) => (lvl === 0 ? 'Solo barista' : 'Sam helps brew orders'),
    costs: [55],
  },
  {
    id: 'seating',
    name: 'Extra Wooden Tables',
    description: 'Unlocks additional sunlit tables so more regulars stay and sip.',
    effectLabel: (lvl) => `${4 + lvl} tables open`,
    costs: [40, 85],
  },
  {
    id: 'beans',
    name: 'Single-Origin Beans',
    description: 'Raises menu prices and encourages more generous customer tips.',
    effectLabel: (lvl) =>
      lvl === 0 ? 'Standard prices' : `+$${(lvl * 1.25).toFixed(2)} per cup`,
    costs: [45, 95],
  },
  {
    id: 'decor',
    name: 'Plants & Warm Vinyl',
    description: 'Calms the room so queuing and seated guests wait happily longer.',
    effectLabel: (lvl) =>
      lvl === 0 ? 'Cozy patience' : `+${lvl * 30}% extra patience`,
    costs: [35, 75],
  },
];

export function formatClock(minutes: number): string {
  const total = Math.min(CLOSE_MINUTE, Math.max(OPEN_MINUTE, Math.floor(minutes)));
  const h24 = Math.floor(total / 60);
  const m = Math.floor((total % 60) / 5) * 5;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function getBrewDuration(espressoLevel: number): number {
  const table = [1.6, 1.1, 0.75, 0.5];
  return table[Math.min(espressoLevel, table.length - 1)];
}

export function getRecipePrice(recipeId: string, beansLevel: number): number {
  const base = RECIPE_PRICES[recipeId] ?? 5.0;
  return Number((base + beansLevel * 1.25).toFixed(2));
}

export function createDefaultSimSave(): SimSaveState {
  return {
    version: 1,
    dayNumber: 1,
    cash: 20,
    reputation: 4.5,
    totalServed: 0,
    bestDayRevenue: 0,
    upgrades: {
      espressoMachine: 0,
      seating: 0,
      helper: 0,
      beans: 0,
      decor: 0,
    },
    soundMuted: false,
    ambienceOn: false,
    showRecipeGuides: true,
  };
}

export function loadSimSave(): SimSaveState {
  if (typeof window === 'undefined') return createDefaultSimSave();
  try {
    const raw = window.localStorage.getItem(SIM_SAVE_KEY);
    if (!raw) return createDefaultSimSave();
    const parsed = JSON.parse(raw) as Partial<SimSaveState>;
    return {
      ...createDefaultSimSave(),
      ...parsed,
      upgrades: {
        ...createDefaultSimSave().upgrades,
        ...(parsed.upgrades ?? {}),
      },
    };
  } catch {
    return createDefaultSimSave();
  }
}

export function persistSimSave(state: SimSaveState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SIM_SAVE_KEY, JSON.stringify(state));
  } catch {
    // Gracefully ignore storage errors
  }
}
