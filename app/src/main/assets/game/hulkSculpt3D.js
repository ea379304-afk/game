import * as THREE from 'three';
import { getClothCreaseBumpTexture } from './skinMaterial.js';

// ============================================================================
// PALETA E MATERIAIS DEDICADOS DO HULK (VERDE-MUSGO / ESMERALDA FOSCO-ACETINADO)
// ============================================================================
const HULK_SKIN_BASE = new THREE.Color(0x527143);
const HULK_SKIN_SHADOW = new THREE.Color(0x213519);
const HULK_SKIN_HIGHLIGHT = new THREE.Color(0x739662);

const HULK_PANTS_BASE = new THREE.Color(0x4d3c6b);
const HULK_PANTS_SHADOW = new THREE.Color(0x281c3c);
const HULK_PANTS_FRAY = new THREE.Color(0x725d94);

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0 || 1));
  return t * t * (3 - 2 * t);
}

/**
 * Grava sombreamento anatômico por vértice (sombras profundas nas cavidades e
 * realces sutis nas cabeças musculares), evitando aparência plástica ou lisa.
 */
function paintAnatomicalGeo(geo, cavityFn = null, {
  base = HULK_SKIN_BASE,
  shadow = HULK_SKIN_SHADOW,
  highlight = HULK_SKIN_HIGHLIGHT,
  normalStrength = 0.30,
} = {}) {
  geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const count = pos.count;
  const colors = new Float32Array(count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = norm.getX(i);
    const ny = norm.getY(i);
    const nz = norm.getZ(i);

    const cavity = cavityFn ? clamp01(cavityFn(x, y, z, nx, ny, nz)) : 0;
    const upLift = clamp01(ny * 0.52 + 0.34 + Math.abs(nz) * 0.14) * normalStrength * (1 - cavity);
    const underShadow = clamp01(-ny * 0.48) * 0.34;

    c.copy(base);
    const totalShadow = clamp01(cavity * 0.90 + underShadow);
    if (totalShadow > 0) c.lerp(shadow, totalShadow);
    if (upLift > 0) c.lerp(highlight, upLift);

    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/**
 * Constrói uma malha paramétrica contínua em coordenadas cilíndricas (theta, v in [0..1])
 * permitindo esculpir diretamente relevos musculares, sulcos, tendões e cortes orgânicos.
 */
function buildParametricTubeGeo({
  yMin,
  yMax,
  uSegs = 34,
  vSegs = 28,
  capBottom = true,
  capTop = true,
  radiusFn,
  cavityFn = null,
  paintOpts = {},
}) {
  const rows = vSegs + 1;
  const cols = uSegs + 1;
  const vertCount = rows * cols + (capBottom ? 1 : 0) + (capTop ? 1 : 0);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];
  const outVec = { x: 0, y: 0, z: 0 };

  let ptr = 0;
  let uvPtr = 0;
  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const yBase = THREE.MathUtils.lerp(yMin, yMax, v);
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const theta = u * Math.PI * 2;
      radiusFn(theta, v, yBase, outVec);
      positions[ptr++] = outVec.x;
      positions[ptr++] = outVec.y;
      positions[ptr++] = outVec.z;
      uvs[uvPtr++] = u;
      uvs[uvPtr++] = v;
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = (iv + 1) * cols + iu;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  if (capBottom) {
    const centerIdx = rows * cols;
    let avgX = 0;
    let avgY = 0;
    let avgZ = 0;
    for (let iu = 0; iu < uSegs; iu++) {
      avgX += positions[iu * 3];
      avgY += positions[iu * 3 + 1];
      avgZ += positions[iu * 3 + 2];
    }
    positions[centerIdx * 3] = avgX / uSegs;
    positions[centerIdx * 3 + 1] = avgY / uSegs;
    positions[centerIdx * 3 + 2] = avgZ / uSegs;
    uvs[centerIdx * 2] = 0.5;
    uvs[centerIdx * 2 + 1] = 0;
    for (let iu = 0; iu < uSegs; iu++) {
      indices.push(centerIdx, iu + 1, iu);
    }
  }

  if (capTop) {
    const centerIdx = rows * cols + (capBottom ? 1 : 0);
    const rowOff = vSegs * cols;
    let avgX = 0;
    let avgY = 0;
    let avgZ = 0;
    for (let iu = 0; iu < uSegs; iu++) {
      const k = (rowOff + iu) * 3;
      avgX += positions[k];
      avgY += positions[k + 1];
      avgZ += positions[k + 2];
    }
    positions[centerIdx * 3] = avgX / uSegs;
    positions[centerIdx * 3 + 1] = avgY / uSegs;
    positions[centerIdx * 3 + 2] = avgZ / uSegs;
    uvs[centerIdx * 2] = 0.5;
    uvs[centerIdx * 2 + 1] = 1;
    for (let iu = 0; iu < uSegs; iu++) {
      indices.push(centerIdx, rowOff + iu, rowOff + iu + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return paintAnatomicalGeo(geo, cavityFn, paintOpts);
}

function makeHulkSkinMat(bumpTex) {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.60,
    metalness: 0.04,
    bumpMap: bumpTex,
    bumpScale: 0.012,
  });
}

function makeHulkPantsMat(bumpTex) {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.80,
    metalness: 0.03,
    bumpMap: bumpTex,
    bumpScale: 0.014,
    side: THREE.DoubleSide,
  });
}

