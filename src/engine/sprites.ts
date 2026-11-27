import {
  CANVAS_H,
  CANVAS_W,
  PLAYER_Y,
  SKINS,
  THEMES,
} from '../data/gameData';
import { BossKind, ItemType } from '../types/game';

export interface BossRuntime {
  t: number;
  cd: number;
  y: number;
  hp: number;
  max: number;
  exposed: boolean;
  beam: { x: number; w: number } | null;
  beam2: { x: number; w: number } | null;
  fx: number;
  fx2: number;
  firing: number;
  charge: number;
  tx: number;
  txList: number[];
  tgT: number;
  pull: number;
  repulse: number;
  hurtFlash: number;
  stagger: number;
  atkIdx: number;
  enrageNotified: boolean;
  movePhase: number;
  moveSpeed: number;
  moveTargetSpeed: number;
  moveTimer: number;
}

export function starPath(g: CanvasRenderingContext2D, R: number, r: number, n = 5) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const d = i % 2 ? r : R;
    g.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  g.closePath();
}

export function heartPath(g: CanvasRenderingContext2D, s: number) {
  g.beginPath();
  g.moveTo(0, s * 0.4);
  g.bezierCurveTo(-s, -s * 0.2, -s * 0.5, -s * 1, 0, -s * 0.45);
  g.bezierCurveTo(s * 0.5, -s * 1, s, -s * 0.2, 0, s * 0.4);
  g.closePath();
}

function puGlyph(g: CanvasRenderingContext2D, k: string) {
  g.strokeStyle = '#fff';
  g.fillStyle = '#fff';
  g.lineWidth = 2;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  if (k === 'heart') {
    heartPath(g, 10);
    g.fill();
  } else if (k === 'shield') {
    g.beginPath();
    g.moveTo(0, -9);
    g.lineTo(8, -5);
    g.lineTo(6, 4);
    g.quadraticCurveTo(3, 9, 0, 10);
    g.quadraticCurveTo(-3, 9, -6, 4);
    g.lineTo(-8, -5);
    g.closePath();
    g.stroke();
  } else if (k === 'slow') {
    for (let i = 0; i < 3; i++) {
      g.save();
      g.rotate((i * Math.PI) / 3);
      g.beginPath();
      g.moveTo(0, -9);
      g.lineTo(0, 9);
      g.stroke();
      g.restore();
    }
  } else if (k === 'magnet') {
    g.beginPath();
    g.moveTo(-7, -8);
    g.lineTo(-7, 2);
    g.arc(0, 2, 7, Math.PI, 0, true);
    g.lineTo(7, -8);
    g.stroke();
  } else if (k === 'x2') {
    g.font = 'bold 13px Cairo, system-ui';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('x2', 0, 1);
  } else if (k === 'wide') {
    g.beginPath();
    g.moveTo(-10, 0);
    g.lineTo(10, 0);
    g.moveTo(-10, 0);
    g.lineTo(-6, -4);
    g.moveTo(-10, 0);
    g.lineTo(-6, 4);
    g.moveTo(10, 0);
    g.lineTo(6, -4);
    g.moveTo(10, 0);
    g.lineTo(6, 4);
    g.stroke();
  } else if (k === 'nuke') {
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const r = i % 2 ? 4 : 9;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
  }
}

export type SpriteAtlas = Record<ItemType, HTMLCanvasElement>;

