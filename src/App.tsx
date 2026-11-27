import { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  FastForward,
  LogIn,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Save,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { GameCanvas, GameCanvasHandle } from './components/GameCanvas';
import { MenuModal } from './components/MenuModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { SidePanel } from './components/SidePanel';
import {
  ACHIEVEMENTS,
  BOOSTERS,
  DAILY_STREAK_REWARDS,
  DIFFICULTY,
  LEVELS,
  SKINS,
  THEMES,
  TOTAL_LEVELS,
  TRAILS,
  UPGRADES,
  replayRewardForLevel,
  rewardForLevel,
  todayKey,
  yesterdayKey,
} from './data/gameData';
import {
  DailyMission,
  DailyState,
  DevOptions,
  GameScreen,
  GameSettings,
  GlobalLeaderboardEntry,
  LeaderboardEntry,
  LiveHUDState,
  PlayMode,
  PlayerBoosters,
  PlayerProgress,
  PlayerStats,
  PlayerUpgrades,
} from './types/game';
import { audio } from './utils/audio';
import {
  loadUserCloudState,
  onAuthChanged,
  saveUserCloudState,
  signInWithGoogle,
  signOutUser,
  submitGlobalLeaderboardScore,
  subscribeGlobalLeaderboard,
} from './utils/firebase';
import {
  clearAllStorage,
  loadAchievements,
  loadDaily,
  loadLeaderboard,
  loadProgress,
  loadSettings,
  loadStats,
  mergeCloudState,
  saveAll,
} from './utils/storage';

export default function App() {
  const gameRef = useRef<GameCanvasHandle | null>(null);

  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [stats, setStats] = useState<PlayerStats>(() => loadStats());
  const [ach, setAch] = useState<Record<string, number>>(() => loadAchievements());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [daily, setDaily] = useState<DailyState>(() => loadDaily());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [globalLeaderboard, setGlobalLeaderboard] = useState<GlobalLeaderboardEntry[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(true);

  const [screen, setScreen] = useState<GameScreen>('menu');
  const [activeRun, setActiveRun] = useState<{ levelIndex: number; mode: PlayMode }>({
    levelIndex: 0,
    mode: 'campaign',
  });
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isDeveloper = Boolean(
    user?.emailVerified && user.email?.toLowerCase() === 'tahermustafa620@gmail.com'
  );
  const [devOptions, setDevOptions] = useState<DevOptions>({
    godMode: false,
    oneHitBoss: false,
    autoMagnet: false,
    timeScale: 1,
  });
  const effectiveDevOptions: DevOptions = isDeveloper
    ? devOptions
    : { godMode: false, oneHitBoss: false, autoMagnet: false, timeScale: 1 };

  useEffect(() => {
    if (!isDeveloper && screen === 'dev') {
      setScreen('menu');
    }
  }, [isDeveloper, screen]);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted inside sandboxed iframe
    }
  }, []);

  const [hud, setHud] = useState<LiveHUDState>({
    score: 0,
    goal: 20,
    lives: 3,
    maxLives: 5,
    streak: 0,
    mult: 1,
    shield: false,
    slow: 0,
    magnet: 0,
    dbl: 0,
    wide: 0,
    dashCd: 0,
    dashMaxCd: 150,
    cannonCd: 0,
    cannonMaxCd: 420,
    pulseCd: 0,
    pulseMaxCd: 660,
    bossHp: 0,
    bossMaxHp: 0,
    bossExposed: false,
    bossEnraged: false,
    bossStagger: 0,
    bossName: '',
    levelIndex: 0,
    levelName: LEVELS[0].name,
    mode: 'campaign',
    endlessWave: 1,
    runCoins: 0,
    dailyMission: null,
  });

  const [lastWin, setLastWin] = useState<{
    levelIndex: number;
    mode: PlayMode;
    score: number;
    stars: number;
    reward: number;
    xp: number;
    dailyBonus: number;
    runCoins: number;
    dailyMission: DailyMission | null;
  } | null>(null);

  const [lastLose, setLastLose] = useState<{
    levelIndex: number;
    mode: PlayMode;
    score: number;
    bossHp: number;
    bossMaxHp: number;
    goal: number;
  } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2400);
  }, []);

  // Sync audio engine with settings
  useEffect(() => {
    audio.updateSettings(settings.vol, settings.mus, settings.vib);
  }, [settings.vol, settings.mus, settings.vib]);

  // Persist locally on state change
  useEffect(() => {
    saveAll({ prog: progress, stats, ach, settings, lb: leaderboard, daily });
  }, [progress, stats, ach, settings, leaderboard, daily]);

  // Subscribe to Global Leaderboard in real time
  useEffect(() => {
    const unsub = subscribeGlobalLeaderboard(
      (entries) => setGlobalLeaderboard(entries),
      () => {
        // Silently degrade if offline or uninitialized
      }
    );
    return () => unsub();
  }, []);

  // Auth listener & Cloud Save merge on sign-in
  useEffect(() => {
    const unsub = onAuthChanged(async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          const cloud = await loadUserCloudState(nextUser);
          if (cloud) {
            const merged = mergeCloudState({ progress, stats, ach, daily }, cloud);
            setProgress(merged.progress);
            setStats(merged.stats);
            setAch(merged.ach);
            setDaily(merged.daily);
          }
          setCloudReady(true);
          setCloudSynced(true);
        } catch {
          setCloudReady(true);
        }
      } else {
        setCloudReady(false);
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced Cloud Save whenever progress/stats/ach/daily update
  useEffect(() => {
    if (!user || !cloudReady) return;
    setCloudSynced(false);
    const t = window.setTimeout(async () => {
      try {
        await saveUserCloudState(user, { progress, stats, ach, daily });
        setCloudSynced(true);
      } catch {
        setCloudSynced(false);
      }
    }, 1200);
    return () => window.clearTimeout(t);
  }, [user, cloudReady, progress, stats, ach, daily]);

  // Check achievements whenever progress/stats change
  useEffect(() => {
    const newlyUnlocked: string[] = [];
    ACHIEVEMENTS.forEach((a) => {
      if (!ach[a.id] && a.check(progress, stats)) {
        newlyUnlocked.push(a.id);
      }
    });
    if (newlyUnlocked.length > 0) {
      setAch((prev) => {
        const next = { ...prev };
        newlyUnlocked.forEach((id) => {
          next[id] = 1;
        });
        return next;
      });
      const firstDef = ACHIEVEMENTS.find((x) => x.id === newlyUnlocked[0]);
      if (firstDef) {
        showToast(`إنجاز جديد: ${firstDef.title}`);
        audio.beep(880, 0.16, 'triangle');
      }
    }
  }, [progress, stats, ach, showToast]);

  const handleSignIn = useCallback(async () => {
    try {
      const signedUser = await signInWithGoogle();
      showToast(`أهلاً بك ${signedUser.displayName || 'في المجرة'}!`);
    } catch {
      showToast('تعذر إتمام تسجيل الدخول الآن');
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOutUser();
      showToast('تم تسجيل الخروج');
    } catch {
      // ignore
    }
  }, [showToast]);

  const handleClaimDailyStreak = useCallback(() => {
    const today = todayKey();
    if (daily.lastClaimDay === today) return;
    const nextStreak = daily.lastClaimDay === yesterdayKey() ? daily.streak + 1 : 1;
    const reward = DAILY_STREAK_REWARDS[Math.min(DAILY_STREAK_REWARDS.length - 1, nextStreak - 1)];

    setDaily((d) => ({ ...d, streak: nextStreak, lastClaimDay: today }));
    setProgress((p) => ({ ...p, coins: p.coins + reward }));
    audio.catchChime(5, true);
    showToast(`هدية اليوم ${nextStreak}: +${reward} عملة!`);
  }, [daily.lastClaimDay, daily.streak, showToast]);

  const handleRewardQuiz = useCallback(
    (coins: number, xp: number) => {
      setProgress((p) => {
        const nextXp = p.xp + xp;
        return {
          ...p,
          coins: p.coins + coins,
          xp: nextXp,
          level: 1 + Math.floor(nextXp / 100),
        };
      });
      audio.catchChime(5, true);
      showToast(`مكافأة تحدي المعرفة: +${coins} عملة و +${xp} XP`);
    },
    [showToast]
  );

  const handlePlayLevel = useCallback((levelIdx: number, mode: PlayMode) => {
    setActiveRun({ levelIndex: levelIdx, mode });
    setScreen('play');
    gameRef.current?.startLevel(levelIdx, mode);
  }, []);

  const handlePauseToggle = useCallback(() => {
    setScreen((prev) => {
      if (prev === 'play') {
        audio.setMusicState(false, activeRun.levelIndex);
        return 'pause';
      }
      if (prev === 'pause') {
        const isBoss = activeRun.mode !== 'endless' && LEVELS[activeRun.levelIndex].boss;
        audio.setMusicState(true, activeRun.levelIndex, isBoss);
        return 'play';
      }
      return prev;
    });
  }, [activeRun.levelIndex, activeRun.mode]);

  const handleRestart = useCallback(() => {
    handlePlayLevel(activeRun.levelIndex, activeRun.mode);
  }, [activeRun.levelIndex, activeRun.mode, handlePlayLevel]);

  const pushLeaderboard = useCallback(
    (score: number, levelIdx: number, mode: PlayMode) => {
      if (score <= 0) return;
      const dateLabel = new Date().toLocaleDateString('ar-EG');
      setLeaderboard((prev) => {
        const next = [
          ...prev,
          {
            score,
            level: levelIdx + 1,
            mode,
            date: dateLabel,
          },
        ];
        next.sort((a, b) => b.score - a.score);
        return next.slice(0, 10);
      });

      if (user) {
        void submitGlobalLeaderboardScore(user, {
          score,
          level: levelIdx + 1,
          mode,
          dateLabel,
        }).catch(() => {});
      }
    },
    [user]
  );

  const handleProgressTick = useCallback(
    (delta: {
      addTot?: number;
      addCoins?: number;
      addRain?: number;
      addNukes?: number;
      addDashes?: number;
      maxCombo?: number;
    }) => {
      if (delta.addCoins) {
        setProgress((p) => ({ ...p, coins: p.coins + (delta.addCoins || 0) }));
      }
      if (
        delta.addTot ||
        delta.addRain ||
        delta.addNukes ||
        delta.addDashes ||
        delta.maxCombo
      ) {
        setStats((s) => ({
          ...s,
          tot: s.tot + (delta.addTot || 0),
          rain: s.rain + (delta.addRain || 0),
          nukes: s.nukes + (delta.addNukes || 0),
          dashes: s.dashes + (delta.addDashes || 0),
          maxCombo: Math.max(s.maxCombo, delta.maxCombo || 0),
        }));
      }
    },
    []
  );

  const handleWin = useCallback(
    (result: {
      levelIndex: number;
      mode: PlayMode;
      score: number;
      lives: number;
      runDmg: boolean;
      runCoins: number;
      dailyMission: DailyMission | null;
    }) => {
      const starsEarned = result.lives >= 3 ? 3 : result.lives === 2 ? 2 : 1;
      const lv = LEVELS[result.levelIndex];

      const alreadyRewarded = progress.rewarded.includes(result.levelIndex);
      const prevStars = progress.stars[result.levelIndex] || 0;
      const improvedStars = alreadyRewarded && starsEarned > prevStars ? 25 : 0;

      const clearReward = !alreadyRewarded
        ? Math.round(rewardForLevel(result.levelIndex) * DIFFICULTY.reward[settings.diff])
        : Math.round(replayRewardForLevel(result.levelIndex) * DIFFICULTY.reward[settings.diff]) +
          improvedStars;

      const xpGain = !alreadyRewarded ? 40 + result.levelIndex * 5 : 15;
      const dailyBonus = result.mode === 'daily' && daily.day !== todayKey() ? 200 : 0;

      setProgress((prev) => {
        const nextStars = [...prev.stars];
        nextStars[result.levelIndex] = Math.max(nextStars[result.levelIndex] || 0, starsEarned);
        const nextUnlocked = Math.max(prev.unlocked, Math.min(TOTAL_LEVELS - 1, result.levelIndex + 1));
        const nextXp = prev.xp + xpGain;
        const nextLevel = 1 + Math.floor(nextXp / 100);

        return {
          ...prev,
          coins: prev.coins + clearReward + dailyBonus,
          xp: nextXp,
          level: nextLevel,
          rewarded: alreadyRewarded ? prev.rewarded : [...prev.rewarded, result.levelIndex],
          stars: nextStars,
          unlocked: nextUnlocked,
        };
      });

      if (result.mode === 'daily' && daily.day !== todayKey()) {
        setDaily((d) => ({ ...d, day: todayKey(), done: true }));
        setStats((s) => ({ ...s, dailies: s.dailies + 1 }));
      }

      setStats((s) => ({
        ...s,
        wins: s.wins + 1,
        bosses: s.bosses + (lv.boss ? 1 : 0),
        perfect: s.perfect + (!result.runDmg ? 1 : 0),
        best: Math.max(s.best, result.score),
      }));

      pushLeaderboard(result.score, result.levelIndex, result.mode);
      audio.beep(660, 0.22, 'triangle');

      setLastWin({
        levelIndex: result.levelIndex,
        mode: result.mode,
        score: result.score,
        stars: starsEarned,
        reward: clearReward,
        xp: xpGain,
        dailyBonus,
        runCoins: result.runCoins,
        dailyMission: result.dailyMission,
      });

      window.setTimeout(() => setScreen('win'), 420);
    },
    [daily.day, progress.rewarded, progress.stars, pushLeaderboard, settings.diff]
  );

  const handleLose = useCallback(
    (result: {
      levelIndex: number;
      mode: PlayMode;
      score: number;
      bossHp: number;
      bossMaxHp: number;
      goal: number;
    }) => {
      setStats((s) => ({
        ...s,
        lost: s.lost + 1,
        best: Math.max(s.best, result.score),
      }));
      if (result.mode === 'endless') {
        setProgress((p) => ({
          ...p,
          endlessBest: Math.max(p.endlessBest, result.score),
        }));
      }
      pushLeaderboard(result.score, result.levelIndex, result.mode);
      audio.beep(150, 0.3, 'sawtooth');
      setLastLose(result);
      window.setTimeout(() => setScreen('lose'), 340);
    },
    [pushLeaderboard]
  );

  const handleSkipLevel = () => {
    if (screen !== 'play' && screen !== 'pause') return;
    if (activeRun.mode === 'endless') {
      showToast('لا يمكن تخطي الوضع اللانهائي');
      return;
    }
    if (LEVELS[activeRun.levelIndex].boss) {
      showToast('الزعماء لا يمكن تخطيهم');
      return;
    }
    if (progress.coins < 100) {
      showToast('تحتاج 100 عملة لتخطي المرحلة');
      return;
    }
    setProgress((p) => ({
      ...p,
      coins: p.coins - 100,
      unlocked: Math.max(p.unlocked, Math.min(TOTAL_LEVELS - 1, activeRun.levelIndex + 1)),
    }));
    setStats((s) => ({ ...s, spent: s.spent + 100 }));
    if (activeRun.levelIndex < TOTAL_LEVELS - 1) {
      handlePlayLevel(activeRun.levelIndex + 1, 'campaign');
    } else {
      setScreen('menu');
    }
  };

  const handleBuySkin = (id: string) => {
    const sk = SKINS.find((x) => x.id === id);
    if (!sk || progress.skins.includes(id) || progress.coins < sk.price) return;
    setProgress((p) => ({
      ...p,
      coins: p.coins - sk.price,
      skins: [...p.skins, id],
      skin: id,
    }));
    setStats((s) => ({ ...s, spent: s.spent + sk.price }));
  };

  const handleSelectSkin = (id: string) => {
    if (!progress.skins.includes(id)) return;
    setProgress((p) => ({ ...p, skin: id }));
  };

  const handleBuyTheme = (id: string) => {
    const th = THEMES.find((x) => x.id === id);
    if (!th || progress.themes.includes(id) || progress.coins < th.price) return;
    setProgress((p) => ({
      ...p,
      coins: p.coins - th.price,
      themes: [...p.themes, id],
      theme: id,
    }));
    setStats((s) => ({ ...s, spent: s.spent + th.price }));
  };

  const handleSelectTheme = (id: string) => {
    if (!progress.themes.includes(id)) return;
    setProgress((p) => ({ ...p, theme: id }));
  };

  const handleBuyUpgrade = (id: keyof PlayerUpgrades) => {
    const def = UPGRADES.find((u) => u.id === id);
    if (!def) return;
    const cur = progress.upgrades[id] || 0;
    if (cur >= def.maxLevel) return;
    const price = def.basePrice + cur * def.priceStep;
    if (progress.coins < price) return;
    setProgress((p) => ({
      ...p,
      coins: p.coins - price,
      upgrades: { ...p.upgrades, [id]: cur + 1 },
    }));
    setStats((s) => ({ ...s, spent: s.spent + price }));
    showToast(`تمت ترقية: ${def.name}`);
  };

  const handleBuyTrail = (id: string) => {
    const tr = TRAILS.find((x) => x.id === id);
    if (!tr || progress.trails.includes(id) || progress.coins < tr.price) return;
    setProgress((p) => ({
      ...p,
      coins: p.coins - tr.price,
      trails: [...p.trails, id],
      trail: id,
    }));
    setStats((s) => ({ ...s, spent: s.spent + tr.price }));
    showToast(`تم تجهيز: ${tr.name}`);
  };

  const handleSelectTrail = (id: string) => {
    if (!progress.trails.includes(id)) return;
    setProgress((p) => ({ ...p, trail: id }));
  };

  const handleBuyBooster = (id: keyof PlayerBoosters) => {
    const def = BOOSTERS.find((b) => b.id === id);
    if (!def) return;
    const cur = progress.boosters[id] || 0;
    if (cur >= def.maxStack || progress.coins < def.price) return;
    setProgress((p) => ({
      ...p,
      coins: p.coins - def.price,
      boosters: { ...p.boosters, [id]: cur + 1 },
    }));
    setStats((s) => ({ ...s, spent: s.spent + def.price }));
    showToast(`تم شراء: ${def.name}`);
  };

  const handleConsumeBoosters = useCallback(() => {
    setProgress((p) => ({
      ...p,
      boosters: {
        startX2: Math.max(0, p.boosters.startX2 - 1),
        startHeart: Math.max(0, p.boosters.startHeart - 1),
        startMagnet: Math.max(0, p.boosters.startMagnet - 1),
      },
    }));
  }, []);

  const handleNavigate = (target: GameScreen) => {
    if (target === 'dev' && !isDeveloper) return;
    if (screen === 'play') {
      audio.setMusicState(false, activeRun.levelIndex);
    }
    setScreen(target);
  };

  const handleDevAddCoins = useCallback(
    (amount: number) => {
      if (!isDeveloper) return;
      setProgress((p) => ({ ...p, coins: p.coins + amount }));
      showToast(`مطور: +${amount} عملة`);
    },
    [isDeveloper, showToast]
  );

  const handleDevAddXp = useCallback(
    (amount: number) => {
      if (!isDeveloper) return;
      setProgress((p) => {
        const nextXp = p.xp + amount;
        return { ...p, xp: nextXp, level: 1 + Math.floor(nextXp / 100) };
      });
      showToast(`مطور: +${amount} XP`);
    },
    [isDeveloper, showToast]
  );

  const handleDevUnlockAllContent = useCallback(() => {
    if (!isDeveloper) return;
    setProgress((p) => ({
      ...p,
      unlocked: TOTAL_LEVELS - 1,
      skins: SKINS.map((s) => s.id),
      themes: THEMES.map((t) => t.id),
      trails: TRAILS.map((tr) => tr.id),
      upgrades: {
        magnetLvl: 3,
        durationLvl: 3,
        startShield: 1,
        goldLuck: 3,
      },
    }));
    showToast('مطور: تم فتح كل العناصر والترقيات');
  }, [isDeveloper, showToast]);

  const handleDevInstantWin = useCallback(() => {
    if (!isDeveloper) return;
    setScreen('play');
    gameRef.current?.devInstantWin();
  }, [isDeveloper]);

  const handleDevClearHazards = useCallback(() => {
    if (!isDeveloper) return;
    gameRef.current?.devClearHazards();
    showToast('مطور: تم مسح المخاطر');
  }, [isDeveloper, showToast]);

  const handleResetAll = () => {
    clearAllStorage();
    setProgress(loadProgress());
    setStats(loadStats());
    setAch(loadAchievements());
    setSettings(loadSettings());
    setDaily(loadDaily());
    setLeaderboard(loadLeaderboard());
    setScreen('menu');
    showToast('تم مسح التقدم بنجاح');
  };

  const isPlaying = screen === 'play' || screen === 'pause';

  return (
    <div className="min-h-screen w-full bg-[#070917] text-[#f4f6ff] flex flex-col items-center justify-center px-3 py-4 sm:py-6">
      <main className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-[440px_1fr] gap-6 items-start">
        {/* Main Game Stage Column */}
        <section className="w-full max-w-[440px] mx-auto flex flex-col gap-2.5">
          {/* Top HUD Bar */}
          <header className="flex items-center justify-between px-1 text-sm">
            <div className="flex items-center gap-1.5 font-bold font-mono-num text-amber-300">
              <Star className="w-4 h-4 fill-amber-300 text-amber-300 shrink-0" />
              <span>{hud.score}</span>
            </div>

            <div className="text-xs sm:text-sm font-medium text-slate-300 truncate max-w-[180px]">
              {hud.mode === 'daily'
                ? 'تحدي اليوم'
                : hud.mode === 'endless'
                  ? `الوضع اللانهائي · موجة ${hud.endlessWave}`
                  : `المرحلة ${hud.levelIndex + 1} / ${TOTAL_LEVELS}`}
            </div>

            <div className="flex items-center gap-1.5">
              <PWAInstallButton />
              {!user && (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="lg:hidden px-2 py-1 rounded-md bg-amber-400/15 border border-amber-400/35 text-[11px] font-bold text-amber-200 flex items-center gap-1 cursor-pointer"
                >
                  <LogIn className="w-3 h-3" />
                  دخول
                </button>
              )}
              <div className="text-xs font-mono-num text-amber-200">{progress.coins} عملة</div>
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
                title={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200 transition-colors cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </header>

          {/* Daily Sub-Mission HUD Strip */}
          {isPlaying && hud.dailyMission && (
            <div
              className={`flex items-center justify-between gap-3 px-3 py-2 rounded-xl border text-xs ${
                hud.dailyMission.completed
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                  : 'bg-[#0e1329] border-amber-400/30 text-amber-200'
              }`}
            >
              <span className="font-bold truncate">{hud.dailyMission.title}</span>
              <span className="font-mono-num shrink-0">
                {hud.dailyMission.completed
                  ? `✓ مكتملة (+${hud.dailyMission.bonusCoins})`
                  : `${Math.min(hud.dailyMission.current, hud.dailyMission.target)}/${hud.dailyMission.target}`}
              </span>
            </div>
          )}

          {/* Mobile Boss Status Compact Bar */}
          {isPlaying && hud.bossMaxHp > 0 && (
            <div className="lg:hidden flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#0e1329] border border-white/10 text-[11px]">
              <span className="font-bold text-slate-300 truncate">{hud.bossName}</span>
              <span
                className={`font-bold shrink-0 ${
                  hud.bossStagger > 0
                    ? 'text-amber-300'
                    : hud.bossExposed
                      ? 'text-emerald-300'
                      : 'text-slate-400'
                }`}
              >
                {hud.bossStagger > 0 ? 'مترنّح!' : hud.bossExposed ? 'مكشوف' : 'درع'}
              </span>
            </div>
          )}

          {/* Canvas + Modal Overlay Container */}
          <div className="relative w-full">
            <GameCanvas
              ref={gameRef}
              screen={screen}
              settings={settings}
              progress={progress}
              devOptions={effectiveDevOptions}
              onHudUpdate={setHud}
              onWin={handleWin}
              onLose={handleLose}
              onProgressTick={handleProgressTick}
              onMarkSeen={(key) =>
                setSettings((s) => ({ ...s, seen: { ...s.seen, [key]: 1 } }))
              }
              onConsumeBoosters={handleConsumeBoosters}
              onPauseToggle={handlePauseToggle}
              onRestart={handleRestart}
            />

            {/* Toast Notification */}
            {toastMsg && (
              <div
                role="status"
                className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#161c3a] border border-amber-400/50 text-xs font-bold text-amber-200 shadow-lg whitespace-nowrap pointer-events-none"
              >
                <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>{toastMsg}</span>
              </div>
            )}

            <MenuModal
              screen={screen}
              progress={progress}
              stats={stats}
              ach={ach}
              settings={settings}
              daily={daily}
              leaderboard={leaderboard}
              globalLeaderboard={globalLeaderboard}
              user={user}
              spriteAtlas={gameRef.current?.getSpriteAtlas() ?? null}
              lastWin={lastWin}
              lastLose={lastLose}
              onPlayLevel={handlePlayLevel}
              onResume={handlePauseToggle}
              onNavigate={handleNavigate}
              onBuySkin={handleBuySkin}
              onSelectSkin={handleSelectSkin}
              onBuyTheme={handleBuyTheme}
              onSelectTheme={handleSelectTheme}
              onBuyTrail={handleBuyTrail}
              onSelectTrail={handleSelectTrail}
              onBuyUpgrade={handleBuyUpgrade}
              onBuyBooster={handleBuyBooster}
              onUpdateSettings={(patch) => setSettings((s) => ({ ...s, ...patch }))}
              onResetAll={handleResetAll}
              onClaimDailyStreak={handleClaimDailyStreak}
              onSignIn={handleSignIn}
              onRewardQuiz={handleRewardQuiz}
              isDeveloper={isDeveloper}
              devOptions={effectiveDevOptions}
              onUpdateDevOptions={(patch) =>
                isDeveloper && setDevOptions((d) => ({ ...d, ...patch }))
              }
              onDevAddCoins={handleDevAddCoins}
              onDevAddXp={handleDevAddXp}
              onDevUnlockAllContent={handleDevUnlockAllContent}
              onDevInstantWin={handleDevInstantWin}
              onDevClearHazards={handleDevClearHazards}
            />
          </div>

          {/* Mobile Active Skills Strip */}
          {isPlaying && (
            <div className="lg:hidden grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => gameRef.current?.triggerDash()}
                disabled={screen !== 'play' || hud.dashCd > 0}
                className="py-2 px-2 rounded-xl border border-sky-400/35 bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-35 text-xs font-bold text-sky-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5 shrink-0" />
                <span>{hud.dashCd > 0 ? `${(hud.dashCd / 60).toFixed(1)}ث` : 'اندفاع'}</span>
              </button>
              <button
                type="button"
                onClick={() => gameRef.current?.triggerCannon()}
                disabled={screen !== 'play' || hud.cannonCd > 0}
                className="py-2 px-2 rounded-xl border border-purple-400/35 bg-purple-500/15 hover:bg-purple-500/25 disabled:opacity-35 text-xs font-bold text-purple-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5 shrink-0" />
                <span>{hud.cannonCd > 0 ? `${(hud.cannonCd / 60).toFixed(1)}ث` : 'مدفع'}</span>
              </button>
              <button
                type="button"
                onClick={() => gameRef.current?.triggerPulse()}
                disabled={screen !== 'play' || hud.pulseCd > 0}
                className="py-2 px-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-35 text-xs font-bold text-emerald-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <Radio className="w-3.5 h-3.5 shrink-0" />
                <span>{hud.pulseCd > 0 ? `${(hud.pulseCd / 60).toFixed(1)}ث` : 'نبضة'}</span>
              </button>
            </div>
          )}

          {/* Optional On-Screen Left/Right Touch Buttons */}
          {isPlaying && settings.touchButtons && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onPointerDown={() => gameRef.current?.setTouchMoveDir(1)}
                onPointerUp={() => gameRef.current?.setTouchMoveDir(0)}
                onPointerLeave={() => gameRef.current?.setTouchMoveDir(0)}
                onPointerCancel={() => gameRef.current?.setTouchMoveDir(0)}
                className="py-3 rounded-xl bg-white/10 active:bg-amber-400/30 border border-white/15 flex items-center justify-center gap-1 text-sm font-bold text-white select-none touch-none cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
                يمين
              </button>
              <button
                type="button"
                onPointerDown={() => gameRef.current?.setTouchMoveDir(-1)}
                onPointerUp={() => gameRef.current?.setTouchMoveDir(0)}
                onPointerLeave={() => gameRef.current?.setTouchMoveDir(0)}
                onPointerCancel={() => gameRef.current?.setTouchMoveDir(0)}
                className="py-3 rounded-xl bg-white/10 active:bg-amber-400/30 border border-white/15 flex items-center justify-center gap-1 text-sm font-bold text-white select-none touch-none cursor-pointer"
              >
                يسار
                <ChevronLeft className="w-5 h-5" />
              </button>
            </div>
          )}

          {/* Bottom Action Controls */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={handlePauseToggle}
              disabled={!isPlaying}
              className="px-3 py-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 disabled:opacity-35 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {screen === 'pause' ? (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>كمّل</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>إيقاف</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleRestart}
              disabled={
                screen === 'menu' ||
                screen === 'shop' ||
                screen === 'achievements' ||
                screen === 'leaderboard' ||
                screen === 'settings' ||
                screen === 'help' ||
                screen === 'about' ||
                screen === 'dev'
              }
              className="px-3 py-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 disabled:opacity-35 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة</span>
            </button>

            <button
              type="button"
              onClick={handleSkipLevel}
              disabled={!isPlaying || activeRun.mode === 'endless'}
              className="px-3 py-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 disabled:opacity-35 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>تخطي (100)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                saveAll({ prog: progress, stats, ach, settings, lb: leaderboard, daily });
                if (user) {
                  void saveUserCloudState(user, { progress, stats, ach, daily }).catch(() => {});
                }
                showToast('تم حفظ التقدم بنجاح');
              }}
              className="px-3 py-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ</span>
            </button>

            <button
              type="button"
              aria-label={settings.vol ? 'كتم الصوت' : 'تفعيل الصوت'}
              onClick={() => setSettings((s) => ({ ...s, vol: s.vol ? 0 : 70 }))}
              className="px-3 py-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {settings.vol ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
          </div>
        </section>

        {/* Desktop Tactical Side Panel */}
        <div className="hidden lg:block w-full">
          <SidePanel
            screen={screen}
            hud={hud}
            progress={progress}
            stats={stats}
            user={user}
            cloudSynced={cloudSynced}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onNavigate={handleNavigate}
            onTriggerDash={() => gameRef.current?.triggerDash()}
            onTriggerCannon={() => gameRef.current?.triggerCannon()}
            onTriggerPulse={() => gameRef.current?.triggerPulse()}
          />
        </div>
      </main>
      <OfflineIndicator />
    </div>
  );
}
