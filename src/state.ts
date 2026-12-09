import {
  BASE_GROW_YEARS,
  BASE_SWEEP_SECONDS,
  BELIEF_SEED_BASE,
  EARTH_REGIONS,
  FAMILY_TREE_KIDS,
  LAUNCH_MIN_GIFTS,
  ROCKET_UPGRADES,
  STARDUST_BLESS,
  STARDUST_DIVISOR,
  STICKER_BONUS,
  CARDS,
  CARD_POINTS,
  COST_GROWTH,
  ELDER_BELIEF,
  ELDER_YEARS,
  FULL_REGION_BONUS,
  GIFTS_PER_BELIEF,
  KIDS_PER_PARENT,
  META_UPGRADES,
  NIGHT_BAND,
  PARENT_RATE,
  PARENT_YEARS,
  POST_OFFICE_BONUS,
  TOY_LINE_DISCOUNT,
  POP_GROWTH,
  PRODUCERS,
  REGIONS,
  SACK_BASE_COST,
  SACK_COST_GROWTH,
  START_YEAR,
  type CardId,
  type MetaId,
  type ProducerId,
  type RegionId,
  type RocketId,
  SUCCESSION_LAUNCHES,
  TRAITS,
  TRAIT_CHOICES,
  type TraitId,
} from './config';
import type { Lang } from './i18n';
import { GEO } from './map';

// ================= Permanent progress (saved) =================

export interface Santa {
  name: string;
  /** Where and when they got their first gift. */
  region: RegionId;
  giftYear: number;
  /** The Christmas Eve they took over. */
  since: number;
  trait: TraitId;
}

/** Everyone who got a gift in one region in one year. Their stage follows from their age. */
export interface Cohort {
  year: number;
  region: RegionId;
  count: number;
}

export interface Meta {
  version: number;
  /** Year of the next (or current) Christmas Eve. */
  year: number;
  belief: number;
  upgrades: Record<MetaId, number>;
  /** How many Earth regions (in EARTH_REGIONS order) are unlocked. */
  unlocked: number;
  /** Rocket launches so far. The first one reaches the moon. */
  launches: number;
  /** Unspent stardust, and the rocket upgrades bought with it (kept across launches). */
  stardust: number;
  rocket: Record<RocketId, number>;
  /** Gifts delivered since the last launch; decides the stardust of the next one. */
  cycleGifts: number;
  /** Everyone who got a gift and has not retired yet: children, parents and grandparents. */
  cohorts: Cohort[];
  stats: {
    bestNight: number;
    totalGifts: number;
    nights: number;
    /** Lifetime counts, never reset. */
    taps: number;
    wishes: number;
    launches: number;
  };
  /** Sticker ids collected (see stickers.ts). */
  stickers: string[];
  /** Stickers the player has already seen in the sticker book; the rest show as new. */
  stickersSeen: string[];
  /** Which Santa is on duty: 1 for the first, +1 at every succession. */
  generation: number;
  /** Every Santa after the first: a child who once got a gift, and when they took over. */
  santas: Santa[];
  /** Traits inherited by the Santa family; levels stack. */
  traits: Record<TraitId, number>;
  lang: Lang;
  /** Name shown on the leaderboard. Empty until the player picks one. */
  nickname: string;
}

// Bump these to give every player a fresh start (the server data is wiped separately).
/** Saves from an older version are not loaded, locally or from the cloud. */
export const SAVE_VERSION = 2;
const SAVE_KEY = 'santa-mania-save-v2';
const OLD_SAVE_KEYS = ['santa-mania-save-v1'];

const REGION_IDS = REGIONS.map((r) => r.id);

function zeroBy<K extends string>(keys: readonly K[]): Record<K, number> {
  return Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
}

