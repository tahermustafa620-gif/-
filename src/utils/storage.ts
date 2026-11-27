import {
  DailyState,
  GameSettings,
  LeaderboardEntry,
  PlayerProgress,
  PlayerStats,
} from '../types/game';
import { TOTAL_LEVELS } from '../data/gameData';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

function safeParse<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return Object.assign({}, fallback, JSON.parse(raw));
  } catch {
    return fallback;
  }
}

export function loadProgress(): PlayerProgress {
  // Support migrating legacy sc3_prog keys seamlessly
  const legacy = safeParse<Record<string, unknown>>('sc3_prog', {});
  const v4 = safeParse<Partial<PlayerProgress>>('sc4_prog', {});

  const merged: PlayerProgress = {
    unlocked: clamp(Number(v4.unlocked ?? legacy.un ?? 0) || 0, 0, TOTAL_LEVELS - 1),
    stars: Array.isArray(v4.stars) ? v4.stars : Array.isArray(legacy.st) ? (legacy.st as number[]) : [],
    coins: Math.max(0, Number(v4.coins ?? legacy.coins ?? 0) || 0),
    xp: Math.max(0, Number(v4.xp ?? legacy.xp ?? 0) || 0),
    level: Math.max(1, Number(v4.level ?? legacy.level ?? 1) || 1),
    rewarded: Array.isArray(v4.rewarded) ? v4.rewarded : Array.isArray(legacy.rewarded) ? (legacy.rewarded as number[]) : [],
    skins: Array.isArray(v4.skins) ? v4.skins : Array.isArray(legacy.skins) ? (legacy.skins as string[]) : ['default'],
    skin: String(v4.skin ?? legacy.skin ?? 'default'),
    themes: Array.isArray(v4.themes) ? v4.themes : Array.isArray(legacy.themes) ? (legacy.themes as string[]) : ['space'],
    theme: String(v4.theme ?? legacy.theme ?? 'space'),
    trails: Array.isArray(v4.trails) ? v4.trails : ['default'],
    trail: String(v4.trail ?? 'default'),
    upgrades: Object.assign(
      { magnetLvl: 0, durationLvl: 0, startShield: 0, goldLuck: 0 },
      v4.upgrades || {}
    ),
    boosters: Object.assign(
      { startX2: 0, startHeart: 0, startMagnet: 0 },
      v4.boosters || {}
    ),
    endlessBest: Math.max(0, Number(v4.endlessBest ?? 0) || 0),
  };

  if (!merged.skins.includes('default')) merged.skins.push('default');
  if (!merged.skins.includes(merged.skin)) merged.skin = 'default';
  if (!merged.themes.includes('space')) merged.themes.push('space');
  if (!merged.themes.includes(merged.theme)) merged.theme = 'space';
  if (!merged.trails.includes('default')) merged.trails.push('default');
  if (!merged.trails.includes(merged.trail)) merged.trail = 'default';
  merged.level = 1 + Math.floor(merged.xp / 100);

  return merged;
}

export function loadStats(): PlayerStats {
  const legacy = safeParse<Record<string, unknown>>('sc3_stats', {});
  const v4 = safeParse<Partial<PlayerStats>>('sc4_stats', {});
  const keys: (keyof PlayerStats)[] = [
    'tot',
    'wins',
    'bosses',
    'best',
    'nukes',
    'rain',
    'maxCombo',
    'spent',
    'lost',
    'perfect',
    'dailies',
    'dashes',
  ];
  const out = {} as PlayerStats;
  for (const k of keys) {
    out[k] = Math.max(0, Number(v4[k] ?? legacy[k] ?? 0) || 0);
  }
  return out;
}

export function loadAchievements(): Record<string, number> {
  const legacy = safeParse<Record<string, number>>('sc3_ach', {});
  const v4 = safeParse<Record<string, number>>('sc4_ach', {});
  return Object.assign({}, legacy, v4);
}

