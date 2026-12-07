import * as THREE from 'three';
import {
  createProceduralWeaponMaterial,
  createStatTrackBadgeTexture,
  createGloveTexture,
  createC4LcdTexture,
  ANIMATED_RGB_MATERIALS,
} from './skinMaterial.js';
import { AGENT_SKINS, GLOVE_SKINS, SKINS_CATALOG_40 } from './skinsData.js';
import { createGloveHand, latheProfile } from './characterModel3D.js';
import { ALL_KNIVES_CATALOG, buildKnifeMesh } from './matchFlowAndArsenal3D.js';

const ALL_KNIFE_IDS = [
  'karambit',
  'butterfly',
  'm9',
  'm9_bayonet',
  'tactical_knife',
  'flip_knife',
  'gut_knife',
  'huntsman',
  'falchion',
  'shadow_daggers',
  'bowie',
  'gold_knife',
];

export const WEAPONS = {
  // === KNIVES (SLOT 3) ===
  karambit: {
    id: 'karambit',
    name: 'KARAMBIT',
    category: 'Faca',
    slot: 3,
    price: 0,
    team: 'BOTH',
    damage: 45,
    heavyDamage: 90,
    headshotMult: 1.35,
    armorPen: 0.85,
    fireRate: 0.40,
    heavyFireRate: 0.78,
    clipSize: 0,
    reserveMax: 0,
    reloadTime: 0,
    spreadBase: 0,
    recoilPitch: 0.01,
    recoilYaw: 0.01,
    moveSpeed: 7.5,
    pellets: 1,
    range: 2.6,
    automatic: false,
    scopeMode: 'none',
    killReward: 1500,
    adsPose: { x: 0.16, y: -0.18, z: -0.25, rx: 0, ry: 0 },
    desc: 'Lâmina curva tática. Ataque rápido ou pesado letal.',
  },
  butterfly: {
    id: 'butterfly',
    name: 'BUTTERFLY',
    category: 'Faca',
    slot: 3,
    price: 0,
    team: 'BOTH',
    damage: 44,
    heavyDamage: 88,
    headshotMult: 1.35,
    armorPen: 0.85,
    fireRate: 0.39,
    heavyFireRate: 0.78,
    clipSize: 0,
    reserveMax: 0,
    reloadTime: 0,
    spreadBase: 0,
    recoilPitch: 0.01,
    recoilYaw: 0.01,
    moveSpeed: 7.5,
    pellets: 1,
    range: 2.6,
    automatic: false,
    scopeMode: 'none',
    killReward: 1500,
    adsPose: { x: 0.16, y: -0.18, z: -0.25, rx: 0, ry: 0 },
    desc: 'Balisong ágil com giros de inspeção fluidos.',
  },
  m9: {
    id: 'm9',
    name: 'M9 BAYONET',
    category: 'Faca',
    slot: 3,
    price: 0,
    team: 'BOTH',
    damage: 48,
    heavyDamage: 95,
    headshotMult: 1.35,
    armorPen: 0.88,
    fireRate: 0.43,
    heavyFireRate: 0.82,
    clipSize: 0,
    reserveMax: 0,
    reloadTime: 0,
    spreadBase: 0,
    recoilPitch: 0.01,
    recoilYaw: 0.01,
    moveSpeed: 7.45,
    pellets: 1,
    range: 2.7,
    automatic: false,
    scopeMode: 'none',
    killReward: 1500,
    adsPose: { x: 0.16, y: -0.18, z: -0.25, rx: 0, ry: 0 },
    desc: 'Baioneta militar serrilhada de combate.',
  },
  gold_knife: {
    id: 'gold_knife',
    name: 'FACA DOURADA',
    category: 'Faca Final',
    slot: 3,
    price: 0,
    team: 'BOTH',
    damage: 110,
    heavyDamage: 150,
    headshotMult: 1.5,
    armorPen: 1.0,
    fireRate: 0.36,
    heavyFireRate: 0.68,
    clipSize: 0,
    reserveMax: 0,
    reloadTime: 0,
    spreadBase: 0,
    recoilPitch: 0.01,
    recoilYaw: 0.01,
    moveSpeed: 7.8,
    pellets: 1,
    range: 2.8,
    automatic: false,
    scopeMode: 'none',
    killReward: 2000,
    adsPose: { x: 0.16, y: -0.18, z: -0.25, rx: 0, ry: 0 },
    desc: 'Arma final da Corrida Armada. Eliminação instantânea.',
  },
  ...Object.fromEntries(
    ALL_KNIVES_CATALOG
      .filter((k) => !['karambit', 'butterfly'].includes(k.id))
      .map((k) => [
        k.id,
        {
          id: k.id,
          name: k.name.toUpperCase(),
          category: 'Faca',
          slot: 3,
          price: k.price,
          team: 'BOTH',
          damage: k.id === 'bowie' || k.id === 'huntsman' ? 50 : 46,
          heavyDamage: k.id === 'bowie' || k.id === 'huntsman' ? 98 : 92,
          headshotMult: 1.35,
          armorPen: 0.86,
          fireRate: k.id === 'shadow_daggers' || k.id === 'flip_knife' ? 0.37 : 0.42,
          heavyFireRate: 0.80,
          clipSize: 0,
          reserveMax: 0,
          reloadTime: 0,
          spreadBase: 0,
          recoilPitch: 0.01,
          recoilYaw: 0.01,
          moveSpeed: 7.55,
          pellets: 1,
          range: k.id === 'bowie' || k.id === 'm9_bayonet' ? 2.75 : 2.6,
          automatic: false,
          scopeMode: 'none',
          killReward: 1500,
          adsPose: { x: 0.16, y: -0.18, z: -0.25, rx: 0, ry: 0 },
          desc: `${k.name} tática com animação exclusiva ao equipar.`,
        },
      ])
  ),

  // === PISTOLS (SLOT 2) ===
  g22: {
    id: 'g22',
    name: 'G22',
    category: 'Pistola',
    slot: 2,
    price: 200,
    team: 'T',
    damage: 24,
    headshotMult: 3.1,
    armorPen: 0.48,
    fireRate: 0.16,
    clipSize: 20,
    reserveMax: 120,
    reloadTime: 1.65,
    spreadBase: 0.008,
    recoilPitch: 0.017,
    recoilYaw: 0.007,
    moveSpeed: 6.75,
    pellets: 1,
    range: 92,
    automatic: false,
    scopeMode: 'ads',
    killReward: 300,
    adsPose: { x: 0.0, y: -0.062, z: -0.23, rx: 0.005, ry: 0.0 },
    desc: 'Pistola leve T com carregador de 20 balas.',
  },
  usp: {
    id: 'usp',
    name: 'USP-S',
    category: 'Pistola',
    slot: 2,
    price: 200,
    team: 'CT',
    damage: 28,
    headshotMult: 3.35,
    armorPen: 0.54,
    fireRate: 0.18,
    clipSize: 12,
    reserveMax: 48,
    reloadTime: 1.65,
    spreadBase: 0.0045,
    recoilPitch: 0.015,
    recoilYaw: 0.006,
    moveSpeed: 6.75,
    pellets: 1,
    range: 98,
    automatic: false,
    scopeMode: 'ads',
    killReward: 300,
    adsPose: { x: 0.0, y: -0.062, z: -0.23, rx: 0.005, ry: 0.0 },
    desc: 'Pistola CT silenciada de precisão cirúrgica.',
  },
  deagle: {
    id: 'deagle',
    name: 'DESERT EAGLE',
    category: 'Pistola Pesada',
    slot: 2,
    price: 700,
    team: 'BOTH',
    damage: 49,
    headshotMult: 3.3,
    armorPen: 0.88,
    fireRate: 0.38,
    clipSize: 7,
    reserveMax: 35,
    reloadTime: 1.95,
    spreadBase: 0.006,
    recoilPitch: 0.046,
    recoilYaw: 0.018,
    moveSpeed: 6.45,
    pellets: 1,
    range: 112,
    automatic: false,
    scopeMode: 'ads',
    killReward: 300,
    adsPose: { x: 0.0, y: -0.064, z: -0.24, rx: 0.005, ry: 0.0 },
    desc: 'Calibre .50 pesado. Letal com tiro na cabeça.',
  },

  // === SMGs (SLOT 1) ===
  mp7: {
    id: 'mp7',
    name: 'MP7',
    category: 'SMG',
    slot: 1,
    price: 1500,
    team: 'BOTH',
    damage: 23,
    headshotMult: 2.35,
    armorPen: 0.62,
    fireRate: 0.082,
    clipSize: 30,
    reserveMax: 120,
    reloadTime: 1.95,
    spreadBase: 0.013,
    recoilPitch: 0.012,
    recoilYaw: 0.009,
    moveSpeed: 6.6,
    pellets: 1,
    range: 86,
    automatic: true,
    scopeMode: '2x',
    scopeFov: 44,
    killReward: 600,
    adsPose: { x: 0.0, y: -0.072, z: -0.22, rx: 0.0, ry: 0.0 },
    desc: 'SMG compacta com alta cadência e mira 2x.',
  },
  p90: {
    id: 'p90',
    name: 'P90',
    category: 'SMG',
    slot: 1,
    price: 2100,
    team: 'BOTH',
    damage: 21,
    headshotMult: 2.3,
    armorPen: 0.66,
    fireRate: 0.072,
    clipSize: 50,
    reserveMax: 150,
    reloadTime: 2.25,
    spreadBase: 0.014,
    recoilPitch: 0.011,
    recoilYaw: 0.010,
    moveSpeed: 6.5,
    pellets: 1,
    range: 84,
    automatic: true,
    scopeMode: '2x',
    scopeFov: 44,
    killReward: 450,
    adsPose: { x: 0.0, y: -0.094, z: -0.22, rx: 0.0, ry: 0.0 },
    desc: 'Submetralhadora com pente de 50 projéteis.',
  },

  // === SHOTGUN (SLOT 1) ===
  sm1014: {
    id: 'sm1014',
    name: 'SM1014',
    category: 'Escopeta',
    slot: 1,
    price: 1400,
    team: 'BOTH',
    damage: 15,
    headshotMult: 1.75,
    armorPen: 0.54,
    fireRate: 0.56,
    clipSize: 7,
    reserveMax: 35,
    reloadTime: 2.2,
    spreadBase: 0.072,
    recoilPitch: 0.042,
    recoilYaw: 0.018,
    moveSpeed: 6.15,
    pellets: 8,
    range: 20,
    falloffStart: 5.0,
    falloffEnd: 15.0,
    automatic: false,
    scopeMode: 'ads',
    killReward: 900,
    adsPose: { x: 0.0, y: -0.064, z: -0.24, rx: 0.0, ry: 0.0 },
    desc: 'Escopeta tática letal apenas a curta distância.',
  },

  // === RIFLES (SLOT 1) ===
  akr: {
    id: 'akr',
    name: 'AKR',
    category: 'Rifle de Assalto',
    slot: 1,
    price: 2700,
    team: 'T',
    damage: 35,
    headshotMult: 3.6,
    armorPen: 0.78,
    fireRate: 0.102,
    clipSize: 30,
    reserveMax: 90,
    reloadTime: 2.25,
    spreadBase: 0.0075,
    recoilPitch: 0.023,
    recoilYaw: 0.015,
    moveSpeed: 5.95,
    pellets: 1,
    range: 135,
    automatic: true,
    scopeMode: '2x',
    scopeFov: 38,
    killReward: 300,
    adsPose: { x: 0.0, y: -0.068, z: -0.23, rx: 0.0, ry: 0.0 },
    desc: 'Rifle de alto impacto com mira 2x. 1 tiro na cabeça letal.',
  },
  m4a1: {
    id: 'm4a1',
    name: 'M4A1-S',
    category: 'Rifle de Assalto',
    slot: 1,
    price: 3100,
    team: 'CT',
    damage: 31,
    headshotMult: 2.85,
    armorPen: 0.74,
    fireRate: 0.092,
    clipSize: 30,
    reserveMax: 90,
    reloadTime: 2.15,
    spreadBase: 0.0055,
    recoilPitch: 0.018,
    recoilYaw: 0.011,
    moveSpeed: 6.05,
    pellets: 1,
    range: 135,
    automatic: true,
    scopeMode: '2x',
    scopeFov: 38,
    killReward: 300,
    adsPose: { x: 0.0, y: -0.098, z: -0.22, rx: 0.0, ry: 0.0 },
    desc: 'Carabina tática silenciada com mira 2x e recuo suave.',
  },
  m16: {
    id: 'm16',
    name: 'M16',
    category: 'Rifle de Assalto',
    slot: 1,
    price: 3000,
    team: 'BOTH',
    damage: 32,
    headshotMult: 2.95,
    armorPen: 0.75,
    fireRate: 0.095,
    clipSize: 30,
    reserveMax: 90,
    reloadTime: 2.15,
    spreadBase: 0.0058,
    recoilPitch: 0.018,
    recoilYaw: 0.011,
    moveSpeed: 6.0,
    pellets: 1,
    range: 140,
    automatic: true,
    scopeMode: '2x',
    scopeFov: 36,
    killReward: 300,
    adsPose: { x: 0.0, y: -0.106, z: -0.21, rx: 0.0, ry: 0.0 },
    desc: 'Rifle com mira integrada 2x e excelente precisão.',
  },

  // === SNIPER (SLOT 1) ===
  awm: {
    id: 'awm',
    name: 'AWM',
    category: 'Rifle de Precisão',
    slot: 1,
    price: 4750,
    team: 'BOTH',
    damage: 112,
    headshotMult: 3.8,
    armorPen: 0.98,
    fireRate: 1.42,
    clipSize: 5,
    reserveMax: 25,
    reloadTime: 2.65,
    spreadBase: 0.0008,
    unscopedSpread: 0.068,
    recoilPitch: 0.070,
    recoilYaw: 0.018,
    moveSpeed: 5.5,
    pellets: 1,
    range: 195,
    automatic: false,
    scopeMode: '6x',
    scopeFov: 14,
    killReward: 100,
    adsPose: { x: 0.0, y: -0.100, z: -0.22, rx: 0.0, ry: 0.0 },
    desc: 'Luneta 6x de precisão extrema. Abate com 1 disparo.',
  },
};

