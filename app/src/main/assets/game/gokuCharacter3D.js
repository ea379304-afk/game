import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { ANIMATED_RGB_MATERIALS } from './skinMaterial.js';
import {
  isolateMaterials,
  resetManualBoneOffsets,
  stabilizeLeftArmRig,
  loadGlbCached,
  resolveWeaponPreset,
} from './fps-rig-ak47-fix.js';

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

  _loadError = null;
  _loadPromise = (async () => {
    try {
      const gltf = await loadGlbCached(CYBERPUNK_GLB_URL);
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
      _loadPromise = null; // Allow clean retry on subsequent calls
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

// Kick off background fetch immediately on module import so Lobby & Matches mount ASAP
try {
  preloadGokuGlb();
} catch (err) {
  console.error('[CyberpunkGLB] Falha ao iniciar pré-carregamento:', { url: CYBERPUNK_GLB_URL, error: err });
}

// Reusable temp vectors/quaternions for zero-GC per-frame bone & IK math
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _pS = new THREE.Vector3();
const _pE = new THREE.Vector3();
const _pT = new THREE.Vector3();
const _vCur = new THREE.Vector3();
const _vTarget = new THREE.Vector3();
const _vAxis = new THREE.Vector3();
const _vPole = new THREE.Vector3();
const _vPerp = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vFinger = new THREE.Vector3();
const _vInward = new THREE.Vector3();
const _vAcross = new THREE.Vector3();
const _vCurlAxis = new THREE.Vector3();
const _vVert = new THREE.Vector3();
const _vRightGripW = new THREE.Vector3();
const _vLeftGripW = new THREE.Vector3();
const _vWeaponFwd = new THREE.Vector3();
const _vWeaponUp = new THREE.Vector3();
const _vWeaponRight = new THREE.Vector3();
const _vHandScale = new THREE.Vector3();
const _vPalmWorld = new THREE.Vector3();
const _vFingDir = new THREE.Vector3();
const _vThumbSide = new THREE.Vector3();
const _vOutward = new THREE.Vector3();
const _vWristTarget = new THREE.Vector3();

const _qRoot = new THREE.Quaternion();
const _qParent = new THREE.Quaternion();
const _qInvParent = new THREE.Quaternion();
const _qBoneWorld = new THREE.Quaternion();
const _qTargetWorld = new THREE.Quaternion();
const _qDelta = new THREE.Quaternion();
const _qId = new THREE.Quaternion();
const _qWeaponW = new THREE.Quaternion();
const _qHandTargetW = new THREE.Quaternion();
const _qOrient = new THREE.Quaternion();
const _mHandBasis = new THREE.Matrix4();
const _eWeapon = new THREE.Euler(0, 0, 0, 'YXZ');

const _axisX = new THREE.Vector3(1, 0, 0);
const _axisY = new THREE.Vector3(0, 1, 0);
const _axisZ = new THREE.Vector3(0, 0, 1);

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
    if (/^r(shoulder|clavicle|arm|upperarm|forearm|lowerarm|elbow|hand|wrist|upleg|thigh|leg|knee|calf|shin|foot|thumb|index|middle|ring|pinky)/.test(compact)) return true;
    if (/(shoulder|clavicle|arm|upperarm|forearm|lowerarm|elbow|hand|wrist|upleg|thigh|leg|knee|calf|shin|foot)r\d*$/.test(compact)) return true;
    return false;
  }
  if (/(^|[._\s-])(l|lt|left)([._\s-]|$)/.test(norm)) return true;
  if (/left/.test(compact)) return true;
  if (/^l(shoulder|clavicle|arm|upperarm|forearm|lowerarm|elbow|hand|wrist|upleg|thigh|leg|knee|calf|shin|foot|thumb|index|middle|ring|pinky)/.test(compact)) return true;
  if (/(shoulder|clavicle|arm|upperarm|forearm|lowerarm|elbow|hand|wrist|upleg|thigh|leg|knee|calf|shin|foot)l\d*$/.test(compact)) return true;
  return false;
}

function _collectAllBones(rootScene) {
  const allBones = [];
  const seen = new Set();
  const pushBone = (b) => {
    if (b && !seen.has(b)) {
      seen.add(b);
      allBones.push(b);
    }
  };
  rootScene.traverse((obj) => {
    if (obj.isSkinnedMesh && obj.skeleton?.bones?.length) {
      for (const b of obj.skeleton.bones) pushBone(b);
    }
    if (obj.isBone) pushBone(obj);
  });
  return allBones;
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
    if (/^(hips|pelvis)(\d*)$/.test(compact) || /^hips00$/.test(compact)) return 110;
    if (/^(rootbone|cog|waist|hip)/.test(compact)) return 85;
    if (/(hips|pelvis)/.test(compact)) return 70;
    return 0;
  });

  const spine = pickBest((norm, compact) => {
    if (_isFingerOrToe(compact)) return 0;
    if (/^spine1(\d*)$/.test(compact) || /^spine$/.test(compact) || /^abdomen$/.test(compact)) return 115;
    if (/^spine1/.test(compact) || /^spine01/.test(compact)) return 105;
    if (/spine/.test(compact) && !/(spine2|spine3|spine02|spine03|upper)/.test(compact)) return 80;
    return 0;
  });

  const spineMid = pickBest((norm, compact) => {
    if (_isFingerOrToe(compact)) return 0;
    if (/^spine2(\d*)$/.test(compact) || /^spine02/.test(compact)) return 115;
    return 0;
  });

  const chest = pickBest((norm, compact) => {
    if (_isFingerOrToe(compact)) return 0;
    if (/^spine3(\d*)$/.test(compact) || /^spine03/.test(compact)) return 125;
    if (/^(chest|upperchest|thorax|ribcage)/.test(compact)) return 115;
    if (/^spine2/.test(compact) || /^spine02/.test(compact)) return 90;
    if (/(chest|upperchest|spine3|spine2|torso)/.test(compact)) return 75;
    return 0;
  });

  const neck = pickBest((norm, compact) => {
    if (_isFingerOrToe(compact)) return 0;
    if (/^neck(\d*)$/.test(compact)) return 115;
    if (/neck/.test(compact)) return 75;
    return 0;
  });

  const head = pickBest((norm, compact) => {
    if (_isFingerOrToe(compact) || /headtop|end|nub/.test(compact)) return 0;
    if (/^head(\d*)$/.test(compact)) return 115;
    if (/head/.test(compact) && !/shoulder|band/.test(compact)) return 75;
    return 0;
  });

  const findSideBone = (side, category) =>
    pickBest((norm, compact) => {
      if (_isFingerOrToe(compact)) return 0;
      if (!_hasSide(norm, compact, side)) return 0;
      if (category === 'shoulder') {
        if (/(shoulder|clavicle|collar)/.test(compact) && !/upperarm|forearm/.test(compact)) return 105;
      } else if (category === 'upperarm') {
        if (/(upperarm|uparm)/.test(compact)) return 120;
        if (/(arm)/.test(compact) && !/(fore|lower|hand|shoulder|clavicle|elbow)/.test(compact)) return 105;
      } else if (category === 'forearm') {
        if (/(forearm|lowerarm|lowarm)/.test(compact)) return 120;
        if (/elbow/.test(compact)) return 85;
      } else if (category === 'hand') {
        if (/(hand|wrist|palm)/.test(compact) && !/(fore|upper|shoulder|socket|gun|weapon)/.test(compact)) return 120;
      } else if (category === 'upleg') {
        if (/(upleg|thigh|upperleg)/.test(compact)) return 120;
        if (/^(l|r|left|right)leg(\d*)$/.test(compact)) return 110;
        if (/hip/.test(compact) && !/hips/.test(compact)) return 80;
      } else if (category === 'leg') {
        if (/(calf|shin|lowerleg|lowleg|knee)/.test(compact)) return 120;
        if (/leg/.test(compact) && !/(up|thigh|foot)/.test(compact) && !/^(l|r|left|right)leg(\d*)$/.test(compact)) return 90;
      } else if (category === 'foot') {
        if (/(foot|ankle)/.test(compact)) return 110;
      }
      return 0;
    });

  const collectFingerChain = (side, fingerName) => {
    const matches = [];
    for (const c of candidates) {
      if (!_hasSide(c.norm, c.compact, side)) continue;
      if (!c.compact.includes(fingerName)) continue;
      if (/(end|nub|tip)/.test(c.compact)) continue;
      matches.push(c);
    }
    // Sort proximal -> distal by hierarchy depth from hand
    const getDepth = (n) => {
      let d = 0;
      let p = n;
      while (p && d < 16) {
        p = p.parent;
        d++;
      }
      return d;
    };
    matches.sort((a, b) => getDepth(a.node) - getDepth(b.node));
    return matches.map((m) => m.node);
  };

  return {
    hips,
    spine,
    spineMid,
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
    rightFingers: {
      thumb: collectFingerChain('right', 'thumb'),
      index: collectFingerChain('right', 'index'),
      middle: collectFingerChain('right', 'middle'),
      ring: collectFingerChain('right', 'ring'),
      pinky: collectFingerChain('right', 'pinky'),
    },
    leftFingers: {
      thumb: collectFingerChain('left', 'thumb'),
      index: collectFingerChain('left', 'index'),
      middle: collectFingerChain('left', 'middle'),
      ring: collectFingerChain('left', 'ring'),
      pinky: collectFingerChain('left', 'pinky'),
    },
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

  clips.idle = findByRegex(/(idle|stand|breath|wait|combat_idle|rifle_idle|aim_idle|a[-_\s]?pose)/);
  clips.walk = findByRegex(/(walk|strut|march|patrol)/);
  clips.run = findByRegex(/(run|sprint|jog|locomotion|move)/);
  clips.jump = findByRegex(/(jump|air|fall|leap|hop)/);
  clips.crouch = findByRegex(/(crouch|duck|squat|sneak)/);
  clips.shoot = findByRegex(/(shoot|fire|attack|shot|recoil|gunfire)/);
  clips.reload = findByRegex(/(reload|mag|chamber)/);
  clips.hit = findByRegex(/(hit|damage|hurt|flinch|impact)/);
  clips.death = findByRegex(/(death|die|dead|knockout|ko|fall_down)/);

  if (!clips.idle) {
    const nonT = animations.find((c) => !/t[-_\s]?pose|bind/.test(String(c?.name || '').toLowerCase()));
    if (nonT && nonT !== clips.death) {
      clips.idle = nonT;
    } else if (animations[0] && animations[0] !== clips.death) {
      clips.idle = animations[0];
    }
  }
  return clips;
}

function _isStaticBindClip(clip) {
  if (!clip) return true;
  if ((clip.duration || 0) <= 0.08) return true;
  const nm = String(clip.name || '').trim().toLowerCase();
  return /^(a[-_\s]?pose|t[-_\s]?pose|bind([-_\s]?pose)?|rest([-_\s]?pose)?)$/.test(nm);
}

function _collectDrivenBones(clip, rootObj, allBones) {
  const driven = new Set();
  if (!clip || !Array.isArray(clip.tracks) || !rootObj) return driven;
  const boneByName = new Map();
  if (Array.isArray(allBones)) {
    for (const b of allBones) {
      if (b?.name) boneByName.set(String(b.name).toLowerCase(), b);
    }
  }
  for (const track of clip.tracks) {
    const rawTarget = String(track?.name || '').split('.')[0];
    if (!rawTarget) continue;
    let node = boneByName.get(rawTarget.toLowerCase()) || rootObj.getObjectByName(rawTarget);
    if (node && node.isBone) {
      driven.add(node);
    }
  }
  return driven;
}

function _computeSkinnedWorldBox(rootObj) {
  const box = new THREE.Box3();
  let hasPoints = false;
  rootObj.updateMatrixWorld(true);
  rootObj.traverse((obj) => {
    if (!obj.visible) return;
    if (obj.isSkinnedMesh && obj.geometry?.attributes?.position) {
      try { obj.skeleton?.update(); } catch {}
      const posAttr = obj.geometry.attributes.position;
      const count = posAttr.count;
      const stride = count > 6000 ? 2 : 1;
      for (let i = 0; i < count; i += stride) {
        if (typeof obj.getVertexPosition === 'function') {
          obj.getVertexPosition(i, _vVert);
        } else {
          _vVert.fromBufferAttribute(posAttr, i);
        }
        _vVert.applyMatrix4(obj.matrixWorld);
        if (Number.isFinite(_vVert.x) && Number.isFinite(_vVert.y) && Number.isFinite(_vVert.z)) {
          box.expandByPoint(_vVert);
          hasPoints = true;
        }
      }
    } else if (obj.isMesh && obj.geometry?.attributes?.position) {
      obj.geometry.computeBoundingBox?.();
      if (obj.geometry.boundingBox) {
        const b = obj.geometry.boundingBox.clone().applyMatrix4(obj.matrixWorld);
        box.union(b);
        hasPoints = true;
      }
    }
  });
  if (!hasPoints || box.isEmpty()) {
    box.setFromObject(rootObj);
  }
  return box;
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

function _steerBoneTowardWorldPoint(bone, childRef, targetWorldPos, blend = 1.0) {
  if (!bone || !childRef || !targetWorldPos || blend <= 0.001) return;
  bone.updateMatrixWorld(true);
  childRef.updateMatrixWorld(true);
  bone.getWorldPosition(_pA);
  childRef.getWorldPosition(_pB);
  _vCur.subVectors(_pB, _pA);
  _vTarget.subVectors(targetWorldPos, _pA);
  if (_vCur.lengthSq() < 1e-7 || _vTarget.lengthSq() < 1e-7) return;
  _vCur.normalize();
  _vTarget.normalize();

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

/**
 * Exact 2-bone analytical IK in world space anchored to rootObj orientation.
 * Solves elbow world position E between shoulder S and target T along poleDirRoot,
 * then steers upperArm (S->E) and foreArm (E->T) deterministically without twist accumulation.
 */
function _solveTwoBoneArmIK(upperArm, foreArm, handBone, targetWorldPos, poleDirRoot, rootObj, len1, len2) {
  if (!upperArm || !foreArm || !handBone || !targetWorldPos || !rootObj) return;
  upperArm.updateMatrixWorld(true);
  upperArm.getWorldPosition(_pS);
  rootObj.getWorldQuaternion(_qRoot);

  _vDir.subVectors(targetWorldPos, _pS);
  const rawDist = _vDir.length();
  if (rawDist < 1e-5) return;
  _vDir.divideScalar(rawDist);

  const l1 = Math.max(0.08, len1);
  const l2 = Math.max(0.08, len2);
  const minDist = Math.abs(l1 - l2) + 0.03;
  const maxDist = (l1 + l2) * 0.985;
  const d = THREE.MathUtils.clamp(rawDist, minDist, maxDist);

  _pT.copy(_pS).addScaledVector(_vDir, d);

  // Law of cosines for elbow projection along S->T and bend perpendicular toward pole
  const cosAngle = THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -0.999, 0.999);
  const projDist = l1 * cosAngle;
  const bendDist = l1 * Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));

  _vPole.copy(poleDirRoot).normalize().applyQuaternion(_qRoot);
  // Orthogonalize pole against _vDir
  _vPerp.copy(_vPole).addScaledVector(_vDir, -_vPole.dot(_vDir));
  if (_vPerp.lengthSq() < 1e-5) {
    _vPerp.set(0, -1, 0).applyQuaternion(_qRoot);
    _vPerp.addScaledVector(_vDir, -_vPerp.dot(_vDir));
  }
  if (_vPerp.lengthSq() > 1e-6) {
    _vPerp.normalize();
  }

  _pE.copy(_pS).addScaledVector(_vDir, projDist).addScaledVector(_vPerp, bendDist);

  _steerBoneTowardWorldPoint(upperArm, foreArm, _pE, 1.0);
  _steerBoneTowardWorldPoint(foreArm, handBone, _pT, 1.0);
}

