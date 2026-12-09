import * as THREE from 'three';
import { AGENT_SKINS, GLOVE_SKINS } from './skinsData.js';
import {
  ANIMATED_RGB_MATERIALS,
  createSuitTexture,
  createPantsTexture,
  createGloveTexture,
  getClothCreaseBumpTexture,
  disposeObject3D,
} from './skinMaterial.js';
import { purgeLegacyCharactersAndBots } from './fps-rig-ak47-fix.js';
import { createWeaponWorldMesh } from './weapons.js';
import { buildGokuCharacterRig } from './gokuCharacter3D.js';

function makeMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.5,
    metalness: opts.metalness ?? 0.15,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.side ?? THREE.FrontSide,
    map: opts.map ?? null,
    bumpMap: opts.bumpMap ?? null,
    bumpScale: opts.bumpScale ?? 0.008,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });
}

export function roundedBlock(w, h, d, r = 0.025, bevel = 0.01) {
  const b = Math.min(bevel, w * 0.28, h * 0.28, d * 0.28);
  const ww = Math.max(0.004, w - b * 2);
  const hh = Math.max(0.004, h - b * 2);
  const rad = Math.min(r, ww * 0.45, hh * 0.45);
  const s = new THREE.Shape();
  s.moveTo(-ww / 2 + rad, -hh / 2);
  s.lineTo(ww / 2 - rad, -hh / 2);
  s.quadraticCurveTo(ww / 2, -hh / 2, ww / 2, -hh / 2 + rad);
  s.lineTo(ww / 2, hh / 2 - rad);
  s.quadraticCurveTo(ww / 2, hh / 2, ww / 2 - rad, hh / 2);
  s.lineTo(-ww / 2 + rad, hh / 2);
  s.quadraticCurveTo(-ww / 2, hh / 2, -ww / 2, hh / 2 - rad);
  s.lineTo(-ww / 2, -hh / 2 + rad);
  s.quadraticCurveTo(-ww / 2, -hh / 2, -ww / 2 + rad, -hh / 2);

  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.002, d - b * 2),
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: Math.max(0.0008, b),
    bevelThickness: Math.max(0.0008, b),
    curveSegments: 10,
  });
  g.center();
  g.computeVertexNormals();
  return g;
}

export function latheProfile(pts, segs = 22, sx = 1, sz = 1, phiStart = Math.PI) {
  const g = new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(Math.max(0.004, r), y)),
    segs,
    phiStart,
    Math.PI * 2
  );
  g.computeVertexNormals();
  if (sx !== 1 || sz !== 1) g.scale(sx, 1, sz);
  return g;
}