export const ARMS_RACE_LADDER = [
  'akr',
  'm4a1',
  'm16',
  'mp7',
  'p90',
  'sm1014',
  'awm',
  'deagle',
  'usp',
  'g22',
  'gold_knife',
];

export const UTILITY_ITEMS = [
  { id: 'kevlar', name: 'Colete Kevlar', price: 650, cat: 'Equipamento', desc: '100 de armadura contra disparos.' },
  { id: 'helmet', name: 'Colete + Capacete', price: 1000, cat: 'Equipamento', desc: 'Protege tronco e cabeça.' },
  { id: 'defuse', name: 'Kit de Desarme', price: 400, cat: 'Equipamento CT', team: 'CT', desc: 'Reduz desarme da C4 para 5s.' },
  { id: 'he', name: 'Granada HE', price: 300, cat: 'Granada (Slot 4)', desc: 'Explosão com alto dano em área.' },
  { id: 'smoke', name: 'Granada Smoke', price: 300, cat: 'Granada (Slot 4)', desc: 'Cortina de fumaça tática.' },
  { id: 'flash', name: 'Flashbang', price: 200, cat: 'Granada (Slot 4)', desc: 'Clarão que cega inimigos.' },
];

function clampAngle(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

// =========================================================================
// SCULPTED GEOMETRY HELPERS (ZERO RAW CUBES — CURVED SHAPES + HOLES + LATHE)
// =========================================================================
function createExtrudedProfile(pts, depth, bevel = 0.004, holes = null) {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (p.length === 4) {
      shape.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    } else {
      shape.lineTo(p[0], p[1]);
    }
  }
  shape.closePath();

  if (Array.isArray(holes)) {
    for (const hPts of holes) {
      if (!hPts || hPts.length < 3) continue;
      const hole = new THREE.Path();
      hole.moveTo(hPts[0][0], hPts[0][1]);
      for (let i = 1; i < hPts.length; i++) {
        const hp = hPts[i];
        if (hp.length === 4) {
          hole.quadraticCurveTo(hp[0], hp[1], hp[2], hp[3]);
        } else {
          hole.lineTo(hp[0], hp[1]);
        }
      }
      hole.closePath();
      shape.holes.push(hole);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeBoundingBox();

  // Initial local UVs; later unified across whole weapon by applyUnifiedWeaponSkinUVs
  const bb = geo.boundingBox;
  const posAttr = geo.attributes.position;
  const uvAttr = geo.attributes.uv;
  if (bb && posAttr && uvAttr) {
    const spanZ = Math.max(0.01, bb.max.z - bb.min.z);
    const spanY = Math.max(0.01, bb.max.y - bb.min.y);
    for (let i = 0; i < posAttr.count; i++) {
      const u = 1.0 - (posAttr.getZ(i) - bb.min.z) / spanZ;
      const v = (posAttr.getY(i) - bb.min.y + posAttr.getX(i) * 0.32) / spanY;
      uvAttr.setXY(i, u, v);
    }
    uvAttr.needsUpdate = true;
  }

  geo.computeVertexNormals();
  return geo;
}

function addLatheBarrel(group, profilePairs, mat, segs = 24) {
  const pts = profilePairs.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, segs);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, mat);
  group.add(m);
  return m;
}

function addRibbedCylHandguard(group, zStart, zEnd, baseR, ribCount, mat, ribMat = null) {
  const rMat = ribMat || mat;
  const len = zEnd - zStart;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(baseR, baseR * 0.96, len, 20), mat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.018, -(zStart + len * 0.5));
  group.add(body);
  for (let i = 0; i < ribCount; i++) {
    const rz = zStart + (len * (i + 0.5)) / ribCount;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(baseR * 1.02, 0.0024, 8, 20), rMat);
    rib.position.set(0, 0.018, -rz);
    group.add(rib);
  }
}

function addPicatinnyTeeth(group, zStart, zEnd, yTop, width, mat, step = 0.014) {
  const railBase = new THREE.Mesh(createWeaponBeveledBlock(width, 0.006, Math.max(0.02, zEnd - zStart), 0.0014, 2), mat);
  railBase.position.set(0, yTop, -(zStart + zEnd) * 0.5);
  group.add(railBase);
  for (let z = zStart + 0.007; z <= zEnd - 0.007; z += step) {
    const tooth = new THREE.Mesh(createWeaponBeveledBlock(width * 1.06, 0.0045, step * 0.55, 0.001, 2), mat);
    tooth.position.set(0, yTop + 0.004, -z);
    group.add(tooth);
  }
}

function buildRoundedPistolGrip(mat, length = 0.11, tilt = 0.24) {
  const geo = new THREE.CapsuleGeometry(0.017, length, 8, 16);
  geo.scale(0.88, 1.0, 1.35);
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = tilt;
  return m;
}

function buildTriggerGuard(mat, squared = false) {
  const pts = squared
    ? [
        new THREE.Vector3(0, 0.014, 0.022),
        new THREE.Vector3(0, -0.022, 0.020),
        new THREE.Vector3(0, -0.024, -0.026),
        new THREE.Vector3(0, 0.010, -0.028),
      ]
    : [
        new THREE.Vector3(0, 0.012, 0.020),
        new THREE.Vector3(0, -0.022, 0.012),
        new THREE.Vector3(0, -0.024, -0.024),
        new THREE.Vector3(0, 0.008, -0.032),
      ];
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 16, 0.0042, 10, false);
  return new THREE.Mesh(geo, mat);
}

function createWeaponBeveledBlock(w, h, d, bevel = 0.0022, segs = 3) {
  const b = Math.min(bevel, w * 0.25, h * 0.25, d * 0.25);
  const hw = Math.max(0.0006, w * 0.5 - b);
  const hh = Math.max(0.0006, h * 0.5 - b);
  const r = Math.min(hw * 0.45, hh * 0.45, Math.max(0.001, Math.min(w, h) * 0.18));
  const depth = Math.max(0.001, d - b * 2);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: segs,
    curveSegments: 6,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function buildIronSightPair(weaponRoot, mat, glowMat, rearZ, frontZ, baseY) {
  const rear = new THREE.Mesh(
    createExtrudedProfile([[-rearZ - 0.011, baseY], [-rearZ + 0.008, baseY], [-rearZ + 0.006, baseY + 0.012], [-rearZ - 0.009, baseY + 0.012]], 0.021, 0.0018),
    mat
  );
  weaponRoot.add(rear);
  const front = new THREE.Mesh(
    createExtrudedProfile([[-frontZ - 0.007, baseY], [-frontZ + 0.007, baseY], [-frontZ + 0.005, baseY + 0.013], [-frontZ - 0.005, baseY + 0.013]], 0.0065, 0.0014),
    mat
  );
  weaponRoot.add(front);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 10, 10), glowMat);
  dot.position.set(0, baseY + 0.010, frontZ);
  weaponRoot.add(dot);
}

/**
 * Normalizes UVs in consistent weapon-root space across ALL meshes sharing `skinMat`,
 * so patterned/gradient/artwork skins align cleanly and proportionally without distortion.
 */
function applyUnifiedWeaponSkinUVs(weaponRoot, skinMat) {
  weaponRoot.updateMatrixWorld(true);
  const invRoot = weaponRoot.matrixWorld.clone().invert();
  const skinMeshes = [];
  const overallBox = new THREE.Box3();
  const tmpV = new THREE.Vector3();
  const matLocal = new THREE.Matrix4();

  weaponRoot.traverse((obj) => {
    if (obj.isMesh && obj.material === skinMat && obj.geometry?.attributes?.position) {
      skinMeshes.push(obj);
      matLocal.multiplyMatrices(invRoot, obj.matrixWorld);
      const pos = obj.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        tmpV.fromBufferAttribute(pos, i).applyMatrix4(matLocal);
        overallBox.expandByPoint(tmpV);
      }
    }
  });

  if (skinMeshes.length === 0 || overallBox.isEmpty()) return;
  const spanZ = Math.max(0.04, overallBox.max.z - overallBox.min.z);
  const spanY = Math.max(0.03, overallBox.max.y - overallBox.min.y);

  for (const obj of skinMeshes) {
    matLocal.multiplyMatrices(invRoot, obj.matrixWorld);
    const pos = obj.geometry.attributes.position;
    let uv = obj.geometry.attributes.uv;
    if (!uv) {
      uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
      obj.geometry.setAttribute('uv', uv);
    }
    for (let i = 0; i < pos.count; i++) {
      tmpV.fromBufferAttribute(pos, i).applyMatrix4(matLocal);
      const u = Math.max(0.002, Math.min(0.998, 1.0 - (tmpV.z - overallBox.min.z) / spanZ));
      const v = Math.max(0.002, Math.min(0.998, (tmpV.y - overallBox.min.y + tmpV.x * 0.35) / spanY));
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
  }
}

