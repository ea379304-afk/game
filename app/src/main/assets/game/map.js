import * as THREE from 'three';
import { buildMapNavMesh } from './navmesh.js';

export const MAPS_META = [
  {
    id: 'sandstone',
    name: 'SANDSTONE',
    subtitle: 'Deserto, Casas & Passarela',
    desc: 'Mapa grande 116m estilo Dust/Mirage: 3 casas entráveis com telhados e rampas, carros táticos, ruínas e portas azuis.',
    accent: '#f59e0b',
    sky: '#dcc49e',
    ground: '#d7be8e',
  },
  {
    id: 'rust',
    name: 'RUST',
    subtitle: 'Pátio Industrial & Silos',
    desc: 'Complexo industrial 116m com galpões entráveis, contêineres empilhados, silos, carros e passarela elevada.',
    accent: '#ef4444',
    sky: '#9ab3cc',
    ground: '#5b626b',
  },
  {
    id: 'province',
    name: 'PROVINCE',
    subtitle: 'Vila & Telhados de Terracota',
    desc: 'Vila estilo Inferno 116m com casas de dois andares, telhas cerâmicas, fonte na praça, carros e muros em ruínas.',
    accent: '#22c55e',
    sky: '#e8ba8c',
    ground: '#736d68',
  },
  {
    id: 'zone9',
    name: 'ZONE 9',
    subtitle: 'Complexo Bio-Reator',
    desc: 'Instalação tática 116m com casas blindadas entráveis, núcleo bio-reator, passarelas metálicas e carros militares.',
    accent: '#aeea00',
    sky: '#4b5a6b',
    ground: '#474f5c',
  },
  {
    id: 'breeze',
    name: 'BREEZE',
    subtitle: 'Posto Ártico & Ruínas',
    desc: 'Terreno ártico 116m com edificações subíveis, blocos glaciais, pilares de pedra, carros e linhas longas de sniper.',
    accent: '#38bdf8',
    sky: '#b5d6f2',
    ground: '#cbd9e6',
  },
  {
    id: 'sakura',
    name: 'SAKURA',
    subtitle: 'Vila Oriental & Portais Torii',
    desc: 'Pátio oriental 116m com casas entráveis de telhado rubro, portais Torii, cerejeiras, carros e muros quebrados.',
    accent: '#f472b6',
    sky: '#bfe6fc',
    ground: '#b8c7b0',
  },
  {
    id: 'training',
    name: 'TRAINING YARD',
    subtitle: 'Campo Urbano & Alvos',
    desc: 'Campo tático completo 116m com casas de invasão, rampas, passarela, carros de cobertura e alvos de precisão.',
    accent: '#eab308',
    sky: '#a6c8eb',
    ground: '#3f4348',
  },
];

/**
 * Gera texturas procedurais realistas (tijolos, estuque/pedra, asfalto rachado,
 * madeira de caixote, metal corrugado e telhas).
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
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = c2;
      ctx.globalAlpha = 0.32;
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
      ctx.fillStyle = 'rgba(240, 220, 140, 0.35)';
      for (let y = 0; y < 512; y += 64) {
        ctx.fillRect(250, y + 10, 12, 34);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function makeTargetTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 256);
  const rings = [
    [114, '#1e293b'],
    [88, '#f8fafc'],
    [62, '#dc2626'],
    [34, '#f8fafc'],
    [14, '#dc2626'],
  ];
  for (const [r, col] of rings) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSiteBadgeTex(letter, color) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.strokeStyle = color;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 128, 104, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(12, 16, 24, 0.58)';
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.font = 'bold 126px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 128, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Converte qualquer ID do seletor de modos/mapas da UI para o mapa CS correspondente.
 */
export function resolveCSMapId(rawId = 'sandstone') {
  const k = String(rawId || 'sandstone')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_');

  if (k.includes('province') || k.includes('inferno') || k.includes('vila') || k.includes('villa') || k.includes('italia')) {
    return 'inferno_town';
  }
  if (k.includes('rust') || k.includes('nuke') || k.includes('fabrica') || k.includes('industrial') || k.includes('train') || k.includes('porto')) {
    return 'nuke_yard';
  }
  if (k.includes('zone9') || k.includes('reactor') || k.includes('reator') || k.includes('bunker')) {
    return 'zone9_lab';
  }
  if (k.includes('breeze') || k.includes('arctic') || k.includes('neve') || k.includes('gelo')) {
    return 'breeze_arctic';
  }
  if (k.includes('sakura') || k.includes('templo') || k.includes('temple') || k.includes('torii')) {
    return 'sakura_village';
  }
  if (k.includes('training') || k.includes('treino') || k.includes('yard') || k.includes('tiro')) {
    return 'training_yard';
  }
  if (k.includes('overpass') || k.includes('urbano') || k.includes('cidade') || k.includes('favela') || k.includes('obra')) {
    return 'overpass_city';
  }
  return 'dust_mirage';
}

/**
 * Constrói mapas grandes estilo CS:GO / Standoff 2 (116m x 116m):
 * - Casas entráveis com portas abertas, janelas táticas, escadas/rampas e telhados subíveis
 * - Passarela elevada ligando o telhado central ao lado B com acesso por rampa
 * - Carros e vans 3D detalhados com rodas, vidros e para-choques (subíveis e com OBB real)
 * - Paredes quebradas / ruínas com escombros no chão e caixotes empilhados subíveis
 */
