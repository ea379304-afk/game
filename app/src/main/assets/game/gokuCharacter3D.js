import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export const CYBERPUNK_GLB_URL =
  'https://raw.githubusercontent.com/ea379304-afk/glbs/0b47231d573e91631386007a1b5ff74049bd0326/cyberpunk_character.glb';

const TARGET_CHARACTER_HEIGHT = 1.76;

let _gltfCache = null;
let _loadPromise = null;
let _loadError = null;
let _loggedSummary = false;

const _readyCallbacks = new Set();
const _errorCallbacks = new Set();

export function isGokuGlbReady() {
  return Boolean(_gltfCache?.scene);
}

export const isCyberpunkGlbReady = isGokuGlbReady;

export function getGokuGlbError() {
  return _loadError;
}

export const getCyberpunkGlbError = getGokuGlbError;

export function onGokuGlbReady(cb) {
  if (typeof cb !== 'function') return () => {};
  if (_gltfCache?.scene) {
    try { cb(_gltfCache); } catch (e) { console.warn('onGokuGlbReady callback error:', e); }
    return () => {};
  }
  _readyCallbacks.add(cb);
  return () => _readyCallbacks.delete(cb);
}

export const onCyberpunkGlbReady = onGokuGlbReady;

export function onGokuGlbError(cb) {
  if (typeof cb !== 'function') return () => {};
  if (_loadError) {
    try { cb(_loadError); } catch (e) { console.warn('onGokuGlbError callback error:', e); }
    return () => {};
  }
  _errorCallbacks.add(cb);
  return () => _errorCallbacks.delete(cb);
}

export const onCyberpunkGlbError = onGokuGlbError;

export function preloadGokuGlb() {
  if (_gltfCache?.scene) return Promise.resolve(true);
  if (_loadPromise) return _loadPromise;

  _loadPromise = (async () => {
    try {
      const loader = new GLTFLoader();
      if (typeof loader.setCrossOrigin === 'function') {
        loader.setCrossOrigin('anonymous');
      }
      const gltf = await loader.loadAsync(CYBERPUNK_GLB_URL);
      if (!gltf || !gltf.scene) {
        throw new Error('GLTFLoader retornou cena vazia para cyberpunk_character.glb');
      }
      _gltfCache = {
        scene: gltf.scene,
        animations: Array.isArray(gltf.animations) ? gltf.animations : [],
      };
      _loadError = null;
      const cbs = Array.from(_readyCallbacks);
      _readyCallbacks.clear();
      for (const cb of cbs) {
        try { cb(_gltfCache); } catch (e) { console.warn('GLB ready listener error:', e); }
      }
      return true;
    } catch (err) {
      _loadError = err || new Error('Erro desconhecido ao carregar cyberpunk_character.glb');
      console.error('[CyberpunkGLB] Falha ao carregar modelo .glb:', {
        url: CYBERPUNK_GLB_URL,
        message: err?.message || String(err),
        error: err,
      });
      const errCbs = Array.from(_errorCallbacks);
      _errorCallbacks.clear();
      for (const cb of errCbs) {
        try { cb(_loadError); } catch {}
      }
      return false;
    }
  })();

  return _loadPromise;
}

export const preloadCyberpunkGlb = preloadGokuGlb;

// Kick off background fetch early so Lobby & Matches mount instantly without blocking startup
try {
  preloadGokuGlb();
} catch (err) {
  console.error('[CyberpunkGLB] Falha ao iniciar pré-carregamento:', { url: CYBERPUNK_GLB_URL, error: err });
}

// Reusable temp vectors/quaternions for zero-GC per-frame bone math
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _vCur = new THREE.Vector3();
const _vTarget = new THREE.Vector3();
const _vAxis = new THREE.Vector3();
const _qRoot = new THREE.Quaternion();
const _qParent = new THREE.Quaternion();
const _qInvParent = new THREE.Quaternion();
const _qBoneWorld = new THREE.Quaternion();
const _qTargetWorld = new THREE.Quaternion();
const _qDelta = new THREE.Quaternion();
const _qId = new THREE.Quaternion();
const _qHandWorld = new THREE.Quaternion();
const _handScale = new THREE.Vector3();

function _normalizeBoneName(rawName) {
  return String(rawName || '')
    .toLowerCase()
    .replace(/^mixamorig\d*[:_.-]?/g, '')
    .replace(/^valvebiped[:_.-]?bip01[:_.-]?/g, '')
    .replace(/^bip0?\d*[:_.-]?/g, '')
    .replace(/^(def|org|mch|jnt|bone|skl)[-_.:]/g, '')
    .replace(/^armature\|/g, '');
}

function _compactName(rawName) {
  return _normalizeBoneName(rawName).replace(/[^a-z0-9]/g, '');
}

function _isFingerOrToe(compact) {
  return /(thumb|index|middle|ring|pinky|little|finger|metacarpal|carpal|toe|ball|end|nub)/.test(compact);
}

