// ============================================================================
// fps-rig-ak47-fix.js (v3 - Foco total no rig do personagem, spawn imediato no
// Lobby e encaixe consistente para TODAS as armas: rifles, pistolas, facas)
// ============================================================================

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

export const ASSET_URLS = {
  character:
    'https://raw.githubusercontent.com/ea379304-afk/glbs/0b47231d573e91631386007a1b5ff74049bd0326/cyberpunk_character.glb',
  ak47Model:
    'https://raw.githubusercontent.com/ea379304-afk/glbs/3103e0a1cc815ed2151548e63a2cb8959d096475/ak_47.glb',
  ak47Animations:
    'https://raw.githubusercontent.com/ea379304-afk/glbs/d67cac8c5f99cb980b0f541255b706a9812a436c/ak47_reload_animation_-_free_download.glb',
};

const loader = new GLTFLoader();
const assetCache = new Map();

/**
 * Pré-carrega o personagem e a arma logo na inicialização do app/lobby
 * para eliminar a demora de segundos até o boneco aparecer na tela do lobby.
 */
export function preloadCoreAssets(extraUrls = []) {
  const urls = [
    ASSET_URLS.character,
    ASSET_URLS.ak47Model,
    ASSET_URLS.ak47Animations,
    ...extraUrls.filter(Boolean),
  ];
  return Promise.allSettled(urls.map((u) => loadGlbCached(u)));
}

export function loadGlbCached(url) {
  if (!url) return Promise.reject(new Error('URL do GLB vazia.'));
  if (assetCache.has(url)) {
    return assetCache.get(url);
  }
  const promise = new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        console.log('[GLB LOADED]', url, {
          animations: (gltf.animations || []).map((a) => a.name),
          sceneChildCount: gltf.scene ? gltf.scene.children.length : 0,
        });
        resolve(gltf);
      },
      undefined,
      (err) => {
        console.error('[GLB LOAD ERROR]', url, err);
        reject(err);
      }
    );
  });
  assetCache.set(url, promise);
  return promise;
}

/**
 * Clona materiais por instância para evitar contaminação entre skins/personagens.
 */
export function isolateMaterials(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.isMesh || obj.isSkinnedMesh) {
      obj.frustumCulled = false;
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((mat) => {
          const cloned = mat ? mat.clone() : new THREE.MeshStandardMaterial();
          cloned.needsUpdate = true;
          return cloned;
        });
      } else if (obj.material) {
        const cloned = obj.material.clone();
        cloned.needsUpdate = true;
        obj.material = cloned;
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

/**
 * Busca osso pelo nome considerando variações comuns em GLBs/Mixamo/FPS.
 */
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

/**
 * Remove offsets manuais acumulados (+=) que costumam desalinhar a mão e o
 * socket da arma durante a execução do AnimationMixer.
 */
export function resetManualBoneOffsets(root) {
  if (!root) return;
  const targetBones = ['hips', 'spine', 'chest', 'neck', 'shoulder', 'arm', 'forearm', 'hand'];
  root.traverse((obj) => {
    if (!obj.name) return;
    const lower = obj.name.toLowerCase();
    if (targetBones.some((t) => lower.includes(t))) {
      if (obj.userData) {
        delete obj.userData.manualSpinOffset;
        delete obj.userData.extraRotation;
      }
    }
  });
}

/**
 * Cria instância do personagem com rig padronizado para Lobby, 3ª pessoa,
 * bots e 1ª pessoa.
 */
export async function createCharacterInstance({
  mode = 'lobby', // 'lobby' | 'thirdPerson' | 'bot' | 'firstPerson'
  url = ASSET_URLS.character,
  tintHex = null,
} = {}) {
  const gltf = await loadGlbCached(url);
  const clonedScene = SkeletonUtils.clone(gltf.scene);

  isolateMaterials(clonedScene);
  resetManualBoneOffsets(clonedScene);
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
    'mixamorigrighthand',
    'righthand',
    'hand_r',
    'hand.r',
    'r_hand',
    'wrist_r',
  ]);

  const leftHandBone = findBoneByCandidates(clonedScene, [
    'mixamoriglefthand',
    'lefthand',
    'hand_l',
    'hand.l',
    'l_hand',
    'wrist_l',
  ]);

  // Socket principal na mão direita + suporte opcional para mão esquerda
  const weaponSocket = new THREE.Group();
  weaponSocket.name = 'weaponSocket_RightHand';

  const offHandSocket = new THREE.Group();
  offHandSocket.name = 'supportSocket_LeftHand';

  if (rightHandBone) {
    rightHandBone.add(weaponSocket);
  } else {
    console.warn('[RIG WARNING] Osso da mão direita não encontrado em:', clonedScene.name || 'character');
    clonedScene.add(weaponSocket);
  }

  if (leftHandBone) {
    leftHandBone.add(offHandSocket);
  }

  if (mode === 'firstPerson') {
    const hideKeywords = [
      'head',
      'neck',
      'hood',
      'capuz',
      'hair',
      'chest',
      'spine',
      'torso',
      'leg',
      'foot',
      'toe',
      'thigh',
      'calf',
    ];
    clonedScene.traverse((obj) => {
      if (!obj.isMesh && !obj.isSkinnedMesh) return;
      const lower = (obj.name || '').toLowerCase();
      if (hideKeywords.some((kw) => lower.includes(kw))) {
        obj.visible = false;
      }
    });
  }

  // Avança um passo inicial para o boneco já entrar montado e poseado no frame 1
  mixer.update(0.016);
  clonedScene.updateMatrixWorld(true);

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
      mixer.update(clampedDt);
    },
  };
}

