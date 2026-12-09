import { REGIONS, type RegionId } from './config';
import { CELLS, GEO, MAP_COLS, MAP_ROWS } from './map';
import { HOUSE_SPRITE, SLEIGH_SPRITE, drawBitmap } from './sprites';
import { isNight, nightness, unlockedRegions, type Meta, type Run } from './state';

export const CELL = 4;
export const CANVAS_W = MAP_COLS * CELL;
export const CANVAS_H = MAP_ROWS * CELL;

const OCEAN_DAY: RGB = [74, 140, 196];
const OCEAN_NIGHT: RGB = [22, 30, 66];
const LOCKED: RGB = [120, 128, 140];
const SNOW: RGB = [236, 242, 250];

type RGB = [number, number, number];

function hex(c: string): RGB {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: RGB, b: RGB, k: number): string {
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
}
function darken(c: RGB, k: number): RGB {
  return [c[0] * k, c[1] * k, c[2] * k];
}

const LAND: Record<RegionId, RGB> = Object.fromEntries(REGIONS.map((r) => [r.id, hex(r.land)])) as Record<RegionId, RGB>;

// Fixed star positions over the ocean.
const STARS: [number, number, number][] = [];
{
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(rand() * CANVAS_W);
    const y = Math.floor(rand() * CANVAS_H);
    if (!CELLS[Math.floor(y / CELL)][Math.floor(x / CELL)]) STARS.push([x, y, rand() * 6]);
  }
}

const MOON = GEO.moon;
const MOON_SKY_RADIUS = 5;
function inMoonSky(col: number, row: number): boolean {
  const dx = col + 0.5 - MOON.cx * MAP_COLS;
  const dy = row + 0.5 - MOON.cy * MAP_ROWS;
  return dx * dx + dy * dy <= MOON_SKY_RADIUS * MOON_SKY_RADIUS;
}

export interface Flash {
  region: RegionId;
  until: number;
}

export function drawWorld(ctx: CanvasRenderingContext2D, meta: Meta, run: Run | null, now: number, flashes: Flash[]) {
  const unlocked = new Set(unlockedRegions(meta));
  const flashing = new Set(flashes.filter((f) => f.until > now).map((f) => f.region));

  // Darkness per column.
  const dark: number[] = [];
  for (let col = 0; col < MAP_COLS; col++) dark.push(run ? nightness(run, (col + 0.5) / MAP_COLS) : 0.35);

  for (let row = 0; row < MAP_ROWS; row++) {
    for (let col = 0; col < MAP_COLS; col++) {
      const id = CELLS[row][col];
      let n = dark[col];
      let color: string;
      if (id === 'moon') {
        // The moon floats in the sky: hidden until the first launch, then softly lit all night.
        if (!unlocked.has(id)) {
          color = mix(OCEAN_DAY, OCEAN_NIGHT, n);
          ctx.fillStyle = color;
          ctx.fillRect(col * CELL, row * CELL, CELL, CELL);
          continue;
        }
        n = run ? 0.25 : 0.1;
      }
      if (!id) {
        // A patch of night sky around the moon once it is reached.
        if (unlocked.has('moon') && inMoonSky(col, row)) n = Math.max(n, 0.85);
        color = mix(OCEAN_DAY, OCEAN_NIGHT, n);
      } else {
        let base = unlocked.has(id) ? LAND[id] : LOCKED;
        if (row <= 2) base = SNOW;
        if (flashing.has(id)) base = [255, 236, 160];
        color = mix(base, darken(base, 0.42), n);
      }
      ctx.fillStyle = color;
      ctx.fillRect(col * CELL, row * CELL, CELL, CELL);
    }
  }

  // Twinkling stars in the night sky.
  for (const [x, y, phase] of STARS) {
    const inSky = unlocked.has('moon') && inMoonSky(Math.floor(x / CELL), Math.floor(y / CELL));
    const n = inSky ? 1 : dark[Math.floor(x / CELL)];
    if (n < 0.6) continue;
    const tw = Math.sin(now / 400 + phase) > 0.2;
    ctx.fillStyle = tw ? '#fff7c2' : '#8b93c9';
    ctx.fillRect(x, y, 1, 1);
  }

  // Houses: windows light up while children are waiting at night.
  for (const r of REGIONS) {
    const geo = GEO[r.id];
    const isUnlocked = unlocked.has(r.id);
    if (r.space && !isUnlocked) continue;
    const night = run ? isNight(run, r.id) : false;
    const waiting = run ? run.remaining[r.id] >= 1 : true;
    for (const [col, row] of geo.houses) {
      const lit = isUnlocked && night && waiting;
      const done = isUnlocked && run && run.remaining[r.id] < 1 && run.pop[r.id] > 0;
      drawBitmap(ctx, HOUSE_SPRITE, col * CELL, row * CELL, 1, {
        L: done ? '#3fa34d' : lit ? '#ffd34e' : '#33384f',
        r: isUnlocked ? '#d83a3a' : '#8c8c96',
      });
    }
  }

  // North Pole workshop marker at the top.
  drawBitmap(ctx, ['..r..', '.rrr.', 'rrrrr', '.wyw.', '.www.'], CANVAS_W / 2 - 3, 0, 1);

  // Santa flies at the middle of the night band.
  if (run && !run.ended) {
    const x = Math.round(run.band * CANVAS_W - SLEIGH_SPRITE[0].length / 2);
    const y = Math.round(3 + Math.sin(now / 300) * 2);
    // Sparkle trail behind (east of) the sleigh.
    for (let i = 1; i <= 5; i++) {
      if (Math.sin(now / 90 + i) > 0) {
        ctx.fillStyle = i % 2 ? '#ffd34e' : '#ffffff';
        ctx.fillRect(x + 16 + i * 3, y + 4 + Math.round(Math.sin(now / 200 + i)), 1, 1);
      }
    }
    drawBitmap(ctx, SLEIGH_SPRITE, x, y);
  }
}

/** Map a pointer position on the canvas element to a map cell. */
export function cellFromPointer(canvas: HTMLCanvasElement, clientX: number, clientY: number): [number, number] {
  const rect = canvas.getBoundingClientRect();
  const col = Math.floor(((clientX - rect.left) / rect.width) * MAP_COLS);
  const row = Math.floor(((clientY - rect.top) / rect.height) * MAP_ROWS);
  return [col, row];
}
