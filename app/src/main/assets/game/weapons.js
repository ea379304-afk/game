import * as THREE from 'three';
import {
  createProceduralWeaponMaterial,
  createStatTrackBadgeTexture,
  createGloveTexture,
  createC4LcdTexture,
  getClothCreaseBumpTexture,
  ANIMATED_RGB_MATERIALS,
} from './skinMaterial.js';
import { AGENT_SKINS, GLOVE_SKINS, SKINS_CATALOG_40 } from './skinsData.js';
import { createGloveHand, latheProfile } from './characterModel3D.js';
import { ALL_KNIVES_CATALOG, buildKnifeMesh } from './matchFlowAndArsenal3D.js';
import { buildDetailedWeaponMesh, DETAILED_WEAPON_IDS } from './tacticalWeaponsAndBallistics.js';

const ALL_KNIFE_IDS = [
  'karambit',
  'butterfly',
  'm9',
  'm9_bayonet',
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
  m9_bayonet: {
    id: 'm9_bayonet',
    name: 'M9 BAYONET',
    category: 'Faca',
    slot: 3,
    price: 1000,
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
    moveSpeed: 7.5,
    pellets: 1,
    range: 2.75,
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

  // === PISTOLS (SLOT 2) ===
  g22: {
    id: 'g22',
    name: 'G22',
    category: 'Pistola',
    slot: 2,
    price: 200,
    team: 'BOTH',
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
    desc: 'Pistola leve com carregador de 20 balas.',
  },
  usp: {
    id: 'usp',
    name: 'USP-S',
    category: 'Pistola',
    slot: 2,
    price: 200,
    team: 'BOTH',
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
    name: 'AK-47',
    category: 'Rifle de Assalto',
    slot: 1,
    price: 2700,
    team: 'BOTH',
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
    adsPose: { x: 0.0, y: -0.055, z: -0.22, rx: 0.0, ry: 0.0 },
    desc: 'AK-47 de alto impacto com mira 2x. 1 tiro na cabeça letal.',
  },
  m4a1: {
    id: 'm4a1',
    name: 'M4A1-S',
    category: 'Rifle de Assalto',
    slot: 1,
    price: 3100,
    team: 'BOTH',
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
  { id: 'medkit', name: 'Kit Médico', price: 350, cat: 'Utilidade • Cura', desc: 'Recupera +65 HP na partida (máx. 1 por vida/rodada).' },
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

function buildCurvedTrigger(mat, hasSafetyBlade = false, accentMat = null) {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.011, 0.004),
    new THREE.Vector3(0, 0.001, -0.003),
    new THREE.Vector3(0, -0.009, 0.002),
    new THREE.Vector3(0, -0.015, 0.008),
  ]);
  const shoe = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.0028, 8, false), mat);
  shoe.scale.set(0.75, 1.0, 1.2);
  g.add(shoe);
  if (hasSafetyBlade) {
    const blade = new THREE.Mesh(new THREE.CapsuleGeometry(0.0014, 0.012, 4, 8), accentMat || mat);
    blade.rotation.x = 0.35;
    blade.position.set(0, -0.004, -0.002);
    g.add(blade);
  }
  return g;
}