export function newMeta(): Meta {
  return {
    version: SAVE_VERSION,
    year: START_YEAR,
    belief: 0,
    upgrades: zeroBy(META_UPGRADES.map((m) => m.id)),
    unlocked: 2,
    launches: 0,
    stardust: 0,
    rocket: zeroBy(ROCKET_UPGRADES.map((r) => r.id)),
    cycleGifts: 0,
    cohorts: [],
    stats: { bestNight: 0, totalGifts: 0, nights: 0, taps: 0, wishes: 0, launches: 0 },
    stickers: [],
    stickersSeen: [],
    generation: 1,
    santas: [],
    traits: zeroBy(TRAITS),
    lang: 'zh-TW',
    nickname: '',
  };
}

/** A new game, keeping only the language chosen in an older save (which is then removed). */
function freshMetaFromOldSave(): Meta {
  const meta = newMeta();
  for (const key of OLD_SAVE_KEYS) {
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    try {
      const lang = (JSON.parse(raw) as Partial<Meta>).lang;
      if (lang === 'zh-TW' || lang === 'en') meta.lang = lang;
    } catch {
      // Unreadable old save: just drop it.
    }
    localStorage.removeItem(key);
  }
  return meta;
}

export function loadMeta(): Meta {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshMetaFromOldSave();
    return normalizeMeta(JSON.parse(raw) as Partial<Meta>);
  } catch {
    return newMeta();
  }
}

/** Fill in fields that older saves (local or cloud) don't have yet. */
export function normalizeMeta(saved: Partial<Meta> & { parents?: Record<string, number> }): Meta {
  const base = newMeta();
  const { parents, ...rest } = saved;
  const meta: Meta = {
    ...base,
    ...rest,
    upgrades: { ...base.upgrades, ...saved.upgrades },
    rocket: { ...base.rocket, ...saved.rocket },
    stats: { ...base.stats, ...saved.stats },
    cohorts: [...(saved.cohorts ?? [])],
    stickers: [...(saved.stickers ?? [])],
    // Saves from before "new" markers: treat what they already have as seen.
    stickersSeen: [...(saved.stickersSeen ?? saved.stickers ?? [])],
    santas: [...(saved.santas ?? [])],
    traits: { ...base.traits, ...saved.traits },
  };
  // Saves from before lifetime launch counts.
  if (!saved.stats?.launches && meta.launches) meta.stats.launches = meta.launches;
  // Saves from before rockets: everything delivered so far counts toward the first launch.
  if (saved.cycleGifts === undefined) meta.cycleGifts = meta.stats.totalGifts;
  // Before life stages, grown-ups were kept as a plain count per region. They become
  // parents who grew up this year, so they help for a few more years before retiring.
  if (parents) {
    const year = meta.year - growYears(meta);
    for (const [region, count] of Object.entries(parents)) {
      if (count > 0) meta.cohorts.push({ year, region: region as RegionId, count });
    }
  }
  return meta;
}

export function saveMeta(meta: Meta) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(meta));
  } catch {
    // Storage full or blocked (private mode). The game still works for this session.
  }
}

export function clearSave() {
  localStorage.removeItem(SAVE_KEY);
}

export function metaCost(meta: Meta, id: MetaId): number | null {
  const def = META_UPGRADES.find((m) => m.id === id)!;
  const lvl = meta.upgrades[id];
  if (lvl >= def.max) return null;
  return Math.ceil(def.baseCost * Math.pow(def.growth, lvl));
}

export function buyMeta(meta: Meta, id: MetaId): boolean {
  const cost = metaCost(meta, id);
  if (cost === null || meta.belief < cost) return false;
  meta.belief -= cost;
  meta.upgrades[id]++;
  saveMeta(meta);
  return true;
}

export function nextRegion(meta: Meta) {
  return EARTH_REGIONS[meta.unlocked] ?? null;
}

/** Belief needed to reach a region (explorer Santas pay less). */
export function regionCost(meta: Meta, r: { unlockCost: number }): number {
  return Math.ceil(r.unlockCost * Math.pow(0.5, meta.traits.explorer));
}

