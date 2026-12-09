// All player-facing text. Add a language by adding another dictionary with the same keys.

const zhTW = {
  title: '聖誕狂熱',
  subtitle: 'Santa Mania',
  tagline: '一年只有一個晚上，把禮物送到全世界小孩的手上！',
  startFirst: '開始第一個平安夜',
  yearNight: '{year} 平安夜',
  gifts: '禮物',
  stars: '星星',
  belief: '信念',
  untilDawn: '距離天亮',
  sack: '送禮！',
  sackHint: '點地圖上亮著燈的地區，也能直接送到那裡',
  perClick: '每次 +{n}',
  perSec: '每秒 {n}',
  tabShop: '工坊',
  tabRegions: '世界',
  owned: '擁有 {n}',
  nobodyWaiting: '沒有小孩在等了',
  sackWaiting: '等夜晚到…',
  sackDone: '今晚送完了',
  hintUpcoming: '這一帶送完了，夜晚 {n} 秒後來到{region}',
  hintUnlock: '今晚都送完了！天亮後到北極工坊開拓{region}吧',
  hintAllDone: '今晚都送完了，等天亮看看成果吧',
  paused: '暫停中',
  resume: '繼續',

  'producer.elf': '小精靈',
  'producer.elf.desc': '每秒自動送 {n} 份禮物',
  'producer.reindeer': '麋鹿',
  'producer.reindeer.desc': '每秒自動送 {n} 份禮物',
  'producer.sleigh': '雪橇隊',
  'producer.sleigh.desc': '每秒自動送 {n} 份禮物',
  'producer.workshop': '分店工坊',
  'producer.workshop.desc': '每秒自動送 {n} 份禮物',
  'shop.sack': '更大的麻袋',
  'shop.sack.desc': '每次點擊的禮物加倍',

  'region.eastAsia': '東亞',
  'region.oceania': '大洋洲',
  'region.southAsia': '南亞',
  'region.europe': '歐洲',
  'region.africa': '非洲',
  'region.southAmerica': '南美洲',
  'region.northAmerica': '北美洲',
  regionNight: '夜晚',
  regionDay: '白天',
  regionDone: '送完了',
  regionLocked: '尚未開拓',
  regionKids: '小孩 {left}/{total}',
  regionParents: '家長幫手 {n}',

  'card.title': '流星劃過！選一張祝福卡',
  'wish.tap': '流星！點我許願',
  'wish.gone': '流星飛走了…',
  'card.cocoa': '熱可可',
  'card.cocoa.desc': '今晚點擊禮物 ×2',
  'card.tailwind': '順風',
  'card.tailwind.desc': '今晚自動送禮 ×1.5',
  'card.snowball': '雪球效應',
  'card.snowball.desc': '每次點擊有 15% 機率 ×10',
  'card.overtime': '精靈加班',
  'card.overtime.desc': '今晚小精靈效率 ×2',
  'card.starlight': '星光閃耀',
  'card.starlight.desc': '今晚星星收入 ×1.5',
  'card.babyBoom': '嬰兒潮',
  'card.babyBoom.desc': '所有地區等待的小孩 +30%',
  'card.parentsNight': '家長出動',
  'card.parentsNight.desc': '今晚家長幫手效率 ×2',
  'card.discount': '雪橇特價',
  'card.discount.desc': '今晚工坊價格 ×0.75',
  'card.slowTime': '時間凍結',
  'card.slowTime.desc': '夜晚流逝速度 -20%',
  'card.bigSack': '超大麻袋',
  'card.bigSack.desc': '每次點擊 +5 份禮物',

  'summary.title': '天亮了！',
  'summary.gifts': '今晚送出 {n} 份禮物',
  'summary.best': '新紀錄！',
  'summary.belief': '獲得信念 +{n}',
  'summary.fullBonus': '其中 {n} 個地區全部送完，額外 +{b}',
  'summary.grown': '{n} 位以前收過禮物的小孩長大了，成為家長幫手！',
  'summary.nextYear': '時間來到 {year} 年……',
  'summary.continue': '前往北極工坊',

  'workshop.title': '北極工坊',
  'workshop.subtitle': '用信念換取永久的升級',
  'workshop.start': '開始 {year} 平安夜',
  'workshop.unlock': '開拓 {region}',
  'workshop.unlock.desc': '讓夜晚延伸到新的地區',
  'workshop.allUnlocked': '全世界都開拓完了！',
  'workshop.level': 'Lv {n}',
  'workshop.max': 'MAX',
  'workshop.roster': '小孩名冊',
  'workshop.rosterLine': '{year} 年收禮的 {n} 位小孩，{left} 年後長大',
  'workshop.rosterEmpty': '還沒有小孩在名冊上',
  'workshop.parentsTotal': '全世界的家長幫手：{n} 位',
  'workshop.stats': '紀錄',
  'workshop.statsLine': '最高單夜 {best}，累計 {total}，共 {nights} 夜',

  'meta.glove': '魔法手套',
  'meta.glove.desc': '每次點擊永久 +1 份禮物',
  'meta.startElves': '精靈預備隊',
  'meta.startElves.desc': '每晚開始時多 2 隻小精靈',
  'meta.longNight': '漫長的夜',
  'meta.longNight.desc': '夜晚流逝速度 -11%',
  'meta.starMagic': '星光魔法',
  'meta.starMagic.desc': '星星收入 +20%',
  'meta.elfGuild': '精靈公會',
  'meta.elfGuild.desc': '自動送禮效率 +25%',
  'meta.parentClass': '家長培訓班',
  'meta.parentClass.desc': '家長幫手效率 +50%',
  'meta.growUp': '轉大人',
  'meta.growUp.desc': '小孩長大成家長所需年數 -1',
  'meta.luckySnow': '幸運雪花',
  'meta.luckySnow.desc': '祝福卡多一張可選',

  settings: '設定',
  language: 'English',
  reset: '重置進度',
  resetConfirm: '再按一次確認重置',
  close: '關閉',
  nickname: '暱稱',
  nicknameHint: '會顯示在排行榜上，不能和別人重複，最多 16 字',
  nicknameSave: '儲存暱稱',
  nicknameSaved: '已儲存',
  nicknameChecking: '確認暱稱中……',
  nicknameTaken: '這個暱稱已經有人用了，換一個吧！',
  nicknameTakenNow: '你的暱稱「{name}」已經有人用了，請換一個新的。',
  nicknameChange: '換暱稱',
  nicknameOffline: '現在連不上伺服器，暱稱先存在這台裝置，連線後會再確認有沒有重複。',
  leaderboard: '排行榜',
  leaderboardTitle: '排行榜：最高單夜送禮',
  leaderboardLoading: '讀取中……',
  leaderboardEmpty: '還沒有人上榜，你會是第一個！',
  leaderboardOffline: '現在連不上排行榜，進度會先存在這台裝置上。',
  leaderboardNights: '{n} 夜',
  leaderboardYou: '你',
  nameAdjectives: '快樂的,勇敢的,愛睡的,閃亮的,迷路的,飛天的,胖胖的,害羞的',
  nameNouns: '小精靈,麋鹿,雪人,薑餅人,拐杖糖,聖誕襪,雪橇,北極熊',
};

