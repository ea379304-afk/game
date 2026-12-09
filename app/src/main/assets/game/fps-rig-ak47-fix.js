// ============================================================================
// fps-rig-ak47-fix.js (v11 - Purga total de personagens/agentes/skins/bots
// 3D legados, loja pendente apenas no operador atual, normalização completa
// de ossos/fibras/malha/escala/rotação e encaixe de arma sem inversão ou
// atravessamento no Lobby, 1ª pessoa e 3ª pessoa)
// ============================================================================

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export const ASSET_URLS = {
  character:
    'https://raw.githubusercontent.com/ea379304-afk/glbs/0b47231d573e91631386007a1b5ff74049bd0326/cyberpunk_character.glb',
  ak47Model:
    'https://raw.githubusercontent.com/ea379304-afk/glbs/3103e0a1cc815ed2151548e63a2cb8959d096475/ak_47.glb',
  ak47Animations:
    'https://raw.githubusercontent.com/ea379304-afk/glbs/d67cac8c5f99cb980b0f541255b706a9812a436c/ak47_reload_animation_-_free_download.glb',
};

// Apenas 1 operador novo ativo; demais skins/agentes/personagens ficam
// pendentes até serem adicionados manualmente um por um.
export const ACTIVE_CHARACTER_CATALOG = [
  {
    id: 'cyberpunk_operator_v1',
    name: 'Operador Novo Base',
    url: ASSET_URLS.character,
    status: 'active',
    inShop: false,
  },
];

export const SHOP_CHARACTER_STATE = {
  status: 'pending_single_operator',
  activeCharacterId: 'cyberpunk_operator_v1',
  pendingSkins: [],
  legacyCharactersPurged: true,
  legacyBotsPurged: true,
};

const loader = new GLTFLoader();
if (typeof loader.setCrossOrigin === 'function') {
  loader.setCrossOrigin('anonymous');
}
const assetCache = new Map();
const resolvedGlbCache = new Map();

const LEGACY_STORAGE_KEYS = [
  'legacyCharacters',
  'oldCharacters',
  'oldAgents',
  'legacyAgents',
  'oldSkins',
  'legacySkins',
  'oldBots',
  'legacyBots',
  'botModels',
  'shopCharacters',
  'shopSkins',
  'legacyRigs',
  'oldModels',
  'characterCatalogOld',
];

const LEGACY_NAME_TOKENS = [
  'legacy',
  'old_',
  '_old',
  'oldchar',
  'old_char',
  'oldagent',
  'old_agent',
  'oldskin',
  'old_skin',
  'oldbot',
  'old_bot',
  'bot_model',
  'botmodel',
  'placeholder_char',
  'placeholder_bot',
  'dummy_rig',
  'prev_rig',
  'cyberpunkimmediatefallback',
  'fpfallbackrightarm',
  'fpfallbackleftarm',
];

function isLegacyObjectName(name = '') {
  const lower = String(name).toLowerCase();
  if (!lower) return false;
  if (lower.includes('newoperator') || lower.includes('new_operator') || lower.includes('cyberpunkoperator')) {
    return false;
  }
  return LEGACY_NAME_TOKENS.some((tok) => lower.includes(tok));
}

function disposeObjectTree(obj) {
  if (!obj) return;
  obj.traverse((child) => {
    if (child.geometry && typeof child.geometry.dispose === 'function') {
      child.geometry.dispose();
    }
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (!m) continue;
        for (const prop of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
          if (m[prop] && typeof m[prop].dispose === 'function') {
            m[prop].dispose();
          }
        }
        if (typeof m.dispose === 'function') {
          m.dispose();
        }
      }
    }
  });
}

/**
 * Varre a cena inteira e estruturas globais/locais para remover qualquer
 * vestígio de personagens antigos, agentes, skins velhas e modelos 3D antigos
 * de bots, preservando a lógica de partida.
 */
