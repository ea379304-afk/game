import * as THREE from 'three';

function makeMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.48,
    metalness: opts.metalness ?? 0.15,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
}

function roundedPart(w, h, d, r = 0.025, bevel = 0.01) {
  const ww = Math.max(0.02, w - bevel * 2);
  const hh = Math.max(0.02, h - bevel * 2);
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
    depth: Math.max(0.01, d - bevel * 2),
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 10,
  });
  g.center();
  g.computeVertexNormals();
  return g;
}

function lathePart(pts, segs = 22, sx = 1, sz = 1) {
  const g = new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(Math.max(0.005, r), y)),
    segs
  );
  g.computeVertexNormals();
  if (sx !== 1 || sz !== 1) g.scale(sx, 1, sz);
  return g;
}

/**
 * Monta um rig com encaixe contínuo (sem buraco no pescoço nem na cintura)
 * e com limites seguros nas juntas.
 */
export function buildConnectedCharacter(skinId = 'soldier') {
  const root = new THREE.Group();
  root.name = `rig_fixed_${skinId}`;

  // Altura base das pernas: coxa (0.40) + canela (0.39) + pé (0.08) = ~0.87
  const hipY = 0.88;

  const pelvis = new THREE.Group();
  pelvis.name = 'pelvis';
  pelvis.position.set(0, hipY, 0);
  pelvis.rotation.order = 'YXZ';
  root.add(pelvis);

  // Quadril/cintura conectado direto ao topo das pernas e à base do abdômen
  const hipBlock = new THREE.Mesh(
    roundedPart(0.34, 0.16, 0.22, 0.045, 0.015),
    makeMat(0x263038, { roughness: 0.6 })
  );
  hipBlock.position.set(0, 0.01, 0);
  pelvis.add(hipBlock);

  const spine = new THREE.Group();
  spine.name = 'spine';
  spine.position.set(0, 0.07, 0); // sobrepõe a cintura sem deixar vão
  spine.rotation.order = 'YXZ';
  pelvis.add(spine);

  // Tronco contínuo do abdômen até o topo dos ombros
  const torsoMesh = new THREE.Mesh(
    lathePart(
      [
        [0.155, -0.02],
        [0.148, 0.08],
        [0.175, 0.22],
        [0.205, 0.36],
        [0.175, 0.46],
      ],
      22,
      1.04,
      0.74
    ),
    makeMat(0x37474f, { roughness: 0.55 })
  );
  spine.add(torsoMesh);

  // Pescoço conectado direto ao topo do tórax (sem espaço vazio)
  const neck = new THREE.Group();
  neck.name = 'neck';
  neck.position.set(0, 0.44, 0.01);
  spine.add(neck);

  const neckMesh = new THREE.Mesh(
    lathePart(
      [
        [0.082, -0.02],
        [0.072, 0.05],
        [0.068, 0.11],
      ],
      16
    ),
    makeMat(0xd9a784, { roughness: 0.62 })
  );
  neck.add(neckMesh);

  const headGroup = new THREE.Group();
  headGroup.name = 'headGroup';
  headGroup.position.set(0, 0.09, 0.01);
  headGroup.rotation.order = 'YXZ';
  neck.add(headGroup);

  const headMesh = new THREE.Mesh(
    lathePart(
      [
        [0.072, 0.0],
        [0.102, 0.07],
        [0.108, 0.15],
        [0.088, 0.215],
        [0.01, 0.245],
      ],
      20,
      0.95,
      1.05
    ),
    makeMat(0xe2b08d, { roughness: 0.62 })
  );
  headGroup.add(headMesh);

  // Pernas conectadas diretamente ao quadril
  function makeLeg(sideSign) {
    const legRoot = new THREE.Group();
    legRoot.position.set(sideSign * 0.105, -0.03, 0);
    legRoot.rotation.order = 'YXZ';

    const thigh = new THREE.Mesh(
      lathePart(
        [
          [0.074, -0.40],
          [0.082, -0.20],
          [0.09, 0.02],
        ],
        18
      ),
      makeMat(0x232d35, { roughness: 0.62 })
    );
    legRoot.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.40, 0);
    knee.rotation.order = 'YXZ';

    const shin = new THREE.Mesh(
      lathePart(
        [
          [0.056, -0.39],
          [0.068, -0.20],
          [0.072, 0.02],
        ],
        18
      ),
      makeMat(0x232d35, { roughness: 0.62 })
    );
    knee.add(shin);

    const footGroup = new THREE.Group();
    footGroup.position.set(0, -0.39, 0);

    const boot = new THREE.Mesh(
      roundedPart(0.115, 0.085, 0.24, 0.025, 0.01),
      makeMat(0x181c20, { roughness: 0.5 })
    );
    boot.position.set(0, -0.04, 0.06);
    footGroup.add(boot);

    knee.add(footGroup);
    legRoot.add(knee);
    pelvis.add(legRoot);

    return { root: legRoot, joint: knee };
  }

  // Braços conectados ao alto do tórax
  function makeArm(sideSign) {
    const armRoot = new THREE.Group();
    armRoot.position.set(sideSign * 0.215, 0.40, 0);
    armRoot.rotation.order = 'YXZ';

    const shoulder = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 16, 12),
      makeMat(0x37474f, { roughness: 0.55 })
    );
    armRoot.add(shoulder);

    const upperArm = new THREE.Mesh(
      lathePart(
        [
          [0.056, -0.26],
          [0.062, -0.13],
          [0.066, 0.0],
        ],
        16
      ),
      makeMat(0x37474f, { roughness: 0.55 })
    );
    armRoot.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.26, 0);
    elbow.rotation.order = 'YXZ';

    const forearm = new THREE.Mesh(
      lathePart(
        [
          [0.046, -0.24],
          [0.052, -0.12],
          [0.055, 0.0],
        ],
        16
      ),
      makeMat(0x37474f, { roughness: 0.55 })
    );
    elbow.add(forearm);

    const handMount = new THREE.Group();
    handMount.name = sideSign < 0 ? 'rightHandMount' : 'leftHandMount';
    handMount.position.set(0, -0.24, 0);
    elbow.add(handMount);

    armRoot.add(elbow);
    spine.add(armRoot);

    return { root: armRoot, joint: elbow, handMount };
  }

  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);
  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);

  // Pose natural de lobby segurando arma à frente sem estourar juntas
  leftLeg.joint.rotation.x = 0.15;
  rightLeg.joint.rotation.x = 0.15;

  rightArm.root.rotation.set(-0.78, -0.15, 0.08);
  rightArm.joint.rotation.x = -0.65;

  leftArm.root.rotation.set(-0.72, 0.35, -0.12);
  leftArm.joint.rotation.x = -0.55;

  return {
    root,
    pelvis,
    spine,
    neck,
    headGroup,
    limbs: { leftArm, rightArm, leftLeg, rightLeg },
  };
}