function buildSculptedWeaponGeometry(weaponId, skinId = 0, isStatTrack = false, statCount = 0) {
  const weaponRoot = new THREE.Group();

  const skinMat = createProceduralWeaponMaterial(skinId, isStatTrack, statCount);
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x161a21, roughness: 0.30, metalness: 0.88 });
  const gunmetal = new THREE.MeshStandardMaterial({ color: 0x2e3642, roughness: 0.28, metalness: 0.86 });
  const steelTrim = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.22, metalness: 0.92 });
  const polymer = new THREE.MeshStandardMaterial({ color: 0x1a1e25, roughness: 0.68, metalness: 0.14 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c3e1a, roughness: 0.56, metalness: 0.08 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd700, roughness: 0.16, metalness: 0.94 });
  const orangeTipMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.38, metalness: 0.25 });
  const amberMagMat = new THREE.MeshStandardMaterial({
    color: 0x6b3e1b,
    roughness: 0.24,
    metalness: 0.18,
    transparent: true,
    opacity: 0.72,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a024, roughness: 0.24, metalness: 0.92 });
  const shellRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.18 });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.06,
    metalness: 0.96,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.32,
  });
  const tritiumMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });

  let magMesh = null;
  let boltMesh = null;
  let butterflyRig = null;
  let knifeRig = null;
  const muzzlePos = new THREE.Vector3(0, 0.025, -0.62);
  const ejectPos = new THREE.Vector3(0.03, 0.038, -0.18);
  const leftGripAnchor = new THREE.Vector3(-0.02, -0.025, -0.34);
  const rightGripAnchor = new THREE.Vector3(0.012, -0.06, -0.08);
  let handMode = 'rifle';

  const isKnife = ALL_KNIFE_IDS.includes(weaponId);

  if (isKnife) {
    handMode = 'knife';
    const bladeMat = weaponId === 'gold_knife' ? goldMat : (skinId > 0 ? skinMat : gunmetal);

    if (weaponId === 'gold_knife') {
      // Gold Knife (Arms Race Final Blade)
      const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.105, 10, 18), polymer);
      handle.rotation.x = Math.PI / 2;
      handle.position.set(0, -0.006, -0.082);
      weaponRoot.add(handle);

      const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 12), goldMat);
      pommel.position.set(0, -0.006, -0.022);
      weaponRoot.add(pommel);

      const guardGeo = createExtrudedProfile([
        [0.138, 0.034], [0.156, 0.034], [0.156, -0.038], [0.138, -0.038]
      ], 0.024, 0.0035);
      weaponRoot.add(new THREE.Mesh(guardGeo, goldMat));

      const bladeGeo = createExtrudedProfile([
        [0.156, 0.019],
        [0.320, 0.019],
        [0.405, 0.0],
        [0.320, -0.019],
        [0.156, -0.019],
      ], 0.0062, 0.0024);
      weaponRoot.add(new THREE.Mesh(bladeGeo, goldMat));
      rightGripAnchor.set(0.015, -0.012, -0.082);
      muzzlePos.set(0, 0.0, -0.41);
    } else {
      const builtKnife = buildKnifeMesh(weaponId, {
        bladeMat: skinId > 0 ? skinMat : null,
        handleMat: (weaponId === 'butterfly' && skinId > 0) ? skinMat : polymer,
        guardMat: darkMetal,
      });
      const knifeHolder = new THREE.Group();
      // Centraliza o cabo em rightGripAnchor e aponta a lâmina (+Z) para frente (-Z no viewmodel)
      knifeHolder.position.set(0.014, -0.008, -0.088);
      knifeHolder.rotation.y = Math.PI;
      knifeHolder.add(builtKnife.mesh);
      weaponRoot.add(knifeHolder);
      knifeRig = builtKnife;
      if (builtKnife.leftHandlePivot && builtKnife.rightHandlePivot) {
        butterflyRig = {
          bladeGroup: builtKnife.mesh,
          handleL: builtKnife.leftHandlePivot,
          handleR: builtKnife.rightHandlePivot,
        };
      }
      rightGripAnchor.set(0.014, -0.008, -0.088);
      muzzlePos.set(0, 0.0, -0.36);
    }
  } else if (weaponId === 'g22') {
    // =========================================================================
    // G22 (GLOCK 22 GEN5 — matches screenshot #4)
    // =========================================================================
    handMode = 'pistol';
    const slideGroup = new THREE.Group();
    const slideGeo = createExtrudedProfile([
      [0.034, 0.014],
      [0.034, 0.046],
      [0.244, 0.046],
      [0.248, 0.040],
      [0.248, 0.014],
    ], 0.031, 0.0042);
    slideGroup.add(new THREE.Mesh(slideGeo, skinMat));

    // Front + Rear vertical grip serrations (Gen5 signature)
    for (const sz of [0.052, 0.060, 0.068, 0.076, 0.084, 0.214, 0.222, 0.230, 0.238]) {
      const rib = new THREE.Mesh(createWeaponBeveledBlock(0.0335, 0.024, 0.0032, 0.0008, 2), darkMetal);
      rib.position.set(0, 0.030, -sz);
      slideGroup.add(rib);
    }
    // Ejection port recess on top-right
    const ejPort = new THREE.Mesh(createWeaponBeveledBlock(0.014, 0.010, 0.036, 0.0012, 2), darkMetal);
    ejPort.position.set(0.009, 0.044, -0.145);
    slideGroup.add(ejPort);
    buildIronSightPair(slideGroup, darkMetal, tritiumMat, -0.046, -0.236, 0.048);
    weaponRoot.add(slideGroup);
    boltMesh = slideGroup;

    // Polymer Frame + Dustcover Accessory Rail + Squared Glock Trigger Guard
    const frameGeo = createExtrudedProfile([
      [0.038, -0.008],
      [0.038, 0.014],
      [0.244, 0.014],
      [0.244, -0.006],
      [0.212, -0.006],
      [0.212, -0.002],
      [0.202, -0.002],
      [0.202, -0.006],
      [0.140, -0.006],
    ], 0.028, 0.003);
    weaponRoot.add(new THREE.Mesh(frameGeo, polymer));

    const tg = buildTriggerGuard(polymer, true);
    tg.position.set(0, -0.014, -0.135);
    weaponRoot.add(tg);
    const trig = new THREE.Mesh(createWeaponBeveledBlock(0.004, 0.018, 0.007, 0.001, 2), darkMetal);
    trig.rotation.x = 0.28;
    trig.position.set(0, -0.013, -0.128);
    weaponRoot.add(trig);

    // Silver Slide Stop & Stippled Glock Grip
    const slideStop = new THREE.Mesh(createWeaponBeveledBlock(0.004, 0.007, 0.014, 0.001, 2), steelTrim);
    slideStop.position.set(-0.016, 0.012, -0.095);
    weaponRoot.add(slideStop);

    const grip = buildRoundedPistolGrip(polymer, 0.098, -0.27);
    grip.position.set(0, -0.056, -0.080);
    weaponRoot.add(grip);

    // Angled Floorplate Extended Mag
    magMesh = new THREE.Mesh(
      createExtrudedProfile([
        [0.068, -0.018], [0.102, -0.018], [0.102, -0.108], [0.108, -0.114], [0.108, -0.122], [0.064, -0.122], [0.064, -0.114], [0.068, -0.108]
      ], 0.021, 0.0028),
      darkMetal
    );
    magMesh.rotation.x = -0.24;
    weaponRoot.add(magMesh);

    addLatheBarrel(weaponRoot, [[0.0085, 0.240], [0.0095, 0.256], [0.005, 0.256]], darkMetal, 18);
    muzzlePos.set(0, 0.028, -0.262);
    ejectPos.set(0.022, 0.042, -0.145);
    rightGripAnchor.set(0.015, -0.056, -0.082);
    leftGripAnchor.set(-0.018, -0.070, -0.090);
  } else if (weaponId === 'usp') {
    // =========================================================================
    // USP-S (HK USP-45 TACTICAL SUPPRESSED — matches screenshot #5)
    // =========================================================================
    handMode = 'pistol';
    const slideGroup = new THREE.Group();
    const slideGeo = createExtrudedProfile([
      [0.036, 0.014],
      [0.036, 0.048],
      [0.240, 0.048],
      [0.246, 0.042],
      [0.246, 0.014],
    ], 0.032, 0.0046);
    slideGroup.add(new THREE.Mesh(slideGeo, skinMat));

    // Rear angled USP serrations & recessed ejection port
    for (let i = 0; i < 7; i++) {
      const rib = new THREE.Mesh(createWeaponBeveledBlock(0.034, 0.024, 0.003, 0.0008, 2), darkMetal);
      rib.position.set(0, 0.030, -(0.048 + i * 0.007));
      rib.rotation.x = 0.14;
      slideGroup.add(rib);
    }
    const ejPort = new THREE.Mesh(createWeaponBeveledBlock(0.015, 0.010, 0.038, 0.001, 2), darkMetal);
    ejPort.position.set(0.009, 0.045, -0.150);
    slideGroup.add(ejPort);
    buildIronSightPair(slideGroup, darkMetal, tritiumMat, -0.048, -0.232, 0.049);
    weaponRoot.add(slideGroup);
    boltMesh = slideGroup;

    // Polymer Frame + HK Rail + Exposed Hammer + Safety Lever + Rounded Trigger Guard
    const frameGeo = createExtrudedProfile([
      [0.040, -0.010],
      [0.040, 0.014],
      [0.240, 0.014],
      [0.240, -0.008],
      [0.140, -0.008],
    ], 0.029, 0.0035);
    weaponRoot.add(new THREE.Mesh(frameGeo, polymer));

    const hammer = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 10, 10), darkMetal);
    hammer.position.set(0, 0.040, -0.030);
    weaponRoot.add(hammer);
    const safety = new THREE.Mesh(createWeaponBeveledBlock(0.005, 0.008, 0.022, 0.001, 2), darkMetal);
    safety.position.set(-0.017, 0.012, -0.056);
    weaponRoot.add(safety);

    const tg = buildTriggerGuard(polymer, false);
    tg.position.set(0, -0.015, -0.140);
    weaponRoot.add(tg);
    const trig = new THREE.Mesh(createWeaponBeveledBlock(0.004, 0.018, 0.006, 0.001, 2), darkMetal);
    trig.rotation.x = 0.25;
    trig.position.set(0, -0.014, -0.132);
    weaponRoot.add(trig);

    const grip = buildRoundedPistolGrip(polymer, 0.102, -0.25);
    grip.position.set(0, -0.056, -0.082);
    weaponRoot.add(grip);

    magMesh = new THREE.Mesh(
      createExtrudedProfile([
        [0.068, -0.018], [0.102, -0.018], [0.102, -0.112], [0.108, -0.118], [0.064, -0.118], [0.068, -0.112]
      ], 0.021, 0.0028),
      darkMetal
    );
    magMesh.rotation.x = -0.22;
    weaponRoot.add(magMesh);

    // Threaded Barrel + Matte Black Tactical Suppressor with Orange Muzzle Rim (Screenshot #5)
    addLatheBarrel(weaponRoot, [
      [0.009, 0.242], [0.009, 0.262],
      [0.0175, 0.265], [0.0175, 0.432], [0.016, 0.434],
    ], darkMetal, 24);
    weaponRoot.children[weaponRoot.children.length - 1].position.set(0, 0.026, 0);

    const orangeCap = addLatheBarrel(weaponRoot, [
      [0.0174, 0.434], [0.0174, 0.452], [0.007, 0.452]
    ], orangeTipMat, 22);
    orangeCap.position.set(0, 0.026, 0);

    muzzlePos.set(0, 0.026, -0.458);
    ejectPos.set(0.022, 0.042, -0.150);
    rightGripAnchor.set(0.015, -0.056, -0.082);
    leftGripAnchor.set(-0.018, -0.072, -0.090);
  } else if (weaponId === 'deagle') {
    // =========================================================================
    // DESERT EAGLE .50 AE (matches screenshot #6)
    // =========================================================================
    handMode = 'pistol';

    // Heavy Polygonal Fixed Barrel Shroud + Top Picatinny Rail + Compensator Ports + Under Rail
    const barrelShroudGeo = createExtrudedProfile([
      [0.145, 0.012],
      [0.145, 0.050],
      [0.326, 0.050],
      [0.336, 0.038],
      [0.336, 0.010],
      [0.145, 0.010],
    ], 0.036, 0.005);
    weaponRoot.add(new THREE.Mesh(barrelShroudGeo, skinMat));

    addPicatinnyTeeth(weaponRoot, 0.152, 0.312, 0.052, 0.022, darkMetal, 0.014);
    addPicatinnyTeeth(weaponRoot, 0.168, 0.305, -0.004, 0.022, darkMetal, 0.015);

    // 4 Angled Front Compensator Gas Ports on both muzzle sides
    for (let i = 0; i < 4; i++) {
      const vent = new THREE.Mesh(createWeaponBeveledBlock(0.038, 0.013, 0.0045, 0.001, 2), darkMetal);
      vent.position.set(0, 0.038, -(0.296 + i * 0.0085));
      vent.rotation.x = 0.25;
      weaponRoot.add(vent);
    }

    // Heavy Rear Slide (Reciprocating boltMesh) + Serrations + Safety + Spur Hammer
    const slideGroup = new THREE.Group();
    const rearSlideGeo = createExtrudedProfile([
      [0.016, 0.014],
      [0.016, 0.050],
      [0.145, 0.050],
      [0.145, 0.014],
    ], 0.036, 0.0048);
    slideGroup.add(new THREE.Mesh(rearSlideGeo, skinMat));

    for (let i = 0; i < 8; i++) {
      const rib = new THREE.Mesh(createWeaponBeveledBlock(0.038, 0.025, 0.0032, 0.0008, 2), darkMetal);
      rib.position.set(0, 0.031, -(0.034 + i * 0.0075));
      rib.rotation.x = 0.22;
      slideGroup.add(rib);
    }
    const thumbSafety = new THREE.Mesh(createWeaponBeveledBlock(0.042, 0.009, 0.018, 0.0015, 2), gunmetal);
    thumbSafety.position.set(0, 0.038, -0.042);
    slideGroup.add(thumbSafety);
    buildIronSightPair(slideGroup, darkMetal, tritiumMat, -0.034, -0.324, 0.052);
    weaponRoot.add(slideGroup);
    boltMesh = slideGroup;

    // Beavertail Frame + Spur Hammer + Squared Heavy Trigger Guard
    const frameGeo = createExtrudedProfile([
      [0.002, 0.006],
      [0.030, 0.015],
      [0.328, 0.015],
      [0.328, -0.002],
      [0.142, -0.004],
      [0.042, -0.004],
    ], 0.030, 0.0035);
    weaponRoot.add(new THREE.Mesh(frameGeo, polymer));

    const hammer = new THREE.Mesh(
      createExtrudedProfile([[-0.002, 0.022], [0.022, 0.044], [0.026, 0.032], [0.018, 0.016]], 0.008, 0.0018),
      darkMetal
    );
    weaponRoot.add(hammer);

    const tg = buildTriggerGuard(polymer, true);
    tg.position.set(0, -0.016, -0.145);
    weaponRoot.add(tg);

    // Sculpted Finger-Grooved Rubber Magnum Grip
    const grip = buildRoundedPistolGrip(polymer, 0.112, -0.22);
    grip.position.set(0, -0.060, -0.082);
    weaponRoot.add(grip);
    for (let fg = 0; fg < 3; fg++) {
      const fRidge = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0042, 8, 16), polymer);
      fRidge.rotation.x = Math.PI / 2 - 0.22;
      fRidge.position.set(0, -0.035 - fg * 0.024, -0.095 + fg * 0.005);
      weaponRoot.add(fRidge);
    }

    magMesh = new THREE.Mesh(
      createExtrudedProfile([[0.064, -0.020], [0.104, -0.020], [0.104, -0.122], [0.064, -0.122]], 0.023, 0.003),
      darkMetal
    );
    magMesh.rotation.x = -0.20;
    weaponRoot.add(magMesh);

    muzzlePos.set(0, 0.030, -0.342);
    ejectPos.set(0.024, 0.044, -0.145);
    rightGripAnchor.set(0.016, -0.060, -0.084);
    leftGripAnchor.set(-0.019, -0.076, -0.092);
  } else if (weaponId === 'mp7') {
    // =========================================================================
    // MP7A1 PDW (matches screenshot #9)
    // =========================================================================
    handMode = 'rifle';

    // Compact Angular MP7 Receiver
    const bodyGeo = createExtrudedProfile([
      [0.018, -0.014],
      [0.018, 0.052],
      [0.342, 0.052],
      [0.362, 0.024],
      [0.352, -0.016],
      [0.210, -0.018],
    ], 0.041, 0.0055);
    weaponRoot.add(new THREE.Mesh(bodyGeo, skinMat));

    // Top Full Picatinny Rail + Side Front Rails + Raised Flip-Up Sights
    addPicatinnyTeeth(weaponRoot, 0.030, 0.335, 0.054, 0.022, darkMetal, 0.014);
    for (const sx of [-0.023, 0.023]) {
      const sRail = new THREE.Mesh(createWeaponBeveledBlock(0.005, 0.014, 0.085, 0.001, 2), darkMetal);
      sRail.position.set(sx, 0.022, -0.292);
      weaponRoot.add(sRail);
    }
    buildIronSightPair(weaponRoot, darkMetal, tritiumMat, -0.050, -0.322, 0.058);

    // Twin Extendable Wireframe Telescoping Stock Rails + Vertical Buttpad (Screenshot #9)
    for (const sx of [-0.017, 0.017]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.21, 10), darkMetal);
      rod.rotation.x = Math.PI / 2;
      rod.position.set(sx, 0.020, 0.088);
      weaponRoot.add(rod);
    }
    const stockPad = new THREE.Mesh(
      createExtrudedProfile([[-0.205, -0.068], [-0.175, -0.060], [-0.175, 0.036], [-0.205, 0.038]], 0.036, 0.004),
      polymer
    );
    weaponRoot.add(stockPad);

    // Angled Pistol Grip + Trigger Guard + Vertical Folding Foregrip
    const grip = buildRoundedPistolGrip(polymer, 0.105, -0.14);
    grip.position.set(0, -0.056, -0.115);
    weaponRoot.add(grip);

    const tg = buildTriggerGuard(polymer, true);
    tg.position.set(0, -0.018, -0.172);
    weaponRoot.add(tg);

    const fg = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.088, 8, 14), polymer);
    fg.position.set(0, -0.060, -0.312);
    weaponRoot.add(fg);

    // Long Curved 40-rd Stick Magazine protruding from inside Pistol Grip
    magMesh = new THREE.Mesh(
      createExtrudedProfile([
        [0.095, -0.025], [0.130, -0.025], [0.142, -0.195], [0.106, -0.198]
      ], 0.022, 0.0032),
      darkMetal
    );
    weaponRoot.add(magMesh);

    boltMesh = new THREE.Mesh(createWeaponBeveledBlock(0.030, 0.012, 0.018, 0.002, 2), gunmetal);
    boltMesh.position.set(0, 0.040, -0.018);
    weaponRoot.add(boltMesh);

    addLatheBarrel(weaponRoot, [
      [0.011, 0.348], [0.011, 0.408], [0.014, 0.415], [0.014, 0.448], [0.007, 0.452]
    ], darkMetal, 20);
    weaponRoot.children[weaponRoot.children.length - 1].position.set(0, 0.020, 0);

    muzzlePos.set(0, 0.020, -0.458);
    ejectPos.set(0.025, 0.032, -0.180);
    leftGripAnchor.set(-0.014, -0.065, -0.312);
    rightGripAnchor.set(0.015, -0.056, -0.115);
  } else if (weaponId === 'p90') {
    // =========================================================================
    // FN P90 BULLPUP (matches screenshot #8 — real thumbhole + translucent amber top mag w/ rounds!)
    // =========================================================================
    handMode = 'rifle';

    const chassisGeo = createExtrudedProfile([
      [-0.140, -0.088],
      [-0.140, 0.028],
      [0.045, 0.048],
      [0.375, 0.048],
      [0.410, 0.020],
      [0.410, -0.018],
      [0.382, -0.020],
      [0.365, -0.048], // front handstop lip
      [0.335, -0.048],
      [0.335, -0.020],
      [0.240, -0.025],
      [0.145, -0.072],
      [0.040, -0.088],
    ], 0.046, 0.006, [
      // Real rear thumbhole cutout
      [[-0.030, -0.052], [0.065, -0.052], [0.082, 0.004], [-0.015, 0.004]],
      // Real front trigger/grip hole
      [[0.175, -0.045], [0.245, -0.045], [0.258, 0.008], [0.185, 0.008]],
    ]);
    weaponRoot.add(new THREE.Mesh(chassisGeo, skinMat));

    // Raised Top Optical Bridge + Picatinny Rail
    const bridgeGeo = createExtrudedProfile([
      [0.205, 0.046], [0.245, 0.095], [0.375, 0.095], [0.392, 0.046]
    ], 0.024, 0.003, [
      [[0.238, 0.054], [0.358, 0.054], [0.366, 0.080], [0.248, 0.080]]
    ]);
    weaponRoot.add(new THREE.Mesh(bridgeGeo, darkMetal));
    addPicatinnyTeeth(weaponRoot, 0.245, 0.372, 0.097, 0.020, darkMetal, 0.014);

    // Translucent Smoked-Amber Horizontal 50-rd Top Magazine + Visible Brass Rounds Inside!
    const magGroup = new THREE.Group();
    const magBody = new THREE.Mesh(
      createExtrudedProfile([[0.042, 0.050], [0.352, 0.050], [0.352, 0.072], [0.042, 0.072]], 0.038, 0.0035),
      amberMagMat
    );
    magGroup.add(magBody);
    for (let b = 0; b < 14; b++) {
      const round = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.028, 8), brassMat);
      round.rotation.z = Math.PI / 2;
      round.position.set(0, 0.061, -(0.065 + b * 0.019));
      magGroup.add(round);
    }
    weaponRoot.add(magGroup);
    magMesh = magGroup;

    // Charging handle knob + Barrel + Stepped Flash Hider w/ Orange Ring
    boltMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.024, 6, 10), gunmetal);
    boltMesh.rotation.z = Math.PI / 2;
    boltMesh.position.set(0.028, 0.028, -0.310);
    weaponRoot.add(boltMesh);

    const p90Barrel = addLatheBarrel(weaponRoot, [
      [0.012, 0.405], [0.012, 0.450], [0.016, 0.458], [0.016, 0.478]
    ], darkMetal, 20);
    p90Barrel.position.set(0, 0.016, 0);
    const p90Tip = addLatheBarrel(weaponRoot, [[0.0155, 0.478], [0.0155, 0.496], [0.008, 0.496]], orangeTipMat, 18);
    p90Tip.position.set(0, 0.016, 0);

    muzzlePos.set(0, 0.016, -0.502);
    ejectPos.set(0.026, 0.024, -0.180);
    leftGripAnchor.set(-0.012, -0.050, -0.285);
    rightGripAnchor.set(0.015, -0.046, -0.135);
  } else if (weaponId === 'sm1014') {
    // =========================================================================
    // SM1014 / XM1014 BENELLI M4 (matches screenshot #7)
    // =========================================================================
    handMode = 'rifle';

    // Telescoping Skeleton Stock + Raised Cheek Rest + Rubber Buttpad
    const bufferTube = addLatheBarrel(weaponRoot, [[0.013, -0.235], [0.013, 0.015]], darkMetal, 16);
    bufferTube.position.set(0, -0.022, 0);
    const cheekRest = new THREE.Mesh(
      createExtrudedProfile([[-0.225, -0.006], [-0.085, 0.010], [-0.085, 0.032], [-0.225, 0.026]], 0.042, 0.005),
      polymer
    );
    weaponRoot.add(cheekRest);
    const buttpad = new THREE.Mesh(
      createExtrudedProfile([[-0.258, -0.082], [-0.232, -0.078], [-0.228, 0.026], [-0.258, 0.026]], 0.044, 0.005),
      polymer
    );
    weaponRoot.add(buttpad);

    // Alloy Receiver + Top Picatinny Rail + Ghost-Ring Rear Sight
    const bodyGeo = createExtrudedProfile([
      [-0.015, -0.024],
      [-0.015, 0.040],
      [0.310, 0.044],
      [0.320, -0.014],
      [0.015, -0.022],
    ], 0.044, 0.006);
    weaponRoot.add(new THREE.Mesh(bodyGeo, skinMat));
    addPicatinnyTeeth(weaponRoot, 0.045, 0.255, 0.047, 0.022, darkMetal, 0.014);

    // Ghost-ring rear sight & tall winged front sight post
    const ghostRing = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0032, 10, 18), darkMetal);
    ghostRing.position.set(0, 0.056, -0.040);
    weaponRoot.add(ghostRing);
    const frontPost = new THREE.Mesh(
      createExtrudedProfile([[0.695, 0.036], [0.728, 0.036], [0.718, 0.064], [0.704, 0.064]], 0.018, 0.002),
      darkMetal
    );
    weaponRoot.add(frontPost);
    const frontDot = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 8, 8), tritiumMat);
    frontDot.position.set(0, 0.058, -0.710);
    weaponRoot.add(frontDot);

    // Steep Ribbed Pistol Grip & Trigger Guard
    const grip = buildRoundedPistolGrip(polymer, 0.105, -0.18);
    grip.position.set(0, -0.056, -0.036);
    weaponRoot.add(grip);
    for (let r = 0; r < 5; r++) {
      const gRib = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0028, 8, 16), darkMetal);
      gRib.rotation.x = Math.PI / 2 - 0.18;
      gRib.position.set(0, -0.034 - r * 0.015, -0.040 + r * 0.002);
      weaponRoot.add(gRib);
    }
    const tg = buildTriggerGuard(darkMetal, false);
    tg.position.set(0, -0.018, -0.095);
    weaponRoot.add(tg);

    // Ribbed Cylindrical Forend Handguard
    addRibbedCylHandguard(weaponRoot, 0.315, 0.515, 0.025, 11, polymer, darkMetal);

    // Full-Length Heavy Shotgun Barrel + Full Underbarrel Magazine Tube + Barrel Clamp
    const topBarrel = addLatheBarrel(weaponRoot, [[0.014, 0.312], [0.014, 0.755], [0.017, 0.762]], darkMetal, 22);
    topBarrel.position.set(0, 0.025, 0);
    const magTube = addLatheBarrel(weaponRoot, [[0.0125, 0.515], [0.0125, 0.725], [0.0145, 0.742], [0.006, 0.748]], gunmetal, 20);
    magTube.position.set(0, -0.006, 0);

    const clamp = new THREE.Mesh(createWeaponBeveledBlock(0.024, 0.048, 0.020, 0.003, 2), darkMetal);
    clamp.position.set(0, 0.010, -0.680);
    weaponRoot.add(clamp);

    // Visible 12G Red+Brass Shell tucked in loading port for reload motion
    const shellGroup = new THREE.Group();
    const shellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.042, 12), shellRedMat);
    shellBody.rotation.x = Math.PI / 2;
    shellGroup.add(shellBody);
    const shellBrass = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.016, 12), brassMat);
    shellBrass.rotation.x = Math.PI / 2;
    shellBrass.position.z = 0.025;
    shellGroup.add(shellBrass);
    shellGroup.position.set(0, -0.014, -0.195);
    weaponRoot.add(shellGroup);
    magMesh = shellGroup;

    boltMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.024, 6, 10), gunmetal);
    boltMesh.rotation.z = Math.PI / 2;
    boltMesh.position.set(0.030, 0.022, -0.190);
    weaponRoot.add(boltMesh);

    muzzlePos.set(0, 0.025, -0.768);
    ejectPos.set(0.026, 0.026, -0.185);
    leftGripAnchor.set(-0.008, -0.036, -0.42);
    rightGripAnchor.set(0.015, -0.056, -0.038);
  } else if (weaponId === 'akr') {
    // =========================================================================
    // AKR (AK-47 / AKM)
    // =========================================================================
    handMode = 'rifle';
    const recGeo = createExtrudedProfile([
      [-0.23, -0.048],
      [-0.04, 0.012],
      [-0.02, 0.052],
      [0.32, 0.050],
      [0.33, -0.012],
      [0.02, -0.016],
      [-0.23, -0.078],
    ], 0.042, 0.006);
    weaponRoot.add(new THREE.Mesh(recGeo, skinMat));

    const akStockMat = skinId > 1 ? skinMat : woodMat;
    const stockPlate = new THREE.Mesh(createExtrudedProfile([[-0.242, -0.080], [-0.228, -0.080], [-0.228, -0.044], [-0.242, -0.044]], 0.042, 0.003), darkMetal);
    weaponRoot.add(stockPlate);

    const hgGeo = createExtrudedProfile([
      [0.33, -0.012], [0.33, 0.044], [0.545, 0.038], [0.545, -0.010],
    ], 0.040, 0.006);
    weaponRoot.add(new THREE.Mesh(hgGeo, akStockMat));

    const grip = buildRoundedPistolGrip(skinId > 1 ? polymer : woodMat, 0.098, -0.26);
    grip.position.set(0, -0.054, -0.052);
    weaponRoot.add(grip);

    const boltHandle = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.026, 6, 10), gunmetal);
    boltHandle.rotation.z = Math.PI / 2;
    boltHandle.position.set(0.032, 0.028, -0.185);
    weaponRoot.add(boltHandle);
    boltMesh = boltHandle;

    const magGeo = createExtrudedProfile([
      [0.19, -0.01], [0.246, -0.01], [0.264, -0.105, 0.305, -0.198], [0.242, -0.208], [0.205, -0.112, 0.19, -0.01],
    ], 0.026, 0.004);
    magMesh = new THREE.Mesh(magGeo, darkMetal);
    weaponRoot.add(magMesh);

    const akBarrel = addLatheBarrel(weaponRoot, [
      [0.011, 0.54], [0.010, 0.56], [0.010, 0.77], [0.014, 0.79], [0.014, 0.82]
    ], darkMetal, 20);
    akBarrel.position.set(0, 0.018, 0);
    const gasTube = addLatheBarrel(weaponRoot, [[0.009, 0.54], [0.009, 0.65]], darkMetal, 14);
    gasTube.position.set(0, 0.036, 0);

    // Hooded front sight block
    const akFrontSight = new THREE.Mesh(
      createExtrudedProfile([[0.720, 0.022], [0.742, 0.022], [0.736, 0.064], [0.724, 0.064]], 0.016, 0.002),
      darkMetal
    );
    weaponRoot.add(akFrontSight);
    buildIronSightPair(weaponRoot, darkMetal, tritiumMat, -0.295, -0.730, 0.050);

    muzzlePos.set(0, 0.018, -0.83);
    ejectPos.set(0.028, 0.034, -0.20);
    leftGripAnchor.set(-0.008, -0.036, -0.43);
    rightGripAnchor.set(0.015, -0.056, -0.055);
  } else if (weaponId === 'm4a1' || weaponId === 'm16') {
    // =========================================================================
    // M16A2 / M4A1 CARBINE (matches screenshots #11 and #12!)
    // =========================================================================
    handMode = 'rifle';
    const isM16 = weaponId === 'm16';

    // Upper & Lower AR Receiver
    const recGeo = createExtrudedProfile([
      [0.00, -0.016],
      [0.00, 0.054],
      [0.290, 0.054],
      [0.295, -0.012],
      [0.020, -0.018],
    ], 0.044, 0.0055);
    weaponRoot.add(new THREE.Mesh(recGeo, skinMat));

    if (isM16) {
      // Fixed Full A2 Triangular Buttstock (Screenshot #11)
      const a2StockGeo = createExtrudedProfile([
        [-0.265, -0.078],
        [-0.265, 0.026],
        [0.002, 0.042],
        [0.002, -0.012],
      ], 0.042, 0.006);
      weaponRoot.add(new THREE.Mesh(a2StockGeo, skinMat));
      const buttplate = new THREE.Mesh(
        createExtrudedProfile([[-0.275, -0.080], [-0.264, -0.080], [-0.264, 0.028], [-0.275, 0.028]], 0.042, 0.003),
        polymer
      );
      weaponRoot.add(buttplate);
    } else {
      // 4-Position Ribbed Telescoping M4 Carbine Stock on Buffer Tube (Screenshot #12)
      const bufTube = addLatheBarrel(weaponRoot, [[0.015, -0.22], [0.015, 0.01]], darkMetal, 16);
      bufTube.position.set(0, 0.026, 0);
      const carbineStock = new THREE.Mesh(
        createExtrudedProfile([
          [-0.245, -0.068],
          [-0.245, 0.044],
          [-0.072, 0.044],
          [-0.072, 0.010],
          [-0.125, 0.002],
          [-0.140, -0.028],
          [-0.205, -0.036],
          [-0.225, -0.068],
        ], 0.040, 0.0045),
        skinMat
      );
      weaponRoot.add(carbineStock);
    }

    // Authentic Arched Carrying Handle with REAL Cutout Opening (Screenshots #11 & #12!)
    const carryHandleGeo = createExtrudedProfile([
      [0.022, 0.054],
      [0.038, 0.096],
      [0.242, 0.096],
      [0.264, 0.054],
    ], 0.022, 0.003, [
      [[0.055, 0.062], [0.225, 0.062], [0.214, 0.082], [0.068, 0.082]]
    ]);
    weaponRoot.add(new THREE.Mesh(carryHandleGeo, darkMetal));
    const rearSightDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.024, 14), gunmetal);
    rearSightDrum.rotation.z = Math.PI / 2;
    rearSightDrum.position.set(0, 0.086, -0.048);
    weaponRoot.add(rearSightDrum);

    // Angled AR Pistol Grip & Trigger Guard
    const grip = buildRoundedPistolGrip(polymer, 0.096, -0.27);
    grip.position.set(0, -0.052, -0.055);
    weaponRoot.add(grip);
    const tg = buildTriggerGuard(polymer, false);
    tg.position.set(0, -0.016, -0.115);
    weaponRoot.add(tg);

    // Curved 30-rd STANAG Magazine
    const magGeo = createExtrudedProfile([
      [0.185, -0.012],
      [0.245, -0.012],
      [0.256, -0.095, 0.274, -0.172],
      [0.216, -0.178],
      [0.198, -0.095, 0.185, -0.012],
    ], 0.024, 0.0035);
    magMesh = new THREE.Mesh(magGeo, darkMetal);
    weaponRoot.add(magMesh);

    // Rear T-Handle Charging Latch
    boltMesh = new THREE.Mesh(createWeaponBeveledBlock(0.034, 0.012, 0.018, 0.002, 2), gunmetal);
    boltMesh.position.set(0, 0.042, 0.006);
    weaponRoot.add(boltMesh);

    // Ribbed Handguard + Iconic Triangular A-Frame Front Sight Base (FSB) + Barrel + Flash Hider
    const hgEnd = isM16 ? 0.595 : 0.495;
    addRibbedCylHandguard(weaponRoot, 0.295, hgEnd, isM16 ? 0.025 : 0.026, isM16 ? 14 : 9, skinId > 1 ? skinMat : polymer, darkMetal);

    const fsbStart = hgEnd + 0.008;
    const fsbEnd = fsbStart + 0.055;
    const fsbGeo = createExtrudedProfile([
      [fsbStart, 0.012],
      [fsbStart + 0.014, 0.088],
      [fsbEnd - 0.018, 0.088],
      [fsbEnd, 0.012],
    ], 0.014, 0.002, [
      [[fsbStart + 0.014, 0.032], [fsbEnd - 0.012, 0.032], [fsbEnd - 0.020, 0.068], [fsbStart + 0.018, 0.068]]
    ]);
    weaponRoot.add(new THREE.Mesh(fsbGeo, darkMetal));
    const fsbPost = new THREE.Mesh(new THREE.SphereGeometry(0.0024, 8, 8), tritiumMat);
    fsbPost.position.set(0, 0.086, -(fsbStart + 0.025));
    weaponRoot.add(fsbPost);

    const muzzleEnd = isM16 ? 0.855 : 0.735;
    const barrelMesh = addLatheBarrel(weaponRoot, [
      [0.010, hgEnd], [0.010, muzzleEnd - 0.045], [0.013, muzzleEnd - 0.042], [0.013, muzzleEnd - 0.005], [0.006, muzzleEnd]
    ], darkMetal, 20);
    barrelMesh.position.set(0, 0.018, 0);

    if (isM16) {
      const m16Tip = addLatheBarrel(weaponRoot, [[0.0132, muzzleEnd - 0.028], [0.0132, muzzleEnd], [0.006, muzzleEnd]], orangeTipMat, 18);
      m16Tip.position.set(0, 0.018, 0);
    }

    muzzlePos.set(0, 0.018, -(muzzleEnd + 0.012));
    ejectPos.set(0.028, 0.036, -0.185);
    leftGripAnchor.set(-0.008, -0.036, isM16 ? -0.45 : -0.40);
    rightGripAnchor.set(0.015, -0.054, -0.056);
  } else if (weaponId === 'awm') {
    // =========================================================================
    // AWM SNIPER RIFLE (matches screenshot #10 — olive-green thumbhole chassis)
    // =========================================================================
    handMode = 'rifle';
    const awmChassisMat = skinId > 1
      ? skinMat
      : new THREE.MeshStandardMaterial({ color: 0x3b5c2d, roughness: 0.48, metalness: 0.22 });

    // 1. Ergonomic Olive-Green Thumbhole Chassis with REAL Cutout Hole
    const chassisGeo = createExtrudedProfile([
      [-0.255, -0.072],
      [-0.255, 0.010],
      [-0.195, 0.012],
      [-0.085, 0.014],
      [-0.045, 0.006],
      [0.050, 0.022],
      [0.455, 0.030],
      [0.468, -0.008],
      [0.050, -0.022],
      [0.005, -0.028],
      [-0.016, -0.078],
      [-0.062, -0.080],
      [-0.082, -0.042],
      [-0.155, -0.054],
      [-0.172, -0.072],
    ], 0.046, 0.006, [
      // Real AWM Thumbhole cutout behind pistol grip!
      [[-0.118, -0.042], [-0.052, -0.046], [-0.044, -0.008], [-0.116, -0.006]],
    ]);
    weaponRoot.add(new THREE.Mesh(chassisGeo, awmChassisMat));

    // Black stock joint band, thick black rubber buttpad & black adjustable cheek riser (Screenshot #10)
    const stockBand = new THREE.Mesh(
      createExtrudedProfile([[-0.134, -0.054], [-0.120, -0.052], [-0.120, 0.014], [-0.134, 0.014]], 0.049, 0.002),
      polymer
    );
    weaponRoot.add(stockBand);
    const buttpad = new THREE.Mesh(
      createExtrudedProfile([[-0.285, -0.076], [-0.254, -0.074], [-0.254, 0.016], [-0.285, 0.016]], 0.046, 0.004),
      polymer
    );
    weaponRoot.add(buttpad);
    const cheekPad = new THREE.Mesh(
      createExtrudedProfile([[-0.220, 0.018], [-0.105, 0.018], [-0.105, 0.036], [-0.220, 0.034]], 0.038, 0.004),
      polymer
    );
    weaponRoot.add(cheekPad);

    // 2. Precision Black Receiver + Bolt-Action Handle
    const receiverGeo = createExtrudedProfile([
      [-0.01, 0.014], [-0.01, 0.054], [0.24, 0.054], [0.25, 0.014],
    ], 0.040, 0.005);
    weaponRoot.add(new THREE.Mesh(receiverGeo, darkMetal));

    boltMesh = new THREE.Group();
    boltMesh.position.set(0.018, 0.036, -0.045);
    const boltBody = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.09, 14), gunmetal);
    boltBody.rotation.x = Math.PI / 2;
    boltBody.position.set(0, 0, -0.035);
    boltMesh.add(boltBody);
    const boltStem = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.042, 10), darkMetal);
    boltStem.rotation.z = -1.15;
    boltStem.position.set(0.020, -0.014, 0);
    boltMesh.add(boltStem);
    const boltKnob = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 14, 14), darkMetal);
    boltKnob.position.set(0.038, -0.024, 0);
    boltMesh.add(boltKnob);
    weaponRoot.add(boltMesh);

    const tg = buildTriggerGuard(darkMetal, false);
    tg.position.set(0, -0.022, -0.030);
    weaponRoot.add(tg);

    // 5-rd Steel Box Magazine
    magMesh = new THREE.Mesh(
      createExtrudedProfile([[0.115, -0.014], [0.202, -0.014], [0.198, -0.088], [0.120, -0.088]], 0.028, 0.0035),
      darkMetal
    );
    weaponRoot.add(magMesh);

    // Heavy Fluted Barrel + Multi-Chamber Rectangular Muzzle Brake
    const awmBarrel = addLatheBarrel(weaponRoot, [
      [0.016, 0.24], [0.0145, 0.48], [0.0135, 0.84],
      [0.021, 0.85], [0.022, 0.87], [0.018, 0.875], [0.022, 0.885], [0.022, 0.92], [0.009, 0.925],
    ], darkMetal, 26);
    awmBarrel.position.set(0, 0.026, 0);

    // Picatinny Rail + Dual Scope Rings + Sniper Scope + Turrets + Lenses
    addPicatinnyTeeth(weaponRoot, 0.015, 0.230, 0.055, 0.022, darkMetal, 0.015);
    for (const ringZ of [-0.065, -0.185]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.006, 12, 24), gunmetal);
      ring.position.set(0, 0.096, ringZ);
      weaponRoot.add(ring);
      const mountBase = new THREE.Mesh(
        createExtrudedProfile([[-ringZ - 0.012, 0.058], [-ringZ + 0.012, 0.058], [-ringZ + 0.010, 0.080], [-ringZ - 0.010, 0.080]], 0.024, 0.002),
        darkMetal
      );
      weaponRoot.add(mountBase);
    }

    const scopeTube = addLatheBarrel(weaponRoot, [
      [0.023, -0.015], [0.024, 0.03], [0.017, 0.06], [0.017, 0.22],
      [0.029, 0.265], [0.030, 0.365], [0.027, 0.37],
    ], darkMetal, 28);
    scopeTube.position.set(0, 0.096, 0);

    const topTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.018, 16), gunmetal);
    topTurret.position.set(0, 0.118, -0.125);
    weaponRoot.add(topTurret);
    const sideTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.018, 16), gunmetal);
    sideTurret.rotation.z = Math.PI / 2;
    sideTurret.position.set(0.022, 0.096, -0.125);
    weaponRoot.add(sideTurret);

    const ocularLens = new THREE.Mesh(new THREE.CircleGeometry(0.019, 24), lensMat);
    ocularLens.position.set(0, 0.096, 0.014);
    weaponRoot.add(ocularLens);
    const objLens = new THREE.Mesh(new THREE.CircleGeometry(0.025, 24), lensMat);
    objLens.rotation.y = Math.PI;
    objLens.position.set(0, 0.096, -0.368);
    weaponRoot.add(objLens);

    muzzlePos.set(0, 0.026, -0.93);
    ejectPos.set(0.034, 0.038, -0.12);
    leftGripAnchor.set(-0.008, -0.042, -0.35);
    rightGripAnchor.set(0.015, -0.048, -0.042);
  } else if (weaponId === 'nade') {
    handMode = 'nade';
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 16), new THREE.MeshStandardMaterial({ color: 0x3b593f, roughness: 0.55, metalness: 0.22 }));
    body.position.set(0, -0.005, -0.22);
    weaponRoot.add(body);
    const spoon = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.04, 16), darkMetal);
    spoon.position.set(0, 0.052, -0.22);
    weaponRoot.add(spoon);
    const pinRing = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 10, 18), goldMat);
    pinRing.position.set(0.018, 0.052, -0.22);
    weaponRoot.add(pinRing);
    rightGripAnchor.set(0.018, -0.014, -0.22);
    muzzlePos.set(0, 0, -0.28);
  }

  // Unified UV normalization across ALL skinned parts so skins fit seamlessly!
  applyUnifiedWeaponSkinUVs(weaponRoot, skinMat);

  // Physical 3D StatTrack LED module on receiver side if StatTrak
  if (isStatTrack && !isKnife && weaponId !== 'nade') {
    const stBoxGeo = createExtrudedProfile([[0.12, 0.01], [0.18, 0.01], [0.18, 0.036], [0.12, 0.036]], 0.008, 0.002);
    const stBox = new THREE.Mesh(stBoxGeo, darkMetal);
    stBox.position.set(-0.024, 0.004, 0);
    weaponRoot.add(stBox);

    const stScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.052, 0.022),
      new THREE.MeshBasicMaterial({ map: createStatTrackBadgeTexture(statCount) })
    );
    stScreen.position.set(-0.029, 0.023, -0.15);
    stScreen.rotation.y = -Math.PI / 2;
    weaponRoot.add(stScreen);
  }

  return { weaponRoot, magMesh, boltMesh, butterflyRig, knifeRig, muzzlePos, ejectPos, leftGripAnchor, rightGripAnchor, handMode };
}

