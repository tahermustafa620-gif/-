import {
  AchievementDef,
  BoosterDef,
  BossKind,
  LevelConfig,
  LevelModifier,
  SkinDef,
  ThemeDef,
  TrailDef,
  UpgradeDef,
} from '../types/game';

export const TOTAL_LEVELS = 100;
export const CANVAS_W = 440;
export const CANVAS_H = 580;
export const PLAYER_Y = 532;

export const DIFFICULTY = {
  speed: [0.78, 0.96, 1.2],
  bad: [0.68, 0.9, 1.24],
  lives: [4, 3, 2],
  reward: [1, 1.2, 1.75],
  names: ['سهل', 'عادي', 'صعب'] as const,
};

export const BOSS_KINDS: BossKind[] = ['orb', 'comet', 'void', 'golem', 'volcano', 'hole'];

export const BOSS_NAMES = [
  'الغول الفضي',
  'ملك الشهب',
  'سيد الظلام',
  'الغول الذهبي',
  'ملك البراكين',
  'سيد الفراغ',
];

export const BOSS_TACTICS: Record<BossKind, string> = {
  orb: 'يتناوب بين رشقات القنابل الخماسية، والقصف المزدوج، وكمائن النيازك الموجهة عند الغضب.',
  comet: 'يرسل نيازك متتبعة، وزخات شهب مائلة عالية السرعة، وعاصفة شهب متقاطعة تحت 40% صحة.',
  void: 'يستدعي أسراب الخفافيش المتموجة، ويشن هجمات كمائن مزدوجة بالقنابل والخفافيش من الأطراف.',
  golem: 'يصوب أشعة ليزر فردية أو مزدوجة متقاطعة مع إسقاط قنابل لغلق المساحات الآمنة.',
  volcano: 'يقذف صخور حمم مستهدفة نحو الدوائر الحمراء، ويثور برشقات بركانية واسعة متعددة المقذوفات.',
  hole: 'يولد دوامة جاذبية ساحبة أو موجة طرد مفاجئة مع إسقاط قنابل ونيازك من الأطراف.',
};

const BASE_NAMES = [
  'البداية',
  'سخونة',
  'حقل القنابل',
  'الغول الفضي',
  'مطر النجوم',
  'العاصفة',
  'الليل الطويل',
  'ملك الشهب',
  'سباق',
  'الفوضى',
  'الجحيم',
  'سيد الظلام',
  'المجرة',
  'البوابة',
  'الغبار الكوني',
  'الغول الذهبي',
  'نيزك الموت',
  'الصقيع',
  'الدوامة',
  'ملك البراكين',
  'الانفجار',
  'حزام الكويكبات',
  'الثقب الأسود',
  'سيد الفراغ',
];

export const MOD_LABELS: Record<Exclude<LevelModifier, null>, string> = {
  dense: 'زحمة أجسام',
  fast: 'سرعة عالية',
  wind: 'رياح جانبية',
  gold: 'مطر ذهبي',
};

export const POWERUP_INFO: Record<string, { label: string; desc: string }> = {
  shield: { label: 'الدرع الواقي', desc: 'يصد ضربة واحدة من القنابل والنيازك والخفافيش' },
  magnet: { label: 'المغناطيس', desc: 'يجذب جميع النجوم القريبة نحو السلة تلقائيًا' },
  slow: { label: 'تبطئة الزمن', desc: 'يقلل سرعة سقوط كل الأجسام لفترة محدودة' },
  x2: { label: 'مضاعف ×2', desc: 'يضاعف جميع النقاط التي تكسبها مؤقتًا' },
  wide: { label: 'السلة العريضة', desc: 'يوسع عرض السلة لالتقاط أسهل للنجوم' },
  nuke: { label: 'قنبلة التنظيف', desc: 'يمسح كل الأجسام الخطرة من الشاشة فورًا (+10 نقاط)' },
  heart: { label: 'قلب إضافي', desc: 'يزيد حياتك بمقدار قلب واحد (الحد الأقصى 5)' },
};

