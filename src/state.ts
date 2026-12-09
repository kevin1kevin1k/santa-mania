import {
  BASE_GROW_YEARS,
  BASE_SWEEP_SECONDS,
  CARDS,
  CARD_POINTS,
  COST_GROWTH,
  FULL_REGION_BONUS,
  GIFTS_PER_BELIEF,
  KIDS_PER_PARENT,
  META_UPGRADES,
  NIGHT_BAND,
  PARENT_RATE,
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
} from './config';
import type { Lang } from './i18n';
import { GEO } from './map';

// ================= Permanent progress (saved) =================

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
  /** How many regions (in REGIONS order) are unlocked. */
  unlocked: number;
  parents: Record<RegionId, number>;
  /** Children who got gifts and have not grown up yet. */
  cohorts: Cohort[];
  stats: { bestNight: number; totalGifts: number; nights: number };
  lang: Lang;
  /** Name shown on the leaderboard. Empty until the player picks one. */
  nickname: string;
}

// Bump these to give every player a fresh start (the server data is wiped separately).
/** Saves from an older version are not loaded, locally or from the cloud. */
export const SAVE_VERSION = 2;
const SAVE_KEY = 'santa-mania-save-v2';
const OLD_SAVE_KEYS = ['santa-mania-save-v1'];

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
    parents: zeroBy(REGIONS.map((r) => r.id)),
    cohorts: [],
    stats: { bestNight: 0, totalGifts: 0, nights: 0 },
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
    const saved = JSON.parse(raw) as Partial<Meta>;
    const base = newMeta();
    // Merge so that saves from older versions pick up new fields.
    return {
      ...base,
      ...saved,
      upgrades: { ...base.upgrades, ...saved.upgrades },
      parents: { ...base.parents, ...saved.parents },
      stats: { ...base.stats, ...saved.stats },
    };
  } catch {
    return newMeta();
  }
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
  return REGIONS[meta.unlocked] ?? null;
}

export function unlockRegion(meta: Meta): boolean {
  const r = nextRegion(meta);
  if (!r || meta.belief < r.unlockCost) return false;
  meta.belief -= r.unlockCost;
  meta.unlocked++;
  saveMeta(meta);
  return true;
}

export function growYears(meta: Meta): number {
  return BASE_GROW_YEARS - meta.upgrades.growUp;
}

export function totalParents(meta: Meta): number {
  return Object.values(meta.parents).reduce((a, b) => a + b, 0);
}

export function unlockedRegions(meta: Meta): RegionId[] {
  return REGIONS.slice(0, meta.unlocked).map((r) => r.id);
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
  pop: Record<RegionId, number>;
  remaining: Record<RegionId, number>;
  delivered: Record<RegionId, number>;
  gifts: number;
  stars: number;
  owned: Record<ProducerId, number>;
  freeElves: number;
  sackLevel: number;
  cards: CardId[];
  mods: Mods;
  cardPointsLeft: number[];
  ended: boolean;
}