export function purgeLegacyCharactersAndBots(scene = null) {
  const removedObjects = [];

  if (scene && typeof scene.traverse === 'function') {
    const candidates = [];
    scene.traverse((obj) => {
      if (
        isLegacyObjectName(obj.name) ||
        obj.userData?.isLegacyCharacter ||
        obj.userData?.isLegacyBot ||
        obj.userData?.isLegacyFallback
      ) {
        candidates.push(obj);
      }
    });
    for (const obj of candidates) {
      removedObjects.push(obj.name || '(sem_nome)');
      if (obj.parent) {
        obj.parent.remove(obj);
      }
      disposeObjectTree(obj);
    }
  }

  try {
    if (typeof window !== 'undefined') {
      const globalKeysToDelete = [
        '__LEGACY_CHARACTERS__',
        '__OLD_CHARACTERS__',
        '__LEGACY_AGENTS__',
        '__OLD_AGENTS__',
        '__OLD_SKINS__',
        '__LEGACY_SKINS__',
        '__LEGACY_BOTS__',
        '__OLD_BOTS__',
        '__BOT_3D_MODELS__',
        '__SHOP_OLD_CHARACTERS__',
        '__LEGACY_RIGS__',
      ];
      for (const gk of globalKeysToDelete) {
        if (gk in window) {
          delete window[gk];
        }
      }
      window.__ACTIVE_ONLY_CHARACTER_ID__ = 'cyberpunk_operator_v1';
      window.__SHOP_PENDING_SINGLE_OPERATOR__ = { ...SHOP_CHARACTER_STATE };

      if (window.localStorage) {
        for (const key of LEGACY_STORAGE_KEYS) {
          window.localStorage.removeItem(key);
        }
      }
      if (window.sessionStorage) {
        for (const key of LEGACY_STORAGE_KEYS) {
          window.sessionStorage.removeItem(key);
        }
      }
    }
  } catch (_) {
    // Ignora restrições de ambiente do navegador
  }

  return {
    removedObjects,
    activeCatalog: [...ACTIVE_CHARACTER_CATALOG],
    shopState: { ...SHOP_CHARACTER_STATE },
  };
}

export function preloadCoreAssets(extraUrls = []) {
  purgeLegacyCharactersAndBots();
  const urls = [
    ASSET_URLS.character,
    ASSET_URLS.ak47Model,
    ASSET_URLS.ak47Animations,
    ...extraUrls.filter(Boolean),
  ];
  return Promise.allSettled(urls.map((u) => loadGlbCached(u)));
}

export function loadGlbCached(url, timeoutMs = 15000) {
  if (!url) return Promise.reject(new Error('URL do GLB vazia.'));
  if (resolvedGlbCache.has(url)) {
    return Promise.resolve(resolvedGlbCache.get(url));
  }
  if (assetCache.has(url)) {
    return assetCache.get(url);
  }
  const promise = new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        assetCache.delete(url);
        console.warn('[GLB TIMEOUT]', url);
        reject(new Error(`Timeout ao carregar GLB: ${url}`));
      }
    }, timeoutMs);

    loader.load(
      url,
      (gltf) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolvedGlbCache.set(url, gltf);
        console.log('[GLB LOADED]', url, {
          animations: (gltf.animations || []).map((a) => a.name),
          sceneChildCount: gltf.scene ? gltf.scene.children.length : 0,
        });
        resolve(gltf);
      },
      undefined,
      (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        assetCache.delete(url);
        console.error('[GLB LOAD ERROR]', url, err);
        reject(err);
      }
    );
  });
  assetCache.set(url, promise);
  return promise;
}

/**
 * Isola materiais por instância e corrige inversão de escala negativa
 * (evitando faces/fibras viradas pelo avesso ou com brilho/cor herdada errada).
 */
export function isolateMaterials(root, { preserveOriginalColors = true } = {}) {
  if (!root) return;
  root.updateMatrixWorld(true);
  const worldScale = new THREE.Vector3();

  root.traverse((obj) => {
    if (obj.isMesh || obj.isSkinnedMesh) {
      obj.frustumCulled = false;

      obj.getWorldScale(worldScale);
      const isMirrored = worldScale.x * worldScale.y * worldScale.z < 0;
      const hasVertexColors = Boolean(obj.geometry?.attributes?.color);

      const cloneMat = (mat) => {
        const cloned = mat ? mat.clone() : new THREE.MeshStandardMaterial();
        cloned.visible = true;
        if (isMirrored || cloned.side === THREE.FrontSide) {
          cloned.side = THREE.DoubleSide;
        }
        if (!hasVertexColors || cloned.vertexColors === undefined) {
          cloned.vertexColors = false;
        }
        if (!cloned.transparent || (typeof cloned.opacity === 'number' && cloned.opacity <= 0.01)) {
          cloned.opacity = 1;
        }
        if (cloned.alphaTest > 0) cloned.depthWrite = true;
        if (preserveOriginalColors) {
          cloned.userData = { ...(mat?.userData || {}), sharedMat: false };
        }
        cloned.needsUpdate = true;
        return cloned;
      };

      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map(cloneMat);
      } else if (obj.material) {
        obj.material = cloneMat(obj.material);
      }
    }
  });
}

