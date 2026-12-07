import * as THREE from 'three';

/**
 * Helper para criar geometrias arredondadas/chanfradas sem BoxGeometry crua.
 */
function createRoundedPart(width, height, depth, radius = 0.04, bevel = 0.015) {
  const w = Math.max(0.02, width - bevel * 2);
  const h = Math.max(0.02, height - bevel * 2);
  const x = -w / 2;
  const y = -h / 2;
  const r = Math.min(radius, w / 2, h / 2);

  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, depth - bevel * 2),
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 10,
  });
  geo.center();
  return geo;
}

function makeMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.55,
    metalness: opts.metalness ?? 0.1,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.side ?? THREE.FrontSide,
  });
}

function getGlovePalette(gloveSkinId = 'tactical_default') {
  const palettes = {
    tactical_default: { cuff: 0x222629, palm: 0x1b1e22, knuckle: 0x383e46, finger: 0x202428, metalness: 0.2, roughness: 0.6 },
    crimson_spec: { cuff: 0x5c1118, palm: 0x26090c, knuckle: 0xb82532, finger: 0x380d12, metalness: 0.35, roughness: 0.45 },
    cobalt_elite: { cuff: 0x102a5c, palm: 0x0b1730, knuckle: 0x2864d4, finger: 0x13264d, metalness: 0.4, roughness: 0.4 },
    gold_royale: { cuff: 0x594209, palm: 0x261d06, knuckle: 0xe6b422, finger: 0x3b2c08, metalness: 0.75, roughness: 0.25 },
    white_classic: { cuff: 0xd9dce0, palm: 0xf2f4f7, knuckle: 0xffffff, finger: 0xe6e9ed, metalness: 0.05, roughness: 0.5 },
  };
  return palettes[gloveSkinId] || palettes.tactical_default;
}

/**
 * Constrói uma mão/luva 3D realista com punho, dorso, proteção nos nós dos dedos
 * e 5 dedos individuais articulados (polegar + 4 dedos).
 */
