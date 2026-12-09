import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildMapNavMesh } from './navmesh.js';

/**
 * ============================================================================
 * CONFIGURAÇÃO DO MODELO .GLB EXCLUSIVO DO PRIMEIRO MAPA (SANDSTONE)
 * - Altera APENAS o primeiro mapa ('sandstone' / 'dust_mirage').
 * - Os outros 6 mapas, movimentação, colisões, balística e armas ficam intactos.
 * - Em caso de erro, CORS no navegador/WebView ou demora (timeout), ativa
 *   automaticamente o primeiro mapa procedural como fallback sem erros fatais.
 * ============================================================================
 */
export const FIRST_MAP_GLB_CONFIG = {
  enabled: true,
  url: 'https://raw.githubusercontent.com/ea379304-afk/glbs/48d1d5ccfc5be2fe736024b671c678fe7ef0cebf/de_chateau_cs_1.6_port.glb',
  timeoutMs: 45000,
  autoNormalizeSize: true,
  targetFootprint: 100.0,
  alignFloorToZero: true,
  alignFloorMode: 'dominant',
  replaceProceduralVisuals: true,
  syncGlbCollisions: true,
  showDebugStatus: false,
  scale: 1.0,
  position: { x: 0.0, y: 0.0, z: 0.0 },
  rotation: { x: 0.0, y: 0.0, z: 0.0 },
};

let _firstMapGlbTemplateCache = null;
let _firstMapGlbLoadPromise = null;
let _firstMapGlbLastError = null;

export function preloadFirstMapGlb() {
  return loadFirstMapGlbTemplate();
}

/**
 * ============================================================================
 * CONFIGURAÇÃO DO MODELO .GLB EXCLUSIVO DO MAPA PROVINCE (2º à direita de Sandstone)
 * - Altera APENAS o mapa 'province' ('inferno_town').
 * - Sandstone ('dust_mirage') e os demais 5 mapas ficam 100% intactos.
 * - Em caso de erro ou timeout, ativa o mapa procedural como fallback.
 * ============================================================================
 */
export const PROVINCE_GLB_CONFIG = {
  enabled: true,
  url: 'https://raw.githubusercontent.com/ea379304-afk/glbs/7fde1fe162ee7036657af4fa000afdfc3ba06095/cs_havana_cs_1.6_port.glb',
  timeoutMs: 45000,
  autoNormalizeSize: true,
  targetFootprint: 100.0,
  alignFloorToZero: true,
  alignFloorMode: 'dominant',
  replaceProceduralVisuals: true,
  syncGlbCollisions: true,
  scale: 1.0,
  position: { x: 0.0, y: 0.0, z: 0.0 },
  rotation: { x: 0.0, y: 0.0, z: 0.0 },
};

let _provinceGlbTemplateCache = null;
let _provinceGlbLoadPromise = null;
let _provinceGlbLastError = null;
let _provinceGlbAttemptedFailed = false;

export function preloadProvinceMapGlb() {
  return loadProvinceMapGlbTemplate();
}

/**
 * ============================================================================
 * CONFIGURAÇÃO DO MODELO .GLB EXCLUSIVO DO MAPA RUST ('rust' / 'nuke_yard')
 * - Altera EXCLUSIVAMENTE o mapa Rust ('nuke_yard').
 * - Sandstone ('dust_mirage'), Province ('inferno_town') e demais mapas intactos.
 * - Mantém fallback automático para o mapa procedural em caso de erro/timeout.
 * ============================================================================
 */
export const RUST_GLB_CONFIG = {
  enabled: true,
  url: 'https://raw.githubusercontent.com/ea379304-afk/glbs/35579cbc4a30f56da1e576ff2d1f6fb40cfbc2a3/de_dust2_cs_1.6_port.glb',
  timeoutMs: 45000,
  autoNormalizeSize: true,
  targetFootprint: 100.0,
  alignFloorToZero: true,
  alignFloorMode: 'dominant',
  replaceProceduralVisuals: true,
  syncGlbCollisions: true,
  scale: 1.0,
  position: { x: 0.0, y: 0.0, z: 0.0 },
  rotation: { x: 0.0, y: 0.0, z: 0.0 },
};

let _rustGlbTemplateCache = null;
let _rustGlbLoadPromise = null;
let _rustGlbLastError = null;
let _rustGlbAttemptedFailed = false;

export function preloadRustMapGlb() {
  return loadRustMapGlbTemplate();
}

/**
 * ============================================================================
 * CONFIGURAÇÃO DO MODELO .GLB EXCLUSIVO DO MAPA ZONE 9 ('zone9' / 'zone9_lab')
 * - Altera EXCLUSIVAMENTE o mapa Zone 9 ('zone9_lab').
 * - Sandstone ('dust_mirage'), Rust ('nuke_yard'), Province ('inferno_town') e demais mapas intactos.
 * - Mantém fallback automático para o mapa procedural em caso de erro/timeout.
 * ============================================================================
 */
export const ZONE9_GLB_CONFIG = {
  enabled: true,
  url: 'https://raw.githubusercontent.com/ea379304-afk/glbs/b69d4258b535dd4d168b7834bd63d03a5f2d11f5/de_prodigy_cs_1.6_port%20(2).glb',
  timeoutMs: 45000,
  autoNormalizeSize: true,
  targetFootprint: 100.0,
  alignFloorToZero: true,
  alignFloorMode: 'dominant',
  replaceProceduralVisuals: true,
  syncGlbCollisions: true,
  scale: 1.0,
  position: { x: 0.0, y: 0.0, z: 0.0 },
  rotation: { x: 0.0, y: 0.0, z: 0.0 },
};

let _zone9GlbTemplateCache = null;
let _zone9GlbLoadPromise = null;
let _zone9GlbLastError = null;
let _zone9GlbAttemptedFailed = false;

export function preloadZone9MapGlb() {
  return loadZone9MapGlbTemplate();
}

function setSandstoneDebugBanner(state, message, detail = '') {
  if (typeof document === 'undefined' || !FIRST_MAP_GLB_CONFIG.showDebugStatus) return;
  let el = document.getElementById('sandstone-glb-debug-banner');
  if (!el) {
    el = document.createElement('div');
    el.id = 'sandstone-glb-debug-banner';
    Object.assign(el.style, {
      position: 'fixed',
      top: '10px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: '99999',
      pointerEvents: 'none',
      maxWidth: '92vw',
      padding: '7px 13px',
      borderRadius: '10px',
      background: 'rgba(10, 14, 20, 0.88)',
      color: '#f8fafc',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: '12px',
      lineHeight: '1.35',
      textAlign: 'center',
      boxShadow: '0 4px 14px rgba(0, 0, 0, 0.45)',
      border: '1px solid rgba(255, 255, 255, 0.16)',
    });
    document.body.appendChild(el);
  }
  const borderColor =
    state === 'loaded' ? '#22c55e' : state === 'fallback' ? '#ef4444' : '#f59e0b';
  const dotColor = borderColor;
  el.style.borderColor = borderColor;
  el.textContent = '';

  const row = document.createElement('div');
  row.style.display = 'flex';
  row.style.alignItems = 'center';
  row.style.justifyContent = 'center';
  row.style.gap = '7px';
  row.style.fontWeight = '700';

  const dot = document.createElement('span');
  Object.assign(dot.style, {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    background: dotColor,
    display: 'inline-block',
    flexShrink: '0',
  });
  row.appendChild(dot);

  const label = document.createElement('span');
  label.textContent = message;
  row.appendChild(label);
  el.appendChild(row);

  if (detail) {
    const sub = document.createElement('div');
    Object.assign(sub.style, {
      marginTop: '2px',
      fontSize: '11px',
      color: '#cbd5e1',
      fontWeight: '500',
    });
    sub.textContent = detail;
    el.appendChild(sub);
  }
}

function removeSandstoneDebugBanner() {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('sandstone-glb-debug-banner');
  if (el && el.parentNode) el.parentNode.removeChild(el);
}

function classifyFirstMapGlbError(err) {
  const msg = String(err?.message || err || '');
  if (err?.name === 'AbortError' || msg.toLowerCase().includes('abort')) {
    return `Timeout (> ${Math.round((FIRST_MAP_GLB_CONFIG.timeoutMs || 15000) / 1000)}s)`;
  }
  if (
    err?.name === 'TypeError' ||
    /failed to fetch|networkerror|load failed|cors/i.test(msg)
  ) {
    return 'Bloqueio CORS/WebView ou erro de rede';
  }
  if (/HTTP 404/i.test(msg)) return 'Arquivo não encontrado (HTTP 404)';
  if (/HTTP (401|403)/i.test(msg)) return `Acesso negado no link (${msg})`;
  if (/HTTP \d+/i.test(msg)) return `Erro do servidor (${msg})`;
  if (/não é um arquivo \.glb/i.test(msg)) {
    return 'Link retornou página HTML/redirect do Drive em vez do .glb';
  }
  if (/vazia/i.test(msg)) return 'Cena do arquivo .glb veio vazia';
  return msg || 'Erro desconhecido ao carregar .glb';
}

function isLikelyMapGltfBuffer(buffer) {
  if (!buffer || buffer.byteLength < 12) return false;
  const bytes = new Uint8Array(buffer, 0, Math.min(32, buffer.byteLength));
  // Cabeçalho binário GLB ("glTF")
  if (bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46) {
    return true;
  }
  // JSON .gltf começando com '{'
  for (let i = 0; i < bytes.length; i++) {
    const ch = bytes[i];
    if (ch === 0x20 || ch === 0x09 || ch === 0x0a || ch === 0x0d) continue;
    return ch === 0x7b;
  }
  return false;
}

function detectDominantFloorY(root) {
  const areaByBucket = new Map();
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const norm = new THREE.Vector3();

  root.updateMatrixWorld(true);
  root.traverse((node) => {
    if (!node.isMesh || !node.geometry) return;
    const posAttr = node.geometry.attributes?.position;
    if (!posAttr) return;
    const idxAttr = node.geometry.index;
    const triCount = idxAttr ? Math.floor(idxAttr.count / 3) : Math.floor(posAttr.count / 3);
    const matW = node.matrixWorld;

    for (let t = 0; t < triCount; t++) {
      const i0 = idxAttr ? idxAttr.getX(t * 3) : t * 3;
      const i1 = idxAttr ? idxAttr.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idxAttr ? idxAttr.getX(t * 3 + 2) : t * 3 + 2;

      vA.fromBufferAttribute(posAttr, i0).applyMatrix4(matW);
      vB.fromBufferAttribute(posAttr, i1).applyMatrix4(matW);
      vC.fromBufferAttribute(posAttr, i2).applyMatrix4(matW);

      e1.subVectors(vB, vA);
      e2.subVectors(vC, vA);
      norm.crossVectors(e1, e2);
      const area2 = norm.length();
      if (area2 < 1e-8) continue;
      if (norm.y / area2 > 0.70) {
        const avgY = (vA.y + vB.y + vC.y) / 3;
        const bucket = Math.round(avgY * 4) / 4;
        areaByBucket.set(bucket, (areaByBucket.get(bucket) || 0) + area2 * 0.5);
      }
    }
  });

  if (areaByBucket.size === 0) return null;
  let bestBucket = 0;
  let bestArea = -1;
  for (const [bucket, area] of areaByBucket.entries()) {
    if (area > bestArea) {
      bestArea = area;
      bestBucket = bucket;
    }
  }
  return bestBucket;
}

function prepareFirstMapGlbTemplate(rawScene) {
  if (!rawScene) return null;
  const template = new THREE.Group();
  template.name = 'first_map_glb_template';

  rawScene.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(rawScene);
  if (!box.isEmpty()) {
    let size = box.getSize(new THREE.Vector3());
    if (FIRST_MAP_GLB_CONFIG.autoNormalizeSize) {
      const footprint = Math.max(size.x, size.z, 0.001);
      const normScale = (FIRST_MAP_GLB_CONFIG.targetFootprint || 100.0) / footprint;
      rawScene.scale.multiplyScalar(normScale);
      rawScene.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(rawScene);
      size = box.getSize(new THREE.Vector3());
    }
    const center = box.getCenter(new THREE.Vector3());
    rawScene.position.x -= center.x;
    rawScene.position.z -= center.z;
    if (FIRST_MAP_GLB_CONFIG.alignFloorToZero) {
      const domFloorY =
        FIRST_MAP_GLB_CONFIG.alignFloorMode === 'dominant'
          ? detectDominantFloorY(rawScene)
          : null;
      rawScene.position.y -= domFloorY !== null ? domFloorY : box.min.y;
    } else {
      rawScene.position.y -= center.y;
    }
    rawScene.updateMatrixWorld(true);
  }

  const tmpNodeBox = new THREE.Box3();
  const tmpNodeSize = new THREE.Vector3();

  rawScene.traverse((node) => {
    if (node.isLight) {
      // Evita sobrecarga de shadow maps / estouro de brilho no WebGL mobile
      node.castShadow = false;
      if (typeof node.intensity === 'number') {
        node.intensity = Math.min(3.0, Math.max(0.0, node.intensity));
      }
      return;
    }
    if (!node.isMesh) return;

    if (node.geometry) {
      if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
      if (!node.geometry.boundingSphere) node.geometry.computeBoundingSphere();
    }
    tmpNodeBox.setFromObject(node);
    tmpNodeBox.getSize(tmpNodeSize);
    const maxDim = Math.max(tmpNodeSize.x, tmpNodeSize.y, tmpNodeSize.z);
    const isFlatFloorMesh = tmpNodeSize.y < 0.25 && maxDim > 8.0;
    const isTinyProp = maxDim < 1.35;

    node.castShadow = !isFlatFloorMesh && !isTinyProp;
    node.receiveShadow = true;
    node.frustumCulled = true;
    node.userData = node.userData || {};
    node.userData.sharedGeo = true;

    const mats = Array.isArray(node.material) ? node.material : [node.material];
    for (const mat of mats) {
      if (!mat) continue;
      mat.userData = mat.userData || {};
      mat.userData.sharedMat = true;
      if (typeof mat.envMapIntensity === 'number') {
        mat.envMapIntensity = Math.min(1.0, mat.envMapIntensity);
      }

      const colorMaps = [mat.map, mat.emissiveMap];
      for (const tex of colorMaps) {
        if (tex && tex.isTexture) {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = Math.min(2, tex.anisotropy || 2);
          tex.userData = tex.userData || {};
          tex.userData.sharedTex = true;
          tex.needsUpdate = true;
        }
      }
      const dataMaps = [mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.aoMap, mat.bumpMap];
      for (const tex of dataMaps) {
        if (tex && tex.isTexture) {
          tex.anisotropy = Math.min(2, tex.anisotropy || 2);
          tex.userData = tex.userData || {};
          tex.userData.sharedTex = true;
        }
      }
      mat.needsUpdate = true;
    }
  });

  template.add(rawScene);
  return template;
}

function instantiateFirstMapGlb(template) {
  const instance = new THREE.Group();
  instance.name = 'first_map_glb_instance';
  instance.add(template.clone(true));

  const s = typeof FIRST_MAP_GLB_CONFIG.scale === 'number' && FIRST_MAP_GLB_CONFIG.scale > 0
    ? FIRST_MAP_GLB_CONFIG.scale
    : 1.0;
  instance.scale.setScalar(s);

  const pos = FIRST_MAP_GLB_CONFIG.position || {};
  instance.position.set(pos.x || 0, pos.y || 0, pos.z || 0);

  const rot = FIRST_MAP_GLB_CONFIG.rotation || {};
  instance.rotation.set(rot.x || 0, rot.y || 0, rot.z || 0);

  instance.updateMatrixWorld(true);
  instance.traverse((node) => {
    node.updateMatrix();
    node.matrixAutoUpdate = false;
  });

  return instance;
}

async function loadFirstMapGlbTemplate() {
  if (_firstMapGlbTemplateCache) return _firstMapGlbTemplateCache;
  if (_firstMapGlbLoadPromise) return _firstMapGlbLoadPromise;
  if (!FIRST_MAP_GLB_CONFIG.enabled || !FIRST_MAP_GLB_CONFIG.url) return null;

  _firstMapGlbLoadPromise = (async () => {
    const maxAttempts = 2;
    let lastErr = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timeoutId = controller
        ? setTimeout(() => {
            try {
              controller.abort();
            } catch (_) {}
          }, FIRST_MAP_GLB_CONFIG.timeoutMs || 45000)
        : null;

      try {
        const response = await fetch(FIRST_MAP_GLB_CONFIG.url, {
          mode: 'cors',
          credentials: 'omit',
          cache: 'force-cache',
          signal: controller ? controller.signal : undefined,
        });
        if (!response || !response.ok) {
          throw new Error(`HTTP ${response ? response.status : 'unknown'}`);
        }
        const buffer = await response.arrayBuffer();
        if (!isLikelyMapGltfBuffer(buffer)) {
          throw new Error('Resposta não é um arquivo .glb/.gltf válido (possível bloqueio/redirect HTML).');
        }

        const loader = new GLTFLoader();
        loader.setCrossOrigin('anonymous');

        const gltf = await new Promise((resolve, reject) => {
          loader.parse(buffer, '', resolve, reject);
        });

        const prepared = prepareFirstMapGlbTemplate(gltf?.scene || gltf?.scenes?.[0]);
        if (!prepared) {
          throw new Error('Cena GLB do mapa está vazia.');
        }
        _firstMapGlbTemplateCache = prepared;
        _firstMapGlbLastError = null;
        return prepared;
      } catch (err) {
        lastErr = err;
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 350));
        }
      } finally {
        if (timeoutId !== null) clearTimeout(timeoutId);
      }
    }

    const reason = classifyFirstMapGlbError(lastErr);
    _firstMapGlbLastError = reason;
    _firstMapGlbLoadPromise = null;
    console.warn(`[FirstMap GLB] Fallback procedural ativado | Motivo: ${reason}`, lastErr);
    return null;
  })();

  return _firstMapGlbLoadPromise;
}

function classifyProvinceGlbError(err) {
  const msg = String(err?.message || err || '');
  if (err?.name === 'AbortError' || msg.toLowerCase().includes('abort')) {
    return `Timeout (> ${Math.round((PROVINCE_GLB_CONFIG.timeoutMs || 45000) / 1000)}s)`;
  }
  if (
    err?.name === 'TypeError' ||
    /failed to fetch|networkerror|load failed|cors/i.test(msg)
  ) {
    return 'Bloqueio CORS/WebView ou erro de rede';
  }
  if (/HTTP 404/i.test(msg)) return 'Arquivo não encontrado (HTTP 404)';
  if (/HTTP (401|403)/i.test(msg)) return `Acesso negado no link (${msg})`;
  if (/HTTP \d+/i.test(msg)) return `Erro do servidor (${msg})`;
  if (/não é um arquivo \.glb/i.test(msg)) {
    return 'Resposta não é um arquivo .glb válido.';
  }
  if (/vazia/i.test(msg)) return 'Cena do arquivo .glb veio vazia';
  return msg || 'Erro desconhecido ao carregar .glb';
}

function prepareProvinceMapGlbTemplate(rawScene) {
  if (!rawScene) return null;
  const template = new THREE.Group();
  template.name = 'province_glb_template';

  rawScene.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(rawScene);
  if (!box.isEmpty()) {
    let size = box.getSize(new THREE.Vector3());
    if (PROVINCE_GLB_CONFIG.autoNormalizeSize) {
      const footprint = Math.max(size.x, size.z, 0.001);
      const normScale = (PROVINCE_GLB_CONFIG.targetFootprint || 100.0) / footprint;
      rawScene.scale.multiplyScalar(normScale);
      rawScene.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(rawScene);
      size = box.getSize(new THREE.Vector3());
    }
    const center = box.getCenter(new THREE.Vector3());
    rawScene.position.x -= center.x;
    rawScene.position.z -= center.z;
    if (PROVINCE_GLB_CONFIG.alignFloorToZero) {
      const domFloorY =
        PROVINCE_GLB_CONFIG.alignFloorMode === 'dominant'
          ? detectDominantFloorY(rawScene)
          : null;
      rawScene.position.y -= domFloorY !== null ? domFloorY : box.min.y;
    } else {
      rawScene.position.y -= center.y;
    }
    rawScene.updateMatrixWorld(true);
  }

  const tmpNodeBox = new THREE.Box3();
  const tmpNodeSize = new THREE.Vector3();

  rawScene.traverse((node) => {
    if (node.isLight) {
      node.castShadow = false;
      if (typeof node.intensity === 'number') {
        node.intensity = Math.min(3.0, Math.max(0.0, node.intensity));
      }
      return;
    }
    if (!node.isMesh) return;

    if (node.geometry) {
      if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
      if (!node.geometry.boundingSphere) node.geometry.computeBoundingSphere();
    }
    tmpNodeBox.setFromObject(node);
    tmpNodeBox.getSize(tmpNodeSize);
    const maxDim = Math.max(tmpNodeSize.x, tmpNodeSize.y, tmpNodeSize.z);
    const isFlatFloorMesh = tmpNodeSize.y < 0.25 && maxDim > 8.0;
    const isTinyProp = maxDim < 1.35;

    node.castShadow = !isFlatFloorMesh && !isTinyProp;
    node.receiveShadow = true;
    node.frustumCulled = true;
    node.userData = node.userData || {};
    node.userData.sharedGeo = true;

    const mats = Array.isArray(node.material) ? node.material : [node.material];
    for (const mat of mats) {
      if (!mat) continue;
      mat.userData = mat.userData || {};
      mat.userData.sharedMat = true;
      if (typeof mat.envMapIntensity === 'number') {
        mat.envMapIntensity = Math.min(1.0, mat.envMapIntensity);
      }

      const colorMaps = [mat.map, mat.emissiveMap];
      for (const tex of colorMaps) {
        if (tex && tex.isTexture) {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = Math.min(2, tex.anisotropy || 2);
          tex.userData = tex.userData || {};
          tex.userData.sharedTex = true;
          tex.needsUpdate = true;
        }
      }
      const dataMaps = [mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.aoMap, mat.bumpMap];
      for (const tex of dataMaps) {
        if (tex && tex.isTexture) {
          tex.anisotropy = Math.min(2, tex.anisotropy || 2);
          tex.userData = tex.userData || {};
          tex.userData.sharedTex = true;
        }
      }
      mat.needsUpdate = true;
    }
  });

  template.add(rawScene);
  return template;
}

function instantiateProvinceMapGlb(template) {
  const instance = new THREE.Group();
  instance.name = 'province_map_glb_instance';
  instance.add(template.clone(true));

  const s = typeof PROVINCE_GLB_CONFIG.scale === 'number' && PROVINCE_GLB_CONFIG.scale > 0
    ? PROVINCE_GLB_CONFIG.scale
    : 1.0;
  instance.scale.setScalar(s);

  const pos = PROVINCE_GLB_CONFIG.position || {};
  instance.position.set(pos.x || 0, pos.y || 0, pos.z || 0);

  const rot = PROVINCE_GLB_CONFIG.rotation || {};
  instance.rotation.set(rot.x || 0, rot.y || 0, rot.z || 0);

  instance.updateMatrixWorld(true);
  instance.traverse((node) => {
    node.updateMatrix();
    node.matrixAutoUpdate = false;
  });

  return instance;
}

async function loadProvinceMapGlbTemplate() {
  if (_provinceGlbTemplateCache) return _provinceGlbTemplateCache;
  if (_provinceGlbLoadPromise) return _provinceGlbLoadPromise;
  if (!PROVINCE_GLB_CONFIG.enabled || !PROVINCE_GLB_CONFIG.url) return null;

  _provinceGlbAttemptedFailed = false;
  _provinceGlbLoadPromise = (async () => {
    const maxAttempts = 2;
    let lastErr = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timeoutId = controller
        ? setTimeout(() => {
            try {
              controller.abort();
            } catch (_) {}
          }, PROVINCE_GLB_CONFIG.timeoutMs || 45000)
        : null;

      try {
        const response = await fetch(PROVINCE_GLB_CONFIG.url, {
          mode: 'cors',
          credentials: 'omit',
          cache: 'force-cache',
          signal: controller ? controller.signal : undefined,
        });
        if (!response || !response.ok) {
          throw new Error(`HTTP ${response ? response.status : 'unknown'}`);
        }
        const buffer = await response.arrayBuffer();
        if (!isLikelyMapGltfBuffer(buffer)) {
          throw new Error('Resposta não é um arquivo .glb/.gltf válido (possível bloqueio/redirect HTML).');
        }

        const loader = new GLTFLoader();
        loader.setCrossOrigin('anonymous');

        const gltf = await new Promise((resolve, reject) => {
          loader.parse(buffer, '', resolve, reject);
        });

        const prepared = prepareProvinceMapGlbTemplate(gltf?.scene || gltf?.scenes?.[0]);
        if (!prepared) {
          throw new Error('Cena GLB do mapa está vazia.');
        }
        _provinceGlbTemplateCache = prepared;
        _provinceGlbLastError = null;
        _provinceGlbAttemptedFailed = false;
        return prepared;
      } catch (err) {
        lastErr = err;
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 350));
        }
      } finally {
        if (timeoutId !== null) clearTimeout(timeoutId);
      }
    }

    const reason = classifyProvinceGlbError(lastErr);
    _provinceGlbLastError = reason;
    _provinceGlbLoadPromise = null;
    _provinceGlbAttemptedFailed = true;
    console.warn(`[Province GLB] Fallback procedural ativado | Motivo: ${reason}`, lastErr);
    return null;
  })();

  return _provinceGlbLoadPromise;
}

function classifyRustGlbError(err) {
  const msg = String(err?.message || err || '');
  if (err?.name === 'AbortError' || msg.toLowerCase().includes('abort')) {
    return `Timeout (> ${Math.round((RUST_GLB_CONFIG.timeoutMs || 45000) / 1000)}s)`;
  }
  if (
    err?.name === 'TypeError' ||
    /failed to fetch|networkerror|load failed|cors/i.test(msg)
  ) {
    return 'Bloqueio CORS/WebView ou erro de rede';
  }
  if (/HTTP 404/i.test(msg)) return 'Arquivo não encontrado (HTTP 404)';
  if (/HTTP (401|403)/i.test(msg)) return `Acesso negado no link (${msg})`;
  if (/HTTP \d+/i.test(msg)) return `Erro do servidor (${msg})`;
  if (/não é um arquivo \.glb/i.test(msg)) {
    return 'Resposta não é um arquivo .glb válido.';
  }
  if (/vazia/i.test(msg)) return 'Cena do arquivo .glb veio vazia';
  return msg || 'Erro desconhecido ao carregar .glb';
}

function prepareRustMapGlbTemplate(rawScene) {
  if (!rawScene) return null;
  const template = new THREE.Group();
  template.name = 'rust_glb_template';

  rawScene.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(rawScene);
  if (!box.isEmpty()) {
    let size = box.getSize(new THREE.Vector3());
    if (RUST_GLB_CONFIG.autoNormalizeSize) {
      const footprint = Math.max(size.x, size.z, 0.001);
      const normScale = (RUST_GLB_CONFIG.targetFootprint || 100.0) / footprint;
      rawScene.scale.multiplyScalar(normScale);
      rawScene.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(rawScene);
      size = box.getSize(new THREE.Vector3());
    }
    const center = box.getCenter(new THREE.Vector3());
    rawScene.position.x -= center.x;
    rawScene.position.z -= center.z;
    if (RUST_GLB_CONFIG.alignFloorToZero) {
      const domFloorY =
        RUST_GLB_CONFIG.alignFloorMode === 'dominant'
          ? detectDominantFloorY(rawScene)
          : null;
      rawScene.position.y -= domFloorY !== null ? domFloorY : box.min.y;
    } else {
      rawScene.position.y -= center.y;
    }
    rawScene.updateMatrixWorld(true);
  }

  const tmpNodeBox = new THREE.Box3();
  const tmpNodeSize = new THREE.Vector3();

  rawScene.traverse((node) => {
    if (node.isLight) {
      node.castShadow = false;
      if (typeof node.intensity === 'number') {
        node.intensity = Math.min(3.0, Math.max(0.0, node.intensity));
      }
      return;
    }
    if (!node.isMesh) return;

    if (node.geometry) {
      if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
      if (!node.geometry.boundingSphere) node.geometry.computeBoundingSphere();
    }
    tmpNodeBox.setFromObject(node);
    tmpNodeBox.getSize(tmpNodeSize);
    const maxDim = Math.max(tmpNodeSize.x, tmpNodeSize.y, tmpNodeSize.z);
    const isFlatFloorMesh = tmpNodeSize.y < 0.25 && maxDim > 8.0;
    const isTinyProp = maxDim < 1.35;

    node.castShadow = !isFlatFloorMesh && !isTinyProp;
    node.receiveShadow = true;
    node.frustumCulled = true;
    node.userData = node.userData || {};
    node.userData.sharedGeo = true;

    const mats = Array.isArray(node.material) ? node.material : [node.material];
    for (const mat of mats) {
      if (!mat) continue;
      mat.userData = mat.userData || {};
      mat.userData.sharedMat = true;
      if (typeof mat.envMapIntensity === 'number') {
        mat.envMapIntensity = Math.min(1.0, mat.envMapIntensity);
      }

      const colorMaps = [mat.map, mat.emissiveMap];
      for (const tex of colorMaps) {
        if (tex && tex.isTexture) {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = Math.min(2, tex.anisotropy || 2);
          tex.userData = tex.userData || {};
          tex.userData.sharedTex = true;
          tex.needsUpdate = true;
        }
      }
      const dataMaps = [mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.aoMap, mat.bumpMap];
      for (const tex of dataMaps) {
        if (tex && tex.isTexture) {
          tex.anisotropy = Math.min(2, tex.anisotropy || 2);
          tex.userData = tex.userData || {};
          tex.userData.sharedTex = true;
        }
      }
      mat.needsUpdate = true;
    }
  });

  template.add(rawScene);
  return template;
}

function instantiateRustMapGlb(template) {
  const instance = new THREE.Group();
  instance.name = 'rust_map_glb_instance';
  instance.add(template.clone(true));

  const s = typeof RUST_GLB_CONFIG.scale === 'number' && RUST_GLB_CONFIG.scale > 0
    ? RUST_GLB_CONFIG.scale
    : 1.0;
  instance.scale.setScalar(s);

  const pos = RUST_GLB_CONFIG.position || {};
  instance.position.set(pos.x || 0, pos.y || 0, pos.z || 0);

  const rot = RUST_GLB_CONFIG.rotation || {};
  instance.rotation.set(rot.x || 0, rot.y || 0, rot.z || 0);

  instance.updateMatrixWorld(true);
  instance.traverse((node) => {
    node.updateMatrix();
    node.matrixAutoUpdate = false;
  });

  return instance;
}

async function loadRustMapGlbTemplate() {
  if (_rustGlbTemplateCache) return _rustGlbTemplateCache;
  if (_rustGlbLoadPromise) return _rustGlbLoadPromise;
  if (!RUST_GLB_CONFIG.enabled || !RUST_GLB_CONFIG.url) return null;

  _rustGlbAttemptedFailed = false;
  _rustGlbLoadPromise = (async () => {
    const maxAttempts = 2;
    let lastErr = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timeoutId = controller
        ? setTimeout(() => {
            try {
              controller.abort();
            } catch (_) {}
          }, RUST_GLB_CONFIG.timeoutMs || 45000)
        : null;

      try {
        const response = await fetch(RUST_GLB_CONFIG.url, {
          mode: 'cors',
          credentials: 'omit',
          cache: 'force-cache',
          signal: controller ? controller.signal : undefined,
        });
        if (!response || !response.ok) {
          throw new Error(`HTTP ${response ? response.status : 'unknown'}`);
        }
        const buffer = await response.arrayBuffer();
        if (!isLikelyMapGltfBuffer(buffer)) {
          throw new Error('Resposta não é um arquivo .glb/.gltf válido (possível bloqueio/redirect HTML).');
        }

        const loader = new GLTFLoader();
        loader.setCrossOrigin('anonymous');

        const gltf = await new Promise((resolve, reject) => {
          loader.parse(buffer, '', resolve, reject);
        });

        const prepared = prepareRustMapGlbTemplate(gltf?.scene || gltf?.scenes?.[0]);
        if (!prepared) {
          throw new Error('Cena GLB do mapa está vazia.');
        }
        _rustGlbTemplateCache = prepared;
        _rustGlbLastError = null;
        _rustGlbAttemptedFailed = false;
        return prepared;
      } catch (err) {
        lastErr = err;
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 350));
        }
      } finally {
        if (timeoutId !== null) clearTimeout(timeoutId);
      }
    }

    const reason = classifyRustGlbError(lastErr);
    _rustGlbLastError = reason;
    _rustGlbLoadPromise = null;
    _rustGlbAttemptedFailed = true;
    console.warn(`[Rust GLB] Fallback procedural ativado | Motivo: ${reason}`, lastErr);
    return null;
  })();

  return _rustGlbLoadPromise;
}

function classifyZone9GlbError(err) {
  const msg = String(err?.message || err || '');
  if (err?.name === 'AbortError' || msg.toLowerCase().includes('abort')) {
    return `Timeout (> ${Math.round((ZONE9_GLB_CONFIG.timeoutMs || 45000) / 1000)}s)`;
  }
  if (
    err?.name === 'TypeError' ||
    /failed to fetch|networkerror|load failed|cors/i.test(msg)
  ) {
    return 'Bloqueio CORS/WebView ou erro de rede';
  }
  if (/HTTP 404/i.test(msg)) return 'Arquivo não encontrado (HTTP 404)';
  if (/HTTP (401|403)/i.test(msg)) return `Acesso negado no link (${msg})`;
  if (/HTTP \d+/i.test(msg)) return `Erro do servidor (${msg})`;
  if (/não é um arquivo \.glb/i.test(msg)) {
    return 'Resposta não é um arquivo .glb válido.';
  }
  if (/vazia/i.test(msg)) return 'Cena do arquivo .glb veio vazia';
  return msg || 'Erro desconhecido ao carregar .glb';
}

