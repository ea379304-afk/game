import * as THREE from 'three';
import { createWeaponWorldMesh } from './weapons.js';
import {
  buildDetailedWeaponMesh,
  DETAILED_WEAPON_IDS,
  isAk47GlbReady,
  preloadAk47Glb,
  onAk47GlbReady,
  computeAccurateObjectBox,
} from './tacticalWeaponsAndBallistics.js';
import { createGloveHand, mountSkinOnScene, roundedBlock } from './characterModel3D.js';
import { disposeObject3D } from './skinMaterial.js';
import { RARITY_CONFIG } from './skinsData.js';
import { isGokuGlbReady, preloadGokuGlb, onGokuGlbReady } from './gokuCharacter3D.js';

const PREVIEW_W = 240;
const PREVIEW_H = 148;
const _cache = new Map();
const _pendingQueue = [];
const _waitingGlbPreviews = new Map();
const _waitingAkPreviews = new Map();
let _queueRafId = 0;
let _glbListenerBound = false;
let _akListenerBound = false;

let _renderer = null;
let _scene = null;
let _camera = null;
let _holder = null;

function ensureRenderer() {
  if (_renderer) return true;
  try {
    _renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    _renderer.setSize(PREVIEW_W, PREVIEW_H, false);
    _renderer.setPixelRatio(1);
    _renderer.outputColorSpace = THREE.SRGBColorSpace;
    _renderer.toneMapping = THREE.ACESFilmicToneMapping;
    _renderer.toneMappingExposure = 1.25;

    _renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      _renderer = null;
      _scene = null;
      _camera = null;
      _holder = null;
    });

    _scene = new THREE.Scene();
    _camera = new THREE.PerspectiveCamera(34, PREVIEW_W / PREVIEW_H, 0.05, 40);

    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 1.35);
    _scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.2);
    keyLight.position.set(2.5, 3.6, 3.2);
    _scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.45);
    rimLight.position.set(-2.8, 1.8, -2.5);
    _scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xfbbf24, 0.75);
    fillLight.position.set(0, -1.5, 2.4);
    _scene.add(fillLight);

    _holder = new THREE.Group();
    _scene.add(_holder);
    return true;
  } catch {
    _renderer = null;
    return false;
  }
}

function clearHolder() {
  if (!_holder) return;
  while (_holder.children.length > 0) {
    const child = _holder.children.pop();
    disposeObject3D(child);
  }
}

function frameAndRender(camDir = new THREE.Vector3(0.65, 0.25, 1.0), targetBias = new THREE.Vector3(0, 0, 0), fillScale = 1.18, fallbackBox = null) {
  if (!_renderer || !_scene || !_camera || !_holder) return '';
  _holder.updateMatrixWorld(true);
  _holder.traverse((obj) => {
    if (obj.isSkinnedMesh && obj.skeleton) {
      obj.skeleton.update();
    }
  });
  let box = computeAccurateObjectBox(_holder);
  if (box.isEmpty()) {
    if (!fallbackBox) return '';
    box = fallbackBox;
  } else if (fallbackBox) {
    const testSize = box.getSize(new THREE.Vector3());
    if (!Number.isFinite(testSize.y) || testSize.y < 0.35 || testSize.y > 4.5) {
      box = fallbackBox;
    }
  }

  const center = box.getCenter(new THREE.Vector3()).add(targetBias);
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 0.2);

  const fovRad = THREE.MathUtils.degToRad(_camera.fov);
  const dist = ((maxDim * 0.5) / Math.tan(fovRad * 0.5)) * fillScale;

  const dir = camDir.clone().normalize();
  _camera.position.copy(center).addScaledVector(dir, dist);
  _camera.lookAt(center);
  _camera.updateProjectionMatrix();

  _renderer.clear();
  _renderer.render(_scene, _camera);
  return _renderer.domElement.toDataURL('image/png');
}

export function buildFallbackGradientUrl(c1 = '#1e293b', c2 = '#f59e0b', _label = '') {
  const cvs = document.createElement('canvas');
  cvs.width = PREVIEW_W;
  cvs.height = PREVIEW_H;
  const ctx = cvs.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, PREVIEW_W, PREVIEW_H);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PREVIEW_W, PREVIEW_H);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.beginPath();
  ctx.moveTo(0, PREVIEW_H * 0.65);
  ctx.lineTo(PREVIEW_W * 0.72, 0);
  ctx.lineTo(PREVIEW_W, 0);
  ctx.lineTo(PREVIEW_W * 0.28, PREVIEW_H);
  ctx.lineTo(0, PREVIEW_H);
  ctx.closePath();
  ctx.fill();
  return cvs.toDataURL('image/png');
}