// =========================================================================
// 3D WEAPON SPECIAL EFFECTS SYSTEM (LIGHTNING, MUSIC, SAKURA, DRAGON, CYBER, FIRE, ICE, GALAXY, VOID, TOXIC, HOLO, SOLAR)
// Pooled module-level geometries (sharedGeo = true on meshes) prevent lag & memory leaks on mobile WebGL.
// =========================================================================
let _fxGeoPool = null;
function getFxGeoPool() {
  if (_fxGeoPool) return _fxGeoPool;
  const shardGeo = new THREE.OctahedronGeometry(0.011, 0);
  shardGeo.scale(0.65, 1.35, 0.65);
  const noteHeadGeo = new THREE.SphereGeometry(0.0082, 10, 8);
  noteHeadGeo.scale(1.28, 0.88, 0.52);
  noteHeadGeo.rotateZ(0.28);
  _fxGeoPool = {
    emberGeo: new THREE.OctahedronGeometry(0.0085, 0),
    shardGeo,
    starGeo: new THREE.SphereGeometry(0.0055, 6, 6),
    moteGeo: new THREE.SphereGeometry(0.0068, 6, 6),
    prismGeo: new THREE.OctahedronGeometry(0.0095, 0),
    ringGeo: new THREE.TorusGeometry(0.064, 0.0028, 8, 28),
    ringWideGeo: new THREE.TorusGeometry(0.074, 0.0024, 8, 28),
    noteHeadGeo,
    noteStemGeo: new THREE.CylinderGeometry(0.0015, 0.0015, 0.026, 6),
    noteFlagGeo: new THREE.BoxGeometry(0.0095, 0.0046, 0.0022),
    noteBeamGeo: new THREE.BoxGeometry(0.017, 0.0042, 0.0024),
    petalGeo: new THREE.PlaneGeometry(0.015, 0.0095),
    cyberDiamondGeo: new THREE.OctahedronGeometry(0.0088, 0),
  };
  return _fxGeoPool;
}

