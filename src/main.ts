import './style.css';
import {
  BASE_GROW_YEARS,
  CARD_POINTS,
  ELDER_YEARS,
  PARENT_YEARS,
  FULL_REGION_BONUS,
  GIFTS_PER_BELIEF,
  META_UPGRADES,
  PRODUCERS,
  LAUNCH_MIN_GIFTS,
  REGIONS,
  ROCKET_UPGRADES,
  SHOP_START_VISIBLE,
  STICKER_BONUS,
  SUCCESSION_LAUNCHES,
  type CardId,
  type TraitId,
  type RocketId, type MetaId, type ProducerId, type RegionId } from './config';
import { fmt, fmtRate, getLang, randomNickname, setLang, t, type TextKey } from './i18n';
import {
  cleanNickname,
  currentUserId,
  ensureSession,
  fetchLeaderboard,
  loadCloudSave,
  NICKNAME_MAX,
  syncProgress,
  worldOf,
  type Leaderboard,
  type LeaderRow,
  type World,
  type SyncResult,
} from './online';
import { GEO, regionAt } from './map';
import { CANVAS_H, CANVAS_W, cellFromPointer, drawWorld, type Flash } from './render';
import { iconHtml, type IconName } from './sprites';
import { checkStickers, STICKERS, type StickerDef } from './stickers';
import {
  activeRegions,
  applyCard,
  autoRate,
  buyMeta,
  buyProducer,
  buyRocket,
  buySack,
  canLaunch,
  canRetire,
  heirOptions,
  regionCost,
  retire,
  census,
  clearSave,
  clickPower,
  drawCards,
  finishRun,
  growYears,
  isNight,
  launch,
  launchReward,
  loadMeta,
  metaCost,
  newMeta,
  nextRegion,
  normalizeMeta,
  parentRate,
  producerCost,
  producerRate,
  progress,
  rocketCost,
  sackCost,
  saveMeta,
  SAVE_VERSION,
  secondsLeft,
  startRun,
  tap,
  tick,
  stageOf,
  totalElders,
  totalParents,
  upcomingRegion,
  unlockRegion,
  unlockedRegions,
  type NightResult,
  type Run,
} from './state';

type Screen = 'title' | 'night' | 'card' | 'summary' | 'workshop' | 'launch' | 'succession';

let meta = loadMeta();
setLang(meta.lang);
let run: Run | null = null;
let screen: Screen = meta.stats.nights === 0 ? 'title' : 'workshop';
let settingsOpen = false;
let rulesOpen = false;
let leaderboardOpen = false;
let stickersOpen = false;
/** Stickers that were new when the book was opened: they keep their marker until it closes. */
let stickersNew = new Set<string>();
/** Stickers earned at the dawn that just happened, shown on the summary. */
let dawnStickers: StickerDef[] = [];
let leaderboardRows: Leaderboard | null | 'loading' = 'loading';
/** Feedback under the nickname field after the player tries to save a name. */
let nicknameStatus: '' | 'checking' | 'saved' | 'taken' | 'offline' = '';
/** The server says someone else already uses meta.nickname. */
let nicknameTaken = false;
/** What the player typed, kept across re-renders until it is saved. */
let nicknameDraft: string | null = null;
let cardChoices: CardId[] = [];
/** Rerolls left for the current blessing picker (aurora antenna). */
let rerollsLeft = 0;
/** A shooting star waiting to be tapped: night time (run.t) when it flies away. */
let wishUntil: number | null = null;
/**
 * Night seconds per real second while skipping to dawn, or 0 when not skipping.
 * Skipping just runs the night faster, so nothing the remaining seconds would bring is lost:
 * it stops for a shooting star, and again if a blessing brings new children to deliver to.
 */
let skipSpeed = 0;
/** Real time when the night became fully delivered (the skip button waits a moment after). */
let doneSince: number | null = null;
/** Real time since nobody is waiting but the night still reaches more children (auto fast-forward). */
let gapSince: number | null = null;
/** Night seconds per real second while auto-skipping the gap to the next region, or 0. */
let gapSpeed = 0;
/** When the blessing picker opened; taps on cards are ignored for CARD_LOCK_MS after it. */
let cardOpenedAt = 0;
const WISH_SECONDS = 10;
const CARD_LOCK_MS = 600;
let lastResult: NightResult | null = null;
/** Stardust from the launch that just happened, and whether it was the first one. */
let lastLaunch: { reward: number; first: boolean } | null = null;
/** The launch button was tapped once; a second tap launches. */
let launchArmed = false;
/** The retire button was tapped once; a second tap opens the succession. */
let retireArmed = false;
/** The heir waiting to take over and the traits they may bring. */
let heirOffer: ReturnType<typeof heirOptions> | null = null;
const flashes: Flash[] = [];

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('map');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d')!;
const overlay = $('overlay');
const popups = $('popups');

const PRODUCER_ICON: Record<ProducerId, IconName> = {
  elf: 'elf',
  reindeer: 'reindeer',
  sleigh: 'sleigh',
  workshop: 'workshop',
  snowman: 'snowman',
  balloon: 'balloon',
  train: 'train',
  timeMachine: 'clock',
};
const ROCKET_ICON: Record<RocketId, IconName> = {
  stardustBless: 'stardust',
  beliefSeed: 'heart',
  rabbitVillage: 'rabbit',
  familyTree: 'parent',
  starMap: 'starmap',
};
const META_ICON: Record<MetaId, IconName> = {
  glove: 'glove',
  startElves: 'elf',
  longNight: 'moon',
  starMagic: 'star',
  elfGuild: 'workshop',
  parentClass: 'parent',
  growUp: 'hourglass',
  luckySnow: 'snow',
  reindeerFarm: 'reindeer',
  toyLine: 'factory',
  postOffice: 'letter',
  aurora: 'aurora',
};

// ---------------- Static labels ----------------

function renderStaticText() {
  $('sack-icon').innerHTML = iconHtml('sack', 'icon big');
  $('wish-icon').innerHTML = iconHtml('star', 'icon big');
  $('wish-label').textContent = t('wish.tap');
  $('skip').textContent = t('skipDawn');
  $('btn-rules').setAttribute('aria-label', t('rules'));
  $('btn-settings').setAttribute('aria-label', t('settings'));
  $('tab-shop').textContent = t('tabShop');
  $('tab-regions').textContent = t('tabRegions');
  document.title = `${t('title')} ${t('subtitle')}`;
  buildShop();
  buildRegions();
}

// ---------------- Night shop ----------------