export function buildCSStyleMap(rawMapId = 'sandstone', gameMode = 'defuse') {
  const mapId = resolveCSMapId(rawMapId);
  const group = new THREE.Group();
  group.name = `cs_world_${mapId}`;

  const colliders = []; // { minX, maxX, minY, maxY, minZ, maxZ, cx, cz, halfW, halfD, rotY, cos, sin, tag }
  const meshObstacles = [];
  const walkableSurfaces = []; // { minX, maxX, minZ, maxZ, topY }
  const ramps = []; // { minX, maxX, minZ, maxZ, direction, yStart, yEnd }
  const coverSpots = [];
  const targets = [];
  const disposables = [];

  const track = (obj) => {
    disposables.push(obj);
    return obj;
  };

  const registerCoverAround = (x, z, offX, offZ, obsX = x, obsZ = z) => {
    coverSpots.push(
      { x: x + offX, z, obsX, obsZ },
      { x: x - offX, z, obsX, obsZ },
      { x, z: z + offZ, obsX, obsZ },
      { x, z: z - offZ, obsX, obsZ }
    );
  };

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
    raycastBlock = true,
    addCover = false,
    tag = 'structure',
    rx = 0,
    ry = 0,
    rz = 0,
  }) {
    const geo = track(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y + h / 2, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (raycastBlock) meshObstacles.push(mesh);

    if (solid && rx === 0 && ry === 0 && rz === 0) {
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minY: y,
        maxY: y + h,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        cx: x,
        cz: z,
        halfW: w / 2,
        halfD: d / 2,
        rotY: 0,
        cos: 1,
        sin: 0,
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
      if (addCover && y < 0.4 && h >= 0.9) {
        registerCoverAround(x, z, w / 2 + 1.25, d / 2 + 1.25, x, z);
      }
    }
    return mesh;
  }

  /**
   * Rampa / escada real subível (interpola Y contínuo em getGroundHeightAt e registra degraus sólidos às balas).
   */
  function addRamp({ x, z, width, length, yStart, yEnd, direction = '+z', mat, stepCount = 12 }) {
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

      const stepMesh = new THREE.Mesh(track(new THREE.BoxGeometry(sw, stepH, sd)), mat);
      stepMesh.position.set(sx, stepH / 2, sz);
      stepMesh.castShadow = true;
      stepMesh.receiveShadow = true;
      group.add(stepMesh);
      meshObstacles.push(stepMesh);
    }
  }

  /**
   * Parede quebrada / ruína com degraus irregulares e escombros no chão.
   */
  function addBrokenWall({ x, z, length = 7, maxHeight = 3.4, thickness = 0.75, alongX = true, wallMat, rubbleMat }) {
    const segments = 6;
    const segLen = length / segments;
    const heights = [maxHeight, maxHeight * 0.85, maxHeight * 0.45, maxHeight * 0.35, maxHeight * 0.75, maxHeight * 0.95];

    for (let i = 0; i < segments; i++) {
      const offset = (i - (segments - 1) / 2) * segLen;
      const sx = alongX ? x + offset : x;
      const sz = alongX ? z : z + offset;
      const w = alongX ? segLen : thickness;
      const d = alongX ? thickness : segLen;
      addBox({ x: sx, y: 0, z: sz, w, h: heights[i], d, mat: wallMat, addCover: i === 0 || i === segments - 1, tag: 'broken_wall' });
    }

    for (let j = 0; j < 5; j++) {
      const rx = x + (Math.random() - 0.5) * (alongX ? length * 0.7 : 2.2);
      const rz = z + (Math.random() - 0.5) * (alongX ? 2.2 : length * 0.7);
      const block = new THREE.Mesh(
        track(new THREE.DodecahedronGeometry(0.28 + Math.random() * 0.25, 0)),
        rubbleMat || wallMat
      );
      block.position.set(rx, 0.22, rz);
      block.rotation.set(Math.random(), Math.random(), Math.random());
      block.castShadow = true;
      block.receiveShadow = true;
      group.add(block);
    }
  }

  /**
   * Carro / Sedan tático 3D completo com rodas, cabines, vidros, faróis e OBB real (subível).
   */
  function addTacticalCar({ x, z, bodyColor = 0xb71c1c, rotateY = 0 }) {
    const carGroup = new THREE.Group();
    carGroup.position.set(x, 0, z);
    carGroup.rotation.y = rotateY;
    group.add(carGroup);

    const paintMat = track(new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.45, roughness: 0.35 }));
    const glassMat = track(new THREE.MeshStandardMaterial({ color: 0x1a2634, metalness: 0.85, roughness: 0.15 }));
    const tireMat = track(new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.85 }));
    const rimMat = track(new THREE.MeshStandardMaterial({ color: 0xcfd8dc, metalness: 0.8, roughness: 0.25 }));
    const bumperMat = track(new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.65 }));
    const headlightMat = track(new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));

    const chassis = new THREE.Mesh(track(new THREE.BoxGeometry(2.05, 0.65, 4.4)), paintMat);
    chassis.position.set(0, 0.62, 0);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    carGroup.add(chassis);
    meshObstacles.push(chassis);

    const cabin = new THREE.Mesh(track(new THREE.BoxGeometry(1.78, 0.62, 2.3)), paintMat);
    cabin.position.set(0, 1.22, -0.15);
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    carGroup.add(cabin);
    meshObstacles.push(cabin);

    const windshield = new THREE.Mesh(track(new THREE.BoxGeometry(1.66, 0.48, 2.36)), glassMat);
    windshield.position.set(0, 1.22, -0.15);
    carGroup.add(windshield);

    const fBumper = new THREE.Mesh(track(new THREE.BoxGeometry(2.12, 0.26, 0.32)), bumperMat);
    fBumper.position.set(0, 0.44, 2.24);
    carGroup.add(fBumper);

    const rBumper = new THREE.Mesh(track(new THREE.BoxGeometry(2.12, 0.26, 0.32)), bumperMat);
    rBumper.position.set(0, 0.44, -2.24);
    carGroup.add(rBumper);

    for (const hx of [-0.72, 0.72]) {
      const hl = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.14, 0.08)), headlightMat);
      hl.position.set(hx, 0.66, 2.21);
      carGroup.add(hl);
    }

    const tireGeo = track(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 18));
    const rimGeo = track(new THREE.CylinderGeometry(0.22, 0.22, 0.28, 12));
    for (const wx of [-0.98, 0.98]) {
      for (const wz of [-1.42, 1.42]) {
        const tire = new THREE.Mesh(tireGeo, tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.position.set(wx, 0.38, wz);
        carGroup.add(tire);

        const rim = new THREE.Mesh(rimGeo, rimMat);
        rim.rotation.z = Math.PI / 2;
        rim.position.set(wx, 0.38, wz);
        carGroup.add(rim);
      }
    }

    // Colisão OBB exata para jogador, bots e tiros + superfície subível rotacionada
    const cos = Math.cos(-rotateY);
    const sin = Math.sin(-rotateY);
    const absCos = Math.abs(Math.cos(rotateY));
    const absSin = Math.abs(Math.sin(rotateY));
    const halfW = 1.08;
    const halfD = 2.28;
    const aabbW = halfW * absCos + halfD * absSin;
    const aabbD = halfW * absSin + halfD * absCos;

    colliders.push({
      minX: x - aabbW,
      maxX: x + aabbW,
      minY: 0,
      maxY: 1.54,
      minZ: z - aabbD,
      maxZ: z + aabbD,
      cx: x,
      cz: z,
      halfW,
      halfD,
      rotY: rotateY,
      cos,
      sin,
      tag: 'car',
    });
    walkableSurfaces.push({
      minX: x - aabbW,
      maxX: x + aabbW,
      minZ: z - aabbD,
      maxZ: z + aabbD,
      cx: x,
      cz: z,
      halfW,
      halfD,
      cos,
      sin,
      rotY: rotateY,
      topY: 1.52,
    });
    registerCoverAround(x, z, aabbW + 1.15, aabbD + 1.15, x, z);
  }

  /**
   * Casa / Edificação tática de 2 níveis com:
   * - Portas abertas (frente e fundos) para atravessar por dentro
   * - Janelas recortadas para atirar
   * - Laje / Telhado plano acessível com parapeito/varanda e rampa sem bloquear portas/janelas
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
    catwalkRight = false,
  }) {
    const t = 0.55;
    const doorW = 2.7;
    const doorH = 2.6;
    const sideSegW = (w - doorW) / 2;

    // Parede frontal com porta larga no centro
    addBox({ x: x - (doorW / 2 + sideSegW / 2), y: 0, z: z + d / 2 - t / 2, w: sideSegW, h: wallH, d: t, mat: wallMat, addCover: true, tag: 'house_wall' });
    addBox({ x: x + (doorW / 2 + sideSegW / 2), y: 0, z: z + d / 2 - t / 2, w: sideSegW, h: wallH, d: t, mat: wallMat, addCover: true, tag: 'house_wall' });
    addBox({ x, y: doorH, z: z + d / 2 - t / 2, w: doorW, h: wallH - doorH, d: t, mat: trimMat, solid: false, tag: 'door_lintel' });

    // Parede traseira com saída aberta
    addBox({ x: x - (doorW / 2 + sideSegW / 2), y: 0, z: z - d / 2 + t / 2, w: sideSegW, h: wallH, d: t, mat: wallMat, addCover: true, tag: 'house_wall' });
    addBox({ x: x + (doorW / 2 + sideSegW / 2), y: 0, z: z - d / 2 + t / 2, w: sideSegW, h: wallH, d: t, mat: wallMat, addCover: true, tag: 'house_wall' });
    addBox({ x, y: doorH, z: z - d / 2 + t / 2, w: doorW, h: wallH - doorH, d: t, mat: trimMat, solid: false, tag: 'door_lintel' });

    // Parede esquerda com janela tática (peitoril 1.15m, abertura até 2.65m)
    const winW = 2.8;
    const sideWallD = (d - winW) / 2;
    addBox({ x: x - w / 2 + t / 2, y: 0, z: z - (winW / 2 + sideWallD / 2), w: t, h: wallH, d: sideWallD, mat: wallMat, addCover: true, tag: 'house_wall' });
    addBox({ x: x - w / 2 + t / 2, y: 0, z: z + (winW / 2 + sideWallD / 2), w: t, h: wallH, d: sideWallD, mat: wallMat, addCover: true, tag: 'house_wall' });
    addBox({ x: x - w / 2 + t / 2, y: 0, z, w: t, h: 1.15, d: winW, mat: wallMat, tag: 'window_sill' });
    addBox({ x: x - w / 2 + t / 2, y: 2.65, z, w: t, h: wallH - 2.65, d: winW, mat: trimMat, solid: false, tag: 'window_top' });

    // Parede direita com janela tática
    addBox({ x: x + w / 2 - t / 2, y: 0, z: z - (winW / 2 + sideWallD / 2), w: t, h: wallH, d: sideWallD, mat: wallMat, addCover: true, tag: 'house_wall' });
    addBox({ x: x + w / 2 - t / 2, y: 0, z: z + (winW / 2 + sideWallD / 2), w: t, h: wallH, d: sideWallD, mat: wallMat, addCover: true, tag: 'house_wall' });
    addBox({ x: x + w / 2 - t / 2, y: 0, z, w: t, h: 1.15, d: winW, mat: wallMat, tag: 'window_sill' });
    addBox({ x: x + w / 2 - t / 2, y: 2.65, z, w: t, h: wallH - 2.65, d: winW, mat: trimMat, solid: false, tag: 'window_top' });

    // Laje / Telhado plano subível
    const roofY = wallH;
    const slabH = 0.35;
    addBox({ x, y: roofY, z, w: w + 0.6, h: slabH, d: d + 0.6, mat: roofMat, tag: 'house_roof' });

    // Parapeitos com aberturas exatas para a rampa e passarela
    const railH = 0.95;
    const railY = roofY + slabH;
    const rampW = 2.6;

    // Parapeito frontal
    addBox({ x, y: railY, z: z + d / 2 + 0.1, w: w + 0.6, h: railH, d: 0.3, mat: trimMat, walkable: false, tag: 'roof_rail' });

    // Parapeito traseiro (se rampSide === 'back', deixa abertura à esquerda da porta)
    if (rampSide === 'back') {
      const rampCx = x - w * 0.28;
      const minRx = x - (w + 0.6) / 2;
      const maxRx = x + (w + 0.6) / 2;
      const gapL = rampCx - rampW / 2 - 0.1;
      const gapR = rampCx + rampW / 2 + 0.1;
      if (gapL - minRx > 0.4) {
        addBox({ x: (minRx + gapL) / 2, y: railY, z: z - d / 2 - 0.1, w: gapL - minRx, h: railH, d: 0.3, mat: trimMat, walkable: false, tag: 'roof_rail' });
      }
      if (maxRx - gapR > 0.4) {
        addBox({ x: (gapR + maxRx) / 2, y: railY, z: z - d / 2 - 0.1, w: maxRx - gapR, h: railH, d: 0.3, mat: trimMat, walkable: false, tag: 'roof_rail' });
      }
    } else {
      addBox({ x, y: railY, z: z - d / 2 - 0.1, w: w + 0.6, h: railH, d: 0.3, mat: trimMat, walkable: false, tag: 'roof_rail' });
    }

    // Parapeito esquerdo
    if (rampSide === 'left') {
      const rampCz = z - d * 0.28;
      const minRz = z - (d + 0.6) / 2;
      const maxRz = z + (d + 0.6) / 2;
      const gapF = rampCz - rampW / 2 - 0.1;
      const gapB = rampCz + rampW / 2 + 0.1;
      if (gapF - minRz > 0.4) {
        addBox({ x: x - w / 2 - 0.1, y: railY, z: (minRz + gapF) / 2, w: 0.3, h: railH, d: gapF - minRz, mat: trimMat, walkable: false, tag: 'roof_rail' });
      }
      if (maxRz - gapB > 0.4) {
        addBox({ x: x - w / 2 - 0.1, y: railY, z: (gapB + maxRz) / 2, w: 0.3, h: railH, d: maxRz - gapB, mat: trimMat, walkable: false, tag: 'roof_rail' });
      }
    } else {
      addBox({ x: x - w / 2 - 0.1, y: railY, z, w: 0.3, h: railH, d: d + 0.6, mat: trimMat, walkable: false, tag: 'roof_rail' });
    }

    // Parapeito direito (respeita rampa à direita OU passagem da passarela na Casa Central)
    if (rampSide === 'right' || catwalkRight) {
      const openCz = catwalkRight ? z : z + d * 0.28;
      const openW = catwalkRight ? 3.2 : rampW + 0.2;
      const minRz = z - (d + 0.6) / 2;
      const maxRz = z + (d + 0.6) / 2;
      const gapF = openCz - openW / 2;
      const gapB = openCz + openW / 2;
      if (gapF - minRz > 0.4) {
        addBox({ x: x + w / 2 + 0.1, y: railY, z: (minRz + gapF) / 2, w: 0.3, h: railH, d: gapF - minRz, mat: trimMat, walkable: false, tag: 'roof_rail' });
      }
      if (maxRz - gapB > 0.4) {
        addBox({ x: x + w / 2 + 0.1, y: railY, z: (gapB + maxRz) / 2, w: 0.3, h: railH, d: maxRz - gapB, mat: trimMat, walkable: false, tag: 'roof_rail' });
      }
    } else {
      addBox({ x: x + w / 2 + 0.1, y: railY, z, w: 0.3, h: railH, d: d + 0.6, mat: trimMat, walkable: false, tag: 'roof_rail' });
    }

    // Rampa externa alinhada à lateral da parede (deixando portas e janelas 100% livres)
    const topTarget = roofY + slabH;
    const rampLen = 7.2;
    if (rampSide === 'back') {
      addRamp({ x: x - w * 0.28, z: z - d / 2 - rampLen * 0.5 + 0.25, width: rampW, length: rampLen, yStart: 0, yEnd: topTarget, direction: '+z', mat: trimMat, stepCount: 15 });
    } else if (rampSide === 'left') {
      addRamp({ x: x - w / 2 - rampLen * 0.5 + 0.25, z: z - d * 0.28, width: rampW, length: rampLen, yStart: 0, yEnd: topTarget, direction: '+x', mat: trimMat, stepCount: 15 });
    } else if (rampSide === 'right') {
      addRamp({ x: x + w / 2 + rampLen * 0.5 - 0.25, z: z + d * 0.28, width: rampW, length: rampLen, yStart: 0, yEnd: topTarget, direction: '-x', mat: trimMat, stepCount: 15 });
    }
  }

  function addShootingTarget(x, z, rotY = 0) {
    const standMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 }));
    const boardMat = track(new THREE.MeshStandardMaterial({ map: track(makeTargetTex()), roughness: 0.5 }));
    const tGroup = new THREE.Group();
    tGroup.position.set(x, 0, z);
    tGroup.rotation.y = rotY;
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.11, 1.4, 10)), standMat);
    pole.position.y = 0.7;
    tGroup.add(pole);
    const board = new THREE.Mesh(track(new THREE.CylinderGeometry(0.68, 0.68, 0.12, 22)), boardMat);
    board.rotation.x = Math.PI / 2;
    board.position.y = 1.62;
    board.castShadow = true;
    tGroup.add(board);
    group.add(tGroup);
    meshObstacles.push(board);
    colliders.push({
      minX: x - 0.7, maxX: x + 0.7, minY: 0, maxY: 2.35, minZ: z - 0.35, maxZ: z + 0.35,
      cx: x, cz: z, halfW: 0.7, halfD: 0.35, rotY: 0, cos: 1, sin: 0, tag: 'target',
    });
    targets.push({ mesh: board, group: tGroup, baseZ: z });
  }

  function addToriiGate(x, z, width = 8.4, height = 5.4) {
    const redMat = track(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.48 }));
    const darkMat = track(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45 }));
    const pillarOff = width * 0.38;
    const legH = height - 0.9;
    for (const sx of [-pillarOff, pillarOff]) {
      const px = x + sx;
      const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.38, 0.48, legH, 16)), redMat);
      col.position.set(px, legH * 0.5, z);
      col.castShadow = true;
      col.receiveShadow = true;
      group.add(col);
      meshObstacles.push(col);
      colliders.push({
        minX: px - 0.55, maxX: px + 0.55, minY: 0, maxY: legH, minZ: z - 0.55, maxZ: z + 0.55,
        cx: px, cz: z, halfW: 0.55, halfD: 0.55, rotY: 0, cos: 1, sin: 0, tag: 'torii_pillar',
      });
      registerCoverAround(px, z, 1.35, 1.35, px, z);
    }
    addBox({ x, y: legH, z, w: width + 1.5, h: 0.52, d: 0.75, mat: redMat, walkable: false, tag: 'torii_beam' });
    addBox({ x, y: legH + 0.52, z, w: width + 2.2, h: 0.35, d: 0.96, mat: darkMat, walkable: false, tag: 'torii_cap' });
  }

  // Paletas, texturas e iluminação de cada mapa
  let atmosphere = {
    sky: 0xdcc49e,
    fog: 0xdcc49e,
    fogDensity: 0.0052,
    sunColor: 0xfff2d6,
    sunIntensity: 1.5,
    ambientColor: 0x8a7963,
    ambientIntensity: 0.85,
  };

  let groundMat, wallMat, altWallMat, roofMat, trimMat, crateMat, metalMat;

  if (mapId === 'dust_mirage') {
    const sandTex = track(makeMapTexture('desert_ground', '#d7be8e', '#bfa36e'));
    sandTex.repeat.set(28, 28);
    const sandstone = track(makeMapTexture('stone_wall', '#cfa870', '#b58d54', '#7a5c32'));
    sandstone.repeat.set(4, 2);
    const plaster = track(makeMapTexture('stone_wall', '#dfc194', '#c7a473', '#8c6d42'));
    plaster.repeat.set(4, 2);
    const wood = track(makeMapTexture('crate_wood', '#9c6b3b', '#5e3b1a'));

    groundMat = track(new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.92 }));
    wallMat = track(new THREE.MeshStandardMaterial({ map: sandstone, roughness: 0.84 }));
    altWallMat = track(new THREE.MeshStandardMaterial({ map: plaster, roughness: 0.82 }));
    roofMat = track(new THREE.MeshStandardMaterial({ color: 0xa68353, roughness: 0.85 }));
    trimMat = track(new THREE.MeshStandardMaterial({ color: 0x7a5630, roughness: 0.78 }));
    crateMat = track(new THREE.MeshStandardMaterial({ map: wood, roughness: 0.74 }));
    metalMat = track(new THREE.MeshStandardMaterial({ color: 0x2c5e8a, metalness: 0.45, roughness: 0.5 }));
  } else if (mapId === 'inferno_town') {
    atmosphere = {
      sky: 0xe8ba8c,
      fog: 0xdda87a,
      fogDensity: 0.005,
      sunColor: 0xffdcb8,
      sunIntensity: 1.48,
      ambientColor: 0x7d6252,
      ambientIntensity: 0.88,
    };
    const cobble = track(makeMapTexture('bricks', '#736d68', '#57524e', '#2f2c2a'));
    cobble.repeat.set(30, 30);
    const villaWall = track(makeMapTexture('bricks', '#d9885b', '#ba693e', '#6e3a1f'));
    villaWall.repeat.set(4, 2);
    const creamWall = track(makeMapTexture('stone_wall', '#e3cfa8', '#c9b185', '#7d6846'));
    creamWall.repeat.set(4, 2);
    const tiles = track(makeMapTexture('roof_tiles', '#9e3626', '#7a2518', '#3d100a'));
    tiles.repeat.set(4, 4);
    const barrel = track(makeMapTexture('crate_wood', '#7a4928', '#422410'));

    groundMat = track(new THREE.MeshStandardMaterial({ map: cobble, roughness: 0.86 }));
    wallMat = track(new THREE.MeshStandardMaterial({ map: villaWall, roughness: 0.8 }));
    altWallMat = track(new THREE.MeshStandardMaterial({ map: creamWall, roughness: 0.8 }));
    roofMat = track(new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.72 }));
    trimMat = track(new THREE.MeshStandardMaterial({ color: 0x543320, roughness: 0.75 }));
    crateMat = track(new THREE.MeshStandardMaterial({ map: barrel, roughness: 0.7 }));
    metalMat = track(new THREE.MeshStandardMaterial({ color: 0x3b4248, metalness: 0.55, roughness: 0.45 }));
  } else if (mapId === 'nuke_yard') {
    atmosphere = {
      sky: 0x9ab3cc,
      fog: 0x9ab3cc,
      fogDensity: 0.0046,
      sunColor: 0xf2f7ff,
      sunIntensity: 1.45,
      ambientColor: 0x617285,
      ambientIntensity: 0.9,
    };
    const concrete = track(makeMapTexture('road_asphalt', '#5b626b', '#434952'));
    concrete.repeat.set(28, 28);
    const steelPanel = track(makeMapTexture('corrugated', '#cfd6de', '#99a4b0'));
    steelPanel.repeat.set(5, 2);
    const blueContainer = track(makeMapTexture('corrugated', '#1f5b96', '#133b63'));
    const redContainer = track(makeMapTexture('corrugated', '#a32626', '#6e1616'));

    groundMat = track(new THREE.MeshStandardMaterial({ map: concrete, roughness: 0.78 }));
    wallMat = track(new THREE.MeshStandardMaterial({ map: steelPanel, metalness: 0.35, roughness: 0.48 }));
    altWallMat = track(new THREE.MeshStandardMaterial({ map: blueContainer, metalness: 0.45, roughness: 0.42 }));
    roofMat = track(new THREE.MeshStandardMaterial({ color: 0x455a64, metalness: 0.5, roughness: 0.45 }));
    trimMat = track(new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.45 }));
    crateMat = track(new THREE.MeshStandardMaterial({ map: redContainer, metalness: 0.45, roughness: 0.42 }));
    metalMat = track(new THREE.MeshStandardMaterial({ color: 0x263238, metalness: 0.75, roughness: 0.35 }));
  } else if (mapId === 'zone9_lab') {
    atmosphere = {
      sky: 0x3f4d5e,
      fog: 0x465466,
      fogDensity: 0.0054,
      sunColor: 0xe0f2fe,
      sunIntensity: 1.38,
      ambientColor: 0x697c94,
      ambientIntensity: 0.9,
    };
    const bunkerAsphalt = track(makeMapTexture('road_asphalt', '#474f5c', '#303742'));
    bunkerAsphalt.repeat.set(28, 28);
    const darkBrick = track(makeMapTexture('bricks', '#4c5769', '#323a47', '#1c2129'));
    darkBrick.repeat.set(4, 2);
    const steelPanel = track(makeMapTexture('corrugated', '#5f6f85', '#3e4a5c'));
    steelPanel.repeat.set(4, 2);
    const hazardWood = track(makeMapTexture('crate_wood', '#4a5568', '#1e293b'));

    groundMat = track(new THREE.MeshStandardMaterial({ map: bunkerAsphalt, roughness: 0.82 }));
    wallMat = track(new THREE.MeshStandardMaterial({ map: darkBrick, roughness: 0.75 }));
    altWallMat = track(new THREE.MeshStandardMaterial({ map: steelPanel, metalness: 0.42, roughness: 0.45 }));
    roofMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.45, roughness: 0.5 }));
    trimMat = track(new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.42 }));
    crateMat = track(new THREE.MeshStandardMaterial({ map: hazardWood, roughness: 0.68 }));
    metalMat = track(new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.6, roughness: 0.35 }));
  } else if (mapId === 'breeze_arctic') {
    atmosphere = {
      sky: 0xb5d6f2,
      fog: 0xcbe3f7,
      fogDensity: 0.0044,
      sunColor: 0xffffff,
      sunIntensity: 1.56,
      ambientColor: 0x99b8d4,
      ambientIntensity: 0.9,
    };
    const snowGround = track(makeMapTexture('desert_ground', '#d6e2ed', '#b8cbe0'));
    snowGround.repeat.set(28, 28);
    const frostStone = track(makeMapTexture('stone_wall', '#c4d0de', '#8f9eb0', '#5a6a7d'));
    frostStone.repeat.set(4, 2);
    const slateBrick = track(makeMapTexture('bricks', '#9db0c4', '#7b90a6', '#46586b'));
    slateBrick.repeat.set(4, 2);
    const timber = track(makeMapTexture('crate_wood', '#708296', '#334155'));

    groundMat = track(new THREE.MeshStandardMaterial({ map: snowGround, roughness: 0.84 }));
    wallMat = track(new THREE.MeshStandardMaterial({ map: frostStone, roughness: 0.78 }));
    altWallMat = track(new THREE.MeshStandardMaterial({ map: slateBrick, roughness: 0.76 }));
    roofMat = track(new THREE.MeshStandardMaterial({ color: 0x7c96b0, roughness: 0.72 }));
    trimMat = track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.48 }));
    crateMat = track(new THREE.MeshStandardMaterial({ map: timber, roughness: 0.7 }));
    metalMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.55, roughness: 0.42 }));
  } else if (mapId === 'sakura_village') {
    atmosphere = {
      sky: 0xbfe6fc,
      fog: 0xf5dbe9,
      fogDensity: 0.0046,
      sunColor: 0xfff5f7,
      sunIntensity: 1.52,
      ambientColor: 0xa39bb0,
      ambientIntensity: 0.86,
    };
    const gardenStone = track(makeMapTexture('bricks', '#b8c7b0', '#8fa186', '#56634e'));
    gardenStone.repeat.set(28, 28);
    const templePlaster = track(makeMapTexture('stone_wall', '#e8e2dc', '#c7bfb5', '#786e65'));
    templePlaster.repeat.set(4, 2);
    const cedarBrick = track(makeMapTexture('bricks', '#a6534b', '#803932', '#421915'));
    cedarBrick.repeat.set(4, 2);
    const tiles = track(makeMapTexture('roof_tiles', '#991b1b', '#7f1d1d', '#3b0707'));
    tiles.repeat.set(4, 4);
    const wood = track(makeMapTexture('crate_wood', '#8a5630', '#4d2c15'));

    groundMat = track(new THREE.MeshStandardMaterial({ map: gardenStone, roughness: 0.86 }));
    wallMat = track(new THREE.MeshStandardMaterial({ map: templePlaster, roughness: 0.8 }));
    altWallMat = track(new THREE.MeshStandardMaterial({ map: cedarBrick, roughness: 0.78 }));
    roofMat = track(new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.7 }));
    trimMat = track(new THREE.MeshStandardMaterial({ color: 0x6b281e, roughness: 0.65 }));
    crateMat = track(new THREE.MeshStandardMaterial({ map: wood, roughness: 0.72 }));
    metalMat = track(new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.55, roughness: 0.45 }));
  } else {
    // training_yard & overpass_city
    atmosphere = {
      sky: 0xa6c8eb,
      fog: 0xb8d4f0,
      fogDensity: 0.0045,
      sunColor: 0xffffff,
      sunIntensity: 1.55,
      ambientColor: 0x6b7c8c,
      ambientIntensity: 0.85,
    };
    const asphalt = track(makeMapTexture('road_asphalt', '#3f4348', '#2b2e33'));
    asphalt.repeat.set(28, 28);
    const urbanBrick = track(makeMapTexture('bricks', '#9c5243', '#7a3c30', '#3d1c16'));
    urbanBrick.repeat.set(4, 2);
    const concreteWall = track(makeMapTexture('stone_wall', '#9fa5ab', '#7d838a', '#494d52'));
    concreteWall.repeat.set(4, 2);
    const wood = track(makeMapTexture('crate_wood', '#a37644', '#634422'));

    groundMat = track(new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.85 }));
    wallMat = track(new THREE.MeshStandardMaterial({ map: urbanBrick, roughness: 0.8 }));
    altWallMat = track(new THREE.MeshStandardMaterial({ map: concreteWall, roughness: 0.78 }));
    roofMat = track(new THREE.MeshStandardMaterial({ color: 0x5c636a, roughness: 0.8 }));
    trimMat = track(new THREE.MeshStandardMaterial({ color: mapId === 'training_yard' ? 0xeab308 : 0xd97724, roughness: 0.5 }));
    crateMat = track(new THREE.MeshStandardMaterial({ map: wood, roughness: 0.75 }));
    metalMat = track(new THREE.MeshStandardMaterial({ color: 0x37474f, metalness: 0.65, roughness: 0.4 }));
  }

  // Terreno grande (116m x 116m)
  const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(116, 116)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);
  meshObstacles.push(ground);

  // Limites externos retangulares (-57..+57)
  addBox({ x: 0, y: 0, z: -57, w: 116, h: 7.5, d: 2, mat: wallMat, walkable: false, tag: 'outer_north' });
  addBox({ x: 0, y: 0, z: 57, w: 116, h: 7.5, d: 2, mat: wallMat, walkable: false, tag: 'outer_south' });
  addBox({ x: -57, y: 0, z: 0, w: 2, h: 7.5, d: 116, mat: altWallMat, walkable: false, tag: 'outer_west' });
  addBox({ x: 57, y: 0, z: 0, w: 2, h: 7.5, d: 116, mat: altWallMat, walkable: false, tag: 'outer_east' });

  // =========================================================================
  // 1. CASAS ENTRÁVEIS COM VARANDAS E TELHADOS ACESSÍVEIS (3 PONTOS DO MAPA)
  // =========================================================================
  // Casa Central / Varanda do Meio (com abertura para a passarela do lado direito)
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
    catwalkRight: true,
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

  // Passarela elevada ligando o telhado da Casa Central ao lado B + rampa livre na extremidade direita
  addBox({ x: 14.5, y: 3.7, z: -4, w: 17, h: 0.35, d: 3.2, mat: roofMat, tag: 'catwalk_bridge' });
  addBox({ x: 13.7, y: 4.05, z: -2.55, w: 15.4, h: 0.85, d: 0.25, mat: trimMat, walkable: false, tag: 'catwalk_rail' });
  addBox({ x: 14.5, y: 4.05, z: -5.45, w: 17, h: 0.85, d: 0.25, mat: trimMat, walkable: false, tag: 'catwalk_rail' });
  addRamp({ x: 23, z: 1.4, width: 2.8, length: 7.7, yStart: 0, yEnd: 4.05, direction: '-z', mat: trimMat, stepCount: 16 });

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
  addBox({ x: -34, y: 0, z: 4, w: 2.1, h: 1.5, d: 2.1, mat: crateMat, addCover: true, tag: 'crate_step' });
  addBox({ x: -34, y: 0, z: 6.3, w: 2.1, h: 2.6, d: 2.1, mat: crateMat, addCover: true, tag: 'crate_high' });
  addBox({ x: -24, y: 0, z: -4, w: 1.9, h: 1.5, d: 1.9, mat: crateMat, addCover: true, tag: 'crate_cover' });

  addBox({ x: 34, y: 0, z: -8, w: 2.2, h: 1.5, d: 2.2, mat: crateMat, addCover: true, tag: 'crate_step' });
  addBox({ x: 36.4, y: 0, z: -8, w: 2.2, h: 2.6, d: 2.2, mat: crateMat, addCover: true, tag: 'crate_high' });
  addBox({ x: 24, y: 0, z: -14, w: 2.0, h: 1.5, d: 2.0, mat: crateMat, addCover: true, tag: 'crate_cover' });

  // =========================================================================
  // 5. ELEMENTOS EXCLUSIVOS DE CADA MAPA E MODO
  // =========================================================================
  if (mapId === 'dust_mirage') {
    addBox({ x: -42, y: 0, z: 4, w: 0.35, h: 3.6, d: 2.4, mat: metalMat, addCover: true, tag: 'dust_door' });
    addBox({ x: -37.2, y: 0, z: 4, w: 0.35, h: 3.6, d: 2.4, mat: metalMat, addCover: true, tag: 'dust_door' });
    for (const [tx, tz] of [[-46, -44], [46, -44], [-46, 44], [46, 44]]) {
      const tower = new THREE.Mesh(track(new THREE.CylinderGeometry(1.8, 2.1, 10, 16)), altWallMat);
      tower.position.set(tx, 5, tz);
      tower.castShadow = true;
      tower.receiveShadow = true;
      group.add(tower);
      meshObstacles.push(tower);
      colliders.push({
        minX: tx - 2.1, maxX: tx + 2.1, minY: 0, maxY: 10, minZ: tz - 2.1, maxZ: tz + 2.1,
        cx: tx, cz: tz, halfW: 2.1, halfD: 2.1, rotY: 0, cos: 1, sin: 0, tag: 'tower',
      });
      const dome = new THREE.Mesh(track(new THREE.SphereGeometry(2.0, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)), metalMat);
      dome.position.set(tx, 10, tz);
      group.add(dome);
    }
  } else if (mapId === 'inferno_town') {
    const fountain = new THREE.Mesh(track(new THREE.CylinderGeometry(2.8, 3.0, 0.9, 22)), altWallMat);
    fountain.position.set(0, 0.45, 22);
    fountain.castShadow = true;
    fountain.receiveShadow = true;
    group.add(fountain);
    meshObstacles.push(fountain);
    colliders.push({
      minX: -2.9, maxX: 2.9, minY: 0, maxY: 0.92, minZ: 19.1, maxZ: 24.9,
      cx: 0, cz: 22, halfW: 2.9, halfD: 2.9, rotY: 0, cos: 1, sin: 0, tag: 'fountain',
    });
    walkableSurfaces.push({ minX: -2.8, maxX: 2.8, minZ: 19.2, maxZ: 24.8, topY: 0.9 });
    registerCoverAround(0, 22, 3.8, 3.8, 0, 22);

    const water = new THREE.Mesh(
      track(new THREE.CylinderGeometry(2.5, 2.5, 0.12, 22)),
      track(new THREE.MeshStandardMaterial({ color: 0x2980b9, roughness: 0.15, metalness: 0.3 }))
    );
    water.position.set(0, 0.88, 22);
    group.add(water);
  } else if (mapId === 'nuke_yard') {
    addBox({ x: -12, y: 0, z: -38, w: 7.5, h: 2.9, d: 2.8, mat: altWallMat, addCover: true, tag: 'container_blue' });
    addBox({ x: -12, y: 2.9, z: -38, w: 7.5, h: 2.9, d: 2.8, mat: crateMat, tag: 'container_red_top' });
    addBox({ x: 12, y: 0, z: 38, w: 7.5, h: 2.9, d: 2.8, mat: crateMat, addCover: true, tag: 'container_red' });
  } else if (mapId === 'zone9_lab') {
    const reactor = new THREE.Mesh(track(new THREE.CylinderGeometry(2.5, 2.7, 6.0, 22)), metalMat);
    reactor.position.set(0, 3.0, 22);
    reactor.castShadow = true;
    reactor.receiveShadow = true;
    group.add(reactor);
    meshObstacles.push(reactor);
    colliders.push({
      minX: -2.7, maxX: 2.7, minY: 0, maxY: 6.0, minZ: 19.3, maxZ: 24.7,
      cx: 0, cz: 22, halfW: 2.7, halfD: 2.7, rotY: 0, cos: 1, sin: 0, tag: 'reactor',
    });
    registerCoverAround(0, 22, 3.6, 3.6, 0, 22);

    const glowRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(2.85, 0.18, 10, 28)),
      track(new THREE.MeshBasicMaterial({ color: 0xaeea00 }))
    );
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.set(0, 2.5, 22);
    group.add(glowRing);

    addBox({ x: -14, y: 0, z: -36, w: 6.8, h: 2.7, d: 2.6, mat: altWallMat, addCover: true, tag: 'container_lab' });
    addBox({ x: 14, y: 0, z: 36, w: 6.8, h: 2.7, d: 2.6, mat: altWallMat, addCover: true, tag: 'container_lab' });
  } else if (mapId === 'breeze_arctic') {
    const iceMat = track(new THREE.MeshStandardMaterial({ color: 0xbfe0f5, roughness: 0.38, metalness: 0.12 }));
    for (const [px, pz] of [[-12, 24], [12, 24], [-14, -28], [14, -28]]) {
      addBox({ x: px, y: 0, z: pz, w: 2.2, h: 6.0, d: 2.2, mat: wallMat, addCover: true, tag: 'ruin_pillar' });
    }
    addBox({ x: 0, y: 0, z: 22, w: 4.2, h: 1.45, d: 2.0, mat: iceMat, addCover: true, tag: 'glacier_cover' });
  } else if (mapId === 'sakura_village') {
    addToriiGate(0, 20, 8.6, 5.4);
    addToriiGate(-31, 6, 7.6, 5.0);
    addToriiGate(31, -12, 7.6, 5.0);
    const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x5c3d24, roughness: 0.9 }));
    const blossomMat = track(new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.78 }));
    for (const [tx, tz] of [[-44, -36], [44, -36], [-44, 36], [44, 36]]) {
      const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.46, 4.2, 10)), trunkMat);
      trunk.position.set(tx, 2.1, tz);
      trunk.castShadow = true;
      group.add(trunk);
      meshObstacles.push(trunk);
      const crown = new THREE.Mesh(track(new THREE.SphereGeometry(2.6, 12, 10)), blossomMat);
      crown.scale.set(1.25, 0.72, 1.25);
      crown.position.set(tx, 4.9, tz);
      crown.castShadow = true;
      group.add(crown);
      colliders.push({
        minX: tx - 0.6, maxX: tx + 0.6, minY: 0, maxY: 5.0, minZ: tz - 0.6, maxZ: tz + 0.6,
        cx: tx, cz: tz, halfW: 0.6, halfD: 0.6, rotY: 0, cos: 1, sin: 0, tag: 'sakura_tree',
      });
    }
  } else if (mapId === 'training_yard') {
    addBox({ x: -12, y: 0, z: -38, w: 6.5, h: 2.6, d: 2.4, mat: trimMat, addCover: true, tag: 'training_container' });
    addShootingTarget(-8, -28, 0);
    addShootingTarget(0, -32, 0);
    addShootingTarget(8, -28, 0);
    addShootingTarget(-31, -30, 0.25);
    addShootingTarget(31, -30, -0.25);
    addShootingTarget(-40, 14, 0);
  } else {
    // overpass_city: pilares de viaduto elevado cruzando o fundo do mapa
    for (const px of [-36, -12, 12, 36]) {
      addBox({ x: px, y: 0, z: -44, w: 2.6, h: 9.5, d: 2.6, mat: altWallMat, addCover: true, tag: 'viaduct_pillar' });
    }
    addBox({ x: 0, y: 8.5, z: -44, w: 112, h: 1.4, d: 6.5, mat: altWallMat, solid: false, tag: 'overpass_deck' });
  }

  if (gameMode === 'training' && mapId !== 'training_yard') {
    addShootingTarget(-8, -28, 0);
    addShootingTarget(0, -32, 0);
    addShootingTarget(8, -28, 0);
    addShootingTarget(-31, -30, 0.25);
    addShootingTarget(31, -30, -0.25);
  }

  // Modo Wingman 2v2 bloqueia acesso ao lado B para concentrar combate em Meio e Site A
  if (gameMode === 'wingman') {
    addBox({ x: 22, y: 0, z: 10, w: 2.2, h: 3.4, d: 10.0, mat: trimMat, walkable: false, tag: 'wingman_block' });
    addBox({ x: 18, y: 0, z: -22, w: 12.0, h: 3.4, d: 2.2, mat: trimMat, walkable: false, tag: 'wingman_block' });
  }

  /**
   * Calcula a altura exata do piso (chão, rampa, caixa, carro ou telhado) na posição (x, z),
   * permitindo que jogador e bots subam escadas, carros e telhados de verdade.
   */
  function getGroundHeightAt(x, z, currentY = 0) {
    let bestY = 0;

    // 1. Rampas / escadas contínuas
    for (let i = 0; i < ramps.length; i++) {
      const r = ramps[i];
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        let t = 0;
        if (r.direction === '+z') t = (z - r.minZ) / Math.max(0.01, r.maxZ - r.minZ);
        else if (r.direction === '-z') t = (r.maxZ - z) / Math.max(0.01, r.maxZ - r.minZ);
        else if (r.direction === '+x') t = (x - r.minX) / Math.max(0.01, r.maxX - r.minX);
        else t = (r.maxX - x) / Math.max(0.01, r.maxX - r.minX);
        t = THREE.MathUtils.clamp(t, 0, 1);
        const ry = r.yStart + (r.yEnd - r.yStart) * t;
        if (ry <= currentY + 1.05 && ry > bestY) {
          bestY = ry;
        }
      }
    }

    // 2. Lajes, telhados, passarelas, caixotes e teto de carros (incluindo OBB rotacionado)
    for (let i = 0; i < walkableSurfaces.length; i++) {
      const s = walkableSurfaces[i];
      if (s.topY > currentY + 0.65 || s.topY <= bestY) continue;
      if (s.rotY !== undefined && s.cx !== undefined) {
        const dx = x - s.cx;
        const dz = z - s.cz;
        const lx = dx * s.cos - dz * s.sin;
        const lz = dx * s.sin + dz * s.cos;
        if (Math.abs(lx) <= s.halfW + 0.15 && Math.abs(lz) <= s.halfD + 0.15) {
          bestY = s.topY;
        }
      } else if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
        bestY = s.topY;
      }
    }

    return bestY;
  }

  // 10 spawns desobstruídos por time nas bases CT e TR (z = ±47..-51)
  const spawnPoints = {
    ct: [
      new THREE.Vector3(-22, 0, -47.5),
      new THREE.Vector3(-11, 0, -49.5),
      new THREE.Vector3(0, 0, -50.0),
      new THREE.Vector3(11, 0, -49.5),
      new THREE.Vector3(22, 0, -47.5),
      new THREE.Vector3(-22, 0, -51.5),
      new THREE.Vector3(-11, 0, -52.5),
      new THREE.Vector3(0, 0, -52.5),
      new THREE.Vector3(11, 0, -52.5),
      new THREE.Vector3(22, 0, -51.5),
    ],
    tr: [
      new THREE.Vector3(-22, 0, 47.5),
      new THREE.Vector3(-11, 0, 49.5),
      new THREE.Vector3(0, 0, 50.0),
      new THREE.Vector3(11, 0, 49.5),
      new THREE.Vector3(22, 0, 47.5),
      new THREE.Vector3(-22, 0, 51.5),
      new THREE.Vector3(-11, 0, 52.5),
      new THREE.Vector3(0, 0, 52.5),
      new THREE.Vector3(11, 0, 52.5),
      new THREE.Vector3(22, 0, 51.5),
    ],
  };

  const bombSites = {
    A: new THREE.Vector3(-31, 0, -2),
    B: new THREE.Vector3(31, 0, -2),
  };

  const addSiteMarker = (id, x, z, radius, colorHex) => {
    const badgeTex = track(makeSiteBadgeTex(id, id === 'A' ? '#f59e0b' : '#38bdf8'));
    const y = getGroundHeightAt(x, z, 2) + 0.04;
    const decal = new THREE.Mesh(
      track(new THREE.PlaneGeometry(4.2, 4.2)),
      track(new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true, opacity: 0.92, depthWrite: false }))
    );
    decal.rotation.x = -Math.PI / 2;
    decal.position.set(x, y, z);
    group.add(decal);

    const ring = new THREE.Mesh(
      track(new THREE.RingGeometry(radius - 0.16, radius, 42)),
      track(new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }))
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.01, z);
    group.add(ring);
  };

  if (gameMode === 'defuse') {
    addSiteMarker('A', bombSites.A.x, bombSites.A.z, 5.8, 0xf59e0b);
    addSiteMarker('B', bombSites.B.x, bombSites.B.z, 5.8, 0x38bdf8);
  } else if (gameMode === 'wingman') {
    addSiteMarker('A', bombSites.A.x, bombSites.A.z, 5.8, 0xf59e0b);
  }

  return {
    group,
    mapId,
    colliders,
    meshObstacles,
    ramps,
    walkableSurfaces,
    coverSpots,
    targets,
    getGroundHeightAt,
    getGroundHeight: getGroundHeightAt,
    spawnPoints,
    bombSites,
    atmosphere,
    dispose() {
      for (const d of disposables) {
        if (d && typeof d.dispose === 'function') d.dispose();
      }
    },
  };
}