export type TextKey = keyof typeof zhTW;
type Dict = Record<TextKey, string>;

const en: Dict = {
  title: 'Santa Mania',
  subtitle: '聖誕狂熱',
  tagline: 'One night a year. Get a gift into every child’s hands!',
  startFirst: 'Start your first Christmas Eve',
  yearNight: 'Christmas Eve {year}',
  gifts: 'Gifts',
  stars: 'Stars',
  belief: 'Belief',
  untilDawn: 'Until dawn',
  sack: 'Deliver!',
  sackHint: 'Tap a lit region on the map to deliver there directly',
  perClick: '+{n} per tap',
  perSec: '{n}/s',
  tabShop: 'Workshop',
  tabRegions: 'World',
  owned: 'Owned {n}',
  nobodyWaiting: 'Nobody is waiting',
  sackWaiting: 'Waiting for night…',
  sackDone: 'All done tonight',
  hintUpcoming: 'All delivered here. Night reaches {region} in {n}s',
  hintUnlock: 'Nobody is waiting tonight! After dawn, unlock {region} at the North Pole workshop',
  hintAllDone: 'Nobody is waiting tonight. Wait for dawn to see how you did',
  paused: 'Paused',
  resume: 'Resume',

  'producer.elf': 'Elf',
  'producer.elf.desc': 'Delivers {n} gifts per second',
  'producer.reindeer': 'Reindeer',
  'producer.reindeer.desc': 'Delivers {n} gifts per second',
  'producer.sleigh': 'Sleigh team',
  'producer.sleigh.desc': 'Delivers {n} gifts per second',
  'producer.workshop': 'Branch workshop',
  'producer.workshop.desc': 'Delivers {n} gifts per second',
  'shop.sack': 'Bigger sack',
  'shop.sack.desc': 'Doubles gifts per tap',

  'region.eastAsia': 'East Asia',
  'region.oceania': 'Oceania',
  'region.southAsia': 'South Asia',
  'region.europe': 'Europe',
  'region.africa': 'Africa',
  'region.southAmerica': 'South America',
  'region.northAmerica': 'North America',
  regionNight: 'Night',
  regionDay: 'Day',
  regionDone: 'All done',
  regionLocked: 'Not reached yet',
  regionKids: 'Kids {left}/{total}',
  regionParents: 'Parent helpers {n}',

  'card.title': 'A shooting star! Pick a blessing',
  'wish.tap': 'Shooting star! Tap to wish',
  'wish.gone': 'The star flew away…',
  'card.cocoa': 'Hot cocoa',
  'card.cocoa.desc': 'Tap gifts ×2 tonight',
  'card.tailwind': 'Tailwind',
  'card.tailwind.desc': 'Auto delivery ×1.5 tonight',
  'card.snowball': 'Snowball',
  'card.snowball.desc': '15% chance a tap gives ×10',
  'card.overtime': 'Elf overtime',
  'card.overtime.desc': 'Elves ×2 tonight',
  'card.starlight': 'Starlight',
  'card.starlight.desc': 'Stars ×1.5 tonight',
  'card.babyBoom': 'Baby boom',
  'card.babyBoom.desc': '+30% waiting kids everywhere',
  'card.parentsNight': 'Parents’ night',
  'card.parentsNight.desc': 'Parent helpers ×2 tonight',
  'card.discount': 'Sleigh sale',
  'card.discount.desc': 'Workshop prices ×0.75 tonight',
  'card.slowTime': 'Frozen time',
  'card.slowTime.desc': 'Night passes 20% slower',
  'card.bigSack': 'Huge sack',
  'card.bigSack.desc': '+5 gifts per tap',

  'summary.title': 'Dawn breaks!',
  'summary.gifts': '{n} gifts delivered tonight',
  'summary.best': 'New record!',
  'summary.belief': 'Belief +{n}',
  'summary.fullBonus': '{n} regions fully served, bonus +{b}',
  'summary.grown': '{n} kids who once got gifts grew up into parent helpers!',
  'summary.nextYear': 'Time moves on to {year}…',
  'summary.continue': 'To the North Pole workshop',

  'workshop.title': 'North Pole Workshop',
  'workshop.subtitle': 'Trade belief for permanent upgrades',
  'workshop.start': 'Start Christmas Eve {year}',
  'workshop.unlock': 'Reach {region}',
  'workshop.unlock.desc': 'Extend the night to a new region',
  'workshop.allUnlocked': 'The whole world is reached!',
  'workshop.level': 'Lv {n}',
  'workshop.max': 'MAX',
  'workshop.roster': 'Children’s roster',
  'workshop.rosterLine': '{n} kids from {year} grow up in {left} yr',
  'workshop.rosterEmpty': 'No kids on the roster yet',
  'workshop.parentsTotal': 'Parent helpers worldwide: {n}',
  'workshop.stats': 'Records',
  'workshop.statsLine': 'Best night {best}, total {total}, {nights} nights',

  'meta.glove': 'Magic gloves',
  'meta.glove.desc': '+1 gift per tap, forever',
  'meta.startElves': 'Elf reserves',
  'meta.startElves.desc': 'Start each night with 2 more elves',
  'meta.longNight': 'Long night',
  'meta.longNight.desc': 'Night passes 11% slower',
  'meta.starMagic': 'Star magic',
  'meta.starMagic.desc': '+20% stars',
  'meta.elfGuild': 'Elf guild',
  'meta.elfGuild.desc': '+25% auto delivery',
  'meta.parentClass': 'Parent training',
  'meta.parentClass.desc': '+50% parent helper speed',
  'meta.growUp': 'Growing up',
  'meta.growUp.desc': 'Kids become parents 1 year sooner',
  'meta.luckySnow': 'Lucky snowflake',
  'meta.luckySnow.desc': 'One more blessing card to choose from',

  settings: 'Settings',
  language: '中文',
  reset: 'Reset progress',
  resetConfirm: 'Tap again to confirm',
  close: 'Close',
  nickname: 'Nickname',
  nicknameHint: 'Shown on the leaderboard, must be unique, up to 16 characters',
  nicknameSave: 'Save nickname',
  nicknameSaved: 'Saved',
  nicknameChecking: 'Checking nickname…',
  nicknameTaken: 'Someone already has this nickname. Try another one!',
  nicknameTakenNow: 'Someone else already uses “{name}”. Please pick a new nickname.',
  nicknameChange: 'Change nickname',
  nicknameOffline: 'Can’t reach the server. Your nickname is saved on this device and will be checked once you’re back online.',
  leaderboard: 'Leaderboard',
  leaderboardTitle: 'Leaderboard: best single night',
  leaderboardLoading: 'Loading…',
  leaderboardEmpty: 'Nobody here yet. Be the first!',
  leaderboardOffline: 'Can’t reach the leaderboard right now. Progress is saved on this device.',
  leaderboardNights: '{n} nights',
  leaderboardYou: 'you',
  nameAdjectives: 'Jolly,Brave,Sleepy,Shiny,Lost,Flying,Chubby,Shy',
  nameNouns: 'Elf,Reindeer,Snowman,Gingerbread,Candy Cane,Stocking,Sleigh,Polar Bear',
};

