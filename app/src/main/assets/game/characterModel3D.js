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
import { buildCharacterFootwear, applyCharacterOutfitDetails } from './characterDetails3D.js';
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
 * Normaliza qualquer nome/ID de skin (incluindo IDs de AGENT_SKINS ct_/tr_) para um canônico único.
 */
export function resolveSkinKey(rawId = 'soldier') {
  const k = String(rawId || 'soldier')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_');

  const aliases = {
    soldier: 'soldier',
    soldado: 'soldier',
    operador: 'soldier',
    team_kit: 'soldier',
    kit_time: 'soldier',
    ct_default_patrol: 'ct_default_patrol',
    tr_default_raider: 'tr_default_raider',
    ct_urban_tactical: 'ct_urban_tactical',
    tr_desert_shadow: 'tr_desert_shadow',
    ct_cobalt_breacher: 'ct_cobalt_breacher',
    tr_rust_enforcer: 'tr_rust_enforcer',
    goku: 'goku',
    tr_goku: 'goku',
    dino: 'dino',
    dinossauro: 'dino',
    tr_dinossauro: 'dino',
    dinosaur: 'dino',
    iron_man: 'iron_man',
    ironman: 'iron_man',
    ct_ironman: 'iron_man',
    homem_de_ferro: 'iron_man',
    batman: 'batman',
    ct_batman: 'batman',
    superman: 'superman',
    ct_superman: 'superman',
    flash: 'flash',
    ct_flash: 'flash',
    deadpool: 'deadpool',
    tr_deadpool: 'deadpool',
    spider_man: 'spider_man',
    spiderman: 'spider_man',
    ct_spiderman: 'spider_man',
    homem_aranha: 'spider_man',
    aranha: 'spider_man',
    black_spider_man: 'black_spider_man',
    symbiote: 'black_spider_man',
    tr_symbiote: 'black_spider_man',
    homem_aranha_preto: 'black_spider_man',
    simbionte: 'black_spider_man',
    venom_suit: 'black_spider_man',
    joker: 'joker',
    tr_joker: 'joker',
    coringa: 'joker',
    deathstroke: 'deathstroke',
    tr_deathstroke: 'deathstroke',
    terminator: 'terminator',
    t800: 'terminator',
    tr_terminator_t800: 'terminator',
    exterminador: 'terminator',
    jigsaw_billy: 'jigsaw_billy',
    saw: 'jigsaw_billy',
    tr_saw: 'jigsaw_billy',
    jogos_mortais: 'jigsaw_billy',
    billy: 'jigsaw_billy',
    money_heist: 'money_heist',
    lacasa: 'money_heist',
    tr_lacasa: 'money_heist',
    la_casa_de_papel: 'money_heist',
    casa_de_papel: 'money_heist',
    super_mario: 'super_mario',
    mario: 'super_mario',
    ct_mario: 'super_mario',
    chaves: 'chaves',
    ct_chaves: 'chaves',
    it_clown: 'it_clown',
    pennywise: 'it_clown',
    tr_pennywise: 'it_clown',
    palhaco_it: 'it_clown',
    palhaco: 'it_clown',
    it: 'it_clown',
    pedreiro: 'pedreiro',
    ct_pedreiro: 'pedreiro',
    mecanico: 'mecanico',
    ct_mecanico: 'mecanico',
    lenhador: 'lenhador',
    tr_lenhador: 'lenhador',
    homem_de_preto: 'homem_de_preto',
    ct_homem_de_preto: 'homem_de_preto',
    valkyrie_prime: 'valkyrie_prime',
    ct_valkyrie_prime: 'valkyrie_prime',
    oni_samurai: 'oni_samurai',
    tr_oni_samurai: 'oni_samurai',
    phantom_specter: 'phantom_specter',
    ct_phantom_specter: 'phantom_specter',
  };

  if (aliases[k]) return aliases[k];
  const stripped = k.replace(/^(ct|tr)_/, '');
  return aliases[stripped] || 'soldier';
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
  } else {
    buildCharacterFootwear(end, skinKey, sp || { lrB: rBot }, pal, matLower);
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
 * Constrói cada skin com geometria, cores, acessórios e proporções próprias.
 * `modelPivot.rotation.y = Math.PI` garante que o boneco encare -Z no mundo (alinhado com bots e câmeras).
 */
export function buildSkinCharacter(rawSkinId = 'soldier', gloveId = 'tactical_default', options = {}) {
  const catalogAgent =
    options.agentSkin ||
    AGENT_SKINS.find((a) => a.id === rawSkinId) ||
    null;
  const resolvedGlove =
    options.gloveSkin ||
    GLOVE_SKINS.find((g) => g.id === gloveId) ||
    null;
  const resolvedGloveId = resolvedGlove?.id || gloveId || 'tactical_default';

  const isTR =
    options.team === 'T' ||
    options.team === 'TR' ||
    catalogAgent?.side === 'TR' ||
    /^tr_/.test(String(rawSkinId || '').toLowerCase());

  const rawKey = resolveSkinKey(rawSkinId);
  const skinKey = rawKey === 'soldier' ? (isTR ? 'tr_default_raider' : 'ct_default_patrol') : rawKey;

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

function _buildLegacyGeometricFallbackUnused(skinKey, catalogAgent, resolvedGloveId, options, createWeaponWorldMesh) {

  const root = new THREE.Group();
  root.name = `skin_${skinKey}`;

  // Pivô interno gira 180° para que a frente construída em +Z aponte para -Z no espaço do root
  const modelPivot = new THREE.Group();
  modelPivot.rotation.y = Math.PI;
  root.add(modelPivot);

  const pelvis = new THREE.Group();
  pelvis.name = 'pelvis';
  pelvis.position.set(0, 0.92, 0);
  pelvis.rotation.order = 'YXZ';
  modelPivot.add(pelvis);

  const spine = new THREE.Group();
  spine.name = 'spine';
  spine.position.set(0, 0.075, 0);
  spine.rotation.order = 'YXZ';
  pelvis.add(spine);

  const chest = new THREE.Group();
  chest.name = 'chest';
  chest.position.set(0, 0.23, 0);
  chest.rotation.order = 'YXZ';
  spine.add(chest);

  const neck = new THREE.Group();
  neck.name = 'neck';
  neck.position.set(0, 0.21, 0.01);
  chest.add(neck);

  const headGroup = new THREE.Group();
  headGroup.name = 'headGroup';
  headGroup.position.set(0, 0.092, 0.01);
  headGroup.rotation.order = 'YXZ';
  neck.add(headGroup);

  const weaponMount = new THREE.Group();
  weaponMount.name = 'weaponMount';
  chest.add(weaponMount);

  const pal = catalogAgent?.palette || null;
  const specs = {
    ct_default_patrol: {
      torso: pal?.suit || 0x334155, leg: pal?.pants || 0x273447, head: pal?.skin || 0xd8a682, arm: pal?.suit || 0x334155,
      helmet: pal?.helmet || 0x2b4c7e, vest: pal?.vest || 0x1e293b, visor: pal?.visor || 0x4fc3f7,
      sx: 1.03, sz: 0.72, sw: 0.214, ch: 0.46,
      arT: 0.064, arM: 0.056, arB: 0.044, lrT: 0.088, lrM: 0.075, lrB: 0.056, hs: 1.0,
    },
    tr_default_raider: {
      torso: pal?.suit || 0x6d4c41, leg: pal?.pants || 0x4a372d, head: pal?.skin || 0xcfa07b, arm: pal?.suit || 0x6d4c41,
      helmet: pal?.helmet || 0x8c6d3f, vest: pal?.vest || 0x4e342e, visor: pal?.visor || 0xff9800,
      sx: 1.00, sz: 0.71, sw: 0.208, ch: 0.455,
      arT: 0.060, arM: 0.053, arB: 0.043, lrT: 0.084, lrM: 0.072, lrB: 0.055, hs: 1.0,
    },
    ct_urban_tactical: {
      torso: pal?.suit || 0x14171c, leg: pal?.pants || 0x111318, head: pal?.skin || 0xd8a682, arm: pal?.suit || 0x14171c,
      helmet: pal?.helmet || 0x14171c, vest: pal?.vest || 0x0e1015, visor: pal?.visor || 0x93c5fd,
      sx: 1.05, sz: 0.74, sw: 0.218, ch: 0.465,
      arT: 0.066, arM: 0.058, arB: 0.045, lrT: 0.089, lrM: 0.076, lrB: 0.057, hs: 1.0,
    },
    tr_desert_shadow: {
      torso: pal?.suit || 0x785c3a, leg: pal?.pants || 0x57432a, head: pal?.skin || 0xc99772, arm: pal?.suit || 0x785c3a,
      helmet: pal?.helmet || 0xa16207, vest: pal?.vest || 0x292524, visor: pal?.visor || 0xfde047,
      sx: 0.99, sz: 0.70, sw: 0.206, ch: 0.46,
      arT: 0.059, arM: 0.052, arB: 0.043, lrT: 0.083, lrM: 0.072, lrB: 0.055, hs: 0.99,
    },
    ct_cobalt_breacher: {
      torso: pal?.suit || 0x1e293b, leg: pal?.pants || 0x172554, head: pal?.skin || 0xd8a682, arm: pal?.suit || 0x1e293b,
      helmet: pal?.helmet || 0x1565c0, vest: pal?.vest || 0x0d47a1, visor: pal?.visor || 0x80d8ff,
      sx: 1.08, sz: 0.76, sw: 0.224, ch: 0.47,
      arT: 0.067, arM: 0.058, arB: 0.047, lrT: 0.090, lrM: 0.078, lrB: 0.059, hs: 1.03,
    },
    tr_rust_enforcer: {
      torso: pal?.suit || 0x292524, leg: pal?.pants || 0x1c1917, head: pal?.skin || 0xcfa07b, arm: pal?.suit || 0x292524,
      helmet: pal?.helmet || 0x7f1d1d, vest: pal?.vest || 0x450a0a, visor: pal?.visor || 0xff5252,
      sx: 1.07, sz: 0.75, sw: 0.222, ch: 0.468,
      arT: 0.066, arM: 0.058, arB: 0.047, lrT: 0.089, lrM: 0.077, lrB: 0.058, hs: 1.02,
    },
    dino: {
      torso: 0x15803d, leg: 0x166534, head: 0x15803d, arm: 0x15803d,
      sx: 1.08, sz: 0.85, sw: 0.22, ch: 0.44,
      arT: 0.064, arM: 0.056, arB: 0.048, lrT: 0.090, lrM: 0.080, lrB: 0.062, hs: 1.1,
    },
    iron_man: {
      torso: 0xa81818, leg: 0x8f1414, head: 0xa81818, arm: 0xa81818,
      metal: 0.90, rough: 0.20, sx: 1.08, sz: 0.77, sw: 0.224, ch: 0.455,
      arT: 0.069, arM: 0.060, arB: 0.049, lrT: 0.091, lrM: 0.080, lrB: 0.061, hs: 1.05,
    },
    batman: {
      torso: 0x22262e, leg: 0x15171c, head: 0x15171c, arm: 0x22262e,
      sx: 1.11, sz: 0.77, sw: 0.226, ch: 0.455,
      arT: 0.069, arM: 0.060, arB: 0.050, lrT: 0.091, lrM: 0.080, lrB: 0.062, hs: 1.05,
    },
    superman: {
      torso: 0x1b5dd6, leg: 0x1b5dd6, head: 0xeab996, arm: 0x1b5dd6,
      sx: 1.13, sz: 0.78, sw: 0.232, ch: 0.46,
      arT: 0.072, arM: 0.064, arB: 0.052, lrT: 0.092, lrM: 0.082, lrB: 0.062, hs: 1.05,
    },
    flash: {
      torso: 0xd11b22, leg: 0xd11b22, head: 0xd11b22, arm: 0xd11b22,
      sx: 1.03, sz: 0.72, sw: 0.212, ch: 0.44,
      arT: 0.063, arM: 0.056, arB: 0.046, lrT: 0.085, lrM: 0.075, lrB: 0.058, hs: 1.0,
    },
    deadpool: {
      torso: 0xb81d24, leg: 0x1a1c20, head: 0xb81d24, arm: 0xb81d24,
      sx: 1.03, sz: 0.72, sw: 0.216, ch: 0.44,
      arT: 0.064, arM: 0.056, arB: 0.046, lrT: 0.085, lrM: 0.076, lrB: 0.058, hs: 1.02,
    },
    spider_man: {
      torso: 0xc81e2b, leg: 0x1d4ea8, head: 0xc81e2b, arm: 0xc81e2b,
      sx: 1.0, sz: 0.70, sw: 0.21, ch: 0.44,
      arT: 0.060, arM: 0.054, arB: 0.045, lrT: 0.082, lrM: 0.074, lrB: 0.056, hs: 1.0,
    },
    black_spider_man: {
      torso: 0x111216, leg: 0x111216, head: 0x111216, arm: 0x111216,
      metal: 0.35, rough: 0.30, sx: 1.02, sz: 0.72, sw: 0.215, ch: 0.44,
      arT: 0.062, arM: 0.056, arB: 0.046, lrT: 0.084, lrM: 0.075, lrB: 0.058, hs: 1.02,
    },
    joker: {
      torso: 0x5f2094, leg: 0x481673, head: 0xf5f6f8, arm: 0x5f2094,
      sx: 1.02, sz: 0.72, sw: 0.21, ch: 0.45,
      arT: 0.060, arM: 0.054, arB: 0.045, lrT: 0.082, lrM: 0.074, lrB: 0.056, hs: 1.0,
    },
    deathstroke: {
      torso: 0x334155, leg: 0x1e293b, head: 0xea580c, arm: 0x334155,
      metal: 0.35, rough: 0.44, sx: 1.08, sz: 0.76, sw: 0.22, ch: 0.45,
      arT: 0.066, arM: 0.058, arB: 0.048, lrT: 0.088, lrM: 0.078, lrB: 0.060, hs: 1.04,
    },
    terminator: {
      torso: 0x1c1e24, leg: 0x17181c, head: 0xe5b593, arm: 0x1c1e24,
      metal: 0.30, rough: 0.42, sx: 1.08, sz: 0.76, sw: 0.22, ch: 0.45,
      arT: 0.066, arM: 0.058, arB: 0.048, lrT: 0.088, lrM: 0.078, lrB: 0.060, hs: 1.04,
    },
    jigsaw_billy: {
      torso: 0x16161a, leg: 0x16161a, head: 0xf7f7f9, arm: 0x16161a,
      sx: 0.96, sz: 0.68, sw: 0.20, ch: 0.42,
      arT: 0.058, arM: 0.052, arB: 0.044, lrT: 0.080, lrM: 0.072, lrB: 0.055, hs: 0.98,
    },
    money_heist: {
      torso: 0xc92626, leg: 0xc92626, head: 0xe8b896, arm: 0xc92626,
      sx: 1.03, sz: 0.74, sw: 0.215, ch: 0.44,
      arT: 0.063, arM: 0.056, arB: 0.046, lrT: 0.085, lrM: 0.076, lrB: 0.058, hs: 1.0,
    },
    super_mario: {
      torso: 0x1e56c7, leg: 0x1e56c7, head: 0xf0be99, arm: 0xd32f2f,
      sx: 1.08, sz: 0.78, sw: 0.21, ch: 0.42,
      arT: 0.062, arM: 0.056, arB: 0.046, lrT: 0.086, lrM: 0.076, lrB: 0.058, hs: 1.02,
    },
    chaves: {
      torso: 0xd98a26, leg: 0x6e4b3b, head: 0xe8b896, arm: 0xd98a26,
      sx: 0.96, sz: 0.68, sw: 0.20, ch: 0.42,
      arT: 0.056, arM: 0.050, arB: 0.042, lrT: 0.078, lrM: 0.070, lrB: 0.054, hs: 0.98,
    },
    it_clown: {
      torso: 0xd4d6dc, leg: 0xc4c7cf, head: 0xf5f5f7, arm: 0xd4d6dc,
      sx: 1.0, sz: 0.72, sw: 0.21, ch: 0.44,
      arT: 0.060, arM: 0.054, arB: 0.045, lrT: 0.082, lrM: 0.074, lrB: 0.056, hs: 1.02,
    },
    pedreiro: {
      torso: 0x2563eb, leg: 0x475569, head: 0xc9916b, arm: 0x2563eb,
      sx: 1.06, sz: 0.76, sw: 0.22, ch: 0.44,
      arT: 0.065, arM: 0.058, arB: 0.048, lrT: 0.086, lrM: 0.077, lrB: 0.059, hs: 1.02,
    },
    mecanico: {
      torso: 0x1d4ed8, leg: 0x1e3a8a, head: 0xd4a37f, arm: 0x1d4ed8,
      sx: 1.03, sz: 0.74, sw: 0.215, ch: 0.44,
      arT: 0.062, arM: 0.056, arB: 0.046, lrT: 0.085, lrM: 0.076, lrB: 0.058, hs: 1.0,
    },
    lenhador: {
      torso: 0xdc2626, leg: 0x1e3a8a, head: 0xd8a682, arm: 0xdc2626,
      sx: 1.15, sz: 0.82, sw: 0.24, ch: 0.47,
      arT: 0.075, arM: 0.066, arB: 0.054, lrT: 0.095, lrM: 0.085, lrB: 0.065, hs: 1.08,
    },
    homem_de_preto: {
      torso: 0x111827, leg: 0x09090b, head: 0xe0b08d, arm: 0x111827,
      sx: 1.02, sz: 0.72, sw: 0.21, ch: 0.44,
      arT: 0.061, arM: 0.055, arB: 0.045, lrT: 0.083, lrM: 0.074, lrB: 0.056, hs: 1.0,
    },
    valkyrie_prime: {
      torso: pal?.suit || 0xf1f5f9, leg: pal?.pants || 0x1e293b, head: pal?.skin || 0xe2b28e, arm: pal?.suit || 0xf1f5f9,
      helmet: pal?.helmet || 0xe2e8f0, vest: pal?.vest || 0x0f172a, visor: pal?.visor || 0x38bdf8,
      metal: 0.48, rough: 0.30, sx: 1.01, sz: 0.71, sw: 0.212, ch: 0.455,
      arT: 0.061, arM: 0.054, arB: 0.044, lrT: 0.084, lrM: 0.073, lrB: 0.055, hs: 0.99,
    },
    oni_samurai: {
      torso: pal?.suit || 0x7f1d1d, leg: pal?.pants || 0x18181b, head: pal?.skin || 0xcfa07b, arm: pal?.suit || 0x7f1d1d,
      helmet: pal?.helmet || 0x991b1b, vest: pal?.vest || 0x18181b, visor: pal?.visor || 0x22d3ee,
      metal: 0.42, rough: 0.34, sx: 1.08, sz: 0.76, sw: 0.224, ch: 0.468,
      arT: 0.067, arM: 0.059, arB: 0.048, lrT: 0.089, lrM: 0.078, lrB: 0.059, hs: 1.04,
    },
    phantom_specter: {
      torso: pal?.suit || 0x111827, leg: pal?.pants || 0x09090b, head: pal?.skin || 0xd8a682, arm: pal?.suit || 0x111827,
      helmet: pal?.helmet || 0x09090b, vest: pal?.vest || 0x1c1917, visor: pal?.visor || 0xfbbf24,
      metal: 0.40, rough: 0.36, sx: 1.04, sz: 0.73, sw: 0.216, ch: 0.46,
      arT: 0.064, arM: 0.056, arB: 0.046, lrT: 0.086, lrM: 0.075, lrB: 0.057, hs: 1.01,
    },
  };

  const sp = specs[skinKey] || specs.ct_default_patrol;

  const SUIT_ARCHETYPE_MAP = {
    ct_default_patrol: 'tactical_ct',
    tr_default_raider: 'tactical_tr',
    ct_urban_tactical: 'urban_swat',
    tr_desert_shadow: 'desert_nomad',
    ct_cobalt_breacher: 'cobalt_breacher',
    tr_rust_enforcer: 'rust_enforcer',
    hulk: 'hulk',
    dino: 'dinossauro',
    iron_man: 'ironman',
    batman: 'batman',
    superman: 'superman',
    flash: 'flash',
    deadpool: 'deadpool',
    spider_man: 'spiderman',
    black_spider_man: 'symbiote',
    joker: 'joker',
    deathstroke: 'deathstroke',
    terminator: 't800',
    jigsaw_billy: 'saw',
    money_heist: 'lacasa',
    super_mario: 'mario',
    chaves: 'chaves',
    it_clown: 'pennywise',
    pedreiro: 'pedreiro',
    mecanico: 'mecanico',
    lenhador: 'lenhador',
    homem_de_preto: 'homem_de_preto',
    valkyrie_prime: 'valkyrie_prime',
    oni_samurai: 'oni_samurai',
    phantom_specter: 'phantom_specter',
  };
  const suitArchetype = catalogAgent?.archetype || SUIT_ARCHETYPE_MAP[skinKey] || 'tactical_ct';
  const texPalette = pal || {
    suit: `#${new THREE.Color(sp.torso).getHexString()}`,
    pants: `#${new THREE.Color(sp.leg).getHexString()}`,
    vest: `#${new THREE.Color(sp.vest || 0x1e293b).getHexString()}`,
    helmet: `#${new THREE.Color(sp.helmet || 0x334155).getHexString()}`,
    visor: `#${new THREE.Color(sp.visor || 0x38bdf8).getHexString()}`,
    belly: '#d9f99d',
  };

  const suitTex = createSuitTexture(suitArchetype, texPalette);
  const pantsTex = skinKey === 'hulk' ? null : createPantsTexture(suitArchetype, texPalette);
  const patternedSleeveArm =
    skinKey === 'ct_default_patrol' ||
    skinKey === 'tr_default_raider' ||
    skinKey === 'ct_urban_tactical' ||
    skinKey === 'tr_desert_shadow' ||
    skinKey === 'ct_cobalt_breacher' ||
    skinKey === 'tr_rust_enforcer' ||
    skinKey === 'chaves' ||
    skinKey === 'lenhador' ||
    skinKey === 'mecanico' ||
    skinKey === 'it_clown' ||
    skinKey === 'valkyrie_prime' ||
    skinKey === 'oni_samurai' ||
    skinKey === 'phantom_specter';

  const isArmorSkin =
    skinKey === 'iron_man' ||
    skinKey === 'valkyrie_prime' ||
    skinKey === 'oni_samurai' ||
    skinKey === 'ct_cobalt_breacher' ||
    skinKey === 'batman' ||
    skinKey === 'deathstroke';
  const isMuscleSkin = skinKey === 'hulk' || skinKey === 'dino';
  const isCargoPants =
    skinKey === 'ct_default_patrol' ||
    skinKey === 'tr_default_raider' ||
    skinKey === 'ct_urban_tactical' ||
    skinKey === 'tr_desert_shadow' ||
    skinKey === 'ct_cobalt_breacher' ||
    skinKey === 'tr_rust_enforcer' ||
    skinKey === 'soldier' ||
    skinKey === 'deathstroke' ||
    skinKey === 'money_heist' ||
    skinKey === 'pedreiro' ||
    skinKey === 'mecanico' ||
    skinKey === 'lenhador' ||
    skinKey === 'phantom_specter';

  const isShortSleeve =
    skinKey === 'ct_urban_tactical' ||
    skinKey === 'ct_default_patrol' ||
    skinKey === 'soldier' ||
    skinKey === 'chaves' ||
    skinKey === 'pedreiro';

  const bumpTorsoTex = getClothCreaseBumpTexture(isArmorSkin ? 'armor' : isMuscleSkin ? 'muscle' : 'cloth');
  const bumpLegTex = getClothCreaseBumpTexture(isArmorSkin ? 'armor' : isMuscleSkin ? 'muscle' : isCargoPants ? 'cargo' : 'cloth');

  const matTorso = makeMat(suitTex ? 0xffffff : sp.torso, {
    map: suitTex,
    bumpMap: bumpTorsoTex,
    bumpScale: isArmorSkin ? 0.005 : isMuscleSkin ? 0.014 : 0.011,
    metalness: sp.metal ?? 0.12,
    roughness: sp.rough ?? 0.56,
  });
  const matLeg = makeMat(pantsTex ? 0xffffff : (skinKey === 'hulk' ? sp.torso : sp.leg), {
    map: pantsTex,
    bumpMap: bumpLegTex,
    bumpScale: isArmorSkin ? 0.005 : isMuscleSkin ? 0.013 : 0.012,
    metalness: sp.metal ?? 0.10,
    roughness: sp.rough ?? 0.62,
  });
  const matHead = makeMat(sp.head, {
    bumpMap: isArmorSkin ? bumpTorsoTex : null,
    bumpScale: 0.003,
    metalness: sp.metal ?? 0.08,
    roughness: sp.rough ?? 0.58,
  });
  const skinColorHex = pal?.skin || (skinKey === 'hulk' ? 0x2e7d32 : sp.head) || 0xd8a682;
  const matSkin = makeMat(skinColorHex, {
    bumpMap: isMuscleSkin ? getClothCreaseBumpTexture('muscle') : null,
    bumpScale: 0.009,
    metalness: 0.03,
    roughness: 0.58,
  });
  const matArm = makeMat(patternedSleeveArm ? 0xffffff : sp.arm, {
    map: patternedSleeveArm ? suitTex : null,
    bumpMap: bumpTorsoTex,
    bumpScale: isArmorSkin ? 0.005 : isMuscleSkin ? 0.013 : 0.010,
    metalness: sp.metal ?? 0.12,
    roughness: sp.rough ?? 0.56,
  });

  if (skinKey === 'dino') {
    spine.rotation.x = 0.22;
  }

  // Alinha o pescoço diretamente ao topo do tronco (sem vão vertical)
  neck.position.set(0, sp.ch - 0.23, 0.01);

  // Pélvis ergonômica contínua (com dobras naturais da roupa/cós)
  const hipBlock = new THREE.Mesh(
    latheProfile(
      [
        [0.146, -0.058],
        [0.170, -0.008],
        [0.160, 0.050],
        [0.142, 0.092],
        [0.010, 0.105],
      ],
      24,
      sp.sx,
      sp.sz * 0.96
    ),
    matLeg
  );
  hipBlock.position.set(0, 0.01, 0);
  hipBlock.castShadow = true;
  pelvis.add(hipBlock);

  // Tronco humano atlético com relevo peitoral, cintura marcada, dobras na camisa e ombros anatômicos
  const torso = new THREE.Mesh(
    latheProfile(
      [
        [0.134, -0.048],
        [0.142, 0.018],
        [0.136, 0.058],
        [0.148, 0.128],
        [0.170, 0.210],
        [0.194, 0.295],
        [0.205, 0.360],
        [0.196, sp.ch - 0.04],
        [0.164, sp.ch + 0.006],
        [0.106, sp.ch + 0.028],
        [0.068, sp.ch + 0.036],
      ],
      28,
      sp.sx,
      sp.sz
    ),
    matTorso
  );
  torso.castShadow = true;
  spine.add(torso);

  // Pescoço anatômico (trapézio inclinado, esterno-cleido-mastoideus e clavícula — NUNCA cano PVC reto)
  const isSuitedNeck =
    skinKey === 'iron_man' ||
    skinKey === 'spider_man' ||
    skinKey === 'black_spider_man' ||
    skinKey === 'deadpool' ||
    skinKey === 'flash' ||
    skinKey === 'batman' ||
    skinKey === 'deathstroke' ||
    skinKey === 'valkyrie_prime' ||
    skinKey === 'oni_samurai' ||
    skinKey === 'phantom_specter' ||
    skinKey === 'dino';
  const neckMat = isSuitedNeck ? matTorso : matSkin;
  const neckWScale = Math.min(sp.sx, skinKey === 'hulk' ? 1.38 : 1.15);
  const trapWScale = Math.min(sp.sx * 1.08, skinKey === 'hulk' ? 1.52 : 1.24);

  const neckMesh = new THREE.Mesh(
    latheProfile(
      [
        [0.118 * trapWScale, -0.048],
        [0.088 * neckWScale, -0.010],
        [0.066 * neckWScale, 0.028],
        [0.058 * neckWScale, 0.070],
        [0.062 * neckWScale, 0.106],
        [0.068 * neckWScale, 0.136],
      ],
      20,
      1.05,
      0.95
    ),
    neckMat
  );
  neckMesh.castShadow = true;
  neck.add(neckMesh);

  // Tendões esternocleidomastóideos, clavículas e laringe para pescoço humano realista
  if (!isSuitedNeck) {
    for (const side of [-1, 1]) {
      const sterno = new THREE.Mesh(
        curvedPath(
          [
            [side * 0.052 * neckWScale, 0.104, -0.012],
            [side * 0.038 * neckWScale, 0.052, 0.026],
            [side * 0.015 * neckWScale, -0.004, 0.058],
          ],
          0.014 * Math.min(neckWScale, 1.25),
          12,
          8
        ),
        neckMat
      );
      neck.add(sterno);

      const clavicle = new THREE.Mesh(
        curvedPath(
          [
            [side * 0.022 * trapWScale, -0.014, 0.066],
            [side * 0.072 * trapWScale, -0.018, 0.048],
            [side * 0.118 * trapWScale, -0.026, 0.016],
          ],
          0.013,
          10,
          8
        ),
        neckMat
      );
      neck.add(clavicle);
    }
    const adamsApple = new THREE.Mesh(
      new THREE.SphereGeometry(0.013 * Math.min(neckWScale, 1.2), 10, 8),
      neckMat
    );
    adamsApple.scale.set(0.85, 1.15, 0.90);
    adamsApple.position.set(0, 0.058, 0.058 * neckWScale);
    neck.add(adamsApple);
  }

  // Cabeça com crânio e mandíbula esculpidos (sem formato de "boneco massinha")
  const head = new THREE.Mesh(
    latheProfile(
      [
        [0.042, -0.014],
        [0.064, 0.020],
        [0.086, 0.060],
        [0.098, 0.106],
        [0.103, 0.152],
        [0.095, 0.194],
        [0.068, 0.232],
        [0.012, 0.250],
      ],
      24,
      0.90,
      1.06
    ),
    matHead
  );
  head.castShadow = true;
  headGroup.add(head);

  const isHulk = false;
  const isDino = skinKey === 'dino';
  const coversHands = !!catalogAgent?.coversHands || isHulk || isDino;
  const effectiveGloveId = skinKey === 'super_mario' ? 'white_classic' : resolvedGloveId;
  const integratedGloveMat = coversHands ? matArm : null;

  const leftArm = buildLimb({
    name: 'leftArm',
    isLeft: true,
    origin: new THREE.Vector3(sp.sw, sp.ch - 0.04, 0),
    upperLen: 0.26,
    lowerLen: 0.24,
    rTop: sp.arT,
    rMid: sp.arM,
    rBot: sp.arB,
    matUpper: matArm,
    matLower: matArm,
    matSkin,
    isArm: true,
    isShortSleeve,
    hasWatch: skinKey === 'ct_urban_tactical' || skinKey === 'ct_default_patrol' || skinKey === 'soldier',
    gloveId: effectiveGloveId,
    gloveSkin: skinKey === 'super_mario' ? null : resolvedGlove,
    gloveMat: integratedGloveMat,
    isHulk,
    isDino,
    coversHands,
    handScale: sp.hs,
  });

  const rightArm = buildLimb({
    name: 'rightArm',
    isLeft: false,
    origin: new THREE.Vector3(-sp.sw, sp.ch - 0.04, 0),
    upperLen: 0.26,
    lowerLen: 0.24,
    rTop: sp.arT,
    rMid: sp.arM,
    rBot: sp.arB,
    matUpper: matArm,
    matLower: matArm,
    matSkin,
    isArm: true,
    isShortSleeve,
    hasWatch: false,
    gloveId: effectiveGloveId,
    gloveSkin: skinKey === 'super_mario' ? null : resolvedGlove,
    gloveMat: integratedGloveMat,
    isHulk,
    isDino,
    coversHands,
    handScale: sp.hs,
  });

  const leftLeg = buildLimb({
    name: 'leftLeg',
    isLeft: true,
    origin: new THREE.Vector3(0.104 * sp.sx, -0.03, 0),
    upperLen: 0.415,
    lowerLen: 0.405,
    rTop: sp.lrT,
    rMid: sp.lrM,
    rBot: sp.lrB,
    matUpper: matLeg,
    matLower: matLeg,
    isArm: false,
    isCargoPants,
    gloveId: effectiveGloveId,
    skinKey,
    sp,
    pal,
  });

  const rightLeg = buildLimb({
    name: 'rightLeg',
    isLeft: false,
    origin: new THREE.Vector3(-0.104 * sp.sx, -0.03, 0),
    upperLen: 0.415,
    lowerLen: 0.405,
    rTop: sp.lrT,
    rMid: sp.lrM,
    rBot: sp.lrB,
    matUpper: matLeg,
    matLower: matLeg,
    isArm: false,
    isCargoPants,
    gloveId: effectiveGloveId,
    skinKey,
    sp,
    pal,
  });

  spine.add(leftArm.root, rightArm.root);
  pelvis.add(leftLeg.root, rightLeg.root);

  const { tailChain } = applyCharacterOutfitDetails({
    skinKey,
    pelvis,
    spine,
    neck,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    sp,
    pal,
    matTorso,
    matLeg,
    matHead,
    matSkin,
    isTR,
  });

  let currentWeaponMesh = null;
  const equipWeapon = (wId, wSkinId = 0, st = false, stCount = 0) => {
    if (currentWeaponMesh) {
      weaponMount.remove(currentWeaponMesh);
      currentWeaponMesh = null;
    }
    if (!wId) return;
    currentWeaponMesh = createWeaponWorldMesh(wId, wSkinId, st, stCount);
    currentWeaponMesh.scale.setScalar(1.06);
    currentWeaponMesh.rotation.y = Math.PI;
    weaponMount.add(currentWeaponMesh);
  };
  if (options.weaponId) {
    equipWeapon(options.weaponId, options.weaponSkinId || 0, !!options.isStatTrack, options.statCount || 0);
  }

  const rig = {
    root,
    skinKey,
    pelvis,
    spine,
    chest,
    neck,
    headGroup,
    limbs: { leftArm, rightArm, leftLeg, rightLeg },
  };

  // Scratch objects para IK analítico de 2 ossos sem alocações por frame
  const _ikMat4 = new THREE.Matrix4();
  const _ikBasis = new THREE.Matrix4();
  const _ikO = new THREE.Vector3();
  const _ikTarget = new THREE.Vector3();
  const _ikWrist = new THREE.Vector3();
  const _ikDir = new THREE.Vector3();
  const _ikPole = new THREE.Vector3();
  const _ikPerp = new THREE.Vector3();
  const _ikElbow = new THREE.Vector3();
  const _ikLocY = new THREE.Vector3();
  const _ikLocX = new THREE.Vector3();
  const _ikLocZ = new THREE.Vector3();
  const _ikToTarget = new THREE.Vector3();
  const _ikRightAnchor = new THREE.Vector3();
  const _ikLeftAnchor = new THREE.Vector3();

  const solveArmToPalm = (arm, targetPalmSpine, sideSign, gripRollY = 0) => {
    const L1 = arm.upperLen || 0.26;
    const L2 = arm.lowerLen || 0.24;
    const palmDrop = 0.086 * (arm.handScale || 1);
    _ikO.copy(arm.root.position);
    _ikPole.set(sideSign * 0.58, -0.82, -0.28).normalize();

    const computeElbowForWrist = (wristVec) => {
      _ikDir.subVectors(wristVec, _ikO);
      const rawDist = _ikDir.length();
      const D = THREE.MathUtils.clamp(rawDist, 0.14, (L1 + L2) * 0.985);
      if (rawDist > 1e-5) _ikDir.multiplyScalar(1 / rawDist);
      else _ikDir.set(0, -1, 0);

      const cosA = THREE.MathUtils.clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -0.999, 0.999);
      const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

      _ikPerp.copy(_ikPole).addScaledVector(_ikDir, -_ikPole.dot(_ikDir));
      if (_ikPerp.lengthSq() < 1e-5) _ikPerp.set(sideSign, 0, 0);
      _ikPerp.normalize();

      _ikElbow.copy(_ikO).addScaledVector(_ikDir, L1 * cosA).addScaledVector(_ikPerp, L1 * sinA);
      return D;
    };

    // Passo 1: estimativa do punho na direção ombro -> palma
    _ikDir.subVectors(targetPalmSpine, _ikO);
    if (_ikDir.lengthSq() > 1e-5) _ikDir.normalize();
    else _ikDir.set(0, -1, 0);
    _ikWrist.copy(targetPalmSpine).addScaledVector(_ikDir, -palmDrop);
    computeElbowForWrist(_ikWrist);

    // Passo 2: refino usando o vetor cotovelo -> palma para alinhar a palma exatamente na empunhadura
    _ikDir.subVectors(targetPalmSpine, _ikElbow);
    if (_ikDir.lengthSq() > 1e-5) _ikDir.normalize();
    else _ikDir.set(0, -1, 0);
    _ikWrist.copy(targetPalmSpine).addScaledVector(_ikDir, -palmDrop);
    const D = computeElbowForWrist(_ikWrist);

    const cosElbow = THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -0.999, 0.999);
    const jx = -(Math.PI - Math.acos(cosElbow));

    _ikLocY.subVectors(_ikO, _ikElbow).normalize();
    _ikToTarget.subVectors(_ikWrist, _ikElbow);
    _ikLocX.crossVectors(_ikLocY, _ikToTarget);
    if (_ikLocX.lengthSq() < 1e-6) _ikLocX.crossVectors(_ikLocY, _ikPerp);
    _ikLocX.normalize();
    _ikLocZ.crossVectors(_ikLocX, _ikLocY).normalize();

    _ikBasis.makeBasis(_ikLocX, _ikLocY, _ikLocZ);
    arm.root.rotation.setFromRotationMatrix(_ikBasis, 'YXZ');
    arm.joint.rotation.set(jx, 0, 0);
    arm.end.rotation.set(0, gripRollY, 0);
  };

  const alignArmsToCurrentWeapon = (breath = 0) => {
    if (!currentWeaponMesh || !currentWeaponMesh.visible) {
      rightArm.root.rotation.set(-0.18 + breath * 0.02, -0.10, -0.16);
      rightArm.joint.rotation.set(-0.34, 0, 0);
      rightArm.end.rotation.set(0, 0, 0);
      rightArm.glove?.setGrip(0.42);
      leftArm.root.rotation.set(-0.18 - breath * 0.02, 0.10, 0.16);
      leftArm.joint.rotation.set(-0.34, 0, 0);
      leftArm.end.rotation.set(0, 0, 0);
      leftArm.glove?.setGrip(0.42);
      return;
    }

    chest.updateMatrix();
    weaponMount.updateMatrix();
    currentWeaponMesh.updateMatrix();
    _ikMat4.multiplyMatrices(chest.matrix, weaponMount.matrix).multiply(currentWeaponMesh.matrix);

    const ud = currentWeaponMesh.userData || {};
    const handMode = ud.handMode || 'rifle';
    if (ud.rightGripAnchor) _ikRightAnchor.copy(ud.rightGripAnchor);
    else _ikRightAnchor.set(0.008, -0.05, -0.06);

    _ikTarget.copy(_ikRightAnchor).applyMatrix4(_ikMat4);
    solveArmToPalm(rightArm, _ikTarget, -1, handMode === 'knife' ? -Math.PI * 0.34 : -Math.PI * 0.44);
    if (handMode === 'knife') {
      rightArm.glove?.setFingerPose({ thumb: 0.92, index: 0.98, middle: 1.0, ring: 1.0, pinky: 1.0 }, true);
    } else if (handMode === 'nade') {
      rightArm.glove?.setFingerPose({ thumb: 0.70, index: 0.68, middle: 0.72, ring: 0.74, pinky: 0.76 }, true);
    } else {
      rightArm.glove?.setFingerPose({ thumb: 0.86, index: 0.62, middle: 0.94, ring: 0.96, pinky: 0.96 }, true);
    }

    if (handMode === 'knife' || handMode === 'nade') {
      leftArm.root.rotation.set(-0.24 + breath * 0.02, 0.08, 0.14);
      leftArm.joint.rotation.set(-0.42, 0, 0);
      leftArm.end.rotation.set(0, 0, 0);
      leftArm.glove?.setGrip(0.32, true);
    } else {
      if (ud.leftGripAnchor) _ikLeftAnchor.copy(ud.leftGripAnchor);
      else _ikLeftAnchor.set(-0.02, -0.01, -0.38);
      _ikTarget.copy(_ikLeftAnchor).applyMatrix4(_ikMat4);
      const isPistol = handMode === 'pistol';
      solveArmToPalm(leftArm, _ikTarget, 1, isPistol ? Math.PI * 0.44 : Math.PI * 0.65);
      leftArm.glove?.setFingerPose(
        isPistol
          ? { thumb: 0.86, index: 0.88, middle: 0.90, ring: 0.92, pinky: 0.92 }
          : { thumb: 0.78, index: 0.80, middle: 0.86, ring: 0.88, pinky: 0.88 },
        true
      );
    }
  };

  const applyTailAnim = (phase, swing = 0.14) => {
    if (!tailChain) return;
    for (let i = 0; i < tailChain.length; i++) {
      const seg = tailChain[i];
      const wave = Math.sin(phase - i * 0.65);
      seg.rotation.x = THREE.MathUtils.clamp(0.06 + wave * 0.03, -0.4, 0.4);
      seg.rotation.y = THREE.MathUtils.clamp(swing * (0.20 + i * 0.06) + wave * 0.14, -0.5, 0.5);
    }
  };

  const poseLobbyIdle = (t = 0) => {
    const breath = Math.sin(t * 1.8);
    pelvis.position.y = 0.92 + breath * 0.003;
    pelvis.rotation.set(0, 0, 0);
    spine.rotation.set((isDino ? 0.20 : 0.02) + breath * 0.004, 0, 0);
    chest.rotation.set(0.01, 0, 0);
    headGroup.rotation.set(isDino ? -0.14 : -0.02, 0, 0);

    leftLeg.root.rotation.set(0.04, 0, 0.03);
    leftLeg.joint.rotation.set(0.08, 0, 0);
    rightLeg.root.rotation.set(-0.04, 0, -0.03);
    rightLeg.joint.rotation.set(0.08, 0, 0);

    if (currentWeaponMesh) {
      currentWeaponMesh.visible = true;
      const mode = currentWeaponMesh.userData?.handMode || 'rifle';
      if (mode === 'pistol') {
        weaponMount.position.set(-0.08, 0.04 + breath * 0.004, 0.265);
        weaponMount.rotation.set(-0.20 + breath * 0.015, 0.44, 0.04);
      } else if (mode === 'knife' || mode === 'nade') {
        weaponMount.position.set(-0.17, 0.03 + breath * 0.004, 0.27);
        weaponMount.rotation.set(-0.08 + breath * 0.012, 0.24, -0.06);
      } else {
        // Rifle/SMG/AWM na diagonal baixa sobre o peito (coronha encaixada no ombro direito)
        weaponMount.position.set(-0.04, 0.01 + breath * 0.004, 0.255);
        weaponMount.rotation.set(0.32 + breath * 0.012, 1.04, -0.08);
      }
    }
    alignArmsToCurrentWeapon(breath);
    applyTailAnim(t * 1.9, 0.14);
    clampRig(rig);
  };

  const poseCombat = ({ walkPhase = 0, crouching = false, aiming = false, recoil = 0 } = {}) => {
    const swing = Math.sin(walkPhase) * (crouching ? 0.32 : 0.54);
    pelvis.position.y = crouching ? 0.70 : 0.92 + Math.abs(swing) * 0.025;
    pelvis.rotation.set(0, 0, 0);
    spine.rotation.set((isDino ? 0.22 : 0.03) + (crouching ? 0.14 : 0), 0, 0);
    chest.rotation.set(0.01, 0, 0);
    headGroup.rotation.set(isDino ? -0.16 : -0.02, 0, 0);

    leftLeg.root.rotation.set(crouching ? -0.45 : swing, 0, 0);
    leftLeg.joint.rotation.set(crouching ? 0.90 : Math.max(0, -swing * 0.65), 0, 0);
    rightLeg.root.rotation.set(crouching ? -0.45 : -swing, 0, 0);
    rightLeg.joint.rotation.set(crouching ? 0.90 : Math.max(0, swing * 0.65), 0, 0);

    if (currentWeaponMesh) {
      currentWeaponMesh.visible = true;
      const mode = currentWeaponMesh.userData?.handMode || 'rifle';
      if (mode === 'pistol') {
        weaponMount.position.set(-0.05, (aiming ? 0.11 : 0.08) + recoil * 0.012, 0.26 - recoil * 0.03);
        weaponMount.rotation.set(-0.02 - recoil * 0.18, aiming ? 0.02 : 0.08, 0);
      } else if (mode === 'knife' || mode === 'nade') {
        weaponMount.position.set(-0.16, 0.06 + recoil * 0.012, 0.26 - recoil * 0.03);
        weaponMount.rotation.set(-0.10 - recoil * 0.45, 0.12, -0.06);
      } else {
        weaponMount.position.set(-0.09, (aiming ? 0.09 : 0.06) + recoil * 0.012, 0.225 - recoil * 0.03);
        weaponMount.rotation.set(-0.02 - recoil * 0.14, aiming ? 0.08 : 0.22, 0);
      }
    }
    alignArmsToCurrentWeapon(0);
    applyTailAnim(walkPhase, -swing);
    clampRig(rig);
  };

  const poseSkydiving = (t = 0) => {
    if (currentWeaponMesh) currentWeaponMesh.visible = false;
    const flutter = Math.sin(t * 14);
    pelvis.position.y = 0.88;
    pelvis.rotation.set(-1.15 + flutter * 0.04, 0, Math.sin(t * 3.5) * 0.08);
    spine.rotation.set(0.10, 0, 0);
    headGroup.rotation.set(0.35, 0, 0);

    leftLeg.root.rotation.set(-0.85 + flutter * 0.10, 0, 0.24);
    leftLeg.joint.rotation.set(0.35, 0, 0);
    rightLeg.root.rotation.set(-0.85 - flutter * 0.10, 0, -0.24);
    rightLeg.joint.rotation.set(0.35, 0, 0);

    rightArm.root.rotation.set(-0.6 + flutter * 0.08, 0, -0.95);
    rightArm.joint.rotation.set(-0.35, 0, 0);
    rightArm.end.rotation.set(0, 0, 0);
    leftArm.root.rotation.set(-0.6 - flutter * 0.08, 0, 0.95);
    leftArm.joint.rotation.set(-0.35, 0, 0);
    leftArm.end.rotation.set(0, 0, 0);
    rightArm.glove?.setGrip(0.18);
    leftArm.glove?.setGrip(0.18);
    applyTailAnim(t * 8, Math.sin(t * 8) * 0.6);
  };

  poseLobbyIdle(0);

  return {
    root,
    group: root,
    skinKey,
    pelvis,
    spine,
    chest,
    neck,
    headGroup,
    upperBody: pelvis,
    bodyMesh: torso,
    headMesh: head,
    leftLeg: leftLeg.root,
    rightLeg: rightLeg.root,
    limbs: rig.limbs,
    weaponMount,
    getWeaponMesh: () => currentWeaponMesh,
    equipWeapon,
    poseLobbyIdle,
    poseCombat,
    poseSkydiving,
    clampRig: () => clampRig(rig),
  };
}

/**
 * Monta a skin escolhida no parent (lobby, inventário, loja ou partida), limpando qualquer personagem anterior.
 */
export function mountSkinOnScene(parent, prevObj, skinId, gloveId = 'tactical_default', options = {}) {
  if (!parent) return null;

  const oldRoot = prevObj?.root || prevObj?.group || prevObj;
  if (oldRoot) {
    if (oldRoot.parent) oldRoot.parent.remove(oldRoot);
    disposeObject3D(oldRoot);
  }

  const rig = buildSkinCharacter(skinId, gloveId, options);
  parent.add(rig.root);
  return rig;
}

export function buildRealisticCharacter(rawSkinId = 'ct_default_patrol', gloveId = 'tactical_default', options = {}) {
  return buildSkinCharacter(rawSkinId, gloveId, options);
}

export function replaceCharacterMesh(parent, previousObj, skinId, gloveId = 'tactical_default', options = {}) {
  return mountSkinOnScene(parent, previousObj, skinId, gloveId, options);
}
