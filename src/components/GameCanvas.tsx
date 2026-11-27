import React, { useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CANVAS_H,
  CANVAS_W,
  DIFFICULTY,
  LEVELS,
  MOD_LABELS,
  PLAYER_Y,
  POWERUP_INFO,
  TRAILS,
  createRandomDailyMission,
  mulberry32,
} from '../data/gameData';
import {
  BossRuntime,
  SpriteAtlas,
  createSpriteAtlas,
  heartPath,
} from '../engine/sprites';
import {
  BossRig,
  ItemMeshEntry,
  ThreeItemPool,
  buildBasketRig,
  buildBossRig,
  createContactShadowTexture,
  createDisposableTracker,
  createPlanetTexture,
  disposeTracker,
  getThemeColors,
} from '../engine/threeModels';
import {
  DailyMission,
  DevOptions,
  GameScreen,
  GameSettings,
  ItemType,
  LiveHUDState,
  PlayMode,
  PlayerProgress,
} from '../types/game';
import { audio } from '../utils/audio';

const DANGER = new Set<ItemType>(['bomb', 'meteor', 'bat', 'lava']);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const toWorldX = (x: number) => (x - 220) * 0.04;
const toWorldY = (y: number) => (PLAYER_Y - y) * 0.032;

// Module-scoped reusable math helpers (Zero GC inside render loop)
const _vec3 = new THREE.Vector3();
const _scaleVec = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();
const _tmpColorA = new THREE.Color();
const _tmpColorM = new THREE.Color();
const _tmpColorB = new THREE.Color();
const _bossTxScratch: number[] = [];

const MAX_PARTICLES = 480;
const MAX_SMOKE = 180;
const STARFIELD_COUNT = 220;
const MAX_RINGS = 18;
const MAX_SHOTS = 24;
const MAX_TRAILS = 18;

interface FallingItem {
  x: number;
  y: number;
  t: ItemType;
  a: number;
  vx: number;
  home: boolean;
  gone: boolean;
  mesh?: ItemMeshEntry;
}

type ParticleKind =
  | 'star'
  | 'gold'
  | 'rainbow'
  | 'weakcore'
  | 'bomb'
  | 'meteor'
  | 'bat'
  | 'lava'
  | 'shield'
  | 'nuke'
  | 'powerup'
  | 'bossHit'
  | 'dash'
  | 'cannon'
  | 'pulse'
  | 'mission';

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  l: number;
  decay: number;
  alphaPow: number;
  size: number;
  r0: number;
  g0: number;
  b0: number;
  rM: number;
  gM: number;
  bM: number;
  r1: number;
  g1: number;
  b1: number;
  layer: 'glow' | 'smoke';
  shape: 'circle' | 'star' | 'spark' | 'smoke';
  rot: number;
  vrot: number;
  drag: number;
  turb: number;
  bounce: boolean;
}

interface ShockRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  l: number;
  c: string;
}

interface PlayerShot {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  dmg: number;
  crit: boolean;
  color: string;
  life: number;
}

interface FloatingText {
  x: number;
  y: number;
  tx: string;
  c: string;
  l: number;
}

interface TrailGhost {
  x: number;
  l: number;
}

export interface GameCanvasHandle {
  startLevel: (levelIdx: number, mode: PlayMode) => void;
  triggerDash: () => void;
  triggerCannon: () => void;
  triggerPulse: () => void;
  setTouchMoveDir: (dir: -1 | 0 | 1) => void;
  getSpriteAtlas: () => SpriteAtlas | null;
  devInstantWin: () => void;
  devClearHazards: () => void;
}

interface GameCanvasProps {
  screen: GameScreen;
  settings: GameSettings;
  progress: PlayerProgress;
  devOptions: DevOptions;
  onHudUpdate: (hud: LiveHUDState) => void;
  onWin: (result: {
    levelIndex: number;
    mode: PlayMode;
    score: number;
    lives: number;
    runDmg: boolean;
    runCoins: number;
    dailyMission: DailyMission | null;
  }) => void;
  onLose: (result: {
    levelIndex: number;
    mode: PlayMode;
    score: number;
    bossHp: number;
    bossMaxHp: number;
    goal: number;
  }) => void;
  onProgressTick: (delta: {
    addTot?: number;
    addCoins?: number;
    addRain?: number;
    addNukes?: number;
    addDashes?: number;
    maxCombo?: number;
  }) => void;
  onMarkSeen: (key: string) => void;
  onConsumeBoosters: () => void;
  onPauseToggle: () => void;
  onRestart: () => void;
}