export function loadSettings(): GameSettings {
  const legacy = safeParse<Record<string, unknown>>('sc3_set', {});
  const v4 = safeParse<Partial<GameSettings>>('sc4_set', {});
  const diffRaw = Number(v4.diff ?? legacy.diff ?? 1);
  return {
    vol: clamp(Number(v4.vol ?? legacy.vol ?? 70), 0, 100),
    mus: clamp(Number(v4.mus ?? legacy.mus ?? 40), 0, 100),
    vib: Boolean(v4.vib ?? legacy.vib ?? true),
    diff: (diffRaw === 0 || diffRaw === 1 || diffRaw === 2 ? diffRaw : 1) as 0 | 1 | 2,
    unlockAll: Boolean(v4.unlockAll ?? true),
    touchButtons: Boolean(v4.touchButtons ?? false),
    quizBonus: Boolean(v4.quizBonus ?? true),
    seen: Object.assign({}, (legacy.seen as Record<string, number>) || {}, v4.seen || {}),
  };
}

export function loadDaily(): DailyState {
  const fallback: DailyState = { day: '', done: false, streak: 0, lastClaimDay: '' };
  const legacy = safeParse<Partial<DailyState>>('sc3_daily', fallback);
  const v4 = safeParse<Partial<DailyState>>('sc4_daily', legacy);
  return {
    day: String(v4.day ?? ''),
    done: Boolean(v4.done ?? false),
    streak: Math.max(0, Number(v4.streak ?? 0) || 0),
    lastClaimDay: String(v4.lastClaimDay ?? ''),
  };
}