export function unlockRegion(meta: Meta): boolean {
  const r = nextRegion(meta);
  if (!r) return false;
  const cost = regionCost(meta, r);
  if (meta.belief < cost) return false;
  meta.belief -= cost;
  meta.unlocked++;
  saveMeta(meta);
  return true;
}

export function growYears(meta: Meta): number {
  return BASE_GROW_YEARS - meta.upgrades.growUp;
}

export type Stage = 'child' | 'parent' | 'elder' | 'retired';

/** Where a cohort is in life in the given year (by default, the coming Christmas Eve). */
export function stageOf(meta: Meta, c: Cohort, year = meta.year): Stage {
  const age = year - c.year;
  const grow = growYears(meta);
  if (age < grow) return 'child';
  if (age < grow + PARENT_YEARS) return 'parent';
  if (age < grow + PARENT_YEARS + ELDER_YEARS) return 'elder';
  return 'retired';
}

/** How many people are at each stage, per region. */
export function census(meta: Meta): Record<Exclude<Stage, 'retired'>, Record<RegionId, number>> {
  const out = { child: zeroBy(REGION_IDS), parent: zeroBy(REGION_IDS), elder: zeroBy(REGION_IDS) };
  for (const c of meta.cohorts) {
    const stage = stageOf(meta, c);
    if (stage !== 'retired') out[stage][c.region] += c.count;
  }
  return out;
}

function sum(rec: Record<string, number>): number {
  return Object.values(rec).reduce((a, b) => a + b, 0);
}

export function totalParents(meta: Meta): number {
  return sum(census(meta).parent);
}

export function totalElders(meta: Meta): number {
  return sum(census(meta).elder);
}

export function unlockedRegions(meta: Meta): RegionId[] {
  const ids = EARTH_REGIONS.slice(0, meta.unlocked).map((r) => r.id);
  if (meta.launches > 0) ids.push('moon');
  return ids;
}

function regionDef(id: RegionId) {
  return REGIONS.find((r) => r.id === id)!;
}

// ================= Rocket launch =================

export function rocketCost(meta: Meta, id: RocketId): number | null {
  const def = ROCKET_UPGRADES.find((r) => r.id === id)!;
  const lvl = meta.rocket[id];
  if (lvl >= def.max) return null;
  return Math.ceil(def.baseCost * Math.pow(def.growth, lvl));
}

export function buyRocket(meta: Meta, id: RocketId): boolean {
  const cost = rocketCost(meta, id);
  if (cost === null || meta.stardust < cost) return false;
  meta.stardust -= cost;
  meta.rocket[id]++;
  saveMeta(meta);
  return true;
}

/** Stardust a launch would give right now (0 until the launch requirement is met). */
export function launchReward(meta: Meta): number {
  if (!canLaunch(meta)) return 0;
  return Math.floor(Math.sqrt(meta.cycleGifts / STARDUST_DIVISOR) * Math.pow(1.5, meta.traits.stargazer));
}

export function canLaunch(meta: Meta): boolean {
  return meta.unlocked >= EARTH_REGIONS.length && meta.cycleGifts >= LAUNCH_MIN_GIFTS;
}

/** Earth regions unlocked for free after a launch (star map). */
function startRegions(meta: Meta): number {
  return Math.min(EARTH_REGIONS.length, 2 + meta.rocket.starMap);
}

/**
 * Launch the rocket: Earth starts over (belief, workshop, regions, everyone on the roster),
 * stardust and rocket upgrades stay, and time keeps moving forward.
 */
export function launch(meta: Meta): number {
  const reward = launchReward(meta);
  if (!reward) return 0;
  meta.stardust += reward;
  meta.launches++;
  meta.stats.launches++;
  meta.cycleGifts = 0;
  meta.belief = seedBelief(meta);
  meta.upgrades = zeroBy(META_UPGRADES.map((m) => m.id));
  meta.unlocked = startRegions(meta);
  meta.cohorts = [];
  saveMeta(meta);
  return reward;
}

