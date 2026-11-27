import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowRight,
  Award,
  Bomb,
  Brain,
  Calendar,
  Check,
  Cloud,
  Coins,
  Cpu,
  Crown,
  Flame,
  Gift,
  Globe,
  Heart,
  HelpCircle,
  Infinity as InfinityIcon,
  Info,
  Layers,
  ListOrdered,
  Lock,
  LogIn,
  Medal,
  Play,
  Rainbow,
  Rocket,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Target,
  Trophy,
  Volume2,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  BOOSTERS,
  DAILY_STREAK_REWARDS,
  DIFFICULTY,
  LEVELS,
  POWERUP_INFO,
  SKILL_INFO,
  SKINS,
  THEMES,
  TOTAL_LEVELS,
  TRAILS,
  UPGRADES,
  dailyLevelIndex,
  todayKey,
} from '../data/gameData';
import { QuizQuestion, pickRandomQuiz } from '../data/quizData';
import { SpriteAtlas, drawBasketEntity } from '../engine/sprites';
import {
  DailyMission,
  DailyState,
  DevOptions,
  GameScreen,
  GameSettings,
  GlobalLeaderboardEntry,
  LeaderboardEntry,
  PlayMode,
  PlayerBoosters,
  PlayerProgress,
  PlayerStats,
  PlayerUpgrades,
} from '../types/game';

interface MenuModalProps {
  screen: GameScreen;
  progress: PlayerProgress;
  stats: PlayerStats;
  ach: Record<string, number>;
  settings: GameSettings;
  daily: DailyState;
  leaderboard: LeaderboardEntry[];
  globalLeaderboard: GlobalLeaderboardEntry[];
  user: User | null;
  spriteAtlas: SpriteAtlas | null;
  lastWin: {
    levelIndex: number;
    mode: PlayMode;
    score: number;
    stars: number;
    reward: number;
    xp: number;
    dailyBonus: number;
    runCoins: number;
    dailyMission: DailyMission | null;
  } | null;
  lastLose: {
    levelIndex: number;
    mode: PlayMode;
    score: number;
    bossHp: number;
    bossMaxHp: number;
    goal: number;
  } | null;
  onPlayLevel: (index: number, mode: PlayMode) => void;
  onResume: () => void;
  onNavigate: (screen: GameScreen) => void;
  onBuySkin: (id: string) => void;
  onSelectSkin: (id: string) => void;
  onBuyTheme: (id: string) => void;
  onSelectTheme: (id: string) => void;
  onBuyTrail: (id: string) => void;
  onSelectTrail: (id: string) => void;
  onBuyUpgrade: (id: keyof PlayerUpgrades) => void;
  onBuyBooster: (id: keyof PlayerBoosters) => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResetAll: () => void;
  onClaimDailyStreak: () => void;
  onSignIn: () => void;
  onRewardQuiz: (coins: number, xp: number) => void;
  isDeveloper: boolean;
  devOptions: DevOptions;
  onUpdateDevOptions: (patch: Partial<DevOptions>) => void;
  onDevAddCoins: (amount: number) => void;
  onDevAddXp: (amount: number) => void;
  onDevUnlockAllContent: () => void;
  onDevInstantWin: () => void;
  onDevClearHazards: () => void;
}

const BasketPreview3D: React.FC<{ skinId: string; equipped?: boolean }> = ({ skinId, equipped }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = 64 * dpr;
    cv.height = 46 * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;
    let tick = 0;
    const render = () => {
      tick += 1;
      ctx.clearRect(0, 0, 64, 46);
      drawBasketEntity(ctx, {
        px: 32,
        vel: Math.sin(tick * 0.04) * 5,
        skinId,
        wide: false,
        shield: Boolean(equipped),
        magnet: false,
        dbl: false,
        inv: 0,
        dashActive: false,
        customY: 20,
        scale: 0.56,
        t: tick,
      });
      if (equipped) {
        raf = requestAnimationFrame(render);
      }
    };
    render();
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [skinId, equipped]);

  return <canvas ref={ref} width={64} height={46} className="w-14 h-10 shrink-0" />;
};

const PowerupPreviewCanvas: React.FC<{
  type: keyof SpriteAtlas;
  atlas: SpriteAtlas | null;
}> = ({ type, atlas }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || !atlas || !atlas[type]) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 28, 28);
    ctx.drawImage(atlas[type], 0, 0, 28, 28);
  }, [atlas, type]);
  return <canvas ref={ref} width={28} height={28} className="shrink-0" />;
};

const AchIcon: React.FC<{ name: string; unlocked: boolean }> = ({ name, unlocked }) => {
  const cls = `w-5 h-5 shrink-0 ${unlocked ? 'text-amber-300' : 'text-slate-500'}`;
  switch (name) {
    case 'medal':
      return <Medal className={cls} />;
    case 'star':
      return <Star className={cls} />;
    case 'flame':
      return <Flame className={cls} />;
    case 'target':
      return <Target className={cls} />;
    case 'sparkle':
      return <Sparkles className={cls} />;
    case 'crown':
      return <Crown className={cls} />;
    case 'bomb':
      return <Bomb className={cls} />;
    case 'rainbow':
      return <Rainbow className={cls} />;
    case 'trophy':
      return <Trophy className={cls} />;
    case 'heart':
      return <Heart className={cls} />;
    case 'calendar':
      return <Calendar className={cls} />;
    case 'cart':
      return <ShoppingBag className={cls} />;
    case 'zap':
      return <Zap className={cls} />;
    default:
      return <Award className={cls} />;
  }
};