/**
 * Presets de encaixe por modo E por categoria de arma (rifle, pistol, knife/melee).
 * Como o problema ocorre em rifles, pistolas e facas (ex.: Karambit), o ajuste
 * fica centralizado no rig/socket do personagem e na categoria da arma.
 */
export const WEAPON_SOCKET_PRESETS = {
  lobby: {
    rifle: {
      position: [0.12, 0.05, 0.24],
      rotation: [0.12, Math.PI / 2, 0.04],
      scale: 1.0,
    },
    pistol: {
      position: [0.1, 0.04, 0.2],
      rotation: [0.08, Math.PI / 2, 0.02],
      scale: 1.0,
    },
    knife: {
      position: [0.09, 0.03, 0.16],
      rotation: [0.05, Math.PI / 2, 0],
      scale: 1.0,
    },
  },
  firstPerson: {
    rifle: {
      position: [0.05, -0.02, 0.14],
      rotation: [-0.03, Math.PI / 2, 0.02],
      scale: 0.92,
    },
    pistol: {
      position: [0.05, -0.02, 0.13],
      rotation: [-0.02, Math.PI / 2, 0.02],
      scale: 0.92,
    },
    knife: {
      position: [0.06, -0.03, 0.12],
      rotation: [0.0, Math.PI / 2, 0.04],
      scale: 0.92,
    },
  },
  thirdPerson: {
    rifle: {
      position: [0.07, 0.04, 0.15],
      rotation: [0.05, Math.PI / 2, 0],
      scale: 1.0,
    },
    pistol: {
      position: [0.06, 0.03, 0.13],
      rotation: [0.04, Math.PI / 2, 0],
      scale: 1.0,
    },
    knife: {
      position: [0.05, 0.02, 0.11],
      rotation: [0.02, Math.PI / 2, 0],
      scale: 1.0,
    },
  },
};

export function resolveWeaponPreset(mode = 'thirdPerson', weaponCategory = 'rifle') {
  const modeGroup = WEAPON_SOCKET_PRESETS[mode] || WEAPON_SOCKET_PRESETS.thirdPerson;
  const cat = (weaponCategory || 'rifle').toLowerCase();
  return modeGroup[cat] || modeGroup.rifle;
}

/**
 * Anexa qualquer arma (AK-47, pistola, faca/karambit, etc.) ao rig do personagem
 * usando o preset do modo e da categoria da arma.
 */
export async function attachWeaponToRig(
  characterRig,
  {
    weaponName = 'weapon',
    weaponCategory = 'rifle', // 'rifle' | 'pistol' | 'knife'
    weaponUrl = ASSET_URLS.ak47Model,
    animationUrl = ASSET_URLS.ak47Animations,
    mode = 'thirdPerson', // 'lobby' | 'firstPerson' | 'thirdPerson'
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

  const loaders = [loadGlbCached(weaponUrl)];
  if (animationUrl) {
    loaders.push(loadGlbCached(animationUrl));
  }
  const [wGltf, aGltf] = await Promise.all(loaders);

  const weaponMesh = SkeletonUtils.clone(wGltf.scene);
  isolateMaterials(weaponMesh);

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

/**
 * Wrapper específico para manter compatibilidade com chamadas antigas da AK-47.
 */
export async function attachAk47ToHand(characterRig, options = {}) {
  return attachWeaponToRig(characterRig, {
    weaponName: 'ak47',
    weaponCategory: 'rifle',
    weaponUrl: ASSET_URLS.ak47Model,
    animationUrl: ASSET_URLS.ak47Animations,
    ...options,
  });
}

/**
 * Diagnóstico rápido da cena atual.
 */
export function auditSceneAndRigs(scene) {
  if (!scene) {
    console.warn('[AUDIT] Nenhuma cena passada.');
    return null;
  }
  const report = {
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

  console.log('[SCENE AUDIT REPORT]', report);
  return report;
}