function makeSharedFxMesh(geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.userData.sharedGeo = true;
  return m;
}

export function createLightningArcEffect(weaponRoot, colorHex = '#38bdf8', isKnife = false) {
  const fxGroup = new THREE.Group();
  weaponRoot.add(fxGroup);

  const boltColor = new THREE.Color(colorHex);
  const shootMat = new THREE.LineBasicMaterial({
    color: boltColor,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const orbitMat = new THREE.LineBasicMaterial({
    color: boltColor,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const centerZ = isKnife ? -0.22 : -0.26;
  const spanHalf = isKnife ? 0.14 : 0.24;

  // 6 outward shooting bolts that spread sequentially one-by-one from the weapon
  const shootBolts = [];
  for (let i = 0; i < 6; i++) {
    const geo = new THREE.BufferGeometry();
    const pts = new Float32Array(10 * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const outer = new THREE.Line(geo, shootMat);
    const inner = new THREE.Line(geo, coreMat);
    fxGroup.add(outer, inner);
    shootBolts.push({
      geo,
      pts,
      outer,
      inner,
      baseAng: (i / 6) * Math.PI * 2 + 0.35,
      originZ: centerZ + ((i % 3) - 1) * (spanHalf * 0.55),
    });
  }

  // 3 continuous helical lightning arcs orbiting smoothly around the weapon
  const orbitBolts = [];
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.BufferGeometry();
    const pts = new Float32Array(14 * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const outer = new THREE.Line(geo, orbitMat);
    const inner = new THREE.Line(geo, coreMat);
    fxGroup.add(outer, inner);
    orbitBolts.push({ geo, pts, phase: (i / 3) * Math.PI * 2 });
  }

  const flashLight = new THREE.PointLight(boltColor, 0.85, 2.2);
  flashLight.position.set(0, 0.05, centerZ);
  fxGroup.add(flashLight);

  let boostTimer = 1.25;
  const boostDuration = 1.35;
  let elapsed = 0;
  let regenAccum = 0;

  const updateBoltGeometry = (boostNorm) => {
    // 1. Sequential staggered outward shooting bolts (one after another)
    const cycle = (elapsed * 1.65) % 1.8;
    for (let i = 0; i < shootBolts.length; i++) {
      const b = shootBolts[i];
      const localPhase = cycle - i * 0.20;
      const activeWindow = localPhase >= 0 && localPhase <= 0.52;
      const spreadProgress = activeWindow ? Math.min(1, localPhase / 0.24) : 0;
      b.outer.visible = activeWindow;
      b.inner.visible = activeWindow;
      if (!activeWindow) continue;

      const reach = (0.095 + boostNorm * 0.065) * (0.35 + spreadProgress * 0.75);
      const dirAng = b.baseAng + Math.sin(elapsed * 2.1 + i) * 0.25;
      const zTilt = ((i % 2 === 0 ? -1 : 1) * 0.065);
      for (let s = 0; s < 10; s++) {
        const t = s / 9;
        const r = 0.020 + t * reach;
        const jitter = s === 0 ? 0 : (Math.random() - 0.5) * 0.036;
        const a = dirAng + jitter * 4.0;
        b.pts[s * 3] = Math.cos(a) * r;
        b.pts[s * 3 + 1] = 0.02 + Math.sin(a) * r;
        b.pts[s * 3 + 2] = b.originZ + t * zTilt + (Math.random() - 0.5) * 0.025 * t;
      }
      b.geo.attributes.position.needsUpdate = true;
    }

    // 2. Continuous orbiting spirals around weapon barrel/blade
    const spinSpeed = 3.8 + boostNorm * 2.2;
    for (let i = 0; i < orbitBolts.length; i++) {
      const ob = orbitBolts[i];
      const baseR = (isKnife ? 0.044 : 0.056) + boostNorm * 0.014;
      for (let s = 0; s < 14; s++) {
        const t = s / 13;
        const ang = ob.phase + elapsed * spinSpeed + t * Math.PI * 2.1 + (Math.random() - 0.5) * 0.28;
        const rad = baseR + (Math.random() - 0.5) * 0.016;
        ob.pts[s * 3] = Math.cos(ang) * rad;
        ob.pts[s * 3 + 1] = 0.02 + Math.sin(ang) * rad * 0.85;
        ob.pts[s * 3 + 2] = (centerZ + spanHalf) - t * (spanHalf * 2.0);
      }
      ob.geo.attributes.position.needsUpdate = true;
    }
  };

  const trigger = () => {
    boostTimer = boostDuration;
    regenAccum = 0.05;
    updateBoltGeometry(1.0);
  };

  const update = (dt) => {
    elapsed += dt;
    if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - dt);
    const boostNorm = boostTimer / boostDuration;

    regenAccum += dt;
    if (regenAccum > 0.042) {
      regenAccum = 0;
      updateBoltGeometry(boostNorm);
    }

    const flicker = 0.72 + Math.random() * 0.28;
    const baseOpacity = 0.52 + boostNorm * 0.44;
    shootMat.opacity = Math.min(1, baseOpacity * 1.12) * flicker;
    orbitMat.opacity = Math.min(0.95, (0.48 + boostNorm * 0.42) * flicker);
    coreMat.opacity = Math.min(0.95, (0.45 + boostNorm * 0.48) * flicker);
    flashLight.intensity = (0.55 + boostNorm * 2.2) * flicker;
  };

  updateBoltGeometry(0.65);
  return { fxGroup, trigger, update };
}

function build3DMusicNote(geoPool, mat, beamed = false) {
  const g = new THREE.Group();
  const h1 = makeSharedFxMesh(geoPool.noteHeadGeo, mat);
  h1.position.set(0, 0, 0);
  const s1 = makeSharedFxMesh(geoPool.noteStemGeo, mat);
  s1.position.set(0.0075, 0.013, 0);
  g.add(h1, s1);

  if (beamed) {
    const h2 = makeSharedFxMesh(geoPool.noteHeadGeo, mat);
    h2.position.set(0.015, -0.002, 0);
    const s2 = makeSharedFxMesh(geoPool.noteStemGeo, mat);
    s2.position.set(0.0225, 0.011, 0);
    const beam = makeSharedFxMesh(geoPool.noteBeamGeo, mat);
    beam.position.set(0.015, 0.025, 0);
    beam.rotation.z = -0.10;
    g.add(h2, s2, beam);
  } else {
    const flag = makeSharedFxMesh(geoPool.noteFlagGeo, mat);
    flag.position.set(0.0115, 0.0235, 0);
    flag.rotation.z = -0.45;
    g.add(flag);
  }
  return g;
}

export function createWeaponSpecialEffects(weaponRoot, skinMeta, isKnife = false) {
  if (!skinMeta) return null;
  const hasAny = !!(
    skinMeta.hasLightningEffect || skinMeta.hasFireEffect || skinMeta.hasIceEffect ||
    skinMeta.hasGalaxyEffect || skinMeta.hasVoidEffect || skinMeta.hasToxicEffect ||
    skinMeta.hasHoloEffect || skinMeta.hasSolarEffect ||
    skinMeta.hasMusicEffect || skinMeta.hasSakuraEffect ||
    skinMeta.hasDragonAuraEffect || skinMeta.hasCyberMatrixEffect
  );
  if (!hasAny) return null;

  const fxRoot = new THREE.Group();
  weaponRoot.add(fxRoot);
  const geoPool = getFxGeoPool();
  const centerZ = isKnife ? -0.22 : -0.30;
  const spanHalf = isKnife ? 0.14 : 0.24;

  const updaters = [];
  let lightningApi = null;

  if (skinMeta.hasLightningEffect) {
    lightningApi = createLightningArcEffect(weaponRoot, skinMeta.lightningColor || skinMeta.accent || '#38bdf8', isKnife);
    updaters.push((dt) => lightningApi.update(dt));
  }

  if (skinMeta.hasMusicEffect) {
    const notes = [];
    const palette = skinMeta.hasRgbEffect
      ? [0x22d3ee, 0xe879f9, 0xfacc15, 0x38bdf8]
      : [0x22d3ee, 0xf472b6, 0xfacc15, 0xa855f7];
    const noteCount = isKnife ? 7 : 9;
    for (let i = 0; i < noteCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: palette[i % palette.length],
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const noteGroup = build3DMusicNote(geoPool, mat, i % 2 === 1);
      noteGroup.scale.setScalar(isKnife ? 0.92 : 1.05);
      fxRoot.add(noteGroup);
      notes.push({
        group: noteGroup,
        mat,
        ang: (i / noteCount) * Math.PI * 2,
        r: (isKnife ? 0.056 : 0.068) + (i % 2) * 0.014,
        zOffset: ((i % 3) - 1) * spanHalf * 0.58,
        bobPhase: i * 0.9,
      });
    }
    const waveRing = makeSharedFxMesh(
      geoPool.ringGeo,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(skinMeta.accent || '#22d3ee'),
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    waveRing.position.set(0, 0.02, centerZ);
    fxRoot.add(waveRing);
    let t = 0;
    updaters.push((dt) => {
      t += dt;
      const beat = 1.0 + 0.14 * Math.abs(Math.sin(t * 5.2));
      waveRing.scale.set(beat, beat, 1);
      waveRing.rotation.x = Math.PI * 0.42 + Math.sin(t * 1.8) * 0.25;
      waveRing.rotation.y += dt * 1.4;
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        n.ang += dt * 1.75;
        const yWave = Math.sin(t * 4.4 + n.bobPhase) * 0.026;
        n.group.position.set(
          Math.cos(n.ang) * n.r,
          0.025 + Math.sin(n.ang) * (n.r * 0.45) + yWave,
          centerZ + n.zOffset + Math.cos(t * 1.8 + n.bobPhase) * 0.025
        );
        n.group.rotation.y = -n.ang + Math.PI * 0.5;
        n.group.rotation.z = Math.sin(t * 3.5 + n.bobPhase) * 0.16;
        if (skinMeta.hasRgbEffect) {
          n.mat.color.setHSL((t * 0.45 + i * 0.11) % 1, 0.95, 0.65);
        }
      }
    });
  }

  if (skinMeta.hasSakuraEffect) {
    const petals = [];
    const petalCount = isKnife ? 10 : 14;
    for (let i = 0; i < petalCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xfce7f3 : i % 2 === 0 ? 0xf9a8d4 : 0xf472b6,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const m = makeSharedFxMesh(geoPool.petalGeo, mat);
      fxRoot.add(m);
      petals.push({
        mesh: m,
        mat,
        ang: (i / petalCount) * Math.PI * 2,
        r: 0.048 + (i % 3) * 0.018,
        zBase: centerZ + ((i % 5) - 2) * spanHalf * 0.42,
        phase: Math.random() * Math.PI * 2,
        speed: 1.0 + (i % 3) * 0.32,
      });
    }
    let t = 0;
    updaters.push((dt) => {
      t += dt;
      for (const p of petals) {
        p.ang += dt * p.speed;
        const drift = Math.sin(t * 2.1 + p.phase) * 0.024;
        p.mesh.position.set(
          Math.cos(p.ang) * p.r,
          0.025 + Math.sin(p.ang * 1.2 + p.phase) * 0.045 + drift,
          p.zBase + Math.cos(t * 1.4 + p.phase) * 0.03
        );
        p.mesh.rotation.set(t * 2.4 + p.phase, p.ang, t * 1.9);
      }
    });
  }

  if (skinMeta.hasDragonAuraEffect) {
    const rMat1 = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });
    const rMat2 = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false });
    const dr1 = makeSharedFxMesh(geoPool.ringGeo, rMat1);
    const dr2 = makeSharedFxMesh(geoPool.ringWideGeo, rMat2);
    dr1.position.set(0, 0.02, centerZ);
    dr2.position.set(0, 0.02, centerZ);
    fxRoot.add(dr1, dr2);

    const sparks = [];
    for (let i = 0; i < 10; i++) {
      const sMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfde047 : 0xf97316,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const m = makeSharedFxMesh(geoPool.emberGeo, sMat);
      fxRoot.add(m);
      sparks.push({ mesh: m, mat: sMat, ang: (i / 10) * Math.PI * 2, z: centerZ + ((i % 4) - 1.5) * spanHalf * 0.45 });
    }
    let t = 0;
    updaters.push((dt) => {
      t += dt;
      dr1.rotation.x += dt * 2.1;
      dr1.rotation.y += dt * 2.6;
      dr2.rotation.y -= dt * 2.2;
      dr2.rotation.z += dt * 1.9;
      for (let i = 0; i < sparks.length; i++) {
        const sp = sparks[i];
        sp.ang += dt * 3.1;
        sp.mesh.position.set(Math.cos(sp.ang) * 0.058, 0.02 + Math.sin(sp.ang) * 0.058, sp.z + Math.sin(t * 3 + i) * 0.02);
        sp.mesh.rotation.y += dt * 4;
      }
    });
  }

  if (skinMeta.hasCyberMatrixEffect) {
    const glyphs = [];
    const cyberMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false });
    const cRing = makeSharedFxMesh(geoPool.ringGeo, cyberMat);
    cRing.position.set(0, 0.02, centerZ);
    fxRoot.add(cRing);
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x22d3ee : 0xc084fc,
        wireframe: true,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const m = makeSharedFxMesh(geoPool.cyberDiamondGeo, mat);
      fxRoot.add(m);
      glyphs.push({ mesh: m, ang: (i / 8) * Math.PI * 2, z: centerZ + ((i % 4) - 1.5) * spanHalf * 0.42 });
    }
    let t = 0;
    updaters.push((dt) => {
      t += dt;
      cRing.rotation.z += dt * 2.4;
      cRing.rotation.x = Math.sin(t * 1.4) * 0.7;
      for (const gl of glyphs) {
        gl.ang += dt * 2.1;
        gl.mesh.position.set(Math.cos(gl.ang) * 0.058, 0.02 + Math.sin(gl.ang) * 0.058, gl.z);
        gl.mesh.rotation.set(t * 3.2, gl.ang, 0);
      }
    });
  }

  if (skinMeta.hasFireEffect) {
    const embers = [];
    for (let i = 0; i < 14; i++) {
      const col = i % 3 === 0 ? 0xfef08a : i % 2 === 0 ? 0xff6d00 : 0xef4444;
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
      const m = makeSharedFxMesh(geoPool.emberGeo, mat);
      fxRoot.add(m);
      embers.push({ mesh: m, mat, phase: Math.random(), z: centerZ + (Math.random() - 0.5) * spanHalf * 2, x: (Math.random() - 0.5) * 0.055, speed: 0.75 + Math.random() * 0.9 });
    }
    const fireLight = new THREE.PointLight(0xff6d00, 0.85, 1.8);
    fireLight.position.set(0, 0.04, centerZ);
    fxRoot.add(fireLight);
    let t = 0;
    updaters.push((dt) => {
      t += dt;
      fireLight.intensity = 0.65 + 0.40 * Math.sin(t * 14);
      for (const e of embers) {
        e.phase = (e.phase + dt * e.speed) % 1;
        e.mesh.position.set(e.x + Math.sin(t * 6 + e.phase * 8) * 0.012, -0.01 + e.phase * 0.13, e.z);
        e.mesh.rotation.y += dt * 4;
        const s = Math.sin(e.phase * Math.PI);
        e.mesh.scale.setScalar(0.5 + s * 0.9);
        e.mat.opacity = s * 0.9;
      }
    });
  }

  if (skinMeta.hasIceEffect) {
    const shards = [];
    for (let i = 0; i < 9; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0xe0f2fe : 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.9,
        roughness: 0.1,
        metalness: 0.8,
        transparent: true,
        opacity: 0.88,
      });
      const m = makeSharedFxMesh(geoPool.shardGeo, mat);
      fxRoot.add(m);
      shards.push({ mesh: m, ang: (i / 9) * Math.PI * 2, z: centerZ + ((i % 3) - 1) * spanHalf * 0.55, r: 0.048 + (i % 2) * 0.018 });
    }
    let t = 0;
    updaters.push((dt) => {
      t += dt;
      for (const sh of shards) {
        sh.ang += dt * 1.9;
        sh.mesh.position.set(Math.cos(sh.ang) * sh.r, 0.02 + Math.sin(sh.ang) * sh.r, sh.z + Math.sin(t * 2 + sh.ang) * 0.02);
        sh.mesh.rotation.set(t * 2, sh.ang, t);
      }
    });
  }

  if (skinMeta.hasGalaxyEffect) {
    const stars = [];
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0x22d3ee : i % 2 === 0 ? 0xe879f9 : 0xffffff,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const m = makeSharedFxMesh(geoPool.starGeo, mat);
      fxRoot.add(m);
      stars.push({ mesh: m, ang: (i / 14) * Math.PI * 2, r: 0.052 + (i % 3) * 0.016, z: centerZ + (Math.random() - 0.5) * spanHalf * 1.8 });
    }
    const nebulaRing = makeSharedFxMesh(
      geoPool.ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    nebulaRing.position.set(0, 0.02, centerZ);
    fxRoot.add(nebulaRing);
    updaters.push((dt) => {
      nebulaRing.rotation.x += dt * 1.6;
      nebulaRing.rotation.y += dt * 2.1;
      for (const st of stars) {
        st.ang += dt * 1.4;
        st.mesh.position.set(Math.cos(st.ang) * st.r, 0.02 + Math.sin(st.ang) * st.r * 0.75, st.z);
      }
    });
  }

  if (skinMeta.hasVoidEffect) {
    const ringMat1 = new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
    const ringMat2 = new THREE.MeshBasicMaterial({ color: 0x7e22ce, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false });
    const r1 = makeSharedFxMesh(geoPool.ringGeo, ringMat1);
    const r2 = makeSharedFxMesh(geoPool.ringWideGeo, ringMat2);
    r1.position.set(0, 0.02, centerZ);
    r2.position.set(0, 0.02, centerZ);
    fxRoot.add(r1, r2);
    updaters.push((dt) => {
      r1.rotation.x += dt * 2.8;
      r1.rotation.y += dt * 1.9;
      r2.rotation.y -= dt * 2.6;
      r2.rotation.z += dt * 2.1;
    });
  }

  if (skinMeta.hasToxicEffect) {
    const motes = [];
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xa3e635 : 0x22c55e, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
      const m = makeSharedFxMesh(geoPool.moteGeo, mat);
      fxRoot.add(m);
      motes.push({ mesh: m, mat, phase: Math.random(), x: (Math.random() - 0.5) * 0.055, z: centerZ + (Math.random() - 0.5) * spanHalf * 1.7 });
    }
    let t = 0;
    updaters.push((dt) => {
      t += dt;
      for (const mt of motes) {
        mt.phase = (mt.phase + dt * 0.68) % 1;
        mt.mesh.position.set(mt.x + Math.cos(t * 4 + mt.phase * 6) * 0.01, -0.02 + mt.phase * 0.11, mt.z);
        mt.mat.opacity = Math.sin(mt.phase * Math.PI) * 0.88;
      }
    });
  }

  if (skinMeta.hasHoloEffect) {
    const prisms = [];
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false });
      const m = makeSharedFxMesh(geoPool.prismGeo, mat);
      fxRoot.add(m);
      prisms.push({ mesh: m, mat, ang: (i / 8) * Math.PI * 2, z: centerZ + ((i % 4) - 1.5) * spanHalf * 0.4 });
    }
    let t = 0;
    updaters.push((dt) => {
      t += dt;
      for (let i = 0; i < prisms.length; i++) {
        const pr = prisms[i];
        pr.ang += dt * 2.2;
        pr.mat.color.setHSL((t * 0.45 + i * 0.12) % 1, 0.95, 0.62);
        pr.mesh.position.set(Math.cos(pr.ang) * 0.056, 0.02 + Math.sin(pr.ang) * 0.056, pr.z);
        pr.mesh.rotation.set(t * 3, pr.ang, t * 2);
      }
    });
  }

  if (skinMeta.hasSolarEffect) {
    const corona = makeSharedFxMesh(
      geoPool.ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    corona.position.set(0, 0.02, centerZ);
    fxRoot.add(corona);
    const flares = [];
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfde047 : 0xf97316, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
      const m = makeSharedFxMesh(geoPool.starGeo, mat);
      fxRoot.add(m);
      flares.push({ mesh: m, ang: (i / 10) * Math.PI * 2, z: centerZ + ((i % 3) - 1) * spanHalf * 0.5 });
    }
    updaters.push((dt) => {
      corona.rotation.x += dt * 1.8;
      corona.rotation.z += dt * 2.4;
      for (const fl of flares) {
        fl.ang += dt * 2.6;
        fl.mesh.position.set(Math.cos(fl.ang) * 0.060, 0.02 + Math.sin(fl.ang) * 0.060, fl.z);
      }
    });
  }

  return {
    fxRoot,
    trigger: () => lightningApi?.trigger(),
    update: (dt) => {
      for (let i = 0; i < updaters.length; i++) updaters[i](dt);
    },
  };
}

