// All game balance numbers live here so they are easy to tune.

export type RegionId =
  | 'eastAsia'
  | 'oceania'
  | 'southAsia'
  | 'europe'
  | 'africa'
  | 'southAmerica'
  | 'northAmerica';

export interface RegionDef {
  id: RegionId;
  /** Character used for this region in WORLD_MAP. */
  char: string;
  /** Children waiting in this region in the first year. */
  basePop: number;
  /** Belief needed to unlock. Regions unlock in list order. */
  unlockCost: number;
  land: string;
}

// Listed east to west, which is also the unlock order: the night starts in the east.
export const REGIONS: RegionDef[] = [
  { id: 'eastAsia', char: 'C', basePop: 200, unlockCost: 0, land: '#6fbf5f' },
  { id: 'oceania', char: 'O', basePop: 90, unlockCost: 0, land: '#d9b26a' },
  { id: 'southAsia', char: 'A', basePop: 260, unlockCost: 25, land: '#a9c65a' },
  { id: 'europe', char: 'E', basePop: 220, unlockCost: 90, land: '#5fa87a' },
  { id: 'africa', char: 'F', basePop: 260, unlockCost: 220, land: '#c99a52' },
  { id: 'southAmerica', char: 'S', basePop: 240, unlockCost: 450, land: '#4f9e5a' },
  { id: 'northAmerica', char: 'N', basePop: 300, unlockCost: 800, land: '#7bb86a' },
];

export const REGION_BY_CHAR: Record<string, RegionDef> = Object.fromEntries(
  REGIONS.map((r) => [r.char, r]),
);

export const START_YEAR = 2026;
/** Population grows this much per year on its own. */
export const POP_GROWTH = 1.04;
/** Each parent helper brings this many children into their region every year. */
export const KIDS_PER_PARENT = 0.4;
/** Gifts per second each parent helper delivers while their region is at night. */
export const PARENT_RATE = 0.02;
/** Years until a child who got a gift grows up into a parent helper. */
export const BASE_GROW_YEARS = 4;
/** Years a grown-up stays a parent helper before becoming a grandparent. */
export const PARENT_YEARS = 6;
/** Years a grandparent tells Christmas stories before retiring. */
export const ELDER_YEARS = 6;
/** Belief each storytelling grandparent brings at dawn. */
export const ELDER_BELIEF = 0.02;

/** Seconds for the night to cross the whole map at night-length level 0. */
export const BASE_SWEEP_SECONDS = 100;
/** Width of the night band, as a fraction of the map width. */
export const NIGHT_BAND = 0.4;

// ---------- In-night shop (resets every night) ----------
export type ProducerId = 'elf' | 'reindeer' | 'sleigh' | 'workshop';
export interface ProducerDef {
  id: ProducerId;
  baseCost: number;
  rate: number;
}
export const PRODUCERS: ProducerDef[] = [
  { id: 'elf', baseCost: 15, rate: 0.5 },
  { id: 'reindeer', baseCost: 110, rate: 4 },
  { id: 'sleigh', baseCost: 1200, rate: 30 },
  { id: 'workshop', baseCost: 13000, rate: 220 },
];
export const COST_GROWTH = 1.15;
export const SACK_BASE_COST = 60;
export const SACK_COST_GROWTH = 8;

// ---------- North Pole workshop (permanent, paid with belief) ----------
export type MetaId =
  | 'longNight'
  | 'glove'
  | 'startElves'
  | 'elfGuild'
  | 'parentClass'
  | 'starMagic'
  | 'growUp'
  | 'luckySnow';

export interface MetaDef {
  id: MetaId;
  baseCost: number;
  growth: number;
  max: number;
}
// max Infinity: the upgrade never runs out, it just keeps getting more expensive.
export const META_UPGRADES: MetaDef[] = [
  { id: 'glove', baseCost: 10, growth: 1.6, max: Infinity },
  { id: 'startElves', baseCost: 20, growth: 1.6, max: Infinity },
  { id: 'longNight', baseCost: 15, growth: 1.7, max: 8 },
  { id: 'starMagic', baseCost: 25, growth: 1.7, max: Infinity },
  { id: 'elfGuild', baseCost: 40, growth: 1.9, max: Infinity },
  { id: 'parentClass', baseCost: 30, growth: 1.8, max: Infinity },
  { id: 'growUp', baseCost: 60, growth: 4, max: 2 },
  { id: 'luckySnow', baseCost: 120, growth: 1, max: 1 },
];

/** Gifts needed for one point of belief. */
export const GIFTS_PER_BELIEF = 6;
/** Bonus belief for every region where every child got a gift. */
export const FULL_REGION_BONUS = 5;

// ---------- Random cards offered during the night ----------
export type CardId =
  | 'cocoa'
  | 'tailwind'
  | 'snowball'
  | 'overtime'
  | 'starlight'
  | 'babyBoom'
  | 'parentsNight'
  | 'discount'
  | 'slowTime'
  | 'bigSack';
export const CARDS: CardId[] = [
  'cocoa',
  'tailwind',
  'snowball',
  'overtime',
  'starlight',
  'babyBoom',
  'parentsNight',
  'discount',
  'slowTime',
  'bigSack',
];
/** Night progress (0..1) at which a card choice appears. */
export const CARD_POINTS = [0.3, 0.65];
