import * as THREE from 'three';

/**
 * Gera textura Canvas2D com detalhes de tecido, bolsos, patches/escrita ou camuflagem
 * para dar realismo de superfície sem depender de arquivos externos.
 */
function createCharacterSurfaceTexture({
  baseColor = '#181a1f',
  detailColor = '#2c313a',
  pattern = 'tactical_vest',
  badgeText = '',
  emblemType = 'none',
}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  // Micro-trama de tecido / ripstop
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < 512; y += 8) {
    for (let x = 0; x < 512; x += 8) {
      if (((x + y) / 8) % 2 === 0) ctx.fillRect(x, y, 4, 4);
    }
  }

  if (pattern === 'tactical_vest') {
    // Linhas horizontais MOLLE e bolsos modulares frontais/traseiros
    ctx.strokeStyle = detailColor;
    ctx.lineWidth = 3;
    for (let y = 90; y < 410; y += 36) {
      ctx.beginPath();
      ctx.moveTo(48, y);
      ctx.lineTo(464, y);
      ctx.stroke();
    }

    // Bolsos na parte inferior do colete
    const pouches = [76, 166, 256, 346];
    pouches.forEach((px) => {
      ctx.fillStyle = '#111317';
      ctx.fillRect(px, 285, 66, 105);
      ctx.strokeStyle = '#383e47';
      ctx.lineWidth = 3;
      ctx.strokeRect(px, 285, 66, 105);
      // Aba / fivela do bolso
      ctx.fillStyle = '#252930';
      ctx.fillRect(px + 6, 292, 54, 24);
    });
  } else if (pattern === 'sleeve_patch') {
    // Patch bordado na manga
    ctx.fillStyle = '#121418';
    ctx.fillRect(146, 140, 220, 230);
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 5;
    ctx.strokeRect(152, 146, 208, 218);

    if (emblemType === 'wings') {
      ctx.fillStyle = '#f3f4f6';
      ctx.beginPath();
      ctx.moveTo(256, 215);
      ctx.lineTo(175, 255);
      ctx.lineTo(225, 275);
      ctx.lineTo(256, 255);
      ctx.lineTo(287, 275);
      ctx.lineTo(337, 255);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'stripes') {
    ctx.fillStyle = detailColor;
    for (let y = 40; y < 480; y += 56) {
      ctx.fillRect(0, y, 512, 22);
    }
  } else if (pattern === 'overalls') {
    // Alças de macacão e botões
    ctx.fillStyle = detailColor;
    ctx.fillRect(120, 40, 65, 430);
    ctx.fillRect(327, 40, 65, 430);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(152, 360, 14, 0, Math.PI * 2);
    ctx.arc(360, 360, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  if (badgeText) {
    ctx.save();
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.fillStyle = '#f3f4f6';
    ctx.strokeText(badgeText, 256, 210);
    ctx.fillText(badgeText, 256, 210);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function matFromOpts(color, { roughness = 0.55, metalness = 0.15, map = null, emissive = 0x000000, emissiveIntensity = 0 } = {}) {
  return new THREE.MeshStandardMaterial({
    color: map ? 0xffffff : color,
    map,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  });
}

function sculptedLathe(profilePts, segs = 24, scaleX = 1, scaleZ = 1) {
  const geo = new THREE.LatheGeometry(
    profilePts.map(([r, y]) => new THREE.Vector2(Math.max(0.004, r), y)),
    segs
  );
  geo.computeVertexNormals();
  if (scaleX !== 1 || scaleZ !== 1) geo.scale(scaleX, 1, scaleZ);
  return geo;
}

function beveledBox(w, h, d, radius = 0.025, bevel = 0.01) {
  const ww = Math.max(0.02, w - bevel * 2);
  const hh = Math.max(0.02, h - bevel * 2);
  const r = Math.min(radius, ww * 0.45, hh * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-ww / 2 + r, -hh / 2);
  shape.lineTo(ww / 2 - r, -hh / 2);
  shape.quadraticCurveTo(ww / 2, -hh / 2, ww / 2, -hh / 2 + r);
  shape.lineTo(ww / 2, hh / 2 - r);
  shape.quadraticCurveTo(ww / 2, hh / 2, ww / 2 - r, hh / 2);
  shape.lineTo(-ww / 2 + r, hh / 2);
  shape.quadraticCurveTo(-ww / 2, hh / 2, -ww / 2, hh / 2 - r);
  shape.lineTo(-ww / 2, -hh / 2 + r);
  shape.quadraticCurveTo(-ww / 2, -hh / 2, -ww / 2 + r, -hh / 2);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, d - bevel * 2),
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 10,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

export function normalizeSkinId(rawId = 'tactical_op') {
  const key = String(rawId || 'tactical_op')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_');

  const map = {
    tactical_op: 'tactical_op',
    soldier: 'tactical_op',
    soldado: 'tactical_op',
    operador: 'tactical_op',
    suat: 'tactical_op',
    hulk: 'hulk',
    dino: 'dino',
    dinossauro: 'dino',
    iron_man: 'iron_man',
    homem_de_ferro: 'iron_man',
    batman: 'batman',
    superman: 'superman',
    flash: 'flash',
    deadpool: 'deadpool',
    spider_man: 'spider_man',
    homem_aranha: 'spider_man',
    black_spider_man: 'black_spider_man',
    joker: 'joker',
    coringa: 'joker',
    terminator: 'terminator',
    exterminador: 'terminator',
    jigsaw_billy: 'jigsaw_billy',
    jogos_mortais: 'jigsaw_billy',
    money_heist: 'money_heist',
    la_casa_de_papel: 'money_heist',
    super_mario: 'super_mario',
    mario: 'super_mario',
    chaves: 'chaves',
    it_clown: 'it_clown',
    palhaco_it: 'it_clown',
  };

  return map[key] || 'tactical_op';
}

/**
 * Rosto 3D com olhos (esclera + íris/pupila ou lentes), nariz projetado,
 * sobrancelhas e boca/expressão para evitar rosto liso.
 */
function buildDetailedFace(headGroup, {
  skinTone = 0xe0ad8a,
  eyeColor = 0x1e293b,
  glowEyes = false,
  hasMustache = false,
  smileMouth = false,
  grimaceMouth = false,
  cigarOrMask = 'none',
}) {
  const faceGroup = new THREE.Group();
  faceGroup.name = 'detailedFace';
  faceGroup.position.set(0, 0.12, 0.092);
  headGroup.add(faceGroup);

  // Sobrancelhas
  const browMat = matFromOpts(0x1f242b, { roughness: 0.7 });
  for (const s of [-1, 1]) {
    const brow = new THREE.Mesh(beveledBox(0.036, 0.011, 0.014, 0.004, 0.002), browMat);
    brow.position.set(s * 0.034, 0.032, 0.008);
    brow.rotation.z = s * (grimaceMouth ? -0.22 : -0.06);
    faceGroup.add(brow);
  }

  // Olhos (esclera + íris/pupila)
  const scleraMat = matFromOpts(glowEyes ? 0xfffbeb : 0xf8fafc, {
    roughness: 0.2,
    emissive: glowEyes ? eyeColor : 0x000000,
    emissiveIntensity: glowEyes ? 1.4 : 0,
  });
  const irisMat = matFromOpts(eyeColor, { roughness: 0.25 });

  for (const s of [-1, 1]) {
    const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(0.015, 14, 12), scleraMat);
    eyeBall.scale.set(1.15, 0.9, 0.75);
    eyeBall.position.set(s * 0.034, 0.012, 0.006);
    faceGroup.add(eyeBall);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 10), irisMat);
    pupil.position.set(s * 0.034, 0.012, 0.014);
    faceGroup.add(pupil);
  }

  // Nariz projetado
  const noseMat = matFromOpts(skinTone, { roughness: 0.58 });
  const noseBridge = new THREE.Mesh(beveledBox(0.018, 0.028, 0.026, 0.006, 0.003), noseMat);
  noseBridge.position.set(0, -0.006, 0.016);
  noseBridge.rotation.x = -0.18;
  faceGroup.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 10), noseMat);
  noseTip.position.set(0, -0.018, 0.026);
  faceGroup.add(noseTip);

  // Bigode opcional (ex.: Mario)
  if (hasMustache) {
    const stache = new THREE.Mesh(beveledBox(0.068, 0.018, 0.022, 0.006, 0.003), matFromOpts(0x3b2314, { roughness: 0.75 }));
    stache.position.set(0, -0.034, 0.022);
    faceGroup.add(stache);
  }

  // Boca / expressão / balaclava
  if (cigarOrMask === 'balaclava') {
    const mask = new THREE.Mesh(beveledBox(0.165, 0.085, 0.065, 0.022, 0.01), matFromOpts(0x111317, { roughness: 0.75 }));
    mask.position.set(0, -0.048, -0.005);
    faceGroup.add(mask);
  } else {
    const mouthMat = matFromOpts(smileMouth || grimaceMouth ? 0x991b1b : 0x5c2b29, { roughness: 0.5 });
    const mouth = new THREE.Mesh(
      beveledBox(smileMouth ? 0.056 : 0.038, smileMouth || grimaceMouth ? 0.014 : 0.008, 0.012, 0.004, 0.002),
      mouthMat
    );
    mouth.position.set(0, -0.046, 0.014);
    if (smileMouth) mouth.rotation.z = 0.04;
    faceGroup.add(mouth);
  }

  return faceGroup;
}