export function applyCleanTint(root, hexColor = null, emissiveHex = 0x000000, emissiveIntensity = 0) {
  if (!root) return;
  isolateMaterials(root);
  root.traverse((obj) => {
    if (!obj.isMesh && !obj.isSkinnedMesh) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat) continue;
      if (hexColor !== null && hexColor !== undefined && mat.color) {
        mat.color.setHex(hexColor);
      }
      if ('emissive' in mat && mat.emissive) {
        mat.emissive.setHex(emissiveHex);
        if ('emissiveIntensity' in mat) {
          mat.emissiveIntensity = emissiveIntensity;
        }
      }
      mat.needsUpdate = true;
    }
  });
}

export function findBoneByCandidates(root, candidates = []) {
  if (!root) return null;
  const normalizedTargets = candidates.map((s) => s.toLowerCase());
  let exactMatch = null;
  let partialMatch = null;

  root.traverse((obj) => {
    if (!obj.name) return;
    const lower = obj.name.toLowerCase();
    if (normalizedTargets.includes(lower)) {
      exactMatch = obj;
    } else if (!partialMatch && normalizedTargets.some((t) => lower.includes(t))) {
      partialMatch = obj;
    }
  });

  return exactMatch || partialMatch;
}

const TARGET_BONE_KEYWORDS = [
  'hips',
  'pelvis',
  'spine',
  'chest',
  'neck',
  'head',
  'clavicle',
  'shoulder',
  'upperarm',
  'arm',
  'forearm',
  'lowerarm',
  'wrist',
  'hand',
  'finger',
  'thumb',
  'index',
  'middle',
  'ring',
  'pinky',
];

const LIMB_SCALE_KEYWORDS = [
  'clavicle',
  'shoulder',
  'upperarm',
  'arm',
  'forearm',
  'lowerarm',
  'wrist',
  'hand',
  'finger',
  'thumb',
  'index',
  'middle',
  'ring',
  'pinky',
];

function enforcePositiveScaleOnNode(obj) {
  if (!obj || !obj.scale) return;
  if (obj.scale.x < 0) obj.scale.x = Math.abs(obj.scale.x);
  if (obj.scale.y < 0) obj.scale.y = Math.abs(obj.scale.y);
  if (obj.scale.z < 0) obj.scale.z = Math.abs(obj.scale.z);
}

/**
 * Limpa desvios manuais residuais nos ossos do tronco, braços, antebraços,
 * pulsos, mãos e dedos para não torcer nem esticar fibras da malha.
 */
export function resetManualBoneOffsets(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.isMesh || obj.isSkinnedMesh) {
      obj.frustumCulled = false;
    }
    if (!obj.name) return;
    const lower = obj.name.toLowerCase();
    if (TARGET_BONE_KEYWORDS.some((t) => lower.includes(t))) {
      if (obj.userData) {
        delete obj.userData.manualSpinOffset;
        delete obj.userData.extraRotation;
        delete obj.userData.ikOffset;
        delete obj.userData.handTwist;
        delete obj.userData.boneOverride;
        delete obj.userData.twistOffset;
      }
      if (LIMB_SCALE_KEYWORDS.some((t) => lower.includes(t))) {
        enforcePositiveScaleOnNode(obj);
      }
    }
  });
}

/**
 * Estabiliza os ossos do braço/mão esquerda para evitar torção excessiva
 * ou escala negativa no Lobby e na partida.
 */
