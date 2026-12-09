// ============================================================================
// fps-rig-ak47-fix.js (v2 - Refinamento de enquadramento, mãos e Lobby)
// Módulo de integração para:
// - cyberpunk_character.glb (Lobby, 3ª pessoa, bots e viewmodel 1ª pessoa)
// - ak_47.glb (modelo 3D da AK-47 substituindo o antigo)
// - ak47_reload_animation_-_free_download.glb (clipes de animação da AK-47)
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

export function loadGlbCached(url) {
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
 * Clona materiais por instância para evitar que uma skin ou highlight de um
 * personagem/bot contamine outro ou deixe partes com cor residual.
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

/**
 * Aplica cor/skin de forma isolada e limpa sobre o clone do personagem.
 */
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
 * Localiza o osso mais provável pelo padrão de nomes (Mixamo, glTF, FPS rigs).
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
 * Remove qualquer rotação manual acumulada (+=) conhecida que possa estar
 * rodando sobre ossos do tronco, pescoço ou braços durante o uso do mixer.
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
 * Cria uma instância isolada do personagem com AnimationMixer próprio e
 * um `weaponSocket` preso ao osso da mão direita.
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

  const weaponSocket = new THREE.Group();
  weaponSocket.name = 'weaponSocket_RightHand';

  if (rightHandBone) {
    rightHandBone.add(weaponSocket);
  } else {
    console.warn('[RIG WARNING] Osso da mão direita não encontrado em:', clonedScene.name || 'character');
    clonedScene.add(weaponSocket);
  }

  // Em 1ª pessoa, esconde cabeça, capuz, tronco e pernas para manter o campo
  // de visão limpo e evitar que o corpo invada a tela.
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

  return {
    root: clonedScene,
    mixer,
    actions,
    rightHandBone,
    leftHandBone,
    weaponSocket,
    update(dt) {
      const clampedDt = Math.min(Math.max(dt || 0, 0), 0.05);
      mixer.update(clampedDt);
    },
  };
}

/**
 * Configura o encaixe da AK-47 no `weaponSocket` com perfis separados para:
 * - Lobby: arma projetada para fora/frente do corpo, sem ficar enterrada no torso
 * - Primeira pessoa (viewmodel): enquadramento lateral/inferior limpo sem bloquear o centro da mira
 * - Terceira pessoa / bots: alinhamento na mão sem atravessar o peito
 */
export const WEAPON_SOCKET_PRESETS = {
  lobby: {
    position: [0.06, 0.04, 0.14],
    rotation: [0.18, Math.PI / 2, 0.05],
    scale: 1.0,
  },
  firstPerson: {
    position: [0.04, -0.02, 0.12],
    rotation: [-0.04, Math.PI / 2, 0.02],
    scale: 0.92,
  },
  thirdPerson: {
    position: [0.04, 0.03, 0.09],
    rotation: [0.05, Math.PI / 2, 0],
    scale: 1.0,
  },
};

export async function attachAk47ToHand(
  characterRig,
  {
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
  const preset = WEAPON_SOCKET_PRESETS[resolvedMode] || WEAPON_SOCKET_PRESETS.thirdPerson;

  const finalPos = socketPosition || preset.position;
  const finalRot = socketRotation || preset.rotation;
  const finalScale = socketScale ?? preset.scale;

  while (characterRig.weaponSocket.children.length > 0) {
    characterRig.weaponSocket.remove(characterRig.weaponSocket.children[0]);
  }

  const [akGltf, animGltf] = await Promise.all([
    loadGlbCached(ASSET_URLS.ak47Model),
    loadGlbCached(ASSET_URLS.ak47Animations),
  ]);

  const weaponMesh = SkeletonUtils.clone(akGltf.scene);
  isolateMaterials(weaponMesh);

  const weaponPivot = new THREE.Group();
  weaponPivot.name = `ak47_pivot_${resolvedMode}`;
  weaponPivot.position.set(finalPos[0], finalPos[1], finalPos[2]);
  weaponPivot.rotation.set(finalRot[0], finalRot[1], finalRot[2]);
  weaponPivot.scale.setScalar(finalScale);
  weaponPivot.add(weaponMesh);

  characterRig.weaponSocket.add(weaponPivot);

  const weaponMixer = new THREE.AnimationMixer(weaponMesh);
  const clipSources = [...(akGltf.animations || []), ...(animGltf.animations || [])];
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
 * Helper reutilizável para futuras armas/skins: aplica o mesmo padrão isolado
 * (clonagem de esqueleto e materiais + mixer próprio + preset de encaixe)
 * a qualquer novo `.glb` de arma e animação.
 */
export async function attachWeaponWithAnimation(
  characterRig,
  {
    weaponName = 'weapon',
    weaponUrl,
    animationUrl,
    mode = 'thirdPerson',
    socketPosition,
    socketRotation,
    socketScale,
  }
) {
  if (!characterRig || !characterRig.weaponSocket) {
    throw new Error('characterRig.weaponSocket inválido.');
  }

  const preset = WEAPON_SOCKET_PRESETS[mode] || WEAPON_SOCKET_PRESETS.thirdPerson;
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
  weaponPivot.name = `${weaponName}_pivot_${mode}`;
  weaponPivot.position.set(finalPos[0], finalPos[1], finalPos[2]);
  weaponPivot.rotation.set(finalRot[0], finalRot[1], finalRot[2]);
  weaponPivot.scale.setScalar(finalScale);
  weaponPivot.add(weaponMesh);

  characterRig.weaponSocket.add(weaponPivot);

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
    mode,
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