export function createSpriteAtlas(dpr: number): SpriteAtlas {
  const mk = (fn: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas');
    c.width = 48 * dpr;
    c.height = 48 * dpr;
    const g = c.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.translate(24, 24);
    fn(g);
    return c;
  };

  const spr = {} as SpriteAtlas;

  // 3D-shaded Star
  spr.star = mk((g) => {
    // 3D back extrusion shadow
    g.fillStyle = '#9a5800';
    g.save();
    g.translate(2.2, 2.8);
    starPath(g, 17.5, 7.8);
    g.fill();
    g.restore();

    const gr = g.createRadialGradient(-5, -6, 1, 0, 0, 19);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.3, '#fff099');
    gr.addColorStop(0.7, '#f59e0b');
    gr.addColorStop(1, '#b45309');
    g.fillStyle = gr;
    g.shadowColor = '#ffd34d';
    g.shadowBlur = 10;
    starPath(g, 17.5, 7.8);
    g.fill();
    g.shadowBlur = 0;

    // 3D beveled facet lines to center
    g.strokeStyle = 'rgba(255,255,255,0.45)';
    g.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a) * 17.5, Math.sin(a) * 17.5);
      g.stroke();
    }
  });

  // 3D-shaded Gold Star
  spr.gold = mk((g) => {
    g.fillStyle = 'rgba(255, 196, 60, 0.2)';
    starPath(g, 22, 12, 8);
    g.fill();

    g.fillStyle = '#7c2d12';
    g.save();
    g.translate(2.5, 3);
    starPath(g, 19.5, 9.2);
    g.fill();
    g.restore();

    const gr = g.createRadialGradient(-6, -6, 1, 0, 0, 21);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.35, '#fde047');
    gr.addColorStop(0.75, '#f97316');
    gr.addColorStop(1, '#9a3412');
    g.fillStyle = gr;
    g.shadowColor = '#ff9a3c';
    g.shadowBlur = 14;
    starPath(g, 19.5, 9.2);
    g.fill();
    g.shadowBlur = 0;

    g.fillStyle = '#ffffffcc';
    starPath(g, 7, 3, 4);
    g.fill();
  });

  // 3D Prismatic Rainbow Star
  spr.rainbow = mk((g) => {
    g.fillStyle = '#312e81';
    g.save();
    g.translate(2.5, 3);
    starPath(g, 19.5, 9);
    g.fill();
    g.restore();

    const gr = g.createLinearGradient(-19, -14, 19, 14);
    const cs = ['#ff5d73', '#ffd34d', '#7dffb0', '#7fd4ff', '#c98bff'];
    cs.forEach((c, i) => gr.addColorStop(i / (cs.length - 1), c));
    g.fillStyle = gr;
    g.shadowColor = '#ffffff';
    g.shadowBlur = 14;
    starPath(g, 19.5, 9);
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = '#ffffffdd';
    g.lineWidth = 1.4;
    g.stroke();

    // Specular 3D crest
    g.fillStyle = 'rgba(255,255,255,0.65)';
    g.beginPath();
    g.arc(-4, -5, 4, 0, Math.PI * 2);
    g.fill();
  });

  // 3D Boss Weak-Point Crystal Core
  spr.weakcore = mk((g) => {
    const aura = g.createRadialGradient(0, 0, 3, 0, 0, 22);
    aura.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
    aura.addColorStop(0.35, 'rgba(236, 72, 153, 0.65)');
    aura.addColorStop(1, 'rgba(168, 85, 247, 0)');
    g.fillStyle = aura;
    g.beginPath();
    g.arc(0, 0, 22, 0, Math.PI * 2);
    g.fill();

    // 3D Faceted Octahedron Crystal
    const cg = g.createLinearGradient(-12, -16, 12, 16);
    cg.addColorStop(0, '#fdf4ff');
    cg.addColorStop(0.4, '#f43f5e');
    cg.addColorStop(1, '#7e22ce');
    g.fillStyle = cg;
    g.beginPath();
    g.moveTo(0, -17);
    g.lineTo(13, 0);
    g.lineTo(0, 17);
    g.lineTo(-13, 0);
    g.closePath();
    g.fill();

    g.fillStyle = 'rgba(255,255,255,0.45)';
    g.beginPath();
    g.moveTo(0, -17);
    g.lineTo(0, 17);
    g.lineTo(-13, 0);
    g.closePath();
    g.fill();

    g.strokeStyle = '#fde047';
    g.lineWidth = 1.6;
    g.beginPath();
    g.ellipse(0, 0, 19, 6.5, -0.45, 0, Math.PI * 2);
    g.stroke();
  });

  // 3D Volumetric Bomb Sphere
  spr.bomb = mk((g) => {
    // 3D shaded iron sphere
    const gr = g.createRadialGradient(-6, -4, 2, 0, 3, 16);
    gr.addColorStop(0, '#cbd5e1');
    gr.addColorStop(0.25, '#475569');
    gr.addColorStop(0.7, '#1e293b');
    gr.addColorStop(1, '#020617');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 3, 15, 0, Math.PI * 2);
    g.fill();

    // Rim light on bottom-right
    g.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(0, 3, 14.5, 0.2, 1.8);
    g.stroke();

    // 3D Brass Nozzle
    g.fillStyle = '#f59e0b';
    g.save();
    g.translate(8, -8);
    g.rotate(Math.PI / 4);
    g.fillRect(-3.5, -2.5, 7, 5);
    g.restore();

    g.strokeStyle = '#e2e8f0';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(9, -8);
    g.quadraticCurveTo(13, -16, 18, -17);
    g.stroke();

    g.fillStyle = '#ff6b35';
    g.shadowColor = '#ff9a3c';
    g.shadowBlur = 9;
    g.save();
    g.translate(18, -17);
    starPath(g, 5, 2, 6);
    g.fill();
    g.fillStyle = '#fff7c2';
    g.beginPath();
    g.arc(0, 0, 2, 0, Math.PI * 2);
    g.fill();
    g.restore();
    g.shadowBlur = 0;

    // Glowing danger X
    g.strokeStyle = '#fb7185';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-4, 0);
    g.lineTo(4, 8);
    g.moveTo(4, 0);
    g.lineTo(-4, 8);
    g.stroke();
  });

  // 3D Magma Lava Orb
  spr.lava = mk((g) => {
    const gr = g.createRadialGradient(-5, -5, 2, 0, 0, 15);
    gr.addColorStop(0, '#fef08a');
    gr.addColorStop(0.4, '#f97316');
    gr.addColorStop(0.8, '#9a3412');
    gr.addColorStop(1, '#450a0a');
    g.fillStyle = gr;
    g.shadowColor = '#ff5a1a';
    g.shadowBlur = 13;
    g.beginPath();
    g.arc(0, 0, 14.5, 0, Math.PI * 2);
    g.fill();
    g.shadowBlur = 0;

    g.fillStyle = '#2d0c05aa';
    g.beginPath();
    g.arc(-5, 4, 4.5, 0, Math.PI * 2);
    g.arc(6, -3, 3.5, 0, Math.PI * 2);
    g.fill();
  });

  // 3D Faceted Asteroid Meteor
  spr.meteor = mk((g) => {
    const gr = g.createRadialGradient(-6, -6, 2, 0, 0, 17);
    gr.addColorStop(0, '#e2d4c8');
    gr.addColorStop(0.5, '#785e52');
    gr.addColorStop(1, '#1f1613');
    g.fillStyle = gr;
    const pts = [
      [0, -16],
      [11, -11],
      [16, -2],
      [13, 10],
      [3, 16],
      [-9, 13],
      [-16, 3],
      [-12, -10],
    ];
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    pts.slice(1).forEach(([x, y]) => g.lineTo(x, y));
    g.closePath();
    g.fill();

    // 3D crystal facet planes
    g.strokeStyle = 'rgba(255,255,255,0.16)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, -16);
    g.lineTo(-2, 1);
    g.lineTo(13, 10);
    g.moveTo(-2, 1);
    g.lineTo(-16, 3);
    g.stroke();

    // Glowing magma veins
    g.strokeStyle = '#ff7b29';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(-4, -8);
    g.lineTo(1, 0);
    g.lineTo(-5, 7);
    g.moveTo(1, 0);
    g.lineTo(9, 4);
    g.stroke();
  });

  // 3D Shaded Cosmic Bat
  spr.bat = mk((g) => {
    g.shadowColor = '#a855f7';
    g.shadowBlur = 10;
    const wg = g.createLinearGradient(-21, -12, 21, 10);
    wg.addColorStop(0, '#3b0764');
    wg.addColorStop(0.5, '#9333ea');
    wg.addColorStop(1, '#3b0764');
    g.fillStyle = wg;
    g.beginPath();
    g.moveTo(0, -3);
    g.quadraticCurveTo(-11, -15, -21, -7);
    g.quadraticCurveTo(-16, 2, -19, 8);
    g.quadraticCurveTo(-11, 4, -6, 9);
    g.lineTo(0, 6);
    g.lineTo(6, 9);
    g.quadraticCurveTo(11, 4, 19, 8);
    g.quadraticCurveTo(16, 2, 21, -7);
    g.quadraticCurveTo(11, -15, 0, -3);
    g.closePath();
    g.fill();
    g.shadowBlur = 0;

    // 3D volumetric head & body
    const bg = g.createRadialGradient(-2, -3, 1, 0, 1, 8);
    bg.addColorStop(0, '#7e22ce');
    bg.addColorStop(1, '#1e0538');
    g.fillStyle = bg;
    g.beginPath();
    g.moveTo(-6, -4);
    g.lineTo(-8, -13);
    g.lineTo(-2, -7);
    g.lineTo(2, -7);
    g.lineTo(8, -13);
    g.lineTo(6, -4);
    g.arc(0, 1, 7, 0, Math.PI, false);
    g.closePath();
    g.fill();

    g.fillStyle = '#fb7185';
    g.beginPath();
    g.arc(-2.5, -1, 1.9, 0, Math.PI * 2);
    g.arc(2.5, -1, 1.9, 0, Math.PI * 2);
    g.fill();
  });

  // 3D Glass Crystal Powerup Orbs
  const PUC: Record<'heart' | 'shield' | 'slow' | 'magnet' | 'x2' | 'wide' | 'nuke', string> = {
    heart: '#ff5d8f',
    shield: '#4fc3ff',
    slow: '#9fe8ff',
    magnet: '#ff6b6b',
    x2: '#b57bff',
    wide: '#5dff9e',
    nuke: '#ff9a3c',
  };

  (Object.keys(PUC) as (keyof typeof PUC)[]).forEach((k) => {
    const col = PUC[k];
    spr[k] = mk((g) => {
      const gr = g.createRadialGradient(-6, -7, 1.5, 0, 0, 17);
      gr.addColorStop(0, '#ffffff');
      gr.addColorStop(0.32, col);
      gr.addColorStop(0.85, '#0f172a');
      gr.addColorStop(1, '#020617');
      g.fillStyle = gr;
      g.shadowColor = col;
      g.shadowBlur = 13;
      g.beginPath();
      g.arc(0, 0, 16, 0, Math.PI * 2);
      g.fill();
      g.shadowBlur = 0;

      g.strokeStyle = col;
      g.lineWidth = 1.8;
      g.stroke();

      puGlyph(g, k);

      // 3D glass lens highlight arc
      g.strokeStyle = 'rgba(255,255,255,0.55)';
      g.lineWidth = 1.8;
      g.beginPath();
      g.arc(0, 0, 12.5, Math.PI * 1.15, Math.PI * 1.55);
      g.stroke();
    });
  });

  return spr;
}