function _hasSide(norm, compact, side) {
  if (side === 'right') {
    if (/(^|[._\s-])(r|rt|right)([._\s-]|$)/.test(norm)) return true;
    if (/right/.test(compact)) return true;
    if (/^r(shoulder|clavicle|arm|upperarm|forearm|lowerarm|hand|wrist|upleg|thigh|leg|calf|shin|foot)$/.test(compact)) return true;
    if (/(shoulder|clavicle|arm|upperarm|forearm|lowerarm|hand|wrist|upleg|thigh|leg|calf|shin|foot)r$/.test(compact)) return true;
    return false;
  }
  if (/(^|[._\s-])(l|lt|left)([._\s-]|$)/.test(norm)) return true;
  if (/left/.test(compact)) return true;
  if (/^l(shoulder|clavicle|arm|upperarm|forearm|lowerarm|hand|wrist|upleg|thigh|leg|calf|shin|foot)$/.test(compact)) return true;
  if (/(shoulder|clavicle|arm|upperarm|forearm|lowerarm|hand|wrist|upleg|thigh|leg|calf|shin|foot)l$/.test(compact)) return true;
  return false;
}

function _discoverSkeletonNodes(rootScene) {
  const candidates = [];
  const seen = new Set();
  const pushNode = (node, priorityBoost = 0) => {
    if (!node || seen.has(node)) return;
    seen.add(node);
    const norm = _normalizeBoneName(node.name);
    const compact = _compactName(node.name);
    candidates.push({
      node,
      isBone: !!node.isBone,
      norm,
      compact,
      priorityBoost: (node.isBone ? 10 : 0) + priorityBoost,
    });
  };

  rootScene.traverse((obj) => {
    if (obj.isSkinnedMesh && obj.skeleton?.bones?.length) {
      for (const b of obj.skeleton.bones) {
        pushNode(b, 20);
      }
    }
    pushNode(obj, 0);
  });

  const pickBest = (matcher) => {
    let best = null;
    let bestScore = -1;
    for (const c of candidates) {
      if (!c.compact) continue;
      const baseScore = matcher(c.norm, c.compact, c.node);
      if (baseScore <= 0) continue;
      const total = baseScore + c.priorityBoost;
      if (total > bestScore) {
        bestScore = total;
        best = c.node;
      }
    }
    return best;
  };

  const hips = pickBest((norm, compact) => {
    if (_isFingerOrToe(compact)) return 0;
    if (/^(hips|pelvis)$/.test(compact)) return 100;
    if (/^(rootbone|cog|waist|hip)$/.test(compact)) return 85;
    if (/(hips|pelvis)/.test(compact)) return 70;
    return 0;
  });

  const spine = pickBest((norm, compact) => {
    if (_isFingerOrToe(compact)) return 0;
    if (/^(spine|spine0?1|abdomen)$/.test(compact)) return 100;
    if (/spine/.test(compact) && !/(2|3|02|03|upper)/.test(compact)) return 80;
    return 0;
  });

  const chest = pickBest((norm, compact) => {
    if (_isFingerOrToe(compact)) return 0;
    if (/^(chest|upperchest|spine0?2|spine0?3|thorax|ribcage)$/.test(compact)) return 100;
    if (/(chest|upperchest|spine2|spine3|torso)/.test(compact)) return 80;
    return 0;
  });

  const neck = pickBest((norm, compact) => {
    if (_isFingerOrToe(compact)) return 0;
    if (/^neck0?1?$/.test(compact)) return 100;
    if (/neck/.test(compact)) return 75;
    return 0;
  });

  const head = pickBest((norm, compact) => {
    if (_isFingerOrToe(compact) || /headtop|end|nub/.test(compact)) return 0;
    if (/^head$/.test(compact)) return 100;
    if (/head/.test(compact) && !/shoulder|band/.test(compact)) return 75;
    return 0;
  });

  const findSideBone = (side, category) =>
    pickBest((norm, compact) => {
      if (_isFingerOrToe(compact)) return 0;
      if (!_hasSide(norm, compact, side)) return 0;
      if (category === 'shoulder') {
        if (/(shoulder|clavicle|collar)/.test(compact) && !/upperarm|forearm/.test(compact)) return 95;
      } else if (category === 'upperarm') {
        if (/(upperarm|uparm)/.test(compact)) return 110;
        if (/(^|[^a-z])arm/.test(compact) && !/(fore|lower|hand|shoulder|clavicle|elbow)/.test(compact)) return 95;
      } else if (category === 'forearm') {
        if (/(forearm|lowerarm|lowarm|elbow)/.test(compact)) return 110;
      } else if (category === 'hand') {
        if (/(hand|wrist|palm)/.test(compact) && !/(fore|upper|shoulder|socket|gun|weapon)/.test(compact)) return 115;
      } else if (category === 'upleg') {
        if (/(upleg|thigh|upperleg)/.test(compact)) return 110;
        if (/hip/.test(compact) && !/hips/.test(compact)) return 80;
      } else if (category === 'leg') {
        if (/(calf|shin|lowerleg|lowleg|knee)/.test(compact)) return 110;
        if (/leg/.test(compact) && !/(up|thigh|foot)/.test(compact)) return 95;
      } else if (category === 'foot') {
        if (/(foot|ankle)/.test(compact)) return 100;
      }
      return 0;
    });

  return {
    hips,
    spine,
    chest,
    neck,
    head,
    rightShoulder: findSideBone('right', 'shoulder'),
    rightArm: findSideBone('right', 'upperarm'),
    rightForeArm: findSideBone('right', 'forearm'),
    rightHand: findSideBone('right', 'hand'),
    leftShoulder: findSideBone('left', 'shoulder'),
    leftArm: findSideBone('left', 'upperarm'),
    leftForeArm: findSideBone('left', 'forearm'),
    leftHand: findSideBone('left', 'hand'),
    rightUpLeg: findSideBone('right', 'upleg'),
    rightLeg: findSideBone('right', 'leg'),
    rightFoot: findSideBone('right', 'foot'),
    leftUpLeg: findSideBone('left', 'upleg'),
    leftLeg: findSideBone('left', 'leg'),
    leftFoot: findSideBone('left', 'foot'),
  };
}