export function buildGloveHand({ isLeft = false, gloveSkinId = 'tactical_default', scale = 1 } = {}) {
  const p = getGlovePalette(gloveSkinId);
  const handGroup = new THREE.Group();
  handGroup.name = isLeft ? 'leftHand' : 'rightHand';

  const sideSign = isLeft ? 1 : -1;

  // 1. Punho / munhequeira com tira de ajuste
  const cuffGeo = new THREE.CylinderGeometry(0.044, 0.04, 0.065, 18);
  const cuffMesh = new THREE.Mesh(cuffGeo, makeMat(p.cuff, { roughness: p.roughness, metalness: p.metalness }));
  cuffMesh.position.set(0, -0.025, 0);
  handGroup.add(cuffMesh);

  const strapGeo = new THREE.CylinderGeometry(0.0465, 0.0465, 0.018, 18);
  const strapMesh = new THREE.Mesh(strapGeo, makeMat(p.knuckle, { roughness: 0.4, metalness: p.metalness }));
  strapMesh.position.set(0, -0.015, 0);
  handGroup.add(strapMesh);

  // 2. Palma e dorso anatômicos
  const palmGeo = new THREE.SphereGeometry(0.046, 18, 14);
  palmGeo.scale(0.95, 1.05, 0.52);
  const palmMesh = new THREE.Mesh(palmGeo, makeMat(p.palm, { roughness: p.roughness, metalness: p.metalness }));
  palmMesh.position.set(0, -0.078, 0.004);
  handGroup.add(palmMesh);

  // Proteção nos nós dos dedos (knuckles) no dorso
  const knuckleBarGeo = new THREE.CapsuleGeometry(0.013, 0.068, 8, 12);
  knuckleBarGeo.rotateZ(Math.PI / 2);
  const knuckleBar = new THREE.Mesh(knuckleBarGeo, makeMat(p.knuckle, { roughness: 0.35, metalness: Math.max(0.3, p.metalness) }));
  knuckleBar.position.set(0, -0.106, 0.016);
  handGroup.add(knuckleBar);

  // 3. Polegar (2 segmentos curvados para dentro)
  const thumbBase = new THREE.Group();
  thumbBase.position.set(sideSign * 0.038, -0.072, 0.012);
  thumbBase.rotation.set(0.25, sideSign * 0.55, sideSign * 0.45);

  const thumbSeg1 = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.013, 0.026, 6, 10),
    makeMat(p.finger, { roughness: p.roughness, metalness: p.metalness })
  );
  thumbSeg1.position.y = -0.018;
  thumbBase.add(thumbSeg1);

  const thumbTipJoint = new THREE.Group();
  thumbTipJoint.position.y = -0.034;
  thumbTipJoint.rotation.x = -0.45;
  const thumbSeg2 = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0115, 0.022, 6, 10),
    makeMat(p.finger, { roughness: p.roughness, metalness: p.metalness })
  );
  thumbSeg2.position.y = -0.015;
  thumbTipJoint.add(thumbSeg2);
  thumbBase.add(thumbTipJoint);
  handGroup.add(thumbBase);

  // 4. Quatro dedos (indicador, médio, anelar, mindinho) com 2 juntas cada
  const fingerSpecs = [
    { name: 'index', x: -0.027, len1: 0.028, len2: 0.022, r: 0.0115, curl1: -0.55, curl2: -0.65 },
    { name: 'middle', x: -0.009, len1: 0.031, len2: 0.024, r: 0.012, curl1: -0.6, curl2: -0.7 },
    { name: 'ring', x: 0.009, len1: 0.029, len2: 0.022, r: 0.0115, curl1: -0.65, curl2: -0.75 },
    { name: 'pinky', x: 0.026, len1: 0.023, len2: 0.018, r: 0.01, curl1: -0.7, curl2: -0.8 },
  ];

  const fingers = {};
  fingerSpecs.forEach((spec) => {
    const fRoot = new THREE.Group();
    fRoot.name = spec.name;
    fRoot.position.set(spec.x, -0.114, 0.004);
    fRoot.rotation.x = spec.curl1;

    const seg1 = new THREE.Mesh(
      new THREE.CapsuleGeometry(spec.r, spec.len1, 6, 10),
      makeMat(p.finger, { roughness: p.roughness, metalness: p.metalness })
    );
    seg1.position.y = -(spec.len1 / 2 + spec.r * 0.4);
    fRoot.add(seg1);

    const midJoint = new THREE.Group();
    midJoint.position.y = -(spec.len1 + spec.r * 0.7);
    midJoint.rotation.x = spec.curl2;

    const seg2 = new THREE.Mesh(
      new THREE.CapsuleGeometry(spec.r * 0.9, spec.len2, 6, 10),
      makeMat(p.finger, { roughness: p.roughness, metalness: p.metalness })
    );
    seg2.position.y = -(spec.len2 / 2 + spec.r * 0.3);
    midJoint.add(seg2);

    fRoot.add(midJoint);
    handGroup.add(fRoot);
    fingers[spec.name] = { root: fRoot, mid: midJoint };
  });

  handGroup.scale.setScalar(scale);

  /**
   * Ajusta a curvatura dos dedos para segurar empunhadura ou guarda-mão.
   * gripAmount: 0 (aberta) a 1 (fechada em torno da arma)
   */
  function setGripPose(gripAmount = 0.85) {
    const g = THREE.MathUtils.clamp(gripAmount, 0, 1);
    thumbBase.rotation.x = THREE.MathUtils.lerp(0.15, -0.55, g);
    thumbTipJoint.rotation.x = THREE.MathUtils.lerp(-0.15, -0.75, g);

    fingerSpecs.forEach((spec) => {
      const f = fingers[spec.name];
      f.root.rotation.x = THREE.MathUtils.lerp(-0.15, spec.curl1 - 0.25, g);
      f.mid.rotation.x = THREE.MathUtils.lerp(-0.1, spec.curl2 - 0.25, g);
    });
  }

  setGripPose(0.85);
  return { group: handGroup, setGripPose, fingers };
}

/**
 * Helper para criar membro articulado com ombro/quadril, cotovelo/joelho e mão/pé.
 */