/** Belief given at the start of each new Earth after a launch. */
export function seedBelief(meta: Meta): number {
  return meta.rocket.beliefSeed ? BELIEF_SEED_BASE * Math.pow(5, meta.rocket.beliefSeed) : 0;
}

/** All gift delivery is multiplied by this (stardust blessing). */
export function stardustMult(meta: Meta): number {
  return 1 + STARDUST_BLESS * meta.rocket.stardustBless;
}

// ================= Santa succession =================

export function canRetire(meta: Meta): boolean {
  return meta.launches >= SUCCESSION_LAUNCHES;
}

/** Pick an heir from the children on the roster (or a stand-in) and the traits they may bring. */
export function heirOptions(meta: Meta, names: string[]): { heir: Omit<Santa, 'since' | 'trait'>; traits: TraitId[] } {
  // A grown-up who got a gift as a little kid some 18 to 30 years ago (or in the very first year).
  const region = EARTH_REGIONS[Math.floor(Math.random() * EARTH_REGIONS.length)].id;
  const giftYear = Math.max(START_YEAR, meta.year - 18 - Math.floor(Math.random() * 13));
  const pool = [...TRAITS];
  const traits: TraitId[] = [];
  while (traits.length < TRAIT_CHOICES) traits.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return {
    heir: { name: names[Math.floor(Math.random() * names.length)], region, giftYear },
    traits,
  };
}

/**
 * The Santa on duty retires and the heir takes over with a new trait. Everything but the
 * family's traits, stickers, records and the passing of time starts over, rockets included.
 */
export function retire(meta: Meta, heir: Omit<Santa, 'since' | 'trait'>, trait: TraitId) {
  if (!canRetire(meta)) return;
  meta.generation++;
  meta.santas.push({ ...heir, since: meta.year, trait });
  meta.traits[trait]++;
  meta.belief = 0;
  meta.upgrades = zeroBy(META_UPGRADES.map((m) => m.id));
  meta.unlocked = 2;
  meta.cohorts = [];
  meta.launches = 0;
  meta.stardust = 0;
  meta.rocket = zeroBy(ROCKET_UPGRADES.map((r) => r.id));
  meta.cycleGifts = 0;
  saveMeta(meta);
}

/** Everything that multiplies all gift delivery: stardust blessing and stickers. */
export function deliveryMult(meta: Meta): number {
  return stardustMult(meta) * (1 + STICKER_BONUS * meta.stickers.length);
}

// ================= One Christmas Eve (not saved) =================

export interface Mods {
  clickMult: number;
  clickAdd: number;
  autoMult: number;
  elfMult: number;
  starMult: number;
  parentMult: number;
  costMult: number;
  snowball: number;
  speedMult: number;
}

export interface Run {
  year: number;
  /** Seconds since the night started (only advances while not paused). */
  t: number;
  /** Night band center, as a fraction of map width. Moves right to left. */
  band: number;
  bandStart: number;
  bandEnd: number;
  /** Map widths per second. */
  speed: number;
  regions: RegionId[];
  /** Parent helpers in each region tonight. */
  parents: Record<RegionId, number>;
  pop: Record<RegionId, number>;
  remaining: Record<RegionId, number>;
  delivered: Record<RegionId, number>;
  gifts: number;
  /** Taps that delivered something tonight. */
  taps: number;
  stars: number;
  owned: Record<ProducerId, number>;
  /** Helpers that come for free at the start of the night (they don't raise prices). */
  free: Record<ProducerId, number>;
  sackLevel: number;
  cards: CardId[];
  mods: Mods;
  cardPointsLeft: number[];
  ended: boolean;
}