function _classifyAnimations(animations = []) {
  const clips = {
    idle: null,
    walk: null,
    run: null,
    jump: null,
    crouch: null,
    shoot: null,
    reload: null,
    hit: null,
    death: null,
  };
  if (!Array.isArray(animations) || animations.length === 0) return clips;

  const findByRegex = (re) => animations.find((c) => re.test(String(c?.name || '').toLowerCase())) || null;

  clips.idle = findByRegex(/(idle|stand|breath|wait|combat_idle|rifle_idle|aim_idle)/);
  clips.walk = findByRegex(/(walk|strut|march|patrol)/);
  clips.run = findByRegex(/(run|sprint|jog|locomotion|move)/);
  clips.jump = findByRegex(/(jump|air|fall|leap|hop)/);
  clips.crouch = findByRegex(/(crouch|duck|squat|sneak)/);
  clips.shoot = findByRegex(/(shoot|fire|attack|shot|recoil|gunfire)/);
  clips.reload = findByRegex(/(reload|mag|chamber)/);
  clips.hit = findByRegex(/(hit|damage|hurt|flinch|impact)/);
  clips.death = findByRegex(/(death|die|dead|knockout|ko|fall_down)/);

  // If animations exist but none matched 'idle', pick the first non-T-pose clip as idle
  if (!clips.idle) {
    const nonT = animations.find((c) => !/t[-_\s]?pose|bind/.test(String(c?.name || '').toLowerCase()));
    if (nonT && nonT !== clips.death) {
      clips.idle = nonT;
    }
  }
  return clips;
}

function _steerBoneTowardRootDir(bone, childRef, targetDirRoot, rootObj, blend = 1.0) {
  if (!bone || !childRef || !rootObj || blend <= 0.001) return;
  bone.updateMatrixWorld(true);
  childRef.updateMatrixWorld(true);
  bone.getWorldPosition(_pA);
  childRef.getWorldPosition(_pB);
  _vCur.subVectors(_pB, _pA);
  if (_vCur.lengthSq() < 1e-6) return;
  _vCur.normalize();

  rootObj.getWorldQuaternion(_qRoot);
  _vTarget.copy(targetDirRoot).normalize().applyQuaternion(_qRoot);

  _qDelta.setFromUnitVectors(_vCur, _vTarget);
  if (blend < 0.999) {
    _qId.identity();
    _qDelta.slerpQuaternions(_qId, _qDelta, blend);
  }
  if (bone.parent) {
    bone.parent.getWorldQuaternion(_qParent);
    _qInvParent.copy(_qParent).invert();
    bone.getWorldQuaternion(_qBoneWorld);
    _qTargetWorld.multiplyQuaternions(_qDelta, _qBoneWorld);
    bone.quaternion.multiplyQuaternions(_qInvParent, _qTargetWorld).normalize();
    bone.updateMatrixWorld(true);
  }
}

function _applyRootAxisDelta(bone, rootObj, axisRoot, angleRad) {
  if (!bone || !rootObj || Math.abs(angleRad) < 1e-4) return;
  bone.updateMatrixWorld(true);
  rootObj.getWorldQuaternion(_qRoot);
  _vAxis.copy(axisRoot).normalize().applyQuaternion(_qRoot);
  _qDelta.setFromAxisAngle(_vAxis, angleRad);
  if (bone.parent) {
    bone.parent.getWorldQuaternion(_qParent);
    _qInvParent.copy(_qParent).invert();
    bone.getWorldQuaternion(_qBoneWorld);
    _qTargetWorld.multiplyQuaternions(_qDelta, _qBoneWorld);
    bone.quaternion.multiplyQuaternions(_qInvParent, _qTargetWorld).normalize();
    bone.updateMatrixWorld(true);
  }
}