export const MenuModal: React.FC<MenuModalProps> = ({
  screen,
  progress,
  stats,
  ach,
  settings,
  daily,
  leaderboard,
  globalLeaderboard,
  user,
  spriteAtlas,
  lastWin,
  lastLose,
  onPlayLevel,
  onResume,
  onNavigate,
  onBuySkin,
  onSelectSkin,
  onBuyTheme,
  onSelectTheme,
  onBuyTrail,
  onSelectTrail,
  onBuyUpgrade,
  onBuyBooster,
  onUpdateSettings,
  onResetAll,
  onClaimDailyStreak,
  onSignIn,
  onRewardQuiz,
  isDeveloper,
  devOptions,
  onUpdateDevOptions,
  onDevAddCoins,
  onDevAddXp,
  onDevUnlockAllContent,
  onDevInstantWin,
  onDevClearHazards,
}) => {
  const [sector, setSector] = useState(() => Math.floor(progress.unlocked / 20));
  const [shopTab, setShopTab] = useState<'skins' | 'trails' | 'themes' | 'upgrades'>('skins');
  const [lbTab, setLbTab] = useState<'global' | 'local'>('global');
  const [confirmReset, setConfirmReset] = useState(false);
  const [quizQuestion, setQuizQuestion] = useState<QuizQuestion>(() => pickRandomQuiz());
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [devLevelInput, setDevLevelInput] = useState<number>(1);
  const logoTapRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 });

  const handleSecretLogoTap = () => {
    const now = Date.now();
    const cur = logoTapRef.current;
    const nextCount = now - cur.lastAt <= 2000 ? cur.count + 1 : 1;
    logoTapRef.current = { count: nextCount, lastAt: now };
    if (nextCount >= 5) {
      logoTapRef.current = { count: 0, lastAt: 0 };
      if (isDeveloper) {
        onNavigate('dev');
      } else if (!user) {
        onSignIn();
      }
    }
  };

  useEffect(() => {
    if (lastWin) {
      setQuizQuestion(pickRandomQuiz(lastWin.score + lastWin.levelIndex));
      setQuizSelected(null);
    }
  }, [lastWin]);

  if (screen === 'play') return null;

  const dailyDoneToday = daily.day === todayKey() && daily.done;
  const streakClaimedToday = daily.lastClaimDay === todayKey();
  const nextStreakIdx = Math.min(DAILY_STREAK_REWARDS.length - 1, Math.max(0, daily.streak));
  const streakReward = DAILY_STREAK_REWARDS[nextStreakIdx];
  const dailyIdx = dailyLevelIndex();

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#070917]/94 rounded-2xl p-3 sm:p-4 overflow-hidden">
      {/* PAUSE OVERLAY */}
      {screen === 'pause' && (
        <div className="w-full max-w-xs text-center flex flex-col gap-4 bg-[#0e1329] border border-white/15 rounded-xl p-6">
          <h2 className="text-2xl font-bold text-white font-display">اللعبة متوقفة</h2>
          <p className="text-sm text-slate-300">اضغط P أو المسافة للمتابعة فورًا</p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-2.5 px-4 rounded-lg bg-amber-400 text-[#1d1300] font-bold text-sm hover:bg-amber-300 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              متابعة اللعب
            </button>
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="w-full py-2.5 px-4 rounded-lg bg-white/10 text-white font-medium text-sm hover:bg-white/15 transition-colors cursor-pointer"
            >
              العودة للقائمة
            </button>
          </div>
        </div>
      )}

      {/* WIN OVERLAY */}
      {screen === 'win' && lastWin && (
        <div className="w-full max-w-sm max-h-full overflow-y-auto custom-scroll text-center flex flex-col gap-3 bg-[#0e1329] border border-white/15 rounded-xl p-5">
          <div>
            <p className="text-xs text-emerald-300 font-bold mb-1">
              {lastWin.mode === 'daily' ? 'تحدي اليوم' : `المرحلة ${lastWin.levelIndex + 1}`}
            </p>
            <h2 className="text-2xl font-bold text-amber-300 font-display">أحسنت! انتصار رائع</h2>
          </div>

          <div className="flex items-center justify-center gap-2 py-0.5">
            {[0, 1, 2].map((i) => (
              <Star
                key={i}
                className={`w-7 h-7 ${
                  i < lastWin.stars ? 'text-amber-300 fill-amber-300' : 'text-white/20'
                }`}
              />
            ))}
          </div>

          <div className="rounded-lg bg-white/5 border border-white/10 p-3 text-sm flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">النتيجة النهائية</span>
              <span className="font-bold font-mono-num text-white">{lastWin.score}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">المكافأة المكتسبة</span>
              <span className="font-bold font-mono-num text-amber-300">
                +{lastWin.reward + lastWin.runCoins} عملة
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">نقاط الخبرة</span>
              <span className="font-bold font-mono-num text-sky-300">+{lastWin.xp} XP</span>
            </div>
            {lastWin.dailyBonus > 0 && (
              <div className="flex items-center justify-between text-emerald-300 pt-1 border-t border-white/10">
                <span>مكافأة تحدي اليوم</span>
                <span className="font-bold font-mono-num">+{lastWin.dailyBonus} عملة</span>
              </div>
            )}
            {lastWin.dailyMission && (
              <div className="flex items-center justify-between text-xs pt-1 border-t border-white/10">
                <span className="text-slate-300">{lastWin.dailyMission.title}</span>
                <span className={lastWin.dailyMission.completed ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
                  {lastWin.dailyMission.completed
                    ? `مكتملة (+${lastWin.dailyMission.bonusCoins})`
                    : `${lastWin.dailyMission.current}/${lastWin.dailyMission.target}`}
                </span>
              </div>
            )}
          </div>

          {settings.quizBonus && (
            <div className="rounded-xl bg-sky-500/10 border border-sky-400/25 p-3 text-right flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                  <Brain className="w-3.5 h-3.5 shrink-0" />
                  تحدي المعرفة ({quizQuestion.category === 'space' ? 'الفضاء' : 'رياضيات'})
                </span>
                <span className="text-[11px] font-bold font-mono-num text-amber-300">
                  +25 عملة · +20 XP
                </span>
              </div>
              <p className="text-xs font-medium text-white leading-relaxed">{quizQuestion.question}</p>
              <div className="grid grid-cols-2 gap-1.5">
                {quizQuestion.options.map((opt, idx) => {
                  const answered = quizSelected !== null;
                  const isCorrect = idx === quizQuestion.answerIdx;
                  const isPicked = quizSelected === idx;
                  let btnCls =
                    'bg-white/5 border-white/10 text-slate-200 hover:bg-white/15 cursor-pointer';
                  if (answered) {
                    if (isCorrect) {
                      btnCls = 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200';
                    } else if (isPicked) {
                      btnCls = 'bg-rose-500/25 border-rose-400/60 text-rose-200';
                    } else {
                      btnCls = 'bg-white/[0.03] border-white/5 text-slate-500';
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={answered}
                      onClick={() => {
                        setQuizSelected(idx);
                        if (idx === quizQuestion.answerIdx) {
                          onRewardQuiz(25, 20);
                        }
                      }}
                      className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold transition-colors ${btnCls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {quizSelected !== null && (
                <p
                  className={`text-[11px] leading-relaxed ${
                    quizSelected === quizQuestion.answerIdx ? 'text-emerald-300' : 'text-amber-200'
                  }`}
                >
                  {quizSelected === quizQuestion.answerIdx ? 'إجابة صحيحة! ' : 'معلومة سريعة: '}
                  {quizQuestion.fact}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2">
            {lastWin.mode === 'campaign' && lastWin.levelIndex < TOTAL_LEVELS - 1 && (
              <button
                type="button"
                onClick={() => onPlayLevel(lastWin.levelIndex + 1, 'campaign')}
                className="flex-1 py-2.5 px-4 rounded-lg bg-amber-400 text-[#1d1300] font-bold text-sm hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                المرحلة التالية
              </button>
            )}
            <button
              type="button"
              onClick={() => onPlayLevel(lastWin.levelIndex, lastWin.mode)}
              className="py-2.5 px-4 rounded-lg bg-white/10 text-white font-medium text-sm hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              إعادة
            </button>
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="py-2.5 px-4 rounded-lg bg-white/10 text-white font-medium text-sm hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              القائمة
            </button>
          </div>
        </div>
      )}

      {/* LOSE OVERLAY */}
      {screen === 'lose' && lastLose && (
        <div className="w-full max-w-sm text-center flex flex-col gap-4 bg-[#0e1329] border border-white/15 rounded-xl p-6">
          <div>
            <p className="text-xs text-slate-400 mb-1">
              {lastLose.mode === 'endless'
                ? 'الوضع اللانهائي'
                : lastLose.mode === 'daily'
                  ? 'تحدي اليوم'
                  : `المرحلة ${lastLose.levelIndex + 1}`}
            </p>
            <h2 className="text-2xl font-bold text-rose-400 font-display">انتهت المحاولة</h2>
          </div>

          <div className="rounded-lg bg-white/5 border border-white/10 p-3 text-sm flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">النتيجة المسجلة</span>
              <span className="font-bold font-mono-num text-white">{lastLose.score}</span>
            </div>
            {lastLose.bossMaxHp > 0 ? (
              <div className="flex items-center justify-between">
                <span className="text-slate-400">صحة الزعيم المتبقية</span>
                <span className="font-bold font-mono-num text-rose-300">
                  {lastLose.bossHp} / {lastLose.bossMaxHp}
                </span>
              </div>
            ) : (
              lastLose.mode !== 'endless' && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">الهدف المطلوب</span>
                  <span className="font-bold font-mono-num text-amber-300">{lastLose.goal}</span>
                </div>
              )
            )}
          </div>

          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => onPlayLevel(lastLose.levelIndex, lastLose.mode)}
              className="flex-1 py-2.5 px-4 rounded-lg bg-amber-400 text-[#1d1300] font-bold text-sm hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              حاول مرة أخرى
            </button>
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="py-2.5 px-4 rounded-lg bg-white/10 text-white font-medium text-sm hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              القائمة
            </button>
          </div>
        </div>
      )}

      {/* MAIN MENU & LEVEL SELECT */}
      {screen === 'menu' && (
        <div className="w-full h-full flex flex-col gap-3 overflow-hidden">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div className="min-w-0">
              <h2
                onClick={handleSecretLogoTap}
                className="text-xl font-extrabold text-amber-300 font-display leading-tight select-none"
              >
                صيد النجوم
              </h2>
              <p className="text-xs text-slate-400 font-mono-num truncate">
                المستوى {progress.level} · {progress.coins} عملة · {stats.wins} فوز
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                title="عن المشروع"
                className="p-2 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-200 hover:bg-sky-500/25 transition-colors cursor-pointer"
              >
                <Info className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="py-2 px-3 rounded-lg bg-white/10 border border-white/15 text-amber-300 font-bold text-xs hover:bg-white/15 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                المتجر
              </button>
              <button
                type="button"
                onClick={() => onPlayLevel(progress.unlocked, 'campaign')}
                className="py-2 px-3.5 rounded-lg bg-amber-400 text-[#1d1300] font-bold text-xs hover:bg-amber-300 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                العب ({progress.unlocked + 1})
              </button>
            </div>
          </div>

          {/* Daily Login Streak Banner */}
          {!streakClaimedToday && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-gradient-to-l from-amber-500/15 to-emerald-500/10 border border-amber-400/35">
              <div className="min-w-0">
                <p className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  هدية الدخول اليومي (يوم {daily.streak + 1})
                </p>
                <p className="text-[11px] text-slate-300 truncate">
                  حافظ على دخولك اليومي لمضاعفة العملات المجانية!
                </p>
              </div>
              <button
                type="button"
                onClick={onClaimDailyStreak}
                className="py-1.5 px-3 rounded-lg bg-amber-400 text-[#1d1300] text-xs font-bold font-mono-num hover:bg-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                +{streakReward} عملة
              </button>
            </div>
          )}

          {/* Special Modes Row */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onPlayLevel(dailyIdx, 'daily')}
              className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#141b38] border border-amber-400/25 hover:border-amber-400/55 transition-colors text-right cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-amber-300 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  تحدي اليوم
                </p>
                <p className="text-[11px] text-slate-300 truncate">
                  {dailyDoneToday ? 'مكتمل اليوم · مهام عشوائية' : 'مهمة فرعية + 200 عملة'}
                </p>
              </div>
              {dailyDoneToday && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
            </button>

            <button
              type="button"
              onClick={() => onPlayLevel(0, 'endless')}
              className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#141b38] border border-sky-400/25 hover:border-sky-400/55 transition-colors text-right cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-sky-300 flex items-center gap-1">
                  <InfinityIcon className="w-3.5 h-3.5 shrink-0" />
                  الوضع اللانهائي
                </p>
                <p className="text-[11px] text-slate-300 font-mono-num truncate">
                  الأفضل: {progress.endlessBest} نقطة
                </p>
              </div>
            </button>
          </div>

          {/* 5 Sector Tabs */}
          <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg">
            {[0, 1, 2, 3, 4].map((sec) => {
              const start = sec * 20 + 1;
              const end = (sec + 1) * 20;
              const active = sector === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSector(sec)}
                  className={`flex-1 py-1.5 rounded-md text-[11px] font-bold font-mono-num transition-colors whitespace-nowrap cursor-pointer ${
                    active ? 'bg-amber-400 text-[#1d1300]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {start}–{end}
                </button>
              );
            })}
          </div>

          {/* 20-Level Grid for Selected Sector */}
          <div className="flex-1 overflow-y-auto custom-scroll pl-1">
            <div className="grid grid-cols-4 gap-2 pb-2">
              {LEVELS.slice(sector * 20, (sector + 1) * 20).map((lv) => {
                const open = settings.unlockAll || lv.index <= progress.unlocked;
                const st = progress.stars[lv.index] || 0;
                return (
                  <button
                    key={lv.index}
                    type="button"
                    disabled={!open}
                    onClick={() => onPlayLevel(lv.index, 'campaign')}
                    className={`relative flex flex-col items-center justify-center rounded-xl py-2.5 px-1 border transition-colors min-h-[58px] ${
                      open
                        ? lv.boss
                          ? 'bg-rose-500/10 border-rose-400/35 hover:bg-rose-500/20 text-white cursor-pointer'
                          : 'bg-white/5 border-white/10 hover:bg-white/10 text-white cursor-pointer'
                        : 'bg-white/[0.02] border-white/5 text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center gap-1 font-bold text-sm font-mono-num">
                      {open ? lv.index + 1 : <Lock className="w-3.5 h-3.5" />}
                      {lv.boss && open && <Crown className="w-3 h-3 text-amber-300" />}
                    </div>
                    {open && (
                      <div className="flex items-center gap-0.5 mt-1">
                        {[0, 1, 2].map((sIdx) => (
                          <Star
                            key={sIdx}
                            className={`w-2.5 h-2.5 ${
                              sIdx < st ? 'text-amber-300 fill-amber-300' : 'text-white/20'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Quick Menu Footer inside Modal */}
          <div className="grid grid-cols-5 gap-1.5 pt-2 border-t border-white/10 lg:hidden">
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="py-2 rounded-lg bg-white/5 text-[11px] font-medium text-slate-200 flex flex-col items-center gap-1 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-amber-300" />
              المتجر
            </button>
            <button
              type="button"
              onClick={() => onNavigate('achievements')}
              className="py-2 rounded-lg bg-white/5 text-[11px] font-medium text-slate-200 flex flex-col items-center gap-1 cursor-pointer"
            >
              <Award className="w-3.5 h-3.5 text-amber-300" />
              الإنجازات
            </button>
            <button
              type="button"
              onClick={() => onNavigate('leaderboard')}
              className="py-2 rounded-lg bg-white/5 text-[11px] font-medium text-slate-200 flex flex-col items-center gap-1 cursor-pointer"
            >
              <ListOrdered className="w-3.5 h-3.5 text-amber-300" />
              الصدارة
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="py-2 rounded-lg bg-white/5 text-[11px] font-medium text-slate-200 flex flex-col items-center gap-1 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-amber-300" />
              الإعدادات
            </button>
            <button
              type="button"
              onClick={() => onNavigate('help')}
              className="py-2 rounded-lg bg-white/5 text-[11px] font-medium text-slate-200 flex flex-col items-center gap-1 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-amber-300" />
              الشرح
            </button>
          </div>
        </div>
      )}

      {/* SHOP SCREEN */}
      {screen === 'shop' && (
        <div className="w-full h-full flex flex-col gap-3 overflow-hidden">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <h2 className="text-lg font-bold text-amber-300 font-display flex items-center gap-2">
              <ShoppingBag className="w-5 h-5" />
              متجر المجرة
            </h2>
            <span className="text-sm font-bold text-amber-300 font-mono-num flex items-center gap-1">
              <Coins className="w-4 h-4" />
              {progress.coins}
            </span>
          </div>

          <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg">
            {[
              { id: 'skins' as const, label: 'السلال' },
              { id: 'trails' as const, label: 'الآثار' },
              { id: 'themes' as const, label: 'الخلفيات' },
              { id: 'upgrades' as const, label: 'الترقيات' },
            ].map((tb) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => setShopTab(tb.id)}
                className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  shopTab === tb.id ? 'bg-amber-400 text-[#1d1300]' : 'text-slate-300 hover:text-white'
                }`}
              >
                {tb.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto custom-scroll flex flex-col gap-2 pl-1">
            {shopTab === 'skins' &&
              SKINS.map((sk) => {
                const own = progress.skins.includes(sk.id);
                const sel = progress.skin === sk.id;
                const canBuy = progress.coins >= sk.price;
                return (
                  <div
                    key={sk.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10"
                  >
                    <BasketPreview3D skinId={sk.id} equipped={sel} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white">{sk.name}</p>
                      <p className="text-xs text-slate-400 font-mono-num">
                        {sel ? 'محددة حاليًا' : own ? 'مملوكة' : `${sk.price} عملة`}
                      </p>
                    </div>
                    {sel ? (
                      <button
                        type="button"
                        disabled
                        className="py-1.5 px-3 rounded-lg bg-white/10 text-emerald-300 text-xs font-bold opacity-80 whitespace-nowrap shrink-0"
                      >
                        مفعّلة
                      </button>
                    ) : own ? (
                      <button
                        type="button"
                        onClick={() => onSelectSkin(sk.id)}
                        className="py-1.5 px-3 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        تجهيز
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => onBuySkin(sk.id)}
                        className="py-1.5 px-3 rounded-lg bg-amber-400 text-[#1d1300] text-xs font-bold disabled:opacity-35 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        شراء
                      </button>
                    )}
                  </div>
                );
              })}

            {shopTab === 'trails' &&
              TRAILS.map((tr) => {
                const own = progress.trails.includes(tr.id);
                const sel = progress.trail === tr.id;
                const canBuy = progress.coins >= tr.price;
                return (
                  <div
                    key={tr.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10"
                  >
                    <div
                      className="w-9 h-9 rounded-lg border border-white/20 shrink-0"
                      style={{
                        background: `linear-gradient(90deg, ${tr.colors.join(', ')})`,
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white">{tr.name}</p>
                      <p className="text-xs text-slate-400 truncate">{tr.desc}</p>
                      <p className="text-[11px] text-amber-300 font-mono-num mt-0.5">
                        {sel ? 'مفعّل حاليًا' : own ? 'مملوك' : `${tr.price} عملة`}
                      </p>
                    </div>
                    {sel ? (
                      <button
                        type="button"
                        disabled
                        className="py-1.5 px-3 rounded-lg bg-white/10 text-emerald-300 text-xs font-bold opacity-80 whitespace-nowrap shrink-0"
                      >
                        مفعّل
                      </button>
                    ) : own ? (
                      <button
                        type="button"
                        onClick={() => onSelectTrail(tr.id)}
                        className="py-1.5 px-3 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        تجهيز
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => onBuyTrail(tr.id)}
                        className="py-1.5 px-3 rounded-lg bg-amber-400 text-[#1d1300] text-xs font-bold disabled:opacity-35 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        شراء
                      </button>
                    )}
                  </div>
                );
              })}

            {shopTab === 'themes' &&
              THEMES.map((th) => {
                const own = progress.themes.includes(th.id);
                const sel = progress.theme === th.id;
                const canBuy = progress.coins >= th.price;
                return (
                  <div
                    key={th.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10"
                  >
                    <div
                      className="w-9 h-9 rounded-lg border border-white/20 shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${th.accent}, #070917)`,
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white">{th.name}</p>
                      <p className="text-xs text-slate-400 font-mono-num">
                        {sel ? 'مفعّلة حاليًا' : own ? 'مملوكة' : `${th.price} عملة`}
                      </p>
                    </div>
                    {sel ? (
                      <button
                        type="button"
                        disabled
                        className="py-1.5 px-3 rounded-lg bg-white/10 text-emerald-300 text-xs font-bold opacity-80 whitespace-nowrap shrink-0"
                      >
                        مفعّلة
                      </button>
                    ) : own ? (
                      <button
                        type="button"
                        onClick={() => onSelectTheme(th.id)}
                        className="py-1.5 px-3 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        تجهيز
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => onBuyTheme(th.id)}
                        className="py-1.5 px-3 rounded-lg bg-amber-400 text-[#1d1300] text-xs font-bold disabled:opacity-35 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        شراء
                      </button>
                    )}
                  </div>
                );
              })}

            {shopTab === 'upgrades' && (
              <>
                <p className="text-xs font-bold text-sky-300 px-1 pt-1">
                  معززات الجولة القادمة (تُفعّل تلقائيًا عند اللعب)
                </p>
                {BOOSTERS.map((bs) => {
                  const qty = progress.boosters[bs.id] || 0;
                  const maxed = qty >= bs.maxStack;
                  const canBuy = !maxed && progress.coins >= bs.price;
                  return (
                    <div
                      key={bs.id}
                      className="flex items-center gap-3 p-3 rounded-xl bg-sky-500/5 border border-sky-400/20"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-white">{bs.name}</p>
                          <span className="text-xs font-mono-num text-sky-300">
                            متاح: {qty}/{bs.maxStack}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{bs.desc}</p>
                      </div>
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => onBuyBooster(bs.id)}
                        className="py-1.5 px-3 rounded-lg bg-sky-400 text-[#071926] text-xs font-bold font-mono-num disabled:opacity-35 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {maxed ? 'ممتلئ' : `${bs.price} عملة`}
                      </button>
                    </div>
                  );
                })}

                <p className="text-xs font-bold text-amber-300 px-1 pt-2">
                  الترقيات الدائمة
                </p>
                {UPGRADES.map((up) => {
                  const cur = progress.upgrades[up.id] || 0;
                  const maxed = cur >= up.maxLevel;
                  const price = up.basePrice + cur * up.priceStep;
                  const canBuy = !maxed && progress.coins >= price;
                  return (
                    <div
                      key={up.id}
                      className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-white">{up.name}</p>
                          <span className="text-xs font-mono-num text-amber-300">
                            {cur}/{up.maxLevel}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{up.desc}</p>
                      </div>
                      {maxed ? (
                        <button
                          type="button"
                          disabled
                          className="py-1.5 px-3 rounded-lg bg-emerald-500/15 text-emerald-300 text-xs font-bold whitespace-nowrap shrink-0"
                        >
                          مكتمل
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => onBuyUpgrade(up.id)}
                          className="py-1.5 px-3 rounded-lg bg-amber-400 text-[#1d1300] text-xs font-bold font-mono-num disabled:opacity-35 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {price} عملة
                        </button>
                      )}
                    </div>
                  );
                })}
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="w-full py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            العودة للمراحل
          </button>
        </div>
      )}

      {/* ACHIEVEMENTS SCREEN */}
      {screen === 'achievements' && (
        <div className="w-full h-full flex flex-col gap-3 overflow-hidden">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <h2 className="text-lg font-bold text-amber-300 font-display flex items-center gap-2">
              <Award className="w-5 h-5" />
              الإنجازات
            </h2>
            <span className="text-xs font-mono-num text-slate-300">
              {Object.keys(ach).length} / {ACHIEVEMENTS.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto custom-scroll flex flex-col gap-2 pl-1">
            {ACHIEVEMENTS.map((a) => {
              const unlocked = Boolean(ach[a.id]);
              return (
                <div
                  key={a.id}
                  className={`flex items-center gap-3 p-3 rounded-xl border ${
                    unlocked ? 'bg-amber-400/5 border-amber-400/25' : 'bg-white/5 border-white/10 opacity-70'
                  }`}
                >
                  <AchIcon name={a.icon} unlocked={unlocked} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white">{a.title}</p>
                    <p className="text-xs text-slate-400">{a.desc}</p>
                  </div>
                  {unlocked ? (
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="w-full py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            رجوع
          </button>
        </div>
      )}

      {/* LEADERBOARD SCREEN */}
      {screen === 'leaderboard' && (
        <div className="w-full h-full flex flex-col gap-3 overflow-hidden">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <h2 className="text-lg font-bold text-amber-300 font-display flex items-center gap-2">
              <ListOrdered className="w-5 h-5" />
              لوحة الصدارة
            </h2>
            {!user ? (
              <button
                type="button"
                onClick={onSignIn}
                className="py-1.5 px-2.5 rounded-lg bg-sky-500/20 border border-sky-400/35 text-sky-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <LogIn className="w-3 h-3" />
                تسجيل للمنافسة
              </button>
            ) : (
              <span className="text-[11px] text-emerald-300 flex items-center gap-1">
                <Cloud className="w-3.5 h-3.5" />
                متصل أونلاين
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setLbTab('global')}
              className={`flex-1 py-1.5 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                lbTab === 'global' ? 'bg-amber-400 text-[#1d1300]' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              الصدارة العالمية
            </button>
            <button
              type="button"
              onClick={() => setLbTab('local')}
              className={`flex-1 py-1.5 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                lbTab === 'local' ? 'bg-amber-400 text-[#1d1300]' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              السجل المحلي
            </button>
          </div>

          <div className="flex-1 overflow-y-auto custom-scroll flex flex-col gap-2 pl-1">
            {lbTab === 'global' ? (
              globalLeaderboard.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-10 text-slate-400 text-xs gap-2">
                  <Globe className="w-7 h-7 text-slate-500" />
                  <p>لا توجد نتائج عالمية مسجلة بعد. سجّل دخولك واحرز أول رقم قياسي!</p>
                </div>
              ) : (
                globalLeaderboard.map((entry, idx) => {
                  const isMe = Boolean(user && entry.uid === user.uid);
                  return (
                    <div
                      key={entry.id}
                      className={`flex items-center gap-3 p-3 rounded-xl border ${
                        isMe
                          ? 'bg-amber-400/10 border-amber-400/40'
                          : 'bg-white/5 border-white/10'
                      }`}
                    >
                      <span className="w-7 text-center font-bold font-mono-num text-amber-300">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-white truncate">
                          {entry.playerName}{' '}
                          {isMe && <span className="text-[11px] text-amber-300">(أنت)</span>}
                        </p>
                        <p className="text-xs text-slate-400">
                          {entry.mode === 'endless'
                            ? 'الوضع اللانهائي'
                            : entry.mode === 'daily'
                              ? `تحدي اليوم · المرحلة ${entry.level}`
                              : `المرحلة ${entry.level}`}{' '}
                          · {entry.dateLabel}
                        </p>
                      </div>
                      <span className="text-sm font-bold font-mono-num text-amber-300 shrink-0">
                        {entry.score}
                      </span>
                    </div>
                  );
                })
              )
            ) : leaderboard.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12 text-slate-400 text-sm">
                لم تسجل نتائج محلية بعد. ابدأ جولة لتحفظ رقمك القياسي!
              </div>
            ) : (
              leaderboard.map((entry, idx) => (
                <div
                  key={`${entry.score}-${idx}`}
                  className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10"
                >
                  <span className="w-7 text-center font-bold font-mono-num text-amber-300">
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white font-mono-num">{entry.score} نقطة</p>
                    <p className="text-xs text-slate-400">
                      {entry.mode === 'endless'
                        ? 'الوضع اللانهائي'
                        : entry.mode === 'daily'
                          ? `تحدي اليوم · المرحلة ${entry.level}`
                          : `المرحلة ${entry.level}`}{' '}
                      · {entry.date}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="w-full py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            رجوع
          </button>
        </div>
      )}

      {/* SETTINGS SCREEN */}
      {screen === 'settings' && (
        <div className="w-full h-full flex flex-col gap-3 overflow-hidden">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <h2 className="text-lg font-bold text-amber-300 font-display flex items-center gap-2">
              <Settings className="w-5 h-5" />
              الإعدادات
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto custom-scroll flex flex-col gap-4 py-1 pl-1 text-sm">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="vol-range" className="text-slate-200 flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-amber-300" />
                المؤثرات الصوتية
              </label>
              <div className="flex items-center gap-2 w-1/2">
                <input
                  id="vol-range"
                  type="range"
                  min={0}
                  max={100}
                  value={settings.vol}
                  onChange={(e) => onUpdateSettings({ vol: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
                <span className="text-xs font-mono-num w-8 text-left">{settings.vol}</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <label htmlFor="mus-range" className="text-slate-200">
                الموسيقى الخلفية
              </label>
              <div className="flex items-center gap-2 w-1/2">
                <input
                  id="mus-range"
                  type="range"
                  min={0}
                  max={100}
                  value={settings.mus}
                  onChange={(e) => onUpdateSettings({ mus: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
                <span className="text-xs font-mono-num w-8 text-left">{settings.mus}</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-200">الاهتزاز عند الضرر</span>
              <button
                type="button"
                onClick={() => onUpdateSettings({ vib: !settings.vib })}
                className={`py-1.5 px-4 rounded-lg text-xs font-bold cursor-pointer ${
                  settings.vib ? 'bg-amber-400 text-[#1d1300]' : 'bg-white/10 text-slate-300'
                }`}
              >
                {settings.vib ? 'مفعّل' : 'مقفول'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-200">مستوى الصعوبة</span>
              <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg">
                {DIFFICULTY.names.map((name, idx) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => onUpdateSettings({ diff: idx as 0 | 1 | 2 })}
                    className={`py-1 px-2.5 rounded-md text-xs font-bold cursor-pointer ${
                      settings.diff === idx
                        ? 'bg-amber-400 text-[#1d1300]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
              <div>
                <p className="text-slate-200">أزرار تحكم باللمس (يمين/يسار)</p>
                <p className="text-xs text-slate-400">إظهار أزرار حركة سفلية على الهاتف بجانب السحب</p>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ touchButtons: !settings.touchButtons })}
                className={`py-1.5 px-4 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.touchButtons ? 'bg-sky-400 text-[#071926]' : 'bg-white/10 text-slate-300'
                }`}
              >
                {settings.touchButtons ? 'مفعّلة' : 'مخفية'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
              <div>
                <p className="text-slate-200">تحدي المعرفة الفضائية (+25 عملة)</p>
                <p className="text-xs text-slate-400">عرض سؤال علمي أو رياضي اختياري بعد الفوز</p>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ quizBonus: !settings.quizBonus })}
                className={`py-1.5 px-4 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.quizBonus ? 'bg-amber-400 text-[#1d1300]' : 'bg-white/10 text-slate-300'
                }`}
              >
                {settings.quizBonus ? 'مفعّل' : 'مقفول'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
              <div>
                <p className="text-slate-200">فتح جميع المراحل (الاستكشاف)</p>
                <p className="text-xs text-slate-400">يتيح تجربة أي مرحلة من الـ 100 مباشرة</p>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ unlockAll: !settings.unlockAll })}
                className={`py-1.5 px-4 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.unlockAll ? 'bg-emerald-400 text-[#052e16]' : 'bg-white/10 text-slate-300'
                }`}
              >
                {settings.unlockAll ? 'مفتوحة' : 'تدريجي'}
              </button>
            </div>

            <div className="pt-3 border-t border-white/10">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full py-2 px-4 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold hover:bg-rose-500/25 cursor-pointer"
                >
                  مسح كل التقدم والبيانات
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      onResetAll();
                    }}
                    className="flex-1 py-2 px-3 rounded-lg bg-rose-500 text-white text-xs font-bold cursor-pointer"
                  >
                    تأكيد المسح النهائي
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="py-2 px-3 rounded-lg bg-white/10 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="w-full py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            رجوع
          </button>
        </div>
      )}

      {/* HELP SCREEN */}
      {screen === 'help' && (
        <div className="w-full h-full flex flex-col gap-3 overflow-hidden">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <h2 className="text-lg font-bold text-amber-300 font-display flex items-center gap-2">
              <HelpCircle className="w-5 h-5" />
              دليل اللعب
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto custom-scroll flex flex-col gap-2.5 pl-1 text-xs">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 leading-relaxed text-slate-200">
              حرّك السلة بالماوس أو اللمس أو الأسهم (A / D). اسحب سريعًا على الهاتف أو اضغط{' '}
              <strong className="text-sky-300">Shift</strong> للاندفاع السريع.
            </div>

            <div className="rounded-xl bg-sky-500/10 border border-sky-400/25 p-3 flex flex-col gap-2">
              <p className="font-bold text-sky-300">المهارات القتالية النشطة</p>
              {SKILL_INFO.map((sk) => (
                <div key={sk.id} className="text-slate-200 leading-relaxed">
                  <strong className="text-white">{sk.name}</strong>{' '}
                  <span className="text-sky-300 font-mono-num">({sk.key})</span>: {sk.desc}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/5 border border-white/10">
              <Star className="w-6 h-6 text-amber-300 fill-amber-300 shrink-0" />
              <div className="text-slate-200">
                <strong className="text-white block">النجوم والمضاعفات</strong>
                العادية +1 · الذهبية +5 (+1 عملة) · قوس قزح +10 (+3 عملات)
              </div>
            </div>

            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/5 border border-white/10">
              <Bomb className="w-6 h-6 text-rose-400 shrink-0" />
              <div className="text-slate-200">
                <strong className="text-white block">المخاطر</strong>
                القنابل، النيازك المشتعلة، الخفافيش، وصخور الحمم تخصم حياة واحدة عند ملامستها.
              </div>
            </div>

            {(Object.keys(POWERUP_INFO) as (keyof SpriteAtlas)[]).map((k) => (
              <div
                key={k}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-white/5 border border-white/10"
              >
                <PowerupPreviewCanvas type={k} atlas={spriteAtlas} />
                <div className="text-slate-200">
                  <strong className="text-white block">{POWERUP_INFO[k].label}</strong>
                  {POWERUP_INFO[k].desc}
                </div>
              </div>
            ))}

            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-rose-500/10 border border-rose-400/25">
              <Crown className="w-6 h-6 text-amber-300 shrink-0" />
              <div className="text-slate-200 leading-relaxed">
                <strong className="text-white block">معارك الزعماء ونواة الضعف</strong>
                كل نجمة تلتقطها تطلق صاروخًا ضوئيًا نحو الزعيم! التقط <strong className="text-rose-300">نواة الضعف</strong> أو اضرب الزعيم بمدفع النجوم (Q) لترنحه وتضاعف الضرر.
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="w-full py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            رجوع
          </button>
        </div>
      )}

      {/* ABOUT / MINISTRY PROJECT SHOWCASE SCREEN */}
      {screen === 'about' && (
        <div className="w-full h-full flex flex-col gap-3 overflow-hidden">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <h2 className="text-lg font-bold text-amber-300 font-display flex items-center gap-2">
              <Rocket className="w-5 h-5" />
              عن مشروع صيد النجوم 3D
            </h2>
            <span className="text-[11px] font-bold text-sky-300 bg-sky-500/15 border border-sky-400/30 px-2 py-0.5 rounded-md">
              نسخة تعليمية تفاعلية
            </span>
          </div>

          <div className="flex-1 overflow-y-auto custom-scroll flex flex-col gap-2.5 pl-1 text-xs">
            <div className="p-3.5 rounded-xl bg-gradient-to-l from-amber-500/10 to-sky-500/10 border border-amber-400/25 leading-relaxed text-slate-200">
              <strong className="text-amber-300 block mb-1 text-sm">فكرة المشروع وأهدافه التربوية</strong>
              لعبة فضائية عربية ثلاثية الأبعاد تجمع بين الترفيه وتنمية مهارات سرعة البديهة، التخطيط الاستراتيجي،
              والحساب الذهني والوعي العلمي بالفضاء عبر تحديات المعرفة الاختيارية بعد الانتصار.
            </div>

            <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-start gap-2.5">
              <Layers className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
              <div className="text-slate-200 leading-relaxed">
                <strong className="text-white block mb-0.5">محرك رسوميات وفيزياء ثلاثي الأبعاد</strong>
                مبنية بمحرك Three.js WebGL مع مجسمات ثلاثية الأبعاد وخامات مادية ديناميكية، ونظام جزيئات فيزيائي
                يحاكي الجاذبية واحتكاك الهواء والتوهج اللوني حسب نوع العنصر.
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-start gap-2.5">
              <Cpu className="w-5 h-5 text-purple-300 shrink-0 mt-0.5" />
              <div className="text-slate-200 leading-relaxed">
                <strong className="text-white block mb-0.5">محتوى متدرج وذكاء زعماء متعدد الأنماط</strong>
                100 مرحلة متدرجة الصعوبة، و6 زعماء لكل منهم 4 أنماط هجومية متغيرة وحالة غضب وتحذيرات تكتيكية،
                إلى جانب تحدي اليوم، الوضع اللانهائي، و3 مهارات قتالية نشطة.
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-start gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
              <div className="text-slate-200 leading-relaxed">
                <strong className="text-white block mb-0.5">مزامنة سحابية وتطبيق ويب متقدم (PWA)</strong>
                حفظ التقدم ولوحة الصدارة العالمية عبر Firebase، وواجهة عربية كاملة تدعم الشاشات اللمسية، مع دعم
                التثبيت كتطبيق مستقل والعمل دون اتصال عبر تقنية PWA.
              </div>
            </div>

            <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-400/25 flex items-start gap-2.5">
              <Smartphone className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
              <div className="text-slate-200 leading-relaxed">
                <strong className="text-white block mb-0.5">التشغيل على الهواتف الذكية</strong>
                يمكن تثبيت اللعبة مباشرة على Android وiOS من زر «تثبيت» في الشريط العلوي لتعمل بكامل الشاشة
                وأيقونة مستقلة كأي تطبيق هاتف.
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="w-full py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            العودة للقائمة
          </button>
        </div>
      )}

      {/* EXCLUSIVE DEVELOPER OPTIONS PANEL */}
      {screen === 'dev' && isDeveloper && (
        <div className="w-full h-full flex flex-col gap-3 overflow-hidden">
          <div className="flex items-center justify-between pb-2 border-b border-purple-400/25">
            <h2 className="text-lg font-bold text-purple-300 font-display flex items-center gap-2">
              <Wrench className="w-5 h-5" />
              خيارات المطور
            </h2>
            <span className="text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 rounded-md">
              حساب المالك موثّق
            </span>
          </div>

          <div className="flex-1 overflow-y-auto custom-scroll flex flex-col gap-3 pl-1 text-xs">
            {/* Difficulty & Simulation Speed */}
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 flex flex-col gap-2.5">
              <p className="font-bold text-purple-200">تعديل الصعوبة والمحاكاة</p>

              <div className="flex items-center justify-between gap-2">
                <span className="text-white font-medium">مستوى الصعوبة</span>
                <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg">
                  {DIFFICULTY.names.map((name, idx) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => onUpdateSettings({ diff: idx as 0 | 1 | 2 })}
                      className={`py-1 px-2.5 rounded-md font-bold cursor-pointer ${
                        settings.diff === idx
                          ? 'bg-amber-400 text-[#1d1300]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                <span className="text-white font-medium">سرعة المحاكاة</span>
                <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg">
                  {([0.5, 1, 1.5] as const).map((scale) => (
                    <button
                      key={scale}
                      type="button"
                      onClick={() => onUpdateDevOptions({ timeScale: scale })}
                      className={`py-1 px-2.5 rounded-md font-bold font-mono-num cursor-pointer ${
                        devOptions.timeScale === scale
                          ? 'bg-purple-400 text-[#18072b]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      ×{scale}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                <div>
                  <p className="text-white font-medium">وضع عدم القهر (God Mode)</p>
                  <p className="text-[11px] text-slate-400">منع خسارة الأرواح أو الدرع عند التصادم</p>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateDevOptions({ godMode: !devOptions.godMode })}
                  className={`py-1.5 px-3 rounded-lg font-bold cursor-pointer ${
                    devOptions.godMode ? 'bg-emerald-400 text-[#052e16]' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {devOptions.godMode ? 'مفعّل' : 'مقفول'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                <div>
                  <p className="text-white font-medium">إنهاء الزعيم بضربة واحدة</p>
                  <p className="text-[11px] text-slate-400">أي ضربة أو نجمة تسقط الزعيم فورًا</p>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateDevOptions({ oneHitBoss: !devOptions.oneHitBoss })}
                  className={`py-1.5 px-3 rounded-lg font-bold cursor-pointer ${
                    devOptions.oneHitBoss ? 'bg-rose-400 text-[#2b050b]' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {devOptions.oneHitBoss ? 'مفعّل' : 'مقفول'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                <div>
                  <p className="text-white font-medium">مغناطيس تلقائي دائم</p>
                  <p className="text-[11px] text-slate-400">جذب جميع النجوم والقدرات تلقائيًا</p>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateDevOptions({ autoMagnet: !devOptions.autoMagnet })}
                  className={`py-1.5 px-3 rounded-lg font-bold cursor-pointer ${
                    devOptions.autoMagnet ? 'bg-sky-400 text-[#071926]' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {devOptions.autoMagnet ? 'مفعّل' : 'مقفول'}
                </button>
              </div>
            </div>

            {/* Economy & Progress Boosters */}
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 flex flex-col gap-2">
              <p className="font-bold text-amber-300">إضافة عملات فورية ومحتوى</p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onDevAddCoins(100)}
                  className="py-2 px-2 rounded-lg bg-amber-400/20 border border-amber-400/40 text-amber-200 font-bold hover:bg-amber-400/30 cursor-pointer"
                >
                  +100 عملة
                </button>
                <button
                  type="button"
                  onClick={() => onDevAddCoins(1000)}
                  className="py-2 px-2 rounded-lg bg-amber-400/20 border border-amber-400/40 text-amber-200 font-bold hover:bg-amber-400/30 cursor-pointer"
                >
                  +1000 عملة
                </button>
                <button
                  type="button"
                  onClick={() => onDevAddXp(500)}
                  className="py-2 px-2 rounded-lg bg-sky-400/20 border border-sky-400/40 text-sky-200 font-bold hover:bg-sky-400/30 cursor-pointer"
                >
                  +500 XP
                </button>
              </div>
              <button
                type="button"
                onClick={onDevUnlockAllContent}
                className="w-full py-2 px-3 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold hover:bg-emerald-500/30 cursor-pointer"
              >
                فتح كل السلال والخلفيات والآثار والترقيات
              </button>
            </div>

            {/* Level / Boss Direct Launcher & Stage Skip */}
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 flex flex-col gap-2">
              <p className="font-bold text-sky-300">تخطي المراحل والانتقال السريع</p>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={devLevelInput}
                  onChange={(e) => setDevLevelInput(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
                  className="w-20 py-1.5 px-2.5 rounded-lg bg-[#070917] border border-white/20 text-white font-mono-num text-center"
                />
                <button
                  type="button"
                  onClick={() => onPlayLevel(devLevelInput - 1, 'campaign')}
                  className="flex-1 py-1.5 px-3 rounded-lg bg-amber-400 text-[#1d1300] font-bold hover:bg-amber-300 cursor-pointer"
                >
                  تشغيل المرحلة {devLevelInput}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[3, 7, 11, 15, 19, 23].map((bossIdx) => (
                  <button
                    key={bossIdx}
                    type="button"
                    onClick={() => onPlayLevel(bossIdx, 'campaign')}
                    className="py-1.5 px-2 rounded-lg bg-rose-500/15 border border-rose-400/30 text-rose-200 font-bold text-[11px] hover:bg-rose-500/25 cursor-pointer"
                  >
                    زعيم {bossIdx + 1}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={onDevInstantWin}
                  className="py-2 px-3 rounded-lg bg-emerald-400 text-[#052e16] font-bold hover:bg-emerald-300 cursor-pointer"
                >
                  تخطي / فوز فوري
                </button>
                <button
                  type="button"
                  onClick={onDevClearHazards}
                  className="py-2 px-3 rounded-lg bg-white/10 text-white font-bold hover:bg-white/20 cursor-pointer"
                >
                  مسح المخاطر الآن
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ seen: {} })}
                  className="py-1.5 px-2 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-200 font-medium hover:bg-sky-500/25 cursor-pointer"
                >
                  إعادة تفعيل التلميحات
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateDevOptions({
                      godMode: false,
                      oneHitBoss: false,
                      autoMagnet: false,
                      timeScale: 1,
                    })
                  }
                  className="py-1.5 px-2 rounded-lg bg-white/5 text-slate-300 hover:bg-white/10 font-medium cursor-pointer"
                >
                  إعادة ضبط خيارات المطور
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="w-full py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            العودة للقائمة
          </button>
        </div>
      )}
    </div>
  );
};
