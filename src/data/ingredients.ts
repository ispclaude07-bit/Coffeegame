import {
  BaseId,
  CupDraft,
  EvaluatedDrink,
  FlavorTag,
  Ingredient,
  MatchTier,
  MixInId,
  SignatureRecipe,
  VisitCraving,
} from '../types/game';

export const BASES: (Ingredient & { id: BaseId })[] = [
  {
    id: 'espresso',
    name: 'Espresso',
    note: 'Rich & roasted',
    color: '#462819',
    tags: ['Bold'],
  },
  {
    id: 'matcha',
    name: 'Matcha',
    note: 'Grassy & calm',
    color: '#6C8C57',
    tags: ['Bright', 'Comforting'],
  },
  {
    id: 'black_tea',
    name: 'Black Tea',
    note: 'Amber & brisk',
    color: '#8C4321',
    tags: ['Bold', 'Bright'],
  },
  {
    id: 'cocoa',
    name: 'Cocoa',
    note: 'Velvet dark',
    color: '#5A3222',
    tags: ['Sweet', 'Comforting'],
  },
  {
    id: 'chamomile',
    name: 'Chamomile',
    note: 'Soft & floral',
    color: '#C99E46',
    tags: ['Comforting', 'Bright'],
  },
];

export const MIX_INS: (Ingredient & { id: MixInId })[] = [
  {
    id: 'steamed_milk',
    name: 'Whole Milk',
    note: 'Silky foam',
    color: '#F3EBDD',
    tags: ['Creamy', 'Comforting'],
  },
  {
    id: 'oat_milk',
    name: 'Oat Milk',
    note: 'Toasty & smooth',
    color: '#E7D8C1',
    tags: ['Creamy', 'Sweet'],
  },
  {
    id: 'honey',
    name: 'Honey',
    note: 'Golden floral',
    color: '#D4922A',
    tags: ['Sweet', 'Comforting'],
  },
  {
    id: 'cinnamon',
    name: 'Cinnamon',
    note: 'Warm bark spice',
    color: '#A55A31',
    tags: ['Spiced', 'Comforting'],
  },
  {
    id: 'vanilla',
    name: 'Vanilla',
    note: 'Soft bean sweet',
    color: '#DEC59B',
    tags: ['Sweet', 'Creamy'],
  },
  {
    id: 'ginger',
    name: 'Ginger',
    note: 'Lively zing',
    color: '#C89B4D',
    tags: ['Spiced', 'Bright'],
  },
  {
    id: 'lemon',
    name: 'Lemon',
    note: 'Crisp citrus',
    color: '#E2C95A',
    tags: ['Bright'],
  },
  {
    id: 'caramel',
    name: 'Caramel',
    note: 'Browned sugar',
    color: '#B56B25',
    tags: ['Sweet', 'Bold'],
  },
];

export const BASE_MAP: Record<BaseId, Ingredient & { id: BaseId }> =
  Object.fromEntries(BASES.map((b) => [b.id, b])) as Record<
    BaseId,
    Ingredient & { id: BaseId }
  >;

export const MIXIN_MAP: Record<MixInId, Ingredient & { id: MixInId }> =
  Object.fromEntries(MIX_INS.map((m) => [m.id, m])) as Record<
    MixInId,
    Ingredient & { id: MixInId }
  >;

