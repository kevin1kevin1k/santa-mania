// Pixel art drawn from text bitmaps, so the game needs no image files.

export const PALETTE: Record<string, string> = {
  r: '#d83a3a', // red
  R: '#a8242c', // dark red
  w: '#f4f1ea', // white
  y: '#ffd34e', // gold
  Y: '#e8a325', // dark gold
  g: '#3fa34d', // green
  G: '#2a7a3a', // dark green
  b: '#8a5a33', // brown
  B: '#5e3a20', // dark brown
  s: '#f2c19b', // skin
  k: '#2b2340', // near black
  c: '#7ad0ff', // ice blue
  p: '#ff8fb5', // pink
  v: '#b48cff', // stardust purple
  V: '#7a5cc4', // dark purple
  m: '#c9c7d8', // moon grey
  M: '#8f8ca3', // dark moon grey
  o: '#3b7dd8', // ocean blue
};

export type Bitmap = string[];

export const ICONS = {
  gift: [
    '..y..y..',
    '...yy...',
    'rrryyrrr',
    'rrryyrrr',
    'yyyyyyyy',
    'RrryyrrR',
    'RrryyrrR',
    'RRRYYRRR',
  ],
  star: [
    '...yy...',
    '...yy...',
    'yyyyyyyy',
    '.yyyyyy.',
    '..yyyy..',
    '.yyyyyy.',
    '.yy..yy.',
    'yy....yy',
  ],
  heart: [
    '........',
    '.rr..rr.',
    'rrrrrrrr',
    'rrrrrrrr',
    'RrrrrrrR',
    '.RrrrrR.',
    '..RrrR..',
    '...RR...',
  ],
  elf: [
    '.....g..',
    '....gg..',
    '...ggg..',
    '..gggg.y',
    '.ssssss.',
    '..sksk..',
    '..ssss..',
    '.gGggGg.',
  ],
  reindeer: [
    'b.b..b.b',
    '.bb..bb.',
    '..bbbb..',
    '..bkbk..',
    '..bbbb..',
    '...bb...',
    '...rr...',
    '........',
  ],
  sleigh: [
    '........',
    '.r......',
    '.rr..gg.',
    '.rrrrrr.',
    '.rrrrrr.',
    '..rrrr..',
    'Y......Y',
    '.YYYYYY.',
  ],
  workshop: [
    '...rr...',
    '..rrrr..',
    '.rrrrrr.',
    'rrrrrrrr',
    '.wwwwww.',
    '.wyywyw.',
    '.wyywww.',
    '.wwwbbw.',
  ],
  sack: [
    '..yyyy..',
    '...BB...',
    '..bbbb..',
    '.bbbbbb.',
    'bbbbbbbb',
    'bbbbbbbb',
    'bbbbbbbb',
    '.bbbbbb.',
  ],
  parent: [
    '....rrw.',
    '...rrr..',
    '..wwwww.',
    '..ssss..',
    '..skks..',
    '.wwwwww.',
    '..wwww..',
    '...ww...',
  ],
  glove: [
    '...r.r..',
    '..rr.rr.',
    '..rrrrr.',
    '.rrrrrr.',
    '.rrrrrr.',
    '..rrrr..',
    '..wwww..',
    '..wwww..',
  ],
  moon: [
    '..yyy...',
    '.yy.....',
    'yy......',
    'yy......',
    'yy......',
    'yy......',
    '.yy.....',
    '..yyy...',
  ],
  hourglass: [
    'bbbbbbbb',
    '.yyyyyy.',
    '..yyyy..',
    '...yy...',
    '...yy...',
    '..y..y..',
    '.yyyyyy.',
    'bbbbbbbb',
  ],
  snow: [
    '...c....',
    '.c.c.c..',
    '..ccc...',
    'ccccccc.',
    '..ccc...',
    '.c.c.c..',
    '...c....',
    '........',
  ],
  map: [
    'cccccccc',
    'cggcccgc',
    'cgggccgg',
    'ccggcccg',
    'cccgcccc',
    'ccggccgg',
    'cccccggg',
    'cccccccc',
  ],
  snowman: [
    '...kk...',
    '..kkkk..',
    '..wwww..',
    '..wYww..',
    '..rrrr..',
    '.wwwwww.',
    '.wwkwww.',
    '..wwww..',
  ],
  balloon: [
    '..rrrr..',
    '.rrwrrr.',
    '.rrrrrr.',
    '.rrrrrr.',
    '..rrrr..',
    '..b..b..',
    '..bbbb..',
    '..BBBB..',
  ],
  train: [
    '........',
    '.kk.....',
    '.kk.rrrr',
    'rrrrrccr',
    'rrrrrrrr',
    'gggggggg',
    '.k.k..k.',
    '........',
  ],
  clock: [
    '..yyyy..',
    '.ywwwwy.',
    'ywwkwwwy',
    'ywwkwwwy',
    'ywwkkkwy',
    'ywwwwwwy',
    '.ywwwwy.',
    '..yyyy..',
  ],
  letter: [
    '........',
    'wwwwwwww',
    'wcwwwwcw',
    'wwcwwcww',
    'wwwccwww',
    'wwwwwwww',
    'wwwwwrrw',
    '........',
  ],
  aurora: [
    '.g....c.',
    'gg..cc..',
    'g..cg..p',
    '..cg..pp',
    '.cg..pp.',
    'cg..pp..',
    'g..p....',
    '........',
  ],
  factory: [
    '......k.',
    '......k.',
    '.r.r.rr.',
    'rrrrrrrr',
    'rwwrwwrr',
    'rrrrrrrr',
    'rrbbrrrr',
    'rrbbrrrr',
  ],
  rocket: [
    '...ww...',
    '..wwww..',
    '..wccw..',
    '..wwww..',
    '..wwww..',
    '.rwwwwr.',
    '.rr..rr.',
    '..y..y..',
  ],
  stardust: [
    '...v....',
    '..vvv...',
    '...v..v.',
    '......vV',
    '.v...vvv',
    'vVv...v.',
    '.v..v...',
    '....V...',
  ],
  rabbit: [
    '.w...w..',
    '.w...w..',
    '.wp..pw.',
    '..wwww..',
    '.wwkwkw.',
    '.wwwpww.',
    '..wwww..',
    '.ww..ww.',
  ],
  // Worlds, shown next to each player on the leaderboard.
  planetEarth: [
    '..oooo..',
    '.oggooo.',
    'oogggoco',
    'ooggoooo',
    'oooogggo',
    'ooooggGo',
    '.ocoogo.',
    '..oooo..',
  ],
  planetMoon: [
    '..mmmm..',
    '.mmmMmm.',
    'mMmmmmmm',
    'mmmmmMMm',
    'mmmmmMMm',
    'mmMmmmmm',
    '.mmmmmM.',
    '..mmmm..',
  ],
  starmap: [
    'kkkkkkkk',
    'kykkkkvk',
    'kkkkykkk',
    'kvkkkkkk',
    'kkkykkyk',
    'kkkkkkkk',
    'kykkvkkk',
    'kkkkkkkk',
  ],
  sticker: [
    '..yyyy..',
    '.yrrrry.',
    'yrrwwrry',
    'yrwwwwry',
    'yrwwwwry',
    'yrrwwrry',
    '.yrrrry.',
    '..yyyy..',
  ],
} satisfies Record<string, Bitmap>;