export function startRun(meta: Meta): Run {
  const regions = unlockedRegions(meta);
  const xs = regions.map((id) => GEO[id].cx);
  const east = Math.max(...xs);
  const west = Math.min(...xs);
  const sweep = BASE_SWEEP_SECONDS * Math.pow(1.125, meta.upgrades.longNight);
  const yearsIn = meta.year - START_YEAR;
  const pop = zeroBy(REGIONS.map((r) => r.id));
  for (const id of regions) {
    const def = REGIONS.find((r) => r.id === id)!;
    pop[id] = Math.floor(def.basePop * Math.pow(POP_GROWTH, yearsIn) + meta.parents[id] * KIDS_PER_PARENT);
  }
  return {
    year: meta.year,
    t: 0,
    bandStart: east + NIGHT_BAND / 2 - 0.01,
    band: east + NIGHT_BAND / 2 - 0.01,
    bandEnd: west - NIGHT_BAND / 2,
    speed: (1 + NIGHT_BAND) / sweep,
    regions,
    pop,
    remaining: { ...pop },
    delivered: zeroBy(REGIONS.map((r) => r.id)),
    gifts: 0,
    stars: 0,
    owned: zeroBy(PRODUCERS.map((p) => p.id)),
    freeElves: meta.upgrades.startElves * 2,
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
  return Math.abs(GEO[id].cx - run.band) <= NIGHT_BAND / 2;
}

export function activeRegions(run: Run): RegionId[] {
  return run.regions.filter((id) => isNight(run, id) && run.remaining[id] >= 1);
}

export function clickPower(meta: Meta, run: Run): number {
  const base = 1 + meta.upgrades.glove + run.mods.clickAdd;
  return base * Math.pow(2, run.sackLevel) * run.mods.clickMult;
}

export function producerRate(meta: Meta, run: Run, id: ProducerId): number {
  const def = PRODUCERS.find((p) => p.id === id)!;
  const mult = (1 + 0.25 * meta.upgrades.elfGuild) * run.mods.autoMult * (id === 'elf' ? run.mods.elfMult : 1);
  return def.rate * mult;
}

export function autoRate(meta: Meta, run: Run): number {
  return PRODUCERS.reduce((sum, p) => {
    const count = run.owned[p.id] + (p.id === 'elf' ? run.freeElves : 0);
    return sum + count * producerRate(meta, run, p.id);
  }, 0);
}

export function parentRate(meta: Meta, run: Run, id: RegionId): number {
  return meta.parents[id] * PARENT_RATE * (1 + 0.5 * meta.upgrades.parentClass) * run.mods.parentMult;
}

export function producerCost(run: Run, id: ProducerId): number {
  const def = PRODUCERS.find((p) => p.id === id)!;
  return Math.ceil(def.baseCost * Math.pow(COST_GROWTH, run.owned[id]) * run.mods.costMult);
}

export function sackCost(run: Run): number {
  return Math.ceil(SACK_BASE_COST * Math.pow(SACK_COST_GROWTH, run.sackLevel) * run.mods.costMult);
}

export function buyProducer(run: Run, id: ProducerId): boolean {
  const cost = producerCost(run, id);
  if (run.stars < cost) return false;
  run.stars -= cost;
  run.owned[id]++;
  return true;
}

export function buySack(run: Run): boolean {
  const cost = sackCost(run);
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
    if (run.remaining[id] < 1 || GEO[id].cx >= edge) continue;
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
  const n = 3 + meta.upgrades.luckySnow;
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
  belief: number;
  fullRegions: number;
  fullBonus: number;
  grown: number;
  newBest: boolean;
  nextYear: number;
}

/** Close the night: earn belief, record children, move time forward one year. */
export function finishRun(meta: Meta, run: Run): NightResult {
  const gifts = Math.floor(run.gifts);
  const fullRegions = run.regions.filter((id) => run.pop[id] > 0 && run.remaining[id] < 1).length;
  const fullBonus = fullRegions * FULL_REGION_BONUS;
  const belief = Math.floor(gifts / GIFTS_PER_BELIEF) + fullBonus;

  meta.belief += belief;
  const newBest = gifts > meta.stats.bestNight;
  meta.stats.bestNight = Math.max(meta.stats.bestNight, gifts);
  meta.stats.totalGifts += gifts;
  meta.stats.nights++;

  for (const id of run.regions) {
    const count = Math.floor(run.delivered[id]);
    if (count > 0) meta.cohorts.push({ year: run.year, region: id, count });
  }

  meta.year++;
  let grown = 0;
  const years = growYears(meta);
  meta.cohorts = meta.cohorts.filter((c) => {
    if (meta.year - c.year < years) return true;
    meta.parents[c.region] += c.count;
    grown += c.count;
    return false;
  });

  saveMeta(meta);
  return { gifts, belief, fullRegions, fullBonus, grown, newBest, nextYear: meta.year };
}