export function startRun(meta: Meta): Run {
  const regions = unlockedRegions(meta);
  const xs = regions.filter((id) => !regionDef(id).space).map((id) => GEO[id].cx);
  const east = Math.max(...xs);
  const west = Math.min(...xs);
  const sweep = BASE_SWEEP_SECONDS * Math.pow(1.125, meta.upgrades.longNight);
  const yearsIn = meta.year - START_YEAR;
  const pop = zeroBy(REGION_IDS);
  const parents = census(meta).parent;
  for (const id of regions) {
    const def = regionDef(id);
    const base = def.basePop * Math.pow(POP_GROWTH, yearsIn) * (id === 'moon' ? Math.pow(2, meta.rocket.rabbitVillage) * Math.pow(3, meta.traits.moonFriend) : 1);
    pop[id] = Math.floor(base + parents[id] * (KIDS_PER_PARENT + FAMILY_TREE_KIDS * meta.rocket.familyTree));
  }
  return {
    year: meta.year,
    t: 0,
    bandStart: east + NIGHT_BAND / 2 - 0.01,
    band: east + NIGHT_BAND / 2 - 0.01,
    bandEnd: west - NIGHT_BAND / 2,
    speed: (1 + NIGHT_BAND) / sweep,
    regions,
    parents,
    pop,
    remaining: { ...pop },
    delivered: zeroBy(REGIONS.map((r) => r.id)),
    gifts: 0,
    taps: 0,
    stars: 0,
    owned: zeroBy(PRODUCERS.map((p) => p.id)),
    free: { ...zeroBy(PRODUCERS.map((p) => p.id)), elf: meta.upgrades.startElves * 2, reindeer: meta.upgrades.reindeerFarm },
    sackLevel: 0,
    cards: [],
    mods: {
      clickMult: 1,
      clickAdd: 0,
      autoMult: 1,
      elfMult: 1,
      starMult: 1,
      parentMult: 1,
      costMult: 1,
      snowball: 0,
      speedMult: 1,
    },
    cardPointsLeft: [...CARD_POINTS],
    ended: false,
  };
}

export function progress(run: Run): number {
  return Math.min(1, (run.bandStart - run.band) / (run.bandStart - run.bandEnd));
}

/** Seconds left until dawn at the current speed. */
export function secondsLeft(run: Run): number {
  return Math.max(0, (run.band - run.bandEnd) / (run.speed * run.mods.speedMult));
}

/** How dark it is over map x (0..1): 1 inside the night band, fading at the edges. */
export function nightness(run: Run, x: number): number {
  const d = Math.abs(x - run.band) - NIGHT_BAND / 2;
  return Math.max(0, Math.min(1, 1 - d / 0.05));
}

export function isNight(run: Run, id: RegionId): boolean {
  if (regionDef(id).space) return !run.ended;
  return Math.abs(GEO[id].cx - run.band) <= NIGHT_BAND / 2;
}

export function activeRegions(run: Run): RegionId[] {
  return run.regions.filter((id) => isNight(run, id) && run.remaining[id] >= 1);
}

export function clickPower(meta: Meta, run: Run): number {
  const base = 1 + meta.upgrades.glove + run.mods.clickAdd;
  return base * Math.pow(2, run.sackLevel) * run.mods.clickMult * deliveryMult(meta) * Math.pow(2, meta.traits.warmHands);
}

export function producerRate(meta: Meta, run: Run, id: ProducerId): number {
  const def = PRODUCERS.find((p) => p.id === id)!;
  const mult = (1 + 0.25 * meta.upgrades.elfGuild) * run.mods.autoMult * (id === 'elf' ? run.mods.elfMult : 1);
  return def.rate * mult * deliveryMult(meta) * Math.pow(1.5, meta.traits.elfFriend);
}

export function autoRate(meta: Meta, run: Run): number {
  return PRODUCERS.reduce((sum, p) => {
    const count = run.owned[p.id] + run.free[p.id];
    return sum + count * producerRate(meta, run, p.id);
  }, 0);
}

export function parentRate(meta: Meta, run: Run, id: RegionId): number {
  return run.parents[id] * PARENT_RATE * (1 + 0.25 * meta.upgrades.parentClass) * run.mods.parentMult * deliveryMult(meta) * Math.pow(2, meta.traits.bigFamily);
}