function buildShop() {
  const rows = PRODUCERS.map(
    (p, i) => `
    <button class="row ${i >= SHOP_START_VISIBLE ? 'hidden' : ''}" data-buy="${p.id}">
      ${iconHtml(PRODUCER_ICON[p.id], 'icon big')}
      <span class="row-main">
        <b>${t(`producer.${p.id}` as TextKey)}</b>
        <small data-desc></small>
      </span>
      <span class="row-side">
        <span class="cost">${iconHtml('star')}<span data-cost></span></span>
        <small data-owned></small>
      </span>
    </button>`,
  ).join('');
  $('panel-shop').innerHTML =
    rows +
    `
    <button class="row" data-buy="sack">
      ${iconHtml('sack', 'icon big')}
      <span class="row-main">
        <b>${t('shop.sack')}</b>
        <small>${t('shop.sack.desc')}</small>
      </span>
      <span class="row-side">
        <span class="cost">${iconHtml('star')}<span data-cost></span></span>
        <small data-owned></small>
      </span>
    </button>`;
}

/** How many producers are on the shelf: the first few, then one past the best one hired tonight. */
function shopVisible(r: Run): number {
  let n = SHOP_START_VISIBLE;
  PRODUCERS.forEach((p, i) => {
    if (r.owned[p.id] + r.free[p.id] > 0) n = Math.max(n, i + 2);
  });
  return Math.min(n, PRODUCERS.length);
}

function updateShop() {
  if (!run) return;
  const visible = shopVisible(run);
  PRODUCERS.forEach((p, i) => {
    $('panel-shop').querySelector(`[data-buy="${p.id}"]`)!.classList.toggle('hidden', i >= visible);
  });
  for (const el of $('panel-shop').querySelectorAll<HTMLButtonElement>('[data-buy]')) {
    const id = el.dataset.buy!;
    const isSack = id === 'sack';
    const cost = isSack ? sackCost(meta, run) : producerCost(meta, run, id as ProducerId);
    el.querySelector('[data-cost]')!.textContent = fmt(cost);
    const owned = isSack ? run.sackLevel : run.owned[id as ProducerId] + run.free[id as ProducerId];
    el.querySelector('[data-owned]')!.textContent = t('owned', { n: owned });
    if (!isSack) {
      el.querySelector('[data-desc]')!.textContent = t(`producer.${id}.desc` as TextKey, {
        n: fmtRate(producerRate(meta, run, id as ProducerId)),
      });
    }
    el.classList.toggle('poor', run.stars < cost);
  }
}

$('panel-shop').addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-buy]');
  if (!el || !run || screen !== 'night') return;
  const id = el.dataset.buy!;
  const ok = id === 'sack' ? buySack(meta, run) : buyProducer(meta, run, id as ProducerId);
  if (ok) {
    el.classList.remove('bought');
    void el.offsetWidth; // restart the animation
    el.classList.add('bought');
  }
  updateUI();
});

// ---------------- World / region list ----------------

function buildRegions() {
  $('panel-regions').innerHTML = REGIONS.map(
    (r) => `
    <div class="row region" data-region="${r.id}">
      ${iconHtml('map', 'icon big')}
      <span class="row-main">
        <b>${t(`region.${r.id}` as TextKey)} <span class="badge" data-badge></span></b>
        <small data-kids></small>
        <div class="bar"><div class="bar-fill" data-bar></div></div>
      </span>
      <span class="row-side"><small data-parents></small></span>
    </div>`,
  ).join('');
}

function updateRegions() {
  const parentsBy = run ? run.parents : census(meta).parent;
  const open = unlockedRegions(meta);
  REGIONS.forEach((r) => {
    const el = $('panel-regions').querySelector<HTMLElement>(`[data-region="${r.id}"]`)!;
    const locked = !open.includes(r.id);
    // Space regions stay secret until the rocket gets there.
    el.classList.toggle('hidden', !!r.space && locked);
    el.classList.toggle('locked', locked);
    const badge = el.querySelector('[data-badge]')!;
    const kids = el.querySelector('[data-kids]')!;
    const bar = el.querySelector<HTMLElement>('[data-bar]')!;
    const parents = el.querySelector('[data-parents]')!;
    parents.innerHTML = locked ? '' : `${iconHtml('parent')} ${fmt(parentsBy[r.id])}`;
    if (locked) {
      badge.textContent = t('regionLocked');
      badge.className = 'badge';
      kids.textContent = '';
      bar.style.width = '0%';
      return;
    }
    if (!run) {
      badge.textContent = '';
      kids.textContent = t('regionParents', { n: fmt(parentsBy[r.id]) });
      bar.style.width = '0%';
      return;
    }
    const total = run.pop[r.id];
    const left = run.remaining[r.id];
    const night = isNight(run, r.id);
    const done = left < 1;
    badge.textContent = done ? t('regionDone') : night ? t('regionNight') : t('regionDay');
    badge.className = `badge ${done ? 'done' : night ? 'night' : 'day'}`;
    kids.textContent = t('regionKids', { left: fmt(left), total: fmt(total) });
    bar.style.width = `${total ? ((total - left) / total) * 100 : 0}%`;
  });
}

// ---------------- Tabs ----------------

type Tab = 'shop' | 'regions';
/** We switched to the world tab because nobody was waiting; switch back once kids are waiting again. */
let autoWorldTab = false;
/** The world tab was already considered during the current stretch with nobody waiting. */
let idleTabDone = false;

function showTab(tab: Tab) {
  for (const b of document.querySelectorAll<HTMLElement>('.tab')) b.classList.toggle('active', b.dataset.tab === tab);
  $('panel-shop').classList.toggle('hidden', tab !== 'shop');
  $('panel-regions').classList.toggle('hidden', tab !== 'regions');
}

document.querySelector('.tabs')!.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-tab]');
  if (!el) return;
  autoWorldTab = false;
  showTab(el.dataset.tab as Tab);
});

// ---------------- Tapping ----------------

