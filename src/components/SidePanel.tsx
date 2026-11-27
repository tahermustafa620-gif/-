import React from 'react';
import { User } from 'firebase/auth';
import {
  Award,
  BookOpen,
  Cloud,
  Coins,
  Crosshair,
  Crown,
  Flame,
  Heart,
  Infinity as InfinityIcon,
  Info,
  Layers,
  ListOrdered,
  LogIn,
  LogOut,
  Magnet,
  Radio,
  Settings,
  Shield,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { BOSS_TACTICS, LEVELS, MOD_LABELS } from '../data/gameData';
import {
  GameScreen,
  LiveHUDState,
  PlayerProgress,
  PlayerStats,
} from '../types/game';

interface SidePanelProps {
  screen: GameScreen;
  hud: LiveHUDState;
  progress: PlayerProgress;
  stats: PlayerStats;
  user: User | null;
  cloudSynced: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onNavigate: (target: GameScreen) => void;
  onTriggerDash: () => void;
  onTriggerCannon: () => void;
  onTriggerPulse: () => void;
}

export const SidePanel: React.FC<SidePanelProps> = ({
  screen,
  hud,
  progress,
  stats,
  user,
  cloudSynced,
  onSignIn,
  onSignOut,
  onNavigate,
  onTriggerDash,
  onTriggerCannon,
  onTriggerPulse,
}) => {
  const isPlaying = screen === 'play' || screen === 'pause';
  const currentLevel = LEVELS[hud.levelIndex] || LEVELS[0];
  const xpPercent = progress.xp % 100;

  const activeTimers = [
    { id: 'slow', label: 'تبطئة الزمن', frames: hud.slow, max: 570, icon: Snowflake, color: 'text-sky-300', bar: 'bg-sky-400' },
    { id: 'magnet', label: 'المغناطيس', frames: hud.magnet, max: 900, icon: Magnet, color: 'text-rose-300', bar: 'bg-rose-400' },
    { id: 'dbl', label: 'مضاعف ×2', frames: hud.dbl, max: 690, icon: Sparkles, color: 'text-purple-300', bar: 'bg-purple-400' },
    { id: 'wide', label: 'سلة عريضة', frames: hud.wide, max: 690, icon: Layers, color: 'text-emerald-300', bar: 'bg-emerald-400' },
  ].filter((t) => t.frames > 0);

  const skills = [
    {
      id: 'dash',
      label: 'الاندفاع (Shift)',
      btn: 'اندفاع',
      cd: hud.dashCd,
      max: hud.dashMaxCd,
      icon: Zap,
      accent: 'text-sky-300',
      bar: 'bg-sky-400',
      btnCls: 'bg-sky-500/20 text-sky-200 border-sky-400/30 hover:bg-sky-500/30',
      onClick: onTriggerDash,
    },
    {
      id: 'cannon',
      label: 'مدفع النجوم (Q)',
      btn: 'إطلاق',
      cd: hud.cannonCd,
      max: hud.cannonMaxCd,
      icon: Crosshair,
      accent: 'text-purple-300',
      bar: 'bg-purple-400',
      btnCls: 'bg-purple-500/20 text-purple-200 border-purple-400/30 hover:bg-purple-500/30',
      onClick: onTriggerCannon,
    },
    {
      id: 'pulse',
      label: 'النبضة الواقية (E)',
      btn: 'نبضة',
      cd: hud.pulseCd,
      max: hud.pulseMaxCd,
      icon: Radio,
      accent: 'text-emerald-300',
      bar: 'bg-emerald-400',
      btnCls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30 hover:bg-emerald-500/30',
      onClick: onTriggerPulse,
    },
  ];

  const navItems: Array<{ id: GameScreen; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'menu', label: 'المراحل', icon: Target },
    { id: 'shop', label: 'المتجر', icon: ShoppingBag },
    { id: 'achievements', label: 'الإنجازات', icon: Award },
    { id: 'leaderboard', label: 'الصدارة', icon: ListOrdered },
    { id: 'settings', label: 'الإعدادات', icon: Settings },
    { id: 'help', label: 'الشرح', icon: BookOpen },
  ];

  return (
    <aside className="flex flex-col gap-3.5 w-full">
      {/* Cloud Auth & Player Profile Block */}
      <div className="rounded-xl bg-[#0e1329] border border-white/10 p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
          {user ? (
            <>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-xs font-bold text-amber-300 shrink-0">
                  {(user.displayName || 'ن').charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{user.displayName || 'لاعب الفضاء'}</p>
                  <p className="text-[11px] text-emerald-300 flex items-center gap-1">
                    <Cloud className="w-3 h-3 shrink-0" />
                    {cloudSynced ? 'الحفظ السحابي متزامن' : 'جاري المزامنة...'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                title="تسجيل الخروج"
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <div className="flex items-center justify-between gap-2 w-full">
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">حفظ سحابي ومنافسة عالمية</p>
                <p className="text-[11px] text-slate-400 truncate">اربط حسابك لحفظ التقدم عبر الأجهزة</p>
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="px-3 py-1.5 rounded-lg bg-amber-400 text-[#1d1300] text-xs font-bold hover:bg-amber-300 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                دخول Google
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-400">رتبة اللاعب</p>
            <h2 className="text-lg font-bold text-white font-display">
              المستوى <span className="font-mono-num text-amber-300">{progress.level}</span>
            </h2>
          </div>
          <div className="text-left">
            <p className="text-xs text-slate-400">الرصيد المتاح</p>
            <p className="text-base font-bold text-amber-300 font-mono-num flex items-center justify-end gap-1.5">
              <Coins className="w-4 h-4 text-amber-400 shrink-0" />
              {progress.coins}
            </p>
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-l from-amber-300 to-amber-500 transition-all duration-200"
            style={{ width: `${xpPercent}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 font-mono-num">
          <span>{xpPercent}/100 XP</span>
          <span>
            نجوم {stats.tot} · فوز {stats.wins} · زعماء {stats.bosses}
          </span>
        </div>
      </div>

      {/* Live Telemetry During Run */}
      {isPlaying ? (
        <div className="rounded-xl bg-[#0e1329] border border-white/10 p-4 flex flex-col gap-3.5">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div>
              <p className="text-xs text-slate-400">
                {hud.mode === 'daily'
                  ? 'تحدي اليوم'
                  : hud.mode === 'endless'
                    ? `الموجة ${hud.endlessWave}`
                    : `المرحلة ${hud.levelIndex + 1} من 100`}
              </p>
              <h3 className="text-base font-bold text-white font-display">{hud.levelName}</h3>
            </div>
            <div className="text-left">
              <p className="text-xs text-slate-400">الكومبو الحالي</p>
              <p className="text-lg font-bold font-mono-num flex items-center justify-end gap-1 text-amber-300">
                <Flame className="w-4 h-4 text-orange-400" />
                ×{hud.mult}
              </p>
            </div>
          </div>

          {/* Daily Sub-Mission Panel */}
          {hud.dailyMission && (
            <div
              className={`rounded-lg p-3 border ${
                hud.dailyMission.completed
                  ? 'bg-emerald-500/10 border-emerald-400/35'
                  : 'bg-amber-400/5 border-amber-400/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-bold text-amber-200">المهمة الفرعية اليومية</span>
                <span className="text-xs font-mono-num text-emerald-300">
                  +{hud.dailyMission.bonusCoins} عملة
                </span>
              </div>
              <p className="text-xs text-white mb-2">{hud.dailyMission.title}</p>
              <div className="flex items-center gap-2">
                <div className="h-1.5 flex-1 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      hud.dailyMission.completed ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                    style={{
                      width: `${Math.min(100, (hud.dailyMission.current / hud.dailyMission.target) * 100)}%`,
                    }}
                  />
                </div>
                <span className="text-xs font-mono-num text-slate-300">
                  {hud.dailyMission.completed
                    ? 'مكتملة'
                    : `${Math.min(hud.dailyMission.current, hud.dailyMission.target)}/${hud.dailyMission.target}`}
                </span>
              </div>
            </div>
          )}

          {/* Boss Dossier */}
          {hud.bossMaxHp > 0 && (
            <div className="rounded-lg bg-white/5 border border-white/10 p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5" />
                  {hud.bossName} {hud.bossEnraged ? '(غاضب!)' : ''}
                </span>
                <span
                  className={`text-xs font-bold ${
                    hud.bossStagger > 0
                      ? 'text-amber-300'
                      : hud.bossExposed
                        ? 'text-emerald-300'
                        : 'text-slate-400'
                  }`}
                >
                  {hud.bossStagger > 0
                    ? 'مترنّح ×2'
                    : hud.bossExposed
                      ? 'مكشوف للهجوم'
                      : 'درع نشط'}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {BOSS_TACTICS[currentLevel.bossKind]}
              </p>
            </div>
          )}

          {/* Modifier Note */}
          {hud.mode !== 'endless' && !currentLevel.boss && currentLevel.mod && (
            <div className="text-xs text-slate-300 flex items-center justify-between">
              <span>مؤثر المرحلة:</span>
              <span className="font-bold text-amber-300">{MOD_LABELS[currentLevel.mod]}</span>
            </div>
          )}

          {/* 3 Active Skills */}
          <div className="flex flex-col gap-2">
            {skills.map((sk) => {
              const Icon = sk.icon;
              const ready = sk.cd <= 0;
              const pct = ready ? 100 : Math.round(((sk.max - sk.cd) / sk.max) * 100);
              return (
                <div key={sk.id} className="flex items-center justify-between gap-2.5">
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-200 flex items-center gap-1.5">
                        <Icon className={`w-3.5 h-3.5 ${sk.accent}`} />
                        {sk.label}
                      </span>
                      <span className={`font-mono-num ${ready ? sk.accent : 'text-slate-400'}`}>
                        {ready ? 'جاهز' : `${(sk.cd / 60).toFixed(1)}ث`}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div className={`h-full ${sk.bar} transition-all duration-100`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={sk.onClick}
                    disabled={!ready || screen !== 'play'}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer ${sk.btnCls}`}
                  >
                    {sk.btn}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Active Powerups */}
          <div>
            <p className="text-xs text-slate-400 mb-1.5">القدرات النشطة</p>
            {!hud.shield && activeTimers.length === 0 ? (
              <p className="text-xs text-slate-500">لا توجد قدرات نشطة حاليًا</p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {hud.shield && (
                  <div className="flex items-center justify-between text-xs text-sky-300">
                    <span className="flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5" />
                      الدرع الواقي
                    </span>
                    <span>فعّال (يصد ضربة)</span>
                  </div>
                )}
                {activeTimers.map((item) => {
                  const Icon = item.icon;
                  const secs = (item.frames / 60).toFixed(1);
                  const pct = Math.min(100, (item.frames / item.max) * 100);
                  return (
                    <div key={item.id} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className={`flex items-center gap-1.5 ${item.color}`}>
                          <Icon className="w-3.5 h-3.5" />
                          {item.label}
                        </span>
                        <span className="font-mono-num text-slate-300">{secs}ث</span>
                      </div>
                      <div className="h-1 rounded-full bg-white/10 overflow-hidden">
                        <div className={`h-full ${item.bar}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Lives & Run Coins */}
          <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs text-slate-300">
            <span className="flex items-center gap-1">
              <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
              الأرواح: <strong className="font-mono-num text-white">{hud.lives}</strong>
            </span>
            <span className="font-mono-num text-amber-300">عملات الجولة: +{hud.runCoins}</span>
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-[#0e1329] border border-white/10 p-5 flex flex-col gap-3">
          <h3 className="text-sm font-bold text-white font-display">إحصائيات السجل</h3>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg bg-white/5 p-3">
              <p className="text-slate-400 mb-1">أعلى نتيجة</p>
              <p className="text-base font-bold text-amber-300 font-mono-num">{stats.best}</p>
            </div>
            <div className="rounded-lg bg-white/5 p-3">
              <p className="text-slate-400 mb-1 flex items-center gap-1">
                <InfinityIcon className="w-3.5 h-3.5 text-sky-400" />
                الوضع اللانهائي
              </p>
              <p className="text-base font-bold text-sky-300 font-mono-num">{progress.endlessBest}</p>
            </div>
            <div className="rounded-lg bg-white/5 p-3">
              <p className="text-slate-400 mb-1">أعلى كومبو</p>
              <p className="text-base font-bold text-orange-300 font-mono-num">×{Math.max(1, stats.maxCombo)}</p>
            </div>
            <div className="rounded-lg bg-white/5 p-3">
              <p className="text-slate-400 mb-1">التقدم العام</p>
              <p className="text-base font-bold text-emerald-300 font-mono-num">
                {progress.stars.filter(Boolean).length}/100
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Quick Navigation Grid */}
      <nav aria-label="التنقل السريع" className="rounded-xl bg-[#0e1329] border border-white/10 p-3">
        <div className="grid grid-cols-3 gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-[#1b1200]'
                    : 'bg-white/5 text-slate-200 hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => onNavigate('about')}
          className={`mt-2 w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
            screen === 'about'
              ? 'bg-amber-400 text-[#1b1200]'
              : 'bg-sky-500/10 border border-sky-400/25 text-sky-200 hover:bg-sky-500/20'
          }`}
        >
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span>عن المشروع والخصائص التقنية</span>
        </button>
      </nav>
    </aside>
  );
};