function addMuzzleBore(weaponRoot, yPos, zPos, radius = 0.0065) {
  const boreMat = new THREE.MeshBasicMaterial({ color: 0x050608 });
  const bore = new THREE.Mesh(new THREE.CircleGeometry(radius, 14), boreMat);
  bore.rotation.y = Math.PI;
  bore.position.set(0, yPos, zPos - 0.0008);
  weaponRoot.add(bore);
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
  let knifeHolder = null;
  const muzzlePos = new THREE.Vector3(0, 0.025, -0.62);
  const ejectPos = new THREE.Vector3(0.03, 0.038, -0.18);
  const leftGripAnchor = new THREE.Vector3(-0.02, -0.025, -0.34);
  const rightGripAnchor = new THREE.Vector3(0.012, -0.06, -0.08);
  let handMode = 'rifle';

  const isKnife = ALL_KNIFE_IDS.includes(weaponId);

  if (isKnife) {
    handMode = 'knife';
    const isGold = weaponId === 'gold_knife';
    const builtKnife = buildKnifeMesh(isGold ? 'm9_bayonet' : weaponId, {
      bladeMat: isGold ? goldMat : (skinId > 0 ? skinMat : null),
      handleMat: polymer,
      guardMat: isGold ? goldMat : darkMetal,
    });
    knifeHolder = new THREE.Group();
    knifeHolder.name = 'knife_holder';
    // Faca posicionada em pé na vertical (+Y) encaixada dentro da mão fechada em punho,
    // com o gume apontado para frente (-Z). No ataque, rotaciona X de +PI/2 até 0 (reta para frente).
    knifeHolder.position.set(0.014, -0.010, -0.092);
    knifeHolder.rotation.set(Math.PI * 0.5, Math.PI, 0);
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
    rightGripAnchor.set(0.014, -0.012, -0.092);
    muzzlePos.set(0, 0.22, -0.10);
  } else if (weaponId === 'g22') {
    // =========================================================================
    // G22 (GLOCK 22 GEN5 — Rounded chamfered slide, trigger safety, mag release)
    // =========================================================================
    handMode = 'pistol';
    const slideGroup = new THREE.Group();
    const slideGeo = createExtrudedProfile([
      [0.034, 0.014],
      [0.034, 0.044],
      [0.042, 0.047],
      [0.236, 0.047],
      [0.248, 0.040],
      [0.248, 0.014],
    ], 0.029, 0.0052);
    slideGroup.add(new THREE.Mesh(slideGeo, skinMat));

    for (const sz of [0.052, 0.060, 0.068, 0.076, 0.084, 0.214, 0.222, 0.230, 0.238]) {
      const rib = new THREE.Mesh(createWeaponBeveledBlock(0.0325, 0.023, 0.0032, 0.001, 2), darkMetal);
      rib.position.set(0, 0.030, -sz);
      slideGroup.add(rib);
    }
    const ejPort = new THREE.Mesh(createWeaponBeveledBlock(0.014, 0.009, 0.036, 0.0015, 2), darkMetal);
    ejPort.position.set(0.009, 0.045, -0.145);
    slideGroup.add(ejPort);
    const hoodBrass = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.016, 10), brassMat);
    hoodBrass.rotation.x = Math.PI / 2;
    hoodBrass.position.set(0.006, 0.041, -0.145);
    slideGroup.add(hoodBrass);
    buildIronSightPair(slideGroup, darkMetal, tritiumMat, -0.046, -0.236, 0.048);
    weaponRoot.add(slideGroup);
    boltMesh = slideGroup;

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
    ], 0.027, 0.0042);
    weaponRoot.add(new THREE.Mesh(frameGeo, polymer));

    const tg = buildTriggerGuard(polymer, true);
    tg.position.set(0, -0.014, -0.135);
    weaponRoot.add(tg);
    const trig = buildCurvedTrigger(darkMetal, true, steelTrim);
    trig.position.set(0, -0.011, -0.130);
    weaponRoot.add(trig);

    const slideStop = new THREE.Mesh(createWeaponBeveledBlock(0.004, 0.007, 0.015, 0.0014, 2), steelTrim);
    slideStop.position.set(-0.016, 0.012, -0.095);
    weaponRoot.add(slideStop);
    const magRel = new THREE.Mesh(createWeaponBeveledBlock(0.005, 0.008, 0.009, 0.0015, 2), steelTrim);
    magRel.position.set(-0.015, -0.010, -0.095);
    weaponRoot.add(magRel);

    const grip = buildRoundedPistolGrip(polymer, 0.098, -0.27);
    grip.position.set(0, -0.056, -0.080);
    weaponRoot.add(grip);

    magMesh = new THREE.Mesh(
      createExtrudedProfile([
        [0.068, -0.018], [0.102, -0.018], [0.102, -0.108], [0.108, -0.114], [0.108, -0.122], [0.064, -0.122], [0.064, -0.114], [0.068, -0.108]
      ], 0.021, 0.0032),
      darkMetal
    );
    magMesh.rotation.x = -0.24;
    weaponRoot.add(magMesh);

    const gBarrel = addLatheBarrel(weaponRoot, [[0.0085, 0.240], [0.0095, 0.256], [0.006, 0.256]], darkMetal, 20);
    gBarrel.position.set(0, 0.028, 0);
    addMuzzleBore(weaponRoot, 0.028, -0.256, 0.0052);
    const gRailSlot = new THREE.Mesh(createWeaponBeveledBlock(0.022, 0.005, 0.010, 0.001, 2), darkMetal);
    gRailSlot.position.set(0, -0.0065, -0.207);
    weaponRoot.add(gRailSlot);
    muzzlePos.set(0, 0.028, -0.262);
    ejectPos.set(0.022, 0.042, -0.145);
    rightGripAnchor.set(0.015, -0.056, -0.082);
    leftGripAnchor.set(-0.018, -0.070, -0.090);
  } else if (weaponId === 'usp') {
    // =========================================================================
    // USP-S (HK USP-45 TACTICAL SUPPRESSED — Rounded slide & suppressor baffle collar)
    // =========================================================================
    handMode = 'pistol';
    const slideGroup = new THREE.Group();
    const slideGeo = createExtrudedProfile([
      [0.036, 0.014],
      [0.036, 0.046],
      [0.044, 0.049],
      [0.236, 0.049],
      [0.246, 0.042],
      [0.246, 0.014],
    ], 0.030, 0.0054);
    slideGroup.add(new THREE.Mesh(slideGeo, skinMat));

    for (let i = 0; i < 7; i++) {
      const rib = new THREE.Mesh(createWeaponBeveledBlock(0.033, 0.024, 0.003, 0.001, 2), darkMetal);
      rib.position.set(0, 0.030, -(0.048 + i * 0.007));
      rib.rotation.x = 0.14;
      slideGroup.add(rib);
    }
    const ejPort = new THREE.Mesh(createWeaponBeveledBlock(0.015, 0.010, 0.038, 0.0014, 2), darkMetal);
    ejPort.position.set(0.009, 0.045, -0.150);
    slideGroup.add(ejPort);
    const extractor = new THREE.Mesh(createWeaponBeveledBlock(0.004, 0.005, 0.022, 0.001, 2), steelTrim);
    extractor.position.set(0.016, 0.036, -0.148);
    slideGroup.add(extractor);
    buildIronSightPair(slideGroup, darkMetal, tritiumMat, -0.048, -0.232, 0.049);
    weaponRoot.add(slideGroup);
    boltMesh = slideGroup;

    const frameGeo = createExtrudedProfile([
      [0.040, -0.010],
      [0.040, 0.014],
      [0.240, 0.014],
      [0.240, -0.008],
      [0.140, -0.008],
    ], 0.028, 0.0042);
    weaponRoot.add(new THREE.Mesh(frameGeo, polymer));

    const hammer = new THREE.Mesh(new THREE.TorusGeometry(0.0065, 0.0028, 8, 14), darkMetal);
    hammer.rotation.y = Math.PI / 2;
    hammer.position.set(0, 0.039, -0.028);
    weaponRoot.add(hammer);
    const safety = new THREE.Mesh(createWeaponBeveledBlock(0.005, 0.008, 0.022, 0.0014, 2), darkMetal);
    safety.position.set(-0.017, 0.012, -0.056);
    weaponRoot.add(safety);

    const tg = buildTriggerGuard(polymer, false);
    tg.position.set(0, -0.015, -0.140);
    weaponRoot.add(tg);
    const trig = buildCurvedTrigger(darkMetal, false);
    trig.position.set(0, -0.012, -0.132);
    weaponRoot.add(trig);

    const grip = buildRoundedPistolGrip(polymer, 0.102, -0.25);
    grip.position.set(0, -0.056, -0.082);
    weaponRoot.add(grip);

    magMesh = new THREE.Mesh(
      createExtrudedProfile([
        [0.068, -0.018], [0.102, -0.018], [0.102, -0.112], [0.108, -0.118], [0.064, -0.118], [0.068, -0.112]
      ], 0.021, 0.0032),
      darkMetal
    );
    magMesh.rotation.x = -0.22;
    weaponRoot.add(magMesh);

    const supMesh = addLatheBarrel(weaponRoot, [
      [0.009, 0.242], [0.009, 0.262],
      [0.0175, 0.265], [0.0175, 0.432], [0.016, 0.434],
    ], darkMetal, 26);
    supMesh.position.set(0, 0.026, 0);

    const supCollar = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0028, 8, 20), gunmetal);
    supCollar.position.set(0, 0.026, -0.264);
    weaponRoot.add(supCollar);
    const orangeCap = addLatheBarrel(weaponRoot, [
      [0.0174, 0.434], [0.0174, 0.452], [0.007, 0.452]
    ], orangeTipMat, 24);
    orangeCap.position.set(0, 0.026, 0);
    addMuzzleBore(weaponRoot, 0.026, -0.452, 0.0068);

    muzzlePos.set(0, 0.026, -0.458);
    ejectPos.set(0.022, 0.042, -0.150);
    rightGripAnchor.set(0.015, -0.056, -0.082);
    leftGripAnchor.set(-0.018, -0.072, -0.090);
  } else if (weaponId === 'deagle') {
    // =========================================================================
    // DESERT EAGLE .50 AE (Chamfered barrel shroud, fluted ports, curved trigger)
    // =========================================================================
    handMode = 'pistol';

    const barrelShroudGeo = createExtrudedProfile([
      [0.145, 0.012],
      [0.145, 0.048],
      [0.155, 0.051],
      [0.320, 0.051],
      [0.336, 0.038],
      [0.336, 0.010],
      [0.145, 0.010],
    ], 0.034, 0.0058);
    weaponRoot.add(new THREE.Mesh(barrelShroudGeo, skinMat));

    addPicatinnyTeeth(weaponRoot, 0.152, 0.312, 0.052, 0.022, darkMetal, 0.014);
    addPicatinnyTeeth(weaponRoot, 0.168, 0.305, -0.004, 0.022, darkMetal, 0.015);

    for (let i = 0; i < 4; i++) {
      const vent = new THREE.Mesh(createWeaponBeveledBlock(0.038, 0.013, 0.0045, 0.0012, 2), darkMetal);
      vent.position.set(0, 0.038, -(0.296 + i * 0.0085));
      vent.rotation.x = 0.25;
      weaponRoot.add(vent);
    }

    const slideGroup = new THREE.Group();
    const rearSlideGeo = createExtrudedProfile([
      [0.016, 0.014],
      [0.016, 0.048],
      [0.026, 0.051],
      [0.145, 0.051],
      [0.145, 0.014],
    ], 0.034, 0.0056);
    slideGroup.add(new THREE.Mesh(rearSlideGeo, skinMat));

    for (let i = 0; i < 8; i++) {
      const rib = new THREE.Mesh(createWeaponBeveledBlock(0.037, 0.025, 0.0032, 0.001, 2), darkMetal);
      rib.position.set(0, 0.031, -(0.034 + i * 0.0075));
      rib.rotation.x = 0.22;
      slideGroup.add(rib);
    }
    const thumbSafety = new THREE.Mesh(new THREE.CapsuleGeometry(0.0045, 0.014, 6, 10), gunmetal);
    thumbSafety.rotation.x = Math.PI / 2;
    thumbSafety.position.set(-0.019, 0.038, -0.042);
    slideGroup.add(thumbSafety);
    const thumbSafetyR = thumbSafety.clone();
    thumbSafetyR.position.x = 0.019;
    slideGroup.add(thumbSafetyR);
    buildIronSightPair(slideGroup, darkMetal, tritiumMat, -0.034, -0.324, 0.052);
    weaponRoot.add(slideGroup);
    boltMesh = slideGroup;

    const frameGeo = createExtrudedProfile([
      [0.002, 0.006],
      [0.030, 0.015],
      [0.328, 0.015],
      [0.328, -0.002],
      [0.142, -0.004],
      [0.042, -0.004],
    ], 0.029, 0.0042);
    weaponRoot.add(new THREE.Mesh(frameGeo, polymer));

    const hammer = new THREE.Mesh(
      createExtrudedProfile([[-0.002, 0.022], [0.022, 0.044], [0.026, 0.032], [0.018, 0.016]], 0.008, 0.0022),
      darkMetal
    );
    weaponRoot.add(hammer);

    const tg = buildTriggerGuard(polymer, true);
    tg.position.set(0, -0.016, -0.145);
    weaponRoot.add(tg);
    const trig = buildCurvedTrigger(steelTrim, false);
    trig.position.set(0, -0.013, -0.140);
    weaponRoot.add(trig);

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
      createExtrudedProfile([[0.064, -0.020], [0.104, -0.020], [0.104, -0.122], [0.064, -0.122]], 0.023, 0.0034),
      darkMetal
    );
    magMesh.rotation.x = -0.20;
    weaponRoot.add(magMesh);

    const dMuzzle = addLatheBarrel(weaponRoot, [[0.009, 0.324], [0.011, 0.340], [0.007, 0.340]], darkMetal, 20);
    dMuzzle.position.set(0, 0.030, 0);
    addMuzzleBore(weaponRoot, 0.030, -0.340, 0.0068);
    muzzlePos.set(0, 0.030, -0.344);
    ejectPos.set(0.024, 0.044, -0.145);
    rightGripAnchor.set(0.016, -0.060, -0.084);
    leftGripAnchor.set(-0.019, -0.076, -0.092);
  } else if (weaponId === 'mp7') {
    // =========================================================================
    // MP7A1 PDW (Rounded chassis bevels, selector switch, trigger, charging T-latch)
    // =========================================================================
    handMode = 'rifle';

    const bodyGeo = createExtrudedProfile([
      [0.018, -0.014],
      [0.018, 0.048],
      [0.028, 0.053],
      [0.336, 0.053],
      [0.362, 0.024],
      [0.352, -0.016],
      [0.210, -0.018],
    ], 0.038, 0.0065);
    weaponRoot.add(new THREE.Mesh(bodyGeo, skinMat));

    addPicatinnyTeeth(weaponRoot, 0.030, 0.335, 0.055, 0.022, darkMetal, 0.014);
    for (const sx of [-0.023, 0.023]) {
      const sRail = new THREE.Mesh(createWeaponBeveledBlock(0.005, 0.014, 0.085, 0.0014, 2), darkMetal);
      sRail.position.set(sx, 0.022, -0.292);
      weaponRoot.add(sRail);
    }
    buildIronSightPair(weaponRoot, darkMetal, tritiumMat, -0.050, -0.322, 0.058);

    // Ambi fire selector switch + side ejection port
    const sel = new THREE.Mesh(new THREE.CapsuleGeometry(0.0032, 0.014, 6, 8), steelTrim);
    sel.rotation.x = 0.9;
    sel.position.set(-0.022, 0.004, -0.105);
    weaponRoot.add(sel);
    const mp7Ej = new THREE.Mesh(createWeaponBeveledBlock(0.005, 0.016, 0.038, 0.0014, 2), darkMetal);
    mp7Ej.position.set(0.021, 0.032, -0.185);
    weaponRoot.add(mp7Ej);

    for (const sx of [-0.017, 0.017]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.21, 12), darkMetal);
      rod.rotation.x = Math.PI / 2;
      rod.position.set(sx, 0.020, 0.088);
      weaponRoot.add(rod);
    }
    const stockPad = new THREE.Mesh(
      createExtrudedProfile([[-0.205, -0.068], [-0.175, -0.060], [-0.175, 0.036], [-0.205, 0.038]], 0.036, 0.0048),
      polymer
    );
    weaponRoot.add(stockPad);

    const grip = buildRoundedPistolGrip(polymer, 0.105, -0.14);
    grip.position.set(0, -0.056, -0.115);
    weaponRoot.add(grip);

    const tg = buildTriggerGuard(polymer, true);
    tg.position.set(0, -0.018, -0.172);
    weaponRoot.add(tg);
    const trig = buildCurvedTrigger(darkMetal, true, steelTrim);
    trig.position.set(0, -0.015, -0.166);
    weaponRoot.add(trig);

    const fg = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.088, 8, 14), polymer);
    fg.position.set(0, -0.060, -0.312);
    weaponRoot.add(fg);

    magMesh = new THREE.Mesh(
      createExtrudedProfile([
        [0.095, -0.025], [0.130, -0.025], [0.142, -0.195], [0.106, -0.198]
      ], 0.022, 0.0036),
      darkMetal
    );
    weaponRoot.add(magMesh);

    boltMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.024, 6, 10), gunmetal);
    boltMesh.rotation.z = Math.PI / 2;
    boltMesh.position.set(0, 0.040, -0.018);
    weaponRoot.add(boltMesh);

    const mp7Barrel = addLatheBarrel(weaponRoot, [
      [0.011, 0.348], [0.011, 0.408], [0.014, 0.415], [0.014, 0.448], [0.007, 0.452]
    ], darkMetal, 22);
    mp7Barrel.position.set(0, 0.020, 0);
    addMuzzleBore(weaponRoot, 0.020, -0.452, 0.0052);

    muzzlePos.set(0, 0.020, -0.458);
    ejectPos.set(0.025, 0.032, -0.180);
    leftGripAnchor.set(-0.014, -0.065, -0.312);
    rightGripAnchor.set(0.015, -0.056, -0.115);
  } else if (weaponId === 'p90') {
    // =========================================================================
    // FN P90 BULLPUP (Contoured thumbhole, reflex sight lens, curved trigger)
    // =========================================================================
    handMode = 'rifle';

    const chassisGeo = createExtrudedProfile([
      [-0.140, -0.088],
      [-0.140, 0.024],
      [0.045, 0.048],
      [0.375, 0.048],
      [0.410, 0.020],
      [0.410, -0.018],
      [0.382, -0.020],
      [0.365, -0.048],
      [0.335, -0.048],
      [0.335, -0.020],
      [0.240, -0.025],
      [0.145, -0.072],
      [0.040, -0.088],
    ], 0.042, 0.0082, [
      [[-0.030, -0.052], [0.065, -0.052], [0.082, 0.004], [-0.015, 0.004]],
      [[0.175, -0.045], [0.245, -0.045], [0.258, 0.008], [0.185, 0.008]],
    ]);
    weaponRoot.add(new THREE.Mesh(chassisGeo, skinMat));

    const trig = buildCurvedTrigger(darkMetal, false);
    trig.position.set(0, -0.006, -0.232);
    weaponRoot.add(trig);

    const bridgeGeo = createExtrudedProfile([
      [0.205, 0.046], [0.245, 0.095], [0.375, 0.095], [0.392, 0.046]
    ], 0.024, 0.0038, [
      [[0.238, 0.054], [0.358, 0.054], [0.366, 0.080], [0.248, 0.080]]
    ]);
    weaponRoot.add(new THREE.Mesh(bridgeGeo, darkMetal));
    addPicatinnyTeeth(weaponRoot, 0.245, 0.372, 0.097, 0.020, darkMetal, 0.014);
    const ringSight = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0028, 10, 20), gunmetal);
    ringSight.position.set(0, 0.112, -0.308);
    weaponRoot.add(ringSight);
    const reflexGlass = new THREE.Mesh(new THREE.CircleGeometry(0.0095, 16), lensMat);
    reflexGlass.position.set(0, 0.112, -0.308);
    weaponRoot.add(reflexGlass);

    const magGroup = new THREE.Group();
    const magBody = new THREE.Mesh(
      createExtrudedProfile([[0.042, 0.050], [0.352, 0.050], [0.352, 0.072], [0.042, 0.072]], 0.038, 0.0042),
      amberMagMat
    );
    magGroup.add(magBody);
    for (let b = 0; b < 14; b++) {
      const round = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.028, 10), brassMat);
      round.rotation.z = Math.PI / 2;
      round.position.set(0, 0.061, -(0.065 + b * 0.019));
      magGroup.add(round);
    }
    weaponRoot.add(magGroup);
    magMesh = magGroup;

    boltMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.024, 6, 10), gunmetal);
    boltMesh.rotation.z = Math.PI / 2;
    boltMesh.position.set(0.028, 0.028, -0.310);
    weaponRoot.add(boltMesh);

    const p90Barrel = addLatheBarrel(weaponRoot, [
      [0.012, 0.405], [0.012, 0.450], [0.016, 0.458], [0.016, 0.478]
    ], darkMetal, 22);
    p90Barrel.position.set(0, 0.016, 0);
    const p90Tip = addLatheBarrel(weaponRoot, [[0.0155, 0.478], [0.0155, 0.496], [0.008, 0.496]], orangeTipMat, 20);
    p90Tip.position.set(0, 0.016, 0);
    addMuzzleBore(weaponRoot, 0.016, -0.496, 0.0062);

    muzzlePos.set(0, 0.016, -0.502);
    ejectPos.set(0.026, 0.024, -0.180);
    leftGripAnchor.set(-0.012, -0.050, -0.285);
    rightGripAnchor.set(0.015, -0.046, -0.135);
  } else if (weaponId === 'sm1014') {
    // =========================================================================
    // SM1014 / XM1014 BENELLI M4 (Scalloped port, bolt button, ARGO pistons, trigger)
    // =========================================================================
    handMode = 'rifle';

    const bufferTube = addLatheBarrel(weaponRoot, [[0.013, -0.235], [0.013, 0.015]], darkMetal, 18);
    bufferTube.position.set(0, -0.022, 0);
    const cheekRest = new THREE.Mesh(
      createExtrudedProfile([[-0.225, -0.006], [-0.085, 0.010], [-0.085, 0.032], [-0.225, 0.026]], 0.040, 0.006),
      polymer
    );
    weaponRoot.add(cheekRest);
    const buttpad = new THREE.Mesh(
      createExtrudedProfile([[-0.258, -0.082], [-0.232, -0.078], [-0.228, 0.026], [-0.258, 0.026]], 0.042, 0.006),
      polymer
    );
    weaponRoot.add(buttpad);

    const bodyGeo = createExtrudedProfile([
      [-0.015, -0.024],
      [-0.015, 0.038],
      [0.0, 0.044],
      [0.310, 0.044],
      [0.320, -0.014],
      [0.015, -0.022],
    ], 0.040, 0.0072);
    weaponRoot.add(new THREE.Mesh(bodyGeo, skinMat));
    addPicatinnyTeeth(weaponRoot, 0.045, 0.255, 0.047, 0.022, darkMetal, 0.014);

    // Scalloped Ejection Port & Steel Bolt Carrier + Oversized Bolt Release Button
    const portRecess = new THREE.Mesh(createWeaponBeveledBlock(0.012, 0.020, 0.072, 0.002, 2), darkMetal);
    portRecess.position.set(0.020, 0.022, -0.190);
    weaponRoot.add(portRecess);
    const steelCarrier = new THREE.Mesh(createWeaponBeveledBlock(0.006, 0.015, 0.054, 0.0015, 2), steelTrim);
    steelCarrier.position.set(0.019, 0.022, -0.188);
    weaponRoot.add(steelCarrier);
    const releaseBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.006, 12), steelTrim);
    releaseBtn.rotation.z = Math.PI / 2;
    releaseBtn.position.set(0.025, 0.004, -0.165);
    weaponRoot.add(releaseBtn);

    const ghostRing = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0032, 10, 18), darkMetal);
    ghostRing.position.set(0, 0.056, -0.040);
    weaponRoot.add(ghostRing);
    const frontPost = new THREE.Mesh(
      createExtrudedProfile([[0.695, 0.036], [0.728, 0.036], [0.718, 0.064], [0.704, 0.064]], 0.016, 0.0028),
      darkMetal
    );
    weaponRoot.add(frontPost);
    const frontDot = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 8, 8), tritiumMat);
    frontDot.position.set(0, 0.058, -0.710);
    weaponRoot.add(frontDot);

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
    const trig = buildCurvedTrigger(steelTrim, false);
    trig.position.set(0, -0.015, -0.090);
    weaponRoot.add(trig);

    addRibbedCylHandguard(weaponRoot, 0.315, 0.515, 0.025, 11, polymer, darkMetal);

    const topBarrel = addLatheBarrel(weaponRoot, [[0.014, 0.312], [0.014, 0.755], [0.017, 0.762]], darkMetal, 24);
    topBarrel.position.set(0, 0.025, 0);
    addMuzzleBore(weaponRoot, 0.025, -0.762, 0.0095);
    const magTube = addLatheBarrel(weaponRoot, [[0.0125, 0.515], [0.0125, 0.725], [0.0145, 0.742], [0.006, 0.748]], gunmetal, 22);
    magTube.position.set(0, -0.006, 0);

    const clamp = new THREE.Mesh(createWeaponBeveledBlock(0.024, 0.048, 0.020, 0.0038, 2), darkMetal);
    clamp.position.set(0, 0.010, -0.680);
    weaponRoot.add(clamp);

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
    // AKR (AK-47 / AKM — Hyper-Detailed Rounded Receiver, Curved Handguard,
    // Trigger + Guard, Selector/Push Lever, Cleaning Rod, Ribbed Dust Cover, Slanted Muzzle)
    // =========================================================================
    handMode = 'rifle';
    const akStockMat = skinId > 1 ? skinMat : woodMat;

    // 1. Stamped Lower Receiver + Contoured Wooden/Skinned Stock (separated cleanly!)
    const recGeo = createExtrudedProfile([
      [-0.012, -0.016],
      [-0.012, 0.032],
      [0.320, 0.032],
      [0.330, -0.012],
      [0.015, -0.018],
    ], 0.038, 0.0062);
    weaponRoot.add(new THREE.Mesh(recGeo, skinMat));

    // Rounded Top Stamped Dust Cover with AKM Transverse Strengthening Ribs
    const dustCover = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0205, 0.0212, 0.312, 20, 1, false, -Math.PI * 0.5, Math.PI),
      skinMat
    );
    dustCover.rotation.z = Math.PI / 2;
    dustCover.rotation.y = Math.PI / 2;
    dustCover.position.set(0, 0.031, -0.148);
    weaponRoot.add(dustCover);
    for (let r = 0; r < 5; r++) {
      const dcRib = new THREE.Mesh(
        new THREE.TorusGeometry(0.0218, 0.0020, 8, 16, Math.PI),
        darkMetal
      );
      dcRib.rotation.z = Math.PI * 0.0;
      dcRib.position.set(0, 0.032, -(0.048 + r * 0.036));
      weaponRoot.add(dcRib);
    }

    // Stamped AKM front & rear trunnion steel rivets
    for (const rx of [-0.020, 0.020]) {
      for (const rz of [-0.032, -0.056, -0.285, -0.308]) {
        const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 8, 8), steelTrim);
        rivet.position.set(rx, 0.016, rz);
        weaponRoot.add(rivet);
      }
    }

    // Recessed Ejection Port + Brushed Steel Bolt Carrier Face + Brass Cartridge Glimpse
    const akEjPort = new THREE.Mesh(createWeaponBeveledBlock(0.008, 0.018, 0.088, 0.002, 2), darkMetal);
    akEjPort.position.set(0.020, 0.031, -0.195);
    weaponRoot.add(akEjPort);
    const akBoltFace = new THREE.Mesh(createWeaponBeveledBlock(0.005, 0.014, 0.068, 0.0015, 2), steelTrim);
    akBoltFace.position.set(0.019, 0.031, -0.195);
    weaponRoot.add(akBoltFace);
    const akBrassPeek = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.020, 10), brassMat);
    akBrassPeek.rotation.x = Math.PI / 2;
    akBrassPeek.position.set(0.017, 0.024, -0.205);
    weaponRoot.add(akBrassPeek);

    // Authentic AK Fire Selector / Safety Lever ("push") on right side + Magwell Dimple
    const selectorBar = new THREE.Mesh(createWeaponBeveledBlock(0.004, 0.011, 0.095, 0.0016, 2), darkMetal);
    selectorBar.rotation.x = -0.10;
    selectorBar.position.set(0.022, 0.012, -0.115);
    weaponRoot.add(selectorBar);
    const selectorTab = new THREE.Mesh(new THREE.CapsuleGeometry(0.0032, 0.014, 6, 8), steelTrim);
    selectorTab.rotation.z = Math.PI / 2;
    selectorTab.position.set(0.025, 0.016, -0.160);
    weaponRoot.add(selectorTab);
    const magDimple = new THREE.Mesh(createWeaponBeveledBlock(0.044, 0.012, 0.028, 0.002, 2), darkMetal);
    magDimple.position.set(0, 0.002, -0.220);
    weaponRoot.add(magDimple);

    // Contoured Wooden / Skinned AKM Stock + Steel Buttplate + Sling Loop
    const stockGeo = createExtrudedProfile([
      [-0.240, -0.082],
      [-0.236, -0.032],
      [-0.010, 0.026],
      [-0.010, -0.016],
    ], 0.036, 0.0072);
    weaponRoot.add(new THREE.Mesh(stockGeo, akStockMat));
    const stockPlate = new THREE.Mesh(
      createExtrudedProfile([[-0.252, -0.085], [-0.241, -0.085], [-0.239, -0.030], [-0.250, -0.030]], 0.038, 0.0035),
      darkMetal
    );
    weaponRoot.add(stockPlate);
    const stockSling = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0024, 8, 16), steelTrim);
    stockSling.rotation.y = Math.PI / 2;
    stockSling.position.set(-0.018, -0.068, 0.195);
    weaponRoot.add(stockSling);

    // Curved Trigger Guard + Curved 3D Trigger + Mag Release Paddle
    const akTg = buildTriggerGuard(darkMetal, false);
    akTg.position.set(0, -0.016, -0.105);
    weaponRoot.add(akTg);
    const akTrig = buildCurvedTrigger(steelTrim, false);
    akTrig.position.set(0, -0.014, -0.100);
    weaponRoot.add(akTrig);
    const magPaddle = new THREE.Mesh(createWeaponBeveledBlock(0.010, 0.020, 0.012, 0.002, 2), darkMetal);
    magPaddle.rotation.x = 0.25;
    magPaddle.position.set(0, -0.022, -0.165);
    weaponRoot.add(magPaddle);

    // Rounded Ergonomic AK Pistol Grip with Collar Ferrule
    const grip = buildRoundedPistolGrip(skinId > 1 ? polymer : woodMat, 0.100, -0.26);
    grip.position.set(0, -0.054, -0.052);
    weaponRoot.add(grip);
    const gripCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.019, 0.012, 14), darkMetal);
    gripCollar.rotation.x = -0.26;
    gripCollar.position.set(0, -0.016, -0.044);
    weaponRoot.add(gripCollar);

    // Hooked AK Charging Handle (kicks back smoothly on fire & reload)
    boltMesh = new THREE.Group();
    boltMesh.position.set(0.022, 0.026, -0.175);
    const bStem = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.026, 10), steelTrim);
    bStem.rotation.z = Math.PI / 2;
    bStem.position.set(0.010, 0, 0);
    boltMesh.add(bStem);
    const bHook = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.014, 6, 10), gunmetal);
    bHook.position.set(0.022, 0.006, 0);
    bHook.rotation.z = -0.32;
    boltMesh.add(bHook);
    weaponRoot.add(boltMesh);

    // Curved 30-rd Ribbed AK Magazine + Floorplate
    const magGeo = createExtrudedProfile([
      [0.186, -0.010],
      [0.246, -0.010],
      [0.266, -0.105, 0.308, -0.198],
      [0.240, -0.209],
      [0.204, -0.112, 0.186, -0.010],
    ], 0.024, 0.0045);
    const magGroup = new THREE.Group();
    magGroup.add(new THREE.Mesh(magGeo, darkMetal));
    for (let mr = 0; mr < 3; mr++) {
      const mRib = new THREE.Mesh(createWeaponBeveledBlock(0.028, 0.006, 0.048, 0.0012, 2), gunmetal);
      mRib.rotation.x = 0.25 + mr * 0.06;
      mRib.position.set(0, -0.065 - mr * 0.042, -(0.222 + mr * 0.014));
      magGroup.add(mRib);
    }
    magMesh = magGroup;
    weaponRoot.add(magMesh);

    // Sculpted Curved Lower Handguard (with palm swell) + Rounded Upper Gas-Tube Handguard + Steel Retainer Caps
    const lowerHgGeo = createExtrudedProfile([
      [0.330, -0.014],
      [0.330, 0.018],
      [0.542, 0.018],
      [0.542, -0.006],
      [0.440, -0.022, 0.330, -0.014],
    ], 0.034, 0.0082);
    weaponRoot.add(new THREE.Mesh(lowerHgGeo, akStockMat));

    const upperGasHg = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0175, 0.198, 20), akStockMat);
    upperGasHg.rotation.x = Math.PI / 2;
    upperGasHg.position.set(0, 0.036, -0.436);
    weaponRoot.add(upperGasHg);

    const hgRetainer = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.016, 18), darkMetal);
    hgRetainer.rotation.x = Math.PI / 2;
    hgRetainer.position.set(0, 0.018, -0.544);
    weaponRoot.add(hgRetainer);

    // Angled Gas Block + Exposed Gas Tube + Steel Cleaning Rod underneath Barrel!
    const akBarrel = addLatheBarrel(weaponRoot, [
      [0.0115, 0.54], [0.0105, 0.56], [0.0105, 0.775], [0.0145, 0.790], [0.0145, 0.822], [0.007, 0.828]
    ], darkMetal, 24);
    akBarrel.position.set(0, 0.018, 0);
    // Iconic AKM Slant-Cut Muzzle Brake
    const slantBrake = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.036, 18), gunmetal);
    slantBrake.rotation.x = Math.PI * 0.45;
    slantBrake.position.set(0, 0.018, -0.818);
    weaponRoot.add(slantBrake);
    addMuzzleBore(weaponRoot, 0.018, -0.834, 0.0062);

    const gasTube = addLatheBarrel(weaponRoot, [[0.009, 0.54], [0.009, 0.655]], darkMetal, 16);
    gasTube.position.set(0, 0.036, 0);
    const gasBlock = new THREE.Mesh(
      createExtrudedProfile([[0.630, 0.016], [0.662, 0.016], [0.648, 0.044], [0.625, 0.044]], 0.018, 0.003),
      darkMetal
    );
    weaponRoot.add(gasBlock);

    const cleaningRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.25, 10), steelTrim);
    cleaningRod.rotation.x = Math.PI / 2;
    cleaningRod.position.set(0, 0.002, -0.660);
    weaponRoot.add(cleaningRod);

    // Hooded AK Front Sight Ears + Rear Tangent Sight Ramp
    const akFrontSight = new THREE.Mesh(
      createExtrudedProfile([[0.720, 0.020], [0.744, 0.020], [0.738, 0.062], [0.724, 0.062]], 0.016, 0.0026),
      darkMetal
    );
    weaponRoot.add(akFrontSight);
    const sightHood = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0024, 8, 16, Math.PI), darkMetal);
    sightHood.position.set(0, 0.056, -0.732);
    weaponRoot.add(sightHood);
    buildIronSightPair(weaponRoot, darkMetal, tritiumMat, -0.325, -0.732, 0.050);

    muzzlePos.set(0, 0.018, -0.840);
    ejectPos.set(0.028, 0.034, -0.195);
    leftGripAnchor.set(-0.008, -0.036, -0.43);
    rightGripAnchor.set(0.015, -0.056, -0.055);
  } else if (weaponId === 'm4a1' || weaponId === 'm16') {
    // =========================================================================
    // M16A2 / M4A1-S CARBINE (Trigger, Forward Assist Push, Brass Deflector, Dust Cover, Suppressor)
    // =========================================================================
    handMode = 'rifle';
    const isM16 = weaponId === 'm16';

    const recGeo = createExtrudedProfile([
      [0.00, -0.016],
      [0.00, 0.050],
      [0.012, 0.054],
      [0.285, 0.054],
      [0.295, -0.012],
      [0.020, -0.018],
    ], 0.042, 0.0068);
    weaponRoot.add(new THREE.Mesh(recGeo, skinMat));

    // Forward Assist Plunger ("push") + Brass Deflector Wedge + Ejection Dust Cover Flap
    const fwdAssistHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0095, 0.028, 14), darkMetal);
    fwdAssistHousing.rotation.x = Math.PI / 2;
    fwdAssistHousing.rotation.z = -0.32;
    fwdAssistHousing.position.set(0.024, 0.030, -0.058);
    weaponRoot.add(fwdAssistHousing);
    const fwdPushBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 14), steelTrim);
    fwdPushBtn.rotation.x = Math.PI / 2;
    fwdPushBtn.position.set(0.026, 0.028, -0.042);
    weaponRoot.add(fwdPushBtn);
    const deflector = new THREE.Mesh(createWeaponBeveledBlock(0.012, 0.018, 0.020, 0.0028, 2), darkMetal);
    deflector.position.set(0.024, 0.032, -0.105);
    weaponRoot.add(deflector);
    const dustFlap = new THREE.Mesh(createWeaponBeveledBlock(0.005, 0.016, 0.068, 0.0014, 2), darkMetal);
    dustFlap.position.set(0.023, 0.020, -0.175);
    weaponRoot.add(dustFlap);
    const arSelector = new THREE.Mesh(new THREE.CapsuleGeometry(0.003, 0.014, 6, 8), steelTrim);
    arSelector.rotation.x = 0.85;
    arSelector.position.set(-0.024, 0.006, -0.065);
    weaponRoot.add(arSelector);

    if (isM16) {
      const a2StockGeo = createExtrudedProfile([
        [-0.265, -0.078],
        [-0.265, 0.024],
        [0.002, 0.042],
        [0.002, -0.012],
      ], 0.040, 0.007);
      weaponRoot.add(new THREE.Mesh(a2StockGeo, skinMat));
      const buttplate = new THREE.Mesh(
        createExtrudedProfile([[-0.275, -0.080], [-0.264, -0.080], [-0.264, 0.028], [-0.275, 0.028]], 0.040, 0.004),
        polymer
      );
      weaponRoot.add(buttplate);
    } else {
      const bufTube = addLatheBarrel(weaponRoot, [[0.015, -0.22], [0.015, 0.01]], darkMetal, 18);
      bufTube.position.set(0, 0.026, 0);
      const carbineStock = new THREE.Mesh(
        createExtrudedProfile([
          [-0.245, -0.068],
          [-0.245, 0.042],
          [-0.072, 0.042],
          [-0.072, 0.010],
          [-0.125, 0.002],
          [-0.140, -0.028],
          [-0.205, -0.036],
          [-0.225, -0.068],
        ], 0.038, 0.0056),
        skinMat
      );
      weaponRoot.add(carbineStock);
    }

    const carryHandleGeo = createExtrudedProfile([
      [0.022, 0.054],
      [0.038, 0.096],
      [0.242, 0.096],
      [0.264, 0.054],
    ], 0.022, 0.0034, [
      [[0.055, 0.062], [0.225, 0.062], [0.214, 0.082], [0.068, 0.082]]
    ]);
    weaponRoot.add(new THREE.Mesh(carryHandleGeo, darkMetal));
    const rearSightDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.024, 16), gunmetal);
    rearSightDrum.rotation.z = Math.PI / 2;
    rearSightDrum.position.set(0, 0.086, -0.048);
    weaponRoot.add(rearSightDrum);

    const grip = buildRoundedPistolGrip(polymer, 0.096, -0.27);
    grip.position.set(0, -0.052, -0.055);
    weaponRoot.add(grip);
    const tg = buildTriggerGuard(polymer, false);
    tg.position.set(0, -0.016, -0.115);
    weaponRoot.add(tg);
    const arTrig = buildCurvedTrigger(steelTrim, false);
    arTrig.position.set(0, -0.013, -0.110);
    weaponRoot.add(arTrig);

    const magGeo = createExtrudedProfile([
      [0.185, -0.012],
      [0.245, -0.012],
      [0.256, -0.095, 0.274, -0.172],
      [0.216, -0.178],
      [0.198, -0.095, 0.185, -0.012],
    ], 0.024, 0.004);
    magMesh = new THREE.Mesh(magGeo, darkMetal);
    weaponRoot.add(magMesh);

    boltMesh = new THREE.Mesh(createWeaponBeveledBlock(0.034, 0.012, 0.018, 0.0024, 2), gunmetal);
    boltMesh.position.set(0, 0.042, 0.006);
    weaponRoot.add(boltMesh);

    const hgEnd = isM16 ? 0.595 : 0.495;
    addRibbedCylHandguard(weaponRoot, 0.295, hgEnd, isM16 ? 0.025 : 0.026, isM16 ? 14 : 9, polymer, darkMetal);
    // CNC Delta Ring collar + anodized side rail skin accent plates (preserves mechanical contrast)
    const deltaRing = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.031, 0.020, 20), gunmetal);
    deltaRing.rotation.x = Math.PI / 2;
    deltaRing.position.set(0, 0.018, -0.295);
    weaponRoot.add(deltaRing);
    if (skinId > 1) {
      const hgMid = (0.295 + hgEnd) * 0.5;
      const hgSpan = (hgEnd - 0.295) * 0.72;
      for (const sx of [-0.0265, 0.0265]) {
        const panel = new THREE.Mesh(createWeaponBeveledBlock(0.004, 0.016, hgSpan, 0.0012, 2), skinMat);
        panel.position.set(sx, 0.018, -hgMid);
        weaponRoot.add(panel);
      }
    }

    const fsbStart = hgEnd + 0.008;
    const fsbEnd = fsbStart + 0.055;
    const fsbGeo = createExtrudedProfile([
      [fsbStart, 0.012],
      [fsbStart + 0.014, 0.088],
      [fsbEnd - 0.018, 0.088],
      [fsbEnd, 0.012],
    ], 0.014, 0.0024, [
      [[fsbStart + 0.014, 0.032], [fsbEnd - 0.012, 0.032], [fsbEnd - 0.020, 0.068], [fsbStart + 0.018, 0.068]]
    ]);
    weaponRoot.add(new THREE.Mesh(fsbGeo, darkMetal));
    const fsbPost = new THREE.Mesh(new THREE.SphereGeometry(0.0024, 8, 8), tritiumMat);
    fsbPost.position.set(0, 0.086, -(fsbStart + 0.025));
    weaponRoot.add(fsbPost);
    const fsbSling = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.002, 8, 14), steelTrim);
    fsbSling.rotation.y = Math.PI / 2;
    fsbSling.position.set(0, 0.001, -(fsbStart + 0.024));
    weaponRoot.add(fsbSling);

    const muzzleEnd = isM16 ? 0.855 : 0.820;
    if (isM16) {
      const barrelMesh = addLatheBarrel(weaponRoot, [
        [0.010, hgEnd], [0.010, muzzleEnd - 0.045], [0.013, muzzleEnd - 0.042], [0.013, muzzleEnd - 0.005], [0.006, muzzleEnd]
      ], darkMetal, 22);
      barrelMesh.position.set(0, 0.018, 0);
      const m16Tip = addLatheBarrel(weaponRoot, [[0.0132, muzzleEnd - 0.028], [0.0132, muzzleEnd], [0.006, muzzleEnd]], orangeTipMat, 20);
      m16Tip.position.set(0, 0.018, 0);
      addMuzzleBore(weaponRoot, 0.018, -muzzleEnd, 0.0052);
    } else {
      // M4A1-S Silenciador tático cilíndrico KAC com colar de travamento
      const barrelMesh = addLatheBarrel(weaponRoot, [
        [0.0105, hgEnd], [0.0105, 0.640], [0.018, 0.646], [0.018, muzzleEnd - 0.006], [0.008, muzzleEnd]
      ], darkMetal, 24);
      barrelMesh.position.set(0, 0.018, 0);
      const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.0185, 0.0026, 8, 22), gunmetal);
      collarRing.position.set(0, 0.018, -0.654);
      weaponRoot.add(collarRing);
      addMuzzleBore(weaponRoot, 0.018, -muzzleEnd, 0.0062);
    }

    muzzlePos.set(0, 0.018, -(muzzleEnd + 0.012));
    ejectPos.set(0.028, 0.036, -0.185);
    leftGripAnchor.set(-0.008, -0.036, isM16 ? -0.45 : -0.40);
    rightGripAnchor.set(0.015, -0.054, -0.056);
  } else if (weaponId === 'awm') {
    // =========================================================================
    // AWM SNIPER RIFLE (Thumbhole chassis, fluted barrel, folded bipod, trigger, bolt)
    // =========================================================================
    handMode = 'rifle';
    const awmChassisMat = skinId > 1
      ? skinMat
      : new THREE.MeshStandardMaterial({ color: 0x3b5c2d, roughness: 0.48, metalness: 0.22 });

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
    ], 0.044, 0.0074, [
      [[-0.118, -0.042], [-0.052, -0.046], [-0.044, -0.008], [-0.116, -0.006]],
    ]);
    weaponRoot.add(new THREE.Mesh(chassisGeo, awmChassisMat));

    const stockBand = new THREE.Mesh(
      createExtrudedProfile([[-0.134, -0.054], [-0.120, -0.052], [-0.120, 0.014], [-0.134, 0.014]], 0.048, 0.0028),
      polymer
    );
    weaponRoot.add(stockBand);
    const buttpad = new THREE.Mesh(
      createExtrudedProfile([[-0.285, -0.076], [-0.254, -0.074], [-0.254, 0.016], [-0.285, 0.016]], 0.044, 0.005),
      polymer
    );
    weaponRoot.add(buttpad);
    const cheekPad = new THREE.Mesh(
      createExtrudedProfile([[-0.220, 0.018], [-0.105, 0.018], [-0.105, 0.036], [-0.220, 0.034]], 0.036, 0.005),
      polymer
    );
    weaponRoot.add(cheekPad);

    // Folded Tactical Bipod Legs & Knurled Feet under forend
    for (const bx of [-0.022, 0.022]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.165, 10), gunmetal);
      leg.rotation.x = Math.PI / 2;
      leg.position.set(bx, -0.020, -0.385);
      weaponRoot.add(leg);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.018, 12), polymer);
      foot.rotation.x = Math.PI / 2;
      foot.position.set(bx, -0.020, -0.300);
      weaponRoot.add(foot);
    }

    const receiverGeo = createExtrudedProfile([
      [-0.01, 0.014], [-0.01, 0.054], [0.24, 0.054], [0.25, 0.014],
    ], 0.038, 0.0062);
    weaponRoot.add(new THREE.Mesh(receiverGeo, darkMetal));

    boltMesh = new THREE.Group();
    boltMesh.position.set(0.018, 0.036, -0.045);
    const boltBody = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.09, 16), steelTrim);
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
    const awmTrig = buildCurvedTrigger(steelTrim, false);
    awmTrig.position.set(0, -0.019, -0.025);
    weaponRoot.add(awmTrig);

    magMesh = new THREE.Mesh(
      createExtrudedProfile([[0.115, -0.014], [0.202, -0.014], [0.198, -0.088], [0.120, -0.088]], 0.028, 0.004),
      darkMetal
    );
    weaponRoot.add(magMesh);

    const awmBarrel = addLatheBarrel(weaponRoot, [
      [0.016, 0.24], [0.0145, 0.48], [0.0135, 0.84],
      [0.021, 0.85], [0.022, 0.87], [0.018, 0.875], [0.022, 0.885], [0.022, 0.92], [0.009, 0.925],
    ], darkMetal, 28);
    awmBarrel.position.set(0, 0.026, 0);
    addMuzzleBore(weaponRoot, 0.026, -0.925, 0.0068);

    addPicatinnyTeeth(weaponRoot, 0.015, 0.230, 0.055, 0.022, darkMetal, 0.015);
    for (const ringZ of [-0.065, -0.185]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.006, 12, 24), gunmetal);
      ring.position.set(0, 0.096, ringZ);
      weaponRoot.add(ring);
      const mountBase = new THREE.Mesh(
        createExtrudedProfile([[-ringZ - 0.012, 0.058], [-ringZ + 0.012, 0.058], [-ringZ + 0.010, 0.080], [-ringZ - 0.010, 0.080]], 0.024, 0.0024),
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
    const zoomRing = new THREE.Mesh(new THREE.TorusGeometry(0.0245, 0.0032, 8, 24), gunmetal);
    zoomRing.position.set(0, 0.096, -0.025);
    weaponRoot.add(zoomRing);
    const barrelCollar = new THREE.Mesh(new THREE.TorusGeometry(0.0158, 0.0024, 8, 22), gunmetal);
    barrelCollar.position.set(0, 0.026, -0.482);
    weaponRoot.add(barrelCollar);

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

  return { weaponRoot, magMesh, boltMesh, butterflyRig, knifeRig, knifeHolder, muzzlePos, ejectPos, leftGripAnchor, rightGripAnchor, handMode };
}