function popup(x: number, y: number, text: string, cls = '') {
  if (popups.childElementCount > 40) popups.firstElementChild?.remove();
  const el = document.createElement('div');
  el.className = `popup ${cls}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.setProperty('--dx', `${(Math.random() - 0.5) * 30}px`);
  popups.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

function regionPoint(id: RegionId): [number, number] {
  const rect = canvas.getBoundingClientRect();
  const wrap = popups.getBoundingClientRect();
  return [rect.left - wrap.left + GEO[id].cx * rect.width, rect.top - wrap.top + GEO[id].cy * rect.height];
}

/** The night is paused while settings or the rules are open. */
function paused() {
  return settingsOpen || rulesOpen;
}

function doTap(target: RegionId | null, at?: [number, number]) {
  if (!run || screen !== 'night' || paused()) return;
  const res = tap(meta, run, target);
  // Nobody is waiting anywhere: the sack is disabled and the hint says what to do.
  if (!res) return;
  flashes.push({ region: res.region, until: performance.now() + 90 });
  if (flashes.length > 20) flashes.shift();
  const [x, y] = at && res.region === target ? at : regionPoint(res.region);
  popup(x, y, `+${fmt(Math.max(1, res.amount))}`, res.lucky ? 'lucky' : '');
  updateUI();
}

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const [col, row] = cellFromPointer(canvas, e.clientX, e.clientY);
  const wrap = popups.getBoundingClientRect();
  doTap(regionAt(col, row), [e.clientX - wrap.left, e.clientY - wrap.top]);
});

$('sack').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const el = $<HTMLButtonElement>('sack');
  if (el.disabled) return;
  el.classList.remove('pressed');
  void el.offsetWidth;
  el.classList.add('pressed');
  doTap(null);
});

// ---------------- Shooting star ----------------

const wishBtn = $('wish');
wishBtn.addEventListener('pointerdown', (e) => {
  // Keep this tap away from the map underneath.
  e.preventDefault();
  e.stopPropagation();
});
wishBtn.addEventListener('click', () => {
  if (!run || screen !== 'night' || paused() || wishUntil === null) return;
  wishUntil = null;
  screen = 'card';
  cardOpenedAt = performance.now();
  renderScreen();
  updateUI();
});

function spawnWish() {
  if (!run) return;
  cardChoices = drawCards(meta);
  rerollsLeft = meta.upgrades.aurora;
  wishUntil = run.t + WISH_SECONDS;
}

function updateWish() {
  const show = !!run && screen === 'night' && wishUntil !== null;
  wishBtn.classList.toggle('hidden', !show);
  if (show) wishBtn.style.setProperty('--left', `${Math.max(0, (wishUntil! - run!.t) / WISH_SECONDS)}`);
}

// ---------------- Sack state ----------------

const SKIP_DELAY_MS = 600;
/** Aim to reach dawn in about this many real seconds when skipping. */
const SKIP_SECONDS = 1.2;
const skipBtn = $<HTMLButtonElement>('skip');
skipBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
skipBtn.addEventListener('click', () => {
  if (!run || run.ended || screen !== 'night' || paused() || wishUntil !== null) return;
  skipSpeed = Math.max(8, secondsLeft(run) / SKIP_SECONDS);
  updateUI();
});

/** Pause before the gap to the next region is skipped, so the player sees it is done here. */
const GAP_DELAY_MS = 500;
/** Aim to reach the next region in about this many real seconds. */
const GAP_SECONDS = 0.8;
/** Gaps shorter than this (night seconds) just play out. */
const GAP_MIN_SECONDS = 1;

/**
 * When everyone in the night is delivered and the night still has a region ahead,
 * run the night faster until it gets there. Like the dawn skip, this only speeds time up:
 * it stops for a shooting star and as soon as any child is waiting again.
 */
function updateGapSkip() {
  const up = run && !run.ended && screen === 'night' && !activeRegions(run).length ? upcomingRegion(run) : null;
  if (!up) {
    gapSince = null;
    gapSpeed = 0;
    return;
  }
  if (gapSince === null) gapSince = performance.now();
  if (gapSpeed > 0 || wishUntil !== null || paused()) return;
  if (up.seconds >= GAP_MIN_SECONDS && performance.now() - gapSince > GAP_DELAY_MS) {
    gapSpeed = Math.max(8, up.seconds / GAP_SECONDS);
  }
}

/** Grey out the sack when no child is waiting tonight, and say what to do instead. */
function updateSack() {
  const sack = $<HTMLButtonElement>('sack');
  const hint = $('hint');
  let label = t('sack');
  let tip = t('sackHint');
  let idle = false;
  /** Worth leaving the shop for: night is done, or the next region is a few seconds away. */
  let longWait = false;
  if (run && !run.ended && !activeRegions(run).length) {
    idle = true;
    const up = upcomingRegion(run);
    // Gaps to the next region are fast-forwarded, so only the end of the night is a long wait.
    longWait = !up;
    if (up) {
      label = t('sackWaiting');
      const region = t(`region.${up.id}` as TextKey);
      tip = gapSpeed > 0 ? t('hintSkipping', { region }) : t('hintUpcoming', { n: Math.max(1, Math.ceil(up.seconds)), region });
    } else {
      label = t('sackDone');
      const next = nextRegion(meta);
      tip = next ? t('hintUnlock', { region: t(`region.${next.id}` as TextKey) }) : t('hintAllDone');
    }
  }
  // Show the world tab while nobody is waiting, so it is clear where the night is.
  // Only once per idle stretch, so the player can still go back to the shop.
  if (longWait && !idleTabDone) {
    idleTabDone = true;
    if ($('panel-regions').classList.contains('hidden')) {
      showTab('regions');
      autoWorldTab = true;
    }
  } else if (!idle) {
    idleTabDone = false;
    if (autoWorldTab) {
      showTab('shop');
      autoWorldTab = false;
    }
  }
  const done = idle && !upcomingRegion(run!);
  if (!done) {
    doneSince = null;
    skipSpeed = 0;
  } else if (doneSince === null) doneSince = performance.now();
  // Shown a moment after the last gift, so fast taps on the sack don't hit it by accident.
  const canSkip = done && wishUntil === null && skipSpeed === 0 && performance.now() - doneSince! > SKIP_DELAY_MS;
  skipBtn.classList.toggle('hidden', !canSkip);
  sack.disabled = idle;
  hint.classList.toggle('notice', idle);
  if ($('sack-label').textContent !== label) $('sack-label').textContent = label;
  if (hint.textContent !== tip) hint.textContent = tip;
}

// ---------------- HUD ----------------

let uiTimer = 0;
let stickerTimer = 0;
function updateUI() {
  const showRun = run && (screen === 'night' || screen === 'card');
  $('hud-year').textContent = t('yearNight', { year: run?.year ?? meta.year });
  $('stat-gifts').innerHTML = `${iconHtml('gift')} ${fmt(run?.gifts ?? 0)}`;
  $('stat-stars').innerHTML = showRun
    ? `${iconHtml('star')} ${fmt(run!.stars)}`
    : `${iconHtml('heart')} ${fmt(meta.belief)}`;
  if (run) {
    $('timebar-fill').style.width = `${(1 - progress(run)) * 100}%`;
    $('timebar-label').textContent = `${t('untilDawn')} ${Math.ceil(secondsLeft(run))}s`;
    const rate = autoRate(meta, run) + run.regions.reduce((s, id) => s + (isNight(run!, id) ? parentRate(meta, run!, id) : 0), 0);
    $('sack-power').textContent = `${t('perClick', { n: fmt(clickPower(meta, run)) })} · ${t('perSec', { n: fmtRate(rate) })}`;
  } else {
    $('timebar-fill').style.width = '100%';
    $('timebar-label').textContent = '';
    $('sack-power').textContent = '';
  }
  updateSack();
  updateShop();
  updateRegions();
  updateWish();
}

// ---------------- Overlays ----------------

function showOverlay(html: string) {
  overlay.innerHTML = `<div class="modal">${html}</div>`;
  overlay.classList.remove('hidden');
}
function hideOverlay() {
  overlay.classList.add('hidden');
  overlay.innerHTML = '';
}

function unlockCardsLater() {
  const wait = Math.max(0, CARD_LOCK_MS - (performance.now() - cardOpenedAt));
  setTimeout(() => document.getElementById('cards')?.classList.remove('locked'), wait);
}

function renderScreen() {
  if (rulesOpen) return renderRules();
  if (settingsOpen) return renderSettings();
  if (leaderboardOpen) return renderLeaderboard();
  if (stickersOpen) return renderStickers();
  switch (screen) {
    case 'title':
      return showOverlay(`
        <div class="title-art">${iconHtml('gift', 'icon huge')}${iconHtml('sleigh', 'icon huge')}${iconHtml('elf', 'icon huge')}</div>
        <h1>${t('title')}</h1>
        <p class="sub">${t('subtitle')}</p>
        <p>${t('tagline')}</p>
        ${nicknameField()}
        <button class="btn primary" data-action="start" ${nicknameStatus === 'checking' ? 'disabled' : ''}>${
          nicknameStatus === 'checking' ? t('nicknameChecking') : t('startFirst')
        }</button>
        <button class="btn" data-action="rules">${t('rules')}</button>
        <button class="btn ghost" data-action="lang">${t('language')}</button>`);
    case 'night':
      return hideOverlay();
    case 'card':
      unlockCardsLater();
      return showOverlay(`
        <h2>${t('card.title')}</h2>
        <div class="cards locked" id="cards">
          ${cardChoices
            .map(
              (c) => `
            <button class="card" data-card="${c}">
              <b>${t(`card.${c}` as TextKey)}</b>
              <small>${t(`card.${c}.desc` as TextKey)}</small>
            </button>`,
            )
            .join('')}
        </div>
        ${rerollsLeft > 0 ? `<button class="btn" data-action="reroll">${iconHtml('aurora')} ${t('card.reroll')}</button>` : ''}`);
    case 'summary': {
      const r = lastResult!;
      return showOverlay(`
        <h2>${t('summary.title')}</h2>
        <p class="big-number">${iconHtml('gift', 'icon big')} ${t('summary.gifts', { n: fmt(r.gifts) })}</p>
        ${r.newBest ? `<p class="highlight">${t('summary.best')}</p>` : ''}
        <p>${iconHtml('heart')} ${t('summary.belief', { n: fmt(r.belief) })}</p>
        ${r.fullRegions ? `<p class="small">${t('summary.fullBonus', { n: r.fullRegions, b: r.fullBonus })}</p>` : ''}
        ${r.postBonus ? `<p class="small">${t('summary.post', { b: fmt(r.postBonus) })}</p>` : ''}
        ${r.storyBelief ? `<p class="small">${t('summary.stories', { n: fmt(r.elders), b: fmt(r.storyBelief) })}</p>` : ''}
        ${r.grown ? `<p class="highlight">${iconHtml('parent')} ${t('summary.grown', { n: fmt(r.grown) })}</p>` : ''}
        ${r.aged ? `<p class="small">${t('summary.aged', { n: fmt(r.aged) })}</p>` : ''}
        ${r.retired ? `<p class="small">${t('summary.retired', { n: fmt(r.retired) })}</p>` : ''}
        ${dawnStickers.map((st) => `<p class="highlight">${iconHtml(st.icon)} ${t('stickers.got', { name: t(`sticker.${st.id}` as TextKey) })}</p>`).join('')}
        <p class="small">${t('summary.nextYear', { year: r.nextYear })}</p>
        <button class="btn primary" data-action="workshop">${t('summary.continue')}</button>`);
    }
    case 'workshop':
      return renderWorkshop();
    case 'succession': {
      const { heir, traits } = heirOffer!;
      const name = escapeHtml(heir.name);
      return showOverlay(`
        <div class="title-art">${iconHtml('parent', 'icon huge')}</div>
        <h2>${t('succession.title')}</h2>
        <p>${t('succession.intro', { year: heir.giftYear, region: t(`region.${heir.region}` as TextKey), name })}</p>
        <p class="small">${t('santa.desc')}</p>
        <h3>${t('succession.pick', { name })}</h3>
        <div class="cards">
          ${traits
            .map(
              (id) => `<button class="card" data-trait="${id}">
                <b>${t(`trait.${id}` as TextKey)}${meta.traits[id] ? ` ×${meta.traits[id] + 1}` : ''}</b>
                <small>${t(`trait.${id}.desc` as TextKey)}</small>
              </button>`,
            )
            .join('')}
        </div>
        <button class="btn ghost" data-action="workshop">${t('succession.later')}</button>`);
    }
    case 'launch': {
      const l = lastLaunch!;
      return showOverlay(`
        <div class="title-art">${iconHtml('rocket', 'icon huge')}</div>
        <h2>${t('launch.title')}</h2>
        <p class="big-number">${iconHtml('stardust', 'icon big')} ${t('launch.reward', { n: fmt(l.reward) })}</p>
        ${l.first ? `<p class="highlight">${iconHtml('rabbit')} ${t('launch.moon')}</p>` : ''}
        <p class="small">${t('launch.reset', { year: meta.year })}</p>
        <button class="btn primary" data-action="workshop">${t('launch.continue')}</button>`);
    }
  }
}

function renderWorkshop() {
  const next = nextRegion(meta);
  const unlockRow = next
    ? `<button class="row ${meta.belief < regionCost(meta, next) ? 'poor' : ''}" data-action="unlock">
        ${iconHtml('map', 'icon big')}
        <span class="row-main"><b>${t('workshop.unlock', { region: t(`region.${next.id}` as TextKey) })}</b>
        <small>${t('workshop.unlock.desc')}</small></span>
        <span class="row-side"><span class="cost">${iconHtml('heart')}${fmt(regionCost(meta, next))}</span></span>
      </button>`
    : `<p class="small">${t('workshop.allUnlocked')}</p>`;
  const metaRows = META_UPGRADES.map((m) => {
    const cost = metaCost(meta, m.id);
    const lvl = meta.upgrades[m.id];
    return `<button class="row ${cost === null || meta.belief < cost ? 'poor' : ''}" data-meta="${m.id}">
        ${iconHtml(META_ICON[m.id], 'icon big')}
        <span class="row-main"><b>${t(`meta.${m.id}` as TextKey)}</b>
        <small>${t(`meta.${m.id}.desc` as TextKey)}</small></span>
        <span class="row-side">
          <span class="cost">${cost === null ? t('workshop.max') : `${iconHtml('heart')}${fmt(cost)}`}</span>
          <small>${t('workshop.level', { n: lvl })}</small>
        </span>
      </button>`;
  }).join('');
  const years = growYears(meta);
  const roster = groupCohorts()
    .map(([year, n]) => `<li>${t('workshop.rosterLine', { year, n: fmt(n), left: Math.max(1, years - (meta.year - year)) })}</li>`)
    .join('');
  showOverlay(`
    <h2>${t('workshop.title')}</h2>
    <p class="small">${t('workshop.subtitle')}</p>
    <p class="small">${iconHtml('parent')} ${santaTitle()}</p>
    <p class="big-number">${iconHtml('heart', 'icon big')} ${fmt(meta.belief)} ${t('belief')}</p>
    ${
      nicknameTaken
        ? `<p class="warn">${t('nicknameTakenNow', { name: escapeHtml(meta.nickname) })}</p>
           <button class="btn" data-action="open-settings">${t('nicknameChange')}</button>`
        : ''
    }
    <button class="btn primary" data-action="start">${t('workshop.start', { year: meta.year })}</button>
    <button class="btn" data-action="leaderboard">${iconHtml('star')} ${t('leaderboard')}</button>
    <button class="btn" data-action="stickers">${iconHtml('sticker')} ${t('stickers.open', { n: meta.stickers.length, total: STICKERS.length })}${
      unseenStickers().length ? ` <span class="new-badge">${t('stickers.newBadge', { n: unseenStickers().length })}</span>` : ''
    }</button>
    ${canLaunch(meta) ? `<p class="highlight">${iconHtml('rocket')} ${t('rocket.ready')}</p>` : ''}
    <div class="list">${unlockRow}${metaRows}</div>
    ${rocketSection()}
    ${successionSection()}
    <h3>${t('workshop.roster')}</h3>
    <p class="small">${iconHtml('parent')} ${t('workshop.parentsTotal', { n: fmt(totalParents(meta)) })}</p>
    <p class="small">${t('workshop.eldersTotal', { n: fmt(totalElders(meta)) })}</p>
    ${roster ? `<ul class="roster">${roster}</ul>` : `<p class="small">${t('workshop.rosterEmpty')}</p>`}
    <h3>${t('workshop.stats')}</h3>
    <p class="small">${t('workshop.statsLine', {
      best: fmt(meta.stats.bestNight),
      total: fmt(meta.stats.totalGifts),
      nights: meta.stats.nights,
    })}</p>`);
}

function santaTitle(): string {
  const now = meta.santas[meta.santas.length - 1];
  return t('santa.current', { gen: meta.generation, name: now ? now.name : t('santa.first') });
}

function traitList(): string {
  const owned = (Object.entries(meta.traits) as [TraitId, number][]).filter(([, n]) => n > 0);
  if (!owned.length) return t('santa.traitsNone');
  return `${t('santa.traits')}${owned.map(([id, n]) => `${t(`trait.${id}` as TextKey)}${n > 1 ? ` ×${n}` : ''}`).join('、')}`;
}

function successionSection(): string {
  if (meta.generation === 1 && meta.stats.launches === 0) return '';
  const history = meta.santas
    .map(
      (sa, i) =>
        `<li>${t('santa.line', {
          gen: i + 2,
          name: escapeHtml(sa.name),
          year: sa.giftYear,
          region: t(`region.${sa.region}` as TextKey),
          since: sa.since,
          trait: t(`trait.${sa.trait}` as TextKey),
        })}</li>`,
    )
    .join('');
  const action = canRetire(meta)
    ? `<button class="btn launch" data-action="retire">${iconHtml('parent')} ${retireArmed ? t('santa.confirm') : t('santa.retire')}</button>`
    : `<p class="small">${t('santa.locked', { need: SUCCESSION_LAUNCHES, have: meta.launches })}</p>`;
  return `
    <h3>${iconHtml('parent')} ${t('santa.title')}</h3>
    <p class="small">${santaTitle()}</p>
    <p class="small">${traitList()}</p>
    ${history ? `<ul class="roster">${history}</ul>` : ''}
    <p class="small">${t('santa.desc')}</p>
    ${action}`;
}

function rocketSection(): string {
  const everLaunched = meta.launches > 0;
  if (!everLaunched && meta.unlocked < 4) return '';
  const reward = launchReward(meta);
  const launchBlock = reward
    ? `<button class="btn launch" data-action="launch">${iconHtml('rocket')} ${
        launchArmed ? t('rocket.confirm') : t('rocket.launch', { n: fmt(reward) })
      }</button>`
    : `<p class="small">${t('rocket.locked', { need: fmt(LAUNCH_MIN_GIFTS), have: fmt(meta.cycleGifts) })}</p>`;
  const rows = everLaunched || meta.stardust > 0
    ? ROCKET_UPGRADES.map((r) => {
        const cost = rocketCost(meta, r.id);
        return `<button class="row ${cost === null || meta.stardust < cost ? 'poor' : ''}" data-rocket="${r.id}">
          ${iconHtml(ROCKET_ICON[r.id], 'icon big')}
          <span class="row-main"><b>${t(`rocketUp.${r.id}` as TextKey)}</b>
          <small>${t(`rocketUp.${r.id}.desc` as TextKey)}</small></span>
          <span class="row-side">
            <span class="cost">${cost === null ? t('workshop.max') : `${iconHtml('stardust')}${fmt(cost)}`}</span>
            <small>${t('workshop.level', { n: meta.rocket[r.id] })}</small>
          </span>
        </button>`;
      }).join('')
    : '';
  return `
    <h3>${iconHtml('rocket')} ${t('rocket.title')}</h3>
    ${everLaunched || meta.stardust > 0 ? `<p class="big-number">${iconHtml('stardust', 'icon big')} ${t('rocket.have', { n: fmt(meta.stardust) })}</p>` : ''}
    <p class="small">${t('rocket.desc')}</p>
    ${everLaunched ? '' : `<p class="small">${iconHtml('rabbit')} ${t('rocket.firstMoon')}</p>`}
    ${launchBlock}
    ${rows ? `<div class="list">${rows}</div>` : ''}`;
}

// ---------------- Sticker book ----------------

const toasts = document.createElement('div');
toasts.className = 'toasts';
document.body.appendChild(toasts);

/** Collect any stickers earned just now and announce them. */
function awardStickers() {
  const earned = checkStickers(meta, run && !run.ended ? run : null);
  if (!earned.length) return;
  saveMeta(meta);
  for (const st of earned) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `${iconHtml(st.icon, 'icon big')}<span><small>${t('stickers.new')}</small><b>${t(`sticker.${st.id}` as TextKey)}</b></span>`;
    toasts.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }
}

function unseenStickers(): string[] {
  const seen = new Set(meta.stickersSeen);
  return meta.stickers.filter((id) => !seen.has(id));
}

function renderStickers() {
  const have = new Set(meta.stickers);
  const items = STICKERS.map((st) => {
    const got = have.has(st.id);
    const fresh = stickersNew.has(st.id);
    return `<li class="sticker ${got ? 'got' : ''} ${fresh ? 'fresh' : ''}">
      ${fresh ? `<span class="new-badge">${t('stickers.newTag')}</span>` : ''}
      ${iconHtml(st.icon, 'icon big')}
      <b>${t(`sticker.${st.id}` as TextKey)}</b>
      <small>${t(`sticker.${st.id}.desc` as TextKey)}</small>
    </li>`;
  }).join('');
  showOverlay(`
    <h2>${iconHtml('sticker', 'icon big')} ${t('stickers.title')}</h2>
    <p class="small">${t('stickers.intro', { n: meta.stickers.length, total: STICKERS.length, b: Math.round(STICKER_BONUS * 100), sum: Math.round(STICKER_BONUS * 100 * meta.stickers.length) })}</p>
    <ul class="sticker-grid">${items}</ul>
    <button class="btn primary" data-action="close-stickers">${t('close')}</button>`);
}

function groupCohorts(): [number, number][] {
  const byYear = new Map<number, number>();
  for (const c of meta.cohorts) {
    if (stageOf(meta, c) === 'child') byYear.set(c.year, (byYear.get(c.year) ?? 0) + c.count);
  }
  return [...byYear.entries()].sort((a, b) => a[0] - b[0]);
}

function nicknameField(): string {
  const value = nicknameDraft ?? (meta.nickname || randomNickname());
  let note = '';
  if (nicknameStatus === 'checking') note = `<small>${t('nicknameChecking')}</small>`;
  else if (nicknameStatus === 'taken') note = `<small class="error">${t('nicknameTaken')}</small>`;
  else if (nicknameStatus === 'offline') note = `<small>${t('nicknameOffline')}</small>`;
  else if (nicknameTaken) note = `<small class="error">${t('nicknameTakenNow', { name: escapeHtml(meta.nickname) })}</small>`;
  return `<label class="field">
      <span>${t('nickname')}</span>
      <input id="nickname" type="text" maxlength="${NICKNAME_MAX}" value="${escapeHtml(value)}" autocomplete="off" enterkeyhint="done">
      <small>${t('nicknameHint')}</small>
      ${note}
    </label>`;
}

/** The cleaned-up name in the nickname field, or null when the field isn't on screen. */
function readNicknameInput(): string | null {
  const input = document.getElementById('nickname') as HTMLInputElement | null;
  if (!input) return null;
  nicknameDraft = input.value;
  return cleanNickname(input.value) || meta.nickname || randomNickname();
}

/** Switch to a new nickname. If someone else already has it, the old one is kept. */
async function changeNickname(name: string): Promise<SyncResult> {
  const prev = meta.nickname;
  meta.nickname = name;
  const res = await syncProgress(meta);
  if (res === 'taken') {
    meta.nickname = prev;
    return res;
  }
  // Offline: keep the name on this device; the next sync checks it again.
  if (res === 'ok') nicknameTaken = false;
  nicknameDraft = null;
  saveMeta(meta);
  return res;
}

/** Start a new night: fresh run state, and the bottom panel always opens on the workshop. */
function beginNight() {
  run = startRun(meta);
  wishUntil = null;
  skipSpeed = 0;
  doneSince = null;
  gapSince = null;
  gapSpeed = 0;
  autoWorldTab = false;
  idleTabDone = false;
  showTab('shop');
  screen = 'night';
}

async function startFromTitle() {
  if (nicknameStatus === 'checking') return;
  const name = readNicknameInput();
  if (name === null) return;
  nicknameStatus = 'checking';
  renderScreen();
  const res = await changeNickname(name);
  if (screen !== 'title') return;
  if (res === 'taken') {
    nicknameStatus = 'taken';
    renderScreen();
    return;
  }
  nicknameStatus = '';
  beginNight();
  renderScreen();
  updateUI();
}

async function saveNickname(thenClose: boolean) {
  if (nicknameStatus === 'checking') return;
  const name = readNicknameInput();
  if (name === null) return;
  if (thenClose && name === meta.nickname) return closeSettings();
  nicknameStatus = 'checking';
  renderScreen();
  const res = await changeNickname(name);
  if (!settingsOpen) return;
  if (res === 'taken') nicknameStatus = 'taken';
  else if (thenClose) return closeSettings();
  else nicknameStatus = res === 'ok' ? 'saved' : 'offline';
  renderScreen();
}

function closeSettings() {
  settingsOpen = false;
  resetArmed = false;
  nicknameStatus = '';
  nicknameDraft = null;
  renderScreen();
  updateUI();
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

const WORLD_ICON: Record<World, IconName> = { earth: 'planetEarth', moon: 'planetMoon' };

/** Second line of a leaderboard row: world icon, current year, rocket launches. */
function leaderDetails(r: LeaderRow): string {
  // Rows saved before the year / launches columns existed only know the number of nights.
  if (r.year == null) return t('leaderboardNights', { n: r.nights });
  const world = worldOf(r.launches);
  const parts = [
    `${iconHtml(WORLD_ICON[world])} ${t(`world.${world}`)}`,
    t('leaderboardYear', { year: r.year }),
  ];
  if (r.launches) parts.push(`${iconHtml('rocket')} ${t('leaderboardLaunches', { n: r.launches })}`);
  return parts.join(' · ');
}

function renderLeaderboard() {
  const me = currentUserId();
  let body: string;
  if (leaderboardRows === 'loading') body = `<p class="small">${t('leaderboardLoading')}</p>`;
  else if (leaderboardRows === null) body = `<p class="small">${t('leaderboardOffline')}</p>`;
  else if (!leaderboardRows.top.length) body = `<p class="small">${t('leaderboardEmpty')}</p>`;
  else {
    const row = (r: LeaderRow, rank: number) => {
      const isMe = r.user_id === me;
      return `<li class="${isMe ? 'me' : ''}">
          <span class="rank${rank >= 100 ? ' long' : ''}">${rank.toLocaleString('en-US')}</span>
          <span class="name">${escapeHtml(r.nickname)}${isMe ? ` <small>(${t('leaderboardYou')})</small>` : ''}</span>
          <span class="score">${iconHtml('gift')} ${fmt(r.best_night)}</span>
          <small class="details">${leaderDetails(r)}</small>
        </li>`;
    };
    const { top, me: mine } = leaderboardRows;
    body = `<ol class="board">${top.map((r, i) => row(r, i + 1)).join('')}${
      mine ? `<li class="gap" aria-hidden="true">⋯</li>${row(mine, mine.rank)}` : ''
    }</ol>`;
  }
  showOverlay(`
    <h2>${t('leaderboardTitle')}</h2>
    ${body}
    <button class="btn primary" data-action="close-leaderboard">${t('close')}</button>`);
}

async function openLeaderboard() {
  leaderboardOpen = true;
  leaderboardRows = 'loading';
  renderScreen();
  // Push our own latest score first so it shows up.
  await sync();
  leaderboardRows = await fetchLeaderboard();
  if (leaderboardOpen) renderScreen();
}

let syncTimer: number | undefined;
function scheduleSync() {
  clearTimeout(syncTimer);
  syncTimer = window.setTimeout(() => void sync(), 1500);
}

/** Sync in the background and notice when our nickname turns out to be someone else's. */
async function sync() {
  const res = await syncProgress(meta);
  if (res === 'offline') return;
  const taken = res === 'taken';
  if (taken === nicknameTaken) return;
  nicknameTaken = taken;
  if (screen === 'workshop' && !settingsOpen && !leaderboardOpen) renderScreen();
}

const RULES: [IconName, string, Record<string, string | number>?][] = [
  ['moon', 'night'],
  ['sack', 'tap'],
  ['elf', 'shop'],
  ['star', 'wish', { n: CARD_POINTS.length, s: WISH_SECONDS }],
  ['heart', 'belief', { g: GIFTS_PER_BELIEF, b: FULL_REGION_BONUS }],
  ['workshop', 'workshop'],
  ['parent', 'grow', { y: BASE_GROW_YEARS, p: PARENT_YEARS, e: ELDER_YEARS }],
  ['rocket', 'rocket'],
  ['parent', 'succession', { n: SUCCESSION_LAUNCHES }],
  ['gift', 'board'],
];

function renderRules() {
  const items = RULES.map(
    ([icon, key, vars]) => `<li>
      ${iconHtml(icon, 'icon big')}
      <div><b>${t(`rules.${key}.title` as TextKey)}</b>
      <p>${t(`rules.${key}.body` as TextKey, key === 'rocket' ? { g: fmt(LAUNCH_MIN_GIFTS) } : vars)}</p></div>
    </li>`,
  ).join('');
  showOverlay(`
    <h2>${t('rulesTitle')}</h2>
    <p class="small">${t('rulesIntro')}</p>
    <ol class="rules">${items}</ol>
    <p class="highlight rules-tip">${t('rulesTip')}</p>
    <button class="btn primary" data-action="close-rules">${t('rulesGotIt')}</button>`);
  overlay.scrollTop = 0;
}

/** Open or close the rules on top of whatever is showing; the night pauses meanwhile. */
function toggleRules() {
  // Keep a half-typed nickname when the rules cover the title or settings.
  const input = document.getElementById('nickname') as HTMLInputElement | null;
  if (input) nicknameDraft = input.value;
  rulesOpen = !rulesOpen;
  renderScreen();
  updateUI();
}

let resetArmed = false;
function renderSettings() {
  showOverlay(`
    <h2>${t('settings')}</h2>
    ${nicknameField()}
    <button class="btn" data-action="save-nickname" ${nicknameStatus === 'checking' ? 'disabled' : ''}>${
      nicknameStatus === 'checking' ? t('nicknameChecking') : nicknameStatus === 'saved' ? t('nicknameSaved') : t('nicknameSave')
    }</button>
    <button class="btn" data-action="lang">${t('language')}</button>
    <button class="btn danger" data-action="reset">${resetArmed ? t('resetConfirm') : t('reset')}</button>
    <button class="btn primary" data-action="close-settings">${run && screen === 'night' ? t('resume') : t('close')}</button>`);
}

overlay.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;
  const card = target.closest<HTMLElement>('[data-card]');
  if (card && run) {
    // Ignore taps that were meant for the sack right before the picker opened.
    if (performance.now() - cardOpenedAt < CARD_LOCK_MS) return;
    applyCard(run, card.dataset.card as CardId);
    meta.stats.wishes++;
    awardStickers();
    screen = 'night';
    renderScreen();
    updateUI();
    return;
  }
  const tr = target.closest<HTMLElement>('[data-trait]');
  if (tr && heirOffer && screen === 'succession') {
    retire(meta, heirOffer.heir, tr.dataset.trait as TraitId);
    heirOffer = null;
    awardStickers();
    scheduleSync();
    screen = 'workshop';
    renderScreen();
    overlay.scrollTop = 0;
    updateUI();
    return;
  }
  const rk = target.closest<HTMLElement>('[data-rocket]');
  if (rk) {
    if (buyRocket(meta, rk.dataset.rocket as RocketId)) {
      renderWorkshop();
      scheduleSync();
    }
    return;
  }
  const m = target.closest<HTMLElement>('[data-meta]');
  if (m) {
    if (buyMeta(meta, m.dataset.meta as MetaId)) {
      awardStickers();
      renderWorkshop();
      scheduleSync();
    }
    updateUI();
    return;
  }
  const action = target.closest<HTMLElement>('[data-action]')?.dataset.action;
  if (action && action !== 'launch') launchArmed = false;
  if (action && action !== 'retire') retireArmed = false;
  if (action === 'rules' || action === 'close-rules') return toggleRules();
  switch (action) {
    case 'start':
      if (screen === 'title') {
        void startFromTitle();
        return;
      }
      beginNight();
      break;
    case 'workshop':
      run = null;
      screen = 'workshop';
      break;
    case 'unlock':
      if (unlockRegion(meta)) {
        awardStickers();
        scheduleSync();
      }
      break;
    case 'retire':
      if (!canRetire(meta)) return;
      if (!retireArmed) {
        retireArmed = true;
        break;
      }
      retireArmed = false;
      // Keep the same heir if the player looked and came back, so traits can't be rerolled.
      heirOffer ??= heirOptions(meta, t('heirNames').split(','));
      screen = 'succession';
      overlay.scrollTop = 0;
      break;
    case 'launch': {
      if (!launchArmed) {
        launchArmed = true;
        break;
      }
      launchArmed = false;
      const first = meta.launches === 0;
      const reward = launch(meta);
      if (!reward) break;
      lastLaunch = { reward, first };
      awardStickers();
      scheduleSync();
      screen = 'launch';
      overlay.scrollTop = 0;
      break;
    }
    case 'reroll':
      if (screen !== 'card' || rerollsLeft <= 0) return;
      rerollsLeft--;
      cardChoices = drawCards(meta);
      cardOpenedAt = performance.now();
      break;
    case 'leaderboard':
      void openLeaderboard();
      return;
    case 'stickers':
      stickersOpen = true;
      // Opening the book counts as seeing the new stickers; they stay marked while it is open.
      stickersNew = new Set(unseenStickers());
      meta.stickersSeen = [...meta.stickers];
      saveMeta(meta);
      overlay.scrollTop = 0;
      break;
    case 'close-stickers':
      stickersOpen = false;
      stickersNew.clear();
      overlay.scrollTop = 0;
      break;
    case 'close-leaderboard':
      leaderboardOpen = false;
      break;
    case 'save-nickname':
      void saveNickname(false);
      return;
    case 'open-settings':
      settingsOpen = true;
      nicknameStatus = '';
      nicknameDraft = null;
      break;
    case 'lang':
      meta.lang = getLang() === 'zh-TW' ? 'en' : 'zh-TW';
      setLang(meta.lang);
      saveMeta(meta);
      renderStaticText();
      break;
    case 'reset':
      if (!resetArmed) {
        resetArmed = true;
        break;
      }
      resetArmed = false;
      clearSave();
      meta = newMeta();
      setLang(meta.lang);
      renderStaticText();
      run = null;
      settingsOpen = false;
      screen = 'title';
      break;
    case 'close-settings':
      void saveNickname(true);
      return;
    default:
      return;
  }
  renderScreen();
  updateUI();
});

$('btn-rules').addEventListener('click', toggleRules);

$('btn-settings').addEventListener('click', () => {
  rulesOpen = false;
  settingsOpen = !settingsOpen;
  nicknameStatus = '';
  nicknameDraft = null;
  resetArmed = false;
  renderScreen();
});

// ---------------- Main loop ----------------

let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (run && screen === 'night' && !paused() && !document.hidden) {
    let ev: ReturnType<typeof tick> = null;
    updateGapSkip();
    const fast = skipSpeed || gapSpeed;
    if (fast > 0) {
      // Fast-forward in small steps so passive delivery and shooting stars behave as usual.
      let left = dt * fast;
      while (left > 0 && !ev) {
        const step = Math.min(0.1, left);
        left -= step;
        ev = tick(meta, run, step);
        // The gap skip ends as soon as the night reaches children again.
        if (gapSpeed > 0 && activeRegions(run).length) {
          gapSpeed = 0;
          break;
        }
      }
      if (ev) skipSpeed = gapSpeed = 0;
    } else ev = tick(meta, run, dt);
    if (ev === 'card') {
      spawnWish();
      updateUI();
    } else if (ev === 'end') {
      wishUntil = null;
      lastResult = finishRun(meta, run);
      dawnStickers = checkStickers(meta, run);
      if (dawnStickers.length) saveMeta(meta);
      void sync();
      screen = 'summary';
      renderScreen();
    }
  }
  if (run && screen === 'night' && wishUntil !== null && run.t >= wishUntil) {
    wishUntil = null;
    popup(popups.clientWidth - 40, 30, t('wish.gone'), 'muted');
    updateUI();
  }
  drawWorld(ctx, meta, run && !run.ended ? run : null, now, flashes);
  uiTimer += dt;
  if (uiTimer > 0.1) {
    uiTimer = 0;
    updateUI();
    stickerTimer++;
    // Night-time stickers (gifts tonight, taps…) about once a second.
    if (stickerTimer >= 10) {
      stickerTimer = 0;
      if (run && screen === 'night') awardStickers();
    }
  }
  requestAnimationFrame(frame);
}

// Pause the night when the tab is hidden (the loop already skips hidden frames).
document.addEventListener('visibilitychange', () => {
  last = performance.now();
});

// A little falling snow in the background.
{
  const snow = $('snow');
  for (let i = 0; i < 40; i++) {
    const f = document.createElement('i');
    f.style.left = `${Math.random() * 100}%`;
    f.style.animationDuration = `${6 + Math.random() * 10}s`;
    f.style.animationDelay = `${-Math.random() * 16}s`;
    f.style.opacity = `${0.3 + Math.random() * 0.6}`;
    snow.appendChild(f);
  }
}

// Always open at the top so the HUD is visible. Mobile Safari otherwise
// restores the old scroll position on reload or when returning to the tab.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
window.addEventListener('pageshow', () => window.scrollTo(0, 0));

// Stickers for progress made before the sticker book existed.
if (checkStickers(meta, null).length) saveMeta(meta);

renderStaticText();
renderScreen();
updateUI();
requestAnimationFrame(frame);

// Sign in quietly in the background. If this device has no progress but the
// account has a cloud save (for example after a storage hiccup), restore it.
void (async () => {
  if (!(await ensureSession())) return;
  const cloud = await loadCloudSave();
  if (cloud && cloud.version === SAVE_VERSION && cloud.stats?.nights > meta.stats.nights && !run) {
    meta = normalizeMeta(cloud);
    saveMeta(meta);
    setLang(meta.lang);
    renderStaticText();
    if (screen === 'title') screen = 'workshop';
    renderScreen();
    updateUI();
  }
  // Also checks that our nickname is still ours (older versions allowed duplicates).
  if (meta.nickname) await sync();
})();