export function clearPreviewQueue() {
  _pendingQueue.length = 0;
  if (_queueRafId) {
    cancelAnimationFrame(_queueRafId);
    _queueRafId = 0;
  }
}

function _pumpPreviewQueue() {
  _queueRafId = 0;
  let processed = 0;
  while (_pendingQueue.length > 0 && processed < 2) {
    const job = _pendingQueue.shift();
    if (!job.imgEl?.isConnected) continue;
    try {
      const url = job.renderFn();
      if (url && url.startsWith('data:image')) {
        job.imgEl.src = url;
        job.onDone?.(url);
      }
    } catch {
      // keep fallback image cleanly
    }
    processed++;
  }
  if (_pendingQueue.length > 0) {
    _queueRafId = requestAnimationFrame(_pumpPreviewQueue);
  }
}

export function bindLazyPreview(imgEl, cacheKey, renderFn, fallbackUrl, onDone = null) {
  if (!imgEl) return fallbackUrl;
  imgEl.dataset.previewKey = cacheKey;
  if (_cache.has(cacheKey)) {
    const cached = _cache.get(cacheKey);
    imgEl.src = cached;
    return cached;
  }
  imgEl.src = fallbackUrl;
  if ((cacheKey.startsWith('agent:') && !isGokuGlbReady())) {
    _waitingGlbPreviews.set(imgEl, { cacheKey, renderFn, onDone });
    preloadGokuGlb();
    if (!_glbListenerBound) {
      _glbListenerBound = true;
      onGokuGlbReady(() => {
        for (const k of Array.from(_cache.keys())) {
          if (k.startsWith('agent:')) _cache.delete(k);
        }
        _waitingGlbPreviews.forEach((entry, el) => {
          if (!el?.isConnected) return;
          _pendingQueue.push({ imgEl: el, renderFn: entry.renderFn, onDone: entry.onDone });
        });
        _waitingGlbPreviews.clear();
        if (_pendingQueue.length > 0 && !_queueRafId) {
          _queueRafId = requestAnimationFrame(_pumpPreviewQueue);
        }
      });
    }
    return fallbackUrl;
  }
  const needsAkGlb = (cacheKey.startsWith('wpn:ak47:') || cacheKey.startsWith('wpn:akr:') || cacheKey.startsWith('agent:')) && !isAk47GlbReady();
  if (needsAkGlb) {
    _waitingAkPreviews.set(imgEl, { cacheKey, renderFn, onDone });
    preloadAk47Glb();
    if (!_akListenerBound) {
      _akListenerBound = true;
      onAk47GlbReady(() => {
        for (const k of Array.from(_cache.keys())) {
          if (k.startsWith('wpn:ak47:') || k.startsWith('wpn:akr:') || k.startsWith('agent:')) {
            _cache.delete(k);
          }
        }
        _waitingAkPreviews.forEach((entry, el) => {
          if (!el?.isConnected) return;
          _pendingQueue.push({ imgEl: el, renderFn: entry.renderFn, onDone: entry.onDone });
        });
        _waitingAkPreviews.clear();
        if (_pendingQueue.length > 0 && !_queueRafId) {
          _queueRafId = requestAnimationFrame(_pumpPreviewQueue);
        }
      });
    }
    return fallbackUrl;
  }
  _pendingQueue.push({ imgEl, renderFn, onDone });
  if (!_queueRafId) {
    _queueRafId = requestAnimationFrame(_pumpPreviewQueue);
  }
  return fallbackUrl;
}

/**
 * Renders and caches a real 3D preview of any weapon + skin combination.
 */
