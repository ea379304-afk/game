import * as THREE from 'three';
import {
  createVestTexture,
  createChavesCapTexture,
  createMarioBadgeTexture,
} from './skinMaterial.js';

function makeMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.5,
    metalness: opts.metalness ?? 0.15,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.side ?? THREE.FrontSide,
    map: opts.map ?? null,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    depthWrite: opts.depthWrite ?? true,
  });
}

function roundedBlock(w, h, d, r = 0.02, bevel = 0.006) {
  const b = Math.min(bevel, w * 0.28, h * 0.28, d * 0.28);
  const ww = Math.max(0.003, w - b * 2);
  const hh = Math.max(0.003, h - b * 2);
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
    bevelSize: Math.max(0.0006, b),
    bevelThickness: Math.max(0.0006, b),
    curveSegments: 10,
  });
  g.center();
  g.computeVertexNormals();
  return g;
}

function lathe(pts, segs = 18, sx = 1, sz = 1, phiStart = Math.PI) {
  const g = new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(Math.max(0.003, r), y)),
    segs,
    phiStart,
    Math.PI * 2
  );
  g.computeVertexNormals();
  if (sx !== 1 || sz !== 1) g.scale(sx, 1, sz);
  return g;
}

/**
 * Escultura facial 3D detalhada e sempre saliente à superfície da cabeça (rx=0.0987, rz=0.1092).
 */
export function buildFaceSculpt(headGroup, opts = {}) {
  const {
    skinColor = 0xd8a682,
    eyeColor = 0x2563eb,
    scleraColor = 0xf8fafc,
    browColor = 0x1c1917,
    lipColor = 0x9e5348,
    expression = 'neutral', // 'neutral' | 'angry' | 'smile' | 'sinister' | 'stern' | 'hidden_lower'
    eyeStyle = 'human', // 'human' | 'none'
    showNose = true,
    noseScale = 1.0,
    noseColor = null,
    showMouth = true,
    showBrows = true,
    showEars = true,
    mustacheStyle = 'none', // 'none' | 'mario' | 'dali'
    mustacheColor = 0x1c1917,
    eyeZ = 0.1045,
    eyeY = 0.136,
    eyeSep = 0.036,
    eyeScale = 1.0,
    leftEyeOverride = null,
    rightEyeOverride = null,
  } = opts;

  const skinMat = makeMat(skinColor, { roughness: 0.62, metalness: 0.04 });
  const browMat = makeMat(browColor, { roughness: 0.65, metalness: 0.05 });
  const lipMat = makeMat(lipColor, { roughness: 0.42, metalness: 0.06 });
  const scleraMat = makeMat(scleraColor, {
    roughness: 0.18,
    metalness: 0.04,
    emissive: scleraColor,
    emissiveIntensity: 0.10,
  });
  const irisMat = makeMat(eyeColor, { roughness: 0.16, metalness: 0.12 });
  const pupilMat = makeMat(0x09090b, { roughness: 0.08 });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const socketMat = makeMat(skinColor, { roughness: 0.78 });
  socketMat.color.multiplyScalar(0.68);

  if (eyeStyle === 'human') {
    for (const side of [-1, 1]) {
      if (side === -1 && leftEyeOverride === 'skip') continue;
      if (side === 1 && rightEyeOverride === 'skip') continue;

      const ex = side * eyeSep;

      // Subtle shaded orbital backing + upper eyelid crease
      const socketRim = new THREE.Mesh(
        roundedBlock(0.032 * eyeScale, 0.022 * eyeScale, 0.010, 0.008, 0.003),
        socketMat
      );
      socketRim.position.set(ex, eyeY, eyeZ - 0.0035);
      socketRim.rotation.y = side * 0.24;
      headGroup.add(socketRim);

      const upperLid = new THREE.Mesh(
        roundedBlock(0.030 * eyeScale, 0.0075 * eyeScale, 0.014, 0.003, 0.002),
        socketMat
      );
      upperLid.position.set(ex, eyeY + 0.009 * eyeScale, eyeZ + 0.0015);
      upperLid.rotation.y = side * 0.24;
      upperLid.rotation.z = (expression === 'angry' || expression === 'sinister') ? side * -0.18 : side * -0.05;
      headGroup.add(upperLid);

      // Sclera sphere projecting clearly outside cheek curve
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.014 * eyeScale, 14, 12), scleraMat);
      sclera.scale.set(1.12, 0.78, 0.54);
      sclera.position.set(ex, eyeY, eyeZ + 0.001);
      sclera.rotation.y = side * 0.22;
      headGroup.add(sclera);

      // Iris
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0078 * eyeScale, 12, 10), irisMat);
      iris.scale.set(1.0, 1.0, 0.55);
      iris.position.set(ex, eyeY, eyeZ + 0.0056 * eyeScale);
      headGroup.add(iris);

      // Pupil
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0042 * eyeScale, 10, 8), pupilMat);
      pupil.scale.set(1.0, 1.0, 0.55);
      pupil.position.set(ex, eyeY, eyeZ + 0.0078 * eyeScale);
      headGroup.add(pupil);

      // Catchlight dot
      const spec = new THREE.Mesh(new THREE.SphereGeometry(0.0019 * eyeScale, 6, 6), catchlightMat);
      spec.position.set(ex + 0.0024 * eyeScale, eyeY + 0.0024 * eyeScale, eyeZ + 0.0094 * eyeScale);
      headGroup.add(spec);
    }
  }

  if (showBrows) {
    for (const side of [-1, 1]) {
      const brow = new THREE.Mesh(
        roundedBlock(0.034 * eyeScale, 0.0095, 0.016, 0.004, 0.002),
        browMat
      );
      brow.position.set(side * eyeSep, eyeY + 0.022 * eyeScale, eyeZ + 0.006);
      brow.rotation.y = side * 0.20;
      if (expression === 'angry' || expression === 'sinister') {
        brow.rotation.z = side * -0.28;
      } else if (expression === 'smile') {
        brow.rotation.z = side * 0.10;
      } else {
        brow.rotation.z = side * -0.08;
      }
      headGroup.add(brow);
    }
  }

  if (showNose) {
    const nMat = noseColor ? makeMat(noseColor, { roughness: 0.40 }) : skinMat;
    const bridge = new THREE.Mesh(
      roundedBlock(0.015 * noseScale, 0.032 * noseScale, 0.022 * noseScale, 0.007, 0.003),
      nMat
    );
    bridge.position.set(0, eyeY - 0.017, eyeZ + 0.011);
    bridge.rotation.x = -0.26;
    headGroup.add(bridge);

    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.0125 * noseScale, 14, 12),
      nMat
    );
    tip.scale.set(1.04, 0.84, 1.06);
    tip.position.set(0, eyeY - 0.030, eyeZ + 0.018 + (noseScale - 1) * 0.007);
    headGroup.add(tip);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.0068 * noseScale, 10, 8), nMat);
      wing.scale.set(0.95, 0.78, 0.90);
      wing.position.set(side * 0.0085 * noseScale, eyeY - 0.032, eyeZ + 0.014);
      headGroup.add(wing);
    }
  }

  if (mustacheStyle === 'mario') {
    const mMat = makeMat(mustacheColor, { roughness: 0.72 });
    const center = new THREE.Mesh(roundedBlock(0.048, 0.023, 0.026, 0.010, 0.005), mMat);
    center.position.set(0, 0.089, eyeZ + 0.018);
    headGroup.add(center);
    for (const side of [-1, 1]) {
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), mMat);
      lobe.scale.set(1.25, 0.84, 0.90);
      lobe.position.set(side * 0.027, 0.088, eyeZ + 0.014);
      lobe.rotation.z = side * -0.22;
      headGroup.add(lobe);
    }
  } else if (mustacheStyle === 'dali') {
    const mMat = makeMat(mustacheColor, { roughness: 0.42 });
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.088, eyeZ + 0.016),
        new THREE.Vector3(side * 0.024, 0.084, eyeZ + 0.014),
        new THREE.Vector3(side * 0.048, 0.106, eyeZ + 0.005),
      ]);
      const tip = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.0046, 8, false), mMat);
      headGroup.add(tip);
    }
  }

  if (showMouth && expression !== 'hidden_lower') {
    const mouthY = 0.068;
    const mouthZ = eyeZ + 0.005;
    const creaseMat = makeMat(0x2b1210, { roughness: 0.82 });

    // Subtle contoured chin mound beneath lower lip
    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.020, 12, 10), skinMat);
    chin.scale.set(1.18, 0.72, 0.65);
    chin.position.set(0, mouthY - 0.024, mouthZ - 0.002);
    headGroup.add(chin);

    if (expression === 'sinister') {
      const smileCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.044, mouthY + 0.015, mouthZ - 0.014),
        new THREE.Vector3(-0.022, mouthY - 0.002, mouthZ + 0.004),
        new THREE.Vector3(0, mouthY - 0.007, mouthZ + 0.007),
        new THREE.Vector3(0.022, mouthY - 0.002, mouthZ + 0.004),
        new THREE.Vector3(0.044, mouthY + 0.015, mouthZ - 0.014),
      ]);
      const grin = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 18, 0.0068, 8, false), lipMat);
      headGroup.add(grin);

      const teeth = new THREE.Mesh(
        roundedBlock(0.036, 0.0085, 0.008, 0.003, 0.0015),
        makeMat(0xf8fafc, { roughness: 0.25 })
      );
      teeth.position.set(0, mouthY, mouthZ + 0.003);
      headGroup.add(teeth);
    } else if (expression === 'smile') {
      const upperCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.024, mouthY + 0.004, mouthZ - 0.004),
        new THREE.Vector3(-0.008, mouthY + 0.005, mouthZ + 0.004),
        new THREE.Vector3(0, mouthY + 0.003, mouthZ + 0.005),
        new THREE.Vector3(0.008, mouthY + 0.005, mouthZ + 0.004),
        new THREE.Vector3(0.024, mouthY + 0.004, mouthZ - 0.004),
      ]);
      headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(upperCurve, 14, 0.0036, 8, false), lipMat));
      const smileCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.024, mouthY + 0.003, mouthZ - 0.004),
        new THREE.Vector3(0, mouthY - 0.005, mouthZ + 0.005),
        new THREE.Vector3(0.024, mouthY + 0.003, mouthZ - 0.004),
      ]);
      headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 14, 0.0042, 8, false), lipMat));
    } else if (expression === 'angry') {
      const upperCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.023, mouthY + 0.002, mouthZ - 0.004),
        new THREE.Vector3(-0.009, mouthY + 0.007, mouthZ + 0.005),
        new THREE.Vector3(0, mouthY + 0.005, mouthZ + 0.006),
        new THREE.Vector3(0.009, mouthY + 0.007, mouthZ + 0.005),
        new THREE.Vector3(0.023, mouthY + 0.002, mouthZ - 0.004),
      ]);
      headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(upperCurve, 14, 0.0038, 8, false), lipMat));
      const teeth = new THREE.Mesh(roundedBlock(0.034, 0.008, 0.007, 0.003, 0.0015), makeMat(0xf8fafc, { roughness: 0.25 }));
      teeth.position.set(0, mouthY - 0.0005, mouthZ + 0.002);
      headGroup.add(teeth);
      const lowerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.020, mouthY - 0.003, mouthZ - 0.004),
        new THREE.Vector3(0, mouthY - 0.0075, mouthZ + 0.005),
        new THREE.Vector3(0.020, mouthY - 0.003, mouthZ - 0.004),
      ]);
      headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(lowerCurve, 14, 0.0042, 8, false), lipMat));
    } else {
      // Sculpted realistic human lips (cupid's bow upper lip, recessed shadow crease, fuller lower lip)
      const upperCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.021, mouthY + 0.0005, mouthZ - 0.004),
        new THREE.Vector3(-0.008, mouthY + 0.0048, mouthZ + 0.0045),
        new THREE.Vector3(0, mouthY + 0.0032, mouthZ + 0.0055),
        new THREE.Vector3(0.008, mouthY + 0.0048, mouthZ + 0.0045),
        new THREE.Vector3(0.021, mouthY + 0.0005, mouthZ - 0.004),
      ]);
      headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(upperCurve, 16, 0.0034, 8, false), lipMat));

      const seamCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.020, mouthY + 0.0002, mouthZ - 0.004),
        new THREE.Vector3(0, mouthY - 0.0004, mouthZ + 0.0052),
        new THREE.Vector3(0.020, mouthY + 0.0002, mouthZ - 0.004),
      ]);
      headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(seamCurve, 12, 0.0014, 6, false), creaseMat));

      const lowerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.017, mouthY - 0.0015, mouthZ - 0.003),
        new THREE.Vector3(0, mouthY - 0.0045, mouthZ + 0.0055),
        new THREE.Vector3(0.017, mouthY - 0.0015, mouthZ - 0.003),
      ]);
      headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(lowerCurve, 14, 0.0038, 8, false), lipMat));
    }
  }

  if (showEars) {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), skinMat);
      ear.scale.set(0.48, 1.15, 0.82);
      ear.position.set(side * 0.102, 0.118, -0.004);
      headGroup.add(ear);
    }
  }
}