export function buildBackgroundCanvas(levelIndex: number, themeId: string, dpr: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = CANVAS_W * dpr;
  c.height = CANVAS_H * dpr;
  const g = c.getContext('2d')!;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const th = THEMES.find((x) => x.id === themeId) || THEMES[0];
  const hue = (levelIndex * 35 + 245 + th.hue + 360) % 360;

  const gr = g.createLinearGradient(0, 0, 0, CANVAS_H);
  gr.addColorStop(0, `hsl(${hue}, 58%, 13%)`);
  gr.addColorStop(0.65, `hsl(${(hue + 18) % 360}, 48%, 7%)`);
  gr.addColorStop(1, '#040611');
  g.fillStyle = gr;
  g.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Diagonal Milky Way dust band
  g.save();
  g.translate(CANVAS_W * 0.5, CANVAS_H * 0.42);
  g.rotate(-0.42);
  const band = g.createLinearGradient(0, -110, 0, 110);
  band.addColorStop(0, 'rgba(0,0,0,0)');
  band.addColorStop(0.5, `hsla(${(hue + 40) % 360}, 70%, 55%, 0.08)`);
  band.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = band;
  g.fillRect(-380, -110, 760, 220);
  g.restore();

  // Soft nebula clouds
  for (let k = 0; k < 5; k++) {
    const seedA = Math.sin(levelIndex * 1.7 + k * 2.3) * 0.5 + 0.5;
    const seedB = Math.cos(levelIndex * 2.1 + k * 1.9) * 0.5 + 0.5;
    const x = seedA * CANVAS_W;
    const y = seedB * CANVAS_H;
    const r = 110 + k * 26;
    const ng = g.createRadialGradient(x, y, 0, x, y, r);
    ng.addColorStop(0, `hsla(${(hue + k * 38) % 360}, 78%, 58%, 0.14)`);
    ng.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = ng;
    g.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  // 3D Shaded Planet with Orbital Ring in upper sky
  const px = ((levelIndex * 97) % 260) + 90;
  const py = 110 + ((levelIndex * 53) % 90);
  const pr = 24 + (levelIndex % 3) * 6;
  const pg = g.createRadialGradient(px - pr * 0.35, py - pr * 0.35, 2, px, py, pr);
  pg.addColorStop(0, `hsla(${(hue + 25) % 360}, 65%, 72%, 0.25)`);
  pg.addColorStop(0.7, `hsla(${hue}, 50%, 35%, 0.14)`);
  pg.addColorStop(1, 'rgba(4, 6, 17, 0.02)');
  g.fillStyle = pg;
  g.beginPath();
  g.arc(px, py, pr, 0, Math.PI * 2);
  g.fill();

  g.save();
  g.translate(px, py);
  g.rotate(-0.28);
  g.strokeStyle = `hsla(${(hue + 35) % 360}, 75%, 75%, 0.18)`;
  g.lineWidth = 2.5;
  g.beginPath();
  g.ellipse(0, 0, pr * 1.65, pr * 0.38, 0, 0, Math.PI * 2);
  g.stroke();
  g.restore();

  return c;
}

/** 3D Perspective Arena Deck Floor below the player */
export function draw3DArenaFloor(
  ctx: CanvasRenderingContext2D,
  themeId: string,
  t: number,
  opts?: { fever?: boolean; bossEnraged?: boolean }
) {
  const th = THEMES.find((x) => x.id === themeId) || THEMES[0];
  const horizonY = PLAYER_Y - 14;
  const vpX = CANVAS_W / 2;
  const gridCol = opts?.fever
    ? '#ffd34d'
    : opts?.bossEnraged
      ? '#fb7185'
      : th.accent;

  ctx.save();
  // Horizon deck gradient
  const fg = ctx.createLinearGradient(0, horizonY, 0, CANVAS_H);
  fg.addColorStop(0, opts?.fever ? 'rgba(250, 204, 21, 0.14)' : 'rgba(15, 23, 42, 0.05)');
  fg.addColorStop(0.35, opts?.fever ? 'rgba(168, 85, 247, 0.35)' : 'rgba(15, 23, 42, 0.48)');
  fg.addColorStop(1, 'rgba(4, 6, 18, 0.88)');
  ctx.fillStyle = fg;
  ctx.fillRect(0, horizonY, CANVAS_W, CANVAS_H - horizonY);

  // Clip grid lines to deck plane
  ctx.beginPath();
  ctx.rect(0, horizonY, CANVAS_W, CANVAS_H - horizonY);
  ctx.clip();

  ctx.strokeStyle = gridCol;
  ctx.globalAlpha = opts?.fever ? 0.32 : 0.18;
  ctx.lineWidth = opts?.fever ? 1.3 : 1;

  // Perspective converging lines
  for (let x = -320; x <= CANVAS_W + 320; x += 55) {
    ctx.beginPath();
    ctx.moveTo(vpX + (x - vpX) * 0.25, horizonY);
    ctx.lineTo(x, CANVAS_H);
    ctx.stroke();
  }

  // Scrolling horizontal depth lines
  const speedMul = opts?.fever ? 1.45 : 0.65;
  const scroll = (t * speedMul) % 24;
  for (let i = 0; i < 6; i++) {
    const raw = (i * 24 + scroll) / 144;
    const y = horizonY + Math.pow(raw, 1.55) * (CANVAS_H - horizonY);
    ctx.globalAlpha = (opts?.fever ? 0.16 : 0.08) + raw * 0.18;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_W, y);
    ctx.stroke();
  }

  // Glowing horizon edge + side deck rails
  ctx.globalAlpha = opts?.fever ? 0.55 : 0.32;
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 1);
  ctx.lineTo(CANVAS_W, horizonY + 1);
  ctx.stroke();

  ctx.restore();
}