export const SIGNATURE_RECIPES: SignatureRecipe[] = [
  {
    id: 'spiced_honey_latte',
    name: 'Spiced Honey Latte',
    base: 'espresso',
    mixIns: ['oat_milk', 'honey'],
    temperature: 'hot',
    tags: ['Creamy', 'Sweet', 'Comforting'],
    description: 'Toasted oat milk softened with wildflower honey over a gentle espresso pull.',
    keepsakeNote: 'Maya sketched ferns in the condensation while sipping this on Day 1.',
  },
  {
    id: 'cinnamon_morning_brew',
    name: 'Cedar Cinnamon Latte',
    base: 'espresso',
    mixIns: ['steamed_milk', 'cinnamon'],
    temperature: 'hot',
    tags: ['Spiced', 'Creamy', 'Comforting'],
    description: 'Velvet milk dusted with warm bark cinnamon over balanced espresso.',
    keepsakeNote: 'Theo keeps his spectacles off until the first wave of cinnamon steam rises.',
  },
  {
    id: 'ginger_lemon_tea',
    name: 'Bright Ginger Tea',
    base: 'black_tea',
    mixIns: ['ginger', 'lemon'],
    temperature: 'hot',
    tags: ['Spiced', 'Bright', 'Bold'],
    description: 'Steeped amber tea lifted by fresh ginger heat and a clean twist of lemon.',
    keepsakeNote: 'Nadia swears it clears twelve hours of fluorescent hospital corridors.',
  },
  {
    id: 'sunlit_matcha',
    name: 'Sunlit Matcha',
    base: 'matcha',
    mixIns: ['oat_milk', 'vanilla'],
    temperature: 'iced',
    tags: ['Creamy', 'Bright', 'Sweet'],
    description: 'Whisked bright green matcha poured over cold oat milk and gentle vanilla.',
    keepsakeNote: 'Cool, steady focus without the shaky edges of a double shot.',
  },
  {
    id: 'golden_chamomile',
    name: 'Golden Chamomile',
    base: 'chamomile',
    mixIns: ['honey', 'cinnamon'],
    temperature: 'hot',
    tags: ['Comforting', 'Sweet', 'Spiced'],
    description: 'Fragrant chamomile blossoms steeped with golden honey and a pinch of spice.',
    keepsakeNote: 'Kenji breathed out his nervous jitters over the rim of this warm mug.',
  },
  {
    id: 'velvet_mocha',
    name: 'Velvet Cocoa',
    base: 'cocoa',
    mixIns: ['steamed_milk', 'cinnamon'],
    temperature: 'hot',
    tags: ['Sweet', 'Spiced', 'Comforting'],
    description: 'Rich melted cocoa swirled into creamy milk with a quiet echo of cinnamon.',
    keepsakeNote: 'Tastes like pulling up a heavy blanket beside a sunlit window.',
  },
  {
    id: 'caramel_espresso_tonic',
    name: 'Caramel Iced Latte',
    base: 'espresso',
    mixIns: ['steamed_milk', 'caramel'],
    temperature: 'iced',
    tags: ['Sweet', 'Bold', 'Creamy'],
    description: 'Chilled milk layered beneath browned caramel and a bold shot of espresso.',
    keepsakeNote: 'Claire calls this the soundtrack to unearthing forgotten summer records.',
  },
  {
    id: 'amber_honey_tea',
    name: 'Amber Honey Tea',
    base: 'black_tea',
    mixIns: ['honey', 'steamed_milk'],
    temperature: 'hot',
    tags: ['Comforting', 'Sweet', 'Creamy'],
    description: 'Silky milk tea rounded with floral honey—steady, unhurried, and reassuring.',
    keepsakeNote: 'A favorite for second conversations and long wooden-table silences.',
  },
  {
    id: 'spiced_matcha_warm',
    name: 'Hearth Matcha',
    base: 'matcha',
    mixIns: ['ginger', 'honey'],
    temperature: 'hot',
    tags: ['Spiced', 'Bright', 'Sweet'],
    description: 'Earthy whisked tea warmed with bright ginger and a soft spoon of honey.',
    keepsakeNote: 'For mornings when ideas feel shy and need gentle coaxing.',
  },
  {
    id: 'vanilla_cocoa_cloud',
    name: 'Vanilla Cocoa Cloud',
    base: 'cocoa',
    mixIns: ['oat_milk', 'vanilla'],
    temperature: 'hot',
    tags: ['Sweet', 'Creamy', 'Comforting'],
    description: 'Silky oat cocoa scented with Madagascar vanilla bean.',
    keepsakeNote: 'The first drink Kenji traded for a warm cardamom bun.',
  },
  {
    id: 'lemon_chamomile_iced',
    name: 'Sunbeam Cooler',
    base: 'chamomile',
    mixIns: ['lemon', 'honey'],
    temperature: 'iced',
    tags: ['Bright', 'Sweet', 'Comforting'],
    description: 'Crisp iced chamomile brightened with lemon zest and a drizzle of honey.',
    keepsakeNote: 'Best served in late afternoon light when the dust motes drift slowly.',
  },
  {
    id: 'caramel_ginger_brew',
    name: 'Brass Bell Espresso',
    base: 'espresso',
    mixIns: ['caramel', 'ginger'],
    temperature: 'hot',
    tags: ['Bold', 'Spiced', 'Sweet'],
    description: 'Bold espresso sweetened with dark caramel and a surprising spark of ginger.',
    keepsakeNote: 'Named after the tiny brass chime above the café door.',
  },
];

export const MILKY_MIXINS: MixInId[] = ['steamed_milk', 'oat_milk'];

