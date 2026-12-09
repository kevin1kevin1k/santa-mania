// Balance check: plays many nights with a simple greedy bot and prints how the numbers grow.
// Usage: npm run sim -- [taps per second = 5] [nights = 80]
import { META_UPGRADES, PRODUCERS, ROCKET_UPGRADES, type CardId } from '../src/config';
import * as S from '../src/state';
import { checkStickers } from '../src/stickers';

const TAPS = Number(process.argv[2] ?? 5);
const NIGHTS = Number(process.argv[3] ?? 80);
const CARD_PRIORITY: CardId[] = ['cocoa', 'overtime', 'tailwind', 'starlight', 'babyBoom', 'parentsNight', 'bigSack', 'discount', 'snowball', 'slowTime'];

const meta = S.newMeta();
let minutes = 0;
let spentStardust = 0;
for (let n = 1; n <= NIGHTS; n++) {
  const run = S.startRun(meta);
  const dt = 0.1;
  let taps = 0;
  while (!run.ended) {
    for (taps += TAPS * dt; taps >= 1; taps--) S.tap(meta, run, null);
    if (S.tick(meta, run, dt) === 'card') {
      meta.stats.wishes++;
      const pick = S.drawCards(meta).sort((a, b) => CARD_PRIORITY.indexOf(a) - CARD_PRIORITY.indexOf(b))[0];
      S.applyCard(run, pick);
    }
    // Buy whatever adds the most gifts per second per star.
    for (let k = 0; k < 50; k++) {
      let best = PRODUCERS[0].id;
      let bestValue = 0;
      for (const p of PRODUCERS) {
        const value = S.producerRate(meta, run, p.id) / S.producerCost(meta, run, p.id);
        if (value > bestValue) [best, bestValue] = [p.id, value];
      }
      const sackValue = (S.clickPower(meta, run) * TAPS) / S.sackCost(meta, run);
      if (!(sackValue > bestValue ? S.buySack(meta, run) : S.buyProducer(meta, run, best))) break;
    }
  }
  const pop = run.regions.reduce((s, id) => s + run.pop[id], 0);
  const r = S.finishRun(meta, run);
  checkStickers(meta, run);
  minutes += run.t / 60;
  // Spend belief: new regions first, then the cheapest upgrade.
  for (;;) {
    if (S.nextRegion(meta) && S.unlockRegion(meta)) continue;
    const costs = META_UPGRADES.map((m) => [m.id, S.metaCost(meta, m.id)] as const).filter(([, c]) => c !== null);
    costs.sort((a, b) => a[1]! - b[1]!);
    if (!costs.length || !S.buyMeta(meta, costs[0][0])) break;
  }
  // Launch once the rocket pays at least double the stardust collected so far.
  const reward = S.launchReward(meta);
  if (reward && reward >= Math.max(10, 2 * meta.stardust + spentStardust)) {
    S.launch(meta);
    console.log(`  >> night ${n} (${minutes.toFixed(0)} min): launch #${meta.launches}, +${reward} stardust`);
    for (;;) {
      const costs = ROCKET_UPGRADES.map((r) => [r.id, S.rocketCost(meta, r.id)] as const).filter(([, c]) => c !== null);
      costs.sort((a, b) => a[1]! - b[1]!);
      if (!costs.length || !S.buyRocket(meta, costs[0][0])) break;
      spentStardust += costs[0][1]!;
    }
  }
  // Hand over to the next Santa as soon as possible, with a random trait.
  if (S.canRetire(meta)) {
    const { heir, traits } = S.heirOptions(meta, ['Heir']);
    S.retire(meta, heir, traits[0]);
    spentStardust = 0;
    console.log(`  ** night ${n} (${minutes.toFixed(0)} min): Santa no. ${meta.generation} takes over with ${traits[0]}`);
  }
  if (n <= 10 || n % 10 === 0) {
    const e = (x: number) => (x < 1e6 ? String(Math.floor(x)) : x.toExponential(1));
    console.log(
      `night ${n} (${run.t.toFixed(0)}s, ${minutes.toFixed(0)} min played): kids ${e(pop)}, gifts ${e(r.gifts)} (${Math.round((r.gifts / pop) * 100)}%), ` +
        `belief +${e(r.belief)}, regions ${meta.unlocked}, parents ${e(S.totalParents(meta))}, levels ${Object.values(meta.upgrades).join('/')}`,
    );
  }
}