/** Draw item with real-time 3D spin foreshortening + floor shadow */
export function draw3DItem(
  ctx: CanvasRenderingContext2D,
  atlas: SpriteAtlas,
  it: { x: number; y: number; t: ItemType; a: number },
  t: number
) {
  // Cast perspective floor shadow when approaching the 3D deck
  if (it.y > 320) {
    const proximity = Math.min(1, (it.y - 320) / (PLAYER_Y - 320));
    const shadowY = PLAYER_Y + 30;
    ctx.save();
    ctx.globalAlpha = proximity * 0.38;
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.ellipse(it.x, shadowY, 6 + proximity * 10, 2.5 + proximity * 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (it.t === 'meteor') {
    const tg = ctx.createLinearGradient(0, it.y - 54, 0, it.y);
    tg.addColorStop(0, 'rgba(255,100,40,0)');
    tg.addColorStop(1, 'rgba(255,154,60,.82)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(it.x - 9, it.y);
    ctx.lineTo(it.x, it.y - 54);
    ctx.lineTo(it.x + 9, it.y);
    ctx.fill();
  } else if (it.t === 'gold' || it.t === 'rainbow' || it.t === 'weakcore') {
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.12 * Math.sin(t * 0.16 + it.a);
    ctx.fillStyle = it.t === 'weakcore' ? '#f43f5e' : it.t === 'rainbow' ? '#7dffb0' : '#ffd34d';
    ctx.beginPath();
    ctx.arc(it.x, it.y, it.t === 'weakcore' ? 25 : 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(it.x, it.y);

  if (it.t === 'star' || it.t === 'gold' || it.t === 'rainbow' || it.t === 'weakcore') {
    // 3D Y-axis tumble foreshortening
    const spin = Math.cos(it.a * (it.t === 'weakcore' ? 0.12 : 0.085));
    const scaleX = Math.max(0.32, Math.abs(spin));
    ctx.rotate(Math.sin(it.a * 0.04) * 0.18);
    ctx.scale(scaleX, 1);
  } else if (it.t === 'meteor') {
    ctx.rotate(it.a * 0.05);
  } else if (it.t === 'bat') {
    // 3D wing dihedral flap
    ctx.scale(0.95 + 0.12 * Math.cos(it.a * 0.35), 0.78 + 0.24 * Math.sin(it.a * 0.35));
  } else if (it.t !== 'bomb' && it.t !== 'lava') {
    // Powerups get a floating 3D orbital gyroscope ring
    ctx.save();
    ctx.rotate(t * 0.04 + it.a);
    ctx.strokeStyle = 'rgba(255,255,255,0.38)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 21, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.drawImage(atlas[it.t], -24, -24, 48, 48);
  ctx.restore();
}

/** 3D Perspective Extruded Collector Vessel / Basket */
export function drawBasketEntity(
  ctx: CanvasRenderingContext2D,
  opts: {
    px: number;
    vel: number;
    skinId: string;
    wide: boolean;
    shield: boolean;
    magnet: boolean;
    dbl: boolean;
    inv: number;
    dashActive: boolean;
    fever?: boolean;
    cannonReady?: boolean;
    customY?: number;
    scale?: number;
    t: number;
  }
) {
  const skin = SKINS.find((s) => s.id === opts.skinId) || SKINS[0];
  const pw = opts.wide ? 128 : 84;
  const baseY = opts.customY ?? PLAYER_Y;
  const tilt = Math.max(-0.18, Math.min(0.18, opts.vel * 0.014));

  ctx.save();

  // Soft 3D cast shadow on the arena deck directly under the basket
  if (opts.customY === undefined) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    ctx.ellipse(opts.px, baseY + 34, pw * 0.46, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(opts.px, baseY);
  if (opts.scale) ctx.scale(opts.scale, opts.scale);
  ctx.rotate(tilt);

  if (opts.fever) {
    ctx.strokeStyle = `rgba(253, 224, 71, ${0.55 + 0.3 * Math.sin(opts.t * 0.25)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 12, pw / 2 + 16, 28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (opts.magnet) {
    const pulse = (opts.t * 0.06) % 1;
    ctx.strokeStyle = `rgba(255, 110, 110, ${0.48 * (1 - pulse)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 4, pw / 2 + 12 + pulse * 28, 18 + pulse * 14, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }

  if (opts.dbl) {
    ctx.strokeStyle = 'rgba(181, 123, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 12, pw / 2 + 10, 26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.globalAlpha = opts.inv > 0 && Math.floor(opts.t / 4) % 2 ? 0.42 : 1;

  // Twin bottom 3D thruster jets when moving or dashing
  const moving = Math.abs(opts.vel) > 0.7 || opts.dashActive;
  if (moving) {
    const fl = opts.dashActive ? 16 : 8 + Math.sin(opts.t * 0.6) * 2.5;
    [-pw * 0.22, pw * 0.22].forEach((tx) => {
      const tg = ctx.createLinearGradient(tx, 27, tx, 27 + fl);
      tg.addColorStop(0, opts.dashActive ? '#7fd4ff' : skin.a);
      tg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(tx - 5, 27);
      ctx.lineTo(tx + 5, 27);
      ctx.lineTo(tx, 27 + fl);
      ctx.closePath();
      ctx.fill();
    });
  }

  // 1) 3D Inner Basket Cavity (dark concave depth seen from slightly above)
  ctx.fillStyle = '#070a18';
  ctx.beginPath();
  ctx.ellipse(0, -1, pw / 2, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  const cavG = ctx.createLinearGradient(0, -10, 0, 8);
  cavG.addColorStop(0, '#02040a');
  cavG.addColorStop(1, skin.b);
  ctx.fillStyle = cavG;
  ctx.beginPath();
  ctx.ellipse(0, -1, pw / 2 - 4, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2) 3D Cylindrical Front Hull with Left-to-Right Lighting Gradient
  ctx.shadowColor = opts.dashActive ? '#ffffff' : skin.a;
  ctx.shadowBlur = opts.dashActive ? 22 : 12;
  const cyl = ctx.createLinearGradient(-pw / 2, 0, pw / 2, 0);
  cyl.addColorStop(0, skin.b);
  cyl.addColorStop(0.28, skin.a);
  cyl.addColorStop(0.55, skin.trim || '#ffffff');
  cyl.addColorStop(0.8, skin.b);
  cyl.addColorStop(1, '#0f172a');

  ctx.fillStyle = cyl;
  ctx.beginPath();
  ctx.moveTo(-pw / 2, -1);
  ctx.ellipse(0, -1, pw / 2, 8.5, 0, Math.PI, 0, true); // curved front rim
  ctx.lineTo(pw / 2 - 17, 25);
  ctx.quadraticCurveTo(0, 33, -pw / 2 + 17, 25);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  // 3D Bottom Base Ring
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 26, pw / 2 - 18, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3) 3D Curved Vertical Rib Lines
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.lineWidth = 1.2;
  for (let i = -2; i <= 2; i++) {
    const rx = (i * pw) / 7;
    ctx.beginPath();
    ctx.moveTo(rx, 6);
    ctx.quadraticCurveTo(rx * 0.9, 17, rx * 0.72, 28);
    ctx.stroke();
  }

  // 4) 3D Faceted Front Gem Core
  ctx.fillStyle = skin.trim || '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.lineTo(6.5, 17);
  ctx.lineTo(0, 24);
  ctx.lineTo(-6.5, 17);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.lineTo(0, 24);
  ctx.lineTo(-6.5, 17);
  ctx.closePath();
  ctx.fill();

  // 5) 3D Elliptical Top Bevel Lip (Front Arc)
  ctx.strokeStyle = skin.trim || '#ffffff';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, -1, pw / 2, 8.5, 0, 0, Math.PI);
  ctx.stroke();

  // 6) 3D Geodesic Energy Shield Dome when active
  if (opts.shield) {
    ctx.strokeStyle = '#7fd4ffcc';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 8, pw / 2 + 12, Math.PI * 1.02, Math.PI * 1.98);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(127, 212, 255, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 8, pw / 2 + 12, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawBossFXLayer(
  ctx: CanvasRenderingContext2D,
  bs: BossRuntime,
  bossKind: BossKind,
  bossX: number,
  t: number
) {
  if (bs.cd < 30 && bs.cd > 0 && (bossKind === 'orb' || bossKind === 'comet' || bossKind === 'void')) {
    ctx.strokeStyle = `rgba(255,70,70,${1 - bs.cd / 30})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bossX, bs.y, 44 + (30 - bs.cd), 0, Math.PI * 2);
    ctx.stroke();
  }
  if (bossKind === 'golem') {
    if (bs.beam) {
      const x = bs.beam.x;
      const a = 0.4 + 0.4 * Math.sin(t * 0.4);
      ctx.fillStyle = `rgba(255,60,60,${a * 0.25})`;
      ctx.fillRect(x - 13, 0, 26, CANVAS_H);
      ctx.strokeStyle = `rgba(255,60,60,${a})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(bossX, bs.y + 20);
      ctx.lineTo(x, PLAYER_Y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (bs.firing > 0) {
      const x = bs.fx;
      const g = ctx.createLinearGradient(x - 18, 0, x + 18, 0);
      g.addColorStop(0, 'rgba(255,154,60,0)');
      g.addColorStop(0.5, 'rgba(255,235,160,.98)');
      g.addColorStop(1, 'rgba(255,154,60,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 18, bs.y, 36, CANVAS_H);
    }
  } else if (bossKind === 'volcano') {
    if (bs.charge > 0) {
      const r = 14 + Math.sin(t * 0.5) * 4;
      ctx.strokeStyle = 'rgba(255,90,40,.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bossX, bs.y + 10, r + 16, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (bs.tgT > 0) {
      const r = 18 + Math.sin(t * 0.3) * 3;
      ctx.strokeStyle = 'rgba(255,60,40,.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.ellipse(bs.tx, PLAYER_Y + 28, r, r * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else if (bossKind === 'hole') {
    if (bs.pull > 0) {
      ctx.strokeStyle = 'rgba(181,123,255,.38)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const r = 40 + ((t * 2 + i * 40) % 120);
        ctx.beginPath();
        ctx.ellipse(bossX, bs.y, r, r * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (bs.cd < 45) {
      for (let i = 0; i < 3; i++) {
        const r = (1 - ((bs.cd / 45 + i / 3) % 1)) * 120;
        ctx.strokeStyle = 'rgba(181,123,255,.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(bossX, bs.y, r, r * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}

/** Helper to draw Z-sorted 3D orbital rings (back half then body then front half) */
function drawOrb(ctx: CanvasRenderingContext2D, bs: BossRuntime, x: number, y: number, px: number) {
  const gl = ctx.createRadialGradient(x, y, 8, x, y, 76);
  gl.addColorStop(0, 'rgba(127, 212, 255, 0.35)');
  gl.addColorStop(1, 'rgba(127, 212, 255, 0)');
  ctx.fillStyle = gl;
  ctx.beginPath();
  ctx.arc(x, y, 76, 0, Math.PI * 2);
  ctx.fill();

  // BACK-PASS 3D orbital rings
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 2; i++) {
    ctx.save();
    ctx.rotate(bs.t * 0.022 * (i === 0 ? 1 : -1) + i * 0.8);
    ctx.strokeStyle = i === 0 ? '#7fd4ff66' : '#e2e8f055';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 54, 17, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // 3D Titanium Armor Core Sphere
  const body = ctx.createRadialGradient(x - 10, y - 12, 3, x, y, 30);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.45, '#94a3b8');
  body.addColorStop(0.85, '#334155');
  body.addColorStop(1, '#0f172a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, 28, 0, Math.PI * 2);
  ctx.fill();

  // 3D Rotating Armor Plates
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate(bs.t * 0.015 + (i * Math.PI) / 2);
    ctx.fillStyle = 'rgba(203, 213, 225, 0.75)';
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 35, -0.4, 0.4);
    ctx.arc(0, 0, 27, 0.4, -0.4, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // 3D Recessed Visor & Tracking Eye
  const lookX = Math.max(-5, Math.min(5, (px - x) * 0.03));
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.roundRect(x - 16, y - 6, 32, 12, 6);
  ctx.fill();

  ctx.fillStyle = '#38bdf8';
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(x + lookX, y, 5 + Math.sin(bs.t * 0.12) * 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // FRONT-PASS 3D orbital rings & satellites
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 2; i++) {
    ctx.save();
    ctx.rotate(bs.t * 0.022 * (i === 0 ? 1 : -1) + i * 0.8);
    ctx.strokeStyle = i === 0 ? '#7fd4ffcc' : '#f1f5f9aa';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 54, 17, 0, 0, Math.PI);
    ctx.stroke();

    const satA = bs.t * 0.04 + i * Math.PI;
    const satZ = Math.sin(satA);
    const satR = 4 + satZ * 1.4;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(Math.cos(satA) * 54, satZ * 17, satR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawComet(ctx: CanvasRenderingContext2D, bs: BossRuntime, x: number, y: number, px: number) {
  const tl = ctx.createLinearGradient(x, y, x + 78, y - 130);
  tl.addColorStop(0, 'rgba(255, 130, 40, 0.78)');
  tl.addColorStop(0.5, 'rgba(251, 146, 60, 0.25)');
  tl.addColorStop(1, 'rgba(255, 140, 60, 0)');
  ctx.fillStyle = tl;
  ctx.beginPath();
  ctx.moveTo(x - 24, y);
  ctx.lineTo(x + 78, y - 130);
  ctx.lineTo(x + 24, y + 6);
  ctx.closePath();
  ctx.fill();

  const rg = ctx.createRadialGradient(x - 9, y - 9, 4, x, y, 32);
  rg.addColorStop(0, '#fef08a');
  rg.addColorStop(0.45, '#ea580c');
  rg.addColorStop(1, '#450a0a');
  ctx.fillStyle = rg;
  ctx.shadowColor = '#ff7a2a';
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.arc(x, y, 29, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // 3D Gold Crown with bevel shading
  const cg = ctx.createLinearGradient(x - 26, y - 50, x + 26, y - 18);
  cg.addColorStop(0, '#fef08a');
  cg.addColorStop(0.5, '#f59e0b');
  cg.addColorStop(1, '#92400e');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(x - 24, y - 18);
  ctx.lineTo(x - 29, y - 44);
  ctx.lineTo(x - 11, y - 30);
  ctx.lineTo(x, y - 50);
  ctx.lineTo(x + 11, y - 30);
  ctx.lineTo(x + 29, y - 44);
  ctx.lineTo(x + 24, y - 18);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.arc(x, y - 28, 3.8, 0, Math.PI * 2);
  ctx.fill();

  const p = Math.max(-3, Math.min(3, (px - x) * 0.04));
  [-11, 11].forEach((ex, idx) => {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x + ex, y - 1, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.arc(x + ex + p, y - 1, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + ex - 6, idx === 0 ? y - 8 : y - 5);
    ctx.lineTo(x + ex + 6, idx === 0 ? y - 5 : y - 8);
    ctx.stroke();
  });

  for (let i = 0; i < 4; i++) {
    const a = bs.t * 0.05 + (i * Math.PI) / 2;
    const z = Math.sin(a);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 42, y + z * 18, 2.2 + z * 1, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawVoid(ctx: CanvasRenderingContext2D, bs: BossRuntime, x: number, y: number, px: number) {
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.55)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    for (let s = 0; s <= 18; s++) {
      const a = i * 1.05 + s * 0.22 + bs.t * 0.032;
      const r = 28 + s * 2.4;
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.55 + s * 1.8);
    }
    ctx.stroke();
  }

  const bg = ctx.createRadialGradient(x - 8, y - 8, 4, x, y, 36);
  bg.addColorStop(0, '#9333ea');
  bg.addColorStop(0.55, '#3b0764');
  bg.addColorStop(1, '#090214');
  ctx.fillStyle = bg;
  ctx.beginPath();
  for (let a = 0; a <= 6.3; a += 0.18) {
    const r = 32 + Math.sin(a * 6 + bs.t * 0.08) * 3.5;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#c084fc';
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 24);
  ctx.quadraticCurveTo(x - 30, y - 46, x - 14, y - 50);
  ctx.quadraticCurveTo(x - 14, y - 34, x - 7, y - 26);
  ctx.moveTo(x + 16, y - 24);
  ctx.quadraticCurveTo(x + 30, y - 46, x + 14, y - 50);
  ctx.quadraticCurveTo(x + 14, y - 34, x + 7, y - 26);
  ctx.fill();

  const eyes = [
    [-14, -7],
    [14, -7],
    [0, -14],
    [-8, 9],
    [8, 9],
  ];
  eyes.forEach(([ex, ey], i) => {
    const bl = Math.floor((bs.t + i * 17) / 90) % 12 === 0 ? 0.12 : 1;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(x + ex, y + ey, 5.2, 5.2 * bl, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(x + ex + Math.max(-2, Math.min(2, (px - x) * 0.03)), y + ey, 2.3, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawGolem(ctx: CanvasRenderingContext2D, bs: BossRuntime, x: number, y: number) {
  const gg = ctx.createLinearGradient(x - 42, y - 35, x + 42, y + 35);
  gg.addColorStop(0, '#fef08a');
  gg.addColorStop(0.45, '#d97706');
  gg.addColorStop(1, '#451a03');
  ctx.fillStyle = gg;
  ctx.strokeStyle = '#290f02';
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.roundRect(x - 46, y - 32, 20, 24, 6);
  ctx.roundRect(x + 26, y - 32, 20, 24, 6);
  ctx.fill();
  ctx.stroke();

  // 3D Torso depth shadow side
  ctx.fillStyle = '#451a03';
  ctx.beginPath();
  ctx.roundRect(x - 28, y - 30, 64, 68, 10);
  ctx.fill();

  ctx.fillStyle = gg;
  ctx.beginPath();
  ctx.roundRect(x - 32, y - 34, 64, 68, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.roundRect(x - 20, y - 24, 40, 10, 4);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.shadowColor = '#ef4444';
  ctx.shadowBlur = 10;
  ctx.fillRect(x - 14, y - 20, 28, 3);
  ctx.shadowBlur = 0;

  const fx = Math.sin(bs.t * 0.05) * 7;
  [
    [x - 50, y + 14 + fx],
    [x + 50, y + 14 - fx],
  ].forEach(([gx, gy]) => {
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.roundRect(gx - 12, gy - 12, 24, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(gx - 6, gy + 5, 12, 4);
  });

  ctx.fillStyle = '#ff9a3c';
  ctx.shadowColor = '#ff9a3c';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(x, y + 8, 10 + Math.sin(bs.t * 0.12) * 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.arc(x, y + 8, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawVolcano(ctx: CanvasRenderingContext2D, bs: BossRuntime, x: number, y: number) {
  const vy = y + 10;
  // 3D Lit Left Slope vs Shadowed Right Slope
  const mg = ctx.createLinearGradient(x - 56, vy, x + 56, vy);
  mg.addColorStop(0, '#7c2d12');
  mg.addColorStop(0.45, '#3b150d');
  mg.addColorStop(1, '#120604');
  ctx.fillStyle = mg;
  ctx.strokeStyle = '#9a3412';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 56, vy + 30);
  ctx.lineTo(x - 38, vy - 8);
  ctx.lineTo(x - 20, vy - 26);
  ctx.lineTo(x - 12, vy - 32);
  ctx.lineTo(x + 12, vy - 32);
  ctx.lineTo(x + 20, vy - 26);
  ctx.lineTo(x + 38, vy - 8);
  ctx.lineTo(x + 56, vy + 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const cg = ctx.createRadialGradient(x, vy - 30, 2, x, vy - 30, 24);
  cg.addColorStop(0, '#fef08a');
  cg.addColorStop(0.5, '#f97316');
  cg.addColorStop(1, 'rgba(255,60,0,0)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(x, vy - 30, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ff6a1a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 10, vy - 26);
  ctx.lineTo(x - 18, vy - 4);
  ctx.lineTo(x - 32, vy + 20);
  ctx.moveTo(x + 10, vy - 26);
  ctx.lineTo(x + 18, vy - 4);
  ctx.lineTo(x + 32, vy + 20);
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.shadowColor = '#f97316';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(x - 14, vy - 6);
  ctx.lineTo(x - 5, vy - 2);
  ctx.lineTo(x - 13, vy + 1);
  ctx.closePath();
  ctx.moveTo(x + 14, vy - 6);
  ctx.lineTo(x + 5, vy - 2);
  ctx.lineTo(x + 13, vy + 1);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  for (let i = 0; i < 4; i++) {
    const s = ((bs.t * 0.8 + i * 32) % 128) / 128;
    ctx.fillStyle = `rgba(140, 120, 110, ${0.38 * (1 - s)})`;
    ctx.beginPath();
    ctx.arc(x + Math.sin(s * 6 + i) * 9, vy - 34 - s * 52, 6 + s * 9, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHole(ctx: CanvasRenderingContext2D, bs: BossRuntime, x: number, y: number) {
  // BACK-PASS Relativistic Accretion Disk
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(bs.t * 0.032 * (i % 2 ? -1 : 1) + i * 0.65);
    ctx.strokeStyle = ['#fb923c', '#c084fc', '#fde047', '#38bdf8'][i];
    ctx.lineWidth = 5.5 - i;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.ellipse(0, 0, 58 - i * 9, 18 - i * 2.5, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.globalAlpha = 1;
  const eh = ctx.createRadialGradient(x, y, 16, x, y, 30);
  eh.addColorStop(0, '#000000');
  eh.addColorStop(0.8, '#090214');
  eh.addColorStop(1, 'rgba(192, 132, 252, 0.9)');
  ctx.fillStyle = eh;
  ctx.beginPath();
  ctx.arc(x, y, 28, 0, Math.PI * 2);
  ctx.fill();

  // FRONT-PASS Accretion Disk & Orbiting Debris
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(bs.t * 0.032 * (i % 2 ? -1 : 1) + i * 0.65);
    ctx.strokeStyle = ['#fb923c', '#c084fc', '#fde047', '#38bdf8'][i];
    ctx.lineWidth = 5.5 - i;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.ellipse(0, 0, 58 - i * 9, 18 - i * 2.5, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  for (let i = 0; i < 5; i++) {
    const a = bs.t * 0.055 + i * 1.25;
    const z = Math.sin(a);
    const dist = 38 + Math.sin(bs.t * 0.04 + i) * 8;
    ctx.fillStyle = '#e9d5ff';
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * dist, y + z * dist * 0.45, 2.2 + z * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawBossEntity(
  ctx: CanvasRenderingContext2D,
  bs: BossRuntime,
  bossKind: BossKind,
  bossName: string,
  bossX: number,
  px: number,
  t: number
) {
  const x = bossX;
  const y = bs.y;
  const enraged = bs.hp > 0 && bs.hp <= bs.max * 0.4;
  const isVulnerable = bs.exposed || bs.stagger > 0;

  ctx.save();
  if (enraged) {
    const rageGlow = ctx.createRadialGradient(x, y, 16, x, y, 82);
    rageGlow.addColorStop(0, 'rgba(244, 63, 94, 0.25)');
    rageGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = rageGlow;
    ctx.beginPath();
    ctx.arc(x, y, 82, 0, Math.PI * 2);
    ctx.fill();
  }

  if (bs.hurtFlash > 0) {
    ctx.filter = 'brightness(1.85)';
  }

  if (bossKind === 'orb') drawOrb(ctx, bs, x, y, px);
  else if (bossKind === 'comet') drawComet(ctx, bs, x, y, px);
  else if (bossKind === 'void') drawVoid(ctx, bs, x, y, px);
  else if (bossKind === 'golem') drawGolem(ctx, bs, x, y);
  else if (bossKind === 'volcano') drawVolcano(ctx, bs, x, y);
  else drawHole(ctx, bs, x, y);

  if (isVulnerable) {
    ctx.strokeStyle = bs.stagger > 0 ? '#fde047' : '#7dffb0';
    ctx.lineWidth = 2.6;
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 0.25);
    ctx.beginPath();
    ctx.arc(x, y, 48 + Math.sin(t * 0.2) * 3, 0, Math.PI * 2);
    ctx.stroke();

    const r = 55;
    ctx.lineWidth = 2.2;
    [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(x + sx * (r - 10), y + sy * r);
      ctx.lineTo(x + sx * r, y + sy * r);
      ctx.lineTo(x + sx * r, y + sy * (r - 10));
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  } else {
    // 3D Orbiting Shield Shards when protected
    const shards = Math.max(2, Math.ceil((bs.hp / Math.max(1, bs.max)) * 6));
    ctx.strokeStyle = enraged ? 'rgba(251, 113, 133, 0.5)' : 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(x, y, 47, t * 0.018, t * 0.018 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < shards; i++) {
      const a = t * 0.03 + (i * Math.PI * 2) / shards;
      ctx.fillStyle = enraged ? '#fb7185' : '#7fd4ff';
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 47, y + Math.sin(a) * 16, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
  ctx.fillStyle = enraged ? '#fb7185' : '#ffd34d';
  ctx.font = 'bold 14px Cairo, system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(
    enraged ? `${bossName} (غاضب!)` : bossName,
    x,
    y + (bossKind === 'golem' ? 60 : bossKind === 'volcano' ? 54 : 58)
  );
  if (bs.stagger > 0) {
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 13px Cairo, system-ui';
    ctx.fillText('مترنّح! ضرر مضاعف الآن', x, y + 76);
  } else if (bs.exposed) {
    ctx.fillStyle = '#7dffb0';
    ctx.font = 'bold 13px Cairo, system-ui';
    ctx.fillText('مكشوف! التقط النجوم أو أطلق المدفع', x, y + 76);
  }
}