export const SKINS: SkinDef[] = [
  { id: 'default', name: 'السلة الذهبية', price: 0, a: '#ffe88a', b: '#e8890c', trim: '#fff7d6' },
  { id: 'blue', name: 'السلة الجليدية', price: 150, a: '#b8f0ff', b: '#168ac7', trim: '#e0f8ff' },
  { id: 'purple', name: 'السلة الملكية', price: 300, a: '#dfb5ff', b: '#7436bd', trim: '#f3e5ff' },
  { id: 'red', name: 'السلة النارية', price: 500, a: '#ffb0a0', b: '#d52c36', trim: '#ffe1d6' },
  { id: 'green', name: 'سلة الطاقة', price: 750, a: '#baffbd', b: '#199b62', trim: '#e2ffe5' },
  { id: 'crystal', name: 'السلة الكريستالية', price: 950, a: '#a5f3fc', b: '#0284c7', trim: '#ffffff' },
  { id: 'dark', name: 'السلة المظلمة', price: 1200, a: '#a5a7cc', b: '#25243e', trim: '#c7c8e6' },
  { id: 'celestial', name: 'السلة السماوية', price: 1600, a: '#fde68a', b: '#6d28d9', trim: '#fef3c7' },
];

export const THEMES: ThemeDef[] = [
  { id: 'space', name: 'الفضاء الأزرق', price: 0, hue: 0, accent: '#7fd4ff' },
  { id: 'aurora', name: 'الشفق القطبي', price: 400, hue: 120, accent: '#7dffb0' },
  { id: 'ember', name: 'سديم الجمر', price: 400, hue: -40, accent: '#ff9a3c' },
  { id: 'nebula', name: 'أعماق المجرة', price: 650, hue: 65, accent: '#c98bff' },
  { id: 'golden', name: 'المجرة الذهبية', price: 850, hue: 200, accent: '#ffd34d' },
];

export const TRAILS: TrailDef[] = [
  { id: 'default', name: 'وهج النجوم', desc: 'أثر ضوئي كلاسيكي ناعم خلف السلة', price: 0, colors: ['#ffd34d', '#fff2b0'] },
  { id: 'cyan', name: 'شعاع البلازما', desc: 'أثر أزرق كهربائي حاد عند الحركة السريعة', price: 220, colors: ['#38bdf8', '#a5f3fc'] },
  { id: 'fire', name: 'ذيل الشهاب', desc: 'أثر ناري متوهج يتطاير كالنيازك', price: 420, colors: ['#fb7185', '#fb923c', '#fde047'] },
  { id: 'rainbow', name: 'طيف قوس قزح', desc: 'أثر متعدد الألوان يتلألأ في الفضاء', price: 680, colors: ['#ff5d73', '#ffd34d', '#7dffb0', '#7fd4ff', '#c98bff'] },
];

export const BOOSTERS: BoosterDef[] = [
  {
    id: 'startX2',
    name: 'مضاعف البداية ×2',
    desc: 'تبدأ الجولة القادمة بمضاعف نقاط ×2 نشط تلقائيًا',
    price: 60,
    maxStack: 5,
  },
  {
    id: 'startMagnet',
    name: 'مغناطيس البداية',
    desc: 'تبدأ الجولة القادمة بمجال مغناطيسي يجذب النجوم فورًا',
    price: 55,
    maxStack: 5,
  },
  {
    id: 'startHeart',
    name: 'قلب احتياطي',
    desc: 'يضيف +1 حياة إضافية عند بداية الجولة القادمة (بحد أقصى 5)',
    price: 80,
    maxStack: 3,
  },
];

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'magnetLvl',
    name: 'مغناطيس أقوى',
    desc: 'يزيد مدة عمل المغناطيس بمقدار 1.5 ثانية لكل مستوى',
    maxLevel: 3,
    basePrice: 120,
    priceStep: 140,
  },
  {
    id: 'durationLvl',
    name: 'إطالة القدرات',
    desc: 'يزيد مدة التبطئة والمضاعف والسلة العريضة 1.5 ثانية لكل مستوى',
    maxLevel: 3,
    basePrice: 150,
    priceStep: 160,
  },
  {
    id: 'goldLuck',
    name: 'حظ النجوم الذهبية',
    desc: 'يرفع احتمالية ظهور النجوم الذهبية وقوس قزح',
    maxLevel: 3,
    basePrice: 180,
    priceStep: 180,
  },
  {
    id: 'startShield',
    name: 'درع الانطلاق',
    desc: 'تبدأ كل مرحلة بدرع واقٍ جاهز من البداية',
    maxLevel: 1,
    basePrice: 450,
    priceStep: 0,
  },
];

