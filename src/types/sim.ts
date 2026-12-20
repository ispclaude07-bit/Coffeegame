import {
  BaseId,
  CupDraft,
  LatteArt,
  MixInId,
  Temperature,
} from './game';

export type SimPhase = 'TITLE' | 'PLAYING' | 'DAY_END';

export type SimSpeed = 0 | 1 | 2;

export type CustomerState =
  | 'ENTERING'
  | 'QUEUING'
  | 'WAITING_ORDER'
  | 'WALKING_TO_SEAT'
  | 'WAITING_DRINK'
  | 'DRINKING'
  | 'LEAVING';

export type BaristaTask =
  | 'IDLE'
  | 'TAKING_ORDER'
  | 'BREWING'
  | 'SERVING';

export interface Vec2 {
  x: number; // Percentage 0..100 inside café floorplan
  y: number; // Percentage 0..100 inside café floorplan
}

export interface TableSlot {
  id: number;
  x: number;
  y: number;
  seatOffsetX: number;
  seatOffsetY: number;
  requiresSeatingLevel: number;
  label: string;
}

export interface CustomerAppearance {
  name: string;
  shirtColor: string;
  hairColor: string;
  skinColor: string;
  hairStyle: 'bob' | 'bun' | 'short' | 'curly';
}

export interface OrderTicket {
  id: string;
  customerId: string;
  customerName: string;
  recipeId: string;
  recipeName: string;
  base: BaseId;
  mixIns: MixInId[];
  temperature: Temperature;
  price: number;
  takenAtMinute: number;
  status: 'PENDING' | 'BREWING' | 'READY' | 'SERVED';
  assignedToHelper: boolean;
  brewProgress: number; // 0..1
  brewedCorrectly: boolean;
  brewedCupName?: string;
}

export interface CustomerEntity {
  id: string;
  appearance: CustomerAppearance;
  state: CustomerState;
  pos: Vec2;
  target: Vec2;
  queueIndex: number;
  tableId: number | null;
  patience: number; // 100..0 (casual & forgiving)
  maxPatience: number;
  drinkTimer: number; // seconds left while sipping
  orderId: string;
  moodIcon: 'none' | 'order' | 'waiting' | 'happy' | 'love' | 'meh' | 'bye';
  holdingDrinkColor: string | null;
  facing: 'left' | 'right';
}

export interface BaristaEntity {
  id: 'player' | 'helper';
  name: string;
  pos: Vec2;
  target: Vec2;
  task: BaristaTask;
  apronColor: string;
  hairColor: string;
  skinColor: string;
  carryingColor: string | null;
  facing: 'left' | 'right';
}

export interface FloatingNote {
  id: string;
  x: number;
  y: number;
  text: string;
  tone: 'gold' | 'sage' | 'muted';
  age: number;
}

export interface UpgradeLevels {
  espressoMachine: number; // 0..3 (faster brew)
  seating: number; // 0..2 (unlocks tables 5 & 6)
  helper: number; // 0..1 (hires Sam)
  beans: number; // 0..2 (higher prices & tips)
  decor: number; // 0..2 (extra patience & ambience)
}

export interface DayReport {
  dayNumber: number;
  cupsServed: number;
  perfectCups: number;
  revenue: number;
  tips: number;
  walkouts: number;
  bestDrink: string;
  endReputation: number;
}

export interface SimSaveState {
  version: number;
  dayNumber: number;
  cash: number;
  reputation: number; // 1.0 .. 5.0
  totalServed: number;
  bestDayRevenue: number;
  upgrades: UpgradeLevels;
  soundMuted: boolean;
  ambienceOn: boolean;
  showRecipeGuides: boolean;
}

export interface ActiveBrewJob {
  ticketId: string;
  draft: CupDraft;
  elapsed: number;
  duration: number;
  isExact: boolean;
  drinkName: string;
  cupColor: string;
  latteArt: LatteArt;
}

export type DrawerTab = 'none' | 'upgrades' | 'menu';
