import { REGION_BY_CHAR, type RegionId } from './config';

// A tiny pixel world map. Each character is one map cell.
// N North America, S South America, E Europe, F Africa, A South Asia,
// C East Asia (the lone C off the coast is Taiwan), O Oceania, '.' ocean.
// M is the moon, drawn in the empty sky of the bottom-left corner.
const RAW = [
  '................................................................',
  '..........NNN...NNNNNN..............EE......CCCCCCCCCCC.........',
  '.....NNNNNNNNNNNNN.NNN..........E..EEEE.CCCCCCCCCCCCCCCCCCCC....',
  '...NNNNNNNNNNNNNNNN.NN.........EEEEEEEECCCCCCCCCCCCCCCCCCCCCCC..',
  '..NNNNNNNNNNNNNNNNN............EEEEEEEECCCCCCCCCCCCCCCCCCCCC....',
  '....NNNNNNNNNNNNNNNN..........EEEEEEEEECCCCCCCCCCCCCCCCCCCC.....',
  '.......NNNNNNNNNNNNN.........EEEEEEEEEAACCCCCCCCCCCCCCCC.C......',
  '........NNNNNNNNNNN...........EEEEEE.AAAAAACCCCCCCCCCCC.C.......',
  '.........NNNNNNNNN.............EE..AAAAAAAAACCCCCCCCCC..........',
  '..........NNNNNNN.........FFFFFF..AAAAAAAAAAACCCCCCCC...........',
  '...........NNNNN.........FFFFFFFF.AAAAAAAAAAAACCCCC..C..........',
  '............NNN..........FFFFFFFFF..AAAAAAAAAA.CCCC.............',
  '.............NN.........FFFFFFFFFFF..AAA..AAAA..CC.C............',
  '..............NSS.......FFFFFFFFFFF...A....AA....C..CC..........',
  '...............SSSS......FFFFFFFFFF...............C..C..........',
  '...............SSSSSS.......FFFFFFF.............................',
  '...MMM.........SSSSSSS......FFFFFF..................OO..........',
  '..MMMMM.........SSSSSS.......FFFFF..F...........................',
  '..MMMMM.........SSSSS........FFFF...F..........OOOOOOO..........',
  '..MMMMM.........SSSS..........FFF..............OOOOOOOOO.........',
  '...MMM..........SSS............F...............OOOOOOOOO........',
  '................SSS..............................OOOOOO.....O...',
  '................SS..........................................O...',
  '.................S..............................................',
];

export const MAP_COLS = 64;
export const MAP_ROWS = RAW.length;

/** Region of each cell, or null for ocean. Indexed [row][col]. */
export const CELLS: (RegionId | null)[][] = RAW.map((line) => {
  const padded = line.padEnd(MAP_COLS, '.').slice(0, MAP_COLS);
  return [...padded].map((ch) => REGION_BY_CHAR[ch]?.id ?? null);
});

export interface RegionGeo {
  /** Center as a fraction of map width/height (0..1). */
  cx: number;
  cy: number;
  cells: [number, number][];
  houses: [number, number][];
}

function buildGeo(): Record<RegionId, RegionGeo> {
  const geo = {} as Record<RegionId, RegionGeo>;
  CELLS.forEach((row, y) =>
    row.forEach((id, x) => {
      if (!id) return;
      (geo[id] ??= { cx: 0, cy: 0, cells: [], houses: [] }).cells.push([x, y]);
    }),
  );
  for (const g of Object.values(geo)) {
    g.cx = (g.cells.reduce((s, c) => s + c[0], 0) / g.cells.length + 0.5) / MAP_COLS;
    g.cy = (g.cells.reduce((s, c) => s + c[1], 0) / g.cells.length + 0.5) / MAP_ROWS;
    // Spread a handful of houses over the region with a fixed stride.
    const n = Math.max(1, Math.min(7, Math.floor(g.cells.length / 12)));
    const stride = g.cells.length / n;
    for (let i = 0; i < n; i++) g.houses.push(g.cells[Math.floor(i * stride + stride / 2)]);
  }
  return geo;
}

export const GEO = buildGeo();

export function regionAt(col: number, row: number): RegionId | null {
  return CELLS[row]?.[col] ?? null;
}