export function stabilizeLeftArmRig(root) {
  if (!root) return;
  const leftNodes = [
    findBoneByCandidates(root, ['l clavicle', 'mixamorigleftshoulder', 'leftshoulder', 'shoulder_l', 'clavicle_l']),
    findBoneByCandidates(root, ['l upperarm', 'mixamorigleftarm', 'leftarm', 'upperarm_l', 'arm_l', 'l_arm']),
    findBoneByCandidates(root, ['l forearm_029', 'l forearm_015', 'mixamorigleftforearm', 'leftforearm', 'forearm_l', 'lowerarm_l', 'l_forearm', 'l forearm']),
    findBoneByCandidates(root, ['l hand_030', 'l hand_016', 'mixamoriglefthand', 'lefthand', 'hand_l', 'hand.l', 'l_hand', 'l hand', 'wrist_l']),
  ];
  for (const node of leftNodes) {
    if (!node) continue;
    enforcePositiveScaleOnNode(node);
    if (node.userData) {
      delete node.userData.twistOffset;
      delete node.userData.manualSpinOffset;
    }
  }
  root.traverse((obj) => {
    if (obj.isMesh || obj.isSkinnedMesh) {
      obj.frustumCulled = false;
    }
    if (!obj.name) return;
    const lower = obj.name.toLowerCase();
    if (
      lower.includes('finger') ||
      lower.includes('thumb') ||
      lower.includes('index') ||
      lower.includes('middle') ||
      lower.includes('ring') ||
      lower.includes('pinky')
    ) {
      enforcePositiveScaleOnNode(obj);
    }
  });
}

const _fixHandEuler = new THREE.Euler();
const _fixHandDeltaQ = new THREE.Quaternion();

/**
 * Normaliza escala positiva e orientação de braços, antebraços, pulsos, mãos e
 * dedos usando composição relativa ao repouso (sem acúmulo de spin entre quadros).
 */
export function normalizeLimbAndHandFibers(root, mode = 'lobby') {
  if (!root) return;

  const limbAndHandBones = [
    findBoneByCandidates(root, ['r clavicle', 'mixamorigrightshoulder', 'rightshoulder', 'shoulder_r', 'clavicle_r']),
    findBoneByCandidates(root, ['l clavicle', 'mixamorigleftshoulder', 'leftshoulder', 'shoulder_l', 'clavicle_l']),
    findBoneByCandidates(root, ['r upperarm', 'mixamorigrightarm', 'rightarm', 'upperarm_r', 'arm_r', 'r_arm']),
    findBoneByCandidates(root, ['l upperarm', 'mixamorigleftarm', 'leftarm', 'upperarm_l', 'arm_l', 'l_arm']),
    findBoneByCandidates(root, ['r forearm_010', 'mixamorigrightforearm', 'rightforearm', 'forearm_r', 'lowerarm_r', 'r_forearm', 'r forearm']),
    findBoneByCandidates(root, ['l forearm_029', 'l forearm_015', 'mixamorigleftforearm', 'leftforearm', 'forearm_l', 'lowerarm_l', 'l_forearm', 'l forearm']),
    findBoneByCandidates(root, ['r hand_011', 'mixamorigrighthand', 'righthand', 'hand_r', 'hand.r', 'r_hand', 'r hand', 'wrist_r']),
    findBoneByCandidates(root, ['l hand_030', 'l hand_016', 'mixamoriglefthand', 'lefthand', 'hand_l', 'hand.l', 'l_hand', 'l hand', 'wrist_l']),
  ];

  for (const bone of limbAndHandBones) {
    if (!bone) continue;
    enforcePositiveScaleOnNode(bone);
  }

  // Garante que dedos, punhos, braços e malhas permaneçam com escala positiva e frustumCulled=false
  root.traverse((obj) => {
    if (obj.isMesh || obj.isSkinnedMesh) {
      obj.frustumCulled = false;
    }
    if (!obj.name) return;
    const lower = obj.name.toLowerCase();
    if (LIMB_SCALE_KEYWORDS.some((kw) => lower.includes(kw))) {
      enforcePositiveScaleOnNode(obj);
    }
  });

  const rightHand = limbAndHandBones[6];
  const leftHand = limbAndHandBones[7];

  const applySafeHandCorrection = (bone, ry, rz) => {
    if (!bone) return;
    bone.userData = bone.userData || {};
    if (!bone.userData._fixRestQuat) {
      bone.userData._fixRestQuat = bone.quaternion.clone();
    }
    _fixHandEuler.set(0, ry, rz, 'XYZ');
    _fixHandDeltaQ.setFromEuler(_fixHandEuler);
    bone.quaternion.copy(bone.userData._fixRestQuat).multiply(_fixHandDeltaQ).normalize();
  };

  if (rightHand) {
    applySafeHandCorrection(
      rightHand,
      mode === 'firstPerson' ? 0.35 : 0.28,
      mode === 'firstPerson' ? -0.25 : -0.18
    );
  }

  if (leftHand) {
    applySafeHandCorrection(
      leftHand,
      mode === 'firstPerson' ? -0.42 : -0.36,
      mode === 'firstPerson' ? 0.30 : 0.24
    );
  }
}