/**
 * Mão/luva com 5 dedos levemente relaxados e curvados (nunca reta como tábua).
 */
function buildRelaxedGlove({ isLeft, gloveColor = 0x16181d, knuckleColor = 0x2f353f }) {
  const side = isLeft ? 1 : -1;
  const hand = new THREE.Group();
  hand.name = isLeft ? 'leftHand' : 'rightHand';

  const gloveMat = matFromOpts(gloveColor, { roughness: 0.52, metalness: 0.2 });
  const armorMat = matFromOpts(knuckleColor, { roughness: 0.35, metalness: 0.5 });

  // Punho e dorso
  const wrist = new THREE.Mesh(sculptedLathe([[0.036, -0.04], [0.042, 0]], 16), gloveMat);
  hand.add(wrist);

  const palm = new THREE.Mesh(beveledBox(0.078, 0.068, 0.032, 0.02, 0.008), gloveMat);
  palm.position.set(0, -0.072, 0.004);
  hand.add(palm);

  const knuckle = new THREE.Mesh(beveledBox(0.072, 0.018, 0.016, 0.006, 0.004), armorMat);
  knuckle.position.set(0, -0.1, 0.014);
  hand.add(knuckle);

  // Polegar
  const thumb = new THREE.Mesh(sculptedLathe([[0.009, -0.045], [0.013, 0]], 12), gloveMat);
  thumb.position.set(side * 0.04, -0.065, 0.014);
  thumb.rotation.set(0.35, side * 0.4, side * 0.45);
  hand.add(thumb);

  // 4 dedos curvados
  const offsets = [-0.026, -0.009, 0.009, 0.025];
  offsets.forEach((fx, idx) => {
    const finger = new THREE.Mesh(
      sculptedLathe([[0.008, -0.046 - (idx === 3 ? -0.008 : 0)], [0.011, 0]], 12),
      gloveMat
    );
    finger.position.set(fx, -0.104, 0.006);
    finger.rotation.x = -0.38 - idx * 0.04;
    hand.add(finger);
  });

  return hand;
}

