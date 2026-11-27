import * as THREE from 'three';
import { SKINS, THEMES } from '../data/gameData';
import { BossKind, ItemType } from '../types/game';

export interface DisposableTracker {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
}

export function createDisposableTracker(): DisposableTracker {
  return { geometries: [], materials: [], textures: [] };
}

export function disposeTracker(tracker: DisposableTracker): void {
  tracker.geometries.forEach((g) => g.dispose());
  tracker.materials.forEach((m) => m.dispose());
  tracker.textures.forEach((t) => t.dispose());
  tracker.geometries.length = 0;
  tracker.materials.length = 0;
  tracker.textures.length = 0;
}

function trackGeo<T extends THREE.BufferGeometry>(t: DisposableTracker, g: T): T {
  t.geometries.push(g);
  return g;
}

function trackMat<T extends THREE.Material>(t: DisposableTracker, m: T): T {
  t.materials.push(m);
  return m;
}

function trackTex<T extends THREE.Texture>(t: DisposableTracker, tex: T): T {
  t.textures.push(tex);
  return tex;
}

/* ---------- Procedural Shapes ---------- */
function createStarShape(outerR: number, innerR: number, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createHeartShape(s = 0.45): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(0, -s * 0.65);
  shape.bezierCurveTo(-s * 1.15, -s * 0.05, -s * 0.65, s * 0.95, 0, s * 0.35);
  shape.bezierCurveTo(s * 0.65, s * 0.95, s * 1.15, -s * 0.05, 0, -s * 0.65);
  shape.closePath();
  return shape;
}

function createShieldShape(s = 0.42): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(0, s * 1.0);
  shape.lineTo(s * 0.85, s * 0.55);
  shape.lineTo(s * 0.65, -s * 0.45);
  shape.quadraticCurveTo(s * 0.3, -s * 0.9, 0, -s * 1.05);
  shape.quadraticCurveTo(-s * 0.3, -s * 0.9, -s * 0.65, -s * 0.45);
  shape.lineTo(-s * 0.85, s * 0.55);
  shape.closePath();
  return shape;
}

function createCrownShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-1.15, -0.35);
  s.lineTo(-1.3, 0.72);
  s.lineTo(-0.62, 0.16);
  s.lineTo(-0.32, 0.88);
  s.lineTo(0, 0.2);
  s.lineTo(0.32, 0.88);
  s.lineTo(0.62, 0.16);
  s.lineTo(1.3, 0.72);
  s.lineTo(1.15, -0.35);
  s.closePath();
  return s;
}

function createHullCrescentShape(): THREE.Shape {
  const s = new THREE.Shape();
  // U-shaped space collector cradle centered around local origin
  s.moveTo(-1.48, 0.52);
  s.lineTo(-1.18, 0.52);
  s.quadraticCurveTo(-0.98, -0.14, 0, -0.16);
  s.quadraticCurveTo(0.98, -0.14, 1.18, 0.52);
  s.lineTo(1.48, 0.52);
  s.quadraticCurveTo(1.32, -0.58, 0, -0.62);
  s.quadraticCurveTo(-1.32, -0.58, -1.48, 0.52);
  s.closePath();
  return s;
}