function prepareZone9MapGlbTemplate(rawScene) {
  if (!rawScene) return null;
  const template = new THREE.Group();
  template.name = 'zone9_glb_template';

  rawScene.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(rawScene);
  if (!box.isEmpty()) {
    let size = box.getSize(new THREE.Vector3());
    if (ZONE9_GLB_CONFIG.autoNormalizeSize) {
      const footprint = Math.max(size.x, size.z, 0.001);
      const normScale = (ZONE9_GLB_CONFIG.targetFootprint || 100.0) / footprint;
      rawScene.scale.multiplyScalar(normScale);
      rawScene.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(rawScene);
      size = box.getSize(new THREE.Vector3());
    }
    const center = box.getCenter(new THREE.Vector3());
    rawScene.position.x -= center.x;
    rawScene.position.z -= center.z;
    if (ZONE9_GLB_CONFIG.alignFloorToZero) {
      const domFloorY =
        ZONE9_GLB_CONFIG.alignFloorMode === 'dominant'
          ? detectDominantFloorY(rawScene)
          : null;
      rawScene.position.y -= domFloorY !== null ? domFloorY : box.min.y;
    } else {
      rawScene.position.y -= center.y;
    }
    rawScene.updateMatrixWorld(true);
  }

  const tmpNodeBox = new THREE.Box3();
  const tmpNodeSize = new THREE.Vector3();

  rawScene.traverse((node) => {
    if (node.isLight) {
      node.castShadow = false;
      if (typeof node.intensity === 'number') {
        node.intensity = Math.min(3.0, Math.max(0.0, node.intensity));
      }
      return;
    }
    if (!node.isMesh) return;

    if (node.geometry) {
      if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
      if (!node.geometry.boundingSphere) node.geometry.computeBoundingSphere();
    }
    tmpNodeBox.setFromObject(node);
    tmpNodeBox.getSize(tmpNodeSize);
    const maxDim = Math.max(tmpNodeSize.x, tmpNodeSize.y, tmpNodeSize.z);
    const isFlatFloorMesh = tmpNodeSize.y < 0.25 && maxDim > 8.0;
    const isTinyProp = maxDim < 1.35;

    node.castShadow = !isFlatFloorMesh && !isTinyProp;
    node.receiveShadow = true;
    node.frustumCulled = true;
    node.userData = node.userData || {};
    node.userData.sharedGeo = true;

    const mats = Array.isArray(node.material) ? node.material : [node.material];
    for (const mat of mats) {
      if (!mat) continue;
      mat.userData = mat.userData || {};
      mat.userData.sharedMat = true;
      if (typeof mat.envMapIntensity === 'number') {
        mat.envMapIntensity = Math.min(1.0, mat.envMapIntensity);
      }

      const colorMaps = [mat.map, mat.emissiveMap];
      for (const tex of colorMaps) {
        if (tex && tex.isTexture) {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = Math.min(2, tex.anisotropy || 2);
          tex.userData = tex.userData || {};
          tex.userData.sharedTex = true;
          tex.needsUpdate = true;
        }
      }
      const dataMaps = [mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.aoMap, mat.bumpMap];
      for (const tex of dataMaps) {
        if (tex && tex.isTexture) {
          tex.anisotropy = Math.min(2, tex.anisotropy || 2);
          tex.userData = tex.userData || {};
          tex.userData.sharedTex = true;
        }
      }
      mat.needsUpdate = true;
    }
  });

  template.add(rawScene);
  return template;
}

function instantiateZone9MapGlb(template) {
  const instance = new THREE.Group();
  instance.name = 'zone9_map_glb_instance';
  instance.add(template.clone(true));

  const s = typeof ZONE9_GLB_CONFIG.scale === 'number' && ZONE9_GLB_CONFIG.scale > 0
    ? ZONE9_GLB_CONFIG.scale
    : 1.0;
  instance.scale.setScalar(s);

  const pos = ZONE9_GLB_CONFIG.position || {};
  instance.position.set(pos.x || 0, pos.y || 0, pos.z || 0);

  const rot = ZONE9_GLB_CONFIG.rotation || {};
  instance.rotation.set(rot.x || 0, rot.y || 0, rot.z || 0);

  instance.updateMatrixWorld(true);
  instance.traverse((node) => {
    node.updateMatrix();
    node.matrixAutoUpdate = false;
  });

  return instance;
}

async function loadZone9MapGlbTemplate() {
  if (_zone9GlbTemplateCache) return _zone9GlbTemplateCache;
  if (_zone9GlbLoadPromise) return _zone9GlbLoadPromise;
  if (!ZONE9_GLB_CONFIG.enabled || !ZONE9_GLB_CONFIG.url) return null;

  _zone9GlbAttemptedFailed = false;
  _zone9GlbLoadPromise = (async () => {
    const maxAttempts = 2;
    let lastErr = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timeoutId = controller
        ? setTimeout(() => {
            try {
              controller.abort();
            } catch (_) {}
          }, ZONE9_GLB_CONFIG.timeoutMs || 45000)
        : null;

      try {
        const response = await fetch(ZONE9_GLB_CONFIG.url, {
          mode: 'cors',
          credentials: 'omit',
          cache: 'force-cache',
          signal: controller ? controller.signal : undefined,
        });
        if (!response || !response.ok) {
          throw new Error(`HTTP ${response ? response.status : 'unknown'}`);
        }
        const buffer = await response.arrayBuffer();
        if (!isLikelyMapGltfBuffer(buffer)) {
          throw new Error('Resposta não é um arquivo .glb/.gltf válido (possível bloqueio/redirect HTML).');
        }

        const loader = new GLTFLoader();
        loader.setCrossOrigin('anonymous');

        const gltf = await new Promise((resolve, reject) => {
          loader.parse(buffer, '', resolve, reject);
        });

        const prepared = prepareZone9MapGlbTemplate(gltf?.scene || gltf?.scenes?.[0]);
        if (!prepared) {
          throw new Error('Cena GLB do mapa está vazia.');
        }
        _zone9GlbTemplateCache = prepared;
        _zone9GlbLastError = null;
        _zone9GlbAttemptedFailed = false;
        return prepared;
      } catch (err) {
        lastErr = err;
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 350));
        }
      } finally {
        if (timeoutId !== null) clearTimeout(timeoutId);
      }
    }

    const reason = classifyZone9GlbError(lastErr);
    _zone9GlbLastError = reason;
    _zone9GlbLoadPromise = null;
    _zone9GlbAttemptedFailed = true;
    console.warn(`[Zone9 GLB] Fallback procedural ativado | Motivo: ${reason}`, lastErr);
    return null;
  })();

  return _zone9GlbLoadPromise;
}

function sampleTriHeightXZ(px, pz, a, b, c, expandWorld = 0) {
  const v0x = c.x - a.x;
  const v0z = c.z - a.z;
  const v1x = b.x - a.x;
  const v1z = b.z - a.z;
  const v2x = px - a.x;
  const v2z = pz - a.z;

  const dot00 = v0x * v0x + v0z * v0z;
  const dot01 = v0x * v1x + v0z * v1z;
  const dot02 = v0x * v2x + v0z * v2z;
  const dot11 = v1x * v1x + v1z * v1z;
  const dot12 = v1x * v2x + v1z * v2z;
  const denom = dot00 * dot11 - dot01 * dot01;
  if (Math.abs(denom) < 1e-10) return null;

  const inv = 1 / denom;
  let u = (dot11 * dot02 - dot01 * dot12) * inv;
  let v = (dot00 * dot12 - dot01 * dot02) * inv;
  let w = 1 - u - v;

  if (u >= -0.06 && v >= -0.06 && w >= -0.06) {
    u = Math.max(0, Math.min(1, u));
    v = Math.max(0, Math.min(1, v));
    w = Math.max(0, 1 - u - v);
    const sum = u + v + w || 1;
    return (w / sum) * a.y + (v / sum) * b.y + (u / sum) * c.y;
  }

  if (expandWorld > 0) {
    const d1 = distPtSegXZSq(px, pz, a.x, a.z, b.x, b.z);
    const d2 = distPtSegXZSq(px, pz, b.x, b.z, c.x, c.z);
    const d3 = distPtSegXZSq(px, pz, c.x, c.z, a.x, a.z);
    if (Math.min(d1, d2, d3) <= expandWorld * expandWorld) {
      return (a.y + b.y + c.y) / 3;
    }
  }
  return null;
}

function distPtSegXZSq(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const l2 = dx * dx + dz * dz;
  if (l2 < 1e-10) {
    const ex = px - ax;
    const ez = pz - az;
    return ex * ex + ez * ez;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  const cx = ax + t * dx;
  const cz = az + t * dz;
  const rx = px - cx;
  const rz = pz - cz;
  return rx * rx + rz * rz;
}

function attachColliderSpatialGrid(colliders, halfExtent) {
  const bucketSize = 4.0;
  const cols = Math.ceil((halfExtent * 2) / bucketSize);
  const buckets = new Array(cols * cols);
  const indexedCount = colliders.length;

  for (let i = 0; i < indexedCount; i++) {
    const c = colliders[i];
    const minGx = Math.max(0, Math.floor((c.minX + halfExtent) / bucketSize));
    const maxGx = Math.min(cols - 1, Math.floor((c.maxX + halfExtent) / bucketSize));
    const minGz = Math.max(0, Math.floor((c.minZ + halfExtent) / bucketSize));
    const maxGz = Math.min(cols - 1, Math.floor((c.maxZ + halfExtent) / bucketSize));
    for (let gz = minGz; gz <= maxGz; gz++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        const idx = gz * cols + gx;
        if (!buckets[idx]) buckets[idx] = [c];
        else buckets[idx].push(c);
      }
    }
  }

  let queryStamp = 0;
  const stampMap = new WeakMap();
  const scratch = [];

  colliders._gridQuery = (x, z, radius = 4.5) => {
    queryStamp++;
    scratch.length = 0;
    const minGx = Math.max(0, Math.floor((x - radius + halfExtent) / bucketSize));
    const maxGx = Math.min(cols - 1, Math.floor((x + radius + halfExtent) / bucketSize));
    const minGz = Math.max(0, Math.floor((z - radius + halfExtent) / bucketSize));
    const maxGz = Math.min(cols - 1, Math.floor((z + radius + halfExtent) / bucketSize));
    for (let gz = minGz; gz <= maxGz; gz++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        const list = buckets[gz * cols + gx];
        if (!list) continue;
        for (let k = 0; k < list.length; k++) {
          const item = list[k];
          if (stampMap.get(item) !== queryStamp) {
            stampMap.set(item, queryStamp);
            scratch.push(item);
          }
        }
      }
    }
    // Inclui barreiras adicionadas em runtime (ex.: roundBarriers) após a indexação
    for (let k = indexedCount; k < colliders.length; k++) {
      scratch.push(colliders[k]);
    }
    return scratch;
  };

  colliders._rayGridQuery = (ox, oz, dx, dz, maxDist) => {
    queryStamp++;
    scratch.length = 0;

    // Intersect 2D segment [0, maxDist] with map bounds [-halfExtent, halfExtent]
    let tEnter = 0;
    let tExit = maxDist;
    if (Math.abs(dx) < 1e-8) {
      if (ox < -halfExtent || ox > halfExtent) tEnter = tExit + 1;
    } else {
      const invX = 1 / dx;
      let tx1 = (-halfExtent - ox) * invX;
      let tx2 = (halfExtent - ox) * invX;
      if (tx1 > tx2) { const tmp = tx1; tx1 = tx2; tx2 = tmp; }
      tEnter = Math.max(tEnter, tx1);
      tExit = Math.min(tExit, tx2);
    }
    if (Math.abs(dz) < 1e-8) {
      if (oz < -halfExtent || oz > halfExtent) tEnter = tExit + 1;
    } else {
      const invZ = 1 / dz;
      let tz1 = (-halfExtent - oz) * invZ;
      let tz2 = (halfExtent - oz) * invZ;
      if (tz1 > tz2) { const tmp = tz1; tz1 = tz2; tz2 = tmp; }
      tEnter = Math.max(tEnter, tz1);
      tExit = Math.min(tExit, tz2);
    }

    if (tEnter <= tExit) {
      const tStart = Math.min(tExit, tEnter + 1e-4);
      const sx = ox + dx * tStart;
      const sz = oz + dz * tStart;
      let gx = Math.max(0, Math.min(cols - 1, Math.floor((sx + halfExtent) / bucketSize)));
      let gz = Math.max(0, Math.min(cols - 1, Math.floor((sz + halfExtent) / bucketSize)));

      const stepX = dx >= 0 ? 1 : -1;
      const stepZ = dz >= 0 ? 1 : -1;
      const tDeltaX = Math.abs(dx) > 1e-7 ? bucketSize / Math.abs(dx) : Infinity;
      const tDeltaZ = Math.abs(dz) > 1e-7 ? bucketSize / Math.abs(dz) : Infinity;
      const nextX = -halfExtent + (gx + (stepX > 0 ? 1 : 0)) * bucketSize;
      const nextZ = -halfExtent + (gz + (stepZ > 0 ? 1 : 0)) * bucketSize;
      let tMaxX = Math.abs(dx) > 1e-7 ? (nextX - ox) / dx : Infinity;
      let tMaxZ = Math.abs(dz) > 1e-7 ? (nextZ - oz) / dz : Infinity;

      let tCur = tStart;
      let guard = cols * 2 + 6;
      while (tCur <= tExit + 1e-4 && guard-- > 0 && gx >= 0 && gx < cols && gz >= 0 && gz < cols) {
        const list = buckets[gz * cols + gx];
        if (list) {
          for (let k = 0; k < list.length; k++) {
            const item = list[k];
            if (stampMap.get(item) !== queryStamp) {
              stampMap.set(item, queryStamp);
              scratch.push(item);
            }
          }
        }
        if (tMaxX < tMaxZ) {
          tCur = tMaxX;
          tMaxX += tDeltaX;
          gx += stepX;
        } else {
          tCur = tMaxZ;
          tMaxZ += tDeltaZ;
          gz += stepZ;
        }
      }
    }

    for (let k = indexedCount; k < colliders.length; k++) {
      scratch.push(colliders[k]);
    }
    return scratch;
  };
}

const MAX_GLB_STEP_UP = 0.65;
const GLB_STEP_ALLOW = 0.60;

// Buffers estáticos zero-GC para recorte Sutherland-Hodgman de triângulos por faixa Y
const _clipInX = new Float32Array(8);
const _clipInY = new Float32Array(8);
const _clipInZ = new Float32Array(8);
const _clipMidX = new Float32Array(8);
const _clipMidY = new Float32Array(8);
const _clipMidZ = new Float32Array(8);
const _clipOutX = new Float32Array(8);
const _clipOutZ = new Float32Array(8);

function clipTriToYBandXZ(ax, ay, az, bx, by, bz, cx, cy, cz, loY, hiY) {
  _clipInX[0] = ax; _clipInY[0] = ay; _clipInZ[0] = az;
  _clipInX[1] = bx; _clipInY[1] = by; _clipInZ[1] = bz;
  _clipInX[2] = cx; _clipInY[2] = cy; _clipInZ[2] = cz;
  let inCount = 3;

  // Clip against Y >= loY
  let midCount = 0;
  for (let i = 0; i < inCount; i++) {
    const j = (i + 1) % inCount;
    const iy = _clipInY[i];
    const jy = _clipInY[j];
    const iIn = iy >= loY;
    const jIn = jy >= loY;
    if (iIn && jIn) {
      _clipMidX[midCount] = _clipInX[j];
      _clipMidY[midCount] = jy;
      _clipMidZ[midCount] = _clipInZ[j];
      midCount++;
    } else if (iIn && !jIn) {
      const t = (loY - iy) / (jy - iy || -1e-8);
      _clipMidX[midCount] = _clipInX[i] + t * (_clipInX[j] - _clipInX[i]);
      _clipMidY[midCount] = loY;
      _clipMidZ[midCount] = _clipInZ[i] + t * (_clipInZ[j] - _clipInZ[i]);
      midCount++;
    } else if (!iIn && jIn) {
      const t = (loY - iy) / (jy - iy || 1e-8);
      _clipMidX[midCount] = _clipInX[i] + t * (_clipInX[j] - _clipInX[i]);
      _clipMidY[midCount] = loY;
      _clipMidZ[midCount] = _clipInZ[i] + t * (_clipInZ[j] - _clipInZ[i]);
      midCount++;
      _clipMidX[midCount] = _clipInX[j];
      _clipMidY[midCount] = jy;
      _clipMidZ[midCount] = _clipInZ[j];
      midCount++;
    }
  }
  if (midCount < 2) return 0;

  // Clip against Y <= hiY
  let outCount = 0;
  for (let i = 0; i < midCount; i++) {
    const j = (i + 1) % midCount;
    const iy = _clipMidY[i];
    const jy = _clipMidY[j];
    const iIn = iy <= hiY;
    const jIn = jy <= hiY;
    if (iIn && jIn) {
      _clipOutX[outCount] = _clipMidX[j];
      _clipOutZ[outCount] = _clipMidZ[j];
      outCount++;
    } else if (iIn && !jIn) {
      const t = (hiY - iy) / (jy - iy || 1e-8);
      _clipOutX[outCount] = _clipMidX[i] + t * (_clipMidX[j] - _clipMidX[i]);
      _clipOutZ[outCount] = _clipMidZ[i] + t * (_clipMidZ[j] - _clipMidZ[i]);
      outCount++;
    } else if (!iIn && jIn) {
      const t = (hiY - iy) / (jy - iy || -1e-8);
      _clipOutX[outCount] = _clipMidX[i] + t * (_clipMidX[j] - _clipMidX[i]);
      _clipOutZ[outCount] = _clipMidZ[i] + t * (_clipMidZ[j] - _clipMidZ[i]);
      outCount++;
      _clipOutX[outCount] = _clipMidX[j];
      _clipOutZ[outCount] = _clipMidZ[j];
      outCount++;
    }
  }
  return outCount;
}

