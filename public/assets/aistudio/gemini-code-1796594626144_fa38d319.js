import * as THREE from 'three';

/**
 * Gera texturas procedurais realistas com relevo visual (tijolos, estuque quebrado,
 * asfalto rachado, madeira de caixote, metal corrugado e telhas).
 */
function makeMapTexture(kind, c1, c2, c3 = '#222222') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, 512, 512);

  if (kind === 'bricks' || kind === 'stone_wall') {
    const rows = 12;
    const cols = 6;
    const rh = 512 / rows;
    const cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + shift;
        const y = r * rh;
        ctx.fillStyle = (r * 3 + c) % 3 === 0 ? c2 : c1;
        ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
        ctx.strokeStyle = c3;
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
      }
    }
    // Manchas de reboco descascado
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = c2;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(Math.random() * 512, Math.random() * 512, 14 + Math.random() * 28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (kind === 'roof_tiles') {
    const rows = 16;
    const cols = 12;
    const rh = 512 / rows;
    const cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw + (r % 2) * (cw * 0.3);
        const y = r * rh;
        ctx.fillStyle = (r + c) % 2 === 0 ? c1 : c2;
        ctx.beginPath();
        ctx.arc(x + cw / 2, y + rh / 2, cw * 0.48, 0, Math.PI);
        ctx.fill();
        ctx.strokeStyle = c3;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  } else if (kind === 'crate_wood') {
    ctx.strokeStyle = c2;
    ctx.lineWidth = 6;
    for (let y = 0; y < 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    // Moldura externa e travessa diagonal
    ctx.lineWidth = 26;
    ctx.strokeStyle = c2;
    ctx.strokeRect(13, 13, 486, 486);
    ctx.beginPath();
    ctx.moveTo(20, 20);
    ctx.lineTo(492, 492);
    ctx.stroke();
  } else if (kind === 'corrugated') {
    for (let x = 0; x < 512; x += 24) {
      ctx.fillStyle = (x / 24) % 2 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, 0, 12, 512);
    }
  } else if (kind === 'road_asphalt' || kind === 'desert_ground') {
    for (let i = 0; i < 3200; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
    }
    if (kind === 'road_asphalt') {
      // Faixas de rua desgastadas
      ctx.fillStyle = 'rgba(240, 220, 140, 0.35)';
      for (let y = 0; y < 512; y += 64) {
        ctx.fillRect(250, y + 10, 12, 34);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function resolveCSMapId(rawId = 'dust_mirage') {
  const k = String(rawId || 'dust_mirage')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_');

  if (k.includes('inferno') || k.includes('vila') || k.includes('villa') || k.includes('italia')) return 'inferno_town';
  if (k.includes('nuke') || k.includes('fabrica') || k.includes('industrial') || k.includes('train') || k.includes('porto')) return 'nuke_yard';
  if (k.includes('overpass') || k.includes('urbano') || k.includes('cidade') || k.includes('favela') || k.includes('obra')) return 'overpass_city';
  return 'dust_mirage';
}

/**
 * Constrói mapas grandes estilo CS:GO / Standoff 2:
 * - Casas com portas abertas, interior navegável, escadas/rampas, varandas e telhados subíveis
 * - Carros e vans 3D com rodas, faróis, vidros e para-choques para cobertura
 * - Paredes quebradas / ruínas com tijolos irregulares
 * - Pontes/passarelas e túneis subterrâneos
 * - Retorna { group, colliders, ramps, getGroundHeightAt, spawnPoints, bombSites, atmosphere }
 */
export function buildCSStyleMap(rawMapId = 'dust_mirage') {
  const mapId = resolveCSMapId(rawMapId);
  const group = new THREE.Group();
  group.name = `cs_world_${mapId}`;

  const colliders = []; // { minX, maxX, minY, maxY, minZ, maxZ, tag }
  const walkableSurfaces = []; // { minX, maxX, minZ, maxZ, topY }
  const ramps = []; // { minX, maxX, minZ, maxZ, axis: 'x'|'z', yStart, yEnd }

  function addBox({
    x,
    y,
    z,
    w,
    h,
    d,
    mat,
    solid = true,
    walkable = true,
    tag = 'structure',
    rx = 0,
    ry = 0,
    rz = 0,
  }) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y + h / 2, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    if (solid && rx === 0 && ry === 0 && rz === 0) {
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minY: y,
        maxY: y + h,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        tag,
      });
      if (walkable) {
        walkableSurfaces.push({
          minX: x - w / 2,
          maxX: x + w / 2,
          minZ: z - d / 2,
          maxZ: z + d / 2,
          topY: y + h,
        });
      }
    }
    return mesh;
  }

  /**
   * Rampa / escada real subível (calcula altura Y interpolada em getGroundHeightAt).
   */
  function addRamp({ x, z, width, length, yStart, yEnd, direction = '+z', mat, stepCount = 10 }) {
    const dy = yEnd - yStart;
    const isZ = direction === '+z' || direction === '-z';
    const minX = x - (isZ ? width / 2 : length / 2);
    const maxX = x + (isZ ? width / 2 : length / 2);
    const minZ = z - (isZ ? length / 2 : width / 2);
    const maxZ = z + (isZ ? length / 2 : width / 2);

    ramps.push({
      minX,
      maxX,
      minZ,
      maxZ,
      direction,
      yStart,
      yEnd,
    });

    // Degraus visuais detalhados
    for (let i = 0; i < stepCount; i++) {
      const t0 = i / stepCount;
      const t1 = (i + 1) / stepCount;
      const stepTop = yStart + dy * t1;
      const stepH = Math.max(0.15, stepTop);
      const frac = (t0 + t1) / 2 - 0.5;

      let sx = x;
      let sz = z;
      let sw = width;
      let sd = length / stepCount;

      if (direction === '+z') {
        sz = z + frac * length;
      } else if (direction === '-z') {
        sz = z - frac * length;
      } else if (direction === '+x') {
        sx = x + frac * length;
        sw = length / stepCount;
        sd = width;
      } else {
        sx = x - frac * length;
        sw = length / stepCount;
        sd = width;
      }

      const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(sw, stepH, sd), mat);
      stepMesh.position.set(sx, stepH / 2, sz);
      stepMesh.castShadow = true;
      stepMesh.receiveShadow = true;
      group.add(stepMesh);
    }
  }

  /**
   * Parede quebrada / ruína com degraus irregulares e escombros no chão.
   */
  function addBrokenWall({ x, z, length = 7, maxHeight = 3.4, thickness = 0.7, alongX = true, wallMat, rubbleMat }) {
    const segments = 6;
    const segLen = length / segments;
    const heights = [maxHeight, maxHeight * 0.85, maxHeight * 0.45, maxHeight * 0.35, maxHeight * 0.75, maxHeight * 0.95];

    for (let i = 0; i < segments; i++) {
      const offset = (i - (segments - 1) / 2) * segLen;
      const sx = alongX ? x + offset : x;
      const sz = alongX ? z : z + offset;
      const w = alongX ? segLen : thickness;
      const d = alongX ? thickness : segLen;
      addBox({ x: sx, y: 0, z: sz, w, h: heights[i], d, mat: wallMat, tag: 'broken_wall' });
    }

    // Escombros/blocos caídos ao lado da parede quebrada
    for (let j = 0; j < 5; j++) {
      const rx = x + (Math.random() - 0.5) * (alongX ? length * 0.7 : 2.2);
      const rz = z + (Math.random() - 0.5) * (alongX ? 2.2 : length * 0.7);
      const block = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.28 + Math.random() * 0.25, 0),
        rubbleMat || wallMat
      );
      block.position.set(rx, 0.22, rz);
      block.rotation.set(Math.random(), Math.random(), Math.random());
      group.add(block);
    }
  }

  /**
   * Carro / Sedan tático 3D completo com rodas, cabines, vidros, faróis e colisão real.
   */
  function addTacticalCar({ x, z, bodyColor = 0xb71c1c, rotateY = 0 }) {
    const carGroup = new THREE.Group();
    carGroup.position.set(x, 0, z);
    carGroup.rotation.y = rotateY;
    group.add(carGroup);

    const paintMat = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.45, roughness: 0.35 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1a2634, metalness: 0.85, roughness: 0.15 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.85 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xcfd8dc, metalness: 0.8, roughness: 0.25 });
    const bumperMat = new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.65 });

    // Chassi inferior
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.65, 4.4), paintMat);
    chassis.position.set(0, 0.62, 0);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    carGroup.add(chassis);

    // Cabine superior
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 2.3), paintMat);
    cabin.position.set(0, 1.22, -0.15);
    cabin.castShadow = true;
    carGroup.add(cabin);

    // Para-brisa e vidros laterais
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.48, 2.36), glassMat);
    windshield.position.set(0, 1.22, -0.15);
    carGroup.add(windshield);

    // Para-choques dianteiro e traseiro
    const fBumper = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.26, 0.32), bumperMat);
    fBumper.position.set(0, 0.44, 2.24);
    carGroup.add(fBumper);

    const rBumper = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.26, 0.32), bumperMat);
    rBumper.position.set(0, 0.44, -2.24);
    carGroup.add(rBumper);

    // 4 rodas com calotas
    for (const wx of [-0.98, 0.98]) {
      for (const wz of [-1.42, 1.42]) {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 18), tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.position.set(wx, 0.38, wz);
        carGroup.add(tire);

        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.28, 12), rimMat);
        rim.rotation.z = Math.PI / 2;
        rim.position.set(wx, 0.38, wz);
        carGroup.add(rim);
      }
    }

    // Colisão AABB ajustada à rotação aproximada
    const isTurned = Math.abs(Math.sin(rotateY)) > 0.6;
    const cw = isTurned ? 4.5 : 2.15;
    const cd = isTurned ? 2.15 : 4.5;
    colliders.push({
      minX: x - cw / 2,
      maxX: x + cw / 2,
      minY: 0,
      maxY: 1.55,
      minZ: z - cd / 2,
      maxZ: z + cd / 2,
      tag: 'car',
    });
    walkableSurfaces.push({
      minX: x - cw / 2,
      maxX: x + cw / 2,
      minZ: z - cd / 2,
      maxZ: z + cd / 2,
      topY: 1.52,
    });
  }

  /**
   * Casa / Edificação tática de 2 níveis com:
   * - Portas abertas (frente e fundos) para atravessar por dentro
   * - Janelas recortadas para atirar
   * - Laje / Telhado plano acessível com parapeito/varanda e rampa de acesso
   */
  function addEnterableHouse({
    x,
    z,
    w = 11,
    d = 10,
    wallH = 3.8,
    wallMat,
    roofMat,
    trimMat,
    rampSide = 'back', // 'back' | 'left' | 'right' | 'none'
  }) {
    const t = 0.55; // espessura da parede
    const doorW = 2.6;
    const doorH = 2.6;
    const sideSegW = (w - doorW) / 2;

    // Parede frontal com porta larga no centro
    addBox({ x: x - (doorW / 2 + sideSegW / 2), y: 0, z: z + d / 2 - t / 2, w: sideSegW, h: wallH, d: t, mat: wallMat, tag: 'house_wall' });
    addBox({ x: x + (doorW / 2 + sideSegW / 2), y: 0, z: z + d / 2 - t / 2, w: sideSegW, h: wallH, d: t, mat: wallMat, tag: 'house_wall' });
    addBox({ x, y: doorH, z: z + d / 2 - t / 2, w: doorW, h: wallH - doorH, d: t, mat: trimMat, solid: false, tag: 'door_lintel' });

    // Parede traseira com saída
    addBox({ x: x - (doorW / 2 + sideSegW / 2), y: 0, z: z - d / 2 + t / 2, w: sideSegW, h: wallH, d: t, mat: wallMat, tag: 'house_wall' });
    addBox({ x: x + (doorW / 2 + sideSegW / 2), y: 0, z: z - d / 2 + t / 2, w: sideSegW, h: wallH, d: t, mat: wallMat, tag: 'house_wall' });
    addBox({ x, y: doorH, z: z - d / 2 + t / 2, w: doorW, h: wallH - doorH, d: t, mat: trimMat, solid: false, tag: 'door_lintel' });

    // Parede esquerda com janela tática (peitoril 1.15m, abertura até 2.65m)
    const winW = 2.8;
    const sideWallD = (d - winW) / 2;
    addBox({ x: x - w / 2 + t / 2, y: 0, z: z - (winW / 2 + sideWallD / 2), w: t, h: wallH, d: sideWallD, mat: wallMat, tag: 'house_wall' });
    addBox({ x: x - w / 2 + t / 2, y: 0, z: z + (winW / 2 + sideWallD / 2), w: t, h: wallH, d: sideWallD, mat: wallMat, tag: 'house_wall' });
    addBox({ x: x - w / 2 + t / 2, y: 0, z, w: t, h: 1.15, d: winW, mat: wallMat, tag: 'window_sill' });
    addBox({ x: x - w / 2 + t / 2, y: 2.65, z, w: t, h: wallH - 2.65, d: winW, mat: trimMat, solid: false, tag: 'window_top' });

    // Parede direita com janela tática
    addBox({ x: x + w / 2 - t / 2, y: 0, z: z - (winW / 2 + sideWallD / 2), w: t, h: wallH, d: sideWallD, mat: wallMat, tag: 'house_wall' });
    addBox({ x: x + w / 2 - t / 2, y: 0, z: z + (winW / 2 + sideWallD / 2), w: t, h: wallH, d: sideWallD, mat: wallMat, tag: 'house_wall' });
    addBox({ x: x + w / 2 - t / 2, y: 0, z, w: t, h: 1.15, d: winW, mat: wallMat, tag: 'window_sill' });
    addBox({ x: x + w / 2 - t / 2, y: 2.65, z, w: t, h: wallH - 2.65, d: winW, mat: trimMat, solid: false, tag: 'window_top' });

    // Laje / Telhado plano subível (com abertura onde a rampa chega)
    const roofY = wallH;
    const slabH = 0.35;
    addBox({ x, y: roofY, z, w: w + 0.6, h: slabH, d: d + 0.6, mat: roofMat, tag: 'house_roof' });

    // Parapeitos / varanda no telhado (deixando abertura no lado da rampa)
    const railH = 0.95;
    const railY = roofY + slabH;
    if (rampSide !== 'front') {
      addBox({ x, y: railY, z: z + d / 2 + 0.1, w: w + 0.6, h: railH, d: 0.3, mat: trimMat, tag: 'roof_rail' });
    }
    if (rampSide !== 'back') {
      addBox({ x, y: railY, z: z - d / 2 - 0.1, w: w + 0.6, h: railH, d: 0.3, mat: trimMat, tag: 'roof_rail' });
    }
    if (rampSide !== 'left') {
      addBox({ x: x - w / 2 - 0.1, y: railY, z, w: 0.3, h: railH, d: d + 0.6, mat: trimMat, tag: 'roof_rail' });
    }
    if (rampSide !== 'right') {
      addBox({ x: x + w / 2 + 0.1, y: railY, z, w: 0.3, h: railH, d: d + 0.6, mat: trimMat, tag: 'roof_rail' });
    }

    // Rampa externa para subir no telhado/varanda
    const topTarget = roofY + slabH;
    if (rampSide === 'back') {
      addRamp({ x, z: z - d / 2 - 3.6, width: 2.6, length: 6.8, yStart: 0, yEnd: topTarget, direction: '+z', mat: trimMat, stepCount: 14 });
    } else if (rampSide === 'left') {
      addRamp({ x: x - w / 2 - 3.6, z, width: 2.6, length: 6.8, yStart: 0, yEnd: topTarget, direction: '+x', mat: trimMat, stepCount: 14 });
    } else if (rampSide === 'right') {
      addRamp({ x: x + w / 2 + 3.6, z, width: 2.6, length: 6.8, yStart: 0, yEnd: topTarget, direction: '-x', mat: trimMat, stepCount: 14 });
    }
  }

  // Paletas exclusivas para cada um dos 4 mapas
  let atmosphere = {
    sky: 0xdcc49e,
    fog: 0xdcc49e,
    fogDensity: 0.0055,
    sunColor: 0xfff2d6,
    sunIntensity: 1.5,
    ambientColor: 0x8a7963,
    ambientIntensity: 0.8,
  };

  let groundMat, wallMat, altWallMat, roofMat, trimMat, crateMat, metalMat;

  if (mapId === 'dust_mirage') {
    const sandTex = makeMapTexture('desert_ground', '#d7be8e', '#bfa36e');
    sandTex.repeat.set(28, 28);
    const sandstone = makeMapTexture('stone_wall', '#cfa870', '#b58d54', '#7a5c32');
    sandstone.repeat.set(4, 2);
    const plaster = makeMapTexture('stone_wall', '#dfc194', '#c7a473', '#8c6d42');
    plaster.repeat.set(4, 2);
    const wood = makeMapTexture('crate_wood', '#9c6b3b', '#5e3b1a');

    groundMat = new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.92 });
    wallMat = new THREE.MeshStandardMaterial({ map: sandstone, roughness: 0.84 });
    altWallMat = new THREE.MeshStandardMaterial({ map: plaster, roughness: 0.82 });
    roofMat = new THREE.MeshStandardMaterial({ color: 0xa68353, roughness: 0.85 });
    trimMat = new THREE.MeshStandardMaterial({ color: 0x7a5630, roughness: 0.78 });
    crateMat = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.74 });
    metalMat = new THREE.MeshStandardMaterial({ color: 0x2c5e8a, metalness: 0.45, roughness: 0.5 });
  } else if (mapId === 'inferno_town') {
    atmosphere = {
      sky: 0xe8ba8c,
      fog: 0xdda87a,
      fogDensity: 0.0052,
      sunColor: 0xffdcb8,
      sunIntensity: 1.45,
      ambientColor: 0x7d6252,
      ambientIntensity: 0.85,
    };
    const cobble = makeMapTexture('bricks', '#736d68', '#57524e', '#2f2c2a');
    cobble.repeat.set(30, 30);
    const villaWall = makeMapTexture('bricks', '#d9885b', '#ba693e', '#6e3a1f');
    villaWall.repeat.set(4, 2);
    const creamWall = makeMapTexture('stone_wall', '#e3cfa8', '#c9b185', '#7d6846');
    creamWall.repeat.set(4, 2);
    const tiles = makeMapTexture('roof_tiles', '#9e3626', '#7a2518', '#3d100a');
    tiles.repeat.set(4, 4);
    const barrel = makeMapTexture('crate_wood', '#7a4928', '#422410');

    groundMat = new THREE.MeshStandardMaterial({ map: cobble, roughness: 0.86 });
    wallMat = new THREE.MeshStandardMaterial({ map: villaWall, roughness: 0.8 });
    altWallMat = new THREE.MeshStandardMaterial({ map: creamWall, roughness: 0.8 });
    roofMat = new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.72 });
    trimMat = new THREE.MeshStandardMaterial({ color: 0x543320, roughness: 0.75 });
    crateMat = new THREE.MeshStandardMaterial({ map: barrel, roughness: 0.7 });
    metalMat = new THREE.MeshStandardMaterial({ color: 0x3b4248, metalness: 0.55, roughness: 0.45 });
  } else if (mapId === 'nuke_yard') {
    atmosphere = {
      sky: 0x9ab3cc,
      fog: 0x9ab3cc,
      fogDensity: 0.0048,
      sunColor: 0xf2f7ff,
      sunIntensity: 1.4,
      ambientColor: 0x617285,
      ambientIntensity: 0.88,
    };
    const concrete = makeMapTexture('road_asphalt', '#5b626b', '#434952');
    concrete.repeat.set(28, 28);
    const steelPanel = makeMapTexture('corrugated', '#cfd6de', '#99a4b0');
    steelPanel.repeat.set(5, 2);
    const blueContainer = makeMapTexture('corrugated', '#1f5b96', '#133b63');
    const redContainer = makeMapTexture('corrugated', '#a32626', '#6e1616');

    groundMat = new THREE.MeshStandardMaterial({ map: concrete, roughness: 0.78 });
    wallMat = new THREE.MeshStandardMaterial({ map: steelPanel, metalness: 0.35, roughness: 0.48 });
    altWallMat = new THREE.MeshStandardMaterial({ map: blueContainer, metalness: 0.45, roughness: 0.42 });
    roofMat = new THREE.MeshStandardMaterial({ color: 0x455a64, metalness: 0.5, roughness: 0.45 });
    trimMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.45 });
    crateMat = new THREE.MeshStandardMaterial({ map: redContainer, metalness: 0.45, roughness: 0.42 });
    metalMat = new THREE.MeshStandardMaterial({ color: 0x263238, metalness: 0.75, roughness: 0.35 });
  } else {
    // overpass_city
    atmosphere = {
      sky: 0xa6c8eb,
      fog: 0xb8d4f0,
      fogDensity: 0.0045,
      sunColor: 0xffffff,
      sunIntensity: 1.55,
      ambientColor: 0x6b7c8c,
      ambientIntensity: 0.82,
    };
    const asphalt = makeMapTexture('road_asphalt', '#3f4348', '#2b2e33');
    asphalt.repeat.set(28, 28);
    const urbanBrick = makeMapTexture('bricks', '#9c5243', '#7a3c30', '#3d1c16');
    urbanBrick.repeat.set(4, 2);
    const concreteWall = makeMapTexture('stone_wall', '#9fa5ab', '#7d838a', '#494d52');
    concreteWall.repeat.set(4, 2);
    const wood = makeMapTexture('crate_wood', '#a37644', '#634422');

    groundMat = new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.85 });
    wallMat = new THREE.MeshStandardMaterial({ map: urbanBrick, roughness: 0.8 });
    altWallMat = new THREE.MeshStandardMaterial({ map: concreteWall, roughness: 0.78 });
    roofMat = new THREE.MeshStandardMaterial({ color: 0x5c636a, roughness: 0.8 });
    trimMat = new THREE.MeshStandardMaterial({ color: 0xd97724, roughness: 0.5 });
    crateMat = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.75 });
    metalMat = new THREE.MeshStandardMaterial({ color: 0x37474f, metalness: 0.65, roughness: 0.4 });
  }

  // Terreno grande (114m x 114m) com ruas, praças, vielas e edificações
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(116, 116), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Limites externos irregulares (fachadas de prédios e muros variados, nunca um círculo uniforme)
  addBox({ x: 0, y: 0, z: -57, w: 116, h: 7.5, d: 2, mat: wallMat, tag: 'outer_north' });
  addBox({ x: 0, y: 0, z: 57, w: 116, h: 7.5, d: 2, mat: wallMat, tag: 'outer_south' });
  addBox({ x: -57, y: 0, z: 0, w: 2, h: 7.5, d: 116, mat: altWallMat, tag: 'outer_west' });
  addBox({ x: 57, y: 0, z: 0, w: 2, h: 7.5, d: 116, mat: altWallMat, tag: 'outer_east' });

  // =========================================================================
  // 1. CASAS ENTRÁVEIS COM VARANDAS E TELHADOS ACESSÍVEIS (3 PONTOS DO MAPA)
  // =========================================================================
  // Casa Central / Varanda do Meio (domina o meio e os corredores laterais)
  addEnterableHouse({
    x: 0,
    z: -4,
    w: 12,
    d: 10,
    wallH: 3.7,
    wallMat,
    roofMat,
    trimMat,
    rampSide: 'back',
  });

  // Casa do Bombsite A (lado esquerdo — entrada dupla, janelas e laje sniper)
  addEnterableHouse({
    x: -31,
    z: -16,
    w: 13,
    d: 11,
    wallH: 3.8,
    wallMat: altWallMat,
    roofMat,
    trimMat,
    rampSide: 'left',
  });

  // Casa / Galpão do Bombsite B (lado direito — rampa direita para o telhado)
  addEnterableHouse({
    x: 31,
    z: 12,
    w: 13,
    d: 11,
    wallH: 3.8,
    wallMat: altWallMat,
    roofMat,
    trimMat,
    rampSide: 'right',
  });

  // Passarela elevada ligando o telhado da Casa Central à varanda do lado B
  addBox({ x: 14.5, y: 3.7, z: -4, w: 17, h: 0.35, d: 3.2, mat: roofMat, tag: 'catwalk_bridge' });
  addBox({ x: 14.5, y: 4.05, z: -2.55, w: 17, h: 0.85, d: 0.25, mat: trimMat, tag: 'catwalk_rail' });
  addBox({ x: 14.5, y: 4.05, z: -5.45, w: 17, h: 0.85, d: 0.25, mat: trimMat, tag: 'catwalk_rail' });
  addRamp({ x: 23, z: 1.5, width: 2.8, length: 7.5, yStart: 0, yEnd: 4.05, direction: '-z', mat: trimMat, stepCount: 15 });

  // =========================================================================
  // 2. PAREDES QUEBRADAS / RUÍNAS E VIELAS DE FLANCO
  // =========================================================================
  addBrokenWall({ x: -16, z: 16, length: 9, maxHeight: 3.6, alongX: true, wallMat, rubbleMat: trimMat });
  addBrokenWall({ x: 17, z: -22, length: 9, maxHeight: 3.6, alongX: true, wallMat, rubbleMat: trimMat });
  addBrokenWall({ x: -20, z: -34, length: 8, maxHeight: 3.3, alongX: false, wallMat: altWallMat, rubbleMat: trimMat });
  addBrokenWall({ x: 20, z: 34, length: 8, maxHeight: 3.3, alongX: false, wallMat: altWallMat, rubbleMat: trimMat });

  // =========================================================================
  // 3. CARROS ESTACIONADOS E COBERTURAS DE RUA
  // =========================================================================
  addTacticalCar({ x: -14, z: -4, bodyColor: 0xb71c1c, rotateY: 0.25 });
  addTacticalCar({ x: 14, z: 24, bodyColor: 0x1565c0, rotateY: -0.45 });
  addTacticalCar({ x: -28, z: 26, bodyColor: 0xe65100, rotateY: 1.35 });
  addTacticalCar({ x: 32, z: -28, bodyColor: 0x37474f, rotateY: -1.15 });

  // =========================================================================
  // 4. CAIXOTES EMPILHADOS SUBÍVEIS NOS BOMBSITES A E B
  // =========================================================================
  // Bombsite A (Noroeste)
  addBox({ x: -34, y: 0, z: 4, w: 2.1, h: 1.5, d: 2.1, mat: crateMat, tag: 'crate_step' });
  addBox({ x: -34, y: 0, z: 6.3, w: 2.1, h: 2.6, d: 2.1, mat: crateMat, tag: 'crate_high' });
  addBox({ x: -24, y: 0, z: -4, w: 1.9, h: 1.5, d: 1.9, mat: crateMat, tag: 'crate_cover' });

  // Bombsite B (Sudeste)
  addBox({ x: 34, y: 0, z: -8, w: 2.2, h: 1.5, d: 2.2, mat: crateMat, tag: 'crate_step' });
  addBox({ x: 36.4, y: 0, z: -8, w: 2.2, h: 2.6, d: 2.2, mat: crateMat, tag: 'crate_high' });
  addBox({ x: 24, y: 0, z: -14, w: 2.0, h: 1.5, d: 2.0, mat: crateMat, tag: 'crate_cover' });

  // =========================================================================
  // 5. ELEMENTOS EXCLUSIVOS DE CADA MAPA
  // =========================================================================
  if (mapId === 'dust_mirage') {
    // Portas duplas azuis estilo Dust 2 no corredor da A e B
    addBox({ x: -42, y: 0, z: 4, w: 0.3, h: 3.6, d: 2.4, mat: metalMat, tag: 'dust_door' });
    addBox({ x: -37.2, y: 0, z: 4, w: 0.3, h: 3.6, d: 2.4, mat: metalMat, tag: 'dust_door' });
    // Torres/minaretes decorativos no horizonte interno
    for (const [tx, tz] of [[-46, -44], [46, -44], [-46, 44], [46, 44]]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.1, 10, 16), altWallMat);
      tower.position.set(tx, 5, tz);
      group.add(tower);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.0, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), metalMat);
      dome.position.set(tx, 10, tz);
      group.add(dome);
    }
  } else if (mapId === 'inferno_town') {
    // Fonte de pedra na praça + postes de luz
    const fountain = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.0, 0.9, 22), altWallMat);
    fountain.position.set(0, 0.45, 22);
    group.add(fountain);
    colliders.push({ minX: -2.8, maxX: 2.8, minY: 0, maxY: 0.9, minZ: 19.2, maxZ: 24.8, tag: 'fountain' });

    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(2.5, 2.5, 0.12, 22),
      new THREE.MeshStandardMaterial({ color: 0x2980b9, roughness: 0.15, metalness: 0.3 })
    );
    water.position.set(0, 0.88, 22);
    group.add(water);
  } else if (mapId === 'nuke_yard') {
    // Contêineres gigantes de 2 andares e silos
    addBox({ x: -12, y: 0, z: -38, w: 7.5, h: 2.9, d: 2.8, mat: altWallMat, tag: 'container_blue' });
    addBox({ x: -12, y: 2.9, z: -38, w: 7.5, h: 2.9, d: 2.8, mat: crateMat, tag: 'container_red_top' });
    addBox({ x: 12, y: 0, z: 38, w: 7.5, h: 2.9, d: 2.8, mat: crateMat, tag: 'container_red' });
  } else {
    // overpass_city: pilares de viaduto elevado cruzando o fundo do mapa
    for (const px of [-36, -12, 12, 36]) {
      addBox({ x: px, y: 0, z: -44, w: 2.6, h: 9.5, d: 2.6, mat: altWallMat, tag: 'viaduct_pillar' });
    }
    addBox({ x: 0, y: 8.5, z: -44, w: 112, h: 1.4, d: 6.5, mat: altWallMat, solid: false, tag: 'overpass_deck' });
  }

  /**
   * Calcula a altura exata do piso (chão, rampa, caixa, carro ou telhado) na posição (x, z),
   * permitindo que jogador e bots subam escadas, carros e telhados de verdade.
   */
  function getGroundHeightAt(x, z, currentY = 0) {
    let bestY = 0;

    // 1. Verifica rampas / escadas
    for (const r of ramps) {
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        let t = 0;
        if (r.direction === '+z') t = (z - r.minZ) / Math.max(0.01, r.maxZ - r.minZ);
        else if (r.direction === '-z') t = (r.maxZ - z) / Math.max(0.01, r.maxZ - r.minZ);
        else if (r.direction === '+x') t = (x - r.minX) / Math.max(0.01, r.maxX - r.minX);
        else t = (r.maxX - x) / Math.max(0.01, r.maxX - r.minX);
        t = THREE.MathUtils.clamp(t, 0, 1);
        const ry = r.yStart + (r.yEnd - r.yStart) * t;
        if (ry > bestY) bestY = ry;
      }
    }

    // 2. Verifica lajes, telhados, passarelas, caixotes e teto de carros
    for (const s of walkableSurfaces) {
      if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
        // Só sobe se já estiver perto da altura ou pulando/vindo da rampa
        if (s.topY <= currentY + 1.65 && s.topY > bestY) {
          bestY = s.topY;
        }
      }
    }

    return bestY;
  }

  const spawnPoints = {
    ct: [
      new THREE.Vector3(-18, 0, -48),
      new THREE.Vector3(-6, 0, -50),
      new THREE.Vector3(6, 0, -50),
      new THREE.Vector3(18, 0, -48),
    ],
    tr: [
      new THREE.Vector3(-18, 0, 48),
      new THREE.Vector3(-6, 0, 50),
      new THREE.Vector3(6, 0, 50),
      new THREE.Vector3(18, 0, 48),
    ],
  };

  const bombSites = {
    A: new THREE.Vector3(-31, 0, -2),
    B: new THREE.Vector3(31, 0, -2),
  };

  return {
    group,
    mapId,
    colliders,
    ramps,
    walkableSurfaces,
    getGroundHeightAt,
    spawnPoints,
    bombSites,
    atmosphere,
  };
}