// =========================================================================
// 3D WEAPON SPECIAL EFFECTS SYSTEM (43 DISTINCT fxVariant VISUALS)
// Pooled module-level geometries (sharedGeo = true, isFx = true) prevent lag & memory leaks on mobile WebGL.
// =========================================================================
let _fxGeoPool = null;
function getFxGeoPool() {
  if (_fxGeoPool) return _fxGeoPool;
  const shardGeo = new THREE.OctahedronGeometry(0.011, 0);
  shardGeo.scale(0.62, 1.45, 0.62);

  const noteHeadGeo = new THREE.SphereGeometry(0.0082, 10, 8);
  noteHeadGeo.scale(1.28, 0.88, 0.52);
  noteHeadGeo.rotateZ(0.28);

  const featherShape = new THREE.Shape();
  featherShape.moveTo(0, -0.014);
  featherShape.quadraticCurveTo(0.0065, -0.002, 0.0045, 0.012);
  featherShape.quadraticCurveTo(0, 0.018, -0.0045, 0.012);
  featherShape.quadraticCurveTo(-0.0065, -0.002, 0, -0.014);
  const featherGeo = new THREE.ShapeGeometry(featherShape, 6);

  const crescentShape = new THREE.Shape();
  crescentShape.absarc(0, 0, 0.036, -0.85, 0.85, false);
  crescentShape.absarc(-0.009, 0, 0.030, 0.85, -0.85, true);
  const crescentGeo = new THREE.ShapeGeometry(crescentShape, 10);

  const crownPoints = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.056 : 0.044;
    const y = i % 2 === 0 ? 0.014 : 0.002;
    crownPoints.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  const crownGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crownPoints, true), 28, 0.0026, 6, true);

  const tentacleGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.012, 0.015, -0.018),
      new THREE.Vector3(-0.008, 0.032, -0.036),
      new THREE.Vector3(0.006, 0.048, -0.054),
    ]),
    10,
    0.0032,
    6,
    false
  );

  const ribbonGeo = new THREE.PlaneGeometry(0.088, 0.012, 8, 1);
  const posAttr = ribbonGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    posAttr.setZ(i, Math.sin(x * 48) * 0.008);
  }
  ribbonGeo.computeVertexNormals();

  _fxGeoPool = {
    emberGeo: new THREE.OctahedronGeometry(0.0085, 0),
    shardGeo,
    starGeo: new THREE.SphereGeometry(0.0055, 6, 6),
    bubbleGeo: new THREE.SphereGeometry(0.0082, 8, 8),
    coreOrbGeo: new THREE.SphereGeometry(0.022, 12, 10),
    moteGeo: new THREE.SphereGeometry(0.0068, 6, 6),
    prismGeo: new THREE.OctahedronGeometry(0.0095, 0),
    cubeGeo: new THREE.BoxGeometry(0.010, 0.010, 0.010),
    barGeo: new THREE.CylinderGeometry(0.0022, 0.0022, 0.028, 6),
    pillarGeo: new THREE.CylinderGeometry(0.0035, 0.0055, 0.068, 8),
    ringGeo: new THREE.TorusGeometry(0.064, 0.0028, 8, 28),
    ringWideGeo: new THREE.TorusGeometry(0.076, 0.0024, 8, 28),
    ringTightGeo: new THREE.TorusGeometry(0.046, 0.0024, 8, 24),
    hexRingGeo: new THREE.TorusGeometry(0.062, 0.0032, 6, 6),
    noteHeadGeo,
    noteStemGeo: new THREE.CylinderGeometry(0.0015, 0.0015, 0.026, 6),
    noteFlagGeo: new THREE.BoxGeometry(0.0095, 0.0046, 0.0022),
    noteBeamGeo: new THREE.BoxGeometry(0.017, 0.0042, 0.0024),
    petalGeo: new THREE.PlaneGeometry(0.015, 0.0095),
    featherGeo,
    crescentGeo,
    crownGeo,
    tentacleGeo,
    ribbonGeo,
    cyberDiamondGeo: new THREE.OctahedronGeometry(0.0088, 0),
  };
  return _fxGeoPool;
}