function buildLimbChain({
  namePrefix,
  sideSign,
  topPos,
  upperLen,
  lowerLen,
  upperRadius,
  lowerRadius,
  matUpper,
  matLower,
  isArm,
  gloveSkinId,
  handScale = 1,
}) {
  const shoulderOrHip = new THREE.Group();
  shoulderOrHip.name = `${namePrefix}Root`;
  shoulderOrHip.position.copy(topPos);
  shoulderOrHip.rotation.order = 'YXZ';

  const upperMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(upperRadius, upperLen, 8, 14),
    matUpper
  );
  upperMesh.position.y = -(upperLen / 2 + upperRadius * 0.4);
  shoulderOrHip.add(upperMesh);

  const elbowOrKnee = new THREE.Group();
  elbowOrKnee.name = `${namePrefix}Joint`;
  elbowOrKnee.position.y = -(upperLen + upperRadius * 0.8);
  elbowOrKnee.rotation.order = 'YXZ';

  const jointCap = new THREE.Mesh(
    new THREE.SphereGeometry(lowerRadius * 1.05, 14, 10),
    matUpper
  );
  elbowOrKnee.add(jointCap);

  const lowerMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(lowerRadius, lowerLen, 8, 14),
    matLower
  );
  lowerMesh.position.y = -(lowerLen / 2 + lowerRadius * 0.4);
  elbowOrKnee.add(lowerMesh);

  const endGroup = new THREE.Group();
  endGroup.name = `${namePrefix}End`;
  endGroup.position.y = -(lowerLen + lowerRadius * 0.8);

  let handApi = null;
  if (isArm) {
    handApi = buildGloveHand({
      isLeft: sideSign > 0,
      gloveSkinId,
      scale: handScale,
    });
    endGroup.add(handApi.group);
  } else {
    const footMesh = new THREE.Mesh(
      createRoundedPart(lowerRadius * 2.2, 0.085, 0.25, 0.025, 0.012),
      matLower
    );
    footMesh.position.set(0, -0.045, 0.065);
    endGroup.add(footMesh);
  }

  elbowOrKnee.add(endGroup);
  shoulderOrHip.add(elbowOrKnee);

  return {
    root: shoulderOrHip,
    joint: elbowOrKnee,
    end: endGroup,
    handApi,
  };
}

/**
 * Aplica limites anti-bug de rotação para evitar atravessar o corpo ou dobrar ao contrário.
 */
export function applySafeRigLimits(rig) {
  const { limbs, spine, chest, headGroup } = rig;

  if (spine) spine.rotation.x = THREE.MathUtils.clamp(spine.rotation.x, -0.35, 0.45);
  if (chest) chest.rotation.x = THREE.MathUtils.clamp(chest.rotation.x, -0.25, 0.35);
  if (headGroup) {
    headGroup.rotation.x = THREE.MathUtils.clamp(headGroup.rotation.x, -0.75, 0.75);
    headGroup.rotation.y = THREE.MathUtils.clamp(headGroup.rotation.y, -1.1, 1.1);
  }

  // Braços: ombro não entra no tronco; cotovelo dobra apenas no sentido natural
  ['leftArm', 'rightArm'].forEach((key) => {
    const arm = limbs[key];
    if (!arm) return;
    arm.root.rotation.x = THREE.MathUtils.clamp(arm.root.rotation.x, -2.1, 1.1);
    arm.joint.rotation.x = THREE.MathUtils.clamp(arm.joint.rotation.x, -2.25, 0.05);
  });

  // Pernas: quadril limitado; joelho dobra apenas para trás
  ['leftLeg', 'rightLeg'].forEach((key) => {
    const leg = limbs[key];
    if (!leg) return;
    leg.root.rotation.x = THREE.MathUtils.clamp(leg.root.rotation.x, -1.25, 1.05);
    leg.joint.rotation.x = THREE.MathUtils.clamp(leg.joint.rotation.x, 0.0, 2.05);
  });
}

/**
 * Fábrica principal: cria cada personagem com geometria e peças 3D próprias.
 * IDs suportados:
 * 'soldier', 'hulk', 'dino', 'iron_man', 'batman', 'superman', 'flash',
 * 'deadpool', 'spider_man', 'black_spider_man', 'joker', 'terminator',
 * 'jigsaw_billy', 'money_heist', 'super_mario', 'chaves', 'it_clown'
 */