// =========================================================================
// ARTICULATED SCULPTED LATHE ARMS + buildDetailedGloveHand (ZERO BALL JOINTS)
// =========================================================================
function buildArticulatedArm(charPalette, isRight, gloveSkin = null, agentSkin = null, handMode = 'rifle') {
  const palette = charPalette || AGENT_SKINS[0].palette;
  const archetype = agentSkin?.archetype || '';
  const coversHands = !!agentSkin?.coversHands;
  const isLeft = !isRight;

  // Skins completas que cobrem as mãos ocultam a luva customizada e usam a própria mão/armadura da skin
  const effectiveGlove = (coversHands || !gloveSkin) ? {
    id: 'skin_integrated',
    primary: palette.gloves || palette.suit || '#1e293b',
    accent: palette.gloveAccent || palette.visor || '#38bdf8',
    knuckle: palette.vest || '#0f172a',
  } : gloveSkin;

  const isHulk = archetype === 'hulk';
  const isDino = archetype === 'dinossauro';
  const isBareMonsterSkin = coversHands && (isHulk || isDino);
  const isIronman = archetype === 'ironman';
  const isRgbGlove = !coversHands && !!effectiveGlove.hasRgbEffect;
  const isStormGlove = !coversHands && !!effectiveGlove.hasDarkStormEffect;

  const gloveTex = createGloveTexture(effectiveGlove);

  const sleeveColor = isHulk ? (palette.skin || '#388e3c') : palette.suit;
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: sleeveColor,
    roughness: isIronman ? 0.24 : archetype === 'symbiote' ? 0.22 : 0.72,
    metalness: isIronman ? 0.85 : archetype === 'symbiote' ? 0.35 : 0.14,
  });
  const gloveMat = isBareMonsterSkin
    ? new THREE.MeshStandardMaterial({ color: isDino ? (palette.suit || '#15803d') : (palette.skin || '#388e3c'), roughness: 0.62, metalness: 0.08 })
    : new THREE.MeshStandardMaterial({
        map: coversHands ? null : gloveTex,
        color: coversHands ? (palette.gloves || palette.suit) : 0xffffff,
        roughness: isIronman ? 0.20 : archetype === 'symbiote' ? 0.20 : 0.38,
        metalness: isIronman ? 0.88 : coversHands ? 0.22 : 0.28,
      });
  const trimMat = new THREE.MeshStandardMaterial({
    color: effectiveGlove.knuckle || '#0f172a',
    roughness: 0.48,
    metalness: 0.35,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: effectiveGlove.accent,
    roughness: 0.28,
    metalness: 0.60,
    emissive: (isRgbGlove || isIronman)
      ? new THREE.Color(effectiveGlove.accent)
      : isStormGlove
        ? new THREE.Color('#9333ea')
        : new THREE.Color(0x000000),
    emissiveIntensity: isRgbGlove ? 0.88 : isIronman ? 0.55 : isStormGlove ? 0.52 : 0,
    userData: isRgbGlove ? { isRgbMat: true } : {},
  });
  if (isRgbGlove) {
    ANIMATED_RGB_MATERIALS.add(accentMat);
  }

  const armRoot = new THREE.Group();
  const shoulderOrigin = new THREE.Vector3(isRight ? 0.235 : -0.225, -0.275, 0.22);

  const armR = isHulk ? 0.052 : 0.041;
  const upperArmGroup = new THREE.Group();
  const upperGeo = latheProfile(
    [
      [0.008, -armR * 0.40],
      [armR * 0.94, -armR * 0.15],
      [armR * 1.04, 0.04],
      [armR * 0.96, 0.16],
      [armR * 0.90, 0.26],
      [armR * 0.78, 0.26 + armR * 0.28],
      [0.008, 0.26 + armR * 0.42],
    ],
    20
  );
  const upperMesh = new THREE.Mesh(upperGeo, sleeveMat);
  upperArmGroup.add(upperMesh);
  armRoot.add(upperArmGroup);

  const foreArmGroup = new THREE.Group();
  const foreGeo = latheProfile(
    [
      [0.008, -armR * 0.45],
      [armR * 0.82, -armR * 0.20],
      [armR * 0.90, 0.0],
      [armR * 0.80, 0.14],
      [armR * 0.70, 0.246],
      [0.008, 0.256],
    ],
    20
  );
  const foreMesh = new THREE.Mesh(foreGeo, sleeveMat);
  foreArmGroup.add(foreMesh);
  armRoot.add(foreArmGroup);

  // Sculpted 3D Glove Hand (armRoot space: -Z forward to muzzle, +Z back to camera, +Y up)
  const handMount = new THREE.Group();
  const rightHandNode = new THREE.Group();
  const handRoll = new THREE.Group();
  const rollZ = isRight
    ? Math.PI * 0.44
    : (handMode === 'pistol' ? -Math.PI * 0.40 : -Math.PI * 0.20);
  handRoll.rotation.z = rollZ;

  const gloveApi = createGloveHand({
    isLeft,
    gloveId: effectiveGlove.id || 'tactical_default',
    scale: isHulk ? 0.92 : 0.98,
    gloveSkin: effectiveGlove,
    gloveMat,
    accentMat,
    knuckleMat: trimMat,
    isHulk,
    isDino,
    coversHands,
  });
  // Rotate +PI/2 around X:
  // local -Y (fingers) -> -Z (forward along barrel)
  // local +Y (cuff at y=0) -> +Z (backward onto forearm)
  // local -Z (palm face) -> +Y (upward into bottom of handguard/grip)
  // local +Z (dorsum) -> -Y (downward)
  const palmOffsetY = isRight ? -0.014 : -0.015;
  const wristCuffZ = 0.076;
  gloveApi.group.rotation.x = Math.PI / 2;
  gloveApi.group.position.set(0, palmOffsetY, wristCuffZ);
  handRoll.add(gloveApi.group);
  rightHandNode.add(handRoll);
  handMount.add(rightHandNode);
  armRoot.add(handMount);

  const setGripPose = (gripAmount = 0.78) => {
    gloveApi.setGrip(gripAmount);
  };
  setGripPose(0.78);

  const _up = new THREE.Vector3(0, 1, 0);
  const _dir = new THREE.Vector3();
  const _dirNorm = new THREE.Vector3();
  const _palmPos = new THREE.Vector3();
  const _cuffPos = new THREE.Vector3();
  const _elbowPos = new THREE.Vector3();
  // Offset of cuff center inside handRoll rotated to handMount space
  const cuffLocalX = -palmOffsetY * Math.sin(rollZ);
  const cuffLocalY = palmOffsetY * Math.cos(rollZ);
  const cuffLocalZ = wristCuffZ - 0.008;

  const poseToWrist = (wristTarget) => {
    const wx = clampAngle(wristTarget.x, -0.35, 0.35);
    const wy = clampAngle(wristTarget.y, -0.36, 0.14);
    const wz = clampAngle(wristTarget.z, -0.62, -0.02);
    _palmPos.set(wx, wy, wz);

    // Subtle natural wrist yaw/pitch angled slightly inward along weapon (NOT Group.lookAt which flips +Z!)
    const yawWrist = isRight ? -0.10 : 0.14;
    const pitchWrist = 0.04;
    handMount.position.copy(_palmPos);
    handMount.rotation.set(pitchWrist, yawWrist, 0);

    // Compute exact cuff center in armRoot coordinates so forearm inserts cleanly into the wrist collar
    const cosY = Math.cos(yawWrist);
    const sinY = Math.sin(yawWrist);
    _cuffPos.set(
      wx + cuffLocalX * cosY + cuffLocalZ * sinY,
      wy + cuffLocalY - cuffLocalZ * Math.sin(pitchWrist),
      wz - cuffLocalX * sinY + cuffLocalZ * cosY
    );

    _elbowPos.addVectors(shoulderOrigin, _cuffPos).multiplyScalar(0.5);
    _elbowPos.y = clampAngle(_elbowPos.y - 0.09, -0.48, -0.05);
    _elbowPos.x += isRight ? 0.075 : -0.075;

    _dir.subVectors(_elbowPos, shoulderOrigin);
    const uLen = Math.max(0.06, _dir.length());
    _dirNorm.copy(_dir).divideScalar(uLen);
    upperArmGroup.position.copy(shoulderOrigin);
    upperArmGroup.quaternion.setFromUnitVectors(_up, _dirNorm);
    upperMesh.scale.y = uLen / 0.26;

    _dir.subVectors(_cuffPos, _elbowPos);
    const fLen = Math.max(0.06, _dir.length());
    _dirNorm.copy(_dir).divideScalar(fLen);
    foreArmGroup.position.copy(_elbowPos);
    foreArmGroup.quaternion.setFromUnitVectors(_up, _dirNorm);
    foreMesh.scale.y = fLen / 0.258;
  };

  return { armRoot, handGroup: handMount, rightHandNode, poseToWrist, setGripPose, shoulderOrigin };
}