export function fixHandsOrientation(root, mode = 'lobby') {
  normalizeLimbAndHandFibers(root, mode);
}

function findWeaponGripNode(weaponRoot) {
  if (!weaponRoot) return null;
  const gripKeywords = ['grip', 'handle', 'hand_r', 'r_hand', 'socket', 'mount', 'hold'];
  let found = null;
  weaponRoot.traverse((obj) => {
    if (found || !obj.name) return;
    const lower = obj.name.toLowerCase();
    if (gripKeywords.some((kw) => lower.includes(kw))) {
      found = obj;
    }
  });
  return found;
}

/**
 * Centraliza a empunhadura no eixo da arma mantendo cano, carregador e coronha
 * completos na tela (evita mostrar só a coronha ou virar a arma ao contrário).
 */
export function alignWeaponToGrip(weaponMesh, weaponCategory = 'rifle') {
  if (!weaponMesh) return;
  weaponMesh.position.set(0, 0, 0);
  weaponMesh.rotation.set(0, 0, 0);
  weaponMesh.scale.set(
    Math.abs(weaponMesh.scale.x) || 1,
    Math.abs(weaponMesh.scale.y) || 1,
    Math.abs(weaponMesh.scale.z) || 1
  );
  weaponMesh.updateMatrixWorld(true);

  const gripNode = findWeaponGripNode(weaponMesh);
  if (gripNode) {
    const gripWorldPos = new THREE.Vector3();
    gripNode.getWorldPosition(gripWorldPos);
    const localGrip = weaponMesh.worldToLocal(gripWorldPos.clone());
    weaponMesh.position.sub(localGrip);
    weaponMesh.updateMatrixWorld(true);
    return;
  }

  const box = new THREE.Box3().setFromObject(weaponMesh);
  if (!box.isEmpty()) {
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);

    const cat = (weaponCategory || 'rifle').toLowerCase();
    const backOffset = cat === 'knife' ? size.z * 0.04 : size.z * 0.08;
    const downOffset = cat === 'knife' ? size.y * 0.02 : size.y * 0.04;

    weaponMesh.position.set(
      -center.x,
      -(center.y - downOffset),
      -(center.z - backOffset)
    );
    weaponMesh.updateMatrixWorld(true);
  }
}

function normalizeLobbyTransform(root) {
  if (!root) return;
  root.visible = true;
  root.traverse((obj) => {
    obj.visible = true;
    if (obj.isMesh || obj.isSkinnedMesh) {
      obj.frustumCulled = false;
    }
  });
  root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(root);
  if (!box.isEmpty()) {
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);
    if (maxDim > 0 && (maxDim < 0.3 || maxDim > 10)) {
      const targetScale = 1.8 / size.y;
      if (Number.isFinite(targetScale) && targetScale > 0) {
        root.scale.multiplyScalar(targetScale);
        root.updateMatrixWorld(true);
      }
    }
    const afterBox = new THREE.Box3().setFromObject(root);
    if (!afterBox.isEmpty() && Math.abs(afterBox.min.y) > 25) {
      root.position.y -= afterBox.min.y;
      root.updateMatrixWorld(true);
    }
  }
}

function protectFirstPersonViewmodel(root) {
  if (!root) return;
  root.visible = true;
  root.traverse((obj) => {
    if (!obj.isMesh && !obj.isSkinnedMesh) return;
    const lower = (obj.name || '').toLowerCase();
    const isBodyOrHead =
      lower.includes('head') ||
      lower.includes('neck') ||
      lower.includes('hood') ||
      lower.includes('capuz') ||
      lower.includes('hair') ||
      lower.includes('leg') ||
      lower.includes('foot') ||
      lower.includes('toe') ||
      lower.includes('thigh') ||
      lower.includes('calf');

    obj.visible = !isBodyOrHead;
    obj.frustumCulled = false;
  });
}