/**
 * Monta o mapa 116m x 116m na cena, aplica atmosfera/luz, gera NavMesh e expõe o contrato completo da partida.
 */
export function buildMap(scene, mapId = 'sandstone', gameMode = 'defuse') {
  const csMap = buildCSStyleMap(mapId, gameMode);
  const {
    group,
    mapId: resolvedKey,
    colliders,
    meshObstacles,
    ramps,
    walkableSurfaces,
    coverSpots,
    targets,
    getGroundHeightAt,
    spawnPoints,
    bombSites,
    atmosphere,
  } = csMap;

  scene.add(group);

  scene.background = new THREE.Color(atmosphere.sky);
  scene.fog = new THREE.FogExp2(atmosphere.fog, atmosphere.fogDensity);

  const hemi = new THREE.HemisphereLight(
    atmosphere.sky,
    atmosphere.ambientColor,
    atmosphere.ambientIntensity
  );
  group.add(hemi);

  const sun = new THREE.DirectionalLight(atmosphere.sunColor, atmosphere.sunIntensity);
  sun.position.set(42, 76, -34);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 8;
  sun.shadow.camera.far = 220;
  sun.shadow.camera.left = -64;
  sun.shadow.camera.right = 64;
  sun.shadow.camera.top = 64;
  sun.shadow.camera.bottom = -64;
  sun.shadow.bias = -0.0005;
  group.add(sun);

  const spawns = {
    T: spawnPoints.tr.map((v) => ({ x: v.x, z: v.z })),
    CT: spawnPoints.ct.map((v) => ({ x: v.x, z: v.z })),
  };

  const sites = {
    A: { id: 'A', name: 'Bomb Site A', x: bombSites.A.x, z: bombSites.A.z, radius: 5.8, color: 0xf59e0b },
    B: { id: 'B', name: 'Bomb Site B', x: bombSites.B.x, z: bombSites.B.z, radius: 5.8, color: 0x38bdf8 },
  };

  const waypoints = {
    t_mid: { x: 0, z: 30.0 },
    mid_center: { x: 0, z: 7.0 },
    ct_mid: { x: 0, z: -26.0 },
    a_entry: { x: -31.0, z: 32.0 },
    a_lane: { x: -31.0, z: 10.0 },
    site_a: { x: sites.A.x, z: sites.A.z },
    site_a_ct: { x: -31.0, z: -32.0 },
    b_entry: { x: 31.0, z: 32.0 },
    b_lane: { x: 31.0, z: 22.0 },
    site_b: { x: sites.B.x, z: sites.B.z },
    site_b_ct: { x: 31.0, z: -36.0 },
  };

  const halfExtent = 56;

  // Filtrar pontos de cobertura válidos
  const validCoverSpots = [];
  const boundLim = halfExtent - 1.5;
  for (let i = 0; i < coverSpots.length; i++) {
    const sp = coverSpots[i];
    if (Math.abs(sp.x) > boundLim || Math.abs(sp.z) > boundLim) continue;
    let blocked = false;
    for (let j = 0; j < colliders.length; j++) {
      const c = colliders[j];
      if (c.minY >= 1.4 || c.maxY <= 0.35) continue;
      if (
        sp.x > c.minX - 0.55 && sp.x < c.maxX + 0.55 &&
        sp.z > c.minZ - 0.55 && sp.z < c.maxZ + 0.55
      ) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;
    let dup = false;
    for (let k = 0; k < validCoverSpots.length; k++) {
      const ex = validCoverSpots[k];
      if ((ex.x - sp.x) ** 2 + (ex.z - sp.z) ** 2 < 2.4) {
        dup = true;
        break;
      }
    }
    if (!dup) {
      validCoverSpots.push({
        x: sp.x,
        z: sp.z,
        y: getGroundHeightAt(sp.x, sp.z, 2.0),
        obsX: sp.obsX ?? sp.x,
        obsZ: sp.obsZ ?? sp.z,
      });
    }
  }

  const navMesh = buildMapNavMesh({
    colliders,
    spawns,
    sites,
    waypoints,
    halfExtent,
    getGroundHeight: getGroundHeightAt,
  });

  return {
    id: mapId,
    mapKey: resolvedKey,
    group,
    colliders,
    meshObstacles,
    ramps,
    walkableSurfaces,
    floors: walkableSurfaces,
    spawns,
    spawnPoints,
    sites,
    bombSites,
    waypoints,
    wpMap: waypoints,
    coverSpots: validCoverSpots,
    navMesh,
    targets,
    atmosphere,
    lighting: atmosphere,
    halfExtent,
    getGroundHeightAt,
    getGroundHeight: getGroundHeightAt,
    getZoneName(x, z) {
      if (Math.hypot(x - sites.A.x, z - sites.A.z) < 10.5) return 'BOMB SITE A';
      if (gameMode !== 'wingman' && Math.hypot(x - sites.B.x, z - sites.B.z) < 10.5) return 'BOMB SITE B';
      if (Math.abs(x) < 6.5 && z >= -9.5 && z <= 1.5) return 'CASA CENTRAL';
      if (x >= 5.5 && x <= 23.5 && z >= -6 && z <= -2) return 'PASSARELA';
      if (z > 32) return 'BASE TR';
      if (z < -32) return 'BASE CT';
      if (Math.abs(x) <= 15) return 'MEIO';
      return x < -15 ? 'ROTA A' : 'ROTA B';
    },
    dispose() {
      scene.remove(group);
      navMesh?.dispose();
      csMap.dispose();
    },
  };
}

// =========================================================================
// ILLUSTRATIVE MAP PREVIEW RENDERER FOR LOBBY CARDS
// =========================================================================
export function renderMapPreviewCanvas(mapId, canvas) {
  if (!canvas) return;
  const meta = MAPS_META.find((m) => m.id === mapId) || MAPS_META[0];
  const mapKey = resolveCSMapId(mapId);
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.68);
  skyGrad.addColorStop(0, '#0f172a');
  skyGrad.addColorStop(0.42, meta.sky);
  skyGrad.addColorStop(1, meta.ground);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  const gGrad = ctx.createLinearGradient(0, h * 0.62, 0, h);
  gGrad.addColorStop(0, meta.ground);
  gGrad.addColorStop(1, '#11161f');
  ctx.fillStyle = gGrad;
  ctx.fillRect(0, h * 0.62, w, h * 0.38);

  // Casa central + passarela + carro tático no preview
  const houseColor =
    mapKey === 'inferno_town' ? '#d9885b' :
    mapKey === 'nuke_yard' ? '#cfd6de' :
    mapKey === 'zone9_lab' ? '#4c5769' :
    mapKey === 'breeze_arctic' ? '#c4d0de' :
    mapKey === 'sakura_village' ? '#e8e2dc' :
    mapKey === 'training_yard' ? '#9c5243' :
    '#cfa870';

  const roofColor =
    mapKey === 'inferno_town' || mapKey === 'sakura_village' ? '#991b1b' :
    mapKey === 'nuke_yard' ? '#455a64' :
    mapKey === 'zone9_lab' ? '#84cc16' :
    mapKey === 'breeze_arctic' ? '#38bdf8' :
    '#7a5630';

  // Casa principal esquerda
  ctx.fillStyle = houseColor;
  ctx.fillRect(w * 0.12, h * 0.28, w * 0.34, h * 0.44);
  ctx.fillStyle = roofColor;
  ctx.fillRect(w * 0.10, h * 0.25, w * 0.38, 7);
  // Porta e janela
  ctx.fillStyle = '#18181b';
  ctx.fillRect(w * 0.26, h * 0.46, 16, h * 0.26);
  ctx.fillRect(w * 0.16, h * 0.38, 12, 14);

  // Passarela elevada
  ctx.fillStyle = roofColor;
  ctx.fillRect(w * 0.46, h * 0.32, w * 0.26, 6);

  // Casa direita / Alvos / Torii
  if (mapKey === 'training_yard') {
    for (const tx of [0.66, 0.80, 0.90]) {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(w * tx, h * 0.50, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(w * tx, h * 0.50, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mapKey === 'sakura_village') {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(w * 0.66, h * 0.26, 8, h * 0.44);
    ctx.fillRect(w * 0.84, h * 0.26, 8, h * 0.44);
    ctx.fillRect(w * 0.62, h * 0.24, w * 0.28, 7);
    ctx.fillStyle = '#f9a8d4';
    ctx.beginPath();
    ctx.arc(w * 0.09, h * 0.32, 18, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = houseColor;
    ctx.fillRect(w * 0.68, h * 0.30, w * 0.24, h * 0.42);
    ctx.fillStyle = roofColor;
    ctx.fillRect(w * 0.66, h * 0.27, w * 0.28, 6);
  }

  // Carro tático em destaque no primeiro plano
  ctx.fillStyle = '#b71c1c';
  ctx.fillRect(w * 0.48, h * 0.60, 44, 15);
  ctx.fillRect(w * 0.53, h * 0.52, 26, 9);
  ctx.fillStyle = '#141619';
  ctx.beginPath();
  ctx.arc(w * 0.53, h * 0.76, 6, 0, Math.PI * 2);
  ctx.arc(w * 0.65, h * 0.76, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = meta.accent;
  ctx.fillRect(0, h - 4, w, 4);
}