function _buildFingerCurlAxes(handBone, fingerMap, isRight, rootSpaceScene) {
  const axes = new Map();
  if (!handBone || !fingerMap) return axes;
  handBone.updateMatrixWorld(true);
  rootSpaceScene.updateMatrixWorld(true);

  const midFirst = fingerMap.middle?.[0];
  const idxFirst = fingerMap.index?.[0];
  const pnkFirst = fingerMap.pinky?.[0];
  const thmFirst = fingerMap.thumb?.[0];

  // Compute true inward direction dynamically from hand toward root center on horizontal XZ
  handBone.getWorldPosition(_pA);
  rootSpaceScene.getWorldPosition(_pB);
  const inwardWorld = new THREE.Vector3(_pB.x - _pA.x, 0, _pB.z - _pA.z);
  if (inwardWorld.lengthSq() < 1e-4) {
    inwardWorld.set(isRight ? -1 : 1, 0, 0);
  } else {
    inwardWorld.normalize();
  }
  if (midFirst && idxFirst && pnkFirst) {
    handBone.getWorldPosition(_pA);
    midFirst.getWorldPosition(_pB);
    const fingerDir = _vFinger.subVectors(_pB, _pA).normalize();
    idxFirst.getWorldPosition(_pA);
    pnkFirst.getWorldPosition(_pB);
    const across = _vAcross.subVectors(_pA, _pB).normalize();
    const palmCand = new THREE.Vector3().crossVectors(fingerDir, across).normalize();
    if (palmCand.dot(inwardWorld) < 0) palmCand.negate();
    if (palmCand.lengthSq() > 0.2) inwardWorld.copy(palmCand);
  }

  // Compute thumb-to-pinky across-palm direction in world space so thumb curls across palm regardless of root facing
  const thumbAcross = new THREE.Vector3(0, -0.45, 0);
  if (thmFirst && pnkFirst) {
    thmFirst.getWorldPosition(_pA);
    pnkFirst.getWorldPosition(_pB);
    thumbAcross.subVectors(_pB, _pA);
    if (thumbAcross.lengthSq() > 1e-5) thumbAcross.normalize();
  }

  for (const [fName, list] of Object.entries(fingerMap)) {
    if (!Array.isArray(list)) continue;
    let prevWorldAxis = null;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const next = list[i + 1] || b.children?.[0];
      if (!b) continue;
      b.getWorldPosition(_pA);
      if (next) {
        next.getWorldPosition(_pB);
        _vFinger.subVectors(_pB, _pA);
      } else {
        handBone.getWorldPosition(_pB);
        _vFinger.subVectors(_pA, _pB);
      }
      if (_vFinger.lengthSq() < 1e-7) _vFinger.set(0, -1, 0);
      _vFinger.normalize();

      if (fName === 'thumb') {
        _vInward.copy(inwardWorld).multiplyScalar(0.82).addScaledVector(thumbAcross, 0.56).normalize();
      } else {
        _vInward.copy(inwardWorld);
      }
      _vCurlAxis.crossVectors(_vFinger, _vInward);
      if (_vCurlAxis.lengthSq() < 1e-5) {
        _vCurlAxis.set(0, 0, 1);
      } else {
        _vCurlAxis.normalize();
      }
      // Garante consistência na cadeia proximal->distal para que pontas dos dedos nunca dobrem ao contrário
      if (prevWorldAxis && _vCurlAxis.dot(prevWorldAxis) < 0) {
        _vCurlAxis.negate();
      }
      prevWorldAxis = _vCurlAxis.clone();

      b.getWorldQuaternion(_qBoneWorld);
      const qBoneInv = _qBoneWorld.clone().invert();
      const localCurl = _vCurlAxis.clone().applyQuaternion(qBoneInv).normalize();
      const localSpread = _vInward.clone().applyQuaternion(qBoneInv).normalize();
      axes.set(b, { curl: localCurl, spread: localSpread });
    }
  }
  return axes;
}

function _applyFingerCurl(fingerMap, curlAxes, pose = {}) {
  if (!fingerMap || !curlAxes) return;
  const mapVal = (name) => {
    const raw = typeof pose === 'number' ? pose : (pose?.[name] ?? 0.82);
    return THREE.MathUtils.clamp(raw, 0, 1);
  };
  const thumbSpread = typeof pose === 'object' && pose !== null ? THREE.MathUtils.clamp(pose.thumbSpread ?? 0, -0.5, 1) : 0;
  const indexSpread = typeof pose === 'object' && pose !== null ? THREE.MathUtils.clamp(pose.indexSpread ?? 0, -0.5, 1) : 0;

  for (const fName of ['thumb', 'index', 'middle', 'ring', 'pinky']) {
    const list = fingerMap[fName];
    if (!Array.isArray(list) || list.length === 0) continue;
    const amt = mapVal(fName);
    const maxAngle = fName === 'thumb' ? 0.56 : 1.04;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const axisEntry = curlAxes.get(b);
      if (!axisEntry) continue;
      const curlAxis = axisEntry.isVector3 ? axisEntry : axisEntry.curl;
      const spreadAxis = axisEntry.spread || null;
      if (!curlAxis) continue;

      if (i === 0 && spreadAxis) {
        const spAmt = fName === 'thumb' ? thumbSpread * 0.44 : (fName === 'index' ? indexSpread * 0.24 : 0);
        if (Math.abs(spAmt) > 1e-4) {
          _qDelta.setFromAxisAngle(spreadAxis, spAmt);
          b.quaternion.multiply(_qDelta).normalize();
        }
      }

      const weight = i === 0 ? 0.82 : (i === 1 ? 1.0 : 0.78);
      _qDelta.setFromAxisAngle(curlAxis, amt * maxAngle * weight);
      b.quaternion.multiply(_qDelta).normalize();
    }
  }
}

/**
 * Filter a SkinnedMesh geometry index buffer so ONLY triangles weighted to matching bones remain.
 * Used in 1st-person viewmodel to cleanly isolate Left Arm (Object_68) and Right Arm (Object_70)
 * with zero collar/torso/leg/head triangles.
 */
function _filterSkinnedMeshByBones(skinnedMesh, allowedBoneRegex, minAllowedWeight = 0.50) {
  if (!skinnedMesh?.isSkinnedMesh || !skinnedMesh.geometry || !skinnedMesh.skeleton?.bones) return false;
  const bones = skinnedMesh.skeleton.bones;
  const allowedIndices = new Set();
  for (let i = 0; i < bones.length; i++) {
    const nm = String(bones[i]?.name || '').toLowerCase();
    if (allowedBoneRegex.test(nm)) {
      allowedIndices.add(i);
    }
  }
  if (allowedIndices.size === 0) return false;

  const geo = skinnedMesh.geometry.clone();
  const sIdx = geo.attributes.skinIndex;
  const sWgt = geo.attributes.skinWeight;
  const pos = geo.attributes.position;
  if (!sIdx || !sWgt || !pos) return false;

  const vertOk = new Uint8Array(pos.count);
  for (let v = 0; v < pos.count; v++) {
    let w = 0;
    if (allowedIndices.has(sIdx.getX(v))) w += sWgt.getX(v);
    if (allowedIndices.has(sIdx.getY(v))) w += sWgt.getY(v);
    if (allowedIndices.has(sIdx.getZ(v))) w += sWgt.getZ(v);
    if (allowedIndices.has(sIdx.getW(v))) w += sWgt.getW(v);
    vertOk[v] = w >= minAllowedWeight ? 1 : 0;
  }

  const indexAttr = geo.getIndex();
  const kept = [];
  if (indexAttr) {
    const arr = indexAttr.array;
    for (let i = 0; i + 2 < arr.length; i += 3) {
      const a = arr[i];
      const b = arr[i + 1];
      const c = arr[i + 2];
      if (vertOk[a] && vertOk[b] && vertOk[c]) {
        kept.push(a, b, c);
      }
    }
  } else {
    for (let i = 0; i + 2 < pos.count; i += 3) {
      if (vertOk[i] && vertOk[i + 1] && vertOk[i + 2]) {
        kept.push(i, i + 1, i + 2);
      }
    }
  }

  if (kept.length === 0) return false;
  geo.setIndex(kept);
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
  skinnedMesh.geometry = geo;
  return true;
}

function _isHeadOrAccessoryMeshName(nm) {
  return /(object_72|object_74|object_76|object_78|head|hair|helmet|visor|face|mask|hood|hat|glass|eye|capuz)/.test(nm);
}

function _isArmMeshName(nm) {
  return /(object_68|arm|forearm|elbow|hand|wrist|glove|sleeve|finger)/.test(nm);
}

const _tmpSkinColor = new THREE.Color();
function _cloneAndTintMeshMaterials(obj, tintHex = null, tintStrength = 0.22, accentHex = null, rgbEffect = false, trackedRgbMats = null) {
  isolateMaterials(obj, { preserveOriginalColors: true });
  const applyOne = (mat) => {
    if (!mat) return;
    if (tintHex !== null && tintHex !== undefined && mat.color && tintStrength > 0.001) {
      try {
        _tmpSkinColor.set(tintHex);
        mat.color.lerp(_tmpSkinColor, THREE.MathUtils.clamp(tintStrength, 0, 0.55));
      } catch {}
    }
    if (rgbEffect && mat.emissive) {
      try {
        if (accentHex !== null && accentHex !== undefined) {
          _tmpSkinColor.set(accentHex);
          mat.emissive.lerp(_tmpSkinColor, 0.35);
        }
        mat.emissiveIntensity = Math.min(0.32, Math.max(mat.emissiveIntensity || 0, 0.18));
        ANIMATED_RGB_MATERIALS.add(mat);
        if (trackedRgbMats) trackedRgbMats.push(mat);
      } catch {}
    } else if (accentHex !== null && accentHex !== undefined && mat.emissive && tintStrength >= 0.30) {
      try {
        _tmpSkinColor.set(accentHex);
        mat.emissive.copy(_tmpSkinColor).multiplyScalar(0.12);
        if ('emissiveIntensity' in mat) mat.emissiveIntensity = 0.25;
      } catch {}
    } else if (mat.emissive) {
      mat.emissive.setHex(0x000000);
      if ('emissiveIntensity' in mat) mat.emissiveIntensity = 0;
    }
    mat.needsUpdate = true;
  };
  if (Array.isArray(obj.material)) {
    obj.material.forEach(applyOne);
  } else if (obj.material) {
    applyOne(obj.material);
  }
}

function _isDefaultAgentSkin(agentSkin) {
  const id = agentSkin?.id || '';
  return !id || id === 'ct_default_patrol' || id === 'tr_default_raider' || id === 'tr_goku';
}

function _isDefaultGloveSkin(gloveSkin) {
  const id = gloveSkin?.id || '';
  return !id || id === 'tactical_default' || id === 'glove_tactical_black';
}

function _getCategorySocketPose(handMode = 'rifle', isFirstPerson = false) {
  if (handMode === 'knife') {
    return {
      posX: 0.002,
      posY: isFirstPerson ? 0.002 : 0.002,
      posZ: isFirstPerson ? -0.003 : -0.002,
      rotX: 0,
      rotY: 0,
      rotZ: -0.04,
    };
  }
  if (handMode === 'pistol') {
    return {
      posX: 0.003,
      posY: -0.004,
      posZ: -0.005,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
    };
  }
  if (handMode === 'nade') {
    return {
      posX: 0.0,
      posY: -0.006,
      posZ: -0.006,
      rotX: 0.12,
      rotY: 0,
      rotZ: 0,
    };
  }
  return {
    posX: 0.002,
    posY: -0.004,
    posZ: -0.004,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
  };
}

/**
 * Computes the constant local rotation inside `handBone` whose axes map to:
 *   -Z = direction from wrist to fingers,
 *   +Y = thumb/top edge of grip,
 *   +X = outward (back of right hand / inward palm of left hand in A-pose).
 * Works cleanly regardless of the GLB skeleton's internal rest-bone roll.
 */
function _calibrateHandBasisLocalQuat(handBone, fingerMap, rootObj, foreArm = null) {
  const result = {
    socketBaseQuat: new THREE.Quaternion(),
    palmDist: 0.052,
    foreRefLocal: new THREE.Vector3(1, 0, 0),
    handRefLocal: new THREE.Vector3(1, 0, 0),
  };
  if (!handBone || !rootObj) return result;
  rootObj.updateMatrixWorld(true);

  rootObj.getWorldQuaternion(_qRoot);
  const qRootInv = _qRoot.clone().invert();
  handBone.getWorldQuaternion(_qBoneWorld);
  const qHandRestInRoot = qRootInv.clone().multiply(_qBoneWorld);

  handBone.getWorldPosition(_pA);
  rootObj.worldToLocal(_pA);

  const midFirst = fingerMap?.middle?.[0] || fingerMap?.index?.[0] || fingerMap?.ring?.[0];
  if (midFirst) {
    midFirst.getWorldPosition(_pB);
    rootObj.worldToLocal(_pB);
    _vFingDir.subVectors(_pB, _pA);
    const len = _vFingDir.length();
    if (len > 0.005) {
      result.palmDist = THREE.MathUtils.clamp(len * 0.62, 0.042, 0.068);
      _vFingDir.divideScalar(len);
    } else {
      _vFingDir.set(0, -1, 0);
    }
  } else {
    _vFingDir.set(0, -1, 0);
  }

  const idxFirst = fingerMap?.index?.[0];
  const pnkFirst = fingerMap?.pinky?.[0];
  const thmFirst = fingerMap?.thumb?.[0];
  const thmRefVec = new THREE.Vector3(0, 0, -1);
  if (thmFirst) {
    handBone.getWorldPosition(_pA);
    thmFirst.getWorldPosition(_pB);
    rootObj.worldToLocal(_pA);
    rootObj.worldToLocal(_pB);
    thmRefVec.subVectors(_pB, _pA);
  }
  if (idxFirst && pnkFirst) {
    idxFirst.getWorldPosition(_pA);
    pnkFirst.getWorldPosition(_pB);
    rootObj.worldToLocal(_pA);
    rootObj.worldToLocal(_pB);
    _vThumbSide.subVectors(_pA, _pB);
  } else if (thmFirst) {
    _vThumbSide.copy(thmRefVec);
  } else {
    _vThumbSide.set(0, 0, -1);
  }

  // Garante que +Y da base da mão sempre aponte para o lado real do polegar (nunca para o mindinho!)
  if (thmFirst && thmRefVec.lengthSq() > 1e-6 && _vThumbSide.dot(thmRefVec) < 0) {
    _vThumbSide.negate();
  }

  // Orthogonalize thumb edge against fingers direction
  _vThumbSide.addScaledVector(_vFingDir, -_vThumbSide.dot(_vFingDir));
  if (_vThumbSide.lengthSq() < 1e-5) {
    _vThumbSide.set(0, 0, -1).addScaledVector(_vFingDir, -_vFingDir.z);
  }
  _vThumbSide.normalize();

  // Base ortonormal destra com -Z ao longo dos dedos e +Y sempre apontando para o polegar real
  _vOutward.crossVectors(_vFingDir, _vThumbSide);
  if (_vOutward.lengthSq() < 1e-5) {
    _vOutward.set(1, 0, 0);
  } else {
    _vOutward.normalize();
  }
  _vThumbSide.crossVectors(_vOutward, _vFingDir).normalize();

  const colZ = _vFingDir.clone().negate();
  _mHandBasis.makeBasis(_vOutward, _vThumbSide, colZ);
  const qBasisInRoot = new THREE.Quaternion().setFromRotationMatrix(_mHandBasis);

  result.socketBaseQuat.copy(qHandRestInRoot).invert().multiply(qBasisInRoot).normalize();

  // Capture shared A-pose outward direction in BOTH foreArm and handBone local spaces
  // so forearm pronation/supination twist always matches the wrist cleanly without pinching.
  const outwardWorld = _vOutward.clone().applyQuaternion(_qRoot).normalize();
  const qHandInv = _qBoneWorld.clone().invert();
  result.handRefLocal.copy(outwardWorld).applyQuaternion(qHandInv).normalize();
  if (foreArm) {
    foreArm.getWorldQuaternion(_qParent);
    const qForeInv = _qParent.clone().invert();
    result.foreRefLocal.copy(outwardWorld).applyQuaternion(qForeInv).normalize();
  } else {
    result.foreRefLocal.copy(result.handRefLocal);
  }

  return result;
}