export function buildCyberpunkCharacterRig({ options = {}, createWeaponWorldMesh, onModelMounted = null } = {}) {
  const root = new THREE.Group();
  root.name = 'skin_cyberpunk_tr';

  const deathPivot = new THREE.Group();
  deathPivot.name = 'CyberpunkDeathPivot';
  root.add(deathPivot);

  const facingPivot = new THREE.Group();
  facingPivot.name = 'CyberpunkFacingPivot';
  facingPivot.rotation.y = Math.PI;
  deathPivot.add(facingPivot);

  const modelOffsetGroup = new THREE.Group();
  modelOffsetGroup.name = 'CyberpunkModelOffset';
  facingPivot.add(modelOffsetGroup);

  const weaponSocket = new THREE.Group();
  weaponSocket.name = 'WeaponSocket';
  facingPivot.add(weaponSocket);

  let clonedScene = null;
  let mixer = null;
  let actions = {};
  let clips = {};
  let activeBaseAction = null;
  let activeBaseState = null;
  let bones = {};
  let restQuats = new Map();
  let restPositions = new Map();
  let headTorsoMeshes = [];
  let armMeshes = [];
  let allMeshes = [];
  let hasSeparableFirstPersonMeshes = false;
  let needsArmReadyPose = true;
  let handAttachNode = null;
  let socketBaseQuat = new THREE.Quaternion();
  let socketCalibrated = false;
  let firstPersonEnabled = false;
  let disposed = false;

  let currentWeaponMesh = null;
  let animTime = 0;
  let shootKick = 0;
  let hitPulse = 0;
  let lastLobbyTime = null;
  let lastWalkPhase = 0;
  let lastCombatMs = performance.now();

  const _axisX = new THREE.Vector3(1, 0, 0);
  const _axisY = new THREE.Vector3(0, 1, 0);
  const _axisZ = new THREE.Vector3(0, 0, 1);

  const _alignWeaponInSocket = () => {
    if (!currentWeaponMesh) return;
    currentWeaponMesh.scale.setScalar(1.0);
    // In calibrated weaponSocket: -Z is character forward, +Y is up, +X is character right.
    // Weapons from createWeaponWorldMesh already have barrel along -Z and sights along +Y.
    currentWeaponMesh.rotation.set(0.02, 0.04, 0);
    const grip = currentWeaponMesh.userData?.rightGripAnchor;
    if (grip && Number.isFinite(grip.x) && Number.isFinite(grip.y) && Number.isFinite(grip.z)) {
      currentWeaponMesh.position.set(-grip.x + 0.014, -grip.y + 0.008, -grip.z - 0.025);
    } else {
      currentWeaponMesh.position.set(0.0, 0.055, 0.055);
    }
    currentWeaponMesh.visible = true;
  };

  const _calibrateWeaponSocket = () => {
    if (!clonedScene || !handAttachNode) return;
    root.updateMatrixWorld(true);
    handAttachNode.getWorldScale(_handScale);
    const avgScale = Math.max(0.0001, (_handScale.x + _handScale.y + _handScale.z) / 3);
    weaponSocket.scale.setScalar(1 / avgScale);

    // Local offset inside rightHand (meters converted into hand bone local units)
    if (handAttachNode === bones.rightHand) {
      weaponSocket.position.set(0, 0.04 / avgScale, 0);
    } else if (handAttachNode === bones.rightForeArm) {
      weaponSocket.position.set(0, 0.22 / avgScale, 0);
    } else if (handAttachNode === bones.rightArm) {
      weaponSocket.position.set(0, 0.44 / avgScale, 0);
    } else {
      weaponSocket.position.set(0.24, 1.12, -0.36);
    }

    // Align weaponSocket orientation to root world axes (-Z forward, +Y up) in the idle/ready stance
    handAttachNode.getWorldQuaternion(_qHandWorld);
    root.getWorldQuaternion(_qRoot);
    socketBaseQuat.copy(_qHandWorld).invert().multiply(_qRoot).normalize();
    weaponSocket.quaternion.copy(socketBaseQuat);
    socketCalibrated = true;
    _alignWeaponInSocket();
  };

  const _fixClonedMaterials = (obj) => {
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat) continue;
      mat.visible = true;
      if (mat.side === THREE.FrontSide) mat.side = THREE.DoubleSide;
      if (!mat.transparent || (typeof mat.opacity === 'number' && mat.opacity <= 0.01)) {
        mat.opacity = 1;
      }
      if (mat.alphaTest > 0) {
        mat.depthWrite = true;
      }
      mat.needsUpdate = true;
    }
  };

  const _playBaseState = (stateName, fadeSec = 0.16) => {
    if (!mixer) return;
    const nextAction = actions[stateName] || actions.idle || null;
    if (!nextAction || nextAction === activeBaseAction) return;

    if (activeBaseAction) {
      nextAction.reset();
      nextAction.enabled = true;
      nextAction.setEffectiveWeight(1);
      nextAction.play();
      activeBaseAction.crossFadeTo(nextAction, fadeSec, true);
    } else {
      nextAction.reset();
      nextAction.enabled = true;
      nextAction.setEffectiveWeight(1);
      nextAction.play();
    }
    activeBaseAction = nextAction;
    activeBaseState = stateName;
  };

  const _applyFirstPersonVisibility = () => {
    if (!clonedScene) return;
    if (hasSeparableFirstPersonMeshes) {
      for (const m of headTorsoMeshes) m.visible = !firstPersonEnabled;
      for (const m of armMeshes) m.visible = true;
      deathPivot.position.z = 0;
    } else {
      // Single merged mesh: shrink head/neck bones & offset slightly behind local camera origin
      const s = firstPersonEnabled ? 0.0001 : 1.0;
      if (bones.head) bones.head.scale.setScalar(s);
      if (bones.neck) bones.neck.scale.setScalar(s);
      deathPivot.position.z = firstPersonEnabled ? 0.22 : 0;
    }
    if (currentWeaponMesh) currentWeaponMesh.visible = true;
  };

  const _mountGlbInstance = (gltfData) => {
    if (disposed || clonedScene || !gltfData?.scene) return;
    try {
      clonedScene = SkeletonUtils.clone(gltfData.scene);
      clonedScene.position.set(0, 0, 0);
      clonedScene.rotation.set(0, 0, 0);
      clonedScene.scale.setScalar(1);

      headTorsoMeshes = [];
      armMeshes = [];
      allMeshes = [];

      clonedScene.traverse((obj) => {
        obj.frustumCulled = false;
        obj.visible = true;
        if (obj.isMesh || obj.isSkinnedMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          _fixClonedMaterials(obj);
          allMeshes.push(obj);
          const nm = String(obj.name || '').toLowerCase();
          const isArm = /(arm|forearm|elbow|hand|wrist|glove|sleeve|finger)/.test(nm);
          if (isArm) {
            armMeshes.push(obj);
          } else {
            headTorsoMeshes.push(obj);
          }
          if (obj.isSkinnedMesh && obj.skeleton) {
            try { obj.skeleton.update(); } catch {}
          }
        }
      });

      hasSeparableFirstPersonMeshes = armMeshes.length > 0 && headTorsoMeshes.length > 0;
      bones = _discoverSkeletonNodes(clonedScene);

      // Save rest transforms for all discovered bones
      restQuats.clear();
      restPositions.clear();
      Object.values(bones).forEach((b) => {
        if (b && !restQuats.has(b)) {
          restQuats.set(b, b.quaternion.clone());
          restPositions.set(b, b.position.clone());
        }
      });

      modelOffsetGroup.add(clonedScene);
      clonedScene.updateMatrixWorld(true);

      // Auto-detect facing (+Z vs -Z) from right vs left limb X coordinates in clonedScene space
      const rightRef = bones.rightHand || bones.rightForeArm || bones.rightArm || bones.rightFoot || bones.rightUpLeg;
      const leftRef = bones.leftHand || bones.leftForeArm || bones.leftArm || bones.leftFoot || bones.leftUpLeg;
      if (rightRef && leftRef) {
        rightRef.getWorldPosition(_pA);
        leftRef.getWorldPosition(_pB);
        clonedScene.worldToLocal(_pA);
        clonedScene.worldToLocal(_pB);
        // When facing +Z, character's right limb is at -X and left limb is at +X
        if (_pA.x < _pB.x - 0.03) {
          facingPivot.rotation.y = Math.PI;
        } else if (_pA.x > _pB.x + 0.03) {
          facingPivot.rotation.y = 0;
        } else {
          facingPivot.rotation.y = Math.PI;
        }
      } else {
        facingPivot.rotation.y = Math.PI;
      }

      // Normalize height & ground alignment using real Box3
      facingPivot.updateMatrixWorld(true);
      const rawBox = new THREE.Box3().setFromObject(clonedScene);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      const normScale = (Number.isFinite(rawSize.y) && rawSize.y > 0.0005)
        ? THREE.MathUtils.clamp(TARGET_CHARACTER_HEIGHT / rawSize.y, 0.001, 500)
        : 1.0;

      modelOffsetGroup.scale.setScalar(normScale);
      modelOffsetGroup.position.set(0, 0, 0);
      modelOffsetGroup.updateMatrixWorld(true);

      const scaledBox = new THREE.Box3().setFromObject(modelOffsetGroup);
      const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
      if (Number.isFinite(scaledCenter.x) && Number.isFinite(scaledCenter.z) && Number.isFinite(scaledBox.min.y)) {
        modelOffsetGroup.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);
      }
      modelOffsetGroup.updateMatrixWorld(true);

      // Attach weaponSocket onto real right hand (falling back to forearm/arm only if no hand exists)
      handAttachNode = bones.rightHand || bones.rightForeArm || bones.rightArm || modelOffsetGroup;
      handAttachNode.add(weaponSocket);
      if (currentWeaponMesh) {
        weaponSocket.add(currentWeaponMesh);
      }

      // Setup per-instance AnimationMixer & clip actions
      const animList = gltfData.animations || [];
      if (animList.length > 0) {
        mixer = new THREE.AnimationMixer(clonedScene);
        clips = _classifyAnimations(animList);
        actions = {};
        for (const [key, clip] of Object.entries(clips)) {
          if (!clip) continue;
          const act = mixer.clipAction(clip);
          if (key === 'death') {
            act.setLoop(THREE.LoopOnce, 1);
            act.clampWhenFinished = true;
          } else if (key === 'shoot' || key === 'hit') {
            act.setLoop(THREE.LoopOnce, 1);
            act.clampWhenFinished = false;
          } else {
            act.setLoop(THREE.LoopRepeat, Infinity);
          }
          actions[key] = act;
        }
        if (actions.idle) {
          _playBaseState('idle', 0.01);
          mixer.update(0.016);
        }
      }

      // Determine whether the idle pose already aims arms forward or needs tactical ready bend
      needsArmReadyPose = true;
      if (bones.rightArm && (bones.rightHand || bones.rightForeArm)) {
        root.updateMatrixWorld(true);
        bones.rightArm.getWorldPosition(_pA);
        (bones.rightHand || bones.rightForeArm).getWorldPosition(_pB);
        _vCur.subVectors(_pB, _pA).normalize();
        root.getWorldQuaternion(_qRoot);
        _vTarget.set(0, 0, -1).applyQuaternion(_qRoot);
        if (_vCur.dot(_vTarget) > 0.48) {
          needsArmReadyPose = false;
        }
      }

      if (!_loggedSummary) {
        _loggedSummary = true;
        console.info('[CyberpunkGLB] Instância pronta:', {
          url: CYBERPUNK_GLB_URL,
          animations: animList.map((a) => a.name),
          rightHandNode: handAttachNode?.name || '(root)',
          hasMixer: Boolean(mixer),
          needsArmReadyPose,
        });
      }

      // Settle initial ready stance & calibrate weaponSocket to forward -Z
      updateAnimation(0.05, {
        speed: 0,
        isGrounded: true,
        isCrouching: false,
        isReloading: false,
        isDead: false,
        aimPitch: 0,
      });
      _calibrateWeaponSocket();
      _applyFirstPersonVisibility();

      if (typeof onModelMounted === 'function') {
        try { onModelMounted(clonedScene, allMeshes); } catch (e) { console.warn('onModelMounted callback error:', e); }
      }
    } catch (err) {
      console.error('[CyberpunkGLB] Erro ao clonar/montar instância:', {
        url: CYBERPUNK_GLB_URL,
        message: err?.message || String(err),
        error: err,
      });
    }
  };

  function setFirstPersonMode(enabled) {
    firstPersonEnabled = Boolean(enabled);
    _applyFirstPersonVisibility();
  }

  function triggerShoot() {
    shootKick = 1.0;
    if (mixer && actions.shoot) {
      try {
        actions.shoot.reset();
        actions.shoot.setEffectiveWeight(0.85);
        actions.shoot.play();
      } catch {}
    }
  }

  function triggerHit() {
    hitPulse = 1.0;
    if (mixer && actions.hit) {
      try {
        actions.hit.reset();
        actions.hit.setEffectiveWeight(0.75);
        actions.hit.play();
      } catch {}
    }
  }

  function resetPose() {
    animTime = 0;
    shootKick = 0;
    hitPulse = 0;
    deathPivot.position.set(0, 0, firstPersonEnabled && !hasSeparableFirstPersonMeshes ? 0.22 : 0);
    deathPivot.rotation.set(0, 0, 0);

    restQuats.forEach((q, b) => {
      b.quaternion.copy(q);
    });
    restPositions.forEach((p, b) => {
      b.position.copy(p);
    });

    if (mixer) {
      try {
        mixer.stopAllAction();
        activeBaseAction = null;
        activeBaseState = null;
        if (actions.idle) _playBaseState('idle', 0.05);
      } catch {}
    }
    _applyFirstPersonVisibility();
  }

  function updateAnimation(dt, state = {}) {
    if (disposed) return;
    const delta = Math.min(Math.max(dt || 0.016, 0.001), 0.05);
    const speed = state.speed || 0;
    const isGrounded = state.isGrounded !== false;
    const isCrouching = Boolean(state.isCrouching);
    const isReloading = Boolean(state.isReloading);
    const isDead = Boolean(state.isDead);
    const aimPitch = THREE.MathUtils.clamp(state.aimPitch || 0, -0.7, 0.7);

    shootKick = Math.max(0, shootKick - delta * 6.5);
    hitPulse = Math.max(0, hitPulse - delta * 4.0);

    const moveFactor = Math.min(1, speed / 5.2);
    animTime += delta * (2.2 + moveFactor * 9.0);

    if (!clonedScene) return;

    // 1. Update AnimationMixer & switch locomotion/action clips smoothly
    if (mixer) {
      let desiredState = 'idle';
      if (isDead && actions.death) {
        desiredState = 'death';
      } else if (isReloading && actions.reload) {
        desiredState = 'reload';
      } else if (!isGrounded && actions.jump) {
        desiredState = 'jump';
      } else if (isCrouching && actions.crouch) {
        desiredState = 'crouch';
      } else if (moveFactor > 0.45 && actions.run) {
        desiredState = 'run';
      } else if (moveFactor > 0.08 && (actions.walk || actions.run)) {
        desiredState = actions.walk ? 'walk' : 'run';
      }

      if (desiredState !== activeBaseState) {
        _playBaseState(desiredState, isDead ? 0.12 : 0.18);
      }

      // If no mixer clip controls rest bones, reset to rest before procedural offsets
      if (!activeBaseAction) {
        restQuats.forEach((q, b) => b.quaternion.copy(q));
      }
      try {
        mixer.update(delta);
      } catch {}
    } else {
      // No clips in GLB: start each frame cleanly from rest pose before procedural bone animation
      restQuats.forEach((q, b) => b.quaternion.copy(q));
    }

    // 2. Death handling (uses clip if present, otherwise collapses cleanly onto ground)
    if (isDead) {
      if (!actions.death) {
        deathPivot.rotation.x = THREE.MathUtils.lerp(deathPivot.rotation.x, Math.PI * 0.48, delta * 8);
        deathPivot.position.y = THREE.MathUtils.lerp(deathPivot.position.y, 0.14, delta * 8);
      }
      return;
    }

    deathPivot.rotation.x = THREE.MathUtils.lerp(deathPivot.rotation.x, 0, Math.min(1, delta * 14));
    const crouchDrop = (isCrouching && !actions.crouch) ? -0.34 : 0;
    const stepBob = (isGrounded && !(moveFactor > 0.08 && (actions.walk || actions.run)))
      ? Math.abs(Math.sin(animTime)) * 0.035 * moveFactor
      : 0;
    deathPivot.position.y = THREE.MathUtils.lerp(deathPivot.position.y, crouchDrop - stepBob, Math.min(1, delta * 12));

    // 3. Spine / chest / head aimPitch & hit flinch layered safely after mixer.update
    const torsoLean = -((isCrouching ? 0.16 : 0.05) + moveFactor * 0.10) + hitPulse * 0.18;
    if (bones.chest || bones.spine) {
      const upperSpine = bones.chest || bones.spine;
      _applyRootAxisDelta(upperSpine, root, _axisX, torsoLean + aimPitch * 0.42);
      if (moveFactor > 0.05 && !(actions.walk || actions.run)) {
        _applyRootAxisDelta(upperSpine, root, _axisY, Math.sin(animTime * 0.5) * 0.08 * moveFactor);
      }
    }
    if (bones.head && !firstPersonEnabled) {
      _applyRootAxisDelta(bones.head, root, _axisX, aimPitch * 0.52);
    }

    // 4. Right & Left Arm tactical weapon stance + recoil + reload (bone-roll independent!)
    if (needsArmReadyPose || shootKick > 0.01 || isReloading) {
      const armBlend = needsArmReadyPose ? 1.0 : 0.35;
      const recoilLift = shootKick * 0.22;
      const reloadDrop = isReloading ? -0.18 : 0;

      if (bones.rightArm && (bones.rightForeArm || bones.rightHand)) {
        _vTarget.set(0.08, -0.52 + recoilLift * 0.4, -0.85).normalize();
        _steerBoneTowardRootDir(bones.rightArm, bones.rightForeArm || bones.rightHand, _vTarget, root, armBlend);
        _applyRootAxisDelta(bones.rightArm, root, _axisX, aimPitch * 0.72 + recoilLift + reloadDrop);
      }
      if (bones.rightForeArm && bones.rightHand) {
        _vTarget.set(-0.08, 0.14 + aimPitch * 0.45 + recoilLift * 0.5, -0.98).normalize();
        _steerBoneTowardRootDir(bones.rightForeArm, bones.rightHand, _vTarget, root, armBlend);
      }
      if (bones.leftArm && (bones.leftForeArm || bones.leftHand)) {
        const lReloadY = isReloading ? -0.35 : -0.48;
        _vTarget.set(0.28, lReloadY, -0.82).normalize();
        _steerBoneTowardRootDir(bones.leftArm, bones.leftForeArm || bones.leftHand, _vTarget, root, armBlend);
        _applyRootAxisDelta(bones.leftArm, root, _axisX, aimPitch * 0.65);
      }
      if (bones.leftForeArm && bones.leftHand) {
        const lx = isReloading ? 0.52 : 0.38;
        const ly = isReloading ? 0.34 : 0.16 + aimPitch * 0.4;
        _vTarget.set(lx, ly, -0.91).normalize();
        _steerBoneTowardRootDir(bones.leftForeArm, bones.leftHand, _vTarget, root, armBlend);
      }
    }

    if (socketCalibrated && handAttachNode) {
      // Keep weapon aligned in hand with subtle recoil tilt
      weaponSocket.quaternion.copy(socketBaseQuat);
      if (shootKick > 0.005 || isReloading) {
        _qDelta.setFromAxisAngle(_axisX, shootKick * 0.16 - (isReloading ? 0.25 : 0));
        weaponSocket.quaternion.multiply(_qDelta);
      }
    }

    // 5. Procedural leg animation when walk/run/jump/crouch clips are absent
    if (!isGrounded && !actions.jump) {
      if (bones.rightUpLeg) _applyRootAxisDelta(bones.rightUpLeg, root, _axisX, 0.58);
      if (bones.rightLeg) _applyRootAxisDelta(bones.rightLeg, root, _axisX, -0.90);
      if (bones.leftUpLeg) _applyRootAxisDelta(bones.leftUpLeg, root, _axisX, -0.32);
      if (bones.leftLeg) _applyRootAxisDelta(bones.leftLeg, root, _axisX, -0.52);
    } else {
      const needCrouchLegs = isCrouching && !actions.crouch;
      const needMoveLegs = moveFactor > 0.05 && !(actions.walk || actions.run);
      if (needCrouchLegs || needMoveLegs) {
        const swing = needMoveLegs ? Math.sin(animTime) * 0.68 * moveFactor : 0;
        const crouchHip = needCrouchLegs ? 0.68 : 0;
        const crouchKnee = needCrouchLegs ? -1.18 : 0;

        const rHip = crouchHip + swing;
        const lHip = crouchHip - swing;
        const rKnee = crouchKnee - (needMoveLegs ? Math.max(0, -Math.cos(animTime)) * 0.85 * moveFactor : 0);
        const lKnee = crouchKnee - (needMoveLegs ? Math.max(0, Math.cos(animTime)) * 0.85 * moveFactor : 0);

        if (bones.rightUpLeg) _applyRootAxisDelta(bones.rightUpLeg, root, _axisX, rHip);
        if (bones.leftUpLeg) _applyRootAxisDelta(bones.leftUpLeg, root, _axisX, lHip);
        if (bones.rightLeg) _applyRootAxisDelta(bones.rightLeg, root, _axisX, rKnee);
        if (bones.leftLeg) _applyRootAxisDelta(bones.leftLeg, root, _axisX, lKnee);
        if (bones.rightFoot) _applyRootAxisDelta(bones.rightFoot, root, _axisX, -rHip * 0.35);
        if (bones.leftFoot) _applyRootAxisDelta(bones.leftFoot, root, _axisX, -lHip * 0.35);
      }
    }
  }

  const equipWeapon = (weaponId, skinId = 0, isStatTrack = false, statCount = 0) => {
    try {
      while (weaponSocket.children.length > 0) {
        weaponSocket.remove(weaponSocket.children.pop());
      }
      currentWeaponMesh = null;
      if (!weaponId || typeof createWeaponWorldMesh !== 'function') return null;
      currentWeaponMesh = createWeaponWorldMesh(weaponId, skinId, isStatTrack, statCount);
      if (currentWeaponMesh) {
        _alignWeaponInSocket();
        weaponSocket.add(currentWeaponMesh);
      }
      return currentWeaponMesh;
    } catch (err) {
      console.warn('Cyberpunk equipWeapon warning:', err);
      currentWeaponMesh = null;
      return null;
    }
  };

  if (options.weaponId) {
    equipWeapon(options.weaponId, options.weaponSkinId || 0, !!options.isStatTrack, options.statCount || 0);
  }

  const poseLobbyIdle = (t = 0) => {
    let dt = 0.016;
    if (lastLobbyTime !== null && Number.isFinite(t)) {
      dt = Math.min(0.05, Math.max(0.001, t - lastLobbyTime));
    }
    lastLobbyTime = Number.isFinite(t) ? t : 0;
    if (currentWeaponMesh) currentWeaponMesh.visible = true;
    setFirstPersonMode(false);
    updateAnimation(dt, {
      speed: 0,
      isGrounded: true,
      isCrouching: false,
      isReloading: false,
      isDead: false,
      aimPitch: 0,
    });
  };

  const poseCombat = ({
    walkPhase = 0,
    speed = null,
    crouching = false,
    recoil = 0,
    reloading = false,
    grounded = true,
    aimPitch = 0,
    dt = null,
  } = {}) => {
    const now = performance.now();
    const measuredDt = (now - lastCombatMs) * 0.001;
    lastCombatMs = now;
    const safeDt = typeof dt === 'number' && dt > 0 ? Math.min(0.05, dt) : Math.min(0.05, Math.max(0.001, measuredDt));

    const phaseDelta = Math.abs((walkPhase || 0) - lastWalkPhase);
    lastWalkPhase = walkPhase || 0;
    const effectiveSpeed = typeof speed === 'number' && Number.isFinite(speed)
      ? speed
      : Math.min(6.2, (phaseDelta / Math.max(0.005, safeDt)) * 0.45);

    if (recoil >= 0.85) {
      triggerShoot();
    }
    updateAnimation(safeDt, {
      speed: effectiveSpeed,
      isGrounded: grounded !== false,
      isCrouching: !!crouching,
      isReloading: !!reloading,
      isDead: false,
      aimPitch: aimPitch || 0,
    });
  };

  const poseDeath = (explicitDt = null) => {
    const safeDt = typeof explicitDt === 'number' && explicitDt > 0 ? Math.min(0.05, explicitDt) : 0.016;
    updateAnimation(safeDt, {
      speed: 0,
      isGrounded: true,
      isCrouching: false,
      isReloading: false,
      isDead: true,
      aimPitch: 0,
    });
    return true;
  };

  const poseSkydiving = (t = 0) => {
    poseLobbyIdle(t);
  };

  const unsubReady = onGokuGlbReady((gltfData) => {
    _mountGlbInstance(gltfData);
  });

  if (!isGokuGlbReady()) {
    preloadGokuGlb();
  }

  const dispose = () => {
    disposed = true;
    try { unsubReady(); } catch {}
    if (mixer && clonedScene) {
      try {
        mixer.stopAllAction();
        mixer.uncacheRoot(clonedScene);
      } catch {}
    }
    mixer = null;
    actions = {};
  };

  return {
    root,
    group: root,
    skinKey: 'goku',
    isGlbCharacter: true,
    isArticulatedGoku: true,
    isCyberpunkGlb: true,
    pelvis: deathPivot,
    spine: deathPivot,
    chest: facingPivot,
    neck: bones.neck || facingPivot,
    headGroup: bones.head || facingPivot,
    upperBody: deathPivot,
    bodyMesh: null,
    headMesh: null,
    leftLeg: bones.leftUpLeg || null,
    rightLeg: bones.rightUpLeg || null,
    limbs: null,
    pivots: bones,
    weaponSocket,
    weaponMount: weaponSocket,
    getWeaponMesh: () => currentWeaponMesh,
    getAllMeshes: () => allMeshes,
    equipWeapon,
    poseLobbyIdle,
    poseCombat,
    poseSkydiving,
    poseDeath,
    triggerShoot,
    triggerHit,
    resetPose,
    updateAnimation,
    setFirstPersonMode,
    setFirstPersonHidden: (hide) => setFirstPersonMode(!!hide),
    dispose,
    clampRig: () => {},
  };
}

export const buildGokuCharacterRig = buildCyberpunkCharacterRig;