export const GameCanvas = React.forwardRef<GameCanvasHandle, GameCanvasProps>(
  (
    {
      screen,
      settings,
      progress,
      devOptions,
      onHudUpdate,
      onWin,
      onLose,
      onProgressTick,
      onMarkSeen,
      onConsumeBoosters,
      onPauseToggle,
      onRestart,
    },
    ref
  ) => {
    const stageRef = useRef<HTMLDivElement | null>(null);
    const webglMountRef = useRef<HTMLDivElement | null>(null);
    const hudCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const atlasRef = useRef<SpriteAtlas | null>(null);
    const itemPoolRef = useRef<ThreeItemPool | null>(null);

    const screenRef = useRef(screen);
    screenRef.current = screen;
    const settingsRef = useRef(settings);
    settingsRef.current = settings;
    const progressRef = useRef(progress);
    progressRef.current = progress;
    const devRef = useRef(devOptions);
    devRef.current = devOptions;
    const callbacksRef = useRef({
      onHudUpdate,
      onWin,
      onLose,
      onProgressTick,
      onMarkSeen,
      onConsumeBoosters,
      onPauseToggle,
      onRestart,
    });
    callbacksRef.current = {
      onHudUpdate,
      onWin,
      onLose,
      onProgressTick,
      onMarkSeen,
      onConsumeBoosters,
      onPauseToggle,
      onRestart,
    };

    const simRef = useRef({
      L: 0,
      mode: 'campaign' as PlayMode,
      px: 220,
      prevPx: 220,
      vel: 0,
      dir: 1,
      touchDir: 0 as -1 | 0 | 1,
      swipeStart: null as { x: number; t: number } | null,
      items: [] as FallingItem[],
      parts: [] as Particle[],
      rings: [] as ShockRing[],
      shots: [] as PlayerShot[],
      floats: [] as FloatingText[],
      trails: [] as TrailGhost[],
      score: 0,
      lives: 3,
      maxLives: 5,
      spawn: 0,
      streak: 0,
      mult: 1,
      shield: 0,
      slow: 0,
      magnet: 0,
      dbl: 0,
      wide: 0,
      inv: 0,
      dashT: 0,
      dashCd: 0,
      dashMaxCd: 150,
      dashDir: 1,
      cannonCd: 0,
      cannonMaxCd: 420,
      cannonBeam: null as { x: number; t: number } | null,
      pulseCd: 0,
      pulseMaxCd: 660,
      bossCoreCd: 320,
      t: 0,
      elapsedFrames: 0,
      shake: 0,
      flash: 0,
      bannerT: 0,
      bannerTxt: '',
      smartHintT: 0,
      smartHintTxt: '',
      smartHintKind: 'star' as 'star' | 'danger' | 'power' | 'boss',
      missedStars: 0,
      rnd: Math.random,
      runDmg: false,
      runCoins: 0,
      bossX: 220,
      bs: null as BossRuntime | null,
      endlessWave: 1,
      dailyMission: null as DailyMission | null,
      lastHudPush: 0,
      ended: false,
      keys: {} as Record<string, boolean>,
      shootTimer: 90,
      shootStar: null as { x: number; y: number; vx: number; vy: number; l: number } | null,
      stars3d: Array.from({ length: STARFIELD_COUNT }, () => ({
        x: (Math.random() - 0.5) * 44,
        y: (Math.random() - 0.5) * 34 + 6,
        z: -48 + Math.random() * 58,
        speed: 0.14 + Math.random() * 0.25,
        size: 0.04 + Math.random() * 0.08,
      })),
    });

    const releaseItemMesh = (it: FallingItem) => {
      if (it.mesh && itemPoolRef.current) {
        itemPoolRef.current.release(it.mesh);
        it.mesh = undefined;
      }
    };

    const pushHud = (force = false) => {
      const s = simRef.current;
      const now = performance.now();
      if (!force && now - s.lastHudPush < 70) return;
      s.lastHudPush = now;
      const lv = LEVELS[s.L];
      callbacksRef.current.onHudUpdate({
        score: s.score,
        goal: s.mode === 'endless' ? s.endlessWave * 50 : lv.goal,
        lives: s.lives,
        maxLives: s.maxLives,
        streak: s.streak,
        mult: s.mult,
        shield: s.shield > 0,
        slow: s.slow,
        magnet: s.magnet,
        dbl: s.dbl,
        wide: s.wide,
        dashCd: s.dashCd,
        dashMaxCd: s.dashMaxCd,
        cannonCd: s.cannonCd,
        cannonMaxCd: s.cannonMaxCd,
        pulseCd: s.pulseCd,
        pulseMaxCd: s.pulseMaxCd,
        bossHp: s.bs ? Math.max(0, s.bs.hp) : 0,
        bossMaxHp: s.bs ? s.bs.max : 0,
        bossExposed: s.bs ? s.bs.exposed || s.bs.stagger > 0 : false,
        bossEnraged: s.bs ? s.bs.hp > 0 && s.bs.hp <= s.bs.max * 0.4 : false,
        bossStagger: s.bs ? s.bs.stagger : 0,
        bossName: lv.boss && s.mode !== 'endless' ? lv.name : '',
        levelIndex: s.L,
        levelName: s.mode === 'endless' ? 'الوضع اللانهائي' : lv.name,
        mode: s.mode,
        endlessWave: s.endlessWave,
        runCoins: s.runCoins,
        dailyMission: s.dailyMission ? { ...s.dailyMission } : null,
      });
    };

    const showBanner = (txt: string, dur = 150) => {
      simRef.current.bannerTxt = txt;
      simRef.current.bannerT = dur;
    };

    const showTip = (key: string, txt: string) => {
      if (settingsRef.current.seen[key]) return;
      callbacksRef.current.onMarkSeen(key);
      showBanner(txt, 220);
    };

    const triggerSmartHint = (
      key: string,
      txt: string,
      kind: 'star' | 'danger' | 'power' | 'boss',
      dur = 200
    ) => {
      const s = simRef.current;
      if (s.mode !== 'campaign' || s.L > 3) return;
      if (settingsRef.current.seen[key] || s.smartHintT > 0) return;
      callbacksRef.current.onMarkSeen(key);
      s.smartHintTxt = txt;
      s.smartHintKind = kind;
      s.smartHintT = dur;
    };

    const addFloat = (x: number, y: number, tx: string, c = '#fff') => {
      simRef.current.floats.push({ x, y, tx, c, l: 1 });
    };

    const spawnParticles = (
      x: number,
      y: number,
      kind: ParticleKind,
      custom?: { color?: string; count?: number; dirX?: number }
    ) => {
      type GradientStop = [string, string, string];
      const presets: Record<
        ParticleKind,
        {
          count: number;
          gradients: GradientStop[];
          speedMin: number;
          speedMax: number;
          gravity: number;
          drag: number;
          decayMin: number;
          decayMax: number;
          alphaPow: number;
          sizeMin: number;
          sizeMax: number;
          shapes: Particle['shape'][];
          ring?: boolean;
          ringMax?: number;
          upBias?: number;
          turb?: number;
          bounce?: boolean;
          smoke?: {
            count: number;
            gradients: GradientStop[];
            speedMin: number;
            speedMax: number;
            gravity: number;
            drag: number;
            sizeMin: number;
            sizeMax: number;
          };
        }
      > = {
        star: {
          count: 16,
          gradients: [
            ['#ffffff', '#ffd34d', '#b45309'],
            ['#fef08a', '#fbbf24', '#92400e'],
            ['#fffbeb', '#f59e0b', '#78350f'],
          ],
          speedMin: 1.3,
          speedMax: 3.9,
          gravity: 0.052,
          drag: 0.965,
          decayMin: 0.02,
          decayMax: 0.034,
          alphaPow: 1.2,
          sizeMin: 2.2,
          sizeMax: 3.8,
          shapes: ['star', 'circle', 'spark'],
          upBias: -0.75,
          turb: 0.03,
        },
        gold: {
          count: 26,
          gradients: [
            ['#ffffff', '#fde047', '#d97706'],
            ['#fef08a', '#fb923c', '#9a3412'],
            ['#ffd34d', '#f59e0b', '#78350f'],
          ],
          speedMin: 1.9,
          speedMax: 5.7,
          gravity: 0.062,
          drag: 0.958,
          decayMin: 0.016,
          decayMax: 0.027,
          alphaPow: 1.35,
          sizeMin: 2.8,
          sizeMax: 5.2,
          shapes: ['star', 'spark', 'circle'],
          ring: true,
          ringMax: 54,
          upBias: -1.1,
          turb: 0.04,
          bounce: true,
        },
        rainbow: {
          count: 36,
          gradients: [
            ['#ffffff', '#7dffb0', '#0284c7'],
            ['#ff5d73', '#ffd34d', '#f97316'],
            ['#7fd4ff', '#c98bff', '#6366f1'],
            ['#fde047', '#f472b6', '#9333ea'],
          ],
          speedMin: 2.2,
          speedMax: 6.4,
          gravity: 0.04,
          drag: 0.96,
          decayMin: 0.014,
          decayMax: 0.024,
          alphaPow: 1.4,
          sizeMin: 3.0,
          sizeMax: 5.6,
          shapes: ['star', 'spark', 'star'],
          ring: true,
          ringMax: 66,
          upBias: -1.4,
          turb: 0.05,
        },
        weakcore: {
          count: 30,
          gradients: [
            ['#ffffff', '#f43f5e', '#881337'],
            ['#fde047', '#e879f9', '#6b21a8'],
            ['#fb7185', '#f59e0b', '#701a75'],
          ],
          speedMin: 2.2,
          speedMax: 6.2,
          gravity: 0.048,
          drag: 0.958,
          decayMin: 0.015,
          decayMax: 0.025,
          alphaPow: 1.35,
          sizeMin: 2.8,
          sizeMax: 5.4,
          shapes: ['star', 'spark'],
          ring: true,
          ringMax: 64,
          upBias: -1.3,
          turb: 0.04,
        },
        bomb: {
          count: 26,
          gradients: [
            ['#fffbeb', '#fb923c', '#991b1b'],
            ['#fde047', '#ef4444', '#7f1d1d'],
            ['#ff7b29', '#dc2626', '#450a0a'],
          ],
          speedMin: 2.8,
          speedMax: 7.2,
          gravity: 0.15,
          drag: 0.94,
          decayMin: 0.02,
          decayMax: 0.035,
          alphaPow: 1.15,
          sizeMin: 2.4,
          sizeMax: 5.2,
          shapes: ['spark', 'circle', 'spark'],
          ring: true,
          ringMax: 60,
          upBias: -1.65,
          bounce: true,
          smoke: {
            count: 14,
            gradients: [
              ['#fb923c', '#475569', '#0f172a'],
              ['#94a3b8', '#334155', '#090d16'],
              ['#cbd5e1', '#1e293b', '#020617'],
            ],
            speedMin: 0.9,
            speedMax: 2.8,
            gravity: -0.048,
            drag: 0.9,
            sizeMin: 4.5,
            sizeMax: 8.2,
          },
        },
        meteor: {
          count: 22,
          gradients: [
            ['#fef08a', '#f97316', '#7c2d12'],
            ['#ff7b29', '#ef4444', '#450a0a'],
            ['#fde047', '#b91c1c', '#292524'],
          ],
          speedMin: 2.2,
          speedMax: 6.0,
          gravity: 0.16,
          drag: 0.95,
          decayMin: 0.022,
          decayMax: 0.035,
          alphaPow: 1.15,
          sizeMin: 2.4,
          sizeMax: 4.8,
          shapes: ['circle', 'spark'],
          ring: true,
          ringMax: 50,
          upBias: -1.25,
          bounce: true,
          smoke: {
            count: 9,
            gradients: [
              ['#fdba74', '#57534e', '#1c1917'],
              ['#a8a29e', '#44403c', '#0c0a09'],
            ],
            speedMin: 0.7,
            speedMax: 2.2,
            gravity: -0.04,
            drag: 0.91,
            sizeMin: 4.0,
            sizeMax: 7.0,
          },
        },
        bat: {
          count: 20,
          gradients: [
            ['#f0abfc', '#9333ea', '#3b0764'],
            ['#c084fc', '#6b21a8', '#1e1b4b'],
            ['#fb7185', '#9f1239', '#4c0519'],
          ],
          speedMin: 1.5,
          speedMax: 4.2,
          gravity: -0.025,
          drag: 0.945,
          decayMin: 0.019,
          decayMax: 0.031,
          alphaPow: 1.45,
          sizeMin: 2.2,
          sizeMax: 4.3,
          shapes: ['circle', 'spark'],
          turb: 0.12,
        },
        lava: {
          count: 22,
          gradients: [
            ['#fef08a', '#f97316', '#991b1b'],
            ['#fb923c', '#dc2626', '#450a0a'],
          ],
          speedMin: 2.4,
          speedMax: 5.8,
          gravity: 0.18,
          drag: 0.945,
          decayMin: 0.02,
          decayMax: 0.032,
          alphaPow: 1.2,
          sizeMin: 2.5,
          sizeMax: 5.0,
          shapes: ['circle', 'spark'],
          upBias: -1.8,
          bounce: true,
          smoke: {
            count: 8,
            gradients: [
              ['#fb923c', '#44403c', '#1c1917'],
              ['#78716c', '#292524', '#0c0a09'],
            ],
            speedMin: 0.8,
            speedMax: 2.3,
            gravity: -0.045,
            drag: 0.9,
            sizeMin: 4.2,
            sizeMax: 7.2,
          },
        },
        shield: {
          count: 20,
          gradients: [
            ['#ffffff', '#7fd4ff', '#0369a1'],
            ['#bae6fd', '#38bdf8', '#1e3a8a'],
          ],
          speedMin: 2.0,
          speedMax: 5.0,
          gravity: 0.01,
          drag: 0.935,
          decayMin: 0.021,
          decayMax: 0.033,
          alphaPow: 1.4,
          sizeMin: 2.2,
          sizeMax: 4.2,
          shapes: ['spark', 'star'],
          ring: true,
          ringMax: 52,
          turb: 0.06,
        },
        nuke: {
          count: 24,
          gradients: [
            ['#ffffff', '#fde047', '#ea580c'],
            ['#fde047', '#f97316', '#991b1b'],
            ['#ff5d73', '#dc2626', '#450a0a'],
          ],
          speedMin: 2.5,
          speedMax: 6.6,
          gravity: 0.095,
          drag: 0.945,
          decayMin: 0.018,
          decayMax: 0.03,
          alphaPow: 1.2,
          sizeMin: 2.4,
          sizeMax: 5.2,
          shapes: ['spark', 'star', 'circle'],
          ring: true,
          ringMax: 58,
          bounce: true,
          smoke: {
            count: 14,
            gradients: [
              ['#fdba74', '#475569', '#0f172a'],
              ['#94a3b8', '#334155', '#020617'],
            ],
            speedMin: 1.0,
            speedMax: 3.0,
            gravity: -0.055,
            drag: 0.895,
            sizeMin: 4.8,
            sizeMax: 8.8,
          },
        },
        powerup: {
          count: 18,
          gradients: [
            ['#ffffff', custom?.color || '#7dffb0', '#0284c7'],
            [custom?.color || '#7dffb0', '#38bdf8', '#312e81'],
          ],
          speedMin: 1.7,
          speedMax: 4.6,
          gravity: -0.03,
          drag: 0.955,
          decayMin: 0.019,
          decayMax: 0.03,
          alphaPow: 1.3,
          sizeMin: 2.2,
          sizeMax: 4.5,
          shapes: ['star', 'circle'],
          ring: true,
          ringMax: 44,
          turb: 0.05,
        },
        bossHit: {
          count: 24,
          gradients: [
            ['#ffffff', '#ff9a3c', '#991b1b'],
            ['#fff099', '#ff5d73', '#881337'],
            ['#fb923c', '#e11d48', '#4c0519'],
          ],
          speedMin: 2.6,
          speedMax: 6.8,
          gravity: 0.095,
          drag: 0.95,
          decayMin: 0.019,
          decayMax: 0.031,
          alphaPow: 1.25,
          sizeMin: 2.6,
          sizeMax: 5.4,
          shapes: ['spark', 'star'],
          ring: true,
          ringMax: 58,
          smoke: {
            count: 6,
            gradients: [['#fca5a5', '#475569', '#0f172a']],
            speedMin: 0.8,
            speedMax: 2.4,
            gravity: -0.035,
            drag: 0.9,
            sizeMin: 3.8,
            sizeMax: 6.4,
          },
        },
        dash: {
          count: 14,
          gradients: [
            ['#ffffff', '#38bdf8', '#1d4ed8'],
            ['#bae6fd', '#0ea5e9', '#1e3a8a'],
          ],
          speedMin: 1.6,
          speedMax: 4.0,
          gravity: 0,
          drag: 0.915,
          decayMin: 0.028,
          decayMax: 0.044,
          alphaPow: 1.4,
          sizeMin: 2.0,
          sizeMax: 3.8,
          shapes: ['spark', 'circle'],
        },
        cannon: {
          count: 26,
          gradients: [
            ['#ffffff', '#38bdf8', '#6366f1'],
            ['#e0f2fe', '#a855f7', '#4c1d95'],
          ],
          speedMin: 2.1,
          speedMax: 5.8,
          gravity: -0.04,
          drag: 0.945,
          decayMin: 0.02,
          decayMax: 0.032,
          alphaPow: 1.3,
          sizeMin: 2.2,
          sizeMax: 4.6,
          shapes: ['spark', 'star'],
          ring: true,
          ringMax: 48,
          turb: 0.05,
        },
        pulse: {
          count: 34,
          gradients: [
            ['#ffffff', '#7dffb0', '#0284c7'],
            ['#7dffb0', '#38bdf8', '#1e3a8a'],
          ],
          speedMin: 3.6,
          speedMax: 7.6,
          gravity: 0,
          drag: 0.925,
          decayMin: 0.019,
          decayMax: 0.03,
          alphaPow: 1.35,
          sizeMin: 2.4,
          sizeMax: 4.8,
          shapes: ['spark', 'star'],
          ring: true,
          ringMax: 210,
          turb: 0.06,
        },
        mission: {
          count: 32,
          gradients: [
            ['#ffffff', '#7dffb0', '#059669'],
            ['#fef08a', '#ffd34d', '#d97706'],
            ['#e0f2fe', '#7fd4ff', '#6366f1'],
          ],
          speedMin: 2.2,
          speedMax: 6.2,
          gravity: 0.04,
          drag: 0.955,
          decayMin: 0.015,
          decayMax: 0.025,
          alphaPow: 1.4,
          sizeMin: 2.8,
          sizeMax: 5.5,
          shapes: ['star', 'spark'],
          ring: true,
          ringMax: 68,
          upBias: -1.5,
          turb: 0.05,
        },
      };

      const cfg = presets[kind];
      const count = custom?.count ?? cfg.count;
      const gradients =
        custom?.color && kind !== 'powerup'
          ? ([[custom.color, cfg.gradients[0][1], cfg.gradients[0][2]], ...cfg.gradients] as GradientStop[])
          : cfg.gradients;

      const pushParticle = (
        grad: GradientStop,
        layer: 'glow' | 'smoke',
        speedMin: number,
        speedMax: number,
        gravity: number,
        drag: number,
        decayMin: number,
        decayMax: number,
        alphaPow: number,
        sizeMin: number,
        sizeMax: number,
        shape: Particle['shape'],
        upBias: number,
        turb: number,
        bounce: boolean
      ) => {
        if (simRef.current.parts.length >= MAX_PARTICLES) {
          simRef.current.parts.shift();
        }
        const angle = Math.random() * Math.PI * 2;
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        const dirBias = custom?.dirX ? custom.dirX * -1.4 : 0;
        _tmpColorA.set(grad[0]);
        _tmpColorM.set(grad[1]);
        _tmpColorB.set(grad[2]);

        simRef.current.parts.push({
          x,
          y,
          z: (Math.random() - 0.5) * 48,
          vx: Math.cos(angle) * speed + dirBias,
          vy: Math.sin(angle) * speed + upBias,
          vz: (Math.random() - 0.5) * (layer === 'smoke' ? 2.6 : 4.8),
          gravity,
          l: 1,
          decay: decayMin + Math.random() * (decayMax - decayMin),
          alphaPow,
          size: sizeMin + Math.random() * (sizeMax - sizeMin),
          r0: _tmpColorA.r,
          g0: _tmpColorA.g,
          b0: _tmpColorA.b,
          rM: _tmpColorM.r,
          gM: _tmpColorM.g,
          bM: _tmpColorM.b,
          r1: _tmpColorB.r,
          g1: _tmpColorB.g,
          b1: _tmpColorB.b,
          layer,
          shape,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * (layer === 'smoke' ? 0.08 : 0.28),
          drag,
          turb,
          bounce,
        });
      };

      for (let i = 0; i < count; i++) {
        const grad = gradients[Math.floor(Math.random() * gradients.length)];
        pushParticle(
          grad,
          'glow',
          cfg.speedMin,
          cfg.speedMax,
          cfg.gravity,
          cfg.drag,
          cfg.decayMin,
          cfg.decayMax,
          cfg.alphaPow,
          cfg.sizeMin,
          cfg.sizeMax,
          cfg.shapes[i % cfg.shapes.length],
          cfg.upBias ?? 0,
          cfg.turb ?? 0,
          Boolean(cfg.bounce)
        );
      }

      if (cfg.smoke) {
        const sm = cfg.smoke;
        for (let i = 0; i < sm.count; i++) {
          const grad = sm.gradients[Math.floor(Math.random() * sm.gradients.length)];
          pushParticle(
            grad,
            'smoke',
            sm.speedMin,
            sm.speedMax,
            sm.gravity,
            sm.drag,
            0.012,
            0.021,
            1.6,
            sm.sizeMin,
            sm.sizeMax,
            'smoke',
            -0.65,
            0.14,
            false
          );
        }
      }

      if (cfg.ring) {
        if (simRef.current.rings.length >= MAX_RINGS) {
          simRef.current.rings.shift();
        }
        simRef.current.rings.push({
          x,
          y,
          r: 10,
          maxR: cfg.ringMax ?? 46,
          l: 1,
          c: custom?.color ?? gradients[0][1],
        });
      }
    };

    const completeDailyMissionIfReady = () => {
      const s = simRef.current;
      const dm = s.dailyMission;
      if (!dm || dm.completed) return;
      if (dm.current >= dm.target) {
        dm.completed = true;
        s.runCoins += dm.bonusCoins;
        callbacksRef.current.onProgressTick({ addCoins: dm.bonusCoins });
        spawnParticles(s.px, PLAYER_Y - 24, 'mission');
        addFloat(s.px, PLAYER_Y - 46, `مهمة فرعية مكتملة! +${dm.bonusCoins} عملة`, '#7dffb0');
        showBanner(`أنجزت المهمة اليومية: ${dm.title}`, 160);
        audio.catchChime(5, true);
        pushHud(true);
      }
    };

    const damageBoss = (dmg: number, crit: boolean, staggerFrames = 0) => {
      const s = simRef.current;
      if (!s.bs || s.bs.hp <= 0) return;
      const effectiveDmg = devRef.current.oneHitBoss ? s.bs.hp : dmg;
      s.bs.hp = Math.max(0, s.bs.hp - effectiveDmg);
      s.bs.hurtFlash = crit ? 10 : 6;
      if (staggerFrames > 0) {
        s.bs.stagger = Math.max(s.bs.stagger, staggerFrames);
      }
      s.shake = Math.max(s.shake, crit ? 7 : 3.5);
      addFloat(
        s.bossX + (Math.random() - 0.5) * 24,
        s.bs.y + 42,
        crit ? `ضربة حرجة -${effectiveDmg}!` : `-${effectiveDmg}`,
        crit ? '#fde047' : '#ff7b95'
      );
      spawnParticles(s.bossX, s.bs.y, 'bossHit', { count: crit ? 28 : 16 });
      audio.bossHitSound(crit);
      if (s.bs.hp <= 0) {
        audio.bossDefeatSound();
        spawnParticles(s.bossX, s.bs.y, 'rainbow', { count: 44 });
        spawnParticles(s.bossX, s.bs.y, 'bossHit', { count: 36 });
      }
      pushHud(true);
    };

    const triggerDash = () => {
      const s = simRef.current;
      if (screenRef.current !== 'play' || s.dashCd > 0 || s.dashT > 0) return;
      let d = s.dir;
      if (s.keys['ArrowLeft'] || s.keys['a'] || s.touchDir < 0) d = -1;
      else if (s.keys['ArrowRight'] || s.keys['d'] || s.touchDir > 0) d = 1;
      else if (Math.abs(s.vel) < 0.2) d = s.px > 220 ? -1 : 1;

      s.dashDir = d;
      s.dashT = 10;
      s.dashCd = s.dashMaxCd;
      s.inv = Math.max(s.inv, 16);
      spawnParticles(s.px, PLAYER_Y + 12, 'dash', { dirX: d });
      audio.dashSound();
      callbacksRef.current.onProgressTick({ addDashes: 1 });
      pushHud(true);
    };

    const triggerCannon = () => {
      const s = simRef.current;
      if (screenRef.current !== 'play' || s.cannonCd > 0) return;
      s.cannonCd = s.cannonMaxCd;
      s.cannonBeam = { x: s.px, t: 18 };
      s.shake = Math.max(s.shake, 5);
      spawnParticles(s.px, PLAYER_Y - 24, 'cannon');
      audio.cannonSound();

      let hits = 0;
      s.items.forEach((it) => {
        if (it.gone) return;
        if (Math.abs(it.x - s.px) <= 36) {
          if (DANGER.has(it.t)) {
            it.gone = true;
            releaseItemMesh(it);
            hits++;
            s.score += 3;
            spawnParticles(it.x, it.y, 'nuke');
          } else if (it.t === 'weakcore') {
            it.gone = true;
            releaseItemMesh(it);
            spawnParticles(it.x, it.y, 'weakcore');
            if (s.bs) {
              damageBoss(12, true, 220);
            }
          }
        }
      });

      if (hits > 0) {
        addFloat(s.px, PLAYER_Y - 56, `تدمير ${hits} خطر!`, '#7fd4ff');
      }

      if (s.bs && Math.abs(s.bossX - s.px) <= 68) {
        const isVuln = s.bs.exposed || s.bs.stagger > 0;
        damageBoss(isVuln ? 14 : 8, isVuln, isVuln ? 90 : 0);
      }
      pushHud(true);
    };

    const triggerPulse = () => {
      const s = simRef.current;
      if (screenRef.current !== 'play' || s.pulseCd > 0) return;
      s.pulseCd = s.pulseMaxCd;
      s.inv = Math.max(s.inv, 75);
      s.shake = Math.max(s.shake, 6);
      spawnParticles(s.px, PLAYER_Y, 'pulse');
      audio.pulseSound();

      let cleared = 0;
      s.items.forEach((it) => {
        if (it.gone) return;
        const dist = Math.hypot(it.x - s.px, it.y - PLAYER_Y);
        if (dist <= 220 && DANGER.has(it.t)) {
          it.gone = true;
          releaseItemMesh(it);
          cleared++;
          s.score += 2;
          spawnParticles(it.x, it.y, 'shield');
        }
      });

      if (cleared > 0) {
        addFloat(s.px, PLAYER_Y - 54, `نبضة واقية! +${cleared * 2}`, '#7dffb0');
      } else {
        addFloat(s.px, PLAYER_Y - 54, 'نبضة حماية نشطة', '#7dffb0');
      }

      if (s.bs) {
        damageBoss(5, true, 120);
      }
      pushHud(true);
    };

    const setTouchMoveDir = (dir: -1 | 0 | 1) => {
      simRef.current.touchDir = dir;
    };

    const startLevel = (levelIdx: number, mode: PlayMode) => {
      const s = simRef.current;
      const set = settingsRef.current;
      const prog = progressRef.current;

      s.items.forEach(releaseItemMesh);
      s.L = levelIdx;
      s.mode = mode;
      s.px = 220;
      s.prevPx = 220;
      s.vel = 0;
      s.dir = 1;
      s.touchDir = 0;
      s.swipeStart = null;
      s.items = [];
      s.parts = [];
      s.rings = [];
      s.shots = [];
      s.floats = [];
      s.trails = [];
      s.score = 0;
      const baseLives = DIFFICULTY.lives[set.diff];
      const bonusHeart = prog.boosters.startHeart > 0 ? 1 : 0;
      s.lives = Math.min(5, baseLives + bonusHeart);
      s.maxLives = 5;
      s.spawn = 0;
      s.streak = 0;
      s.mult = 1;
      s.shield = prog.upgrades.startShield > 0 ? 1 : 0;
      s.slow = 0;
      s.magnet = prog.boosters.startMagnet > 0 ? 360 + prog.upgrades.magnetLvl * 90 : 0;
      s.dbl = prog.boosters.startX2 > 0 ? 420 + prog.upgrades.durationLvl * 90 : 0;
      s.wide = 0;
      if (prog.boosters.startHeart > 0 || prog.boosters.startMagnet > 0 || prog.boosters.startX2 > 0) {
        callbacksRef.current.onConsumeBoosters();
      }
      s.inv = 0;
      s.dashT = 0;
      s.dashCd = 0;
      s.cannonCd = 0;
      s.cannonBeam = null;
      s.pulseCd = 0;
      s.bossCoreCd = 280;
      s.t = 0;
      s.elapsedFrames = 0;
      s.shake = 0;
      s.flash = 0;
      s.bannerT = 0;
      s.smartHintT = 0;
      s.smartHintTxt = '';
      s.missedStars = 0;
      s.runDmg = false;
      s.runCoins = 0;
      s.endlessWave = 1;
      s.dailyMission = mode === 'daily' ? createRandomDailyMission() : null;
      s.ended = false;
      s.rnd = mode === 'endless' ? Math.random : mulberry32(levelIdx * 7919 + 13);

      const lv = LEVELS[levelIdx];
      s.bossX = 220;
      s.bs =
        mode !== 'endless' && lv.boss
          ? {
              t: 0,
              cd: 95,
              y: 112,
              hp: lv.hp,
              max: lv.hp,
              exposed: false,
              beam: null,
              beam2: null,
              fx: 0,
              fx2: -999,
              firing: 0,
              charge: 0,
              tx: 0,
              txList: [],
              tgT: 0,
              pull: 0,
              repulse: 0,
              hurtFlash: 0,
              stagger: 0,
              atkIdx: 0,
              enrageNotified: false,
              movePhase: 0,
              moveSpeed: 1,
              moveTargetSpeed: 1,
              moveTimer: 60,
            }
          : null;

      if (mode === 'daily' && s.dailyMission) {
        showBanner(`تحدي اليوم: ${s.dailyMission.title}`, 180);
      } else if (mode === 'endless') {
        showBanner('الوضع اللانهائي — الموجة 1', 160);
      } else if (lv.boss) {
        showBanner(`زعيم: ${lv.name}`, 200);
      } else if (lv.mod) {
        showBanner(`مرحلة: ${MOD_LABELS[lv.mod]}`, 150);
      }

      audio.beep(500, 0.1);
      audio.setMusicState(true, levelIdx, Boolean(s.bs));
      if (levelIdx === 0 && mode === 'campaign') {
        showTip('start', 'حرّك السلة واسحب سريعًا للاندفاع · Q للمدفع · E للنبضة');
      }
      if (s.bs) {
        showTip('boss', 'التقط النجوم ونواة الضعف، أو استخدم مدفع النجوم (Q) لضرب الزعيم');
      }
      pushHud(true);
    };

    const devClearHazards = () => {
      const s = simRef.current;
      s.items.forEach((it) => {
        if (DANGER.has(it.t) && !it.gone) {
          it.gone = true;
          releaseItemMesh(it);
          spawnParticles(it.x, it.y, 'nuke');
        }
      });
      if (s.bs) {
        s.bs.beam = null;
        s.bs.beam2 = null;
        s.bs.charge = 0;
        s.bs.pull = 0;
        s.bs.repulse = 0;
      }
      pushHud(true);
    };

    const devInstantWin = () => {
      const s = simRef.current;
      if (s.ended) return;
      const lv = LEVELS[s.L];
      if (s.bs) {
        s.bs.hp = 0;
        audio.bossDefeatSound();
        spawnParticles(s.bossX, s.bs.y, 'rainbow', { count: 44 });
      } else {
        s.score = Math.max(s.score, lv.goal);
      }
      s.ended = true;
      audio.setMusicState(false, s.L);
      callbacksRef.current.onWin({
        levelIndex: s.L,
        mode: s.mode,
        score: s.score,
        lives: s.lives,
        runDmg: s.runDmg,
        runCoins: s.runCoins,
        dailyMission: s.dailyMission ? { ...s.dailyMission } : null,
      });
      pushHud(true);
    };

    useImperativeHandle(ref, () => ({
      startLevel,
      triggerDash,
      triggerCannon,
      triggerPulse,
      setTouchMoveDir,
      getSpriteAtlas: () => atlasRef.current,
      devInstantWin,
      devClearHazards,
    }));

    useEffect(() => {
      const stageEl = stageRef.current;
      const mountEl = webglMountRef.current;
      const hudCv = hudCanvasRef.current;
      if (!stageEl || !mountEl || !hudCv) return;
      const ctx = hudCv.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      hudCv.width = CANVAS_W * dpr;
      hudCv.height = CANVAS_H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!atlasRef.current) {
        atlasRef.current = createSpriteAtlas(dpr);
      }

      /* ---------- Three.js Renderer, Software-WebGL Guard & Studio Environment ---------- */
      const isSoftwareGl = (() => {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      })();

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(CANVAS_W, CANVAS_H, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      mountEl.appendChild(renderer.domElement);

      const tracker = createDisposableTracker();
      const scene = new THREE.Scene();
      const initialTheme = getThemeColors(progressRef.current.theme);
      scene.background = new THREE.Color(initialTheme.bgHex);
      scene.fog = new THREE.FogExp2(initialTheme.bgHex, 0.017);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(45, CANVAS_W / CANVAS_H, 0.5, 160);
      camera.position.set(0, 8.2, 27.6);
      camera.lookAt(0, 7.2, 0);

      /* ---------- Warm / Cool 3-Point Lighting Rig ---------- */
      const hemiLight = new THREE.HemisphereLight(0x8bb8ff, 0x130a29, 1.1);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.35);
      keyLight.position.set(8, 22, 16);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 55;
      keyLight.shadow.camera.left = -12;
      keyLight.shadow.camera.right = 12;
      keyLight.shadow.camera.top = 18;
      keyLight.shadow.camera.bottom = -6;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.PointLight(initialTheme.accent, 2.2, 36);
      rimLight.position.set(-7, 11, -10);
      scene.add(rimLight);

      /* ---------- Distant 3D Ringed Exoplanet in Deep Space ---------- */
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const planetGroup = new THREE.Group();
      planetGroup.position.set(6.8, 15.2, -25);
      let activePlanetTex = createPlanetTexture(tracker, initialTheme.hue, initialTheme.accent, maxAniso);
      const planetGeo = new THREE.SphereGeometry(3.8, 28, 28);
      tracker.geometries.push(planetGeo);
      const planetMat = new THREE.MeshStandardMaterial({
        map: activePlanetTex,
        roughness: 0.72,
        metalness: 0.1,
      });
      tracker.materials.push(planetMat);
      const planetSphere = new THREE.Mesh(planetGeo, planetMat);
      planetGroup.add(planetSphere);

      const planetRingGeo = new THREE.RingGeometry(4.8, 7.6, 48);
      tracker.geometries.push(planetRingGeo);
      const planetRingMat = new THREE.MeshStandardMaterial({
        color: initialTheme.accent,
        emissive: initialTheme.accent,
        emissiveIntensity: 0.35,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
        roughness: 0.4,
      });
      tracker.materials.push(planetRingMat);
      const planetRing = new THREE.Mesh(planetRingGeo, planetRingMat);
      planetRing.rotation.x = 1.28;
      planetRing.rotation.y = 0.28;
      planetGroup.add(planetRing);
      scene.add(planetGroup);

      let appliedThemeId = progressRef.current.theme;
      const syncThemeEnvironment = (themeId: string) => {
        if (themeId === appliedThemeId) return;
        appliedThemeId = themeId;
        const th = getThemeColors(themeId);
        (scene.background as THREE.Color).setHex(th.bgHex);
        (scene.fog as THREE.FogExp2).color.setHex(th.bgHex);
        rimLight.color.set(th.accent);
        planetRingMat.color.set(th.accent);
        planetRingMat.emissive.set(th.accent);
        activePlanetTex = createPlanetTexture(tracker, th.hue, th.accent, maxAniso);
        planetMat.map = activePlanetTex;
        planetMat.needsUpdate = true;
      };

      /* ---------- InstancedMesh 3D Warp Starfield ---------- */
      const starFieldGeo = new THREE.OctahedronGeometry(1, 0);
      tracker.geometries.push(starFieldGeo);
      const starFieldMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      tracker.materials.push(starFieldMat);
      const starFieldMesh = new THREE.InstancedMesh(starFieldGeo, starFieldMat, STARFIELD_COUNT);
      starFieldMesh.frustumCulled = false;
      scene.add(starFieldMesh);

      /* ---------- InstancedMesh 3D Additive Spark & Volumetric Smoke Pools ---------- */
      const partGeo = new THREE.OctahedronGeometry(0.15, 0);
      tracker.geometries.push(partGeo);
      const partMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      tracker.materials.push(partMat);
      const partInstanced = new THREE.InstancedMesh(partGeo, partMat, MAX_PARTICLES);
      partInstanced.frustumCulled = false;
      partInstanced.count = 0;
      scene.add(partInstanced);

      const smokeGeo = new THREE.IcosahedronGeometry(0.24, 1);
      tracker.geometries.push(smokeGeo);
      const smokeMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      });
      tracker.materials.push(smokeMat);
      const smokeInstanced = new THREE.InstancedMesh(smokeGeo, smokeMat, MAX_SMOKE);
      smokeInstanced.frustumCulled = false;
      smokeInstanced.count = 0;
      scene.add(smokeInstanced);

      /* ---------- Pooled 3D ShockRings, Homing Shots, Trails & Cannon Laser ---------- */
      const ringGeo = new THREE.TorusGeometry(1, 0.04, 8, 32);
      tracker.geometries.push(ringGeo);
      const ringMeshes: THREE.Mesh[] = [];
      for (let i = 0; i < MAX_RINGS; i++) {
        const rm = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.7,
          depthWrite: false,
        });
        tracker.materials.push(rm);
        const mesh = new THREE.Mesh(ringGeo, rm);
        mesh.visible = false;
        scene.add(mesh);
        ringMeshes.push(mesh);
      }

      const shotGeo = new THREE.OctahedronGeometry(0.28, 0);
      tracker.geometries.push(shotGeo);
      const shotMeshes: THREE.Mesh[] = [];
      for (let i = 0; i < MAX_SHOTS; i++) {
        const sm = new THREE.MeshStandardMaterial({
          color: 0xffd34d,
          emissive: 0xffd34d,
          emissiveIntensity: 1.8,
          roughness: 0.2,
        });
        tracker.materials.push(sm);
        const mesh = new THREE.Mesh(shotGeo, sm);
        mesh.visible = false;
        scene.add(mesh);
        shotMeshes.push(mesh);
      }

      const trailGeo = new THREE.TorusGeometry(1.15, 0.08, 8, 20, Math.PI);
      tracker.geometries.push(trailGeo);
      const trailMeshes: THREE.Mesh[] = [];
      for (let i = 0; i < MAX_TRAILS; i++) {
        const tm = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.35,
          depthWrite: false,
        });
        tracker.materials.push(tm);
        const mesh = new THREE.Mesh(trailGeo, tm);
        mesh.rotation.z = Math.PI;
        mesh.visible = false;
        scene.add(mesh);
        trailMeshes.push(mesh);
      }

      // Star Cannon 3D Volumetric Laser Cylinder
      const cannonCoreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const cannonAuraMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      });
      tracker.materials.push(cannonCoreMat, cannonAuraMat);
      const cannonCoreGeo = new THREE.CylinderGeometry(0.25, 0.25, 19, 14);
      const cannonAuraGeo = new THREE.CylinderGeometry(0.72, 0.72, 19, 14);
      tracker.geometries.push(cannonCoreGeo, cannonAuraGeo);
      const cannonGroup = new THREE.Group();
      const cannonCore = new THREE.Mesh(cannonCoreGeo, cannonCoreMat);
      const cannonAura = new THREE.Mesh(cannonAuraGeo, cannonAuraMat);
      cannonGroup.add(cannonAura, cannonCore);
      cannonGroup.position.set(0, 9.2, 0);
      cannonGroup.visible = false;
      scene.add(cannonGroup);

      /* ---------- Composite Hero Basket, 6 Bosses & Pooled Items ---------- */
      const shadowTex = createContactShadowTexture(tracker);
      const basketRig = buildBasketRig(tracker, shadowTex, isSoftwareGl);
      scene.add(basketRig.group);

      const bossRig: BossRig = buildBossRig(tracker, isSoftwareGl);
      bossRig.group.visible = false;
      scene.add(bossRig.group);

      const itemsGroup = new THREE.Group();
      scene.add(itemsGroup);
      const itemPool = new ThreeItemPool(tracker, isSoftwareGl);
      itemPoolRef.current = itemPool;

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      /* ---------- Gameplay Helpers ---------- */
      const mkItem = (type: ItemType, x: number, y: number, vx = 0): FallingItem => {
        const entry = itemPool.acquire(type);
        if (entry.group.parent !== itemsGroup) {
          itemsGroup.add(entry.group);
        }
        entry.group.position.set(toWorldX(x), toWorldY(y), 0);
        return {
          x,
          y,
          t: type,
          a: Math.random() * 6.28,
          vx: type === 'meteor' && !vx ? (Math.random() - 0.5) * 1.6 : vx,
          home: false,
          gone: false,
          mesh: entry,
        };
      };

      const hurt = (x: number) => {
        const s = simRef.current;
        if (s.inv > 0 || s.ended) return;
        if (devRef.current.godMode) {
          spawnParticles(x, PLAYER_Y - 10, 'shield');
          return;
        }
        if (s.shield > 0) {
          s.shield = 0;
          s.inv = 35;
          addFloat(x, PLAYER_Y - 25, 'الدرع صدّ الضربة', '#7fd4ff');
          spawnParticles(x, PLAYER_Y - 10, 'shield');
          audio.beep(300, 0.15, 'square');
          pushHud(true);
          return;
        }
        s.lives--;
        s.inv = 45;
        s.streak = 0;
        s.mult = 1;
        s.shake = 10;
        s.flash = 1;
        s.runDmg = true;
        audio.beep(110, 0.25, 'sawtooth');
        audio.vibrate(60);
        pushHud(true);
        if (s.lives <= 0) {
          s.ended = true;
          audio.setMusicState(false, s.L);
          const lv = LEVELS[s.L];
          callbacksRef.current.onLose({
            levelIndex: s.L,
            mode: s.mode,
            score: s.score,
            bossHp: s.bs ? Math.max(0, s.bs.hp) : 0,
            bossMaxHp: s.bs ? s.bs.max : 0,
            goal: s.mode === 'endless' ? s.endlessWave * 50 : lv.goal,
          });
        }
      };

      const launchBossShot = (fromX: number, fromY: number, dmg: number, crit: boolean, color: string) => {
        const s = simRef.current;
        if (!s.bs) return;
        const dx = s.bossX - fromX;
        const dy = s.bs.y - fromY;
        const len = Math.max(1, Math.hypot(dx, dy));
        if (s.shots.length >= MAX_SHOTS) s.shots.shift();
        s.shots.push({
          x: fromX,
          y: fromY,
          z: 0.4,
          vx: (dx / len) * 11,
          vy: (dy / len) * 11,
          dmg,
          crit,
          color,
          life: 60,
        });
      };

      const handleGood = (it: FallingItem) => {
        const s = simRef.current;
        const prog = progressRef.current;
        const upg = prog.upgrades;
        const ty = it.t;

        if (ty === 'star' || ty === 'gold' || ty === 'rainbow' || ty === 'weakcore') {
          const baseV = ty === 'weakcore' ? 12 : ty === 'rainbow' ? 10 : ty === 'gold' ? 5 : 1;
          const v = baseV * s.mult * (s.dbl > 0 ? 2 : 1);
          s.score += v;
          s.streak++;
          s.mult = Math.min(5, 1 + Math.floor(s.streak / 5));

          if (s.cannonCd > 0) s.cannonCd = Math.max(0, s.cannonCd - 12);

          let coinDelta = 0;
          if (ty === 'gold') coinDelta = 1;
          if (ty === 'rainbow' || ty === 'weakcore') coinDelta = 3;
          s.runCoins += coinDelta;

          callbacksRef.current.onProgressTick({
            addTot: 1,
            addCoins: coinDelta,
            addRain: ty === 'rainbow' ? 1 : 0,
            maxCombo: s.mult,
          });

          const c = ty === 'weakcore' ? '#f43f5e' : ty === 'rainbow' ? '#7dffb0' : '#ffd34d';
          addFloat(it.x, it.y, `+${v}`, c);
          spawnParticles(it.x, it.y, ty);
          audio.catchChime(s.mult, ty !== 'star');

          if (s.dailyMission && !s.dailyMission.completed) {
            if (s.dailyMission.kind === 'coins' && coinDelta > 0) {
              s.dailyMission.current += coinDelta;
              completeDailyMissionIfReady();
            } else if (s.dailyMission.kind === 'combo') {
              s.dailyMission.current = Math.max(s.dailyMission.current, s.mult);
              completeDailyMissionIfReady();
            } else if (s.dailyMission.kind === 'specialStars' && (ty === 'gold' || ty === 'rainbow')) {
              s.dailyMission.current += 1;
              completeDailyMissionIfReady();
            }
          }

          if (s.mode === 'endless') {
            const newWave = 1 + Math.floor(s.score / 50);
            if (newWave > s.endlessWave) {
              s.endlessWave = newWave;
              s.runCoins += 2;
              callbacksRef.current.onProgressTick({ addCoins: 2 });
              showBanner(`الموجة ${newWave} · +2 عملة`, 120);
              audio.beep(740, 0.16, 'triangle');
            }
          }

          if (s.bs) {
            if (ty === 'weakcore') {
              launchBossShot(it.x, it.y, 10, true, '#f43f5e');
              s.bs.stagger = Math.max(s.bs.stagger, 210);
              addFloat(it.x, PLAYER_Y - 64, 'نواة الضعف! هجوم حرج', '#fde047');
            } else {
              const isVuln = s.bs.exposed || s.bs.stagger > 0;
              const dmg = isVuln
                ? ty === 'rainbow'
                  ? 9
                  : ty === 'gold'
                    ? 5
                    : 2
                : ty === 'rainbow'
                  ? 4
                  : ty === 'gold'
                    ? 2
                    : 1;
              launchBossShot(it.x, it.y, dmg, isVuln, c);
            }
          }
        } else if (ty === 'heart') {
          s.lives = Math.min(5, s.lives + 1);
          addFloat(it.x, it.y, '+1 حياة', '#ff7b95');
          spawnParticles(it.x, it.y, 'powerup', { color: '#ff7b95' });
          audio.beep(700, 0.12, 'sine');
        } else if (ty === 'shield') {
          s.shield = 1;
          addFloat(it.x, it.y, 'درع واقٍ', '#7fd4ff');
          spawnParticles(it.x, it.y, 'powerup', { color: '#7fd4ff' });
          audio.beep(620, 0.12, 'sine');
        } else if (ty === 'slow') {
          s.slow = 300 + upg.durationLvl * 90;
          addFloat(it.x, it.y, 'تبطئة الزمن', '#9fe8ff');
          spawnParticles(it.x, it.y, 'powerup', { color: '#9fe8ff' });
          audio.beep(420, 0.14, 'sine');
        } else if (ty === 'magnet') {
          s.magnet = 360 + upg.durationLvl * 90 + upg.magnetLvl * 90;
          addFloat(it.x, it.y, 'مغناطيس', '#ff8a8a');
          spawnParticles(it.x, it.y, 'powerup', { color: '#ff8a8a' });
          audio.beep(660, 0.12, 'sine');
        } else if (ty === 'x2') {
          s.dbl = 420 + upg.durationLvl * 90;
          addFloat(it.x, it.y, 'مضاعف ×2', '#c98bff');
          spawnParticles(it.x, it.y, 'powerup', { color: '#c98bff' });
          audio.beep(760, 0.12, 'triangle');
        } else if (ty === 'wide') {
          s.wide = 420 + upg.durationLvl * 90;
          addFloat(it.x, it.y, 'سلة عريضة', '#7dffb0');
          spawnParticles(it.x, it.y, 'powerup', { color: '#7dffb0' });
          audio.beep(580, 0.12, 'triangle');
        } else if (ty === 'nuke') {
          callbacksRef.current.onProgressTick({ addNukes: 1 });
          s.items.forEach((x) => {
            if (DANGER.has(x.t)) {
              x.gone = true;
              releaseItemMesh(x);
              spawnParticles(x.x, x.y, 'nuke');
            }
          });
          s.score += 10;
          addFloat(it.x, it.y, 'مسح الشاشة! +10', '#ff9a3c');
          s.shake = 7;
          audio.beep(180, 0.25, 'sawtooth');
        }

        if (POWERUP_INFO[ty]) {
          showTip(`pu_${ty}`, `${POWERUP_INFO[ty].label}: ${POWERUP_INFO[ty].desc}`);
        }
        pushHud(true);
      };

      const pickItem = (): ItemType => {
        const s = simRef.current;
        const set = settingsRef.current;
        const upg = progressRef.current.upgrades;
        const effLevel = s.mode === 'endless' ? Math.min(85, (s.endlessWave - 1) * 4) : s.L;
        const bad = Math.min(0.28, 0.11 + effLevel * 0.009) * DIFFICULTY.bad[set.diff];
        const r = s.rnd();
        if (r < bad) return 'bomb';
        if (r < bad + 0.055) return 'meteor';
        if (r < bad + 0.085) return 'bat';
        if ((effLevel >= 12 || s.endlessWave >= 4) && r < bad + 0.11) return 'lava';
        if (s.mode !== 'endless' && LEVELS[s.L].mod === 'gold' && s.rnd() < 0.3) return 'gold';

        const luckBoost = upg.goldLuck * 0.025;
        const p = s.rnd();
        if (p < 0.016 && s.lives < 5) return 'heart';
        if (p < 0.036) return 'shield';
        if (p < 0.056) return 'slow';
        if (p < 0.076) return 'magnet';
        if (p < 0.096) return 'x2';
        if (p < 0.116) return 'wide';
        if (p < 0.126) return 'nuke';
        if (p < 0.142 + luckBoost * 0.35) return 'rainbow';
        if (p < 0.225 + luckBoost) return 'gold';
        return 'star';
      };

      const updateBoss = (dt: number) => {
        const s = simRef.current;
        const bs = s.bs;
        if (!bs) return;
        const lv = LEVELS[s.L];
        const k = lv.bossKind;
        const enraged = bs.hp > 0 && bs.hp <= bs.max * 0.4;
        if (enraged && !bs.enrageNotified) {
          bs.enrageNotified = true;
          bs.cd = Math.max(bs.cd, 55);
          s.shake = Math.max(s.shake, 8);
          spawnParticles(s.bossX, bs.y, 'lava', { count: 28 });
          showBanner('غضب الزعيم! استعد للهجمات الأسرع!', 140);
          audio.beep(140, 0.28, 'sawtooth');
        }
        const sc = Math.max(0.74, (1 - s.L * 0.0016) * (enraged ? 0.85 : 1));

        bs.t += dt;
        if (bs.hurtFlash > 0) bs.hurtFlash = Math.max(0, bs.hurtFlash - dt);
        if (bs.stagger > 0) bs.stagger = Math.max(0, bs.stagger - dt);
        bs.exposed = bs.t % 220 > 110;

        const moveFreq = (k === 'comet' ? 0.032 : k === 'golem' ? 0.02 : 0.024) * (enraged ? 1.15 : 1);
        bs.moveTimer -= dt;
        if (bs.moveTimer <= 0) {
          const speedPool = enraged ? [0.65, 1.15, 1.85, -1.35, 2.2] : [0.55, 0.95, 1.45, -1.0, 1.8];
          bs.moveTargetSpeed = speedPool[Math.floor(Math.random() * speedPool.length)];
          bs.moveTimer = (enraged ? 48 : 65) + Math.random() * 55;
        }
        bs.moveSpeed += (bs.moveTargetSpeed - bs.moveSpeed) * Math.min(1, 0.08 * dt);
        bs.movePhase += moveFreq * bs.moveSpeed * dt;
        s.bossX = 220 + Math.sin(bs.movePhase) * (k === 'golem' ? 115 : 158);
        bs.y = 112 + Math.sin(bs.t * 0.055) * 4;
        const pw = s.wide > 0 ? 128 : 84;

        s.bossCoreCd -= dt;
        if (s.bossCoreCd <= 0) {
          s.items.push(mkItem('weakcore', clamp(s.bossX + (Math.random() - 0.5) * 90, 44, 396), bs.y + 24));
          s.bossCoreCd = 260;
        }

        if (bs.stagger > 0) return;

        const pattern = bs.atkIdx % 4;
        const pickNextPattern = () => {
          let next = Math.floor(Math.random() * 4);
          if (next === pattern) next = (next + 1 + Math.floor(Math.random() * 3)) % 4;
          bs.atkIdx = next;
        };

        if (k === 'orb') {
          bs.cd -= dt;
          if (bs.cd <= 0) {
            if (pattern === 0) {
              const fan = enraged ? [-2.1, -1.05, 0, 1.05, 2.1] : [-1.45, 0, 1.45];
              fan.forEach((v) => s.items.push(mkItem('bomb', s.bossX, bs.y + 30, v)));
              spawnParticles(s.bossX, bs.y + 24, 'bomb', { count: 10 });
              bs.cd = 120 * sc;
            } else if (pattern === 1) {
              s.items.push(mkItem('bomb', clamp(s.px - 74, 36, 404), bs.y + 24, -0.3));
              s.items.push(mkItem('bomb', clamp(s.px + 74, 36, 404), bs.y + 24, 0.3));
              const aimVx = clamp((s.px - s.bossX) * 0.01, -1.9, 1.9);
              s.items.push(mkItem('meteor', s.bossX, bs.y + 30, aimVx));
              bs.cd = 108 * sc;
            } else if (pattern === 2) {
              const hm = mkItem('meteor', s.bossX, bs.y + 30);
              hm.home = true;
              s.items.push(hm);
              s.items.push(mkItem('bomb', clamp(s.bossX - 42, 36, 404), bs.y + 28, -1.9));
              s.items.push(mkItem('bomb', clamp(s.bossX + 42, 36, 404), bs.y + 28, 1.9));
              bs.cd = 116 * sc;
            } else {
              const lanes = [68, 168, 272, 372];
              const drifts = [-0.75, -0.2, 0.2, 0.75];
              lanes.forEach((lx, i) => s.items.push(mkItem('bomb', lx, bs.y + 22, drifts[i])));
              bs.moveSpeed = (Math.random() < 0.5 ? -1 : 1) * 1.85;
              spawnParticles(s.bossX, bs.y + 24, 'bomb', { count: 14 });
              showBanner('تحذير: قصف قنابل متباعد!', 75);
              bs.cd = 132 * sc;
            }
            pickNextPattern();
          }
        } else if (k === 'comet') {
          bs.cd -= dt;
          if (bs.cd <= 0) {
            if (pattern === 0) {
              if (enraged) {
                [-46, 46].forEach((off) => {
                  const it = mkItem('meteor', clamp(s.bossX + off, 40, 400), bs.y + 30);
                  it.home = true;
                  s.items.push(it);
                });
              } else {
                const it = mkItem('meteor', s.bossX, bs.y + 30);
                it.home = true;
                s.items.push(it);
              }
              bs.cd = 104 * sc;
            } else if (pattern === 1) {
              const fan = enraged ? [-2.3, -0.75, 0.75, 2.3] : [-2.1, 0.15, 2.1];
              fan.forEach((vx) => s.items.push(mkItem('meteor', s.bossX, bs.y + 28, vx)));
              spawnParticles(s.bossX, bs.y + 20, 'meteor', { count: 12 });
              showBanner('تحذير: وابل شهب متباعد!', 75);
              bs.cd = 114 * sc;
            } else if (pattern === 2) {
              s.items.push(mkItem('meteor', 56, bs.y + 22, 1.55));
              s.items.push(mkItem('meteor', 384, bs.y + 22, -1.55));
              s.items.push(mkItem('bomb', clamp(s.px, 40, 400), bs.y + 28, 0));
              bs.cd = 116 * sc;
            } else {
              [-2.0, -0.65, 0.65, 2.0].forEach((vx) =>
                s.items.push(mkItem('meteor', s.bossX, bs.y + 28, vx))
              );
              bs.moveSpeed = (bs.moveSpeed >= 0 ? 1 : -1) * 2.0;
              spawnParticles(s.bossX, bs.y + 20, 'meteor', { count: 16 });
              showBanner('تحذير: عاصفة شهب سريعة!', 75);
              bs.cd = 122 * sc;
            }
            pickNextPattern();
          }
        } else if (k === 'void') {
          bs.cd -= dt;
          if (bs.cd <= 0) {
            if (pattern === 0) {
              const sides = enraged ? [-1.3, 0, 1.3] : [-1, 1];
              sides.forEach((side) =>
                s.items.push(mkItem('bat', clamp(s.bossX + side * 28, 36, 404), bs.y + 20, side * 1.2))
              );
              bs.cd = 126 * sc;
            } else if (pattern === 1) {
              s.items.push(mkItem('bat', 42, bs.y + 20, 1.35));
              s.items.push(mkItem('bat', 398, bs.y + 20, -1.35));
              s.items.push(mkItem('bomb', clamp(s.px, 40, 400), bs.y + 26, 0));
              spawnParticles(42, bs.y + 20, 'bat', { count: 8 });
              spawnParticles(398, bs.y + 20, 'bat', { count: 8 });
              showBanner('تحذير: كمين خفافيش من الأطراف!', 75);
              bs.cd = 118 * sc;
            } else if (pattern === 2) {
              [-1, 1].forEach((side) => {
                s.items.push(mkItem('bat', clamp(s.bossX + side * 34, 36, 404), bs.y + 20, side * 0.95));
                s.items.push(mkItem('bomb', s.bossX, bs.y + 28, side * 1.5));
              });
              spawnParticles(s.bossX, bs.y + 20, 'bat', { count: 12 });
              bs.cd = 130 * sc;
            } else {
              const curtainX = [64, 166, 274, 376];
              const curtainVx = [-0.95, -0.3, 0.3, 0.95];
              curtainX.forEach((cx, i) =>
                s.items.push(mkItem(i % 2 === 0 ? 'bat' : 'bomb', cx, bs.y + 22, curtainVx[i]))
              );
              bs.moveSpeed = -bs.moveSpeed * 1.4;
              spawnParticles(s.bossX, bs.y + 20, 'bat', { count: 14 });
              showBanner('تحذير: هجوم ظلام شامل!', 75);
              bs.cd = 138 * sc;
            }
            pickNextPattern();
          }
        } else if (k === 'golem') {
          if (bs.firing > 0) {
            bs.firing -= dt;
            if (bs.firing <= 0) bs.fx2 = -999;
          }
          if (bs.beam || bs.beam2) {
            if (bs.beam) {
              bs.beam.w -= dt;
              if (bs.beam.w <= 0) {
                bs.fx = bs.beam.x;
                bs.firing = 16;
                if (Math.abs(s.px - bs.fx) < pw / 2 + 12) hurt(bs.fx);
                spawnParticles(bs.fx, PLAYER_Y - 12, 'cannon', { count: 10, color: '#ff2d55' });
                if (enraged && pattern === 0) {
                  s.items.push(mkItem('bomb', s.bossX, bs.y + 28, -1.55));
                  s.items.push(mkItem('bomb', s.bossX, bs.y + 28, 1.55));
                }
                bs.beam = null;
              }
            }
            if (bs.beam2) {
              bs.beam2.w -= dt;
              if (bs.beam2.w <= 0) {
                bs.fx2 = bs.beam2.x;
                bs.firing = 16;
                if (Math.abs(s.px - bs.fx2) < pw / 2 + 12) hurt(bs.fx2);
                spawnParticles(bs.fx2, PLAYER_Y - 12, 'cannon', { count: 10, color: '#ff2d55' });
                bs.beam2 = null;
              }
            }
          } else {
            bs.cd -= dt;
            if (bs.cd <= 0) {
              if (pattern === 0) {
                bs.beam = { x: s.px, w: enraged ? 52 : 60 };
                bs.beam2 = null;
                bs.cd = 185 * sc;
              } else if (pattern === 1) {
                const centerAim = clamp(s.px, 112, 328);
                bs.beam = { x: centerAim - 68, w: enraged ? 56 : 64 };
                bs.beam2 = { x: centerAim + 68, w: enraged ? 56 : 64 };
                showBanner('تحذير: أشعة ليزر مزدوجة!', 75);
                bs.cd = 195 * sc;
              } else if (pattern === 2) {
                bs.beam = { x: s.px, w: 58 };
                bs.beam2 = null;
                s.items.push(mkItem('bomb', s.bossX, bs.y + 28, -1.5));
                s.items.push(mkItem('bomb', s.bossX, bs.y + 28, 1.5));
                bs.cd = 182 * sc;
              } else {
                bs.beam = { x: s.px, w: enraged ? 56 : 64 };
                bs.beam2 = null;
                [-2.05, -0.65, 0.65, 2.05].forEach((vx) =>
                  s.items.push(mkItem('bomb', s.bossX, bs.y + 28, vx))
                );
                showBanner('تحذير: ليزر وقنابل متباعدة!', 75);
                bs.cd = 195 * sc;
              }
              pickNextPattern();
            }
          }
        } else if (k === 'volcano') {
          bs.cd -= dt;
          if (bs.cd <= 0 && bs.charge <= 0) {
            if (pattern === 1) {
              const baseTargets = enraged ? [60, 165, 275, 380] : [75, 220, 365];
              bs.txList = baseTargets.map((t) => clamp(t + (Math.random() - 0.5) * 26, 38, 402));
              bs.tx = bs.txList[0];
              bs.charge = 50;
              showBanner('تحذير: ثوران بركاني واسع!', 75);
              bs.cd = 148 * sc;
            } else if (pattern === 3) {
              [-2.15, -0.75, 0.75, 2.15].forEach((vx, idx) =>
                s.items.push(mkItem(idx % 2 === 0 ? 'lava' : 'bomb', s.bossX, 128, vx))
              );
              bs.moveSpeed = (Math.random() < 0.5 ? -1 : 1) * 1.85;
              spawnParticles(s.bossX, 128, 'lava', { count: 16 });
              showBanner('تحذير: صخور حمم متباعدة!', 75);
              bs.cd = 132 * sc;
            } else {
              bs.tx = s.px;
              bs.txList = [s.px];
              bs.charge = enraged ? 42 : 48;
              if (pattern === 2) {
                s.items.push(mkItem('bomb', s.bossX, bs.y + 26, -1.65));
                s.items.push(mkItem('bomb', s.bossX, bs.y + 26, 1.65));
              }
              bs.cd = 138 * sc;
            }
            pickNextPattern();
          }
          if (bs.charge > 0) {
            bs.charge -= dt;
            if (bs.charge <= 0) {
              const spd = lv.speed * 1.08 * (s.slow > 0 ? 0.5 : 1) * DIFFICULTY.speed[settingsRef.current.diff];
              const frames = (PLAYER_Y - 130) / spd;
              const targets = bs.txList.length > 0 ? bs.txList : [bs.tx];
              targets.forEach((txPos) => {
                const it = mkItem('lava', s.bossX, 130);
                it.vx = (txPos - s.bossX) / frames;
                s.items.push(it);
              });
              if (enraged && targets.length === 1) {
                const hm = mkItem('meteor', s.bossX, 130);
                hm.home = true;
                s.items.push(hm);
              }
              spawnParticles(s.bossX, 128, 'lava', { count: 14 });
              bs.tgT = frames;
            }
          }
          if (bs.tgT > 0) bs.tgT -= dt;
        } else if (k === 'hole') {
          if (bs.pull > 0) {
            const prevPull = bs.pull;
            bs.pull -= dt;
            s.px += (s.bossX - s.px) * (enraged ? 0.029 : 0.024) * dt;
            if (prevPull > 90 && bs.pull <= 90) {
              s.items.push(mkItem('bomb', 56, bs.y + 24, 0.45));
              s.items.push(mkItem('bomb', 384, bs.y + 24, -0.45));
            }
            if (enraged && prevPull > 45 && bs.pull <= 45) {
              const hm = mkItem('meteor', s.bossX, bs.y + 28);
              hm.home = true;
              s.items.push(hm);
            }
          } else if (bs.repulse > 0) {
            const prevRep = bs.repulse;
            bs.repulse -= dt;
            const pushDir = s.px >= s.bossX ? 1 : -1;
            s.px += pushDir * (enraged ? 1.9 : 1.45) * dt;
            if (prevRep > 55 && bs.repulse <= 55) {
              s.items.push(mkItem('meteor', 72, bs.y + 24, 0.55));
              s.items.push(mkItem('meteor', 368, bs.y + 24, -0.55));
            }
          } else {
            bs.cd -= dt;
            if (bs.cd <= 0) {
              if (pattern === 0) {
                bs.pull = 140;
                bs.cd = 250 * sc;
              } else if (pattern === 1) {
                bs.repulse = 88;
                s.shake = Math.max(s.shake, 4.5);
                spawnParticles(s.bossX, bs.y, 'pulse', { count: 16 });
                showBanner('تحذير: موجة طرد فراغية!', 75);
                bs.cd = 235 * sc;
              } else if (pattern === 2) {
                bs.pull = 105;
                [-1.6, 0, 1.6].forEach((vx) => s.items.push(mkItem('bomb', s.bossX, bs.y + 28, vx)));
                bs.cd = 240 * sc;
              } else {
                [-2.2, -1.1, 0, 1.1, 2.2].forEach((vx, idx) =>
                  s.items.push(mkItem(idx % 2 === 1 ? 'meteor' : 'bomb', s.bossX, bs.y + 28, vx))
                );
                bs.moveSpeed = -bs.moveSpeed * 1.5;
                spawnParticles(s.bossX, bs.y + 20, 'pulse', { count: 14 });
                showBanner('تحذير: انفجار ثقبي متباعد!', 75);
                bs.cd = 205 * sc;
              }
              pickNextPattern();
            }
          }
        }
      };

      const updateSim = (dt: number) => {
        const s = simRef.current;
        const lv = LEVELS[s.L];
        const set = settingsRef.current;
        const upg = progressRef.current.upgrades;
        const pw = s.wide > 0 ? 128 : 84;

        s.t += dt;
        s.elapsedFrames += dt;
        if (s.dailyMission && !s.dailyMission.completed && s.dailyMission.kind === 'survive') {
          s.dailyMission.current = Math.min(s.dailyMission.target, Math.floor(s.elapsedFrames / 60));
          completeDailyMissionIfReady();
        }
        if (s.bannerT > 0) s.bannerT -= dt;
        if (s.smartHintT > 0) s.smartHintT -= dt;

        // Contextual Smart Onboarding Hints for early stages (1-4)
        if (s.mode === 'campaign' && s.L <= 3) {
          if (s.L === 3 && s.bs && s.elapsedFrames > 90) {
            triggerSmartHint(
              'hint_boss1',
              'التقط النجوم لضرب الزعيم، واضغط Q لإطلاق مدفع النجوم!',
              'boss',
              220
            );
          } else if (s.L <= 2) {
            let sawStar = false;
            let sawDanger = false;
            let sawPower = false;
            for (let i = 0; i < s.items.length; i++) {
              const it = s.items[i];
              if (it.gone || it.y < 85 || it.y > 350) continue;
              if (DANGER.has(it.t)) sawDanger = true;
              else if (it.t === 'star' || it.t === 'gold' || it.t === 'rainbow') sawStar = true;
              else if (it.t !== 'weakcore') sawPower = true;
            }
            if (s.L === 0 && sawStar) {
              triggerSmartHint(
                'hint_star',
                'حرّك السلة لالتقاط النجوم المتساقطة وبناء الكومبو ★',
                'star',
                200
              );
            } else if (sawDanger) {
              triggerSmartHint(
                'hint_danger',
                'تجنّب القنابل والنيازك بالابتعاد جانبًا أو بالاندفاع (Shift)!',
                'danger',
                210
              );
            } else if (sawPower) {
              triggerSmartHint(
                'hint_power',
                'التقط القدرات المضيئة للحصول على درع أو مغناطيس أو ×2!',
                'power',
                190
              );
            } else if (s.missedStars >= 2) {
              triggerSmartHint(
                'hint_miss',
                'تلميح ذكي: اسحب بإصبعك بسرعة أو استخدم A / D للحركة الأسرع!',
                'star',
                190
              );
            }
          }
        }
        if (s.dashCd > 0) s.dashCd = Math.max(0, s.dashCd - dt);
        if (s.cannonCd > 0) s.cannonCd = Math.max(0, s.cannonCd - dt);
        if (s.pulseCd > 0) s.pulseCd = Math.max(0, s.pulseCd - dt);
        if (s.cannonBeam) {
          s.cannonBeam.t -= dt;
          if (s.cannonBeam.t <= 0) s.cannonBeam = null;
        }

        if (s.dashT > 0) {
          s.dashT = Math.max(0, s.dashT - dt);
          s.px += s.dashDir * 20 * dt;
          if (s.trails.length >= MAX_TRAILS) s.trails.shift();
          s.trails.push({ x: s.px, l: 1 });
        } else {
          if (s.keys['ArrowLeft'] || s.keys['a'] || s.touchDir < 0) {
            s.px -= 9 * dt;
            s.dir = -1;
          }
          if (s.keys['ArrowRight'] || s.keys['d'] || s.touchDir > 0) {
            s.px += 9 * dt;
            s.dir = 1;
          }
        }

        s.px = clamp(s.px, 42, 398);
        const dx = s.px - s.prevPx;
        if (Math.abs(dx) > 0.4) s.dir = dx > 0 ? 1 : -1;
        s.vel += (dx - s.vel) * 0.2;
        s.prevPx = s.px;

        if ((s.mult >= 3 || Math.abs(dx) > 3.5) && Math.floor(s.t) % 2 === 0) {
          if (s.trails.length >= MAX_TRAILS) s.trails.shift();
          s.trails.push({ x: s.px, l: s.dashT > 0 ? 1 : 0.65 });
        }
        s.trails.forEach((tr) => (tr.l -= 0.08 * dt));
        s.trails = s.trails.filter((tr) => tr.l > 0);

        if (s.shootStar) {
          s.shootStar.x += s.shootStar.vx * dt;
          s.shootStar.y += s.shootStar.vy * dt;
          s.shootStar.l -= 0.025 * dt;
          if (s.shootStar.l <= 0) s.shootStar = null;
        } else {
          s.shootTimer -= dt;
          if (s.shootTimer <= 0) {
            s.shootStar = {
              x: 40 + Math.random() * 340,
              y: 20 + Math.random() * 140,
              vx: (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 4),
              vy: 3 + Math.random() * 2.5,
              l: 1,
            };
            s.shootTimer = 180 + Math.random() * 240;
          }
        }

        if (s.inv > 0) s.inv -= dt;
        if (s.slow > 0) s.slow -= dt;
        if (s.magnet > 0) s.magnet -= dt;
        if (s.dbl > 0) s.dbl -= dt;
        if (s.wide > 0) s.wide -= dt;
        if (s.shake > 0) {
          s.shake *= 0.88;
          if (s.shake < 0.3) s.shake = 0;
        }
        if (s.flash > 0) s.flash = Math.max(0, s.flash - 0.04 * dt);

        // Homing 3D shots into Boss
        s.shots = s.shots.filter((sh) => {
          sh.life -= dt;
          if (!s.bs || sh.life <= 0) return false;
          const tx = s.bossX;
          const ty = s.bs.y;
          const ddx = tx - sh.x;
          const ddy = ty - sh.y;
          const dist = Math.hypot(ddx, ddy);
          if (dist < 24) {
            damageBoss(sh.dmg, sh.crit);
            return false;
          }
          sh.vx = sh.vx * 0.72 + (ddx / dist) * 12 * 0.28;
          sh.vy = sh.vy * 0.72 + (ddy / dist) * 12 * 0.28;
          sh.x += sh.vx * dt;
          sh.y += sh.vy * dt;
          sh.z = Math.sin((1 - sh.life / 60) * Math.PI) * 1.4 - 0.4;
          return true;
        });

        s.items = s.items.filter((it) => {
          if (it.gone) {
            releaseItemMesh(it);
            return false;
          }
          return true;
        });
        if (s.bs) updateBoss(dt);

        const baseGap =
          s.mode === 'endless' ? Math.max(18, 44 - (s.endlessWave - 1) * 1.3) : lv.gap;
        const baseSpeed =
          s.mode === 'endless'
            ? Math.min(5.6, 2.4 + (s.endlessWave - 1) * 0.18)
            : lv.speed;

        s.spawn -= dt;
        if (s.spawn <= 0) {
          const firstX = 25 + s.rnd() * 390;
          s.items.push(mkItem(pickItem(), firstX, -20));
          const doubleChance =
            clamp(
              (s.L >= 12 ? (s.L - 10) * 0.004 : 0) +
                (s.mode === 'endless' && s.endlessWave >= 3 ? s.endlessWave * 0.025 : 0) +
                (lv.mod === 'dense' ? 0.16 : 0),
              0,
              0.28
            ) *
            DIFFICULTY.bad[set.diff] *
            0.55;
          if (doubleChance > 0 && s.rnd() < doubleChance) {
            const secondX = clamp(
              firstX + (firstX > 220 ? -1 : 1) * (95 + s.rnd() * 130),
              28,
              412
            );
            s.items.push(mkItem(s.rnd() < 0.78 ? pickItem() : 'bomb', secondX, -34));
          }
          s.spawn = baseGap * (s.slow > 0 ? 1.45 : 1) * (0.85 + s.rnd() * 0.3);
        }

        const speed = baseSpeed * (s.slow > 0 ? 0.5 : 1) * DIFFICULTY.speed[set.diff];
        const magPull = 0.06 + upg.magnetLvl * 0.015;

        s.items = s.items.filter((it) => {
          if (it.gone) {
            releaseItemMesh(it);
            return false;
          }
          it.y += speed * dt * (it.t === 'meteor' ? 1.28 : it.t === 'lava' ? 1.1 : 1);
          if (it.home) {
            it.vx = clamp(it.vx + (s.px - it.x) * 0.0038 * dt, -2.4, 2.4);
          }
          it.x += it.vx * dt;
          it.a += dt;
          if (it.t === 'bat') it.x += Math.sin(it.a * 0.085) * 1.6;
          if (s.mode !== 'endless' && lv.mod === 'wind') {
            it.x += Math.sin(it.y * 0.032 + s.t * 0.02) * 0.75 * dt;
          }
          if ((s.magnet > 0 || devRef.current.autoMagnet) && !DANGER.has(it.t)) {
            it.x += (s.px - it.x) * (devRef.current.autoMagnet ? Math.max(0.11, magPull) : magPull) * dt;
          }

          if (it.y > PLAYER_Y - 18 && it.y < PLAYER_Y + 15 && Math.abs(it.x - s.px) < pw / 2 + 12) {
            if (DANGER.has(it.t)) {
              hurt(it.x);
              const dangerKind: ParticleKind =
                it.t === 'meteor' ? 'meteor' : it.t === 'bat' ? 'bat' : it.t === 'lava' ? 'lava' : 'bomb';
              spawnParticles(it.x, it.y, dangerKind);
            } else {
              handleGood(it);
            }
            releaseItemMesh(it);
            return false;
          }

          if (it.y > CANVAS_H + 20) {
            if (!DANGER.has(it.t) && (it.t === 'star' || it.t === 'gold' || it.t === 'rainbow')) {
              s.streak = 0;
              s.mult = 1;
              s.missedStars++;
            }
            releaseItemMesh(it);
            return false;
          }
          return true;
        });

        if (s.ended || screenRef.current !== 'play') return;

        if (s.mode !== 'endless') {
          const won = s.bs ? s.bs.hp <= 0 : s.score >= lv.goal;
          if (won) {
            s.ended = true;
            audio.setMusicState(false, s.L);
            callbacksRef.current.onWin({
              levelIndex: s.L,
              mode: s.mode,
              score: s.score,
              lives: s.lives,
              runDmg: s.runDmg,
              runCoins: s.runCoins,
              dailyMission: s.dailyMission ? { ...s.dailyMission } : null,
            });
            return;
          }
        }

        pushHud(false);
      };

      /* ---------- Sync 3D Scene + Render 2D Overlay HUD ---------- */
      const renderSceneAndHud = (dt: number) => {
        const s = simRef.current;
        const prog = progressRef.current;
        const lv = LEVELS[s.L];
        const dtSec = dt / 60;

        syncThemeEnvironment(prog.theme);
        basketRig.updateSkin(prog.skin);

        // Idle subtle time advance when in menus/pause
        if (screenRef.current !== 'play' && screenRef.current !== 'pause') {
          s.t += dt * 0.45;
        }

        // Rotate distant exoplanet
        planetSphere.rotation.y += 0.002 * dt;
        planetRing.rotation.z += 0.0012 * dt;

        // Dynamic Rim Light color for Enraged Boss
        const bossEnraged = Boolean(s.bs && s.bs.hp > 0 && s.bs.hp <= s.bs.max * 0.4);
        if (bossEnraged) {
          rimLight.color.setHex(0xff3d5a);
          rimLight.intensity = 3.0;
        } else {
          rimLight.color.set(getThemeColors(prog.theme).accent);
          rimLight.intensity = 2.2;
        }

        // Smooth camera tracking + shake
        const targetCamX = toWorldX(s.px) * 0.16;
        const targetCamZ = s.dashT > 0 ? 26.6 : 27.6;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 6, dtSec);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 5, dtSec);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, 8.2, 6, dtSec);
        if (s.shake > 0) {
          camera.position.x += (Math.random() - 0.5) * s.shake * 0.08;
          camera.position.y += (Math.random() - 0.5) * s.shake * 0.08;
        }
        camera.lookAt(camera.position.x * 0.35, 7.2, 0);

        // Update InstancedMesh 3D Warp Starfield (zero GC)
        const warpMult =
          screenRef.current === 'play' ? (s.slow > 0 ? 0.45 : 1.2) : 0.3;
        starFieldMat.color.setHex(0xffffff);
        for (let i = 0; i < STARFIELD_COUNT; i++) {
          const st = s.stars3d[i];
          st.z += st.speed * warpMult * dt;
          if (st.z > 12) {
            st.z = -48;
            st.x = (Math.random() - 0.5) * 44;
            st.y = (Math.random() - 0.5) * 34 + 6;
          }
          _vec3.set(st.x, st.y, st.z);
          _quat.identity();
          _scaleVec.set(st.size, st.size, st.size * 2.2);
          _mat4.compose(_vec3, _quat, _scaleVec);
          starFieldMesh.setMatrixAt(i, _mat4);
        }
        starFieldMesh.instanceMatrix.needsUpdate = true;

        // Update Basket Rig
        basketRig.update({
          worldX: toWorldX(s.px),
          vel: s.vel,
          t: s.t,
          dt,
          wide: s.wide > 0,
          shield: s.shield > 0,
          magnet: s.magnet > 0,
          dbl: s.dbl > 0,
          inv: s.inv,
          dashActive: s.dashT > 0,
        });

        // Update Boss Rig (reuse txWorldList to avoid per-frame array allocations)
        if (s.bs) {
          bossRig.group.visible = true;
          bossRig.setKind(lv.bossKind);
          const txWorldList = s.bs.txList;
          let worldX0 = toWorldX(s.bs.tx);
          let worldX1 = worldX0;
          let worldX2 = worldX0;
          let worldX3 = worldX0;
          if (txWorldList.length > 0) {
            worldX0 = toWorldX(txWorldList[0]);
            if (txWorldList.length > 1) worldX1 = toWorldX(txWorldList[1]);
            if (txWorldList.length > 2) worldX2 = toWorldX(txWorldList[2]);
            if (txWorldList.length > 3) worldX3 = toWorldX(txWorldList[3]);
          }
          _bossTxScratch.length = 0;
          if (txWorldList.length === 1) _bossTxScratch.push(worldX0);
          else if (txWorldList.length === 2) _bossTxScratch.push(worldX0, worldX1);
          else if (txWorldList.length === 3) _bossTxScratch.push(worldX0, worldX1, worldX2);
          else if (txWorldList.length >= 4) _bossTxScratch.push(worldX0, worldX1, worldX2, worldX3);

          bossRig.update({
            bossX: toWorldX(s.bossX),
            bossY: toWorldY(s.bs.y),
            playerX: toWorldX(s.px),
            t: s.t,
            dt,
            exposed: s.bs.exposed,
            stagger: s.bs.stagger,
            hurtFlash: s.bs.hurtFlash,
            enraged: bossEnraged,
            beam: s.bs.beam ? { x: toWorldX(s.bs.beam.x), w: s.bs.beam.w } : null,
            beam2: s.bs.beam2 ? { x: toWorldX(s.bs.beam2.x), w: s.bs.beam2.w } : null,
            fx: toWorldX(s.bs.fx),
            fx2: s.bs.fx2 > -500 ? toWorldX(s.bs.fx2) : -999,
            firing: s.bs.firing,
            charge: s.bs.charge,
            tx: toWorldX(s.bs.tx),
            txList: _bossTxScratch,
            tgT: s.bs.tgT,
            pull: s.bs.pull,
            repulse: s.bs.repulse,
          });
        } else {
          bossRig.group.visible = false;
        }

        // Update 3D Falling Items
        for (let i = 0; i < s.items.length; i++) {
          const it = s.items[i];
          if (it.gone || !it.mesh) continue;
          it.mesh.group.position.set(toWorldX(it.x), toWorldY(it.y), 0);
          it.mesh.animate(s.t, dt);
        }

        // Update 3D Star Cannon Laser
        if (s.cannonBeam) {
          const ratio = s.cannonBeam.t / 18;
          cannonGroup.visible = true;
          cannonGroup.position.x = toWorldX(s.cannonBeam.x);
          cannonGroup.scale.set(ratio, 1, ratio);
          cannonCoreMat.opacity = ratio;
          cannonAuraMat.opacity = ratio * 0.45;
        } else {
          cannonGroup.visible = false;
        }

        // Update 3D Homing Plasma Shots
        for (let i = 0; i < MAX_SHOTS; i++) {
          const mesh = shotMeshes[i];
          if (i < s.shots.length) {
            const sh = s.shots[i];
            mesh.visible = true;
            mesh.position.set(toWorldX(sh.x), toWorldY(sh.y), sh.z);
            mesh.rotation.y += 0.2 * dt;
            mesh.rotation.x += 0.15 * dt;
            mesh.scale.setScalar(sh.crit ? 1.35 : 0.9);
            const mat = mesh.material as THREE.MeshStandardMaterial;
            mat.color.set(sh.color);
            mat.emissive.set(sh.color);
          } else {
            mesh.visible = false;
          }
        }

        // Update 3D Trail Ghosts
        const trailDef = TRAILS.find((tr) => tr.id === prog.trail) || TRAILS[0];
        for (let i = 0; i < MAX_TRAILS; i++) {
          const mesh = trailMeshes[i];
          if (i < s.trails.length) {
            const tr = s.trails[i];
            const col =
              s.dashT > 0
                ? '#7fd4ff'
                : trailDef.colors[i % trailDef.colors.length];
            mesh.visible = true;
            mesh.position.set(toWorldX(tr.x), 0.12, -0.35 - (1 - tr.l) * 0.8);
            mesh.scale.set((s.wide > 0 ? 1.4 : 1) * tr.l, tr.l, 1);
            const mat = mesh.material as THREE.MeshBasicMaterial;
            mat.color.set(col);
            mat.opacity = tr.l * 0.42;
          } else {
            mesh.visible = false;
          }
        }

        // Update 3D ShockRings
        for (let i = 0; i < MAX_RINGS; i++) {
          const mesh = ringMeshes[i];
          if (i < s.rings.length) {
            const rg = s.rings[i];
            mesh.visible = true;
            mesh.position.set(toWorldX(rg.x), toWorldY(rg.y), 0.2);
            mesh.scale.setScalar(Math.max(0.1, rg.r * 0.04));
            mesh.rotation.x = 0.45;
            const mat = mesh.material as THREE.MeshBasicMaterial;
            mat.color.set(rg.c);
            mat.opacity = rg.l * 0.72;
          } else {
            mesh.visible = false;
          }
        }

        // Update Dual InstancedMesh 3D Particle Pools (3-stop gradient + velocity-aligned sparks + smoke)
        let glowIdx = 0;
        let smokeIdx = 0;
        for (let i = 0; i < s.parts.length; i++) {
          const q = s.parts[i];
          const progress = 1 - q.l;
          const fade = Math.pow(Math.max(0.01, q.l), q.alphaPow);

          let cr: number;
          let cg: number;
          let cb: number;
          if (progress < 0.5) {
            const t2 = progress * 2;
            cr = q.r0 + (q.rM - q.r0) * t2;
            cg = q.g0 + (q.gM - q.g0) * t2;
            cb = q.b0 + (q.bM - q.b0) * t2;
          } else {
            const t2 = (progress - 0.5) * 2;
            cr = q.rM + (q.r1 - q.rM) * t2;
            cg = q.gM + (q.g1 - q.gM) * t2;
            cb = q.bM + (q.b1 - q.bM) * t2;
          }

          if (q.layer === 'smoke') {
            if (smokeIdx >= MAX_SMOKE) continue;
            const expand = 1 + progress * 1.85;
            const rad = Math.max(0.02, q.size * 0.16 * expand * Math.min(1, q.l * 2.2));
            _vec3.set(toWorldX(q.x), toWorldY(q.y), q.z * 0.04 - 0.15);
            _euler.set(q.rot, q.rot * 0.6, q.rot * 0.8);
            _quat.setFromEuler(_euler);
            _scaleVec.setScalar(rad);
            _mat4.compose(_vec3, _quat, _scaleVec);
            smokeInstanced.setMatrixAt(smokeIdx, _mat4);
            _color.setRGB(cr * fade, cg * fade, cb * fade);
            smokeInstanced.setColorAt(smokeIdx, _color);
            smokeIdx++;
          } else {
            if (glowIdx >= MAX_PARTICLES) continue;
            const lifeScale = Math.pow(Math.max(0.02, q.l), q.alphaPow * 0.55);
            const rad = Math.max(0.04, q.size * 0.22 * lifeScale);
            _vec3.set(toWorldX(q.x), toWorldY(q.y), q.z * 0.04);
            if (q.shape === 'spark') {
              _euler.set(0, 0, Math.atan2(-q.vy, q.vx));
              _scaleVec.set(rad * 2.5, rad * 0.45, rad * 0.45);
            } else if (q.shape === 'star') {
              _euler.set(q.rot, q.rot * 0.7, q.rot * 1.2);
              _scaleVec.set(rad * 1.35, rad * 1.35, rad * 1.35);
            } else {
              _euler.set(q.rot, q.rot * 0.7, q.rot * 1.2);
              _scaleVec.set(rad, rad, rad);
            }
            _quat.setFromEuler(_euler);
            _mat4.compose(_vec3, _quat, _scaleVec);
            partInstanced.setMatrixAt(glowIdx, _mat4);
            _color.setRGB(cr * fade, cg * fade, cb * fade);
            partInstanced.setColorAt(glowIdx, _color);
            glowIdx++;
          }
        }
        partInstanced.count = glowIdx;
        partInstanced.instanceMatrix.needsUpdate = true;
        if (partInstanced.instanceColor) partInstanced.instanceColor.needsUpdate = true;

        smokeInstanced.count = smokeIdx;
        smokeInstanced.instanceMatrix.needsUpdate = true;
        if (smokeInstanced.instanceColor) smokeInstanced.instanceColor.needsUpdate = true;

        // Render WebGL 3D Frame
        renderer.render(scene, camera);

        /* ---------- Lightweight Transparent 2D HUD & Floating Text Overlay ---------- */
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

        if (s.slow > 0 && screenRef.current === 'play') {
          ctx.strokeStyle = 'rgba(159, 232, 255, 0.24)';
          ctx.lineWidth = 8;
          ctx.strokeRect(4, 4, CANVAS_W - 8, CANVAS_H - 8);
        }

        if (s.flash > 0) {
          ctx.fillStyle = `rgba(255,50,80,${s.flash * 0.25})`;
          ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        }

        if (screenRef.current === 'play' || screenRef.current === 'pause') {
          ctx.fillStyle = '#ffffff24';
          ctx.beginPath();
          ctx.roundRect(55, 12, 330, 9, 5);
          ctx.fill();

          let pr = 0;
          let lbl = '';
          if (s.bs) {
            pr = clamp(s.bs.hp / s.bs.max, 0, 1);
            lbl = `صحة الزعيم ${Math.max(0, s.bs.hp)} / ${s.bs.max}`;
          } else if (s.mode === 'endless') {
            pr = clamp((s.score % 50) / 50, 0, 1);
            lbl = `الموجة ${s.endlessWave} · النقاط ${s.score}`;
          } else {
            pr = clamp(s.score / lv.goal, 0, 1);
            lbl = `${s.score} / ${lv.goal}`;
          }

          const pg = ctx.createLinearGradient(55, 0, 385, 0);
          if (s.bs) {
            pg.addColorStop(0, '#ff3d5a');
            pg.addColorStop(1, '#ff9a3c');
          } else {
            pg.addColorStop(0, '#ff7b95');
            pg.addColorStop(1, '#ffd34d');
          }
          ctx.fillStyle = pg;
          if (pr > 0) {
            ctx.beginPath();
            ctx.roundRect(55, 12, Math.max(8, 330 * pr), 9, 5);
            ctx.fill();
          }

          ctx.fillStyle = '#fff';
          ctx.font = 'bold 13px Cairo, system-ui';
          ctx.textAlign = 'center';
          ctx.fillText(lbl, 220, 40);

          for (let i = 0; i < Math.max(0, s.lives); i++) {
            ctx.save();
            ctx.translate(26 + i * 22, 60);
            ctx.fillStyle = '#ff5d8f';
            heartPath(ctx, 16);
            ctx.fill();
            ctx.restore();
          }

          if (s.mult > 1) {
            ctx.fillStyle = s.mult >= 5 ? '#7dffb0' : '#ff9a3c';
            ctx.font = 'bold 17px Cairo, system-ui';
            ctx.textAlign = 'right';
            ctx.fillText(`كومبو ×${s.mult}`, CANVAS_W - 18, 66);
          }

          const atlas = atlasRef.current;
          if (atlas) {
            const act = [
              [s.shield > 0, 'shield'],
              [s.slow > 0, 'slow'],
              [s.magnet > 0, 'magnet'],
              [s.dbl > 0, 'x2'],
              [s.wide > 0, 'wide'],
            ].filter((a) => a[0]) as [boolean, ItemType][];
            act.forEach((a, i) => {
              const x = 24 + i * 28;
              const y = 90;
              ctx.drawImage(atlas[a[1]], x - 13, y - 13, 26, 26);
            });
          }

          if (s.dailyMission) {
            const dm = s.dailyMission;
            const progRatio = clamp(dm.current / dm.target, 0, 1);
            ctx.save();
            ctx.fillStyle = 'rgba(10, 14, 34, 0.78)';
            ctx.beginPath();
            ctx.roundRect(110, 48, 220, 26, 8);
            ctx.fill();
            ctx.strokeStyle = dm.completed ? 'rgba(125, 255, 176, 0.55)' : 'rgba(255, 211, 77, 0.35)';
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.fillStyle = dm.completed ? '#7dffb0' : '#ffd34d';
            ctx.font = 'bold 11px Cairo, system-ui';
            ctx.textAlign = 'center';
            const statusStr = dm.completed
              ? `✓ ${dm.title}`
              : `مهمة: ${dm.title} (${Math.min(dm.current, dm.target)}/${dm.target})`;
            ctx.fillText(statusStr, 220, 64);

            ctx.fillStyle = 'rgba(255,255,255,0.12)';
            ctx.fillRect(122, 69, 196, 2.5);
            ctx.fillStyle = dm.completed ? '#7dffb0' : '#ffd34d';
            ctx.fillRect(122, 69, 196 * progRatio, 2.5);
            ctx.restore();
          }
        }

        ctx.textAlign = 'center';
        s.floats.forEach((f) => {
          ctx.globalAlpha = f.l;
          ctx.fillStyle = f.c;
          ctx.font = 'bold 16px Cairo, system-ui';
          ctx.fillText(f.tx, f.x, f.y);
          f.y -= 0.7;
          f.l -= 0.018;
        });
        s.floats = s.floats.filter((f) => f.l > 0);
        ctx.globalAlpha = 1;

        if (s.bannerT > 0 && screenRef.current === 'play') {
          ctx.globalAlpha = Math.min(1, s.bannerT / 30);
          ctx.fillStyle = 'rgba(8, 11, 28, 0.85)';
          ctx.beginPath();
          ctx.roundRect(30, 186, CANVAS_W - 60, 38, 10);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 211, 77, 0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = '#ffd34d';
          ctx.font = 'bold 15px Cairo, system-ui';
          ctx.textAlign = 'center';
          ctx.fillText(s.bannerTxt, 220, 210);
          ctx.globalAlpha = 1;
        }

        // Beginner Stage 1 visual item tags & smart contextual hint pill
        if (screenRef.current === 'play' && s.mode === 'campaign' && s.L <= 3) {
          if (s.L === 0 && s.elapsedFrames < 720) {
            let labeledStar = false;
            let labeledDanger = false;
            for (let i = 0; i < s.items.length; i++) {
              const it = s.items[i];
              if (it.gone || it.y < 60 || it.y > 430) continue;
              if (!labeledDanger && DANGER.has(it.t)) {
                labeledDanger = true;
                ctx.save();
                ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
                ctx.font = 'bold 11px Cairo, system-ui';
                ctx.textAlign = 'center';
                ctx.fillText('⚠ تجنّب', clamp(it.x, 42, CANVAS_W - 42), it.y - 24);
                ctx.restore();
              } else if (!labeledStar && (it.t === 'star' || it.t === 'gold')) {
                labeledStar = true;
                ctx.save();
                ctx.fillStyle = 'rgba(253, 224, 71, 0.95)';
                ctx.font = 'bold 11px Cairo, system-ui';
                ctx.textAlign = 'center';
                ctx.fillText('★ التقط', clamp(it.x, 42, CANVAS_W - 42), it.y - 24);
                ctx.restore();
              }
              if (labeledStar && labeledDanger) break;
            }
          }

          if (s.smartHintT > 0 && s.smartHintTxt) {
            const hintY = 120;
            const accent =
              s.smartHintKind === 'danger'
                ? '#fb7185'
                : s.smartHintKind === 'power'
                  ? '#7dffb0'
                  : s.smartHintKind === 'boss'
                    ? '#c084fc'
                    : '#38bdf8';
            ctx.save();
            ctx.globalAlpha = Math.min(1, s.smartHintT / 25);
            ctx.fillStyle = 'rgba(10, 15, 36, 0.9)';
            ctx.beginPath();
            ctx.roundRect(18, hintY, CANVAS_W - 36, 40, 12);
            ctx.fill();
            ctx.strokeStyle = accent;
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.fillStyle = accent;
            ctx.font = 'bold 12px Cairo, system-ui';
            ctx.textAlign = 'center';
            ctx.fillText(`💡 ${s.smartHintTxt}`, 220, hintY + 24);
            ctx.restore();
          }
        }
      };

      /* ---------- Animation Loop with Software-WebGL Pacing ---------- */
      let last = performance.now();
      let frameId = 0;
      let disposed = false;

      function afterDraw(cb: () => void) {
        if (disposed) return;
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      const tick = () => {
        if (disposed) return;
        const now = performance.now();
        const rawDt = Math.min(2, (now - last) / 16.67 || 1);
        const dt = screenRef.current === 'play' ? rawDt * devRef.current.timeScale : rawDt;
        last = now;

        if (screenRef.current === 'play') {
          updateSim(dt);
        }
        if (screenRef.current !== 'pause') {
          const s = simRef.current;
          s.parts.forEach((q) => {
            const massDrag = Math.max(0.84, q.drag - Math.max(0, 4.5 - q.size) * 0.0025);
            const dragFactor = Math.pow(massDrag, dt);
            q.vx *= dragFactor;
            q.vy *= dragFactor;
            q.vz *= dragFactor;
            if (q.turb > 0) {
              q.vx += (Math.random() - 0.5) * q.turb * dt;
              q.vz += (Math.random() - 0.5) * q.turb * dt;
            }
            q.x += q.vx * dt;
            q.y += q.vy * dt;
            q.z += q.vz * dt;
            q.vy += q.gravity * dt;
            if (q.bounce && q.y > PLAYER_Y + 10 && q.vy > 0) {
              q.vy *= -0.45;
              q.vx *= 0.82;
              q.y = PLAYER_Y + 10;
            }
            q.rot += q.vrot * dt;
            q.l -= q.decay * dt;
          });
          s.parts = s.parts.filter((q) => q.l > 0);
          s.rings.forEach((rg) => {
            rg.r += (rg.maxR - rg.r) * 0.14 * dt;
            rg.l -= 0.045 * dt;
          });
          s.rings = s.rings.filter((rg) => rg.l > 0);
        }

        renderSceneAndHud(dt);

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      if (isSoftwareGl) {
        tick();
      } else {
        frameId = requestAnimationFrame(tick);
      }

      /* ---------- Input Listeners ---------- */
      const movePointer = (clientX: number) => {
        if (screenRef.current !== 'play') return;
        const r = stageEl.getBoundingClientRect();
        simRef.current.px = clamp(((clientX - r.left) / r.width) * CANVAS_W, 42, 398);
      };

      const onPointerDown = (e: PointerEvent) => {
        movePointer(e.clientX);
        simRef.current.swipeStart = { x: e.clientX, t: performance.now() };
      };

      const onPointerMove = (e: PointerEvent) => {
        movePointer(e.clientX);
        const sw = simRef.current.swipeStart;
        if (sw && screenRef.current === 'play') {
          const dx = e.clientX - sw.x;
          const dtMs = performance.now() - sw.t;
          if (Math.abs(dx) >= 48 && dtMs <= 220) {
            simRef.current.dir = dx > 0 ? 1 : -1;
            simRef.current.swipeStart = null;
            triggerDash();
          } else if (dtMs > 240) {
            simRef.current.swipeStart = null;
          }
        }
      };

      const onPointerUp = () => {
        simRef.current.swipeStart = null;
      };

      const onKeyDown = (e: KeyboardEvent) => {
        const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        simRef.current.keys[k] = true;
        if (k === 'Shift' && !e.repeat) {
          triggerDash();
        }
        if (k === 'q' && !e.repeat) {
          triggerCannon();
        }
        if (k === 'e' && !e.repeat) {
          triggerPulse();
        }
        if ((k === ' ' || k === 'p') && (screenRef.current === 'play' || screenRef.current === 'pause')) {
          e.preventDefault();
          if (!e.repeat) callbacksRef.current.onPauseToggle();
        }
        if (
          k === 'r' &&
          !e.repeat &&
          (screenRef.current === 'play' ||
            screenRef.current === 'pause' ||
            screenRef.current === 'win' ||
            screenRef.current === 'lose')
        ) {
          callbacksRef.current.onRestart();
        }
      };

      const onKeyUp = (e: KeyboardEvent) => {
        const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        simRef.current.keys[k] = false;
      };

      const onBlur = () => {
        simRef.current.keys = {};
        simRef.current.touchDir = 0;
      };

      const onVis = () => {
        if (document.hidden && screenRef.current === 'play') {
          callbacksRef.current.onPauseToggle();
        }
      };

      stageEl.addEventListener('pointermove', onPointerMove);
      stageEl.addEventListener('pointerdown', onPointerDown);
      stageEl.addEventListener('pointerup', onPointerUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', onBlur);
      document.addEventListener('visibilitychange', onVis);

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        stageEl.removeEventListener('pointermove', onPointerMove);
        stageEl.removeEventListener('pointerdown', onPointerDown);
        stageEl.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
        document.removeEventListener('visibilitychange', onVis);

        simRef.current.items.forEach(releaseItemMesh);
        itemPoolRef.current = null;
        disposeTracker(tracker);
        envRT.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === mountEl) {
          mountEl.removeChild(renderer.domElement);
        }
      };
    }, []);

    return (
      <div
        ref={stageRef}
        className="relative w-full rounded-2xl overflow-hidden border border-white/10 shadow-[0_0_50px_rgba(100,80,255,0.22)] cursor-none touch-none select-none bg-[#060918]"
        style={{ aspectRatio: `${CANVAS_W} / ${CANVAS_H}` }}
      >
        <div ref={webglMountRef} className="absolute inset-0 w-full h-full" />
        <canvas
          ref={hudCanvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
        />
      </div>
    );
  }
);

GameCanvas.displayName = 'GameCanvas';