/**
 * Braço com ombro anatômico integrado (sem bola solta) e cotovelo levemente flexionado.
 */
function buildAthleticArm({
  isLeft,
  origin,
  upperLen,
  forearmLen,
  skinTone,
  sleeveMat,
  forearmMat,
  shortSleeve = true,
  patchMap = null,
  gloveColor = 0x16181d,
}) {
  const side = isLeft ? 1 : -1;
  const armRoot = new THREE.Group();
  armRoot.name = isLeft ? 'leftArmRoot' : 'rightArmRoot';
  armRoot.position.copy(origin);
  armRoot.rotation.order = 'YXZ';

  // Deltóide integrado ao ombro (sem esfera solta flutuando)
  const deltoid = new THREE.Mesh(
    sculptedLathe(
      [
        [0.056, -0.12],
        [0.068, -0.05],
        [0.052, 0.03],
      ],
      18,
      1.05,
      1.0
    ),
    shortSleeve ? sleeveMat : forearmMat
  );
  deltoid.position.set(side * 0.012, 0, 0);
  armRoot.add(deltoid);

  if (patchMap) {
    const patchMesh = new THREE.Mesh(
      beveledBox(0.024, 0.068, 0.068, 0.006, 0.003),
      matFromOpts(0xffffff, { map: patchMap, roughness: 0.7 })
    );
    patchMesh.position.set(side * 0.065, -0.065, 0);
    armRoot.add(patchMesh);
  }

  // Braço superior
  const upperGeo = sculptedLathe(
    [
      [0.052, -upperLen],
      [0.058, -upperLen * 0.5],
      [0.062, 0],
    ],
    18
  );
  const upperMesh = new THREE.Mesh(upperGeo, shortSleeve ? sleeveMat : forearmMat);
  armRoot.add(upperMesh);

  // Cotovelo com flexão natural (nunca reto como régua)
  const elbowJoint = new THREE.Group();
  elbowJoint.name = isLeft ? 'leftElbow' : 'rightElbow';
  elbowJoint.position.set(0, -upperLen, 0);
  elbowJoint.rotation.order = 'YXZ';

  const forearmMesh = new THREE.Mesh(
    sculptedLathe(
      [
        [0.042, -forearmLen],
        [0.05, -forearmLen * 0.5],
        [0.052, 0],
      ],
      18
    ),
    forearmMat
  );
  elbowJoint.add(forearmMesh);

  const handMount = new THREE.Group();
  handMount.name = isLeft ? 'leftHandMount' : 'rightHandMount';
  handMount.position.set(0, -forearmLen, 0);

  const glove = buildRelaxedGlove({ isLeft, gloveColor });
  handMount.add(glove);

  elbowJoint.add(handMount);
  armRoot.add(elbowJoint);

  // Postura natural: braço ligeiramente aberto para fora (z) e levemente à frente (x), cotovelo dobrado
  armRoot.rotation.set(-0.18, side * 0.1, side * 0.16);
  elbowJoint.rotation.set(-0.34, 0, 0);

  return { root: armRoot, joint: elbowJoint, handMount, glove };
}