function createEmptyOperatorAnchor(mode = 'lobby') {
  const group = new THREE.Group();
  group.name = `newOperator_${mode}_pending`;

  const rightHandBone = new THREE.Group();
  rightHandBone.name = 'Operator_RightHandSocketAnchor';
  rightHandBone.position.set(0.32, 1.05, 0.14);
  group.add(rightHandBone);

  const leftHandBone = new THREE.Group();
  leftHandBone.name = 'Operator_LeftHandSocketAnchor';
  leftHandBone.position.set(-0.32, 1.05, 0.14);
  group.add(leftHandBone);

  const weaponSocket = new THREE.Group();
  weaponSocket.name = 'weaponSocket_RightHand';
  rightHandBone.add(weaponSocket);

  const offHandSocket = new THREE.Group();
  offHandSocket.name = 'supportSocket_LeftHand';
  leftHandBone.add(offHandSocket);

  const mixer = new THREE.AnimationMixer(group);

  return {
    root: group,
    mixer,
    actions: {},
    rightHandBone,
    leftHandBone,
    weaponSocket,
    offHandSocket,
    isFallback: true,
    update(dt) {
      mixer.update(Math.min(Math.max(dt || 0, 0), 0.05));
    },
  };
}

export async function createCharacterInstance({
  mode = 'lobby',
  url = ASSET_URLS.character,
  tintHex = null,
  camera = null,
  scene = null,
} = {}) {
  purgeLegacyCharactersAndBots(scene);

  let gltf = null;
  try {
    gltf = await loadGlbCached(url);
  } catch (err) {
    console.warn('[CHARACTER LOAD] Aguardando GLB do novo operador:', err?.message || err);
    const anchor = createEmptyOperatorAnchor(mode);
    if (scene && !anchor.root.parent) {
      scene.add(anchor.root);
    }
    return anchor;
  }

  const clonedScene = SkeletonUtils.clone(gltf.scene);
  clonedScene.name = `newOperator_${mode}`;

  resetManualBoneOffsets(clonedScene);
  stabilizeLeftArmRig(clonedScene);
  isolateMaterials(clonedScene);
  if (tintHex !== null) {
    applyCleanTint(clonedScene, tintHex);
  }

  const mixer = new THREE.AnimationMixer(clonedScene);
  const actions = {};
  for (const clip of gltf.animations || []) {
    const action = mixer.clipAction(clip);
    actions[clip.name.toLowerCase()] = action;
  }

  const defaultKey =
    Object.keys(actions).find((k) => k.includes('idle')) || Object.keys(actions)[0];
  if (defaultKey) {
    actions[defaultKey].reset().setLoop(THREE.LoopRepeat, Infinity).play();
  }

  const rightHandBone = findBoneByCandidates(clonedScene, [
    'r hand_011',
    'mixamorigrighthand',
    'righthand',
    'hand_r',
    'hand.r',
    'r_hand',
    'wrist_r',
  ]);

  const leftHandBone = findBoneByCandidates(clonedScene, [
    'l hand_030',
    'l hand_016',
    'mixamoriglefthand',
    'lefthand',
    'hand_l',
    'hand.l',
    'l_hand',
    'wrist_l',
  ]);

  const weaponSocket = new THREE.Group();
  weaponSocket.name = 'weaponSocket_RightHand';

  const offHandSocket = new THREE.Group();
  offHandSocket.name = 'supportSocket_LeftHand';

  if (rightHandBone) {
    rightHandBone.add(weaponSocket);
  } else if (mode === 'firstPerson' && camera) {
    const fpsAnchor = new THREE.Group();
    fpsAnchor.name = 'fpsFallbackCameraAnchor';
    fpsAnchor.position.set(0.24, -0.22, -0.45);
    camera.add(fpsAnchor);
    fpsAnchor.add(weaponSocket);
  } else {
    console.warn('[RIG WARNING] Osso da mão direita não encontrado em:', clonedScene.name || 'character');
    clonedScene.add(weaponSocket);
  }

  if (leftHandBone) {
    leftHandBone.add(offHandSocket);
  }

  if (mode === 'firstPerson') {
    protectFirstPersonViewmodel(clonedScene);
  } else if (mode === 'lobby') {
    normalizeLobbyTransform(clonedScene);
  }

  clonedScene.visible = true;
  clonedScene.traverse((obj) => {
    if (obj.isMesh || obj.isSkinnedMesh) {
      obj.frustumCulled = false;
    }
  });
  mixer.update(0.016);
  normalizeLimbAndHandFibers(clonedScene, mode);
  clonedScene.updateMatrixWorld(true);

  if (scene && !clonedScene.parent) {
    scene.add(clonedScene);
  }

  return {
    root: clonedScene,
    mixer,
    actions,
    rightHandBone,
    leftHandBone,
    weaponSocket,
    offHandSocket,
    update(dt) {
      const clampedDt = Math.min(Math.max(dt || 0, 0), 0.05);
      resetManualBoneOffsets(clonedScene);
      stabilizeLeftArmRig(clonedScene);
      mixer.update(clampedDt);
      normalizeLimbAndHandFibers(clonedScene, mode);
      if (mode === 'firstPerson') {
        protectFirstPersonViewmodel(clonedScene);
      } else if (mode === 'lobby') {
        clonedScene.visible = true;
      }
    },
  };
}