export function getWeaponPreviewUrl(weaponId, skinId = 0, isStatTrack = false) {
  const key = `wpn:${weaponId}:${skinId}:${isStatTrack ? 1 : 0}`;
  if (_cache.has(key)) return _cache.get(key);

  const fallback = () => buildFallbackGradientUrl('#0f172a', '#334155', String(weaponId || 'ARMA').toUpperCase());
  if ((weaponId === 'akr' || weaponId === 'ak47') && !isAk47GlbReady()) {
    preloadAk47Glb();
    return fallback();
  }
  if (!ensureRenderer()) {
    const url = fallback();
    _cache.set(key, url);
    return url;
  }

  try {
    clearHolder();
    let mesh;
    let detailedRig = null;
    if (DETAILED_WEAPON_IDS.has(weaponId)) {
      detailedRig = buildDetailedWeaponMesh(weaponId, skinId, { isStatTrack, viewMode: 'inspect' });
      detailedRig.updateAnimation?.(0.016);
      mesh = detailedRig.mesh;
    } else {
      mesh = createWeaponWorldMesh(weaponId, skinId, isStatTrack, 0);
    }
    mesh.rotation.set(0.08, Math.PI * 0.44, -0.06);
    _holder.add(mesh);

    const isKnife = ['butterfly', 'karambit', 'm9', 'm9_bayonet', 'gold_knife'].includes(weaponId);
    const url = frameAndRender(
      new THREE.Vector3(0.25, 0.22, 1.0),
      new THREE.Vector3(0, 0, 0),
      isKnife ? 1.35 : 1.05
    ) || fallback();
    clearHolder();
    detailedRig?.dispose?.();
    _cache.set(key, url);
    return url;
  } catch {
    clearHolder();
    const url = fallback();
    _cache.set(key, url);
    return url;
  }
}

/**
 * Renders and caches a real 3D preview of tactical articulated gloves.
 */
export function getGlovePreviewUrl(gloveSkin) {
  const id = gloveSkin?.id || 'default';
  const key = `glove:${id}`;
  if (_cache.has(key)) return _cache.get(key);

  const fallback = () => buildFallbackGradientUrl(gloveSkin?.primary || '#1e293b', gloveSkin?.accent || '#38bdf8', gloveSkin?.name || 'Luva');
  if (!ensureRenderer()) {
    const url = fallback();
    _cache.set(key, url);
    return url;
  }

  try {
    clearHolder();
    const gloveCfg = gloveSkin || { id: 'default', primary: '#1e293b', accent: '#38bdf8', knuckle: '#0f172a' };

    const makeOrientedGlove = (isLeft, xOffset, yawSign) => {
      const outer = new THREE.Group();
      const api = createGloveHand({
        isLeft,
        gloveId: id,
        scale: 1.28,
        gloveSkin: gloveCfg,
      });
      api.setGrip(0.28);
      api.group.rotation.z = Math.PI;
      outer.add(api.group);
      outer.position.set(xOffset, 0.02, 0);
      outer.rotation.set(0.22, yawSign * Math.PI * 0.40, 0);
      return outer;
    };

    _holder.add(makeOrientedGlove(false, -0.105, -1), makeOrientedGlove(true, 0.105, 1));

    const url = frameAndRender(new THREE.Vector3(0.15, 0.22, 1.0), new THREE.Vector3(0, 0.03, 0), 1.35) || fallback();
    clearHolder();
    _cache.set(key, url);
    return url;
  } catch {
    clearHolder();
    const url = fallback();
    _cache.set(key, url);
    return url;
  }
}

/**
 * Renders and caches a real 3D preview of an Operator / Hero skin (matching match & lobby).
 */
export function getAgentPreviewUrl(agentSkin, weaponId = null, gloveSkin = null) {
  const id = agentSkin?.id || 'default';
  const key = `agent:${id}:${weaponId || 'std'}:${gloveSkin?.id || 'std'}`;
  if (_cache.has(key)) return _cache.get(key);

  const pal = agentSkin?.palette || { suit: '#334155', visor: '#38bdf8' };
  const fallback = () => buildFallbackGradientUrl(pal.suit, pal.visor, agentSkin?.name || 'Operador');
  if (!isGokuGlbReady()) {
    preloadGokuGlb();
    return fallback();
  }

  if (!ensureRenderer()) {
    const url = fallback();
    _cache.set(key, url);
    return url;
  }

  try {
    clearHolder();
    const wId = weaponId || (agentSkin?.side === 'CT' ? 'm4a1' : 'akr');
    const op = mountSkinOnScene(
      _holder,
      null,
      agentSkin?.id || (agentSkin?.side === 'CT' ? 'ct_default_patrol' : 'tr_default_raider'),
      gloveSkin?.id || 'tactical_default',
      {
        team: agentSkin?.side === 'CT' ? 'CT' : 'T',
        agentSkin,
        gloveSkin,
        weaponId: wId,
        weaponSkinId: 0,
        isStatTrack: false,
      }
    );
    op.poseLobbyIdle?.(0);
    op.root.rotation.y = Math.PI + 0.34;

    const camDir = new THREE.Vector3(0.20, 0.10, 1.0);
    const targetBias = new THREE.Vector3(0, 0.0, 0);
    const fillScale = 1.15;

    const url = frameAndRender(camDir, targetBias, fillScale) || fallback();
    clearHolder();
    op.dispose?.();
    _cache.set(key, url);
    return url;
  } catch {
    clearHolder();
    const url = fallback();
    _cache.set(key, url);
    return url;
  }
}