/**
 * Calçados anatômicos personalizados por personagem (zero BoxGeometry).
 */
export function buildCharacterFootwear(endGroup, skinKey, sp, pal, matLeg) {
  const darkLeather = makeMat(0x18181b, { roughness: 0.62, metalness: 0.18 });
  const soleMat = makeMat(0x09090b, { roughness: 0.85, metalness: 0.05 });

  if (skinKey === 'hulk') {
    const footMat = makeMat(sp.torso, { roughness: 0.65 });
    const foot = new THREE.Mesh(roundedBlock(sp.lrB * 2.3, 0.074, 0.255, 0.032, 0.012), footMat);
    foot.position.set(0, -0.036, 0.068);
    foot.castShadow = true;
    endGroup.add(foot);
    for (let t = -2; t <= 2; t++) {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.016 - Math.abs(t) * 0.002, 10, 8), footMat);
      toe.scale.set(0.95, 0.85, 1.25);
      toe.position.set(t * 0.030, -0.052, 0.186);
      endGroup.add(toe);
    }
    return;
  }

  if (skinKey === 'dino') {
    const clawMat = makeMat(0xfef3c7, { roughness: 0.30, metalness: 0.16 });
    const foot = new THREE.Mesh(roundedBlock(sp.lrB * 2.25, 0.072, 0.22, 0.028, 0.010), matLeg);
    foot.position.set(0, -0.036, 0.058);
    foot.castShadow = true;
    endGroup.add(foot);
    for (const tx of [-0.038, 0, 0.038]) {
      const toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.036, 8, 12), matLeg);
      toe.rotation.x = Math.PI / 2;
      toe.position.set(tx, -0.048, 0.165);
      endGroup.add(toe);
      const claw = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 0.011, 0.034, 8), clawMat);
      claw.rotation.x = Math.PI / 2 + 0.18;
      claw.position.set(tx, -0.054, 0.198);
      endGroup.add(claw);
    }
    return;
  }

  let upperMat = darkLeather;
  let cuffMat = darkLeather;
  let trimSole = soleMat;

  const isTacticalSkin =
    skinKey === 'soldier' ||
    skinKey === 'ct_default_patrol' ||
    skinKey === 'tr_default_raider' ||
    skinKey === 'ct_urban_tactical' ||
    skinKey === 'tr_desert_shadow' ||
    skinKey === 'ct_cobalt_breacher' ||
    skinKey === 'tr_rust_enforcer';

  if (isTacticalSkin) {
    upperMat = makeMat(pal?.vest || sp.vest || 0x1e293b, { roughness: 0.65 });
    cuffMat = makeMat(pal?.helmet || sp.helmet || 0x334155, { roughness: 0.58 });
    if (skinKey === 'tr_desert_shadow' || skinKey === 'tr_default_raider') {
      upperMat = makeMat(skinKey === 'tr_desert_shadow' ? 0x785c3a : 0x4a372d, { roughness: 0.72 });
      cuffMat = makeMat(0x292524, { roughness: 0.66 });
    } else if (skinKey === 'ct_cobalt_breacher') {
      upperMat = makeMat(0x0f172a, { roughness: 0.45, metalness: 0.35 });
      cuffMat = makeMat(0x1d4ed8, { roughness: 0.38, metalness: 0.42 });
    } else if (skinKey === 'tr_rust_enforcer') {
      upperMat = makeMat(0x1c1917, { roughness: 0.52, metalness: 0.28 });
      cuffMat = makeMat(0x7f1d1d, { roughness: 0.48, metalness: 0.25 });
    }
  } else if (skinKey === 'superman' || skinKey === 'spider_man') {
    upperMat = makeMat(0xb91c1c, { roughness: 0.45 });
    cuffMat = upperMat;
  } else if (skinKey === 'flash') {
    upperMat = makeMat(0xdc2626, { roughness: 0.38 });
    cuffMat = makeMat(0xfacc15, { roughness: 0.30, metalness: 0.5 });
  } else if (skinKey === 'iron_man') {
    upperMat = makeMat(0x991b1b, { metalness: 0.88, roughness: 0.22 });
    cuffMat = makeMat(0xf5b719, { metalness: 0.90, roughness: 0.20 });
  } else if (skinKey === 'super_mario' || skinKey === 'lenhador' || skinKey === 'pedreiro') {
    upperMat = makeMat(0x5c3317, { roughness: 0.68 });
    cuffMat = makeMat(0x7c4520, { roughness: 0.68 });
  } else if (skinKey === 'chaves') {
    upperMat = makeMat(0x3f2e21, { roughness: 0.72 });
    cuffMat = makeMat(0xf1f5f9, { roughness: 0.70 });
    trimSole = makeMat(0xe2e8f0, { roughness: 0.65 });
  } else if (skinKey === 'it_clown') {
    upperMat = makeMat(0x7f1d1d, { roughness: 0.52 });
    cuffMat = makeMat(0xdc2626, { roughness: 0.52 });
  } else if (skinKey === 'valkyrie_prime') {
    upperMat = makeMat(0xe2e8f0, { metalness: 0.55, roughness: 0.28 });
    cuffMat = makeMat(0x38bdf8, { metalness: 0.60, roughness: 0.25, emissive: 0x0ea5e9, emissiveIntensity: 0.25 });
  } else if (skinKey === 'oni_samurai') {
    upperMat = makeMat(0x7f1d1d, { metalness: 0.45, roughness: 0.34 });
    cuffMat = makeMat(0xfbbf24, { metalness: 0.80, roughness: 0.22 });
  } else if (skinKey === 'phantom_specter') {
    upperMat = makeMat(0x09090b, { metalness: 0.38, roughness: 0.40 });
    cuffMat = makeMat(0xd97706, { metalness: 0.85, roughness: 0.20 });
  }

  const bootBody = new THREE.Mesh(
    roundedBlock(sp.lrB * 2.15, 0.068, 0.23, 0.024, 0.010),
    upperMat
  );
  bootBody.position.set(0, -0.026, 0.056);
  bootBody.castShadow = true;
  endGroup.add(bootBody);

  const cuff = new THREE.Mesh(
    lathe([[sp.lrB * 1.06, -0.01], [sp.lrB * 1.12, 0.06], [sp.lrB * 1.04, 0.11]], 16),
    cuffMat
  );
  cuff.position.set(0, -0.01, 0);
  endGroup.add(cuff);

  const sole = new THREE.Mesh(
    roundedBlock(sp.lrB * 2.25, 0.024, 0.245, 0.016, 0.005),
    trimSole
  );
  sole.position.set(0, -0.062, 0.058);
  endGroup.add(sole);

  const toeCap = new THREE.Mesh(new THREE.SphereGeometry(sp.lrB * 1.02, 12, 10), upperMat);
  toeCap.scale.set(1.0, 0.65, 1.15);
  toeCap.position.set(0, -0.036, 0.155);
  endGroup.add(toeCap);
}

function addTacticalPads(leftArm, rightArm, leftLeg, rightLeg, padMat) {
  for (const arm of [leftArm, rightArm]) {
    if (!arm?.joint) continue;
    const elbowPad = new THREE.Mesh(roundedBlock(0.072, 0.068, 0.038, 0.022, 0.008), padMat);
    elbowPad.position.set(0, 0, -0.048);
    arm.joint.add(elbowPad);
  }
  for (const leg of [leftLeg, rightLeg]) {
    if (!leg?.joint) continue;
    const kneePad = new THREE.Mesh(roundedBlock(0.098, 0.094, 0.044, 0.026, 0.010), padMat);
    kneePad.position.set(0, 0, 0.068);
    leg.joint.add(kneePad);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.009, 8, 18), padMat);
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, 0, 0);
    leg.joint.add(strap);
  }
}

/**
 * Aplica todas as peças 3D exclusivas, acessórios, roupas em camadas e rostos
 * rigorosamente fora da superfície do tronco (`0.200*sp.sx`, `0.200*sp.sz`) e cabeça (`0.105`).
 */