export const createSafeCharacterRig = createCharacterInstance;

export const WEAPON_SOCKET_PRESETS = {
  lobby: {
    rifle: {
      position: [0.3, 0.08, 0.46],
      rotation: [0.06, Math.PI / 2, 0.05],
      scale: 0.94,
    },
    pistol: {
      position: [0.19, 0.06, 0.32],
      rotation: [0.04, Math.PI / 2, 0.03],
      scale: 0.94,
    },
    knife: {
      position: [0.16, 0.05, 0.25],
      rotation: [0.04, Math.PI / 2, 0.06],
      scale: 0.96,
    },
  },
  firstPerson: {
    rifle: {
      position: [0.04, -0.02, 0.18],
      rotation: [0.0, Math.PI / 2, 0.02],
      scale: 0.86,
    },
    pistol: {
      position: [0.03, -0.02, 0.14],
      rotation: [0.0, Math.PI / 2, 0.02],
      scale: 0.86,
    },
    knife: {
      position: [0.03, 0.04, 0.14],
      rotation: [-0.12, Math.PI / 2, 0.12],
      scale: 0.94,
    },
  },
  thirdPerson: {
    rifle: {
      position: [0.18, 0.07, 0.32],
      rotation: [0.04, Math.PI / 2, 0.04],
      scale: 0.94,
    },
    pistol: {
      position: [0.13, 0.05, 0.24],
      rotation: [0.03, Math.PI / 2, 0.03],
      scale: 0.94,
    },
    knife: {
      position: [0.11, 0.04, 0.19],
      rotation: [0.02, Math.PI / 2, 0.04],
      scale: 0.94,
    },
  },
};

export function resolveWeaponPreset(mode = 'thirdPerson', weaponCategory = 'rifle') {
  const modeGroup = WEAPON_SOCKET_PRESETS[mode] || WEAPON_SOCKET_PRESETS.thirdPerson;
  const cat = (weaponCategory || 'rifle').toLowerCase();
  return modeGroup[cat] || modeGroup.rifle;
}