export type Lang = 'zh-TW' | 'en';
const DICTS: Record<Lang, Dict> = { 'zh-TW': zhTW, en };
let current: Lang = 'zh-TW';

export function setLang(lang: Lang) {
  current = lang;
  document.documentElement.lang = lang;
}
export function getLang(): Lang {
  return current;
}

export function t(key: TextKey, params: Record<string, string | number> = {}): string {
  const s = DICTS[current][key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? `{${k}}`));
}

/** A random cute nickname like 快樂的麋鹿42. */
export function randomNickname(): string {
  const pick = (k: TextKey) => {
    const list = t(k).split(',');
    return list[Math.floor(Math.random() * list.length)];
  };
  const sep = current === 'en' ? ' ' : '';
  return `${pick('nameAdjectives')}${sep}${pick('nameNouns')}${Math.floor(Math.random() * 90 + 10)}`.slice(0, 16);
}

/** Short number format: 12,345 / 1.2萬 / 3.4億 in Chinese, 12.3K / 4.5M in English. */
export function fmt(n: number): string {
  n = Math.floor(n);
  if (n < 10000) return n.toLocaleString('en-US');
  const units =
    current === 'zh-TW'
      ? ([
          [1e12, '兆'],
          [1e8, '億'],
          [1e4, '萬'],
        ] as const)
      : ([
          [1e12, 'T'],
          [1e9, 'B'],
          [1e6, 'M'],
          [1e3, 'K'],
        ] as const);
  for (const [v, u] of units) if (n >= v) return `${(n / v).toFixed(n / v < 100 ? 1 : 0)}${u}`;
  return String(n);
}

/** Rate format that keeps one decimal for small numbers. */
export function fmtRate(n: number): string {
  return n < 100 ? (Math.round(n * 10) / 10).toString() : fmt(n);
}