/**
 * Perna com coxa, joelheira/joelho, canela e coturno/bota detalhada.
 */
function buildAthleticLeg({
  isLeft,
  origin,
  thighLen,
  shinLen,
  pantsMat,
  bootMat,
  hasKneePad = true,
  hasThighHolster = false,
}) {
  const legRoot = new THREE.Group();
  legRoot.name = isLeft ? 'leftLegRoot' : 'rightLegRoot';
  legRoot.position.copy(origin);
  legRoot.rotation.order = 'YXZ';

  const thigh = new THREE.Mesh(
    sculptedLathe(
      [
        [0.074, -thighLen],
        [0.084, -thighLen * 0.5],
        [0.092, 0.02],
      ],
      18
    ),
    pantsMat
  );
  legRoot.add(thigh);

  if (hasThighHolster) {
    const holster = new THREE.Mesh(beveledBox(0.055, 0.14, 0.085, 0.012, 0.005), bootMat);
    holster.position.set(isLeft ? 0.088 : -0.088, -thighLen * 0.55, 0.01);
    legRoot.add(holster);

    const strap = new THREE.Mesh(beveledBox(0.185, 0.024, 0.185, 0.008, 0.003), bootMat);
    strap.position.set(0, -thighLen * 0.52, 0);
    legRoot.add(strap);
  }

  const knee = new THREE.Group();
  knee.name = isLeft ? 'leftKnee' : 'rightKnee';
  knee.position.set(0, -thighLen, 0);
  knee.rotation.order = 'YXZ';

  if (hasKneePad) {
    const pad = new THREE.Mesh(beveledBox(0.11, 0.11, 0.045, 0.025, 0.01), bootMat);
    pad.position.set(0, 0, 0.065);
    knee.add(pad);
  }

  const shin = new THREE.Mesh(
    sculptedLathe(
      [
        [0.058, -shinLen],
        [0.07, -shinLen * 0.5],
        [0.074, 0.02],
      ],
      18
    ),
    pantsMat
  );
  knee.add(shin);

  const footGroup = new THREE.Group();
  footGroup.position.set(0, -shinLen, 0);

  // Coturno / bota com sola e cano
  const sole = new THREE.Mesh(beveledBox(0.118, 0.026, 0.25, 0.014, 0.005), bootMat);
  sole.position.set(0, -0.013, 0.055);
  footGroup.add(sole);

  const upperBoot = new THREE.Mesh(beveledBox(0.108, 0.095, 0.14, 0.02, 0.008), bootMat);
  upperBoot.position.set(0, -0.045, 0.01);
  footGroup.add(upperBoot);

  const toeCap = new THREE.Mesh(beveledBox(0.106, 0.055, 0.12, 0.022, 0.008), bootMat);
  toeCap.position.set(0, -0.055, 0.095);
  footGroup.add(toeCap);

  knee.add(footGroup);
  legRoot.add(knee);

  // Postura levemente atlética (joelho com micro-flexão)
  knee.rotation.x = 0.08;

  return { root: legRoot, joint: knee };
}

/**
 * Constrói o personagem com anatomia, postura, rosto e roupas detalhadas por skin.
 */