export function curvedPath(coords, radius = 0.02, segs = 20, radSegs = 12) {
  const curve = new THREE.CatmullRomCurve3(coords.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const g = new THREE.TubeGeometry(curve, segs, radius, radSegs, false);
  g.computeVertexNormals();
  return g;
}

/**
 * Normaliza qualquer ID de operador para o único operador ativo atual.
 */
export function resolveSkinKey(_rawId = 'cyberpunk_operator_v1') {
  return 'cyberpunk_operator_v1';
}

const GLOVE_THEMES = {
  tactical_default: { cuff: 0x1f2429, palm: 0x16191d, knuckle: 0x3b424c, finger: 0x1c2024, metal: 0.25, rough: 0.55 },
  crimson_spec: { cuff: 0x6e131b, palm: 0x24070a, knuckle: 0xd12a38, finger: 0x3b0c11, metal: 0.35, rough: 0.42 },
  cobalt_elite: { cuff: 0x123370, palm: 0x091326, knuckle: 0x3278f0, finger: 0x102247, metal: 0.45, rough: 0.38 },
  gold_royale: { cuff: 0x6e510b, palm: 0x241a04, knuckle: 0xf5c22c, finger: 0x3d2d07, metal: 0.82, rough: 0.22 },
  white_classic: { cuff: 0xd0d5dd, palm: 0xf4f6f8, knuckle: 0xffffff, finger: 0xe4e7ec, metal: 0.08, rough: 0.48 },
  // Catalog GLOVE_SKINS IDs
  glove_tactical_black: { cuff: 0x1e293b, palm: 0x0f172a, knuckle: 0x64748b, finger: 0x1e293b, metal: 0.28, rough: 0.52 },
  glove_desert_sand: { cuff: 0x5c4938, palm: 0x3e2e20, knuckle: 0xd97706, finger: 0x5c4938, metal: 0.22, rough: 0.58 },
  glove_arctic_grip: { cuff: 0x334155, palm: 0x1e293b, knuckle: 0x38bdf8, finger: 0xe2e8f0, metal: 0.35, rough: 0.44 },
  glove_cobalt_carbon: { cuff: 0x0f172a, palm: 0x1e3a8a, knuckle: 0x2979ff, finger: 0x0f172a, metal: 0.48, rough: 0.36 },
  glove_crimson_web: { cuff: 0x1c1014, palm: 0x7f1d1d, knuckle: 0xef4444, finger: 0x1c1014, metal: 0.38, rough: 0.42 },
  glove_cyber_neon: { cuff: 0x120d26, palm: 0x4c1d95, knuckle: 0xe040fb, finger: 0x120d26, metal: 0.50, rough: 0.34, emissive: 0x9333ea, emissiveIntensity: 0.35 },
  glove_emerald_viper: { cuff: 0x0f291e, palm: 0x14532d, knuckle: 0x22c55e, finger: 0x0f291e, metal: 0.45, rough: 0.38 },
  glove_thunder_bolt: { cuff: 0x081533, palm: 0x0f2b66, knuckle: 0x38bdf8, finger: 0x081533, metal: 0.62, rough: 0.28, emissive: 0x38bdf8, emissiveIntensity: 0.52 },
  glove_royal_gold: { cuff: 0x1c1917, palm: 0x78350f, knuckle: 0xffd700, finger: 0x1c1917, metal: 0.85, rough: 0.22 },
  glove_chroma_rgb: { cuff: 0x0f172a, palm: 0x020617, knuckle: 0x22d3ee, finger: 0x0f172a, metal: 0.65, rough: 0.28, emissive: 0x22d3ee, emissiveIntensity: 0.82, isRgb: true },
  glove_dark_storm: { cuff: 0x090b16, palm: 0x1e1b4b, knuckle: 0xa855f7, finger: 0x090b16, metal: 0.65, rough: 0.28, emissive: 0x9333ea, emissiveIntensity: 0.58 },
  glove_pass_carbon_amber: { cuff: 0x18181b, palm: 0x18181b, knuckle: 0xf59e0b, finger: 0x27272a, metal: 0.68, rough: 0.28, emissive: 0xf59e0b, emissiveIntensity: 0.18 },
  glove_pass_cyber_katana: { cuff: 0x0f172a, palm: 0x0f172a, knuckle: 0x22d3ee, finger: 0x1e293b, metal: 0.72, rough: 0.24, emissive: 0x22d3ee, emissiveIntensity: 0.34 },
  glove_pass_dragon_scale: { cuff: 0x1f080d, palm: 0x450a0a, knuckle: 0xfbbf24, finger: 0x2b0910, metal: 0.82, rough: 0.20, emissive: 0xfbbf24, emissiveIntensity: 0.30 },
};

function resolveGloveTheme(gloveId = 'tactical_default', gloveSkin = null) {
  if (GLOVE_THEMES[gloveId]) return GLOVE_THEMES[gloveId];
  const gObj = gloveSkin || GLOVE_SKINS.find((g) => g.id === gloveId);
  if (gObj) {
    return {
      cuff: gObj.primary || '#1e293b',
      palm: gObj.knuckle || '#0f172a',
      knuckle: gObj.accent || '#38bdf8',
      finger: gObj.primary || '#1e293b',
      metal: gObj.hasRgbEffect || gObj.hasLightningEffect ? 0.6 : 0.32,
      rough: 0.42,
      emissive: gObj.hasRgbEffect ? gObj.accent : gObj.hasDarkStormEffect ? '#9333ea' : 0x000000,
      emissiveIntensity: gObj.hasRgbEffect ? 0.82 : gObj.hasDarkStormEffect ? 0.55 : 0,
      isRgb: !!gObj.hasRgbEffect,
    };
  }
  return GLOVE_THEMES.tactical_default;
}

/**
 * Luva 3D com punho, tira de ajuste, dorso/palma, proteção nos nós dos dedos
 * e 5 dedos individuais articulados (1ª pessoa, 3ª pessoa, loja e inventário).
 */
export function createGloveHand({
  isLeft = false,
  gloveId = 'tactical_default',
  scale = 1,
  gloveSkin = null,
  gloveMat: matOverride = null,
  accentMat: accentOverride = null,
  knuckleMat: knuckleOverride = null,
  isHulk = false,
  isDino = false,
  isGoku = false,
  coversHands = false,
} = {}) {
  const th = resolveGloveTheme(gloveId, gloveSkin);
  const gCatalog = gloveSkin || GLOVE_SKINS.find((g) => g.id === gloveId) || null;
  const side = isLeft ? -1 : 1;
  const finalScale = (isHulk ? 1.28 : 1.0) * scale;
  const group = new THREE.Group();
  group.name = isLeft ? 'glove_left' : 'glove_right';

  const gloveTex = (!matOverride && !isHulk && !isDino && !isGoku && gCatalog) ? createGloveTexture(gCatalog) : null;
  const cuffMat = (isGoku && accentOverride)
    ? accentOverride
    : (matOverride || makeMat(gloveTex ? 0xffffff : th.cuff, { map: gloveTex, roughness: th.rough, metalness: th.metal }));
  const palmMat = matOverride || makeMat(gloveTex ? 0xffffff : th.palm, { map: gloveTex, roughness: th.rough, metalness: th.metal });
  const knuckleMat = accentOverride || makeMat(th.knuckle, {
    roughness: 0.32,
    metalness: Math.max(0.45, th.metal),
    emissive: th.emissive ?? 0x000000,
    emissiveIntensity: th.emissiveIntensity ?? 0,
  });
  if (th.isRgb && !accentOverride) {
    knuckleMat.userData = { isRgbMat: true };
    ANIMATED_RGB_MATERIALS.add(knuckleMat);
  }
  const fingerMat = (isGoku && matOverride)
    ? matOverride
    : ((!coversHands && knuckleOverride)
        ? knuckleOverride
        : (matOverride || makeMat(th.finger, { roughness: th.rough, metalness: th.metal })));

  if (!isHulk && !isDino) {
    if (isGoku) {
      // Goku's iconic royal-blue cloth wristband (munhequeira) cleanly wrapped over wrist
      const gokuWristband = new THREE.Mesh(
        latheProfile(
          [
            [0.036, -0.052],
            [0.041, -0.024],
            [0.040, 0.012],
            [0.036, 0.036],
            [0.008, 0.042],
          ],
          18,
          1.05,
          0.92
        ),
        cuffMat
      );
      group.add(gokuWristband);
    } else {
      const cuff = new THREE.Mesh(
        latheProfile(
          [
            [0.032, -0.052],
            [0.036, -0.024],
            [0.035, 0],
            [0.006, 0.004],
          ],
          18,
          1.04,
          0.90
        ),
        cuffMat
      );
      group.add(cuff);

      const strap = new THREE.Mesh(
        new THREE.TorusGeometry(0.0365, 0.0045, 10, 20),
        knuckleMat
      );
      strap.rotation.x = Math.PI / 2;
      strap.scale.set(1.04, 0.90, 1);
      strap.position.y = -0.020;
      group.add(strap);

      const clasp = new THREE.Mesh(
        roundedBlock(0.020, 0.012, 0.008, 0.003, 0.002),
        knuckleMat
      );
      clasp.position.set(0, -0.020, 0.034);
      group.add(clasp);
    }
  }

  const palm = new THREE.Mesh(
    roundedBlock(0.078, 0.068, 0.030, 0.018, 0.008),
    palmMat
  );
  palm.position.set(0, -0.082, 0.002);
  group.add(palm);

  if (!isHulk && !isDino && !isGoku) {
    const knuckleGuard = new THREE.Mesh(
      roundedBlock(0.072, 0.018, 0.015, 0.007, 0.004),
      knuckleMat
    );
    knuckleGuard.position.set(0, -0.111, 0.012);
    group.add(knuckleGuard);
  }

  // Polegar articulado com juntas suaves e 2 falanges + metacarpo móvel
  const thumbRoot = new THREE.Group();
  thumbRoot.name = 'thumb';
  thumbRoot.position.set(side * 0.039, -0.072, -0.005);
  const thumbBaseYaw = -side * 0.42;
  const thumbBaseRoll = side * 0.36;
  thumbRoot.rotation.set(0.18, thumbBaseYaw, thumbBaseRoll);

  const thumbKnuckle = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 10, 10), fingerMat);
  thumbRoot.add(thumbKnuckle);

  const t1 = new THREE.Mesh(
    latheProfile(
      [
        [0.0098, -0.026],
        [0.0122, -0.013],
        [0.0132, 0],
      ],
      12
    ),
    fingerMat
  );
  thumbRoot.add(t1);

  const thumbTip = new THREE.Group();
  thumbTip.position.y = -0.026;
  thumbTip.rotation.x = 0.42;
  const thumbMidJoint = new THREE.Mesh(new THREE.SphereGeometry(0.0096, 10, 10), fingerMat);
  thumbTip.add(thumbMidJoint);
  const t2 = new THREE.Mesh(
    latheProfile(
      [
        [0.0076, -0.022],
        [0.0096, -0.010],
        [0.0102, 0],
      ],
      12
    ),
    fingerMat
  );
  thumbTip.add(t2);
  thumbRoot.add(thumbTip);
  group.add(thumbRoot);

  // 4 dedos com 3 falanges articuladas (base, mid, tip) + esferas de junta para dobrar sem vãos
  const fingersMeta = isDino
    ? [
      { name: 'index', x: side * 0.021, l1: 0.022, l2: 0.016, l3: 0.013, r: 0.0108, c1: 0.48, c2: 0.56, c3: 0.42 },
      { name: 'middle', x: 0.0, l1: 0.024, l2: 0.018, l3: 0.014, r: 0.0112, c1: 0.52, c2: 0.60, c3: 0.45 },
      { name: 'ring', x: -side * 0.021, l1: 0.021, l2: 0.015, l3: 0.012, r: 0.0102, c1: 0.56, c2: 0.64, c3: 0.48 },
    ]
    : [
      { name: 'index', x: side * 0.027, l1: 0.022, l2: 0.016, l3: 0.013, r: 0.0104, c1: 0.48, c2: 0.58, c3: 0.44 },
      { name: 'middle', x: side * 0.009, l1: 0.024, l2: 0.018, l3: 0.014, r: 0.0108, c1: 0.52, c2: 0.62, c3: 0.46 },
      { name: 'ring', x: -side * 0.009, l1: 0.022, l2: 0.016, l3: 0.013, r: 0.0104, c1: 0.56, c2: 0.66, c3: 0.48 },
      { name: 'pinky', x: -side * 0.026, l1: 0.018, l2: 0.013, l3: 0.011, r: 0.0092, c1: 0.60, c2: 0.70, c3: 0.52 },
    ];

  const fingers = { thumb: { base: thumbRoot, mid: thumbTip } };
  const clawMat = isDino ? makeMat(0xfef3c7, { roughness: 0.32, metalness: 0.18 }) : null;

  fingersMeta.forEach((f) => {
    const base = new THREE.Group();
    base.name = f.name;
    base.position.set(f.x, -0.114, 0.0);
    base.rotation.x = f.c1;

    const j0 = new THREE.Mesh(new THREE.SphereGeometry(f.r * 1.0, 10, 10), fingerMat);
    base.add(j0);

    const s1 = new THREE.Mesh(
      latheProfile(
        [
          [f.r * 0.92, -f.l1],
          [f.r, -f.l1 * 0.5],
          [f.r * 1.02, 0],
        ],
        12
      ),
      fingerMat
    );
    base.add(s1);

    const mid = new THREE.Group();
    mid.position.y = -f.l1;
    mid.rotation.x = f.c2;

    const j1 = new THREE.Mesh(new THREE.SphereGeometry(f.r * 0.88, 10, 10), fingerMat);
    mid.add(j1);

    const s2 = new THREE.Mesh(
      latheProfile(
        [
          [f.r * 0.78, -f.l2],
          [f.r * 0.88, -f.l2 * 0.5],
          [f.r * 0.90, 0],
        ],
        12
      ),
      fingerMat
    );
    mid.add(s2);

    const tip = new THREE.Group();
    tip.position.y = -f.l2;
    tip.rotation.x = f.c3;

    const j2 = new THREE.Mesh(new THREE.SphereGeometry(f.r * 0.76, 8, 8), fingerMat);
    tip.add(j2);

    const s3 = new THREE.Mesh(
      latheProfile(
        [
          [f.r * 0.56, -f.l3],
          [f.r * 0.72, -f.l3 * 0.45],
          [f.r * 0.78, 0],
        ],
        12
      ),
      fingerMat
    );
    tip.add(s3);

    if (isDino && clawMat) {
      const fClaw = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0075, 0.022, 6), clawMat);
      fClaw.rotation.x = Math.PI;
      fClaw.position.y = -(f.l3 + 0.008);
      tip.add(fClaw);
    }

    mid.add(tip);
    base.add(mid);
    group.add(base);
    fingers[f.name] = { base, mid, tip };
  });

  group.scale.setScalar(finalScale);

  const curPose = {
    thumb: 0.80,
    index: 0.80,
    middle: 0.80,
    ring: 0.80,
    pinky: 0.80,
    thumbSpread: 0.0,
    indexSpread: 0.0,
  };
  const targetPose = { ...curPose };

  function _applyFingerAngles() {
    const th = THREE.MathUtils.clamp(curPose.thumb, 0, 1);
    thumbRoot.rotation.x = THREE.MathUtils.lerp(0.06, 0.56, th);
    thumbRoot.rotation.y = thumbBaseYaw + curPose.thumbSpread * -side * 0.34;
    thumbRoot.rotation.z = thumbBaseRoll + curPose.thumbSpread * side * 0.24;
    thumbTip.rotation.x = THREE.MathUtils.lerp(0.08, 0.72, th);

    fingersMeta.forEach((f) => {
      const ref = fingers[f.name];
      const rawVal = curPose[f.name] !== undefined ? curPose[f.name] : curPose.middle;
      const t = THREE.MathUtils.clamp(rawVal, 0, 1);
      ref.base.rotation.x = THREE.MathUtils.lerp(0.06, f.c1 + 0.36, t);
      ref.base.rotation.z = f.name === 'index' ? (side * curPose.indexSpread * 0.26) : 0;
      ref.mid.rotation.x = THREE.MathUtils.lerp(0.05, f.c2 + 0.32, t);
      ref.tip.rotation.x = THREE.MathUtils.lerp(0.04, f.c3 + 0.28, t);
    });
  }

  function setFingerPose(pose = {}, immediate = false) {
    if (typeof pose === 'number') {
      const t = THREE.MathUtils.clamp(pose, 0, 1);
      targetPose.thumb = t;
      targetPose.index = t;
      targetPose.middle = t;
      targetPose.ring = t;
      targetPose.pinky = t;
      targetPose.thumbSpread = 0;
      targetPose.indexSpread = 0;
    } else if (pose && typeof pose === 'object') {
      if (pose.thumb !== undefined) targetPose.thumb = THREE.MathUtils.clamp(pose.thumb, 0, 1);
      if (pose.index !== undefined) targetPose.index = THREE.MathUtils.clamp(pose.index, 0, 1);
      if (pose.middle !== undefined) targetPose.middle = THREE.MathUtils.clamp(pose.middle, 0, 1);
      if (pose.ring !== undefined) targetPose.ring = THREE.MathUtils.clamp(pose.ring, 0, 1);
      if (pose.pinky !== undefined) targetPose.pinky = THREE.MathUtils.clamp(pose.pinky, 0, 1);
      if (pose.thumbSpread !== undefined) targetPose.thumbSpread = THREE.MathUtils.clamp(pose.thumbSpread, -1, 1);
      if (pose.indexSpread !== undefined) targetPose.indexSpread = THREE.MathUtils.clamp(pose.indexSpread, -1, 1);
    }
    if (immediate) {
      Object.assign(curPose, targetPose);
      _applyFingerAngles();
    }
  }

  function updateFingers(dt = 0.016) {
    const k = 1 - Math.exp(-26 * Math.max(0.001, dt));
    curPose.thumb = THREE.MathUtils.lerp(curPose.thumb, targetPose.thumb, k);
    curPose.index = THREE.MathUtils.lerp(curPose.index, targetPose.index, k);
    curPose.middle = THREE.MathUtils.lerp(curPose.middle, targetPose.middle, k);
    curPose.ring = THREE.MathUtils.lerp(curPose.ring, targetPose.ring, k);
    curPose.pinky = THREE.MathUtils.lerp(curPose.pinky, targetPose.pinky, k);
    curPose.thumbSpread = THREE.MathUtils.lerp(curPose.thumbSpread, targetPose.thumbSpread, k);
    curPose.indexSpread = THREE.MathUtils.lerp(curPose.indexSpread, targetPose.indexSpread, k);
    _applyFingerAngles();
  }

  function setGrip(grip = 0.80, immediate = true) {
    setFingerPose(grip, immediate);
  }

  setGrip(0.80, true);
  return {
    group,
    setGrip,
    setGripAmount: setGrip,
    setGripPose: setGrip,
    setFingerPose,
    updateFingers,
    fingers,
  };
}