export function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const LEVELS: LevelConfig[] = Array.from({ length: TOTAL_LEVELS }, (_, i) => {
  const boss = i % 4 === 3;
  const bKind = BOSS_KINDS[Math.floor(i / 4) % 6];
  const name = i < 24 ? BASE_NAMES[i] : boss ? BOSS_NAMES[Math.floor(i / 4) % 6] : `عالم ${i + 1}`;
  const r = mulberry32(i * 131 + 7)();
  const mod: LevelModifier = i < 24 ? null : (['dense', 'fast', 'wind', 'gold'][Math.floor(r * 4)] as Exclude<LevelModifier, null>);
  let speed = Math.min(2.25 + i * 0.22, 4.6) + Math.min(Math.max(0, i - 10), 30) * 0.05;
  if (mod === 'fast') speed *= 1.18;
  const gap = Math.max(20, 48 - i * 1.3) * (mod === 'dense' ? 0.72 : 1);
  const hp = boss ? 12 + Math.floor(i / 4) * 3 : 0;
  const goal = boss
    ? 0
    : Math.round(22 + Math.min(i, 11) * 12 + Math.min(Math.max(0, i - 11), 30) * 6 + (i % 4 === 2 ? 10 : 0));

  return {
    index: i,
    name,
    boss,
    bossKind: bKind,
    mod,
    speed,
    gap,
    hp,
    goal,
  };
});

export const DAILY_STREAK_REWARDS = [30, 50, 80, 120, 200];

export const SKILL_INFO = [
  {
    id: 'dash',
    key: 'Shift / سحب',
    name: 'الاندفاع السريع',
    desc: 'قفزة خاطفة مع حماية لحظية لتفادي القنابل والوصول السريع للنجوم.',
  },
  {
    id: 'cannon',
    key: 'Q / شعاع',
    name: 'مدفع النجوم البلازمي',
    desc: 'يطلق شعاع ليزر عمودي يدمر المخاطر في مساره ويوجه ضررًا مباشرًا للزعيم.',
  },
  {
    id: 'pulse',
    key: 'E / نبضة',
    name: 'النبضة الكهرومغناطيسية',
    desc: 'موجة صدمة دائرية تحوّل القنابل القريبة لنقاط وتمنح حماية مؤقتة وتصعق الزعيم.',
  },
] as const;

export function rewardForLevel(index: number): number {
  return 50 + Math.floor(index / 4) * 25;
}

export function replayRewardForLevel(index: number): number {
  return 15 + Math.floor(index / 5) * 5;
}

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function yesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function dailyLevelIndex(): number {
  let h = 0;
  for (const c of todayKey()) {
    h = (h * 31 + c.charCodeAt(0)) >>> 0;
  }
  return h % 24;
}