function _setBoneWorldQuaternion(bone, targetWorldQuat) {
  if (!bone || !bone.parent) return;
  bone.parent.getWorldQuaternion(_qParent);
  _qInvParent.copy(_qParent).invert();
  bone.quaternion.multiplyQuaternions(_qInvParent, targetWorldQuat).normalize();
  bone.updateMatrixWorld(true);
}

/**
 * Distributes wrist pronation/supination twist smoothly along the forearm bone
 * so the wrist skinning (especially left black prosthetic forearm -> l hand_030) never pinches 90 degrees.
 */
function _alignForearmTwistToHand(foreArm, handBone, targetHandWorldQuat, foreRefLocal, handRefLocal, blend = 0.72) {
  if (!foreArm || !handBone || !targetHandWorldQuat || !foreRefLocal || !handRefLocal || blend <= 0.001) return;
  foreArm.updateMatrixWorld(true);
  handBone.updateMatrixWorld(true);
  foreArm.getWorldPosition(_pA);
  handBone.getWorldPosition(_pB);
  _vDir.subVectors(_pB, _pA);
  if (_vDir.lengthSq() < 1e-6) return;
  _vDir.normalize();

  foreArm.getWorldQuaternion(_qBoneWorld);
  _vCur.copy(foreRefLocal).applyQuaternion(_qBoneWorld);
  _vCur.addScaledVector(_vDir, -_vCur.dot(_vDir));

  _vTarget.copy(handRefLocal).applyQuaternion(targetHandWorldQuat);
  _vTarget.addScaledVector(_vDir, -_vTarget.dot(_vDir));

  if (_vCur.lengthSq() < 1e-5 || _vTarget.lengthSq() < 1e-5) return;
  _vCur.normalize();
  _vTarget.normalize();

  _vAxis.crossVectors(_vCur, _vTarget);
  const sinA = _vAxis.dot(_vDir);
  const cosA = THREE.MathUtils.clamp(_vCur.dot(_vTarget), -1, 1);
  const twistAngle = Math.atan2(sinA, cosA);
  if (!Number.isFinite(twistAngle) || Math.abs(twistAngle) < 1e-3) return;

  _qDelta.setFromAxisAngle(_vDir, twistAngle * blend);
  _qTargetWorld.multiplyQuaternions(_qDelta, _qBoneWorld).normalize();
  _setBoneWorldQuaternion(foreArm, _qTargetWorld);
  _setBoneWorldQuaternion(handBone, targetHandWorldQuat);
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

  // Weapon socket starts on deathPivot prior to GLB load, then re-parents DIRECTLY onto bones.rightHand (r hand_011)
  const weaponSocket = new THREE.Group();
  weaponSocket.name = 'WeaponSocket';
  weaponSocket.rotation.order = 'YXZ';
  deathPivot.add(weaponSocket);

  const weaponSocketSlot = new THREE.Group();
  weaponSocketSlot.name = 'WeaponSocketSlot';
  weaponSocket.add(weaponSocketSlot);

  let clonedScene = null;
  let mixer = null;
  let actions = {};
  let clips = {};
  let activeBaseAction = null;
  let activeBaseState = null;
  let bones = {};
  let allBones = [];
  let restQuats = new Map();
  let restPositions = new Map();
  let rightCurlAxes = new Map();
  let leftCurlAxes = new Map();
  let rightSocketBaseQuat = new THREE.Quaternion();
  let leftSocketBaseQuat = new THREE.Quaternion();
  let rightForeRefLocal = new THREE.Vector3(1, 0, 0);
  let rightHandRefLocal = new THREE.Vector3(1, 0, 0);
  let leftForeRefLocal = new THREE.Vector3(1, 0, 0);
  let leftHandRefLocal = new THREE.Vector3(1, 0, 0);
  let hasRightSocketCalibrated = false;
  let hasLeftSocketCalibrated = false;
  let rightPalmDist = 0.052;
  let leftPalmDist = 0.050;
  const _rightPalmOffsetLocal = new THREE.Vector3(-0.010, -0.014, -0.052);
  const _leftPalmCupLocal = new THREE.Vector3(0.014, -0.004, -0.050);

  let headMeshes = [];
  let torsoMeshes = [];
  let armMeshes = [];
  let allMeshes = [];
  let firstPersonEnabled = false;
  let disposed = false;

  let rightLen1 = 0.265;
  let rightLen2 = 0.235;
  let leftLen1 = 0.255;
  let leftLen2 = 0.245;

  let currentWeaponMesh = null;
  let currentHandMode = 'rifle';
  let currentRightGripLocal = new THREE.Vector3(0, -0.04, 0.02);
  let currentLeftGripLocal = new THREE.Vector3(0, -0.02, -0.24);
  let animTime = 0;
  let shootKick = 0;
  let hitPulse = 0;
  let wasReloadingState = false;
  let reloadElapsed = 0;
  let lastLobbyTime = null;
  let lastWalkPhase = 0;
  let lastCombatMs = performance.now();
  const trackedRgbMats = [];

  const agentSkinCfg = options?.agentSkin || null;
  const gloveSkinCfg = options?.gloveSkin || null;
  const customAgentActive = !_isDefaultAgentSkin(agentSkinCfg);
  const customGloveActive = !_isDefaultGloveSkin(gloveSkinCfg);

  // Fallback tático articulado imediato (aparece instantaneamente antes do download do GLB
  // e responde a corrida, agachar, rasteira, pulo, mira, disparo e recarga)
  let fallbackRigGroup = null;
  let fallbackJoints = null;
  if (!isGokuGlbReady()) {
    fallbackRigGroup = new THREE.Group();
    fallbackRigGroup.name = 'CyberpunkImmediateFallback';
    const pal = agentSkinCfg?.palette || {};
    const fbSuitMat = new THREE.MeshStandardMaterial({ color: pal.suit ?? 0x263142, roughness: 0.62, metalness: 0.22 });
    const fbVestMat = new THREE.MeshStandardMaterial({ color: pal.armor ?? pal.vest ?? 0x171d27, roughness: 0.52, metalness: 0.36 });
    const fbPantsMat = new THREE.MeshStandardMaterial({ color: pal.pants ?? pal.suit ?? 0x1e293b, roughness: 0.68, metalness: 0.16 });
    const fbHelmetMat = new THREE.MeshStandardMaterial({ color: pal.helmet ?? 0x1b2330, roughness: 0.44, metalness: 0.42 });
    const fbVisorMat = new THREE.MeshStandardMaterial({
      color: pal.visor ?? 0x38bdf8,
      emissive: pal.visor ?? 0x0284c7,
      emissiveIntensity: 0.72,
      roughness: 0.2,
      metalness: 0.75,
    });
    const fbGloveMat = new THREE.MeshStandardMaterial({
      color: gloveSkinCfg?.primary ?? pal.gloves ?? 0x111827,
      emissive: gloveSkinCfg?.hasRgbEffect ? (gloveSkinCfg.accent ?? 0x38bdf8) : 0x000000,
      emissiveIntensity: gloveSkinCfg?.hasRgbEffect ? 0.28 : 0,
      roughness: 0.52,
      metalness: 0.26,
    });

    const fbPelvis = new THREE.Group();
    fbPelvis.position.set(0, 0.92, 0);
    fallbackRigGroup.add(fbPelvis);

    const fbSpine = new THREE.Group();
    fbSpine.position.set(0, 0.08, 0);
    fbPelvis.add(fbSpine);

    const fbChest = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.31, 6, 12), fbSuitMat);
    fbChest.position.set(0, 0.24, 0);
    fbSpine.add(fbChest);

    const fbVest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.33, 0.24), fbVestMat);
    fbVest.position.set(0, 0.26, 0);
    fbSpine.add(fbVest);

    const fbHead = new THREE.Group();
    fbHead.position.set(0, 0.52, 0);
    fbSpine.add(fbHead);

    const fbHelmet = new THREE.Mesh(new THREE.SphereGeometry(0.132, 14, 12), fbHelmetMat);
    fbHelmet.position.set(0, 0.10, 0);
    fbHead.add(fbHelmet);

    const fbVisor = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.055, 0.11), fbVisorMat);
    fbVisor.position.set(0, 0.11, -0.095);
    fbHead.add(fbVisor);

    const makeFbLeg = (side) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.105, -0.02, 0);
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.32, 6, 10), fbPantsMat);
      thigh.position.set(0, -0.21, 0);
      hip.add(thigh);
      const knee = new THREE.Group();
      knee.position.set(0, -0.43, 0);
      hip.add(knee);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.34, 6, 10), fbPantsMat);
      shin.position.set(0, -0.20, 0);
      knee.add(shin);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.22), fbVestMat);
      boot.position.set(0, -0.435, -0.04);
      knee.add(boot);
      fbPelvis.add(hip);
      return { hip, knee };
    };
    const fbLeftLeg = makeFbLeg(-1);
    const fbRightLeg = makeFbLeg(1);

    const makeFbArm = (side) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.22, 0.42, 0);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.23, 6, 10), fbSuitMat);
      upper.position.set(0, -0.14, 0);
      shoulder.add(upper);
      const elbow = new THREE.Group();
      elbow.position.set(0, -0.28, 0);
      shoulder.add(elbow);
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.22, 6, 10), fbSuitMat);
      fore.position.set(0, -0.12, 0);
      elbow.add(fore);
      const hand = new THREE.Group();
      hand.position.set(0, -0.25, 0);
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.088, 0.045), fbGloveMat);
      palm.position.set(0, -0.035, 0);
      hand.add(palm);
      elbow.add(hand);
      fbSpine.add(shoulder);
      return { shoulder, elbow, hand };
    };
    const fbLeftArm = makeFbArm(-1);
    const fbRightArm = makeFbArm(1);

    fallbackRigGroup.traverse((o) => {
      o.frustumCulled = false;
      if (o.isMesh) o.castShadow = true;
    });

    deathPivot.add(fallbackRigGroup);
    fallbackJoints = {
      pelvis: fbPelvis,
      spine: fbSpine,
      head: fbHead,
      leftLeg: fbLeftLeg,
      rightLeg: fbRightLeg,
      leftArm: fbLeftArm,
      rightArm: fbRightArm,
    };
  }

  const _fixClonedMaterials = (obj, meshCategory = 'torso') => {
    const useAgent = customAgentActive;
    const useGlove = customGloveActive;
    let tintHex = null;
    let strength = 0;
    let accentHex = null;
    let isRgb = false;

    if (meshCategory === 'head') {
      if (useAgent) {
        tintHex = agentSkinCfg?.palette?.helmet ?? agentSkinCfg?.palette?.suit ?? null;
        accentHex = agentSkinCfg?.palette?.visor ?? null;
        strength = 0.42;
        isRgb = !!agentSkinCfg?.hasRgbEffect;
      }
    } else if (meshCategory === 'arm') {
      if (useGlove) {
        tintHex = gloveSkinCfg?.primary ?? null;
        accentHex = gloveSkinCfg?.accent ?? null;
        strength = 0.46;
        isRgb = !!gloveSkinCfg?.hasRgbEffect;
      } else if (useAgent) {
        tintHex = agentSkinCfg?.palette?.gloves ?? agentSkinCfg?.palette?.suit ?? null;
        accentHex = agentSkinCfg?.palette?.gloveAccent ?? agentSkinCfg?.palette?.visor ?? null;
        strength = 0.34;
        isRgb = !!agentSkinCfg?.hasRgbEffect;
      }
    } else {
      if (useAgent) {
        tintHex = agentSkinCfg?.palette?.suit ?? agentSkinCfg?.palette?.armor ?? null;
        accentHex = agentSkinCfg?.palette?.armor ?? agentSkinCfg?.palette?.visor ?? null;
        strength = 0.38;
        isRgb = !!agentSkinCfg?.hasRgbEffect;
      }
    }

    _cloneAndTintMeshMaterials(
      obj,
      tintHex,
      strength,
      accentHex,
      isRgb,
      trackedRgbMats
    );
  };

  const _alignWeaponInSocket = () => {
    if (!currentWeaponMesh) return;
    currentWeaponMesh.scale.setScalar(1.0);
    currentWeaponMesh.rotation.set(0, 0, 0);
    const rg = currentWeaponMesh.userData?.rightGripAnchor;
    if (rg && Number.isFinite(rg.x) && Number.isFinite(rg.y) && Number.isFinite(rg.z)) {
      currentRightGripLocal.copy(rg);
    } else {
      currentRightGripLocal.set(0, -0.04, 0.02);
    }
    const lg = currentWeaponMesh.userData?.leftGripAnchor;
    if (lg && Number.isFinite(lg.x) && Number.isFinite(lg.y) && Number.isFinite(lg.z)) {
      currentLeftGripLocal.copy(lg);
    } else {
      currentLeftGripLocal.set(0, -0.02, -0.24);
    }
    currentHandMode = currentWeaponMesh.userData?.handMode || 'rifle';
    const cat = _getCategorySocketPose(currentHandMode, false);

    if (hasRightSocketCalibrated) {
      _rightPalmOffsetLocal.set(-0.010 + cat.posX, -0.014 + cat.posY, -rightPalmDist + cat.posZ);
      weaponSocketSlot.position.copy(_rightPalmOffsetLocal);
      weaponSocketSlot.rotation.set(cat.rotX, cat.rotY, cat.rotZ);
    } else {
      weaponSocketSlot.position.set(cat.posX, cat.posY, cat.posZ);
      weaponSocketSlot.rotation.set(cat.rotX, cat.rotY, cat.rotZ);
    }

    // Shift weapon inside weaponSocketSlot so rightGripAnchor sits cleanly inside r hand_011 palm center
    currentWeaponMesh.position.set(
      -currentRightGripLocal.x,
      -currentRightGripLocal.y,
      -currentRightGripLocal.z
    );
    currentWeaponMesh.visible = !firstPersonEnabled;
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
    if (fallbackRigGroup) {
      fallbackRigGroup.visible = !firstPersonEnabled && !clonedScene;
    }
    if (!clonedScene) {
      weaponSocket.visible = !firstPersonEnabled;
      if (currentWeaponMesh) currentWeaponMesh.visible = !firstPersonEnabled;
      return;
    }
    clonedScene.visible = !firstPersonEnabled;
    weaponSocket.visible = !firstPersonEnabled;
    deathPivot.position.z = 0;
    for (const m of headMeshes) m.visible = !firstPersonEnabled;
    for (const m of torsoMeshes) m.visible = !firstPersonEnabled;
    for (const m of armMeshes) m.visible = !firstPersonEnabled;
    if (currentWeaponMesh) currentWeaponMesh.visible = !firstPersonEnabled;
  };

  const _mountGlbInstance = (gltfData) => {
    if (disposed || clonedScene || !gltfData?.scene) return;
    try {
      if (fallbackRigGroup) {
        if (fallbackRigGroup.parent) fallbackRigGroup.parent.remove(fallbackRigGroup);
        fallbackRigGroup.traverse((o) => {
          if (o.isMesh) {
            o.geometry?.dispose?.();
            o.material?.dispose?.();
          }
        });
        fallbackRigGroup = null;
        fallbackJoints = null;
      }
      clonedScene = SkeletonUtils.clone(gltfData.scene);
      clonedScene.position.set(0, 0, 0);
      clonedScene.rotation.set(0, 0, 0);
      clonedScene.scale.setScalar(1);
      resetManualBoneOffsets(clonedScene);
      stabilizeLeftArmRig(clonedScene);

      headMeshes = [];
      torsoMeshes = [];
      armMeshes = [];
      allMeshes = [];

      clonedScene.traverse((obj) => {
        obj.frustumCulled = false;
        obj.visible = true;
        if (obj.isMesh || obj.isSkinnedMesh) {
          obj.castShadow = true;
          obj.receiveShadow = false;
          allMeshes.push(obj);
          const nm = String(obj.name || '').toLowerCase();
          if (_isHeadOrAccessoryMeshName(nm)) {
            _fixClonedMaterials(obj, 'head');
            headMeshes.push(obj);
          } else if (_isArmMeshName(nm)) {
            _fixClonedMaterials(obj, 'arm');
            armMeshes.push(obj);
          } else {
            _fixClonedMaterials(obj, 'torso');
            torsoMeshes.push(obj);
          }
        }
      });

      modelOffsetGroup.add(clonedScene);
      bones = _discoverSkeletonNodes(clonedScene);
      allBones = _collectAllBones(clonedScene);

      // 1. Setup isolated per-instance AnimationMixer & evaluate A-pose FIRST before grounding/rest capture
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

      clonedScene.traverse((obj) => {
        if (obj.isSkinnedMesh && obj.skeleton) {
          try { obj.skeleton.update(); } catch {}
        }
      });
      clonedScene.updateMatrixWorld(true);

      // 2. Capture A-pose rest transforms for ALL skeleton bones (prevents unkeyed bone drift/spin!)
      restQuats.clear();
      restPositions.clear();
      for (const b of allBones) {
        if (b && !restQuats.has(b)) {
          restQuats.set(b, b.quaternion.clone());
          restPositions.set(b, b.position.clone());
        }
      }

      // 3. Auto-detect facing (+Z vs -Z) from evaluated A-pose hands
      const rightRef = bones.rightHand || bones.rightForeArm || bones.rightArm || bones.rightFoot || bones.rightUpLeg;
      const leftRef = bones.leftHand || bones.leftForeArm || bones.leftArm || bones.leftFoot || bones.leftUpLeg;
      if (rightRef && leftRef) {
        rightRef.getWorldPosition(_pA);
        leftRef.getWorldPosition(_pB);
        clonedScene.worldToLocal(_pA);
        clonedScene.worldToLocal(_pB);
        facingPivot.rotation.y = (_pA.x > _pB.x + 0.03) ? 0 : Math.PI;
      } else {
        facingPivot.rotation.y = Math.PI;
      }

      // 4. Normalize height to 1.76m & plant boots strictly at y = 0 using skinned world vertices
      modelOffsetGroup.scale.setScalar(1);
      modelOffsetGroup.position.set(0, 0, 0);
      facingPivot.updateMatrixWorld(true);

      const rawBox = _computeSkinnedWorldBox(clonedScene);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      const normScale = (Number.isFinite(rawSize.y) && rawSize.y > 0.0005)
        ? THREE.MathUtils.clamp(TARGET_CHARACTER_HEIGHT / rawSize.y, 0.001, 500)
        : 1.0;

      modelOffsetGroup.scale.setScalar(normScale);
      modelOffsetGroup.position.set(0, 0, 0);
      facingPivot.updateMatrixWorld(true);

      const scaledBox = _computeSkinnedWorldBox(modelOffsetGroup);
      const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
      if (Number.isFinite(scaledCenter.x) && Number.isFinite(scaledCenter.z) && Number.isFinite(scaledBox.min.y)) {
        modelOffsetGroup.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);
      }
      root.updateMatrixWorld(true);

      // 5. Measure exact normalized arm segment lengths & finger curl axes
      if (bones.rightArm && bones.rightForeArm && bones.rightHand) {
        bones.rightArm.getWorldPosition(_pS);
        bones.rightForeArm.getWorldPosition(_pE);
        bones.rightHand.getWorldPosition(_pT);
        rightLen1 = Math.max(0.12, _pS.distanceTo(_pE));
        rightLen2 = Math.max(0.12, _pE.distanceTo(_pT));
      }
      if (bones.leftArm && bones.leftForeArm && bones.leftHand) {
        bones.leftArm.getWorldPosition(_pS);
        bones.leftForeArm.getWorldPosition(_pE);
        bones.leftHand.getWorldPosition(_pT);
        leftLen1 = Math.max(0.12, _pS.distanceTo(_pE));
        leftLen2 = Math.max(0.12, _pE.distanceTo(_pT));
      }
      rightCurlAxes = _buildFingerCurlAxes(bones.rightHand, bones.rightFingers, true, clonedScene);
      leftCurlAxes = _buildFingerCurlAxes(bones.leftHand, bones.leftFingers, false, clonedScene);

      // 6. Calibrate right & left hand bone bases + forearm twist reference axes, and mount weaponSocket onto bones.rightHand
      const handAttachNode = bones.rightHand || bones.rightForeArm || bones.rightArm;
      if (handAttachNode) {
        const rightCal = _calibrateHandBasisLocalQuat(handAttachNode, bones.rightFingers, root, bones.rightForeArm);
        rightSocketBaseQuat.copy(rightCal.socketBaseQuat);
        rightPalmDist = rightCal.palmDist;
        rightForeRefLocal.copy(rightCal.foreRefLocal);
        rightHandRefLocal.copy(rightCal.handRefLocal);
        hasRightSocketCalibrated = true;

        handAttachNode.getWorldScale(_vHandScale);
        const avgScale = (Math.abs(_vHandScale.x) + Math.abs(_vHandScale.y) + Math.abs(_vHandScale.z)) / 3;
        const invScale = (Number.isFinite(avgScale) && avgScale > 0.0001) ? (1.0 / avgScale) : 1.0;

        handAttachNode.add(weaponSocket);
        weaponSocket.position.set(0, 0, 0);
        weaponSocket.quaternion.copy(rightSocketBaseQuat);
        weaponSocket.scale.setScalar(invScale);
        handAttachNode.updateMatrixWorld(true);
      }
      if (bones.leftHand) {
        const leftCal = _calibrateHandBasisLocalQuat(bones.leftHand, bones.leftFingers, root, bones.leftForeArm);
        leftSocketBaseQuat.copy(leftCal.socketBaseQuat);
        leftPalmDist = leftCal.palmDist;
        leftForeRefLocal.copy(leftCal.foreRefLocal);
        leftHandRefLocal.copy(leftCal.handRefLocal);
        _leftPalmCupLocal.set(0.014, -0.004, -Math.min(0.052, Math.max(0.042, leftPalmDist * 0.94)));
        hasLeftSocketCalibrated = true;
      }

      if (currentWeaponMesh) {
        _alignWeaponInSocket();
        weaponSocketSlot.add(currentWeaponMesh);
      }

      if (!_loggedSummary) {
        _loggedSummary = true;
        console.info('[CyberpunkGLB] Instância pronta:', {
          url: CYBERPUNK_GLB_URL,
          animations: animList.map((a) => `${a.name} (${(a.duration || 0).toFixed(2)}s)`),
          mainBones: allBones.slice(0, 32).map((b) => b.name),
          rightLen: `${rightLen1.toFixed(3)}+${rightLen2.toFixed(3)}`,
          leftLen: `${leftLen1.toFixed(3)}+${leftLen2.toFixed(3)}`,
          hasLegs: Boolean(bones.leftUpLeg && bones.leftLeg && bones.rightUpLeg && bones.rightLeg),
        });
      }

      // 6. Apply initial clean Lobby tactical stance immediately
      updateAnimation(0.016, {
        speed: 0,
        isGrounded: true,
        isCrouching: false,
        isReloading: false,
        isDead: false,
        aimPitch: 0,
        isLobby: true,
      });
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
    try { currentWeaponMesh?.userData?.detailedRig?.triggerShoot?.(); } catch {}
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
    deathPivot.position.set(0, 0, 0);
    deathPivot.rotation.set(0, 0, 0);

    if (clonedScene) resetManualBoneOffsets(clonedScene);
    restQuats.forEach((q, b) => b.quaternion.copy(q));
    restPositions.forEach((p, b) => b.position.copy(p));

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
    const isSliding = Boolean(state.isSliding);
    const isSprinting = Boolean(state.isSprinting) || (speed > 4.65 && !isCrouching && !isSliding && !state.isAiming);
    const isAiming = Boolean(state.isAiming);
    const vy = Number.isFinite(state.vy) ? state.vy : 0;
    const lean = THREE.MathUtils.clamp(state.lean || 0, -1, 1);
    const isReloading = Boolean(state.isReloading);
    const isDead = Boolean(state.isDead);
    const isLobby = Boolean(state.isLobby);
    const aimPitch = THREE.MathUtils.clamp(state.aimPitch || 0, -0.65, 0.65);

    shootKick = Math.max(0, shootKick - delta * 6.5);
    hitPulse = Math.max(0, hitPulse - delta * 4.0);

    if (isReloading) {
      reloadElapsed += delta;
    } else {
      reloadElapsed = 0;
    }

    const detailedWpnRig = currentWeaponMesh?.userData?.detailedRig;
    const totalReloadDur = detailedWpnRig?.spec?.reloadTime || 2.25;
    const reloadProg = (typeof state.reloadProgress === 'number' && Number.isFinite(state.reloadProgress))
      ? THREE.MathUtils.clamp(state.reloadProgress, 0, 1)
      : THREE.MathUtils.clamp(reloadElapsed / Math.max(0.2, totalReloadDur), 0, 1);

    if (detailedWpnRig) {
      if (isReloading && !wasReloadingState) {
        try { detailedWpnRig.triggerReload?.(totalReloadDur); } catch {}
      }
      try { detailedWpnRig.updateAnimation?.(delta); } catch {}
    }
    wasReloadingState = isReloading;

    const moveFactor = Math.min(1, speed / (isSprinting ? 6.4 : 5.0));
    animTime += delta * (isLobby ? 1.45 : (1.9 + moveFactor * (isSprinting ? 10.8 : 8.2)));

    // Anima fallback articulado imediato enquanto cyberpunk_character.glb carrega
    if (!clonedScene) {
      const wModeFb = currentHandMode;
      const isPistolFb = wModeFb === 'pistol';
      const isKnifeFb = wModeFb === 'knife' || wModeFb === 'nade';
      const reloadWaveFb = isReloading ? Math.sin(reloadProg * Math.PI * 2) * 0.14 : 0;
      const swingFb = Math.sin(animTime) * (isCrouching ? 0.36 : (isSprinting ? 0.85 : 0.56)) * moveFactor;

      if (isDead) {
        deathPivot.rotation.x = THREE.MathUtils.lerp(deathPivot.rotation.x, Math.PI * 0.48, delta * 8);
        deathPivot.position.y = THREE.MathUtils.lerp(deathPivot.position.y, 0.14, delta * 8);
        return;
      }
      deathPivot.rotation.x = THREE.MathUtils.lerp(deathPivot.rotation.x, 0, Math.min(1, delta * 14));
      deathPivot.rotation.z = THREE.MathUtils.lerp(deathPivot.rotation.z, -lean * 0.18, Math.min(1, delta * 12));

      if (fallbackJoints) {
        const fbBreath = Math.sin(animTime * 1.25);
        fallbackJoints.pelvis.position.y = isSliding ? 0.48 : isCrouching ? 0.64 : (!isGrounded ? 0.96 : 0.92 + fbBreath * 0.008);
        fallbackJoints.spine.rotation.set(
          isSliding ? -0.38 : isCrouching ? 0.22 : (isSprinting ? 0.16 : 0.03 + aimPitch * 0.25),
          isLobby ? 0.08 : lean * 0.10,
          -lean * 0.14
        );
        fallbackJoints.head.rotation.set(
          isSliding ? 0.32 : aimPitch * 0.45,
          isLobby ? Math.sin(animTime * 0.45) * 0.10 : 0,
          0
        );
        if (isSliding) {
          fallbackJoints.leftLeg.hip.rotation.set(-1.12, 0, 0.08);
          fallbackJoints.leftLeg.knee.rotation.set(0.24, 0, 0);
          fallbackJoints.rightLeg.hip.rotation.set(0.32, 0, -0.10);
          fallbackJoints.rightLeg.knee.rotation.set(1.42, 0, 0);
        } else if (!isGrounded) {
          fallbackJoints.leftLeg.hip.rotation.set(-0.42, 0, 0.05);
          fallbackJoints.leftLeg.knee.rotation.set(0.82, 0, 0);
          fallbackJoints.rightLeg.hip.rotation.set(0.22, 0, -0.05);
          fallbackJoints.rightLeg.knee.rotation.set(0.65, 0, 0);
        } else if (isCrouching) {
          fallbackJoints.leftLeg.hip.rotation.set(-0.78 + swingFb * 0.4, 0, 0.05);
          fallbackJoints.leftLeg.knee.rotation.set(1.38, 0, 0);
          fallbackJoints.rightLeg.hip.rotation.set(-0.72 - swingFb * 0.4, 0, -0.05);
          fallbackJoints.rightLeg.knee.rotation.set(1.38, 0, 0);
        } else {
          fallbackJoints.leftLeg.hip.rotation.set(swingFb, 0, 0.04);
          fallbackJoints.leftLeg.knee.rotation.set(Math.max(0, -swingFb * 0.72), 0, 0);
          fallbackJoints.rightLeg.hip.rotation.set(-swingFb, 0, -0.04);
          fallbackJoints.rightLeg.knee.rotation.set(Math.max(0, swingFb * 0.72), 0, 0);
        }
        fallbackJoints.rightArm.shoulder.rotation.set(-1.05 + aimPitch * 0.5 - shootKick * 0.16, 0.16, -0.10);
        fallbackJoints.rightArm.elbow.rotation.set(-0.82 - shootKick * 0.12, 0, 0);
        fallbackJoints.leftArm.shoulder.rotation.set(-0.98 + aimPitch * 0.4 + reloadWaveFb, -0.34, 0.18);
        fallbackJoints.leftArm.elbow.rotation.set(-0.88 - reloadWaveFb, 0, 0);
      }

      const isLobbyRifleFb = !isKnifeFb && !isPistolFb;
      weaponSocket.position.set(
        isLobby ? (isKnifeFb ? 0.16 : isPistolFb ? 0.07 : 0.02) : (isPistolFb ? 0.07 : 0.11),
        isLobby ? (isKnifeFb ? 1.20 : isPistolFb ? 1.27 : 1.23) : (isSliding ? 0.86 : isCrouching ? 1.02 : (isAiming ? 1.35 : 1.32)),
        isLobby ? (isKnifeFb ? -0.26 : -0.255) : (isSprinting && !isAiming ? -0.23 : (isAiming ? -0.22 : -0.20) + shootKick * 0.032)
      );
      weaponSocket.rotation.set(
        isLobby ? (isKnifeFb ? -0.08 : isPistolFb ? -0.22 : -0.38) : (-0.04 + aimPitch * 0.85 + shootKick * 0.14),
        isLobby ? (isKnifeFb ? 0.24 : isPistolFb ? 0.48 : 1.12) : (isKnifeFb ? 0.12 : isPistolFb ? (isAiming ? 0.04 : 0.12) : (isSprinting && !isAiming ? 0.86 : (isAiming ? 0.06 : 0.22))),
        isLobby ? (isLobbyRifleFb ? 0.10 : 0.04) : (isSliding ? -0.14 : -lean * 0.15)
      );
      return;
    }

    // 1. Reset ALL bones & manual offsets BEFORE mixer.update so unkeyed tracks NEVER accumulate drift/spin!
    resetManualBoneOffsets(clonedScene);
    stabilizeLeftArmRig(clonedScene);
    restQuats.forEach((q, b) => b.quaternion.copy(q));
    restPositions.forEach((p, b) => b.position.copy(p));

    // 2. Isolated per-instance AnimationMixer update
    const drivenBonesSet = new Set();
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
      } else if ((isSprinting || moveFactor > 0.45) && actions.run) {
        desiredState = 'run';
      } else if (moveFactor > 0.08 && (actions.walk || actions.run)) {
        desiredState = actions.walk ? 'walk' : 'run';
      }

      if (desiredState !== activeBaseState) {
        _playBaseState(desiredState, isDead ? 0.12 : 0.16);
      }
      try {
        mixer.update(delta);
      } catch {}

      const activeClips = [];
      if (activeBaseAction && activeBaseAction.getEffectiveWeight() > 0.01) {
        const c = activeBaseAction.getClip();
        if (!_isStaticBindClip(c)) activeClips.push(c);
      }
      for (const key of ['shoot', 'hit']) {
        const act = actions[key];
        if (act && act.isRunning() && act.getEffectiveWeight() > 0.01) {
          const c = act.getClip();
          if (!_isStaticBindClip(c)) activeClips.push(c);
        }
      }
      for (const c of activeClips) {
        for (const b of _collectDrivenBones(c, clonedScene, allBones)) {
          drivenBonesSet.add(b);
        }
      }
    }

    // 3. Death handling
    if (isDead) {
      if (!actions.death) {
        deathPivot.rotation.x = THREE.MathUtils.lerp(deathPivot.rotation.x, Math.PI * 0.48, delta * 8);
        deathPivot.position.y = THREE.MathUtils.lerp(deathPivot.position.y, 0.14, delta * 8);
      }
      return;
    }

    const breath = isLobby ? Math.sin(animTime * 1.25) : Math.sin(animTime);
    const shiftWave = Math.sin(animTime * 0.52);
    const scanWave = Math.sin(animTime * 0.41) * 0.70 + Math.sin(animTime * 0.87) * 0.30;

    deathPivot.rotation.x = THREE.MathUtils.lerp(deathPivot.rotation.x, 0, Math.min(1, delta * 14));
    deathPivot.rotation.z = THREE.MathUtils.lerp(deathPivot.rotation.z, -lean * 0.18, Math.min(1, delta * 12));
    const slideDrop = isSliding ? -0.48 : 0;
    const crouchDrop = (!isSliding && isCrouching && !actions.crouch) ? -0.34 : 0;
    const lobbyDrop = isLobby ? (-0.016 - Math.abs(shiftWave) * 0.004) : (!isGrounded ? 0 : (moveFactor <= 0.05 && !isSliding && !isCrouching ? -0.012 : 0));
    const stepBob = (!isLobby && isGrounded && !isSliding && moveFactor > 0.08 && !(actions.walk || actions.run))
      ? Math.abs(Math.sin(animTime)) * (isSprinting ? 0.044 : 0.030) * moveFactor
      : 0;
    deathPivot.position.y = THREE.MathUtils.lerp(
      deathPivot.position.y,
      slideDrop + crouchDrop + lobbyDrop - stepBob,
      Math.min(1, delta * 14)
    );
    root.updateMatrixWorld(true);

    // 4. Lively articulated spine, hips, shoulders & head (covers lobby, crouch, slide, jump, sprint, ADS, lean, recoil)
    if (bones.hips && !drivenBonesSet.has(bones.hips)) {
      if (isLobby) {
        _applyRootAxisDelta(bones.hips, root, _axisY, -0.09 + shiftWave * 0.045);
        _applyRootAxisDelta(bones.hips, root, _axisZ, shiftWave * 0.026);
      } else if (isSliding) {
        _applyRootAxisDelta(bones.hips, root, _axisX, 0.44);
        _applyRootAxisDelta(bones.hips, root, _axisY, -0.18);
      } else if (!isCrouching && moveFactor <= 0.05) {
        _applyRootAxisDelta(bones.hips, root, _axisY, -0.08 + shiftWave * 0.025);
        _applyRootAxisDelta(bones.hips, root, _axisZ, shiftWave * 0.016);
      }
    }

    const spinePitch = isLobby
      ? (-0.032 + breath * 0.026)
      : isSliding
        ? 0.28 + aimPitch * 0.20
        : (-(isCrouching ? 0.14 : (isSprinting ? 0.14 : 0.04)) - moveFactor * 0.04 + (moveFactor <= 0.05 ? breath * 0.018 : 0) + aimPitch * 0.25 + shootKick * 0.04 - hitPulse * 0.08);
    if (bones.spine && !drivenBonesSet.has(bones.spine)) {
      _applyRootAxisDelta(bones.spine, root, _axisX, spinePitch * 0.45);
      if (isLobby) {
        _applyRootAxisDelta(bones.spine, root, _axisY, shiftWave * 0.042);
      } else if (Math.abs(lean) > 0.01) {
        _applyRootAxisDelta(bones.spine, root, _axisZ, -lean * 0.10);
      }
    }
    if (bones.chest && !drivenBonesSet.has(bones.chest)) {
      _applyRootAxisDelta(bones.chest, root, _axisX, spinePitch * 0.55 + (isLobby ? breath * 0.010 : aimPitch * 0.22 + shootKick * 0.05));
      if (isLobby) {
        _applyRootAxisDelta(bones.chest, root, _axisY, 0.08 + shiftWave * 0.052);
        _applyRootAxisDelta(bones.chest, root, _axisZ, -shiftWave * 0.020);
      } else if (isSprinting && !isAiming) {
        _applyRootAxisDelta(bones.chest, root, _axisY, Math.sin(animTime * 0.5) * 0.10 * moveFactor - 0.12);
      } else if (moveFactor > 0.05 && !(actions.walk || actions.run)) {
        _applyRootAxisDelta(bones.chest, root, _axisY, Math.sin(animTime * 0.5) * 0.06 * moveFactor);
      } else if (moveFactor <= 0.05) {
        _applyRootAxisDelta(bones.chest, root, _axisY, 0.06 + shiftWave * 0.024);
      }
    }
    if (bones.neck && !firstPersonEnabled && !drivenBonesSet.has(bones.neck)) {
      if (isLobby) {
        _applyRootAxisDelta(bones.neck, root, _axisX, -0.02 - breath * 0.014);
        _applyRootAxisDelta(bones.neck, root, _axisY, scanWave * 0.055);
      } else {
        _applyRootAxisDelta(bones.neck, root, _axisX, aimPitch * 0.14 - (isSliding ? 0.18 : 0));
      }
    }
    if (bones.head && !firstPersonEnabled && !drivenBonesSet.has(bones.head)) {
      if (isLobby) {
        _applyRootAxisDelta(bones.head, root, _axisX, -0.032 - breath * 0.020);
        _applyRootAxisDelta(bones.head, root, _axisY, -0.07 + scanWave * 0.125);
        _applyRootAxisDelta(bones.head, root, _axisZ, shiftWave * 0.026);
      } else {
        const idleHeadScan = moveFactor <= 0.05 ? (Math.sin(animTime * 0.62) * 0.09) : 0;
        _applyRootAxisDelta(bones.head, root, _axisX, aimPitch * 0.44 - (isSliding ? 0.24 : 0) - (moveFactor <= 0.05 ? breath * 0.014 : 0));
        if (isAiming) _applyRootAxisDelta(bones.head, root, _axisZ, -0.07);
        if (Math.abs(idleHeadScan) > 1e-3) {
          _applyRootAxisDelta(bones.head, root, _axisY, idleHeadScan);
        }
      }
    }

    // Protract clavicles slightly forward & breathe shoulders (skip if driven by mixer)
    if (bones.rightShoulder && !drivenBonesSet.has(bones.rightShoulder)) {
      _applyRootAxisDelta(bones.rightShoulder, root, _axisY, isLobby ? 0.22 : (isAiming ? 0.30 : 0.24));
      _applyRootAxisDelta(bones.rightShoulder, root, _axisZ, -0.06 + (isLobby ? breath * 0.028 : 0));
    }
    if (bones.leftShoulder && !drivenBonesSet.has(bones.leftShoulder)) {
      _applyRootAxisDelta(bones.leftShoulder, root, _axisY, isLobby ? -0.24 : (isAiming ? -0.32 : -0.25));
      _applyRootAxisDelta(bones.leftShoulder, root, _axisZ, 0.06 - (isLobby ? breath * 0.028 : 0));
    }

    // 5. Compute desired weapon grip world target + orientation in deathPivot (+X right, +Y up, -Z forward),
    // then drive rightArm + rightForeArm + bones.rightHand (which carries weaponSocket!) as ONE unified hierarchy.
    const wMode = currentHandMode;
    const isKnifeOrNade = wMode === 'knife' || wMode === 'nade';
    const isPistol = wMode === 'pistol';
    const slashWave = (isKnifeOrNade && shootKick > 0.001)
      ? Math.sin(Math.min(1, 1.0 - shootKick) * Math.PI)
      : 0;

    if (isLobby) {
      const wCat = isKnifeOrNade ? 'knife' : (isPistol ? 'pistol' : 'rifle');
      const preset = resolveWeaponPreset('lobby', wCat);
      const px = preset?.position?.[0] ?? (isKnifeOrNade ? 0.14 : isPistol ? 0.16 : 0.24);
      const py = preset?.position?.[1] ?? (isKnifeOrNade ? 0.04 : isPistol ? 0.05 : 0.06);
      const pz = preset?.position?.[2] ?? (isKnifeOrNade ? 0.22 : isPistol ? 0.26 : 0.38);
      if (isKnifeOrNade) {
        _vRightGripW.set(
          0.16 + (px - 0.14) + shiftWave * 0.010,
          1.20 + (py - 0.04) + breath * 0.012,
          -0.26 - (pz - 0.22)
        );
        _eWeapon.set(-0.08 + breath * 0.020, 0.24 + shiftWave * 0.025, 0.04 + shiftWave * 0.020, 'YXZ');
      } else if (isPistol) {
        _vRightGripW.set(
          0.07 + (px - 0.16) + shiftWave * 0.008,
          1.27 + (py - 0.05) + breath * 0.012,
          -0.265 - (pz - 0.26) - breath * 0.005
        );
        _eWeapon.set(-0.22 + breath * 0.018, 0.48 + shiftWave * 0.028, 0.04 + shiftWave * 0.018, 'YXZ');
      } else {
        // Low-ready diagonal across chest: stock tucked against right front shoulder, barrel angled ~22 deg down across left
        _vRightGripW.set(
          0.02 + (px - 0.24) + shiftWave * 0.010,
          1.23 + (py - 0.06) + breath * 0.012,
          -0.255 - (pz - 0.38) - breath * 0.005
        );
        _eWeapon.set(-0.38 + breath * 0.020, 1.12 + shiftWave * 0.028, 0.10 + shiftWave * 0.022, 'YXZ');
      }
    } else {
      const wCat = isKnifeOrNade ? 'knife' : (isPistol ? 'pistol' : 'rifle');
      const preset = resolveWeaponPreset('thirdPerson', wCat);
      const px = preset?.position?.[0] ?? (isKnifeOrNade ? 0.04 : isPistol ? 0.05 : 0.07);
      const py = preset?.position?.[1] ?? (isKnifeOrNade ? 0.02 : isPistol ? 0.02 : 0.03);
      const pz = preset?.position?.[2] ?? (isKnifeOrNade ? 0.08 : isPistol ? 0.10 : 0.14);
      const kickPitch = shootKick * 0.14;
      const kickBackZ = shootKick * 0.036;
      const reloadDropY = isReloading ? -0.075 : 0;
      const reloadTiltRoll = isReloading ? Math.sin(reloadProg * Math.PI) * 0.26 : 0;
      const sprintAcross = (isSprinting && !isAiming && !isReloading) ? 1 : 0;
      const adsRaise = isAiming ? 0.035 : 0;
      const adsCenter = isAiming ? -0.022 : 0;
      const swayMult = isAiming ? 0.32 : 1.0;
      const combatBreathY = moveFactor <= 0.05
        ? (breath * 0.008 * swayMult)
        : (Math.sin(animTime * 2) * (isSprinting ? 0.018 : 0.011) * moveFactor * swayMult);
      const combatSwayX = moveFactor <= 0.05
        ? (shiftWave * 0.006 * swayMult)
        : (Math.cos(animTime) * (isSprinting ? 0.022 : 0.012) * moveFactor * swayMult);

      if (isKnifeOrNade) {
        _vRightGripW.set(
          0.16 + (px - 0.04) - slashWave * 0.09 + combatSwayX,
          1.24 + (py - 0.02) + aimPitch * 0.08 + reloadDropY - slashWave * 0.05 + combatBreathY,
          -0.25 - (pz - 0.08) - slashWave * 0.18
        );
        _eWeapon.set(
          -0.06 + aimPitch * 0.65 - slashWave * 0.54,
          0.12 + slashWave * 0.30,
          0.04 - slashWave * 0.38,
          'YXZ'
        );
      } else if (isPistol) {
        _vRightGripW.set(
          0.075 + (px - 0.05) + adsCenter * 0.65 + combatSwayX - sprintAcross * 0.02,
          1.33 + (py - 0.02) + adsRaise * 0.7 + aimPitch * 0.08 + reloadDropY + combatBreathY - sprintAcross * 0.04,
          -0.24 - (pz - 0.10) + kickBackZ
        );
        _eWeapon.set(
          -0.02 + aimPitch * 0.86 + kickPitch - sprintAcross * 0.22,
          (isAiming ? 0.04 : 0.12) + sprintAcross * 0.30,
          0.02 + reloadTiltRoll,
          'YXZ'
        );
      } else {
        _vRightGripW.set(
          0.13 + (px - 0.07) + adsCenter + combatSwayX - sprintAcross * 0.065,
          1.32 + (py - 0.03) + adsRaise + aimPitch * 0.08 + reloadDropY + combatBreathY - sprintAcross * 0.06,
          -0.20 - (pz - 0.14) + kickBackZ - sprintAcross * 0.035
        );
        _eWeapon.set(
          (isAiming ? -0.02 : -0.10) + aimPitch * (isAiming ? 0.88 : 0.84) + kickPitch - sprintAcross * 0.14,
          (isAiming ? 0.06 : 0.22) + sprintAcross * 0.66,
          0.02 + reloadTiltRoll + (isSliding ? -0.14 : 0) + sprintAcross * 0.06,
          'YXZ'
        );
      }
    }

    deathPivot.updateMatrixWorld(true);
    deathPivot.getWorldQuaternion(_qRoot);
    _qWeaponW.setFromEuler(_eWeapon);
    _qTargetWorld.multiplyQuaternions(_qRoot, _qWeaponW).normalize();

    const rightArmDriven = (bones.rightArm && drivenBonesSet.has(bones.rightArm))
      || (bones.rightForeArm && drivenBonesSet.has(bones.rightForeArm))
      || (bones.rightHand && drivenBonesSet.has(bones.rightHand));

    if (!rightArmDriven) {
      if (hasRightSocketCalibrated && bones.rightHand) {
        // Back off wrist target from desired grip center using calibrated palm offset inside weaponSocket
        _vPalmWorld.copy(_rightPalmOffsetLocal).applyQuaternion(_qTargetWorld);
        deathPivot.localToWorld(_vRightGripW);
        _vWristTarget.copy(_vRightGripW).sub(_vPalmWorld);

        if (bones.rightArm && bones.rightForeArm) {
          _solveTwoBoneArmIK(
            bones.rightArm,
            bones.rightForeArm,
            bones.rightHand,
            _vWristTarget,
            _vPole.set(0.58, -0.76, 0.34),
            root,
            rightLen1,
            rightLen2
          );
        }
        // Lock real bones.rightHand orientation deterministically -> carries weaponSocket + equipped mesh!
        _qHandTargetW.copy(rightSocketBaseQuat).invert().premultiply(_qTargetWorld);
        _setBoneWorldQuaternion(bones.rightHand, _qHandTargetW);
        _alignForearmTwistToHand(
          bones.rightForeArm,
          bones.rightHand,
          _qHandTargetW,
          rightForeRefLocal,
          rightHandRefLocal,
          0.55
        );

        _applyFingerCurl(bones.rightFingers, rightCurlAxes, isKnifeOrNade ? {
          thumb: 0.92,
          index: 0.96,
          middle: 0.98,
          ring: 0.98,
          pinky: 0.98,
        } : {
          thumb: 0.86,
          index: isLobby ? 0.40 : (shootKick > 0.2 ? 0.96 : 0.72),
          middle: 0.94,
          ring: 0.96,
          pinky: 0.96,
        });
      } else {
        // Pre-GLB fallback before calibration completes
        weaponSocket.position.copy(_vRightGripW);
        weaponSocket.rotation.copy(_eWeapon);
      }
    }

    // Update rightHand + weaponSocket + currentWeaponMesh world matrices BEFORE placing left hand onto forend
    root.updateMatrixWorld(true);
    weaponSocket.getWorldQuaternion(_qWeaponW);
    _vWeaponFwd.set(0, 0, -1).applyQuaternion(_qWeaponW).normalize();
    _vWeaponUp.set(0, 1, 0).applyQuaternion(_qWeaponW).normalize();

    const leftArmDriven = (bones.leftArm && drivenBonesSet.has(bones.leftArm))
      || (bones.leftForeArm && drivenBonesSet.has(bones.leftForeArm))
      || (bones.leftHand && drivenBonesSet.has(bones.leftHand));

    // Solve Left Arm IK -> Weapon handguard / synchronized reload target directly from currentWeaponMesh's real world transform
    if (!leftArmDriven && bones.leftArm && bones.leftForeArm && bones.leftHand) {
      if (isKnifeOrNade) {
        const lGuard = _vLeftGripW.set(-0.22 + (isLobby ? shiftWave * 0.008 : 0), isLobby ? 1.07 + breath * 0.010 : 1.15, -0.18);
        deathPivot.localToWorld(lGuard);
        _solveTwoBoneArmIK(
          bones.leftArm,
          bones.leftForeArm,
          bones.leftHand,
          lGuard,
          _vPole.set(-0.62, -0.72, 0.36),
          root,
          leftLen1,
          leftLen2
        );
        if (hasLeftSocketCalibrated) {
          _eWeapon.set(0.08, -0.22, 0.18, 'YXZ');
          _qOrient.setFromEuler(_eWeapon);
          _qTargetWorld.multiplyQuaternions(_qRoot, _qOrient).normalize();
          _qHandTargetW.copy(leftSocketBaseQuat).invert().premultiply(_qTargetWorld);
          _setBoneWorldQuaternion(bones.leftHand, _qHandTargetW);
          _alignForearmTwistToHand(
            bones.leftForeArm,
            bones.leftHand,
            _qHandTargetW,
            leftForeRefLocal,
            leftHandRefLocal,
            0.70
          );
        }
        _applyFingerCurl(bones.leftFingers, leftCurlAxes, 0.58);
      } else if (isReloading) {
        const syncedReload = detailedWpnRig?.getReloadLeftHandTarget?.(reloadProg);
        if (syncedReload && currentWeaponMesh) {
          if (hasLeftSocketCalibrated) {
            if (syncedReload.isBoltStage) {
              _eWeapon.set(0.28, -1.35, 0.72, 'YXZ');
            } else if (syncedReload.isMagStage) {
              _eWeapon.set(0.10, -0.78, 0.92, 'YXZ');
            } else {
              _eWeapon.set(0.09, -1.16, 1.32, 'YXZ');
            }
            _qOrient.setFromEuler(_eWeapon);
            _qTargetWorld.multiplyQuaternions(_qWeaponW, _qOrient).normalize();
            _vPalmWorld.copy(_leftPalmCupLocal).applyQuaternion(_qTargetWorld);
          } else {
            _vPalmWorld.set(0, 0, 0);
          }
          _vLeftGripW.copy(syncedReload.pos);
          currentWeaponMesh.localToWorld(_vLeftGripW);
          _vLeftGripW.sub(_vPalmWorld);
          _solveTwoBoneArmIK(
            bones.leftArm,
            bones.leftForeArm,
            bones.leftHand,
            _vLeftGripW,
            _vPole.set(-0.55, -0.82, 0.28),
            root,
            leftLen1,
            leftLen2
          );
          if (hasLeftSocketCalibrated) {
            _qHandTargetW.copy(leftSocketBaseQuat).invert().premultiply(_qTargetWorld);
            _setBoneWorldQuaternion(bones.leftHand, _qHandTargetW);
            _alignForearmTwistToHand(
              bones.leftForeArm,
              bones.leftHand,
              _qHandTargetW,
              leftForeRefLocal,
              leftHandRefLocal,
              0.72
            );
          }
          _applyFingerCurl(
            bones.leftFingers,
            leftCurlAxes,
            syncedReload.isBoltStage ? 0.88 : (syncedReload.isMagStage ? 0.84 : 0.78)
          );
        } else {
          const reloadWave = Math.sin(animTime * 4.2);
          const lReload = _vLeftGripW.set(-0.02, 1.08 + reloadWave * 0.08, -0.25);
          deathPivot.localToWorld(lReload);
          _solveTwoBoneArmIK(
            bones.leftArm,
            bones.leftForeArm,
            bones.leftHand,
            lReload,
            _vPole.set(-0.56, -0.78, 0.32),
            root,
            leftLen1,
            leftLen2
          );
          if (hasLeftSocketCalibrated) {
            _eWeapon.set(0.10, -0.78, 0.92, 'YXZ');
            _qOrient.setFromEuler(_eWeapon);
            _qTargetWorld.multiplyQuaternions(_qWeaponW, _qOrient).normalize();
            _qHandTargetW.copy(leftSocketBaseQuat).invert().premultiply(_qTargetWorld);
            _setBoneWorldQuaternion(bones.leftHand, _qHandTargetW);
            _alignForearmTwistToHand(
              bones.leftForeArm,
              bones.leftHand,
              _qHandTargetW,
              leftForeRefLocal,
              leftHandRefLocal,
              0.72
            );
          }
          _applyFingerCurl(bones.leftFingers, leftCurlAxes, 0.84);
        }
      } else {
        // Compute true under-handguard cupping orientation BEFORE palm-offsetting wrist target
        if (hasLeftSocketCalibrated) {
          if (isPistol) {
            _eWeapon.set(0.08, -0.82, 0.85, 'YXZ');
          } else {
            _eWeapon.set(0.09, -1.16, 1.32, 'YXZ');
          }
          _qOrient.setFromEuler(_eWeapon);
          _qTargetWorld.multiplyQuaternions(_qWeaponW, _qOrient).normalize();
          _vPalmWorld.copy(_leftPalmCupLocal).applyQuaternion(_qTargetWorld);
        } else {
          _vPalmWorld.set(0, 0, 0);
        }

        if (currentWeaponMesh) {
          _vLeftGripW.copy(currentLeftGripLocal);
          currentWeaponMesh.localToWorld(_vLeftGripW);
          _vLeftGripW.sub(_vPalmWorld);
          // Clamp along weapon handguard if beyond left arm's physical reach so wrist stays attached to the gun
          bones.leftArm.getWorldPosition(_pS);
          const maxLeftReach = (leftLen1 + leftLen2) * 0.94;
          const distL = _pS.distanceTo(_vLeftGripW);
          if (distL > maxLeftReach) {
            const pullBack = Math.min(0.14, distL - maxLeftReach + 0.02);
            _vLeftGripW.addScaledVector(_vWeaponFwd, -pullBack);
          }
        } else {
          _vLeftGripW.set(-0.06, 1.19, -0.34);
          deathPivot.localToWorld(_vLeftGripW);
          _vLeftGripW.sub(_vPalmWorld);
        }
        _solveTwoBoneArmIK(
          bones.leftArm,
          bones.leftForeArm,
          bones.leftHand,
          _vLeftGripW,
          _vPole.set(-0.55, -0.82, 0.28),
          root,
          leftLen1,
          leftLen2
        );
        if (hasLeftSocketCalibrated) {
          _qHandTargetW.copy(leftSocketBaseQuat).invert().premultiply(_qTargetWorld);
          _setBoneWorldQuaternion(bones.leftHand, _qHandTargetW);
          _alignForearmTwistToHand(
            bones.leftForeArm,
            bones.leftHand,
            _qHandTargetW,
            leftForeRefLocal,
            leftHandRefLocal,
            0.80
          );
        } else {
          _applyRootAxisDelta(bones.leftHand, root, _axisY, isLobby ? -0.28 : -0.18);
          _applyRootAxisDelta(bones.leftHand, root, _axisZ, 0.48);
        }
        _applyFingerCurl(bones.leftFingers, leftCurlAxes, isPistol ? 0.88 : 0.78);
      }
    }

    // 7. Grounded leg stride, slide, crouch, jump & sprint articulation (boots stay planted at y = 0)
    if (isSliding) {
      if (bones.leftUpLeg && !drivenBonesSet.has(bones.leftUpLeg)) _applyRootAxisDelta(bones.leftUpLeg, root, _axisX, 1.08);
      if (bones.leftLeg && !drivenBonesSet.has(bones.leftLeg)) _applyRootAxisDelta(bones.leftLeg, root, _axisX, -0.22);
      if (bones.leftFoot && !drivenBonesSet.has(bones.leftFoot)) _applyRootAxisDelta(bones.leftFoot, root, _axisX, -0.55);
      if (bones.rightUpLeg && !drivenBonesSet.has(bones.rightUpLeg)) _applyRootAxisDelta(bones.rightUpLeg, root, _axisX, -0.35);
      if (bones.rightLeg && !drivenBonesSet.has(bones.rightLeg)) _applyRootAxisDelta(bones.rightLeg, root, _axisX, -1.42);
      if (bones.rightFoot && !drivenBonesSet.has(bones.rightFoot)) _applyRootAxisDelta(bones.rightFoot, root, _axisX, 0.65);
    } else if (!isGrounded && !actions.jump) {
      const airBias = THREE.MathUtils.clamp(vy * 0.08, -0.22, 0.22);
      if (bones.rightUpLeg && !drivenBonesSet.has(bones.rightUpLeg)) _applyRootAxisDelta(bones.rightUpLeg, root, _axisX, 0.55 + airBias);
      if (bones.rightLeg && !drivenBonesSet.has(bones.rightLeg)) _applyRootAxisDelta(bones.rightLeg, root, _axisX, -0.92);
      if (bones.leftUpLeg && !drivenBonesSet.has(bones.leftUpLeg)) _applyRootAxisDelta(bones.leftUpLeg, root, _axisX, -0.24 + airBias * 0.5);
      if (bones.leftLeg && !drivenBonesSet.has(bones.leftLeg)) _applyRootAxisDelta(bones.leftLeg, root, _axisX, -0.52);
    } else if (!isLobby) {
      const needCrouchLegs = isCrouching && !actions.crouch;
      const needMoveLegs = moveFactor > 0.05 && !(actions.walk || actions.run);
      if (needCrouchLegs || needMoveLegs) {
        const strideAmp = isCrouching ? 0.40 : (isSprinting ? 0.84 : 0.62);
        const swing = needMoveLegs ? Math.sin(animTime) * strideAmp * moveFactor : 0;
        const crouchHip = needCrouchLegs ? 0.72 : 0;
        const crouchKnee = needCrouchLegs ? -1.24 : 0;

        const rHip = crouchHip + swing;
        const lHip = crouchHip - swing;
        const kneeLift = isSprinting ? 0.96 : 0.78;
        const rKnee = crouchKnee - (needMoveLegs ? Math.max(0, -Math.cos(animTime)) * kneeLift * moveFactor : 0);
        const lKnee = crouchKnee - (needMoveLegs ? Math.max(0, Math.cos(animTime)) * kneeLift * moveFactor : 0);

        if (bones.rightUpLeg && !drivenBonesSet.has(bones.rightUpLeg)) _applyRootAxisDelta(bones.rightUpLeg, root, _axisX, rHip);
        if (bones.leftUpLeg && !drivenBonesSet.has(bones.leftUpLeg)) _applyRootAxisDelta(bones.leftUpLeg, root, _axisX, lHip);
        if (bones.rightLeg && !drivenBonesSet.has(bones.rightLeg)) _applyRootAxisDelta(bones.rightLeg, root, _axisX, rKnee);
        if (bones.leftLeg && !drivenBonesSet.has(bones.leftLeg)) _applyRootAxisDelta(bones.leftLeg, root, _axisX, lKnee);
        if (bones.rightFoot && !drivenBonesSet.has(bones.rightFoot)) _applyRootAxisDelta(bones.rightFoot, root, _axisX, -(rHip + rKnee) * (needCrouchLegs ? 0.85 : 0.48));
        if (bones.leftFoot && !drivenBonesSet.has(bones.leftFoot)) _applyRootAxisDelta(bones.leftFoot, root, _axisX, -(lHip + lKnee) * (needCrouchLegs ? 0.85 : 0.48));
      } else {
        const lHip = 0.10 + shiftWave * 0.015;
        const rHip = 0.06 - shiftWave * 0.015;
        const lKnee = -0.18 - shiftWave * 0.025;
        const rKnee = -0.12 + shiftWave * 0.025;
        if (bones.leftUpLeg && !drivenBonesSet.has(bones.leftUpLeg)) {
          _applyRootAxisDelta(bones.leftUpLeg, root, _axisX, lHip);
          _applyRootAxisDelta(bones.leftUpLeg, root, _axisY, 0.08);
        }
        if (bones.rightUpLeg && !drivenBonesSet.has(bones.rightUpLeg)) {
          _applyRootAxisDelta(bones.rightUpLeg, root, _axisX, rHip);
          _applyRootAxisDelta(bones.rightUpLeg, root, _axisY, -0.10);
        }
        if (bones.leftLeg && !drivenBonesSet.has(bones.leftLeg)) _applyRootAxisDelta(bones.leftLeg, root, _axisX, lKnee);
        if (bones.rightLeg && !drivenBonesSet.has(bones.rightLeg)) _applyRootAxisDelta(bones.rightLeg, root, _axisX, rKnee);
        if (bones.leftFoot && !drivenBonesSet.has(bones.leftFoot)) _applyRootAxisDelta(bones.leftFoot, root, _axisX, -(lHip + lKnee) * 0.85);
        if (bones.rightFoot && !drivenBonesSet.has(bones.rightFoot)) _applyRootAxisDelta(bones.rightFoot, root, _axisX, -(rHip + rKnee) * 0.85);
      }
    } else {
      // Dynamic grounded tactical Lobby stance with subtle weight-shift & planted boots
      const lHip = 0.12 + shiftWave * 0.022;
      const rHip = 0.06 - shiftWave * 0.022;
      const lKnee = -0.22 - shiftWave * 0.036;
      const rKnee = -0.12 + shiftWave * 0.036;
      if (bones.leftUpLeg && !drivenBonesSet.has(bones.leftUpLeg)) {
        _applyRootAxisDelta(bones.leftUpLeg, root, _axisX, lHip);
        _applyRootAxisDelta(bones.leftUpLeg, root, _axisY, 0.10);
        _applyRootAxisDelta(bones.leftUpLeg, root, _axisZ, 0.035);
      }
      if (bones.rightUpLeg && !drivenBonesSet.has(bones.rightUpLeg)) {
        _applyRootAxisDelta(bones.rightUpLeg, root, _axisX, rHip);
        _applyRootAxisDelta(bones.rightUpLeg, root, _axisY, -0.13);
        _applyRootAxisDelta(bones.rightUpLeg, root, _axisZ, -0.04);
      }
      if (bones.leftLeg && !drivenBonesSet.has(bones.leftLeg)) _applyRootAxisDelta(bones.leftLeg, root, _axisX, lKnee);
      if (bones.rightLeg && !drivenBonesSet.has(bones.rightLeg)) _applyRootAxisDelta(bones.rightLeg, root, _axisX, rKnee);
      if (bones.leftFoot && !drivenBonesSet.has(bones.leftFoot)) _applyRootAxisDelta(bones.leftFoot, root, _axisX, -(lHip + lKnee) * 0.9);
      if (bones.rightFoot && !drivenBonesSet.has(bones.rightFoot)) _applyRootAxisDelta(bones.rightFoot, root, _axisX, -(rHip + rKnee) * 0.9);
    }
  }

  const equipWeapon = (weaponId, skinId = 0, isStatTrack = false, statCount = 0) => {
    try {
      while (weaponSocketSlot.children.length > 0) {
        const prevW = weaponSocketSlot.children.pop();
        try { prevW?.userData?.detailedRig?.dispose?.(); } catch {}
      }
      currentWeaponMesh = null;
      wasReloadingState = false;
      if (!weaponId || typeof createWeaponWorldMesh !== 'function') return null;
      currentWeaponMesh = createWeaponWorldMesh(weaponId, skinId, isStatTrack, statCount);
      if (currentWeaponMesh) {
        currentWeaponMesh.traverse((o) => { o.frustumCulled = false; });
        currentWeaponMesh.userData.onWeaponModelReady = () => {
          currentWeaponMesh?.traverse((o) => { o.frustumCulled = false; });
          _alignWeaponInSocket();
        };
        _alignWeaponInSocket();
        weaponSocketSlot.add(currentWeaponMesh);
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
    setFirstPersonMode(false);
    updateAnimation(dt, {
      speed: 0,
      isGrounded: true,
      isCrouching: false,
      isReloading: false,
      isDead: false,
      aimPitch: 0,
      isLobby: true,
    });
  };

  const poseCombat = ({
    walkPhase = 0,
    speed = null,
    crouching = false,
    aiming = false,
    sprinting = false,
    sliding = false,
    recoil = 0,
    reloading = false,
    reloadProgress = null,
    grounded = true,
    vy = 0,
    aimPitch = 0,
    lean = 0,
    hitReact = 0,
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
    if (hitReact >= 0.85) {
      triggerHit();
    }
    updateAnimation(safeDt, {
      speed: effectiveSpeed,
      isGrounded: grounded !== false,
      vy: Number.isFinite(vy) ? vy : 0,
      isCrouching: !!crouching,
      isSliding: !!sliding,
      isSprinting: !!sprinting,
      isAiming: !!aiming,
      isReloading: !!reloading,
      reloadProgress,
      isDead: false,
      aimPitch: aimPitch || 0,
      lean: Number.isFinite(lean) ? lean : 0,
      isLobby: false,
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
      isLobby: false,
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
    for (const m of trackedRgbMats) {
      try { ANIMATED_RGB_MATERIALS.delete(m); } catch {}
    }
    trackedRgbMats.length = 0;
    try { currentWeaponMesh?.userData?.detailedRig?.dispose?.(); } catch {}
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

/**
 * First-Person Viewmodel Arm Pair using ONLY the isolated Left Arm (Object_68) and Right Arm (Object_70 filtered)
 * from cyberpunk_character.glb. Head, hood, hat, mask, torso, and legs are stripped completely so
 * looking straight down never clips the player's body and zero primitive glove hands appear.
 */
function _createSingleCyberpunkFirstPersonArm(isRight, handMode = 'rifle', skinOpts = {}) {
  const armRoot = new THREE.Group();
  armRoot.name = isRight ? 'CyberpunkFPRightArm' : 'CyberpunkFPLeftArm';

  const facingHolder = new THREE.Group();
  facingHolder.rotation.y = 0;
  armRoot.add(facingHolder);

  const modelHolder = new THREE.Group();
  facingHolder.add(modelHolder);

  // Kept for KnifeEquipAnimator API compatibility (read by _applyWristAndIK for wrist trick motion)
  const handMount = new THREE.Group();
  const rightHandNode = new THREE.Group();
  handMount.add(rightHandNode);
  armRoot.add(handMount);

  // Unified WeaponSocket mounted directly onto real handBone (r hand_011) once GLB finishes mounting
  const weaponSocket = isRight ? new THREE.Group() : null;
  const weaponSocketSlot = isRight ? new THREE.Group() : null;
  if (weaponSocket && weaponSocketSlot) {
    weaponSocket.name = 'FPWeaponSocket';
    weaponSocketSlot.name = 'FPWeaponSocketSlot';
    weaponSocket.add(weaponSocketSlot);
    armRoot.add(weaponSocket);
  }

  const shoulderOrigin = new THREE.Vector3(isRight ? 0.20 : -0.26, isRight ? -0.24 : -0.22, isRight ? 0.12 : -0.06);

  let cloned = null;
  let upperArm = null;
  let foreArm = null;
  let handBone = null;
  let fingers = null;
  let curlAxes = new Map();
  let restQuats = new Map();
  let socketBaseQuat = new THREE.Quaternion();
  let foreRefLocal = new THREE.Vector3(1, 0, 0);
  let handRefLocal = new THREE.Vector3(1, 0, 0);
  let hasSocketCalibrated = false;
  let palmDist = 0.052;
  let len1 = 0.30;
  let len2 = 0.27;
  let disposed = false;
  const trackedRgbMats = [];
  const fpAgentSkin = skinOpts?.agentSkin || null;
  const fpGloveSkin = skinOpts?.gloveSkin || null;

  // Fallback imediato articulado em 1ª pessoa (visível nos primeiros quadros antes do GLB chegar)
  let fpFallbackArmGroup = null;
  let fpFbUpper = null;
  let fpFbFore = null;
  let fpFbHand = null;
  if (!isGokuGlbReady()) {
    fpFallbackArmGroup = new THREE.Group();
    fpFallbackArmGroup.name = isRight ? 'FPFallbackRightArm' : 'FPFallbackLeftArm';
    const sleeveHex = fpAgentSkin?.palette?.suit ?? 0x263142;
    const gloveHex = fpGloveSkin?.primary ?? fpAgentSkin?.palette?.gloves ?? 0x151a22;
    const fbSleeveMat = new THREE.MeshStandardMaterial({ color: sleeveHex, roughness: 0.6, metalness: 0.2 });
    const fbGloveMat = new THREE.MeshStandardMaterial({
      color: gloveHex,
      emissive: fpGloveSkin?.hasRgbEffect ? (fpGloveSkin.accent ?? 0x38bdf8) : 0x000000,
      emissiveIntensity: fpGloveSkin?.hasRgbEffect ? 0.26 : 0,
      roughness: 0.48,
      metalness: 0.25,
    });
    fpFbUpper = new THREE.Group();
    fpFbUpper.position.copy(shoulderOrigin);
    const upperM = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.22, 6, 10), fbSleeveMat);
    upperM.position.set(0, -0.13, 0);
    fpFbUpper.add(upperM);

    fpFbFore = new THREE.Group();
    fpFbFore.position.set(0, -0.28, 0);
    fpFbUpper.add(fpFbFore);
    const foreM = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.22, 6, 10), fbSleeveMat);
    foreM.position.set(0, -0.12, 0);
    fpFbFore.add(foreM);

    fpFbHand = new THREE.Group();
    fpFbHand.position.set(0, -0.25, 0);
    const palmM = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.072, 0.038), fbGloveMat);
    palmM.position.set(0, -0.02, -0.02);
    fpFbHand.add(palmM);
    fpFbFore.add(fpFbHand);
    fpFallbackArmGroup.add(fpFbUpper);
    armRoot.add(fpFallbackArmGroup);
  }

  let attachedWeaponRoot = null;
  let attachedFlashGroup = null;
  let attachedHandMode = handMode || 'rifle';
  const attachedRightGrip = new THREE.Vector3(0.015, -0.056, -0.055);
  const _palmOffsetInSocket = new THREE.Vector3(-0.010, -0.014, -0.052);
  const _leftCupOffsetInSocket = new THREE.Vector3(0.014, -0.004, -0.048);
  const _catSlotOffset = new THREE.Vector3(0, 0, 0);

  const lastTarget = new THREE.Vector3(isRight ? 0.015 : -0.05, isRight ? -0.056 : -0.04, isRight ? -0.055 : -0.22);
  let lastOrient = { pitch: 0, yaw: 0, roll: 0, poseMode: 'cup', blendWeight: 0 };
  let curGrip = handMode === 'knife' ? 0.95 : 0.80;
  let targetFingerPose = { thumb: 0.82, index: 0.72, middle: 0.88, ring: 0.90, pinky: 0.92, thumbSpread: 0, indexSpread: 0 };
  let currentFingerPose = { ...targetFingerPose };

  const _syncSocketSlotTransform = () => {
    if (!isRight || !weaponSocketSlot) return;
    const cat = _getCategorySocketPose(attachedHandMode, true);
    _palmOffsetInSocket.set(-0.010 + cat.posX, -0.014 + cat.posY, -palmDist + cat.posZ);
    _catSlotOffset.set(cat.posX, cat.posY, cat.posZ);

    if (hasSocketCalibrated) {
      weaponSocketSlot.position.set(
        _palmOffsetInSocket.x - attachedRightGrip.x,
        _palmOffsetInSocket.y - attachedRightGrip.y,
        _palmOffsetInSocket.z - attachedRightGrip.z
      );
      weaponSocketSlot.rotation.set(cat.rotX, cat.rotY, cat.rotZ);
    } else {
      weaponSocketSlot.position.set(cat.posX, cat.posY, cat.posZ);
      weaponSocketSlot.rotation.set(cat.rotX, cat.rotY, cat.rotZ);
    }
    if (attachedWeaponRoot && attachedWeaponRoot.parent !== weaponSocketSlot) {
      weaponSocketSlot.add(attachedWeaponRoot);
    }
    if (attachedFlashGroup && attachedFlashGroup.parent !== weaponSocketSlot) {
      weaponSocketSlot.add(attachedFlashGroup);
    }
  };

  const attachWeaponToSocket = (weaponRoot, opts = {}) => {
    if (!isRight || !weaponSocketSlot) return;
    attachedWeaponRoot = weaponRoot || null;
    attachedFlashGroup = opts.flashGroup || null;
    attachedHandMode = opts.handMode || handMode || 'rifle';
    if (opts.rightGripAnchor) {
      attachedRightGrip.copy(opts.rightGripAnchor);
    }
    _syncSocketSlotTransform();
    _applyWristAndIK();
  };

  const _applyWristAndIK = () => {
    if (!cloned || !upperArm || !foreArm || !handBone) {
      if (fpFallbackArmGroup && fpFbUpper && fpFbFore && fpFbHand) {
        armRoot.updateMatrixWorld(true);
        const target = _vWristTarget.set(
          THREE.MathUtils.clamp(lastTarget.x, -0.46, 0.46),
          THREE.MathUtils.clamp(lastTarget.y, -0.44, 0.26),
          THREE.MathUtils.clamp(lastTarget.z, -0.72, 0.20)
        );
        armRoot.localToWorld(target);
        const pole = isRight ? _vPole.set(0.66, -0.78, 0.22) : _vPole.set(-0.66, -0.78, 0.20);
        _solveTwoBoneArmIK(fpFbUpper, fpFbFore, fpFbHand, target, pole, armRoot, 0.28, 0.25);
        if (isRight && weaponSocket) {
          weaponSocket.position.set(
            lastTarget.x - attachedRightGrip.x,
            lastTarget.y - attachedRightGrip.y,
            lastTarget.z - attachedRightGrip.z
          );
          weaponSocket.rotation.set(lastOrient?.pitch || 0, lastOrient?.yaw || 0, lastOrient?.roll || 0);
        }
      }
      return;
    }

    resetManualBoneOffsets(cloned);
    stabilizeLeftArmRig(cloned);
    restQuats.forEach((q, b) => b.quaternion.copy(q));
    armRoot.updateMatrixWorld(true);
    armRoot.getWorldQuaternion(_qRoot);

    const kPitch = (isRight && attachedHandMode === 'knife') ? rightHandNode.rotation.x : 0;
    const kYaw = (isRight && attachedHandMode === 'knife') ? rightHandNode.rotation.y : 0;
    const kRoll = (isRight && attachedHandMode === 'knife') ? rightHandNode.rotation.z : 0;
    const kPosX = (isRight && attachedHandMode === 'knife') ? rightHandNode.position.x : 0;
    const kPosY = (isRight && attachedHandMode === 'knife') ? rightHandNode.position.y : 0;
    const kPosZ = (isRight && attachedHandMode === 'knife') ? rightHandNode.position.z : 0;

    const gx = THREE.MathUtils.clamp(lastTarget.x + kPosX, -0.46, 0.46);
    const gy = THREE.MathUtils.clamp(lastTarget.y + kPosY, -0.44, 0.26);
    const gz = THREE.MathUtils.clamp(lastTarget.z + kPosZ, -0.72, 0.20);

    const pitchW = (lastOrient?.pitch || 0) + kPitch;
    const yawW = (lastOrient?.yaw || 0) + kYaw;
    const rollW = (lastOrient?.roll || 0) + kRoll;
    const poseMode = lastOrient?.poseMode || 'cup';
    const blendW = THREE.MathUtils.clamp(lastOrient?.blendWeight ?? (poseMode === 'cup' ? 0 : 1), 0, 1);

    if (hasSocketCalibrated) {
      if (isRight) {
        _eWeapon.set(pitchW, yawW, rollW, 'YXZ');
        _qOrient.setFromEuler(_eWeapon);
        _qTargetWorld.multiplyQuaternions(_qRoot, _qOrient).normalize();
      } else {
        const isPistolMode = (attachedHandMode || handMode) === 'pistol';
        if (isPistolMode) {
          _eWeapon.set(0.08, -0.82, 0.85, 'YXZ');
        } else {
          _eWeapon.set(0.09, -1.16, 1.32, 'YXZ');
        }
        _qOrient.setFromEuler(_eWeapon);
        if (poseMode === 'mag' && blendW > 0.001) {
          _eWeapon.set(0.10, -0.78, 0.92, 'YXZ');
          _qDelta.setFromEuler(_eWeapon);
          _qOrient.slerp(_qDelta, blendW);
        } else if (poseMode === 'boltRight' && blendW > 0.001) {
          _eWeapon.set(0.28, -1.35, 0.72, 'YXZ');
          _qDelta.setFromEuler(_eWeapon);
          _qOrient.slerp(_qDelta, blendW);
        } else if (poseMode === 'boltLeft' && blendW > 0.001) {
          _eWeapon.set(0.12, -0.72, 0.82, 'YXZ');
          _qDelta.setFromEuler(_eWeapon);
          _qOrient.slerp(_qDelta, blendW);
        } else if (Math.abs(pitchW) + Math.abs(yawW) + Math.abs(rollW) > 1e-4) {
          _eWeapon.set(pitchW, yawW, rollW, 'YXZ');
          _qDelta.setFromEuler(_eWeapon);
          _qOrient.multiply(_qDelta).normalize();
        }
        _qTargetWorld.multiplyQuaternions(_qRoot, _qOrient).normalize();
      }

      if (isRight && attachedWeaponRoot) {
        _vPalmWorld.copy(_palmOffsetInSocket).applyQuaternion(_qTargetWorld);
        _vWristTarget.set(gx, gy, gz);
        armRoot.localToWorld(_vWristTarget);
        _vWristTarget.sub(_vPalmWorld);
      } else if (!isRight) {
        _vPalmWorld.copy(_leftCupOffsetInSocket).applyQuaternion(_qTargetWorld);
        _vWristTarget.set(gx, gy, gz);
        armRoot.localToWorld(_vWristTarget);
        _vWristTarget.sub(_vPalmWorld);
      } else {
        _vWristTarget.set(gx, gy, gz);
        armRoot.localToWorld(_vWristTarget);
      }

      const pole = isRight
        ? _vPole.set(0.66, -0.78, 0.22)
        : _vPole.set(-0.66, -0.78, 0.20);

      _solveTwoBoneArmIK(upperArm, foreArm, handBone, _vWristTarget, pole, armRoot, len1, len2);

      _qHandTargetW.copy(socketBaseQuat).invert().premultiply(_qTargetWorld);
      _setBoneWorldQuaternion(handBone, _qHandTargetW);
      _alignForearmTwistToHand(
        foreArm,
        handBone,
        _qHandTargetW,
        foreRefLocal,
        handRefLocal,
        isRight ? 0.62 : 0.80
      );
    } else {
      const wristLocal = _pT.set(
        gx + (isRight ? 0.012 : -0.012),
        gy - (isRight ? 0.018 : 0.024),
        gz + (isRight ? 0.058 : 0.045)
      );
      armRoot.localToWorld(wristLocal);
      const pole = isRight ? _vPole.set(0.68, -0.76, 0.22) : _vPole.set(-0.68, -0.78, 0.20);
      _solveTwoBoneArmIK(upperArm, foreArm, handBone, wristLocal, pole, armRoot, len1, len2);
      if (Math.abs(yawW) > 1e-3) _applyRootAxisDelta(handBone, armRoot, _axisY, yawW);
      if (Math.abs(pitchW) > 1e-3) _applyRootAxisDelta(handBone, armRoot, _axisX, pitchW);
      if (Math.abs(rollW) > 1e-3) _applyRootAxisDelta(handBone, armRoot, _axisZ, rollW);
    }

    _applyFingerCurl(fingers, curlAxes, currentFingerPose);
    armRoot.updateMatrixWorld(true);
  };

  const _mountArm = (gltfData) => {
    if (disposed || cloned || !gltfData?.scene) return;
    try {
      if (fpFallbackArmGroup) {
        if (fpFallbackArmGroup.parent) fpFallbackArmGroup.parent.remove(fpFallbackArmGroup);
        fpFallbackArmGroup.traverse((o) => {
          if (o.isMesh) {
            o.geometry?.dispose?.();
            o.material?.dispose?.();
          }
        });
        fpFallbackArmGroup = null;
        fpFbUpper = null;
        fpFbFore = null;
        fpFbHand = null;
      }
      cloned = SkeletonUtils.clone(gltfData.scene);
      cloned.position.set(0, 0, 0);
      cloned.rotation.set(0, 0, 0);
      cloned.scale.setScalar(1);
      resetManualBoneOffsets(cloned);

      const b = _discoverSkeletonNodes(cloned);
      const allB = _collectAllBones(cloned);
      upperArm = isRight ? b.rightArm : b.leftArm;
      foreArm = isRight ? b.rightForeArm : b.leftForeArm;
      handBone = isRight ? b.rightHand : b.leftHand;
      fingers = isRight ? b.rightFingers : b.leftFingers;

      // Evaluate A-pose first and measure FULL body height BEFORE hiding head/torso/legs
      // so 1st-person arms scale at true 1:1 human proportions (not blown up by 3.5x!).
      if (Array.isArray(gltfData.animations) && gltfData.animations.length > 0) {
        const tmpMixer = new THREE.AnimationMixer(cloned);
        const cls = _classifyAnimations(gltfData.animations);
        const clip = cls.idle || gltfData.animations[0];
        if (clip) {
          tmpMixer.clipAction(clip).play();
          tmpMixer.update(0.016);
        }
        tmpMixer.stopAllAction();
        tmpMixer.uncacheRoot(cloned);
      }

      cloned.updateMatrixWorld(true);
      cloned.traverse((o) => {
        if (o.isSkinnedMesh && o.skeleton) {
          try { o.skeleton.update(); } catch {}
        }
      });
      const fullBodyBox = _computeSkinnedWorldBox(cloned);
      const rawFullH = fullBodyBox.getSize(new THREE.Vector3()).y;

      const armRegex = isRight
        ? /^(r|right)[._\s-]*(arm|forearm|elbow|hand|wrist|thumb|index|middle|ring|pinky)/i
        : /^(l|left)[._\s-]*(arm|forearm|elbow|hand|wrist|thumb|index|middle|ring|pinky)/i;

      cloned.traverse((obj) => {
        obj.frustumCulled = false;
        if (obj.isMesh || obj.isSkinnedMesh) {
          const nm = String(obj.name || '').toLowerCase();
          if (_isHeadOrAccessoryMeshName(nm)) {
            obj.visible = false;
            return;
          }
          if (isRight) {
            if (nm.includes('object_68')) {
              obj.visible = false;
              return;
            }
            const ok = _filterSkinnedMeshByBones(obj, armRegex, 0.50);
            obj.visible = ok;
          } else {
            if (!nm.includes('object_68') && !/(left|larm|l_arm)/.test(nm)) {
              obj.visible = false;
              return;
            }
            const ok = _filterSkinnedMeshByBones(obj, armRegex, 0.50);
            obj.visible = ok;
          }
          if (obj.visible) {
            obj.castShadow = false;
            obj.receiveShadow = false;
            const useGlove = !_isDefaultGloveSkin(fpGloveSkin);
            const useAgent = !_isDefaultAgentSkin(fpAgentSkin);
            const tintHex = useGlove
              ? fpGloveSkin.primary
              : (useAgent ? fpAgentSkin?.palette?.gloves : null);
            const accentHex = useGlove
              ? fpGloveSkin.accent
              : (useAgent ? fpAgentSkin?.palette?.gloveAccent : null);
            const isRgb = (useGlove && !!fpGloveSkin?.hasRgbEffect) || (useAgent && !!fpAgentSkin?.hasRgbEffect);
            _cloneAndTintMeshMaterials(
              obj,
              tintHex,
              useGlove ? 0.18 : (useAgent ? 0.14 : 0.0),
              accentHex,
              isRgb,
              trackedRgbMats
            );
          }
        }
      });

      modelHolder.add(cloned);
      cloned.updateMatrixWorld(true);
      cloned.traverse((o) => {
        if (o.isSkinnedMesh && o.skeleton) {
          try { o.skeleton.update(); } catch {}
        }
      });

      // Normalize scale from full character height (~1.76m) so 1st-person arms never look oversized
      const fallbackBox = (!Number.isFinite(rawFullH) || rawFullH <= 0.001) ? _computeSkinnedWorldBox(cloned) : null;
      const effectiveH = (Number.isFinite(rawFullH) && rawFullH > 0.001)
        ? rawFullH
        : (fallbackBox ? fallbackBox.getSize(new THREE.Vector3()).y : 0);
      const fpScale = (Number.isFinite(effectiveH) && effectiveH > 0.001)
        ? THREE.MathUtils.clamp((TARGET_CHARACTER_HEIGHT / effectiveH) * 1.04, 0.002, 400)
        : 0.012;

      // Auto-detect GLB facing direction (-Z vs +Z) so 1st-person arms match 3rd-person A-pose orientation
      const rArmRef = b.rightHand || b.rightForeArm || b.rightArm;
      const lArmRef = b.leftHand || b.leftForeArm || b.leftArm;
      if (rArmRef && lArmRef) {
        rArmRef.getWorldPosition(_pA);
        lArmRef.getWorldPosition(_pB);
        cloned.worldToLocal(_pA);
        cloned.worldToLocal(_pB);
        facingHolder.rotation.y = (_pA.x > _pB.x + 0.03) ? 0 : Math.PI;
      } else {
        facingHolder.rotation.y = 0;
      }

      modelHolder.scale.setScalar(fpScale);
      modelHolder.position.set(0, 0, 0);
      armRoot.updateMatrixWorld(true);

      // Pin upperArm bone exact origin to shoulderOrigin in armRoot coordinates
      if (upperArm) {
        upperArm.getWorldPosition(_pA);
        armRoot.worldToLocal(_pA);
        const shift = shoulderOrigin.clone().sub(_pA);
        if (Math.abs(facingHolder.rotation.y) > 0.1) {
          modelHolder.position.set(-shift.x, shift.y, -shift.z);
        } else {
          modelHolder.position.set(shift.x, shift.y, shift.z);
        }
        armRoot.updateMatrixWorld(true);
      }

      if (upperArm && foreArm && handBone) {
        upperArm.getWorldPosition(_pS);
        foreArm.getWorldPosition(_pE);
        handBone.getWorldPosition(_pT);
        len1 = Math.max(0.15, _pS.distanceTo(_pE));
        len2 = Math.max(0.15, _pE.distanceTo(_pT));
      }

      restQuats.clear();
      for (const bone of allB) {
        restQuats.set(bone, bone.quaternion.clone());
      }
      curlAxes = _buildFingerCurlAxes(handBone, fingers, isRight, cloned);

      if (handBone) {
        const cal = _calibrateHandBasisLocalQuat(handBone, fingers, armRoot, foreArm);
        socketBaseQuat.copy(cal.socketBaseQuat);
        palmDist = cal.palmDist;
        foreRefLocal.copy(cal.foreRefLocal);
        handRefLocal.copy(cal.handRefLocal);
        _leftCupOffsetInSocket.set(0.014, -0.004, -Math.min(0.052, Math.max(0.042, palmDist * 0.94)));
        hasSocketCalibrated = true;

        if (isRight && weaponSocket) {
          handBone.getWorldScale(_vHandScale);
          const avgScale = (Math.abs(_vHandScale.x) + Math.abs(_vHandScale.y) + Math.abs(_vHandScale.z)) / 3;
          const invScale = (Number.isFinite(avgScale) && avgScale > 0.0001) ? (1.0 / avgScale) : 1.0;

          handBone.add(weaponSocket);
          weaponSocket.position.set(0, 0, 0);
          weaponSocket.quaternion.copy(socketBaseQuat);
          weaponSocket.scale.setScalar(invScale);
          handBone.updateMatrixWorld(true);
          _syncSocketSlotTransform();
        }
      }

      _applyWristAndIK();
    } catch (err) {
      console.warn('[CyberpunkFP] Erro ao montar braço em 1ª pessoa:', err);
    }
  };

  const setFingerPose = (pose = {}, immediate = false) => {
    const next = typeof pose === 'number'
      ? { thumb: pose, index: pose, middle: pose, ring: pose, pinky: pose, thumbSpread: 0, indexSpread: 0 }
      : {
          thumb: pose.thumb ?? curGrip,
          index: pose.index ?? curGrip,
          middle: pose.middle ?? curGrip,
          ring: pose.ring ?? curGrip,
          pinky: pose.pinky ?? curGrip,
          thumbSpread: pose.thumbSpread ?? 0,
          indexSpread: pose.indexSpread ?? 0,
        };
    targetFingerPose = next;
    if (immediate) {
      currentFingerPose = { ...next };
      _applyWristAndIK();
    }
  };

  const setGripPose = (gripAmount = 0.78, immediate = false) => {
    curGrip = gripAmount;
    setFingerPose(gripAmount, immediate);
  };

  const updateFingers = (dt = 0.016) => {
    const k = Math.min(1, (dt || 0.016) * 20);
    currentFingerPose.thumb += (targetFingerPose.thumb - currentFingerPose.thumb) * k;
    currentFingerPose.index += (targetFingerPose.index - currentFingerPose.index) * k;
    currentFingerPose.middle += (targetFingerPose.middle - currentFingerPose.middle) * k;
    currentFingerPose.ring += (targetFingerPose.ring - currentFingerPose.ring) * k;
    currentFingerPose.pinky += (targetFingerPose.pinky - currentFingerPose.pinky) * k;
    currentFingerPose.thumbSpread = (currentFingerPose.thumbSpread || 0) + ((targetFingerPose.thumbSpread || 0) - (currentFingerPose.thumbSpread || 0)) * k;
    currentFingerPose.indexSpread = (currentFingerPose.indexSpread || 0) + ((targetFingerPose.indexSpread || 0) - (currentFingerPose.indexSpread || 0)) * k;
    _applyWristAndIK();
  };

  const poseToWrist = (wristTarget, wristOrient = null) => {
    if (wristTarget) lastTarget.copy(wristTarget);
    lastOrient = wristOrient || { pitch: 0, yaw: 0, roll: 0 };
    _applyWristAndIK();
  };

  const unsub = onGokuGlbReady((gltfData) => {
    _mountArm(gltfData);
  });
  if (!isGokuGlbReady()) {
    preloadGokuGlb();
  }

  return {
    armRoot,
    handGroup: handMount,
    rightHandNode,
    weaponSocket,
    weaponSocketSlot,
    attachWeaponToSocket,
    poseToWrist,
    setGripPose,
    setFingerPose,
    updateFingers,
    shoulderOrigin,
    dispose: () => {
      disposed = true;
      try { unsub(); } catch {}
      for (const m of trackedRgbMats) {
        try { ANIMATED_RGB_MATERIALS.delete(m); } catch {}
      }
      trackedRgbMats.length = 0;
    },
  };
}

export function createCyberpunkFirstPersonArmPair(handMode = 'rifle', skinOpts = {}) {
  return {
    rightArm: _createSingleCyberpunkFirstPersonArm(true, handMode, skinOpts),
    leftArm: _createSingleCyberpunkFirstPersonArm(false, handMode, skinOpts),
  };
}