export function mergeCloudState(
  local: {
    progress: PlayerProgress;
    stats: PlayerStats;
    ach: Record<string, number>;
    daily: DailyState;
  },
  cloud: Partial<{
    unlocked: number;
    coins: number;
    xp: number;
    endlessBest: number;
    skin: string;
    theme: string;
    trail: string;
    stars: number[];
    rewarded: number[];
    skins: string[];
    themes: string[];
    trails: string[];
    upgrades: PlayerProgress['upgrades'];
    boosters: PlayerProgress['boosters'];
    stats: PlayerStats;
    ach: Record<string, number>;
    daily: DailyState;
  }>
) {
  const starsLen = Math.max(local.progress.stars.length, cloud.stars?.length || 0);
  const mergedStars: number[] = Array.from({ length: starsLen }, (_, i) =>
    Math.max(local.progress.stars[i] || 0, cloud.stars?.[i] || 0)
  );
  const rewardedSet = new Set([...local.progress.rewarded, ...(cloud.rewarded || [])]);
  const skinsSet = new Set([...local.progress.skins, ...(cloud.skins || [])]);
  const themesSet = new Set([...local.progress.themes, ...(cloud.themes || [])]);
  const trailsSet = new Set([...local.progress.trails, ...(cloud.trails || [])]);
  const mergedXp = Math.max(local.progress.xp, cloud.xp || 0);

  const progress: PlayerProgress = {
    unlocked: Math.max(local.progress.unlocked, cloud.unlocked || 0),
    stars: mergedStars,
    coins: Math.max(local.progress.coins, cloud.coins || 0),
    xp: mergedXp,
    level: 1 + Math.floor(mergedXp / 100),
    rewarded: Array.from(rewardedSet),
    skins: Array.from(skinsSet),
    skin: cloud.skin && skinsSet.has(cloud.skin) ? cloud.skin : local.progress.skin,
    themes: Array.from(themesSet),
    theme: cloud.theme && themesSet.has(cloud.theme) ? cloud.theme : local.progress.theme,
    trails: Array.from(trailsSet),
    trail: cloud.trail && trailsSet.has(cloud.trail) ? cloud.trail : local.progress.trail,
    upgrades: {
      magnetLvl: Math.max(local.progress.upgrades.magnetLvl, cloud.upgrades?.magnetLvl || 0),
      durationLvl: Math.max(local.progress.upgrades.durationLvl, cloud.upgrades?.durationLvl || 0),
      startShield: Math.max(local.progress.upgrades.startShield, cloud.upgrades?.startShield || 0),
      goldLuck: Math.max(local.progress.upgrades.goldLuck, cloud.upgrades?.goldLuck || 0),
    },
    boosters: {
      startX2: Math.max(local.progress.boosters.startX2, cloud.boosters?.startX2 || 0),
      startHeart: Math.max(local.progress.boosters.startHeart, cloud.boosters?.startHeart || 0),
      startMagnet: Math.max(local.progress.boosters.startMagnet, cloud.boosters?.startMagnet || 0),
    },
    endlessBest: Math.max(local.progress.endlessBest, cloud.endlessBest || 0),
  };

  const stats: PlayerStats = {
    tot: Math.max(local.stats.tot, cloud.stats?.tot || 0),
    wins: Math.max(local.stats.wins, cloud.stats?.wins || 0),
    bosses: Math.max(local.stats.bosses, cloud.stats?.bosses || 0),
    best: Math.max(local.stats.best, cloud.stats?.best || 0),
    nukes: Math.max(local.stats.nukes, cloud.stats?.nukes || 0),
    rain: Math.max(local.stats.rain, cloud.stats?.rain || 0),
    maxCombo: Math.max(local.stats.maxCombo, cloud.stats?.maxCombo || 0),
    spent: Math.max(local.stats.spent, cloud.stats?.spent || 0),
    lost: Math.max(local.stats.lost, cloud.stats?.lost || 0),
    perfect: Math.max(local.stats.perfect, cloud.stats?.perfect || 0),
    dailies: Math.max(local.stats.dailies, cloud.stats?.dailies || 0),
    dashes: Math.max(local.stats.dashes, cloud.stats?.dashes || 0),
  };

  const ach = { ...local.ach, ...(cloud.ach || {}) };
  const daily: DailyState = {
    day: cloud.daily?.day && cloud.daily.day >= local.daily.day ? cloud.daily.day : local.daily.day,
    done: Boolean(local.daily.done || cloud.daily?.done),
    streak: Math.max(local.daily.streak, cloud.daily?.streak || 0),
    lastClaimDay:
      cloud.daily?.lastClaimDay && cloud.daily.lastClaimDay >= local.daily.lastClaimDay
        ? cloud.daily.lastClaimDay
        : local.daily.lastClaimDay,
  };

  return { progress, stats, ach, daily };
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw4 = localStorage.getItem('sc4_lb');
    if (raw4) {
      const parsed = JSON.parse(raw4);
      if (Array.isArray(parsed)) return parsed;
    }
    const raw3 = localStorage.getItem('sc3_lb');
    if (raw3) {
      const parsed = JSON.parse(raw3);
      if (Array.isArray(parsed)) {
        return parsed.map((e: { s?: number; l?: number; d?: string }) => ({
          score: Number(e.s) || 0,
          level: Number(e.l) || 1,
          mode: 'campaign' as const,
          date: String(e.d || ''),
        }));
      }
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveAll(data: {
  prog: PlayerProgress;
  stats: PlayerStats;
  ach: Record<string, number>;
  settings: GameSettings;
  lb: LeaderboardEntry[];
  daily: DailyState;
}) {
  try {
    localStorage.setItem('sc4_prog', JSON.stringify(data.prog));
    localStorage.setItem('sc4_stats', JSON.stringify(data.stats));
    localStorage.setItem('sc4_ach', JSON.stringify(data.ach));
    localStorage.setItem('sc4_set', JSON.stringify(data.settings));
    localStorage.setItem('sc4_lb', JSON.stringify(data.lb));
    localStorage.setItem('sc4_daily', JSON.stringify(data.daily));
  } catch {
    // ignore quota errors
  }
}

export function clearAllStorage() {
  const keys = [
    'sc3_prog',
    'sc3_stats',
    'sc3_ach',
    'sc3_set',
    'sc3_lb',
    'sc3_daily',
    'sc4_prog',
    'sc4_stats',
    'sc4_ach',
    'sc4_set',
    'sc4_lb',
    'sc4_daily',
  ];
  keys.forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      // ignore
    }
  });
}
