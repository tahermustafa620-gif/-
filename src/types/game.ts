export type GameScreen =
  | 'menu'
  | 'play'
  | 'pause'
  | 'win'
  | 'lose'
  | 'shop'
  | 'achievements'
  | 'leaderboard'
  | 'settings'
  | 'help'
  | 'about'
  | 'dev';

export type PlayMode = 'campaign' | 'daily' | 'endless';

export type BossKind = 'orb' | 'comet' | 'void' | 'golem' | 'volcano' | 'hole';

export type LevelModifier = 'dense' | 'fast' | 'wind' | 'gold' | null;

export type ItemType =
  | 'star'
  | 'gold'
  | 'rainbow'
  | 'weakcore'
  | 'bomb'
  | 'meteor'
  | 'bat'
  | 'lava'
  | 'heart'
  | 'shield'
  | 'slow'
  | 'magnet'
  | 'x2'
  | 'wide'
  | 'nuke';

export interface LevelConfig {
  index: number;
  name: string;
  boss: boolean;
  bossKind: BossKind;
  mod: LevelModifier;
  speed: number;
  gap: number;
  hp: number;
  goal: number;
}

export interface SkinDef {
  id: string;
  name: string;
  price: number;
  a: string;
  b: string;
  trim?: string;
}

export interface ThemeDef {
  id: string;
  name: string;
  price: number;
  hue: number;
  accent: string;
}

export interface TrailDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  colors: string[];
}

export interface BoosterDef {
  id: keyof PlayerBoosters;
  name: string;
  desc: string;
  price: number;
  maxStack: number;
}

export interface PlayerBoosters {
  startX2: number;
  startHeart: number;
  startMagnet: number;
}

export interface UpgradeDef {
  id: keyof PlayerUpgrades;
  name: string;
  desc: string;
  maxLevel: number;
  basePrice: number;
  priceStep: number;
}

export interface PlayerUpgrades {
  magnetLvl: number;
  durationLvl: number;
  startShield: number;
  goldLuck: number;
}

export interface PlayerProgress {
  unlocked: number;
  stars: number[];
  coins: number;
  xp: number;
  level: number;
  rewarded: number[];
  skins: string[];
  skin: string;
  themes: string[];
  theme: string;
  trails: string[];
  trail: string;
  upgrades: PlayerUpgrades;
  boosters: PlayerBoosters;
  endlessBest: number;
}

export interface PlayerStats {
  tot: number;
  wins: number;
  bosses: number;
  best: number;
  nukes: number;
  rain: number;
  maxCombo: number;
  spent: number;
  lost: number;
  perfect: number;
  dailies: number;
  dashes: number;
}

export interface GameSettings {
  vol: number;
  mus: number;
  vib: boolean;
  diff: 0 | 1 | 2;
  unlockAll: boolean;
  touchButtons: boolean;
  quizBonus: boolean;
  seen: Record<string, number>;
}

export interface DevOptions {
  godMode: boolean;
  oneHitBoss: boolean;
  autoMagnet: boolean;
  timeScale: 0.5 | 1 | 1.5;
}

export interface DailyState {
  day: string;
  done: boolean;
  streak: number;
  lastClaimDay: string;
}

export interface LeaderboardEntry {
  score: number;
  level: number;
  mode: PlayMode;
  date: string;
}

export interface GlobalLeaderboardEntry {
  id: string;
  uid: string;
  playerName: string;
  score: number;
  level: number;
  mode: PlayMode;
  dateLabel: string;
}

export interface AchievementDef {
  id: string;
  icon: string;
  title: string;
  desc: string;
  check: (prog: PlayerProgress, stats: PlayerStats) => boolean;
}

export type DailyMissionKind = 'coins' | 'survive' | 'combo' | 'specialStars';

export interface DailyMission {
  kind: DailyMissionKind;
  title: string;
  target: number;
  current: number;
  completed: boolean;
  bonusCoins: number;
}

export interface LiveHUDState {
  score: number;
  goal: number;
  lives: number;
  maxLives: number;
  streak: number;
  mult: number;
  shield: boolean;
  slow: number;
  magnet: number;
  dbl: number;
  wide: number;
  dashCd: number;
  dashMaxCd: number;
  cannonCd: number;
  cannonMaxCd: number;
  pulseCd: number;
  pulseMaxCd: number;
  bossHp: number;
  bossMaxHp: number;
  bossExposed: boolean;
  bossEnraged: boolean;
  bossStagger: number;
  bossName: string;
  levelIndex: number;
  levelName: string;
  mode: PlayMode;
  endlessWave: number;
  runCoins: number;
  dailyMission: DailyMission | null;
}