export async function attachWeaponToRig(
  characterRig,
  {
    weaponName = 'weapon',
    weaponCategory = 'rifle',
    weaponUrl = ASSET_URLS.ak47Model,
    animationUrl = ASSET_URLS.ak47Animations,
    mode = 'thirdPerson',
    isLobby = false,
    socketPosition,
    socketRotation,
    socketScale,
  } = {}
) {
  if (!characterRig || !characterRig.weaponSocket) {
    throw new Error('characterRig.weaponSocket inválido.');
  }

  const resolvedMode = isLobby ? 'lobby' : mode;
  const preset = resolveWeaponPreset(resolvedMode, weaponCategory);

  const finalPos = socketPosition || preset.position;
  const finalRot = socketRotation || preset.rotation;
  const finalScale = socketScale ?? preset.scale;

  while (characterRig.weaponSocket.children.length > 0) {
    characterRig.weaponSocket.remove(characterRig.weaponSocket.children[0]);
  }

  let wGltf = null;
  let aGltf = null;
  try {
    const loaders = [loadGlbCached(weaponUrl)];
    if (animationUrl) {
      loaders.push(loadGlbCached(animationUrl));
    }
    const results = await Promise.allSettled(loaders);
    if (results[0]?.status === 'fulfilled') wGltf = results[0].value;
    if (results[1]?.status === 'fulfilled') aGltf = results[1].value;
  } catch (_) {
    // Ignora erro de rede para não travar o spawn do rig
  }

  if (!wGltf || !wGltf.scene) {
    const placeholder = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.14, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.5 })
    );
    placeholder.name = `${weaponName}_placeholder`;
    placeholder.frustumCulled = false;
    characterRig.weaponSocket.add(placeholder);
    return {
      mode: resolvedMode,
      weaponCategory,
      weaponPivot: placeholder,
      weaponMesh: placeholder,
      weaponMixer: null,
      weaponActions: {},
      playWeaponState() {},
      update() {},
    };
  }

  const weaponMesh = SkeletonUtils.clone(wGltf.scene);
  weaponMesh.visible = true;
  weaponMesh.traverse((obj) => {
    if (obj.isMesh || obj.isSkinnedMesh) {
      obj.visible = true;
      obj.frustumCulled = false;
    }
  });
  isolateMaterials(weaponMesh);
  alignWeaponToGrip(weaponMesh, weaponCategory);

  const weaponPivot = new THREE.Group();
  weaponPivot.name = `${weaponName}_${weaponCategory}_pivot_${resolvedMode}`;
  weaponPivot.position.set(finalPos[0], finalPos[1], finalPos[2]);
  weaponPivot.rotation.set(finalRot[0], finalRot[1], finalRot[2]);
  weaponPivot.scale.setScalar(finalScale);
  weaponPivot.add(weaponMesh);

  characterRig.weaponSocket.add(weaponPivot);
  characterRig.root.updateMatrixWorld(true);

  const weaponMixer = new THREE.AnimationMixer(weaponMesh);
  const clipSources = [...(wGltf.animations || []), ...(aGltf?.animations || [])];
  const weaponActions = {};

  for (const clip of clipSources) {
    const action = weaponMixer.clipAction(clip);
    weaponActions[clip.name.toLowerCase()] = action;
  }

  const playWeaponState = (stateName = 'idle') => {
    const key = Object.keys(weaponActions).find((k) => k.includes(stateName.toLowerCase()));
    if (!key) return null;
    Object.values(weaponActions).forEach((act) => {
      if (act !== weaponActions[key]) act.fadeOut(0.12);
    });
    const targetAction = weaponActions[key];
    targetAction.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(0.12).play();
    return targetAction;
  };

  playWeaponState('idle');

  return {
    mode: resolvedMode,
    weaponCategory,
    weaponPivot,
    weaponMesh,
    weaponMixer,
    weaponActions,
    playWeaponState,
    update(dt) {
      const clampedDt = Math.min(Math.max(dt || 0, 0), 0.05);
      weaponMixer.update(clampedDt);
    },
  };
}

export const attachWeaponWithAnimation = attachWeaponToRig;

export async function attachAk47ToHand(characterRig, options = {}) {
  return attachWeaponToRig(characterRig, {
    weaponName: 'ak47',
    weaponCategory: 'rifle',
    weaponUrl: ASSET_URLS.ak47Model,
    animationUrl: ASSET_URLS.ak47Animations,
    ...options,
  });
}

export function auditSceneAndRigs(scene, label = 'SCENE') {
  if (!scene) {
    console.warn('[AUDIT] Nenhuma cena passada.');
    return null;
  }
  const report = {
    label,
    skinnedMeshes: [],
    potentialHandOrWeaponNodes: [],
  };

  scene.traverse((obj) => {
    if (obj.isSkinnedMesh) {
      report.skinnedMeshes.push({
        name: obj.name || '(sem nome)',
        visible: obj.visible,
        boneCount: obj.skeleton ? obj.skeleton.bones.length : 0,
      });
    }
    const lower = (obj.name || '').toLowerCase();
    if (
      lower.includes('hand') ||
      lower.includes('mao') ||
      lower.includes('weapon') ||
      lower.includes('ak') ||
      lower.includes('socket') ||
      lower.includes('glove') ||
      lower.includes('luva')
    ) {
      report.potentialHandOrWeaponNodes.push({
        name: obj.name,
        type: obj.type,
        visible: obj.visible,
        parent: obj.parent ? obj.parent.name : null,
      });
    }
  });

  console.log(`[SCENE AUDIT REPORT: ${label}]`, report);
  return report;
}