export function createRandomDailyMission(): import('../types/game').DailyMission {
  const pool: Array<() => import('../types/game').DailyMission> = [
    () => ({
      kind: 'coins',
      title: 'اجمع 5 عملات ذهبية',
      target: 5,
      current: 0,
      completed: false,
      bonusCoins: 80,
    }),
    () => ({
      kind: 'survive',
      title: 'ابقَ حيًا لمدة 30 ثانية',
      target: 30,
      current: 0,
      completed: false,
      bonusCoins: 75,
    }),
    () => ({
      kind: 'combo',
      title: 'وصل لكومبو ×4 في الجولة',
      target: 4,
      current: 1,
      completed: false,
      bonusCoins: 70,
    }),
    () => ({
      kind: 'specialStars',
      title: 'التقط 3 نجوم خاصة (ذهبية أو قزحية)',
      target: 3,
      current: 0,
      completed: false,
      bonusCoins: 85,
    }),
  ];
  const pick = pool[Math.floor(Math.random() * pool.length)];
  return pick();
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first', icon: 'medal', title: 'أول فوز', desc: 'اكسب أول مرحلة', check: (_, s) => s.wins >= 1 },
  { id: 'stars3', icon: 'star', title: 'نجم ذهبي', desc: 'اكسب 3 نجوم في مرحلة', check: (p) => p.stars.some((s) => s >= 3) },
  { id: 'combo', icon: 'flame', title: 'سيد الكومبو', desc: 'اوصل لكومبو ×5', check: (_, s) => s.maxCombo >= 5 },
  { id: 'score300', icon: 'target', title: 'جامع محترف', desc: 'اجمع 300 نقطة في جولة واحدة', check: (_, s) => s.best >= 300 },
  { id: 'hun', icon: 'sparkle', title: 'صياد النجوم', desc: 'اجمع 500 نجمة إجمالاً', check: (_, s) => s.tot >= 500 },
  { id: 'tot2k', icon: 'sparkle', title: 'مجرّة كاملة', desc: 'اجمع 2000 نجمة إجمالاً', check: (_, s) => s.tot >= 2000 },
  { id: 'boss', icon: 'crown', title: 'قاتل الزعماء', desc: 'اهزم زعيمًا للمرة الأولى', check: (_, s) => s.bosses >= 1 },
  { id: 'boss5', icon: 'crown', title: 'صياد الزعماء', desc: 'اهزم 5 زعماء', check: (_, s) => s.bosses >= 5 },
  { id: 'nuke', icon: 'bomb', title: 'مدمر المخاطر', desc: 'استخدم قنبلة التنظيف', check: (_, s) => s.nukes >= 1 },
  { id: 'rain', icon: 'rainbow', title: 'حظ سعيد', desc: 'التقط نجمة قوس قزح', check: (_, s) => s.rain >= 1 },
  { id: 'w10', icon: 'trophy', title: 'محترف المجرة', desc: 'اكسب 10 مراحل', check: (_, s) => s.wins >= 10 },
  { id: 'lvl50', icon: 'target', title: 'منتصف الطريق', desc: 'اوصل للمرحلة 50', check: (p) => p.unlocked >= 49 },
  { id: 'perfect', icon: 'heart', title: 'بلا خدش', desc: 'اكسب مرحلة دون تلقي أي ضربة', check: (_, s) => s.perfect >= 1 },
  { id: 'daily', icon: 'calendar', title: 'تحدي اليوم', desc: 'أكمل تحدي اليوم', check: (_, s) => s.dailies >= 1 },
  { id: 'skin', icon: 'cart', title: 'تسوّق أنيق', desc: 'اشترِ أول سلة من المتجر', check: (p) => p.skins.length > 1 },
  { id: 'dash10', icon: 'zap', title: 'سرعة الضوء', desc: 'استخدم مهارة الاندفاع 10 مرات', check: (_, s) => s.dashes >= 10 },
  { id: 'all', icon: 'trophy', title: 'أسطورة المجرة', desc: 'اكسب جميع المراحل الـ 100', check: (p) => p.stars.filter(Boolean).length >= TOTAL_LEVELS },
];