function buildLimb({
  name,
  isLeft,
  origin,
  upperLen,
  lowerLen,
  rTop,
  rMid,
  rBot,
  matUpper,
  matLower,
  matSkin = null,
  isArm,
  isShortSleeve = false,
  isCargoPants = false,
  hasWatch = false,
  gloveId,
  gloveSkin = null,
  gloveMat = null,
  isHulk = false,
  isDino = false,
  coversHands = false,
  handScale = 1,
  skinKey = 'soldier',
  sp = null,
  pal = null,
}) {
  const root = new THREE.Group();
  root.name = `${name}Root`;
  root.position.copy(origin);
  root.rotation.order = 'YXZ';

  if (isArm) {
    // Deltóide anatômico esculpido e integrado ao ombro
    const side = isLeft ? 1 : -1;
    const deltoid = new THREE.Mesh(
      latheProfile(
        [
          [rTop * 0.90, -0.105],
          [rTop * 1.15, -0.042],
          [rTop * 0.94, 0.026],
        ],
        20,
        1.08,
        0.98
      ),
      matUpper
    );
    deltoid.position.set(-side * 0.012, 0, 0);
    deltoid.castShadow = true;
    root.add(deltoid);

    if (isShortSleeve && matSkin) {
      // Manga curta com bainha dobrada realista e antebraço/bíceps inferior exposto
      const sleeveMesh = new THREE.Mesh(
        latheProfile(
          [
            [rMid * 1.08, -upperLen * 0.72],
            [rMid * 1.14, -upperLen * 0.66],
            [rTop * 1.07, -upperLen * 0.30],
            [rTop * 1.06, -upperLen * 0.10],
            [rTop * 0.94, rTop * 0.16],
            [0.010, rTop * 0.42],
          ],
          20
        ),
        matUpper
      );
      sleeveMesh.castShadow = true;
      root.add(sleeveMesh);

      const cuffRoll = new THREE.Mesh(
        new THREE.TorusGeometry(rMid * 1.07, 0.0085, 8, 20),
        matUpper
      );
      cuffRoll.rotation.x = Math.PI / 2;
      cuffRoll.position.y = -upperLen * 0.69;
      root.add(cuffRoll);

      const bareElbowArm = new THREE.Mesh(
        latheProfile(
          [
            [rMid * 0.84, -upperLen - rMid * 0.28],
            [rMid * 0.94, -upperLen - rMid * 0.06],
            [rMid * 0.98, -upperLen * 0.86],
            [rMid * 1.02, -upperLen * 0.68],
            [0.012, -upperLen * 0.58],
          ],
          18
        ),
        matSkin
      );
      bareElbowArm.castShadow = true;
      root.add(bareElbowArm);
    } else {
      const upper = new THREE.Mesh(
        latheProfile(
          [
            [rMid * 0.86, -upperLen - rMid * 0.30],
            [rMid * 0.96, -upperLen - rMid * 0.08],
            [rMid * 1.04, -upperLen * 0.84],
            [rMid * 0.96, -upperLen * 0.66],
            [(rTop + rMid) * 0.58, -upperLen * 0.42],
            [rTop * 1.06, -upperLen * 0.14],
            [rTop * 0.94, rTop * 0.14],
            [0.010, rTop * 0.44],
          ],
          20
        ),
        matUpper
      );
      upper.castShadow = true;
      root.add(upper);
    }
  } else {
    // Coxa anatômica (quadríceps definido ou calça cargo com dobras reais de tecido)
    const upperPts = isCargoPants
      ? [
          [rMid * 0.86, -upperLen - rMid * 0.28],
          [rMid * 0.98, -upperLen - rMid * 0.06],
          [rMid * 1.06, -upperLen * 0.86],
          [rMid * 0.99, -upperLen * 0.72],
          [(rTop + rMid) * 0.59, -upperLen * 0.50],
          [rTop * 1.11, -upperLen * 0.26],
          [rTop * 1.06, -upperLen * 0.10],
          [rTop * 0.94, rTop * 0.16],
          [0.012, rTop * 0.42],
        ]
      : [
          [rMid * 0.86, -upperLen - rMid * 0.28],
          [rMid * 0.96, -upperLen - rMid * 0.06],
          [rMid * 1.00, -upperLen * 0.86],
          [(rTop + rMid) * 0.57, -upperLen * 0.44],
          [rTop * 1.07, -upperLen * 0.16],
          [rTop * 0.94, rTop * 0.15],
          [0.010, rTop * 0.44],
        ];
    const upper = new THREE.Mesh(latheProfile(upperPts, 20), matUpper);
    upper.castShadow = true;
    root.add(upper);
  }

  const joint = new THREE.Group();
  joint.name = `${name}Joint`;
  joint.position.y = -upperLen;
  joint.rotation.order = 'YXZ';

  if (isArm) {
    const side = isLeft ? 1 : -1;
    root.rotation.set(-0.18, side * 0.10, side * 0.16);
    joint.rotation.set(-0.34, 0, 0);
  } else {
    joint.rotation.set(0.08, 0, 0);
  }

  const lowerPts = isArm
    ? [
        [rBot * 0.92, -lowerLen - rBot * 0.12],
        [rBot * 0.96, -lowerLen],
        [rBot * 1.03, -lowerLen * 0.76],
        [rMid * 1.08, -lowerLen * 0.30],
        [rMid * 0.94, -0.01],
        [rMid * 0.84, rMid * 0.16],
        [0.010, rMid * 0.32],
      ]
    : isCargoPants
      ? [
          [rBot * 0.96, -lowerLen - rBot * 0.10],
          [rBot * 1.05, -lowerLen + 0.015],
          [rBot * 1.18, -lowerLen * 0.82],
          [rMid * 0.92, -lowerLen * 0.62],
          [rMid * 1.08, -lowerLen * 0.32],
          [rMid * 0.96, -0.02],
          [rMid * 0.85, rMid * 0.16],
          [0.010, rMid * 0.32],
        ]
      : [
          [rBot * 0.94, -lowerLen - rBot * 0.12],
          [rBot, -lowerLen],
          [rMid * 0.88, -lowerLen * 0.68],
          [rMid * 1.09, -lowerLen * 0.30],
          [rMid * 0.94, -0.01],
          [rMid * 0.84, rMid * 0.16],
          [0.010, rMid * 0.32],
        ];

  const lower = new THREE.Mesh(
    latheProfile(lowerPts, 20),
    isArm && isShortSleeve && matSkin ? matSkin : matLower
  );
  lower.castShadow = true;
  joint.add(lower);

  // Relógio tático no punho esquerdo de operadores com manga curta
  if (isArm && hasWatch && isLeft) {
    const watchStrapMat = makeMat(0x090b0f, { roughness: 0.65, metalness: 0.18 });
    const watchFaceMat = makeMat(0x1e293b, { roughness: 0.20, metalness: 0.78 });
    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(rBot * 0.98, 0.006, 8, 18),
      watchStrapMat
    );
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, -lowerLen * 0.88, 0);
    joint.add(strap);
    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.010, 14),
      watchFaceMat
    );
    dial.rotation.z = Math.PI / 2;
    dial.position.set(rBot * 0.94, -lowerLen * 0.88, 0.008);
    joint.add(dial);
  }

  const end = new THREE.Group();
  end.name = `${name}End`;
  end.position.y = -lowerLen;

  let glove = null;
  if (isArm) {
    glove = createGloveHand({
      isLeft,
      gloveId,
      gloveSkin,
      gloveMat,
      scale: handScale,
      isHulk,
      isDino,
      coversHands,
    });
    end.add(glove.group);
  }

  joint.add(end);
  root.add(joint);

  return { root, joint, end, handMount: end, glove, upperLen, lowerLen, handScale };
}