export type IconName = keyof typeof ICONS;

// Santa's sleigh, facing left (the night moves from east to west).
export const SLEIGH_SPRITE: Bitmap = [
  'b.b.............',
  '.bb.....w.......',
  '.bbbb..rrr......',
  'bbbbb..sss.rrr..',
  '.b..b.rrrrrrrrr.',
  '......YrrrrrrrrY',
  '.......YYYYYYYY.',
];

export const HOUSE_SPRITE: Bitmap = ['.rr.', 'rrrr', 'wLww', 'wwbw'];

export function drawBitmap(
  ctx: CanvasRenderingContext2D,
  bmp: Bitmap,
  x: number,
  y: number,
  scale = 1,
  overrides: Record<string, string> = {},
) {
  for (let row = 0; row < bmp.length; row++) {
    const line = bmp[row];
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      if (ch === '.') continue;
      const color = overrides[ch] ?? PALETTE[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x + col * scale, y + row * scale, scale, scale);
    }
  }
}

const iconCache = new Map<string, string>();

/** A data URL for an icon, for use in <img> tags. */
export function iconUrl(name: IconName): string {
  let url = iconCache.get(name);
  if (!url) {
    const bmp = ICONS[name];
    const canvas = document.createElement('canvas');
    canvas.width = bmp[0].length;
    canvas.height = bmp.length;
    drawBitmap(canvas.getContext('2d')!, bmp, 0, 0);
    url = canvas.toDataURL();
    iconCache.set(name, url);
  }
  return url;
}

export function iconHtml(name: IconName, cls = 'icon'): string {
  return `<img class="${cls}" src="${iconUrl(name)}" alt="" draggable="false">`;
}
