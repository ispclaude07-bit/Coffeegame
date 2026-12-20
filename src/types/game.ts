export type FlavorTag =
  | 'Sweet'
  | 'Bold'
  | 'Spiced'
  | 'Creamy'
  | 'Bright'
  | 'Comforting';

export type BaseId = 'espresso' | 'matcha' | 'black_tea' | 'cocoa' | 'chamomile';

export type MixInId =
  | 'steamed_milk'
  | 'oat_milk'
  | 'honey'
  | 'cinnamon'
  | 'vanilla'
  | 'ginger'
  | 'lemon'
  | 'caramel';

export type Temperature = 'hot' | 'iced';

export type LatteArt = 'classic' | 'heart' | 'leaf' | 'swirl';

export type CharacterId = 'maya' | 'theo' | 'nadia' | 'kenji' | 'claire';

export type GamePhase =
  | 'TITLE'
  | 'STORY_INTRO'
  | 'BREWING'
  | 'SERVING'
  | 'STORY_REACTION'
  | 'DAY_SUMMARY';

export type MatchTier = 'exact' | 'warm' | 'surprise';

export interface Ingredient {
  id: string;
  name: string;
  note: string;
  color: string;
  tags: FlavorTag[];
}

export interface CupDraft {
  base: BaseId | null;
  mixIns: MixInId[];
  temperature: Temperature;
  latteArt: LatteArt;
}

export interface SignatureRecipe {
  id: string;
  name: string;
  base: BaseId;
  mixIns: MixInId[];
  temperature: Temperature;
  tags: FlavorTag[];
  description: string;
  keepsakeNote: string;
}

export interface EvaluatedDrink {
  name: string;
  recipe: SignatureRecipe | null;
  tags: FlavorTag[];
  isMilky: boolean;
  cupColor: string;
  topColor: string;
}

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  role: string;
  portraitUrl: string;
  accentHex: string;
  bio: string;
}

export interface DialogueChoice {
  label: string;
  warmthDelta: number;
  replyLines: DialogueLine[];
}

export interface DialogueLine {
  speaker: CharacterId | 'barista' | 'narrator';
  text: string;
  choices?: DialogueChoice[];
}

export interface VisitCraving {
  quote: string;
  targetRecipeId: string;
  desiredTags: FlavorTag[];
  preferredTemp?: Temperature;
  hints: [string, string];
}

export interface StoryVisit {
  id: string;
  characterId: CharacterId;
  timeLabel: string;
  title: string;
  intro: DialogueLine[];
  craving: VisitCraving;
  reactions: Record<MatchTier, DialogueLine[]>;
  closing: DialogueLine[];
}

export interface StoryDay {
  dayNumber: number;
  title: string;
  subtitle: string;
  ambientNote: string;
  visits: StoryVisit[];
}

export interface ServedRecord {
  visitId: string;
  characterId: CharacterId;
  drinkName: string;
  tier: MatchTier;
  isNewRecipe: boolean;
}

export interface SaveState {
  version: number;
  currentDayIndex: number;
  currentVisitIndex: number;
  completedDays: number[];
  unlockedRecipeIds: string[];
  warmth: Record<CharacterId, number>;
  servedHistory: Record<string, { drinkName: string; tier: MatchTier }>;
  soundMuted: boolean;
  ambienceOn: boolean;
  hasStarted: boolean;
}

export type ActiveDrawer = 'none' | 'journal' | 'chapters';