function mixInsMatch(a: MixInId[], b: MixInId[]): boolean {
  if (a.length !== b.length) return false;
  const setA = [...a].sort().join(',');
  const setB = [...b].sort().join(',');
  return setA === setB;
}

function blendHex(hexA: string, hexB: string, ratio: number): string {
  const parse = (hex: string) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
  const [r1, g1, b1] = parse(hexA);
  const [r2, g2, b2] = parse(hexB);
  const mix = (c1: number, c2: number) =>
    Math.round(c1 + (c2 - c1) * ratio)
      .toString(16)
      .padStart(2, '0');
  return `#${mix(r1, r2)}${mix(g1, g2)}${mix(b1, b2)}`;
}

export function evaluateCup(draft: CupDraft): EvaluatedDrink {
  const baseId = draft.base ?? 'espresso';
  const base = BASE_MAP[baseId];
  const mixObjs = draft.mixIns.map((id) => MIXIN_MAP[id]);
  const isMilky = draft.mixIns.some((id) => MILKY_MIXINS.includes(id));

  // Match signature recipe (temperature matched or closest base+mixIns)
  const exactTempRecipe = SIGNATURE_RECIPES.find(
    (r) =>
      r.base === baseId &&
      r.temperature === draft.temperature &&
      mixInsMatch(r.mixIns, draft.mixIns)
  );
  const looseRecipe =
    exactTempRecipe ??
    SIGNATURE_RECIPES.find(
      (r) => r.base === baseId && mixInsMatch(r.mixIns, draft.mixIns)
    ) ??
    null;

  // Gather unique flavor tags with dominant ordering
  const tagCounts = new Map<FlavorTag, number>();
  for (const tag of base.tags) {
    tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
  }
  for (const m of mixObjs) {
    for (const tag of m.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }
  const tags = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([tag]) => tag)
    .slice(0, 3);

  // Compute warm layered beverage color
  let cupColor = base.color;
  for (const m of mixObjs) {
    const ratio = MILKY_MIXINS.includes(m.id as MixInId) ? 0.56 : 0.24;
    cupColor = blendHex(cupColor, m.color, ratio);
  }
  const topColor = isMilky
    ? blendHex(cupColor, '#F8F2E7', 0.42)
    : blendHex(cupColor, '#FFFFFF', 0.16);

  // Generate friendly name
  let name = looseRecipe?.name ?? '';
  if (!name) {
    const tempPrefix = draft.temperature === 'iced' ? 'Iced ' : '';
    const modPrefix = mixObjs.map((m) => m.name.replace('Whole ', '')).join(' ');
    name = modPrefix
      ? `${tempPrefix}${modPrefix} ${base.name}`
      : `${tempPrefix}${base.name}`;
  } else if (exactTempRecipe == null && looseRecipe) {
    name =
      draft.temperature === 'iced'
        ? `Iced ${looseRecipe.name.replace(/^Iced /, '')}`
        : `Warm ${looseRecipe.name.replace(/^Iced /, '')}`;
  }

  return {
    name,
    recipe: exactTempRecipe ?? looseRecipe,
    tags,
    isMilky,
    cupColor,
    topColor,
  };
}

export function scoreDrinkForCraving(
  draft: CupDraft,
  craving: VisitCraving
): { tier: MatchTier; drink: EvaluatedDrink } {
  const drink = evaluateCup(draft);
  const target = SIGNATURE_RECIPES.find((r) => r.id === craving.targetRecipeId);

  // Exact match: matches target recipe base & mix-ins (and temp if specified, forgiving otherwise)
  if (
    target &&
    draft.base === target.base &&
    mixInsMatch(draft.mixIns, target.mixIns)
  ) {
    if (!craving.preferredTemp || draft.temperature === craving.preferredTemp) {
      return { tier: 'exact', drink };
    }
    return { tier: 'warm', drink };
  }

  // Warm match: shares at least 2 desired flavor tags or same base + 1 overlapping mix-in
  const sharedTags = drink.tags.filter((t) =>
    craving.desiredTags.includes(t)
  ).length;
  const sameBase = target ? draft.base === target.base : false;
  const sharedMixIn = target
    ? draft.mixIns.some((m) => target.mixIns.includes(m))
    : false;

  if (sharedTags >= 2 || (sameBase && sharedMixIn)) {
    return { tier: 'warm', drink };
  }

  return { tier: 'surprise', drink };
}

export function getRecipeById(id: string): SignatureRecipe | undefined {
  return SIGNATURE_RECIPES.find((r) => r.id === id);
}