function pointInClippedXZ(px, pz, count) {
  if (count < 3) return false;
  let inside = false;
  for (let i = 0, j = count - 1; i < count; j = i++) {
    const xi = _clipOutX[i], zi = _clipOutZ[i];
    const xj = _clipOutX[j], zj = _clipOutZ[j];
    const intersect = ((zi > pz) !== (zj > pz)) &&
      (px < ((xj - xi) * (pz - zi)) / ((zj - zi) || 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function sampleTriCoordsXZ(px, pz, ax, ay, az, bx, by, bz, cx, cy, cz, expandWorld = 0) {
  const v0x = cx - ax;
  const v0z = cz - az;
  const v1x = bx - ax;
  const v1z = bz - az;
  const v2x = px - ax;
  const v2z = pz - az;

  const dot00 = v0x * v0x + v0z * v0z;
  const dot01 = v0x * v1x + v0z * v1z;
  const dot02 = v0x * v2x + v0z * v2z;
  const dot11 = v1x * v1x + v1z * v1z;
  const dot12 = v1x * v2x + v1z * v2z;
  const denom = dot00 * dot11 - dot01 * dot01;
  if (Math.abs(denom) < 1e-10) return null;

  const inv = 1 / denom;
  let u = (dot11 * dot02 - dot01 * dot12) * inv;
  let v = (dot00 * dot12 - dot01 * dot02) * inv;
  let w = 1 - u - v;

  if (u >= -0.05 && v >= -0.05 && w >= -0.05) {
    u = Math.max(0, Math.min(1, u));
    v = Math.max(0, Math.min(1, v));
    w = Math.max(0, 1 - u - v);
    const sum = u + v + w || 1;
    return (w / sum) * ay + (v / sum) * by + (u / sum) * cy;
  }

  if (expandWorld > 0) {
    const d1 = distPtSegXZSq(px, pz, ax, az, bx, bz);
    const d2 = distPtSegXZSq(px, pz, bx, bz, cx, cz);
    const d3 = distPtSegXZSq(px, pz, cx, cz, ax, az);
    if (Math.min(d1, d2, d3) <= expandWorld * expandWorld) {
      return (ay + by + cy) / 3;
    }
  }
  return null;
}

function buildGlbTriGrid(glbMeshes, glbBox, boundsInfo, options = {}) {
  const triFloorMinY = options.minFloorY ?? -6.5;
  const triCeilMinY = options.minCeilMaxY ?? -2.5;
  const triWallMinY = options.minWallMaxY ?? -6.0;
  const triMaxWorldY = options.maxWorldY ?? 16.0;
  const triMaxWallY = options.maxWallWorldY ?? 14.0;
  const layerMinY = options.layerMinY ?? -6.0;
  const layerMaxY = options.layerMaxY ?? 14.0;
  const floorNyThreshold = options.floorNyThreshold ?? 0.49;
  let maxEstTris = 0;
  for (let i = 0; i < glbMeshes.length; i++) {
    const geo = glbMeshes[i].geometry;
    const pos = geo?.attributes?.position;
    if (!pos) continue;
    const idx = geo.index;
    maxEstTris += idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
  }
  const cap = Math.max(64, maxEstTris);

  const axArr = new Float32Array(cap);
  const ayArr = new Float32Array(cap);
  const azArr = new Float32Array(cap);
  const bxArr = new Float32Array(cap);
  const byArr = new Float32Array(cap);
  const bzArr = new Float32Array(cap);
  const cxArr = new Float32Array(cap);
  const cyArr = new Float32Array(cap);
  const czArr = new Float32Array(cap);
  const nxArr = new Float32Array(cap);
  const nzArr = new Float32Array(cap);
  const minYArr = new Float32Array(cap);
  const maxYArr = new Float32Array(cap);
  const typeArr = new Uint8Array(cap); // 0 = floor, 1 = ceil, 2 = wall

  const cellSize = 1.5;
  const gridPad = 2.5;
  const gridMinX = Math.min(-64, glbBox.min.x - gridPad);
  const gridMaxX = Math.max(64, glbBox.max.x + gridPad);
  const gridMinZ = Math.min(-64, glbBox.min.z - gridPad);
  const gridMaxZ = Math.max(64, glbBox.max.z + gridPad);
  const colsX = Math.max(1, Math.ceil((gridMaxX - gridMinX) / cellSize));
  const colsZ = Math.max(1, Math.ceil((gridMaxZ - gridMinZ) / cellSize));
  const totalCells = colsX * colsZ;

  const floorBuckets = new Array(totalCells);
  const ceilBuckets = new Array(totalCells);
  const wallBuckets = new Array(totalCells);
  const rayBuckets = new Array(totalCells);

  const insertIntoBuckets = (buckets, triIdx, minX, maxX, minZ, maxZ, pad) => {
    const gx0 = Math.max(0, Math.floor((minX - pad - gridMinX) / cellSize));
    const gx1 = Math.min(colsX - 1, Math.floor((maxX + pad - gridMinX) / cellSize));
    const gz0 = Math.max(0, Math.floor((minZ - pad - gridMinZ) / cellSize));
    const gz1 = Math.min(colsZ - 1, Math.floor((maxZ + pad - gridMinZ) / cellSize));
    for (let gz = gz0; gz <= gz1; gz++) {
      const row = gz * colsX;
      for (let gx = gx0; gx <= gx1; gx++) {
        const c = row + gx;
        if (!buckets[c]) buckets[c] = [triIdx];
        else buckets[c].push(triIdx);
      }
    }
  };

  const isNonSolidMat = (mat) => {
    const name = String(mat?.name || '');
    return /invisible|nodraw|aaatrigger|trigger|\bsky\b/i.test(name);
  };

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const norm = new THREE.Vector3();
  let triCountTotal = 0;
  let minFloorY = Infinity;

  for (let mIdx = 0; mIdx < glbMeshes.length; mIdx++) {
    const mesh = glbMeshes[mIdx];
    const geo = mesh.geometry;
    const posAttr = geo.attributes?.position;
    if (!posAttr) continue;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const hasGroups = Array.isArray(mesh.material) && Array.isArray(geo.groups) && geo.groups.length > 0;
    if (!hasGroups && mats.length === 1 && isNonSolidMat(mats[0])) continue;

    const idxAttr = geo.index;
    const mTriCount = idxAttr ? Math.floor(idxAttr.count / 3) : Math.floor(posAttr.count / 3);
    const matW = mesh.matrixWorld;

    let groupIdx = 0;
    for (let t = 0; t < mTriCount; t++) {
      if (hasGroups) {
        const vOff = t * 3;
        while (
          groupIdx < geo.groups.length - 1 &&
          vOff >= geo.groups[groupIdx].start + geo.groups[groupIdx].count
        ) {
          groupIdx++;
        }
        const g = geo.groups[groupIdx];
        if (g && isNonSolidMat(mats[g.materialIndex])) continue;
      }

      const i0 = idxAttr ? idxAttr.getX(t * 3) : t * 3;
      const i1 = idxAttr ? idxAttr.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idxAttr ? idxAttr.getX(t * 3 + 2) : t * 3 + 2;

      vA.fromBufferAttribute(posAttr, i0).applyMatrix4(matW);
      vB.fromBufferAttribute(posAttr, i1).applyMatrix4(matW);
      vC.fromBufferAttribute(posAttr, i2).applyMatrix4(matW);

      e1.subVectors(vB, vA);
      e2.subVectors(vC, vA);
      norm.crossVectors(e1, e2);
      const area2 = norm.length();
      if (area2 < 1e-5) continue;

      const ny = norm.y / area2;
      const minX = Math.min(vA.x, vB.x, vC.x);
      const maxX = Math.max(vA.x, vB.x, vC.x);
      const minZ = Math.min(vA.z, vB.z, vC.z);
      const maxZ = Math.max(vA.z, vB.z, vC.z);
      const minY = Math.min(vA.y, vB.y, vC.y);
      const maxY = Math.max(vA.y, vB.y, vC.y);

      let tType = 2;
      if (ny >= floorNyThreshold) {
        if (maxY < triFloorMinY || minY > triMaxWorldY) continue;
        tType = 0;
        const avgY = (vA.y + vB.y + vC.y) / 3;
        if (avgY < minFloorY) minFloorY = avgY;
      } else if (ny <= -floorNyThreshold) {
        if (maxY < triCeilMinY || minY > triMaxWorldY) continue;
        tType = 1;
      } else {
        if (maxY - minY <= 0.05 || maxY < triWallMinY || minY > triMaxWallY) continue;
        tType = 2;
      }

      const ti = triCountTotal++;
      axArr[ti] = vA.x; ayArr[ti] = vA.y; azArr[ti] = vA.z;
      bxArr[ti] = vB.x; byArr[ti] = vB.y; bzArr[ti] = vB.z;
      cxArr[ti] = vC.x; cyArr[ti] = vC.y; czArr[ti] = vC.z;
      const hLen = Math.hypot(norm.x, norm.z) || 1;
      nxArr[ti] = norm.x / hLen;
      nzArr[ti] = norm.z / hLen;
      minYArr[ti] = minY;
      maxYArr[ti] = maxY;
      typeArr[ti] = tType;

      if (tType === 0) {
        insertIntoBuckets(floorBuckets, ti, minX, maxX, minZ, maxZ, 0.22);
      } else if (tType === 1) {
        insertIntoBuckets(ceilBuckets, ti, minX, maxX, minZ, maxZ, 0.08);
      } else {
        insertIntoBuckets(wallBuckets, ti, minX, maxX, minZ, maxZ, 0.22);
      }
      insertIntoBuckets(rayBuckets, ti, minX, maxX, minZ, maxZ, 0.04);
    }
  }

  const stamp = new Int32Array(Math.max(1, triCountTotal));
  let stampCounter = 0;
  const resolvedMinFloorY = Number.isFinite(minFloorY)
    ? minFloorY
    : (boundsInfo ? boundsInfo.minY : -4.0);

  const getGroundHeightAt = (x, z, currentY = 0) => {
    const gx0 = Math.max(0, Math.min(colsX - 1, Math.floor((x - 0.22 - gridMinX) / cellSize)));
    const gx1 = Math.max(0, Math.min(colsX - 1, Math.floor((x + 0.22 - gridMinX) / cellSize)));
    const gz0 = Math.max(0, Math.min(colsZ - 1, Math.floor((z - 0.22 - gridMinZ) / cellSize)));
    const gz1 = Math.max(0, Math.min(colsZ - 1, Math.floor((z + 0.22 - gridMinZ) / cellSize)));

    stampCounter++;
    let bestExactY = -Infinity;
    let bestPadY = -Infinity;
    const maxAcceptY = currentY + MAX_GLB_STEP_UP;

    for (let gz = gz0; gz <= gz1; gz++) {
      const row = gz * colsX;
      for (let gx = gx0; gx <= gx1; gx++) {
        const list = floorBuckets[row + gx];
        if (!list) continue;
        for (let k = 0; k < list.length; k++) {
          const ti = list[k];
          if (stamp[ti] === stampCounter) continue;
          stamp[ti] = stampCounter;

          if (minYArr[ti] > maxAcceptY) continue;
          const ax = axArr[ti], ay = ayArr[ti], az = azArr[ti];
          const bx = bxArr[ti], by = byArr[ti], bz = bzArr[ti];
          const cx = cxArr[ti], cy = cyArr[ti], cz = czArr[ti];

          const exact = sampleTriCoordsXZ(x, z, ax, ay, az, bx, by, bz, cx, cy, cz, 0);
          if (exact !== null) {
            if (exact <= maxAcceptY && exact > bestExactY) {
              bestExactY = exact;
            }
          } else {
            const padded = sampleTriCoordsXZ(x, z, ax, ay, az, bx, by, bz, cx, cy, cz, 0.22);
            if (padded !== null && padded <= maxAcceptY && padded > bestPadY) {
              bestPadY = padded;
            }
          }
        }
      }
    }

    if (bestExactY >= currentY - MAX_GLB_STEP_UP) return bestExactY;
    if (bestPadY > bestExactY) return bestPadY;
    if (bestExactY !== -Infinity) return bestExactY;
    return resolvedMinFloorY - 2.0;
  };

  const _layerScratch = [];
  const getGroundLayersAt = (x, z) => {
    const gx = Math.floor((x - gridMinX) / cellSize);
    const gz = Math.floor((z - gridMinZ) / cellSize);
    if (gx < 0 || gx >= colsX || gz < 0 || gz >= colsZ) return [];
    const gx0 = Math.max(0, gx - 1);
    const gx1 = Math.min(colsX - 1, gx + 1);
    const gz0 = Math.max(0, gz - 1);
    const gz1 = Math.min(colsZ - 1, gz + 1);

    stampCounter++;
    _layerScratch.length = 0;

    for (let cz = gz0; cz <= gz1; cz++) {
      const row = cz * colsX;
      for (let cx = gx0; cx <= gx1; cx++) {
        const list = floorBuckets[row + cx];
        if (!list) continue;
        for (let k = 0; k < list.length; k++) {
          const ti = list[k];
          if (stamp[ti] === stampCounter) continue;
          stamp[ti] = stampCounter;

          const yVal = sampleTriCoordsXZ(
            x, z,
            axArr[ti], ayArr[ti], azArr[ti],
            bxArr[ti], byArr[ti], bzArr[ti],
            cxArr[ti], cyArr[ti], czArr[ti],
            0.14
          );
          if (yVal === null || yVal < layerMinY || yVal > layerMaxY) continue;

          let merged = false;
          for (let i = 0; i < _layerScratch.length; i++) {
            if (Math.abs(_layerScratch[i] - yVal) < 0.55) {
              if (yVal > _layerScratch[i]) _layerScratch[i] = yVal;
              merged = true;
              break;
            }
          }
          if (!merged) _layerScratch.push(yVal);
        }
      }
    }

    if (_layerScratch.length > 1) _layerScratch.sort((a, b) => a - b);
    return _layerScratch.slice(0, 4);
  };

  const getCeilingHeightAt = (x, z, feetY = 0) => {
    const gx = Math.floor((x - gridMinX) / cellSize);
    const gz = Math.floor((z - gridMinZ) / cellSize);
    if (gx < 0 || gx >= colsX || gz < 0 || gz >= colsZ) return Infinity;

    let bestCeilY = Infinity;
    const ceilList = ceilBuckets[gz * colsX + gx];
    if (ceilList) {
      for (let k = 0; k < ceilList.length; k++) {
        const ti = ceilList[k];
        const cy = sampleTriCoordsXZ(
          x, z,
          axArr[ti], ayArr[ti], azArr[ti],
          bxArr[ti], byArr[ti], bzArr[ti],
          cxArr[ti], cyArr[ti], czArr[ti],
          0.08
        );
        if (cy !== null && cy > feetY + 0.85 && cy < bestCeilY) {
          bestCeilY = cy;
        }
      }
    }

    const floorList = floorBuckets[gz * colsX + gx];
    if (floorList) {
      for (let k = 0; k < floorList.length; k++) {
        const ti = floorList[k];
        const fy = sampleTriCoordsXZ(
          x, z,
          axArr[ti], ayArr[ti], azArr[ti],
          bxArr[ti], byArr[ti], bzArr[ti],
          cxArr[ti], cyArr[ti], czArr[ti],
          0.04
        );
        if (fy !== null) {
          const slabBottom = fy - 0.22;
          if (slabBottom > feetY + 1.35 && slabBottom < bestCeilY) {
            bestCeilY = slabBottom;
          }
        }
      }
    }
    return bestCeilY;
  };

  const resolveActorCollision = (pos, radius, feetY, height = 1.65, stepAllow = GLB_STEP_ALLOW, prevPos = null) => {
    const loY = feetY + stepAllow;
    const hiY = feetY + height;
    const r2 = radius * radius;
    const queryPad = radius + 0.14;

    for (let pass = 0; pass < 3; pass++) {
      const gx0 = Math.max(0, Math.floor((pos.x - queryPad - gridMinX) / cellSize));
      const gx1 = Math.min(colsX - 1, Math.floor((pos.x + queryPad - gridMinX) / cellSize));
      const gz0 = Math.max(0, Math.floor((pos.z - queryPad - gridMinZ) / cellSize));
      const gz1 = Math.min(colsZ - 1, Math.floor((pos.z + queryPad - gridMinZ) / cellSize));

      stampCounter++;
      for (let gz = gz0; gz <= gz1; gz++) {
        const row = gz * colsX;
        for (let gx = gx0; gx <= gx1; gx++) {
          const list = wallBuckets[row + gx];
          if (!list) continue;
          for (let k = 0; k < list.length; k++) {
            const ti = list[k];
            if (stamp[ti] === stampCounter) continue;
            stamp[ti] = stampCounter;

            if (maxYArr[ti] <= loY || minYArr[ti] >= hiY) continue;

            const nVerts = clipTriToYBandXZ(
              axArr[ti], ayArr[ti], azArr[ti],
              bxArr[ti], byArr[ti], bzArr[ti],
              cxArr[ti], cyArr[ti], czArr[ti],
              loY, hiY
            );
            if (nVerts < 2) continue;

            let bestD2 = Infinity;
            let bestNx = pos.x;
            let bestNz = pos.z;

            for (let i = 0; i < nVerts; i++) {
              const j = (i + 1) % nVerts;
              const x1 = _clipOutX[i], z1 = _clipOutZ[i];
              const x2 = _clipOutX[j], z2 = _clipOutZ[j];
              const edx = x2 - x1;
              const edz = z2 - z1;
              const l2 = edx * edx + edz * edz;
              let nearX = x1;
              let nearZ = z1;
              if (l2 > 1e-10) {
                const t = Math.max(0, Math.min(1, ((pos.x - x1) * edx + (pos.z - z1) * edz) / l2));
                nearX = x1 + t * edx;
                nearZ = z1 + t * edz;
              }
              const rx = pos.x - nearX;
              const rz = pos.z - nearZ;
              const d2 = rx * rx + rz * rz;
              if (d2 < bestD2) {
                bestD2 = d2;
                bestNx = nearX;
                bestNz = nearZ;
              }
            }

            const inside = nVerts >= 3 && pointInClippedXZ(pos.x, pos.z, nVerts);
            if (!inside && bestD2 >= r2) continue;

            const dist = Math.sqrt(bestD2);
            let pushX = 0;
            let pushZ = 0;
            if (dist > 1e-5 && !inside) {
              pushX = (pos.x - bestNx) / dist;
              pushZ = (pos.z - bestNz) / dist;
              const pen = radius - dist;
              pos.x += pushX * pen;
              pos.z += pushZ * pen;
            } else {
              if (prevPos) {
                const bx = prevPos.x - pos.x;
                const bz = prevPos.z - pos.z;
                const bl = Math.hypot(bx, bz);
                if (bl > 1e-5) {
                  pushX = bx / bl;
                  pushZ = bz / bl;
                }
              }
              if (pushX === 0 && pushZ === 0) {
                pushX = nxArr[ti];
                pushZ = nzArr[ti];
                if (prevPos) {
                  const toPrevX = prevPos.x - bestNx;
                  const toPrevZ = prevPos.z - bestNz;
                  if (toPrevX * pushX + toPrevZ * pushZ < 0) {
                    pushX = -pushX;
                    pushZ = -pushZ;
                  }
                }
              }
              const pen = inside ? radius + dist : radius;
              pos.x += pushX * pen;
              pos.z += pushZ * pen;
            }
          }
        }
      }
    }

    if (boundsInfo) {
      if (pos.x < boundsInfo.minX + radius) pos.x = boundsInfo.minX + radius;
      else if (pos.x > boundsInfo.maxX - radius) pos.x = boundsInfo.maxX - radius;
      if (pos.z < boundsInfo.minZ + radius) pos.z = boundsInfo.minZ + radius;
      else if (pos.z > boundsInfo.maxZ - radius) pos.z = boundsInfo.maxZ - radius;
    }
    return pos;
  };

  const isActorBlockedAt = (x, feetY, z, radius = 0.32, height = 1.62, stepAllow = GLB_STEP_ALLOW) => {
    if (boundsInfo) {
      if (x <= boundsInfo.minX + radius + 0.15 || x >= boundsInfo.maxX - radius - 0.15 ||
          z <= boundsInfo.minZ + radius + 0.15 || z >= boundsInfo.maxZ - radius - 0.15) {
        return true;
      }
    }
    const loY = feetY + stepAllow;
    const hiY = feetY + height;
    const r2 = radius * radius;
    const queryPad = radius + 0.12;
    const gx0 = Math.max(0, Math.floor((x - queryPad - gridMinX) / cellSize));
    const gx1 = Math.min(colsX - 1, Math.floor((x + queryPad - gridMinX) / cellSize));
    const gz0 = Math.max(0, Math.floor((z - queryPad - gridMinZ) / cellSize));
    const gz1 = Math.min(colsZ - 1, Math.floor((z + queryPad - gridMinZ) / cellSize));

    stampCounter++;
    for (let gz = gz0; gz <= gz1; gz++) {
      const row = gz * colsX;
      for (let gx = gx0; gx <= gx1; gx++) {
        const list = wallBuckets[row + gx];
        if (!list) continue;
        for (let k = 0; k < list.length; k++) {
          const ti = list[k];
          if (stamp[ti] === stampCounter) continue;
          stamp[ti] = stampCounter;

          if (maxYArr[ti] <= loY || minYArr[ti] >= hiY) continue;
          const nVerts = clipTriToYBandXZ(
            axArr[ti], ayArr[ti], azArr[ti],
            bxArr[ti], byArr[ti], bzArr[ti],
            cxArr[ti], cyArr[ti], czArr[ti],
            loY, hiY
          );
          if (nVerts < 2) continue;

          if (nVerts >= 3 && pointInClippedXZ(x, z, nVerts)) return true;
          for (let i = 0; i < nVerts; i++) {
            const j = (i + 1) % nVerts;
            const d2 = distPtSegXZSq(x, z, _clipOutX[i], _clipOutZ[i], _clipOutX[j], _clipOutZ[j]);
            if (d2 < r2) return true;
          }
        }
      }
    }
    return false;
  };

  const raycastTriGrid = (origin, dir, maxDist = 160) => {
    const ox = origin.x, oy = origin.y, oz = origin.z;
    const dx = dir.x, dy = dir.y, dz = dir.z;

    let tEnter = 0;
    let tExit = maxDist;
    if (Math.abs(dx) < 1e-8) {
      if (ox < gridMinX || ox > gridMaxX) return null;
    } else {
      const invX = 1 / dx;
      let tx1 = (gridMinX - ox) * invX;
      let tx2 = (gridMaxX - ox) * invX;
      if (tx1 > tx2) { const tmp = tx1; tx1 = tx2; tx2 = tmp; }
      tEnter = Math.max(tEnter, tx1);
      tExit = Math.min(tExit, tx2);
    }
    if (Math.abs(dz) < 1e-8) {
      if (oz < gridMinZ || oz > gridMaxZ) return null;
    } else {
      const invZ = 1 / dz;
      let tz1 = (gridMinZ - oz) * invZ;
      let tz2 = (gridMaxZ - oz) * invZ;
      if (tz1 > tz2) { const tmp = tz1; tz1 = tz2; tz2 = tmp; }
      tEnter = Math.max(tEnter, tz1);
      tExit = Math.min(tExit, tz2);
    }
    if (tEnter > tExit) return null;

    const tStart = Math.min(tExit, tEnter + 1e-4);
    const sx = ox + dx * tStart;
    const sz = oz + dz * tStart;
    let gx = Math.max(0, Math.min(colsX - 1, Math.floor((sx - gridMinX) / cellSize)));
    let gz = Math.max(0, Math.min(colsZ - 1, Math.floor((sz - gridMinZ) / cellSize)));

    const stepX = dx >= 0 ? 1 : -1;
    const stepZ = dz >= 0 ? 1 : -1;
    const tDeltaX = Math.abs(dx) > 1e-7 ? cellSize / Math.abs(dx) : Infinity;
    const tDeltaZ = Math.abs(dz) > 1e-7 ? cellSize / Math.abs(dz) : Infinity;
    const nextX = gridMinX + (gx + (stepX > 0 ? 1 : 0)) * cellSize;
    const nextZ = gridMinZ + (gz + (stepZ > 0 ? 1 : 0)) * cellSize;
    let tMaxX = Math.abs(dx) > 1e-7 ? (nextX - ox) / dx : Infinity;
    let tMaxZ = Math.abs(dz) > 1e-7 ? (nextZ - oz) / dz : Infinity;

    stampCounter++;
    let tCur = tStart;
    let guard = colsX + colsZ + 12;
    let bestT = maxDist;

    while (tCur <= tExit + 1e-4 && tCur <= bestT && guard-- > 0 && gx >= 0 && gx < colsX && gz >= 0 && gz < colsZ) {
      const list = rayBuckets[gz * colsX + gx];
      if (list) {
        for (let k = 0; k < list.length; k++) {
          const ti = list[k];
          if (stamp[ti] === stampCounter) continue;
          stamp[ti] = stampCounter;

          // Double-sided Möller-Trumbore ray-triangle intersection
          const ax = axArr[ti], ay = ayArr[ti], az = azArr[ti];
          const e1x = bxArr[ti] - ax, e1y = byArr[ti] - ay, e1z = bzArr[ti] - az;
          const e2x = cxArr[ti] - ax, e2y = cyArr[ti] - ay, e2z = czArr[ti] - az;

          const px = dy * e2z - dz * e2y;
          const py = dz * e2x - dx * e2z;
          const pz = dx * e2y - dy * e2x;
          const det = e1x * px + e1y * py + e1z * pz;
          if (det > -1e-7 && det < 1e-7) continue;

          const invDet = 1 / det;
          const tx = ox - ax, ty = oy - ay, tz = oz - az;
          const u = (tx * px + ty * py + tz * pz) * invDet;
          if (u < 0 || u > 1) continue;

          const qx = ty * e1z - tz * e1y;
          const qy = tz * e1x - tx * e1z;
          const qz = tx * e1y - ty * e1x;
          const v = (dx * qx + dy * qy + dz * qz) * invDet;
          if (v < 0 || u + v > 1) continue;

          const tHit = (e2x * qx + e2y * qy + e2z * qz) * invDet;
          if (tHit > 0.05 && tHit < bestT) {
            bestT = tHit;
          }
        }
      }

      if (tMaxX < tMaxZ) {
        tCur = tMaxX;
        tMaxX += tDeltaX;
        gx += stepX;
      } else {
        tCur = tMaxZ;
        tMaxZ += tDeltaZ;
        gz += stepZ;
      }
    }

    if (bestT < maxDist) {
      return {
        distance: bestT,
        point: new THREE.Vector3(ox + dx * bestT, oy + dy * bestT, oz + dz * bestT),
        tag: 'glb_structure',
      };
    }
    return null;
  };

  return {
    triCount: triCountTotal,
    minFloorY: resolvedMinFloorY,
    boundsInfo,
    getGroundHeightAt,
    getGroundLayersAt,
    getCeilingHeightAt,
    resolveActorCollision,
    isActorBlockedAt,
    raycastTriGrid,
  };
}

function syncGlbMapCollisions({
  glbInstance,
  colliders,
  meshObstacles,
  walkableSurfaces,
  ramps,
  spawnPoints,
  bombSites,
  waypoints,
  siteMarkers,
  halfExtent,
  setGlbTriGrid,
  setMapBounds,
  triGridOptions = {},
  minSampleY = -4.5,
  maxSampleY = 6.0,
  maxSpawnY = 3.0,
  maxSiteY = 4.2,
  maxAnchorY = 2.8,
  logPrefix = 'FirstMap GLB',
}) {
  if (!glbInstance) return;
  glbInstance.updateMatrixWorld(true);

  // Preserva apenas bloqueios de modo (wingman) e barreiras de round; remove caixas antigas
  for (let i = colliders.length - 1; i >= 0; i--) {
    const tag = colliders[i]?.tag;
    if (tag !== 'wingman_block' && tag !== 'barrier') {
      colliders.splice(i, 1);
    }
  }
  meshObstacles.length = 0;
  walkableSurfaces.length = 0;
  ramps.length = 0;

  const glbBox = new THREE.Box3().setFromObject(glbInstance);
  let boundsInfo = null;
  if (!glbBox.isEmpty()) {
    const boundPad = 0.72;
    const bMinX = glbBox.min.x + boundPad;
    const bMaxX = glbBox.max.x - boundPad;
    const bMinZ = glbBox.min.z + boundPad;
    const bMaxZ = glbBox.max.z - boundPad;
    const bMinY = glbBox.min.y - 2.0;
    const bMaxY = glbBox.max.y + 8.0;
    boundsInfo = {
      minX: bMinX,
      maxX: bMaxX,
      minZ: bMinZ,
      maxZ: bMaxZ,
      minY: glbBox.min.y,
      maxY: glbBox.max.y,
    };
    if (setMapBounds) setMapBounds(boundsInfo);

    const wallT = 2.0;
    const spanX = (bMaxX - bMinX) + wallT * 2;
    const spanZ = (bMaxZ - bMinZ) + wallT * 2;
    const midX = (bMinX + bMaxX) * 0.5;
    const midZ = (bMinZ + bMaxZ) * 0.5;
    for (const b of [
      { minX: bMinX - wallT, maxX: bMaxX + wallT, minY: bMinY, maxY: bMaxY, minZ: bMinZ - wallT, maxZ: bMinZ, cx: midX, cz: bMinZ - wallT * 0.5, halfW: spanX * 0.5, halfD: wallT * 0.5 },
      { minX: bMinX - wallT, maxX: bMaxX + wallT, minY: bMinY, maxY: bMaxY, minZ: bMaxZ, maxZ: bMaxZ + wallT, cx: midX, cz: bMaxZ + wallT * 0.5, halfW: spanX * 0.5, halfD: wallT * 0.5 },
      { minX: bMinX - wallT, maxX: bMinX, minY: bMinY, maxY: bMaxY, minZ: bMinZ - wallT, maxZ: bMaxZ + wallT, cx: bMinX - wallT * 0.5, cz: midZ, halfW: wallT * 0.5, halfD: spanZ * 0.5 },
      { minX: bMaxX, maxX: bMaxX + wallT, minY: bMinY, maxY: bMaxY, minZ: bMinZ - wallT, maxZ: bMaxZ + wallT, cx: bMaxX + wallT * 0.5, cz: midZ, halfW: wallT * 0.5, halfD: spanZ * 0.5 },
    ]) {
      colliders.push({ ...b, rotY: 0, cos: 1, sin: 0, tag: 'perimeter_bound' });
    }
  }

  const glbMeshes = [];
  const filterBox = new THREE.Box3();
  const filterSize = new THREE.Vector3();
  glbInstance.traverse((node) => {
    if (!node.isMesh || !node.geometry) return;
    filterBox.setFromObject(node);
    filterBox.getSize(filterSize);
    if (Math.max(filterSize.x, filterSize.y, filterSize.z) < 0.15) return;
    meshObstacles.push(node);
    glbMeshes.push(node);
  });
  if (glbMeshes.length === 0) return;

  const triGrid = buildGlbTriGrid(glbMeshes, glbBox, boundsInfo, triGridOptions);
  if (boundsInfo && Number.isFinite(triGrid.minFloorY)) {
    boundsInfo.minFloorY = triGrid.minFloorY;
    boundsInfo.oobMinY = Math.max(glbBox.min.y - 2.5, triGrid.minFloorY - 2.2);
  }
  if (setGlbTriGrid) setGlbTriGrid(triGrid);
  attachColliderSpatialGrid(colliders, halfExtent);

  // Identifica o maior componente jogável conectado por BFS usando a física real de triângulos
  const sampleStep = 1.5;
  const sMinX = boundsInfo ? boundsInfo.minX + 1.0 : -46;
  const sMaxX = boundsInfo ? boundsInfo.maxX - 1.0 : 46;
  const sMinZ = boundsInfo ? boundsInfo.minZ + 1.0 : -46;
  const sMaxZ = boundsInfo ? boundsInfo.maxZ - 1.0 : 46;
  const sCols = Math.max(4, Math.floor((sMaxX - sMinX) / sampleStep));
  const sRows = Math.max(4, Math.floor((sMaxZ - sMinZ) / sampleStep));
  const rawOpen = [];
  const cellToNode = new Map();

  for (let rz = 0; rz < sRows; rz++) {
    const z = sMinZ + (rz + 0.5) * sampleStep;
    for (let rx = 0; rx < sCols; rx++) {
      const x = sMinX + (rx + 0.5) * sampleStep;
      const layers = triGrid.getGroundLayersAt(x, z);
      for (let li = 0; li < layers.length; li++) {
        const fy = layers[li];
        if (fy < minSampleY || fy > maxSampleY) continue;
        if (triGrid.getCeilingHeightAt(x, z, fy) - fy < 1.68) continue;
        if (!triGrid.isActorBlockedAt(x, fy, z, 0.42, 1.62, GLB_STEP_ALLOW)) {
          const id = rawOpen.length;
          rawOpen.push({ x, y: fy, z, rx, rz, li });
          if (!cellToNode.has(rz * sCols + rx)) {
            cellToNode.set(rz * sCols + rx, []);
          }
          cellToNode.get(rz * sCols + rx).push(id);
        }
      }
    }
  }

  let openCells = rawOpen;
  if (rawOpen.length > 0) {
    const visited = new Uint8Array(rawOpen.length);
    const bfsQ = new Int32Array(rawOpen.length);
    let bestComp = [];
    const nDirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    for (let i = 0; i < rawOpen.length; i++) {
      if (visited[i]) continue;
      let head = 0;
      let tail = 0;
      visited[i] = 1;
      bfsQ[tail++] = i;
      const comp = [];

      while (head < tail) {
        const curId = bfsQ[head++];
        const cur = rawOpen[curId];
        comp.push(cur);

        for (let d = 0; d < 4; d++) {
          const nrx = cur.rx + nDirs[d][0];
          const nrz = cur.rz + nDirs[d][1];
          if (nrx < 0 || nrx >= sCols || nrz < 0 || nrz >= sRows) continue;
          const nList = cellToNode.get(nrz * sCols + nrx);
          if (!nList) continue;
          for (let j = 0; j < nList.length; j++) {
            const nid = nList[j];
            if (visited[nid]) continue;
            const nb = rawOpen[nid];
            if (Math.abs(nb.y - cur.y) > 1.25) continue;
            const mx = (cur.x + nb.x) * 0.5;
            const mz = (cur.z + nb.z) * 0.5;
            if (triGrid.isActorBlockedAt(mx, Math.min(cur.y, nb.y), mz, 0.30, 1.60, GLB_STEP_ALLOW)) {
              continue;
            }
            visited[nid] = 1;
            bfsQ[tail++] = nid;
          }
        }
      }

      if (comp.length > bestComp.length) {
        bestComp = comp;
      }
    }

    if (bestComp.length > 0) {
      openCells = bestComp;
    }
  }

  const isSpaciousOpenCell = (c) =>
    !triGrid.isActorBlockedAt(c.x, c.y, c.z, 0.54, 1.65, GLB_STEP_ALLOW) &&
    (triGrid.getCeilingHeightAt(c.x, c.y, c.z) - c.y >= 1.80);

  const pickSpawnSquad = (candidates, preferCenterZ) => {
    if (!candidates.length) return [];
    const spacious = candidates.filter(isSpaciousOpenCell);
    const pool = spacious.length >= 4 ? spacious : candidates;
    let bestAnchor = pool[0];
    let bestDensity = -1e9;
    for (let i = 0; i < pool.length; i++) {
      const cand = pool[i];
      if (cand.y > maxAnchorY) continue;
      let neighbors = 0;
      for (let j = 0; j < pool.length; j++) {
        const o = pool[j];
        const d2 = (o.x - cand.x) ** 2 + (o.z - cand.z) ** 2;
        if (d2 < 36.0 && Math.abs(o.y - cand.y) < 0.7) neighbors++;
      }
      const score = neighbors * 3.0 - Math.abs(cand.z - preferCenterZ) * 0.25 - Math.abs(cand.x) * 0.08;
      if (score > bestDensity) {
        bestDensity = score;
        bestAnchor = cand;
      }
    }

    const sorted = pool
      .filter((c) => Math.abs(c.y - bestAnchor.y) < 0.85)
      .sort((a, b) => {
        const da = (a.x - bestAnchor.x) ** 2 + (a.z - bestAnchor.z) ** 2;
        const db = (b.x - bestAnchor.x) ** 2 + (b.z - bestAnchor.z) ** 2;
        return da - db;
      });

    const chosen = [];
    for (let i = 0; i < sorted.length && chosen.length < 15; i++) {
      const pt = sorted[i];
      let tooClose = false;
      for (let j = 0; j < chosen.length; j++) {
        const c = chosen[j];
        if ((pt.x - c.x) ** 2 + (pt.z - c.z) ** 2 < 2.1) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) chosen.push(pt);
    }
    while (chosen.length > 0 && chosen.length < 15) {
      chosen.push(chosen[chosen.length % chosen.length]);
    }
    return chosen;
  };

  if (spawnPoints && openCells.length > 0) {
    const lowCells = openCells.filter((c) => c.y <= maxSpawnY);
    const basePool = lowCells.length ? lowCells : openCells;
    const ctPool = basePool.filter((c) => c.z <= -16);
    const trPool = basePool.filter((c) => c.z >= 14);
    const ctSquad = pickSpawnSquad(ctPool.length ? ctPool : basePool.filter((c) => c.z < 0), -40);
    const trSquad = pickSpawnSquad(trPool.length ? trPool : basePool.filter((c) => c.z > 0), 30);

    if (ctSquad.length) {
      spawnPoints.ct.length = 0;
      for (let i = 0; i < ctSquad.length; i++) {
        spawnPoints.ct.push(new THREE.Vector3(ctSquad[i].x, ctSquad[i].y, ctSquad[i].z));
      }
    }
    if (trSquad.length) {
      spawnPoints.tr.length = 0;
      for (let i = 0; i < trSquad.length; i++) {
        spawnPoints.tr.push(new THREE.Vector3(trSquad[i].x, trSquad[i].y, trSquad[i].z));
      }
    }
  }

  const pickClosestOpenCell = (tx, tz, maxY = maxSiteY) => {
    if (!openCells.length) return null;
    let bestSpacious = null;
    let bestSpaciousD2 = Infinity;
    let bestAny = null;
    let bestAnyD2 = Infinity;
    for (let i = 0; i < openCells.length; i++) {
      const c = openCells[i];
      if (c.y > maxY) continue;
      const d2 = (c.x - tx) ** 2 + (c.z - tz) ** 2;
      if (d2 < bestAnyD2) {
        bestAnyD2 = d2;
        bestAny = c;
      }
      if (d2 < bestSpaciousD2 && isSpaciousOpenCell(c)) {
        bestSpaciousD2 = d2;
        bestSpacious = c;
      }
    }
    if (bestSpacious && bestSpaciousD2 <= Math.max(36.0, bestAnyD2 * 2.25)) return bestSpacious;
    if (bestAny) return bestAny;
    return openCells[0];
  };

  if (bombSites && openCells.length > 0) {
    const siteACell = pickClosestOpenCell(-16, -24);
    const siteBCell = pickClosestOpenCell(18, 4);
    if (siteACell) {
      bombSites.A.set(siteACell.x, siteACell.y, siteACell.z);
      if (siteMarkers?.A) {
        for (const m of siteMarkers.A) {
          m.position.set(siteACell.x, siteACell.y + (m.userData?.yOffset || 0.04), siteACell.z);
        }
      }
    }
    if (siteBCell) {
      bombSites.B.set(siteBCell.x, siteBCell.y, siteBCell.z);
      if (siteMarkers?.B) {
        for (const m of siteMarkers.B) {
          m.position.set(siteBCell.x, siteBCell.y + (m.userData?.yOffset || 0.04), siteBCell.z);
        }
      }
    }
  }

  if (waypoints && openCells.length > 0) {
    const midCell = pickClosestOpenCell(0, 0);
    const tMid = spawnPoints.tr[0] || pickClosestOpenCell(0, 28);
    const ctMid = spawnPoints.ct[0] || pickClosestOpenCell(0, -40);
    const aCell = bombSites?.A || pickClosestOpenCell(-16, -24);
    const bCell = bombSites?.B || pickClosestOpenCell(18, 4);

    if (tMid) waypoints.t_mid = { x: tMid.x, y: tMid.y || 0, z: tMid.z };
    if (midCell) waypoints.mid_center = { x: midCell.x, y: midCell.y || 0, z: midCell.z };
    if (ctMid) waypoints.ct_mid = { x: ctMid.x, y: ctMid.y || 0, z: ctMid.z };

    if (aCell) {
      waypoints.site_a = { x: aCell.x, y: aCell.y || 0, z: aCell.z };
      const aEntry = pickClosestOpenCell(aCell.x, aCell.z + 20);
      const aLane = pickClosestOpenCell(aCell.x, aCell.z + 10);
      const aCt = pickClosestOpenCell((aCell.x + ctMid.x) * 0.5, ctMid.z);
      if (aEntry) waypoints.a_entry = { x: aEntry.x, y: aEntry.y, z: aEntry.z };
      if (aLane) waypoints.a_lane = { x: aLane.x, y: aLane.y, z: aLane.z };
      if (aCt) waypoints.site_a_ct = { x: aCt.x, y: aCt.y, z: aCt.z };
    }
    if (bCell) {
      waypoints.site_b = { x: bCell.x, y: bCell.y || 0, z: bCell.z };
      const bEntry = pickClosestOpenCell(bCell.x, bCell.z + 18);
      const bLane = pickClosestOpenCell(bCell.x, bCell.z + 8);
      const bCt = pickClosestOpenCell((bCell.x + ctMid.x) * 0.5, ctMid.z);
      if (bEntry) waypoints.b_entry = { x: bEntry.x, y: bEntry.y, z: bEntry.z };
      if (bLane) waypoints.b_lane = { x: bLane.x, y: bLane.y, z: bLane.z };
      if (bCt) waypoints.site_b_ct = { x: bCt.x, y: bCt.y, z: bCt.z };
    }
  }

  console.log(
    `[${logPrefix}] Física exata sincronizada: ${triGrid.triCount} triângulos indexados, ${openCells.length} células conectadas, CT=(${spawnPoints.ct[0]?.x.toFixed(1)}, ${spawnPoints.ct[0]?.y.toFixed(2)}, ${spawnPoints.ct[0]?.z.toFixed(1)}), TR=(${spawnPoints.tr[0]?.x.toFixed(1)}, ${spawnPoints.tr[0]?.y.toFixed(2)}, ${spawnPoints.tr[0]?.z.toFixed(1)})`
  );
}

export const MAPS_META = [
  {
    id: 'sandstone',
    name: 'SANDSTONE',
    subtitle: 'Kasbah, Palácio A & Mercado',
    desc: 'Cidade árabe ampla inspirada em Mirage/Dust2: palácio com varanda, arcos de tijolos, mercado com toldos, dunas, carros, lixeiras e cães.',
    accent: '#f59e0b',
    sky: '#dcc49e',
    ground: '#d7be8e',
  },
  {
    id: 'rust',
    name: 'RUST',
    subtitle: 'Refinaria, Silos & Pátio de Trens',
    desc: 'Complexo industrial amplo estilo Nuke/Train: dois silos gêmeos com passarela, hangar curvo, vagões de carga, guindaste e caldeira de tijolos.',
    accent: '#ef4444',
    sky: '#9ab3cc',
    ground: '#5b626b',
  },
  {
    id: 'province',
    name: 'PROVINCE',
    subtitle: 'Vila Toscana, Fonte & Banana',
    desc: 'Vilarejo italiano estilo Inferno/Italy: sobrados de tijolos terracota, fonte de pedra na praça, corredor de barris, colinas e folhas caindo.',
    accent: '#22c55e',
    sky: '#e8ba8c',
    ground: '#736d68',
  },
  {
    id: 'zone9',
    name: 'ZONE 9',
    subtitle: 'Viaduto, Bunker & Reator',
    desc: 'Arena tática estilo Overpass/Vertigo: viaduto de concreto em 2 níveis sobre canal, guindaste de obra, núcleo bio-reator e encostas de pinheiros.',
    accent: '#aeea00',
    sky: '#4b5a6b',
    ground: '#474f5c',
  },
];

function seededRand(seed) {
  let s = seed | 0 || 1337;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 100000) / 100000;
  };
}

/**
 * Gera texturas procedurais detalhadas para superfícies naturais e arquitetônicas.
 */
function makeMapTexture(kind, c1, c2, c3 = '#222222') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rand = seededRand(c1.charCodeAt(1) * 97 + kind.length * 31);

  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, 512, 512);

  if (kind === 'bricks' || kind === 'stone_wall') {
    const rows = kind === 'bricks' ? 14 : 9;
    const cols = kind === 'bricks' ? 7 : 5;
    const rh = 512 / rows;
    const cw = 512 / cols;
    ctx.fillStyle = c3;
    ctx.fillRect(0, 0, 512, 512);
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + shift;
        const y = r * rh;
        const shade = rand();
        ctx.fillStyle = shade < 0.35 ? c2 : c1;
        ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
        ctx.fillStyle = shade > 0.68 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.09)';
        ctx.fillRect(x + 4, y + 4, cw - 8, 5);
      }
    }
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = c2;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(rand() * 512, rand() * 512, 10 + rand() * 22, 0, Math.PI * 2);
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
  } else if (kind === 'crate_wood' || kind === 'wood_planks') {
    for (let y = 0; y < 512; y += 64) {
      ctx.fillStyle = (y / 64) % 2 === 0 ? c1 : c2;
      ctx.globalAlpha = 0.24;
      ctx.fillRect(0, y, 512, 62);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = c2;
    ctx.lineWidth = 5;
    for (let y = 0; y < 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    if (kind === 'crate_wood') {
      ctx.lineWidth = 24;
      ctx.strokeRect(12, 12, 488, 488);
      ctx.beginPath();
      ctx.moveTo(20, 20);
      ctx.lineTo(492, 492);
      ctx.stroke();
    }
  } else if (kind === 'corrugated') {
    for (let x = 0; x < 512; x += 24) {
      ctx.fillStyle = (x / 24) % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.24)';
      ctx.fillRect(x, 0, 12, 512);
    }
    for (let y = 120; y < 512; y += 180) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(0, y, 512, 4);
    }
  } else if (kind === 'road_asphalt' || kind === 'desert_ground' || kind === 'grass_ground') {
    for (let i = 0; i < 3600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(rand() * 512, rand() * 512, 3, 3);
    }
    if (kind === 'desert_ground') {
      ctx.strokeStyle = c2;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 4;
      for (let y = 16; y < 512; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(170, y + 12, 340, y - 12, 512, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (kind === 'road_asphalt') {
      ctx.fillStyle = 'rgba(240, 220, 140, 0.26)';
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
  for (const [r, col] of [
    [114, '#1e293b'],
    [88, '#f8fafc'],
    [62, '#dc2626'],
    [34, '#f8fafc'],
    [14, '#dc2626'],
  ]) {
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
  if (k.includes('zone9') || k.includes('reactor') || k.includes('reator') || k.includes('bunker') || k.includes('overpass') || k.includes('urbano') || k.includes('obra')) {
    return 'zone9_lab';
  }
  return 'dust_mirage';
}

export function buildCSStyleMap(rawMapId = 'sandstone', gameMode = 'defuse') {
  const mapId = resolveCSMapId(rawMapId);
  const group = new THREE.Group();
  group.name = `cs_world_${mapId}`;

  const rawClean = String(rawMapId || '').toLowerCase().trim();
  const isFirstMap = mapId === 'dust_mirage';
  const isProvinceGlbMap = mapId === 'inferno_town';
  const isRustGlbMap = mapId === 'nuke_yard';
  const isZone9GlbMap = mapId === 'zone9_lab';
  const usesDeferredProceduralGroup = isFirstMap || isProvinceGlbMap || isRustGlbMap || isZone9GlbMap;
  const isKnownSandstoneAlias =
    !rawClean ||
    rawClean.includes('sandstone') ||
    rawClean.includes('dust') ||
    rawClean.includes('mirage') ||
    rawClean.includes('kasbah');

  console.log(`[MapLoader] Mapa ativo: raw="${rawMapId}" -> chave="${mapId}"`);
  if (isFirstMap && !isKnownSandstoneAlias) {
    console.warn(`[FirstMap GLB] Nome de mapa "${rawMapId}" não encontrado; fallback para "${mapId}".`);
  }

  const hasCachedGlbFirstMap = !!(
    isFirstMap &&
    FIRST_MAP_GLB_CONFIG.enabled &&
    FIRST_MAP_GLB_CONFIG.url &&
    _firstMapGlbTemplateCache
  );
  const hasCachedGlbProvinceMap = !!(
    isProvinceGlbMap &&
    PROVINCE_GLB_CONFIG.enabled &&
    PROVINCE_GLB_CONFIG.url &&
    _provinceGlbTemplateCache
  );
  const hasCachedGlbRustMap = !!(
    isRustGlbMap &&
    RUST_GLB_CONFIG.enabled &&
    RUST_GLB_CONFIG.url &&
    _rustGlbTemplateCache
  );
  const hasCachedGlbZone9Map = !!(
    isZone9GlbMap &&
    ZONE9_GLB_CONFIG.enabled &&
    ZONE9_GLB_CONFIG.url &&
    _zone9GlbTemplateCache
  );
  const proceduralWorldGroup = usesDeferredProceduralGroup ? new THREE.Group() : group;
  if (usesDeferredProceduralGroup) {
    proceduralWorldGroup.name = isFirstMap
      ? 'first_map_procedural_fallback'
      : isProvinceGlbMap
        ? 'province_procedural_fallback'
        : isRustGlbMap
          ? 'rust_procedural_fallback'
          : 'zone9_procedural_fallback';
    proceduralWorldGroup.visible = false;
  }
  let isMapDisposed = false;
  let glbTriGrid = null;
  let mapBounds = null;
  let buildProceduralSandstoneFallback = null;
  let buildProceduralProvinceFallback = null;
  let buildProceduralRustFallback = null;
  let buildProceduralZone9Fallback = null;
  let isProceduralFallbackBuilt = false;

  const halfExtent = 64;
  const colliders = [];
  const meshObstacles = [];
  const walkableSurfaces = [];
  const ramps = [];
  const windows = [];
  const hills = [];
  const coverSpots = [];
  const targets = [];
  const disposables = [];
  const animatedDogs = [];
  const particleSystems = [];

  const track = (obj) => {
    disposables.push(obj);
    return obj;
  };

  const sharedGeo = new Map();
  const getBoxGeo = (w, h, d) => {
    const key = `box_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
    if (!sharedGeo.has(key)) sharedGeo.set(key, track(new THREE.BoxGeometry(w, h, d)));
    return sharedGeo.get(key);
  };
  const sharedMat = new Map();
  const getStdMat = (colorHex, roughness = 0.72, metalness = 0.12) => {
    const key = `std_${colorHex}_${roughness}_${metalness}`;
    if (!sharedMat.has(key)) {
      sharedMat.set(key, track(new THREE.MeshStandardMaterial({ color: colorHex, roughness, metalness })));
    }
    return sharedMat.get(key);
  };

  const registerCoverAround = (x, z, offX, offZ, obsX = x, obsZ = z) => {
    coverSpots.push(
      { x: x + offX, z, obsX, obsZ },
      { x: x - offX, z, obsX, obsZ },
      { x, z: z + offZ, obsX, obsZ },
      { x, z: z - offZ, obsX, obsZ }
    );
  };

  function evalHillHeight(x, z) {
    let hBest = 0;
    for (let i = 0; i < hills.length; i++) {
      const h = hills[i];
      const dx = (x - h.x) / h.rx;
      const dz = (z - h.z) / h.rz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= 1) continue;
      const t = 1 - d2;
      const y = h.height * t * t;
      if (y > hBest) hBest = y;
    }
    return hBest;
  }

  function overlapsAnyRamp(minX, maxX, minZ, maxZ, minY, maxY, pad = 0.35) {
    for (let i = 0; i < ramps.length; i++) {
      const r = ramps[i];
      const rMinY = Math.min(r.yStart, r.yEnd);
      const rMaxY = Math.max(r.yStart, r.yEnd) + 1.8;
      if (maxY <= rMinY + 0.1 || minY >= rMaxY) continue;
      if (maxX > r.minX - pad && minX < r.maxX + pad && maxZ > r.minZ - pad && minZ < r.maxZ + pad) {
        return true;
      }
    }
    return false;
  }

  function addBox({
    x,
    y = 0,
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
    checkRampClearance = false,
  }) {
    if (checkRampClearance && overlapsAnyRamp(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y, y + h, 0.4)) {
      return null;
    }
    const mesh = new THREE.Mesh(getBoxGeo(w, h, d), mat);
    mesh.position.set(x, y + h / 2, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    proceduralWorldGroup.add(mesh);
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
      if (addCover && y < 0.45 && h >= 0.85) {
        registerCoverAround(x, z, w / 2 + 1.25, d / 2 + 1.25, x, z);
      }
    }
    return mesh;
  }

  function addRamp({ x, z, width, length, yStart, yEnd, direction = '+z', mat, railMat = null, stepCount = 14 }) {
    const dy = yEnd - yStart;
    const isZ = direction === '+z' || direction === '-z';
    const minX = x - (isZ ? width / 2 : length / 2);
    const maxX = x + (isZ ? width / 2 : length / 2);
    const minZ = z - (isZ ? length / 2 : width / 2);
    const maxZ = z + (isZ ? length / 2 : width / 2);

    ramps.push({ minX, maxX, minZ, maxZ, direction, yStart, yEnd });

    for (let i = 0; i < stepCount; i++) {
      const t0 = i / stepCount;
      const t1 = (i + 1) / stepCount;
      const stepTop = yStart + dy * t1;
      const stepBase = Math.max(0, yStart + dy * t0 - 0.12);
      const stepH = Math.max(0.16, stepTop - stepBase);
      const frac = (t0 + t1) / 2 - 0.5;

      let sx = x;
      let sz = z;
      let sw = width;
      let sd = length / stepCount;

      if (direction === '+z') sz = z + frac * length;
      else if (direction === '-z') sz = z - frac * length;
      else if (direction === '+x') {
        sx = x + frac * length;
        sw = length / stepCount;
        sd = width;
      } else {
        sx = x - frac * length;
        sw = length / stepCount;
        sd = width;
      }

      const stepMesh = new THREE.Mesh(getBoxGeo(sw, stepH, sd), mat);
      stepMesh.position.set(sx, stepBase + stepH / 2, sz);
      stepMesh.castShadow = true;
      stepMesh.receiveShadow = true;
      proceduralWorldGroup.add(stepMesh);
      meshObstacles.push(stepMesh);
    }

    if (railMat) {
      const slopeAng = Math.atan2(dy, length);
      const railLen = Math.hypot(length, dy);
      const midY = (yStart + yEnd) / 2 + 0.72;
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(
          getBoxGeo(isZ ? 0.08 : railLen, 0.08, isZ ? railLen : 0.08),
          railMat
        );
        if (isZ) {
          rail.position.set(x + side * (width / 2 - 0.08), midY, z);
          rail.rotation.x = direction === '+z' ? -slopeAng : slopeAng;
        } else {
          rail.position.set(x, midY, z + side * (width / 2 - 0.08));
          rail.rotation.z = direction === '+x' ? slopeAng : -slopeAng;
        }
        proceduralWorldGroup.add(rail);
      }
    }
  }

  /**
   * Tijolos e escombros espalhados no chão via 1 única InstancedMesh GPU (super leve em celular!).
   */
  function addLooseBricksCluster({ centers = [], countPerCenter = 12, color = 0xa8553a, radius = 5.5, seed = 77 }) {
    const total = centers.length * countPerCenter;
    if (!total) return;
    if (!sharedGeo.has('loose_brick_unit')) {
      const shape = new THREE.Shape();
      shape.moveTo(-0.14, -0.045);
      shape.lineTo(0.14, -0.045);
      shape.lineTo(0.14, 0.045);
      shape.lineTo(-0.14, 0.045);
      shape.closePath();
      const g = track(new THREE.ExtrudeGeometry(shape, { depth: 0.11, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 }));
      g.center();
      sharedGeo.set('loose_brick_unit', g);
    }
    const mat = getStdMat(color, 0.88, 0.03);
    const inst = new THREE.InstancedMesh(sharedGeo.get('loose_brick_unit'), mat, total);
    inst.castShadow = false;
    inst.receiveShadow = true;

    const rand = seededRand(seed);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (const [cx, cz] of centers) {
      for (let i = 0; i < countPerCenter; i++) {
        const a = rand() * Math.PI * 2;
        const r = (0.2 + rand() * 0.8) * radius;
        const bx = cx + Math.cos(a) * r;
        const bz = cz + Math.sin(a) * r;
        const gy = evalHillHeight(bx, bz);
        dummy.position.set(bx, gy + 0.055, bz);
        dummy.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI * 2, (rand() - 0.5) * 0.25);
        const s = 0.85 + rand() * 0.65;
        dummy.scale.set(s, 0.85 + rand() * 0.4, s);
        dummy.updateMatrix();
        inst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    proceduralWorldGroup.add(inst);
  }

  /**
   * Arco arquitetônico curvo em alvenaria / tijolo (CS:GO Mirage / Inferno / Breeze).
   */
  function addBrickArchway({ x, z, spanW = 5.4, height = 4.6, thickness = 1.1, alongX = true, wallMat, trimMat }) {
    const key = `arch_${spanW.toFixed(1)}_${height.toFixed(1)}_${thickness.toFixed(1)}`;
    if (!sharedGeo.has(key)) {
      const half = spanW * 0.5 + 1.05;
      const archR = spanW * 0.5;
      const springY = height - archR - 0.65;
      const shape = new THREE.Shape();
      shape.moveTo(-half, 0);
      shape.lineTo(-archR, 0);
      shape.lineTo(-archR, springY);
      shape.absarc(0, springY, archR, Math.PI, 0, true);
      shape.lineTo(archR, 0);
      shape.lineTo(half, 0);
      shape.lineTo(half, height);
      shape.lineTo(-half, height);
      shape.closePath();

      const geo = track(new THREE.ExtrudeGeometry(shape, {
        depth: thickness,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
        curveSegments: 14,
      }));
      geo.translate(0, 0, -thickness / 2);
      geo.computeVertexNormals();
      sharedGeo.set(key, geo);
    }
    const mesh = new THREE.Mesh(sharedGeo.get(key), wallMat);
    mesh.position.set(x, 0, z);
    if (!alongX) mesh.rotation.y = Math.PI / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    proceduralWorldGroup.add(mesh);
    meshObstacles.push(mesh);

    // Colisores somente nos 2 pilares laterais (vão central livre!)
    const pillarOff = spanW * 0.5 + 0.52;
    for (const side of [-1, 1]) {
      const px = alongX ? x + side * pillarOff : x;
      const pz = alongX ? z : z + side * pillarOff;
      const pw = alongX ? 1.08 : thickness;
      const pd = alongX ? thickness : 1.08;
      colliders.push({
        minX: px - pw / 2, maxX: px + pw / 2, minY: 0, maxY: height,
        minZ: pz - pd / 2, maxZ: pz + pd / 2, cx: px, cz: pz,
        halfW: pw / 2, halfD: pd / 2, rotY: 0, cos: 1, sin: 0, tag: 'arch_pillar',
      });
      registerCoverAround(px, pz, pw / 2 + 1.1, pd / 2 + 1.1, px, pz);
    }
    if (trimMat) {
      addBox({
        x, y: height, z,
        w: alongX ? spanW + 2.3 : thickness + 0.25,
        h: 0.22,
        d: alongX ? thickness + 0.25 : spanW + 2.3,
        mat: trimMat, walkable: false, solid: false, tag: 'arch_crown',
      });
    }
  }

  function addSculptedHill({ x, z, rx = 8, rz = 8, height = 1.7, mat, walkableHill = true, addRocks = false, rockMat = null }) {
    const segsR = 18;
    const segsRing = 7;
    const geo = track(new THREE.PlaneGeometry(rx * 2, rz * 2, segsR, segsRing * 2));
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i) / rx;
      const vz = pos.getZ(i) / rz;
      const d2 = vx * vx + vz * vz;
      const t = Math.max(0, 1 - d2);
      pos.setY(i, height * t * t - 0.04);
    }
    geo.computeVertexNormals();

    const hillMesh = new THREE.Mesh(geo, mat);
    hillMesh.position.set(x, 0, z);
    hillMesh.receiveShadow = true;
    hillMesh.castShadow = false;
    proceduralWorldGroup.add(hillMesh);
    meshObstacles.push(hillMesh);

    if (walkableHill) {
      hills.push({ x, z, rx, rz, height });
    } else {
      colliders.push({
        minX: x - rx * 0.72, maxX: x + rx * 0.72, minY: 0, maxY: height + 2.5,
        minZ: z - rz * 0.72, maxZ: z + rz * 0.72, cx: x, cz: z,
        halfW: rx * 0.72, halfD: rz * 0.72, rotY: 0, cos: 1, sin: 0, tag: 'hill_border',
      });
    }

    if (addRocks && rockMat) {
      addScatteredStones({ x, z, count: 5, radius: Math.min(rx, rz) * 0.65, mat: rockMat, seed: Math.round(x * 7 + z * 13) });
    }
  }

  function addScatteredStones({ x, z, count = 6, radius = 4.5, mat, largeCover = false, seed = 42 }) {
    const rand = seededRand(seed);
    if (!sharedGeo.has('stone_unit')) {
      sharedGeo.set('stone_unit', track(new THREE.IcosahedronGeometry(1, 1)));
    }
    const stoneGeo = sharedGeo.get('stone_unit');

    for (let i = 0; i < count; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = (largeCover ? 0.25 : 0.35 + rand() * 0.65) * radius;
      const sx = x + Math.cos(ang) * dist;
      const sz = z + Math.sin(ang) * dist;
      const groundY = evalHillHeight(sx, sz);

      const scaleX = largeCover ? 0.85 + rand() * 0.6 : 0.26 + rand() * 0.30;
      const scaleY = largeCover ? 0.75 + rand() * 0.45 : 0.14 + rand() * 0.15;
      const scaleZ = largeCover ? 0.80 + rand() * 0.55 : 0.24 + rand() * 0.28;

      const stone = new THREE.Mesh(stoneGeo, mat);
      stone.scale.set(scaleX, scaleY, scaleZ);
      stone.position.set(sx, groundY + scaleY * 0.42, sz);
      stone.rotation.set((rand() - 0.5) * 0.4, rand() * Math.PI * 2, (rand() - 0.5) * 0.4);
      stone.castShadow = largeCover;
      stone.receiveShadow = true;
      proceduralWorldGroup.add(stone);

      // Cluster 2-3 smaller pebble/rock chips around each main rock for natural ground transition
      const chipCount = largeCover ? 3 : 2;
      for (let c = 0; c < chipCount; c++) {
        const ca = ang + (c + 1) * 2.1 + rand() * 0.8;
        const cd = (largeCover ? 0.9 : 0.35) + rand() * 0.55;
        const cx = sx + Math.cos(ca) * cd;
        const cz = sz + Math.sin(ca) * cd;
        const cy = evalHillHeight(cx, cz);
        const cs = 0.08 + rand() * 0.14;
        const chip = new THREE.Mesh(stoneGeo, mat);
        chip.scale.set(cs * 1.25, cs * 0.62, cs * 1.1);
        chip.position.set(cx, cy + cs * 0.32, cz);
        chip.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4);
        chip.receiveShadow = true;
        proceduralWorldGroup.add(chip);
      }

      if (largeCover) {
        meshObstacles.push(stone);
        colliders.push({
          minX: sx - scaleX * 0.82, maxX: sx + scaleX * 0.82, minY: groundY, maxY: groundY + scaleY * 1.35,
          minZ: sz - scaleZ * 0.82, maxZ: sz + scaleZ * 0.82, cx: sx, cz: sz,
          halfW: scaleX * 0.82, halfD: scaleZ * 0.82, rotY: 0, cos: 1, sin: 0, tag: 'boulder',
        });
        registerCoverAround(sx, sz, scaleX + 1.0, scaleZ + 1.0, sx, sz);
      }
    }
  }

  function addBrickMasonryWall({ x, z, length = 8, height = 2.6, thickness = 0.68, alongX = true, wallMat, capMat, broken = false }) {
    if (broken) {
      const segments = 5;
      const segLen = length / segments;
      const heights = [height, height * 0.82, height * 0.42, height * 0.72, height * 0.96];
      for (let i = 0; i < segments; i++) {
        const offset = (i - (segments - 1) / 2) * segLen;
        const sx = alongX ? x + offset : x;
        const sz = alongX ? z : z + offset;
        const w = alongX ? segLen - 0.02 : thickness;
        const d = alongX ? thickness : segLen - 0.02;
        addBox({ x: sx, y: 0, z: sz, w, h: heights[i], d, mat: wallMat, addCover: i === 0 || i === segments - 1, tag: 'brick_wall', checkRampClearance: true });
        // Base stone plinth on wall footer
        addBox({ x: sx, y: 0, z: sz, w: w + 0.06, h: 0.28, d: d + 0.08, mat: capMat, solid: false, walkable: false, tag: 'wall_plinth', checkRampClearance: true });
        if (i === 0 || i === segments - 1) {
          addBox({ x: sx, y: heights[i], z: sz, w: w + 0.14, h: 0.16, d: d + 0.14, mat: capMat, walkable: false, tag: 'wall_cap', checkRampClearance: true });
        }
      }
    } else {
      const w = alongX ? length : thickness;
      const d = alongX ? thickness : length;
      addBox({ x, y: 0, z, w, h: height, d, mat: wallMat, addCover: true, tag: 'brick_wall', checkRampClearance: true });
      // Stone plinth footer + mid-height stringcourse trim + beveled top coping
      addBox({ x, y: 0, z, w: w + 0.04, h: 0.32, d: d + 0.08, mat: capMat, solid: false, walkable: false, tag: 'wall_plinth', checkRampClearance: true });
      if (height >= 2.2) {
        addBox({ x, y: height * 0.56, z, w: w + 0.02, h: 0.10, d: d + 0.06, mat: capMat, solid: false, walkable: false, tag: 'wall_trim', checkRampClearance: true });
      }
      addBox({ x, y: height, z, w: w + 0.16, h: 0.18, d: d + 0.16, mat: capMat, walkable: false, tag: 'wall_cap', checkRampClearance: true });
      for (const end of [-1, 1]) {
        const px = alongX ? x + end * (length / 2 + thickness * 0.5 + 0.12) : x;
        const pz = alongX ? z : z + end * (length / 2 + thickness * 0.5 + 0.12);
        addBox({ x: px, y: 0, z: pz, w: thickness + 0.24, h: height + 0.24, d: thickness + 0.24, mat: capMat, walkable: false, tag: 'wall_pilaster', checkRampClearance: true });
      }
    }
  }

  function addBarrel({ x, z, color = 0x7c4a26, trimColor = 0x1e293b }) {
    if (!sharedGeo.has('barrel_body')) {
      const pts = [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.38, 0.0),
        new THREE.Vector2(0.46, 0.35),
        new THREE.Vector2(0.47, 0.56),
        new THREE.Vector2(0.44, 0.85),
        new THREE.Vector2(0.38, 1.12),
        new THREE.Vector2(0.01, 1.12),
      ];
      sharedGeo.set('barrel_body', track(new THREE.LatheGeometry(pts, 16)));
      sharedGeo.set('barrel_band', track(new THREE.TorusGeometry(0.455, 0.025, 6, 16)));
    }
    const gy = evalHillHeight(x, z);
    const grp = new THREE.Group();
    grp.position.set(x, gy, z);
    const body = new THREE.Mesh(sharedGeo.get('barrel_body'), getStdMat(color, 0.72, 0.12));
    body.castShadow = true;
    body.receiveShadow = true;
    grp.add(body);
    const bandMat = getStdMat(trimColor, 0.45, 0.75);
    for (const by of [0.24, 0.86]) {
      const band = new THREE.Mesh(sharedGeo.get('barrel_band'), bandMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = by;
      grp.add(band);
    }
    proceduralWorldGroup.add(grp);
    meshObstacles.push(body);
    colliders.push({
      minX: x - 0.52, maxX: x + 0.52, minY: gy, maxY: gy + 1.15,
      minZ: z - 0.52, maxZ: z + 0.52, cx: x, cz: z,
      halfW: 0.52, halfD: 0.52, rotY: 0, cos: 1, sin: 0, tag: 'barrel',
    });
    walkableSurfaces.push({ minX: x - 0.45, maxX: x + 0.45, minZ: z - 0.45, maxZ: z + 0.45, topY: gy + 1.12 });
    registerCoverAround(x, z, 1.15, 1.15, x, z);
  }

  function addRoundedCar({ x, z, bodyColor = 0xb71c1c, variant = 'sedan', rotateY = 0 }) {
    const carGroup = new THREE.Group();
    carGroup.position.set(x, 0, z);
    carGroup.rotation.y = rotateY;
    proceduralWorldGroup.add(carGroup);

    const paintMat = getStdMat(bodyColor, 0.30, 0.52);
    const glassMat = getStdMat(0x132232, 0.08, 0.90);
    const tireMat = getStdMat(0x141619, 0.88, 0.05);
    const rimMat = getStdMat(0xd6dfe6, 0.24, 0.85);
    const chromeMat = getStdMat(0xe2e8f0, 0.16, 0.92);
    const bumperMat = getStdMat(0x1f242c, 0.65, 0.18);
    const plateMat = getStdMat(0xf1f5f9, 0.55, 0.08);
    const headMat = track(new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
    const tailMat = track(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    const turnMat = track(new THREE.MeshBasicMaterial({ color: 0xf59e0b }));

    const profileKey = `car_profile_${variant}`;
    if (!sharedGeo.has(profileKey)) {
      const s = new THREE.Shape();
      if (variant === 'suv') {
        s.moveTo(-2.15, 0.34);
        s.lineTo(2.15, 0.34);
        s.quadraticCurveTo(2.26, 0.56, 2.10, 0.84);
        s.lineTo(1.28, 0.96);
        s.quadraticCurveTo(0.92, 1.48, 0.56, 1.54);
        s.lineTo(-1.48, 1.54);
        s.quadraticCurveTo(-1.95, 1.50, -2.08, 0.96);
        s.quadraticCurveTo(-2.22, 0.64, -2.15, 0.34);
      } else if (variant === 'pickup') {
        s.moveTo(-2.22, 0.34);
        s.lineTo(2.20, 0.34);
        s.quadraticCurveTo(2.30, 0.56, 2.12, 0.86);
        s.lineTo(1.22, 0.96);
        s.quadraticCurveTo(0.86, 1.46, 0.52, 1.52);
        s.lineTo(-0.36, 1.52);
        s.lineTo(-0.48, 0.96);
        s.lineTo(-2.14, 0.96);
        s.quadraticCurveTo(-2.26, 0.66, -2.22, 0.34);
      } else if (variant === 'van') {
        s.moveTo(-2.35, 0.34);
        s.lineTo(2.35, 0.34);
        s.quadraticCurveTo(2.44, 0.62, 2.26, 1.15);
        s.quadraticCurveTo(2.05, 1.85, 1.55, 1.92);
        s.lineTo(-2.15, 1.92);
        s.quadraticCurveTo(-2.42, 1.80, -2.35, 0.34);
      } else {
        s.moveTo(-2.16, 0.30);
        s.lineTo(2.16, 0.30);
        s.quadraticCurveTo(2.28, 0.52, 2.12, 0.78);
        s.lineTo(1.18, 0.88);
        s.quadraticCurveTo(0.76, 1.38, 0.36, 1.42);
        s.lineTo(-0.74, 1.42);
        s.quadraticCurveTo(-1.26, 1.32, -1.62, 0.90);
        s.lineTo(-2.10, 0.82);
        s.quadraticCurveTo(-2.24, 0.56, -2.16, 0.30);
      }
      const g = track(new THREE.ExtrudeGeometry(s, {
        depth: 1.78,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: 0.06,
        bevelThickness: 0.06,
        curveSegments: 8,
      }));
      g.translate(0, 0, -0.89);
      g.rotateY(-Math.PI / 2);
      g.computeVertexNormals();
      sharedGeo.set(profileKey, g);
    }

    const body = new THREE.Mesh(sharedGeo.get(profileKey), paintMat);
    body.castShadow = true;
    body.receiveShadow = true;
    carGroup.add(body);
    meshObstacles.push(body);

    // Front Windshield + Rear Window sloped accurately per vehicle body variant
    const roofY = variant === 'van' ? 1.88 : variant === 'sedan' ? 1.38 : 1.48;
    const frontWinZ = variant === 'van' ? 1.94 : variant === 'pickup' ? 0.96 : variant === 'suv' ? 1.02 : 0.86;
    const frontWinTilt = variant === 'van' ? -0.46 : -0.78;
    const frontWin = new THREE.Mesh(getBoxGeo(1.52, 0.52, 0.06), glassMat);
    frontWin.position.set(0, roofY - 0.22, frontWinZ);
    frontWin.rotation.x = frontWinTilt;
    carGroup.add(frontWin);

    if (variant !== 'pickup') {
      const rearWinZ = variant === 'van' ? -2.26 : variant === 'suv' ? -1.86 : -1.24;
      const rearWinTilt = variant === 'van' ? 0.14 : variant === 'suv' ? 0.38 : 0.92;
      const rearWin = new THREE.Mesh(getBoxGeo(1.50, variant === 'sedan' ? 0.58 : 0.48, 0.06), glassMat);
      rearWin.position.set(0, roofY - 0.22, rearWinZ);
      rearWin.rotation.x = rearWinTilt;
      carGroup.add(rearWin);
    } else {
      // Pickup rear cab window
      const cabRearWin = new THREE.Mesh(getBoxGeo(1.48, 0.42, 0.06), glassMat);
      cabRearWin.position.set(0, roofY - 0.24, -0.44);
      carGroup.add(cabRearWin);
    }

    // Side Cabin Door Windows + Black A/B/C Door Pillars + Door Frame Seams + Handles + Mirrors
    const winTopY = roofY - 0.24;
    const winSpanZ = variant === 'van' ? 2.85 : variant === 'suv' ? 2.25 : variant === 'pickup' ? 1.08 : 1.72;
    const winCenterZ = variant === 'van' ? -0.05 : variant === 'suv' ? -0.35 : variant === 'pickup' ? 0.24 : -0.18;
    for (const sx of [-1, 1]) {
      const sideGlass = new THREE.Mesh(getBoxGeo(0.05, 0.36, winSpanZ), glassMat);
      sideGlass.position.set(sx * 0.925, winTopY, winCenterZ);
      carGroup.add(sideGlass);

      // B-pillar separating front & rear side windows
      if (variant !== 'pickup') {
        const bPillar = new THREE.Mesh(getBoxGeo(0.065, 0.40, 0.10), bumperMat);
        bPillar.position.set(sx * 0.928, winTopY, winCenterZ + 0.06);
        carGroup.add(bPillar);
      }
      if (variant === 'suv' || variant === 'van') {
        const cPillar = new THREE.Mesh(getBoxGeo(0.065, 0.40, 0.10), bumperMat);
        cPillar.position.set(sx * 0.928, winTopY, winCenterZ - winSpanZ * 0.36);
        carGroup.add(cPillar);
      }

      // Door seam lines & side protective molding strip
      const molding = new THREE.Mesh(getBoxGeo(0.04, 0.06, 2.35), bumperMat);
      molding.position.set(sx * 0.945, 0.56, 0.02);
      carGroup.add(molding);

      const seamXs = variant === 'pickup' ? [0.68, -0.36] : [0.76, -0.04, -0.92];
      for (const sz of seamXs) {
        const seam = new THREE.Mesh(getBoxGeo(0.025, 0.52, 0.025), bumperMat);
        seam.position.set(sx * 0.952, 0.66, sz);
        carGroup.add(seam);
      }

      // Exterior door handles (front + rear)
      const handleZs = variant === 'pickup' ? [0.02] : [0.12, -0.72];
      for (const hz of handleZs) {
        const handle = new THREE.Mesh(getBoxGeo(0.05, 0.055, 0.17), chromeMat);
        handle.position.set(sx * 0.96, 0.78, hz);
        carGroup.add(handle);
      }

      // Wing Side-View Mirror
      const mirrorArm = new THREE.Mesh(getBoxGeo(0.14, 0.05, 0.06), bumperMat);
      mirrorArm.position.set(sx * 1.00, 0.98, variant === 'van' ? 1.45 : 0.72);
      carGroup.add(mirrorArm);
      const mirrorHousing = new THREE.Mesh(getBoxGeo(0.14, 0.11, 0.12), paintMat);
      mirrorHousing.position.set(sx * 1.08, 1.01, variant === 'van' ? 1.43 : 0.70);
      carGroup.add(mirrorHousing);
    }

    // Front Radiator Grille + Chrome Trim + License Plates + Bumpers
    const grilleZ = variant === 'van' ? 2.35 : variant === 'pickup' ? 2.22 : 2.18;
    const grille = new THREE.Mesh(getBoxGeo(0.86, 0.22, 0.07), bumperMat);
    grille.position.set(0, 0.62, grilleZ);
    carGroup.add(grille);
    for (const gy of [0.56, 0.62, 0.68]) {
      const slat = new THREE.Mesh(getBoxGeo(0.80, 0.022, 0.085), chromeMat);
      slat.position.set(0, gy, grilleZ + 0.005);
      carGroup.add(slat);
    }

    const bGeo = getBoxGeo(1.94, 0.22, 0.28);
    const fb = new THREE.Mesh(bGeo, bumperMat);
    fb.position.set(0, 0.36, 2.22);
    carGroup.add(fb);
    const rb = new THREE.Mesh(bGeo, bumperMat);
    rb.position.set(0, 0.36, -2.20);
    carGroup.add(rb);

    // Front & Rear License Plates
    const fPlate = new THREE.Mesh(getBoxGeo(0.42, 0.12, 0.03), plateMat);
    fPlate.position.set(0, 0.38, 2.36);
    carGroup.add(fPlate);
    const rPlate = new THREE.Mesh(getBoxGeo(0.42, 0.12, 0.03), plateMat);
    rPlate.position.set(0, 0.44, -2.33);
    carGroup.add(rPlate);

    // Headlights + Amber Turn Indicators + Red Taillights
    const lGeo = getBoxGeo(0.32, 0.13, 0.08);
    const indGeo = getBoxGeo(0.11, 0.11, 0.085);
    for (const lx of [-0.66, 0.66]) {
      const hl = new THREE.Mesh(lGeo, headMat);
      hl.position.set(lx, 0.66, 2.21);
      carGroup.add(hl);
      const tl = new THREE.Mesh(lGeo, tailMat);
      tl.position.set(lx, 0.68, -2.18);
      carGroup.add(tl);
      const sigF = new THREE.Mesh(indGeo, turnMat);
      sigF.position.set(lx * 1.24, 0.66, 2.18);
      carGroup.add(sigF);
      const sigR = new THREE.Mesh(indGeo, turnMat);
      sigR.position.set(lx * 1.24, 0.68, -2.16);
      carGroup.add(sigR);
    }

    if (!sharedGeo.has('car_tire')) {
      const tg = track(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 18));
      tg.rotateZ(Math.PI / 2);
      sharedGeo.set('car_tire', tg);
      const rg = track(new THREE.CylinderGeometry(0.22, 0.22, 0.27, 12));
      rg.rotateZ(Math.PI / 2);
      sharedGeo.set('car_rim', rg);
      const hubG = track(new THREE.CylinderGeometry(0.07, 0.07, 0.29, 8));
      hubG.rotateZ(Math.PI / 2);
      sharedGeo.set('car_hub', hubG);
      const archG = track(new THREE.TorusGeometry(0.43, 0.055, 8, 14, Math.PI));
      archG.rotateY(Math.PI / 2);
      sharedGeo.set('car_arch', archG);
    }
    const tireGeo = sharedGeo.get('car_tire');
    const rimGeo = sharedGeo.get('car_rim');
    const hubGeo = sharedGeo.get('car_hub');
    const archGeo = sharedGeo.get('car_arch');
    for (const wx of [-0.93, 0.93]) {
      for (const wz of [-1.36, 1.36]) {
        const tire = new THREE.Mesh(tireGeo, tireMat);
        tire.position.set(wx, 0.36, wz);
        carGroup.add(tire);
        const rim = new THREE.Mesh(rimGeo, rimMat);
        rim.position.set(wx, 0.36, wz);
        carGroup.add(rim);
        const hub = new THREE.Mesh(hubGeo, bumperMat);
        hub.position.set(wx, 0.36, wz);
        carGroup.add(hub);
        const arch = new THREE.Mesh(archGeo, bumperMat);
        arch.position.set(wx > 0 ? 0.94 : -0.94, 0.37, wz);
        carGroup.add(arch);
      }
    }

    const cos = Math.cos(-rotateY);
    const sin = Math.sin(-rotateY);
    const absCos = Math.abs(Math.cos(rotateY));
    const absSin = Math.abs(Math.sin(rotateY));
    const halfW = 1.04;
    const halfD = variant === 'van' ? 2.44 : 2.26;
    const aabbW = halfW * absCos + halfD * absSin;
    const aabbD = halfW * absSin + halfD * absCos;

    colliders.push({
      minX: x - aabbW, maxX: x + aabbW, minY: 0, maxY: variant === 'van' ? 1.92 : 1.54,
      minZ: z - aabbD, maxZ: z + aabbD, cx: x, cz: z,
      halfW, halfD, rotY: rotateY, cos, sin, tag: 'car',
    });
    walkableSurfaces.push({
      minX: x - aabbW, maxX: x + aabbW, minZ: z - aabbD, maxZ: z + aabbD,
      cx: x, cz: z, halfW, halfD, cos, sin, rotY: rotateY,
      topY: variant === 'van' ? 1.92 : (variant === 'sedan' ? 1.44 : 1.54),
    });
    registerCoverAround(x, z, aabbW + 1.15, aabbD + 1.15, x, z);
  }

  function addDumpster({ x, z, rotateY = 0, color = 0x1e4620 }) {
    const dGroup = new THREE.Group();
    dGroup.position.set(x, 0, z);
    dGroup.rotation.y = rotateY;
    proceduralWorldGroup.add(dGroup);

    const bodyMat = getStdMat(color, 0.62, 0.32);
    const lidMat = getStdMat(0x18181b, 0.72, 0.14);
    const bagMat = getStdMat(0x0f172a, 0.42, 0.08);

    if (!sharedGeo.has('dumpster_tub')) {
      const s = new THREE.Shape();
      s.moveTo(-0.62, 0.14);
      s.lineTo(0.62, 0.14);
      s.lineTo(0.72, 1.12);
      s.lineTo(-0.72, 1.12);
      s.closePath();
      const g = track(new THREE.ExtrudeGeometry(s, {
        depth: 1.90,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.04,
        bevelThickness: 0.04,
      }));
      g.translate(0, 0, -0.95);
      g.computeVertexNormals();
      sharedGeo.set('dumpster_tub', g);
      sharedGeo.set('dumpster_lid', track(new THREE.CylinderGeometry(0.72, 0.72, 0.94, 12, 1, false, 0, Math.PI)));
      sharedGeo.set('dumpster_wheel', track(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10)));
      sharedGeo.set('trash_bag', track(new THREE.DodecahedronGeometry(0.28, 1)));
    }

    const tub = new THREE.Mesh(sharedGeo.get('dumpster_tub'), bodyMat);
    tub.castShadow = true;
    tub.receiveShadow = true;
    dGroup.add(tub);
    meshObstacles.push(tub);

    for (const lz of [-0.49, 0.49]) {
      const lid = new THREE.Mesh(sharedGeo.get('dumpster_lid'), lidMat);
      lid.rotation.x = Math.PI / 2;
      lid.rotation.z = Math.PI / 2;
      lid.scale.set(0.32, 1, 1);
      lid.position.set(0, 1.14, lz);
      dGroup.add(lid);
    }

    const wGeo = sharedGeo.get('dumpster_wheel');
    for (const wx of [-0.52, 0.52]) {
      for (const wz of [-0.82, 0.82]) {
        const wheel = new THREE.Mesh(wGeo, lidMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.11, wz);
        dGroup.add(wheel);
      }
    }

    const bag = new THREE.Mesh(sharedGeo.get('trash_bag'), bagMat);
    bag.scale.set(1.1, 0.82, 0.95);
    bag.position.set(0.92, 0.22, 0.35);
    dGroup.add(bag);

    const cos = Math.cos(-rotateY);
    const sin = Math.sin(-rotateY);
    const absCos = Math.abs(Math.cos(rotateY));
    const absSin = Math.abs(Math.sin(rotateY));
    const halfW = 0.78;
    const halfD = 1.02;
    const aabbW = halfW * absCos + halfD * absSin;
    const aabbD = halfW * absSin + halfD * absCos;

    colliders.push({
      minX: x - aabbW, maxX: x + aabbW, minY: 0, maxY: 1.32,
      minZ: z - aabbD, maxZ: z + aabbD, cx: x, cz: z,
      halfW, halfD, rotY: rotateY, cos, sin, tag: 'dumpster',
    });
    walkableSurfaces.push({
      minX: x - aabbW, maxX: x + aabbW, minZ: z - aabbD, maxZ: z + aabbD,
      cx: x, cz: z, halfW, halfD, cos, sin, rotY: rotateY, topY: 1.28,
    });
    registerCoverAround(x, z, aabbW + 1.0, aabbD + 1.0, x, z);
  }

  function addMapDog({ x, z, rotateY = 0, coatColor = 0xb45309, collarColor = 0xdc2626 }) {
    const dog = new THREE.Group();
    const gy = evalHillHeight(x, z);
    dog.position.set(x, gy, z);
    dog.rotation.y = rotateY;
    proceduralWorldGroup.add(dog);

    const furMat = getStdMat(coatColor, 0.82, 0.04);
    const darkFurMat = getStdMat(0x1c1917, 0.78, 0.05);
    const collarMat = getStdMat(collarColor, 0.55, 0.15);

    if (!sharedGeo.has('dog_torso')) {
      const torsoGeo = track(new THREE.CapsuleGeometry(0.16, 0.42, 8, 12));
      torsoGeo.rotateX(Math.PI / 2);
      sharedGeo.set('dog_torso', torsoGeo);
      sharedGeo.set('dog_head', track(new THREE.SphereGeometry(0.135, 12, 10)));
      const snoutGeo = track(new THREE.CapsuleGeometry(0.062, 0.10, 6, 10));
      snoutGeo.rotateX(Math.PI / 2);
      sharedGeo.set('dog_snout', snoutGeo);
      sharedGeo.set('dog_ear', track(new THREE.CapsuleGeometry(0.036, 0.09, 5, 8)));
      sharedGeo.set('dog_leg', track(new THREE.CapsuleGeometry(0.042, 0.22, 6, 8)));
      sharedGeo.set('dog_tail', track(new THREE.CapsuleGeometry(0.024, 0.22, 6, 8)));
      sharedGeo.set('dog_collar', track(new THREE.TorusGeometry(0.115, 0.022, 8, 14)));
    }

    const body = new THREE.Mesh(sharedGeo.get('dog_torso'), furMat);
    body.scale.set(0.95, 1.06, 1.0);
    body.position.set(0, 0.38, 0);
    body.castShadow = true;
    dog.add(body);

    const neck = new THREE.Mesh(sharedGeo.get('dog_collar'), collarMat);
    neck.rotation.x = Math.PI / 2 - 0.55;
    neck.position.set(0, 0.49, 0.23);
    dog.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.56, 0.30);
    dog.add(headGroup);

    const skull = new THREE.Mesh(sharedGeo.get('dog_head'), furMat);
    skull.scale.set(0.95, 0.92, 1.05);
    skull.castShadow = true;
    headGroup.add(skull);

    const snout = new THREE.Mesh(sharedGeo.get('dog_snout'), furMat);
    snout.position.set(0, -0.025, 0.13);
    headGroup.add(snout);

    const nose = new THREE.Mesh(sharedGeo.get('dog_ear'), darkFurMat);
    nose.scale.set(0.65, 0.28, 0.65);
    nose.position.set(0, -0.01, 0.21);
    headGroup.add(nose);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(sharedGeo.get('dog_ear'), darkFurMat);
      ear.position.set(side * 0.105, 0.08, -0.02);
      ear.rotation.z = side * 0.38;
      ear.rotation.x = 0.22;
      headGroup.add(ear);

      const eye = new THREE.Mesh(sharedGeo.get('dog_ear'), darkFurMat);
      eye.scale.set(0.45, 0.25, 0.45);
      eye.position.set(side * 0.068, 0.045, 0.11);
      headGroup.add(eye);
    }

    for (const lx of [-0.095, 0.095]) {
      for (const lz of [-0.20, 0.19]) {
        const leg = new THREE.Mesh(sharedGeo.get('dog_leg'), furMat);
        leg.position.set(lx, 0.17, lz);
        leg.castShadow = true;
        dog.add(leg);
      }
    }

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.44, -0.26);
    const tail = new THREE.Mesh(sharedGeo.get('dog_tail'), furMat);
    tail.position.set(0, 0.09, -0.08);
    tail.rotation.x = -0.68;
    tailPivot.add(tail);
    dog.add(tailPivot);

    animatedDogs.push({ tailPivot, headGroup, phase: x * 0.37 + z * 0.19 });
  }

  function addDetailedTree({ x, z, style = 'oak', scale = 1.0 }) {
    const gy = evalHillHeight(x, z);
    const tGroup = new THREE.Group();
    tGroup.position.set(x, gy, z);
    tGroup.scale.setScalar(scale);
    proceduralWorldGroup.add(tGroup);

    const trunkColor = style === 'sakura' ? 0x4a2c20 : (style === 'palm' ? 0x7c5836 : 0x543822);
    const trunkMat = getStdMat(trunkColor, 0.92, 0.02);

    if (style === 'palm') {
      const palmCurveKey = 'tree_palm_trunk';
      if (!sharedGeo.has(palmCurveKey)) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0.24, 1.8, 0.12),
          new THREE.Vector3(0.45, 3.8, -0.08),
          new THREE.Vector3(0.32, 5.4, -0.22),
        ]);
        sharedGeo.set(palmCurveKey, track(new THREE.TubeGeometry(curve, 12, 0.24, 8, false)));
        sharedGeo.set('palm_frond', track(new THREE.SphereGeometry(1.0, 8, 6)));
      }
      const trunk = new THREE.Mesh(sharedGeo.get(palmCurveKey), trunkMat);
      trunk.castShadow = true;
      tGroup.add(trunk);
      meshObstacles.push(trunk);

      const frondMat = getStdMat(0x4d7c0f, 0.78, 0.04);
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2;
        const frond = new THREE.Mesh(sharedGeo.get('palm_frond'), frondMat);
        frond.scale.set(0.36, 0.10, 1.95);
        frond.position.set(0.32 + Math.sin(ang) * 1.35, 5.35, -0.22 + Math.cos(ang) * 1.35);
        frond.rotation.y = ang;
        frond.rotation.x = 0.28;
        frond.castShadow = true;
        tGroup.add(frond);
      }
    } else if (style === 'pine' || style === 'arctic_pine') {
      const leafCol = style === 'arctic_pine' ? 0x1e463b : 0x1e4d2b;
      const leafMat = getStdMat(leafCol, 0.86, 0.02);
      const snowMat = style === 'arctic_pine' ? getStdMat(0xe2edf5, 0.72, 0.04) : null;
      if (!sharedGeo.has('pine_trunk')) {
        sharedGeo.set('pine_trunk', track(new THREE.CylinderGeometry(0.22, 0.38, 3.2, 10)));
        sharedGeo.set('pine_tier', track(new THREE.IcosahedronGeometry(1.0, 1)));
      }
      const trunk = new THREE.Mesh(sharedGeo.get('pine_trunk'), trunkMat);
      trunk.position.y = 1.6;
      trunk.castShadow = true;
      tGroup.add(trunk);
      meshObstacles.push(trunk);

      for (let tier = 0; tier < 3; tier++) {
        const r = 1.95 - tier * 0.42;
        const y = 3.1 + tier * 1.25;
        const foliage = new THREE.Mesh(sharedGeo.get('pine_tier'), leafMat);
        foliage.scale.set(r, 0.85, r);
        foliage.position.y = y;
        foliage.castShadow = true;
        tGroup.add(foliage);
        if (snowMat) {
          const cap = new THREE.Mesh(sharedGeo.get('pine_tier'), snowMat);
          cap.scale.set(r * 0.86, 0.36, r * 0.86);
          cap.position.y = y + 0.42;
          tGroup.add(cap);
        }
      }
    } else if (style === 'cypress') {
      const leafMat = getStdMat(0x285430, 0.85, 0.02);
      if (!sharedGeo.has('cypress_body')) {
        sharedGeo.set('cypress_trunk', track(new THREE.CylinderGeometry(0.18, 0.28, 1.8, 10)));
        sharedGeo.set('cypress_body', track(new THREE.CapsuleGeometry(0.78, 3.6, 8, 12)));
      }
      const trunk = new THREE.Mesh(sharedGeo.get('cypress_trunk'), trunkMat);
      trunk.position.y = 0.9;
      tGroup.add(trunk);
      const body = new THREE.Mesh(sharedGeo.get('cypress_body'), leafMat);
      body.position.y = 3.6;
      body.castShadow = true;
      tGroup.add(body);
      meshObstacles.push(body);
    } else {
      if (!sharedGeo.has('organic_trunk')) {
        const mainCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-0.08, 1.5, 0.06),
          new THREE.Vector3(0.08, 3.2, -0.05),
        ]);
        sharedGeo.set('organic_trunk', track(new THREE.TubeGeometry(mainCurve, 10, 0.32, 8, false)));
        sharedGeo.set('leaf_blob', track(new THREE.IcosahedronGeometry(1.0, 1)));
      }
      const trunk = new THREE.Mesh(sharedGeo.get('organic_trunk'), trunkMat);
      trunk.castShadow = true;
      tGroup.add(trunk);
      meshObstacles.push(trunk);

      const cMain = style === 'sakura' ? 0xf472b6 : (style === 'olive' ? 0x5c7544 : 0x2f6b34);
      const cAlt = style === 'sakura' ? 0xfbcfe8 : (style === 'olive' ? 0x728c55 : 0x3f8242);
      const m1 = getStdMat(cMain, 0.82, 0.02);
      const m2 = getStdMat(cAlt, 0.80, 0.02);

      const blobs = [
        [0, 4.3, 0, 1.75, 1.15, 1.75, m1],
        [1.15, 3.9, 0.55, 1.25, 0.92, 1.25, m2],
        [-1.12, 3.85, -0.45, 1.30, 0.95, 1.25, m1],
        [0.45, 4.15, -1.10, 1.20, 0.88, 1.20, m2],
        [-0.35, 4.75, 0.65, 1.15, 0.82, 1.15, m2],
      ];
      for (const [bx, by, bz, sx, sy, sz, mat] of blobs) {
        const crown = new THREE.Mesh(sharedGeo.get('leaf_blob'), mat);
        crown.position.set(bx, by, bz);
        crown.scale.set(sx, sy, sz);
        crown.castShadow = true;
        tGroup.add(crown);
      }
    }

    const rCol = 0.52 * scale;
    colliders.push({
      minX: x - rCol, maxX: x + rCol, minY: gy, maxY: gy + 4.8 * scale,
      minZ: z - rCol, maxZ: z + rCol, cx: x, cz: z,
      halfW: rCol, halfD: rCol, rotY: 0, cos: 1, sin: 0, tag: 'tree_trunk',
    });
    registerCoverAround(x, z, rCol + 1.0, rCol + 1.0, x, z);
  }

  function addAmbientParticles({ color = 0xfbcfe8, size = 0.24, count = 95, fallSpeed = 1.6, windX = 0.9, windZ = 0.45 }) {
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 116;
      positions[i * 3 + 1] = 1.2 + Math.random() * 14.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 116;
      phases[i] = Math.random() * Math.PI * 2;
    }
    const geo = track(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = track(new THREE.PointsMaterial({
      color,
      size,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    }));
    const pts = new THREE.Points(geo, mat);
    proceduralWorldGroup.add(pts);
    particleSystems.push({ pts, geo, phases, count, fallSpeed, windX, windZ, time: 0 });
  }

  /**
   * Edificação explorável sem nenhum bug de parede atravessada em escada.
   * `stairMode`: 'external_back' | 'external_left' | 'external_right' | 'internal_side' | 'none'
   */
  function addComplexBuilding({
    x,
    z,
    w = 13,
    d = 11,
    wallH = 3.9,
    wallMat,
    interiorMat = null,
    roofMat,
    trimMat,
    crateMatRef = null,
    stairMode = 'external_back',
    catwalkSide = 'none',
    interiorCorridor = true,
    upperDeck = true,
    frontBalconyWidth = 0,
  }) {
    const t = 0.54;
    const doorW = 3.1;
    const doorH = 2.75;
    const sideSegW = (w - doorW) / 2;
    const intM = interiorMat || wallMat;

    // Paredes frontal & traseira com entradas amplas, batentes e rodapés arquitetônicos
    addBox({ x: x - (doorW / 2 + sideSegW / 2), y: 0, z: z + d / 2 - t / 2, w: sideSegW, h: wallH, d: t, mat: wallMat, addCover: true, tag: 'building_wall' });
    addBox({ x: x + (doorW / 2 + sideSegW / 2), y: 0, z: z + d / 2 - t / 2, w: sideSegW, h: wallH, d: t, mat: wallMat, addCover: true, tag: 'building_wall' });
    addBox({ x, y: doorH, z: z + d / 2 - t / 2, w: doorW, h: wallH - doorH, d: t, mat: trimMat, solid: false, tag: 'door_lintel' });

    addBox({ x: x - (doorW / 2 + sideSegW / 2), y: 0, z: z - d / 2 + t / 2, w: sideSegW, h: wallH, d: t, mat: wallMat, addCover: true, tag: 'building_wall' });
    addBox({ x: x + (doorW / 2 + sideSegW / 2), y: 0, z: z - d / 2 + t / 2, w: sideSegW, h: wallH, d: t, mat: wallMat, addCover: true, tag: 'building_wall' });
    addBox({ x, y: doorH, z: z - d / 2 + t / 2, w: doorW, h: wallH - doorH, d: t, mat: trimMat, solid: false, tag: 'door_lintel' });

    // Door jamb posts + baseboard plinths along front/rear walls
    for (const dz of [z + d / 2 - t / 2, z - d / 2 + t / 2]) {
      for (const jSide of [-1, 1]) {
        addBox({ x: x + jSide * (doorW / 2 + 0.05), y: 0, z: dz, w: 0.12, h: doorH, d: t + 0.08, mat: trimMat, solid: false, walkable: false, tag: 'door_jamb' });
        addBox({ x: x + jSide * (doorW / 2 + sideSegW / 2), y: 0, z: dz, w: sideSegW - 0.04, h: 0.34, d: t + 0.06, mat: trimMat, solid: false, walkable: false, tag: 'wall_plinth' });
      }
    }

    // Corner architectural pilasters (zero overlap z-fighting)
    for (const cx of [-1, 1]) {
      for (const cz of [-1, 1]) {
        addBox({
          x: x + cx * (w / 2 - t / 2),
          y: 0,
          z: z + cz * (d / 2 - t / 2),
          w: t + 0.14,
          h: wallH,
          d: t + 0.14,
          mat: trimMat,
          solid: false,
          walkable: false,
          tag: 'building_pilaster',
        });
      }
    }

    // Paredes laterais encaixadas entre as frontais/traseiras com janelas puláveis registradas
    const winW = 2.8;
    const innerSpanD = Math.max(0.8, (d - 2 * t - winW) / 2);
    for (const side of [-1, 1]) {
      const wx = x + side * (w / 2 - t / 2);
      addBox({ x: wx, y: 0, z: z - (winW / 2 + innerSpanD / 2), w: t, h: wallH, d: innerSpanD, mat: wallMat, addCover: true, tag: 'building_wall' });
      addBox({ x: wx, y: 0, z: z + (winW / 2 + innerSpanD / 2), w: t, h: wallH, d: innerSpanD, mat: wallMat, addCover: true, tag: 'building_wall' });
      addBox({ x: wx, y: 0, z: z - (winW / 2 + innerSpanD / 2), w: t + 0.06, h: 0.34, d: innerSpanD - 0.04, mat: trimMat, solid: false, walkable: false, tag: 'wall_plinth' });
      addBox({ x: wx, y: 0, z: z + (winW / 2 + innerSpanD / 2), w: t + 0.06, h: 0.34, d: innerSpanD - 0.04, mat: trimMat, solid: false, walkable: false, tag: 'wall_plinth' });
      addBox({ x: wx, y: 0, z, w: t, h: 1.15, d: winW, mat: wallMat, tag: 'window_sill' });
      addBox({ x: wx, y: 1.12, z, w: t + 0.10, h: 0.08, d: winW + 0.10, mat: trimMat, solid: false, walkable: false, tag: 'window_ledge' });
      addBox({ x: wx, y: 2.72, z, w: t, h: wallH - 2.72, d: winW, mat: trimMat, solid: false, tag: 'window_top' });
      // Twin side frame mullions leaving center 2.2m completely clear for smooth vaulting
      for (const mSide of [-1, 1]) {
        addBox({ x: wx, y: 1.20, z: z + mSide * (winW * 0.5 - 0.12), w: 0.10, h: 1.52, d: 0.10, mat: trimMat, solid: false, walkable: false, tag: 'window_mullion' });
      }
      windows.push({
        cx: wx,
        cz: z,
        axis: 'x',
        sillY: 1.15,
        topY: 2.72,
        spanW: winW - 0.28,
        halfT: t * 0.5,
      });
    }

    const roofY = wallH;
    const slabH = 0.35;
    const topTarget = roofY + slabH;
    const railH = 0.95;
    const railY = topTarget;
    const rampW = 2.6;
    const rampLen = 7.4;

    // Cria a escada interna ANTES das divisórias internas garantindo vão livre nas laterais
    let stairClearRightX = -Infinity;
    if (upperDeck && stairMode === 'internal_side') {
      const holeW = 3.05;
      const holeLen = Math.min(6.2, d - 3.6);
      const wallMargin = 0.22;
      const openingSpan = t + wallMargin + holeW;
      const holeCx = x - w / 2 + t + wallMargin + holeW * 0.5;
      stairClearRightX = x - w / 2 + openingSpan + 0.72;

      const rightSlabW = w + 0.6 - openingSpan;
      addBox({ x: x + (openingSpan - 0.3) / 2, y: roofY, z, w: rightSlabW, h: slabH, d: d + 0.6, mat: roofMat, tag: 'house_roof' });
      const remFrontD = (d + 0.6 - holeLen) / 2;
      if (remFrontD > 0.35) {
        addBox({ x: x - w / 2 - 0.3 + openingSpan * 0.5, y: roofY, z: z + holeLen / 2 + remFrontD / 2, w: openingSpan, h: slabH, d: remFrontD, mat: roofMat, tag: 'house_roof' });
        addBox({ x: x - w / 2 - 0.3 + openingSpan * 0.5, y: roofY, z: z - holeLen / 2 - remFrontD / 2, w: openingSpan, h: slabH, d: remFrontD, mat: roofMat, tag: 'house_roof' });
      }
      addRamp({ x: holeCx, z, width: holeW - 0.32, length: holeLen, yStart: 0, yEnd: topTarget, direction: '+z', mat: trimMat, railMat: trimMat, stepCount: 16 });
    } else if (upperDeck) {
      addBox({ x, y: roofY, z, w: w + 0.6, h: slabH, d: d + 0.6, mat: roofMat, tag: 'house_roof' });
    }

    // Divisórias internas seguras (nunca cruzam a escada interna!)
    if (interiorCorridor && w >= 11) {
      const divGap = 3.2;
      const wingW = (w - 2 * t - divGap) / 2;
      if (wingW > 1.0) {
        if (stairMode !== 'internal_side') {
          addBox({ x: x - divGap / 2 - wingW / 2, y: 0, z: z - 0.8, w: wingW, h: wallH, d: 0.42, mat: intM, tag: 'interior_partition', checkRampClearance: true });
        } else {
          const remLeftX0 = stairClearRightX;
          const remLeftX1 = x - divGap / 2;
          if (remLeftX1 - remLeftX0 > 0.9) {
            addBox({ x: (remLeftX0 + remLeftX1) / 2, y: 0, z: z - 0.8, w: remLeftX1 - remLeftX0, h: wallH, d: 0.42, mat: intM, tag: 'interior_partition', checkRampClearance: true });
          }
        }
        addBox({ x: x + divGap / 2 + wingW / 2, y: 0, z: z + 0.8, w: wingW, h: wallH, d: 0.42, mat: intM, tag: 'interior_partition', checkRampClearance: true });
      }
      if (crateMatRef && stairMode !== 'internal_side') {
        addBox({ x: x - w / 2 + 1.5, y: 0, z: z - d / 2 + 1.6, w: 1.2, h: 1.05, d: 1.2, mat: crateMatRef, tag: 'interior_crate', checkRampClearance: true });
      } else if (crateMatRef) {
        addBox({ x: x + w / 2 - 1.5, y: 0, z: z - d / 2 + 1.6, w: 1.2, h: 1.05, d: 1.2, mat: crateMatRef, tag: 'interior_crate', checkRampClearance: true });
      }
    }

    if (!upperDeck) return;

    // Parapeitos com abertura opcional frontal para varanda conectada (ex: Palácio A)
    if (frontBalconyWidth > 0.5) {
      const minRx = x - (w + 0.6) / 2;
      const maxRx = x + (w + 0.6) / 2;
      const gapL = x - frontBalconyWidth / 2;
      const gapR = x + frontBalconyWidth / 2;
      if (gapL - minRx > 0.4) addBox({ x: (minRx + gapL) / 2, y: railY, z: z + d / 2 + 0.1, w: gapL - minRx, h: railH, d: 0.28, mat: trimMat, walkable: false, tag: 'roof_rail' });
      if (maxRx - gapR > 0.4) addBox({ x: (gapR + maxRx) / 2, y: railY, z: z + d / 2 + 0.1, w: maxRx - gapR, h: railH, d: 0.28, mat: trimMat, walkable: false, tag: 'roof_rail' });
    } else {
      addBox({ x, y: railY, z: z + d / 2 + 0.1, w: w + 0.6, h: railH, d: 0.28, mat: trimMat, walkable: false, tag: 'roof_rail' });
      addBox({ x, y: railY + railH, z: z + d / 2 + 0.1, w: w + 0.64, h: 0.09, d: 0.34, mat: wallMat, solid: false, walkable: false, tag: 'roof_coping' });
    }

    // Rampas externas alinhadas perfeitamente rente à laje (zero colisão com parede nem degrau travado!)
    if (stairMode === 'external_back') {
      const rampCx = x - w * 0.26;
      const minRx = x - (w + 0.6) / 2;
      const maxRx = x + (w + 0.6) / 2;
      const gapL = rampCx - rampW / 2 - 0.22;
      const gapR = rampCx + rampW / 2 + 0.22;
      if (gapL - minRx > 0.4) addBox({ x: (minRx + gapL) / 2, y: railY, z: z - d / 2 - 0.1, w: gapL - minRx, h: railH, d: 0.28, mat: trimMat, walkable: false, tag: 'roof_rail' });
      if (maxRx - gapR > 0.4) addBox({ x: (gapR + maxRx) / 2, y: railY, z: z - d / 2 - 0.1, w: maxRx - gapR, h: railH, d: 0.28, mat: trimMat, walkable: false, tag: 'roof_rail' });
      addRamp({ x: rampCx, z: z - d / 2 - 0.28 - rampLen / 2, width: rampW, length: rampLen, yStart: 0, yEnd: topTarget, direction: '+z', mat: trimMat, railMat: trimMat, stepCount: 16 });
    } else {
      addBox({ x, y: railY, z: z - d / 2 - 0.1, w: w + 0.6, h: railH, d: 0.28, mat: trimMat, walkable: false, tag: 'roof_rail' });
      addBox({ x, y: railY + railH, z: z - d / 2 - 0.1, w: w + 0.64, h: 0.09, d: 0.34, mat: wallMat, solid: false, walkable: false, tag: 'roof_coping' });
    }

    const sideRailMaxD = d - 0.04;
    if (stairMode === 'external_left' || catwalkSide === 'left') {
      const openCz = catwalkSide === 'left' ? z : z - d * 0.24;
      const openW = catwalkSide === 'left' ? 3.4 : rampW + 0.44;
      const minRz = z - sideRailMaxD / 2;
      const maxRz = z + sideRailMaxD / 2;
      const gapF = openCz - openW / 2;
      const gapB = openCz + openW / 2;
      if (gapF - minRz > 0.4) addBox({ x: x - w / 2 - 0.1, y: railY, z: (minRz + gapF) / 2, w: 0.28, h: railH, d: gapF - minRz, mat: trimMat, walkable: false, tag: 'roof_rail' });
      if (maxRz - gapB > 0.4) addBox({ x: x - w / 2 - 0.1, y: railY, z: (gapB + maxRz) / 2, w: 0.28, h: railH, d: maxRz - gapB, mat: trimMat, walkable: false, tag: 'roof_rail' });
      if (stairMode === 'external_left') {
        addRamp({ x: x - w / 2 - 0.28 - rampLen / 2, z: openCz, width: rampW, length: rampLen, yStart: 0, yEnd: topTarget, direction: '+x', mat: trimMat, railMat: trimMat, stepCount: 16 });
      }
    } else {
      addBox({ x: x - w / 2 - 0.1, y: railY, z, w: 0.28, h: railH, d: sideRailMaxD, mat: trimMat, walkable: false, tag: 'roof_rail' });
    }

    if (stairMode === 'external_right' || catwalkSide === 'right') {
      const openCz = catwalkSide === 'right' ? z : z + d * 0.24;
      const openW = catwalkSide === 'right' ? 3.4 : rampW + 0.44;
      const minRz = z - sideRailMaxD / 2;
      const maxRz = z + sideRailMaxD / 2;
      const gapF = openCz - openW / 2;
      const gapB = openCz + openW / 2;
      if (gapF - minRz > 0.4) addBox({ x: x + w / 2 + 0.1, y: railY, z: (minRz + gapF) / 2, w: 0.28, h: railH, d: gapF - minRz, mat: trimMat, walkable: false, tag: 'roof_rail' });
      if (maxRz - gapB > 0.4) addBox({ x: x + w / 2 + 0.1, y: railY, z: (gapB + maxRz) / 2, w: 0.28, h: railH, d: maxRz - gapB, mat: trimMat, walkable: false, tag: 'roof_rail' });
      if (stairMode === 'external_right') {
        addRamp({ x: x + w / 2 + 0.28 + rampLen / 2, z: openCz, width: rampW, length: rampLen, yStart: 0, yEnd: topTarget, direction: '-x', mat: trimMat, railMat: trimMat, stepCount: 16 });
      }
    } else {
      addBox({ x: x + w / 2 + 0.1, y: railY, z, w: 0.28, h: railH, d: sideRailMaxD, mat: trimMat, walkable: false, tag: 'roof_rail' });
    }

    // Rooftop tactical details: HVAC unit, vent stack & mast antenna placed cleanly in safe corner
    const hvacMat = getStdMat(0x64748b, 0.46, 0.55);
    const fanMat = getStdMat(0x1e293b, 0.35, 0.75);
    const roofPropX = x + w * 0.28;
    const roofPropZ = z + d * 0.28;
    addBox({ x: roofPropX, y: topTarget, z: roofPropZ, w: 1.55, h: 0.88, d: 1.15, mat: hvacMat, tag: 'roof_hvac' });
    const fanRim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.40, 0.40, 0.08, 14)), fanMat);
    fanRim.position.set(roofPropX - 0.28, topTarget + 0.92, roofPropZ);
    proceduralWorldGroup.add(fanRim);
    const ventPipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.18, 0.72, 10)), fanMat);
    ventPipe.position.set(roofPropX + 0.55, topTarget + 0.36, roofPropZ - 0.32);
    ventPipe.castShadow = true;
    proceduralWorldGroup.add(ventPipe);
    const antennaPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.055, 2.1, 8)), fanMat);
    antennaPole.position.set(x + w / 2 - 0.55, topTarget + 1.05, z + d / 2 - 0.55);
    proceduralWorldGroup.add(antennaPole);
  }

  /**
   * Galpão industrial fechado e explorável: paredes sólidas, portas de correr, janelas puláveis,
   * telhado metálico com treliças e interior rico com estantes, pallets, caixas, barris e bancada.
   */
  function addEnclosedWarehouse({
    x,
    z,
    w = 13.5,
    d = 10.5,
    wallH = 4.6,
    wallMat,
    roofMat,
    trimMat,
    crateMatRef,
    metalMatRef = null,
    accentColor = 0xf59e0b,
    barrelColor = 0xb91c1c,
  }) {
    const t = 0.56;
    const doorW = 3.5;
    const doorH = 3.05;
    const sideSegW = (w - doorW) / 2;
    const steelM = metalMatRef || getStdMat(0x334155, 0.42, 0.65);
    const rackM = getStdMat(0x475569, 0.48, 0.62);
    const palletM = getStdMat(0x9a6b3c, 0.84, 0.04);
    const hazardM = getStdMat(accentColor, 0.42, 0.35);
    const floorM = getStdMat(0x3b4048, 0.90, 0.08);
    const slabH = 0.08;

    // Piso industrial de concreto levemente elevado
    addBox({ x, y: 0, z, w: w + 0.4, h: slabH, d: d + 0.4, mat: floorM, tag: 'warehouse_floor' });

    // Paredes frontal e traseira fechadas com vãos largos e portas de correr abertas nas laterais
    for (const dir of [-1, 1]) {
      const wz = z + dir * (d / 2 - t / 2);
      addBox({ x: x - (doorW / 2 + sideSegW / 2), y: 0, z: wz, w: sideSegW, h: wallH, d: t, mat: wallMat, addCover: true, tag: 'warehouse_wall' });
      addBox({ x: x + (doorW / 2 + sideSegW / 2), y: 0, z: wz, w: sideSegW, h: wallH, d: t, mat: wallMat, addCover: true, tag: 'warehouse_wall' });
      addBox({ x, y: doorH, z: wz, w: doorW + 0.2, h: wallH - doorH, d: t, mat: steelM, solid: false, walkable: false, tag: 'warehouse_lintel' });
      // Trilho superior & porta de correr recuada visual
      addBox({ x, y: doorH + 0.05, z: wz + dir * 0.32, w: doorW + 3.8, h: 0.12, d: 0.12, mat: steelM, solid: false, walkable: false, tag: 'door_track' });
      addBox({ x: x - doorW * 0.5 - 1.35, y: slabH, z: wz + dir * 0.33, w: 2.3, h: doorH - 0.1, d: 0.10, mat: rackM, solid: false, walkable: false, tag: 'sliding_door' });
      // Balizas de segurança amarelas na entrada
      for (const bSide of [-1, 1]) {
        const bx = x + bSide * (doorW * 0.5 + 0.25);
        addBox({ x: bx, y: slabH, z: wz + dir * 0.48, w: 0.22, h: 1.05, d: 0.22, mat: hazardM, solid: true, walkable: false, tag: 'safety_bollard' });
      }
    }

    // Pilares de aço nos 4 cantos
    for (const cx of [-1, 1]) {
      for (const cz of [-1, 1]) {
        addBox({
          x: x + cx * (w / 2 - t / 2), y: 0, z: z + cz * (d / 2 - t / 2),
          w: t + 0.16, h: wallH, d: t + 0.16, mat: steelM, solid: false, walkable: false, tag: 'warehouse_column',
        });
      }
    }

    // Paredes laterais fechadas com 1 janela industrial pulável de cada lado
    const winW = 2.8;
    const innerSpanD = Math.max(0.8, (d - 2 * t - winW) / 2);
    for (const side of [-1, 1]) {
      const wx = x + side * (w / 2 - t / 2);
      addBox({ x: wx, y: 0, z: z - (winW / 2 + innerSpanD / 2), w: t, h: wallH, d: innerSpanD, mat: wallMat, addCover: true, tag: 'warehouse_wall' });
      addBox({ x: wx, y: 0, z: z + (winW / 2 + innerSpanD / 2), w: t, h: wallH, d: innerSpanD, mat: wallMat, addCover: true, tag: 'warehouse_wall' });
      addBox({ x: wx, y: 0, z, w: t, h: 1.15, d: winW, mat: wallMat, tag: 'window_sill' });
      addBox({ x: wx, y: 1.12, z, w: t + 0.10, h: 0.08, d: winW + 0.10, mat: hazardM, solid: false, walkable: false, tag: 'window_ledge' });
      addBox({ x: wx, y: 2.75, z, w: t, h: wallH - 2.75, d: winW, mat: steelM, solid: false, tag: 'window_top' });
      for (const mSide of [-1, 1]) {
        addBox({ x: wx, y: 1.20, z: z + mSide * (winW * 0.5 - 0.12), w: 0.10, h: 1.55, d: 0.10, mat: steelM, solid: false, walkable: false, tag: 'window_mullion' });
      }
      windows.push({
        cx: wx,
        cz: z,
        axis: 'x',
        sillY: 1.15,
        topY: 2.75,
        spanW: winW - 0.28,
        halfT: t * 0.5,
      });
    }

    // Telhado industrial fechado + vigas internas + luminária pendente (iluminação clara interna)
    addBox({ x, y: wallH, z, w: w + 0.8, h: 0.36, d: d + 0.8, mat: roofMat, tag: 'warehouse_roof' });
    addBox({ x, y: wallH + 0.36, z, w: w * 0.55, h: 0.42, d: d * 0.72, mat: steelM, walkable: false, tag: 'warehouse_ridge' });
    for (const tz of [-d * 0.24, d * 0.24]) {
      addBox({ x, y: wallH - 0.38, z: z + tz, w: w - t * 2, h: 0.28, d: 0.24, mat: steelM, solid: false, walkable: false, tag: 'warehouse_truss' });
    }
    const lampMat = track(new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
    const lampFixture = new THREE.Mesh(getBoxGeo(1.4, 0.12, 0.45), lampMat);
    lampFixture.position.set(x, wallH - 0.25, z);
    proceduralWorldGroup.add(lampFixture);

    // OBJETOS VARIADOS NO INTERIOR (corredor central >= 3.2m sempre livre!)
    // 1. Estante metálica pesada de 2 andares com caixas armazenadas (canto noroeste interno)
    const rackX = x - w / 2 + t + 0.78;
    const rackZ = z - d * 0.24;
    addBox({ x: rackX, y: slabH, z: rackZ, w: 0.92, h: 2.15, d: 2.4, mat: rackM, addCover: true, tag: 'warehouse_rack' });
    for (const sy of [slabH + 0.08, slabH + 1.05, slabH + 2.15]) {
      addBox({ x: rackX, y: sy, z: rackZ, w: 0.96, h: 0.08, d: 2.46, mat: steelM, solid: false, walkable: false, tag: 'rack_shelf' });
    }
    if (crateMatRef) {
      addBox({ x: rackX, y: slabH + 0.16, z: rackZ - 0.55, w: 0.74, h: 0.74, d: 0.82, mat: crateMatRef, solid: false, walkable: false, tag: 'rack_box' });
      addBox({ x: rackX, y: slabH + 1.13, z: rackZ + 0.48, w: 0.72, h: 0.78, d: 0.88, mat: crateMatRef, solid: false, walkable: false, tag: 'rack_box' });
    }

    // 2. Pallet de madeira + caixas empilhadas para cobertura tática interna (canto sudeste interno)
    const palX = x + w / 2 - t - 1.15;
    const palZ = z + d * 0.22;
    addBox({ x: palX, y: slabH, z: palZ, w: 1.75, h: 0.16, d: 1.75, mat: palletM, tag: 'cargo_pallet' });
    if (crateMatRef) {
      addBox({ x: palX - 0.36, y: slabH + 0.16, z: palZ - 0.32, w: 0.88, h: 0.92, d: 0.88, mat: crateMatRef, addCover: true, tag: 'warehouse_crate' });
      addBox({ x: palX + 0.40, y: slabH + 0.16, z: palZ + 0.32, w: 0.82, h: 1.38, d: 0.82, mat: crateMatRef, addCover: true, tag: 'warehouse_crate' });
      addBox({ x: palX - 0.32, y: slabH + 1.08, z: palZ - 0.28, w: 0.72, h: 0.68, d: 0.72, mat: crateMatRef, tag: 'warehouse_crate' });
    }

    // 3. Bancada de ferramentas + quadro elétrico (canto nordeste interno)
    const benchX = x + w / 2 - t - 0.75;
    const benchZ = z - d * 0.24;
    addBox({ x: benchX, y: slabH, z: benchZ, w: 0.92, h: 0.92, d: 2.1, mat: rackM, addCover: true, tag: 'workbench' });
    addBox({ x: benchX, y: slabH + 0.92, z: benchZ - 0.45, w: 0.54, h: 0.38, d: 0.85, mat: hazardM, solid: false, walkable: false, tag: 'toolbox' });
    addBox({ x: x + w / 2 - t - 0.12, y: slabH + 1.1, z, w: 0.18, h: 1.05, d: 0.76, mat: hazardM, solid: false, walkable: false, tag: 'electrical_panel' });

    // 4. Tambores industriais de óleo (canto sudoeste interno)
    addBarrel({ x: x - w / 2 + t + 0.85, z: z + d * 0.25, color: barrelColor, trimColor: 0x0f172a });
    addBarrel({ x: x - w / 2 + t + 1.85, z: z + d * 0.28, color: 0x1e293b, trimColor: accentColor });

    // 5. Pilha de caixote central-deslocada para troca de tiro tática lá dentro
    if (crateMatRef) {
      addBox({ x: x - 1.1, y: slabH, z: z - 0.2, w: 1.35, h: 1.12, d: 1.35, mat: crateMatRef, addCover: true, tag: 'warehouse_cover' });
    }
  }

  function addShootingTarget(x, z, rotY = 0) {
    const standMat = getStdMat(0x334155, 0.5, 0.6);
    const boardMat = track(new THREE.MeshStandardMaterial({ map: track(makeTargetTex()), roughness: 0.5 }));
    const tGroup = new THREE.Group();
    const gy = evalHillHeight(x, z);
    tGroup.position.set(x, gy, z);
    tGroup.rotation.y = rotY;
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.11, 1.4, 10)), standMat);
    pole.position.y = 0.7;
    tGroup.add(pole);
    const board = new THREE.Mesh(track(new THREE.CylinderGeometry(0.68, 0.68, 0.12, 22)), boardMat);
    board.rotation.x = Math.PI / 2;
    board.position.y = 1.62;
    board.castShadow = true;
    tGroup.add(board);
    proceduralWorldGroup.add(tGroup);
    meshObstacles.push(board);
    colliders.push({
      minX: x - 0.7, maxX: x + 0.7, minY: gy, maxY: gy + 2.35, minZ: z - 0.35, maxZ: z + 0.35,
      cx: x, cz: z, halfW: 0.7, halfD: 0.35, rotY: 0, cos: 1, sin: 0, tag: 'target',
    });
    targets.push({ mesh: board, group: tGroup, baseZ: z });
  }

  function addNaturalPerimeter(ridgeMat, propStyle = 'hill', accentTreeStyle = 'oak', rockMat = null) {
    const bLim = halfExtent;
    for (const b of [
      { minX: -bLim - 2, maxX: bLim + 2, minY: 0, maxY: 14, minZ: -bLim - 2, maxZ: -bLim, cx: 0, cz: -bLim - 1, halfW: bLim + 2, halfD: 1.0 },
      { minX: -bLim - 2, maxX: bLim + 2, minY: 0, maxY: 14, minZ: bLim, maxZ: bLim + 2, cx: 0, cz: bLim + 1, halfW: bLim + 2, halfD: 1.0 },
      { minX: -bLim - 2, maxX: -bLim, minY: 0, maxY: 14, minZ: -bLim - 2, maxZ: bLim + 2, cx: -bLim - 1, cz: 0, halfW: 1.0, halfD: bLim + 2 },
      { minX: bLim, maxX: bLim + 2, minY: 0, maxY: 14, minZ: -bLim - 2, maxZ: bLim + 2, cx: bLim + 1, cz: 0, halfW: 1.0, halfD: bLim + 2 },
    ]) {
      colliders.push({ ...b, rotY: 0, cos: 1, sin: 0, tag: 'perimeter_bound' });
    }

    for (let i = -52; i <= 52; i += 26) {
      addSculptedHill({ x: i, z: -67, rx: 15, rz: 8, height: 4.0 + (Math.abs(i) % 3), mat: ridgeMat, walkableHill: false });
      addSculptedHill({ x: i, z: 67, rx: 15, rz: 8, height: 3.8 + ((Math.abs(i) + 1) % 3), mat: ridgeMat, walkableHill: false });
      addSculptedHill({ x: -67, z: i, rx: 8, rz: 15, height: 3.9 + (Math.abs(i) % 2), mat: ridgeMat, walkableHill: false });
      addSculptedHill({ x: 67, z: i, rx: 8, rz: 15, height: 4.1 + ((Math.abs(i) + 1) % 2), mat: ridgeMat, walkableHill: false });
    }

    if (propStyle === 'trees') {
      for (const [tx, tz] of [[-55, -52], [55, -52], [-55, 52], [55, 52], [-58, 0], [58, 0]]) {
        addDetailedTree({ x: tx, z: tz, style: accentTreeStyle, scale: 1.12 });
      }
    } else if (propStyle === 'rocks' && rockMat) {
      for (const [rx, rz] of [[-55, -52], [55, -52], [-55, 52], [55, 52], [-57, 2], [57, -2]]) {
        addScatteredStones({ x: rx, z: rz, count: 4, radius: 4.5, mat: rockMat, largeCover: true, seed: rx * 11 + rz });
      }
    }
  }

  let atmosphere = {
    sky: 0xdcc49e,
    fog: 0xdcc49e,
    fogDensity: 0.0040,
    sunColor: 0xfff2d6,
    sunIntensity: 1.52,
    ambientColor: 0x8a7963,
    ambientIntensity: 0.86,
  };

  let groundMat, wallMat, altWallMat, roofMat, trimMat, crateMat, metalMat;
  const bombSites = {
    A: new THREE.Vector3(-36, 0, -6),
    B: new THREE.Vector3(36, 0, -6),
  };
  let waypoints = {
    t_mid: { x: 0, z: 34.0 },
    mid_center: { x: 0, z: 6.0 },
    ct_mid: { x: 0, z: -30.0 },
    a_entry: { x: -36.0, z: 36.0 },
    a_lane: { x: -36.0, z: 14.0 },
    site_a: { x: bombSites.A.x, z: bombSites.A.z },
    site_a_ct: { x: -36.0, z: -34.0 },
    b_entry: { x: 36.0, z: 36.0 },
    b_lane: { x: 36.0, z: 18.0 },
    site_b: { x: bombSites.B.x, z: bombSites.B.z },
    site_b_ct: { x: 36.0, z: -36.0 },
  };
  let customZoneName = null;

  const makeGround = (mat) => {
    const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(162, 162)), mat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    proceduralWorldGroup.add(ground);
    meshObstacles.push(ground);

    // Lightweight GPU-instanced surface pebbles & small ground rocks across playable floor
    const pebbleGeo = sharedGeo.get('stone_unit') || track(new THREE.IcosahedronGeometry(1, 0));
    if (!sharedGeo.has('stone_unit')) sharedGeo.set('stone_unit', pebbleGeo);
    const pebbleColor = mapId === 'dust_mirage' || mapId === 'coastal_port' ? 0x9b825b : 0x575b61;
    const pebbleMat = getStdMat(pebbleColor, 0.92, 0.04);
    const pebbleCount = 210;
    const pebbles = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbleCount);
    const dummy = new THREE.Object3D();
    const pr = seededRand(mapId.length * 131 + 409);
    let placed = 0;
    for (let i = 0; i < pebbleCount * 2 && placed < pebbleCount; i++) {
      const px = (pr() - 0.5) * 108;
      const pz = (pr() - 0.5) * 108;
      if (mapId === 'coastal_port' && px > 39 && Math.abs(pz) < 27) continue;
      const py = evalHillHeight(px, pz);
      const sx = 0.09 + pr() * 0.18;
      const sy = 0.04 + pr() * 0.07;
      const sz = 0.08 + pr() * 0.16;
      dummy.position.set(px, py + sy * 0.35, pz);
      dummy.rotation.set(pr() * 0.5, pr() * Math.PI * 2, pr() * 0.5);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      pebbles.setMatrixAt(placed++, dummy.matrix);
    }
    pebbles.count = placed;
    pebbles.instanceMatrix.needsUpdate = true;
    pebbles.receiveShadow = true;
    proceduralWorldGroup.add(pebbles);
  };

  // =========================================================================
  // 1. SANDSTONE — CS:GO Mirage / Dust2 Kasbah (Palácio A, Arcos Mid, Mercado B)
  // =========================================================================
  if (mapId === 'dust_mirage') {
    buildProceduralSandstoneFallback = () => {
      if (isProceduralFallbackBuilt) return;
      isProceduralFallbackBuilt = true;
      proceduralWorldGroup.visible = true;
      if (proceduralWorldGroup.parent !== group) {
        group.add(proceduralWorldGroup);
      }

      const sandTex = track(makeMapTexture('desert_ground', '#d7be8e', '#bfa36e'));
      sandTex.repeat.set(32, 32);
      const sandstone = track(makeMapTexture('stone_wall', '#cfa870', '#b58d54', '#7a5c32'));
      sandstone.repeat.set(4, 2);
      const brickTex = track(makeMapTexture('bricks', '#b8764b', '#965a34', '#522c14'));
      brickTex.repeat.set(4, 2);
      const wood = track(makeMapTexture('crate_wood', '#9c6b3b', '#5e3b1a'));

      groundMat = track(new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.92 }));
      wallMat = track(new THREE.MeshStandardMaterial({ map: sandstone, roughness: 0.84 }));
      altWallMat = track(new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.82 }));
      roofMat = track(new THREE.MeshStandardMaterial({ color: 0xa68353, roughness: 0.85 }));
      trimMat = track(new THREE.MeshStandardMaterial({ color: 0x7a5630, roughness: 0.78 }));
      crateMat = track(new THREE.MeshStandardMaterial({ map: wood, roughness: 0.74 }));
      metalMat = track(new THREE.MeshStandardMaterial({ color: 0x1d4e78, metalness: 0.40, roughness: 0.52 }));
      const sandHillMat = getStdMat(0xd1b37c, 0.94, 0.0);
      const rockMat = getStdMat(0x9a7b56, 0.9, 0.04);

      makeGround(groundMat);
      addNaturalPerimeter(sandHillMat, 'rocks', 'palm', rockMat);

      // Dunas naturais nas bordas & flancos
      addSculptedHill({ x: -20, z: 26, rx: 8.5, rz: 8.0, height: 1.65, mat: sandHillMat, addRocks: true, rockMat });
      addSculptedHill({ x: 22, z: -28, rx: 7.5, rz: 7.0, height: 1.55, mat: sandHillMat, addRocks: true, rockMat });
      addSculptedHill({ x: -53, z: 6, rx: 8.0, rz: 10.5, height: 2.1, mat: sandHillMat, addRocks: true, rockMat });
      addSculptedHill({ x: 52, z: -8, rx: 9.0, rz: 11.0, height: 2.1, mat: sandHillMat, addRocks: true, rockMat });

      // Palácio A no flanco oeste (varanda alinhada sem obstáculo nem falha na rampa)
      addComplexBuilding({ x: -38, z: -22, w: 15, d: 12, wallH: 4.0, wallMat: altWallMat, roofMat, trimMat, crateMatRef: crateMat, stairMode: 'external_right', frontBalconyWidth: 11.0 });
      addBox({ x: -38, y: 4.0, z: -12, w: 11, h: 0.35, d: 8, mat: roofMat, tag: 'palace_balcony' });
      addBox({ x: -32.64, y: 4.35, z: -12, w: 0.28, h: 0.90, d: 8.0, mat: trimMat, walkable: false, tag: 'roof_rail' });
      addBox({ x: -38, y: 4.35, z: -8.14, w: 10.8, h: 0.90, d: 0.28, mat: trimMat, walkable: false, tag: 'roof_rail' });
      addRamp({ x: -47.2, z: -12, width: 2.7, length: 7.4, yStart: 0, yEnd: 4.35, direction: '+x', mat: trimMat, railMat: trimMat, stepCount: 16 });

      // Arcos de tijolo no Meio (Catwalk & Janelão Sniper CT)
      addBrickArchway({ x: 0, z: 16, spanW: 6.2, height: 4.8, thickness: 1.2, alongX: true, wallMat: altWallMat, trimMat });
      addComplexBuilding({ x: 0, z: -24, w: 14, d: 10, wallH: 3.9, wallMat, interiorMat: altWallMat, roofMat, trimMat, crateMatRef: crateMat, stairMode: 'internal_side' });
      addBrickArchway({ x: -16, z: -2, spanW: 5.4, height: 4.5, thickness: 1.1, alongX: false, wallMat, trimMat });

      // Mercado & Apartamentos B no flanco leste (tenda curva de feira + escada traseira)
      addComplexBuilding({ x: 38, z: 18, w: 14, d: 11, wallH: 3.9, wallMat, roofMat, trimMat, crateMatRef: crateMat, stairMode: 'external_back' });
      for (const [mx, mz, col] of [[31, -18, 0xb91c1c], [42, -18, 0x1d4ed8]]) {
        const canopy = new THREE.Mesh(track(new THREE.CylinderGeometry(2.6, 2.6, 4.6, 12, 1, true, 0, Math.PI)), getStdMat(col, 0.85, 0.02));
        canopy.rotation.z = Math.PI / 2;
        canopy.position.set(mx, 2.8, mz);
        proceduralWorldGroup.add(canopy);
        addBox({ x: mx, y: 0, z: mz, w: 4.2, h: 1.0, d: 1.8, mat: crateMat, addCover: true, tag: 'market_stall' });
      }

      // Galpão Fechado do Deserto (Depósito Sul-Oeste) com interior detalhado
      addEnclosedWarehouse({ x: -37, z: 19, w: 12.5, d: 9.5, wallH: 4.5, wallMat: altWallMat, roofMat, trimMat, crateMatRef: crateMat, metalMatRef: metalMat, accentColor: 0xf59e0b, barrelColor: 0x991b1b });

      // Portas azuis duplas clássicas + muros quebrados com tijolos caídos no chão
      addBox({ x: -24, y: 0, z: 8, w: 0.36, h: 3.6, d: 2.7, mat: metalMat, addCover: true, tag: 'blue_door' });
      addBox({ x: -20, y: 0, z: 8, w: 0.36, h: 3.6, d: 2.7, mat: metalMat, addCover: true, tag: 'blue_door' });
      addBrickMasonryWall({ x: -16, z: 22, length: 9.0, height: 2.8, alongX: true, wallMat: altWallMat, capMat: trimMat, broken: true });
      addBrickMasonryWall({ x: 18, z: 6, length: 8.5, height: 2.6, alongX: false, wallMat, capMat: trimMat, broken: true });
      addLooseBricksCluster({ centers: [[-16, 22], [18, 6], [-26, -6], [28, 28]], countPerCenter: 22, color: 0xb06c42, radius: 5.0, seed: 111 });

      addRoundedCar({ x: -12, z: -2, bodyColor: 0xb71c1c, variant: 'pickup', rotateY: 0.35 });
      addRoundedCar({ x: 16, z: 28, bodyColor: 0x1e40af, variant: 'sedan', rotateY: -0.45 });
      addRoundedCar({ x: -34, z: 33, bodyColor: 0xd97706, variant: 'suv', rotateY: 1.25 });
      addDumpster({ x: -10, z: 18, rotateY: 0.15, color: 0x365314 });
      addDumpster({ x: 30, z: -29, rotateY: 1.5, color: 0x7c2d12 });
      addDumpster({ x: -49, z: -6, rotateY: 0.0, color: 0x1e3a8a });

      for (const [px, pz] of [[-48, -38], [48, -38], [-48, 38], [48, 38], [-24, 34], [24, -36]]) {
        addDetailedTree({ x: px, z: pz, style: 'palm', scale: 1.08 });
      }
      addBox({ x: -38, y: 0, z: 2, w: 2.2, h: 1.5, d: 2.2, mat: crateMat, addCover: true });
      addBox({ x: -30, y: 0, z: -6, w: 2.0, h: 1.6, d: 2.0, mat: crateMat, addCover: true });
      addBox({ x: 38, y: 0, z: -5.0, w: 2.2, h: 1.5, d: 2.2, mat: crateMat, addCover: true });
      addBox({ x: 38, y: 0, z: -1.4, w: 2.2, h: 2.4, d: 2.2, mat: crateMat, addCover: true });

      addScatteredStones({ x: 6, z: 14, count: 8, radius: 6.0, mat: rockMat, seed: 101 });
      addMapDog({ x: -9.5, z: 5.5, rotateY: 0.6, coatColor: 0xc27832, collarColor: 0x2563eb });
      addMapDog({ x: 26.5, z: 24.5, rotateY: -2.2, coatColor: 0x78350f, collarColor: 0xdc2626 });
      addAmbientParticles({ color: 0xfef3c7, size: 0.16, count: 75, fallSpeed: 0.85, windX: 1.8, windZ: 0.6 });

      if (gameMode === 'training') {
        addShootingTarget(-10, -30, 0);
        addShootingTarget(0, -34, 0);
        addShootingTarget(10, -30, 0);
        addShootingTarget(-36, -34, 0.25);
        addShootingTarget(36, -34, -0.25);
      }
    };

    if (!FIRST_MAP_GLB_CONFIG.enabled || !FIRST_MAP_GLB_CONFIG.url) {
      buildProceduralSandstoneFallback();
    }

    bombSites.A.set(-36, 0, -4);
    bombSites.B.set(36, 0, -6);
    waypoints = {
      t_mid: { x: 0, z: 36 }, mid_center: { x: 0, z: 6 }, ct_mid: { x: 0, z: -38 },
      a_entry: { x: -36, z: 36 }, a_lane: { x: -36, z: 16 }, site_a: { x: -36, z: -4 }, site_a_ct: { x: -36, z: -38 },
      b_entry: { x: 36, z: 36 }, b_lane: { x: 36, z: 10 }, site_b: { x: 36, z: -6 }, site_b_ct: { x: 36, z: -38 },
    };
    customZoneName = (x, z) => {
      if (Math.hypot(x + 36, z + 4) < 11) return 'BOMB SITE A';
      if (Math.hypot(x - 36, z + 6) < 11) return 'BOMB SITE B';
      if (x < -28 && z < -12) return 'PALÁCIO A';
      if (x > 26 && z < -10) return 'MERCADO B';
      if (Math.abs(x) < 14 && z < -16 && z > -34) return 'JANELÃO CT';
      if (z > 38) return 'BASE TR';
      if (z < -38) return 'BASE CT';
      return Math.abs(x) < 16 ? 'MEIO ARCOS' : (x < 0 ? 'LONGO A' : 'APARTAMENTOS B');
    };
  } else if (mapId === 'nuke_yard') {
    // =========================================================================
    // 2. RUST — Modelo .GLB exclusivo com fallback procedural em caso de erro
    // =========================================================================
    atmosphere = {
      sky: 0xc8d8e8, fog: 0xc2d0de, fogDensity: 0.0036,
      sunColor: 0xfff5e4, sunIntensity: 1.52, ambientColor: 0x767c85, ambientIntensity: 0.90,
    };

    buildProceduralRustFallback = () => {
      if (isProceduralFallbackBuilt) return;
      isProceduralFallbackBuilt = true;
      proceduralWorldGroup.visible = true;
      if (proceduralWorldGroup.parent !== group) {
        group.add(proceduralWorldGroup);
      }

      atmosphere = {
        sky: 0x9ab3cc, fog: 0x9ab3cc, fogDensity: 0.0040,
        sunColor: 0xf2f7ff, sunIntensity: 1.48, ambientColor: 0x617285, ambientIntensity: 0.9,
      };
      const concrete = track(makeMapTexture('road_asphalt', '#5b626b', '#434952'));
      concrete.repeat.set(32, 32);
      const factoryBrick = track(makeMapTexture('bricks', '#8c4438', '#6b3026', '#2b120e'));
      factoryBrick.repeat.set(4, 2);
      const steelPanel = track(makeMapTexture('corrugated', '#cfd6de', '#99a4b0'));
      steelPanel.repeat.set(5, 2);
      const blueContainer = track(makeMapTexture('corrugated', '#1f5b96', '#133b63'));
      const redContainer = track(makeMapTexture('corrugated', '#a32626', '#6e1616'));

      groundMat = track(new THREE.MeshStandardMaterial({ map: concrete, roughness: 0.80 }));
      wallMat = track(new THREE.MeshStandardMaterial({ map: factoryBrick, roughness: 0.82 }));
      altWallMat = track(new THREE.MeshStandardMaterial({ map: steelPanel, metalness: 0.38, roughness: 0.45 }));
      roofMat = track(new THREE.MeshStandardMaterial({ color: 0x455a64, metalness: 0.5, roughness: 0.45 }));
      trimMat = track(new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.45 }));
      crateMat = track(new THREE.MeshStandardMaterial({ map: redContainer, metalness: 0.45, roughness: 0.42 }));
      metalMat = track(new THREE.MeshStandardMaterial({ color: 0x263238, metalness: 0.72, roughness: 0.35 }));
      const blueContMat = track(new THREE.MeshStandardMaterial({ map: blueContainer, metalness: 0.45, roughness: 0.42 }));
      const moundMat = getStdMat(0x525861, 0.92, 0.05);
      const rockMat = getStdMat(0x475569, 0.88, 0.08);

      makeGround(groundMat);
      addNaturalPerimeter(moundMat, 'rocks', 'oak', rockMat);

      // Silos cilíndricos gêmeos posicionados ao norte da passarela (passagem 100% livre na passarela!)
      for (const [sx, sz, h] of [[-5.5, -0.3, 8.8], [5.5, -0.3, 8.8], [-22, -26, 7.6], [22, 26, 7.6]]) {
        const silo = new THREE.Mesh(track(new THREE.CylinderGeometry(2.5, 2.6, h, 20)), altWallMat);
        silo.position.set(sx, h * 0.5, sz);
        silo.castShadow = true;
        silo.receiveShadow = true;
        proceduralWorldGroup.add(silo);
        meshObstacles.push(silo);
        colliders.push({
          minX: sx - 2.6, maxX: sx + 2.6, minY: 0, maxY: h, minZ: sz - 2.6, maxZ: sz + 2.6,
          cx: sx, cz: sz, halfW: 2.6, halfD: 2.6, rotY: 0, cos: 1, sin: 0, tag: 'silo',
        });
        registerCoverAround(sx, sz, 3.6, 3.6, sx, sz);
      }
      // Passarela metálica livre ao lado dos silos centrais + rampas simétricas nos 2 lados
      addBox({ x: 0, y: 4.0, z: 4.4, w: 16, h: 0.35, d: 3.4, mat: metalMat, tag: 'silo_catwalk' });
      addRamp({ x: -11.7, z: 4.4, width: 2.6, length: 7.4, yStart: 0, yEnd: 4.35, direction: '+x', mat: trimMat, railMat: metalMat, stepCount: 16 });
      addRamp({ x: 11.7, z: 4.4, width: 2.6, length: 7.4, yStart: 0, yEnd: 4.35, direction: '-x', mat: trimMat, railMat: metalMat, stepCount: 16 });

      // Hangar Quonset Curvo no Site A (paredes laterais contínuas + cobertura sólida + interior industrial)
      const hangarGeo = track(new THREE.CylinderGeometry(7.2, 7.2, 16, 18, 1, true, 0, Math.PI));
      hangarGeo.rotateZ(Math.PI / 2);
      hangarGeo.rotateY(Math.PI / 2);
      const hangarMat = track(new THREE.MeshStandardMaterial({ map: steelPanel, metalness: 0.45, roughness: 0.45, side: THREE.DoubleSide }));
      const hangar = new THREE.Mesh(hangarGeo, hangarMat);
      hangar.position.set(-37, 0.2, -8);
      hangar.castShadow = true;
      hangar.receiveShadow = true;
      proceduralWorldGroup.add(hangar);
      for (const side of [-1, 1]) {
        // Paredes laterais sólidas fechadas (impedem atravessar as laterais do hangar!)
        addBox({ x: -37 + side * 6.95, y: 0, z: -8, w: 0.72, h: 3.8, d: 15.8, mat: wallMat, addCover: true, tag: 'hangar_wall' });
      }
      // Abóbada superior sólida + ombreiras nas entradas norte/sul do hangar
      addBox({ x: -37, y: 4.2, z: -8, w: 13.6, h: 3.1, d: 15.8, mat: roofMat, walkable: false, solid: true, tag: 'hangar_roof_cap' });
      for (const ez of [-15.8, -0.2]) {
        for (const side of [-1, 1]) {
          addBox({ x: -37 + side * 4.5, y: 0, z: ez, w: 4.4, h: 3.8, d: 0.56, mat: altWallMat, addCover: true, tag: 'hangar_frame' });
        }
        addBox({ x: -37, y: 3.05, z: ez, w: 4.6, h: 1.15, d: 0.56, mat: metalMat, solid: false, walkable: false, tag: 'hangar_lintel' });
      }
      addBox({ x: -40.5, y: 0, z: -8, w: 1.6, h: 1.25, d: 1.8, mat: blueContMat, addCover: true, tag: 'hangar_crate' });
      addBarrel({ x: -33.2, z: -11.5, color: 0xb91c1c, trimColor: 0x1e293b });

      // Galpão Fechado Industrial ao Nordeste (entre Meio e Site B)
      addEnclosedWarehouse({ x: 14, z: -26, w: 13.0, d: 10.0, wallH: 4.6, wallMat: altWallMat, roofMat, trimMat, crateMatRef: blueContMat, metalMatRef: metalMat, accentColor: 0xd99b26, barrelColor: 0x1f5b96 });

      // Caldeira de Tijolos Industriais ao Norte (CT side)
      addComplexBuilding({ x: -12, z: -28, w: 15, d: 11, wallH: 4.0, wallMat, interiorMat: altWallMat, roofMat, trimMat, crateMatRef: blueContMat, stairMode: 'internal_side' });

      // Pátio de Trens & Vagões no Site B (leste) com rampa conectada direto ao teto do vagão
      for (const [vx, vz, vMat] of [[37, -14, crateMat], [37, 8, blueContMat], [26, 20, crateMat]]) {
        addBox({ x: vx, y: 0.45, z: vz, w: 3.3, h: 2.9, d: 10.8, mat: vMat, addCover: true, tag: 'train_car' });
        for (const wz of [-3.8, -1.7, 1.7, 3.8]) {
          const axle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.36, 0.36, 3.4, 12)), metalMat);
          axle.rotation.z = Math.PI / 2;
          axle.position.set(vx, 0.36, vz + wz);
          proceduralWorldGroup.add(axle);
        }
      }
      addRamp({ x: 37, z: -0.1, width: 2.7, length: 5.4, yStart: 0, yEnd: 3.35, direction: '+z', mat: metalMat, stepCount: 12 });

      // Contêineres & Muros industriais com tijolos quebrados
      addBrickMasonryWall({ x: -18, z: 20, length: 9.0, height: 2.6, alongX: true, wallMat, capMat: trimMat, broken: true });
      addBrickMasonryWall({ x: 18, z: -15, length: 9.0, height: 2.6, alongX: true, wallMat, capMat: trimMat, broken: true });
      addLooseBricksCluster({ centers: [[-18, 20], [18, -15], [-30, -14]], countPerCenter: 20, color: 0x8c4438, radius: 4.8, seed: 202 });

      addSculptedHill({ x: -50, z: 24, rx: 8.5, rz: 9.5, height: 1.8, mat: moundMat, addRocks: true, rockMat });
      addSculptedHill({ x: 50, z: -24, rx: 8.5, rz: 9.5, height: 1.8, mat: moundMat, addRocks: true, rockMat });

      addRoundedCar({ x: -16, z: -10, bodyColor: 0xd97706, variant: 'pickup', rotateY: 0.4 });
      addRoundedCar({ x: 15, z: -2, bodyColor: 0x334155, variant: 'van', rotateY: -0.5 });
      addRoundedCar({ x: -32, z: 28, bodyColor: 0x991b1b, variant: 'pickup', rotateY: 1.5 });
      addDumpster({ x: -8, z: 22, rotateY: 0.2, color: 0x1e3a8a });
      addDumpster({ x: 24, z: 32, rotateY: -1.1, color: 0x14532d });

      addMapDog({ x: 9.5, z: 12.5, rotateY: 2.4, coatColor: 0x3f3f46, collarColor: 0xef4444 });
      addDetailedTree({ x: -50, z: -30, style: 'pine', scale: 1.0 });
      addDetailedTree({ x: 50, z: 32, style: 'pine', scale: 1.05 });
      addAmbientParticles({ color: 0xcbd5e1, size: 0.14, count: 65, fallSpeed: 1.2, windX: 1.6, windZ: 0.4 });

      if (gameMode === 'training') {
        addShootingTarget(-10, -30, 0);
        addShootingTarget(0, -34, 0);
        addShootingTarget(10, -30, 0);
        addShootingTarget(-36, -34, 0.25);
        addShootingTarget(36, -34, -0.25);
      }
    };

    if (!RUST_GLB_CONFIG.enabled || !RUST_GLB_CONFIG.url) {
      buildProceduralRustFallback();
    }

    bombSites.A.set(-37, 0, -7);
    bombSites.B.set(31, 0, -4);
    waypoints = {
      t_mid: { x: 0, z: 36 }, mid_center: { x: 0, z: 14 }, ct_mid: { x: 0, z: -36 },
      a_entry: { x: -37, z: 34 }, a_lane: { x: -37, z: 14 }, site_a: { x: -37, z: -7 }, site_a_ct: { x: -37, z: -38 },
      b_entry: { x: 31, z: 36 }, b_lane: { x: 28, z: 10 }, site_b: { x: 31, z: -4 }, site_b_ct: { x: 34, z: -38 },
    };
    customZoneName = (x, z) => {
      if (group.userData?.glbMapLoaded) {
        if (Math.hypot(x - bombSites.A.x, z - bombSites.A.z) < 11) return 'BOMB SITE A';
        if (gameMode !== 'wingman' && Math.hypot(x - bombSites.B.x, z - bombSites.B.z) < 11) return 'BOMB SITE B';
        if (z > 28) return 'BASE TR';
        if (z < -28) return 'BASE CT';
        return Math.abs(x) < 14 ? 'MEIO' : (x < 0 ? 'ROTA A' : 'ROTA B');
      }
      if (Math.hypot(x + 37, z + 7) < 12) return 'HANGAR A';
      if (Math.hypot(x - 31, z + 4) < 12) return 'PÁTIO TRENS B';
      if (Math.abs(x) < 12 && Math.abs(z - 4) < 10) return 'SILOS GÊMEOS';
      if (z > 38) return 'BASE TR';
      if (z < -38) return 'BASE CT';
      return x < 0 ? 'CALDEIRA' : 'TRILHOS LESTE';
    };
  } else if (mapId === 'inferno_town') {
    // =========================================================================
    // 3. PROVINCE — Modelo .GLB exclusivo com fallback procedural em caso de erro
    // =========================================================================
    atmosphere = {
      sky: 0x9ab3cc, fog: 0x9ab3cc, fogDensity: 0.0038,
      sunColor: 0xf6f9ff, sunIntensity: 1.50, ambientColor: 0x6a7888, ambientIntensity: 0.90,
    };

    buildProceduralProvinceFallback = () => {
      if (isProceduralFallbackBuilt) return;
      isProceduralFallbackBuilt = true;
      proceduralWorldGroup.visible = true;
      if (proceduralWorldGroup.parent !== group) {
        group.add(proceduralWorldGroup);
      }

      atmosphere = {
        sky: 0xe8ba8c, fog: 0xdda87a, fogDensity: 0.0040,
        sunColor: 0xffdcb8, sunIntensity: 1.50, ambientColor: 0x7d6252, ambientIntensity: 0.88,
      };
      const cobble = track(makeMapTexture('bricks', '#736d68', '#57524e', '#2f2c2a'));
      cobble.repeat.set(34, 34);
      const villaBrick = track(makeMapTexture('bricks', '#c96f49', '#a65332', '#5c2814'));
      villaBrick.repeat.set(4, 2);
      const creamWall = track(makeMapTexture('stone_wall', '#e3cfa8', '#c9b185', '#7d6846'));
      creamWall.repeat.set(4, 2);
      const tiles = track(makeMapTexture('roof_tiles', '#9e3626', '#7a2518', '#3d100a'));
      tiles.repeat.set(4, 4);

      groundMat = track(new THREE.MeshStandardMaterial({ map: cobble, roughness: 0.86 }));
      wallMat = track(new THREE.MeshStandardMaterial({ map: villaBrick, roughness: 0.8 }));
      altWallMat = track(new THREE.MeshStandardMaterial({ map: creamWall, roughness: 0.8 }));
      roofMat = track(new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.72 }));
      trimMat = track(new THREE.MeshStandardMaterial({ color: 0x543320, roughness: 0.75 }));
      crateMat = track(new THREE.MeshStandardMaterial({ map: track(makeMapTexture('crate_wood', '#7a4928', '#422410')), roughness: 0.7 }));
      metalMat = track(new THREE.MeshStandardMaterial({ color: 0x3b4248, metalness: 0.55, roughness: 0.45 }));
      const grassHillMat = getStdMat(0x55753d, 0.90, 0.02);
      const rockMat = getStdMat(0x78716c, 0.86, 0.05);

      makeGround(groundMat);
      addNaturalPerimeter(grassHillMat, 'trees', 'cypress', rockMat);

      // Colinas toscanas nos flancos
      addSculptedHill({ x: -54, z: 24, rx: 8.0, rz: 9.5, height: 1.9, mat: grassHillMat, addRocks: true, rockMat });
      addSculptedHill({ x: 51, z: -20, rx: 8.5, rz: 10.0, height: 1.95, mat: grassHillMat, addRocks: true, rockMat });

      // Fonte italiana na praça do Bomb Site B (leste, estilo de_inferno!)
      const fountain = new THREE.Mesh(track(new THREE.CylinderGeometry(3.1, 3.4, 0.95, 24)), altWallMat);
      fountain.position.set(34, 0.47, -2);
      fountain.castShadow = true;
      fountain.receiveShadow = true;
      proceduralWorldGroup.add(fountain);
      meshObstacles.push(fountain);
      colliders.push({
        minX: 30.8, maxX: 37.2, minY: 0, maxY: 0.95, minZ: -5.2, maxZ: 1.2,
        cx: 34, cz: -2, halfW: 3.2, halfD: 3.2, rotY: 0, cos: 1, sin: 0, tag: 'fountain',
      });
      walkableSurfaces.push({ minX: 31.0, maxX: 37.0, minZ: -5.0, maxZ: 1.0, topY: 0.95 });
      registerCoverAround(34, -2, 4.1, 4.1, 34, -2);
      const water = new THREE.Mesh(
        track(new THREE.CylinderGeometry(2.7, 2.7, 0.14, 24)),
        track(new THREE.MeshStandardMaterial({ color: 0x2980b9, roughness: 0.15, metalness: 0.3 }))
      );
      water.position.set(34, 0.90, -2);
      proceduralWorldGroup.add(water);
      // Coluna central da fonte
      const spout = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 0.65, 1.8, 16)), altWallMat);
      spout.position.set(34, 1.4, -2);
      proceduralWorldGroup.add(spout);

      // Corredor Banana (leste/sul) com barris de vinho arredondados & arco de entrada!
      addBrickArchway({ x: 34, z: 22, spanW: 6.0, height: 4.7, thickness: 1.2, alongX: true, wallMat, trimMat });
      for (const [bx, bz] of [[29.5, 14], [30.6, 15.1], [38.5, 12], [29.5, 28], [39.2, 27]]) {
        addBarrel({ x: bx, z: bz });
      }

      // Vila Biblioteca & Apartamentos no Meio/Oeste + Armazém Toscano Fechado (Rota A)
      addComplexBuilding({ x: -34, z: -20, w: 14, d: 12, wallH: 4.0, wallMat, interiorMat: altWallMat, roofMat, trimMat, crateMatRef: crateMat, stairMode: 'internal_side' });
      addComplexBuilding({ x: -12, z: 2, w: 13, d: 11, wallH: 3.9, wallMat: altWallMat, interiorMat: wallMat, roofMat, trimMat, crateMatRef: crateMat, stairMode: 'external_left' });
      addEnclosedWarehouse({ x: -38, z: 16, w: 12.5, d: 9.5, wallH: 4.5, wallMat, roofMat, trimMat, crateMatRef: crateMat, metalMatRef: metalMat, accentColor: 0x22c55e, barrelColor: 0x7c4a26 });
      // Casa da Igreja / Biblioteca Norte (CT)
      addComplexBuilding({ x: 14, z: -26, w: 14, d: 10, wallH: 4.0, wallMat: altWallMat, roofMat, trimMat, crateMatRef: crateMat, stairMode: 'external_back' });

      addBrickMasonryWall({ x: -22, z: 24, length: 8.0, height: 2.7, alongX: false, wallMat, capMat: trimMat, broken: true });
      addBrickMasonryWall({ x: 12, z: 22, length: 8.5, height: 2.6, alongX: true, wallMat, capMat: trimMat, broken: true });
      addLooseBricksCluster({ centers: [[-22, 24], [12, 22], [24, -14]], countPerCenter: 20, color: 0xc96f49, radius: 5.0, seed: 303 });

      // Carros posicionados em ruas planas (fora da colina para evitar carro enterrado!)
      addRoundedCar({ x: -16, z: -18, bodyColor: 0x991b1b, variant: 'sedan', rotateY: 0.25 });
      addRoundedCar({ x: 4, z: 26, bodyColor: 0x1e3a8a, variant: 'sedan', rotateY: -0.55 });
      addRoundedCar({ x: 34, z: -20, bodyColor: 0xfef3c7, variant: 'suv', rotateY: 1.15 });
      addDumpster({ x: -6, z: 28, rotateY: 0.1, color: 0x1e4620 });
      addDumpster({ x: 22, z: -4, rotateY: 1.5, color: 0x3f3f46 });

      for (const [tx, tz, st] of [
        [-48, 8, 'olive'], [48, -6, 'olive'], [-24, 38, 'cypress'], [22, 38, 'cypress'], [-42, -38, 'cypress'], [44, -38, 'olive'],
      ]) {
        addDetailedTree({ x: tx, z: tz, style: st, scale: 1.05 });
      }
      addBox({ x: -38, y: 0, z: 4, w: 2.0, h: 1.5, d: 2.0, mat: crateMat, addCover: true });
      addMapDog({ x: 27, z: 4, rotateY: -1.2, coatColor: 0xd97706, collarColor: 0x16a34a });
      addMapDog({ x: -24, z: 18, rotateY: 0.9, coatColor: 0x57361c, collarColor: 0xdc2626 });
      addAmbientParticles({ color: 0xd97706, size: 0.22, count: 85, fallSpeed: 1.35, windX: 0.8, windZ: 0.5 });

      if (gameMode === 'training') {
        addShootingTarget(-10, -30, 0);
        addShootingTarget(0, -34, 0);
        addShootingTarget(10, -30, 0);
        addShootingTarget(-36, -34, 0.25);
        addShootingTarget(36, -34, -0.25);
      }
    };

    if (!PROVINCE_GLB_CONFIG.enabled || !PROVINCE_GLB_CONFIG.url) {
      buildProceduralProvinceFallback();
    }

    bombSites.A.set(-34, 0, -2);
    bombSites.B.set(34, 0, 5);
    waypoints = {
      t_mid: { x: 4, z: 36 }, mid_center: { x: 6, z: 6 }, ct_mid: { x: 4, z: -38 },
      a_entry: { x: -34, z: 36 }, a_lane: { x: -34, z: 14 }, site_a: { x: -34, z: -2 }, site_a_ct: { x: -34, z: -38 },
      b_entry: { x: 34, z: 36 }, b_lane: { x: 34, z: 16 }, site_b: { x: 34, z: 5 }, site_b_ct: { x: 36, z: -38 },
    };
    customZoneName = (x, z) => {
      if (group.userData?.glbMapLoaded) {
        if (Math.hypot(x - bombSites.A.x, z - bombSites.A.z) < 11) return 'BOMB SITE A';
        if (gameMode !== 'wingman' && Math.hypot(x - bombSites.B.x, z - bombSites.B.z) < 11) return 'BOMB SITE B';
        if (z > 30) return 'BASE TR';
        if (z < -30) return 'BASE CT';
        return Math.abs(x) < 15 ? 'PÁTIO CENTRAL' : (x < 0 ? 'ROTA A' : 'ROTA B');
      }
      if (Math.hypot(x + 34, z + 2) < 11) return 'APARTAMENTOS A';
      if (Math.hypot(x - 34, z - 5) < 12) return 'FONTE SITE B';
      if (x > 25 && z > 10 && z < 34) return 'BANANA';
      if (z > 38) return 'BASE TR';
      if (z < -38) return 'BASE CT';
      return Math.abs(x) < 14 ? 'RUA CENTRAL' : 'VILA TOSCANA';
    };
  } else if (mapId === 'zone9_lab') {
    // =========================================================================
    // 4. ZONE 9 — Modelo .GLB exclusivo com fallback procedural em caso de erro
    // =========================================================================
    atmosphere = {
      sky: 0x9ab3cc, fog: 0x9ab3cc, fogDensity: 0.0038,
      sunColor: 0xf6f9ff, sunIntensity: 1.50, ambientColor: 0x6a7888, ambientIntensity: 0.90,
    };

    buildProceduralZone9Fallback = () => {
      if (isProceduralFallbackBuilt) return;
      isProceduralFallbackBuilt = true;
      proceduralWorldGroup.visible = true;
      if (proceduralWorldGroup.parent !== group) {
        group.add(proceduralWorldGroup);
      }

      atmosphere = {
        sky: 0x3f4d5e, fog: 0x465466, fogDensity: 0.0040,
        sunColor: 0xe0f2fe, sunIntensity: 1.40, ambientColor: 0x697c94, ambientIntensity: 0.9,
      };
      const bunkerAsphalt = track(makeMapTexture('road_asphalt', '#474f5c', '#303742'));
      bunkerAsphalt.repeat.set(32, 32);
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
      const yellowCraneMat = getStdMat(0xeab308, 0.45, 0.55);
      const mossHillMat = getStdMat(0x364d3b, 0.92, 0.04);
      const rockMat = getStdMat(0x475569, 0.85, 0.08);

      makeGround(groundMat);
      addNaturalPerimeter(mossHillMat, 'trees', 'pine', rockMat);

      addSculptedHill({ x: -50, z: 20, rx: 8.5, rz: 10.0, height: 2.0, mat: mossHillMat, addRocks: true, rockMat });
      addSculptedHill({ x: 50, z: -20, rx: 8.5, rz: 10.0, height: 2.0, mat: mossHillMat, addRocks: true, rockMat });

      // VIADUTO ELEVADO DE CONCRETO (estilo de_overpass — passa por cima do pátio central!)
      addBox({ x: 0, y: 3.8, z: -6, w: 36, h: 0.45, d: 7.4, mat: roofMat, tag: 'overpass_deck' });
      addBox({ x: 0, y: 4.25, z: -2.45, w: 36, h: 0.85, d: 0.32, mat: altWallMat, walkable: false, tag: 'overpass_rail' });
      addBox({ x: 0, y: 4.25, z: -9.55, w: 36, h: 0.85, d: 0.32, mat: altWallMat, walkable: false, tag: 'overpass_rail' });
      // Pilares cilíndricos do viaduto (espaço aberto embaixo para cruzar!)
      for (const px of [-13, 0, 13]) {
        const pier = new THREE.Mesh(track(new THREE.CylinderGeometry(0.95, 1.15, 3.8, 16)), wallMat);
        pier.position.set(px, 1.9, -6);
        pier.castShadow = true;
        proceduralWorldGroup.add(pier);
        meshObstacles.push(pier);
        colliders.push({
          minX: px - 1.1, maxX: px + 1.1, minY: 0, maxY: 3.8, minZ: -7.1, maxZ: -4.9,
          cx: px, cz: -6, halfW: 1.1, halfD: 1.1, rotY: 0, cos: 1, sin: 0, tag: 'viaduct_pier',
        });
        registerCoverAround(px, -6, 2.0, 2.0, px, -6);
      }
      addRamp({ x: -22.5, z: -6, width: 4.2, length: 9.0, yStart: 0, yEnd: 4.25, direction: '+x', mat: roofMat, railMat: trimMat, stepCount: 16 });
      addRamp({ x: 22.5, z: -6, width: 4.2, length: 9.0, yStart: 0, yEnd: 4.25, direction: '-x', mat: roofMat, railMat: trimMat, stepCount: 16 });

      // Núcleo Bio-Reator iluminado no setor sul/mid (x=0, z=22)
      const reactor = new THREE.Mesh(track(new THREE.CylinderGeometry(2.6, 2.9, 6.8, 20)), metalMat);
      reactor.position.set(0, 3.4, 22);
      reactor.castShadow = true;
      proceduralWorldGroup.add(reactor);
      meshObstacles.push(reactor);
      colliders.push({
        minX: -2.9, maxX: 2.9, minY: 0, maxY: 6.8, minZ: 19.1, maxZ: 24.9,
        cx: 0, cz: 22, halfW: 2.9, halfD: 2.9, rotY: 0, cos: 1, sin: 0, tag: 'reactor',
      });
      registerCoverAround(0, 22, 3.8, 3.8, 0, 22);
      const glowRing = new THREE.Mesh(track(new THREE.TorusGeometry(3.0, 0.20, 10, 28)), track(new THREE.MeshBasicMaterial({ color: 0xaeea00 })));
      glowRing.rotation.x = Math.PI / 2;
      glowRing.position.set(0, 2.6, 22);
      proceduralWorldGroup.add(glowRing);

      // Guindaste de obra amarelo próximo ao Site B (folga limpa longe do Bunker B)
      addBox({ x: 48, y: 0, z: 8, w: 2.2, h: 11.5, d: 2.2, mat: yellowCraneMat, addCover: true, tag: 'crane_tower' });
      addBox({ x: 40, y: 11.5, z: 8, w: 20.0, h: 1.0, d: 1.4, mat: yellowCraneMat, solid: false, walkable: false, tag: 'crane_boom' });

      // Bunkers A & B + Galpão Fechado Logístico ao Norte (Leste CT)
      addComplexBuilding({ x: -37, z: -20, w: 14, d: 11, wallH: 3.9, wallMat, roofMat, trimMat, crateMatRef: crateMat, stairMode: 'external_back' });
      addComplexBuilding({ x: 37, z: 20, w: 14, d: 11, wallH: 3.9, wallMat: altWallMat, roofMat, trimMat, crateMatRef: crateMat, stairMode: 'internal_side' });
      addEnclosedWarehouse({ x: 16, z: -24, w: 13.0, d: 9.5, wallH: 4.5, wallMat: altWallMat, roofMat, trimMat, crateMatRef: crateMat, metalMatRef: metalMat, accentColor: 0x84cc16, barrelColor: 0x0284c7 });

      addBrickMasonryWall({ x: -18, z: 16, length: 9.0, height: 2.7, alongX: true, wallMat, capMat: roofMat, broken: true });
      addLooseBricksCluster({ centers: [[-18, 16], [18, 16], [28, -24]], countPerCenter: 20, color: 0x4c5769, radius: 5.0, seed: 404 });

      addRoundedCar({ x: -14, z: 6, bodyColor: 0x1e293b, variant: 'van', rotateY: 0.35 });
      addRoundedCar({ x: 16, z: 26, bodyColor: 0x365314, variant: 'pickup', rotateY: -0.5 });
      addDumpster({ x: -27, z: 22, rotateY: 0.4, color: 0x365314 });
      addDumpster({ x: 32, z: -26, rotateY: 1.4, color: 0x1e293b });

      addDetailedTree({ x: -46, z: -36, style: 'pine', scale: 1.1 });
      addDetailedTree({ x: 46, z: 36, style: 'pine', scale: 1.1 });
      addMapDog({ x: 9.0, z: -26, rotateY: 0.4, coatColor: 0x1c1917, collarColor: 0xaeea00 });
      addAmbientParticles({ color: 0xbef264, size: 0.16, count: 75, fallSpeed: 0.75, windX: 0.7, windZ: 0.4 });

      if (gameMode === 'training') {
        addShootingTarget(-10, -30, 0);
        addShootingTarget(0, -34, 0);
        addShootingTarget(10, -30, 0);
        addShootingTarget(-36, -34, 0.25);
        addShootingTarget(36, -34, -0.25);
      }
    };

    if (!ZONE9_GLB_CONFIG.enabled || !ZONE9_GLB_CONFIG.url) {
      buildProceduralZone9Fallback();
    }

    bombSites.A.set(-37, 0, -2);
    bombSites.B.set(36, 0, 2);
    waypoints = {
      t_mid: { x: 0, z: 36 }, mid_center: { x: 0, z: 6 }, ct_mid: { x: 0, z: -34 },
      a_entry: { x: -37, z: 34 }, a_lane: { x: -37, z: 14 }, site_a: { x: -37, z: -2 }, site_a_ct: { x: -37, z: -38 },
      b_entry: { x: 36, z: 36 }, b_lane: { x: 36, z: 12 }, site_b: { x: 36, z: 2 }, site_b_ct: { x: 36, z: -36 },
    };
    customZoneName = (x, z) => {
      if (group.userData?.glbMapLoaded) {
        if (Math.hypot(x - bombSites.A.x, z - bombSites.A.z) < 11) return 'BOMB SITE A';
        if (gameMode !== 'wingman' && Math.hypot(x - bombSites.B.x, z - bombSites.B.z) < 11) return 'BOMB SITE B';
        if (z > 28) return 'BASE TR';
        if (z < -28) return 'BASE CT';
        return Math.abs(x) < 14 ? 'NÚCLEO ZONE 9' : (x < 0 ? 'ROTA A' : 'ROTA B');
      }
      if (Math.hypot(x + 37, z + 2) < 11) return 'BUNKER A';
      if (Math.hypot(x - 36, z - 2) < 11) return 'GUINDASTE B';
      if (Math.abs(x) < 22 && Math.abs(z + 6) < 6) return 'VIADUTO OVERPASS';
      if (z > 38) return 'BASE TR';
      if (z < -38) return 'BASE CT';
      return 'NÚCLEO ZONE 9';
    };
  }

  if (gameMode === 'training' && !isFirstMap && !isProvinceGlbMap && !isRustGlbMap && !isZone9GlbMap) {
    addShootingTarget(-10, -30, 0);
    addShootingTarget(0, -34, 0);
    addShootingTarget(10, -30, 0);
    addShootingTarget(-36, -34, 0.25);
    addShootingTarget(36, -34, -0.25);
  }

  if (gameMode === 'wingman') {
    const wMat = trimMat || getStdMat(0x7a5630, 0.78);
    addBox({ x: 24, y: 0, z: 12, w: 2.2, h: 3.4, d: 10.0, mat: wMat, walkable: false, tag: 'wingman_block' });
    addBox({ x: 20, y: 0, z: -24, w: 12.0, h: 3.4, d: 2.2, mat: wMat, walkable: false, tag: 'wingman_block' });
  }

  function getGroundHeightAt(x, z, currentY = 0) {
    if (glbTriGrid) {
      return glbTriGrid.getGroundHeightAt(x, z, currentY);
    }

    let bestY = evalHillHeight(x, z);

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

  // 10 spawns desobstruídos nas bases CT (z ~ -54..-58) e TR (z ~ +54..+58)
  const spawnPoints = {
    ct: [
      new THREE.Vector3(-24, 0, -54.0),
      new THREE.Vector3(-12, 0, -55.5),
      new THREE.Vector3(0, 0, -56.0),
      new THREE.Vector3(12, 0, -55.5),
      new THREE.Vector3(24, 0, -54.0),
      new THREE.Vector3(-24, 0, -58.0),
      new THREE.Vector3(-12, 0, -58.5),
      new THREE.Vector3(0, 0, -58.5),
      new THREE.Vector3(12, 0, -58.5),
      new THREE.Vector3(24, 0, -58.0),
    ],
    tr: [
      new THREE.Vector3(-24, 0, 54.0),
      new THREE.Vector3(-12, 0, 55.5),
      new THREE.Vector3(0, 0, 56.0),
      new THREE.Vector3(12, 0, 55.5),
      new THREE.Vector3(24, 0, 54.0),
      new THREE.Vector3(-24, 0, 58.0),
      new THREE.Vector3(-12, 0, 58.5),
      new THREE.Vector3(0, 0, 58.5),
      new THREE.Vector3(12, 0, 58.5),
      new THREE.Vector3(24, 0, 58.0),
    ],
  };

  const siteMarkers = { A: [], B: [] };
  let postBuildBindings = null;

  const addSiteMarker = (id, x, z, radius, colorHex) => {
    const badgeTex = track(makeSiteBadgeTex(id, id === 'A' ? '#f59e0b' : '#38bdf8'));
    const y = ((isProvinceGlbMap || isRustGlbMap || isZone9GlbMap) && group.userData?.glbMapLoaded && bombSites[id]
      ? bombSites[id].y
      : getGroundHeightAt(x, z, 2)) + 0.04;
    const decal = new THREE.Mesh(
      track(new THREE.PlaneGeometry(4.4, 4.4)),
      track(new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true, opacity: 0.92, depthWrite: false }))
    );
    decal.rotation.x = -Math.PI / 2;
    decal.position.set(x, y, z);
    decal.userData.yOffset = 0.04;
    group.add(decal);

    const ring = new THREE.Mesh(
      track(new THREE.RingGeometry(radius - 0.16, radius, 42)),
      track(new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }))
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.01, z);
    ring.userData.yOffset = 0.05;
    group.add(ring);

    if (siteMarkers[id]) {
      siteMarkers[id].push(decal, ring);
    }
  };

  function getCeilingHeightAt(x, z, feetY = 0) {
    if (glbTriGrid) {
      return glbTriGrid.getCeilingHeightAt(x, z, feetY);
    }
    return Infinity;
  }

  // Carrega o modelo .glb exclusivamente para o primeiro mapa (Sandstone) mantendo fallback de emergência
  if (isFirstMap) {
    const unknownAliasNote = !isKnownSandstoneAlias
      ? `Nome "${rawMapId}" não encontrado; `
      : '';

    const attachFirstMapGlb = (template) => {
      if (isMapDisposed) return false;
      if (!template) {
        const reason = _firstMapGlbLastError || 'Falha ao carregar .glb';
        buildProceduralSandstoneFallback?.();
        attachColliderSpatialGrid(colliders, halfExtent);
        postBuildBindings?.syncRuntimeMap?.();
        setSandstoneDebugBanner(
          'fallback',
          `SANDSTONE (${mapId}): Fallback procedural (mapa antigo)`,
          `${unknownAliasNote}Motivo: ${reason}`
        );
        console.warn(`[FirstMap GLB] Mapa ativo="${rawMapId}" (${mapId}) | Fallback ativo: ${reason}`);
        return false;
      }

      const glbInstance = instantiateFirstMapGlb(template);
      if (FIRST_MAP_GLB_CONFIG.replaceProceduralVisuals) {
        proceduralWorldGroup.visible = false;
        if (proceduralWorldGroup.parent === group) {
          group.remove(proceduralWorldGroup);
        }
      }
      group.add(glbInstance);
      group.userData.firstMapGlbLoaded = true;
      group.userData.firstMapGlbNode = glbInstance;

      if (FIRST_MAP_GLB_CONFIG.syncGlbCollisions) {
        syncGlbMapCollisions({
          glbInstance,
          colliders,
          meshObstacles,
          walkableSurfaces,
          ramps,
          spawnPoints,
          bombSites,
          waypoints,
          siteMarkers,
          halfExtent,
          setGlbTriGrid: (grid) => {
            glbTriGrid = grid;
          },
          setMapBounds: (bounds) => {
            mapBounds = bounds;
          },
        });
      }

      if (gameMode === 'training') {
        const tMid = spawnPoints.tr[0] || waypoints?.t_mid;
        const aSite = bombSites.A;
        if (aSite) addShootingTarget(aSite.x, aSite.z, 0);
        if (bombSites.B) addShootingTarget(bombSites.B.x, bombSites.B.z, 0.35);
        if (tMid) addShootingTarget((tMid.x + (aSite?.x || 0)) * 0.5, (tMid.z + (aSite?.z || 0)) * 0.5, -0.25);
      }

      postBuildBindings?.syncRuntimeMap?.();
      group.userData.firstMapGlbReadyVersion = (group.userData.firstMapGlbReadyVersion || 0) + 1;

      glbInstance.updateMatrixWorld(true);
      const glbBox = new THREE.Box3().setFromObject(glbInstance);
      const glbSize = glbBox.getSize(new THREE.Vector3());
      console.log(
        `[FirstMap GLB] .glb carregado! Mapa ativo="${rawMapId}" (${mapId}) | Box3 size=(${glbSize.x.toFixed(2)}, ${glbSize.y.toFixed(2)}, ${glbSize.z.toFixed(2)}) | min=(${glbBox.min.x.toFixed(2)}, ${glbBox.min.y.toFixed(2)}, ${glbBox.min.z.toFixed(2)}) | max=(${glbBox.max.x.toFixed(2)}, ${glbBox.max.y.toFixed(2)}, ${glbBox.max.z.toFixed(2)})`
      );
      setSandstoneDebugBanner(
        'loaded',
        `SANDSTONE (${mapId}): .glb carregado!`,
        `${unknownAliasNote}Box3: ${glbSize.x.toFixed(1)} × ${glbSize.y.toFixed(1)} × ${glbSize.z.toFixed(1)} m`
      );
      return true;
    };

    if (hasCachedGlbFirstMap) {
      attachFirstMapGlb(_firstMapGlbTemplateCache);
    } else if (!FIRST_MAP_GLB_CONFIG.enabled || !FIRST_MAP_GLB_CONFIG.url) {
      const reason = !FIRST_MAP_GLB_CONFIG.enabled
        ? 'Carregamento .glb desativado na configuração'
        : 'URL do .glb vazia';
      setSandstoneDebugBanner(
        'fallback',
        `SANDSTONE (${mapId}): Fallback procedural (mapa antigo)`,
        `${unknownAliasNote}Motivo: ${reason}`
      );
      console.warn(`[FirstMap GLB] Mapa ativo="${rawMapId}" (${mapId}) | Fallback: ${reason}`);
    } else {
      loadFirstMapGlbTemplate().then((template) => {
        attachFirstMapGlb(template);
      });
    }
  } else {
    removeSandstoneDebugBanner();
  }

  // Carrega o modelo .glb exclusivo do mapa Province (2º à direita de Sandstone) mantendo fallback procedural
  if (isProvinceGlbMap) {
    const attachProvinceMapGlb = (template) => {
      if (isMapDisposed) return false;
      if (!template) {
        const reason = _provinceGlbLastError || 'Falha ao carregar .glb';
        buildProceduralProvinceFallback?.();
        attachColliderSpatialGrid(colliders, halfExtent);
        postBuildBindings?.syncRuntimeMap?.();
        console.warn(`[Province GLB] Mapa ativo="${rawMapId}" (${mapId}) | Fallback ativo: ${reason}`);
        return false;
      }

      const glbInstance = instantiateProvinceMapGlb(template);
      if (PROVINCE_GLB_CONFIG.replaceProceduralVisuals) {
        proceduralWorldGroup.visible = false;
        if (proceduralWorldGroup.parent === group) {
          group.remove(proceduralWorldGroup);
        }
      }
      group.add(glbInstance);
      group.userData.glbMapLoaded = true;
      group.userData.glbMapNode = glbInstance;

      if (PROVINCE_GLB_CONFIG.syncGlbCollisions) {
        syncGlbMapCollisions({
          glbInstance,
          colliders,
          meshObstacles,
          walkableSurfaces,
          ramps,
          spawnPoints,
          bombSites,
          waypoints,
          siteMarkers,
          halfExtent,
          setGlbTriGrid: (grid) => {
            glbTriGrid = grid;
          },
          setMapBounds: (bounds) => {
            mapBounds = bounds;
          },
          triGridOptions: {
            minFloorY: -16.0,
            minCeilMaxY: -12.0,
            minWallMaxY: -16.0,
            maxWorldY: 22.0,
            maxWallWorldY: 20.0,
            layerMinY: -14.0,
            layerMaxY: 20.0,
            floorNyThreshold: 0.62,
          },
          minSampleY: -14.0,
          maxSampleY: 11.0,
          maxSpawnY: 7.5,
          maxSiteY: 9.5,
          maxAnchorY: 6.5,
          logPrefix: 'Province GLB',
        });
      }

      if (gameMode === 'training') {
        const tMid = spawnPoints.tr[0] || waypoints?.t_mid;
        const aSite = bombSites.A;
        if (aSite) addShootingTarget(aSite.x, aSite.z, 0);
        if (bombSites.B) addShootingTarget(bombSites.B.x, bombSites.B.z, 0.35);
        if (tMid) addShootingTarget((tMid.x + (aSite?.x || 0)) * 0.5, (tMid.z + (aSite?.z || 0)) * 0.5, -0.25);
      }

      postBuildBindings?.syncRuntimeMap?.();
      group.userData.glbReadyVersion = (group.userData.glbReadyVersion || 0) + 1;

      glbInstance.updateMatrixWorld(true);
      const glbBox = new THREE.Box3().setFromObject(glbInstance);
      const glbSize = glbBox.getSize(new THREE.Vector3());
      console.log(
        `[Province GLB] .glb carregado! Mapa ativo="${rawMapId}" (${mapId}) | Box3 size=(${glbSize.x.toFixed(2)}, ${glbSize.y.toFixed(2)}, ${glbSize.z.toFixed(2)})`
      );
      return true;
    };

    if (hasCachedGlbProvinceMap) {
      attachProvinceMapGlb(_provinceGlbTemplateCache);
    } else if (!PROVINCE_GLB_CONFIG.enabled || !PROVINCE_GLB_CONFIG.url || _provinceGlbAttemptedFailed) {
      attachProvinceMapGlb(null);
    } else {
      loadProvinceMapGlbTemplate().then((template) => {
        attachProvinceMapGlb(template);
      });
    }
  }

  // Carrega o modelo .glb exclusivo do mapa Rust mantendo fallback procedural
  if (isRustGlbMap) {
    const attachRustMapGlb = (template) => {
      if (isMapDisposed) return false;
      if (!template) {
        const reason = _rustGlbLastError || 'Falha ao carregar .glb';
        buildProceduralRustFallback?.();
        attachColliderSpatialGrid(colliders, halfExtent);
        postBuildBindings?.syncRuntimeMap?.();
        console.warn(`[Rust GLB] Mapa ativo="${rawMapId}" (${mapId}) | Fallback ativo: ${reason}`);
        return false;
      }

      const glbInstance = instantiateRustMapGlb(template);
      if (RUST_GLB_CONFIG.replaceProceduralVisuals) {
        proceduralWorldGroup.visible = false;
        if (proceduralWorldGroup.parent === group) {
          group.remove(proceduralWorldGroup);
        }
      }
      group.add(glbInstance);
      group.userData.glbMapLoaded = true;
      group.userData.glbMapNode = glbInstance;

      if (RUST_GLB_CONFIG.syncGlbCollisions) {
        syncGlbMapCollisions({
          glbInstance,
          colliders,
          meshObstacles,
          walkableSurfaces,
          ramps,
          spawnPoints,
          bombSites,
          waypoints,
          siteMarkers,
          halfExtent,
          setGlbTriGrid: (grid) => {
            glbTriGrid = grid;
          },
          setMapBounds: (bounds) => {
            mapBounds = bounds;
          },
          triGridOptions: {
            minFloorY: -16.0,
            minCeilMaxY: -12.0,
            minWallMaxY: -16.0,
            maxWorldY: 22.0,
            maxWallWorldY: 20.0,
            layerMinY: -14.0,
            layerMaxY: 20.0,
            floorNyThreshold: 0.62,
          },
          minSampleY: -14.0,
          maxSampleY: 11.0,
          maxSpawnY: 7.5,
          maxSiteY: 9.5,
          maxAnchorY: 6.5,
          logPrefix: 'Rust GLB',
        });
      }

      if (gameMode === 'training') {
        const tMid = spawnPoints.tr[0] || waypoints?.t_mid;
        const aSite = bombSites.A;
        if (aSite) addShootingTarget(aSite.x, aSite.z, 0);
        if (bombSites.B) addShootingTarget(bombSites.B.x, bombSites.B.z, 0.35);
        if (tMid) addShootingTarget((tMid.x + (aSite?.x || 0)) * 0.5, (tMid.z + (aSite?.z || 0)) * 0.5, -0.25);
      }

      postBuildBindings?.syncRuntimeMap?.();
      group.userData.glbReadyVersion = (group.userData.glbReadyVersion || 0) + 1;

      glbInstance.updateMatrixWorld(true);
      const glbBox = new THREE.Box3().setFromObject(glbInstance);
      const glbSize = glbBox.getSize(new THREE.Vector3());
      console.log(
        `[Rust GLB] .glb carregado! Mapa ativo="${rawMapId}" (${mapId}) | Box3 size=(${glbSize.x.toFixed(2)}, ${glbSize.y.toFixed(2)}, ${glbSize.z.toFixed(2)})`
      );
      return true;
    };

    if (hasCachedGlbRustMap) {
      attachRustMapGlb(_rustGlbTemplateCache);
    } else if (!RUST_GLB_CONFIG.enabled || !RUST_GLB_CONFIG.url || _rustGlbAttemptedFailed) {
      attachRustMapGlb(null);
    } else {
      loadRustMapGlbTemplate().then((template) => {
        attachRustMapGlb(template);
      });
    }
  }

  // Carrega o modelo .glb exclusivo do mapa Zone 9 mantendo fallback procedural
  if (isZone9GlbMap) {
    const attachZone9MapGlb = (template) => {
      if (isMapDisposed) return false;
      if (!template) {
        const reason = _zone9GlbLastError || 'Falha ao carregar .glb';
        buildProceduralZone9Fallback?.();
        attachColliderSpatialGrid(colliders, halfExtent);
        postBuildBindings?.syncRuntimeMap?.();
        console.warn(`[Zone9 GLB] Mapa ativo="${rawMapId}" (${mapId}) | Fallback ativo: ${reason}`);
        return false;
      }

      const glbInstance = instantiateZone9MapGlb(template);
      if (ZONE9_GLB_CONFIG.replaceProceduralVisuals) {
        proceduralWorldGroup.visible = false;
        if (proceduralWorldGroup.parent === group) {
          group.remove(proceduralWorldGroup);
        }
      }
      group.add(glbInstance);
      group.userData.glbMapLoaded = true;
      group.userData.glbMapNode = glbInstance;

      if (ZONE9_GLB_CONFIG.syncGlbCollisions) {
        syncGlbMapCollisions({
          glbInstance,
          colliders,
          meshObstacles,
          walkableSurfaces,
          ramps,
          spawnPoints,
          bombSites,
          waypoints,
          siteMarkers,
          halfExtent,
          setGlbTriGrid: (grid) => {
            glbTriGrid = grid;
          },
          setMapBounds: (bounds) => {
            mapBounds = bounds;
          },
          triGridOptions: {
            minFloorY: -16.0,
            minCeilMaxY: -12.0,
            minWallMaxY: -16.0,
            maxWorldY: 22.0,
            maxWallWorldY: 20.0,
            layerMinY: -14.0,
            layerMaxY: 20.0,
            floorNyThreshold: 0.62,
          },
          minSampleY: -14.0,
          maxSampleY: 11.0,
          maxSpawnY: 7.5,
          maxSiteY: 9.5,
          maxAnchorY: 6.5,
          logPrefix: 'Zone9 GLB',
        });
      }

      if (gameMode === 'training') {
        const tMid = spawnPoints.tr[0] || waypoints?.t_mid;
        const aSite = bombSites.A;
        if (aSite) addShootingTarget(aSite.x, aSite.z, 0);
        if (bombSites.B) addShootingTarget(bombSites.B.x, bombSites.B.z, 0.35);
        if (tMid) addShootingTarget((tMid.x + (aSite?.x || 0)) * 0.5, (tMid.z + (aSite?.z || 0)) * 0.5, -0.25);
      }

      postBuildBindings?.syncRuntimeMap?.();
      group.userData.glbReadyVersion = (group.userData.glbReadyVersion || 0) + 1;

      glbInstance.updateMatrixWorld(true);
      const glbBox = new THREE.Box3().setFromObject(glbInstance);
      const glbSize = glbBox.getSize(new THREE.Vector3());
      console.log(
        `[Zone9 GLB] .glb carregado! Mapa ativo="${rawMapId}" (${mapId}) | Box3 size=(${glbSize.x.toFixed(2)}, ${glbSize.y.toFixed(2)}, ${glbSize.z.toFixed(2)})`
      );
      return true;
    };

    if (hasCachedGlbZone9Map) {
      attachZone9MapGlb(_zone9GlbTemplateCache);
    } else if (!ZONE9_GLB_CONFIG.enabled || !ZONE9_GLB_CONFIG.url || _zone9GlbAttemptedFailed) {
      attachZone9MapGlb(null);
    } else {
      loadZone9MapGlbTemplate().then((template) => {
        attachZone9MapGlb(template);
      });
    }
  }

  if (gameMode === 'defuse') {
    addSiteMarker('A', bombSites.A.x, bombSites.A.z, 6.0, 0xf59e0b);
    addSiteMarker('B', bombSites.B.x, bombSites.B.z, 6.0, 0x38bdf8);
  } else if (gameMode === 'wingman') {
    addSiteMarker('A', bombSites.A.x, bombSites.A.z, 6.0, 0xf59e0b);
  }

  function updateAmbient(dt) {
    if (!dt || dt <= 0) return;
    if ((isFirstMap || isProvinceGlbMap || isRustGlbMap || isZone9GlbMap) && !proceduralWorldGroup.visible) return;
    const step = Math.min(dt, 0.05);
    for (let i = 0; i < animatedDogs.length; i++) {
      const d = animatedDogs[i];
      d.phase += step * 5.2;
      d.tailPivot.rotation.z = Math.sin(d.phase * 1.4) * 0.42;
      d.headGroup.rotation.y = Math.sin(d.phase * 0.35) * 0.18;
    }
    for (let p = 0; p < particleSystems.length; p++) {
      const ps = particleSystems[p];
      ps.time += step;
      const arr = ps.geo.attributes.position.array;
      for (let i = 0; i < ps.count; i++) {
        const idx = i * 3;
        arr[idx] += (ps.windX + Math.sin(ps.time + ps.phases[i]) * 0.65) * step;
        arr[idx + 1] -= ps.fallSpeed * step;
        arr[idx + 2] += (ps.windZ + Math.cos(ps.time * 0.8 + ps.phases[i]) * 0.45) * step;
        if (arr[idx + 1] < 0.15) {
          arr[idx + 1] = 14.5 + (i % 5) * 0.4;
          arr[idx] = ((arr[idx] + 58) % 116) - 58;
          arr[idx + 2] = ((arr[idx + 2] + 58) % 116) - 58;
        }
      }
      ps.geo.attributes.position.needsUpdate = true;
    }
  }

  // Garante grade espacial de colisores para todos os 7 mapas (sem alterar visuais)
  if (!colliders._gridQuery) {
    attachColliderSpatialGrid(colliders, halfExtent);
  }

  return {
    group,
    mapId,
    halfExtent,
    colliders,
    meshObstacles,
    ramps,
    windows,
    walkableSurfaces,
    coverSpots,
    targets,
    getGroundHeightAt,
    getGroundHeight: getGroundHeightAt,
    getGroundLayersAt: (x, z) => (glbTriGrid ? glbTriGrid.getGroundLayersAt(x, z) : null),
    getCeilingHeightAt,
    getMapBounds: () => mapBounds,
    resolveActorCollision: (pos, radius, feetY, height = 1.65, stepAllow = GLB_STEP_ALLOW, prevPos = null) =>
      (glbTriGrid ? glbTriGrid.resolveActorCollision(pos, radius, feetY, height, stepAllow, prevPos) : pos),
    isActorBlockedAt: (x, feetY, z, radius = 0.32, height = 1.62, stepAllow = GLB_STEP_ALLOW) =>
      (glbTriGrid ? glbTriGrid.isActorBlockedAt(x, feetY, z, radius, height, stepAllow) : false),
    raycastTriGrid: (origin, dir, maxDist = 160) =>
      (glbTriGrid ? glbTriGrid.raycastTriGrid(origin, dir, maxDist) : null),
    hasGlbTriGrid: () => !!glbTriGrid,
    spawnPoints,
    bombSites,
    waypoints,
    customZoneName,
    atmosphere,
    updateAmbient,
    setPostBuildBindings(bindings) {
      postBuildBindings = bindings;
    },
    dispose() {
      isMapDisposed = true;
      postBuildBindings = null;
      if (isFirstMap) removeSandstoneDebugBanner();
      for (const d of disposables) {
        if (d && typeof d.dispose === 'function') d.dispose();
      }
    },
  };
}

export function buildMap(scene, mapId = 'sandstone', gameMode = 'defuse') {
  const csMap = buildCSStyleMap(mapId, gameMode);
  const {
    group,
    mapId: resolvedKey,
    halfExtent,
    colliders,
    meshObstacles,
    ramps,
    windows,
    walkableSurfaces,
    coverSpots,
    targets,
    getGroundHeightAt,
    spawnPoints,
    bombSites,
    waypoints,
    customZoneName,
    atmosphere,
    updateAmbient,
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
  sun.position.set(44, 82, -36);
  sun.castShadow = true;
  const shadowRes = (csMap.group.userData?.firstMapGlbLoaded || csMap.group.userData?.glbMapLoaded) ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowRes, shadowRes);
  sun.shadow.camera.near = 8;
  sun.shadow.camera.far = 230;
  sun.shadow.camera.left = -70;
  sun.shadow.camera.right = 70;
  sun.shadow.camera.top = 70;
  sun.shadow.camera.bottom = -70;
  sun.shadow.bias = -0.0005;
  group.add(sun);

  const spawns = {
    T: spawnPoints.tr.map((v) => ({ x: v.x, y: v.y, z: v.z })),
    CT: spawnPoints.ct.map((v) => ({ x: v.x, y: v.y, z: v.z })),
  };

  const sites = {
    A: { id: 'A', name: 'Bomb Site A', x: bombSites.A.x, z: bombSites.A.z, radius: 6.0, color: 0xf59e0b },
    B: { id: 'B', name: 'Bomb Site B', x: bombSites.B.x, z: bombSites.B.z, radius: 6.0, color: 0x38bdf8 },
  };

  const collectValidCoverSpots = () => {
    const out = [];
    const useGlbTri = csMap.hasGlbTriGrid?.();
    const mb = useGlbTri ? csMap.getMapBounds?.() : null;
    const boundLim = halfExtent - 1.5;
    for (let i = 0; i < coverSpots.length; i++) {
      const sp = coverSpots[i];
      if (mb) {
        if (sp.x < mb.minX + 0.8 || sp.x > mb.maxX - 0.8 || sp.z < mb.minZ + 0.8 || sp.z > mb.maxZ - 0.8) continue;
      } else if (Math.abs(sp.x) > boundLim || Math.abs(sp.z) > boundLim) {
        continue;
      }
      const py = getGroundHeightAt(sp.x, sp.z, 2.0);
      let blocked = false;
      if (useGlbTri) {
        if (py < mb.minY - 1.2 || csMap.isActorBlockedAt(sp.x, py, sp.z, 0.44, 1.65, GLB_STEP_ALLOW)) {
          blocked = true;
        } else if (csMap.getCeilingHeightAt && csMap.getCeilingHeightAt(sp.x, sp.z, py) - py < 1.70) {
          blocked = true;
        }
      } else {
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
      }
      if (blocked) continue;
      let dup = false;
      for (let k = 0; k < out.length; k++) {
        const ex = out[k];
        if ((ex.x - sp.x) ** 2 + (ex.z - sp.z) ** 2 < 2.4) {
          dup = true;
          break;
        }
      }
      if (!dup) {
        out.push({
          x: sp.x,
          z: sp.z,
          y: py,
          obsX: sp.obsX ?? sp.x,
          obsZ: sp.obsZ ?? sp.z,
        });
      }
    }
    return out;
  };
  const validCoverSpots = collectValidCoverSpots();

  const buildNavArgs = () => {
    const useGlbTri = csMap.hasGlbTriGrid?.();
    return {
      colliders,
      spawns,
      sites,
      waypoints,
      halfExtent,
      getGroundHeight: getGroundHeightAt,
      cellSize: useGlbTri ? 1.25 : undefined,
      getGroundLayersAt: useGlbTri ? csMap.getGroundLayersAt : undefined,
      isBlockedFn: useGlbTri
        ? (x, y, z, r) => csMap.isActorBlockedAt(x, y, z, r, 1.62, GLB_STEP_ALLOW)
        : undefined,
      getCeilingHeightAt: useGlbTri ? csMap.getCeilingHeightAt : undefined,
    };
  };

  const navMesh = buildMapNavMesh(buildNavArgs());

  const mapObj = {
    id: mapId,
    mapKey: resolvedKey,
    isGlbMap: !!(group.userData?.firstMapGlbLoaded || group.userData?.glbMapLoaded),
    group,
    colliders,
    meshObstacles,
    ramps,
    windows,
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
    mapBounds: csMap.getMapBounds?.() || null,
    getGroundHeightAt,
    getGroundHeight: getGroundHeightAt,
    getGroundLayersAt: csMap.getGroundLayersAt,
    getCeilingHeightAt: csMap.getCeilingHeightAt,
    resolveActorCollision: csMap.resolveActorCollision,
    isActorBlockedAt: csMap.isActorBlockedAt,
    raycastTriGrid: csMap.raycastTriGrid,
    hasGlbTriGrid: csMap.hasGlbTriGrid,
    updateAmbient,
    getZoneName(x, z) {
      if (customZoneName) return customZoneName(x, z);
      if (Math.hypot(x - sites.A.x, z - sites.A.z) < 11) return 'BOMB SITE A';
      if (gameMode !== 'wingman' && Math.hypot(x - sites.B.x, z - sites.B.z) < 11) return 'BOMB SITE B';
      if (z > 38) return 'BASE TR';
      if (z < -38) return 'BASE CT';
      return Math.abs(x) <= 15 ? 'MEIO' : (x < -15 ? 'ROTA A' : 'ROTA B');
    },
    dispose() {
      scene.remove(group);
      mapObj.navMesh?.dispose();
      csMap.dispose();
    },
  };

  csMap.setPostBuildBindings?.({
    syncRuntimeMap() {
      mapObj.isGlbMap = !!(group.userData?.firstMapGlbLoaded || group.userData?.glbMapLoaded);
      mapObj.mapBounds = csMap.getMapBounds?.() || null;
      spawns.T.length = 0;
      for (let i = 0; i < spawnPoints.tr.length; i++) {
        const v = spawnPoints.tr[i];
        spawns.T.push({ x: v.x, y: v.y, z: v.z });
      }
      spawns.CT.length = 0;
      for (let i = 0; i < spawnPoints.ct.length; i++) {
        const v = spawnPoints.ct[i];
        spawns.CT.push({ x: v.x, y: v.y, z: v.z });
      }
      sites.A.x = bombSites.A.x;
      sites.A.z = bombSites.A.z;
      sites.B.x = bombSites.B.x;
      sites.B.z = bombSites.B.z;
      mapObj.coverSpots = collectValidCoverSpots();

      const nextNav = buildMapNavMesh(buildNavArgs());
      mapObj.navMesh?.dispose?.();
      mapObj.navMesh = nextNav;
    },
  });

  return mapObj;
}

// =========================================================================
// ILLUSTRATIVE MAP PREVIEW RENDERER FOR LOBBY CARDS (UNIQUE PER MAP!)
// =========================================================================
export function renderMapPreviewCanvas(mapId, canvas) {
  if (!canvas) return;
  const meta = MAPS_META.find((m) => m.id === mapId) || MAPS_META[0];
  const mapKey = resolveCSMapId(mapId);
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (mapKey === 'nuke_yard') {
    // RUST: Moody industrial refinery, twin silos, catwalk & freight train car
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#0c131d');
    sky.addColorStop(0.5, '#3b4e63');
    sky.addColorStop(0.84, '#7d8a96');
    sky.addColorStop(1, '#c47b50');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Warm industrial horizon glow
    const glow = ctx.createRadialGradient(w * 0.72, h * 0.62, 6, w * 0.72, h * 0.62, w * 0.55);
    glow.addColorStop(0, 'rgba(239, 108, 47, 0.35)');
    glow.addColorStop(1, 'rgba(239, 108, 47, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Distant crane & smokestacks silhouette
    ctx.fillStyle = 'rgba(18, 25, 36, 0.65)';
    ctx.fillRect(w * 0.74, h * 0.14, w * 0.022, h * 0.48);
    ctx.fillRect(w * 0.52, h * 0.17, w * 0.34, h * 0.025);
    ctx.fillRect(w * 0.86, h * 0.22, w * 0.032, h * 0.40);
    ctx.fillRect(w * 0.04, h * 0.34, w * 0.22, h * 0.30);

    // Concrete yard ground with perspective horizon
    const gnd = ctx.createLinearGradient(0, h * 0.60, 0, h);
    gnd.addColorStop(0, '#4f5864');
    gnd.addColorStop(0.45, '#2b323b');
    gnd.addColorStop(1, '#10141b');
    ctx.fillStyle = gnd;
    ctx.fillRect(0, h * 0.60, w, h * 0.40);

    // Twin cylindrical silos (3D gradient shading)
    [w * 0.14, w * 0.35].forEach((sx) => {
      const sw = w * 0.145;
      const sy = h * 0.18;
      const sh = h * 0.46;
      const cyl = ctx.createLinearGradient(sx, 0, sx + sw, 0);
      cyl.addColorStop(0, '#5a6674');
      cyl.addColorStop(0.32, '#d5dde6');
      cyl.addColorStop(0.7, '#8995a3');
      cyl.addColorStop(1, '#333d48');
      ctx.fillStyle = cyl;
      ctx.fillRect(sx, sy, sw, sh);

      // Silo dome cap
      ctx.fillStyle = '#9aa6b4';
      ctx.beginPath();
      ctx.ellipse(sx + sw / 2, sy, sw / 2, h * 0.032, 0, Math.PI, 0);
      ctx.fill();

      // Metal ring seams
      ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
      ctx.fillRect(sx, sy + sh * 0.32, sw, 2);
      ctx.fillRect(sx, sy + sh * 0.68, sw, 2);
    });

    // Steel catwalk connecting silos
    ctx.fillStyle = '#26313d';
    ctx.fillRect(w * 0.11, h * 0.33, w * 0.44, h * 0.045);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.11, h * 0.305);
    ctx.lineTo(w * 0.55, h * 0.305);
    ctx.stroke();

    // Red freight train wagon on right
    const tx = w * 0.57;
    const ty = h * 0.42;
    const tw = w * 0.37;
    const th = h * 0.24;
    const trainGrad = ctx.createLinearGradient(tx, ty, tx, ty + th);
    trainGrad.addColorStop(0, '#b91c1c');
    trainGrad.addColorStop(0.55, '#8c1616');
    trainGrad.addColorStop(1, '#450a0a');
    ctx.fillStyle = trainGrad;
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw, th, 4);
    ctx.fill();
    // Corrugated ribs + white stripe
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(tx + 4, ty + th * 0.52, tw - 8, 2.5);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let i = 1; i <= 5; i++) {
      ctx.fillRect(tx + (tw / 6) * i, ty + 4, 2, th - 10);
    }
    // Cast shadows on concrete
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(tx - 4, ty + th - 2, tw + 10, 8);
  } else if (mapKey === 'inferno_town') {
    // PROVINCE: Golden-hour Tuscan village, terracotta eaves, stone fountain & cypresses
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#182438');
    sky.addColorStop(0.45, '#8c6966');
    sky.addColorStop(0.82, '#e3a579');
    sky.addColorStop(1, '#f4cf9d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Distant rolling hills + cypress silhouettes
    ctx.fillStyle = 'rgba(58, 49, 44, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.62);
    ctx.quadraticCurveTo(w * 0.35, h * 0.44, w * 0.7, h * 0.58);
    ctx.quadraticCurveTo(w * 0.88, h * 0.49, w, h * 0.56);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Cobblestone plaza ground
    const gnd = ctx.createLinearGradient(0, h * 0.59, 0, h);
    gnd.addColorStop(0, '#85776b');
    gnd.addColorStop(0.55, '#4b433d');
    gnd.addColorStop(1, '#191615');
    ctx.fillStyle = gnd;
    ctx.fillRect(0, h * 0.59, w, h * 0.41);

    // Left Tuscan villa facade
    const vGrad = ctx.createLinearGradient(w * 0.05, 0, w * 0.38, 0);
    vGrad.addColorStop(0, '#96472c');
    vGrad.addColorStop(0.75, '#c9714b');
    vGrad.addColorStop(1, '#7a341e');
    ctx.fillStyle = vGrad;
    ctx.fillRect(w * 0.05, h * 0.21, w * 0.31, h * 0.45);
    // Clay tile roof overhang
    ctx.fillStyle = '#6f2218';
    ctx.beginPath();
    ctx.moveTo(w * 0.02, h * 0.22);
    ctx.lineTo(w * 0.39, h * 0.22);
    ctx.lineTo(w * 0.36, h * 0.14);
    ctx.lineTo(w * 0.05, h * 0.14);
    ctx.closePath();
    ctx.fill();
    // Villa shuttered windows & arch doorway
    ctx.fillStyle = '#241a15';
    ctx.fillRect(w * 0.11, h * 0.29, w * 0.06, h * 0.11);
    ctx.fillRect(w * 0.23, h * 0.29, w * 0.06, h * 0.11);
    ctx.fillStyle = '#1f2920';
    ctx.fillRect(w * 0.09, h * 0.29, w * 0.015, h * 0.11);
    ctx.fillRect(w * 0.295, h * 0.29, w * 0.015, h * 0.11);
    ctx.fillStyle = '#1c1411';
    ctx.beginPath();
    ctx.arc(w * 0.20, h * 0.55, w * 0.05, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(w * 0.15, h * 0.55, w * 0.10, h * 0.11);

    // Right warm stucco building
    ctx.fillStyle = '#bfa686';
    ctx.fillRect(w * 0.72, h * 0.26, w * 0.25, h * 0.38);
    ctx.fillStyle = '#7a2c1e';
    ctx.fillRect(w * 0.70, h * 0.23, w * 0.28, h * 0.045);

    // Tuscan Cypress trees
    [
      { x: w * 0.46, y: h * 0.44, rx: 10, ry: 34 },
      { x: w * 0.89, y: h * 0.43, rx: 13, ry: 42 },
    ].forEach((t) => {
      const tg = ctx.createLinearGradient(t.x - t.rx, 0, t.x + t.rx, 0);
      tg.addColorStop(0, '#16301b');
      tg.addColorStop(0.5, '#2b5933');
      tg.addColorStop(1, '#0f2213');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.ellipse(t.x, t.y, t.rx, t.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Limestone fountain in plaza
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(w * 0.62, h * 0.71, w * 0.145, h * 0.052, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cdbca0';
    ctx.beginPath();
    ctx.ellipse(w * 0.62, h * 0.67, w * 0.135, h * 0.052, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.ellipse(w * 0.62, h * 0.655, w * 0.108, h * 0.036, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ded0b6';
    ctx.fillRect(w * 0.608, h * 0.55, w * 0.024, h * 0.11);
    ctx.beginPath();
    ctx.ellipse(w * 0.62, h * 0.55, w * 0.045, h * 0.015, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mapKey === 'zone9_lab') {
    // ZONE 9: Tactical cliffside bunker, elevated overpass, gantry crane & bio-reactor
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#070b12');
    sky.addColorStop(0.55, '#1e2c3d');
    sky.addColorStop(1, '#3f5469');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Subtle atmospheric cyan/lime reactor glow
    const glow = ctx.createRadialGradient(w * 0.56, h * 0.45, 4, w * 0.56, h * 0.45, w * 0.42);
    glow.addColorStop(0, 'rgba(34, 211, 238, 0.28)');
    glow.addColorStop(0.45, 'rgba(174, 234, 0, 0.12)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Distant cliff & pine ridge
    ctx.fillStyle = '#111a26';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.62);
    ctx.lineTo(w * 0.18, h * 0.38);
    ctx.lineTo(w * 0.42, h * 0.54);
    ctx.lineTo(w * 0.78, h * 0.44);
    ctx.lineTo(w, h * 0.55);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Wet asphalt tarmac foreground
    const gnd = ctx.createLinearGradient(0, h * 0.61, 0, h);
    gnd.addColorStop(0, '#2a3442');
    gnd.addColorStop(0.55, '#171d26');
    gnd.addColorStop(1, '#090d12');
    ctx.fillStyle = gnd;
    ctx.fillRect(0, h * 0.61, w, h * 0.39);

    // Yellow gantry crane on upper right
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(w * 0.80, h * 0.12, w * 0.025, h * 0.52);
    ctx.fillRect(w * 0.48, h * 0.12, w * 0.42, h * 0.032);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.fillRect(w * 0.56, h * 0.15, 2, h * 0.14);

    // Reinforced concrete overpass bridge + piers
    ctx.fillStyle = '#384657';
    ctx.fillRect(w * 0.02, h * 0.42, w * 0.96, h * 0.08);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(w * 0.02, h * 0.48, w * 0.96, h * 0.025);
    ctx.fillStyle = '#2d3947';
    ctx.fillRect(w * 0.15, h * 0.50, w * 0.07, h * 0.18);
    ctx.fillRect(w * 0.72, h * 0.50, w * 0.07, h * 0.18);

    // Bio-Reactor Containment Tower
    const rx = w * 0.44;
    const rw = w * 0.15;
    ctx.fillStyle = '#111827';
    ctx.fillRect(rx, h * 0.22, rw, h * 0.44);
    const tubeGrad = ctx.createLinearGradient(rx, 0, rx + rw, 0);
    tubeGrad.addColorStop(0, '#0369a1');
    tubeGrad.addColorStop(0.5, '#38bdf8');
    tubeGrad.addColorStop(1, '#0284c7');
    ctx.fillStyle = tubeGrad;
    ctx.fillRect(rx + rw * 0.24, h * 0.25, rw * 0.52, h * 0.38);

    // Bio-lime hazard rings & wet tarmac reflection
    ctx.fillStyle = '#aeea00';
    ctx.fillRect(rx - 3, h * 0.33, rw + 6, 4);
    ctx.fillRect(rx - 3, h * 0.52, rw + 6, 4);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.fillRect(rx + rw * 0.18, h * 0.66, rw * 0.64, h * 0.22);
  } else {
    // SANDSTONE: Sunlit Arab Kasbah, Palace A, Moorish arch & desert sunlight
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#131d2d');
    sky.addColorStop(0.45, '#7c7675');
    sky.addColorStop(0.84, '#d9b584');
    sky.addColorStop(1, '#f3d8a8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Desert sun bloom
    const sunGlow = ctx.createRadialGradient(w * 0.78, h * 0.24, 4, w * 0.78, h * 0.24, w * 0.48);
    sunGlow.addColorStop(0, 'rgba(255, 244, 214, 0.55)');
    sunGlow.addColorStop(0.4, 'rgba(245, 158, 11, 0.18)');
    sunGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, w, h);

    // Distant Arab domes & minarets
    ctx.fillStyle = 'rgba(92, 69, 46, 0.45)';
    ctx.beginPath();
    ctx.arc(w * 0.48, h * 0.46, w * 0.06, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(w * 0.42, h * 0.46, w * 0.12, h * 0.18);
    ctx.fillRect(w * 0.84, h * 0.26, w * 0.032, h * 0.38);

    // Sandy stone courtyard foreground
    const gnd = ctx.createLinearGradient(0, h * 0.59, 0, h);
    gnd.addColorStop(0, '#cfa974');
    gnd.addColorStop(0.55, '#8c6943');
    gnd.addColorStop(1, '#221912');
    ctx.fillStyle = gnd;
    ctx.fillRect(0, h * 0.59, w, h * 0.41);

    // Left Palace A wall + battlements + wooden balcony beam
    const pGrad = ctx.createLinearGradient(w * 0.05, 0, w * 0.40, 0);
    pGrad.addColorStop(0, '#9c7143');
    pGrad.addColorStop(0.7, '#d9b179');
    pGrad.addColorStop(1, '#855c34');
    ctx.fillStyle = pGrad;
    ctx.fillRect(w * 0.05, h * 0.22, w * 0.34, h * 0.44);
    ctx.fillStyle = '#5c3c20';
    ctx.fillRect(w * 0.03, h * 0.20, w * 0.38, h * 0.04);
    ctx.fillRect(w * 0.12, h * 0.33, w * 0.10, h * 0.12);
    // Market awning
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.moveTo(w * 0.05, h * 0.49);
    ctx.lineTo(w * 0.36, h * 0.49);
    ctx.lineTo(w * 0.39, h * 0.55);
    ctx.lineTo(w * 0.05, h * 0.55);
    ctx.closePath();
    ctx.fill();

    // Right Moorish Archway Gate
    const aGrad = ctx.createLinearGradient(w * 0.54, 0, w * 0.84, 0);
    aGrad.addColorStop(0, '#c88d59');
    aGrad.addColorStop(0.65, '#a66d41');
    aGrad.addColorStop(1, '#6f4425');
    ctx.fillStyle = aGrad;
    ctx.fillRect(w * 0.54, h * 0.26, w * 0.30, h * 0.40);
    // Cool deep arch shadow
    ctx.fillStyle = '#251a14';
    ctx.beginPath();
    ctx.arc(w * 0.69, h * 0.49, w * 0.075, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(w * 0.615, h * 0.49, w * 0.15, h * 0.17);

    // Volumetric warm light shaft + crate silhouette
    ctx.fillStyle = '#8b5e34';
    ctx.fillRect(w * 0.44, h * 0.56, w * 0.07, h * 0.10);
    ctx.fillStyle = 'rgba(255, 224, 160, 0.14)';
    ctx.beginPath();
    ctx.moveTo(w * 0.52, 0);
    ctx.lineTo(w * 0.78, 0);
    ctx.lineTo(w * 0.50, h * 0.72);
    ctx.lineTo(w * 0.28, h * 0.72);
    ctx.closePath();
    ctx.fill();
  }

  // Cinematic edge vignette so centered emblem & bottom typography pop cleanly
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.44, w * 0.16, w * 0.5, h * 0.5, w * 0.75);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4,7,12,0.58)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}
