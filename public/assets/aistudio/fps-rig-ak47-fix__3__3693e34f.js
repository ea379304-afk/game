// ============================================================================
// fps-rig-ak47-fix.js (v5 - Correção de mão esquerda/mão escura, encaixe
// firme sem atravessar o corpo no Lobby e consistência em 1ª pessoa/partida)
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
 * Clona materiais por instância e garante que malhas com winding/normais
 * invertidos em glTF (comuns em rigs exportados de Mixamo/Blender) não fiquem
 * pretas ou com faces viradas para dentro.
 */
export function isolateMaterials(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.isMesh || obj.isSkinnedMesh) {
      obj.frustumCulled = false;

      // Se a escala acumulada no eixo tem sinal negativo (espelhamento),
      // FrontSide sozinho pode renderizar a malha escura/invertida.
      const worldScale = new THREE.Vector3();
      obj.getWorldScale(worldScale);
      const isMirrored = worldScale.x * worldScale.y * worldScale.z < 0;

      const cloneMat = (mat) => {
        const cloned = mat ? mat.clone() : new THREE.MeshStandardMaterial();
        if (isMirrored) {
          cloned.side = THREE.DoubleSide;
        }
        if (cloned.vertexColors === undefined) {
          cloned.vertexColors = false;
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

/**
 * Remove offsets manuais acumulados (+=) que costumam entortar os braços,
 * ombros e mãos (especialmente a mão esquerda/de apoio) durante a animação.
 */
export function resetManualBoneOffsets(root) {
  if (!root) return;
  const targetBones = [
    'hips',
    'spine',
    'chest',
    'neck',
    'shoulder',
    'arm',
    'forearm',
    'hand',
    'finger',
    'thumb',
  ];
  root.traverse((obj) => {
    if (!obj.name) return;
    const lower = obj.name.toLowerCase();
    if (targetBones.some((t) => lower.includes(t))) {
      if (obj.userData) {
        delete obj.userData.manualSpinOffset;
        delete obj.userData.extraRotation;
        delete obj.userData.ikOffset;
        delete obj.userData.handTwist;
      }
    }
  });
}

/**
 * Estabiliza os ossos do braço/mão esquerda para evitar torção excessiva
 * ou postura quebrada no Lobby e na partida.
 */
function stabilizeLeftArmRig(root) {
  if (!root) return;
  const leftHand = findBoneByCandidates(root, [
    'mixamoriglefthand',
    'lefthand',
    'hand_l',
    'hand.l',
    'l_hand',
    'wrist_l',
  ]);
  const leftForeArm = findBoneByCandidates(root, [
    'mixamorigleftforearm',
    'leftforearm',
    'forearm_l',
    'lowerarm_l',
    'l_forearm',
  ]);

  if (leftForeArm) {
    leftForeArm.userData = leftForeArm.userData || {};
    delete leftForeArm.userData.twistOffset;
  }
  if (leftHand) {
    leftHand.userData = leftHand.userData || {};
    delete leftHand.userData.twistOffset;
  }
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

function alignWeaponToGrip(weaponMesh, weaponCategory = 'rifle') {
  if (!weaponMesh) return;
  weaponMesh.position.set(0, 0, 0);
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
    const backOffset = cat === 'knife' ? size.z * 0.12 : size.z * 0.24;
    const downOffset = cat === 'knife' ? size.y * 0.12 : size.y * 0.18;

    weaponMesh.position.set(
      -center.x,
      -(center.y - downOffset),
      -(center.z - backOffset)
    );
    weaponMesh.updateMatrixWorld(true);
  }
}

export async function createCharacterInstance({
  mode = 'lobby',
  url = ASSET_URLS.character,
  tintHex = null,
} = {}) {
  const gltf = await loadGlbCached(url);
  const clonedScene = SkeletonUtils.clone(gltf.scene);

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

  clonedScene.visible = true;
  clonedScene.traverse((obj) => {
    if (obj.isMesh || obj.isSkinnedMesh) {
      obj.frustumCulled = false;
    }
  });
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
      resetManualBoneOffsets(clonedScene);
      stabilizeLeftArmRig(clonedScene);
      mixer.update(clampedDt);
    },
  };
}

/**
 * Presets ajustados para manter a arma fora do corpo no Lobby e bem
 * encaixada na mão em 1ª pessoa e 3ª pessoa.
 */
export const WEAPON_SOCKET_PRESETS = {
  lobby: {
    rifle: {
      position: [0.2, 0.04, 0.34],
      rotation: [0.08, Math.PI / 2, 0.02],
      scale: 0.96,
    },
    pistol: {
      position: [0.14, 0.04, 0.24],
      rotation: [0.05, Math.PI / 2, 0.02],
      scale: 0.96,
    },
    knife: {
      position: [0.12, 0.03, 0.2],
      rotation: [0.04, Math.PI / 2, 0],
      scale: 0.96,
    },
  },
  firstPerson: {
    rifle: {
      position: [0.02, -0.01, 0.05],
      rotation: [-0.02, Math.PI / 2, 0.02],
      scale: 0.9,
    },
    pistol: {
      position: [0.02, -0.01, 0.04],
      rotation: [-0.02, Math.PI / 2, 0.02],
      scale: 0.9,
    },
    knife: {
      position: [0.02, -0.01, 0.04],
      rotation: [0.0, Math.PI / 2, 0.02],
      scale: 0.9,
    },
  },
  thirdPerson: {
    rifle: {
      position: [0.05, 0.02, 0.1],
      rotation: [0.04, Math.PI / 2, 0],
      scale: 0.98,
    },
    pistol: {
      position: [0.04, 0.02, 0.08],
      rotation: [0.03, Math.PI / 2, 0],
      scale: 0.98,
    },
    knife: {
      position: [0.03, 0.01, 0.06],
      rotation: [0.02, Math.PI / 2, 0],
      scale: 0.98,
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

  const loaders = [loadGlbCached(weaponUrl)];
  if (animationUrl) {
    loaders.push(loadGlbCached(animationUrl));
  }
  const [wGltf, aGltf] = await Promise.all(loaders);

  const weaponMesh = SkeletonUtils.clone(wGltf.scene);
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

export async function attachAk47ToHand(characterRig, options = {}) {
  return attachWeaponToRig(characterRig, {
    weaponName: 'ak47',
    weaponCategory: 'rifle',
    weaponUrl: ASSET_URLS.ak47Model,
    animationUrl: ASSET_URLS.ak47Animations,
    ...options,
  });
}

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