/** Price multiplier for the night shop: blessing cards and the toy production line. */
function shopDiscount(meta: Meta, run: Run): number {
  return run.mods.costMult * Math.pow(TOY_LINE_DISCOUNT, meta.upgrades.toyLine);
}

export function producerCost(meta: Meta, run: Run, id: ProducerId): number {
  const def = PRODUCERS.find((p) => p.id === id)!;
  return Math.ceil(def.baseCost * Math.pow(COST_GROWTH, run.owned[id]) * shopDiscount(meta, run));
}

export function sackCost(meta: Meta, run: Run): number {
  return Math.ceil(SACK_BASE_COST * Math.pow(SACK_COST_GROWTH, run.sackLevel) * shopDiscount(meta, run));
}

export function buyProducer(meta: Meta, run: Run, id: ProducerId): boolean {
  const cost = producerCost(meta, run, id);
  if (run.stars < cost) return false;
  run.stars -= cost;
  run.owned[id]++;
  return true;
}

export function buySack(meta: Meta, run: Run): boolean {
  const cost = sackCost(meta, run);
  if (run.stars < cost) return false;
  run.stars -= cost;
  run.sackLevel++;
  return true;
}

function deliver(meta: Meta, run: Run, id: RegionId, amount: number): number {
  const n = Math.min(amount, run.remaining[id]);
  if (n <= 0) return 0;
  run.remaining[id] -= n;
  run.delivered[id] += n;
  run.gifts += n;
  run.stars += n * (1 + 0.2 * meta.upgrades.starMagic) * run.mods.starMult;
  return n;
}

/**
 * The next region the night will reach that still has children waiting,
 * and how many seconds until it gets there. Null when no such region is left tonight.
 */
export function upcomingRegion(run: Run): { id: RegionId; seconds: number } | null {
  const edge = run.band - NIGHT_BAND / 2;
  let best: RegionId | null = null;
  for (const id of run.regions) {
    if (run.remaining[id] < 1 || regionDef(id).space || GEO[id].cx >= edge) continue;
    if (!best || GEO[id].cx > GEO[best].cx) best = id;
  }
  if (!best) return null;
  return { id: best, seconds: (edge - GEO[best].cx) / (run.speed * run.mods.speedMult) };
}

/** The night region with the most children still waiting, if any. */
export function bestTarget(run: Run): RegionId | null {
  let best: RegionId | null = null;
  for (const id of activeRegions(run)) if (!best || run.remaining[id] > run.remaining[best]) best = id;
  return best;
}

/** Deliver one tap's worth of gifts. Returns the region and amount actually delivered. */
export function tap(meta: Meta, run: Run, target: RegionId | null): { region: RegionId; amount: number; lucky: boolean } | null {
  const region = target && activeRegions(run).includes(target) ? target : bestTarget(run);
  if (!region) return null;
  let power = clickPower(meta, run);
  const lucky = run.mods.snowball > 0 && Math.random() < run.mods.snowball;
  if (lucky) power *= 10;
  run.taps++;
  return { region, amount: deliver(meta, run, region, power), lucky };
}

/** Advance the night by dt seconds. Returns 'card' when a card choice is due. */
export function tick(meta: Meta, run: Run, dt: number): 'card' | 'end' | null {
  if (run.ended) return null;
  run.t += dt;
  run.band -= run.speed * run.mods.speedMult * dt;

  const active = activeRegions(run);
  // Parent helpers work only in their own region.
  for (const id of active) deliver(meta, run, id, parentRate(meta, run, id) * dt);
  // Elves and friends spread out over all night regions, by how many kids are waiting.
  const auto = autoRate(meta, run) * dt;
  const waiting = active.reduce((s, id) => s + run.remaining[id], 0);
  if (auto > 0 && waiting > 0) {
    for (const id of active) deliver(meta, run, id, (auto * run.remaining[id]) / waiting);
  }

  if (run.band <= run.bandEnd) {
    run.ended = true;
    return 'end';
  }
  if (run.cardPointsLeft.length && progress(run) >= run.cardPointsLeft[0]) {
    run.cardPointsLeft.shift();
    return 'card';
  }
  return null;
}