function createRealisticMuzzleFlashGroup(muzzlePos, isSuppressed = false) {
  const flashGroup = new THREE.Group();
  flashGroup.position.copy(muzzlePos);

  const outerMat = new THREE.MeshBasicMaterial({
    color: isSuppressed ? 0xfbbf24 : 0xff9f1c,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xfff8dc,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const smokeMat = new THREE.MeshBasicMaterial({
    color: 0xcbd5e1,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  const scale = isSuppressed ? 0.35 : 1.0;

  // 3 intersecting starburst prongs along barrel axis (-Z)
  for (let i = 0; i < 3; i++) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.036 * scale, 0.145 * scale, 4), outerMat);
    fin.rotation.x = -Math.PI / 2;
    fin.rotation.z = (i * Math.PI) / 3;
    fin.position.z = -0.06 * scale;
    flashGroup.add(fin);
  }
  // Radial cross petals
  for (let i = 0; i < 4; i++) {
    const petal = new THREE.Mesh(new THREE.PlaneGeometry(0.11 * scale, 0.028 * scale), outerMat);
    petal.rotation.z = (i * Math.PI) / 4;
    petal.position.z = -0.01;
    flashGroup.add(petal);
  }
  // White-hot core cone
  const core = new THREE.Mesh(new THREE.ConeGeometry(0.018 * scale, 0.08 * scale, 8), coreMat);
  core.rotation.x = -Math.PI / 2;
  core.position.z = -0.035 * scale;
  flashGroup.add(core);

  // Subtle smoke puff
  const smoke = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), smokeMat);
  smoke.position.set(0, 0.015, -0.08);
  flashGroup.add(smoke);

  // Brief muzzle illumination PointLight
  const flashLight = new THREE.PointLight(0xffb44c, 0, isSuppressed ? 1.8 : 5.5);
  flashLight.position.set(0, 0.02, -0.08);
  flashGroup.add(flashLight);

  const setOpacity = (alpha) => {
    const a = Math.max(0, Math.min(1, alpha));
    flashGroup.visible = a > 0.01;
    outerMat.opacity = a * (isSuppressed ? 0.42 : 0.92);
    coreMat.opacity = a * (isSuppressed ? 0.45 : 0.96);
    smokeMat.opacity = a * (isSuppressed ? 0.14 : 0.24);
    flashLight.intensity = a * (isSuppressed ? 0.7 : 3.4);
    if (a > 0.05) {
      flashGroup.rotation.z = Math.random() * Math.PI * 2;
      const jitter = 0.85 + Math.random() * 0.35;
      flashGroup.scale.setScalar(jitter);
    }
  };
  setOpacity(0);

  return {
    group: flashGroup,
    setOpacity,
    // Compatibility proxy for `this.weaponRig.flash.material.opacity = ...`
    material: {
      set opacity(val) {
        setOpacity(val);
      },
    },
  };
}