/* ---------- Procedural Textures ---------- */
export function createArenaDeckTexture(
  tracker: DisposableTracker,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const g = cv.getContext('2d')!;

  g.fillStyle = '#070a1c';
  g.fillRect(0, 0, 512, 512);

  // Subtle radial surface glow
  const rg = g.createRadialGradient(256, 256, 20, 256, 256, 260);
  rg.addColorStop(0, `${accentHex}33`);
  rg.addColorStop(0.65, '#12193d66');
  rg.addColorStop(1, '#04061200');
  g.fillStyle = rg;
  g.fillRect(0, 0, 512, 512);

  // Sharp neon grid lines
  g.strokeStyle = `${accentHex}66`;
  g.lineWidth = 2;
  for (let i = 0; i <= 512; i += 32) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 512);
    g.stroke();

    g.beginPath();
    g.moveTo(0, i);
    g.lineTo(512, i);
    g.stroke();
  }

  // Sub-grid hairline details
  g.strokeStyle = 'rgba(255,255,255,0.08)';
  g.lineWidth = 1;
  for (let i = 16; i < 512; i += 32) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 512);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i);
    g.lineTo(512, i);
    g.stroke();
  }

  const tex = trackTex(tracker, new THREE.CanvasTexture(cv));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 4);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createPlanetTexture(
  tracker: DisposableTracker,
  hue: number,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 256;
  const g = cv.getContext('2d')!;

  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, `hsl(${hue}, 55%, 18%)`);
  grad.addColorStop(0.28, `hsl(${(hue + 20) % 360}, 62%, 34%)`);
  grad.addColorStop(0.5, accentHex);
  grad.addColorStop(0.75, `hsl(${(hue + 340) % 360}, 58%, 24%)`);
  grad.addColorStop(1, `hsl(${hue}, 65%, 12%)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);

  // Atmospheric cloud bands
  for (let i = 0; i < 18; i++) {
    const y = (i / 18) * 256;
    const h = 4 + (i % 4) * 5;
    g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.1)' : 'rgba(5,8,20,0.2)';
    g.fillRect(0, y, 512, h);
  }

  // Great atmospheric storm oval
  g.fillStyle = 'rgba(255,245,210,0.22)';
  g.beginPath();
  g.ellipse(320, 148, 38, 16, 0.1, 0, Math.PI * 2);
  g.fill();

  const tex = trackTex(tracker, new THREE.CanvasTexture(cv));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createContactShadowTexture(tracker: DisposableTracker): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const g = cv.getContext('2d')!;
  const rg = g.createRadialGradient(64, 64, 6, 64, 64, 62);
  rg.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  rg.addColorStop(0.55, 'rgba(8, 12, 32, 0.35)');
  rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 128, 128);
  const tex = trackTex(tracker, new THREE.CanvasTexture(cv));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ---------- Player Spacecraft / Basket Rig ---------- */
export interface BasketRig {
  group: THREE.Group;
  contactShadow: THREE.Mesh;
  updateSkin: (skinId: string) => void;
  update: (params: {
    worldX: number;
    vel: number;
    t: number;
    dt: number;
    wide: boolean;
    shield: boolean;
    magnet: boolean;
    dbl: boolean;
    inv: number;
    dashActive: boolean;
  }) => void;
}

export function buildBasketRig(
  tracker: DisposableTracker,
  shadowTex: THREE.CanvasTexture,
  isSoftwareGl: boolean
): BasketRig {
  const root = new THREE.Group();
  const ship = new THREE.Group();
  root.add(ship);

  const hullMat = trackMat(
    tracker,
    new THREE.MeshPhysicalMaterial({
      color: 0x3b82f6,
      metalness: 0.82,
      roughness: 0.22,
      clearcoat: 0.75,
      clearcoatRoughness: 0.16,
    })
  );
  const cradleMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({
      color: 0x0b1024,
      metalness: 0.35,
      roughness: 0.78,
    })
  );
  const trimMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.92,
      roughness: 0.16,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.25,
    })
  );
  const glowMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({
      color: 0x7fd4ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.6,
      roughness: 0.2,
      metalness: 0.1,
    })
  );
  const exhaustMat = trackMat(
    tracker,
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
    })
  );

  // 1. Beveled Extruded Crescent Collector Hull (primary silhouette)
  const hullGeo = trackGeo(
    tracker,
    new THREE.ExtrudeGeometry(createHullCrescentShape(), {
      depth: 0.85,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.08,
      bevelSegments: 3,
    })
  );
  hullGeo.center();
  const hullMesh = new THREE.Mesh(hullGeo, hullMat);
  hullMesh.castShadow = !isSoftwareGl;
  hullMesh.receiveShadow = true;
  hullMesh.position.y = 0.22;
  ship.add(hullMesh);

  // 2. Dark matte interior collector pad
  const padGeo = trackGeo(tracker, new THREE.CylinderGeometry(0.95, 0.82, 0.18, 24));
  const padMesh = new THREE.Mesh(padGeo, cradleMat);
  padMesh.position.set(0, 0.08, 0);
  ship.add(padMesh);

  // 3. Glowing energy arc along collector mouth
  const rimGeo = trackGeo(tracker, new THREE.TorusGeometry(1.12, 0.05, 10, 28, Math.PI));
  const rimMesh = new THREE.Mesh(rimGeo, glowMat);
  rimMesh.rotation.z = Math.PI;
  rimMesh.position.set(0, 0.45, 0.42);
  ship.add(rimMesh);

  // 4 & 5. Twin angled side wing stabilizers + glowing wingtip beacons
  const wingGeo = trackGeo(tracker, new THREE.BoxGeometry(0.62, 0.14, 0.72));
  const tipGeo = trackGeo(tracker, new THREE.SphereGeometry(0.11, 12, 12));
  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(wingGeo, hullMat);
    wing.position.set(side * 1.52, 0.12, -0.05);
    wing.rotation.z = side * -0.26;
    wing.castShadow = !isSoftwareGl;
    ship.add(wing);

    const tip = new THREE.Mesh(tipGeo, glowMat);
    tip.position.set(side * 1.84, 0.06, 0.08);
    ship.add(tip);
  });

  // 6 & 7. Twin bottom thruster nozzles + animated plasma exhaust cones
  const nozzleGeo = trackGeo(tracker, new THREE.CylinderGeometry(0.14, 0.2, 0.28, 12));
  const flameGeo = trackGeo(tracker, new THREE.ConeGeometry(0.15, 0.56, 12));
  const flames: THREE.Mesh[] = [];
  [-0.65, 0.65].forEach((xOff) => {
    const nozzle = new THREE.Mesh(nozzleGeo, cradleMat);
    nozzle.position.set(xOff, -0.34, -0.15);
    ship.add(nozzle);

    const flame = new THREE.Mesh(flameGeo, exhaustMat);
    flame.rotation.x = Math.PI;
    flame.position.set(xOff, -0.7, -0.15);
    ship.add(flame);
    flames.push(flame);
  });

  // 8. Front crystal emblem
  const emblemGeo = trackGeo(tracker, new THREE.OctahedronGeometry(0.22, 0));
  const emblem = new THREE.Mesh(emblemGeo, trimMat);
  emblem.scale.set(1.1, 0.85, 0.65);
  emblem.position.set(0, -0.08, 0.56);
  ship.add(emblem);

  // 9. Active Buff: Shield Dome (translucent geodesic sphere + outer wireframe)
  const shieldGroup = new THREE.Group();
  const shieldInnerMat = trackMat(
    tracker,
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.2,
      roughness: 0.1,
      depthWrite: false,
    })
  );
  const shieldWireMat = trackMat(
    tracker,
    new THREE.MeshBasicMaterial({
      color: 0x7fd4ff,
      wireframe: true,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  const shieldGeo = trackGeo(tracker, new THREE.IcosahedronGeometry(1.92, 1));
  const shieldShell = new THREE.Mesh(shieldGeo, shieldInnerMat);
  shieldShell.renderOrder = 3;
  const shieldWire = new THREE.Mesh(shieldGeo, shieldWireMat);
  shieldWire.scale.setScalar(1.02);
  shieldWire.renderOrder = 4;
  shieldGroup.add(shieldShell, shieldWire);
  shieldGroup.position.y = 0.2;
  shieldGroup.visible = false;
  root.add(shieldGroup);

  // 10. Active Buff: Magnet dual orbit rings
  const magnetGroup = new THREE.Group();
  const magRingGeo = trackGeo(tracker, new THREE.TorusGeometry(1.75, 0.045, 8, 36));
  const magMatA = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xf43f5e,
      emissiveIntensity: 1.4,
    })
  );
  const magMatB = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.4,
    })
  );
  const magRingA = new THREE.Mesh(magRingGeo, magMatA);
  magRingA.rotation.x = Math.PI * 0.45;
  const magRingB = new THREE.Mesh(magRingGeo, magMatB);
  magRingB.rotation.x = Math.PI * 0.55;
  magRingB.rotation.y = 0.3;
  magnetGroup.add(magRingA, magRingB);
  magnetGroup.position.y = 0.25;
  magnetGroup.visible = false;
  root.add(magnetGroup);

  // 11. Active Buff: Double Score halo ring
  const dblHaloMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0xa855f7,
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.8,
    })
  );
  const dblHalo = new THREE.Mesh(
    trackGeo(tracker, new THREE.TorusGeometry(1.42, 0.045, 8, 32)),
    dblHaloMat
  );
  dblHalo.position.set(0, 0.25, -0.55);
  dblHalo.visible = false;
  root.add(dblHalo);

  // 12. Grounded Contact Shadow on the 3D Arena Deck
  const contactShadowMat = trackMat(
    tracker,
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    })
  );
  const contactShadow = new THREE.Mesh(
    trackGeo(tracker, new THREE.PlaneGeometry(3.8, 2.2)),
    contactShadowMat
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, -0.44, 0);

  let currentSkinId = '';
  const updateSkin = (skinId: string) => {
    if (skinId === currentSkinId) return;
    currentSkinId = skinId;
    const sk = SKINS.find((x) => x.id === skinId) || SKINS[0];
    hullMat.color.set(sk.a);
    trimMat.color.set(sk.trim || sk.b);
    trimMat.emissive.set(sk.trim || sk.b);
    glowMat.color.set(sk.b);
    glowMat.emissive.set(sk.b);
  };
  updateSkin('classic');

  const update: BasketRig['update'] = ({
    worldX,
    vel,
    t,
    dt,
    wide,
    shield,
    magnet,
    dbl,
    inv,
    dashActive,
  }) => {
    const dtSec = dt / 60;
    root.position.x = worldX;
    root.position.y = Math.sin(t * 0.08) * 0.07;

    // Smooth scale for Wide Basket powerup
    const targetScaleX = wide ? 1.48 : 1.0;
    root.scale.x = THREE.MathUtils.damp(root.scale.x, targetScaleX, 12, dtSec);
    contactShadow.position.x = worldX;
    contactShadow.scale.set(root.scale.x, 1, 1);

    // Banking roll & yaw tilt with velocity
    const targetRoll = THREE.MathUtils.clamp(-vel * 0.045, -0.32, 0.32);
    const targetYaw = THREE.MathUtils.clamp(vel * 0.025, -0.22, 0.22);
    ship.rotation.z = THREE.MathUtils.damp(ship.rotation.z, targetRoll, 14, dtSec);
    ship.rotation.y = THREE.MathUtils.damp(ship.rotation.y, targetYaw, 14, dtSec);

    // Invulnerability blink
    ship.visible = inv > 0 ? Math.floor(t / 3) % 2 === 0 : true;

    // Exhaust flames
    const flamePulse = (dashActive ? 1.55 : 0.9) + Math.sin(t * 0.65) * 0.22;
    flames.forEach((fl) => {
      fl.scale.set(dashActive ? 1.3 : 1, flamePulse, dashActive ? 1.3 : 1);
    });
    exhaustMat.color.setHex(dashActive ? 0xffffff : 0x38bdf8);

    // Active buff animations
    shieldGroup.visible = shield;
    if (shield) {
      shieldGroup.rotation.y += 0.025 * dt;
      shieldGroup.rotation.x = Math.sin(t * 0.04) * 0.15;
    }

    magnetGroup.visible = magnet;
    if (magnet) {
      magnetGroup.rotation.y += 0.06 * dt;
      magnetGroup.rotation.z = Math.sin(t * 0.05) * 0.25;
    }

    dblHalo.visible = dbl;
    if (dbl) {
      dblHalo.rotation.z += 0.05 * dt;
      const p = 1 + Math.sin(t * 0.12) * 0.06;
      dblHalo.scale.setScalar(p);
    }

    emblem.rotation.y += 0.03 * dt;
  };

  return { group: root, contactShadow, updateSkin, update };
}

/* ---------- 6 Composite 3D Boss Rigs ---------- */
export interface BossRig {
  group: THREE.Group;
  setKind: (kind: BossKind) => void;
  update: (params: {
    bossX: number;
    bossY: number;
    playerX: number;
    t: number;
    dt: number;
    exposed: boolean;
    stagger: number;
    hurtFlash: number;
    enraged: boolean;
    beam: { x: number; w: number } | null;
    beam2?: { x: number; w: number } | null;
    fx: number;
    fx2?: number;
    firing: number;
    charge: number;
    tx: number;
    txList?: number[];
    tgT: number;
    pull: number;
    repulse?: number;
  }) => void;
}

export function buildBossRig(
  tracker: DisposableTracker,
  isSoftwareGl: boolean
): BossRig {
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  // Common Combat Status Rings around Boss
  const exposedMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.85,
    })
  );
  const exposedRing = new THREE.Mesh(
    trackGeo(tracker, new THREE.TorusGeometry(2.65, 0.06, 8, 40)),
    exposedMat
  );
  bodyRoot.add(exposedRing);

  const shieldMat = trackMat(
    tracker,
    new THREE.MeshBasicMaterial({
      color: 0x7fd4ff,
      wireframe: true,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  const shieldSphere = new THREE.Mesh(
    trackGeo(tracker, new THREE.IcosahedronGeometry(2.55, 1)),
    shieldMat
  );
  bodyRoot.add(shieldSphere);

  const enragedMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xff2d55,
      emissiveIntensity: 1.8,
      transparent: true,
      opacity: 0.85,
    })
  );
  const enragedRing = new THREE.Mesh(
    trackGeo(tracker, new THREE.TorusGeometry(2.95, 0.055, 8, 6)),
    enragedMat
  );
  bodyRoot.add(enragedRing);

  // --- Shared Boss Flash Materials ---
  const flashMaterials: THREE.MeshStandardMaterial[] = [];
  const regFlash = <T extends THREE.MeshStandardMaterial>(m: T): T => {
    flashMaterials.push(m);
    return trackMat(tracker, m);
  };

  /* 1. ORB BOSS (الغول الفضي) */
  const orbGroup = new THREE.Group();
  const orbShellMat = regFlash(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.18 })
  );
  const orbPlateMat = regFlash(
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.48 })
  );
  const orbEyeMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({
      color: 0x7fd4ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.8,
      roughness: 0.15,
    })
  );
  const orbCore = new THREE.Mesh(trackGeo(tracker, new THREE.SphereGeometry(1.45, 24, 24)), orbShellMat);
  orbCore.castShadow = !isSoftwareGl;
  orbGroup.add(orbCore);
  const orbVisor = new THREE.Mesh(
    trackGeo(tracker, new THREE.CylinderGeometry(1.49, 1.49, 0.45, 24)),
    trackMat(tracker, new THREE.MeshStandardMaterial({ color: 0x090d1e, roughness: 0.8, metalness: 0.2 }))
  );
  orbGroup.add(orbVisor);
  const orbEye = new THREE.Mesh(trackGeo(tracker, new THREE.SphereGeometry(0.32, 16, 16)), orbEyeMat);
  orbEye.position.set(0, 0, 1.42);
  orbGroup.add(orbEye);
  const orbRing1 = new THREE.Mesh(trackGeo(tracker, new THREE.TorusGeometry(2.05, 0.08, 10, 36)), orbPlateMat);
  orbRing1.rotation.x = 0.65;
  const orbRing2 = new THREE.Mesh(trackGeo(tracker, new THREE.TorusGeometry(1.88, 0.06, 10, 36)), orbEyeMat);
  orbRing2.rotation.y = 0.75;
  orbGroup.add(orbRing1, orbRing2);
  const satGeo = trackGeo(tracker, new THREE.OctahedronGeometry(0.28, 0));
  const orbSatL = new THREE.Mesh(satGeo, orbEyeMat);
  const orbSatR = new THREE.Mesh(satGeo, orbEyeMat);
  orbGroup.add(orbSatL, orbSatR);
  bodyRoot.add(orbGroup);

  /* 2. COMET BOSS (ملك الشهب) */
  const cometGroup = new THREE.Group();
  const cometCoreMat = regFlash(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.65,
      roughness: 0.55,
      metalness: 0.2,
    })
  );
  const crownMat = regFlash(
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.92, roughness: 0.16 })
  );
  const cometBody = new THREE.Mesh(
    trackGeo(tracker, new THREE.DodecahedronGeometry(1.48, 1)),
    cometCoreMat
  );
  cometGroup.add(cometBody);
  const crownGeo = trackGeo(
    tracker,
    new THREE.ExtrudeGeometry(createCrownShape(), {
      depth: 0.35,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
    })
  );
  crownGeo.center();
  const crownMesh = new THREE.Mesh(crownGeo, crownMat);
  crownMesh.position.set(0, 1.65, 0.15);
  cometGroup.add(crownMesh);
  const crownGem = new THREE.Mesh(
    trackGeo(tracker, new THREE.OctahedronGeometry(0.24, 0)),
    trackMat(tracker, new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 1.5 }))
  );
  crownGem.position.set(0, 1.55, 0.42);
  cometGroup.add(crownGem);
  const cometTailMat = trackMat(
    tracker,
    new THREE.MeshBasicMaterial({ color: 0xff6b35, transparent: true, opacity: 0.65 })
  );
  const cometTail = new THREE.Mesh(trackGeo(tracker, new THREE.ConeGeometry(1.35, 3.2, 16)), cometTailMat);
  cometTail.rotation.x = -Math.PI / 2;
  cometTail.position.set(0, 0.35, -1.9);
  cometGroup.add(cometTail);
  // Angry eyes
  const cEyeMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 1.6 })
  );
  [-0.45, 0.45].forEach((ex) => {
    const e = new THREE.Mesh(trackGeo(tracker, new THREE.SphereGeometry(0.2, 12, 12)), cEyeMat);
    e.position.set(ex, 0.25, 1.32);
    cometGroup.add(e);
  });
  bodyRoot.add(cometGroup);

  /* 3. VOID BOSS (سيد الظلام) */
  const voidGroup = new THREE.Group();
  const voidCoreMat = regFlash(
    new THREE.MeshStandardMaterial({
      color: 0x3b0764,
      emissive: 0x581c87,
      emissiveIntensity: 0.55,
      roughness: 0.32,
      metalness: 0.65,
    })
  );
  const voidBody = new THREE.Mesh(trackGeo(tracker, new THREE.IcosahedronGeometry(1.42, 1)), voidCoreMat);
  voidGroup.add(voidBody);
  // Curved horns via TubeGeometry
  const hornMat = regFlash(
    new THREE.MeshStandardMaterial({ color: 0x0f0720, metalness: 0.75, roughness: 0.25 })
  );
  [-1, 1].forEach((side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.7, 0.9, 0.1),
      new THREE.Vector3(side * 1.45, 1.55, 0.3),
      new THREE.Vector3(side * 1.15, 2.25, 0.15),
    ]);
    const hornGeo = trackGeo(tracker, new THREE.TubeGeometry(curve, 12, 0.18, 8, false));
    voidGroup.add(new THREE.Mesh(hornGeo, hornMat));
  });
  // 5 crimson eyes
  const vEyeMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({ color: 0xff2d55, emissive: 0xff2d55, emissiveIntensity: 2.0 })
  );
  for (let i = -2; i <= 2; i++) {
    const eye = new THREE.Mesh(trackGeo(tracker, new THREE.SphereGeometry(0.14, 10, 10)), vEyeMat);
    eye.position.set(i * 0.34, 0.18 + Math.abs(i) * 0.12, 1.3);
    voidGroup.add(eye);
  }
  // 6 tentacles
  const tentacles: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1;
    const idx = i % 3;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * (0.65 + idx * 0.25), -0.7, 0),
      new THREE.Vector3(side * (1.35 + idx * 0.35), -1.35, -0.2),
      new THREE.Vector3(side * (1.85 + idx * 0.35), -2.05, 0.2),
    ]);
    const tent = new THREE.Mesh(
      trackGeo(tracker, new THREE.TubeGeometry(curve, 12, 0.13, 8, false)),
      voidCoreMat
    );
    voidGroup.add(tent);
    tentacles.push(tent);
  }
  bodyRoot.add(voidGroup);

  /* 4. GOLEM BOSS (الغول الذهبي) */
  const golemGroup = new THREE.Group();
  const golemGoldMat = regFlash(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.22 })
  );
  const golemIronMat = regFlash(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.55 })
  );
  const golemTorso = new THREE.Mesh(trackGeo(tracker, new THREE.CylinderGeometry(1.15, 0.88, 2.2, 6)), golemGoldMat);
  golemGroup.add(golemTorso);
  const golemHead = new THREE.Mesh(trackGeo(tracker, new THREE.BoxGeometry(1.05, 0.85, 0.95)), golemIronMat);
  golemHead.position.set(0, 1.25, 0.1);
  golemGroup.add(golemHead);
  const golemVisor = new THREE.Mesh(
    trackGeo(tracker, new THREE.BoxGeometry(0.85, 0.18, 0.15)),
    vEyeMat
  );
  golemVisor.position.set(0, 1.25, 0.56);
  golemGroup.add(golemVisor);
  const golemReactor = new THREE.Mesh(
    trackGeo(tracker, new THREE.OctahedronGeometry(0.45, 0)),
    orbEyeMat
  );
  golemReactor.position.set(0, 0.15, 0.92);
  golemGroup.add(golemReactor);
  const gauntletGeo = trackGeo(tracker, new THREE.BoxGeometry(0.75, 0.95, 0.75));
  const fistL = new THREE.Mesh(gauntletGeo, golemGoldMat);
  const fistR = new THREE.Mesh(gauntletGeo, golemGoldMat);
  fistL.position.set(-1.95, -0.1, 0.25);
  fistR.position.set(1.95, -0.1, 0.25);
  golemGroup.add(fistL, fistR);
  bodyRoot.add(golemGroup);

  /* 5. VOLCANO BOSS (ملك البراكين) */
  const volcanoGroup = new THREE.Group();
  const basaltMat = regFlash(
    new THREE.MeshStandardMaterial({ color: 0x3f2318, roughness: 0.85, metalness: 0.12 })
  );
  const magmaMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({
      color: 0xff6b2b,
      emissive: 0xff4500,
      emissiveIntensity: 1.8,
      roughness: 0.3,
    })
  );
  const vCone = new THREE.Mesh(trackGeo(tracker, new THREE.ConeGeometry(1.78, 2.35, 8, 1)), basaltMat);
  volcanoGroup.add(vCone);
  const craterRim = new THREE.Mesh(trackGeo(tracker, new THREE.TorusGeometry(0.75, 0.18, 10, 20)), magmaMat);
  craterRim.rotation.x = Math.PI / 2;
  craterRim.position.y = 0.88;
  volcanoGroup.add(craterRim);
  [-0.42, 0.42].forEach((ex) => {
    const ve = new THREE.Mesh(trackGeo(tracker, new THREE.SphereGeometry(0.18, 10, 10)), magmaMat);
    ve.position.set(ex, 0.1, 1.15);
    volcanoGroup.add(ve);
  });
  const magmaRocks: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const rk = new THREE.Mesh(trackGeo(tracker, new THREE.DodecahedronGeometry(0.28, 0)), magmaMat);
    volcanoGroup.add(rk);
    magmaRocks.push(rk);
  }
  bodyRoot.add(volcanoGroup);

  /* 6. BLACK HOLE BOSS (سيد الفراغ) */
  const holeGroup = new THREE.Group();
  const eventHorizon = new THREE.Mesh(
    trackGeo(tracker, new THREE.SphereGeometry(1.18, 24, 24)),
    trackMat(tracker, new THREE.MeshStandardMaterial({ color: 0x020206, roughness: 0.95, metalness: 0.0 }))
  );
  holeGroup.add(eventHorizon);
  const diskColors = [0xffffff, 0xfbbf24, 0xf43f5e, 0xa855f7];
  const accretionRings: THREE.Mesh[] = [];
  diskColors.forEach((col, i) => {
    const rm = trackMat(
      tracker,
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.6,
        transparent: true,
        opacity: 0.82 - i * 0.1,
      })
    );
    const ring = new THREE.Mesh(
      trackGeo(tracker, new THREE.TorusGeometry(1.55 + i * 0.34, 0.055, 8, 40)),
      rm
    );
    ring.rotation.x = 1.05 + i * 0.14;
    ring.rotation.y = i * 0.35;
    holeGroup.add(ring);
    accretionRings.push(ring);
  });
  bodyRoot.add(holeGroup);

  const kindGroups: Record<BossKind, THREE.Group> = {
    orb: orbGroup,
    comet: cometGroup,
    void: voidGroup,
    golem: golemGroup,
    volcano: volcanoGroup,
    hole: holeGroup,
  };

  /* --- 3D Boss Attack Telegraphs & Beams (world coords) --- */
  // Golem warning beam pillars (primary + twin secondary)
  const golemTeleMat = trackMat(
    tracker,
    new THREE.MeshBasicMaterial({ color: 0xff3d5a, transparent: true, opacity: 0.24, depthWrite: false })
  );
  const golemTeleGeo = trackGeo(tracker, new THREE.CylinderGeometry(0.42, 0.42, 17, 14));
  const golemTeleBeam = new THREE.Mesh(golemTeleGeo, golemTeleMat);
  golemTeleBeam.position.y = 8;
  golemTeleBeam.visible = false;
  root.add(golemTeleBeam);

  const golemTeleBeam2 = new THREE.Mesh(golemTeleGeo, golemTeleMat);
  golemTeleBeam2.position.y = 8;
  golemTeleBeam2.visible = false;
  root.add(golemTeleBeam2);

  // Golem active firing lasers (primary + twin secondary)
  const golemFireMat = trackMat(
    tracker,
    new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0.9, depthWrite: false })
  );
  const golemFireGeo = trackGeo(tracker, new THREE.CylinderGeometry(0.68, 0.68, 17.5, 16));
  const golemFireBeam = new THREE.Mesh(golemFireGeo, golemFireMat);
  golemFireBeam.position.y = 8;
  golemFireBeam.visible = false;
  root.add(golemFireBeam);

  const golemFireBeam2 = new THREE.Mesh(golemFireGeo, golemFireMat);
  golemFireBeam2.position.y = 8;
  golemFireBeam2.visible = false;
  root.add(golemFireBeam2);

  // Volcano floor target rings (up to 4 simultaneous eruption targets)
  const volTargetMat = trackMat(
    tracker,
    new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.85, depthWrite: false })
  );
  const volTargetGeo = trackGeo(tracker, new THREE.RingGeometry(0.75, 1.08, 28));
  const volTargetRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const vr = new THREE.Mesh(volTargetGeo, volTargetMat);
    vr.rotation.x = -Math.PI / 2;
    vr.position.y = -0.4;
    vr.visible = false;
    root.add(vr);
    volTargetRings.push(vr);
  }

  // Black Hole vortex pull rings
  const vortexRings: THREE.Mesh[] = [];
  const vortexMat = trackMat(
    tracker,
    new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.45, depthWrite: false })
  );
  for (let i = 0; i < 3; i++) {
    const vr = new THREE.Mesh(trackGeo(tracker, new THREE.TorusGeometry(1.5 + i * 0.9, 0.04, 8, 32)), vortexMat);
    vr.visible = false;
    bodyRoot.add(vr);
    vortexRings.push(vr);
  }

  let activeKind: BossKind = 'orb';
  const setKind = (kind: BossKind) => {
    activeKind = kind;
    (Object.keys(kindGroups) as BossKind[]).forEach((k) => {
      kindGroups[k].visible = k === kind;
    });
  };
  setKind('orb');

  const update: BossRig['update'] = ({
    bossX,
    bossY,
    playerX,
    t,
    dt,
    exposed,
    stagger,
    hurtFlash,
    enraged,
    beam,
    beam2,
    fx,
    fx2,
    firing,
    charge,
    tx,
    txList,
    tgT,
    pull,
    repulse = 0,
  }) => {
    bodyRoot.position.set(bossX, bossY, -0.8);

    const isVuln = exposed || stagger > 0;
    exposedRing.visible = isVuln;
    if (isVuln) {
      exposedRing.rotation.z += 0.04 * dt;
      exposedRing.rotation.x = Math.sin(t * 0.05) * 0.35;
      exposedMat.color.setHex(stagger > 0 ? 0xfbbf24 : 0x34d399);
      exposedMat.emissive.setHex(stagger > 0 ? 0xf59e0b : 0x10b981);
    }
    shieldSphere.visible = !isVuln;
    if (!isVuln) {
      shieldSphere.rotation.y -= 0.015 * dt;
    }
    enragedRing.visible = enraged;
    if (enraged) {
      enragedRing.rotation.z -= 0.06 * dt;
      const sc = 1 + Math.sin(t * 0.2) * 0.08;
      enragedRing.scale.setScalar(sc);
    }

    // Hurt flash or stagger wobble
    const flashBoost = hurtFlash > 0 ? 0.85 : 0;
    flashMaterials.forEach((m) => {
      m.emissiveIntensity = Math.max(m === cometCoreMat || m === voidCoreMat ? 0.5 : 0.05, flashBoost);
      if (hurtFlash > 0) m.emissive.setHex(0xffffff);
      else if (m === cometCoreMat) m.emissive.setHex(0xea580c);
      else if (m === voidCoreMat) m.emissive.setHex(0x581c87);
      else m.emissive.setHex(0x000000);
    });

    if (stagger > 0) {
      bodyRoot.rotation.z = Math.sin(t * 0.35) * 0.22;
    } else {
      bodyRoot.rotation.z = THREE.MathUtils.damp(bodyRoot.rotation.z, 0, 8, dt / 60);
    }

    // Per-boss animations
    if (activeKind === 'orb') {
      orbRing1.rotation.z += 0.035 * dt;
      orbRing2.rotation.x += 0.045 * dt;
      orbEye.position.x = THREE.MathUtils.clamp((playerX - bossX) * 0.08, -0.55, 0.55);
      orbSatL.position.set(Math.cos(t * 0.05) * 2.2, Math.sin(t * 0.05) * 0.7, Math.sin(t * 0.05) * 1.1);
      orbSatR.position.set(
        Math.cos(t * 0.05 + Math.PI) * 2.2,
        Math.sin(t * 0.05 + Math.PI) * 0.7,
        Math.sin(t * 0.05 + Math.PI) * 1.1
      );
    } else if (activeKind === 'comet') {
      cometBody.rotation.y += 0.025 * dt;
      cometBody.rotation.x += 0.015 * dt;
      cometTail.scale.set(1, 0.9 + Math.sin(t * 0.35) * 0.15, 1);
    } else if (activeKind === 'void') {
      voidBody.rotation.y += 0.018 * dt;
      tentacles.forEach((tn, idx) => {
        tn.rotation.z = Math.sin(t * 0.07 + idx) * 0.2;
      });
    } else if (activeKind === 'golem') {
      golemReactor.rotation.y += 0.05 * dt;
      fistL.position.y = -0.1 + Math.sin(t * 0.08) * 0.35;
      fistR.position.y = -0.1 + Math.cos(t * 0.08) * 0.35;
    } else if (activeKind === 'volcano') {
      magmaRocks.forEach((rk, i) => {
        const a = t * 0.045 + (i * Math.PI * 2) / 3;
        rk.position.set(Math.cos(a) * 1.85, 0.65 + Math.sin(t * 0.08 + i) * 0.3, Math.sin(a) * 1.1);
        rk.rotation.x += 0.04 * dt;
      });
    } else if (activeKind === 'hole') {
      accretionRings.forEach((rg, i) => {
        rg.rotation.z += (0.04 + i * 0.015) * (i % 2 === 0 ? 1 : -1) * dt;
      });
    }

    // Attack Telegraphs
    if (beam) {
      golemTeleBeam.visible = true;
      golemTeleBeam.position.x = beam.x;
      golemTeleMat.opacity = 0.2 + 0.15 * Math.sin(t * 0.45);
    } else {
      golemTeleBeam.visible = false;
    }

    if (beam2) {
      golemTeleBeam2.visible = true;
      golemTeleBeam2.position.x = beam2.x;
    } else {
      golemTeleBeam2.visible = false;
    }

    if (firing > 0) {
      golemFireBeam.visible = true;
      golemFireBeam.position.x = fx;
      golemFireMat.opacity = Math.min(1, firing / 6);
      if (fx2 !== undefined && fx2 > -50) {
        golemFireBeam2.visible = true;
        golemFireBeam2.position.x = fx2;
      } else {
        golemFireBeam2.visible = false;
      }
    } else {
      golemFireBeam.visible = false;
      golemFireBeam2.visible = false;
    }

    const showVolTarget = charge > 0 || tgT > 0;
    const targetCount = showVolTarget ? (txList && txList.length > 0 ? Math.min(4, txList.length) : 1) : 0;
    const volPulse = 1 + Math.sin(t * 0.35) * 0.2;
    for (let i = 0; i < volTargetRings.length; i++) {
      if (i < targetCount) {
        volTargetRings[i].visible = true;
        volTargetRings[i].position.x = txList && txList.length > 0 ? txList[i] : tx;
        volTargetRings[i].scale.setScalar(volPulse);
      } else {
        volTargetRings[i].visible = false;
      }
    }

    const activeGravity = pull > 0 || repulse > 0;
    if (repulse > 0) {
      vortexMat.color.setHex(0x38bdf8);
      vortexMat.opacity = 0.55;
    } else {
      vortexMat.color.setHex(0xa855f7);
      vortexMat.opacity = 0.45;
    }
    vortexRings.forEach((vr, i) => {
      vr.visible = activeGravity;
      if (repulse > 0) {
        const cycle = (t * 0.06 + i * 0.33) % 1;
        const sc = 0.55 + cycle * 1.45;
        vr.scale.setScalar(sc);
        vr.position.y = -cycle * 4.2;
      } else if (pull > 0) {
        const cycle = (t * 0.04 + i * 0.33) % 1;
        const sc = 1.6 - cycle * 1.1;
        vr.scale.setScalar(sc);
        vr.position.y = -cycle * 3.5;
      }
    });
  };

  return { group: root, setKind, update };
}

/* ---------- 3D Pooled Item Mesh Factory ---------- */
export interface ItemMeshEntry {
  group: THREE.Group;
  type: ItemType;
  animate: (t: number, dt: number) => void;
}

export class ThreeItemPool {
  private tracker: DisposableTracker;
  private isSoftwareGl: boolean;
  private pool: Record<ItemType, ItemMeshEntry[]>;

  // Shared geometries & materials across pooled items
  private starGeo: THREE.ExtrudeGeometry;
  private heartGeo: THREE.ExtrudeGeometry;
  private shieldGeo: THREE.ExtrudeGeometry;
  private orbShellGeo: THREE.SphereGeometry;
  private gyroRingGeo: THREE.TorusGeometry;
  private rockGeo: THREE.DodecahedronGeometry;
  private coneTailGeo: THREE.ConeGeometry;
  private octaGeo: THREE.OctahedronGeometry;
  private spikeBurstGeo: THREE.OctahedronGeometry;

  private starMat: THREE.MeshStandardMaterial;
  private goldMat: THREE.MeshStandardMaterial;
  private gemWhiteMat: THREE.MeshStandardMaterial;
  private orbShellMat: THREE.MeshPhysicalMaterial;
  private weakCoreMat: THREE.MeshStandardMaterial;
  private bombMat: THREE.MeshStandardMaterial;
  private brassMat: THREE.MeshStandardMaterial;
  private sparkMat: THREE.MeshBasicMaterial;
  private meteorMat: THREE.MeshStandardMaterial;
  private fireMat: THREE.MeshBasicMaterial;
  private batBodyMat: THREE.MeshStandardMaterial;
  private batEyeMat: THREE.MeshStandardMaterial;
  private lavaMat: THREE.MeshStandardMaterial;

  constructor(tracker: DisposableTracker, isSoftwareGl: boolean) {
    this.tracker = tracker;
    this.isSoftwareGl = isSoftwareGl;
    this.pool = {
      star: [],
      gold: [],
      rainbow: [],
      weakcore: [],
      bomb: [],
      meteor: [],
      bat: [],
      lava: [],
      heart: [],
      shield: [],
      slow: [],
      magnet: [],
      x2: [],
      wide: [],
      nuke: [],
    };

    const starShape = createStarShape(0.62, 0.28, 5);
    this.starGeo = trackGeo(
      tracker,
      new THREE.ExtrudeGeometry(starShape, {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.05,
        bevelSegments: 2,
      })
    );
    this.starGeo.center();

    this.heartGeo = trackGeo(
      tracker,
      new THREE.ExtrudeGeometry(createHeartShape(0.38), {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.03,
        bevelSegments: 2,
      })
    );
    this.heartGeo.center();

    this.shieldGeo = trackGeo(
      tracker,
      new THREE.ExtrudeGeometry(createShieldShape(0.38), {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 2,
      })
    );
    this.shieldGeo.center();

    this.orbShellGeo = trackGeo(tracker, new THREE.SphereGeometry(0.62, 18, 18));
    this.gyroRingGeo = trackGeo(tracker, new THREE.TorusGeometry(0.72, 0.045, 8, 28));
    this.rockGeo = trackGeo(tracker, new THREE.DodecahedronGeometry(0.56, 0));
    this.coneTailGeo = trackGeo(tracker, new THREE.ConeGeometry(0.45, 1.15, 12));
    this.octaGeo = trackGeo(tracker, new THREE.OctahedronGeometry(0.42, 0));
    this.spikeBurstGeo = trackGeo(tracker, new THREE.OctahedronGeometry(0.28, 0));

    this.starMat = trackMat(
      tracker,
      new THREE.MeshStandardMaterial({
        color: 0xffe46b,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.45,
        metalness: 0.72,
        roughness: 0.22,
      })
    );
    this.goldMat = trackMat(
      tracker,
      new THREE.MeshStandardMaterial({
        color: 0xffc83d,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.6,
        metalness: 0.94,
        roughness: 0.14,
      })
    );
    this.gemWhiteMat = trackMat(
      tracker,
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfef08a,
        emissiveIntensity: 1.1,
        roughness: 0.15,
      })
    );
    this.orbShellMat = trackMat(
      tracker,
      new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: isSoftwareGl ? 0.3 : 0.36,
        roughness: 0.1,
        metalness: 0.1,
        clearcoat: 1.0,
        depthWrite: false,
      })
    );
    this.weakCoreMat = trackMat(
      tracker,
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xe11d48,
        emissiveIntensity: 1.45,
        metalness: 0.45,
        roughness: 0.2,
      })
    );
    this.bombMat = trackMat(
      tracker,
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.85,
        roughness: 0.28,
      })
    );
    this.brassMat = trackMat(
      tracker,
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        metalness: 0.88,
        roughness: 0.22,
      })
    );
    this.sparkMat = trackMat(
      tracker,
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    this.meteorMat = trackMat(
      tracker,
      new THREE.MeshStandardMaterial({
        color: 0x7c2d12,
        emissive: 0x451a03,
        roughness: 0.88,
        metalness: 0.1,
      })
    );
    this.fireMat = trackMat(
      tracker,
      new THREE.MeshBasicMaterial({
        color: 0xff7b29,
        transparent: true,
        opacity: 0.82,
      })
    );
    this.batBodyMat = trackMat(
      tracker,
      new THREE.MeshStandardMaterial({
        color: 0x7e22ce,
        emissive: 0x581c87,
        emissiveIntensity: 0.45,
        roughness: 0.55,
      })
    );
    this.batEyeMat = trackMat(
      tracker,
      new THREE.MeshStandardMaterial({
        color: 0xff3b5c,
        emissive: 0xff2d55,
        emissiveIntensity: 1.8,
      })
    );
    this.lavaMat = trackMat(
      tracker,
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 1.4,
        roughness: 0.4,
      })
    );
  }

  private createEntry(type: ItemType): ItemMeshEntry {
    const g = new THREE.Group();
    let animate: (t: number, dt: number) => void = (t, dt) => {
      g.rotation.y += 0.04 * dt;
      void t;
    };

    if (type === 'star') {
      const m = new THREE.Mesh(this.starGeo, this.starMat);
      m.castShadow = !this.isSoftwareGl;
      const core = new THREE.Mesh(this.octaGeo, this.gemWhiteMat);
      core.scale.setScalar(0.38);
      g.add(m, core);
      animate = (_t, dt) => {
        g.rotation.y += 0.045 * dt;
        g.rotation.z += 0.02 * dt;
      };
    } else if (type === 'gold') {
      const m = new THREE.Mesh(this.starGeo, this.goldMat);
      m.scale.setScalar(1.18);
      m.castShadow = !this.isSoftwareGl;
      const ring = new THREE.Mesh(this.gyroRingGeo, this.gemWhiteMat);
      ring.scale.setScalar(1.02);
      g.add(m, ring);
      animate = (t, dt) => {
        g.rotation.y += 0.06 * dt;
        ring.rotation.x = t * 0.08;
      };
    } else if (type === 'rainbow') {
      const rMat = trackMat(
        this.tracker,
        new THREE.MeshPhysicalMaterial({
          color: 0x7fd4ff,
          emissive: 0x7dffb0,
          emissiveIntensity: 0.75,
          metalness: 0.5,
          roughness: 0.15,
          clearcoat: 1.0,
        })
      );
      const m = new THREE.Mesh(this.starGeo, rMat);
      m.scale.setScalar(1.22);
      const ring = new THREE.Mesh(this.gyroRingGeo, rMat);
      g.add(m, ring);
      animate = (t, dt) => {
        const hue = (t * 0.015) % 1;
        rMat.color.setHSL(hue, 0.9, 0.62);
        rMat.emissive.setHSL((hue + 0.15) % 1, 0.9, 0.45);
        g.rotation.y += 0.07 * dt;
        ring.rotation.x += 0.09 * dt;
      };
    } else if (type === 'weakcore') {
      const core = new THREE.Mesh(this.octaGeo, this.weakCoreMat);
      core.scale.set(0.95, 1.45, 0.95);
      const r1 = new THREE.Mesh(this.gyroRingGeo, this.goldMat);
      const r2 = new THREE.Mesh(this.gyroRingGeo, this.goldMat);
      r2.rotation.x = Math.PI / 2;
      g.add(core, r1, r2);
      animate = (t, dt) => {
        core.rotation.y += 0.08 * dt;
        r1.rotation.x += 0.07 * dt;
        r2.rotation.y += 0.07 * dt;
        const sc = 1 + Math.sin(t * 0.25) * 0.1;
        g.scale.setScalar(sc);
      };
    } else if (type === 'bomb') {
      const body = new THREE.Mesh(trackGeo(this.tracker, new THREE.SphereGeometry(0.55, 16, 16)), this.bombMat);
      body.castShadow = !this.isSoftwareGl;
      const collar = new THREE.Mesh(trackGeo(this.tracker, new THREE.CylinderGeometry(0.18, 0.22, 0.18, 12)), this.brassMat);
      collar.position.y = 0.54;
      const fuseCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.62, 0),
        new THREE.Vector3(0.18, 0.85, 0.08),
        new THREE.Vector3(0.32, 0.92, 0),
      ]);
      const fuse = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.TubeGeometry(fuseCurve, 8, 0.045, 6, false)),
        this.brassMat
      );
      const spark = new THREE.Mesh(this.octaGeo, this.sparkMat);
      spark.scale.setScalar(0.36);
      spark.position.set(0.34, 0.94, 0);
      g.add(body, collar, fuse, spark);
      animate = (t, dt) => {
        g.rotation.z = Math.sin(t * 0.12) * 0.22;
        g.rotation.y += 0.025 * dt;
        const sc = 0.28 + Math.abs(Math.sin(t * 0.45)) * 0.22;
        spark.scale.setScalar(sc);
      };
    } else if (type === 'meteor') {
      const rock = new THREE.Mesh(this.rockGeo, this.meteorMat);
      rock.castShadow = !this.isSoftwareGl;
      const tail = new THREE.Mesh(this.coneTailGeo, this.fireMat);
      tail.position.y = 0.82;
      const innerTail = new THREE.Mesh(this.coneTailGeo, this.sparkMat);
      innerTail.scale.setScalar(0.55);
      innerTail.position.y = 0.62;
      g.add(rock, tail, innerTail);
      animate = (t, dt) => {
        rock.rotation.x += 0.07 * dt;
        rock.rotation.y += 0.06 * dt;
        tail.scale.y = 0.9 + Math.sin(t * 0.4) * 0.2;
      };
    } else if (type === 'bat') {
      const body = new THREE.Mesh(trackGeo(this.tracker, new THREE.SphereGeometry(0.34, 12, 12)), this.batBodyMat);
      const earGeo = trackGeo(this.tracker, new THREE.ConeGeometry(0.11, 0.28, 6));
      const earL = new THREE.Mesh(earGeo, this.batBodyMat);
      earL.position.set(-0.18, 0.34, 0);
      earL.rotation.z = 0.28;
      const earR = new THREE.Mesh(earGeo, this.batBodyMat);
      earR.position.set(0.18, 0.34, 0);
      earR.rotation.z = -0.28;
      const eyeGeo = trackGeo(this.tracker, new THREE.SphereGeometry(0.065, 8, 8));
      const eyeL = new THREE.Mesh(eyeGeo, this.batEyeMat);
      eyeL.position.set(-0.12, 0.08, 0.31);
      const eyeR = new THREE.Mesh(eyeGeo, this.batEyeMat);
      eyeR.position.set(0.12, 0.08, 0.31);

      const wingGeo = trackGeo(this.tracker, new THREE.BoxGeometry(0.75, 0.28, 0.05));
      wingGeo.translate(0.37, 0, 0);
      const wingR = new THREE.Mesh(wingGeo, this.batBodyMat);
      const wingL = new THREE.Mesh(wingGeo, this.batBodyMat);
      wingL.scale.x = -1;
      g.add(body, earL, earR, eyeL, eyeR, wingL, wingR);
      animate = (t) => {
        const flap = Math.sin(t * 0.35) * 0.65;
        wingR.rotation.z = flap;
        wingL.rotation.z = -flap;
      };
    } else if (type === 'lava') {
      const core = new THREE.Mesh(this.rockGeo, this.lavaMat);
      const crust = new THREE.Mesh(this.octaGeo, this.meteorMat);
      crust.scale.setScalar(1.38);
      g.add(core, crust);
      animate = (_t, dt) => {
        g.rotation.x += 0.06 * dt;
        g.rotation.y += 0.05 * dt;
      };
    } else {
      // Powerups: translucent crystal orb + colored gyro ring + 3D inner glyph
      const puColors: Record<string, number> = {
        heart: 0xff5d8f,
        shield: 0x38bdf8,
        slow: 0x9fe8ff,
        magnet: 0xf43f5e,
        x2: 0xc084fc,
        wide: 0x34d399,
        nuke: 0xf97316,
      };
      const col = puColors[type] ?? 0x7dffb0;
      const accentMat = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 1.2,
          roughness: 0.25,
          metalness: 0.35,
        })
      );
      const shell = new THREE.Mesh(this.orbShellGeo, this.orbShellMat);
      shell.renderOrder = 2;
      const ring = new THREE.Mesh(this.gyroRingGeo, accentMat);
      g.add(shell, ring);

      if (type === 'heart') {
        g.add(new THREE.Mesh(this.heartGeo, accentMat));
      } else if (type === 'shield') {
        g.add(new THREE.Mesh(this.shieldGeo, accentMat));
      } else if (type === 'slow') {
        const barGeo = trackGeo(this.tracker, new THREE.BoxGeometry(0.1, 0.78, 0.1));
        for (let i = 0; i < 3; i++) {
          const b = new THREE.Mesh(barGeo, accentMat);
          b.rotation.z = (i * Math.PI) / 3;
          g.add(b);
        }
      } else if (type === 'magnet') {
        const magCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.26, 0.32, 0),
          new THREE.Vector3(-0.26, -0.15, 0),
          new THREE.Vector3(0, -0.35, 0),
          new THREE.Vector3(0.26, -0.15, 0),
          new THREE.Vector3(0.26, 0.32, 0),
        ]);
        const magMesh = new THREE.Mesh(
          trackGeo(this.tracker, new THREE.TubeGeometry(magCurve, 14, 0.085, 8, false)),
          accentMat
        );
        g.add(magMesh);
      } else if (type === 'x2') {
        const s1 = new THREE.Mesh(this.starGeo, accentMat);
        s1.scale.setScalar(0.45);
        s1.position.set(-0.18, 0.08, 0);
        const s2 = new THREE.Mesh(this.starGeo, this.goldMat);
        s2.scale.setScalar(0.45);
        s2.position.set(0.18, -0.08, 0.06);
        g.add(s1, s2);
      } else if (type === 'wide') {
        const bar = new THREE.Mesh(trackGeo(this.tracker, new THREE.BoxGeometry(0.76, 0.12, 0.12)), accentMat);
        const arrowGeo = trackGeo(this.tracker, new THREE.ConeGeometry(0.16, 0.25, 8));
        const aL = new THREE.Mesh(arrowGeo, accentMat);
        aL.rotation.z = Math.PI / 2;
        aL.position.x = -0.38;
        const aR = new THREE.Mesh(arrowGeo, accentMat);
        aR.rotation.z = -Math.PI / 2;
        aR.position.x = 0.38;
        g.add(bar, aL, aR);
      } else if (type === 'nuke') {
        const sA = new THREE.Mesh(this.spikeBurstGeo, accentMat);
        const sB = new THREE.Mesh(this.spikeBurstGeo, this.goldMat);
        sB.rotation.set(0.6, 0.6, 0.6);
        g.add(sA, sB);
      }

      animate = (t, dt) => {
        g.rotation.y += 0.04 * dt;
        ring.rotation.x = Math.sin(t * 0.08) * 0.85;
        ring.rotation.y += 0.05 * dt;
      };
    }

    return { group: g, type, animate };
  }

  acquire(type: ItemType): ItemMeshEntry {
    const arr = this.pool[type];
    const entry = arr.length > 0 ? arr.pop()! : this.createEntry(type);
    entry.group.visible = true;
    entry.group.scale.setScalar(1);
    entry.group.rotation.set(0, 0, 0);
    return entry;
  }

  release(entry: ItemMeshEntry): void {
    entry.group.visible = false;
    this.pool[entry.type].push(entry);
  }
}

export function getThemeColors(themeId: string): { hue: number; accent: string; bgHex: number } {
  const th = THEMES.find((x) => x.id === themeId) || THEMES[0];
  const c = new THREE.Color().setHSL(th.hue / 360, 0.62, 0.055);
  return { hue: th.hue, accent: th.accent, bgHex: c.getHex() };
}