export function drawCards(meta: Meta): CardId[] {
  const n = 3 + meta.upgrades.luckySnow + meta.traits.lucky;
  const pool = [...CARDS];
  const out: CardId[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}

export function applyCard(run: Run, card: CardId) {
  const m = run.mods;
  run.cards.push(card);
  switch (card) {
    case 'cocoa':
      m.clickMult *= 2;
      break;
    case 'tailwind':
      m.autoMult *= 1.5;
      break;
    case 'snowball':
      m.snowball = Math.min(0.5, m.snowball + 0.15);
      break;
    case 'overtime':
      m.elfMult *= 2;
      break;
    case 'starlight':
      m.starMult *= 1.5;
      break;
    case 'babyBoom':
      for (const id of run.regions) {
        const extra = Math.floor(run.pop[id] * 0.3);
        run.pop[id] += extra;
        run.remaining[id] += extra;
      }
      break;
    case 'parentsNight':
      m.parentMult *= 2;
      break;
    case 'discount':
      m.costMult *= 0.75;
      break;
    case 'slowTime':
      m.speedMult *= 0.8;
      break;
    case 'bigSack':
      m.clickAdd += 5;
      break;
  }
}

export interface NightResult {
  gifts: number;
  /** All belief earned tonight, stories included. */
  belief: number;
  fullRegions: number;
  fullBonus: number;
  /** Grandparents who told stories tonight, and the belief they brought. */
  elders: number;
  storyBelief: number;
  /** Extra belief from the post office. */
  postBonus: number;
  /** Children who became parents, parents who became grandparents, grandparents who retired. */
  grown: number;
  aged: number;
  retired: number;
  newBest: boolean;
  nextYear: number;
}

/** Close the night: earn belief, record children, move time forward one year. */
export function finishRun(meta: Meta, run: Run): NightResult {
  const gifts = Math.floor(run.gifts);
  const fullRegions = run.regions.filter((id) => run.pop[id] > 0 && run.remaining[id] < 1).length;
  const fullBonus = fullRegions * FULL_REGION_BONUS;
  const elders = totalElders(meta);
  const storyBelief = Math.floor(elders * ELDER_BELIEF * Math.pow(3, meta.traits.storyteller));
  const postBonus = Math.floor((Math.floor(gifts / GIFTS_PER_BELIEF) + fullBonus + storyBelief) * POST_OFFICE_BONUS * meta.upgrades.postOffice);
  const belief = Math.floor(gifts / GIFTS_PER_BELIEF) + fullBonus + storyBelief + postBonus;

  meta.belief += belief;
  const newBest = gifts > meta.stats.bestNight;
  meta.stats.bestNight = Math.max(meta.stats.bestNight, gifts);
  meta.stats.totalGifts += gifts;
  meta.cycleGifts += gifts;
  meta.stats.nights++;
  meta.stats.taps += run.taps;

  for (const id of run.regions) {
    const count = Math.floor(run.delivered[id]);
    if (count > 0) meta.cohorts.push({ year: run.year, region: id, count });
  }

  meta.year++;
  let grown = 0;
  let aged = 0;
  let retired = 0;
  meta.cohorts = meta.cohorts.filter((c) => {
    const before = stageOf(meta, c, meta.year - 1);
    const now = stageOf(meta, c);
    if (now === before) return true;
    if (now === 'parent') grown += c.count;
    else if (now === 'elder') aged += c.count;
    else if (now === 'retired') retired += c.count;
    return now !== 'retired';
  });

  saveMeta(meta);
  return { gifts, belief, fullRegions, fullBonus, elders, storyBelief, postBonus, grown, aged, retired, newBest, nextYear: meta.year };
}