function addMuscleTube(parent, coords, radii, mat, segs = 14, radSegs = 8, cavityFn = null, paintOpts = {}) {
  const curve = new THREE.CatmullRomCurve3(coords.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const rAvg = Array.isArray(radii) ? radii[0] : radii;
  const geo = new THREE.TubeGeometry(curve, segs, rAvg, radSegs, false);
  if (Array.isArray(radii) && radii.length >= 2) {
    const pos = geo.attributes.position;
    const rings = segs + 1;
    const ringVerts = radSegs + 1;
    for (let ir = 0; ir < rings; ir++) {
      const t = ir / segs;
      const center = curve.getPointAt(t);
      const rScale = radii.length === 3
        ? (t < 0.5
          ? THREE.MathUtils.lerp(radii[0], radii[1], t * 2)
          : THREE.MathUtils.lerp(radii[1], radii[2], (t - 0.5) * 2)) / Math.max(0.0005, rAvg)
        : THREE.MathUtils.lerp(radii[0], radii[1], t) / Math.max(0.0005, rAvg);
      for (let j = 0; j < ringVerts; j++) {
        const idx = ir * ringVerts + j;
        if (idx >= pos.count) break;
        const dx = pos.getX(idx) - center.x;
        const dy = pos.getY(idx) - center.y;
        const dz = pos.getZ(idx) - center.z;
        pos.setXYZ(idx, center.x + dx * rScale, center.y + dy * rScale, center.z + dz * rScale);
      }
    }
  }
  paintAnatomicalGeo(geo, cavityFn, paintOpts);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

// ============================================================================
// 1. TRONCO EM V ACENTUADO, CINTURA DEFINIDA, PEITORAIS, COSTAS & PESCOÇO
// ============================================================================
function buildHulkTorsoAndNeck({ spine, neck, chestZ, skinMat, torsoHeight }) {
  const torsoGeo = buildParametricTubeGeo({
    yMin: -0.052,
    yMax: torsoHeight + 0.048,
    uSegs: 48,
    vSegs: 38,
    capBottom: true,
    capTop: true,
    radiusFn: (theta, v, y, out) => {
      const sinT = Math.sin(theta); // +X right, -X left
      const cosT = Math.cos(theta); // +Z front, -Z back
      const absX = Math.abs(sinT);

      // Cintura bem marcada e afunilada em V (larga em cima, definida em baixo, leve assimetria natural)
      const asymShiftX = 0.005 * Math.sin(v * Math.PI * 1.4);
      const waistPinch = 1.0 - 0.16 * Math.exp(-Math.pow((v - 0.14) / 0.14, 2));
      const vTaper = THREE.MathUtils.lerp(0.172, 0.318, smoothstep(0.05, 0.78, v)) * waistPinch;
      const trapShoulderTaper = 1.0 - 0.56 * smoothstep(0.84, 1.0, v);
      let rx = vTaper * trapShoulderTaper;

      let rzFront = THREE.MathUtils.lerp(0.132, 0.222, smoothstep(0.06, 0.76, v)) * (1.0 - 0.42 * smoothstep(0.86, 1.0, v));
      let rzBack = THREE.MathUtils.lerp(0.122, 0.198, smoothstep(0.10, 0.76, v)) * (1.0 - 0.34 * smoothstep(0.86, 1.0, v));

      let px = sinT * rx + asymShiftX;
      let pz = cosT >= 0 ? cosT * rzFront : cosT * rzBack;

      // ---- FRENTE: Peitorais espessos, borda inferior definida, estrias, 6 gomos, linha V (Adônis), oblíquos ----
      if (cosT > 0.05) {
        const pecYBand = smoothstep(0.49, 0.60, v) * (1.0 - smoothstep(0.80, 0.90, v));
        const pecXMask = smoothstep(0.03, 0.32, absX) * (1.0 - smoothstep(0.76, 0.96, absX));
        const sternalCleft = Math.exp(-Math.pow(absX / 0.105, 2));
        const pecLowerShelf = smoothstep(0.48, 0.535, v) * (1.0 - smoothstep(0.55, 0.61, v)) * pecXMask;
        // Estrias horizontais sutis na parte superior/interna dos peitorais
        const pecStriations =
          smoothstep(0.58, 0.78, v) *
          (1.0 - smoothstep(0.36, 0.74, absX)) *
          Math.sin((v - 0.58) * 155.0) *
          0.0026;

        pz += cosT * (0.054 * pecYBand * pecXMask - 0.028 * pecYBand * sternalCleft + pecStriations);
        pz -= cosT * 0.015 * pecLowerShelf;

        // Reto abdominal (3 pares de gomos bem destacados + linha alba + linha semilunar)
        const abBand = smoothstep(0.08, 0.17, v) * (1.0 - smoothstep(0.49, 0.55, v));
        const abX = smoothstep(0.04, 0.20, absX) * (1.0 - smoothstep(0.40, 0.52, absX));
        const lineaAlba = Math.exp(-Math.pow(absX / 0.085, 2));
        const packWave = Math.pow(Math.max(0, Math.sin(((v - 0.09) / 0.42) * Math.PI * 3.0)), 0.70);
        pz += cosT * (0.032 * abBand * abX * packWave - 0.016 * abBand * lineaAlba);

        // Oblíquos externos em camadas descendo em diagonal para a crista ilíaca
        const obBand = smoothstep(0.0, 0.12, v) * (1.0 - smoothstep(0.42, 0.56, v));
        const obSide = smoothstep(0.44, 0.76, absX) * (1.0 - smoothstep(0.92, 1.0, absX));
        const obRibs = 0.76 + 0.24 * Math.sin(v * 72.0 - absX * 5.0);
        px += Math.sign(sinT) * 0.026 * obBand * obSide * obRibs;
        pz += cosT * 0.014 * obBand * obSide;
      }

      // ---- DORSAL / COSTAS COMPLETAS: Latíssimo em V, escápulas/infraespinhal, redondo maior, eretores lombares ----
      const latBand = smoothstep(0.24, 0.62, v) * (1.0 - smoothstep(0.78, 0.90, v));
      const latMask = smoothstep(0.64, 0.96, absX);
      px += Math.sign(sinT) * 0.048 * latBand * latMask;

      if (cosT < -0.05) {
        const backMag = -cosT;
        // Sulco vertebral fundo no meio das costas
        const spineCleft = Math.exp(-Math.pow(absX / 0.13, 2)) * smoothstep(0.06, 0.88, v);
        // Eretores da espinha / lombar ("árvore de Natal") na parte inferior das costas
        const lumbarBand = smoothstep(0.04, 0.18, v) * (1.0 - smoothstep(0.42, 0.58, v));
        const lumbarCord = Math.exp(-Math.pow((absX - 0.22) / 0.13, 2)) * lumbarBand;
        // Asas dorsais (latíssimo posterior + redondo maior)
        const latPosterior = smoothstep(0.28, 0.72, absX) * (1.0 - smoothstep(0.90, 1.0, absX)) * smoothstep(0.32, 0.72, v) * (1.0 - smoothstep(0.76, 0.90, v));
        // Escápula / infraespinhal e trapézio médio/inferior em diamante
        const scapBand = smoothstep(0.56, 0.78, v) * (1.0 - smoothstep(0.84, 0.94, v));
        const scapBulge = Math.exp(-Math.pow((absX - 0.44) / 0.20, 2)) * scapBand;
        const midTrapDiamond = Math.exp(-Math.pow((absX - 0.18) / 0.16, 2)) * smoothstep(0.54, 0.86, v);

        pz -= backMag * (
          0.026 * spineCleft -
          0.032 * lumbarCord -
          0.034 * latPosterior -
          0.028 * scapBulge -
          0.024 * midTrapDiamond
        );
      }

      // ---- TRAPÉZIO ALTO E ESPESSO SUBINDO ATÉ A BASE DO PESCOÇO ----
      const trapBand = smoothstep(0.72, 0.95, v);
      const trapHump = trapBand * (1.0 - 0.52 * Math.max(0, cosT));
      const yLift = 0.032 * trapHump * (1.0 - smoothstep(0.24, 0.86, absX));

      out.x = px;
      out.y = y + yLift;
      out.z = pz;
    },
    cavityFn: (x, y, z) => {
      const absX = Math.abs(x);
      let cav = 0;
      // Sulco central do peito e linha alba
      if (z > 0.08 && y > 0.04 && y < 0.44) {
        cav += 0.70 * Math.exp(-Math.pow(absX / 0.026, 2));
      }
      // Borda inferior nítida dos peitorais
      if (z > 0.08 && absX > 0.025 && absX < 0.24) {
        cav += 0.62 * Math.exp(-Math.pow((y - 0.264) / 0.015, 2));
      }
      // Divisão dos gomos do abdômen
      if (z > 0.09 && absX < 0.115 && y > 0.04 && y < 0.255) {
        const g = Math.abs(Math.sin(((y - 0.04) / 0.215) * Math.PI * 3.0));
        if (g < 0.26) cav += (0.26 - g) * 1.9;
      }
      // Sulco entre oblíquos e reto abdominal (linha V)
      if (z > 0.04 && y > 0.01 && y < 0.26) {
        cav += 0.52 * Math.exp(-Math.pow((absX - 0.104) / 0.018, 2));
      }
      // Sulco vertebral profundo nas costas + depressão entre dorsal e escápula
      if (z < -0.05 && y > 0.04 && y < 0.49) {
        cav += 0.78 * Math.exp(-Math.pow(absX / 0.030, 2));
        cav += 0.45 * Math.exp(-Math.pow((y - 0.285) / 0.022, 2)) * smoothstep(0.05, 0.22, absX);
        // Fossa lombar inferior
        cav += 0.42 * Math.exp(-Math.pow((y - 0.095) / 0.026, 2)) * Math.exp(-Math.pow((absX - 0.085) / 0.024, 2));
      }
      return clamp01(cav);
    },
  });
  const torsoMesh = new THREE.Mesh(torsoGeo, skinMat);
  torsoMesh.castShadow = true;
  spine.add(torsoMesh);

  // Mamilos discretos e proporcionais
  const nippleMat = new THREE.MeshStandardMaterial({
    color: 0x3b5230,
    roughness: 0.64,
    metalness: 0.03,
  });
  for (const side of [-1, 1]) {
    const nip = new THREE.Mesh(new THREE.SphereGeometry(0.0080, 10, 8), nippleMat);
    nip.scale.set(1.0, 0.92, 0.52);
    nip.position.set(side * 0.175, 0.305, chestZ + 0.044);
    spine.add(nip);

    // 4 feixes do serrátil anterior nas costelas laterais
    for (let si = 0; si < 4; si++) {
      addMuscleTube(
        spine,
        [
          [side * 0.248, 0.242 - si * 0.025, 0.004],
          [side * 0.208, 0.224 - si * 0.025, 0.088],
          [side * 0.146, 0.210 - si * 0.025, 0.130],
        ],
        [0.011, 0.016, 0.008],
        skinMat,
        10,
        7
      );
    }

    // Feixes musculosos do trapézio superior ligando ombros às laterais do pescoço
    addMuscleTube(
      spine,
      [
        [side * 0.072, torsoHeight + 0.092, -0.022],
        [side * 0.178, torsoHeight + 0.030, -0.030],
        [side * 0.300, torsoHeight - 0.038, -0.026],
      ],
      [0.045, 0.064, 0.034],
      skinMat,
      14,
      10
    );

    // Feixes posteriores do redondo maior + grande dorsal nas costas
    addMuscleTube(
      spine,
      [
        [side * 0.095, 0.22, -0.158],
        [side * 0.195, 0.31, -0.155],
        [side * 0.275, 0.40, -0.088],
      ],
      [0.022, 0.032, 0.018],
      skinMat,
      12,
      8
    );

    // Eretores lombares inferiores descendo até o cós da calça
    addMuscleTube(
      spine,
      [
        [side * 0.056, 0.24, -0.150],
        [side * 0.062, 0.13, -0.144],
        [side * 0.052, 0.03, -0.132],
      ],
      [0.018, 0.026, 0.018],
      skinMat,
      10,
      8
    );
  }

  // Pescoço curto, grosso e musculoso
  const neckGeo = buildParametricTubeGeo({
    yMin: -0.070,
    yMax: 0.135,
    uSegs: 28,
    vSegs: 16,
    capBottom: true,
    capTop: true,
    radiusFn: (theta, v, y, out) => {
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const rBase = THREE.MathUtils.lerp(0.158, 0.098, smoothstep(0.0, 0.72, v));
      const backBulge = cosT < 0 ? (-cosT) * 0.028 * (1 - v * 0.4) : 0;
      const throatDip = cosT > 0.7 && v < 0.45 ? 0.016 * (1 - v / 0.45) : 0;
      out.x = sinT * rBase * 1.12;
      out.y = y;
      out.z = cosT * (rBase * 0.94 + backBulge - throatDip);
    },
    cavityFn: (x, y, z) => {
      const absX = Math.abs(x);
      let cav = 0;
      if (z > 0.05 && y < 0.02) cav += 0.68 * Math.exp(-Math.pow(absX / 0.025, 2));
      return clamp01(cav);
    },
  });
  const neckMesh = new THREE.Mesh(neckGeo, skinMat);
  neckMesh.castShadow = true;
  neck.add(neckMesh);

  for (const side of [-1, 1]) {
    // Esternocleidomastóideo
    addMuscleTube(
      neck,
      [
        [side * 0.078, 0.115, -0.015],
        [side * 0.055, 0.052, 0.044],
        [side * 0.020, -0.028, 0.088],
      ],
      [0.016, 0.022, 0.014],
      skinMat,
      12,
      8
    );
    // Fibras/tendões laterais ligando pescoço aos trapézios
    addMuscleTube(
      neck,
      [
        [side * 0.098, 0.095, -0.048],
        [side * 0.118, 0.032, -0.015],
        [side * 0.155, -0.035, 0.020],
      ],
      [0.015, 0.021, 0.018],
      skinMat,
      10,
      8
    );
    // Clavículas marcadas
    addMuscleTube(
      neck,
      [
        [side * 0.024, -0.032, 0.094],
        [side * 0.115, -0.038, 0.072],
        [side * 0.215, -0.046, 0.028],
      ],
      [0.016, 0.015, 0.013],
      skinMat,
      10,
      8
    );
  }
}

// ============================================================================
// 2. CABEÇA, ROSTO EM ROSNADO COM DENTES, SOBRANCELHA PESADA E CABELO PREENCHIDO
// ============================================================================
function buildHulkHead({ headGroup, skinMat }) {
  const skullGeo = buildParametricTubeGeo({
    yMin: -0.020,
    yMax: 0.268,
    uSegs: 40,
    vSegs: 30,
    capBottom: true,
    capTop: true,
    radiusFn: (theta, v, y, out) => {
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const absX = Math.abs(sinT);

      let rx = 0.098;
      let rz = 0.112;
      if (v < 0.34) {
        const jt = smoothstep(0.0, 0.34, v);
        rx = THREE.MathUtils.lerp(0.074, 0.106, jt);
        rz = THREE.MathUtils.lerp(0.090, 0.118, jt);
        if (cosT > 0.2 && absX < 0.72) {
          rz += 0.019 * (1 - jt * 0.38) * (1 - absX * 0.45);
          rx += 0.013 * absX * (1 - jt * 0.28);
        }
      } else if (v < 0.74) {
        const mt = (v - 0.34) / 0.40;
        rx = THREE.MathUtils.lerp(0.106, 0.100, mt);
        rz = THREE.MathUtils.lerp(0.118, 0.114, mt);
      } else {
        const ct = (v - 0.74) / 0.26;
        const dome = Math.cos(ct * Math.PI * 0.48);
        rx = 0.100 * Math.max(0.08, dome);
        rz = 0.114 * Math.max(0.08, dome);
      }

      let px = sinT * rx;
      let pz = cosT * rz;

      if (cosT > 0.15) {
        // Arcada superciliar pesada projetando sombra sobre os olhos
        const browBand = Math.exp(-Math.pow((v - 0.62) / 0.062, 2));
        const browAngleLift = smoothstep(0.08, 0.55, absX);
        const browDip = Math.exp(-Math.pow(absX / 0.12, 2)) * 0.011;
        pz += cosT * (0.025 * browBand * (0.75 + 0.25 * browAngleLift) - browDip * browBand);

        // Sulcos horizontais na testa (limitados estritamente abaixo da linha do cabelo)
        const foreheadBand = smoothstep(0.67, 0.72, v) * (1.0 - smoothstep(0.80, 0.85, v));
        const frownGrooves = Math.sin((v - 0.67) * 145.0) * 0.0028 * foreheadBand * (1 - absX * 0.65);
        pz += cosT * frownGrooves;

        // Cavidade orbital funda
        const eyeDistX = Math.abs(absX - 0.32);
        const socketMask = Math.exp(-Math.pow(eyeDistX / 0.14, 2)) * Math.exp(-Math.pow((v - 0.54) / 0.06, 2));
        pz -= cosT * 0.016 * socketMask;

        // Maçãs do rosto tensas e cavidade bucal
        const cheekMask = Math.exp(-Math.pow((absX - 0.48) / 0.18, 2)) * Math.exp(-Math.pow((v - 0.44) / 0.08, 2));
        pz += cosT * 0.014 * cheekMask;
        const mouthRecess = Math.exp(-Math.pow(absX / 0.24, 2)) * Math.exp(-Math.pow((v - 0.25) / 0.048, 2));
        pz -= cosT * 0.017 * mouthRecess;
      }

      out.x = px;
      out.y = y;
      out.z = pz;
    },
    cavityFn: (x, y, z) => {
      const absX = Math.abs(x);
      let cav = 0;
      if (z > 0.07) {
        const orb = Math.exp(-Math.pow((absX - 0.036) / 0.018, 2)) * Math.exp(-Math.pow((y - 0.138) / 0.018, 2));
        cav += orb * 0.88;
        const glabella = Math.exp(-Math.pow(absX / 0.010, 2)) * smoothstep(0.142, 0.155, y) * (1 - smoothstep(0.175, 0.190, y));
        cav += glabella * 0.76;
        if (y > 0.168 && y < 0.200 && absX < 0.055) {
          const fw = Math.abs(Math.sin((y - 0.168) * 145.0));
          if (fw < 0.35) cav += (0.35 - fw) * 1.4;
        }
        const nlX = 0.022 + (0.132 - y) * 0.45;
        if (y > 0.060 && y < 0.132) {
          cav += 0.68 * Math.exp(-Math.pow((absX - nlX) / 0.008, 2));
        }
        cav += 0.88 * Math.exp(-Math.pow(absX / 0.032, 2)) * Math.exp(-Math.pow((y - 0.058) / 0.014, 2));
      }
      return clamp01(cav);
    },
  });
  const headMesh = new THREE.Mesh(skullGeo, skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  const eyeZ = 0.104;
  const eyeY = 0.136;
  const eyeSep = 0.036;

  const browHairMat = new THREE.MeshStandardMaterial({ color: 0x161413, roughness: 0.82 });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xe6efe2, roughness: 0.22 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x5f9454, roughness: 0.18, metalness: 0.10 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x090d08, roughness: 0.08 });
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xebeae3, roughness: 0.28, metalness: 0.04 });
  const oralDarkMat = new THREE.MeshStandardMaterial({ color: 0x18100f, roughness: 0.85 });

  for (const side of [-1, 1]) {
    const ex = side * eyeSep;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.0112, 12, 10), scleraMat);
    sclera.scale.set(1.12, 0.70, 0.55);
    sclera.position.set(ex, eyeY, eyeZ - 0.002);
    sclera.rotation.y = side * 0.18;
    headGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0066, 10, 8), irisMat);
    iris.scale.set(1.0, 1.0, 0.52);
    iris.position.set(ex, eyeY, eyeZ + 0.0028);
    headGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 8, 8), pupilMat);
    pupil.scale.set(1.0, 1.0, 0.52);
    pupil.position.set(ex, eyeY, eyeZ + 0.0048);
    headGroup.add(pupil);

    // Pálpebras superior e inferior tensas
    addMuscleTube(
      headGroup,
      [
        [side * 0.019, eyeY + 0.004, eyeZ + 0.006],
        [ex, eyeY + 0.007, eyeZ + 0.008],
        [side * 0.053, eyeY + 0.005, eyeZ - 0.001],
      ],
      [0.004, 0.0052, 0.0035],
      skinMat,
      8,
      6
    );
    addMuscleTube(
      headGroup,
      [
        [side * 0.021, eyeY - 0.007, eyeZ + 0.005],
        [ex, eyeY - 0.008, eyeZ + 0.007],
        [side * 0.051, eyeY - 0.005, eyeZ - 0.001],
      ],
      [0.0035, 0.0045, 0.003],
      skinMat,
      8,
      6
    );

    // Sobrancelha grossa e franzida em V agressivo
    addMuscleTube(
      headGroup,
      [
        [side * 0.010, eyeY + 0.011, eyeZ + 0.016],
        [side * 0.032, eyeY + 0.019, eyeZ + 0.017],
        [side * 0.059, eyeY + 0.024, eyeZ + 0.002],
      ],
      [0.0066, 0.0078, 0.0045],
      browHairMat,
      10,
      7
    );

    // Abas nasais largas e orelhas esculpidas
    const alar = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 10, 8), skinMat);
    alar.scale.set(1.05, 0.78, 0.90);
    alar.position.set(side * 0.016, eyeY - 0.042, eyeZ + 0.016);
    headGroup.add(alar);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.0185, 10, 8), skinMat);
    ear.scale.set(0.45, 1.15, 0.78);
    ear.position.set(side * 0.104, 0.120, -0.005);
    headGroup.add(ear);
  }

  // Nariz largo e achatado na base
  addMuscleTube(
    headGroup,
    [
      [0, eyeY + 0.006, eyeZ + 0.014],
      [0, eyeY - 0.018, eyeZ + 0.022],
      [0, eyeY - 0.039, eyeZ + 0.025],
    ],
    [0.012, 0.014, 0.017],
    skinMat,
    10,
    8
  );

  // Boca entreaberta em rosnado agressivo com dentes cerrados expostos
  const mouthY = 0.062;
  const mouthZ = eyeZ + 0.012;
  const oralBackdrop = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), oralDarkMat);
  oralBackdrop.scale.set(1.25, 0.45, 0.45);
  oralBackdrop.position.set(0, mouthY, mouthZ - 0.004);
  headGroup.add(oralBackdrop);

  for (let ti = -3; ti <= 3; ti++) {
    const tWidth = ti === 0 ? 0.0048 : 0.0042;
    const ang = ti * 0.15;
    const tx = Math.sin(ang) * 0.028;
    const tz = mouthZ + Math.cos(ang) * 0.007 - 0.004;
    const upperTooth = new THREE.Mesh(new THREE.CylinderGeometry(tWidth, tWidth * 0.9, 0.0085, 6), toothMat);
    upperTooth.scale.set(1.15, 1.0, 0.65);
    upperTooth.position.set(tx, mouthY + 0.0032, tz);
    headGroup.add(upperTooth);

    if (Math.abs(ti) <= 2) {
      const lowerTooth = new THREE.Mesh(new THREE.CylinderGeometry(tWidth * 0.85, tWidth * 0.9, 0.0072, 6), toothMat);
      lowerTooth.scale.set(1.1, 1.0, 0.65);
      lowerTooth.position.set(tx * 0.92, mouthY - 0.0042, tz - 0.001);
      headGroup.add(lowerTooth);
    }
  }

  addMuscleTube(
    headGroup,
    [
      [-0.035, mouthY - 0.002, mouthZ - 0.008],
      [-0.016, mouthY + 0.011, mouthZ + 0.007],
      [0, mouthY + 0.010, mouthZ + 0.009],
      [0.016, mouthY + 0.011, mouthZ + 0.007],
      [0.035, mouthY - 0.002, mouthZ - 0.008],
    ],
    [0.0042, 0.0055, 0.0042],
    skinMat,
    12,
    7
  );
  addMuscleTube(
    headGroup,
    [
      [-0.032, mouthY - 0.004, mouthZ - 0.007],
      [-0.014, mouthY - 0.011, mouthZ + 0.007],
      [0, mouthY - 0.012, mouthZ + 0.009],
      [0.014, mouthY - 0.011, mouthZ + 0.007],
      [0.032, mouthY - 0.004, mouthZ - 0.007],
    ],
    [0.0040, 0.0056, 0.0040],
    skinMat,
    12,
    7
  );

  // Cabelo curto, denso e TOTALMENTE PREENCHIDO sem falhas ou z-fighting com o crânio
  const hairBaseMat = new THREE.MeshStandardMaterial({ color: 0x161312, roughness: 0.85, metalness: 0.04 });
  const hairTuftMat = new THREE.MeshStandardMaterial({ color: 0x1e1a18, roughness: 0.78, metalness: 0.05 });

  // Massa capilar externa com folga de +9..16mm fora do crânio (elimina qualquer bug visual na cabeça!)
  const hairMassGeo = buildParametricTubeGeo({
    yMin: 0.148,
    yMax: 0.284,
    uSegs: 36,
    vSegs: 18,
    capBottom: false,
    capTop: true,
    radiusFn: (theta, v, y, out) => {
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const dome = Math.cos(Math.max(0, v - 0.14) / 0.86 * Math.PI * 0.48);
      // Recorte limpo acima da testa, subindo na nuca até 0.125
      const frontCut = cosT > 0.20 ? 0.048 * smoothstep(0.20, 0.85, cosT) : 0;
      const napeDrop = cosT < -0.20 ? -0.026 * smoothstep(-0.20, -0.85, cosT) * (1 - v) : 0;
      const topVol = smoothstep(0.35, 0.85, v) * 0.010;
      const textRipple = 0.0022 * Math.sin(theta * 14.0 + v * 12.0);
      const rx = (0.111 + topVol + textRipple) * Math.max(0.14, dome);
      const rz = (0.125 + topVol + textRipple) * Math.max(0.14, dome);
      out.x = sinT * rx;
      out.y = Math.max(0.128, y + frontCut * (1 - v) + napeDrop);
      out.z = cosT * rz;
    },
    paintOpts: { base: new THREE.Color(0x1b1817), shadow: new THREE.Color(0x0f0d0c), highlight: new THREE.Color(0x2a2523), normalStrength: 0.22 },
  });
  const hairMassMesh = new THREE.Mesh(hairMassGeo, hairBaseMat);
  hairMassMesh.castShadow = true;
  headGroup.add(hairMassMesh);

  // Costeletas curtas angulares na frente das orelhas
  for (const side of [-1, 1]) {
    addMuscleTube(
      headGroup,
      [
        [side * 0.098, 0.184, 0.036],
        [side * 0.100, 0.152, 0.038],
        [side * 0.095, 0.126, 0.034],
      ],
      [0.010, 0.0085, 0.004],
      hairBaseMat,
      6,
      6
    );
  }

  // 28 mechas e tufos volumosos sobrepostos preenchendo toda a cabeleira
  const hairLocks = [
    // Franja frontal em tufos texturizados
    [[0.0, 0.264, 0.024], [0.008, 0.252, 0.076], [0.018, 0.220, 0.110]],
    [[-0.028, 0.260, 0.026], [-0.022, 0.246, 0.078], [-0.012, 0.218, 0.108]],
    [[0.030, 0.258, 0.024], [0.042, 0.244, 0.074], [0.050, 0.214, 0.102]],
    [[-0.055, 0.246, 0.020], [-0.052, 0.230, 0.068], [-0.046, 0.208, 0.094]],
    [[0.055, 0.246, 0.018], [0.064, 0.228, 0.064], [0.070, 0.204, 0.088]],
    [[-0.078, 0.228, 0.016], [-0.082, 0.210, 0.048], [-0.078, 0.192, 0.070]],
    [[0.078, 0.228, 0.016], [0.082, 0.210, 0.048], [0.078, 0.192, 0.070]],
    // Coroa e topo preenchidos
    [[0.0, 0.275, -0.026], [0.010, 0.283, 0.024], [0.018, 0.264, 0.074]],
    [[-0.034, 0.270, -0.024], [-0.028, 0.276, 0.022], [-0.018, 0.256, 0.070]],
    [[0.036, 0.270, -0.024], [0.045, 0.274, 0.020], [0.054, 0.252, 0.064]],
    [[-0.064, 0.250, -0.022], [-0.068, 0.254, 0.018], [-0.064, 0.232, 0.056]],
    [[0.064, 0.250, -0.022], [0.070, 0.252, 0.018], [0.074, 0.230, 0.054]],
    [[0.0, 0.272, -0.064], [0.012, 0.278, -0.022], [0.014, 0.274, 0.020]],
    [[-0.042, 0.264, -0.058], [-0.046, 0.268, -0.018], [-0.040, 0.258, 0.022]],
    [[0.042, 0.264, -0.058], [0.046, 0.268, -0.018], [0.040, 0.258, 0.022]],
    // Laterais e parietais rentes
    [[-0.088, 0.224, -0.010], [-0.103, 0.198, 0.012], [-0.104, 0.172, 0.026]],
    [[0.088, 0.224, -0.010], [0.103, 0.198, 0.012], [0.104, 0.172, 0.026]],
    [[-0.084, 0.220, -0.048], [-0.100, 0.190, -0.044], [-0.100, 0.158, -0.034]],
    [[0.084, 0.220, -0.048], [0.100, 0.190, -0.044], [0.100, 0.158, -0.034]],
    // Nuca e posterior
    [[0.0, 0.264, -0.064], [0.0, 0.232, -0.112], [0.0, 0.184, -0.122]],
    [[-0.040, 0.258, -0.062], [-0.044, 0.224, -0.106], [-0.046, 0.176, -0.115]],
    [[0.040, 0.258, -0.062], [0.044, 0.224, -0.106], [0.046, 0.176, -0.115]],
    [[0.0, 0.204, -0.114], [0.0, 0.166, -0.118], [0.0, 0.128, -0.110]],
    [[-0.044, 0.196, -0.106], [-0.048, 0.162, -0.110], [-0.046, 0.126, -0.104]],
    [[0.044, 0.196, -0.106], [0.048, 0.162, -0.110], [0.046, 0.126, -0.104]],
    [[-0.076, 0.192, -0.084], [-0.082, 0.160, -0.088], [-0.078, 0.130, -0.082]],
    [[0.076, 0.192, -0.084], [0.082, 0.160, -0.088], [0.078, 0.130, -0.082]],
  ];
  for (let i = 0; i < hairLocks.length; i++) {
    addMuscleTube(
      headGroup,
      hairLocks[i],
      [0.017, 0.019, 0.005],
      i % 2 === 0 ? hairTuftMat : hairBaseMat,
      8,
      6
    );
  }
}