export function buildRealisticCharacter(rawSkinId = 'tactical_op') {
  const skinKey = normalizeSkinId(rawSkinId);
  const root = new THREE.Group();
  root.name = `realistic_char_${skinKey}`;

  const hipY = 0.89;
  const pelvis = new THREE.Group();
  pelvis.name = 'pelvis';
  pelvis.position.set(0, hipY, 0);
  pelvis.rotation.order = 'YXZ';
  root.add(pelvis);

  const spine = new THREE.Group();
  spine.name = 'spine';
  spine.position.set(0, 0.07, 0);
  spine.rotation.order = 'YXZ';
  pelvis.add(spine);

  const chest = new THREE.Group();
  chest.name = 'chest';
  chest.position.set(0, 0.22, 0);
  spine.add(chest);

  const neck = new THREE.Group();
  neck.name = 'neck';
  neck.position.set(0, 0.22, 0.01);
  chest.add(neck);

  const headGroup = new THREE.Group();
  headGroup.name = 'headGroup';
  headGroup.position.set(0, 0.08, 0.01);
  headGroup.rotation.order = 'YXZ';
  neck.add(headGroup);

  // Configurações por skin
  const presets = {
    tactical_op: {
      skinTone: 0xd99b72,
      shirtColor: 0x15171c,
      pantsColor: 0x14161b,
      bootColor: 0x101216,
      vestMap: createCharacterSurfaceTexture({
        baseColor: '#17191e',
        detailColor: '#2c313b',
        pattern: 'tactical_vest',
        badgeText: 'SUAT',
      }),
      patchMap: createCharacterSurfaceTexture({
        baseColor: '#14161a',
        pattern: 'sleeve_patch',
        badgeText: 'SUAT',
        emblemType: 'wings',
      }),
      shortSleeve: true,
      cigarOrMask: 'balaclava',
      capStyle: 'cap_backwards',
      hasVest: true,
      hasHolster: true,
      hasKneePad: true,
    },
    hulk: {
      skinTone: 0x2e7d32,
      shirtColor: 0x2e7d32,
      pantsColor: 0x3b2c57,
      bootColor: 0x261c38,
      scaleAll: 1.24,
      wideTorso: 1.38,
      shortSleeve: false,
      grimaceMouth: true,
      hasVest: false,
      hasHolster: false,
      hasKneePad: false,
    },
    dino: {
      skinTone: 0x3b6e2c,
      shirtColor: 0x3b6e2c,
      pantsColor: 0x2f5923,
      bootColor: 0x24471a,
      shortSleeve: false,
      isDino: true,
      hasVest: false,
      hasHolster: false,
      hasKneePad: false,
    },
    iron_man: {
      skinTone: 0xa81818,
      shirtColor: 0xa81818,
      pantsColor: 0x8f1414,
      bootColor: 0xf5b719,
      metalness: 0.88,
      roughness: 0.22,
      glowEyes: true,
      eyeColor: 0x38bdf8,
      hasArcReactor: true,
      hasVest: false,
      hasHolster: false,
      hasKneePad: true,
    },
    batman: {
      skinTone: 0x181a20,
      shirtColor: 0x242830,
      pantsColor: 0x15171c,
      bootColor: 0x101216,
      hasCape: true,
      capeColor: 0x0e1015,
      hasBatEars: true,
      glowEyes: true,
      eyeColor: 0xf8fafc,
      hasBelt: true,
      hasVest: false,
      hasHolster: false,
      hasKneePad: true,
    },
    superman: {
      skinTone: 0xe6b592,
      shirtColor: 0x1d5fd6,
      pantsColor: 0x1d5fd6,
      bootColor: 0xc62828,
      hasCape: true,
      capeColor: 0xc62828,
      smileMouth: true,
      hasVest: false,
      hasHolster: false,
      hasKneePad: false,
    },
    flash: {
      skinTone: 0xc91b22,
      shirtColor: 0xc91b22,
      pantsColor: 0xc91b22,
      bootColor: 0xfacc15,
      glowEyes: true,
      eyeColor: 0xfacc15,
      hasFlashWings: true,
      hasBelt: true,
      hasVest: false,
      hasHolster: false,
      hasKneePad: false,
    },
    deadpool: {
      skinTone: 0xb81d24,
      shirtColor: 0xb81d24,
      pantsColor: 0x1a1c20,
      bootColor: 0x141619,
      glowEyes: true,
      eyeColor: 0xf8fafc,
      hasKatanas: true,
      hasBelt: true,
      hasHolster: true,
      hasKneePad: false,
    },
    spider_man: {
      skinTone: 0xc81e2b,
      shirtColor: 0xc81e2b,
      pantsColor: 0x1e4ea8,
      bootColor: 0xc81e2b,
      glowEyes: true,
      eyeColor: 0xf8fafc,
      hasVest: false,
      hasHolster: false,
      hasKneePad: false,
    },
    black_spider_man: {
      skinTone: 0x111216,
      shirtColor: 0x111216,
      pantsColor: 0x111216,
      bootColor: 0x111216,
      metalness: 0.35,
      roughness: 0.3,
      glowEyes: true,
      eyeColor: 0xf8fafc,
      hasVest: false,
      hasHolster: false,
      hasKneePad: false,
    },
    joker: {
      skinTone: 0xf4f5f7,
      shirtColor: 0x5b218a,
      pantsColor: 0x481673,
      bootColor: 0x2e1048,
      smileMouth: true,
      hasJokerHair: true,
      hasCoat: true,
      hasVest: false,
      hasHolster: false,
      hasKneePad: false,
    },
    terminator: {
      skinTone: 0xe3b18e,
      shirtColor: 0x1c1e24,
      pantsColor: 0x181a1f,
      bootColor: 0x121316,
      hasTerminatorEye: true,
      hasVest: false,
      hasHolster: false,
      hasKneePad: false,
    },
    jigsaw_billy: {
      skinTone: 0xf6f6f8,
      shirtColor: 0x17171b,
      pantsColor: 0x17171b,
      bootColor: 0x111114,
      smileMouth: true,
      hasBowTie: true,
      hasSpirals: true,
      hasVest: false,
      hasHolster: false,
      hasKneePad: false,
    },
    money_heist: {
      skinTone: 0xf2efe9,
      shirtColor: 0xc62828,
      pantsColor: 0xc62828,
      bootColor: 0x1a1c20,
      hasHood: true,
      hasVest: false,
      hasHolster: false,
      hasKneePad: false,
    },
    super_mario: {
      skinTone: 0xf0be99,
      shirtColor: 0x1e56c7,
      pantsColor: 0x1e56c7,
      bootColor: 0x5d4037,
      hasMustache: true,
      smileMouth: true,
      hasMarioCap: true,
      hasVest: false,
      hasHolster: false,
      hasKneePad: false,
    },
    chaves: {
      skinTone: 0xe8b896,
      shirtColor: 0xd88c28,
      pantsColor: 0x6d4c3d,
      bootColor: 0x3e2723,
      smileMouth: true,
      hasChavesCap: true,
      hasVest: false,
      hasHolster: false,
      hasKneePad: false,
    },
    it_clown: {
      skinTone: 0xf5f5f7,
      shirtColor: 0xd4d6dc,
      pantsColor: 0xc4c7cf,
      bootColor: 0x262930,
      smileMouth: true,
      hasClownHair: true,
      hasRuff: true,
      hasVest: false,
      hasHolster: false,
      hasKneePad: false,
    },
  };

  const cfg = presets[skinKey] || presets.tactical_op;
  const sx = cfg.wideTorso || 1.0;
  const sz = cfg.wideTorso ? 0.86 : 0.74;

  const skinMat = matFromOpts(cfg.skinTone, { roughness: cfg.roughness ?? 0.58, metalness: cfg.metalness ?? 0.1 });
  const shirtMat = matFromOpts(cfg.shirtColor, { roughness: cfg.roughness ?? 0.55, metalness: cfg.metalness ?? 0.15 });
  const pantsMat = matFromOpts(cfg.pantsColor, { roughness: cfg.roughness ?? 0.6, metalness: cfg.metalness ?? 0.12 });
  const bootMat = matFromOpts(cfg.bootColor, { roughness: 0.45, metalness: 0.25 });

  // Quadril / cintura
  const hipMesh = new THREE.Mesh(beveledBox(0.35 * sx, 0.15, 0.22 * sz, 0.04, 0.015), pantsMat);
  hipMesh.position.set(0, 0.01, 0);
  pelvis.add(hipMesh);

  if (cfg.hasBelt) {
    const belt = new THREE.Mesh(beveledBox(0.365 * sx, 0.05, 0.235 * sz, 0.012, 0.005), matFromOpts(0xd4af37, { metalness: 0.75, roughness: 0.3 }));
    belt.position.set(0, 0.04, 0);
    pelvis.add(belt);
  }

  // Tronco contínuo (abdômen -> tórax -> ombros)
  const torsoMesh = new THREE.Mesh(
    sculptedLathe(
      [
        [0.15, -0.02],
        [0.145, 0.08],
        [0.172, 0.22],
        [0.205, 0.36],
        [0.178, 0.46],
      ],
      24,
      sx,
      sz
    ),
    shirtMat
  );
  spine.add(torsoMesh);

  // Colete modular com textura/detalhes (ex.: estilo SUAT)
  if (cfg.hasVest) {
    const vestMesh = new THREE.Mesh(
      beveledBox(0.39 * sx, 0.36, 0.26 * sz, 0.035, 0.014),
      matFromOpts(0x181a1f, { map: cfg.vestMap, roughness: 0.65, metalness: 0.2 })
    );
    vestMesh.position.set(0, 0.25, 0.01);
    spine.add(vestMesh);
  }

  if (cfg.hasCoat) {
    const coat = new THREE.Mesh(
      sculptedLathe(
        [
          [0.215, -0.42],
          [0.185, -0.15],
          [0.205, 0.26],
        ],
        22,
        1.14,
        0.84
      ),
      shirtMat
    );
    coat.position.set(0, 0.05, 0);
    spine.add(coat);
  }

  if (cfg.hasCape) {
    const cape = new THREE.Mesh(
      beveledBox(0.48, 0.94, 0.024, 0.025, 0.008),
      matFromOpts(cfg.capeColor, { roughness: 0.7 })
    );
    cape.position.set(0, -0.12, -0.155);
    cape.rotation.x = 0.14;
    spine.add(cape);
  }

  if (cfg.hasArcReactor) {
    const reactor = new THREE.Mesh(
      new THREE.TorusGeometry(0.028, 0.01, 12, 20),
      matFromOpts(0x7dd3fc, { emissive: 0x0ea5e9, emissiveIntensity: 1.8, roughness: 0.15 })
    );
    reactor.position.set(0, 0.31, 0.155);
    spine.add(reactor);
  }

  if (cfg.hasKatanas) {
    for (const s of [-1, 1]) {
      const blade = new THREE.Mesh(sculptedLathe([[0.01, -0.35], [0.013, 0.35]], 12), matFromOpts(0x1f242b, { metalness: 0.5, roughness: 0.4 }));
      blade.position.set(s * 0.085, 0.24, -0.155);
      blade.rotation.z = s * 0.52;
      spine.add(blade);
    }
  }

  if (cfg.hasBowTie) {
    const bow = new THREE.Mesh(beveledBox(0.085, 0.036, 0.024, 0.01, 0.004), matFromOpts(0xd32f2f, { roughness: 0.45 }));
    bow.position.set(0, 0.41, 0.145);
    spine.add(bow);
  }

  if (cfg.hasRuff) {
    const ruff = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.032, 12, 20), matFromOpts(0xf8fafc, { roughness: 0.5 }));
    ruff.rotation.x = Math.PI / 2;
    ruff.position.set(0, 0.01, 0);
    neck.add(ruff);
  }

  // Pescoço e cabeça
  const neckMesh = new THREE.Mesh(
    sculptedLathe([[0.078, -0.02], [0.068, 0.09]], 16),
    cfg.cigarOrMask === 'balaclava' ? matFromOpts(0x111317, { roughness: 0.75 }) : skinMat
  );
  neck.add(neckMesh);

  const headMesh = new THREE.Mesh(
    sculptedLathe(
      [
        [0.072, 0.0],
        [0.102, 0.07],
        [0.108, 0.15],
        [0.088, 0.215],
        [0.01, 0.245],
      ],
      22,
      0.95,
      1.05
    ),
    skinMat
  );
  headGroup.add(headMesh);

  // Rosto com olhos, nariz e boca/expressão
  buildDetailedFace(headGroup, {
    skinTone: cfg.skinTone,
    eyeColor: cfg.eyeColor,
    glowEyes: cfg.glowEyes,
    hasMustache: cfg.hasMustache,
    smileMouth: cfg.smileMouth,
    grimaceMouth: cfg.grimaceMouth,
    cigarOrMask: cfg.cigarOrMask,
  });

  // Acessórios específicos da cabeça
  if (cfg.capStyle === 'cap_backwards') {
    const capDome = new THREE.Mesh(
      sculptedLathe([[0.114, 0.13], [0.116, 0.19], [0.092, 0.24], [0.01, 0.26]], 20),
      matFromOpts(0x14161a, { roughness: 0.65 })
    );
    headGroup.add(capDome);

    // Aba do boné virada para trás
    const brim = new THREE.Mesh(beveledBox(0.145, 0.016, 0.1, 0.008, 0.003), matFromOpts(0x14161a, { roughness: 0.65 }));
    brim.position.set(0, 0.16, -0.13);
    headGroup.add(brim);

    // Óculos escuros no alto/testa
    const shades = new THREE.Mesh(beveledBox(0.155, 0.036, 0.03, 0.01, 0.004), matFromOpts(0x090a0d, { metalness: 0.85, roughness: 0.15 }));
    shades.position.set(0, 0.165, 0.095);
    headGroup.add(shades);
  }

  if (cfg.isDino) {
    const snout = new THREE.Mesh(
      sculptedLathe([[0.07, -0.15], [0.062, -0.05], [0.045, 0.045], [0.01, 0.08]], 16, 0.95, 1.15),
      skinMat
    );
    snout.rotation.x = Math.PI / 2 - 0.12;
    snout.position.set(0, 0.095, 0.155);
    headGroup.add(snout);
  }

  if (cfg.hasBatEars) {
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(beveledBox(0.032, 0.11, 0.026, 0.008, 0.004), matFromOpts(0x14161a, { roughness: 0.5 }));
      ear.position.set(s * 0.062, 0.265, 0.01);
      ear.rotation.z = -s * 0.14;
      headGroup.add(ear);
    }
  }

  if (cfg.hasFlashWings) {
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(beveledBox(0.062, 0.03, 0.014, 0.008, 0.004), matFromOpts(0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.4 }));
      wing.position.set(s * 0.118, 0.13, 0.01);
      wing.rotation.z = s * 0.28;
      headGroup.add(wing);
    }
  }

  if (cfg.hasJokerHair) {
    const hair = new THREE.Mesh(sculptedLathe([[0.125, 0.12], [0.145, 0.19], [0.01, 0.28]], 18, 1.15, 1.05), matFromOpts(0x2e7d32, { roughness: 0.58 }));
    headGroup.add(hair);
  }

  if (cfg.hasTerminatorEye) {
    const metalPlate = new THREE.Mesh(beveledBox(0.062, 0.105, 0.026, 0.014, 0.006), matFromOpts(0xcfd8dc, { metalness: 0.95, roughness: 0.18 }));
    metalPlate.position.set(0.052, 0.115, 0.092);
    headGroup.add(metalPlate);

    const redEye = new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 12), matFromOpts(0xff1744, { emissive: 0xff0000, emissiveIntensity: 2.1 }));
    redEye.position.set(0.052, 0.132, 0.108);
    headGroup.add(redEye);
  }

  if (cfg.hasSpirals) {
    for (const s of [-1, 1]) {
      const spiral = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0055, 8, 16), matFromOpts(0xd32f2f, { roughness: 0.5 }));
      spiral.position.set(s * 0.055, 0.095, 0.105);
      headGroup.add(spiral);
    }
  }

  if (cfg.hasHood) {
    const hood = new THREE.Mesh(sculptedLathe([[0.112, 0.02], [0.122, 0.13], [0.01, 0.25]], 18), shirtMat);
    hood.position.set(0, 0.01, -0.01);
    headGroup.add(hood);
  }

  if (cfg.hasMarioCap) {
    const cap = new THREE.Mesh(sculptedLathe([[0.116, 0.135], [0.12, 0.195], [0.01, 0.265]], 18), matFromOpts(0xd32f2f, { roughness: 0.45 }));
    headGroup.add(cap);
    const brim = new THREE.Mesh(beveledBox(0.135, 0.018, 0.088, 0.008, 0.003), matFromOpts(0xd32f2f, { roughness: 0.45 }));
    brim.position.set(0, 0.145, 0.125);
    headGroup.add(brim);
  }

  if (cfg.hasChavesCap) {
    const beanie = new THREE.Mesh(sculptedLathe([[0.116, 0.13], [0.12, 0.195], [0.01, 0.27]], 18), matFromOpts(0x2e7d32, { roughness: 0.65 }));
    headGroup.add(beanie);
    for (const s of [-1, 1]) {
      const flap = new THREE.Mesh(beveledBox(0.035, 0.075, 0.024, 0.01, 0.004), matFromOpts(0x2e7d32, { roughness: 0.65 }));
      flap.position.set(s * 0.102, 0.1, 0.01);
      headGroup.add(flap);
    }
  }

  if (cfg.hasClownHair) {
    for (const s of [-1, 1]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), matFromOpts(0xe65100, { roughness: 0.75 }));
      puff.position.set(s * 0.132, 0.13, -0.01);
      headGroup.add(puff);
    }
  }

  // Braços e pernas
  const shoulderX = 0.215 * sx;
  const leftArm = buildAthleticArm({
    isLeft: true,
    origin: new THREE.Vector3(shoulderX, 0.41, 0),
    upperLen: 0.26,
    forearmLen: 0.24,
    skinTone: cfg.skinTone,
    sleeveMat: shirtMat,
    forearmMat: cfg.shortSleeve ? skinMat : shirtMat,
    shortSleeve: cfg.shortSleeve,
    patchMap: cfg.patchMap,
  });

  const rightArm = buildAthleticArm({
    isLeft: false,
    origin: new THREE.Vector3(-shoulderX, 0.41, 0),
    upperLen: 0.26,
    forearmLen: 0.24,
    skinTone: cfg.skinTone,
    sleeveMat: shirtMat,
    forearmMat: cfg.shortSleeve ? skinMat : shirtMat,
    shortSleeve: cfg.shortSleeve,
    patchMap: cfg.patchMap,
  });

  const leftLeg = buildAthleticLeg({
    isLeft: true,
    origin: new THREE.Vector3(0.105 * sx, -0.03, 0),
    thighLen: 0.4,
    shinLen: 0.39,
    pantsMat,
    bootMat,
    hasKneePad: cfg.hasKneePad,
    hasThighHolster: cfg.hasHolster,
  });

  const rightLeg = buildAthleticLeg({
    isLeft: false,
    origin: new THREE.Vector3(-0.105 * sx, -0.03, 0),
    thighLen: 0.4,
    shinLen: 0.39,
    pantsMat,
    bootMat,
    hasKneePad: cfg.hasKneePad,
    hasThighHolster: cfg.hasHolster,
  });

  spine.add(leftArm.root, rightArm.root);
  pelvis.add(leftLeg.root, rightLeg.root);

  if (cfg.scaleAll) {
    root.scale.setScalar(cfg.scaleAll);
  }

  return {
    root,
    skinKey,
    pelvis,
    spine,
    chest,
    neck,
    headGroup,
    limbs: { leftArm, rightArm, leftLeg, rightLeg },
  };
}

/**
 * Substitui qualquer boneco anterior pelo novo personagem sem deixar sobras na cena.
 */
export function replaceCharacterMesh(parent, previousObj, skinId) {
  if (!parent) return null;

  if (previousObj) {
    if (previousObj.parent) previousObj.parent.remove(previousObj);
    previousObj.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }

  const rig = buildRealisticCharacter(skinId);
  parent.add(rig.root);
  return rig;
}