export function applyCharacterOutfitDetails({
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
  isTR = false,
}) {
  let tailChain = null;

  // Referências exatas da superfície externa do tronco (latheProfile r=0.200 no peito, r=0.172 meio, r=0.152 cintura)
  const chestZ = 0.200 * sp.sz;
  const midZ = 0.172 * sp.sz;
  const waistZ = 0.152 * sp.sz;
  const beltW = 0.342 * sp.sx;
  const beltD = 0.342 * sp.sz;

  switch (skinKey) {
    case 'soldier':
    case 'ct_default_patrol':
    case 'tr_default_raider':
    case 'ct_urban_tactical':
    case 'tr_desert_shadow':
    case 'ct_cobalt_breacher':
    case 'tr_rust_enforcer': {
      const helmetMat = makeMat(pal?.helmet || sp.helmet || 0x2d3a45, { roughness: 0.42, metalness: 0.28 });
      const vestPalette = pal || {
        vest: `#${new THREE.Color(sp.vest || 0x1e293b).getHexString()}`,
        helmet: `#${new THREE.Color(sp.helmet || 0x334155).getHexString()}`,
        visor: `#${new THREE.Color(sp.visor || 0x38bdf8).getHexString()}`,
      };
      const vestTex = createVestTexture(vestPalette);
      const vestMat = makeMat(0xffffff, { map: vestTex, roughness: 0.56, metalness: 0.16 });
      const gearMat = makeMat(pal?.vest || sp.vest || 0x1e293b, { roughness: 0.62, metalness: 0.20 });
      const strapMat = makeMat(0x0f172a, { roughness: 0.72, metalness: 0.15 });
      const metalMat = makeMat(0x94a3b8, { roughness: 0.26, metalness: 0.82 });
      const visorGlassMat = makeMat(pal?.visor || sp.visor || 0x38bdf8, {
        metalness: 0.65,
        roughness: 0.10,
        emissive: pal?.visor || sp.visor || 0x0ea5e9,
        emissiveIntensity: 0.28,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      });

      const isMaskHidden =
        skinKey === 'tr_default_raider' ||
        skinKey === 'tr_desert_shadow' ||
        skinKey === 'tr_rust_enforcer';

      buildFaceSculpt(headGroup, {
        skinColor: pal?.skin || sp.head || 0xd8a682,
        eyeColor: isTR ? 0x451a03 : 0x2563eb,
        expression: isMaskHidden ? 'hidden_lower' : 'stern',
        showNose: !isMaskHidden,
        showMouth: !isMaskHidden,
        showBrows: true,
        showEars: false,
      });

      // Helper for sculpted tactical torso rig + utility belt (shared ergonomics, distinct loadout per operator)
      const addContouredVestBase = (compact = false) => {
        const vestH = compact ? 0.26 : 0.30;
        const vest = new THREE.Mesh(
          lathe(
            [
              [0.166, 0.145],
              [0.186, 0.145 + vestH * 0.42],
              [0.214, 0.145 + vestH * 0.85],
              [0.184, 0.145 + vestH],
            ],
            22,
            sp.sx,
            sp.sz
          ),
          vestMat
        );
        vest.castShadow = true;
        spine.add(vest);

        for (const zDir of [1, -1]) {
          const plate = new THREE.Mesh(
            roundedBlock(0.225 * sp.sx, compact ? 0.21 : 0.245, 0.032, 0.022, 0.008),
            gearMat
          );
          plate.position.set(0, 0.292, zDir * (chestZ + 0.015));
          spine.add(plate);
        }

        for (const sx of [-0.105, 0.105]) {
          const shStrap = new THREE.Mesh(roundedBlock(0.064, 0.048, 0.405 * sp.sz, 0.016, 0.006), strapMat);
          shStrap.position.set(sx * sp.sx, sp.ch - 0.022, 0.0);
          spine.add(shStrap);
        }

        const belt = new THREE.Mesh(
          lathe([[0.166, -0.028], [0.174, 0], [0.166, 0.028]], 22, sp.sx, sp.sz),
          strapMat
        );
        belt.position.set(0, 0.02, 0);
        pelvis.add(belt);
        const buckle = new THREE.Mesh(roundedBlock(0.056, 0.044, 0.022, 0.008, 0.003), metalMat);
        buckle.position.set(0, 0.02, waistZ + 0.024);
        pelvis.add(buckle);
      };

      // Sculpted thigh cargo pockets with flaps on outer legs for realism
      for (const side of [-1, 1]) {
        const legRef = side === 1 ? leftLeg : rightLeg;
        if (legRef?.root) {
          const thighPocket = new THREE.Mesh(roundedBlock(0.036, 0.125, 0.095, 0.012, 0.004), gearMat);
          thighPocket.position.set(side * 0.078, -0.20, 0.0);
          legRef.root.add(thighPocket);
          const pFlap = new THREE.Mesh(roundedBlock(0.038, 0.034, 0.098, 0.008, 0.003), strapMat);
          pFlap.position.set(side * 0.080, -0.152, 0.0);
          legRef.root.add(pFlap);
        }
      }

      if (skinKey === 'ct_default_patrol' || skinKey === 'soldier') {
        // PATROL OFFICER (CT): Navy FAST Helmet w/ Dual NVG + Boom Mic + Radio & Whip Antenna + Triple M4 Mag Rig
        const helmet = new THREE.Mesh(
          lathe([[0.118, 0.148], [0.124, 0.188], [0.102, 0.242], [0.01, 0.270]], 20, 0.98, 1.06),
          helmetMat
        );
        headGroup.add(helmet);
        const nvgShroud = new THREE.Mesh(roundedBlock(0.042, 0.040, 0.022, 0.006, 0.003), strapMat);
        nvgShroud.position.set(0, 0.206, 0.116);
        headGroup.add(nvgShroud);
        for (const nx of [-0.015, 0.015]) {
          const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.036, 12), gearMat);
          tube.rotation.x = Math.PI / 2 - 0.35;
          tube.position.set(nx, 0.232, 0.124);
          headGroup.add(tube);
        }
        for (const side of [-1, 1]) {
          const earCup = new THREE.Mesh(roundedBlock(0.028, 0.062, 0.054, 0.014, 0.006), gearMat);
          earCup.position.set(side * 0.106, 0.120, -0.004);
          headGroup.add(earCup);
        }
        const micBoom = new THREE.Mesh(new THREE.CapsuleGeometry(0.0035, 0.065, 6, 8), strapMat);
        micBoom.rotation.z = Math.PI / 2 - 0.35;
        micBoom.rotation.y = 0.55;
        micBoom.position.set(-0.070, 0.082, 0.074);
        headGroup.add(micBoom);

        const visor = new THREE.Mesh(roundedBlock(0.130, 0.028, 0.012, 0.008, 0.002), visorGlassMat);
        visor.position.set(0, 0.138, 0.114);
        headGroup.add(visor);

        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.022, 10, 20), gearMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.set(0, 0.012, 0);
        neck.add(collar);

        addContouredVestBase(false);
        for (const mx of [-0.076, 0, 0.076]) {
          const pouch = new THREE.Mesh(roundedBlock(0.058, 0.102, 0.042, 0.010, 0.004), gearMat);
          pouch.position.set(mx, 0.198, chestZ + 0.030);
          spine.add(pouch);
          const flap = new THREE.Mesh(roundedBlock(0.062, 0.030, 0.046, 0.008, 0.003), strapMat);
          flap.position.set(mx, 0.238, chestZ + 0.032);
          spine.add(flap);
        }
        const radio = new THREE.Mesh(roundedBlock(0.046, 0.078, 0.030, 0.008, 0.003), strapMat);
        radio.position.set(0.095, 0.352, chestZ + 0.028);
        spine.add(radio);
        const antenna = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.115, 6, 8), strapMat);
        antenna.position.set(0.108, 0.430, chestZ + 0.026);
        spine.add(antenna);
        const holster = new THREE.Mesh(roundedBlock(0.054, 0.140, 0.082, 0.016, 0.005), strapMat);
        holster.position.set(-0.088, -0.18, 0.01);
        rightLeg?.root?.add(holster);
      } else if (skinKey === 'ct_urban_tactical') {
        // URBAN TACTICAL (CT): Ballistic patrol cap + full dual-ear SWAT headset + smoky blue visor + chest flashbangs & chest sling
        const capCrown = new THREE.Mesh(
          lathe([[0.108, 0.156], [0.112, 0.198], [0.088, 0.234], [0.01, 0.252]], 20, 0.96, 1.05),
          helmetMat
        );
        headGroup.add(capCrown);
        const capBrim = new THREE.Mesh(roundedBlock(0.148, 0.014, 0.082, 0.020, 0.004), helmetMat);
        capBrim.position.set(0, 0.168, 0.118);
        capBrim.rotation.x = 0.18;
        headGroup.add(capBrim);
        const headsetBand = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.010, 8, 20, Math.PI), strapMat);
        headsetBand.position.set(0, 0.145, -0.006);
        headGroup.add(headsetBand);
        for (const side of [-1, 1]) {
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.026, 14), gearMat);
          cup.rotation.z = Math.PI / 2;
          cup.position.set(side * 0.108, 0.122, -0.006);
          headGroup.add(cup);
        }
        const goggles = new THREE.Mesh(roundedBlock(0.132, 0.032, 0.016, 0.010, 0.003), visorGlassMat);
        goggles.position.set(0, 0.138, 0.114);
        headGroup.add(goggles);

        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.018, 10, 20), strapMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.set(0, 0.012, 0);
        neck.add(collar);

        addContouredVestBase(false);
        // Glowing cyan squad patch + twin flashbang canisters on chest
        const badge = new THREE.Mesh(roundedBlock(0.068, 0.028, 0.012, 0.004, 0.002), makeMat(0x60a5fa, { emissive: 0x2563eb, emissiveIntensity: 0.45 }));
        badge.position.set(0, 0.352, chestZ + 0.032);
        spine.add(badge);
        for (const fx of [-0.088, 0.088]) {
          const flash = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.092, 12), metalMat);
          flash.position.set(fx, 0.22, chestZ + 0.034);
          spine.add(flash);
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.018, 12), strapMat);
          cap.position.set(fx, 0.268, chestZ + 0.034);
          spine.add(cap);
        }
      } else if (skinKey === 'ct_cobalt_breacher') {
        // COBALT BREACHER (CT): Heavy Riot Breacher Helmet + Polycarbonate Face Shield + Carbon Shoulder Pauldrons + Shotgun Shell Caddy
        const dome = new THREE.Mesh(
          lathe([[0.124, 0.140], [0.132, 0.188], [0.108, 0.246], [0.01, 0.276]], 22, 1.0, 1.08),
          helmetMat
        );
        headGroup.add(dome);
        const browPlate = new THREE.Mesh(roundedBlock(0.165, 0.036, 0.034, 0.010, 0.004), strapMat);
        browPlate.position.set(0, 0.190, 0.118);
        headGroup.add(browPlate);
        const riotShield = new THREE.Mesh(roundedBlock(0.158, 0.072, 0.014, 0.016, 0.003), visorGlassMat);
        riotShield.position.set(0, 0.132, 0.128);
        headGroup.add(riotShield);

        const armoredCollar = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.026, 10, 20), helmetMat);
        armoredCollar.rotation.x = Math.PI / 2;
        armoredCollar.position.set(0, 0.014, 0);
        neck.add(armoredCollar);

        addContouredVestBase(false);
        // Sculpted shoulder pauldrons on upper arms
        for (const side of [-1, 1]) {
          const armRef = side === 1 ? leftArm : rightArm;
          const pauldron = new THREE.Mesh(roundedBlock(0.095, 0.115, 0.125, 0.024, 0.008), helmetMat);
          pauldron.position.set(side * 0.042, -0.055, 0);
          pauldron.rotation.z = side * -0.18;
          armRef?.root?.add(pauldron);
        }
        // Cyan LED chest strip + 5 red shotgun shells in chest caddy
        const ledBar = new THREE.Mesh(roundedBlock(0.125, 0.014, 0.014, 0.004, 0.002), makeMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.9 }));
        ledBar.position.set(0, 0.360, chestZ + 0.034);
        spine.add(ledBar);
        const shellMat = makeMat(0xdc2626, { roughness: 0.35 });
        for (let i = -2; i <= 2; i++) {
          const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.052, 8), shellMat);
          shell.position.set(i * 0.024, 0.228, chestZ + 0.036);
          spine.add(shell);
        }
      } else if (skinKey === 'tr_default_raider') {
        // SANDSTONE RAIDER (TR): Lower desert balaclava + knotted headband w/ rear tails + angled AK chest rig + leather shoulder strap
        const balaclavaMat = makeMat(pal?.vest || 0x4e342e, { roughness: 0.78 });
        const lowerMask = new THREE.Mesh(
          lathe([[0.068, -0.008], [0.100, 0.058], [0.107, 0.112], [0.008, 0.118]], 20, 0.94, 1.06),
          balaclavaMat
        );
        headGroup.add(lowerMask);
        const noseRidge = new THREE.Mesh(roundedBlock(0.018, 0.028, 0.020, 0.008, 0.003), balaclavaMat);
        noseRidge.position.set(0, 0.112, 0.110);
        headGroup.add(noseRidge);
        const headband = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.018, 10, 22), helmetMat);
        headband.rotation.x = Math.PI / 2;
        headband.position.set(0, 0.175, 0.002);
        headGroup.add(headband);
        // Bandana tails fluttering behind head
        for (const tx of [-0.018, 0.018]) {
          const tail = new THREE.Mesh(roundedBlock(0.018, 0.088, 0.012, 0.005, 0.002), helmetMat);
          tail.position.set(tx, 0.132, -0.116);
          tail.rotation.x = 0.28;
          headGroup.add(tail);
        }

        const neckScarf = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.024, 10, 20), helmetMat);
        neckScarf.rotation.x = Math.PI / 2;
        neckScarf.position.set(0, 0.012, 0);
        neck.add(neckScarf);

        addContouredVestBase(true);
        // Angled AK magazine pouches + diagonal leather bandolier strap
        for (const mx of [-0.072, 0.0, 0.072]) {
          const akPouch = new THREE.Mesh(roundedBlock(0.048, 0.112, 0.042, 0.010, 0.004), gearMat);
          akPouch.position.set(mx, 0.205, chestZ + 0.032);
          akPouch.rotation.z = mx * 0.6;
          spine.add(akPouch);
        }
        const sling = new THREE.Mesh(roundedBlock(0.044, 0.36, 0.39 * sp.sz, 0.012, 0.004), strapMat);
        sling.position.set(0, 0.285, 0);
        sling.rotation.z = 0.56;
        spine.add(sling);
      } else if (skinKey === 'tr_desert_shadow') {
        // DESERT SHADOW (TR): Full draped keffiyeh hood + coyote shemagh wrap + forehead goggles + diagonal brass bullet bandolier
        const hoodMat = makeMat(pal?.helmet || 0xa16207, { roughness: 0.78 });
        const scarfMat = makeMat(0x292524, { roughness: 0.76 });
        const hood = new THREE.Mesh(
          lathe([[0.114, 0.145], [0.122, 0.195], [0.098, 0.244], [0.01, 0.268]], 20, 1.0, 1.06),
          hoodMat
        );
        headGroup.add(hood);
        const lowerWrap = new THREE.Mesh(
          lathe([[0.072, -0.008], [0.104, 0.062], [0.110, 0.114], [0.008, 0.120]], 20, 0.96, 1.06),
          scarfMat
        );
        headGroup.add(lowerWrap);
        // Desert goggles pushed up onto brow
        const browGoggles = new THREE.Mesh(roundedBlock(0.132, 0.030, 0.018, 0.010, 0.003), visorGlassMat);
        browGoggles.position.set(0, 0.178, 0.116);
        headGroup.add(browGoggles);

        // Layered Shemagh shawl draping down collar & upper chest
        const shemaghRing = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.032, 10, 22), hoodMat);
        shemaghRing.rotation.x = Math.PI / 2;
        shemaghRing.position.set(0, 0.008, 0);
        neck.add(shemaghRing);
        const shawlV = new THREE.Mesh(roundedBlock(0.195, 0.145, 0.048, 0.022, 0.008), hoodMat);
        shawlV.position.set(0, 0.382, chestZ + 0.014);
        shawlV.rotation.x = -0.18;
        spine.add(shawlV);

        addContouredVestBase(true);
        // Brass ammo bandolier bullets across chest
        const brassMat = makeMat(0xf59e0b, { metalness: 0.85, roughness: 0.22 });
        for (let b = -3; b <= 3; b++) {
          const bullet = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0075, 0.044, 8), brassMat);
          bullet.position.set(b * 0.028, 0.26 - b * 0.026, chestZ + 0.036);
          bullet.rotation.z = 0.68;
          spine.add(bullet);
        }
      } else if (skinKey === 'tr_rust_enforcer') {
        // RUST ENFORCER (TR): Welded jaw respirator mask w/ twin filters + glowing crimson half-visor + asymmetric left steel shoulder pauldron
        const maskMat = makeMat(0x1c1917, { roughness: 0.45, metalness: 0.52 });
        const crimsonPlate = makeMat(0x7f1d1d, { roughness: 0.42, metalness: 0.36 });
        const hairBeanie = new THREE.Mesh(
          lathe([[0.106, 0.162], [0.110, 0.205], [0.088, 0.242], [0.01, 0.262]], 20, 0.96, 1.05),
          crimsonPlate
        );
        headGroup.add(hairBeanie);
        const jawMask = new THREE.Mesh(
          lathe([[0.072, -0.008], [0.104, 0.058], [0.108, 0.112], [0.008, 0.118]], 18, 0.96, 1.08),
          maskMat
        );
        headGroup.add(jawMask);
        for (const side of [-1, 1]) {
          const filterCan = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.026, 12), crimsonPlate);
          filterCan.rotation.x = Math.PI / 2;
          filterCan.position.set(side * 0.044, 0.064, 0.116);
          headGroup.add(filterCan);
        }
        const halfVisor = new THREE.Mesh(roundedBlock(0.132, 0.028, 0.014, 0.008, 0.002), visorGlassMat);
        halfVisor.position.set(0, 0.138, 0.116);
        headGroup.add(halfVisor);

        addContouredVestBase(false);
        // Asymmetric heavy foundry pauldron on left arm + studded metal plate on chest
        const heavyPauldron = new THREE.Mesh(roundedBlock(0.105, 0.135, 0.135, 0.024, 0.008), crimsonPlate);
        heavyPauldron.position.set(0.048, -0.06, 0);
        heavyPauldron.rotation.z = -0.22;
        leftArm?.root?.add(heavyPauldron);
        const hazardBar = new THREE.Mesh(roundedBlock(0.16, 0.024, 0.016, 0.005, 0.002), makeMat(0xf97316, { roughness: 0.45 }));
        hazardBar.position.set(0, 0.345, chestZ + 0.036);
        spine.add(hazardBar);
      }

      addTacticalPads(leftArm, rightArm, leftLeg, rightLeg, strapMat);
      break;
    }

    case 'hulk': {
      buildFaceSculpt(headGroup, {
        skinColor: 0x2e7d32,
        eyeColor: 0x86efac,
        scleraColor: 0xf0fdf4,
        browColor: 0x142616,
        lipColor: 0x1b5e20,
        expression: 'angry',
        noseScale: 1.32,
        eyeScale: 1.10,
        eyeSep: 0.040,
      });

      const hairMat = makeMat(0x142616, { roughness: 0.78 });
      const hair = new THREE.Mesh(
        lathe([[0.114, 0.15], [0.120, 0.215], [0.02, 0.260]], 18),
        hairMat
      );
      headGroup.add(hair);

      for (const side of [-1, 1]) {
        const pec = new THREE.Mesh(roundedBlock(0.195, 0.148, 0.110, 0.042, 0.016), matTorso);
        pec.position.set(side * 0.112, 0.345, chestZ - 0.012);
        pec.rotation.y = side * -0.14;
        spine.add(pec);

        const trap = new THREE.Mesh(
          lathe([[0.072, 0], [0.132, 0.052], [0.02, 0.110]], 16, 1.34, 0.95),
          matTorso
        );
        trap.position.set(side * 0.152, sp.ch - 0.012, -0.01);
        spine.add(trap);
      }
      for (let row = 0; row < 3; row++) {
        for (const sx of [-0.052, 0.052]) {
          const ab = new THREE.Mesh(roundedBlock(0.074, 0.058, 0.054, 0.022, 0.008), matTorso);
          ab.position.set(sx, 0.215 - row * 0.058, midZ + 0.010);
          spine.add(ab);
        }
      }

      // Bermuda roxa rasgada envolvendo claramente a cintura (0.48 x 0.34 > waist 0.43 x 0.29)
      const shortsMat = makeMat(0x5b21b6, { roughness: 0.72 });
      const waistShorts = new THREE.Mesh(roundedBlock(0.485, 0.19, 0.342, 0.048, 0.016), shortsMat);
      waistShorts.position.set(0, 0.01, 0);
      pelvis.add(waistShorts);

      for (const leg of [leftLeg, rightLeg]) {
        if (!leg?.root) continue;
        const thighShorts = new THREE.Mesh(
          lathe([[0.128, -0.28], [0.136, -0.14], [0.130, 0.01]], 14),
          shortsMat
        );
        leg.root.add(thighShorts);
      }
      break;
    }

    case 'dino': {
      const bellyMat = makeMat(0xbef264, { roughness: 0.54 });
      const spineMat = makeMat(0x8bc34a, { roughness: 0.46 });
      const clawMat = makeMat(0xfef3c7, { roughness: 0.28, metalness: 0.18 });
      const pupilMat = makeMat(0x09090b, { roughness: 0.1 });

      const snout = new THREE.Mesh(
        lathe([[0.075, -0.16], [0.066, -0.05], [0.048, 0.05], [0.012, 0.092]], 16, 0.96, 1.16),
        matHead
      );
      snout.rotation.x = Math.PI / 2 - 0.12;
      snout.position.set(0, 0.104, 0.172);
      headGroup.add(snout);

      const jaw = new THREE.Mesh(roundedBlock(0.088, 0.044, 0.156, 0.016, 0.006), bellyMat);
      jaw.position.set(0, 0.054, 0.158);
      headGroup.add(jaw);

      for (const side of [-1, 1]) {
        const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 8, 8), makeMat(0x052e16));
        nostril.position.set(side * 0.022, 0.120, 0.230);
        headGroup.add(nostril);

        const ridge = new THREE.Mesh(roundedBlock(0.034, 0.015, 0.050, 0.006, 0.003), spineMat);
        ridge.position.set(side * 0.068, 0.178, 0.108);
        headGroup.add(ridge);

        const eyeOrb = new THREE.Mesh(
          new THREE.SphereGeometry(0.017, 12, 10),
          makeMat(0xf59e0b, { emissive: 0xd97706, emissiveIntensity: 0.50 })
        );
        eyeOrb.position.set(side * 0.074, 0.154, 0.108);
        headGroup.add(eyeOrb);

        const slit = new THREE.Mesh(roundedBlock(0.0055, 0.024, 0.011, 0.002, 0.001), pupilMat);
        slit.position.set(side * 0.086, 0.154, 0.115);
        slit.rotation.y = side * 0.45;
        headGroup.add(slit);

        for (let t = 0; t < 5; t++) {
          const tooth = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 0.007, 0.026, 6), clawMat);
          tooth.rotation.x = Math.PI;
          tooth.position.set(side * (0.044 - t * 0.004), 0.074, 0.125 + t * 0.027);
          headGroup.add(tooth);
        }
      }

      // Escamas segmentadas do peito/barriga salientes à frente do tronco (chestZ = 0.170)
      for (let s = 0; s < 5; s++) {
        const scute = new THREE.Mesh(
          roundedBlock(0.20 - Math.abs(s - 2) * 0.015, 0.062, 0.046, 0.018, 0.006),
          bellyMat
        );
        scute.position.set(0, 0.09 + s * 0.068, midZ + 0.018 + (s >= 2 ? 0.014 : 0));
        spine.add(scute);
      }

      tailChain = [];
      let prevTail = pelvis;
      const tailRadii = [0.102, 0.086, 0.068, 0.050, 0.034, 0.018];
      for (let ti = 0; ti < tailRadii.length; ti++) {
        const segGroup = new THREE.Group();
        segGroup.position.set(0, ti === 0 ? -0.02 : 0.008, ti === 0 ? -0.145 : -0.175);
        const rA = tailRadii[ti];
        const rB = tailRadii[Math.min(tailRadii.length - 1, ti + 1)] * 0.88;
        const segGeo = lathe([[rA, 0], [(rA + rB) * 0.52, -0.095], [rB, -0.19]], 14);
        segGeo.rotateX(Math.PI / 2);
        const segMesh = new THREE.Mesh(segGeo, matTorso);
        segMesh.castShadow = true;
        segGroup.add(segMesh);

        const ridge = new THREE.Mesh(roundedBlock(0.020, 0.060 - ti * 0.006, 0.046, 0.006, 0.003), spineMat);
        ridge.position.set(0, rA * 0.92, -0.09);
        ridge.rotation.x = -0.35;
        segGroup.add(ridge);

        prevTail.add(segGroup);
        tailChain.push(segGroup);
        prevTail = segGroup;
      }

      for (let i = 0; i < 4; i++) {
        const spike = new THREE.Mesh(roundedBlock(0.028, 0.088, 0.052, 0.007, 0.003), spineMat);
        spike.position.set(0, 0.12 + i * 0.09, -(chestZ + 0.010));
        spike.rotation.x = -0.38;
        spine.add(spike);
      }
      break;
    }

    case 'iron_man': {
      const goldMat = makeMat(0xf5b719, { metalness: 0.92, roughness: 0.18 });
      const cyanGlow = makeMat(0x80d8ff, { emissive: 0x00b0ff, emissiveIntensity: 1.9, roughness: 0.12 });
      const darkRed = makeMat(0x7f1d1d, { metalness: 0.86, roughness: 0.24 });

      const chestPlate = new THREE.Mesh(roundedBlock(0.35, 0.175, 0.064, 0.024, 0.009), matTorso);
      chestPlate.position.set(0, 0.325, chestZ - 0.004);
      spine.add(chestPlate);

      const reactor = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 12, 20), cyanGlow);
      reactor.position.set(0, 0.325, chestZ + 0.030);
      spine.add(reactor);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.014, 16), cyanGlow);
      core.rotation.x = Math.PI / 2;
      core.position.set(0, 0.325, chestZ + 0.028);
      spine.add(core);

      for (let row = 0; row < 3; row++) {
        const abPlate = new THREE.Mesh(
          roundedBlock(0.21 - row * 0.016, 0.046, 0.048, 0.014, 0.005),
          row % 2 === 0 ? goldMat : darkRed
        );
        abPlate.position.set(0, 0.205 - row * 0.052, midZ + 0.008);
        spine.add(abPlate);
      }

      const waistBand = new THREE.Mesh(roundedBlock(beltW, 0.052, beltD, 0.016, 0.005), goldMat);
      waistBand.position.set(0, 0.02, 0);
      pelvis.add(waistBand);

      for (const sx of [-1, 1]) {
        const pauldron = new THREE.Mesh(roundedBlock(0.132, 0.102, 0.145, 0.040, 0.014), goldMat);
        pauldron.position.set(sx * 0.235, 0.42, 0);
        spine.add(pauldron);
      }
      for (const arm of [leftArm, rightArm]) {
        if (!arm?.joint) continue;
        const gaunt = new THREE.Mesh(roundedBlock(0.112, 0.155, 0.112, 0.032, 0.008), goldMat);
        gaunt.position.set(0, -0.11, 0);
        arm.joint.add(gaunt);
      }
      for (const leg of [leftLeg, rightLeg]) {
        if (!leg?.root || !leg?.joint) continue;
        const thighPlate = new THREE.Mesh(roundedBlock(0.135, 0.22, 0.052, 0.020, 0.006), goldMat);
        thighPlate.position.set(0, -0.18, 0.072);
        leg.root.add(thighPlate);
        const shinPlate = new THREE.Mesh(roundedBlock(0.110, 0.20, 0.046, 0.018, 0.006), goldMat);
        shinPlate.position.set(0, -0.16, 0.058);
        leg.joint.add(shinPlate);
      }

      // Máscara dourada esculpida e saliente
      const goldMask = new THREE.Mesh(roundedBlock(0.142, 0.158, 0.054, 0.028, 0.010), goldMat);
      goldMask.position.set(0, 0.118, 0.098);
      headGroup.add(goldMask);

      const browPlate = new THREE.Mesh(roundedBlock(0.126, 0.024, 0.024, 0.008, 0.004), darkRed);
      browPlate.position.set(0, 0.168, 0.116);
      headGroup.add(browPlate);

      const noseBridge = new THREE.Mesh(roundedBlock(0.024, 0.044, 0.026, 0.008, 0.004), goldMat);
      noseBridge.position.set(0, 0.116, 0.122);
      headGroup.add(noseBridge);

      const mouthSlit = new THREE.Mesh(roundedBlock(0.058, 0.008, 0.018, 0.003, 0.001), makeMat(0x18181b));
      mouthSlit.position.set(0, 0.068, 0.122);
      headGroup.add(mouthSlit);

      for (const ex of [-0.036, 0.036]) {
        const slit = new THREE.Mesh(roundedBlock(0.036, 0.013, 0.018, 0.004, 0.002), cyanGlow);
        slit.position.set(ex, 0.138, 0.122);
        headGroup.add(slit);
      }
      break;
    }

    case 'batman': {
      const cowlMat = makeMat(0x14161b, { roughness: 0.44, metalness: 0.24 });
      const armorMat = makeMat(0x2d333f, { roughness: 0.42, metalness: 0.30 });
      const goldMat = makeMat(0xd4af37, { metalness: 0.78, roughness: 0.26 });

      const cowl = new THREE.Mesh(
        lathe([[0.114, 0.105], [0.118, 0.175], [0.096, 0.236], [0.01, 0.260]], 20, 0.96, 1.05),
        cowlMat
      );
      headGroup.add(cowl);

      buildFaceSculpt(headGroup, {
        skinColor: 0xd8a682,
        eyeStyle: 'none',
        showBrows: false,
        showEars: false,
        expression: 'stern',
        noseScale: 0.95,
        noseColor: 0x14161b,
      });

      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(roundedBlock(0.032, 0.124, 0.026, 0.008, 0.004), cowlMat);
        ear.position.set(side * 0.066, 0.270, 0.01);
        ear.rotation.z = side * -0.14;
        headGroup.add(ear);

        const whiteEye = new THREE.Mesh(
          roundedBlock(0.036, 0.014, 0.018, 0.005, 0.002),
          makeMat(0xf8fafc, { emissive: 0xe2e8f0, emissiveIntensity: 0.55 })
        );
        whiteEye.position.set(side * 0.036, 0.138, 0.115);
        whiteEye.rotation.z = side * -0.16;
        headGroup.add(whiteEye);
      }

      const cape = new THREE.Mesh(roundedBlock(0.52, 0.96, 0.026, 0.03, 0.01), makeMat(0x0b0d12, { roughness: 0.72 }));
      cape.position.set(0, -0.12, -(chestZ + 0.012));
      cape.rotation.x = 0.14;
      spine.add(cape);

      const chestArmor = new THREE.Mesh(roundedBlock(0.36, 0.24, 0.050, 0.024, 0.008), armorMat);
      chestArmor.position.set(0, 0.295, chestZ - 0.012);
      spine.add(chestArmor);

      const batBody = new THREE.Mesh(roundedBlock(0.036, 0.060, 0.026, 0.012, 0.004), cowlMat);
      batBody.position.set(0, 0.315, chestZ + 0.016);
      spine.add(batBody);
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(roundedBlock(0.094, 0.040, 0.022, 0.010, 0.004), cowlMat);
        wing.position.set(side * 0.060, 0.320, chestZ + 0.014);
        wing.rotation.z = side * 0.18;
        spine.add(wing);
      }

      const belt = new THREE.Mesh(roundedBlock(beltW, 0.056, beltD, 0.016, 0.006), goldMat);
      belt.position.set(0, 0.02, 0);
      pelvis.add(belt);
      const buckle = new THREE.Mesh(roundedBlock(0.072, 0.052, 0.028, 0.010, 0.004), goldMat);
      buckle.position.set(0, 0.02, waistZ + 0.022);
      pelvis.add(buckle);
      for (const px of [-0.11, -0.065, 0.065, 0.11]) {
        const capsule = new THREE.Mesh(roundedBlock(0.032, 0.048, 0.026, 0.008, 0.003), goldMat);
        capsule.position.set(px, 0.02, waistZ + 0.018);
        pelvis.add(capsule);
      }

      for (const [arm, dir] of [[leftArm, 1], [rightArm, -1]]) {
        if (!arm?.joint) continue;
        for (let f = 0; f < 3; f++) {
          const fin = new THREE.Mesh(roundedBlock(0.038, 0.028, 0.014, 0.004, 0.002), cowlMat);
          fin.position.set(dir * 0.060, -0.075 - f * 0.042, 0);
          fin.rotation.z = dir * -0.25;
          arm.joint.add(fin);
        }
      }
      break;
    }

    case 'superman': {
      buildFaceSculpt(headGroup, {
        skinColor: 0xeab996,
        eyeColor: 0x2563eb,
        browColor: 0x18181b,
        lipColor: 0xa65f52,
        expression: 'smile',
      });

      const hairMat = makeMat(0x18181b, { roughness: 0.58 });
      const hair = new THREE.Mesh(lathe([[0.108, 0.14], [0.112, 0.21], [0.015, 0.254]], 18), hairMat);
      headGroup.add(hair);

      const curlCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.018, 0.186, 0.104),
        new THREE.Vector3(0.004, 0.165, 0.118),
        new THREE.Vector3(-0.012, 0.158, 0.116),
      ]);
      headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curlCurve, 10, 0.0075, 8, false), hairMat));

      const cape = new THREE.Mesh(roundedBlock(0.48, 0.94, 0.024, 0.03, 0.01), makeMat(0xb91c1c, { roughness: 0.52 }));
      cape.position.set(0, -0.10, -(chestZ + 0.010));
      cape.rotation.x = 0.12;
      spine.add(cape);

      const goldMat = makeMat(0xfacc15, { metalness: 0.5, roughness: 0.28 });
      const redMat = makeMat(0xb91c1c, { roughness: 0.50 });
      const shield = new THREE.Mesh(roundedBlock(0.094, 0.094, 0.028, 0.012, 0.005), goldMat);
      shield.position.set(0, 0.315, chestZ + 0.008);
      shield.rotation.z = Math.PI / 4;
      spine.add(shield);
      const sBar = new THREE.Mesh(roundedBlock(0.058, 0.024, 0.032, 0.006, 0.002), redMat);
      sBar.position.set(0, 0.315, chestZ + 0.014);
      sBar.rotation.z = -0.32;
      spine.add(sBar);

      const trunks = new THREE.Mesh(roundedBlock(beltW + 0.004, 0.155, beltD + 0.004, 0.038, 0.014), redMat);
      trunks.position.set(0, -0.005, 0);
      pelvis.add(trunks);
      const belt = new THREE.Mesh(roundedBlock(beltW + 0.012, 0.046, beltD + 0.012, 0.014, 0.005), goldMat);
      belt.position.set(0, 0.055, 0);
      pelvis.add(belt);
      break;
    }

    case 'flash': {
      const goldMat = makeMat(0xfacc15, { metalness: 0.65, roughness: 0.24, emissive: 0xf59e0b, emissiveIntensity: 0.28 });
      const cowlMat = makeMat(0xb91c1c, { roughness: 0.42 });

      const cowl = new THREE.Mesh(
        lathe([[0.112, 0.110], [0.115, 0.180], [0.096, 0.236], [0.01, 0.260]], 20, 0.96, 1.05),
        cowlMat
      );
      headGroup.add(cowl);

      buildFaceSculpt(headGroup, {
        skinColor: 0xe2b28e,
        eyeColor: 0x38bdf8,
        showBrows: true,
        browColor: 0x991b1b,
        showEars: false,
        noseColor: 0xb91c1c,
        expression: 'stern',
      });

      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(roundedBlock(0.072, 0.032, 0.016, 0.008, 0.004), goldMat);
        wing.position.set(side * 0.120, 0.135, 0.008);
        wing.rotation.z = side * 0.32;
        headGroup.add(wing);
      }

      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.022, 20), makeMat(0xf8fafc, { roughness: 0.22 }));
      disc.rotation.x = Math.PI / 2;
      disc.position.set(0, 0.315, chestZ + 0.008);
      spine.add(disc);
      const bolt = new THREE.Mesh(roundedBlock(0.026, 0.074, 0.026, 0.005, 0.002), goldMat);
      bolt.position.set(0, 0.315, chestZ + 0.014);
      bolt.rotation.z = -0.35;
      spine.add(bolt);

      const belt = new THREE.Mesh(roundedBlock(beltW, 0.052, beltD, 0.014, 0.005), goldMat);
      belt.position.set(0, 0.02, 0);
      pelvis.add(belt);
      break;
    }

    case 'deadpool': {
      const darkMat = makeMat(0x18181b, { roughness: 0.55 });
      const whiteMat = makeMat(0xf8fafc, { roughness: 0.20, emissive: 0xffffff, emissiveIntensity: 0.28 });

      for (const side of [-1, 1]) {
        const patch = new THREE.Mesh(roundedBlock(0.058, 0.044, 0.018, 0.016, 0.004), darkMat);
        patch.position.set(side * 0.038, 0.138, 0.104);
        patch.rotation.y = side * 0.22;
        patch.rotation.z = side * -0.24;
        headGroup.add(patch);

        const eye = new THREE.Mesh(roundedBlock(0.038, 0.018, 0.016, 0.007, 0.003), whiteMat);
        eye.position.set(side * 0.038, 0.138, 0.111);
        eye.rotation.y = side * 0.22;
        eye.rotation.z = side * -0.24;
        headGroup.add(eye);

        // Tactical chest harness X straps
        const harness = new THREE.Mesh(roundedBlock(0.040, 0.34, 0.022, 0.008, 0.003), darkMat);
        harness.position.set(0, 0.27, chestZ + 0.006);
        harness.rotation.z = side * 0.56;
        spine.add(harness);

        // Two crossed katanas behind back
        const sheath = new THREE.Mesh(lathe([[0.012, -0.36], [0.014, 0.28]], 12), darkMat);
        sheath.position.set(side * 0.068, 0.25, -(chestZ + 0.018));
        sheath.rotation.z = side * 0.48;
        spine.add(sheath);

        const hilt = new THREE.Mesh(lathe([[0.014, 0.28], [0.013, 0.42]], 12), makeMat(0x78350f));
        hilt.position.set(side * 0.068, 0.25, -(chestZ + 0.018));
        hilt.rotation.z = side * 0.48;
        spine.add(hilt);
      }

      const belt = new THREE.Mesh(roundedBlock(beltW, 0.058, beltD, 0.016, 0.005), darkMat);
      belt.position.set(0, 0.02, 0);
      pelvis.add(belt);
      const dpBuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.026, 16), makeMat(0xb91c1c, { metalness: 0.35 }));
      dpBuckle.rotation.x = Math.PI / 2;
      dpBuckle.position.set(0, 0.02, waistZ + 0.020);
      pelvis.add(dpBuckle);

      for (const [leg, dir] of [[leftLeg, 1], [rightLeg, -1]]) {
        if (!leg?.root) continue;
        const hol = new THREE.Mesh(roundedBlock(0.052, 0.138, 0.078, 0.014, 0.005), darkMat);
        hol.position.set(dir * 0.086, -0.17, 0.005);
        leg.root.add(hol);
      }
      break;
    }

    case 'spider_man':
    case 'black_spider_man': {
      const isSym = skinKey === 'black_spider_man';
      const frameMat = makeMat(isSym ? 0x18181b : 0x09090b, { roughness: 0.30 });
      const lensMat = makeMat(0xffffff, { emissive: 0xf8fafc, emissiveIntensity: isSym ? 0.62 : 0.25, roughness: 0.14 });
      const spMat = makeMat(isSym ? 0xf8fafc : 0x09090b, { roughness: 0.32 });

      for (const side of [-1, 1]) {
        const frame = new THREE.Mesh(roundedBlock(0.058, 0.036, 0.018, 0.012, 0.004), frameMat);
        frame.position.set(side * 0.038, 0.138, 0.104);
        frame.rotation.y = side * 0.22;
        frame.rotation.z = side * -0.22;
        headGroup.add(frame);

        const eye = new THREE.Mesh(roundedBlock(0.044, 0.024, 0.016, 0.009, 0.003), lensMat);
        eye.position.set(side * 0.038, 0.138, 0.111);
        eye.rotation.y = side * 0.22;
        eye.rotation.z = side * -0.22;
        headGroup.add(eye);
      }

      const spBody = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), spMat);
      spBody.scale.set(0.88, 1.50, 0.55);
      spBody.position.set(0, 0.315, chestZ + 0.010);
      spine.add(spBody);
      for (const side of [-1, 1]) {
        for (let l = 0; l < 4; l++) {
          const legSeg = new THREE.Mesh(roundedBlock(0.050, 0.009, 0.012, 0.003, 0.001), spMat);
          legSeg.position.set(side * 0.038, 0.338 - l * 0.016, chestZ + 0.004);
          legSeg.rotation.y = side * 0.16;
          legSeg.rotation.z = side * (0.45 - l * 0.32);
          spine.add(legSeg);
        }
      }
      break;
    }

    case 'joker': {
      buildFaceSculpt(headGroup, {
        skinColor: 0xf8fafc,
        eyeColor: 0x16a34a,
        browColor: 0x15803d,
        lipColor: 0xdc2626,
        expression: 'sinister',
        noseScale: 1.05,
      });

      const hair = new THREE.Mesh(
        lathe([[0.128, 0.125], [0.148, 0.195], [0.08, 0.26], [0.01, 0.288]], 18, 1.14, 1.05),
        makeMat(0x2e7d32, { roughness: 0.58 })
      );
      headGroup.add(hair);

      const purpleMat = makeMat(0x5f2094, { roughness: 0.52 });
      // Abas abertas do casaco roxo nas laterais e cauda traseira (deixando o colete verde frontal 100% visível)
      const backCoat = new THREE.Mesh(
        roundedBlock(0.42 * sp.sx, 0.58, 0.14, 0.036, 0.012),
        purpleMat
      );
      backCoat.position.set(0, 0.06, -0.09);
      spine.add(backCoat);
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(roundedBlock(0.105, 0.62, 0.28 * sp.sz, 0.028, 0.010), purpleMat);
        wing.position.set(side * 0.165, 0.04, 0.005);
        spine.add(wing);

        const lapel = new THREE.Mesh(roundedBlock(0.048, 0.18, 0.028, 0.008, 0.003), makeMat(0x4c1d95));
        lapel.position.set(side * 0.072, 0.335, chestZ + 0.010);
        lapel.rotation.z = side * -0.20;
        spine.add(lapel);
      }

      const gVest = new THREE.Mesh(
        roundedBlock(0.22, 0.27, 0.042, 0.020, 0.008),
        makeMat(0x15803d, { roughness: 0.56 })
      );
      gVest.position.set(0, 0.275, chestZ - 0.004);
      spine.add(gVest);

      const btnMat = makeMat(0xfacc15, { metalness: 0.72, roughness: 0.25 });
      for (const by of [0.33, 0.26, 0.19]) {
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), btnMat);
        btn.position.set(0, by, chestZ + 0.018);
        spine.add(btn);
      }

      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), makeMat(0xfacc15, { roughness: 0.38 }));
      flower.position.set(0.078, 0.36, chestZ + 0.022);
      spine.add(flower);
      break;
    }

    case 'deathstroke': {
      const orangeMat = makeMat(0xea580c, { metalness: 0.44, roughness: 0.32 });
      const darkMat = makeMat(0x0f172a, { roughness: 0.38, metalness: 0.42 });

      // Armadura externa completa acima do tronco
      const armorShell = new THREE.Mesh(
        roundedBlock(0.450, 0.30, 0.332, 0.044, 0.014),
        darkMat
      );
      armorShell.position.set(0, 0.275, 0.006);
      spine.add(armorShell);

      const orangeChest = new THREE.Mesh(roundedBlock(0.22, 0.24, 0.044, 0.024, 0.008), orangeMat);
      orangeChest.position.set(0.08, 0.285, chestZ + 0.010);
      spine.add(orangeChest);

      const chestBand = new THREE.Mesh(roundedBlock(0.042, 0.36, 0.024, 0.008, 0.003), darkMat);
      chestBand.position.set(0, 0.275, chestZ + 0.022);
      chestBand.rotation.z = -0.58;
      spine.add(chestBand);

      const halfMask = new THREE.Mesh(roundedBlock(0.098, 0.168, 0.056, 0.020, 0.008), darkMat);
      halfMask.position.set(-0.046, 0.122, 0.098);
      headGroup.add(halfMask);

      const rightLens = new THREE.Mesh(
        roundedBlock(0.036, 0.016, 0.018, 0.005, 0.002),
        makeMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 1.4 })
      );
      rightLens.position.set(0.036, 0.138, 0.118);
      headGroup.add(rightLens);
      const maskNose = new THREE.Mesh(roundedBlock(0.024, 0.046, 0.026, 0.008, 0.004), orangeMat);
      maskNose.position.set(0, 0.115, 0.118);
      headGroup.add(maskNose);

      const belt = new THREE.Mesh(roundedBlock(beltW, 0.056, beltD, 0.014, 0.005), darkMat);
      belt.position.set(0, 0.02, 0);
      pelvis.add(belt);

      const katana = new THREE.Mesh(lathe([[0.012, -0.35], [0.015, 0], [0.012, 0.35]], 12), darkMat);
      katana.position.set(0.02, 0.24, -(chestZ + 0.022));
      katana.rotation.z = 0.45;
      spine.add(katana);
      addTacticalPads(leftArm, rightArm, leftLeg, rightLeg, darkMat);
      break;
    }

    case 'terminator': {
      const jacketMat = makeMat(0x111114, { roughness: 0.32, metalness: 0.26 });
      const teeMat = makeMat(0x27272a, { roughness: 0.72 });
      const chromeMat = makeMat(0xe2e8f0, { metalness: 0.96, roughness: 0.12 });
      const redGlow = makeMat(0xff1744, { emissive: 0xff0000, emissiveIntensity: 2.4 });

      // Jaqueta biker preta externa envolvendo todo o tronco
      const jacket = new THREE.Mesh(roundedBlock(0.454, 0.37, 0.332, 0.048, 0.015), jacketMat);
      jacket.position.set(0, 0.245, 0.004);
      jacket.castShadow = true;
      spine.add(jacket);

      const innerTee = new THREE.Mesh(roundedBlock(0.11, 0.16, 0.028, 0.012, 0.004), teeMat);
      innerTee.position.set(0, 0.365, chestZ + 0.008);
      spine.add(innerTee);

      for (const side of [-1, 1]) {
        const lapel = new THREE.Mesh(roundedBlock(0.062, 0.155, 0.028, 0.010, 0.004), jacketMat);
        lapel.position.set(side * 0.072, 0.355, chestZ + 0.018);
        lapel.rotation.z = side * -0.22;
        spine.add(lapel);
      }
      const zipper = new THREE.Mesh(roundedBlock(0.014, 0.29, 0.018, 0.004, 0.002), chromeMat);
      zipper.position.set(-0.024, 0.22, chestZ + 0.020);
      zipper.rotation.z = 0.08;
      spine.add(zipper);

      const belt = new THREE.Mesh(roundedBlock(beltW, 0.056, beltD, 0.016, 0.005), jacketMat);
      belt.position.set(0, 0.02, 0);
      pelvis.add(belt);
      const buckle = new THREE.Mesh(roundedBlock(0.062, 0.048, 0.028, 0.008, 0.003), chromeMat);
      buckle.position.set(0, 0.02, waistZ + 0.022);
      pelvis.add(buckle);

      buildFaceSculpt(headGroup, {
        skinColor: 0xe5b593,
        eyeColor: 0x3b2f2f,
        browColor: 0x18181b,
        expression: 'stern',
        rightEyeOverride: 'skip',
      });

      const hair = new THREE.Mesh(lathe([[0.108, 0.145], [0.112, 0.205], [0.015, 0.250]], 18), makeMat(0x18181b, { roughness: 0.55 }));
      headGroup.add(hair);

      // Metade direita cromada do endoesqueleto T-800 claramente visível fora do rosto
      const chromePlate = new THREE.Mesh(roundedBlock(0.078, 0.132, 0.042, 0.020, 0.008), chromeMat);
      chromePlate.position.set(0.044, 0.120, 0.098);
      chromePlate.rotation.y = 0.22;
      headGroup.add(chromePlate);

      const chromeJaw = new THREE.Mesh(roundedBlock(0.062, 0.044, 0.032, 0.010, 0.004), chromeMat);
      chromeJaw.position.set(0.034, 0.068, 0.104);
      chromeJaw.rotation.y = 0.18;
      headGroup.add(chromeJaw);

      const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 10), makeMat(0x09090b));
      eyeSocket.scale.set(1, 0.9, 0.6);
      eyeSocket.position.set(0.038, 0.136, 0.110);
      headGroup.add(eyeSocket);

      const redEye = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), redGlow);
      redEye.position.set(0.038, 0.136, 0.118);
      headGroup.add(redEye);
      break;
    }

    case 'jigsaw_billy': {
      buildFaceSculpt(headGroup, {
        skinColor: 0xf7f7f9,
        eyeColor: 0xdc2626,
        scleraColor: 0x09090b,
        browColor: 0x111115,
        lipColor: 0xb91c1c,
        expression: 'stern',
      });

      const hair = new THREE.Mesh(lathe([[0.108, 0.14], [0.114, 0.205], [0.015, 0.250]], 18), makeMat(0x111115, { roughness: 0.48 }));
      headGroup.add(hair);

      const jawLineMat = makeMat(0x18181b);
      for (const side of [-1, 1]) {
        const spiral = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.006, 8, 18), makeMat(0xdc2626, { roughness: 0.42 }));
        spiral.position.set(side * 0.056, 0.102, 0.104);
        spiral.rotation.y = side * 0.42;
        headGroup.add(spiral);

        const hinge = new THREE.Mesh(roundedBlock(0.007, 0.048, 0.016, 0.002, 0.001), jawLineMat);
        hinge.position.set(side * 0.026, 0.048, 0.104);
        headGroup.add(hinge);
      }

      const shirtV = new THREE.Mesh(roundedBlock(0.115, 0.23, 0.032, 0.014, 0.005), makeMat(0xf8fafc, { roughness: 0.5 }));
      shirtV.position.set(0, 0.32, chestZ - 0.004);
      spine.add(shirtV);
      for (const side of [-1, 1]) {
        const lapel = new THREE.Mesh(roundedBlock(0.042, 0.19, 0.026, 0.008, 0.003), makeMat(0x111115));
        lapel.position.set(side * 0.060, 0.33, chestZ + 0.002);
        lapel.rotation.z = side * -0.18;
        spine.add(lapel);
      }
      const bow = new THREE.Mesh(roundedBlock(0.096, 0.040, 0.028, 0.010, 0.004), makeMat(0xdc2626, { roughness: 0.40 }));
      bow.position.set(0, 0.398, chestZ + 0.012);
      spine.add(bow);
      break;
    }

    case 'money_heist': {
      buildFaceSculpt(headGroup, {
        skinColor: 0xf3f0ea,
        eyeColor: 0x1e293b,
        browColor: 0x111827,
        lipColor: 0x991b1b,
        expression: 'neutral',
        mustacheStyle: 'dali',
        showEars: false,
      });

      const redMat = makeMat(0xc92626, { roughness: 0.65 });
      const hood = new THREE.Mesh(lathe([[0.114, 0.02], [0.124, 0.135], [0.104, 0.22], [0.01, 0.254]], 18), redMat);
      hood.position.set(0, 0.01, -0.016);
      headGroup.add(hood);

      const hoodCollar = new THREE.Mesh(new THREE.TorusGeometry(0.094, 0.022, 10, 18), redMat);
      hoodCollar.rotation.x = Math.PI / 2;
      hoodCollar.position.set(0, 0.012, 0);
      neck.add(hoodCollar);

      const zipper = new THREE.Mesh(roundedBlock(0.016, 0.38, 0.022, 0.004, 0.002), makeMat(0x18181b, { roughness: 0.45 }));
      zipper.position.set(0, 0.24, chestZ + 0.008);
      spine.add(zipper);
      for (const px of [-0.075, 0.075]) {
        const pocket = new THREE.Mesh(roundedBlock(0.068, 0.078, 0.020, 0.008, 0.003), makeMat(0x991b1b, { roughness: 0.6 }));
        pocket.position.set(px, 0.31, chestZ + 0.006);
        spine.add(pocket);
      }
      const belt = new THREE.Mesh(roundedBlock(beltW, 0.052, beltD, 0.014, 0.005), makeMat(0x7f1d1d));
      belt.position.set(0, 0.02, 0);
      pelvis.add(belt);
      break;
    }

    case 'super_mario': {
      buildFaceSculpt(headGroup, {
        skinColor: 0xf0be99,
        eyeColor: 0x2563eb,
        browColor: 0x292524,
        lipColor: 0xb9685b,
        expression: 'smile',
        noseScale: 1.54,
        eyeScale: 1.15,
        mustacheStyle: 'mario',
        mustacheColor: 0x292524,
      });

      const capMat = makeMat(0xd32f2f, { roughness: 0.44 });
      const cap = new THREE.Mesh(lathe([[0.120, 0.145], [0.126, 0.205], [0.098, 0.250], [0.01, 0.270]], 18), capMat);
      headGroup.add(cap);

      const brim = new THREE.Mesh(roundedBlock(0.148, 0.018, 0.098, 0.014, 0.004), capMat);
      brim.position.set(0, 0.156, 0.130);
      headGroup.add(brim);

      const badgeMat = makeMat(0xffffff, { map: createMarioBadgeTexture(), roughness: 0.28 });
      const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.014, 16), badgeMat);
      badge.rotation.x = Math.PI / 2;
      badge.position.set(0, 0.198, 0.118);
      headGroup.add(badge);

      // Camisa vermelha na parte superior + Macacão azul com peitilho, alças e botões dourados visíveis
      const shirtShoulder = new THREE.Mesh(
        roundedBlock(0.454, 0.14, 0.336, 0.045, 0.015),
        makeMat(0xd32f2f, { roughness: 0.55 })
      );
      shirtShoulder.position.set(0, 0.365, -0.002);
      spine.add(shirtShoulder);

      const denimMat = makeMat(0x1e56c7, { roughness: 0.62 });
      const bib = new THREE.Mesh(roundedBlock(0.27, 0.23, 0.044, 0.020, 0.006), denimMat);
      bib.position.set(0, 0.22, chestZ - 0.002);
      spine.add(bib);

      const goldBtnMat = makeMat(0xfacc15, { metalness: 0.72, roughness: 0.22 });
      for (const bx of [-0.090, 0.090]) {
        const strap = new THREE.Mesh(roundedBlock(0.048, 0.18, 0.342, 0.012, 0.004), denimMat);
        strap.position.set(bx, 0.37, 0.004);
        spine.add(strap);

        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.018, 16), goldBtnMat);
        btn.rotation.x = Math.PI / 2;
        btn.position.set(bx, 0.312, chestZ + 0.022);
        spine.add(btn);
      }
      break;
    }

    case 'chaves': {
      buildFaceSculpt(headGroup, {
        skinColor: 0xe8b896,
        eyeColor: 0x451a03,
        browColor: 0x451a03,
        lipColor: 0xa65f52,
        expression: 'smile',
        noseScale: 0.96,
      });

      const capMat = makeMat(0xffffff, { map: createChavesCapTexture(), roughness: 0.68 });
      const beanie = new THREE.Mesh(lathe([[0.120, 0.140], [0.124, 0.205], [0.094, 0.250], [0.01, 0.274]], 18), capMat);
      headGroup.add(beanie);
      const brim = new THREE.Mesh(roundedBlock(0.136, 0.016, 0.076, 0.010, 0.003), capMat);
      brim.position.set(0, 0.152, 0.122);
      headGroup.add(brim);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), capMat);
      pom.position.set(0, 0.278, 0);
      headGroup.add(pom);

      const freckMat = makeMat(0x9a3412);
      for (const side of [-1, 1]) {
        const flap = new THREE.Mesh(roundedBlock(0.034, 0.078, 0.032, 0.010, 0.004), capMat);
        flap.position.set(side * 0.106, 0.102, 0.008);
        headGroup.add(flap);

        for (const [dx, dy] of [[0.044, 0.102], [0.054, 0.096], [0.048, 0.090]]) {
          const fr = new THREE.Mesh(new THREE.SphereGeometry(0.0036, 6, 6), freckMat);
          fr.position.set(side * dx, dy, 0.105);
          headGroup.add(fr);
        }

        const strap = new THREE.Mesh(roundedBlock(0.032, 0.32, 0.026, 0.006, 0.003), makeMat(0xea580c, { roughness: 0.58 }));
        strap.position.set(side * 0.078, 0.25, chestZ + 0.006);
        spine.add(strap);
      }

      const shortsWaist = new THREE.Mesh(roundedBlock(beltW, 0.12, beltD, 0.024, 0.008), makeMat(0x6e4b3b, { roughness: 0.72 }));
      shortsWaist.position.set(0, -0.01, 0);
      pelvis.add(shortsWaist);

      const skinCalfMat = makeMat(0xe8b896, { roughness: 0.68 });
      for (const leg of [leftLeg, rightLeg]) {
        if (!leg?.joint) continue;
        const calfSkin = new THREE.Mesh(lathe([[0.056, -0.34], [0.068, -0.18], [0.072, -0.08]], 14), skinCalfMat);
        leg.joint.add(calfSkin);
      }
      break;
    }

    case 'it_clown': {
      buildFaceSculpt(headGroup, {
        skinColor: 0xf5f5f7,
        eyeColor: 0xf59e0b,
        scleraColor: 0xfef9c3,
        browColor: 0xdc2626,
        lipColor: 0xb91c1c,
        expression: 'sinister',
        noseColor: 0xdc2626,
        noseScale: 1.32,
      });

      const redMat = makeMat(0xdc2626, { roughness: 0.42 });
      const hairMat = makeMat(0xe65100, { roughness: 0.78 });

      for (const side of [-1, 1]) {
        const line = new THREE.Mesh(roundedBlock(0.011, 0.098, 0.016, 0.004, 0.002), redMat);
        line.position.set(side * 0.036, 0.128, 0.105);
        line.rotation.y = side * 0.22;
        headGroup.add(line);

        const puff = new THREE.Mesh(roundedBlock(0.108, 0.148, 0.138, 0.044, 0.016), hairMat);
        puff.position.set(side * 0.120, 0.145, -0.01);
        headGroup.add(puff);
      }

      const ruff = new THREE.Mesh(new THREE.TorusGeometry(0.110, 0.034, 12, 22), makeMat(0xf5f5f7, { roughness: 0.5 }));
      ruff.rotation.x = Math.PI / 2;
      ruff.position.set(0, 0.020, 0);
      neck.add(ruff);

      const sash = new THREE.Mesh(roundedBlock(beltW, 0.058, beltD, 0.016, 0.005), redMat);
      sash.position.set(0, 0.03, 0);
      pelvis.add(sash);

      for (const py of [0.33, 0.22, 0.11]) {
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), redMat);
        pom.position.set(0, py, chestZ + 0.012);
        spine.add(pom);
      }
      break;
    }

    case 'pedreiro': {
      buildFaceSculpt(headGroup, {
        skinColor: 0xc9916b,
        eyeColor: 0x451a03,
        browColor: 0x1c1917,
        expression: 'smile',
      });

      const hatMat = makeMat(0xfacc15, { roughness: 0.24, metalness: 0.18 });
      const hardHat = new THREE.Mesh(lathe([[0.124, 0.150], [0.130, 0.205], [0.100, 0.254], [0.01, 0.276]], 20), hatMat);
      headGroup.add(hardHat);
      const brim = new THREE.Mesh(roundedBlock(0.156, 0.016, 0.096, 0.012, 0.003), hatMat);
      brim.position.set(0, 0.156, 0.128);
      headGroup.add(brim);

      // Colete laranja refletivo envolvendo todo o tronco azul
      const refVest = new THREE.Mesh(roundedBlock(0.448, 0.34, 0.330, 0.044, 0.015), makeMat(0xea580c, { roughness: 0.52 }));
      refVest.position.set(0, 0.255, 0.006);
      spine.add(refVest);
      for (const sy of [0.165, 0.305]) {
        const stripe = new THREE.Mesh(
          roundedBlock(0.456, 0.034, 0.338, 0.008, 0.004),
          makeMat(0xfef08a, { emissive: 0xd9f99d, emissiveIntensity: 0.28 })
        );
        stripe.position.set(0, sy, 0.006);
        spine.add(stripe);
      }

      const belt = new THREE.Mesh(roundedBlock(beltW, 0.060, beltD, 0.016, 0.006), makeMat(0x78350f, { roughness: 0.65 }));
      belt.position.set(0, 0.02, 0);
      pelvis.add(belt);
      const hammerHandle = new THREE.Mesh(roundedBlock(0.024, 0.185, 0.024, 0.006, 0.003), makeMat(0x92400e));
      hammerHandle.position.set(-0.185 * sp.sx, -0.04, 0.03);
      pelvis.add(hammerHandle);
      const hammerHead = new THREE.Mesh(roundedBlock(0.076, 0.026, 0.028, 0.006, 0.003), makeMat(0xcbd5e1, { metalness: 0.85 }));
      hammerHead.position.set(-0.185 * sp.sx, 0.04, 0.03);
      pelvis.add(hammerHead);
      break;
    }

    case 'mecanico': {
      buildFaceSculpt(headGroup, {
        skinColor: 0xd4a37f,
        eyeColor: 0x451a03,
        browColor: 0x1c1917,
        expression: 'neutral',
      });

      const capMat = makeMat(0x1e3a8a, { roughness: 0.52 });
      const cap = new THREE.Mesh(lathe([[0.120, 0.145], [0.124, 0.198], [0.098, 0.246], [0.01, 0.268]], 18), capMat);
      headGroup.add(cap);
      const brim = new THREE.Mesh(roundedBlock(0.144, 0.016, 0.092, 0.012, 0.003), capMat);
      brim.position.set(0, 0.152, 0.128);
      headGroup.add(brim);

      const pocket = new THREE.Mesh(roundedBlock(0.084, 0.074, 0.024, 0.008, 0.004), makeMat(0xf97316, { roughness: 0.46 }));
      pocket.position.set(-0.078, 0.305, chestZ + 0.006);
      spine.add(pocket);
      const zip = new THREE.Mesh(roundedBlock(0.014, 0.36, 0.018, 0.004, 0.002), makeMat(0x94a3b8, { metalness: 0.8 }));
      zip.position.set(0, 0.24, chestZ + 0.006);
      spine.add(zip);

      const belt = new THREE.Mesh(roundedBlock(beltW, 0.052, beltD, 0.014, 0.005), makeMat(0x0f172a));
      belt.position.set(0, 0.02, 0);
      pelvis.add(belt);
      const wrench = new THREE.Mesh(roundedBlock(0.028, 0.20, 0.020, 0.008, 0.003), makeMat(0xe2e8f0, { metalness: 0.9, roughness: 0.2 }));
      wrench.position.set(0.180 * sp.sx, -0.02, 0.02);
      pelvis.add(wrench);
      break;
    }

    case 'lenhador': {
      buildFaceSculpt(headGroup, {
        skinColor: 0xd8a682,
        eyeColor: 0x2563eb,
        browColor: 0x3f2314,
        expression: 'stern',
        showMouth: false,
      });

      const beanie = new THREE.Mesh(lathe([[0.120, 0.145], [0.126, 0.205], [0.092, 0.26], [0.01, 0.282]], 18), makeMat(0xb91c1c, { roughness: 0.72 }));
      headGroup.add(beanie);

      const beardMat = makeMat(0x451a03, { roughness: 0.85 });
      const beard = new THREE.Mesh(roundedBlock(0.142, 0.120, 0.082, 0.044, 0.016), beardMat);
      beard.position.set(0, 0.046, 0.080);
      headGroup.add(beard);
      const stache = new THREE.Mesh(roundedBlock(0.078, 0.024, 0.026, 0.010, 0.004), beardMat);
      stache.position.set(0, 0.088, 0.112);
      headGroup.add(stache);

      for (const sx of [-0.086, 0.086]) {
        const susp = new THREE.Mesh(roundedBlock(0.032, 0.33, 0.026, 0.006, 0.003), beardMat);
        susp.position.set(sx, 0.26, chestZ + 0.006);
        spine.add(susp);
      }

      const belt = new THREE.Mesh(roundedBlock(beltW, 0.056, beltD, 0.014, 0.005), beardMat);
      belt.position.set(0, 0.02, 0);
      pelvis.add(belt);

      const axeHandle = new THREE.Mesh(roundedBlock(0.026, 0.56, 0.030, 0.008, 0.004), makeMat(0x78350f, { roughness: 0.72 }));
      axeHandle.position.set(0, 0.25, -(chestZ + 0.022));
      axeHandle.rotation.z = -0.42;
      spine.add(axeHandle);
      const axeBlade = new THREE.Mesh(roundedBlock(0.120, 0.092, 0.026, 0.012, 0.005), makeMat(0xcbd5e1, { metalness: 0.88, roughness: 0.22 }));
      axeBlade.position.set(0.125, 0.44, -(chestZ + 0.024));
      axeBlade.rotation.z = -0.42;
      spine.add(axeBlade);
      break;
    }

    case 'homem_de_preto': {
      buildFaceSculpt(headGroup, {
        skinColor: 0xe0b08d,
        eyeStyle: 'none',
        browColor: 0x111827,
        expression: 'stern',
      });

      const hair = new THREE.Mesh(lathe([[0.108, 0.145], [0.112, 0.205], [0.015, 0.248]], 18), makeMat(0x111827, { roughness: 0.42 }));
      headGroup.add(hair);

      const glassMat = makeMat(0x020617, { metalness: 0.92, roughness: 0.08 });
      const bridge = new THREE.Mesh(roundedBlock(0.028, 0.009, 0.014, 0.003, 0.001), glassMat);
      bridge.position.set(0, 0.142, 0.116);
      headGroup.add(bridge);
      for (const gx of [-0.038, 0.038]) {
        const lens = new THREE.Mesh(roundedBlock(0.054, 0.030, 0.018, 0.008, 0.003), glassMat);
        lens.position.set(gx, 0.138, 0.114);
        headGroup.add(lens);
      }

      const earPiece = new THREE.Mesh(roundedBlock(0.018, 0.026, 0.018, 0.006, 0.003), makeMat(0xe2e8f0, { metalness: 0.85 }));
      earPiece.position.set(-0.106, 0.125, 0.008);
      headGroup.add(earPiece);

      const shirt = new THREE.Mesh(roundedBlock(0.120, 0.25, 0.030, 0.014, 0.005), makeMat(0xf8fafc, { roughness: 0.50 }));
      shirt.position.set(0, 0.32, chestZ - 0.002);
      spine.add(shirt);
      for (const side of [-1, 1]) {
        const lapel = new THREE.Mesh(roundedBlock(0.044, 0.20, 0.028, 0.008, 0.003), makeMat(0x0f172a, { roughness: 0.42 }));
        lapel.position.set(side * 0.062, 0.33, chestZ + 0.004);
        lapel.rotation.z = side * -0.18;
        spine.add(lapel);
      }
      const tie = new THREE.Mesh(roundedBlock(0.028, 0.23, 0.018, 0.004, 0.002), makeMat(0x020617, { roughness: 0.28 }));
      tie.position.set(0, 0.30, chestZ + 0.012);
      spine.add(tie);
      const clip = new THREE.Mesh(roundedBlock(0.036, 0.010, 0.020, 0.002, 0.001), makeMat(0xe2e8f0, { metalness: 0.92, roughness: 0.18 }));
      clip.position.set(0, 0.32, chestZ + 0.016);
      spine.add(clip);
      break;
    }

    case 'valkyrie_prime': {
      // Valquíria Prime (CT): Exoesqueleto branco-titânio, capacete aerodinâmico, visor ciano, ombreiras aladas e jatos dorsais
      const whiteArmor = makeMat(0xf1f5f9, { metalness: 0.56, roughness: 0.26 });
      const slateMat = makeMat(0x0f172a, { metalness: 0.38, roughness: 0.40 });
      const cyanGlow = makeMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 1.6, roughness: 0.14 });

      buildFaceSculpt(headGroup, {
        skinColor: 0xe2b28e,
        eyeStyle: 'none',
        showBrows: false,
        showEars: false,
        expression: 'stern',
        lipColor: 0x9e5348,
      });

      const helm = new THREE.Mesh(
        lathe([[0.114, 0.116], [0.120, 0.182], [0.098, 0.238], [0.014, 0.266]], 22, 0.98, 1.07),
        whiteArmor
      );
      headGroup.add(helm);

      // Visor holográfico ciano envolvente + crest dorsal
      const visor = new THREE.Mesh(roundedBlock(0.146, 0.034, 0.024, 0.012, 0.004), cyanGlow);
      visor.position.set(0, 0.142, 0.114);
      headGroup.add(visor);
      const crest = new THREE.Mesh(roundedBlock(0.024, 0.068, 0.155, 0.010, 0.004), whiteArmor);
      crest.position.set(0, 0.252, -0.012);
      headGroup.add(crest);

      // Peitoral esculpido com núcleo ciano
      const chestPlate = new THREE.Mesh(roundedBlock(0.36, 0.22, 0.056, 0.028, 0.010), whiteArmor);
      chestPlate.position.set(0, 0.315, chestZ - 0.002);
      spine.add(chestPlate);
      const coreDiamond = new THREE.Mesh(roundedBlock(0.044, 0.044, 0.026, 0.008, 0.003), cyanGlow);
      coreDiamond.position.set(0, 0.325, chestZ + 0.024);
      coreDiamond.rotation.z = Math.PI / 4;
      spine.add(coreDiamond);

      // Jetpack com asas anguladas atrás das costas
      const pack = new THREE.Mesh(roundedBlock(0.18, 0.22, 0.078, 0.024, 0.008), slateMat);
      pack.position.set(0, 0.295, -(chestZ + 0.022));
      spine.add(pack);
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(roundedBlock(0.19, 0.064, 0.020, 0.014, 0.005), whiteArmor);
        wing.position.set(side * 0.155, 0.365, -(chestZ + 0.030));
        wing.rotation.z = side * 0.42;
        wing.rotation.y = side * -0.18;
        spine.add(wing);

        const wingTrim = new THREE.Mesh(roundedBlock(0.16, 0.014, 0.024, 0.004, 0.002), cyanGlow);
        wingTrim.position.set(side * 0.155, 0.352, -(chestZ + 0.032));
        wingTrim.rotation.z = side * 0.42;
        wingTrim.rotation.y = side * -0.18;
        spine.add(wingTrim);

        // Ombreiras aladas integradas
        const armRef = side === 1 ? leftArm : rightArm;
        const pauldron = new THREE.Mesh(roundedBlock(0.102, 0.110, 0.128, 0.028, 0.010), whiteArmor);
        pauldron.position.set(side * 0.038, -0.045, 0);
        pauldron.rotation.z = side * -0.22;
        armRef?.root?.add(pauldron);
        if (armRef?.joint) {
          const bracer = new THREE.Mesh(roundedBlock(0.098, 0.145, 0.098, 0.026, 0.008), slateMat);
          bracer.position.set(0, -0.11, 0);
          armRef.joint.add(bracer);
        }
      }

      const belt = new THREE.Mesh(roundedBlock(beltW, 0.054, beltD, 0.016, 0.005), slateMat);
      belt.position.set(0, 0.02, 0);
      pelvis.add(belt);
      addTacticalPads(leftArm, rightArm, leftLeg, rightLeg, whiteArmor);
      break;
    }

    case 'oni_samurai': {
      // Oni Samurai (TR): Elmo Kabuto com chifres dourados, máscara Oni com presas, ombreiras Sode e Katana
      const crimsonMat = makeMat(0x991b1b, { metalness: 0.48, roughness: 0.30 });
      const darkObsidian = makeMat(0x18181b, { metalness: 0.40, roughness: 0.38 });
      const goldMat = makeMat(0xfbbf24, { metalness: 0.88, roughness: 0.20 });
      const cyanGlow = makeMat(0x22d3ee, { emissive: 0x06b6d4, emissiveIntensity: 1.5 });
      const fangMat = makeMat(0xf8fafc, { roughness: 0.25 });

      const kabuto = new THREE.Mesh(
        lathe([[0.122, 0.140], [0.134, 0.190], [0.106, 0.244], [0.014, 0.272]], 22, 1.04, 1.08),
        crimsonMat
      );
      headGroup.add(kabuto);

      // Aba traseira Shikoro do elmo Kabuto
      const shikoro = new THREE.Mesh(
        lathe([[0.132, 0.065], [0.124, 0.115], [0.118, 0.148]], 16, 1.06, 1.02, Math.PI * 0.55),
        darkObsidian
      );
      shikoro.rotation.y = Math.PI;
      headGroup.add(shikoro);

      // Chifres dourados em meia-lua (crescent horns)
      for (const side of [-1, 1]) {
        const hornCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.016, 0.228, 0.112),
          new THREE.Vector3(side * 0.068, 0.272, 0.104),
          new THREE.Vector3(side * 0.098, 0.326, 0.082),
        ]);
        headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 12, 0.0085, 8, false), goldMat));

        const eyeSlit = new THREE.Mesh(roundedBlock(0.036, 0.014, 0.018, 0.004, 0.002), cyanGlow);
        eyeSlit.position.set(side * 0.036, 0.138, 0.114);
        eyeSlit.rotation.z = side * -0.20;
        headGroup.add(eyeSlit);
      }

      // Máscara Oni inferior dourada/carmesim com presas curvadas
      const oniMask = new THREE.Mesh(roundedBlock(0.146, 0.082, 0.068, 0.024, 0.008), goldMat);
      oniMask.position.set(0, 0.072, 0.094);
      headGroup.add(oniMask);
      for (const side of [-1, 1]) {
        const fang = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.009, 0.034, 8), fangMat);
        fang.position.set(side * 0.032, 0.090, 0.124);
        fang.rotation.z = side * -0.18;
        headGroup.add(fang);
      }

      // Couraça peitoral com brasão dourado + camadas Sode nos ombros + Kusazuri na cintura
      const cuirass = new THREE.Mesh(roundedBlock(0.39, 0.26, 0.31, 0.038, 0.012), crimsonMat);
      cuirass.position.set(0, 0.285, 0.004);
      spine.add(cuirass);
      const crestRing = new THREE.Mesh(new THREE.TorusGeometry(0.040, 0.008, 10, 20), goldMat);
      crestRing.position.set(0, 0.320, chestZ + 0.032);
      spine.add(crestRing);

      for (const side of [-1, 1]) {
        const armRef = side === 1 ? leftArm : rightArm;
        for (let tier = 0; tier < 3; tier++) {
          const sode = new THREE.Mesh(roundedBlock(0.104, 0.044, 0.128, 0.014, 0.005), tier % 2 === 0 ? crimsonMat : darkObsidian);
          sode.position.set(side * 0.046, -0.025 - tier * 0.042, 0);
          sode.rotation.z = side * -0.20;
          armRef?.root?.add(sode);
        }
        const legRef = side === 1 ? leftLeg : rightLeg;
        const tasset = new THREE.Mesh(roundedBlock(0.125, 0.145, 0.115, 0.020, 0.006), crimsonMat);
        tasset.position.set(side * 0.076, -0.085, 0.01);
        legRef?.root?.add(tasset);
      }

      const belt = new THREE.Mesh(roundedBlock(beltW, 0.056, beltD, 0.014, 0.005), goldMat);
      belt.position.set(0, 0.02, 0);
      pelvis.add(belt);

      // Katana adornada nas costas
      const katanaSaya = new THREE.Mesh(lathe([[0.012, -0.40], [0.015, 0.26]], 12), darkObsidian);
      katanaSaya.position.set(0.03, 0.26, -(chestZ + 0.024));
      katanaSaya.rotation.z = -0.52;
      spine.add(katanaSaya);
      const katanaHilt = new THREE.Mesh(lathe([[0.014, 0.26], [0.013, 0.44]], 12), goldMat);
      katanaHilt.position.set(0.03, 0.26, -(chestZ + 0.024));
      katanaHilt.rotation.z = -0.52;
      spine.add(katanaHilt);
      break;
    }

    case 'phantom_specter': {
      // Phantom Specter (CT Nível 20): Capuz blindado preto e ouro, máscara âmbar em V, manto tático e lâminas nos antebraços
      const obsidianMat = makeMat(0x09090b, { metalness: 0.36, roughness: 0.42 });
      const goldMat = makeMat(0xfbbf24, { metalness: 0.90, roughness: 0.18 });
      const amberGlow = makeMat(0xf59e0b, { emissive: 0xfbbf24, emissiveIntensity: 1.75 });

      const cowlHood = new THREE.Mesh(
        lathe([[0.118, 0.06], [0.130, 0.16], [0.106, 0.238], [0.012, 0.272]], 22, 1.02, 1.10),
        obsidianMat
      );
      cowlHood.position.set(0, 0, -0.010);
      headGroup.add(cowlHood);

      const facePlate = new THREE.Mesh(roundedBlock(0.148, 0.150, 0.052, 0.028, 0.010), obsidianMat);
      facePlate.position.set(0, 0.114, 0.092);
      headGroup.add(facePlate);

      for (const side of [-1, 1]) {
        const vSlit = new THREE.Mesh(roundedBlock(0.044, 0.014, 0.018, 0.004, 0.002), amberGlow);
        vSlit.position.set(side * 0.032, 0.138, 0.116);
        vSlit.rotation.z = side * -0.28;
        headGroup.add(vSlit);
      }
      const respVent = new THREE.Mesh(roundedBlock(0.056, 0.036, 0.024, 0.008, 0.003), goldMat);
      respVent.position.set(0, 0.066, 0.114);
      headGroup.add(respVent);

      const collarMantle = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.032, 12, 22), obsidianMat);
      collarMantle.rotation.x = Math.PI / 2;
      collarMantle.position.set(0, 0.012, 0);
      neck.add(collarMantle);

      // Manto tático fendido preto com borda dourada
      const cloak = new THREE.Mesh(roundedBlock(0.48, 0.88, 0.024, 0.028, 0.008), obsidianMat);
      cloak.position.set(0, -0.08, -(chestZ + 0.014));
      cloak.rotation.x = 0.12;
      spine.add(cloak);
      const cloakGold = new THREE.Mesh(roundedBlock(0.49, 0.036, 0.028, 0.008, 0.003), goldMat);
      cloakGold.position.set(0, -0.46, -(chestZ + 0.066));
      cloakGold.rotation.x = 0.12;
      spine.add(cloakGold);

      // Bandoleira diagonal dourada + adagas no peito
      const strap = new THREE.Mesh(roundedBlock(0.042, 0.36, 0.39 * sp.sz, 0.012, 0.004), obsidianMat);
      strap.position.set(0, 0.28, 0);
      strap.rotation.z = -0.56;
      spine.add(strap);
      for (let d = -1; d <= 1; d++) {
        const dagger = new THREE.Mesh(roundedBlock(0.016, 0.084, 0.016, 0.004, 0.002), goldMat);
        dagger.position.set(d * 0.042, 0.28 + d * 0.038, chestZ + 0.026);
        dagger.rotation.z = -0.56;
        spine.add(dagger);
      }

      for (const [arm, dir] of [[leftArm, 1], [rightArm, -1]]) {
        if (!arm?.joint) continue;
        const blade = new THREE.Mesh(roundedBlock(0.018, 0.165, 0.036, 0.006, 0.003), goldMat);
        blade.position.set(dir * 0.056, -0.115, 0);
        arm.joint.add(blade);
      }

      const belt = new THREE.Mesh(roundedBlock(beltW, 0.056, beltD, 0.014, 0.005), obsidianMat);
      belt.position.set(0, 0.02, 0);
      pelvis.add(belt);
      const goldBuckle = new THREE.Mesh(roundedBlock(0.072, 0.048, 0.026, 0.010, 0.004), goldMat);
      goldBuckle.position.set(0, 0.02, waistZ + 0.022);
      pelvis.add(goldBuckle);
      addTacticalPads(leftArm, rightArm, leftLeg, rightLeg, goldMat);
      break;
    }
  }

  return { tailChain };
}
