// All game balance numbers live here so they are easy to tune.

export type RegionId =
  | 'eastAsia'
  | 'oceania'
  | 'southAsia'
  | 'europe'
  | 'africa'
  | 'southAmerica'
  | 'northAmerica'
  | 'moon';

export interface RegionDef {
  id: RegionId;
  /** Character used for this region in WORLD_MAP. */
  char: string;
  /** Children waiting in this region in the first year. */
  basePop: number;
  /** Belief needed to unlock. Regions unlock in list order. */
  unlockCost: number;
  land: string;
  /** Off Earth: always night, reached by rocket instead of unlocked with belief. */
  space?: boolean;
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
  // Moon rabbits. The moon's night lasts two weeks, so it is night all Christmas Eve long.
  { id: 'moon', char: 'M', basePop: 150, unlockCost: 0, land: '#c9c7d8', space: true },
];
export const EARTH_REGIONS = REGIONS.filter((r) => !r.space);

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
export type ProducerId = 'elf' | 'reindeer' | 'sleigh' | 'workshop' | 'snowman' | 'balloon' | 'train' | 'timeMachine';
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
  { id: 'snowman', baseCost: 160_000, rate: 1600 },
  { id: 'balloon', baseCost: 2_000_000, rate: 12_000 },
  { id: 'train', baseCost: 26_000_000, rate: 90_000 },
  { id: 'timeMachine', baseCost: 350_000_000, rate: 700_000 },
];
/** Producers always on the shelf; later ones show up once the one before is bought. */
export const SHOP_START_VISIBLE = 4;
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
  | 'luckySnow'
  | 'reindeerFarm'
  | 'toyLine'
  | 'postOffice'
  | 'aurora';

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
  { id: 'reindeerFarm', baseCost: 60, growth: 1.7, max: Infinity },
  { id: 'toyLine', baseCost: 80, growth: 2, max: 20 },
  { id: 'postOffice', baseCost: 150, growth: 2.2, max: Infinity },
  { id: 'aurora', baseCost: 300, growth: 1, max: 1 },
];
/** Each toy production line level makes the night shop this much cheaper (multiplied). */
export const TOY_LINE_DISCOUNT = 0.95;
/** Each post office level adds this much belief. */
export const POST_OFFICE_BONUS = 0.1;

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

// ---------- Rocket launch (second prestige layer, paid with stardust) ----------
/** Earth regions all unlocked and this many gifts delivered since the last launch. */
export const LAUNCH_MIN_GIFTS = 2_000_000;
/** Stardust earned on launch: sqrt(gifts since last launch / this). */
export const STARDUST_DIVISOR = 20_000;

export type RocketId = 'stardustBless' | 'starMap' | 'beliefSeed' | 'rabbitVillage' | 'familyTree';
export interface RocketDef {
  id: RocketId;
  baseCost: number;
  growth: number;
  max: number;
}
export const ROCKET_UPGRADES: RocketDef[] = [
  { id: 'stardustBless', baseCost: 1, growth: 2, max: Infinity },
  { id: 'beliefSeed', baseCost: 2, growth: 2.5, max: Infinity },
  { id: 'rabbitVillage', baseCost: 3, growth: 2.2, max: Infinity },
  { id: 'familyTree', baseCost: 3, growth: 3, max: 6 },
  { id: 'starMap', baseCost: 5, growth: 2.5, max: 5 },
];
/** stardustBless: all gift delivery +25% per level. */
export const STARDUST_BLESS = 0.25;
/** familyTree: more children per parent helper, per level. */
export const FAMILY_TREE_KIDS = 0.1;
/** beliefSeed: belief to start with after a launch, times 5 per level. */
export const BELIEF_SEED_BASE = 20;

// ---------- Sticker book (achievements, kept forever) ----------
/** Each sticker collected adds this much to all gift delivery. */
export const STICKER_BONUS = 0.03;

// ---------- Santa succession (outermost layer) ----------
/** Rocket launches needed in one Santa's career before they can retire. */
export const SUCCESSION_LAUNCHES = 3;
/** Traits offered to choose from when a new Santa takes over. */
export const TRAIT_CHOICES = 3;

export type TraitId =
  | 'warmHands'
  | 'elfFriend'
  | 'bigFamily'
  | 'storyteller'
  | 'stargazer'
  | 'explorer'
  | 'moonFriend'
  | 'lucky';
export const TRAITS: TraitId[] = ['warmHands', 'elfFriend', 'bigFamily', 'storyteller', 'stargazer', 'explorer', 'moonFriend', 'lucky'];