export function clampRig(rig) {
  if (!rig) return;
  const { pelvis, spine, chest, neck, headGroup, limbs } = rig;
  if (pelvis) pelvis.position.y = THREE.MathUtils.clamp(pelvis.position.y, 0.58, 1.02);
  if (spine) spine.rotation.x = THREE.MathUtils.clamp(spine.rotation.x, -0.35, 0.55);
  if (chest) chest.rotation.x = THREE.MathUtils.clamp(chest.rotation.x, -0.25, 0.35);
  if (neck) neck.rotation.x = THREE.MathUtils.clamp(neck.rotation.x, -0.45, 0.45);
  if (headGroup) {
    headGroup.rotation.x = THREE.MathUtils.clamp(headGroup.rotation.x, -0.75, 0.75);
    headGroup.rotation.y = THREE.MathUtils.clamp(headGroup.rotation.y, -1.1, 1.1);
  }
  ['leftArm', 'rightArm'].forEach((k) => {
    const arm = limbs?.[k];
    if (!arm) return;
    arm.root.rotation.x = THREE.MathUtils.clamp(arm.root.rotation.x, -2.1, 1.1);
    arm.joint.rotation.x = THREE.MathUtils.clamp(arm.joint.rotation.x, -2.25, 0.35);
  });
  ['leftLeg', 'rightLeg'].forEach((k) => {
    const leg = limbs?.[k];
    if (!leg) return;
    leg.root.rotation.x = THREE.MathUtils.clamp(leg.root.rotation.x, -1.25, 1.05);
    leg.joint.rotation.x = THREE.MathUtils.clamp(leg.joint.rotation.x, 0.0, 2.05);
  });
}