function makeSharedFxMesh(geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.userData.sharedGeo = true;
  m.userData.isFx = true;
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

export function createLightningArcEffect(weaponRoot, colorHex = '#38bdf8', isKnife = false, arcStyle = 'chain') {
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

  const shootBolts = [];
  for (let i = 0; i < 6; i++) {
    const geo = new THREE.BufferGeometry();
    const pts = new Float32Array(10 * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const outer = new THREE.Line(geo, shootMat);
    const inner = new THREE.Line(geo, coreMat);
    outer.userData.isFx = true;
    inner.userData.isFx = true;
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

  const orbitBolts = [];
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.BufferGeometry();
    const pts = new Float32Array(14 * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const outer = new THREE.Line(geo, orbitMat);
    const inner = new THREE.Line(geo, coreMat);
    outer.userData.isFx = true;
    inner.userData.isFx = true;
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
    const cycle = (elapsed * (arcStyle === 'pulse' ? 2.2 : 1.65)) % 1.8;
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
        const jitterAmt = arcStyle === 'sky' ? 0.018 : arcStyle === 'bioarc' ? 0.048 : 0.036;
        const jitter = s === 0 ? 0 : (Math.random() - 0.5) * jitterAmt;
        const a = dirAng + jitter * 4.0;
        if (arcStyle === 'sky') {
          // Vertical Zeus lightning bolts striking down onto the receiver
          b.pts[s * 3] = Math.cos(b.baseAng) * 0.042 + (Math.random() - 0.5) * 0.022;
          b.pts[s * 3 + 1] = 0.14 - t * 0.13;
          b.pts[s * 3 + 2] = b.originZ + (Math.random() - 0.5) * 0.024;
        } else if (arcStyle === 'rift') {
          // Sharp linear forward rift cracks along barrel
          b.pts[s * 3] = Math.cos(a) * (0.035 + t * 0.03);
          b.pts[s * 3 + 1] = 0.02 + Math.sin(a) * (0.035 + t * 0.03);
          b.pts[s * 3 + 2] = b.originZ - t * 0.16;
        } else {
          b.pts[s * 3] = Math.cos(a) * r;
          b.pts[s * 3 + 1] = 0.02 + Math.sin(a) * r;
          b.pts[s * 3 + 2] = b.originZ + t * zTilt + (Math.random() - 0.5) * 0.025 * t;
        }
      }
      b.geo.attributes.position.needsUpdate = true;
    }

    const spinSpeed = arcStyle === 'vortex' ? 5.6 : arcStyle === 'orbital' ? -4.2 : 3.8 + boostNorm * 2.2;
    for (let i = 0; i < orbitBolts.length; i++) {
      const ob = orbitBolts[i];
      const baseR = (isKnife ? 0.044 : 0.056) + boostNorm * 0.014;
      for (let s = 0; s < 14; s++) {
        const t = s / 13;
        const twist = arcStyle === 'emerald_helix' || arcStyle === 'orbital' ? Math.PI * 3.4 : Math.PI * 2.1;
        const ang = ob.phase + elapsed * spinSpeed + t * twist + (Math.random() - 0.5) * 0.28;
        const rad = arcStyle === 'vortex'
          ? baseR * (0.55 + (1 - t) * 0.65) + (Math.random() - 0.5) * 0.012
          : baseR + (Math.random() - 0.5) * 0.016;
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
  const variant = skinMeta.fxVariant || '';
  const hasAny = !!(
    variant ||
    skinMeta.hasLightningEffect || skinMeta.hasFireEffect || skinMeta.hasIceEffect ||
    skinMeta.hasGalaxyEffect || skinMeta.hasVoidEffect || skinMeta.hasToxicEffect ||
    skinMeta.hasHoloEffect || skinMeta.hasSolarEffect ||
    skinMeta.hasMusicEffect || skinMeta.hasSakuraEffect ||
    skinMeta.hasDragonAuraEffect || skinMeta.hasCyberMatrixEffect ||
    skinMeta.hasRgbEffect || skinMeta.hasDarkStormEffect ||
    skinMeta.hasPearlescentEffect || skinMeta.hasPulseEffect
  );
  if (!hasAny) return null;

  const fxRoot = new THREE.Group();
  fxRoot.userData.isFx = true;
  weaponRoot.add(fxRoot);
  const geoPool = getFxGeoPool();
  const centerZ = isKnife ? -0.22 : -0.30;
  const spanHalf = isKnife ? 0.14 : 0.24;

  const updaters = [];
  let lightningApi = null;
  let boostClock = 0;

  const addAdditiveMat = (hex, opacity = 0.85, extra = {}) => new THREE.MeshBasicMaterial({
    color: hex,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    ...extra,
  });

  if (skinMeta.hasLightningEffect) {
    const arcStyleMap = {
      raijin_chain: 'chain',
      zeus_sky: 'sky',
      carmesim_pulse: 'pulse',
      sombria_vortex: 'vortex',
      abismo_rift: 'rift',
      esmeralda_bioarc: 'bioarc',
      thor_orbital: 'orbital',
      void_singularity: 'singularity',
      pass_emerald_helix: 'emerald_helix',
      pass_apex_crown: 'apex_crown',
    };
    lightningApi = createLightningArcEffect(
      weaponRoot,
      skinMeta.lightningColor || skinMeta.accent || '#38bdf8',
      isKnife,
      arcStyleMap[variant] || 'chain'
    );
    updaters.push((dt) => lightningApi.update(dt));
  }

  let handledByVariant = true;
  let t = 0;

  switch (variant) {
    case 'raijin_chain': {
      // 4 orbiting Raijin Taiko beads circling receiver
      const beads = [];
      for (let i = 0; i < 4; i++) {
        const m = makeSharedFxMesh(geoPool.coreOrbGeo, addAdditiveMat(0x38bdf8, 0.85));
        m.scale.setScalar(0.45);
        fxRoot.add(m);
        beads.push({ m, ang: (i / 4) * Math.PI * 2 });
      }
      updaters.push((dt) => {
        t += dt;
        for (const b of beads) {
          b.ang += dt * 3.8;
          b.m.position.set(Math.cos(b.ang) * 0.064, 0.025 + Math.sin(b.ang) * 0.064, centerZ + Math.sin(t * 5 + b.ang) * 0.02);
        }
      });
      break;
    }

    case 'zeus_sky': {
      // 3 golden vertical light pillars hovering above chassis
      const pillars = [];
      for (let i = 0; i < 3; i++) {
        const m = makeSharedFxMesh(geoPool.pillarGeo, addAdditiveMat(0xfde047, 0.55));
        fxRoot.add(m);
        pillars.push({ m, z: centerZ + (i - 1) * spanHalf * 0.55, phase: i * 2.1 });
      }
      updaters.push((dt) => {
        t += dt;
        for (const p of pillars) {
          const pulse = 0.65 + 0.45 * Math.sin(t * 4.5 + p.phase);
          p.m.position.set(Math.sin(t * 2 + p.phase) * 0.032, 0.055, p.z);
          p.m.scale.set(1, pulse, 1);
          p.m.rotation.y += dt * 2.5;
        }
      });
      break;
    }

    case 'carmesim_pulse': {
      // Twin crimson heartbeat shockwave rings expanding radially
      const r1 = makeSharedFxMesh(geoPool.ringTightGeo, addAdditiveMat(0xf43f5e, 0.88));
      const r2 = makeSharedFxMesh(geoPool.ringGeo, addAdditiveMat(0xff3d71, 0.72));
      r1.position.set(0, 0.02, centerZ);
      r2.position.set(0, 0.02, centerZ);
      fxRoot.add(r1, r2);
      updaters.push((dt) => {
        t += dt;
        const beat = Math.pow(Math.abs(Math.sin(t * 3.8)), 4);
        const s1 = 0.75 + beat * 0.55;
        const s2 = 0.90 + (1 - beat) * 0.40;
        r1.scale.setScalar(s1);
        r2.scale.setScalar(s2);
        r1.rotation.z += dt * 3.0;
        r2.rotation.z -= dt * 2.2;
      });
      break;
    }

    case 'sombria_vortex': {
      // Dark indigo funnel vortex rings + inward-spiraling shadow wisps
      const v1 = makeSharedFxMesh(geoPool.ringGeo, addAdditiveMat(0xa855f7, 0.72));
      const v2 = makeSharedFxMesh(geoPool.ringWideGeo, addAdditiveMat(0x6b21a8, 0.65));
      v1.position.set(0, 0.02, centerZ);
      v2.position.set(0, 0.02, centerZ);
      fxRoot.add(v1, v2);
      const motes = [];
      for (let i = 0; i < 10; i++) {
        const m = makeSharedFxMesh(geoPool.moteGeo, addAdditiveMat(i % 2 === 0 ? 0xc084fc : 0x4c1d95, 0.85));
        fxRoot.add(m);
        motes.push({ m, phase: i / 10, ang: (i / 10) * Math.PI * 2 });
      }
      updaters.push((dt) => {
        t += dt;
        v1.rotation.z += dt * 4.5;
        v2.rotation.z -= dt * 3.2;
        v1.rotation.x = Math.sin(t * 2) * 0.4;
        for (const mt of motes) {
          mt.phase = (mt.phase + dt * 0.7) % 1;
          const rad = (1 - mt.phase) * 0.085;
          const a = mt.ang + t * 5.2;
          mt.m.position.set(Math.cos(a) * rad, 0.02 + Math.sin(a) * rad, centerZ + (mt.phase - 0.5) * spanHalf);
        }
      });
      break;
    }

    case 'abismo_rift': {
      // Vertical rift slit crescent + icy abyssal shards streaming out
      const slit = makeSharedFxMesh(geoPool.crescentGeo, addAdditiveMat(0x38bdf8, 0.85, { side: THREE.DoubleSide }));
      slit.position.set(0, 0.025, centerZ);
      slit.scale.setScalar(1.35);
      fxRoot.add(slit);
      const shards = [];
      for (let i = 0; i < 8; i++) {
        const m = makeSharedFxMesh(geoPool.shardGeo, addAdditiveMat(i % 2 === 0 ? 0x38bdf8 : 0x1e3a8a, 0.88));
        fxRoot.add(m);
        shards.push({ m, phase: i / 8, ang: (i / 8) * Math.PI * 2 });
      }
      updaters.push((dt) => {
        t += dt;
        slit.rotation.z += dt * 2.2;
        slit.rotation.y = Math.sin(t * 1.5) * 0.6;
        for (const sh of shards) {
          sh.phase = (sh.phase + dt * 0.85) % 1;
          const rad = 0.025 + sh.phase * 0.075;
          sh.m.position.set(Math.cos(sh.ang) * rad, 0.02 + Math.sin(sh.ang) * rad, centerZ - sh.phase * spanHalf * 0.9);
          sh.m.rotation.set(t * 3, sh.ang, t * 2);
          sh.m.material.opacity = (1 - sh.phase) * 0.9;
        }
      });
      break;
    }

    case 'esmeralda_bioarc': {
      // Hexagon bio-ring + rising acid emerald orbs
      const hex = makeSharedFxMesh(geoPool.hexRingGeo, addAdditiveMat(0x4ade80, 0.82));
      hex.position.set(0, 0.02, centerZ);
      fxRoot.add(hex);
      const bubbles = [];
      for (let i = 0; i < 10; i++) {
        const m = makeSharedFxMesh(geoPool.bubbleGeo, addAdditiveMat(0x22c55e, 0.8));
        fxRoot.add(m);
        bubbles.push({ m, phase: i / 10, z: centerZ + ((i % 5) - 2) * spanHalf * 0.42, x: ((i % 3) - 1) * 0.028 });
      }
      updaters.push((dt) => {
        t += dt;
        hex.rotation.z += dt * 2.8;
        hex.rotation.x = Math.cos(t * 2) * 0.45;
        for (const b of bubbles) {
          b.phase = (b.phase + dt * 0.8) % 1;
          b.m.position.set(b.x + Math.sin(t * 5 + b.phase * 6) * 0.01, -0.015 + b.phase * 0.11, b.z);
          b.m.scale.setScalar(0.5 + Math.sin(b.phase * Math.PI) * 0.8);
        }
      });
      break;
    }

    case 'thor_orbital': {
      // Twin perpendicular gyroscope plasma rings + glowing lightning nodes
      const g1 = makeSharedFxMesh(geoPool.ringGeo, addAdditiveMat(0x60a5fa, 0.88));
      const g2 = makeSharedFxMesh(geoPool.ringWideGeo, addAdditiveMat(0x93c5fd, 0.74));
      g1.position.set(0, 0.02, centerZ);
      g2.position.set(0, 0.02, centerZ);
      fxRoot.add(g1, g2);
      const nodes = [];
      for (let i = 0; i < 6; i++) {
        const m = makeSharedFxMesh(geoPool.starGeo, addAdditiveMat(0xe0f2fe, 0.95));
        fxRoot.add(m);
        nodes.push({ m, ang: (i / 6) * Math.PI * 2 });
      }
      updaters.push((dt) => {
        t += dt;
        g1.rotation.x += dt * 3.4;
        g1.rotation.y += dt * 2.0;
        g2.rotation.y -= dt * 3.6;
        g2.rotation.z += dt * 2.4;
        for (const nd of nodes) {
          nd.ang += dt * 4.5;
          nd.m.position.set(Math.cos(nd.ang) * 0.068, 0.02 + Math.sin(nd.ang * 2) * 0.04, centerZ + Math.sin(nd.ang) * 0.068);
        }
      });
      break;
    }

    case 'rgb_prism_wave': {
      // 10 prisms forming an undulating rainbow wave down the barrel
      const prisms = [];
      for (let i = 0; i < 10; i++) {
        const m = makeSharedFxMesh(geoPool.prismGeo, addAdditiveMat(0x22d3ee, 0.88));
        fxRoot.add(m);
        prisms.push({ m, idx: i, z: centerZ + spanHalf - (i / 9) * (spanHalf * 2) });
      }
      updaters.push((dt) => {
        t += dt;
        for (const pr of prisms) {
          const w = t * 4.0 + pr.idx * 0.55;
          pr.m.material.color.setHSL((t * 0.5 + pr.idx * 0.09) % 1, 0.95, 0.62);
          pr.m.position.set(Math.sin(w) * 0.052, 0.03 + Math.cos(w) * 0.036, pr.z);
          pr.m.rotation.set(t * 2.5, w, 0);
        }
      });
      break;
    }

    case 'rgb_hex_pulse': {
      // 3 hexagonal RGB rings traveling down Z & pulsing
      const hexes = [];
      for (let i = 0; i < 3; i++) {
        const m = makeSharedFxMesh(geoPool.hexRingGeo, addAdditiveMat(0xa855f7, 0.86));
        fxRoot.add(m);
        hexes.push({ m, phase: i / 3 });
      }
      updaters.push((dt) => {
        t += dt;
        for (let i = 0; i < hexes.length; i++) {
          const hx = hexes[i];
          hx.phase = (hx.phase + dt * 0.85) % 1;
          hx.m.position.set(0, 0.02, centerZ + spanHalf - hx.phase * spanHalf * 2);
          const sc = 0.72 + Math.sin(hx.phase * Math.PI) * 0.45;
          hx.m.scale.setScalar(sc);
          hx.m.rotation.z = t * 2.2 + i;
          hx.m.material.color.setHSL((t * 0.6 + i * 0.33) % 1, 0.95, 0.62);
          hx.m.material.opacity = Math.sin(hx.phase * Math.PI) * 0.9;
        }
      });
      break;
    }

    case 'rgb_omega_halo': {
      // Twin tilted halo crowns + 8 full-spectrum omega stars
      const h1 = makeSharedFxMesh(geoPool.ringGeo, addAdditiveMat(0x10b981, 0.85));
      const h2 = makeSharedFxMesh(geoPool.ringWideGeo, addAdditiveMat(0x22d3ee, 0.80));
      h1.position.set(0, 0.02, centerZ);
      h2.position.set(0, 0.02, centerZ);
      fxRoot.add(h1, h2);
      const stars = [];
      for (let i = 0; i < 8; i++) {
        const m = makeSharedFxMesh(geoPool.starGeo, addAdditiveMat(0xffffff, 0.95));
        fxRoot.add(m);
        stars.push({ m, ang: (i / 8) * Math.PI * 2 });
      }
      updaters.push((dt) => {
        t += dt;
        h1.material.color.setHSL((t * 0.45) % 1, 0.95, 0.60);
        h2.material.color.setHSL((t * 0.45 + 0.5) % 1, 0.95, 0.60);
        h1.rotation.x += dt * 2.2;
        h1.rotation.y += dt * 3.0;
        h2.rotation.y -= dt * 2.5;
        h2.rotation.z += dt * 2.0;
        for (let i = 0; i < stars.length; i++) {
          const st = stars[i];
          st.ang += dt * 3.2;
          st.m.material.color.setHSL((t * 0.6 + i * 0.125) % 1, 0.95, 0.68);
          st.m.position.set(Math.cos(st.ang) * 0.068, 0.02 + Math.sin(st.ang) * 0.068, centerZ + Math.cos(t * 2 + i) * 0.06);
        }
      });
      break;
    }

    case 'fade_shimmer': {
      // Iridescent metallic gold/magenta/cyan shimmering foil diamond glints
      const flakes = [];
      const cols = [0xfbbf24, 0xec4899, 0x38bdf8];
      for (let i = 0; i < 12; i++) {
        const m = makeSharedFxMesh(geoPool.petalGeo, addAdditiveMat(cols[i % 3], 0.82, { side: THREE.DoubleSide }));
        m.scale.setScalar(0.75);
        fxRoot.add(m);
        flakes.push({ m, phase: i / 12, z: centerZ + ((i % 6) - 2.5) * spanHalf * 0.34, ang: (i / 12) * Math.PI * 2 });
      }
      updaters.push((dt) => {
        t += dt;
        for (const fl of flakes) {
          fl.ang += dt * 1.4;
          const tw = Math.sin(t * 5.5 + fl.phase * 12);
          fl.m.position.set(Math.cos(fl.ang) * 0.048, 0.02 + Math.sin(fl.ang) * 0.042, fl.z);
          fl.m.rotation.set(t * 3 + fl.phase, t * 2, fl.ang);
          fl.m.material.opacity = 0.35 + Math.abs(tw) * 0.58;
        }
      });
      break;
    }

    case 'marble_gloss': {
      // Glossy tricolor pearls weaving in a tight figure-8 Lissajous ribbon
      const pearls = [];
      const cols = [0xdc2626, 0xfacc15, 0x2563eb];
      for (let i = 0; i < 9; i++) {
        const m = makeSharedFxMesh(geoPool.moteGeo, addAdditiveMat(cols[i % 3], 0.90));
        fxRoot.add(m);
        pearls.push({ m, phase: (i / 9) * Math.PI * 2 });
      }
      updaters.push((dt) => {
        t += dt;
        for (const pr of pearls) {
          const p = pr.phase + t * 2.6;
          pr.m.position.set(Math.sin(p) * 0.056, 0.02 + Math.sin(p * 2) * 0.032, centerZ + Math.cos(p) * spanHalf * 0.72);
        }
      });
      break;
    }

    case 'print_glint': {
      // Crisp white/magenta/cyan geometric crosshair sparkles around receiver
      const crosses = [];
      const cols = [0xffffff, 0xe879f9, 0x38bdf8];
      for (let i = 0; i < 6; i++) {
        const g = new THREE.Group();
        const mat = addAdditiveMat(cols[i % 3], 0.9);
        const hBar = makeSharedFxMesh(geoPool.barGeo, mat);
        hBar.rotation.z = Math.PI / 2;
        hBar.scale.set(0.8, 0.65, 0.8);
        const vBar = makeSharedFxMesh(geoPool.barGeo, mat);
        vBar.scale.set(0.8, 0.65, 0.8);
        g.add(hBar, vBar);
        fxRoot.add(g);
        crosses.push({ g, mat, ang: (i / 6) * Math.PI * 2, z: centerZ + ((i % 3) - 1) * spanHalf * 0.45 });
      }
      updaters.push((dt) => {
        t += dt;
        for (let i = 0; i < crosses.length; i++) {
          const cr = crosses[i];
          cr.ang += dt * 1.8;
          const twinkle = Math.max(0, Math.sin(t * 6.0 + i * 1.7));
          cr.g.position.set(Math.cos(cr.ang) * 0.052, 0.025 + Math.sin(cr.ang) * 0.044, cr.z);
          cr.g.scale.setScalar(0.55 + twinkle * 0.75);
          cr.g.rotation.z = t * 1.5;
          cr.mat.opacity = 0.35 + twinkle * 0.62;
        }
      });
      break;
    }

    case 'holo_crystals': {
      // 8 faceted holographic prisms orbiting in dual tilted planes
      const prisms = [];
      for (let i = 0; i < 8; i++) {
        const m = makeSharedFxMesh(geoPool.prismGeo, addAdditiveMat(0x67e8f9, 0.86));
        fxRoot.add(m);
        prisms.push({ m, ang: (i / 8) * Math.PI * 2, plane: i % 2 === 0 ? 1 : -1, z: centerZ + ((i % 4) - 1.5) * spanHalf * 0.4 });
      }
      updaters.push((dt) => {
        t += dt;
        for (let i = 0; i < prisms.length; i++) {
          const pr = prisms[i];
          pr.ang += dt * 2.3;
          pr.m.material.color.setHSL((t * 0.45 + i * 0.125) % 1, 0.95, 0.64);
          pr.m.position.set(Math.cos(pr.ang) * 0.058, 0.02 + Math.sin(pr.ang) * 0.048 * pr.plane, pr.z);
          pr.m.rotation.set(t * 3, pr.ang, t * 2);
        }
      });
      break;
    }

    case 'samurai_katana_sparks': {
      // Diagonal slashing katana cyber-crescents + crimson-cyan sparks
      const slashes = [];
      for (let i = 0; i < 4; i++) {
        const col = i % 2 === 0 ? 0x22d3ee : 0xf43f5e;
        const m = makeSharedFxMesh(geoPool.crescentGeo, addAdditiveMat(col, 0.88, { side: THREE.DoubleSide }));
        fxRoot.add(m);
        slashes.push({ m, phase: i / 4, tilt: (i % 2 === 0 ? 1 : -1) * 0.65 });
      }
      updaters.push((dt) => {
        t += dt;
        for (const sl of slashes) {
          sl.phase = (sl.phase + dt * 1.45) % 1;
          sl.m.position.set(Math.cos(sl.phase * Math.PI) * 0.04, 0.02 + (sl.phase - 0.5) * 0.08, centerZ + (0.5 - sl.phase) * spanHalf);
          sl.m.rotation.set(sl.tilt, t * 4.5, sl.phase * Math.PI);
          sl.m.material.opacity = Math.sin(sl.phase * Math.PI) * 0.92;
        }
      });
      break;
    }

    case 'storm_onyx_mist': {
      // Swirling dark-indigo cloud wisps + brief micro-thunder spark flashes
      const wisps = [];
      for (let i = 0; i < 12; i++) {
        const m = makeSharedFxMesh(geoPool.moteGeo, addAdditiveMat(i % 2 === 0 ? 0x818cf8 : 0x312e81, 0.55));
        m.scale.set(1.8, 0.85, 1.8);
        fxRoot.add(m);
        wisps.push({ m, ang: (i / 12) * Math.PI * 2, z: centerZ + ((i % 4) - 1.5) * spanHalf * 0.45, r: 0.045 + (i % 3) * 0.015 });
      }
      updaters.push((dt) => {
        t += dt;
        const flash = Math.sin(t * 17) > 0.94 ? 0.95 : 0.48;
        for (let i = 0; i < wisps.length; i++) {
          const w = wisps[i];
          w.ang += dt * 1.6;
          w.m.position.set(Math.cos(w.ang) * w.r, 0.025 + Math.sin(t * 2 + i) * 0.016, w.z);
          w.m.material.opacity = i % 4 === 0 ? flash : 0.45;
        }
      });
      break;
    }

    case 'doppler_orb': {
      // Pulsing sapphire core sphere at receiver + 2 sleek orbital rings
      const orb = makeSharedFxMesh(geoPool.coreOrbGeo, addAdditiveMat(0x38bdf8, 0.65));
      orb.position.set(0, 0.025, centerZ);
      const r1 = makeSharedFxMesh(geoPool.ringTightGeo, addAdditiveMat(0x1d4ed8, 0.85));
      const r2 = makeSharedFxMesh(geoPool.ringGeo, addAdditiveMat(0x60a5fa, 0.72));
      r1.position.copy(orb.position);
      r2.position.copy(orb.position);
      fxRoot.add(orb, r1, r2);
      updaters.push((dt) => {
        t += dt;
        const p = 0.88 + 0.25 * Math.sin(t * 4.2);
        orb.scale.setScalar(p);
        r1.rotation.x += dt * 2.5;
        r1.rotation.y += dt * 1.9;
        r2.rotation.y -= dt * 2.4;
        r2.rotation.z += dt * 1.6;
      });
      break;
    }

    case 'hyper_fang': {
      // Snapping neon-magenta & cyan beast fangs along handguard
      const fangs = [];
      for (let i = 0; i < 8; i++) {
        const col = i % 2 === 0 ? 0xec4899 : 0x22d3ee;
        const m = makeSharedFxMesh(geoPool.shardGeo, addAdditiveMat(col, 0.90));
        fxRoot.add(m);
        fangs.push({ m, side: i % 2 === 0 ? 1 : -1, z: centerZ + ((i >> 1) - 1.5) * spanHalf * 0.48, idx: i });
      }
      updaters.push((dt) => {
        t += dt;
        const bite = Math.abs(Math.sin(t * 5.0));
        for (const f of fangs) {
          f.m.position.set(f.side * (0.048 - bite * 0.018), 0.02 + (f.side > 0 ? 0.015 : -0.015) * (1 - bite), f.z);
          f.m.rotation.z = f.side * (0.65 + bite * 0.5);
        }
      });
      break;
    }

    case 'galaxy_orbit': {
      // Tilted galactic nebula ring + 14 spiral starfield orbiters
      const stars = [];
      for (let i = 0; i < 14; i++) {
        const m = makeSharedFxMesh(geoPool.starGeo, addAdditiveMat(i % 3 === 0 ? 0x22d3ee : i % 2 === 0 ? 0xe879f9 : 0xffffff, 0.92));
        fxRoot.add(m);
        stars.push({ m, ang: (i / 14) * Math.PI * 2, r: 0.050 + (i % 3) * 0.016, z: centerZ + ((i % 5) - 2) * spanHalf * 0.36 });
      }
      const nebulaRing = makeSharedFxMesh(geoPool.ringGeo, addAdditiveMat(0xa855f7, 0.62));
      nebulaRing.position.set(0, 0.02, centerZ);
      fxRoot.add(nebulaRing);
      updaters.push((dt) => {
        t += dt;
        nebulaRing.rotation.x += dt * 1.6;
        nebulaRing.rotation.y += dt * 2.1;
        for (const st of stars) {
          st.ang += dt * 1.5;
          st.m.position.set(Math.cos(st.ang) * st.r, 0.02 + Math.sin(st.ang) * st.r * 0.72, st.z);
        }
      });
      break;
    }

    case 'hellfire_plume': {
      // 14 rising hellfire embers + flickering under-barrel orange fire light
      const embers = [];
      for (let i = 0; i < 14; i++) {
        const col = i % 3 === 0 ? 0xfef08a : i % 2 === 0 ? 0xff6d00 : 0xef4444;
        const m = makeSharedFxMesh(geoPool.emberGeo, addAdditiveMat(col, 0.88));
        fxRoot.add(m);
        embers.push({ m, phase: Math.random(), z: centerZ + (Math.random() - 0.5) * spanHalf * 1.8, x: (Math.random() - 0.5) * 0.055, speed: 0.8 + Math.random() * 0.9 });
      }
      const fireLight = new THREE.PointLight(0xff6d00, 0.85, 1.8);
      fireLight.position.set(0, 0.04, centerZ);
      fxRoot.add(fireLight);
      updaters.push((dt) => {
        t += dt;
        fireLight.intensity = 0.65 + 0.40 * Math.sin(t * 14);
        for (const e of embers) {
          e.phase = (e.phase + dt * e.speed) % 1;
          e.m.position.set(e.x + Math.sin(t * 6 + e.phase * 8) * 0.012, -0.01 + e.phase * 0.13, e.z);
          e.m.rotation.y += dt * 4;
          const s = Math.sin(e.phase * Math.PI);
          e.m.scale.setScalar(0.5 + s * 0.9);
          e.m.material.opacity = s * 0.9;
        }
      });
      break;
    }

    case 'cryo_shards': {
      // 9 crystalline icy spikes + frost flakes slowly descending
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
        shards.push({ m, ang: (i / 9) * Math.PI * 2, z: centerZ + ((i % 3) - 1) * spanHalf * 0.55, r: 0.048 + (i % 2) * 0.018 });
      }
      updaters.push((dt) => {
        t += dt;
        for (const sh of shards) {
          sh.ang += dt * 1.9;
          sh.m.position.set(Math.cos(sh.ang) * sh.r, 0.02 + Math.sin(sh.ang) * sh.r, sh.z + Math.sin(t * 2 + sh.ang) * 0.02);
          sh.m.rotation.set(t * 2, sh.ang, t);
        }
      });
      break;
    }

    case 'matrix_rain': {
      // 12 vertical digital green code drops cascading downward around weapon
      const drops = [];
      for (let i = 0; i < 12; i++) {
        const m = makeSharedFxMesh(geoPool.barGeo, addAdditiveMat(i % 3 === 0 ? 0x86efac : 0x22c55e, 0.88));
        fxRoot.add(m);
        drops.push({ m, phase: i / 12, x: ((i % 4) - 1.5) * 0.030, z: centerZ + ((i % 6) - 2.5) * spanHalf * 0.34, spd: 0.9 + (i % 3) * 0.3 });
      }
      updaters.push((dt) => {
        t += dt;
        for (const d of drops) {
          d.phase = (d.phase + dt * d.spd) % 1;
          d.m.position.set(d.x, 0.095 - d.phase * 0.16, d.z);
          d.m.material.opacity = Math.sin(d.phase * Math.PI) * 0.9;
        }
      });
      break;
    }

    case 'void_singularity': {
      // Black hole singularity core + warped purple accretion rings
      const bh = makeSharedFxMesh(geoPool.coreOrbGeo, new THREE.MeshBasicMaterial({ color: 0x05020a }));
      bh.scale.setScalar(0.85);
      bh.position.set(0, 0.02, centerZ);
      const r1 = makeSharedFxMesh(geoPool.ringGeo, addAdditiveMat(0xc084fc, 0.82));
      const r2 = makeSharedFxMesh(geoPool.ringWideGeo, addAdditiveMat(0x7e22ce, 0.72));
      r1.position.copy(bh.position);
      r2.position.copy(bh.position);
      fxRoot.add(bh, r1, r2);
      updaters.push((dt) => {
        t += dt;
        r1.rotation.x += dt * 3.0;
        r1.rotation.y += dt * 2.1;
        r2.rotation.y -= dt * 2.8;
        r2.rotation.z += dt * 2.3;
        const sc = 0.85 + Math.sin(t * 5) * 0.12;
        bh.scale.setScalar(sc);
      });
      break;
    }

    case 'toxic_bubbles': {
      // 12 chartreuse toxic bubbles swelling & popping upward
      const bubbles = [];
      for (let i = 0; i < 12; i++) {
        const m = makeSharedFxMesh(geoPool.bubbleGeo, addAdditiveMat(i % 2 === 0 ? 0xa3e635 : 0x22c55e, 0.85));
        fxRoot.add(m);
        bubbles.push({ m, phase: Math.random(), x: (Math.random() - 0.5) * 0.055, z: centerZ + (Math.random() - 0.5) * spanHalf * 1.7 });
      }
      updaters.push((dt) => {
        t += dt;
        for (const mt of bubbles) {
          mt.phase = (mt.phase + dt * 0.72) % 1;
          mt.m.position.set(mt.x + Math.cos(t * 4 + mt.phase * 6) * 0.01, -0.02 + mt.phase * 0.12, mt.z);
          mt.m.scale.setScalar(0.45 + mt.phase * 0.95);
          mt.m.material.opacity = Math.sin(mt.phase * Math.PI) * 0.88;
        }
      });
      break;
    }

    case 'solar_corona': {
      // Radiant sun ring + 10 solar flare spikes bursting radially
      const corona = makeSharedFxMesh(geoPool.ringGeo, addAdditiveMat(0xfacc15, 0.78));
      corona.position.set(0, 0.02, centerZ);
      fxRoot.add(corona);
      const flares = [];
      for (let i = 0; i < 10; i++) {
        const m = makeSharedFxMesh(geoPool.shardGeo, addAdditiveMat(i % 2 === 0 ? 0xfde047 : 0xf97316, 0.90));
        fxRoot.add(m);
        flares.push({ m, ang: (i / 10) * Math.PI * 2, z: centerZ + ((i % 3) - 1) * spanHalf * 0.45 });
      }
      updaters.push((dt) => {
        t += dt;
        corona.rotation.x += dt * 1.8;
        corona.rotation.z += dt * 2.4;
        for (const fl of flares) {
          fl.ang += dt * 2.6;
          fl.m.position.set(Math.cos(fl.ang) * 0.062, 0.02 + Math.sin(fl.ang) * 0.062, fl.z);
          fl.m.rotation.z = fl.ang - Math.PI / 2;
        }
      });
      break;
    }

    case 'pharaoh_scarab': {
      // Golden Egyptian sun-crown + 6 lapis-gold orbiting scarab gems
      const disc = makeSharedFxMesh(geoPool.ringTightGeo, addAdditiveMat(0xfacc15, 0.88));
      disc.position.set(0, 0.055, centerZ);
      disc.rotation.x = Math.PI / 2;
      fxRoot.add(disc);
      const gems = [];
      for (let i = 0; i < 6; i++) {
        const m = makeSharedFxMesh(geoPool.prismGeo, addAdditiveMat(i % 2 === 0 ? 0xfbbf24 : 0x3b82f6, 0.90));
        m.scale.set(1.1, 0.7, 1.3);
        fxRoot.add(m);
        gems.push({ m, ang: (i / 6) * Math.PI * 2 });
      }
      updaters.push((dt) => {
        t += dt;
        disc.rotation.z += dt * 1.8;
        for (const gm of gems) {
          gm.ang += dt * 2.0;
          gm.m.position.set(Math.cos(gm.ang) * 0.058, 0.028 + Math.sin(t * 3 + gm.ang) * 0.018, centerZ + Math.sin(gm.ang) * 0.058);
          gm.m.rotation.y = -gm.ang;
        }
      });
      break;
    }

    case 'aurora_ribbons': {
      // 3 wavy polar aurora light curtains floating above the weapon
      const ribbons = [];
      const cols = [0x34d399, 0x38bdf8, 0xc084fc];
      for (let i = 0; i < 3; i++) {
        const m = makeSharedFxMesh(geoPool.ribbonGeo, addAdditiveMat(cols[i], 0.65, { side: THREE.DoubleSide }));
        m.position.set((i - 1) * 0.024, 0.055 + i * 0.012, centerZ + (i - 1) * 0.05);
        m.rotation.y = Math.PI / 2;
        fxRoot.add(m);
        ribbons.push({ m, baseY: 0.055 + i * 0.012, phase: i * 1.9 });
      }
      updaters.push((dt) => {
        t += dt;
        for (const rb of ribbons) {
          rb.m.position.y = rb.baseY + Math.sin(t * 2.2 + rb.phase) * 0.012;
          rb.m.rotation.x = Math.sin(t * 1.6 + rb.phase) * 0.25;
          rb.m.scale.x = 0.92 + 0.16 * Math.sin(t * 2.8 + rb.phase);
        }
      });
      break;
    }

    case 'demon_sigil': {
      // Crimson pentagram-hex ritual ring + rising blood-red demon sparks
      const sigil = makeSharedFxMesh(geoPool.hexRingGeo, addAdditiveMat(0xef4444, 0.88));
      const outer = makeSharedFxMesh(geoPool.ringGeo, addAdditiveMat(0x991b1b, 0.72));
      sigil.position.set(0, -0.02, centerZ);
      outer.position.set(0, -0.02, centerZ);
      sigil.rotation.x = Math.PI / 2;
      outer.rotation.x = Math.PI / 2;
      fxRoot.add(sigil, outer);
      const sparks = [];
      for (let i = 0; i < 10; i++) {
        const m = makeSharedFxMesh(geoPool.emberGeo, addAdditiveMat(i % 2 === 0 ? 0xef4444 : 0xfb7185, 0.9));
        fxRoot.add(m);
        sparks.push({ m, phase: i / 10, ang: (i / 10) * Math.PI * 2 });
      }
      updaters.push((dt) => {
        t += dt;
        sigil.rotation.z += dt * 2.4;
        outer.rotation.z -= dt * 1.8;
        for (const sp of sparks) {
          sp.phase = (sp.phase + dt * 0.9) % 1;
          sp.m.position.set(Math.cos(sp.ang) * 0.052, -0.02 + sp.phase * 0.14, centerZ + Math.sin(sp.ang) * 0.052);
          sp.m.material.opacity = (1 - sp.phase) * 0.9;
        }
      });
      break;
    }

    case 'dj_beat_rings': {
      // 6 vertical equalizer bars bouncing to the beat + expanding cyan-purple wave rings
      const bars = [];
      for (let i = 0; i < 6; i++) {
        const col = i % 2 === 0 ? 0x22d3ee : 0xe879f9;
        const m = makeSharedFxMesh(geoPool.barGeo, addAdditiveMat(col, 0.9));
        fxRoot.add(m);
        bars.push({ m, side: i % 2 === 0 ? 1 : -1, z: centerZ + ((i >> 1) - 1) * spanHalf * 0.55, phase: i * 1.1 });
      }
      const waveRing = makeSharedFxMesh(geoPool.ringGeo, addAdditiveMat(0x22d3ee, 0.62));
      waveRing.position.set(0, 0.02, centerZ);
      fxRoot.add(waveRing);
      updaters.push((dt) => {
        t += dt;
        const beat = 1.0 + 0.18 * Math.abs(Math.sin(t * 6.0));
        waveRing.scale.set(beat, beat, 1);
        waveRing.rotation.x += dt * 1.8;
        for (const br of bars) {
          const h = 0.5 + 1.1 * Math.abs(Math.sin(t * 7.5 + br.phase));
          br.m.position.set(br.side * 0.048, 0.03 + h * 0.01, br.z);
          br.m.scale.set(1.4, h, 1.4);
        }
      });
      break;
    }

    case 'raven_feathers': {
      // 10 dark-crimson & obsidian sculpted raven feathers fluttering down around chassis
      const feathers = [];
      for (let i = 0; i < 10; i++) {
        const col = i % 2 === 0 ? 0xf43f5e : 0x334155;
        const m = makeSharedFxMesh(geoPool.featherGeo, addAdditiveMat(col, 0.82, { side: THREE.DoubleSide }));
        fxRoot.add(m);
        feathers.push({ m, phase: i / 10, ang: (i / 10) * Math.PI * 2, z: centerZ + ((i % 5) - 2) * spanHalf * 0.36 });
      }
      updaters.push((dt) => {
        t += dt;
        for (const ft of feathers) {
          ft.phase = (ft.phase + dt * 0.45) % 1;
          const a = ft.ang + Math.sin(t * 2.5 + ft.phase * 6) * 0.8;
          ft.m.position.set(Math.cos(a) * 0.056, 0.085 - ft.phase * 0.13, ft.z);
          ft.m.rotation.set(Math.sin(t * 3 + ft.phase) * 0.7, a, Math.cos(t * 2 + ft.phase) * 0.6);
          ft.m.material.opacity = Math.sin(ft.phase * Math.PI) * 0.88;
        }
      });
      break;
    }

    case 'kraken_tentacles': {
      // 6 writhing bioluminescent teal tentacles curving around the barrel
      const tentacles = [];
      for (let i = 0; i < 6; i++) {
        const m = makeSharedFxMesh(geoPool.tentacleGeo, addAdditiveMat(i % 2 === 0 ? 0x2dd4bf : 0x06b6d4, 0.82));
        fxRoot.add(m);
        tentacles.push({ m, ang: (i / 6) * Math.PI * 2, z: centerZ + ((i % 3) - 1) * spanHalf * 0.5 });
      }
      updaters.push((dt) => {
        t += dt;
        for (let i = 0; i < tentacles.length; i++) {
          const tn = tentacles[i];
          const sway = Math.sin(t * 3.2 + i) * 0.35;
          tn.m.position.set(Math.cos(tn.ang) * 0.032, 0.015 + Math.sin(tn.ang) * 0.032, tn.z);
          tn.m.rotation.set(sway, tn.ang + t * 0.8, sway * 0.8);
        }
      });
      break;
    }

    case 'sakura_blossom': {
      // 14 soft pink cherry blossom petals drifting on cross-breeze
      const petals = [];
      for (let i = 0; i < (isKnife ? 10 : 14); i++) {
        const m = makeSharedFxMesh(geoPool.petalGeo, new THREE.MeshBasicMaterial({
          color: i % 3 === 0 ? 0xfce7f3 : i % 2 === 0 ? 0xf9a8d4 : 0xf472b6,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
          depthWrite: false,
        }));
        fxRoot.add(m);
        petals.push({
          m,
          ang: (i / 14) * Math.PI * 2,
          r: 0.048 + (i % 3) * 0.018,
          zBase: centerZ + ((i % 5) - 2) * spanHalf * 0.42,
          phase: Math.random() * Math.PI * 2,
          speed: 1.0 + (i % 3) * 0.32,
        });
      }
      updaters.push((dt) => {
        t += dt;
        for (const p of petals) {
          p.ang += dt * p.speed;
          const drift = Math.sin(t * 2.1 + p.phase) * 0.024;
          p.m.position.set(
            Math.cos(p.ang) * p.r,
            0.025 + Math.sin(p.ang * 1.2 + p.phase) * 0.045 + drift,
            p.zBase + Math.cos(t * 1.4 + p.phase) * 0.03
          );
          p.m.rotation.set(t * 2.4 + p.phase, p.ang, t * 1.9);
        }
      });
      break;
    }

    case 'symphony_clef': {
      // 9 golden 3D beamed/flagged musical notes orbiting + golden harmonic rings
      const notes = [];
      const palette = [0xfacc15, 0xfef08a, 0xe879f9, 0xfbbf24];
      const noteCount = isKnife ? 7 : 9;
      for (let i = 0; i < noteCount; i++) {
        const mat = addAdditiveMat(palette[i % palette.length], 0.92);
        const noteGroup = build3DMusicNote(geoPool, mat, i % 2 === 1);
        noteGroup.scale.setScalar(isKnife ? 0.92 : 1.05);
        fxRoot.add(noteGroup);
        notes.push({
          group: noteGroup,
          ang: (i / noteCount) * Math.PI * 2,
          r: (isKnife ? 0.056 : 0.068) + (i % 2) * 0.014,
          zOffset: ((i % 3) - 1) * spanHalf * 0.58,
          bobPhase: i * 0.9,
        });
      }
      const waveRing = makeSharedFxMesh(geoPool.ringGeo, addAdditiveMat(0xfacc15, 0.58));
      waveRing.position.set(0, 0.02, centerZ);
      fxRoot.add(waveRing);
      updaters.push((dt) => {
        t += dt;
        waveRing.rotation.x = Math.PI * 0.42 + Math.sin(t * 1.8) * 0.25;
        waveRing.rotation.y += dt * 1.4;
        for (const n of notes) {
          n.ang += dt * 1.75;
          n.group.position.set(
            Math.cos(n.ang) * n.r,
            0.025 + Math.sin(n.ang) * (n.r * 0.45) + Math.sin(t * 4.4 + n.bobPhase) * 0.022,
            centerZ + n.zOffset + Math.cos(t * 1.8 + n.bobPhase) * 0.025
          );
          n.group.rotation.y = -n.ang + Math.PI * 0.5;
        }
      });
      break;
    }

    case 'phoenix_wings': {
      // Symmetrical golden-orange fire plumes fanning like flapping phoenix wings
      const wingPlumes = [];
      for (let side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const col = i % 2 === 0 ? 0xfbbf24 : 0xf97316;
          const m = makeSharedFxMesh(geoPool.featherGeo, addAdditiveMat(col, 0.88, { side: THREE.DoubleSide }));
          m.scale.set(1.4, 1.6, 1.4);
          fxRoot.add(m);
          wingPlumes.push({ m, side, idx: i });
        }
      }
      updaters.push((dt) => {
        t += dt;
        const flap = Math.sin(t * 4.2);
        for (const wp of wingPlumes) {
          const spread = 0.035 + wp.idx * 0.016;
          wp.m.position.set(wp.side * spread, 0.03 + flap * (0.012 + wp.idx * 0.008), centerZ + wp.idx * 0.038 - 0.06);
          wp.m.rotation.z = wp.side * (-0.55 + flap * 0.38 - wp.idx * 0.14);
        }
      });
      break;
    }

    case 'cyber_dragon_helix': {
      // Counter-spiraling DNA/dragon helix of cyan & violet diamond orbs
      const nodes = [];
      for (let i = 0; i < 12; i++) {
        const strand = i % 2 === 0 ? 1 : -1;
        const m = makeSharedFxMesh(geoPool.cyberDiamondGeo, addAdditiveMat(strand > 0 ? 0x22d3ee : 0xc084fc, 0.90));
        fxRoot.add(m);
        nodes.push({ m, strand, idx: i >> 1, z: centerZ + spanHalf - ((i >> 1) / 5) * spanHalf * 2 });
      }
      updaters.push((dt) => {
        t += dt;
        for (const nd of nodes) {
          const a = t * 3.8 + nd.idx * 0.95 + (nd.strand < 0 ? Math.PI : 0);
          nd.m.position.set(Math.cos(a) * 0.056, 0.02 + Math.sin(a) * 0.048, nd.z);
          nd.m.rotation.y += dt * 4;
        }
      });
      break;
    }

    case 'cosmic_maestro_rgb': {
      // Rainbow-cycling cosmic 3D notes + tilted triple cosmic rings
      const notes = [];
      const noteCount = isKnife ? 6 : 8;
      for (let i = 0; i < noteCount; i++) {
        const mat = addAdditiveMat(0xe879f9, 0.92);
        const noteGroup = build3DMusicNote(geoPool, mat, i % 2 === 1);
        fxRoot.add(noteGroup);
        notes.push({ group: noteGroup, mat, ang: (i / noteCount) * Math.PI * 2, zOffset: ((i % 3) - 1) * spanHalf * 0.55, bobPhase: i * 0.8 });
      }
      const cRing = makeSharedFxMesh(geoPool.ringWideGeo, addAdditiveMat(0x22d3ee, 0.65));
      cRing.position.set(0, 0.02, centerZ);
      fxRoot.add(cRing);
      updaters.push((dt) => {
        t += dt;
        cRing.rotation.x += dt * 1.9;
        cRing.rotation.y += dt * 2.4;
        cRing.material.color.setHSL((t * 0.35) % 1, 0.95, 0.62);
        for (let i = 0; i < notes.length; i++) {
          const n = notes[i];
          n.ang += dt * 2.1;
          n.mat.color.setHSL((t * 0.5 + i * 0.12) % 1, 0.95, 0.64);
          n.group.position.set(Math.cos(n.ang) * 0.068, 0.025 + Math.sin(n.ang) * 0.036, centerZ + n.zOffset);
          n.group.rotation.y = -n.ang + Math.PI * 0.5;
        }
      });
      break;
    }

    case 'pass_amber_spark': {
      // Elite Pass Amber Carbon: warm amber forge sparks + spinning carbon-gold hex ring
      const hex = makeSharedFxMesh(geoPool.hexRingGeo, addAdditiveMat(0xf59e0b, 0.78));
      hex.position.set(0, 0.02, centerZ);
      fxRoot.add(hex);
      const sparks = [];
      for (let i = 0; i < 8; i++) {
        const m = makeSharedFxMesh(geoPool.emberGeo, addAdditiveMat(0xfbbf24, 0.9));
        fxRoot.add(m);
        sparks.push({ m, phase: i / 8, z: centerZ + ((i % 4) - 1.5) * spanHalf * 0.48, x: (Math.random() - 0.5) * 0.045 });
      }
      updaters.push((dt) => {
        t += dt;
        hex.rotation.z += dt * 1.9;
        for (const sp of sparks) {
          sp.phase = (sp.phase + dt * 0.95) % 1;
          sp.m.position.set(sp.x, -0.01 + sp.phase * 0.10, sp.z);
          sp.m.material.opacity = Math.sin(sp.phase * Math.PI) * 0.9;
        }
      });
      break;
    }

    case 'pass_sapphire_mist': {
      // Elite Pass Sapphire Vandal: aerosol mist wisps + urban diamond stencil nodes
      const markers = [];
      for (let i = 0; i < 8; i++) {
        const m = makeSharedFxMesh(i % 2 === 0 ? geoPool.prismGeo : geoPool.moteGeo, addAdditiveMat(i % 2 === 0 ? 0x38bdf8 : 0x1d4ed8, 0.80));
        fxRoot.add(m);
        markers.push({ m, ang: (i / 8) * Math.PI * 2, z: centerZ + ((i % 4) - 1.5) * spanHalf * 0.45 });
      }
      updaters.push((dt) => {
        t += dt;
        for (const mk of markers) {
          mk.ang += dt * 1.85;
          mk.m.position.set(Math.cos(mk.ang) * 0.054, 0.025 + Math.sin(t * 3 + mk.ang) * 0.02, mk.z);
          mk.m.rotation.y += dt * 3;
        }
      });
      break;
    }

    case 'pass_ruby_ember': {
      // Elite Pass Ruby Dragon: orbiting crimson crescent claws + rising dragon embers
      const crescents = [];
      for (let i = 0; i < 3; i++) {
        const m = makeSharedFxMesh(geoPool.crescentGeo, addAdditiveMat(0xfb7185, 0.85, { side: THREE.DoubleSide }));
        fxRoot.add(m);
        crescents.push({ m, ang: (i / 3) * Math.PI * 2 });
      }
      const embers = [];
      for (let i = 0; i < 8; i++) {
        const m = makeSharedFxMesh(geoPool.emberGeo, addAdditiveMat(0xe11d48, 0.9));
        fxRoot.add(m);
        embers.push({ m, phase: i / 8, z: centerZ + ((i % 4) - 1.5) * spanHalf * 0.45 });
      }
      updaters.push((dt) => {
        t += dt;
        for (const c of crescents) {
          c.ang += dt * 2.6;
          c.m.position.set(Math.cos(c.ang) * 0.052, 0.02 + Math.sin(c.ang) * 0.052, centerZ);
          c.m.rotation.z = c.ang + Math.PI / 2;
        }
        for (const e of embers) {
          e.phase = (e.phase + dt * 0.85) % 1;
          e.m.position.set(Math.sin(t * 4 + e.phase * 6) * 0.026, -0.015 + e.phase * 0.12, e.z);
          e.m.material.opacity = Math.sin(e.phase * Math.PI) * 0.9;
        }
      });
      break;
    }

    case 'pass_cyber_grid': {
      // Elite Pass Cyber Chrome: wireframe scanning ring + 8 pixel-cube glyphs
      const cRing = makeSharedFxMesh(geoPool.ringGeo, addAdditiveMat(0x22d3ee, 0.72));
      cRing.position.set(0, 0.02, centerZ);
      fxRoot.add(cRing);
      const cubes = [];
      for (let i = 0; i < 8; i++) {
        const m = makeSharedFxMesh(geoPool.cubeGeo, new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x22d3ee : 0x818cf8,
          wireframe: true,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }));
        fxRoot.add(m);
        cubes.push({ m, ang: (i / 8) * Math.PI * 2, z: centerZ + ((i % 4) - 1.5) * spanHalf * 0.42 });
      }
      updaters.push((dt) => {
        t += dt;
        cRing.position.z = centerZ + Math.sin(t * 2.2) * spanHalf * 0.65;
        cRing.rotation.z += dt * 2.5;
        for (const cb of cubes) {
          cb.ang += dt * 2.1;
          cb.m.position.set(Math.cos(cb.ang) * 0.058, 0.02 + Math.sin(cb.ang) * 0.058, cb.z);
          cb.m.rotation.set(t * 3, cb.ang, t * 2);
        }
      });
      break;
    }

    case 'pass_imperial_sun': {
      // Elite Pass Imperial Relic: 24k golden imperial crown halo + golden light rays
      const crown = makeSharedFxMesh(geoPool.crownGeo, addAdditiveMat(0xfde047, 0.88));
      crown.position.set(0, 0.058, centerZ);
      fxRoot.add(crown);
      const rays = [];
      for (let i = 0; i < 6; i++) {
        const m = makeSharedFxMesh(geoPool.starGeo, addAdditiveMat(0xfbbf24, 0.92));
        fxRoot.add(m);
        rays.push({ m, ang: (i / 6) * Math.PI * 2 });
      }
      updaters.push((dt) => {
        t += dt;
        crown.rotation.y += dt * 1.8;
        crown.position.y = 0.058 + Math.sin(t * 2.5) * 0.006;
        for (const ry of rays) {
          ry.ang += dt * 2.4;
          ry.m.position.set(Math.cos(ry.ang) * 0.058, 0.02 + Math.sin(ry.ang) * 0.036, centerZ + Math.sin(t * 2 + ry.ang) * 0.04);
        }
      });
      break;
    }

    case 'pass_emerald_helix': {
      // Elite Pass Emerald Vortex: dual emerald vortex spirals + bio-electric bolts (via lightningApi)
      const motes = [];
      for (let i = 0; i < 10; i++) {
        const m = makeSharedFxMesh(geoPool.cyberDiamondGeo, addAdditiveMat(i % 2 === 0 ? 0x34d399 : 0x10b981, 0.88));
        fxRoot.add(m);
        motes.push({ m, idx: i, z: centerZ + spanHalf - (i / 9) * spanHalf * 2 });
      }
      updaters.push((dt) => {
        t += dt;
        for (const mt of motes) {
          const a = t * 4.2 + mt.idx * 0.85;
          mt.m.position.set(Math.cos(a) * 0.056, 0.02 + Math.sin(a) * 0.050, mt.z);
          mt.m.rotation.set(t * 3, a, 0);
        }
      });
      break;
    }

    case 'pass_apex_crown': {
      // Elite Pass Level 20 Apex Raven: Imperial gold crown halo + falling obsidian/gold feathers (+ lightningApi!)
      const crown = makeSharedFxMesh(geoPool.crownGeo, addAdditiveMat(0xfbbf24, 0.92));
      crown.position.set(0, 0.062, centerZ);
      fxRoot.add(crown);
      const feathers = [];
      for (let i = 0; i < 8; i++) {
        const m = makeSharedFxMesh(geoPool.featherGeo, addAdditiveMat(i % 2 === 0 ? 0xfbbf24 : 0xe11d48, 0.88, { side: THREE.DoubleSide }));
        fxRoot.add(m);
        feathers.push({ m, phase: i / 8, ang: (i / 8) * Math.PI * 2, z: centerZ + ((i % 4) - 1.5) * spanHalf * 0.45 });
      }
      updaters.push((dt) => {
        t += dt;
        crown.rotation.y += dt * 2.2;
        for (const ft of feathers) {
          ft.phase = (ft.phase + dt * 0.55) % 1;
          const a = ft.ang + Math.sin(t * 3 + ft.phase * 5) * 0.6;
          ft.m.position.set(Math.cos(a) * 0.062, 0.09 - ft.phase * 0.14, ft.z);
          ft.m.rotation.set(t * 2, a, t * 1.5);
          ft.m.material.opacity = Math.sin(ft.phase * Math.PI) * 0.9;
        }
      });
      break;
    }

    default:
      handledByVariant = false;
      break;
  }

  // Fallback for legacy skins without explicit fxVariant
  if (!handledByVariant) {
    if (skinMeta.hasFireEffect) {
      const embers = [];
      for (let i = 0; i < 10; i++) {
        const m = makeSharedFxMesh(geoPool.emberGeo, addAdditiveMat(0xff6d00, 0.85));
        fxRoot.add(m);
        embers.push({ m, phase: i / 10, z: centerZ + ((i % 4) - 1.5) * spanHalf * 0.45 });
      }
      updaters.push((dt) => {
        t += dt;
        for (const e of embers) {
          e.phase = (e.phase + dt * 0.9) % 1;
          e.m.position.set(Math.sin(t * 4 + e.phase * 6) * 0.025, -0.01 + e.phase * 0.12, e.z);
          e.m.material.opacity = Math.sin(e.phase * Math.PI) * 0.9;
        }
      });
    } else if (skinMeta.hasPulseEffect) {
      const ring = makeSharedFxMesh(geoPool.ringTightGeo, addAdditiveMat(skinMeta.accent || '#38bdf8', 0.72));
      ring.position.set(0, 0.02, centerZ);
      fxRoot.add(ring);
      updaters.push((dt) => {
        t += dt;
        const s = 0.85 + 0.25 * Math.sin(t * 3.8);
        ring.scale.setScalar(s);
        ring.rotation.z += dt * 1.8;
      });
    }
  }

  return {
    fxRoot,
    trigger: () => {
      boostClock = 1.0;
      lightningApi?.trigger();
    },
    update: (dt) => {
      if (boostClock > 0) boostClock = Math.max(0, boostClock - dt);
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

  const isHulk = false;
  const isDino = archetype === 'dinossauro';
  const isGoku = archetype === 'goku' || agentSkin?.id === 'tr_goku';
  const isBareMonsterSkin = coversHands && (isHulk || isDino);
  const isIronman = archetype === 'ironman';
  const isRgbGlove = !coversHands && !isGoku && !!effectiveGlove.hasRgbEffect;
  const isStormGlove = !coversHands && !isGoku && !!effectiveGlove.hasDarkStormEffect;

  const gloveTex = (!isGoku && !coversHands) ? createGloveTexture(effectiveGlove) : null;
  const skinToneHex = isGoku ? '#d8a682' : (palette.skin || '#f1c29b');
  const gokuSkinBump = isGoku ? getClothCreaseBumpTexture('cargo') : null;
  const gokuGiBump = isGoku ? getClothCreaseBumpTexture('armor') : null;

  const sleeveColor = isHulk ? (palette.skin || '#527143') : (isGoku ? '#181c24' : palette.suit);
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: sleeveColor,
    bumpMap: gokuGiBump,
    bumpScale: isGoku ? 0.009 : 0,
    roughness: isIronman ? 0.24 : archetype === 'symbiote' ? 0.22 : isGoku ? 0.44 : isHulk ? 0.62 : 0.72,
    metalness: isIronman ? 0.85 : archetype === 'symbiote' ? 0.35 : isGoku ? 0.38 : isHulk ? 0.04 : 0.14,
  });
  const foreArmMat = isGoku
    ? new THREE.MeshStandardMaterial({
        color: skinToneHex,
        bumpMap: gokuSkinBump,
        bumpScale: 0.008,
        roughness: 0.58,
        metalness: 0.06,
      })
    : sleeveMat;
  const gokuBlueBandMat = isGoku
    ? new THREE.MeshStandardMaterial({
        color: '#00e5ff',
        emissive: new THREE.Color('#00b8d4'),
        emissiveIntensity: 0.42,
        bumpMap: gokuGiBump,
        bumpScale: 0.008,
        roughness: 0.28,
        metalness: 0.62,
      })
    : null;
  const gloveMat = isGoku
    ? foreArmMat
    : isBareMonsterSkin
      ? new THREE.MeshStandardMaterial({ color: isDino ? (palette.suit || '#15803d') : (palette.skin || '#527143'), roughness: 0.62, metalness: 0.04 })
      : new THREE.MeshStandardMaterial({
          map: coversHands ? null : gloveTex,
          color: coversHands ? (palette.gloves || palette.suit) : 0xffffff,
          roughness: isIronman ? 0.20 : archetype === 'symbiote' ? 0.20 : 0.38,
          metalness: isIronman ? 0.88 : coversHands ? 0.22 : 0.28,
        });
  const trimMat = isGoku
    ? foreArmMat
    : new THREE.MeshStandardMaterial({
        color: effectiveGlove.knuckle || '#0f172a',
        roughness: 0.48,
        metalness: 0.35,
      });
  const accentMat = isGoku
    ? gokuBlueBandMat
    : new THREE.MeshStandardMaterial({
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

  const armR = isHulk ? 0.052 : isGoku ? 0.0445 : 0.041;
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
  if (isGoku && gokuBlueBandMat) {
    // Blue undershirt edge peeking out under Goku's orange short Gi sleeve
    const giCuffBand = new THREE.Mesh(
      new THREE.CylinderGeometry(armR * 0.94, armR * 0.90, 0.036, 18),
      gokuBlueBandMat
    );
    giCuffBand.position.y = 0.242;
    upperArmGroup.add(giCuffBand);
  }
  armRoot.add(upperArmGroup);

  const foreArmGroup = new THREE.Group();
  const foreGeo = latheProfile(
    isGoku
      ? [
          [0.008, -armR * 0.45],
          [armR * 0.86, -armR * 0.18],
          [armR * 0.98, 0.02],
          [armR * 0.86, 0.14],
          [armR * 0.74, 0.246],
          [0.008, 0.256],
        ]
      : [
          [0.008, -armR * 0.45],
          [armR * 0.82, -armR * 0.20],
          [armR * 0.90, 0.0],
          [armR * 0.80, 0.14],
          [armR * 0.70, 0.246],
          [0.008, 0.256],
        ],
    20
  );
  const foreMesh = new THREE.Mesh(foreGeo, foreArmMat);
  foreArmGroup.add(foreMesh);
  armRoot.add(foreArmGroup);

  // Sculpted 3D Glove / Saiyan Hand (armRoot space: -Z forward to muzzle, +Z back to camera, +Y up)
  const handMount = new THREE.Group();
  const rightHandNode = new THREE.Group();
  const handRoll = new THREE.Group();
  const rollZ = isRight
    ? (handMode === 'knife' ? Math.PI * 0.48 : Math.PI * 0.44)
    : (handMode === 'pistol' ? -Math.PI * 0.40 : -Math.PI * 0.20);
  handRoll.rotation.z = rollZ;

  const gloveApi = createGloveHand({
    isLeft,
    gloveId: effectiveGlove.id || 'tactical_default',
    scale: isHulk ? 0.92 : isGoku ? 1.02 : 0.98,
    gloveSkin: effectiveGlove,
    gloveMat,
    accentMat,
    knuckleMat: trimMat,
    isHulk,
    isDino,
    isGoku,
    coversHands: coversHands || isGoku,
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

  const setGripPose = (gripAmount = 0.78, immediate = false) => {
    gloveApi.setFingerPose(gripAmount, immediate);
  };
  setGripPose(handMode === 'knife' ? 0.96 : 0.78, true);

  const _up = new THREE.Vector3(0, 1, 0);
  const _dir = new THREE.Vector3();
  const _dirNorm = new THREE.Vector3();
  const _palmPos = new THREE.Vector3();
  const _cuffPos = new THREE.Vector3();
  const _elbowPos = new THREE.Vector3();
  const cuffLocalZ = wristCuffZ - 0.008;

  const poseToWrist = (wristTarget, wristOrient = null) => {
    const wx = clampAngle(wristTarget.x, -0.42, 0.42);
    const wy = clampAngle(wristTarget.y, -0.42, 0.24);
    const wz = clampAngle(wristTarget.z, -0.68, 0.14);
    _palmPos.set(wx, wy, wz);

    // Subtle natural wrist yaw/pitch angled slightly inward along weapon (NOT Group.lookAt which flips +Z!)
    const yawWrist = (isRight ? -0.10 : 0.14) + (wristOrient?.yaw || 0);
    const pitchWrist = 0.04 + (wristOrient?.pitch || 0);
    const curRollZ = rollZ + (wristOrient?.roll || 0);
    handRoll.rotation.z = curRollZ;

    handMount.position.copy(_palmPos);
    handMount.rotation.set(pitchWrist, yawWrist, 0);

    // Compute exact cuff center in armRoot coordinates so forearm inserts cleanly into the wrist collar
    const cosY = Math.cos(yawWrist);
    const sinY = Math.sin(yawWrist);
    const locX = -palmOffsetY * Math.sin(curRollZ);
    const locY = palmOffsetY * Math.cos(curRollZ);
    _cuffPos.set(
      wx + locX * cosY + cuffLocalZ * sinY,
      wy + locY - cuffLocalZ * Math.sin(pitchWrist),
      wz - locX * sinY + cuffLocalZ * cosY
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

  return {
    armRoot,
    handGroup: handMount,
    rightHandNode,
    poseToWrist,
    setGripPose,
    setFingerPose: gloveApi.setFingerPose,
    updateFingers: gloveApi.updateFingers,
    shoulderOrigin,
  };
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
  let weaponRoot;
  let magMesh = null;
  let boltMesh = null;
  let triggerMesh = null;
  let butterflyRig = null;
  let knifeRig = null;
  let knifeHolder = null;
  let muzzlePos;
  let ejectPos;
  let leftGripAnchor;
  let rightGripAnchor;
  let handMode;
  let detailedRig = null;
  let adsPoseOverride = null;
  let cockConfig = null;
  let gripFingerConfig = null;

  if (DETAILED_WEAPON_IDS.has(weaponId)) {
    detailedRig = buildDetailedWeaponMesh(weaponId, skinId, { isStatTrack, statCount, viewMode: 'firstPerson' });
    weaponRoot = detailedRig.mesh;
    handMode = detailedRig.handMode;
    magMesh = detailedRig.magGroup;
    boltMesh = detailedRig.boltMesh;
    triggerMesh = detailedRig.triggerMesh;
    rightGripAnchor = detailedRig.rightGripAnchor.clone();
    leftGripAnchor = detailedRig.leftGripAnchor.clone();
    ejectPos = detailedRig.ejectPos.clone();
    muzzlePos = detailedRig.muzzlePoint.position.clone();
    adsPoseOverride = detailedRig.adsPose;
    cockConfig = detailedRig.cockConfig || null;
    gripFingerConfig = detailedRig.gripFingerConfig || null;
  } else {
    const sculpted = buildSculptedWeaponGeometry(weaponId, skinId, isStatTrack, statCount);
    weaponRoot = sculpted.weaponRoot;
    magMesh = sculpted.magMesh;
    boltMesh = sculpted.boltMesh;
    butterflyRig = sculpted.butterflyRig;
    knifeRig = sculpted.knifeRig;
    knifeHolder = sculpted.knifeHolder || null;
    muzzlePos = sculpted.muzzlePos;
    ejectPos = sculpted.ejectPos;
    leftGripAnchor = sculpted.leftGripAnchor;
    rightGripAnchor = sculpted.rightGripAnchor;
    handMode = sculpted.handMode;
  }

  root.add(weaponRoot);

  const rightArm = buildArticulatedArm(charPalette, true, gloveSkin, agentSkin, handMode);
  const leftArm = buildArticulatedArm(charPalette, false, gloveSkin, agentSkin, handMode);

  rightArm.poseToWrist(rightGripAnchor);
  if (handMode === 'knife') {
    rightArm.setFingerPose({ thumb: 0.92, index: 0.98, middle: 1.0, ring: 1.0, pinky: 1.0 }, true);
  } else if (gripFingerConfig?.right) {
    const rg = gripFingerConfig.right;
    rightArm.setFingerPose({
      thumb: rg.thumb,
      index: rg.indexIdle,
      middle: rg.middle,
      ring: rg.ring,
      pinky: rg.pinky,
    }, true);
  } else {
    rightArm.setGripPose(handMode === 'nade' ? 0.65 : 0.88, true);
  }
  if (handMode === 'knife' || handMode === 'nade') {
    leftArm.armRoot.visible = false;
  } else {
    leftArm.poseToWrist(leftGripAnchor);
    if (gripFingerConfig?.left) {
      leftArm.setFingerPose(gripFingerConfig.left, true);
    } else {
      leftArm.setGripPose(handMode === 'pistol' ? 0.82 : 0.60, true);
    }
  }

  root.add(rightArm.armRoot, leftArm.armRoot);

  const isSuppressed = weaponId === 'usp' || weaponId === 'm4a1';
  const flash = createRealisticMuzzleFlashGroup(muzzlePos, isSuppressed);
  root.add(flash.group);

  const skinMeta = SKINS_CATALOG_40.find((s) => s.id === Number(skinId));
  const isKnifeW = handMode === 'knife';
  const allowFx = !(isKnifeW && Number(skinId) <= 0 && weaponId !== 'gold_knife');
  const specialFx = allowFx ? createWeaponSpecialEffects(detailedRig ? detailedRig.mesh : weaponRoot, skinMeta, isKnifeW) : null;
  const lightningFx = (allowFx && skinMeta?.hasLightningEffect) ? specialFx : null;

  const adsPose = adsPoseOverride || WEAPONS[weaponId]?.adsPose || { x: 0.0, y: -0.075, z: -0.23, rx: 0, ry: 0 };

  return {
    group: root,
    weaponRoot,
    detailedRig,
    magMesh,
    boltMesh,
    triggerMesh,
    butterflyRig,
    knifeRig,
    knifeHolder,
    rightHandNode: rightArm.rightHandNode,
    boltRestPos: boltMesh ? boltMesh.position.clone() : new THREE.Vector3(),
    flash,
    muzzlePos,
    ejectPos,
    leftGripAnchor,
    rightGripAnchor,
    handMode,
    cockConfig,
    gripFingerConfig,
    rightArm,
    leftArm,
    adsPose,
    lightningFx,
    specialFx,
  };
}

function createKeypadKeyTexture(label, pressed = false) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = pressed ? '#f59e0b' : '#1e293b';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = pressed ? '#fef08a' : '#475569';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 58, 58);
  ctx.fillStyle = pressed ? '#090d14' : '#f8fafc';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 32, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * First-Person 3D C4 Bomb Viewmodel with dual packs, tactile labeled 4x3 keypad,
 * real-time '7355608' LCD readout, blinking arm LED, and detonator wiring.
 */
export function createC4ViewModel(charPalette = null, gloveSkin = null, agentSkin = null) {
  const root = new THREE.Group();
  const c4Group = new THREE.Group();
  c4Group.position.set(0.02, -0.05, -0.28);
  c4Group.rotation.set(-0.46, 0.12, 0.04);

  const packMat = new THREE.MeshStandardMaterial({ color: 0xc2ab6c, roughness: 0.76, metalness: 0.06 });
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62, metalness: 0.18 });
  const pcbMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.48 });
  const metalClipMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.26, metalness: 0.88 });
  const brassCapMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.88 });

  // Dual stacked C4 explosive bricks
  const blockGeo = createExtrudedProfile([
    [-0.082, -0.022], [-0.082, 0.020], [0.082, 0.020], [0.082, -0.022]
  ], 0.068, 0.006);
  for (const bx of [-0.036, 0.036]) {
    const brick = new THREE.Mesh(blockGeo, packMat);
    brick.position.set(bx, 0, 0);
    c4Group.add(brick);
  }

  // Twin heavy tactical binding straps + metallic buckles
  const strapGeo = createExtrudedProfile([
    [-0.086, -0.026], [-0.086, 0.024], [0.086, 0.024], [0.086, -0.026]
  ], 0.020, 0.002);
  for (const sx of [-0.046, 0.046]) {
    const strap = new THREE.Mesh(strapGeo, tapeMat);
    strap.position.set(sx, 0, 0);
    c4Group.add(strap);
    const buckle = new THREE.Mesh(createWeaponBeveledBlock(0.024, 0.008, 0.020, 0.0012, 2), metalClipMat);
    buckle.position.set(sx, 0.026, -0.045);
    c4Group.add(buckle);
  }

  // Top dark CNC/PCB detonator housing plate (widened so perimeter wire rails stay completely clear of LCD & keypad)
  const pcbPlate = new THREE.Mesh(createWeaponBeveledBlock(0.136, 0.012, 0.148, 0.0022, 2), pcbMat);
  pcbPlate.position.set(0, 0.027, 0.002);
  c4Group.add(pcbPlate);

  // Corner stainless hex screws securing the PCB plate
  for (const sx of [-0.060, 0.060]) {
    for (const sz of [-0.062, 0.064]) {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.004, 6), metalClipMat);
      screw.position.set(sx, 0.034, sz);
      c4Group.add(screw);
    }
  }

  // Brass blasting cap inserted into left block + front terminal block
  const blastingCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0068, 0.0068, 0.032, 12), brassCapMat);
  blastingCap.rotation.x = Math.PI / 2;
  blastingCap.position.set(-0.056, 0.031, -0.054);
  c4Group.add(blastingCap);
  const antennaStub = new THREE.Mesh(new THREE.CylinderGeometry(0.0026, 0.0038, 0.048, 10), tapeMat);
  antennaStub.position.set(0.056, 0.048, -0.058);
  c4Group.add(antennaStub);

  // Arming toggle switch & status LED dome on right rail
  const armLedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });
  const armLed = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 10, 10), armLedMat);
  armLed.position.set(0.056, 0.035, -0.036);
  c4Group.add(armLed);

  const switchBase = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.004, 0.014), metalClipMat);
  switchBase.position.set(-0.055, 0.034, -0.010);
  c4Group.add(switchBase);
  const switchLever = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.012, 8), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 }));
  switchLever.position.set(-0.055, 0.040, -0.011);
  switchLever.rotation.x = -0.35;
  c4Group.add(switchLever);

  // Recessed dark bezel around backlit LCD Screen ('*******' -> '7355608')
  const lcdBezel = new THREE.Mesh(createWeaponBeveledBlock(0.094, 0.004, 0.040, 0.001, 2), tapeMat);
  lcdBezel.position.set(0, 0.0335, -0.038);
  c4Group.add(lcdBezel);

  const lcdScreenMat = new THREE.MeshBasicMaterial({ map: createC4LcdTexture('*******', false) });
  const lcdScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.086, 0.033), lcdScreenMat);
  lcdScreen.position.set(0, 0.036, -0.038);
  lcdScreen.rotation.x = -Math.PI / 2;
  c4Group.add(lcdScreen);

  // Tactile 4x3 Labeled Keypad Buttons ('1'..'9', '*', '0', '#')
  const keyLabels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
  const keyButtons = [];
  const keypadTray = new THREE.Mesh(createWeaponBeveledBlock(0.068, 0.005, 0.074, 0.0012, 2), tapeMat);
  keypadTray.position.set(0, 0.034, 0.032);
  c4Group.add(keypadTray);

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const idx = r * 3 + c;
      const lbl = keyLabels[idx];
      const baseTex = createKeypadKeyTexture(lbl, false);
      const hotTex = createKeypadKeyTexture(lbl, true);
      const sideMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.35 });
      const topMat = new THREE.MeshBasicMaterial({ map: baseTex });
      const btn = new THREE.Mesh(
        new THREE.BoxGeometry(0.0155, 0.0055, 0.0135),
        [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
      );
      const bx = -0.020 + c * 0.020;
      const bz = 0.005 + r * 0.018;
      btn.position.set(bx, 0.038, bz);
      btn.userData = { baseY: 0.038, lbl, baseTex, hotTex, topMat };
      c4Group.add(btn);
      keyButtons.push(btn);
    }
  }

  // Side PCB wire terminal blocks (keep all wires organized along the outer perimeter, NEVER over keypad or LCD)
  for (const side of [-1, 1]) {
    const termF = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.012), metalClipMat);
    termF.position.set(side * 0.056, 0.033, -0.052);
    const termR = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.012), metalClipMat);
    termR.position.set(side * 0.056, 0.033, 0.048);
    c4Group.add(termF, termR);
  }

  // 4 cleanly routed outer perimeter detonator wires hugging the side channels outside keypad/LCD bounds
  const wireDefs = [
    { col: 0xef4444, x0: -0.055, x1: -0.065, x2: -0.055, yArch: 0.038 },
    { col: 0xfacc15, x0: -0.060, x1: -0.070, x2: -0.060, yArch: 0.035 },
    { col: 0x3b82f6, x0: 0.055,  x1: 0.065,  x2: 0.055,  yArch: 0.038 },
    { col: 0x22c55e, x0: 0.060,  x1: 0.070,  x2: 0.060,  yArch: 0.035 },
  ];
  wireDefs.forEach((w) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(w.x0, 0.033, -0.050),
      new THREE.Vector3(w.x1, w.yArch, -0.012),
      new THREE.Vector3(w.x1, w.yArch, 0.022),
      new THREE.Vector3(w.x2, 0.033, 0.048),
    ]);
    const wire = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.0024, 8, false),
      new THREE.MeshStandardMaterial({ color: w.col, roughness: 0.42 })
    );
    c4Group.add(wire);
  });

  root.add(c4Group);

  const leftArm = buildArticulatedArm(charPalette, false, gloveSkin, agentSkin);
  const rightArm = buildArticulatedArm(charPalette, true, gloveSkin, agentSkin);
  leftArm.poseToWrist(new THREE.Vector3(-0.068, -0.06, -0.29));
  rightArm.poseToWrist(new THREE.Vector3(0.045, -0.02, -0.25));
  root.add(leftArm.armRoot, rightArm.armRoot);

  const code = '7355608';
  let lastShownCount = -1;
  let lastActiveBtn = null;
  const setDigitsProgress = (ratio) => {
    const count = Math.min(7, Math.floor(ratio * 7.2));
    if (count !== lastShownCount) {
      lastShownCount = count;
      const str = code.slice(0, count) + '*'.repeat(Math.max(0, 7 - count));
      const oldTex = lcdScreenMat.map;
      lcdScreenMat.map = createC4LcdTexture(str, count >= 7);
      lcdScreenMat.needsUpdate = true;
      oldTex?.dispose();
      armLedMat.emissiveIntensity = count >= 7 ? 2.2 : 0.7 + (count % 2) * 0.9;
    }

    // Press the ACTUAL digit key corresponding to current character in '7355608'
    const digitIndex = Math.min(code.length - 1, Math.floor(ratio * code.length));
    const currentChar = code[digitIndex];
    const targetBtn = keyButtons.find((b) => b.userData.lbl === currentChar) || keyButtons[0];
    const subPhase = (ratio * code.length) - digitIndex;
    const isPressing = subPhase > 0.35 && subPhase < 0.85;

    if (lastActiveBtn && lastActiveBtn !== targetBtn) {
      lastActiveBtn.position.y = lastActiveBtn.userData.baseY;
      lastActiveBtn.userData.topMat.map = lastActiveBtn.userData.baseTex;
      lastActiveBtn.userData.topMat.needsUpdate = true;
    }
    targetBtn.position.y = targetBtn.userData.baseY - (isPressing ? 0.0026 : 0);
    targetBtn.userData.topMat.map = isPressing ? targetBtn.userData.hotTex : targetBtn.userData.baseTex;
    targetBtn.userData.topMat.needsUpdate = true;
    lastActiveBtn = targetBtn;

    c4Group.updateMatrix();
    const worldBtn = targetBtn.position.clone().applyMatrix4(c4Group.matrix);
    const tapLift = Math.sin(subPhase * Math.PI);
    rightArm.poseToWrist(new THREE.Vector3(
      worldBtn.x + 0.014,
      worldBtn.y + 0.016 + (1.0 - tapLift) * 0.022,
      worldBtn.z + 0.018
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
  let weaponRoot;
  let rightGripAnchor;
  let leftGripAnchor;
  let handMode;
  let detailedRig = null;

  if (DETAILED_WEAPON_IDS.has(weaponId)) {
    detailedRig = buildDetailedWeaponMesh(weaponId, skinId, { isStatTrack, statCount, viewMode: 'world' });
    weaponRoot = detailedRig.mesh;
    rightGripAnchor = detailedRig.rightGripAnchor;
    leftGripAnchor = detailedRig.leftGripAnchor;
    handMode = detailedRig.handMode;
  } else {
    const sculpted = buildSculptedWeaponGeometry(weaponId, skinId, isStatTrack, statCount);
    weaponRoot = sculpted.weaponRoot;
    rightGripAnchor = sculpted.rightGripAnchor;
    leftGripAnchor = sculpted.leftGripAnchor;
    handMode = sculpted.handMode;
  }

  const skinMeta = SKINS_CATALOG_40.find((s) => s.id === Number(skinId));
  const allowFx = !(handMode === 'knife' && Number(skinId) <= 0 && weaponId !== 'gold_knife');
  const specialFx = allowFx ? createWeaponSpecialEffects(weaponRoot, skinMeta, handMode === 'knife') : null;
  if (specialFx) specialFx.trigger?.();
  weaponRoot.userData.specialFx = specialFx;
  weaponRoot.userData.detailedRig = detailedRig;
  weaponRoot.userData.rightGripAnchor = rightGripAnchor.clone();
  weaponRoot.userData.leftGripAnchor = leftGripAnchor.clone();
  weaponRoot.userData.handMode = handMode;
  weaponRoot.traverse((m) => {
    if (m.isMesh && !m.userData?.isFx) m.castShadow = true;
  });
  return weaponRoot;
}
