import * as THREE from 'three';

/**
 * Gera texturas procedurais via Canvas2D para acabar com paredes lisas de cor única.
 */
function createProceduralTexture(type = 'concrete', primary = '#8a8275', secondary = '#6e6659') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 256, 256);

  if (type === 'brick' || type === 'stone') {
    const rows = 8;
    const cols = 4;
    const rh = 256 / rows;
    const cw = 256 / cols;
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 3;

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + offset;
        const y = r * rh;
        ctx.fillStyle = (r + c) % 2 === 0 ? primary : secondary;
        ctx.globalAlpha = 0.22;
        ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
        ctx.globalAlpha = 1;
        ctx.strokeRect(x, y, cw, rh);
      }
    }
  } else if (type === 'wood') {
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const y = i * 32;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    // Travessa diagonal estilo caixa de suprimentos CS
    ctx.lineWidth = 14;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(256, 256);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (type === 'metal') {
    // Nervuras verticais estilo contêiner naval
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = (x / 16) % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.18)';
      ctx.fillRect(x, 0, 8, 256);
    }
  } else if (type === 'sand' || type === 'asphalt') {
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
    }
  }

  // Ruído sutil de desgaste
  for (let i = 0; i < 350; i++) {
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 4, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Resolve qualquer nome de mapa vindo do menu/UI para um dos 4 layouts táticos.
 */
export function resolveTacticalMapKey(rawMapId = 'dust_sand') {
  const k = String(rawMapId || 'dust_sand')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_');

  if (k.includes('inferno') || k.includes('vila') || k.includes('villa') || k.includes('italia')) return 'inferno_villa';
  if (k.includes('nuke') || k.includes('industrial') || k.includes('fabrica') || k.includes('train') || k.includes('container')) return 'nuke_facility';
  if (k.includes('overpass') || k.includes('urbano') || k.includes('cidade') || k.includes('vertigo') || k.includes('obra')) return 'overpass_urban';
  return 'dust_sand';
}

/**
 * Construtor de mapa tático estilo CS:
 * - Zero ringue circular
 * - Layout com 3 rotas (Esquerda / Bombsite A, Meio com cobertura, Direita / Bombsite B)
 * - Retorna { group, colliders, spawnPoints, bombSites, lighting }
 */
export function buildTacticalMap(rawMapId = 'dust_sand') {
  const mapKey = resolveTacticalMapKey(rawMapId);
  const group = new THREE.Group();
  group.name = `tactical_map_${mapKey}`;

  const colliders = []; // { minX, maxX, minY, maxY, minZ, maxZ, tag }
  const spawnPoints = {
    ct: [
      new THREE.Vector3(-14, 0, -28),
      new THREE.Vector3(-6, 0, -30),
      new THREE.Vector3(6, 0, -30),
      new THREE.Vector3(14, 0, -28),
    ],
    tr: [
      new THREE.Vector3(-14, 0, 28),
      new THREE.Vector3(-6, 0, 30),
      new THREE.Vector3(6, 0, 30),
      new THREE.Vector3(14, 0, 28),
    ],
  };

  const bombSites = {
    A: new THREE.Vector3(-22, 0, -10),
    B: new THREE.Vector3(22, 0, -10),
  };

  // Helper que cria bloco arquitetônico + registra colisão AABB automaticamente
  function addStructure({
    x,
    y,
    z,
    w,
    h,
    d,
    mat,
    solid = true,
    tag = 'wall',
    castShadow = true,
    receiveShadow = true,
  }) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y + h / 2, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    group.add(mesh);

    if (solid) {
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minY: y,
        maxY: y + h,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        tag,
      });
    }
    return mesh;
  }

  // Helper para criar portal/arco com passagem livre no meio
  function addArchway({ x, z, width = 6, height = 4.6, depth = 1.4, mat, rotateY = 0 }) {
    const archGroup = new THREE.Group();
    archGroup.position.set(x, 0, z);
    archGroup.rotation.y = rotateY;
    group.add(archGroup);

    const pillarW = 1.3;
    const clearW = width - pillarW * 2;
    const topH = 1.2;
    const legH = height - topH;

    // Calcula offset rotacionado para colisão exata
    const cos = Math.cos(rotateY);
    const sin = Math.sin(rotateY);
    const localToWorld = (lx, lz) => ({
      wx: x + lx * cos + lz * sin,
      wz: z - lx * sin + lz * cos,
    });

    const leftOffset = -(clearW / 2 + pillarW / 2);
    const rightOffset = clearW / 2 + pillarW / 2;
    const wBox = Math.abs(cos) > 0.5 ? pillarW : depth;
    const dBox = Math.abs(cos) > 0.5 ? depth : pillarW;

    const pL = localToWorld(leftOffset, 0);
    addStructure({ x: pL.wx, y: 0, z: pL.wz, w: wBox, h: legH, d: dBox, mat, tag: 'arch_pillar' });

    const pR = localToWorld(rightOffset, 0);
    addStructure({ x: pR.wx, y: 0, z: pR.wz, w: wBox, h: legH, d: dBox, mat, tag: 'arch_pillar' });

    const topW = Math.abs(cos) > 0.5 ? width : depth;
    const topD = Math.abs(cos) > 0.5 ? depth : width;
    addStructure({ x, y: legH, z, w: topW, h: topH, d: topD, mat, solid: false, tag: 'arch_lintel' });
  }

  // Helper de caixa tática (madeira ou metal) com relevo de borda
  function addTacticalCrate({ x, y = 0, z, size = 1.6, mat, trimMat }) {
    addStructure({ x, y, z, w: size, h: size, d: size, mat, tag: 'crate' });
    if (trimMat) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(size * 1.03, 0.14, size * 1.03), trimMat);
      frame.position.set(x, y + size - 0.08, z);
      group.add(frame);
    }
  }

  // Helper de contêiner naval detalhado
  function addContainer({ x, y = 0, z, length = 6.2, width = 2.5, height = 2.7, mat, rotateY = 0 }) {
    const w = Math.abs(Math.cos(rotateY)) > 0.5 ? width : length;
    const d = Math.abs(Math.cos(rotateY)) > 0.5 ? length : width;
    addStructure({ x, y, z, w, h: height, d, mat, tag: 'container' });
  }

  // Paletas e texturas específicas de cada mapa
  let lighting = {
    skyColor: 0xd9c29c,
    fogColor: 0xd9c29c,
    fogDensity: 0.0085,
    sunColor: 0xfff0d4,
    sunIntensity: 1.45,
    ambientColor: 0x8c7b65,
    ambientIntensity: 0.75,
  };

  let floorMat, wallMat, trimMat, crateMat, metalMat, accentMat;

  if (mapKey === 'dust_sand') {
    const sandTex = createProceduralTexture('sand', '#d6bc8b', '#bfa16b');
    sandTex.repeat.set(22, 22);
    const sandstoneTex = createProceduralTexture('stone', '#cfa972', '#a8824c');
    sandstoneTex.repeat.set(4, 2);
    const woodTex = createProceduralTexture('wood', '#9c6b3b', '#694421');

    floorMat = new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.9 });
    wallMat = new THREE.MeshStandardMaterial({ map: sandstoneTex, roughness: 0.85 });
    trimMat = new THREE.MeshStandardMaterial({ color: 0x8a6436, roughness: 0.8 });
    crateMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.75 });
    metalMat = new THREE.MeshStandardMaterial({ color: 0x455a64, metalness: 0.6, roughness: 0.45 });
    accentMat = new THREE.MeshStandardMaterial({ color: 0x2e6f95, roughness: 0.6 }); // portas azuis estilo Dust 2
  } else if (mapKey === 'inferno_villa') {
    lighting = {
      skyColor: 0xe6b88a,
      fogColor: 0xd9a77c,
      fogDensity: 0.008,
      sunColor: 0xffd9b3,
      sunIntensity: 1.4,
      ambientColor: 0x7d6252,
      ambientIntensity: 0.8,
    };
    const cobbleTex = createProceduralTexture('brick', '#78726d', '#524d49');
    cobbleTex.repeat.set(24, 24);
    const plasterTex = createProceduralTexture('brick', '#d98a5f', '#b56840');
    plasterTex.repeat.set(4, 2);
    const barrelWood = createProceduralTexture('wood', '#7a4928', '#4a2a14');

    floorMat = new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.85 });
    wallMat = new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.8 });
    trimMat = new THREE.MeshStandardMaterial({ color: 0x5c3824, roughness: 0.75 });
    crateMat = new THREE.MeshStandardMaterial({ map: barrelWood, roughness: 0.7 });
    metalMat = new THREE.MeshStandardMaterial({ color: 0x3b4045, metalness: 0.5, roughness: 0.5 });
    accentMat = new THREE.MeshStandardMaterial({ color: 0x8f2d22, roughness: 0.65 }); // telhas terracota
  } else if (mapKey === 'nuke_facility') {
    lighting = {
      skyColor: 0x9bb2c9,
      fogColor: 0x9bb2c9,
      fogDensity: 0.0075,
      sunColor: 0xf0f6ff,
      sunIntensity: 1.35,
      ambientColor: 0x627385,
      ambientIntensity: 0.85,
    };
    const concreteFloor = createProceduralTexture('asphalt', '#596068', '#41474f');
    concreteFloor.repeat.set(24, 24);
    const panelWall = createProceduralTexture('metal', '#cfd6de', '#9aa5b1');
    panelWall.repeat.set(5, 2);
    const containerRed = createProceduralTexture('metal', '#a82828', '#731818');

    floorMat = new THREE.MeshStandardMaterial({ map: concreteFloor, roughness: 0.75 });
    wallMat = new THREE.MeshStandardMaterial({ map: panelWall, metalness: 0.35, roughness: 0.5 });
    trimMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.45 }); // faixas amarelas industriais
    crateMat = new THREE.MeshStandardMaterial({ map: containerRed, metalness: 0.45, roughness: 0.42 });
    metalMat = new THREE.MeshStandardMaterial({ color: 0x263238, metalness: 0.75, roughness: 0.35 });
    accentMat = new THREE.MeshStandardMaterial({ color: 0x1e5c99, metalness: 0.45, roughness: 0.42 });
  } else {
    // overpass_urban
    lighting = {
      skyColor: 0xa8c8e8,
      fogColor: 0xb8d2eb,
      fogDensity: 0.0065,
      sunColor: 0xffffff,
      sunIntensity: 1.5,
      ambientColor: 0x6d7d8c,
      ambientIntensity: 0.8,
    };
    const asphaltTex = createProceduralTexture('asphalt', '#44484d', '#2e3136');
    asphaltTex.repeat.set(24, 24);
    const concreteWall = createProceduralTexture('brick', '#9ea3a8', '#7c8187');
    concreteWall.repeat.set(4, 2);
    const woodTex = createProceduralTexture('wood', '#a37644', '#6e4d28');

    floorMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.85 });
    wallMat = new THREE.MeshStandardMaterial({ map: concreteWall, roughness: 0.8 });
    trimMat = new THREE.MeshStandardMaterial({ color: 0xd97724, roughness: 0.5 });
    crateMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.75 });
    metalMat = new THREE.MeshStandardMaterial({ color: 0x37474f, metalness: 0.65, roughness: 0.4 });
    accentMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.65 });
  }

  // Piso tático retangular amplo (74m x 74m) — nunca um círculo de gladiador
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(76, 76), floorMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Perímetro retangular com contrafortes arquitetônicos
  addStructure({ x: 0, y: 0, z: -37, w: 76, h: 6.5, d: 2, mat: wallMat, tag: 'perimeter' });
  addStructure({ x: 0, y: 0, z: 37, w: 76, h: 6.5, d: 2, mat: wallMat, tag: 'perimeter' });
  addStructure({ x: -37, y: 0, z: 0, w: 2, h: 6.5, d: 76, mat: wallMat, tag: 'perimeter' });
  addStructure({ x: 37, y: 0, z: 0, w: 2, h: 6.5, d: 76, mat: wallMat, tag: 'perimeter' });

  // =========================================================================
  // ESTRUTURA TÁTICA DE 3 ROTAS (BOMBSITE A, MEIO / JANELA, BOMBSITE B)
  // =========================================================================

  // Divisórias centrais criando corredores em L e becos de troca de tiro
  addStructure({ x: -12, y: 0, z: 8, w: 2.2, h: 4.8, d: 18, mat: wallMat, tag: 'mid_left_wall' });
  addStructure({ x: 12, y: 0, z: 8, w: 2.2, h: 4.8, d: 18, mat: wallMat, tag: 'mid_right_wall' });

  addStructure({ x: -12, y: 0, z: -16, w: 2.2, h: 4.8, d: 14, mat: wallMat, tag: 'ct_left_wall' });
  addStructure({ x: 12, y: 0, z: -16, w: 2.2, h: 4.8, d: 14, mat: wallMat, tag: 'ct_right_wall' });

  // Arcos de passagem no Meio e nas entradas dos Bombsites
  addArchway({ x: 0, z: 16, width: 8, height: 5.0, depth: 1.6, mat: wallMat, rotateY: 0 });
  addArchway({ x: -24, z: 4, width: 7.5, height: 4.8, depth: 1.6, mat: wallMat, rotateY: 0 });
  addArchway({ x: 24, z: 4, width: 7.5, height: 4.8, depth: 1.6, mat: wallMat, rotateY: 0 });

  // Coberturas baixas (headglitch / agachado) no Meio
  addStructure({ x: -3.2, y: 0, z: 2, w: 3.4, h: 1.15, d: 1.1, mat: trimMat, tag: 'mid_cover' });
  addStructure({ x: 3.6, y: 0, z: -4, w: 3.4, h: 1.15, d: 1.1, mat: trimMat, tag: 'mid_cover' });

  // =========================================================================
  // BOMBSITE A (ESQUERDA) — PILHAS DE CAIXAS, PASSARELA E COBERTURA
  // =========================================================================
  addTacticalCrate({ x: -22, y: 0, z: -10, size: 1.8, mat: crateMat, trimMat });
  addTacticalCrate({ x: -20.1, y: 0, z: -10, size: 1.8, mat: crateMat, trimMat });
  addTacticalCrate({ x: -21.1, y: 1.8, z: -10, size: 1.5, mat: crateMat, trimMat });
  addTacticalCrate({ x: -27, y: 0, z: -16, size: 1.6, mat: crateMat, trimMat });
  addStructure({ x: -18, y: 0, z: -4, w: 4.2, h: 1.25, d: 1.0, mat: wallMat, tag: 'site_a_wall' });

  // =========================================================================
  // BOMBSITE B (DIREITA) — CONTÊINERES / ESTRUTURAS E POSIÇÕES DE DEFESA
  // =========================================================================
  addContainer({ x: 23, y: 0, z: -11, length: 5.8, width: 2.4, height: 2.6, mat: accentMat, rotateY: 0 });
  addTacticalCrate({ x: 18.5, y: 0, z: -6, size: 1.6, mat: crateMat, trimMat });
  addTacticalCrate({ x: 28.5, y: 0, z: -17, size: 1.7, mat: crateMat, trimMat });
  addStructure({ x: 20, y: 0, z: -19, w: 4.5, h: 1.25, d: 1.0, mat: wallMat, tag: 'site_b_wall' });

  // =========================================================================
  // DETALHES EXCLUSIVOS DE AMBIENTAÇÃO POR MAPA
  // =========================================================================
  if (mapKey === 'dust_sand') {
    // Portas duplas estilo Dust 2 no corredor da A e Meio
    addStructure({ x: -26.2, y: 0, z: 4, w: 0.25, h: 3.4, d: 2.2, mat: accentMat, tag: 'double_door' });
    addStructure({ x: -21.8, y: 0, z: 4, w: 0.25, h: 3.4, d: 2.2, mat: accentMat, tag: 'double_door' });

    // Cúpulas / torres decorativas no topo das paredes
    for (const [dx, dz] of [[-12, 0], [12, 0], [-12, -22], [12, -22]]) {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.6, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        trimMat
      );
      dome.position.set(dx, 4.8, dz);
      group.add(dome);
    }
  } else if (mapKey === 'inferno_villa') {
    // Fonte / poço central no Meio estilo Inferno
    const fountainBase = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.85, 20), wallMat);
    fountainBase.position.set(0, 0.425, -9);
    group.add(fountainBase);
    colliders.push({ minX: -2.4, maxX: 2.4, minY: 0, maxY: 0.9, minZ: -11.4, maxZ: -6.6, tag: 'fountain' });

    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.15, 0.1, 20),
      new THREE.MeshStandardMaterial({ color: 0x2b8cbe, roughness: 0.15, metalness: 0.3 })
    );
    water.position.set(0, 0.84, -9);
    group.add(water);

    // Telhados inclinados de terracota nas edificações laterais
    for (const sideX of [-12, 12]) {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.8, 4), accentMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(sideX, 5.7, 8);
      group.add(roof);
    }
  } else if (mapKey === 'nuke_facility') {
    // Silos cilíndricos industriais e tubulação aérea
    for (const [sx, sz] of [[-28, -24], [28, -24]]) {
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 6.2, 22), wallMat);
      silo.position.set(sx, 3.1, sz);
      group.add(silo);
      colliders.push({ minX: sx - 2.6, maxX: sx + 2.6, minY: 0, maxY: 6.2, minZ: sz - 2.6, maxZ: sz + 2.6, tag: 'silo' });

      const band = new THREE.Mesh(new THREE.CylinderGeometry(2.68, 2.68, 0.45, 22), trimMat);
      band.position.set(sx, 4.4, sz);
      group.add(band);
    }

    // Tubo industrial aéreo cruzando o Meio
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 24, 14), metalMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0, 5.4, 2);
    group.add(pipe);
  } else {
    // overpass_urban: pilares de viaduto e barreiras de concreto
    for (const px of [-16, 0, 16]) {
      addStructure({ x: px, y: 0, z: -23, w: 2.0, h: 6.5, d: 2.0, mat: wallMat, tag: 'viaduct_pillar' });
    }
    // Contêiner de obra / suporte
    addContainer({ x: -6, y: 0, z: 22, length: 5.5, width: 2.3, height: 2.5, mat: trimMat, rotateY: Math.PI / 2 });
  }

  return {
    group,
    mapKey,
    colliders,
    spawnPoints,
    bombSites,
    lighting,
  };
}