/**
 * Renders and caches a 3D tactical loot crate preview for Shop Cases.
 */
export function getCasePreviewUrl(caseObj) {
  const id = caseObj?.id || 'case_default';
  const key = `case:${id}`;
  if (_cache.has(key)) return _cache.get(key);

  const fallback = () => buildFallbackGradientUrl('#1e293b', '#f59e0b', caseObj?.name || 'Caixa');
  if (!ensureRenderer()) {
    const url = fallback();
    _cache.set(key, url);
    return url;
  }

  try {
    clearHolder();

    let accentHex = '#f59e0b';
    let bodyHex = '#1e293b';
    if (id.includes('rgb')) {
      accentHex = '#22d3ee';
      bodyHex = '#172554';
    } else if (id.includes('storm')) {
      accentHex = '#a855f7';
      bodyHex = '#090b16';
    } else if (id.includes('thunder')) {
      accentHex = '#38bdf8';
      bodyHex = '#0c1b3a';
    } else if (id.includes('knife')) {
      accentHex = '#ff1744';
      bodyHex = '#260812';
    } else if (id.includes('criaturas')) {
      accentHex = '#84cc16';
      bodyHex = '#142612';
    } else if (id.includes('profissoes')) {
      accentHex = '#f97316';
      bodyHex = '#1e293b';
    } else if (id.includes('heroes')) {
      accentHex = '#ec407a';
      bodyHex = '#1f1635';
    } else if (id.includes('gloves')) {
      accentHex = '#22c55e';
      bodyHex = '#0f2419';
    } else if (id.includes('sniper')) {
      accentHex = '#facc15';
      bodyHex = '#292211';
    } else if (id.includes('cyber')) {
      accentHex = '#e040fb';
      bodyHex = '#18102e';
    }

    const crate = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.42, metalness: 0.55 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.82 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.5,
    });

    const createCrateBeveledBox = (w, h, d, bevel = 0.015) =>
      roundedBlock(w, h, d, Math.min(w, h) * 0.14, bevel);

    const base = new THREE.Mesh(createCrateBeveledBox(1.12, 0.54, 0.78, 0.024), bodyMat);
    base.position.y = -0.05;
    crate.add(base);

    const lid = new THREE.Mesh(createCrateBeveledBox(1.16, 0.16, 0.82, 0.02), trimMat);
    lid.position.y = 0.28;
    crate.add(lid);

    for (const sx of [-0.54, 0.54]) {
      for (const sz of [-0.37, 0.37]) {
        const post = new THREE.Mesh(createCrateBeveledBox(0.09, 0.68, 0.09, 0.014), trimMat);
        post.position.set(sx, 0.0, sz);
        crate.add(post);
      }
    }

    const bandF = new THREE.Mesh(createCrateBeveledBox(0.86, 0.055, 0.805, 0.01), glowMat);
    bandF.position.y = 0.16;
    crate.add(bandF);

    const bandS = new THREE.Mesh(createCrateBeveledBox(1.145, 0.055, 0.46, 0.01), glowMat);
    bandS.position.y = 0.16;
    crate.add(bandS);

    for (const lx of [-0.28, 0.28]) {
      const latch = new THREE.Mesh(createCrateBeveledBox(0.09, 0.17, 0.06, 0.012), glowMat);
      latch.position.set(lx, 0.19, 0.415);
      crate.add(latch);
    }

    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 6), glowMat);
    plate.position.set(0, 0.37, 0);
    crate.add(plate);

    crate.rotation.set(0.12, -0.58, 0.0);
    _holder.add(crate);

    const url = frameAndRender(new THREE.Vector3(0.25, 0.55, 1.0), new THREE.Vector3(0, 0.05, 0), 1.38) || fallback();
    clearHolder();
    _cache.set(key, url);
    return url;
  } catch {
    clearHolder();
    const url = fallback();
    _cache.set(key, url);
    return url;
  }
}

export function getKitPreviewUrl(kit, agentSkin, gloveSkin) {
  if (agentSkin) {
    return getAgentPreviewUrl(agentSkin, kit.side === 'CT' ? 'm4a1' : 'akr', gloveSkin);
  }
  const rConf = RARITY_CONFIG[kit?.rarity] || RARITY_CONFIG.Common;
  return buildFallbackGradientUrl('#1e293b', rConf.color, kit?.name || 'Kit');
}