/**
 * Constrói o operador ativo atual usando o rig oficial.
 */
export function buildSkinCharacter(rawSkinId = 'cyberpunk_operator_v1', gloveId = 'tactical_default', options = {}) {
  const catalogAgent =
    options.agentSkin ||
    AGENT_SKINS.find((a) => a.id === rawSkinId) ||
    AGENT_SKINS[0] ||
    null;
  const resolvedGlove =
    options.gloveSkin ||
    GLOVE_SKINS.find((g) => g.id === gloveId) ||
    null;
  const resolvedGloveId = resolvedGlove?.id || gloveId || 'tactical_default';

  const skinKey = resolveSkinKey(rawSkinId);

  return buildGokuCharacterRig({
    options: {
      ...options,
      skinKey,
      agentSkin: catalogAgent || options.agentSkin,
      gloveSkin: resolvedGlove || options.gloveSkin,
      gloveId: resolvedGloveId,
    },
    createWeaponWorldMesh,
    onModelMounted: options.onModelMounted,
  });
}

/**
 * Monta o operador atual no parent (lobby, inventário, loja ou partida), purgando qualquer personagem/bot legado antes.
 */
export function mountSkinOnScene(parent, prevObj, skinId, gloveId = 'tactical_default', options = {}) {
  if (!parent) return null;

  purgeLegacyCharactersAndBots(parent);

  const oldRoot = prevObj?.root || prevObj?.group || prevObj;
  if (oldRoot) {
    if (oldRoot.parent) oldRoot.parent.remove(oldRoot);
    disposeObject3D(oldRoot);
  }

  const rig = buildSkinCharacter(skinId, gloveId, options);
  parent.add(rig.root);
  return rig;
}

export function buildRealisticCharacter(rawSkinId = 'cyberpunk_operator_v1', gloveId = 'tactical_default', options = {}) {
  return buildSkinCharacter(rawSkinId, gloveId, options);
}

export function replaceCharacterMesh(parent, previousObj, skinId, gloveId = 'tactical_default', options = {}) {
  return mountSkinOnScene(parent, previousObj, skinId, gloveId, options);
}
