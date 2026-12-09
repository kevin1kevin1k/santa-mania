// The sticker book: achievements that stay forever and each give a small bonus.

import { EARTH_REGIONS } from './config';
import type { IconName } from './sprites';
import { totalElders, totalParents, type Meta, type Run } from './state';

export interface StickerDef {
  id: string;
  icon: IconName;
  /** Earned when this is true. `run` is the night being played or just finished, if any. */
  test: (meta: Meta, run: Run | null) => boolean;
}

/** Tests that look at a whole night only count once the night is over. */
const nightOver = (run: Run | null): run is Run => !!run && run.ended;

/** Taps not yet added to the lifetime count (that happens at dawn). */
const tapsTonight = (run: Run | null) => (run && !run.ended ? run.taps : 0);

export const STICKERS: StickerDef[] = [
  { id: 'firstGift', icon: 'gift', test: (m, r) => m.stats.totalGifts + (r?.gifts ?? 0) >= 1 },
  { id: 'night1k', icon: 'gift', test: (m, r) => Math.max(m.stats.bestNight, r?.gifts ?? 0) >= 1e3 },
  { id: 'night1m', icon: 'gift', test: (m, r) => Math.max(m.stats.bestNight, r?.gifts ?? 0) >= 1e6 },
  { id: 'night100m', icon: 'gift', test: (m, r) => Math.max(m.stats.bestNight, r?.gifts ?? 0) >= 1e8 },
  { id: 'night1t', icon: 'gift', test: (m, r) => Math.max(m.stats.bestNight, r?.gifts ?? 0) >= 1e12 },
  { id: 'total1b', icon: 'sack', test: (m) => m.stats.totalGifts >= 1e9 },
  { id: 'taps1k', icon: 'glove', test: (m, r) => m.stats.taps + tapsTonight(r) >= 1000 },
  { id: 'taps10k', icon: 'glove', test: (m, r) => m.stats.taps + tapsTonight(r) >= 10000 },
  { id: 'handsOff', icon: 'elf', test: (_, r) => nightOver(r) && r.taps === 0 && r.gifts >= 1000 },
  { id: 'wishes10', icon: 'star', test: (m) => m.stats.wishes >= 10 },
  { id: 'fullNight', icon: 'snow', test: (_, r) => nightOver(r) && r.regions.length >= 3 && r.regions.every((id) => r.remaining[id] < 1) },
  { id: 'allRegions', icon: 'map', test: (m) => m.unlocked >= EARTH_REGIONS.length },
  { id: 'longestNight', icon: 'moon', test: (m) => m.upgrades.longNight >= 8 },
  { id: 'firstParent', icon: 'parent', test: (m) => totalParents(m) > 0 },
  { id: 'firstElder', icon: 'heart', test: (m) => totalElders(m) > 0 },
  { id: 'timeMachine', icon: 'clock', test: (_, r) => !!r && r.owned.timeMachine > 0 },
  { id: 'year2050', icon: 'hourglass', test: (m) => m.year >= 2050 },
  { id: 'year2100', icon: 'hourglass', test: (m) => m.year >= 2100 },
  { id: 'launch1', icon: 'rocket', test: (m) => m.stats.launches >= 1 },
  { id: 'launch10', icon: 'rocket', test: (m) => m.stats.launches >= 10 },
  { id: 'gen2', icon: 'parent', test: (m) => m.generation >= 2 },
  { id: 'gen5', icon: 'parent', test: (m) => m.generation >= 5 },
  { id: 'moonFull', icon: 'rabbit', test: (_, r) => nightOver(r) && r.regions.includes('moon') && r.remaining.moon < 1 },
];

/** Award every sticker whose condition is now met. Returns the new ones (the caller saves). */
export function checkStickers(meta: Meta, run: Run | null): StickerDef[] {
  const have = new Set(meta.stickers);
  const earned = STICKERS.filter((s) => !have.has(s.id) && s.test(meta, run));
  for (const s of earned) meta.stickers.push(s.id);
  return earned;
}