// ============================================================================
// 3. MÃO / PUNHO CERRADO ESCULPIDO (5 DEDOS SEPARADOS, FALANGES, NÓS E UNHAS)
// ============================================================================
function makeCurvedNailGeo(width, length, thickness = 0.0022) {
  const geo = new THREE.PlaneGeometry(width, length, 6, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (width * 0.5 || 1);
    const ny = y / (length * 0.5 || 1);
    // Curvatura transversal anatômica da placa ungueal + arredondamento nas pontas
    const archZ = (1.0 - nx * nx) * thickness * 1.65 - (ny * ny) * thickness * 0.35;
    const taperX = 1.0 - 0.14 * ny * ny;
    pos.setXYZ(i, x * taperX, y, archZ);
  }
  geo.computeVertexNormals();
  return geo;
}

function createHulkFistHand({ isLeft, skinMat }) {
  // side = -1 para mão esquerda (polegar em -X = medial quando dorso +Z e palma -Z)
  // side = +1 para mão direita (polegar em +X = medial quando dorso +Z e palma -Z)
  const side = isLeft ? -1 : 1;
  const group = new THREE.Group();
  group.name = isLeft ? 'hulk_hand_left' : 'hulk_hand_right';

  const nailMat = new THREE.MeshStandardMaterial({
    color: 0xa2b391,
    roughness: 0.42,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const veinMat = new THREE.MeshStandardMaterial({ color: 0x38562d, roughness: 0.54, metalness: 0.04 });

  // Metacarpo / palma esculpida (linha oblíqua dos nós dos dedos, eminência tenar/hipotenar, cavidade palmar)
  const palmGeo = buildParametricTubeGeo({
    yMin: -0.092,
    yMax: 0.010,
    uSegs: 28,
    vSegs: 14,
    capBottom: true,
    capTop: true,
    radiusFn: (theta, v, y, out) => {
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      // Largura alarga do pulso (0.048) até a linha dos metacarpos (0.058)
      const wScale = THREE.MathUtils.lerp(0.058, 0.046, smoothstep(0.0, 0.92, v));
      const dScale = THREE.MathUtils.lerp(0.022, 0.030, v);

      // Linha oblíqua dos nós (mais comprida no indicador/médio, recuada no mindinho)
      const radialBias = sinT * side; // +1 lado do indicador/polegar, -1 lado do mindinho
      const obliqueY = v < 0.45 ? (1 - v / 0.45) * (-0.005 * radialBias + 0.004 * (radialBias * radialBias)) : 0;

      // 4 cabeças dos metacarpos (nós dos dedos) bem definidas no dorso (+Z) perto da base dos dedos
      const knucklePeaks = Math.pow(Math.max(0, Math.cos((sinT * 3.85 - side * 0.15) * Math.PI)), 2.2);
      const knuckleBump = cosT > 0.20 && v < 0.36
        ? 0.0125 * (1 - v / 0.36) * (0.40 + 0.60 * knucklePeaks)
        : 0;

      // Eminência tenar integrada na palma (+side, -Z) + borda hipotenar (-side, -Z)
      const thenarPad = (sinT * side) > 0.15 && cosT < -0.15 && v > 0.18 && v < 0.78
        ? 0.012 * Math.sin(((v - 0.18) / 0.60) * Math.PI) * (sinT * side) * (-cosT)
        : 0;
      const palmHollow = cosT < -0.35 && Math.abs(sinT) < 0.55 && v < 0.72
        ? -0.0065 * (-cosT) * (1 - v / 0.72)
        : 0;

      out.x = sinT * (wScale + thenarPad * 0.45);
      out.y = y + obliqueY;
      out.z = cosT * (dScale + knuckleBump) - thenarPad + palmHollow;
    },
    cavityFn: (x, y, z) => {
      let cav = 0;
      if (z < -0.008) cav += 0.40;
      // Vales escuros entre os 4 nós dos dedos no dorso
      if (z > 0.018 && y < -0.055) {
        const valley = 1.0 - Math.abs(Math.sin((x / 0.026) * Math.PI));
        cav += 0.32 * valley;
      }
      return clamp01(cav);
    },
  });
  const palmMesh = new THREE.Mesh(palmGeo, skinMat);
  palmMesh.castShadow = true;
  group.add(palmMesh);

  // Tendões extensores e veia dorsal ramificada
  addMuscleTube(
    group,
    [
      [side * 0.006, -0.010, 0.028],
      [side * 0.016, -0.044, 0.027],
      [side * 0.028, -0.074, 0.024],
    ],
    [0.0024, 0.0028, 0.0018],
    veinMat,
    8,
    5
  );
  addMuscleTube(
    group,
    [
      [-side * 0.008, -0.014, 0.027],
      [-side * 0.018, -0.050, 0.026],
      [-side * 0.028, -0.076, 0.022],
    ],
    [0.0020, 0.0024, 0.0016],
    veinMat,
    8,
    5
  );

  // Helper para criar falange anatômica (nó articular na base, haste ligeiramente côncava, ponta arredondada ou leito ungueal)
  const makePhalanxGeo = (len, rTop, rBot, isDistal = false) =>
    buildParametricTubeGeo({
      yMin: -len,
      yMax: 0.0,
      uSegs: 14,
      vSegs: 8,
      capBottom: true,
      capTop: true,
      radiusFn: (th, v, y, out) => {
        const sinT = Math.sin(th);
        const cosT = Math.cos(th);
        // Alargamento articular nas extremidades (v ~ 0.9 e v ~ 0.1) e afinamento sutil no meio da falange
        const jointTop = v > 0.78 ? 0.09 * Math.sin(((v - 0.78) / 0.22) * Math.PI) : 0;
        const jointBot = (!isDistal && v < 0.24) ? 0.08 * Math.sin((v / 0.24) * Math.PI) : 0;
        const tipRound = isDistal && v < 0.34 ? Math.cos(((0.34 - v) / 0.34) * Math.PI * 0.44) : 1.0;
        const r = THREE.MathUtils.lerp(rBot, rTop, v) * (1.0 + jointTop + jointBot) * Math.max(0.32, tipRound);
        // Polpa digital palmar (-Z) mais cheia e dorso (+Z) levemente achatado na ponta
        const palmarPad = cosT < -0.15 ? 1.04 : (isDistal && cosT > 0.35 && v < 0.65 ? 0.82 : 0.94);
        out.x = sinT * r;
        out.y = y;
        out.z = cosT * r * palmarPad;
      },
      cavityFn: (x, y, z) => (z < -0.004 ? 0.24 : 0),
    });

  // Polegar espesso articulado (2 falanges + placa ungueal curva) que abraça por fora os dedos dobrados sem atravessar
  const thumbRoot = new THREE.Group();
  thumbRoot.name = 'thumbRoot';
  thumbRoot.rotation.order = 'YXZ';
  thumbRoot.position.set(side * 0.048, -0.045, -0.021);
  const thumbBaseYaw = 0.0;
  const thumbBaseRoll = -side * 0.52;
  thumbRoot.rotation.set(0.66, thumbBaseYaw, thumbBaseRoll);

  thumbRoot.add(new THREE.Mesh(makePhalanxGeo(0.036, 0.0168, 0.0148, false), skinMat));

  const thumbTip = new THREE.Group();
  thumbTip.position.y = -0.033;
  thumbTip.rotation.order = 'YXZ';
  thumbTip.add(new THREE.Mesh(makePhalanxGeo(0.030, 0.0144, 0.0118, true), skinMat));

  const thumbNailGeo = makeCurvedNailGeo(0.0145, 0.0125, 0.0020);
  const thumbNail = new THREE.Mesh(thumbNailGeo, nailMat);
  thumbNail.position.set(0, -0.020, 0.0106);
  thumbNail.rotation.x = 0.08;
  thumbTip.add(thumbNail);

  thumbRoot.add(thumbTip);
  group.add(thumbRoot);

  // 4 dedos individuais bem separados (folga lateral real de 2-3.4mm -> ZERO interpenetração!)
  const fingersMeta = [
    { name: 'index', x: side * 0.042, y0: -0.086, l1: 0.034, l2: 0.024, l3: 0.019, r: 0.0124, c1: 0.62, c2: 0.72, c3: 0.44 },
    { name: 'middle', x: side * 0.015, y0: -0.089, l1: 0.037, l2: 0.026, l3: 0.020, r: 0.0128, c1: 0.64, c2: 0.74, c3: 0.45 },
    { name: 'ring', x: -side * 0.013, y0: -0.086, l1: 0.034, l2: 0.024, l3: 0.019, r: 0.0120, c1: 0.66, c2: 0.76, c3: 0.46 },
    { name: 'pinky', x: -side * 0.039, y0: -0.082, l1: 0.027, l2: 0.019, l3: 0.016, r: 0.0106, c1: 0.68, c2: 0.78, c3: 0.48 },
  ];

  const fingers = { thumb: { base: thumbRoot, mid: thumbTip } };
  for (const f of fingersMeta) {
    const base = new THREE.Group();
    base.name = f.name;
    base.position.set(f.x, f.y0, 0.003);
    base.add(new THREE.Mesh(makePhalanxGeo(f.l1, f.r * 1.0, f.r * 0.92, false), skinMat));

    const mid = new THREE.Group();
    mid.position.y = -f.l1 + 0.002;
    mid.add(new THREE.Mesh(makePhalanxGeo(f.l2, f.r * 0.90, f.r * 0.80, false), skinMat));

    const tip = new THREE.Group();
    tip.position.y = -f.l2 + 0.002;
    tip.add(new THREE.Mesh(makePhalanxGeo(f.l3, f.r * 0.78, f.r * 0.68, true), skinMat));

    const nailGeo = makeCurvedNailGeo(f.r * 1.15, f.l3 * 0.52, 0.0016);
    const nail = new THREE.Mesh(nailGeo, nailMat);
    nail.position.set(0, -f.l3 * 0.62, f.r * 0.60);
    nail.rotation.x = 0.08;
    tip.add(nail);

    mid.add(tip);
    base.add(mid);
    group.add(base);
    fingers[f.name] = { base, mid, tip };
  }

  const curPose = { thumb: 1.0, index: 1.0, middle: 1.0, ring: 1.0, pinky: 1.0, thumbSpread: 0, indexSpread: 0 };
  const targetPose = { ...curPose };

  function _apply() {
    const th = clamp01(curPose.thumb);
    // Polegar fecha por fora (-Z) apoiado sobre a falange média do indicador/médio sem atravessar
    thumbRoot.rotation.x = THREE.MathUtils.lerp(0.10, 0.66, th);
    thumbRoot.rotation.y = thumbBaseYaw + curPose.thumbSpread * -side * 0.22;
    thumbRoot.rotation.z = THREE.MathUtils.lerp(-side * 0.18, thumbBaseRoll, th) + curPose.thumbSpread * side * 0.18;
    thumbTip.rotation.x = THREE.MathUtils.lerp(0.08, 0.48, th);

    for (const f of fingersMeta) {
      const ref = fingers[f.name];
      const t = clamp01(curPose[f.name] ?? curPose.middle);
      ref.base.rotation.x = THREE.MathUtils.lerp(0.08, f.c1 + 0.58, t);
      ref.base.rotation.z = f.name === 'index' ? (side * curPose.indexSpread * 0.18) : 0;
      ref.mid.rotation.x = THREE.MathUtils.lerp(0.08, f.c2 + 0.72, t);
      ref.tip.rotation.x = THREE.MathUtils.lerp(0.06, f.c3 + 0.42, t);
    }
  }

  function setFingerPose(pose = {}, immediate = false) {
    if (typeof pose === 'number') {
      const t = clamp01(pose);
      targetPose.thumb = t;
      targetPose.index = t;
      targetPose.middle = t;
      targetPose.ring = t;
      targetPose.pinky = t;
      targetPose.thumbSpread = 0;
      targetPose.indexSpread = 0;
    } else if (pose && typeof pose === 'object') {
      for (const k of ['thumb', 'index', 'middle', 'ring', 'pinky']) {
        if (pose[k] !== undefined) targetPose[k] = clamp01(pose[k]);
      }
      if (pose.thumbSpread !== undefined) targetPose.thumbSpread = THREE.MathUtils.clamp(pose.thumbSpread, -1, 1);
      if (pose.indexSpread !== undefined) targetPose.indexSpread = THREE.MathUtils.clamp(pose.indexSpread, -1, 1);
    }
    if (immediate || true) {
      Object.assign(curPose, targetPose);
      _apply();
    }
  }

  function setGrip(grip = 1.0, immediate = true) {
    setFingerPose(grip, immediate);
  }

  setFingerPose(1.0, true);
  return { group, setGrip, setGripAmount: setGrip, setGripPose: setGrip, setFingerPose, updateFingers: () => {} };
}

// ============================================================================
// 4. BRAÇO MUSCULOSO (DELTÓIDE 3 CABEÇAS, BÍCEPS/BRAQUIAL, TRÍCEPS FERRADURA, ANTEBRAÇO)
// ============================================================================
function buildHulkArm({ name, isLeft, origin, upperLen, lowerLen, skinMat }) {
  const side = isLeft ? 1 : -1;
  const root = new THREE.Group();
  root.name = `${name}Root`;
  root.position.copy(origin);
  root.rotation.order = 'YXZ';

  // Braço superior com deltóide 3 cabeças, bíceps (cabeça curta + longa), braquial lateral e tríceps em ferradura
  const upperGeo = buildParametricTubeGeo({
    yMin: -upperLen - 0.032,
    yMax: 0.088,
    uSegs: 32,
    vSegs: 28,
    capBottom: true,
    capTop: true,
    radiusFn: (theta, v, y, out) => {
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const isOuter = (sinT * side) > 0;
      let r = THREE.MathUtils.lerp(0.088, 0.118, smoothstep(0.0, 0.72, v));
      if (v > 0.76) {
        const dt = (v - 0.76) / 0.24;
        r *= Math.max(0.14, Math.cos(dt * Math.PI * 0.48));
      }

      let px = sinT * r * 1.08;
      let pz = cosT * r * 1.04;

      // 3 cabeças nítidas do deltóide (anterior, lateral, posterior) integradas ao ombro
      const deltBand = smoothstep(0.52, 0.72, v) * (1.0 - smoothstep(0.92, 1.0, v));
      if (deltBand > 0.01) {
        const heads =
          0.025 * Math.max(0, cosT) * smoothstep(-0.3, 0.6, sinT * side) +
          0.032 * Math.max(0, sinT * side) +
          0.024 * Math.max(0, -cosT) * smoothstep(-0.2, 0.6, sinT * side);
        const groove1 = Math.exp(-Math.pow((cosT - 0.55) / 0.15, 2)) * (sinT * side > 0 ? 1 : 0);
        const groove2 = Math.exp(-Math.pow((cosT + 0.50) / 0.15, 2)) * (sinT * side > 0 ? 1 : 0);
        const deltDelta = (heads - 0.013 * (groove1 + groove2)) * deltBand;
        px += sinT * deltDelta + (-side * 0.016 * deltBand);
        pz += cosT * deltDelta;
      }

      // Bíceps (+Z) com divisão sutil entre cabeça curta/longa + braquial lateral + TRÍCEPS EM FERRADURA (-Z)
      const armMid = smoothstep(0.12, 0.34, v) * (1.0 - smoothstep(0.58, 0.74, v));
      if (armMid > 0.01) {
        const bicepSplit = 1.0 - 0.18 * Math.exp(-Math.pow(sinT / 0.18, 2));
        const bicep = Math.max(0, cosT) * 0.038 * armMid * bicepSplit;
        // Braquial na lateral externa entre bíceps e tríceps
        const brachialis = isOuter ? Math.exp(-Math.pow((cosT - 0.18) / 0.24, 2)) * 0.018 * smoothstep(0.16, 0.42, v) * (1 - smoothstep(0.45, 0.62, v)) : 0;

        // Tríceps em ferradura (cabeça longa medial + cabeça lateral externa + tendão achatado perto do cotovelo)
        const tricepLat = isOuter ? Math.max(0, -cosT) * 0.038 * smoothstep(0.28, 0.62, v) : 0;
        const tricepLong = !isOuter ? Math.max(0, -cosT) * 0.036 * smoothstep(0.22, 0.64, v) : 0;
        const tricepTendonFlat = cosT < -0.55 && v < 0.30 ? -0.014 * (1 - v / 0.30) * (-cosT) : 0;

        // Sulco lateral profundo entre bíceps/braquial e cabeça lateral do tríceps
        const sulcus = isOuter ? Math.exp(-Math.pow((cosT + 0.16) / 0.16, 2)) * 0.015 * armMid : 0;

        pz += cosT * (bicep + tricepLat + tricepLong + tricepTendonFlat);
        px += sinT * (brachialis - sulcus + (tricepLat > 0 ? 0.012 * armMid : 0));
      }

      out.x = px;
      out.y = y;
      out.z = pz;
    },
    cavityFn: (x, y, z) => {
      let cav = 0;
      // Sulco profundo entre bíceps e tríceps na face externa
      if (x * side > 0.04 && y > -upperLen * 0.85 && y < -upperLen * 0.18) {
        cav += 0.72 * Math.exp(-Math.pow((z + 0.015) / 0.018, 2));
      }
      // Sulco interno do bíceps + separação entre cabeças do tríceps
      if (z < -0.04 && y > -upperLen * 0.75 && y < -upperLen * 0.24) {
        cav += 0.56 * Math.exp(-Math.pow((x * side - 0.012) / 0.018, 2));
      }
      // Sulcos do deltóide
      if (y > -upperLen * 0.38 && y < 0.04 && x * side > 0.02) {
        cav += 0.48 * Math.exp(-Math.pow((z - 0.055) / 0.016, 2));
        cav += 0.48 * Math.exp(-Math.pow((z + 0.055) / 0.016, 2));
      }
      return clamp01(cav);
    },
  });
  const upperMesh = new THREE.Mesh(upperGeo, skinMat);
  upperMesh.castShadow = true;
  root.add(upperMesh);

  // Cotovelo (olêcrano posterior) + cabeça longa/lateral do tríceps reforçada em relevo
  addMuscleTube(
    root,
    [
      [side * 0.058, -upperLen * 0.24, -0.072],
      [side * 0.068, -upperLen * 0.48, -0.095],
      [side * 0.028, -upperLen * 0.74, -0.078],
    ],
    [0.018, 0.028, 0.014],
    skinMat,
    12,
    8
  );

  // Veia cefálica saliente subindo pelo bíceps
  const veinMat = new THREE.MeshStandardMaterial({ color: 0x38562d, roughness: 0.54, metalness: 0.04 });
  addMuscleTube(
    root,
    [
      [side * 0.032, -upperLen * 0.78, 0.098],
      [side * 0.022, -upperLen * 0.46, 0.120],
      [-side * 0.006, -upperLen * 0.16, 0.102],
    ],
    [0.0034, 0.0046, 0.0028],
    veinMat,
    12,
    6
  );

  // Articulação do cotovelo + antebraço com braquiorradial, extensores e flexores bem marcados
  const joint = new THREE.Group();
  joint.name = `${name}Joint`;
  joint.position.y = -upperLen;
  joint.rotation.order = 'YXZ';

  const lowerGeo = buildParametricTubeGeo({
    yMin: -lowerLen - 0.014,
    yMax: 0.046,
    uSegs: 30,
    vSegs: 24,
    capBottom: true,
    capTop: true,
    radiusFn: (theta, v, y, out) => {
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const baseR = THREE.MathUtils.lerp(0.060, 0.102, smoothstep(0.02, 0.72, v));
      const topCap = v > 0.88 ? Math.cos(((v - 0.88) / 0.12) * Math.PI * 0.42) : 1.0;
      const r = baseR * Math.max(0.28, topCap);

      // Braquiorradial saliente, extensores dorsais e flexores mediais separados por sulcos
      const brachiBand = smoothstep(0.24, 0.56, v) * (1.0 - smoothstep(0.84, 0.96, v));
      const brachi = brachiBand * Math.max(0, sinT * side * 0.74 + cosT * 0.68) * 0.026;
      const extensor = brachiBand * Math.max(0, sinT * side * 0.55 - cosT * 0.72) * 0.020;
      const flexor = brachiBand * Math.max(0, -sinT * side * 0.72 + cosT * 0.42) * 0.020;

      out.x = sinT * (r * 1.06 + brachi + flexor + extensor * 0.7);
      out.y = y;
      out.z = cosT * (r * 0.96 + brachi * 0.85 + extensor * 0.65);
    },
    cavityFn: (x, y, z) => {
      let cav = 0;
      if (y > -lowerLen * 0.25 && z > 0.04) cav += 0.50;
      // Sulcos separando braquiorradial, extensores e ulna
      if (y > -lowerLen * 0.82 && y < -lowerLen * 0.18) {
        if (x * side > 0.03) cav += 0.46 * Math.exp(-Math.pow((z + 0.022) / 0.015, 2));
        if (z > 0.03) cav += 0.40 * Math.exp(-Math.pow((x * side - 0.015) / 0.016, 2));
      }
      return clamp01(cav);
    },
  });
  const lowerMesh = new THREE.Mesh(lowerGeo, skinMat);
  lowerMesh.castShadow = true;
  joint.add(lowerMesh);

  // Veias salientes ramificadas no antebraço + relevo do braquiorradial
  addMuscleTube(
    joint,
    [
      [side * 0.052, -0.035, 0.074],
      [side * 0.068, -lowerLen * 0.40, 0.072],
      [side * 0.044, -lowerLen * 0.86, 0.044],
    ],
    [0.0040, 0.0048, 0.0028],
    veinMat,
    12,
    6
  );
  addMuscleTube(
    joint,
    [
      [side * 0.058, -lowerLen * 0.34, 0.064],
      [side * 0.072, -lowerLen * 0.62, 0.024],
      [side * 0.046, -lowerLen * 0.92, -0.012],
    ],
    [0.0028, 0.0036, 0.0022],
    veinMat,
    10,
    5
  );

  const end = new THREE.Group();
  end.name = `${name}End`;
  end.position.y = -lowerLen;
  end.rotation.order = 'YXZ';

  const glove = createHulkFistHand({ isLeft, skinMat });
  end.add(glove.group);
  joint.add(end);
  root.add(joint);

  return { root, joint, end, handMount: end, glove, upperLen, lowerLen, handScale: 1.0 };
}

// ============================================================================
// 5. PÉS DESCALÇOS ANATÔMICOS COM ARCO PLANTAR DEFINIDO E 5 DEDOS SEPARADOS
// ============================================================================
function buildHulkBareFoot({ endGroup, isLeft, skinMat }) {
  // Lado medial (onde fica o dedão / arco plantar): -X na perna esquerda (+X), +X na perna direita (-X)
  const medial = isLeft ? -1 : 1;
  const nailMat = new THREE.MeshStandardMaterial({
    color: 0xa2b391,
    roughness: 0.44,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const veinMat = new THREE.MeshStandardMaterial({ color: 0x38562d, roughness: 0.56 });

  // Corpo esculpido do pé:
  // - Tornozelo com maléolos esculpidos diretamente na malha (sem esferas!)
  // - Calcanhar firme atrás (-0.052) e tendão de Aquiles
  // - Arco plantar côncavo elevado no lado medial (interno) e apoio plano no lado lateral
  // - Antepé assimétrico inclinado até a base exata de cada dedo (z=+0.116 medial / +0.092 lateral)
  const footGeo = buildParametricTubeGeo({
    yMin: -0.070,
    yMax: 0.032,
    uSegs: 34,
    vSegs: 18,
    capBottom: true,
    capTop: true,
    radiusFn: (theta, v, y, out) => {
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const medDot = sinT * medial; // +1 lado do dedão, -1 lado do mindinho

      // Contorno longitudinal assimétrico: mais longo no lado medial (1º/2º metatarso), recuado no lateral (5º)
      const toeLineZ = cosT > 0
        ? (0.116 + 0.012 * medDot) * Math.pow(cosT, 0.72)
        : -0.054 * Math.pow(-cosT, 0.78);
      // No topo do tornozelo (v -> 1), encolhe para abraçar a base da canela
      const ankleBlend = smoothstep(0.45, 1.0, v);
      const pz = THREE.MathUtils.lerp(toeLineZ, cosT * 0.052, ankleBlend);

      // Largura: calcanhar estreito (0.035), antepé largo (0.062), tornozelo (0.046)
      const isFore = smoothstep(-0.2, 0.75, cosT);
      const halfWidthFoot = THREE.MathUtils.lerp(0.036, 0.063, isFore);
      // Estreitamento sutil na cintura do arco plantar medial
      const archPinch = (medDot > 0.25 && cosT > -0.25 && cosT < 0.45) ? -0.009 * medDot * (1 - ankleBlend) : 0;
      const halfWidth = THREE.MathUtils.lerp(halfWidthFoot + archPinch, 0.045, ankleBlend);

      // Maléolos (ossos do tornozelo) esculpidos diretamente perto de v ~ 0.76..0.94
      const malBand = Math.exp(-Math.pow((v - 0.84) / 0.09, 2)) * (1 - Math.abs(cosT));
      const malBump = malBand * (medDot > 0.4 ? 0.0085 : medDot < -0.4 ? 0.0070 : 0);

      let px = sinT * (halfWidth + malBump);

      // Peito do pé inclinado do tornozelo (z~0.01, y~+0.028) até a base dos dedos (z~+0.11, y~-0.042)
      let py = y;
      if (v > 0.22 && cosT > 0.02) {
        const slope = smoothstep(0.22, 0.96, v) * cosT * 0.052;
        py = Math.max(-0.042, py - slope);
      }
      // Elevação real e visível do arco plantar medial na sola (v < 0.28)
      if (v < 0.28 && medDot > 0.15 && cosT > -0.35 && cosT < 0.55) {
        const archFactor = (1 - v / 0.28) * smoothstep(0.15, 0.85, medDot) * Math.cos(((cosT - 0.10) / 0.45) * Math.PI * 0.45);
        py += 0.016 * Math.max(0, archFactor);
      }

      out.x = px;
      out.y = py;
      out.z = pz;
    },
    cavityFn: (x, y, z) => {
      let cav = 0;
      // Sombra profunda sob o arco plantar medial
      if (y < -0.045 && x * medial > 0.015 && z > -0.01 && z < 0.075) cav += 0.55;
      // Sulcos sutis entre tendões extensores no dorso do pé
      if (y > -0.046 && z > 0.03 && z < 0.115) {
        cav += 0.26 * Math.abs(Math.sin(x * 86.0));
      }
      return clamp01(cav);
    },
  });
  const footMesh = new THREE.Mesh(footGeo, skinMat);
  footMesh.castShadow = true;
  endGroup.add(footMesh);

  // Tendão de Aquiles esculpido atrás do calcanhar
  addMuscleTube(
    endGroup,
    [
      [0, 0.034, -0.034],
      [0, -0.010, -0.046],
      [0, -0.052, -0.046],
    ],
    [0.013, 0.015, 0.014],
    skinMat,
    8,
    6
  );

  // 5 DEDOS SEPARADOS E ESCULPIDOS (dedão largo medial + 4 dedos decrescentes com folga lateral real!)
  // Cada par vizinho possui 2.2-3.2mm de espaço aberto entre si -> ZERO fusão/sobreposição!
  const toeOffsets = [
    { off: 0.044, rw: 0.0155, rh: 0.0138, len: 0.045, z0: 0.112, yaw: 0.03, nailW: 0.0175, nailL: 0.0135 }, // 1º Dedão (largo)
    { off: 0.016, rw: 0.0102, rh: 0.0105, len: 0.045, z0: 0.113, yaw: 0.00, nailW: 0.0110, nailL: 0.0110 }, // 2º Dedo
    { off: -0.007, rw: 0.0096, rh: 0.0100, len: 0.041, z0: 0.109, yaw: -0.02, nailW: 0.0102, nailL: 0.0100 }, // 3º Dedo
    { off: -0.028, rw: 0.0090, rh: 0.0094, len: 0.035, z0: 0.102, yaw: -0.04, nailW: 0.0094, nailL: 0.0092 }, // 4º Dedo
    { off: -0.048, rw: 0.0084, rh: 0.0088, len: 0.028, z0: 0.093, yaw: -0.07, nailW: 0.0084, nailL: 0.0082 }, // 5º Dedo mínimo
  ];

  // Geometria paramétrica dedicada para dedo do pé (falanges articuladas, polpa plantar plana no chão, leito ungueal)
  const makeAnatomicalToeGeo = (len, rw, rh) =>
    buildParametricTubeGeo({
      yMin: 0.0,
      yMax: len,
      uSegs: 14,
      vSegs: 9,
      capBottom: true,
      capTop: true,
      radiusFn: (th, v, y, out) => {
        const sinT = Math.sin(th);
        const cosT = Math.cos(th); // -Z aponta para CIMA (+Y mundo), +Z aponta para o CHÃO (-Y mundo)
        // Junta proximal -> leve estreitamento médio -> polpa arredondada da ponta
        const jointKnuckle = v > 0.28 && v < 0.60 ? 0.06 * Math.sin(((v - 0.28) / 0.32) * Math.PI) : 0;
        const padBulge = v > 0.58 && v < 0.88 ? 0.08 * Math.sin(((v - 0.58) / 0.30) * Math.PI) : 0;
        const tipTaper = v > 0.78 ? Math.cos(((v - 0.78) / 0.22) * Math.PI * 0.45) : 1.0;

        const w = rw * (1.0 + jointKnuckle * 0.5 + padBulge * 0.8) * Math.max(0.32, tipTaper);
        const h = rh * (1.0 + jointKnuckle - (cosT < 0 && v > 0.62 ? 0.14 : 0)) * Math.max(0.32, tipTaper);

        // Sola plana em baixo (+Z no espaço local antes da rotação X) e curva suave em cima (-Z)
        const soleFlatten = cosT > 0.35 ? 0.82 : 1.0;
        const archLift = Math.sin(v * Math.PI) * 0.0020;

        out.x = sinT * w;
        out.y = y;
        out.z = cosT * h * soleFlatten - archLift;
      },
      cavityFn: (x, y, z) => (y > len * 0.35 && y < len * 0.55 && z < -0.002 ? 0.26 : 0),
    });

  for (const t of toeOffsets) {
    const tx = medial * t.off;

    // Tendão extensor no peito do pé ligando o tornozelo até a base do dedo
    addMuscleTube(
      endGroup,
      [
        [tx * 0.42, 0.015, 0.032],
        [tx * 0.76, -0.020, 0.072],
        [tx * 0.96, -0.044, t.z0 + 0.002],
      ],
      [0.0034, 0.0030, 0.0022],
      veinMat,
      8,
      5
    );

    const toeGroup = new THREE.Group();
    toeGroup.position.set(tx, -0.070 + t.rh * 0.84, t.z0);
    // +90 graus em X faz +Y ir para frente (+Z) e -Z ir para cima (+Y)
    toeGroup.rotation.x = Math.PI / 2 + 0.02;
    toeGroup.rotation.z = -medial * t.yaw;

    const toeMesh = new THREE.Mesh(makeAnatomicalToeGeo(t.len, t.rw, t.rh), skinMat);
    toeMesh.castShadow = true;
    toeGroup.add(toeMesh);

    // Unha curta plana e curvada encaixada acima do leito ungueal superior (-Z local -> +Y mundo)
    const nailGeo = makeCurvedNailGeo(t.nailW, t.nailL, 0.0014);
    const nail = new THREE.Mesh(nailGeo, nailMat);
    nail.position.set(0, t.len * 0.74, -t.rh * 0.88 - 0.0014);
    nail.rotation.y = Math.PI;
    toeGroup.add(nail);

    endGroup.add(toeGroup);
  }
}

// ============================================================================
// 6. CALÇA ROXA RASGADA REALISTA COM CORTE EXATO NA CURVA (ZERO CUBOS / QUADRICULADOS!)
// ============================================================================
/**
 * Gera tecido orgânico rasgado por interpolação exata na curva implícita `phi(theta, v) = 0`.
 * Em vez de apagar quadrados da grade (que geram degraus/cubos), toda célula atravessada
 * pelo contorno do rasgo é recortada exatamente sobre a curva suave do rasgo!
 */
function buildSmoothTornClothGeo({
  yMin,
  yMax,
  uSegs = 56,
  vSegs = 40,
  rBaseFn,
  tearWindows = [],
  frayHemBottom = false,
  frayHemTop = false,
}) {
  const cols = uSegs + 1;
  const rows = vSegs + 1;

  // Avalia função de distância implícita (>0 dentro do tecido, <=0 dentro do rasgo orgânico)
  const evalPhi = (theta, v) => {
    let minPhi = 1.0;
    for (const tw of tearWindows) {
      const dTheta = Math.atan2(Math.sin(theta - tw.theta), Math.cos(theta - tw.theta));
      const dV = v - tw.v;
      // Rotação diagonal orgânica para rasgos naturais esticados pelo músculo
      const rot = tw.angle || 0;
      const rx = dTheta * Math.cos(rot) - dV * Math.sin(rot) * 2.2;
      const ry = dTheta * Math.sin(rot) * 0.45 + dV * Math.cos(rot);
      // Ondulação suave contínua usando apenas sin/cos de theta (100% contínua em 0/2PI)
      const ripple =
        0.10 * Math.sin(theta * 9.0 + v * 15.0 + (tw.seed || 0)) +
        0.06 * Math.cos(theta * 15.0 - v * 21.0);
      const dist = Math.sqrt(Math.pow(rx / tw.rTheta, 2) + Math.pow(ry / tw.rV, 2));
      const phi = dist - (1.0 + ripple);
      if (phi < minPhi) minPhi = phi;
    }
    return minPhi;
  };

  const out = { x: 0, y: 0, z: 0 };
  const tmpColor = new THREE.Color();

  // Avalia posição 3D, UV e cor de tecido para qualquer ponto contínuo (theta, v, isHoleEdge)
  const evalVertex = (theta, v, phiVal) => {
    const u = theta / (Math.PI * 2);
    const yBase = THREE.MathUtils.lerp(yMin, yMax, v);
    rBaseFn(theta, v, yBase, out);

    // Borda inferior ou superior desfiada contínua (curva suave em pontas de tecido)
    let hemOffY = 0;
    if (frayHemBottom && v < 0.28) {
      const jWave =
        Math.sin(theta * 5.0 + 0.7) * 0.030 +
        Math.cos(theta * 11.0 - 0.6) * 0.018 +
        Math.sin(theta * 17.0) * 0.008;
      hemOffY = jWave * (1 - v / 0.28);
    }
    if (frayHemTop && v > 0.72) {
      const tWave =
        Math.sin(theta * 6.0 - 0.5) * 0.020 +
        Math.cos(theta * 13.0 + 1.0) * 0.011;
      hemOffY += tWave * ((v - 0.72) / 0.28);
    }

    // Dobras diagonais pesadas do tecido tensionado na coxa/quadril
    const foldCrease =
      Math.sin(theta * 4.0 + v * 9.5) * 0.0065 +
      Math.cos(v * 20.0 - theta * 2.0) * 0.0040;

    // Lábio do rasgo enrolado sutilmente para fora (aspecto de pano esticado/rasgado real)
    const rimProx = phiVal < 0.35 ? Math.max(0, 1.0 - Math.max(0, phiVal) / 0.35) : 0;
    const pushOut = foldCrease + rimProx * 0.0065;
    const rLen = Math.hypot(out.x, out.z) || 1;

    tmpColor.copy(HULK_PANTS_BASE);
    if (foldCrease < 0) tmpColor.lerp(HULK_PANTS_SHADOW, clamp01(-foldCrease * 72));
    if (rimProx > 0.1) tmpColor.lerp(HULK_PANTS_FRAY, clamp01(rimProx * 0.72));

    return {
      x: out.x + (out.x / rLen) * pushOut,
      y: out.y + hemOffY,
      z: out.z + (out.z / rLen) * pushOut,
      u,
      v,
      r: tmpColor.r,
      g: tmpColor.g,
      b: tmpColor.b,
    };
  };

  // Tabela da grade base
  const gridPhi = new Float32Array(rows * cols);
  const gridVertIdx = new Int32Array(rows * cols).fill(-1);
  const posList = [];
  const uvList = [];
  const colList = [];
  const indices = [];

  const pushVert = (vd) => {
    const idx = posList.length / 3;
    posList.push(vd.x, vd.y, vd.z);
    uvList.push(vd.u, vd.v);
    colList.push(vd.r, vd.g, vd.b);
    return idx;
  };

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const theta = (iu / uSegs) * Math.PI * 2;
      gridPhi[iv * cols + iu] = evalPhi(theta, v);
    }
  }

  const getGridVertIdx = (iv, iu) => {
    const k = iv * cols + iu;
    if (gridVertIdx[k] >= 0) return gridVertIdx[k];
    const v = iv / vSegs;
    const theta = (iu / uSegs) * Math.PI * 2;
    const idx = pushVert(evalVertex(theta, v, gridPhi[k]));
    gridVertIdx[k] = idx;
    return idx;
  };

  // Cache de vértices interpolados nas arestas cortadas para costura 100% lisa
  const edgeCache = new Map();
  const getEdgeCutVert = (ivA, iuA, ivB, iuB, phiA, phiB) => {
    const aFirst = ivA < ivB || (ivA === ivB && iuA < iuB);
    const key = aFirst ? `${ivA},${iuA}-${ivB},${iuB}` : `${ivB},${iuB}-${ivA},${iuA}`;
    if (edgeCache.has(key)) return edgeCache.get(key);
    const t = clamp01(phiA / (phiA - phiB || 1e-6));
    const v = THREE.MathUtils.lerp(ivA / vSegs, ivB / vSegs, t);
    const thA = (iuA / uSegs) * Math.PI * 2;
    const thB = (iuB / uSegs) * Math.PI * 2;
    const theta = THREE.MathUtils.lerp(thA, thB, t);
    const idx = pushVert(evalVertex(theta, v, 0.0));
    edgeCache.set(key, idx);
    return idx;
  };

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      // Quatro cantos no sentido anti-horário para normal externa: P0(iv,iu) -> P1(iv,iu+1) -> P2(iv+1,iu+1) -> P3(iv+1,iu)
      const cCoords = [
        [iv, iu],
        [iv, iu + 1],
        [iv + 1, iu + 1],
        [iv + 1, iu],
      ];
      const phis = cCoords.map(([r, c]) => gridPhi[r * cols + c]);

      const allOut = phis.every((p) => p <= 0);
      if (allOut) continue;

      const allIn = phis.every((p) => p > 0);
      if (allIn) {
        const i0 = getGridVertIdx(iv, iu);
        const i1 = getGridVertIdx(iv, iu + 1);
        const i2 = getGridVertIdx(iv + 1, iu + 1);
        const i3 = getGridVertIdx(iv + 1, iu);
        indices.push(i0, i1, i2);
        indices.push(i0, i2, i3);
        continue;
      }

      // Recorte exato ao longo do contorno phi = 0 (ZERO degraus quadrados!)
      const poly = [];
      for (let e = 0; e < 4; e++) {
        const next = (e + 1) & 3;
        const [rA, cA] = cCoords[e];
        const [rB, cB] = cCoords[next];
        const pA = phis[e];
        const pB = phis[next];
        if (pA > 0) poly.push(getGridVertIdx(rA, cA));
        if ((pA > 0) !== (pB > 0)) {
          poly.push(getEdgeCutVert(rA, cA, rB, cB, pA, pB));
        }
      }
      for (let k = 1; k < poly.length - 1; k++) {
        indices.push(poly[0], poly[k], poly[k + 1]);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posList, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvList, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colList, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Cria um fiapo/retalho orgânico pontiagudo curvado (zero cones, zero blocos)
 * para as barras rasgadas da calça no meio da canela e na cintura.
 */
function addOrganicClothTatter(parent, { theta, yTop, length, width, radiusFn, pantsMat }) {
  const geo = buildParametricTubeGeo({
    yMin: yTop - length,
    yMax: yTop,
    uSegs: 6,
    vSegs: 6,
    capBottom: false,
    capTop: false,
    radiusFn: (th, v, y, out) => {
      // Faixa fina curva abraçando a perna (não tubo fechado!) afinando até uma ponta orgânica
      const span = ((th / (Math.PI * 2)) - 0.5) * 2.0; // -1..1
      const taper = smoothstep(0.0, 0.85, v);
      const localTheta = theta + span * width * taper;
      const base = { x: 0, y: 0, z: 0 };
      radiusFn(localTheta, 0.08 + v * 0.14, y, base);
      const rLen = Math.hypot(base.x, base.z) || 1;
      // Enrola suavemente para fora na ponta rasgada
      const curlOut = (1 - v) * 0.008;
      out.x = base.x + (base.x / rLen) * curlOut;
      out.y = y;
      out.z = base.z + (base.z / rLen) * curlOut;
    },
    paintOpts: { base: HULK_PANTS_BASE, shadow: HULK_PANTS_SHADOW, highlight: HULK_PANTS_FRAY, normalStrength: 0.20 },
  });
  const mesh = new THREE.Mesh(geo, pantsMat);
  mesh.castShadow = true;
  parent.add(mesh);
}

function buildHulkPantsPelvis({ pelvis, pantsMat }) {
  // Cós anatômico que abraça a cintura em V (sem degrau reto ou quadrado!),
  // descendo suavemente no centro frontal e contornando a crista ilíaca e os glúteos.
  const waistGeo = buildParametricTubeGeo({
    yMin: -0.095,
    yMax: 0.105,
    uSegs: 40,
    vSegs: 18,
    capBottom: true,
    capTop: true,
    radiusFn: (theta, v, y, out) => {
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      // Cintura justa em cima (0.182 abraçando o tronco em V) e quadril musculoso em baixo (0.242) — sem barril quadrado!
      const rx = THREE.MathUtils.lerp(0.242, 0.182, smoothstep(0.08, 0.96, v));
      const rz = cosT > 0
        ? THREE.MathUtils.lerp(0.176, 0.150, v)
        : THREE.MathUtils.lerp(0.204, 0.146, v);

      // Assimetria sutil de caimento da calça rasgada + dobras pesadas para virilha/glúteos
      const asymY = 0.008 * sinT * smoothstep(0.4, 1.0, v);
      const vDipFront = cosT > 0.15 && v > 0.65 ? -0.020 * cosT * ((v - 0.65) / 0.35) : 0;
      const folds =
        Math.sin(theta * 5.0 + v * 5.5) * 0.0065 +
        (cosT > 0.2 ? Math.sin(Math.abs(sinT) * 14.0 - v * 9.0) * 0.0055 : 0);
      const topFray = v > 0.84 ? Math.sin(theta * 11.0 + 0.4) * 0.007 * ((v - 0.84) / 0.16) : 0;

      out.x = sinT * (rx + folds);
      out.y = y + vDipFront + asymY + topFray;
      out.z = cosT * (rz + folds);
    },
    cavityFn: (x, y, z) => {
      let cav = 0;
      if (z > 0.08 && y < -0.01) cav += 0.58 * Math.exp(-Math.pow(x / 0.034, 2));
      if (z < -0.09 && y < 0.02) cav += 0.60 * Math.exp(-Math.pow(x / 0.028, 2));
      return clamp01(cav);
    },
    paintOpts: { base: HULK_PANTS_BASE, shadow: HULK_PANTS_SHADOW, highlight: HULK_PANTS_FRAY, normalStrength: 0.22 },
  });
  const waistMesh = new THREE.Mesh(waistGeo, pantsMat);
  waistMesh.castShadow = true;
  pelvis.add(waistMesh);

  // Vista da braguilha e 4 passantes rasgados inclinados seguindo o cós anatômico
  addMuscleTube(
    pelvis,
    [
      [0.0, 0.078, 0.144],
      [0.0, 0.012, 0.158],
      [0.0, -0.052, 0.158],
    ],
    [0.012, 0.014, 0.010],
    pantsMat,
    8,
    6,
    null,
    { base: HULK_PANTS_BASE, shadow: HULK_PANTS_SHADOW, highlight: HULK_PANTS_FRAY }
  );

  for (const ang of [-2.35, -0.82, 0.82, 2.35]) {
    const sinA = Math.sin(ang);
    const cosA = Math.cos(ang);
    const yDip = cosA > 0.15 ? -0.016 * cosA : 0;
    addMuscleTube(
      pelvis,
      [
        [sinA * 0.188, 0.086 + yDip + 0.006 * sinA, cosA * 0.146],
        [sinA * 0.194, 0.048 + yDip + 0.004 * sinA, cosA * 0.150],
      ],
      [0.0085, 0.0095],
      pantsMat,
      4,
      6,
      null,
      { base: HULK_PANTS_BASE, shadow: HULK_PANTS_SHADOW, highlight: HULK_PANTS_FRAY }
    );
  }
}

function buildHulkLeg({ name, isLeft, origin, upperLen, lowerLen, skinMat, pantsMat }) {
  const side = isLeft ? 1 : -1;
  const root = new THREE.Group();
  root.name = `${name}Root`;
  root.position.copy(origin);
  root.rotation.order = 'YXZ';

  // 1. Coxa verde fortemente esculpida (reto femoral, vasto lateral, vasto medial, posteriores/isquiotibiais)
  const thighSkinGeo = buildParametricTubeGeo({
    yMin: -upperLen - 0.032,
    yMax: 0.045,
    uSegs: 32,
    vSegs: 24,
    capBottom: true,
    capTop: true,
    radiusFn: (theta, v, y, out) => {
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const hipBlend = v > 0.74 ? (1.0 - 0.34 * smoothstep(0.74, 1.0, v)) : 1.0;
      const rBase = THREE.MathUtils.lerp(0.102, 0.142, smoothstep(0.05, 0.76, v)) * hipBlend;
      const rectusFem = cosT > 0.2 ? cosT * 0.022 * smoothstep(0.15, 0.80, v) * hipBlend : 0;
      const vastusLat = (sinT * side) > 0.15 ? (sinT * side) * 0.026 * smoothstep(0.20, 0.76, v) * hipBlend : 0;
      const vastusMed = (sinT * side) < -0.15 && v < 0.42 ? (-sinT * side) * 0.018 * (1 - v / 0.42) : 0;
      const hamstring = cosT < -0.25 ? (-cosT) * 0.020 * smoothstep(0.15, 0.78, v) * hipBlend : 0;
      out.x = sinT * (rBase + vastusLat + vastusMed);
      out.y = y;
      out.z = cosT * (rBase * 1.02 + rectusFem + hamstring);
    },
    cavityFn: (x, y, z) => {
      let cav = 0;
      if (z > 0.06 && y > -upperLen * 0.85) {
        cav += 0.45 * Math.exp(-Math.pow((x * side - 0.054) / 0.018, 2));
      }
      return clamp01(cav);
    },
  });
  const thighSkinMesh = new THREE.Mesh(thighSkinGeo, skinMat);
  thighSkinMesh.castShadow = true;
  root.add(thighSkinMesh);

  // 2. Calça roxa na coxa com rasgos orgânicos assimétricos por recorte exato de curva (ZERO cubos!)
  const thighPantsBaseFn = (theta, v, y, out) => {
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    const hipBlend = v > 0.74 ? (1.0 - 0.34 * smoothstep(0.74, 1.0, v)) : 1.0;
    const rBase = THREE.MathUtils.lerp(0.118, 0.156, smoothstep(0.04, 0.76, v)) * hipBlend;
    const rectusFem = cosT > 0.2 ? cosT * 0.022 * smoothstep(0.15, 0.80, v) * hipBlend : 0;
    const vastusLat = (sinT * side) > 0.15 ? (sinT * side) * 0.027 * smoothstep(0.20, 0.76, v) * hipBlend : 0;
    const vastusMed = (sinT * side) < -0.15 && v < 0.42 ? (-sinT * side) * 0.018 * (1 - v / 0.42) : 0;
    const hamstring = cosT < -0.25 ? (-cosT) * 0.020 * smoothstep(0.15, 0.78, v) * hipBlend : 0;
    out.x = sinT * (rBase + vastusLat + vastusMed);
    out.y = y;
    out.z = cosT * (rBase * 1.04 + rectusFem + hamstring);
  };
  const thighTears = isLeft
    ? [
        { theta: 0.48, v: 0.54, rTheta: 0.50, rV: 0.15, angle: 0.25, seed: 1.2 },
        { theta: 0.06, v: 0.07, rTheta: 0.68, rV: 0.14, angle: 0.0, seed: 2.5 },
      ]
    : [
        { theta: -0.44, v: 0.50, rTheta: 0.56, rV: 0.16, angle: -0.32, seed: 3.7 },
        { theta: -0.05, v: 0.07, rTheta: 0.68, rV: 0.14, angle: 0.0, seed: 4.9 },
      ];
  const thighPantsGeo = buildSmoothTornClothGeo({
    yMin: -upperLen + 0.010,
    yMax: 0.048,
    uSegs: 52,
    vSegs: 36,
    rBaseFn: thighPantsBaseFn,
    tearWindows: thighTears,
    frayHemBottom: false,
  });
  const thighPantsMesh = new THREE.Mesh(thighPantsGeo, pantsMat);
  thighPantsMesh.castShadow = true;
  root.add(thighPantsMesh);

  // Articulação do joelho + panturrilha detalhada + calça até o meio da canela (SEM quadriculados perto dos pés!)
  const joint = new THREE.Group();
  joint.name = `${name}Joint`;
  joint.position.y = -upperLen;
  joint.rotation.order = 'YXZ';

  // Patela verde anatômica definida no joelho
  const patella = new THREE.Mesh(new THREE.SphereGeometry(0.050, 14, 12), skinMat);
  patella.scale.set(1.02, 1.14, 0.76);
  patella.position.set(0, -0.012, 0.066);
  joint.add(patella);

  // Perna inferior verde (gastrocnêmio duplo proeminente, sóleo, crista da tíbia, tendão de Aquiles)
  const shinSkinGeo = buildParametricTubeGeo({
    yMin: -lowerLen - 0.010,
    yMax: 0.045,
    uSegs: 32,
    vSegs: 26,
    capBottom: true,
    capTop: true,
    radiusFn: (theta, v, y, out) => {
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      let r = THREE.MathUtils.lerp(0.058, 0.102, smoothstep(0.02, 0.82, v));

      // Gastrocnêmio duplo bem destacado + estreitamento real no tornozelo
      const calfBand = smoothstep(0.28, 0.52, v) * (1.0 - smoothstep(0.76, 0.94, v));
      const doubleCalf = cosT < -0.05
        ? (-cosT) * (0.040 * (0.70 + 0.30 * Math.sin(Math.abs(sinT) * Math.PI)) * (1 - 0.48 * Math.exp(-Math.pow(sinT / 0.20, 2))))
        : 0;
      const shinCrest = cosT > 0.65 ? Math.pow(cosT, 3) * 0.014 * smoothstep(0.1, 0.8, v) : 0;

      out.x = sinT * (r * 1.04 + calfBand * 0.020);
      out.y = y;
      out.z = cosT * (r + doubleCalf * calfBand + shinCrest);
    },
    cavityFn: (x, y, z) => {
      let cav = 0;
      if (z < -0.04 && y > -lowerLen * 0.86 && y < -lowerLen * 0.20) {
        cav += 0.62 * Math.exp(-Math.pow(x / 0.017, 2));
      }
      // Depressão lateral fibular da canela
      if (y > -lowerLen * 0.82 && y < -lowerLen * 0.25 && Math.abs(x) > 0.045) {
        cav += 0.38 * Math.exp(-Math.pow((z - 0.015) / 0.018, 2));
      }
      return clamp01(cav);
    },
  });
  const shinSkinMesh = new THREE.Mesh(shinSkinGeo, skinMat);
  shinSkinMesh.castShadow = true;
  joint.add(shinSkinMesh);

  // Calça roxa na parte superior da canela (termina no MEIO da canela em yMin=-0.38*lowerLen,
  // 26cm acima do pé, com borda serrilhada lisa e abertura oval suave expondo o joelho!)
  const shinPantsBaseFn = (theta, v, y, out) => {
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    const vFull = THREE.MathUtils.lerp(0.62, 1.0, v);
    const r = THREE.MathUtils.lerp(0.106, 0.120, v);
    const calfPush = cosT < -0.1 ? (-cosT) * 0.036 * smoothstep(0.2, 0.9, vFull) : 0;
    const shinCrest = cosT > 0.65 ? Math.pow(cosT, 3) * 0.012 : 0;
    out.x = sinT * (r * 1.08);
    out.y = y;
    out.z = cosT * (r + calfPush + shinCrest);
  };
  const shinPantsGeo = buildSmoothTornClothGeo({
    yMin: -lowerLen * 0.38,
    yMax: 0.016,
    uSegs: 52,
    vSegs: 28,
    rBaseFn: shinPantsBaseFn,
    tearWindows: [
      { theta: 0.0, v: 0.86, rTheta: 0.84, rV: 0.24, angle: 0.0, seed: isLeft ? 5.1 : 6.4 },
    ],
    frayHemBottom: true,
    frayHemTop: true,
  });
  const shinPantsMesh = new THREE.Mesh(shinPantsGeo, pantsMat);
  shinPantsMesh.castShadow = true;
  joint.add(shinPantsMesh);

  // 5 pontas/retalhos curvos naturais pendentes na barra do meio da canela (sem cones nem cubos!)
  for (let ti = 0; ti < 5; ti++) {
    const ang = (ti / 5) * Math.PI * 2 + (isLeft ? 0.3 : -0.3);
    addOrganicClothTatter(joint, {
      theta: ang,
      yTop: -lowerLen * 0.36,
      length: 0.048 + (ti % 2) * 0.018,
      width: 0.18,
      radiusFn: shinPantsBaseFn,
      pantsMat,
    });
  }

  const end = new THREE.Group();
  end.name = `${name}End`;
  end.position.y = -lowerLen;
  buildHulkBareFoot({ endGroup: end, isLeft, skinMat });
  joint.add(end);
  root.add(joint);

  return { root, joint, end, handMount: end, glove: null, upperLen, lowerLen, handScale: 1.0 };
}

// ============================================================================
// CONSTRUTOR PRINCIPAL EXCLUSIVO DO PERSONAGEM HULK
// ============================================================================
export function buildDedicatedHulkRig({ options = {}, createWeaponWorldMesh }) {
  const root = new THREE.Group();
  root.name = 'skin_hulk';

  const modelPivot = new THREE.Group();
  modelPivot.rotation.y = Math.PI;
  root.add(modelPivot);

  const pelvis = new THREE.Group();
  pelvis.name = 'pelvis';
  pelvis.position.set(0, 0.96, 0);
  pelvis.rotation.order = 'YXZ';
  modelPivot.add(pelvis);

  const spine = new THREE.Group();
  spine.name = 'spine';
  spine.position.set(0, 0.075, 0);
  spine.rotation.order = 'YXZ';
  pelvis.add(spine);

  const chest = new THREE.Group();
  chest.name = 'chest';
  chest.position.set(0, 0.25, 0);
  chest.rotation.order = 'YXZ';
  spine.add(chest);

  const torsoHeight = 0.50;
  const neck = new THREE.Group();
  neck.name = 'neck';
  neck.position.set(0, torsoHeight - 0.22, 0.012);
  chest.add(neck);

  const headGroup = new THREE.Group();
  headGroup.name = 'headGroup';
  headGroup.position.set(0, 0.102, 0.014);
  headGroup.rotation.order = 'YXZ';
  neck.add(headGroup);

  const weaponMount = new THREE.Group();
  weaponMount.name = 'weaponMount';
  chest.add(weaponMount);

  const skinBump = getClothCreaseBumpTexture('muscle');
  const clothBump = getClothCreaseBumpTexture('cloth');
  const skinMat = makeHulkSkinMat(skinBump);
  const pantsMat = makeHulkPantsMat(clothBump);

  buildHulkTorsoAndNeck({
    spine,
    neck,
    chestZ: 0.218,
    skinMat,
    torsoHeight,
  });

  buildHulkHead({ headGroup, skinMat });
  buildHulkPantsPelvis({ pelvis, pantsMat });

  const leftArm = buildHulkArm({
    name: 'leftArm',
    isLeft: true,
    origin: new THREE.Vector3(0.326, torsoHeight - 0.042, 0.0),
    upperLen: 0.305,
    lowerLen: 0.275,
    skinMat,
  });
  const rightArm = buildHulkArm({
    name: 'rightArm',
    isLeft: false,
    origin: new THREE.Vector3(-0.326, torsoHeight - 0.042, 0.0),
    upperLen: 0.305,
    lowerLen: 0.275,
    skinMat,
  });

  const leftLeg = buildHulkLeg({
    name: 'leftLeg',
    isLeft: true,
    origin: new THREE.Vector3(0.144, -0.030, 0.0),
    upperLen: 0.435,
    lowerLen: 0.425,
    skinMat,
    pantsMat,
  });
  const rightLeg = buildHulkLeg({
    name: 'rightLeg',
    isLeft: false,
    origin: new THREE.Vector3(-0.144, -0.030, 0.0),
    upperLen: 0.435,
    lowerLen: 0.425,
    skinMat,
    pantsMat,
  });

  spine.add(leftArm.root, rightArm.root);
  pelvis.add(leftLeg.root, rightLeg.root);

  let currentWeaponMesh = null;
  const equipWeapon = (wId, wSkinId = 0, st = false, stCount = 0) => {
    if (currentWeaponMesh) {
      weaponMount.remove(currentWeaponMesh);
      currentWeaponMesh = null;
    }
    if (!wId) return;
    currentWeaponMesh = createWeaponWorldMesh(wId, wSkinId, st, stCount);
    currentWeaponMesh.scale.setScalar(1.12);
    currentWeaponMesh.rotation.y = Math.PI;
    weaponMount.add(currentWeaponMesh);
  };
  if (options.weaponId) {
    equipWeapon(options.weaponId, options.weaponSkinId || 0, !!options.isStatTrack, options.statCount || 0);
  }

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
    const L1 = arm.upperLen;
    const L2 = arm.lowerLen;
    const palmDrop = 0.095;
    _ikO.copy(arm.root.position);
    _ikPole.set(sideSign * 0.65, -0.78, -0.26).normalize();

    const computeElbowForWrist = (wristVec) => {
      _ikDir.subVectors(wristVec, _ikO);
      const rawDist = _ikDir.length();
      const D = THREE.MathUtils.clamp(rawDist, 0.16, (L1 + L2) * 0.985);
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

    _ikDir.subVectors(targetPalmSpine, _ikO);
    if (_ikDir.lengthSq() > 1e-5) _ikDir.normalize();
    else _ikDir.set(0, -1, 0);
    _ikWrist.copy(targetPalmSpine).addScaledVector(_ikDir, -palmDrop);
    computeElbowForWrist(_ikWrist);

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
    _ikLocZ.crossVectors(_ikXSafe(_ikLocX), _ikLocY).normalize();

    _ikBasis.makeBasis(_ikLocX, _ikLocY, _ikLocZ);
    arm.root.rotation.setFromRotationMatrix(_ikBasis, 'YXZ');
    arm.joint.rotation.set(jx, 0, 0);
    arm.end.rotation.set(0, gripRollY, 0);
  };

  function _ikXSafe(v) {
    return v;
  }

  const applyIdlePowerPoseArms = (breath = 0) => {
    // Braços afastados do tronco com leve curvatura natural para frente/dentro + punhos fechados com polegares à frente e 4 dedos visíveis
    leftArm.root.rotation.set(-0.09 + breath * 0.014, -0.18, 0.28 + breath * 0.010);
    leftArm.joint.rotation.set(-0.42, 0, -0.10);
    leftArm.end.rotation.set(0.04, 1.48, -0.06);
    leftArm.glove?.setFingerPose(1.0, true);

    rightArm.root.rotation.set(-0.09 + breath * 0.014, 0.18, -0.28 - breath * 0.010);
    rightArm.joint.rotation.set(-0.42, 0, 0.10);
    rightArm.end.rotation.set(0.04, -1.48, 0.06);
    rightArm.glove?.setFingerPose(1.0, true);
  };

  const alignArmsToCurrentWeapon = (breath = 0) => {
    if (!currentWeaponMesh || !currentWeaponMesh.visible) {
      applyIdlePowerPoseArms(breath);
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
      rightArm.glove?.setFingerPose({ thumb: 0.94, index: 0.98, middle: 1.0, ring: 1.0, pinky: 1.0 }, true);
    } else {
      rightArm.glove?.setFingerPose({ thumb: 0.88, index: 0.64, middle: 0.94, ring: 0.96, pinky: 0.96 }, true);
    }

    if (handMode === 'knife' || handMode === 'nade') {
      leftArm.root.rotation.set(-0.10 + breath * 0.016, 0.14, 0.28);
      leftArm.joint.rotation.set(-0.40, 0, -0.14);
      leftArm.end.rotation.set(0.06, 1.15, -0.06);
      leftArm.glove?.setFingerPose(1.0, true);
    } else {
      if (ud.leftGripAnchor) _ikLeftAnchor.copy(ud.leftGripAnchor);
      else _ikLeftAnchor.set(-0.02, -0.01, -0.38);
      _ikTarget.copy(_ikLeftAnchor).applyMatrix4(_ikMat4);
      solveArmToPalm(leftArm, _ikTarget, 1, handMode === 'pistol' ? Math.PI * 0.44 : Math.PI * 0.65);
      leftArm.glove?.setFingerPose({ thumb: 0.84, index: 0.86, middle: 0.90, ring: 0.92, pinky: 0.92 }, true);
    }
  };

  const clampHulkRig = () => {
    pelvis.position.y = THREE.MathUtils.clamp(pelvis.position.y, 0.58, 1.02);
    spine.rotation.x = THREE.MathUtils.clamp(spine.rotation.x, -0.35, 0.55);
    chest.rotation.x = THREE.MathUtils.clamp(chest.rotation.x, -0.25, 0.35);
    neck.rotation.x = THREE.MathUtils.clamp(neck.rotation.x, -0.45, 0.45);
    headGroup.rotation.x = THREE.MathUtils.clamp(headGroup.rotation.x, -0.75, 0.75);
    headGroup.rotation.y = THREE.MathUtils.clamp(headGroup.rotation.y, -1.1, 1.1);
  };

  const poseLobbyIdle = (t = 0) => {
    const breath = Math.sin(t * 1.8);
    pelvis.position.y = 0.955 + breath * 0.004;
    pelvis.rotation.set(0, 0, 0);
    spine.rotation.set(0.03 + breath * 0.006, 0, 0);
    chest.rotation.set(0.015, 0, 0);
    headGroup.rotation.set(-0.025 + breath * 0.01, 0, 0);

    leftLeg.root.rotation.set(-0.02, 0.13, 0.095);
    leftLeg.joint.rotation.set(0.06, 0, 0);
    leftLeg.end.rotation.set(-0.04, 0, -0.095);

    rightLeg.root.rotation.set(-0.02, -0.13, -0.095);
    rightLeg.joint.rotation.set(0.06, 0, 0);
    rightLeg.end.rotation.set(-0.04, 0, 0.095);

    if (currentWeaponMesh) {
      currentWeaponMesh.visible = true;
      const mode = currentWeaponMesh.userData?.handMode || 'rifle';
      if (mode === 'pistol') {
        weaponMount.position.set(-0.14, 0.04 + breath * 0.004, 0.36);
        weaponMount.rotation.set(-0.20 + breath * 0.015, 0.28, 0.04);
      } else if (mode === 'knife' || mode === 'nade') {
        weaponMount.position.set(-0.25, 0.04 + breath * 0.004, 0.34);
        weaponMount.rotation.set(-0.10 + breath * 0.012, 0.22, -0.08);
      } else {
        weaponMount.position.set(-0.13, 0.0 + breath * 0.004, 0.34);
        weaponMount.rotation.set(0.22 + breath * 0.012, 0.85, -0.10);
      }
    }
    alignArmsToCurrentWeapon(breath);
    clampHulkRig();
  };

  const poseCombat = ({ walkPhase = 0, crouching = false, aiming = false, recoil = 0 } = {}) => {
    const swing = Math.sin(walkPhase) * (crouching ? 0.30 : 0.50);
    pelvis.position.y = crouching ? 0.72 : 0.955 + Math.abs(swing) * 0.024;
    pelvis.rotation.set(0, 0, 0);
    spine.rotation.set(crouching ? 0.16 : 0.04, 0, 0);
    chest.rotation.set(0.015, 0, 0);
    headGroup.rotation.set(-0.02, 0, 0);

    leftLeg.root.rotation.set(crouching ? -0.45 : swing, 0.08, 0.06);
    leftLeg.joint.rotation.set(crouching ? 0.90 : Math.max(0, -swing * 0.62), 0, 0);
    leftLeg.end.rotation.set(0, 0, -0.06);

    rightLeg.root.rotation.set(crouching ? -0.45 : -swing, -0.08, -0.06);
    rightLeg.joint.rotation.set(crouching ? 0.90 : Math.max(0, swing * 0.62), 0, 0);
    rightLeg.end.rotation.set(0, 0, 0.06);

    if (currentWeaponMesh) {
      currentWeaponMesh.visible = true;
      const mode = currentWeaponMesh.userData?.handMode || 'rifle';
      if (mode === 'pistol') {
        weaponMount.position.set(-0.06, (aiming ? 0.13 : 0.09) + recoil * 0.012, 0.34 - recoil * 0.03);
        weaponMount.rotation.set(-0.02 - recoil * 0.18, 0.06, 0);
      } else if (mode === 'knife' || mode === 'nade') {
        weaponMount.position.set(-0.22, 0.07 + recoil * 0.012, 0.33 - recoil * 0.03);
        weaponMount.rotation.set(-0.10 - recoil * 0.45, 0.14, -0.06);
      } else {
        weaponMount.position.set(-0.12, (aiming ? 0.10 : 0.07) + recoil * 0.012, 0.31 - recoil * 0.03);
        weaponMount.rotation.set(-0.02 - recoil * 0.14, aiming ? 0.24 : 0.34, 0);
      }
    }
    alignArmsToCurrentWeapon(0);
    clampHulkRig();
  };

  const poseSkydiving = (t = 0) => {
    if (currentWeaponMesh) currentWeaponMesh.visible = false;
    const flutter = Math.sin(t * 14);
    pelvis.position.y = 0.92;
    pelvis.rotation.set(-1.15 + flutter * 0.04, 0, Math.sin(t * 3.5) * 0.08);
    spine.rotation.set(0.10, 0, 0);
    headGroup.rotation.set(0.35, 0, 0);

    leftLeg.root.rotation.set(-0.85 + flutter * 0.10, 0, 0.24);
    leftLeg.joint.rotation.set(0.35, 0, 0);
    leftLeg.end.rotation.set(0, 0, 0);
    rightLeg.root.rotation.set(-0.85 - flutter * 0.10, 0, -0.24);
    rightLeg.joint.rotation.set(0.35, 0, 0);
    rightLeg.end.rotation.set(0, 0, 0);

    rightArm.root.rotation.set(-0.6 + flutter * 0.08, 0, -0.95);
    rightArm.joint.rotation.set(-0.35, 0, 0);
    rightArm.end.rotation.set(0, 0, 0);
    leftArm.root.rotation.set(-0.6 - flutter * 0.08, 0, 0.95);
    leftArm.joint.rotation.set(-0.35, 0, 0);
    leftArm.end.rotation.set(0, 0, 0);
    rightArm.glove?.setFingerPose(0.25, true);
    leftArm.glove?.setFingerPose(0.25, true);
  };

  poseLobbyIdle(0);

  return {
    root,
    group: root,
    skinKey: 'hulk',
    pelvis,
    spine,
    chest,
    neck,
    headGroup,
    upperBody: pelvis,
    bodyMesh: spine,
    headMesh: headGroup,
    leftLeg: leftLeg.root,
    rightLeg: rightLeg.root,
    limbs: { leftArm, rightArm, leftLeg, rightLeg },
    weaponMount,
    getWeaponMesh: () => currentWeaponMesh,
    equipWeapon,
    poseLobbyIdle,
    poseCombat,
    poseSkydiving,
    clampRig: clampHulkRig,
  };
}