export function buildCharacterRig(skinId = 'soldier', gloveSkinId = 'tactical_default') {
  const root = new THREE.Group();
  root.name = `character_${skinId}`;

  const pelvis = new THREE.Group();
  pelvis.name = 'pelvis';
  pelvis.position.set(0, 0.94, 0);
  pelvis.rotation.order = 'YXZ';
  root.add(pelvis);

  const spine = new THREE.Group();
  spine.name = 'spine';
  spine.position.set(0, 0.08, 0);
  spine.rotation.order = 'YXZ';
  pelvis.add(spine);

  const chest = new THREE.Group();
  chest.name = 'chest';
  chest.position.set(0, 0.24, 0);
  chest.rotation.order = 'YXZ';
  spine.add(chest);

  const neck = new THREE.Group();
  neck.name = 'neck';
  neck.position.set(0, 0.26, 0);
  chest.add(neck);

  const headGroup = new THREE.Group();
  headGroup.name = 'headGroup';
  headGroup.position.set(0, 0.08, 0.01);
  headGroup.rotation.order = 'YXZ';
  neck.add(headGroup);

  // Materiais padrão baseados na skin
  let torsoMat = makeMat(0x2d3436);
  let legMat = makeMat(0x1e272e);
  let headMat = makeMat(0xe0ac8b, { roughness: 0.65 });
  let armMat = makeMat(0x2d3436);
  let chestW = 0.36;
  let chestH = 0.44;
  let chestD = 0.22;
  let upperArmLen = 0.27;
  let lowerArmLen = 0.25;
  let upperLegLen = 0.42;
  let lowerLegLen = 0.41;
  let armRadius = 0.055;
  let legRadius = 0.072;
  let handScale = 1.0;

  switch (skinId) {
    case 'hulk':
      torsoMat = makeMat(0x2e7d32, { roughness: 0.55 });
      legMat = makeMat(0x3b2d54, { roughness: 0.7 });
      headMat = makeMat(0x2e7d32, { roughness: 0.55 });
      armMat = makeMat(0x2e7d32, { roughness: 0.55 });
      chestW = 0.52;
      chestH = 0.52;
      chestD = 0.32;
      upperArmLen = 0.31;
      lowerArmLen = 0.29;
      armRadius = 0.085;
      legRadius = 0.105;
      handScale = 1.32;
      break;

    case 'dino':
      torsoMat = makeMat(0x3b6e2c, { roughness: 0.65 });
      legMat = makeMat(0x2f5923, { roughness: 0.7 });
      headMat = makeMat(0x3b6e2c, { roughness: 0.65 });
      armMat = makeMat(0x3b6e2c, { roughness: 0.65 });
      spine.rotation.x = 0.22;
      chestD = 0.26;
      handScale = 1.08;
      break;

    case 'iron_man':
      torsoMat = makeMat(0x9e1b1b, { metalness: 0.85, roughness: 0.25 });
      legMat = makeMat(0x8a1717, { metalness: 0.85, roughness: 0.28 });
      headMat = makeMat(0x9e1b1b, { metalness: 0.88, roughness: 0.22 });
      armMat = makeMat(0x9e1b1b, { metalness: 0.85, roughness: 0.25 });
      break;

    case 'batman':
      torsoMat = makeMat(0x23272d, { roughness: 0.5 });
      legMat = makeMat(0x181a1f, { roughness: 0.55 });
      headMat = makeMat(0x181a1f, { roughness: 0.5 });
      armMat = makeMat(0x23272d, { roughness: 0.5 });
      break;

    case 'superman':
      torsoMat = makeMat(0x1d5fd6, { roughness: 0.45 });
      legMat = makeMat(0x1d5fd6, { roughness: 0.45 });
      headMat = makeMat(0xe8b896, { roughness: 0.6 });
      armMat = makeMat(0x1d5fd6, { roughness: 0.45 });
      break;

    case 'flash':
      torsoMat = makeMat(0xc91c22, { roughness: 0.4 });
      legMat = makeMat(0xc91c22, { roughness: 0.4 });
      headMat = makeMat(0xc91c22, { roughness: 0.4 });
      armMat = makeMat(0xc91c22, { roughness: 0.4 });
      break;

    case 'deadpool':
      torsoMat = makeMat(0xb81d24, { roughness: 0.5 });
      legMat = makeMat(0x1c1e22, { roughness: 0.55 });
      headMat = makeMat(0xb81d24, { roughness: 0.5 });
      armMat = makeMat(0xb81d24, { roughness: 0.5 });
      break;

    case 'spider_man':
      torsoMat = makeMat(0xc81e2b, { roughness: 0.45 });
      legMat = makeMat(0x1e4ea8, { roughness: 0.5 });
      headMat = makeMat(0xc81e2b, { roughness: 0.45 });
      armMat = makeMat(0xc81e2b, { roughness: 0.45 });
      break;

    case 'black_spider_man':
      torsoMat = makeMat(0x121316, { roughness: 0.35, metalness: 0.25 });
      legMat = makeMat(0x121316, { roughness: 0.35, metalness: 0.25 });
      headMat = makeMat(0x121316, { roughness: 0.35, metalness: 0.25 });
      armMat = makeMat(0x121316, { roughness: 0.35, metalness: 0.25 });
      break;

    case 'joker':
      torsoMat = makeMat(0x5b218a, { roughness: 0.55 });
      legMat = makeMat(0x4a1973, { roughness: 0.6 });
      headMat = makeMat(0xf4f5f7, { roughness: 0.6 });
      armMat = makeMat(0x5b218a, { roughness: 0.55 });
      break;

    case 'terminator':
      torsoMat = makeMat(0x1b1d21, { roughness: 0.45, metalness: 0.25 });
      legMat = makeMat(0x17181c, { roughness: 0.6 });
      headMat = makeMat(0xe5b593, { roughness: 0.65 });
      armMat = makeMat(0x1b1d21, { roughness: 0.45, metalness: 0.25 });
      break;

    case 'jigsaw_billy':
      torsoMat = makeMat(0x17171a, { roughness: 0.6 });
      legMat = makeMat(0x17171a, { roughness: 0.6 });
      headMat = makeMat(0xf7f7f9, { roughness: 0.65 });
      armMat = makeMat(0x17171a, { roughness: 0.6 });
      break;

    case 'money_heist':
      torsoMat = makeMat(0xc62828, { roughness: 0.65 });
      legMat = makeMat(0xc62828, { roughness: 0.65 });
      headMat = makeMat(0xf2efe9, { roughness: 0.6 });
      armMat = makeMat(0xc62828, { roughness: 0.65 });
      break;

    case 'super_mario':
      torsoMat = makeMat(0x1e56c7, { roughness: 0.55 });
      legMat = makeMat(0x1e56c7, { roughness: 0.55 });
      headMat = makeMat(0xf0be99, { roughness: 0.65 });
      armMat = makeMat(0xd32f2f, { roughness: 0.55 });
      break;

    case 'chaves':
      torsoMat = makeMat(0xd88c28, { roughness: 0.65 });
      legMat = makeMat(0x6d4c3d, { roughness: 0.7 });
      headMat = makeMat(0xe8b896, { roughness: 0.65 });
      armMat = makeMat(0xd88c28, { roughness: 0.65 });
      break;

    case 'it_clown':
      torsoMat = makeMat(0xd4d6dc, { roughness: 0.6 });
      legMat = makeMat(0xc4c7cf, { roughness: 0.65 });
      headMat = makeMat(0xf5f5f7, { roughness: 0.6 });
      armMat = makeMat(0xd4d6dc, { roughness: 0.6 });
      break;

    case 'soldier':
    default:
      torsoMat = makeMat(0x37474f, { roughness: 0.6 });
      legMat = makeMat(0x263238, { roughness: 0.65 });
      headMat = makeMat(0x37474f, { roughness: 0.6 });
      armMat = makeMat(0x37474f, { roughness: 0.6 });
      break;
  }

  // Pelve e tronco orgânicos
  const pelvisMesh = new THREE.Mesh(
    createRoundedPart(chestW * 0.86, 0.18, chestD * 0.92, 0.04, 0.015),
    legMat
  );
  pelvis.add(pelvisMesh);

  const chestMesh = new THREE.Mesh(
    createRoundedPart(chestW, chestH, chestD, 0.05, 0.02),
    torsoMat
  );
  chestMesh.position.y = chestH * 0.45;
  chest.add(chestMesh);

  // Cabeça base orgânica
  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 20, 16),
    headMat
  );
  headMesh.scale.set(0.92, 1.08, 1.02);
  headMesh.position.y = 0.11;
  headGroup.add(headMesh);

  // Detalhes específicos por personagem
  if (skinId === 'soldier') {
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.128, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      makeMat(0x2c3e50, { roughness: 0.5 })
    );
    helmet.position.y = 0.12;
    headGroup.add(helmet);

    const visor = new THREE.Mesh(
      createRoundedPart(0.16, 0.045, 0.04, 0.015, 0.008),
      makeMat(0x11151c, { metalness: 0.8, roughness: 0.15 })
    );
    visor.position.set(0, 0.12, 0.105);
    headGroup.add(visor);

    const vest = new THREE.Mesh(
      createRoundedPart(chestW * 1.08, chestH * 0.78, chestD * 1.18, 0.04, 0.015),
      makeMat(0x455a64, { roughness: 0.65 })
    );
    vest.position.set(0, chestH * 0.48, 0.005);
    chest.add(vest);

    for (let i = -1; i <= 1; i++) {
      const pouch = new THREE.Mesh(
        createRoundedPart(0.065, 0.09, 0.04, 0.012, 0.006),
        makeMat(0x546e7a, { roughness: 0.7 })
      );
      pouch.position.set(i * 0.085, chestH * 0.42, chestD * 0.58);
      chest.add(pouch);
    }
  } else if (skinId === 'hulk') {
    // Músculos do peitoral, abdômen e trapézio (sem colete ou capacete militar)
    const pecL = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), torsoMat);
    pecL.scale.set(1.05, 0.78, 0.65);
    pecL.position.set(0.11, chestH * 0.65, chestD * 0.42);
    chest.add(pecL);

    const pecR = pecL.clone();
    pecR.position.x = -0.11;
    chest.add(pecR);

    for (let row = 0; row < 3; row++) {
      for (const side of [-1, 1]) {
        const ab = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), torsoMat);
        ab.scale.set(1.0, 0.8, 0.5);
        ab.position.set(side * 0.062, chestH * (0.42 - row * 0.11), chestD * 0.48);
        chest.add(ab);
      }
    }

    const trapL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), torsoMat);
    trapL.scale.set(1.2, 0.75, 0.9);
    trapL.position.set(0.16, chestH * 0.96, 0);
    chest.add(trapL);

    const trapR = trapL.clone();
    trapR.position.x = -0.16;
    chest.add(trapR);

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.122, 16, 12), makeMat(0x1b3b1d, { roughness: 0.7 }));
    hair.position.set(0, 0.14, -0.01);
    headGroup.add(hair);
  } else if (skinId === 'dino') {
    // Focinho/mandíbula e cauda articulada (sem fardamento militar)
    const snout = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.068, 0.12, 8, 12),
      headMat
    );
    snout.rotation.x = Math.PI / 2 - 0.12;
    snout.position.set(0, 0.085, 0.14);
    headGroup.add(snout);

    let parentTail = pelvis;
    for (let i = 0; i < 4; i++) {
      const segGeo = new THREE.CylinderGeometry(0.09 - i * 0.016, 0.11 - i * 0.018, 0.24, 12);
      segGeo.rotateX(Math.PI / 2 + 0.22);
      const seg = new THREE.Mesh(segGeo, torsoMat);
      seg.position.set(0, -0.02 - i * 0.02, -0.16);
      parentTail.add(seg);

      const nextNode = new THREE.Group();
      nextNode.position.set(0, -0.02, -0.2);
      seg.add(nextNode);
      parentTail = nextNode;
    }

    for (let i = 0; i < 4; i++) {
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.032, 0.085, 8),
        makeMat(0x7cb342, { roughness: 0.5 })
      );
      spike.position.set(0, chestH * (0.25 + i * 0.2), -chestD * 0.52);
      spike.rotation.x = -0.45;
      chest.add(spike);
    }
  } else if (skinId === 'iron_man') {
    const arcReactor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.025, 16),
      makeMat(0x80d8ff, { emissive: 0x00b0ff, emissiveIntensity: 1.6, roughness: 0.15 })
    );
    arcReactor.rotation.x = Math.PI / 2;
    arcReactor.position.set(0, chestH * 0.62, chestD * 0.52);
    chest.add(arcReactor);

    const faceplate = new THREE.Mesh(
      createRoundedPart(0.14, 0.13, 0.06, 0.02, 0.01),
      makeMat(0xf4b41a, { metalness: 0.9, roughness: 0.2 })
    );
    faceplate.position.set(0, 0.1, 0.085);
    headGroup.add(faceplate);
  } else if (skinId === 'batman') {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(
        new THREE.ConeGeometry(0.024, 0.11, 8),
        makeMat(0x181a1f, { roughness: 0.5 })
      );
      ear.position.set(side * 0.065, 0.25, 0.01);
      ear.rotation.z = -side * 0.15;
      headGroup.add(ear);
    }
    const cape = new THREE.Mesh(
      createRoundedPart(0.46, 0.95, 0.025, 0.03, 0.01),
      makeMat(0x111318, { roughness: 0.7 })
    );
    cape.position.set(0, -0.22, -chestD * 0.58);
    cape.rotation.x = 0.14;
    chest.add(cape);

    const belt = new THREE.Mesh(
      createRoundedPart(chestW * 0.95, 0.055, chestD * 1.05, 0.015, 0.006),
      makeMat(0xd4af37, { metalness: 0.75, roughness: 0.3 })
    );
    belt.position.set(0, 0.04, 0);
    pelvis.add(belt);
  } else if (skinId === 'superman') {
    const cape = new THREE.Mesh(
      createRoundedPart(0.42, 0.92, 0.025, 0.03, 0.01),
      makeMat(0xd32f2f, { roughness: 0.55 })
    );
    cape.position.set(0, -0.2, -chestD * 0.58);
    cape.rotation.x = 0.12;
    chest.add(cape);
  } else if (skinId === 'flash') {
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(
        createRoundedPart(0.06, 0.032, 0.015, 0.008, 0.004),
        makeMat(0xffd54f, { metalness: 0.6, roughness: 0.25, emissive: 0xffb300, emissiveIntensity: 0.35 })
      );
      wing.position.set(side * 0.125, 0.12, 0.01);
      wing.rotation.z = side * 0.3;
      headGroup.add(wing);
    }
    const belt = new THREE.Mesh(
      createRoundedPart(chestW * 0.92, 0.05, chestD * 1.02, 0.015, 0.006),
      makeMat(0xffd54f, { metalness: 0.5, roughness: 0.3 })
    );
    belt.position.set(0, 0.04, 0);
    pelvis.add(belt);
  } else if (skinId === 'deadpool') {
    for (const side of [-1, 1]) {
      const katana = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.012, 0.68, 10),
        makeMat(0x212121, { roughness: 0.4, metalness: 0.4 })
      );
      katana.position.set(side * 0.07, 0.18, -chestD * 0.62);
      katana.rotation.z = side * 0.55;
      chest.add(katana);
    }
  } else if (skinId === 'spider_man' || skinId === 'black_spider_man') {
    const lensMat = skinId === 'black_spider_man'
      ? makeMat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.35 })
      : makeMat(0xf5f5f5, { roughness: 0.2 });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(
        createRoundedPart(0.052, 0.034, 0.02, 0.012, 0.005),
        lensMat
      );
      eye.position.set(side * 0.042, 0.125, 0.102);
      eye.rotation.z = side * -0.22;
      headGroup.add(eye);
    }
  } else if (skinId === 'joker') {
    const coat = new THREE.Mesh(
      createRoundedPart(chestW * 1.12, 0.72, chestD * 1.2, 0.04, 0.015),
      makeMat(0x5b218a, { roughness: 0.55 })
    );
    coat.position.set(0, -0.05, 0);
    spine.add(coat);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 18, 14),
      makeMat(0x2e7d32, { roughness: 0.6 })
    );
    hair.scale.set(1.15, 0.95, 1.05);
    hair.position.set(0, 0.16, -0.02);
    headGroup.add(hair);
  } else if (skinId === 'terminator') {
    const metalPlate = new THREE.Mesh(
      createRoundedPart(0.065, 0.11, 0.03, 0.015, 0.006),
      makeMat(0xcfd8dc, { metalness: 0.95, roughness: 0.18 })
    );
    metalPlate.position.set(0.055, 0.11, 0.095);
    headGroup.add(metalPlate);

    const redEye = new THREE.Mesh(
      new THREE.SphereGeometry(0.015, 10, 10),
      makeMat(0xff1744, { emissive: 0xff0000, emissiveIntensity: 2.0 })
    );
    redEye.position.set(0.055, 0.125, 0.112);
    headGroup.add(redEye);
  } else if (skinId === 'jigsaw_billy') {
    const bowTie = new THREE.Mesh(
      createRoundedPart(0.08, 0.035, 0.025, 0.01, 0.004),
      makeMat(0xd32f2f, { roughness: 0.45 })
    );
    bowTie.position.set(0, chestH * 0.9, chestD * 0.55);
    chest.add(bowTie);

    for (const side of [-1, 1]) {
      const spiral = new THREE.Mesh(
        new THREE.TorusGeometry(0.022, 0.006, 8, 14),
        makeMat(0xc62828, { roughness: 0.5 })
      );
      spiral.position.set(side * 0.058, 0.095, 0.105);
      headGroup.add(spiral);
    }
  } else if (skinId === 'money_heist') {
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.126, 18, 14),
      makeMat(0xc62828, { roughness: 0.65 })
    );
    hood.position.set(0, 0.12, -0.015);
    headGroup.add(hood);
  } else if (skinId === 'super_mario') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.124, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      makeMat(0xd32f2f, { roughness: 0.45 })
    );
    cap.position.set(0, 0.125, 0);
    headGroup.add(cap);

    const brim = new THREE.Mesh(
      createRoundedPart(0.13, 0.018, 0.09, 0.008, 0.003),
      makeMat(0xd32f2f, { roughness: 0.45 })
    );
    brim.position.set(0, 0.13, 0.12);
    headGroup.add(brim);

    const mustache = new THREE.Mesh(
      createRoundedPart(0.085, 0.022, 0.03, 0.008, 0.004),
      makeMat(0x3e2723, { roughness: 0.7 })
    );
    mustache.position.set(0, 0.085, 0.11);
    headGroup.add(mustache);
  } else if (skinId === 'chaves') {
    const beanie = new THREE.Mesh(
      new THREE.SphereGeometry(0.124, 18, 14),
      makeMat(0x2e7d32, { roughness: 0.65 })
    );
    beanie.position.set(0, 0.13, 0);
    headGroup.add(beanie);

    for (const side of [-1, 1]) {
      const earFlap = new THREE.Mesh(
        createRoundedPart(0.035, 0.075, 0.025, 0.01, 0.004),
        makeMat(0x2e7d32, { roughness: 0.65 })
      );
      earFlap.position.set(side * 0.105, 0.095, 0.01);
      headGroup.add(earFlap);
    }
  } else if (skinId === 'it_clown') {
    const ruff = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.035, 10, 20),
      makeMat(0xf5f5f7, { roughness: 0.5 })
    );
    ruff.rotation.x = Math.PI / 2;
    ruff.position.set(0, 0.02, 0);
    neck.add(ruff);

    for (const side of [-1, 1]) {
      const hairSide = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 14, 12),
        makeMat(0xe65100, { roughness: 0.75 })
      );
      hairSide.position.set(side * 0.135, 0.12, -0.01);
      headGroup.add(hairSide);
    }
  }

  // Braços e pernas articulados
  const leftArm = buildLimbChain({
    namePrefix: 'leftArm',
    sideSign: 1,
    topPos: new THREE.Vector3(chestW * 0.56, chestH * 0.85, 0),
    upperLen: upperArmLen,
    lowerLen: lowerArmLen,
    upperRadius: armRadius,
    lowerRadius: armRadius * 0.88,
    matUpper: armMat,
    matLower: armMat,
    isArm: true,
    gloveSkinId,
    handScale,
  });

  const rightArm = buildLimbChain({
    namePrefix: 'rightArm',
    sideSign: -1,
    topPos: new THREE.Vector3(-chestW * 0.56, chestH * 0.85, 0),
    upperLen: upperArmLen,
    lowerLen: lowerArmLen,