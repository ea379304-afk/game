// ============================================================================
// fps-rig-ak47-fix.js (v8 - Spawn imediato e confiável no Lobby com fallback
// de cena/boneco, sem atraso de carregamento e com arma alinhada)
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

export function loadGlbCached(url, timeoutMs = 6000) {
  if (!url) return Promise.reject(new Error('URL do GLB vazia.'));
  if (assetCache.has(url)) {
    return assetCache.get(url);
  }
  const promise = new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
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
        console.error('[GLB LOAD ERROR]', url, err);
        reject(err);
      }
    );
  });
  assetCache.set(url, promise);
  return promise;
}

export function isolateMaterials(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.isMesh || obj.isSkinnedMesh) {
      obj.frustumCulled = false;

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

function fixHandsOrientation(root, mode = 'lobby') {
  if (!root) return;

  const rightHand = findBoneByCandidates(root, [
    'mixamorigrighthand',
    'righthand',
    'hand_r',
    'hand.r',
    'r_hand',
    'wrist_r',
  ]);

  const leftHand = findBoneByCandidates(root, [
    'mixamoriglefthand',
    'lefthand',
    'hand_l',
    'hand.l',
    'l_hand',
    'wrist_l',
  ]);

  const rightForeArm = findBoneByCandidates(root, [
    'mixamorigrightforearm',
    'rightforearm',
    'forearm_r',
    'lowerarm_r',
    'r_forearm',
  ]);

  const leftForeArm = findBoneByCandidates(root, [
    'mixamorigleftforearm',
    'leftforearm',
    'forearm_l',
    'lowerarm_l',
    'l_forearm',
  ]);

  [rightForeArm, leftForeArm, rightHand, leftHand].forEach((bone) => {
    if (!bone) return;
    if (bone.scale.x < 0) bone.scale.x = Math.abs(bone.scale.x);
    if (bone.scale.y < 0) bone.scale.y = Math.abs(bone.scale.y);
    if (bone.scale.z < 0) bone.scale.z = Math.abs(bone.scale.z);
  });

  if (rightHand) {
    if (mode === 'firstPerson') {
      rightHand.rotation.y += 0.35;
      rightHand.rotation.z -= 0.25;
    } else {
      rightHand.rotation.y += 0.28;
      rightHand.rotation.z -= 0.18;
    }
  }

  if (leftHand) {
    if (mode === 'firstPerson') {
      leftHand.rotation.y -= 0.42;
      leftHand.rotation.z += 0.3;
    } else {
      leftHand.rotation.y -= 0.36;
      leftHand.rotation.z += 0.24;
    }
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

/**
 * Garante escala e altura padronizadas no Lobby para que o boneco não fique
 * minúsculo, fora de quadro ou enterrado no chão ao entrar na tela.
 */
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

/**
 * Fallback seguro caso o download do GLB demore ou falhe de rede, impedindo
 * que o Lobby fique completamente vazio sem boneco.
 */
function createFallbackCharacterRig(mode = 'lobby', tintHex = null) {
  const group = new THREE.Group();
  group.name = `fallbackCharacter_${mode}`;

  const mat = new THREE.MeshStandardMaterial({
    color: tintHex ?? 0x242933,
    roughness: 0.65,
    metalness: 0.2,
  });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.65, 0.25), mat);
  torso.position.set(0, 1.15, 0);
  group.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), mat);
  head.position.set(0, 1.63, 0);
  group.add(head);

  const rightHandBone = new THREE.Group();
  rightHandBone.name = 'Fallback_RightHand';
  rightHandBone.position.set(0.32, 1.05, 0.14);
  group.add(rightHandBone);

  const leftHandBone = new THREE.Group();
  leftHandBone.name = 'Fallback_LeftHand';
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
      const t = performance.now() * 0.002;
      torso.scale.y = 1 + Math.sin(t) * 0.015;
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
  let gltf = null;
  try {
    gltf = await loadGlbCached(url);
  } catch (err) {
    console.warn('[CHARACTER FALLBACK] Usando rig de emergência:', err?.message || err);
    const fallback = createFallbackCharacterRig(mode, tintHex);
    if (scene && !fallback.root.parent) {
      scene.add(fallback.root);
    }
    return fallback;
  }

  const clonedScene = SkeletonUtils.clone(gltf.scene);

  resetManualBoneOffsets(clonedScene);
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
  fixHandsOrientation(clonedScene, mode);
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
      mixer.update(clampedDt);
      fixHandsOrientation(clonedScene, mode);
      if (mode === 'firstPerson') {
        protectFirstPersonViewmodel(clonedScene);
      } else if (mode === 'lobby') {
        clonedScene.visible = true;
      }
    },
  };
}

export const WEAPON_SOCKET_PRESETS = {
  lobby: {
    rifle: {
      position: [0.24, 0.06, 0.38],
      rotation: [0.06, Math.PI / 2, Math.PI + 0.08],
      scale: 0.96,
    },
    pistol: {
      position: [0.16, 0.05, 0.26],
      rotation: [0.04, Math.PI / 2, Math.PI + 0.04],
      scale: 0.96,
    },
    knife: {
      position: [0.14, 0.04, 0.22],
      rotation: [0.03, Math.PI / 2, 0.05],
      scale: 0.96,
    },
  },
  firstPerson: {
    rifle: {
      position: [0.04, -0.04, 0.08],
      rotation: [0.02, Math.PI / 2, Math.PI - 0.04],
      scale: 0.9,
    },
    pistol: {
      position: [0.03, -0.03, 0.06],
      rotation: [0.02, Math.PI / 2, Math.PI - 0.03],
      scale: 0.9,
    },
    knife: {
      position: [0.03, -0.02, 0.05],
      rotation: [0.0, Math.PI / 2, 0.04],
      scale: 0.9,
    },
  },
  thirdPerson: {
    rifle: {
      position: [0.07, 0.03, 0.14],
      rotation: [0.04, Math.PI / 2, Math.PI],
      scale: 0.98,
    },
    pistol: {
      position: [0.05, 0.02, 0.1],
      rotation: [0.03, Math.PI / 2, Math.PI],
      scale: 0.98,
    },
    knife: {
      position: [0.04, 0.02, 0.08],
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
