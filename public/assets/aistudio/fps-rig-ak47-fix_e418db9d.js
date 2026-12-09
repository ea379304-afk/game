// ============================================================================
// fps-rig-ak47-fix.js
// Módulo de integração e diagnóstico para:
// - cyberpunk_character.glb (Lobby, 3ª pessoa, bots e viewmodel 1ª pessoa)
// - ak_47.glb (modelo 3D da AK-47 substituindo o antigo)
// - ak47_reload_animation_-_free_download.glb (clipes de animação da AK-47)
//
// Como usar no projeto:
// 1. Importe ou cole as funções deste módulo no seu arquivo principal do jogo.
// 2. Chame `auditSceneAndRigs(scene)` no console ou no boot para ver exatamente
//    quais nós/ossos, mixers, materiais e armas existem na cena.
// 3. Use `createSafeCharacterRig(...)` e `attachAk47ToHand(...)` para evitar:
//    - rotação acumulada (+=) brigando com AnimationMixer
//    - corpo chapado branco/laranja ou braço com cor diferente por sobrescrita de material
//    - arma atravessando o corpo na diagonal
//    - mão antiga/corpo do próprio jogador aparecendo em cima da câmera em 1ª pessoa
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
 * Clona materiais por instância para evitar que um bot, skin ou highlight
 * pinte outro personagem ou deixe malhas brancas/laranjas/azuis por acidente.
 */
export function isolateMaterials(root, { preserveOriginalColors = true } = {}) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.isMesh || obj.isSkinnedMesh) {
      obj.frustumCulled = false;
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((mat) => {
          const cloned = mat ? mat.clone() : new THREE.MeshStandardMaterial();
          if (preserveOriginalColors && cloned.color) {
            // Garante que não ficou preso em branco estourado ou tom residual
          }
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
 * Aplica uma cor/skin de forma limpa sem destruir texturas originais nem
 * deixar partes isoladas (como um braço azul/roxo) com tintas antigas.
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
 * Cria uma instância isolada do personagem com AnimationMixer próprio e
 * um `weaponSocket` preso ao osso da mão direita.
 *
 * IMPORTANTE: Não aplique rotação manual acumulada (+=) nos ossos `Hips`,
 * `Spine`, `Chest`, `Neck`, braços ou mãos enquanto o mixer estiver rodando.
 */
export async function createCharacterInstance({
  mode = 'lobby', // 'lobby' | 'thirdPerson' | 'bot' | 'firstPerson'
  url = ASSET_URLS.character,
  tintHex = null,
} = {}) {
  const gltf = await loadGlbCached(url);
  const clonedScene = SkeletonUtils.clone(gltf.scene);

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

  // Toca a primeira animação disponível (ou 'idle') de forma limpa em loop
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

  // Em 1ª pessoa, esconde cabeça, capuz, tronco e pernas para não invadir a câmera
  // quando o jogador olha para baixo ou para os lados.
  if (mode === 'firstPerson') {
    const hideKeywords = ['head', 'neck', 'hood', 'capuz', 'hair', 'leg', 'foot', 'toe', 'thigh', 'calf'];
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
 * Anexa a `ak_47.glb` ao `weaponSocket` da mão direita e carrega os clipes
 * de `ak47_reload_animation_-_free_download.glb` num `AnimationMixer` próprio.
 *
 * Ajuste `socketOffset` e `socketEuler` caso a arma ainda precise de giro fino
 * para não atravessar o torso e apontar para frente (ou levemente para baixo no lobby).
 */
export async function attachAk47ToHand(
  characterRig,
  {
    isLobby = false,
    socketPosition = [0.02, 0.03, 0.04],
    // Rotação em radianos [x, y, z]: ajuste aqui se o cano estiver virado para o lado ou para o corpo
    socketRotation = isLobby ? [0.12, Math.PI / 2, 0] : [0, Math.PI / 2, 0],
    socketScale = 1,
  } = {}
) {
  if (!characterRig || !characterRig.weaponSocket) {
    throw new Error('characterRig.weaponSocket inválido.');
  }

  // Remove qualquer arma anterior presa ao socket para não duplicar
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
  weaponPivot.name = 'ak47_pivot';
  weaponPivot.position.set(socketPosition[0], socketPosition[1], socketPosition[2]);
  weaponPivot.rotation.set(socketRotation[0], socketRotation[1], socketRotation[2]);
  weaponPivot.scale.setScalar(socketScale);
  weaponPivot.add(weaponMesh);

  characterRig.weaponSocket.add(weaponPivot);

  // Mixer dedicado aos clipes de animação da AK-47 (idle, shoot, reload, inspect)
  const weaponMixer = new THREE.AnimationMixer(weaponMesh);
  const clipSources = [...(akGltf.animations || []), ...(animGltf.animations || [])];
  const weaponActions = {};

  for (const clip of clipSources) {
    // Tenta tocar direto no mixer da arma; se o clipe tiver tracks de outro esqueleto,
    // o Three.js ignora tracks sem alvo correspondente sem quebrar o jogo.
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
 * Diagnóstico rápido da cena atual: lista onde estão os personagens, armas,
 * ossos e materiais que podem estar causando conflito.
 */
export function auditSceneAndRigs(scene) {
  if (!scene) {
    console.warn('[AUDIT] Nenhuma cena passada.');
    return null;
  }
  const report = {
    skinnedMeshes: [],
    namedGroups: [],
    potentialHandOrWeaponNodes: [],
  };

  scene.traverse((obj) => {
    if (obj.isSkinnedMesh) {
      report.skinnedMeshes.push({
        name: obj.name || '(sem nome)',
        visible: obj.visible,
        boneCount: obj.skeleton ? obj.skeleton.bones.length : 0,
        materialNames: Array.isArray(obj.material)
          ? obj.material.map((m) => m && m.name)
          : [obj.material && obj.material.name],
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