/**
 * First-Person Viewmodel Rig (for dedicated depth-cleared viewmodelScene).
 */
export function createWeaponViewModel(
  weaponId,
  skinId = 0,
  isStatTrack = false,
  statCount = 0,
  charPalette = null,
  gloveSkin = null,
  agentSkin = null
) {
  const root = new THREE.Group();
  const { weaponRoot, magMesh, boltMesh, butterflyRig, knifeRig, muzzlePos, ejectPos, leftGripAnchor, rightGripAnchor, handMode } =
    buildSculptedWeaponGeometry(weaponId, skinId, isStatTrack, statCount);

  root.add(weaponRoot);

  const rightArm = buildArticulatedArm(charPalette, true, gloveSkin, agentSkin, handMode);
  const leftArm = buildArticulatedArm(charPalette, false, gloveSkin, agentSkin, handMode);

  rightArm.poseToWrist(rightGripAnchor);
  rightArm.setGripPose(handMode === 'nade' ? 0.65 : 0.88);
  if (handMode === 'knife' || handMode === 'nade') {
    leftArm.armRoot.visible = false;
  } else {
    leftArm.poseToWrist(leftGripAnchor);
    leftArm.setGripPose(handMode === 'pistol' ? 0.82 : 0.60);
  }

  root.add(rightArm.armRoot, leftArm.armRoot);

  const isSuppressed = weaponId === 'usp' || weaponId === 'm4a1';
  const flash = createRealisticMuzzleFlashGroup(muzzlePos, isSuppressed);
  root.add(flash.group);

  const skinMeta = SKINS_CATALOG_40.find((s) => s.id === Number(skinId));
  const isKnifeW = handMode === 'knife';
  const specialFx = createWeaponSpecialEffects(weaponRoot, skinMeta, isKnifeW);
  const lightningFx = skinMeta?.hasLightningEffect ? specialFx : null;

  const adsPose = WEAPONS[weaponId]?.adsPose || { x: 0.0, y: -0.075, z: -0.23, rx: 0, ry: 0 };

  return {
    group: root,
    weaponRoot,
    magMesh,
    boltMesh,
    butterflyRig,
    knifeRig,
    rightHandNode: rightArm.rightHandNode,
    boltRestPos: boltMesh ? boltMesh.position.clone() : new THREE.Vector3(),
    flash,
    muzzlePos,
    ejectPos,
    leftGripAnchor,
    rightGripAnchor,
    handMode,
    rightArm,
    leftArm,
    adsPose,
    lightningFx,
    specialFx,
  };
}

/**
 * First-Person 3D C4 Bomb Viewmodel with glowing LCD ('7355608'), keypad, and colored wires.
 */
export function createC4ViewModel(charPalette = null, gloveSkin = null, agentSkin = null) {
  const root = new THREE.Group();
  const c4Group = new THREE.Group();
  c4Group.position.set(0.02, -0.05, -0.28);
  c4Group.rotation.set(-0.42, 0.12, 0.04);

  const packMat = new THREE.MeshStandardMaterial({ color: 0xc8b273, roughness: 0.72, metalness: 0.1 });
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const keyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });

  const blockGeo = createExtrudedProfile([
    [-0.08, -0.02], [-0.08, 0.022], [0.08, 0.022], [0.08, -0.02]
  ], 0.14, 0.008);
  c4Group.add(new THREE.Mesh(blockGeo, packMat));

  const strapGeo = createExtrudedProfile([
    [-0.03, -0.024], [-0.03, 0.025], [0.03, 0.025], [0.03, -0.024]
  ], 0.146, 0.002);
  c4Group.add(new THREE.Mesh(strapGeo, tapeMat));

  const lcdScreenMat = new THREE.MeshBasicMaterial({ map: createC4LcdTexture('*******', false) });
  const lcdScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.032), lcdScreenMat);
  lcdScreen.position.set(0, 0.029, -0.042);
  lcdScreen.rotation.x = -Math.PI / 2;
  c4Group.add(lcdScreen);

  const keyButtons = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 12), keyMat);
      btn.position.set(-0.018 + c * 0.018, 0.027, 0.01 + r * 0.015);
      c4Group.add(btn);
      keyButtons.push(btn);
    }
  }

  const wireColors = [0xef4444, 0xfacc15, 0x3b82f6];
  wireColors.forEach((col, i) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.045 + i * 0.045, 0.025, -0.065),
      new THREE.Vector3(-0.055 + i * 0.05, 0.042, -0.02),
      new THREE.Vector3(-0.04 + i * 0.04, 0.026, 0.035),
    ]);
    const wire = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 12, 0.0028, 8, false),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 })
    );
    c4Group.add(wire);
  });

  root.add(c4Group);

  const leftArm = buildArticulatedArm(charPalette, false, gloveSkin, agentSkin);
  const rightArm = buildArticulatedArm(charPalette, true, gloveSkin, agentSkin);
  leftArm.poseToWrist(new THREE.Vector3(-0.065, -0.06, -0.29));
  rightArm.poseToWrist(new THREE.Vector3(0.045, -0.02, -0.25));
  root.add(leftArm.armRoot, rightArm.armRoot);

  let lastShownCount = -1;
  const setDigitsProgress = (ratio) => {
    const code = '7355608';
    const count = Math.min(7, Math.floor(ratio * 7.2));
    if (count !== lastShownCount) {
      lastShownCount = count;
      const str = code.slice(0, count) + '*'.repeat(Math.max(0, 7 - count));
      const oldTex = lcdScreenMat.map;
      lcdScreenMat.map = createC4LcdTexture(str, count >= 7);
      lcdScreenMat.needsUpdate = true;
      oldTex?.dispose();
    }
    const tap = Math.sin(ratio * Math.PI * 14);
    const keyIdx = Math.min(keyButtons.length - 1, Math.floor((ratio * 14) % keyButtons.length));
    const targetBtn = keyButtons[keyIdx];
    const worldBtn = targetBtn.position.clone().applyMatrix4(c4Group.matrix);
    rightArm.poseToWrist(new THREE.Vector3(
      worldBtn.x + 0.015,
      worldBtn.y + 0.02 + Math.max(0, tap) * 0.025,
      worldBtn.z + 0.02
    ));
  };

  return { group: root, c4Group, leftArm, rightArm, setDigitsProgress };
}

/**
 * First-Person 3D Defuse Multimeter Viewmodel.
 */
export function createDefuserViewModel(charPalette = null, gloveSkin = null, agentSkin = null) {
  const root = new THREE.Group();
  const unit = new THREE.Group();
  unit.position.set(0.05, -0.06, -0.28);
  unit.rotation.set(-0.35, -0.1, 0);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.3 });
  const bodyGeo = createExtrudedProfile([
    [-0.06, -0.014], [-0.06, 0.018], [0.06, 0.018], [0.06, -0.014]
  ], 0.072, 0.006);
  unit.add(new THREE.Mesh(bodyGeo, bodyMat));

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.05, 0.026),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  screen.position.set(0, 0.022, -0.02);
  screen.rotation.x = -Math.PI / 2;
  unit.add(screen);

  for (const side of [-0.018, 0.018]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side, 0.004, -0.06),
      new THREE.Vector3(side * 1.4, -0.01, -0.14),
      new THREE.Vector3(side * 0.7, -0.03, -0.22),
    ]);
    const wire = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 12, 0.0028, 8, false),
      new THREE.MeshStandardMaterial({ color: side < 0 ? 0xef4444 : 0x3b82f6 })
    );
    unit.add(wire);
  }

  root.add(unit);
  const rightArm = buildArticulatedArm(charPalette, true, gloveSkin, agentSkin);
  const leftArm = buildArticulatedArm(charPalette, false, gloveSkin, agentSkin);
  rightArm.poseToWrist(new THREE.Vector3(0.06, -0.065, -0.24));
  leftArm.poseToWrist(new THREE.Vector3(-0.07, -0.08, -0.28));
  root.add(rightArm.armRoot, leftArm.armRoot);

  return { group: root, unit, rightArm, leftArm };
}

/**
 * 3D World / Dropped / Lobby / Bot Weapon Mesh (uses sculpted geometry, ZERO boxes).
 */
export function createWeaponWorldMesh(weaponId, skinId = 0, isStatTrack = false, statCount = 0) {
  const { weaponRoot, rightGripAnchor, leftGripAnchor, handMode } = buildSculptedWeaponGeometry(
    weaponId,
    skinId,
    isStatTrack,
    statCount
  );
  const skinMeta = SKINS_CATALOG_40.find((s) => s.id === Number(skinId));
  const specialFx = createWeaponSpecialEffects(weaponRoot, skinMeta, handMode === 'knife');
  if (specialFx) specialFx.trigger?.();
  weaponRoot.userData.specialFx = specialFx;
  weaponRoot.userData.rightGripAnchor = rightGripAnchor.clone();
  weaponRoot.userData.leftGripAnchor = leftGripAnchor.clone();
  weaponRoot.userData.handMode = handMode;
  weaponRoot.traverse((m) => {
    if (m.isMesh) m.castShadow = true;
  });
  return weaponRoot;
}
