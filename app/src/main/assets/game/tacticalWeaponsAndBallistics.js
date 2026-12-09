import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { SKINS_CATALOG_40 } from './skinsData.js';
import { loadGlbCached } from './fps-rig-ak47-fix.js';
import {
  createProceduralWeaponMaterial,
  createStatTrackBadgeTexture,
  disposeObject3D,
  ANIMATED_RGB_MATERIALS,
  ANIMATED_PULSE_MATERIALS,
  ANIMATED_PEARL_MATERIALS,
} from './skinMaterial.js';

/**
 * ============================================================================
 * MODELO .GLB ANIMADO EXCLUSIVO DA AK-47 (ak_47.glb via SkeletonUtils.clone)
 * ============================================================================
 */
export const AK47_GLB_URL =
  'https://raw.githubusercontent.com/ea379304-afk/glbs/3103e0a1cc815ed2151548e63a2cb8959d096475/ak_47.glb';

export const AK47_RELOAD_ANIM_GLB_URL =
  'https://raw.githubusercontent.com/ea379304-afk/glbs/d67cac8c5f99cb980b0f541255b706a9812a436c/ak47_reload_animation_-_free_download.glb';

export const AK47_GLB_CONFIG = {
  enabled: true,
  url: AK47_GLB_URL,
  reloadAnimUrl: AK47_RELOAD_ANIM_GLB_URL,
  timeoutMs: 18000,
  targetLength: 0.94,
  firstPerson: {
    scale: 1.0,
    position: { x: 0.0, y: 0.0, z: 0.0 },
    rotation: { x: 0.0, y: 0.0, z: 0.0 },
  },
  inspect: {
    scale: 1.0,
    position: { x: 0.0, y: 0.0, z: 0.0 },
    rotation: { x: 0.0, y: 0.0, z: 0.0 },
  },
  world: {
    scale: 1.0,
    position: { x: 0.0, y: 0.0, z: 0.0 },
    rotation: { x: 0.0, y: 0.0, z: 0.0 },
  },
};

let _ak47GlbCache = null;
let _ak47GlbLoadPromise = null;
let _ak47GlbError = null;
let _ak47SummaryLogged = false;
const _ak47ReadyCallbacks = new Set();

export function isAk47GlbReady() {
  return Boolean(_ak47GlbCache?.scene);
}

export function onAk47GlbReady(cb) {
  if (typeof cb !== 'function') return () => {};
  if (_ak47GlbCache?.scene) {
    try { cb(_ak47GlbCache); } catch (e) { console.warn('[AK47 GLB] ready callback error:', e); }
    return () => {};
  }
  _ak47ReadyCallbacks.add(cb);
  return () => _ak47ReadyCallbacks.delete(cb);
}

const _akProbeV = new THREE.Vector3();

function _collectAk47SampledPoints(rootObj) {
  rootObj.updateMatrixWorld(true);
  rootObj.traverse((o) => {
    if (o.isSkinnedMesh && o.skeleton) {
      try { o.skeleton.update(); } catch {}
    }
  });
  const pts = [];
  const box = new THREE.Box3();
  const namedMuzzleZ = [];
  const namedStockZ = [];

  rootObj.traverse((obj) => {
    const nm = String(obj.name || '').toLowerCase();
    if (/(muzzle|barrel|flash|suppress|silencer|front.?sight|compensat|brake)/.test(nm)) {
      obj.getWorldPosition(_akProbeV);
      if (Number.isFinite(_akProbeV.z)) namedMuzzleZ.push(_akProbeV.z);
    } else if (/(stock|butt|coronha)/.test(nm)) {
      obj.getWorldPosition(_akProbeV);
      if (Number.isFinite(_akProbeV.z)) namedStockZ.push(_akProbeV.z);
    }

    if (!obj.isMesh && !obj.isSkinnedMesh) return;
    const posAttr = obj.geometry?.attributes?.position;
    if (!posAttr || posAttr.count === 0) return;

    const stride = Math.max(1, Math.floor(posAttr.count / 1200));
    for (let i = 0; i < posAttr.count; i += stride) {
      _akProbeV.fromBufferAttribute(posAttr, i);
      // In Three.js r160, getVertexPosition() does NOT apply bone skinning — applyBoneTransform() is required!
      if (obj.isSkinnedMesh && typeof obj.applyBoneTransform === 'function') {
        obj.applyBoneTransform(i, _akProbeV);
      }
      _akProbeV.applyMatrix4(obj.matrixWorld);
      if (Number.isFinite(_akProbeV.x) && Number.isFinite(_akProbeV.y) && Number.isFinite(_akProbeV.z)) {
        box.expandByPoint(_akProbeV);
        pts.push(_akProbeV.x, _akProbeV.y, _akProbeV.z);
      }
    }
  });
  return { box, pts, namedMuzzleZ, namedStockZ };
}

export function computeAccurateObjectBox(rootObj) {
  const box = new THREE.Box3();
  if (!rootObj) return box;
  rootObj.updateMatrixWorld(true);
  let hasSkinned = false;
  rootObj.traverse((o) => {
    if (o.isSkinnedMesh && o.skeleton) {
      hasSkinned = true;
      try { o.skeleton.update(); } catch {}
    }
  });
  if (!hasSkinned) {
    return box.setFromObject(rootObj);
  }
  const v = new THREE.Vector3();
  rootObj.traverse((obj) => {
    if (!obj.isMesh && !obj.isSkinnedMesh) return;
    const posAttr = obj.geometry?.attributes?.position;
    if (!posAttr || posAttr.count === 0) return;
    const stride = Math.max(1, Math.floor(posAttr.count / 900));
    for (let i = 0; i < posAttr.count; i += stride) {
      v.fromBufferAttribute(posAttr, i);
      if (obj.isSkinnedMesh && typeof obj.applyBoneTransform === 'function') {
        obj.applyBoneTransform(i, v);
      }
      v.applyMatrix4(obj.matrixWorld);
      if (Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z)) {
        box.expandByPoint(v);
      }
    }
  });
  return box.isEmpty() ? box.setFromObject(rootObj) : box;
}

function _classifyAk47Clips(animations = []) {
  const result = { idle: null, shoot: null, reload: null, draw: null, inspect: null };
  if (!Array.isArray(animations) || animations.length === 0) return result;

  for (const clip of animations) {
    if (!clip) continue;
    const nm = String(clip.name || '').toLowerCase();
    if (!result.shoot && /(shoot|fire|shot|attack|bang|disparo)/.test(nm)) {
      result.shoot = clip;
    } else if (!result.reload && /(reload|mag|recarga|rechamber)/.test(nm)) {
      result.reload = clip;
    } else if (!result.inspect && /(inspect|inspecionar|showcase|look)/.test(nm)) {
      result.inspect = clip;
    } else if (!result.draw && /(draw|equip|ready|pull|takeout|deploy|cock)/.test(nm)) {
      result.draw = clip;
    } else if (!result.idle && /(idle|stand|rest|default|breath|loop|hold)/.test(nm)) {
      result.idle = clip;
    }
  }

  if (!result.draw && result.inspect) result.draw = result.inspect;
  if (!result.inspect && result.draw) result.inspect = result.draw;
  if (!result.idle && animations.length === 1 && !result.shoot && !result.reload && !result.draw) {
    result.idle = animations[0];
  }
  return result;
}

function _collectGlbNodeNames(rootScene, limit = 48) {
  const names = [];
  const seen = new Set();
  if (!rootScene) return names;
  rootScene.traverse((obj) => {
    if (names.length >= limit) return;
    if (obj.isSkinnedMesh && obj.skeleton?.bones?.length) {
      for (const b of obj.skeleton.bones) {
        if (names.length >= limit) break;
        const n = String(b?.name || '').trim();
        if (n && !seen.has(n)) {
          seen.add(n);
          names.push(n);
        }
      }
    }
    if (obj.isBone || /(root|ak|mag|shutter|trigger|fuse|hand|grip|forgrip|receiver|sight)/i.test(String(obj.name || ''))) {
      const n = String(obj.name || '').trim();
      if (n && !seen.has(n)) {
        seen.add(n);
        names.push(n);
      }
    }
  });
  return names;
}

function _findNodeByRegex(rootScene, regex) {
  let matched = null;
  if (!rootScene) return null;
  rootScene.traverse((obj) => {
    if (matched) return;
    if (obj.isSkinnedMesh && obj.skeleton?.bones?.length) {
      for (const b of obj.skeleton.bones) {
        if (regex.test(String(b?.name || '').toLowerCase())) {
          matched = b;
          return;
        }
      }
    }
    if (regex.test(String(obj.name || '').toLowerCase())) {
      matched = obj;
    }
  });
  return matched;
}

function _bakeDeltaTracksForBone(boneNode, restInfo, times, dpWpnList, dqWpnList, prefix = '') {
  if (!boneNode || !restInfo || !times.length) return [];
  const posValues = [];
  const quatValues = [];
  const pTargetWorld = new THREE.Vector3();
  const pLocal = new THREE.Vector3();
  const qTargetWorld = new THREE.Quaternion();
  const qLocal = new THREE.Quaternion();
  let prevQuat = null;

  for (let i = 0; i < times.length; i++) {
    const dp = dpWpnList[i];
    const dq = dqWpnList[i];
    pTargetWorld.copy(restInfo.restWorldPos);
    if (dp) pTargetWorld.add(dp);
    pLocal.copy(pTargetWorld).applyMatrix4(restInfo.parentRestWorldMatInv);
    posValues.push(pLocal.x, pLocal.y, pLocal.z);

    if (dq) {
      qTargetWorld.multiplyQuaternions(dq, restInfo.restWorldQuat).normalize();
    } else {
      qTargetWorld.copy(restInfo.restWorldQuat);
    }
    qLocal.multiplyQuaternions(restInfo.parentRestWorldQuatInv, qTargetWorld).normalize();
    if (prevQuat && prevQuat.dot(qLocal) < 0) {
      qLocal.set(-qLocal.x, -qLocal.y, -qLocal.z, -qLocal.w);
    }
    prevQuat = qLocal.clone();
    quatValues.push(qLocal.x, qLocal.y, qLocal.z, qLocal.w);
  }

  const targetName = prefix ? `${prefix}${boneNode.name}` : boneNode.name;
  return [
    new THREE.VectorKeyframeTrack(`${targetName}.position`, times, posValues),
    new THREE.QuaternionKeyframeTrack(`${targetName}.quaternion`, times, quatValues),
  ];
}

function _buildAk47SyncedAnimationBundle(rawAkScene, akAnimations = [], akAlignment = null, reloadGltf = null) {
  const outputClips = [...akAnimations];
  const existingCls = _classifyAk47Clips(outputClips);
  let reloadLeftHandSamples = [];

  const alignWrap = new THREE.Group();
  const akProbe = SkeletonUtils.clone(rawAkScene);
  if (akAlignment?.quat) alignWrap.quaternion.copy(akAlignment.quat);
  else alignWrap.rotation.set(akAlignment?.rotX || 0, akAlignment?.rotY || 0, akAlignment?.rotZ || 0);
  alignWrap.scale.setScalar(akAlignment?.normScale || 1.0);
  if (akAlignment?.offset) alignWrap.position.copy(akAlignment.offset);
  alignWrap.add(akProbe);
  alignWrap.updateMatrixWorld(true);
  akProbe.traverse((o) => {
    if (o.isSkinnedMesh && o.skeleton) {
      try { o.skeleton.update(); } catch {}
    }
  });

  const akRoot = _findNodeByRegex(akProbe, /^root_00$|^root(_\d+)?$/i);
  const akMag = _findNodeByRegex(akProbe, /^magazine_02$|^magazine/i);
  const akShutter = _findNodeByRegex(akProbe, /^shutter_01$|^shutter|bolt|charging/i);

  const captureRestInfo = (node) => {
    if (!node || !node.parent) return null;
    node.updateMatrixWorld(true);
    return {
      restWorldPos: node.getWorldPosition(new THREE.Vector3()),
      restWorldQuat: node.getWorldQuaternion(new THREE.Quaternion()),
      parentRestWorldMatInv: node.parent.matrixWorld.clone().invert(),
      parentRestWorldQuatInv: node.parent.getWorldQuaternion(new THREE.Quaternion()).invert(),
    };
  };

  const rootRest = captureRestInfo(akRoot);
  const magRest = captureRestInfo(akMag);
  const shutterRest = captureRestInfo(akShutter);
  const leftAnchor = akAlignment?.leftGripAnchor?.clone() || new THREE.Vector3(-0.008, -0.024, -0.39);
  const rootPivotWpn = rootRest?.restWorldPos?.clone() || new THREE.Vector3(0, -0.135, -0.054);

  // 1. Ensure subtle continuous Idle loop clip ('ak47_idle') targeting root_00
  if (!existingCls.idle && akRoot && rootRest) {
    const idleDur = 2.4;
    const nIdle = 9;
    const idleTimes = [];
    const idleDp = [];
    const idleDq = [];
    const tmpE = new THREE.Euler(0, 0, 0, 'YXZ');
    for (let i = 0; i < nIdle; i++) {
      const u = i / (nIdle - 1);
      idleTimes.push(u * idleDur);
      const w1 = Math.sin(u * Math.PI * 2);
      const w2 = Math.sin(u * Math.PI * 2 + 1.1);
      idleDp.push(new THREE.Vector3(0, w1 * 0.0014, 0));
      tmpE.set(w1 * 0.0045, w2 * 0.0028, w1 * 0.0022, 'YXZ');
      idleDq.push(new THREE.Quaternion().setFromEuler(tmpE));
    }
    const idleTracks = _bakeDeltaTracksForBone(akRoot, rootRest, idleTimes, idleDp, idleDq);
    if (idleTracks.length) {
      outputClips.push(new THREE.AnimationClip('ak47_idle', idleDur, idleTracks));
    }
  }

  // 2. Retarget reload & inspect/draw clips + synchronized left-hand trajectory from ak47_reload_animation_-_free_download.glb
  const reloadClipSrc = reloadGltf?.animations?.find((c) => /take|reload|ak/i.test(c?.name || '')) || reloadGltf?.animations?.[0] || null;
  let builtReloadFromGlb = false;

  if (reloadGltf?.scene && reloadClipSrc && akRoot && rootRest) {
    const animProbe = SkeletonUtils.clone(reloadGltf.scene);
    const animGrip = _findNodeByRegex(animProbe, /^bn_ak_grip_05$|bn_ak_grip|be_ak_root/i);
    const animMag = _findNodeByRegex(animProbe, /^bn_ak_magazin_055$|bn_ak_magazin/i);
    const animBolt = _findNodeByRegex(animProbe, /^bn_ak_receiver_09$|bn_ak_receiver|bolt|shutter/i);
    const animLeftHand = _findNodeByRegex(animProbe, /^bn_handroot_r5_correct_075$|^bn_handroot_r5_035$|bn_handroot_r2_036/i);
    const animForegrip = _findNodeByRegex(animProbe, /be_ak_forgrip|forgrip/i);

    if (animGrip) {
      const tmpAnimMixer = new THREE.AnimationMixer(animProbe);
      const action = tmpAnimMixer.clipAction(reloadClipSrc);
      action.setLoop(THREE.LoopOnce, 1);
      action.play();
      tmpAnimMixer.setTime(0.0);
      animProbe.updateMatrixWorld(true);

      const pGrip0 = animGrip.getWorldPosition(new THREE.Vector3());
      const pFwdRef0 = (animLeftHand || animForegrip)
        ? (animLeftHand || animForegrip).getWorldPosition(new THREE.Vector3())
        : pGrip0.clone().add(new THREE.Vector3(1, 0, 0));

      const fwdAnim = pFwdRef0.clone().sub(pGrip0);
      fwdAnim.y = 0;
      if (fwdAnim.lengthSq() < 1e-4) fwdAnim.set(1, 0, 0);
      else fwdAnim.normalize();
      const upAnim = new THREE.Vector3(0, 1, 0);
      const rightAnim = new THREE.Vector3().crossVectors(fwdAnim, upAnim).normalize();
      const mBasisAnim = new THREE.Matrix4().makeBasis(rightAnim, upAnim, fwdAnim.clone().negate());
      const qAnimToWpn = new THREE.Quaternion().setFromRotationMatrix(mBasisAnim).invert();
      const qAnimToWpnInv = qAnimToWpn.clone().invert();

      const refAnimDist = pGrip0.distanceTo(pFwdRef0);
      const refWpnDist = (akAlignment?.rightGripAnchor || new THREE.Vector3(0.014, -0.058, -0.042)).distanceTo(leftAnchor);
      const animToMeters = THREE.MathUtils.clamp(refWpnDist / Math.max(0.02, refAnimDist), 0.001, 5.0);

      const M_grip0 = animGrip.matrixWorld.clone();
      const qGrip0 = animGrip.getWorldQuaternion(new THREE.Quaternion());
      const qGrip0Inv = qGrip0.clone().invert();

      const pMag0 = animMag ? animMag.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();
      const qMag0 = animMag ? animMag.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
      const qRelMag0Inv = qGrip0Inv.clone().multiply(qMag0).invert();

      const pBolt0 = animBolt ? animBolt.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();
      const pLeft0 = animLeftHand ? animLeftHand.getWorldPosition(new THREE.Vector3()) : pFwdRef0.clone();

      const duration = Math.max(0.5, reloadClipSrc.duration || 4.0);
      const N = 37;
      const times = [];
      const dpRootArr = [];
      const dqRootArr = [];
      const dpMagArr = [];
      const dqMagArr = [];
      const dpBoltArr = [];
      const dqBoltArr = [];

      const tmpPos = new THREE.Vector3();
      const tmpQuat = new THREE.Quaternion();
      const tmpGripQuat = new THREE.Quaternion();
      const tmpGripQuatInv = new THREE.Quaternion();
      const tmpGripMatInv = new THREE.Matrix4();
      const qIdent = new THREE.Quaternion();

      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        const t = u * duration;
        // Blend cleanly to exact rest at u=0 and u=1 so crossfade to idle never pops
        const edgeFade = (u === 0 || u === 1) ? 0 : (u < 0.04 ? u / 0.04 : (u > 0.96 ? (1 - u) / 0.04 : 1));
        times.push(t);

        tmpAnimMixer.setTime(t);
        animProbe.updateMatrixWorld(true);

        tmpGripMatInv.copy(animGrip.matrixWorld).invert();
        animGrip.getWorldPosition(tmpPos);
        animGrip.getWorldQuaternion(tmpGripQuat);
        tmpGripQuatInv.copy(tmpGripQuat).invert();

        // Root weapon body tilt & controlled shift
        const dpRoot = tmpPos.clone().sub(pGrip0).applyQuaternion(qAnimToWpn).multiplyScalar(animToMeters * 0.45 * edgeFade);
        if (dpRoot.length() > 0.075) dpRoot.setLength(0.075);
        const dqRootRaw = tmpGripQuat.clone().multiply(qGrip0Inv);
        const dqRootWpn = qAnimToWpn.clone().multiply(dqRootRaw).multiply(qAnimToWpnInv).normalize();
        const dqRoot = qIdent.clone().slerpQuaternions(qIdent, dqRootWpn, edgeFade);
        dpRootArr.push(dpRoot);
        dqRootArr.push(dqRoot);

        // Magazine drop/re-insert relative to gun
        let magTravel = 0;
        if (animMag) {
          animMag.getWorldPosition(tmpPos);
          tmpPos.applyMatrix4(tmpGripMatInv).applyMatrix4(M_grip0);
          const dpMag = tmpPos.sub(pMag0).applyQuaternion(qAnimToWpn).multiplyScalar(animToMeters * edgeFade);
          magTravel = dpMag.length();
          animMag.getWorldQuaternion(tmpQuat);
          const qRelMag = tmpGripQuatInv.clone().multiply(tmpQuat).multiply(qRelMag0Inv);
          const qDeltaGrip0 = qGrip0.clone().multiply(qRelMag).multiply(qGrip0Inv);
          const dqMagWpn = qAnimToWpn.clone().multiply(qDeltaGrip0).multiply(qAnimToWpnInv).normalize();
          dpMagArr.push(dpMag);
          dqMagArr.push(qIdent.clone().slerpQuaternions(qIdent, dqMagWpn, edgeFade));
        } else {
          dpMagArr.push(new THREE.Vector3());
          dqMagArr.push(new THREE.Quaternion());
        }

        // Bolt / charging handle pull relative to gun
        let boltTravel = 0;
        if (animBolt) {
          animBolt.getWorldPosition(tmpPos);
          tmpPos.applyMatrix4(tmpGripMatInv).applyMatrix4(M_grip0);
          const dpBolt = tmpPos.sub(pBolt0).applyQuaternion(qAnimToWpn).multiplyScalar(animToMeters * edgeFade);
          boltTravel = dpBolt.length();
          dpBoltArr.push(dpBolt);
          dqBoltArr.push(new THREE.Quaternion());
        } else {
          dpBoltArr.push(new THREE.Vector3());
          dqBoltArr.push(new THREE.Quaternion());
        }

        // Left-hand synchronized weapon-space target (follows tilted AK body + mag/bolt trajectory)
        let dpLeft = new THREE.Vector3();
        if (animLeftHand) {
          animLeftHand.getWorldPosition(tmpPos);
          tmpPos.applyMatrix4(tmpGripMatInv).applyMatrix4(M_grip0);
          dpLeft = tmpPos.sub(pLeft0).applyQuaternion(qAnimToWpn).multiplyScalar(animToMeters * edgeFade);
          if (dpLeft.length() > 0.34) dpLeft.setLength(0.34);
        }
        const pWpnLeft = leftAnchor.clone().add(dpLeft).sub(rootPivotWpn).applyQuaternion(dqRoot).add(rootPivotWpn).add(dpRoot);
        const isBoltStage = u >= 0.72 || boltTravel > 0.012;
        const isMagStage = !isBoltStage && (magTravel > 0.025 || (u > 0.08 && u < 0.72));
        reloadLeftHandSamples.push({
          u,
          pos: pWpnLeft,
          isMagStage,
          isBoltStage,
          boltPulling: boltTravel > 0.015,
        });
      }

      const reloadTracks = [
        ..._bakeDeltaTracksForBone(akRoot, rootRest, times, dpRootArr, dqRootArr),
        ...(akMag && magRest ? _bakeDeltaTracksForBone(akMag, magRest, times, dpMagArr, dqMagArr) : []),
        ...(akShutter && shutterRest ? _bakeDeltaTracksForBone(akShutter, shutterRest, times, dpBoltArr, dqBoltArr) : []),
      ];
      if (!existingCls.reload && reloadTracks.length) {
        outputClips.push(new THREE.AnimationClip('ak47_reload', duration, reloadTracks));
        builtReloadFromGlb = true;
      }

      // Extract charging-handle / inspect sub-clip from the 2.65s..4.0s chamber-check portion of Take 001
      if (!existingCls.draw && !existingCls.inspect) {
        const startIdx = Math.floor(N * 0.66);
        const subLen = N - startIdx;
        if (subLen >= 4) {
          const drawDur = 0.72;
          const drawTimes = [];
          const drawDpRoot = [];
          const drawDqRoot = [];
          const drawDpBolt = [];
          const drawDqBolt = [];
          for (let j = 0; j < subLen; j++) {
            const idx = startIdx + j;
            const su = j / (subLen - 1);
            const fade = Math.sin(su * Math.PI);
            const edge = j === 0 || j === subLen - 1 ? 0 : Math.min(1, fade * 1.6);
            drawTimes.push(su * drawDur);
            drawDpRoot.push(dpRootArr[idx].clone().multiplyScalar(edge));
            drawDqRoot.push(new THREE.Quaternion().slerpQuaternions(qIdent, dqRootArr[idx], edge));
            drawDpBolt.push(dpBoltArr[idx].clone().multiplyScalar(edge));
            drawDqBolt.push(new THREE.Quaternion());
          }
          const drawTracks = [
            ..._bakeDeltaTracksForBone(akRoot, rootRest, drawTimes, drawDpRoot, drawDqRoot),
            ...(akShutter && shutterRest ? _bakeDeltaTracksForBone(akShutter, shutterRest, drawTimes, drawDpBolt, drawDqBolt) : []),
          ];
          if (drawTracks.length) {
            outputClips.push(new THREE.AnimationClip('ak47_draw', drawDur, drawTracks));
            outputClips.push(new THREE.AnimationClip('ak47_inspect', 1.45, _bakeDeltaTracksForBone(akRoot, rootRest, drawTimes.map((t) => t * (1.45 / drawDur)), drawDpRoot, drawDqRoot).concat(
              akShutter && shutterRest ? _bakeDeltaTracksForBone(akShutter, shutterRest, drawTimes.map((t) => t * (1.45 / drawDur)), drawDpBolt, drawDqBolt) : []
            )));
          }
        }
      }

      try {
        tmpAnimMixer.stopAllAction();
        tmpAnimMixer.uncacheRoot(animProbe);
      } catch {}
    }
  }

  // 3. Fallback synchronized keyframe reload/draw clips if external reload GLB failed to fetch
  if (!builtReloadFromGlb && !existingCls.reload && akRoot && rootRest) {
    const N = 25;
    const dur = 2.25;
    const times = [];
    const dpRoot = [];
    const dqRoot = [];
    const dpMag = [];
    const dqMag = [];
    const dpBolt = [];
    const dqBolt = [];
    const tmpE = new THREE.Euler(0, 0, 0, 'YXZ');
    reloadLeftHandSamples = [];

    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      times.push(u * dur);
      const wave = Math.sin(u * Math.PI);
      const tilt = u < 0.72 ? Math.sin((u / 0.72) * Math.PI) : -Math.sin(((u - 0.72) / 0.28) * Math.PI) * 0.65;
      dpRoot.push(new THREE.Vector3(0, -wave * 0.025, 0));
      tmpE.set(wave * 0.14, -tilt * 0.12, tilt * 0.24, 'YXZ');
      dqRoot.push(new THREE.Quaternion().setFromEuler(tmpE));

      let magDrop = 0;
      if (u < 0.34) magDrop = (u / 0.34) * 0.22;
      else if (u < 0.44) magDrop = 0.22;
      else if (u < 0.70) magDrop = (1 - (u - 0.44) / 0.26) * 0.22;
      dpMag.push(new THREE.Vector3(0, -magDrop, magDrop * 0.08));
      dqMag.push(new THREE.Quaternion());

      const rack = u >= 0.76 && u <= 0.94 ? Math.sin(((u - 0.76) / 0.18) * Math.PI) : 0;
      dpBolt.push(new THREE.Vector3(0, 0, rack * 0.068));
      dqBolt.push(new THREE.Quaternion());

      const isBoltStage = u >= 0.72;
      const pLeft = isBoltStage
        ? leftAnchor.clone().lerp(new THREE.Vector3(0.042, 0.024, -0.175 + rack * 0.064), Math.sin(((u - 0.72) / 0.28) * Math.PI))
        : leftAnchor.clone().lerp(new THREE.Vector3(0.015, -0.20, -0.22), Math.sin((u / 0.72) * Math.PI));
      reloadLeftHandSamples.push({ u, pos: pLeft, isMagStage: !isBoltStage, isBoltStage, boltPulling: rack > 0.2 });
    }
    const fbTracks = [
      ..._bakeDeltaTracksForBone(akRoot, rootRest, times, dpRoot, dqRoot),
      ...(akMag && magRest ? _bakeDeltaTracksForBone(akMag, magRest, times, dpMag, dqMag) : []),
      ...(akShutter && shutterRest ? _bakeDeltaTracksForBone(akShutter, shutterRest, times, dpBolt, dqBolt) : []),
    ];
    outputClips.push(new THREE.AnimationClip('ak47_reload', dur, fbTracks));
  }

  return { clips: outputClips, reloadLeftHandSamples };
}

function _computeAk47Alignment(rawScene, animations = []) {
  const probeWrap = new THREE.Group();
  const probe = SkeletonUtils.clone(rawScene);
  probeWrap.add(probe);

  let tmpMixer = null;
  if (animations.length > 0) {
    const clips = _classifyAk47Clips(animations);
    const evalClip = clips.idle || animations[0];
    if (evalClip) {
      tmpMixer = new THREE.AnimationMixer(probe);
      tmpMixer.clipAction(evalClip).play();
      tmpMixer.update(0.0);
    }
  }

  const _akAxisX = new THREE.Vector3(1, 0, 0);
  const _akAxisY = new THREE.Vector3(0, 1, 0);
  const _akAxisZ = new THREE.Vector3(0, 0, 1);
  const _qAlign = new THREE.Quaternion();
  const _qStep = new THREE.Quaternion();

  let sample = _collectAk47SampledPoints(probeWrap);

  if (!sample.box.isEmpty()) {
    const rawSize = sample.box.getSize(new THREE.Vector3());
    if (rawSize.y > rawSize.z * 1.25 && rawSize.y >= rawSize.x) {
      _qAlign.premultiply(_qStep.setFromAxisAngle(_akAxisX, -Math.PI * 0.5));
      probeWrap.quaternion.copy(_qAlign);
      sample = _collectAk47SampledPoints(probeWrap);
    } else if (rawSize.x > rawSize.z * 1.25) {
      _qAlign.premultiply(_qStep.setFromAxisAngle(_akAxisY, Math.PI * 0.5));
      probeWrap.quaternion.copy(_qAlign);
      sample = _collectAk47SampledPoints(probeWrap);
    }

    // Orient barrel tip toward -Z and buttstock toward +Z using world-Y rotation (immune to XYZ gimbal lock)
    const { box, pts, namedMuzzleZ, namedStockZ } = sample;
    const lenZ = Math.max(0.001, box.max.z - box.min.z);
    const midZ = (box.min.z + box.max.z) * 0.5;
    let flipForward = false;

    if (namedMuzzleZ.length > 0 && namedStockZ.length > 0) {
      const avgMuz = namedMuzzleZ.reduce((a, b) => a + b, 0) / namedMuzzleZ.length;
      const avgStk = namedStockZ.reduce((a, b) => a + b, 0) / namedStockZ.length;
      if (avgMuz > avgStk) flipForward = true;
    } else {
      // Multi-signal detection for unnamed or differently rigged AK GLBs:
      // 1) Front 24% (barrel tip + front sight) vs Rear 24% (thick sloped buttstock) cross-section & mass
      // 2) Skeletal magazine/trigger Z position relative to midpoint (mag & trigger always sit toward rear half; long barrel extends ahead)
      const cutFront = box.min.z + lenZ * 0.24;
      const cutBack = box.max.z - lenZ * 0.24;
      let minZMinX = Infinity, minZMaxX = -Infinity, minZMinY = Infinity, minZMaxY = -Infinity, minZCount = 0;
      let maxZMinX = Infinity, maxZMaxX = -Infinity, maxZMinY = Infinity, maxZMaxY = -Infinity, maxZCount = 0;
      for (let i = 0; i < pts.length; i += 3) {
        const px = pts[i];
        const py = pts[i + 1];
        const pz = pts[i + 2];
        if (pz <= cutFront) {
          if (px < minZMinX) minZMinX = px;
          if (px > minZMaxX) minZMaxX = px;
          if (py < minZMinY) minZMinY = py;
          if (py > minZMaxY) minZMaxY = py;
          minZCount++;
        }
        if (pz >= cutBack) {
          if (px < maxZMinX) maxZMinX = px;
          if (px > maxZMaxX) maxZMaxX = px;
          if (py < maxZMinY) maxZMinY = py;
          if (py > maxZMaxY) maxZMaxY = py;
          maxZCount++;
        }
      }
      const areaMinZ = (minZMaxY > minZMinY && minZMaxX > minZMinX)
        ? (minZMaxY - minZMinY) * Math.max(0.01, minZMaxX - minZMinX)
        : 0;
      const areaMaxZ = (maxZMaxY > maxZMinY && maxZMaxX > maxZMinX)
        ? (maxZMaxY - maxZMinY) * Math.max(0.01, maxZMaxX - maxZMinX)
        : 0;

      const magBone = _findNodeByRegex(probeWrap, /^magazine_02$|magazine|trigger_03|trigger|grip/i);
      let magBias = 0;
      if (magBone) {
        probeWrap.updateMatrixWorld(true);
        const mz = magBone.getWorldPosition(new THREE.Vector3()).z;
        if (Number.isFinite(mz)) {
          // If gun faces -Z, barrel extends further toward minZ than stock toward maxZ, so mag sits closer to maxZ (mz > midZ - lenZ*0.08).
          // If reversed (+Z forward), mag sits closer to minZ (mz < midZ - lenZ*0.02).
          magBias = (midZ - mz) / lenZ; // positive if mag/trigger is toward minZ -> barrel pointing +Z -> flip!
        }
      }

      if (magBias > 0.05) {
        flipForward = true;
      } else if (magBias < -0.05) {
        flipForward = false;
      } else if (areaMinZ > 0 && areaMaxZ > 0) {
        const minScore = areaMinZ * (0.6 + minZCount / Math.max(1, pts.length / 3));
        const maxScore = areaMaxZ * (0.6 + maxZCount / Math.max(1, pts.length / 3));
        if (minScore > maxScore * 1.12) {
          flipForward = true;
        }
      }
    }

    if (flipForward) {
      _qAlign.premultiply(_qStep.setFromAxisAngle(_akAxisY, Math.PI));
      probeWrap.quaternion.copy(_qAlign);
      sample = _collectAk47SampledPoints(probeWrap);
    }
  }

  let normScale = 1.0;
  const offset = new THREE.Vector3(0, -0.135, -0.054);
  let muzzlePos = new THREE.Vector3(0, 0.018, -0.705);
  let rightGripAnchor = new THREE.Vector3(0.014, -0.058, -0.042);
  let leftGripAnchor = new THREE.Vector3(-0.008, -0.024, -0.39);

  if (!sample.box.isEmpty()) {
    const size = sample.box.getSize(new THREE.Vector3());
    const targetLen = AK47_GLB_CONFIG.targetLength || 0.94;
    const spanZ = Math.max(size.z, 0.001);
    normScale = targetLen / spanZ;

    probeWrap.scale.setScalar(normScale);
    sample = _collectAk47SampledPoints(probeWrap);

    // Guard against upside-down export: magazine/trigger must point DOWN (-Y), sights/shutter UP (+Y)
    const preMidZ = (sample.box.min.z + sample.box.max.z) * 0.5;
    const preLenZ = Math.max(0.1, sample.box.max.z - sample.box.min.z);
    let muzRefSum = 0, muzRefCnt = 0;
    let bodyMinY = Infinity, bodyMaxY = -Infinity;
    for (let i = 0; i < sample.pts.length; i += 3) {
      const py = sample.pts[i + 1];
      const pz = sample.pts[i + 2];
      if (pz <= sample.box.min.z + preLenZ * 0.14) {
        muzRefSum += py;
        muzRefCnt++;
      }
      if (pz >= preMidZ - preLenZ * 0.22 && pz <= preMidZ + preLenZ * 0.24) {
        if (py < bodyMinY) bodyMinY = py;
        if (py > bodyMaxY) bodyMaxY = py;
      }
    }
    let isUpsideDown = false;
    if (muzRefCnt > 0 && bodyMaxY > bodyMinY) {
      const barrelRefY = muzRefSum / muzRefCnt;
      const upSpan = bodyMaxY - barrelRefY;
      const downSpan = barrelRefY - bodyMinY;
      if (upSpan > downSpan * 1.15) {
        isUpsideDown = true;
      }
    }
    const shutterNode = _findNodeByRegex(probeWrap, /^shutter_01$|shutter|sight/i);
    const magNode = _findNodeByRegex(probeWrap, /^magazine_02$|magazine|trigger_03/i);
    if (!isUpsideDown && shutterNode && magNode) {
      probeWrap.updateMatrixWorld(true);
      const sy = shutterNode.getWorldPosition(new THREE.Vector3()).y;
      const my = magNode.getWorldPosition(new THREE.Vector3()).y;
      if (Number.isFinite(sy) && Number.isFinite(my) && sy < my - 0.005) {
        isUpsideDown = true;
      }
    }
    if (isUpsideDown) {
      _qAlign.premultiply(_qStep.setFromAxisAngle(_akAxisZ, Math.PI));
      probeWrap.quaternion.copy(_qAlign);
      sample = _collectAk47SampledPoints(probeWrap);
    }

    const sBox = sample.box;

    // Use median X so asymmetric right-side charging handle does not skew receiver centerline
    const xs = [];
    for (let i = 0; i < sample.pts.length; i += 3) xs.push(sample.pts[i]);
    xs.sort((a, b) => a - b);
    const medX = xs.length > 0 ? xs[Math.floor(xs.length * 0.5)] : sBox.getCenter(new THREE.Vector3()).x;

    // Align receiver/sight top to Y = +0.072 (barrel ~+0.018) and buttstock rear to Z = +0.245
    offset.set(-medX, 0.072 - sBox.max.y, 0.245 - sBox.max.z);
    probeWrap.position.copy(offset);
    sample = _collectAk47SampledPoints(probeWrap);

    const fBox = sample.box;
    const fPts = sample.pts;
    const fLenZ = Math.max(0.1, fBox.max.z - fBox.min.z);

    let muzMinY = Infinity, muzMaxY = -Infinity;
    let gripSumY = 0, gripSumZ = 0, gripCnt = 0;
    let hgMinY = Infinity, hgCnt = 0;

    for (let i = 0; i < fPts.length; i += 3) {
      const py = fPts[i + 1];
      const pz = fPts[i + 2];
      if (pz <= fBox.min.z + fLenZ * 0.06) {
        if (py < muzMinY) muzMinY = py;
        if (py > muzMaxY) muzMaxY = py;
      }
      // Pistol grip sits around Z in [-0.085, +0.005], Y in [-0.135, -0.015]
      if (pz >= -0.085 && pz <= 0.005 && py <= -0.025 && py >= -0.135) {
        gripSumY += py;
        gripSumZ += pz;
        gripCnt++;
      }
      // Lower wooden handguard sits around Z in [-0.46, -0.31]
      if (pz >= -0.46 && pz <= -0.31 && py >= -0.065) {
        if (py < hgMinY) hgMinY = py;
        hgCnt++;
      }
    }

    const muzY = (muzMaxY > muzMinY) ? THREE.MathUtils.clamp((muzMinY + muzMaxY) * 0.5, -0.01, 0.045) : 0.018;
    muzzlePos.set(0, muzY, fBox.min.z - 0.01);

    const estGripY = gripCnt > 0 ? THREE.MathUtils.clamp(gripSumY / gripCnt, -0.076, -0.046) : -0.058;
    const estGripZ = gripCnt > 0 ? THREE.MathUtils.clamp(gripSumZ / gripCnt, -0.068, -0.028) : -0.042;
    rightGripAnchor.set(0.014, estGripY, estGripZ);

    const estHgY = (hgCnt > 0 && Number.isFinite(hgMinY))
      ? THREE.MathUtils.clamp(hgMinY + 0.008, -0.045, -0.016)
      : -0.024;
    leftGripAnchor.set(-0.008, estHgY, -0.39);
  }

  if (tmpMixer) {
    try {
      tmpMixer.stopAllAction();
      tmpMixer.uncacheRoot(probe);
    } catch {}
  }

  const alignedEuler = new THREE.Euler().setFromQuaternion(_qAlign, 'XYZ');
  return {
    rotX: alignedEuler.x,
    rotY: alignedEuler.y,
    rotZ: alignedEuler.z,
    quat: _qAlign.clone(),
    normScale,
    offset,
    muzzlePos,
    rightGripAnchor,
    leftGripAnchor,
  };
}

function _prepareSharedAk47Textures(rawScene) {
  rawScene.traverse((node) => {
    if (!node.isMesh && !node.isSkinnedMesh) return;
    node.castShadow = true;
    node.receiveShadow = false;
    node.frustumCulled = false;
    node.userData = node.userData || {};
    node.userData.sharedGeo = true;

    const mats = Array.isArray(node.material) ? node.material : [node.material];
    for (const mat of mats) {
      if (!mat) continue;
      mat.userData = mat.userData || {};
      mat.userData.sharedMat = true;

      const colorMaps = [mat.map, mat.emissiveMap];
      for (const tex of colorMaps) {
        if (tex && tex.isTexture) {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = Math.min(4, tex.anisotropy || 4);
          tex.userData = tex.userData || {};
          tex.userData.sharedTex = true;
          tex.needsUpdate = true;
        }
      }
      const dataMaps = [mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.aoMap, mat.bumpMap];
      for (const tex of dataMaps) {
        if (tex && tex.isTexture) {
          tex.anisotropy = Math.min(4, tex.anisotropy || 4);
          tex.userData = tex.userData || {};
          tex.userData.sharedTex = true;
        }
      }
      if (mat.side === THREE.FrontSide) mat.side = THREE.DoubleSide;
      mat.needsUpdate = true;
    }
  });
}

function instantiateAk47Glb(gltfData, viewMode = 'firstPerson', skinMat = null, hasCustomSkin = false) {
  const preset = AK47_GLB_CONFIG[viewMode] || AK47_GLB_CONFIG.firstPerson;
  const instance = new THREE.Group();
  instance.name = 'ak47_glb_model';

  const alignWrap = new THREE.Group();
  alignWrap.name = 'ak47_glb_align';
  const align = gltfData.alignment;
  if (align?.quat) alignWrap.quaternion.copy(align.quat);
  else alignWrap.rotation.set(align?.rotX || 0, align?.rotY || 0, align?.rotZ || 0);
  alignWrap.scale.setScalar(align?.normScale || 1.0);
  if (align?.offset) alignWrap.position.copy(align.offset);

  const clonedAk = SkeletonUtils.clone(gltfData.scene);
  clonedAk.position.set(0, 0, 0);
  clonedAk.rotation.set(0, 0, 0);
  clonedAk.scale.setScalar(1);

  const trackedAnimatedMats = [];
  const rgbAnim = hasCustomSkin && skinMat && ANIMATED_RGB_MATERIALS.has(skinMat);
  const pulseAnim = hasCustomSkin && skinMat && ANIMATED_PULSE_MATERIALS.has(skinMat);
  const pearlAnim = hasCustomSkin && skinMat && ANIMATED_PEARL_MATERIALS.has(skinMat);

  clonedAk.traverse((node) => {
    node.frustumCulled = false;
    if (!node.isMesh && !node.isSkinnedMesh) return;
    node.castShadow = true;
    node.receiveShadow = false;
    node.userData = node.userData || {};
    node.userData.sharedGeo = true;
    node.userData.isAk47GlbMesh = true;

    const cloneMat = (orig) => {
      if (!orig) return orig;
      const mat = orig.clone();
      mat.userData = { ...(orig.userData || {}), sharedMat: false };
      if (mat.side === THREE.FrontSide) mat.side = THREE.DoubleSide;

      if (hasCustomSkin && skinMat) {
        const nm = String(node.name || '').toLowerCase();
        const isTinyDetail = /(sight|screw|pin|bolt|trigger|sight_post|front_sight)/.test(nm);
        if (!isTinyDetail) {
          if (skinMat.map) {
            skinMat.map.userData = skinMat.map.userData || {};
            skinMat.map.userData.sharedTex = true;
            mat.map = skinMat.map;
          }
          if (skinMat.color) {
            mat.color.copy(skinMat.color);
          }
          if (skinMat.emissive && mat.emissive) {
            mat.emissive.copy(skinMat.emissive);
            mat.emissiveIntensity = skinMat.emissiveIntensity ?? 0;
            if (typeof skinMat.userData?.baseEmissiveIntensity === 'number') {
              mat.userData.baseEmissiveIntensity = skinMat.userData.baseEmissiveIntensity;
            }
          }
          if (typeof skinMat.roughness === 'number' && typeof mat.roughness === 'number') {
            mat.roughness = THREE.MathUtils.lerp(mat.roughness, skinMat.roughness, 0.65);
          }
          if (typeof skinMat.metalness === 'number' && typeof mat.metalness === 'number') {
            mat.metalness = THREE.MathUtils.lerp(mat.metalness, skinMat.metalness, 0.65);
          }
          if (rgbAnim) {
            ANIMATED_RGB_MATERIALS.add(mat);
            trackedAnimatedMats.push({ set: ANIMATED_RGB_MATERIALS, mat });
          }
          if (pulseAnim) {
            ANIMATED_PULSE_MATERIALS.add(mat);
            trackedAnimatedMats.push({ set: ANIMATED_PULSE_MATERIALS, mat });
          }
          if (pearlAnim) {
            ANIMATED_PEARL_MATERIALS.add(mat);
            trackedAnimatedMats.push({ set: ANIMATED_PEARL_MATERIALS, mat });
          }
        }
      }
      mat.needsUpdate = true;
      return mat;
    };

    if (Array.isArray(node.material)) {
      node.material = node.material.map(cloneMat);
    } else if (node.material) {
      node.material = cloneMat(node.material);
    }
  });

  alignWrap.add(clonedAk);
  instance.add(alignWrap);

  const s = typeof preset.scale === 'number' && preset.scale > 0 ? preset.scale : 1.0;
  instance.scale.setScalar(s);
  if (preset.position) {
    instance.position.set(preset.position.x || 0, preset.position.y || 0, preset.position.z || 0);
  }
  if (preset.rotation) {
    instance.rotation.set(preset.rotation.x || 0, preset.rotation.y || 0, preset.rotation.z || 0);
  }

  // Isolated per-instance AnimationMixer driving ak_47.glb internal clips
  const animList = gltfData.animations || [];
  let mixer = null;
  const actions = {};
  let finishedHandler = null;

  // Capture clean rest transforms of all bones inside clonedAk so finished shoot clips always settle cleanly
  const akRestTransforms = [];
  clonedAk.traverse((n) => {
    if (n !== clonedAk && (n.isBone || /(root_00|shutter|magazine|trigger|fuse)/.test(String(n.name || '').toLowerCase()))) {
      akRestTransforms.push({ node: n, pos: n.position.clone(), quat: n.quaternion.clone(), scl: n.scale.clone() });
    }
  });
  const restoreAkRest = () => {
    for (const r of akRestTransforms) {
      r.node.position.copy(r.pos);
      r.node.quaternion.copy(r.quat);
      r.node.scale.copy(r.scl);
    }
  };

  const _tmpHandOut = new THREE.Vector3();
  const sampleReloadLeftHand = (progress = 0) => {
    const samples = gltfData?.reloadLeftHandSamples;
    if (!samples || samples.length === 0) return null;
    const p = THREE.MathUtils.clamp(progress || 0, 0, 1);
    const maxIdx = samples.length - 1;
    const f = p * maxIdx;
    const i0 = Math.floor(f);
    const i1 = Math.min(maxIdx, i0 + 1);
    const alpha = f - i0;
    const s0 = samples[i0];
    const s1 = samples[i1];
    _tmpHandOut.lerpVectors(s0.pos, s1.pos, alpha);
    return {
      pos: _tmpHandOut,
      isMagStage: alpha < 0.5 ? s0.isMagStage : s1.isMagStage,
      isBoltStage: alpha < 0.5 ? s0.isBoltStage : s1.isBoltStage,
      boltPulling: s0.boltPulling || s1.boltPulling,
    };
  };

  if (animList.length > 0) {
    mixer = new THREE.AnimationMixer(clonedAk);
    const clips = _classifyAk47Clips(animList);

    if (clips.idle) {
      const act = mixer.clipAction(clips.idle);
      act.setLoop(THREE.LoopRepeat, Infinity);
      act.play();
      actions.idle = act;
    }
    if (clips.draw) {
      const act = mixer.clipAction(clips.draw);
      act.setLoop(THREE.LoopOnce, 1);
      act.clampWhenFinished = false;
      actions.draw = act;
    }
    if (clips.inspect) {
      const act = mixer.clipAction(clips.inspect);
      act.setLoop(THREE.LoopOnce, 1);
      act.clampWhenFinished = false;
      actions.inspect = act;
    }
    if (clips.shoot) {
      const act = mixer.clipAction(clips.shoot);
      act.setLoop(THREE.LoopOnce, 1);
      act.clampWhenFinished = false;
      actions.shoot = act;
    }
    if (clips.reload) {
      const act = mixer.clipAction(clips.reload);
      act.setLoop(THREE.LoopOnce, 1);
      act.clampWhenFinished = false;
      actions.reload = act;
    }

    finishedHandler = (ev) => {
      if (actions.idle && ev?.action !== actions.idle) {
        try {
          actions.idle.reset().setEffectiveWeight(1).fadeIn(0.10).play();
        } catch {}
      } else if (!actions.idle) {
        restoreAkRest();
      }
    };
    mixer.addEventListener('finished', finishedHandler);
    mixer.update(0.0);
  }

  const triggerClip = (name, targetDuration = null) => {
    const act = actions[name] || (name === 'inspect' ? actions.draw : null);
    if (!mixer || !act) return;
    try {
      for (const [k, other] of Object.entries(actions)) {
        if (other && other !== act && k !== 'idle') {
          other.stop();
        }
      }
      act.reset();
      act.enabled = true;
      act.setEffectiveWeight(1);
      if (targetDuration && act.getClip()?.duration > 0.15) {
        act.setEffectiveTimeScale(act.getClip().duration / targetDuration);
      } else {
        act.setEffectiveTimeScale(1);
      }
      act.play();
    } catch {}
  };

  return {
    instance,
    clonedAk,
    mixer,
    actions,
    triggerShoot: () => triggerClip('shoot'),
    triggerReload: (dur = null) => triggerClip('reload', dur),
    triggerDraw: () => triggerClip('draw'),
    triggerInspect: () => triggerClip('inspect'),
    getReloadLeftHandTarget: (progress) => sampleReloadLeftHand(progress),
    updateAnimation: (dt) => {
      if (!mixer) return;
      const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.05);
      try {
        mixer.update(safeDt);
      } catch {}
    },
    dispose: () => {
      for (const entry of trackedAnimatedMats) {
        try { entry.set.delete(entry.mat); } catch {}
      }
      trackedAnimatedMats.length = 0;
      if (mixer) {
        try {
          if (finishedHandler) mixer.removeEventListener('finished', finishedHandler);
          mixer.stopAllAction();
          mixer.uncacheRoot(clonedAk);
        } catch {}
      }
      mixer = null;
    },
  };
}

export async function preloadAk47Glb() {
  if (_ak47GlbCache?.scene) return _ak47GlbCache;
  if (_ak47GlbLoadPromise) return _ak47GlbLoadPromise;
  if (!AK47_GLB_CONFIG.enabled || !AK47_GLB_CONFIG.url) return null;

  _ak47GlbError = null;
  _ak47GlbLoadPromise = (async () => {
    try {
      const reloadPromise = AK47_GLB_CONFIG.reloadAnimUrl
        ? loadGlbCached(AK47_GLB_CONFIG.reloadAnimUrl).catch((animErr) => {
            console.warn('[AK47 Anim GLB] Falha opcional ao carregar animações extras:', animErr?.message || animErr);
            return null;
          })
        : Promise.resolve(null);

      const [gltf, reloadGltf] = await Promise.all([
        loadGlbCached(AK47_GLB_CONFIG.url),
        reloadPromise,
      ]);

      const rawScene = gltf?.scene || gltf?.scenes?.[0];
      if (!rawScene) {
        throw new Error('Cena ak_47.glb vazia.');
      }
      const baseAnimations = Array.isArray(gltf?.animations) ? gltf.animations : [];
      _prepareSharedAk47Textures(rawScene);
      const alignment = _computeAk47Alignment(rawScene, baseAnimations);
      const bundle = _buildAk47SyncedAnimationBundle(rawScene, baseAnimations, alignment, reloadGltf);

      _ak47GlbCache = {
        scene: rawScene,
        animations: bundle.clips,
        reloadLeftHandSamples: bundle.reloadLeftHandSamples,
        alignment,
      };
      if (!_ak47SummaryLogged) {
        _ak47SummaryLogged = true;
        console.info('[AK47 GLB] Carregado com sucesso:', {
          url: AK47_GLB_CONFIG.url,
          clipsBase: baseAnimations.map((a) => a.name),
          bonesBase: _collectGlbNodeNames(rawScene, 24),
          reloadAnimUrl: AK47_GLB_CONFIG.reloadAnimUrl,
          clipsAnimGlb: Array.isArray(reloadGltf?.animations) ? reloadGltf.animations.map((a) => a.name) : [],
          bonesAnimGlb: reloadGltf?.scene ? _collectGlbNodeNames(reloadGltf.scene, 32) : [],
          clipsMapeados: bundle.clips.map((a) => `${a.name} (${a.duration.toFixed(2)}s)`),
          alignment: {
            rotY: Number((alignment.rotY || 0).toFixed(2)),
            normScale: Number((alignment.normScale || 1).toFixed(4)),
            muzzleZ: Number((alignment.muzzlePos?.z ?? -0.7).toFixed(3)),
          },
        });
      }

      const cbs = Array.from(_ak47ReadyCallbacks);
      _ak47ReadyCallbacks.clear();
      for (const cb of cbs) {
        try { cb(_ak47GlbCache); } catch (e) { console.warn('[AK47 GLB] listener error:', e); }
      }
      return _ak47GlbCache;
    } catch (err) {
      _ak47GlbError = err || new Error('Erro ao carregar ak_47.glb');
      _ak47GlbLoadPromise = null;
      console.error('[AK47 GLB] Falha ao carregar modelo .glb:', {
        url: AK47_GLB_CONFIG.url,
        message: err?.message || String(err),
      });
      return null;
    }
  })();

  return _ak47GlbLoadPromise;
}

// Pré-carrega imediatamente para Lobby, Loja, Partida e Bots
try {
  preloadAk47Glb();
} catch (err) {
  console.warn('[AK47 GLB] Erro no pré-carregamento inicial:', err);
}

/**
 * ============================================================================
 * CATÁLOGO DE ARMAS E SKINS (ESCULTURA 3D CHANFRADA + VISÍVEL DOS DOIS LADOS)
 * ============================================================================
 */
export const WEAPONS_CATALOG = {
  ak47: {
    id: 'ak47',
    name: 'AK-47',
    slot: 'primary',
    category: 'rifle',
    price: 2700,
    damage: 35,
    headshotMultiplier: 3.6,
    fireRate: 0.102,
    magSize: 30,
    reloadTime: 2.25,
    recoilKick: { pitch: 0.048, yaw: 0.016, zKick: 0.052 },
    spreadHip: 0.019,
    spreadAds: 0.0055,
    hasScope: true,
    adsFov: 38,
    length: 0.90,
  },
  m4a1: {
    id: 'm4a1',
    name: 'M4A1-S Tático',
    slot: 'primary',
    category: 'rifle',
    price: 3100,
    damage: 31,
    headshotMultiplier: 2.85,
    fireRate: 0.092,
    magSize: 30,
    reloadTime: 2.15,
    recoilKick: { pitch: 0.036, yaw: 0.012, zKick: 0.042 },
    spreadHip: 0.015,
    spreadAds: 0.004,
    hasScope: true,
    adsFov: 38,
    length: 0.86,
  },
  m16: {
    id: 'm16',
    name: 'M16A2',
    slot: 'primary',
    category: 'rifle',
    price: 3000,
    damage: 32,
    headshotMultiplier: 2.95,
    fireRate: 0.095,
    magSize: 30,
    reloadTime: 2.15,
    recoilKick: { pitch: 0.038, yaw: 0.012, zKick: 0.044 },
    spreadHip: 0.016,
    spreadAds: 0.0042,
    hasScope: true,
    adsFov: 36,
    length: 0.92,
  },
  awm: {
    id: 'awm',
    name: 'AWM Sniper',
    slot: 'primary',
    category: 'sniper',
    price: 4750,
    damage: 112,
    headshotMultiplier: 3.8,
    fireRate: 1.42,
    magSize: 5,
    reloadTime: 2.65,
    recoilKick: { pitch: 0.135, yaw: 0.022, zKick: 0.13 },
    spreadHip: 0.068,
    spreadAds: 0.0006,
    hasScope: true,
    adsFov: 14,
    length: 1.21,
  },
  mp7: {
    id: 'mp7',
    name: 'MP7A1',
    slot: 'primary',
    category: 'smg',
    price: 1500,
    damage: 23,
    headshotMultiplier: 2.35,
    fireRate: 0.082,
    magSize: 30,
    reloadTime: 1.95,
    recoilKick: { pitch: 0.024, yaw: 0.010, zKick: 0.028 },
    spreadHip: 0.018,
    spreadAds: 0.007,
    hasScope: true,
    adsFov: 44,
    length: 0.64,
  },
  p90: {
    id: 'p90',
    name: 'FN P90',
    slot: 'primary',
    category: 'smg',
    price: 2100,
    damage: 21,
    headshotMultiplier: 2.3,
    fireRate: 0.072,
    magSize: 50,
    reloadTime: 2.25,
    recoilKick: { pitch: 0.022, yaw: 0.011, zKick: 0.026 },
    spreadHip: 0.019,
    spreadAds: 0.008,
    hasScope: true,
    adsFov: 44,
    length: 0.64,
  },
  sm1014: {
    id: 'sm1014',
    name: 'SM1014',
    slot: 'primary',
    category: 'shotgun',
    price: 1400,
    damage: 15,
    headshotMultiplier: 1.75,
    fireRate: 0.56,
    magSize: 7,
    reloadTime: 2.2,
    recoilKick: { pitch: 0.075, yaw: 0.020, zKick: 0.072 },
    spreadHip: 0.072,
    spreadAds: 0.048,
    hasScope: false,
    length: 1.02,
  },
  deagle: {
    id: 'deagle',
    name: 'Desert Eagle',
    slot: 'secondary',
    category: 'pistol',
    price: 700,
    damage: 49,
    headshotMultiplier: 3.3,
    fireRate: 0.38,
    magSize: 7,
    reloadTime: 1.95,
    recoilKick: { pitch: 0.082, yaw: 0.020, zKick: 0.072 },
    spreadHip: 0.022,
    spreadAds: 0.006,
    hasScope: false,
    length: 0.34,
  },
  usp: {
    id: 'usp',
    name: 'USP-S Tático',
    slot: 'secondary',
    category: 'pistol',
    price: 200,
    damage: 28,
    headshotMultiplier: 3.35,
    fireRate: 0.18,
    magSize: 12,
    reloadTime: 1.65,
    recoilKick: { pitch: 0.028, yaw: 0.009, zKick: 0.028 },
    spreadHip: 0.013,
    spreadAds: 0.0045,
    hasScope: false,
    length: 0.45,
  },
  g22: {
    id: 'g22',
    name: 'G22 Tática',
    slot: 'secondary',
    category: 'pistol',
    price: 200,
    damage: 24,
    headshotMultiplier: 3.1,
    fireRate: 0.16,
    magSize: 20,
    reloadTime: 1.65,
    recoilKick: { pitch: 0.030, yaw: 0.009, zKick: 0.028 },
    spreadHip: 0.015,
    spreadAds: 0.006,
    hasScope: false,
    length: 0.26,
  },
};

export const DETAILED_WEAPON_IDS = new Set([
  'ak47',
  'akr',
  'm4a1',
  'm16',
  'awm',
  'deagle',
  'usp',
  'g22',
  'mp7',
  'p90',
  'sm1014',
]);

export function resolveDetailedWeaponSpec(weaponId = 'ak47') {
  const key = weaponId === 'akr' ? 'ak47' : weaponId;
  return WEAPONS_CATALOG[key] || WEAPONS_CATALOG.ak47;
}

export const WEAPON_SKINS_CATALOG = {
  default: {
    id: 'default',
    numericId: 0,
    name: 'Padrão de Fábrica',
    primaryColor: '#252930',
    secondaryColor: '#4b5563',
    accentColor: '#9ca3af',
    woodOrGripColor: '#6b3e26',
    pattern: 'clean',
    roughness: 0.36,
    metalness: 0.80,
  },
  redline: {
    id: 'redline',
    numericId: 5,
    name: 'Linha Vermelha',
    primaryColor: '#16181d',
    secondaryColor: '#dc2626',
    accentColor: '#ef4444',
    woodOrGripColor: '#1f242d',
    pattern: 'stripes',
    roughness: 0.30,
    metalness: 0.84,
  },
  dragon_gold: {
    id: 'dragon_gold',
    numericId: 8,
    name: 'Ouro Imperial',
    primaryColor: '#1b1612',
    secondaryColor: '#eab308',
    accentColor: '#fde047',
    woodOrGripColor: '#451a03',
    pattern: 'scales',
    roughness: 0.24,
    metalness: 0.90,
  },
  arctic_frost: {
    id: 'arctic_frost',
    numericId: 12,
    name: 'Geada Ártica',
    primaryColor: '#e2e8f0',
    secondaryColor: '#0284c7',
    accentColor: '#38bdf8',
    woodOrGripColor: '#1e293b',
    pattern: 'camo',
    roughness: 0.28,
    metalness: 0.72,
  },
  phantom_carbon: {
    id: 'phantom_carbon',
    numericId: 16,
    name: 'Carbono Fantasma',
    primaryColor: '#111317',
    secondaryColor: '#7c3aed',
    accentColor: '#c084fc',
    woodOrGripColor: '#18181b',
    pattern: 'carbon',
    roughness: 0.26,
    metalness: 0.86,
  },
};

function resolveSkinSpec(skinId = 0, weaponSpecId = 'ak47') {
  if (typeof skinId === 'string' && WEAPON_SKINS_CATALOG[skinId]) {
    return WEAPON_SKINS_CATALOG[skinId];
  }
  const numId = Number(skinId);
  if (!Number.isFinite(numId) || numId <= 0) {
    if (weaponSpecId === 'awm') {
      return {
        ...WEAPON_SKINS_CATALOG.default,
        numericId: 0,
        primaryColor: '#355429',
        secondaryColor: '#22361b',
        accentColor: '#94a3b8',
        woodOrGripColor: '#2a4221',
      };
    }
    return WEAPON_SKINS_CATALOG.default;
  }

  const meta = SKINS_CATALOG_40.find((s) => s.id === numId);
  if (!meta) return WEAPON_SKINS_CATALOG.default;

  return {
    id: `skin_${meta.id}`,
    numericId: meta.id,
    name: meta.name || `Skin #${meta.id}`,
    primaryColor: meta.primary || '#252930',
    secondaryColor: meta.secondary || '#4b5563',
    accentColor: meta.accent || '#9ca3af',
    woodOrGripColor: meta.secondary || '#1f242d',
    pattern: meta.pattern || 'clean',
    roughness: meta.roughness ?? 0.34,
    metalness: meta.metalness ?? 0.78,
  };
}

// ============================================================================
// PROCEDURAL WOOD & CARBON TEXTURES (ZERO BLOCKY PIXELS)
// ============================================================================
let _cachedWoodTex = null;
function getLaminatedWoodTexture() {
  if (_cachedWoodTex) return _cachedWoodTex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const base = ctx.createLinearGradient(0, 0, 512, 0);
  base.addColorStop(0, '#6e3414');
  base.addColorStop(0.35, '#8a431b');
  base.addColorStop(0.7, '#753715');
  base.addColorStop(1, '#5d2b10');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Flowing organic laminated AK wood grain bands
  for (let i = 0; i < 95; i++) {
    const y0 = (i / 95) * 512;
    const amp = 4 + (i % 7) * 2.2;
    const freq = 0.012 + (i % 5) * 0.004;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(42, 17, 5, 0.42)' : 'rgba(182, 102, 46, 0.24)';
    ctx.lineWidth = 1.6 + (i % 4) * 0.9;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const yy = y0 + Math.sin(x * freq + i * 0.7) * amp;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Subtle satin varnish specular highlight
  const sheen = ctx.createLinearGradient(0, 0, 0, 512);
  sheen.addColorStop(0, 'rgba(255,220,180,0.08)');
  sheen.addColorStop(0.5, 'rgba(0,0,0,0)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.userData = { sharedTex: true };
  _cachedWoodTex = tex;
  return tex;
}

// ============================================================================
// SCULPTED 3D GEOMETRY PRIMITIVES (ZERO RAW CUBES / BOXES)
// ============================================================================

/**
 * Extrude a 2D (Z, Y) profile along X with rounded chamfered bevels & optional holes.
 * Coordinate convention: profile points are [forwardZ, upY] (positive forwardZ maps to -Z).
 */
function createExtrudedProfile(pts, depth, bevel = 0.004, holes = null) {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (p.length === 4) {
      shape.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    } else {
      shape.lineTo(p[0], p[1]);
    }
  }
  shape.closePath();

  if (Array.isArray(holes)) {
    for (const hPts of holes) {
      if (!hPts || hPts.length < 3) continue;
      const hole = new THREE.Path();
      hole.moveTo(hPts[0][0], hPts[0][1]);
      for (let i = 1; i < hPts.length; i++) {
        const hp = hPts[i];
        if (hp.length === 4) {
          hole.quadraticCurveTo(hp[0], hp[1], hp[2], hp[3]);
        } else {
          hole.lineTo(hp[0], hp[1]);
        }
      }
      hole.closePath();
      shape.holes.push(hole);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.rotateY(Math.PI * 0.5);
  geo.computeBoundingBox();
  geo.computeVertexNormals();
  return geo;
}

/**
 * Rounded chamfered block (extruded rounded rectangle with 3-segment bevels, NEVER raw BoxGeometry).
 */
function createChamferedBlock(w, h, d, bevel = 0.0022, segs = 3) {
  const b = Math.min(bevel, w * 0.28, h * 0.28, d * 0.28);
  const hw = Math.max(0.0005, w * 0.5 - b);
  const hh = Math.max(0.0005, h * 0.5 - b);
  const r = Math.min(hw * 0.45, hh * 0.45, Math.max(0.0008, Math.min(w, h) * 0.22));
  const depth = Math.max(0.001, d - b * 2);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: segs,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Lathe a barrel/suppressor/scope tube along -Z from profile pairs [radius, forwardZ].
 */
function addLatheTube(group, profilePairs, mat, segs = 28) {
  const pts = profilePairs.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, segs);
  geo.rotateX(-Math.PI * 0.5);
  const m = new THREE.Mesh(geo, mat);
  group.add(m);
  return m;
}

function addMuzzleBore(group, yPos, zPos, radius = 0.0065) {
  const boreMat = new THREE.MeshBasicMaterial({ color: 0x050608 });
  const bore = new THREE.Mesh(new THREE.CircleGeometry(radius, 18), boreMat);
  bore.rotation.y = Math.PI;
  bore.position.set(0, yPos, zPos - 0.0006);
  group.add(bore);
}

/**
 * Machined hex bolt / Allen screw with recessed hex socket so every screw is crisp and visible.
 */
function addHexScrew(group, x, y, z, radius = 0.0032, axis = 'x', headMat, socketMat) {
  const g = new THREE.Group();
  const washer = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.18, radius * 1.18, radius * 0.35, 12),
    headMat
  );
  g.add(washer);

  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.92, radius * 0.95, radius * 0.72, 6),
    headMat
  );
  head.position.y = radius * 0.36;
  g.add(head);

  const socket = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.44, radius * 0.44, radius * 0.25, 6),
    socketMat
  );
  socket.position.y = radius * 0.68;
  g.add(socket);

  if (axis === 'x') g.rotation.z = -Math.PI * 0.5;
  else if (axis === '-x') g.rotation.z = Math.PI * 0.5;
  else if (axis === 'z') g.rotation.x = Math.PI * 0.5;
  else if (axis === '-z') g.rotation.x = -Math.PI * 0.5;
  else if (axis === '-y') g.rotation.x = Math.PI;

  g.position.set(x, y, z);
  group.add(g);
  return g;
}

/**
 * Domed steel trunnion rivet / cross-pin on both sides of stamped/forged receivers.
 */
function addDomedRivet(group, x, y, z, radius = 0.0028, sideSign = 1, mat) {
  const rivet = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), mat);
  rivet.scale.set(0.55, 1.0, 1.0);
  rivet.position.set(x * sideSign, y, z);
  group.add(rivet);
  return rivet;
}

/**
 * Transverse steel cross-pin protruding slightly on both sides (gas block, AR pins, trigger pins).
 */
function addCrossPin(group, y, z, width, radius = 0.0017, mat) {
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 10), mat);
  pin.rotation.z = Math.PI * 0.5;
  pin.position.set(0, y, z);
  group.add(pin);
  return pin;
}

/**
 * Sculpted curved side plate (`weapon_left_side_plate` / `weapon_right_side_plate`)
 * flush-fitted to the receiver contour (NO blocky protruding box!) and pinned with screws.
 */
function addSculptedSidePlates(root, profilePts, halfWidthX, mat, screwHeadMat, screwSocketMat, screwPositions = []) {
  const plateDepth = 0.0032;
  const plateGeo = createExtrudedProfile(profilePts, plateDepth, 0.0018);

  const leftPlate = new THREE.Mesh(plateGeo, mat);
  leftPlate.position.set(halfWidthX, 0, 0);
  leftPlate.name = 'weapon_left_side_plate';
  root.add(leftPlate);

  const rightPlate = new THREE.Mesh(plateGeo.clone(), mat);
  rightPlate.position.set(-halfWidthX, 0, 0);
  rightPlate.name = 'weapon_right_side_plate';
  root.add(rightPlate);

  for (const [sz, sy] of screwPositions) {
    addHexScrew(root, halfWidthX + 0.0020, sy, -sz, 0.0024, 'x', screwHeadMat, screwSocketMat);
    addHexScrew(root, -halfWidthX - 0.0020, sy, -sz, 0.0024, '-x', screwHeadMat, screwSocketMat);
  }
  return { leftPlate, rightPlate };
}

/**
 * Precision Picatinny rail with chamfered teeth.
 */
function addPicatinnyTeeth(group, zStart, zEnd, yTop, width, mat, step = 0.014) {
  const len = Math.max(0.02, zEnd - zStart);
  const railBase = new THREE.Mesh(createChamferedBlock(width, 0.0056, len, 0.0014, 2), mat);
  railBase.position.set(0, yTop, -(zStart + zEnd) * 0.5);
  group.add(railBase);

  for (let z = zStart + 0.007; z <= zEnd - 0.007; z += step) {
    const tooth = new THREE.Mesh(createChamferedBlock(width * 1.06, 0.0044, step * 0.55, 0.0010, 2), mat);
    tooth.position.set(0, yTop + 0.0038, -z);
    group.add(tooth);
  }
}

/**
 * Ribbed cylindrical handguard (AK gas cover / M4 / M16 / SM1014 forend).
 */
function addRibbedCylHandguard(group, zStart, zEnd, baseR, ribCount, mat, ribMat = null) {
  const rMat = ribMat || mat;
  const len = zEnd - zStart;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(baseR, baseR * 0.96, len, 24), mat);
  body.rotation.x = Math.PI * 0.5;
  body.position.set(0, 0.018, -(zStart + len * 0.5));
  group.add(body);
  for (let i = 0; i < ribCount; i++) {
    const rz = zStart + (len * (i + 0.5)) / ribCount;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(baseR * 1.02, 0.0024, 10, 22), rMat);
    rib.position.set(0, 0.018, -rz);
    group.add(rib);
  }
}

/**
 * Ergonomic contoured pistol grip (chamfered extruded profile + textured finger swells, never boxy).
 */
function buildSculptedPistolGrip(mat, height = 0.105, tilt = -0.25, radius = 0.017) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.CapsuleGeometry(radius, height * 0.72, 10, 18), mat);
  core.scale.set(0.84, 1.0, 1.32);
  g.add(core);
  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.95, radius * 1.04, 0.012, 16), mat);
  pommel.scale.set(0.86, 1.0, 1.34);
  pommel.position.y = -height * 0.48;
  g.add(pommel);
  g.rotation.x = tilt;
  return g;
}

/**
 * Articulated curved 3D trigger pivoted cleanly at its top pin (0, 0, 0).
 * Rotating `triggerGroup.rotation.x = -pull * 0.48` pulls the trigger shoe BACKWARD (+Z)!
 */
function buildAnimatedTrigger(mat, pinMat, hasSafetyBlade = false, bladeMat = null) {
  const pivot = new THREE.Group();
  pivot.name = 'weapon_trigger';

  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0020, 0.0020, 0.022, 10), pinMat);
  pin.rotation.z = Math.PI * 0.5;
  pivot.add(pin);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.002, 0.001),
    new THREE.Vector3(0, -0.007, -0.003),
    new THREE.Vector3(0, -0.015, 0.001),
    new THREE.Vector3(0, -0.021, 0.007),
  ]);
  const shoe = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.0028, 10, false), mat);
  shoe.scale.set(0.75, 1.0, 1.2);
  pivot.add(shoe);

  if (hasSafetyBlade) {
    const blade = new THREE.Mesh(new THREE.CapsuleGeometry(0.0014, 0.011, 6, 8), bladeMat || mat);
    blade.rotation.x = 0.35;
    blade.position.set(0, -0.010, -0.002);
    pivot.add(blade);
  }
  return pivot;
}

function buildTriggerGuard(mat, squared = false) {
  const pts = squared
    ? [
        new THREE.Vector3(0, 0.014, 0.022),
        new THREE.Vector3(0, -0.022, 0.020),
        new THREE.Vector3(0, -0.024, -0.026),
        new THREE.Vector3(0, 0.010, -0.028),
      ]
    : [
        new THREE.Vector3(0, 0.012, 0.020),
        new THREE.Vector3(0, -0.022, 0.012),
        new THREE.Vector3(0, -0.024, -0.024),
        new THREE.Vector3(0, 0.008, -0.032),
      ];
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.0040, 10, false), mat);
}

function buildIronSightPair(group, mat, glowMat, rearZ, frontZ, baseY) {
  const rear = new THREE.Mesh(
    createExtrudedProfile(
      [
        [-rearZ - 0.011, baseY],
        [-rearZ + 0.008, baseY],
        [-rearZ + 0.006, baseY + 0.012],
        [-rearZ - 0.009, baseY + 0.012],
      ],
      0.020,
      0.0018
    ),
    mat
  );
  group.add(rear);
  const front = new THREE.Mesh(
    createExtrudedProfile(
      [
        [-frontZ - 0.007, baseY],
        [-frontZ + 0.007, baseY],
        [-frontZ + 0.005, baseY + 0.013],
        [-frontZ - 0.005, baseY + 0.013],
      ],
      0.0065,
      0.0014
    ),
    mat
  );
  group.add(front);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0025, 10, 10), glowMat);
  dot.position.set(0, baseY + 0.010, frontZ);
  group.add(dot);
}

/**
 * Multi-layered circular optical glass lens (anti-reflective dark inner bezel + convex spherical glass meniscus).
 * Zero rectangular/polygon glitches from any viewing angle!
 */
function addCircularOpticalLens(group, radius, zPos, yPos, faceForward = true, bezelMat, glassMat) {
  const lensGrp = new THREE.Group();
  lensGrp.position.set(0, yPos, zPos);

  // Inner matte dark optical baffle ring (prevents Z-fighting or flat sticker look)
  const baffle = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.98, radius * 0.11, 12, 32), bezelMat);
  lensGrp.add(baffle);

  // Inner dark recessed mirror backing
  const backing = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.94, 32),
    new THREE.MeshBasicMaterial({ color: 0x04111d })
  );
  backing.position.z = faceForward ? 0.0025 : -0.0025;
  if (faceForward) backing.rotation.y = Math.PI;
  lensGrp.add(backing);

  // True spherical convex glass meniscus cap
  const domeR = radius * 2.4;
  const domeGeo = new THREE.SphereGeometry(domeR, 28, 18, 0, Math.PI * 2, 0, Math.asin(Math.min(0.95, radius / domeR)));
  // SphereGeometry polar cap points toward +Y; rotate onto ±Z axis
  domeGeo.rotateX(faceForward ? -Math.PI * 0.5 : Math.PI * 0.5);
  const offset = Math.sqrt(Math.max(0.0001, domeR * domeR - radius * radius));
  domeGeo.translate(0, 0, faceForward ? offset : -offset);

  const glassDome = new THREE.Mesh(domeGeo, glassMat);
  lensGrp.add(glassDome);

  group.add(lensGrp);
  return lensGrp;
}

/**
 * Normalizes UVs in consistent weapon-root space across ALL skinned meshes (receiver, stock, handguard, side plates)
 * so every procedural skin wraps cleanly across BOTH left and right sides with zero distortion.
 */
function applyUnifiedWeaponSkinUVs(weaponRoot, targetMats) {
  weaponRoot.updateMatrixWorld(true);
  const invRoot = weaponRoot.matrixWorld.clone().invert();
  const matSet = new Set(Array.isArray(targetMats) ? targetMats : [targetMats]);
  const skinMeshes = [];
  const overallBox = new THREE.Box3();
  const tmpV = new THREE.Vector3();
  const matLocal = new THREE.Matrix4();

  weaponRoot.traverse((obj) => {
    if (obj.isMesh && matSet.has(obj.material) && obj.geometry?.attributes?.position) {
      skinMeshes.push(obj);
      matLocal.multiplyMatrices(invRoot, obj.matrixWorld);
      const pos = obj.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        tmpV.fromBufferAttribute(pos, i).applyMatrix4(matLocal);
        overallBox.expandByPoint(tmpV);
      }
    }
  });

  if (skinMeshes.length === 0 || overallBox.isEmpty()) return;
  const spanZ = Math.max(0.04, overallBox.max.z - overallBox.min.z);
  const spanY = Math.max(0.03, overallBox.max.y - overallBox.min.y);

  for (const obj of skinMeshes) {
    matLocal.multiplyMatrices(invRoot, obj.matrixWorld);
    const pos = obj.geometry.attributes.position;
    let uv = obj.geometry.attributes.uv;
    if (!uv) {
      uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
      obj.geometry.setAttribute('uv', uv);
    }
    for (let i = 0; i < pos.count; i++) {
      tmpV.fromBufferAttribute(pos, i).applyMatrix4(matLocal);
      const u = Math.max(0.002, Math.min(0.998, 1.0 - (tmpV.z - overallBox.min.z) / spanZ));
      const v = Math.max(0.002, Math.min(0.998, (tmpV.y - overallBox.min.y + tmpV.x * 0.25) / spanY));
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
  }
}

/**
 * ============================================================================
 * CONSTRUTOR DE ARMAS 3D ESCULPIDAS DE ALTA PRECISÃO (ZERO BLOCOS QUADRADOS)
 * Todas as 10 armas de fogo possuem:
 *  - Silhueta chanfrada fiel (AK-47 madeira/ferro, M4A1-S, M16A2, AWM + bipé na ponta, etc.)
 *  - Placas laterais chanfradas `weapon_left_side_plate` & `weapon_right_side_plate`
 *  - Parafusos/rebites 3D visíveis, gatilho curvo articulado (`triggerMesh`), ferrolho (`boltMesh`)
 *  - Lentes circulares côncavas/convexas multicamada (zero glitch retangular)
 * ============================================================================
 */
export function buildDetailedWeaponMesh(weaponId = 'ak47', skinId = 0, options = {}) {
  const spec = resolveDetailedWeaponSpec(weaponId);
  const skin = resolveSkinSpec(skinId, spec.id);
  const isStatTrack = !!options.isStatTrack;
  const statCount = Number(options.statCount) || 0;

  const root = new THREE.Group();
  root.name = `weapon_${spec.id}_${skin.id}`;

  const skinMat = createProceduralWeaponMaterial(skin.numericId, isStatTrack, statCount);
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x151920, roughness: 0.30, metalness: 0.90 });
  const gunmetal = new THREE.MeshStandardMaterial({ color: 0x2d3542, roughness: 0.27, metalness: 0.87 });
  const steelTrim = new THREE.MeshStandardMaterial({ color: 0x9aa6b5, roughness: 0.22, metalness: 0.93 });
  const screwSocketMat = new THREE.MeshStandardMaterial({ color: 0x0b0d11, roughness: 0.5, metalness: 0.7 });
  const polymer = new THREE.MeshStandardMaterial({ color: 0x191d24, roughness: 0.66, metalness: 0.14 });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getLaminatedWoodTexture(),
    roughness: 0.46,
    metalness: 0.08,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a024, roughness: 0.24, metalness: 0.92 });
  const shellRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.18 });
  const amberMagMat = new THREE.MeshStandardMaterial({
    color: 0x6b3e1b,
    roughness: 0.24,
    metalness: 0.18,
    transparent: true,
    opacity: 0.72,
  });
  const scopeGlassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.32,
    roughness: 0.04,
    metalness: 0.88,
    transparent: true,
    opacity: 0.84,
  });
  const reflexGlassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0xef4444,
    emissiveIntensity: 0.28,
    roughness: 0.05,
    metalness: 0.85,
    transparent: true,
    opacity: 0.62,
  });
  const tritiumMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });

  const isPistol = spec.category === 'pistol';
  const handMode = isPistol ? 'pistol' : 'rifle';

  let magGroup = new THREE.Group();
  magGroup.name = 'weapon_magazine';
  let boltMesh = null;
  let triggerMesh = null;
  const muzzlePoint = new THREE.Object3D();
  const rightGripAnchor = new THREE.Vector3(0.015, -0.056, -0.055);
  const leftGripAnchor = new THREE.Vector3(-0.010, -0.036, -0.40);
  const ejectPos = new THREE.Vector3(0.028, 0.036, -0.19);
  let adsPose = { x: 0.0, y: -0.075, z: -0.22, rx: 0, ry: 0 };

  const sideSkinnedMats = [skinMat];
  let akGlbController = null;
  let akFallbackGroup = null;
  let unsubAk47Ready = null;
  const onModelMountedCallbacks = new Set();
  if (typeof options.onModelMounted === 'function') {
    onModelMountedCallbacks.add(options.onModelMounted);
  }

  // ===========================================================================
  // 1. AK-47 / AKM — Fallback imediato detalhado + troca automática para ak_47.glb
  // ===========================================================================
  if (spec.id === 'ak47') {
    if (!isAk47GlbReady()) {
      akFallbackGroup = new THREE.Group();
      akFallbackGroup.name = 'ak47_immediate_fallback';

      const akRec = new THREE.Mesh(
        createExtrudedProfile(
          [
            [-0.01, -0.020],
            [-0.01, 0.044],
            [0.24, 0.046],
            [0.26, 0.036],
            [0.26, -0.018],
            [0.01, -0.022],
          ],
          0.036,
          0.004
        ),
        skinMat
      );
      akFallbackGroup.add(akRec);

      const akStock = new THREE.Mesh(
        createExtrudedProfile(
          [
            [-0.235, -0.082],
            [-0.235, -0.004],
            [-0.005, 0.032],
            [-0.005, -0.016],
          ],
          0.030,
          0.004
        ),
        skin.numericId > 0 ? skinMat : woodMat
      );
      akFallbackGroup.add(akStock);

      const akHandguard = new THREE.Mesh(
        createExtrudedProfile(
          [
            [0.26, -0.014],
            [0.26, 0.038],
            [0.45, 0.036],
            [0.45, -0.012],
          ],
          0.032,
          0.005
        ),
        skin.numericId > 0 ? skinMat : woodMat
      );
      akFallbackGroup.add(akHandguard);

      const akBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.011, 0.44, 12), darkMetal);
      akBarrel.rotation.x = Math.PI * 0.5;
      akBarrel.position.set(0, 0.018, -0.48);
      akFallbackGroup.add(akBarrel);

      const akGasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0085, 0.16, 10), gunmetal);
      akGasTube.rotation.x = Math.PI * 0.5;
      akGasTube.position.set(0, 0.036, -0.41);
      akFallbackGroup.add(akGasTube);

      const akFrontSight = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.032, 0.022), darkMetal);
      akFrontSight.position.set(0, 0.034, -0.63);
      akFallbackGroup.add(akFrontSight);

      const akGrip = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.095, 6, 10), polymer);
      akGrip.rotation.x = 0.28;
      akGrip.position.set(0, -0.068, -0.055);
      akFallbackGroup.add(akGrip);

      const akMag = new THREE.Mesh(
        createExtrudedProfile(
          [
            [0.145, -0.018],
            [0.195, -0.018],
            [0.235, -0.175],
            [0.205, -0.190],
            [0.165, -0.175],
            [0.138, -0.045],
          ],
          0.025,
          0.003
        ),
        darkMetal
      );
      akFallbackGroup.add(akMag);
      applyUnifiedWeaponSkinUVs(akFallbackGroup, [skinMat]);
      root.add(akFallbackGroup);
    }

    muzzlePoint.position.set(0, 0.018, -0.70);
    ejectPos.set(0.028, 0.034, -0.195);
    leftGripAnchor.set(-0.008, -0.036, -0.40);
    rightGripAnchor.set(0.015, -0.056, -0.055);
    adsPose = { x: 0.0, y: -0.062, z: -0.25, rx: 0, ry: 0 };

  // ===========================================================================
  // 2. M4A1-S & M16A2 — Silhuetas autênticas diferenciadas (Carabina tática
  //    silenciada com coronha Crane vs Rifle A2 longo com quebra-chamas gaiola)
  // ===========================================================================
  } else if (spec.id === 'm4a1' || spec.id === 'm16') {
    const isM16 = spec.id === 'm16';

    // Receptor superior e inferior AR-15 chanfrados
    const recGeo = createExtrudedProfile(
      [
        [0.00, -0.016],
        [0.00, 0.050],
        [0.012, 0.054],
        [0.285, 0.054],
        [0.295, -0.012],
        [0.020, -0.018],
      ],
      0.042,
      0.0068
    );
    root.add(new THREE.Mesh(recGeo, skinMat));

    // Placas laterais chanfradas nos dois lados + 2 pinos de desmontagem + 2 pinos do gatilho
    addSculptedSidePlates(
      root,
      [
        [0.012, -0.008],
        [0.012, 0.044],
        [0.272, 0.044],
        [0.278, -0.006],
      ],
      0.0245,
      skinMat,
      steelTrim,
      screwSocketMat,
      [
        [0.036, 0.010],
        [0.088, 0.004],
        [0.120, 0.004],
        [0.184, 0.012],
      ]
    );
    // Pinos passantes de desmontagem (takedown & pivot pins) salientes nos dois lados
    addCrossPin(root, 0.012, -0.034, 0.054, 0.0028, steelTrim);
    addCrossPin(root, 0.012, -0.272, 0.054, 0.0028, steelTrim);

    // Forward assist com pino cônico + defletor + tampa articulada da ejeção + retém do ferrolho + retém do carregador
    const fwdAssistHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0095, 0.028, 16), darkMetal);
    fwdAssistHousing.rotation.x = Math.PI * 0.5;
    fwdAssistHousing.rotation.z = -0.32;
    fwdAssistHousing.position.set(0.025, 0.030, -0.058);
    root.add(fwdAssistHousing);
    const fwdPushBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 16), steelTrim);
    fwdPushBtn.rotation.x = Math.PI * 0.5;
    fwdPushBtn.position.set(0.027, 0.028, -0.042);
    root.add(fwdPushBtn);
    addHexScrew(root, 0.025, 0.022, -0.062, 0.0016, 'x', steelTrim, screwSocketMat);

    const deflector = new THREE.Mesh(createChamferedBlock(0.012, 0.018, 0.020, 0.0028, 2), darkMetal);
    deflector.position.set(0.025, 0.032, -0.105);
    root.add(deflector);
    const dustFlap = new THREE.Mesh(createChamferedBlock(0.005, 0.016, 0.068, 0.0014, 2), darkMetal);
    dustFlap.position.set(0.024, 0.020, -0.175);
    root.add(dustFlap);
    const dustPin = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.074, 8), steelTrim);
    dustPin.rotation.x = Math.PI * 0.5;
    dustPin.position.set(0.025, 0.013, -0.175);
    root.add(dustPin);

    // Botão serrilhado do retém do carregador (direita) e raquete ping-pong do retém do ferrolho (esquerda)
    const magReleaseBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.006, 12), gunmetal);
    magReleaseBtn.rotation.z = Math.PI * 0.5;
    magReleaseBtn.position.set(0.026, 0.004, -0.195);
    root.add(magReleaseBtn);
    const boltCatch = new THREE.Mesh(createChamferedBlock(0.005, 0.022, 0.011, 0.0014, 2), darkMetal);
    boltCatch.position.set(-0.026, 0.018, -0.192);
    root.add(boltCatch);
    addHexScrew(root, -0.027, 0.018, -0.192, 0.0016, '-x', steelTrim, screwSocketMat);

    const arSelector = new THREE.Mesh(new THREE.CapsuleGeometry(0.003, 0.014, 6, 10), steelTrim);
    arSelector.rotation.x = 0.85;
    arSelector.position.set(-0.025, 0.006, -0.065);
    root.add(arSelector);
    addHexScrew(root, -0.026, 0.006, -0.065, 0.0024, '-x', steelTrim, screwSocketMat);

    // Coronha M16A2 fixa sólida vs Coronha M4 Crane retrátil no tubo amortecedor
    if (isM16) {
      const a2StockGeo = createExtrudedProfile(
        [
          [-0.268, -0.080],
          [-0.268, 0.024],
          [0.002, 0.042],
          [0.002, -0.012],
        ],
        0.040,
        0.0072
      );
      root.add(new THREE.Mesh(a2StockGeo, skinMat));
      const buttplate = new THREE.Mesh(
        createExtrudedProfile(
          [
            [-0.278, -0.082],
            [-0.267, -0.082],
            [-0.267, 0.028],
            [-0.278, 0.028],
          ],
          0.040,
          0.004
        ),
        polymer
      );
      root.add(buttplate);
      addHexScrew(root, 0, 0.010, 0.278, 0.0028, 'z', steelTrim, screwSocketMat);
      addHexScrew(root, 0, -0.065, 0.278, 0.0028, 'z', steelTrim, screwSocketMat);
      const slingLoop = new THREE.Mesh(new THREE.TorusGeometry(0.0085, 0.0022, 8, 16), steelTrim);
      slingLoop.rotation.y = Math.PI * 0.5;
      slingLoop.position.set(0, -0.072, 0.220);
      root.add(slingLoop);
    } else {
      const bufTube = addLatheTube(root, [[0.0155, -0.22], [0.0155, 0.01]], darkMetal, 22);
      bufTube.position.set(0, 0.026, 0);
      const castleNut = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.012, 18), gunmetal);
      castleNut.rotation.x = Math.PI * 0.5;
      castleNut.position.set(0, 0.026, 0.004);
      root.add(castleNut);

      const carbineStock = new THREE.Mesh(
        createExtrudedProfile(
          [
            [-0.246, -0.068],
            [-0.246, 0.042],
            [-0.072, 0.042],
            [-0.072, 0.010],
            [-0.125, 0.002],
            [-0.140, -0.028],
            [-0.205, -0.036],
            [-0.225, -0.068],
          ],
          0.038,
          0.0058
        ),
        skinMat
      );
      root.add(carbineStock);
      // Alavanca inferior de ajuste com pino e chapa traseira com 2 parafusos
      const stockLever = new THREE.Mesh(createChamferedBlock(0.020, 0.014, 0.056, 0.002, 2), darkMetal);
      stockLever.position.set(0, -0.018, 0.165);
      root.add(stockLever);
      addCrossPin(root, -0.018, 0.165, 0.024, 0.0018, steelTrim);
      addHexScrew(root, 0.022, 0.018, 0.195, 0.0026, 'x', steelTrim, screwSocketMat);
      addHexScrew(root, -0.022, 0.018, 0.195, 0.0026, '-x', steelTrim, screwSocketMat);
      addHexScrew(root, 0, 0.016, 0.248, 0.0026, 'z', steelTrim, screwSocketMat);
      addHexScrew(root, 0, -0.048, 0.248, 0.0026, 'z', steelTrim, screwSocketMat);
    }

    // Alça de transporte AR-15 com furo vazado + tambores A2 de elevação e lateralidade e parafusos
    if (!isM16) {
      addPicatinnyTeeth(root, 0.015, 0.275, 0.056, 0.022, darkMetal, 0.014);
    }
    const carryHandleGeo = createExtrudedProfile(
      [
        [isM16 ? 0.012 : 0.024, 0.054],
        [isM16 ? 0.030 : 0.040, 0.098],
        [isM16 ? 0.258 : 0.242, 0.098],
        [isM16 ? 0.274 : 0.264, 0.054],
      ],
      0.022,
      0.0034,
      [
        [
          [0.056, 0.063],
          [0.226, 0.063],
          [0.215, 0.083],
          [0.069, 0.083],
        ],
      ]
    );
    root.add(new THREE.Mesh(carryHandleGeo, isM16 ? skinMat : darkMetal));
    const rearSightDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.024, 18), gunmetal);
    rearSightDrum.rotation.z = Math.PI * 0.5;
    rearSightDrum.position.set(0, 0.086, -0.048);
    root.add(rearSightDrum);
    const windageKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.009, 14), steelTrim);
    windageKnob.rotation.z = Math.PI * 0.5;
    windageKnob.position.set(0.015, 0.086, -0.048);
    root.add(windageKnob);
    if (!isM16) {
      addHexScrew(root, -0.016, 0.062, -0.072, 0.0034, '-x', gunmetal, screwSocketMat);
      addHexScrew(root, -0.016, 0.062, -0.212, 0.0034, '-x', gunmetal, screwSocketMat);
    }

    // Empunhadura + guarda-mato + gatilho curvo articulado
    const grip = buildSculptedPistolGrip(polymer, 0.096, -0.27);
    grip.position.set(0, -0.052, -0.055);
    root.add(grip);
    addHexScrew(root, 0, -0.098, -0.068, 0.0030, '-y', steelTrim, screwSocketMat);

    const tg = buildTriggerGuard(polymer, false);
    tg.position.set(0, -0.016, -0.115);
    root.add(tg);
    triggerMesh = buildAnimatedTrigger(steelTrim, darkMetal, false);
    triggerMesh.position.set(0, -0.011, -0.112);
    root.add(triggerMesh);

    // Carregador curvo STANAG 30 munições com frisos verticais e pino da chapa inferior
    const magGeo = createExtrudedProfile(
      [
        [0.185, -0.012],
        [0.245, -0.012],
        [0.256, -0.095, 0.274, -0.172],
        [0.216, -0.178],
        [0.198, -0.095, 0.185, -0.012],
      ],
      0.024,
      0.004
    );
    magGroup.add(new THREE.Mesh(magGeo, darkMetal));
    for (let mr = 0; mr < 2; mr++) {
      const sRib = new THREE.Mesh(createChamferedBlock(0.027, 0.092, 0.008, 0.0014, 2), gunmetal);
      sRib.rotation.x = 0.16;
      sRib.position.set(0, -0.105, -(0.222 + mr * 0.024));
      magGroup.add(sRib);
    }
    addHexScrew(magGroup, 0, -0.176, -0.246, 0.0022, '-y', steelTrim, screwSocketMat);
    root.add(magGroup);

    // Ferrolho T-handle + janela do bolt carrier (recua ao atirar)
    boltMesh = new THREE.Group();
    boltMesh.name = 'weapon_bolt';
    boltMesh.position.set(0, 0.042, 0.006);
    const tBar = new THREE.Mesh(createChamferedBlock(0.036, 0.010, 0.016, 0.0022, 2), gunmetal);
    boltMesh.add(tBar);
    const tLatch = new THREE.Mesh(createChamferedBlock(0.008, 0.007, 0.014, 0.0012, 2), steelTrim);
    tLatch.position.set(-0.016, 0, 0.005);
    boltMesh.add(tLatch);
    const carrierPeek = new THREE.Mesh(createChamferedBlock(0.006, 0.013, 0.052, 0.0014, 2), steelTrim);
    carrierPeek.position.set(0.021, -0.016, -0.176);
    boltMesh.add(carrierPeek);
    root.add(boltMesh);

    // Guarda-mão cilíndrico estriado (M16 longo vs M4 compacto) + Delta Ring + anel frontal + painéis com parafusos
    const hgEnd = isM16 ? 0.595 : 0.495;
    addRibbedCylHandguard(root, 0.295, hgEnd, isM16 ? 0.025 : 0.026, isM16 ? 15 : 9, polymer, darkMetal);
    const deltaRing = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.031, 0.020, 22), gunmetal);
    deltaRing.rotation.x = Math.PI * 0.5;
    deltaRing.position.set(0, 0.018, -0.295);
    root.add(deltaRing);
    const frontCap = new THREE.Mesh(new THREE.CylinderGeometry(isM16 ? 0.026 : 0.027, isM16 ? 0.026 : 0.027, 0.010, 20), gunmetal);
    frontCap.rotation.x = Math.PI * 0.5;
    frontCap.position.set(0, 0.018, -hgEnd);
    root.add(frontCap);

    const hgMid = (0.295 + hgEnd) * 0.5;
    const hgSpan = (hgEnd - 0.295) * 0.72;
    for (const sx of [-0.027, 0.027]) {
      const panel = new THREE.Mesh(createChamferedBlock(0.004, 0.016, hgSpan, 0.0012, 2), skin.numericId > 1 ? skinMat : darkMetal);
      panel.position.set(sx, 0.018, -hgMid);
      root.add(panel);
      addHexScrew(root, sx + (sx > 0 ? 0.002 : -0.002), 0.018, -(0.325), 0.0020, sx > 0 ? 'x' : '-x', steelTrim, screwSocketMat);
      addHexScrew(root, sx + (sx > 0 ? 0.002 : -0.002), 0.018, -(hgEnd - 0.035), 0.0020, sx > 0 ? 'x' : '-x', steelTrim, screwSocketMat);
    }

    // Massa de mira triangular A-frame com furo, 2 pinos e zarelho
    const fsbStart = hgEnd + 0.008;
    const fsbEnd = fsbStart + 0.055;
    const fsbGeo = createExtrudedProfile(
      [
        [fsbStart, 0.012],
        [fsbStart + 0.014, 0.088],
        [fsbEnd - 0.018, 0.088],
        [fsbEnd, 0.012],
      ],
      0.014,
      0.0024,
      [
        [
          [fsbStart + 0.014, 0.032],
          [fsbEnd - 0.012, 0.032],
          [fsbEnd - 0.020, 0.068],
          [fsbStart + 0.018, 0.068],
        ],
      ]
    );
    root.add(new THREE.Mesh(fsbGeo, darkMetal));
    addCrossPin(root, 0.016, -(fsbStart + 0.012), 0.018, 0.0015, steelTrim);
    addCrossPin(root, 0.016, -(fsbEnd - 0.012), 0.018, 0.0015, steelTrim);
    const fsbPost = new THREE.Mesh(new THREE.SphereGeometry(0.0024, 8, 8), tritiumMat);
    fsbPost.position.set(0, 0.086, -(fsbStart + 0.025));
    root.add(fsbPost);
    const fsbSling = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.002, 8, 16), steelTrim);
    fsbSling.rotation.y = Math.PI * 0.5;
    fsbSling.position.set(0, 0.001, -(fsbStart + 0.024));
    root.add(fsbSling);

    const muzzleEnd = isM16 ? 0.865 : 0.822;
    if (isM16) {
      const barrelMesh = addLatheTube(
        root,
        [
          [0.010, hgEnd],
          [0.010, muzzleEnd - 0.052],
          [0.0135, muzzleEnd - 0.048],
          [0.0122, muzzleEnd - 0.022],
          [0.0135, muzzleEnd - 0.006],
          [0.006, muzzleEnd],
        ],
        darkMetal,
        24
      );
      barrelMesh.position.set(0, 0.018, 0);
      for (let slot = 0; slot < 3; slot++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0132, 0.0018, 8, 18), gunmetal);
        ring.position.set(0, 0.018, -(muzzleEnd - 0.014 - slot * 0.010));
        root.add(ring);
      }
      addMuzzleBore(root, 0.018, -muzzleEnd, 0.0056);
    } else {
      // M4A1-S Silenciador tático cilíndrico KAC com colar de travamento
      const barrelMesh = addLatheTube(
        root,
        [
          [0.0105, hgEnd],
          [0.0105, 0.640],
          [0.0185, 0.646],
          [0.0185, muzzleEnd - 0.006],
          [0.008, muzzleEnd],
        ],
        darkMetal,
        26
      );
      barrelMesh.position.set(0, 0.018, 0);
      const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0028, 10, 24), gunmetal);
      collarRing.position.set(0, 0.018, -0.654);
      root.add(collarRing);
      const frontCapRing = new THREE.Mesh(new THREE.TorusGeometry(0.0182, 0.0020, 8, 22), gunmetal);
      frontCapRing.position.set(0, 0.018, -(muzzleEnd - 0.010));
      root.add(frontCapRing);
      addMuzzleBore(root, 0.018, -muzzleEnd, 0.0064);
    }

    muzzlePoint.position.set(0, 0.018, -(muzzleEnd + 0.012));
    ejectPos.set(0.028, 0.036, -0.185);
    leftGripAnchor.set(-0.008, -0.036, isM16 ? -0.45 : -0.40);
    rightGripAnchor.set(0.015, -0.054, -0.056);
    adsPose = isM16
      ? { x: 0.0, y: -0.085, z: -0.28, rx: 0, ry: 0 }
      : { x: 0.0, y: -0.084, z: -0.26, rx: 0, ry: 0 };

  // ===========================================================================
  // 3. AWM SNIPER — Chassi Thumbhole AI, cano canelado (fluted), freio de boca
  //    aparafusado, pezinho de apoio (bipé frontal), luneta 6x com 8 parafusos,
  //    torres graduadas e LENTES CIRCULARES MULTICAMADA perfeitas
  // ===========================================================================
  } else if (spec.id === 'awm') {
    const hasSkin = skin.numericId > 1;
    const awmOliveMat = new THREE.MeshStandardMaterial({ color: 0x3b5c2d, roughness: 0.46, metalness: 0.22 });
    const awmChassisMat = hasSkin ? skinMat : awmOliveMat;
    if (hasSkin) sideSkinnedMats.push(awmChassisMat);

    // Chassi thumbhole Accuracy International chanfrado
    const chassisGeo = createExtrudedProfile(
      [
        [-0.255, -0.072],
        [-0.255, 0.010],
        [-0.195, 0.012],
        [-0.085, 0.014],
        [-0.045, 0.006],
        [0.050, 0.022],
        [0.455, 0.030],
        [0.468, -0.008],
        [0.050, -0.022],
        [0.005, -0.028],
        [-0.016, -0.078],
        [-0.062, -0.080],
        [-0.082, -0.042],
        [-0.155, -0.054],
        [-0.172, -0.072],
      ],
      0.044,
      0.0074,
      [
        [
          [-0.118, -0.042],
          [-0.052, -0.046],
          [-0.044, -0.008],
          [-0.116, -0.006],
        ],
      ]
    );
    root.add(new THREE.Mesh(chassisGeo, awmChassisMat));

    // Placas laterais chanfradas nos dois lados + parafusos do chassi e 2 action screws inferiores
    addSculptedSidePlates(
      root,
      [
        [0.045, -0.014],
        [0.052, 0.018],
        [0.435, 0.024],
        [0.442, -0.006],
      ],
      0.0255,
      awmChassisMat,
      steelTrim,
      screwSocketMat,
      [
        [0.078, 0.006],
        [0.185, 0.006],
        [0.310, 0.008],
        [0.415, 0.010],
      ]
    );
    for (const sx of [-1, 1]) {
      addHexScrew(root, 0.024 * sx, -0.024, 0.140, 0.0028, sx > 0 ? 'x' : '-x', steelTrim, screwSocketMat);
      addHexScrew(root, 0.024 * sx, -0.010, 0.220, 0.0028, sx > 0 ? 'x' : '-x', steelTrim, screwSocketMat);
    }
    // 2 action screws inferiores do bloco de ação + pino de monopé da coronha
    addHexScrew(root, 0, -0.026, -0.065, 0.0032, '-y', steelTrim, screwSocketMat);
    addHexScrew(root, 0, -0.024, -0.232, 0.0032, '-y', steelTrim, screwSocketMat);
    addHexScrew(root, 0, -0.074, 0.215, 0.0028, '-y', steelTrim, screwSocketMat);

    const stockBand = new THREE.Mesh(
      createExtrudedProfile(
        [
          [-0.134, -0.054],
          [-0.120, -0.052],
          [-0.120, 0.014],
          [-0.134, 0.014],
        ],
        0.048,
        0.0028
      ),
      polymer
    );
    root.add(stockBand);
    const buttpad = new THREE.Mesh(
      createExtrudedProfile(
        [
          [-0.285, -0.076],
          [-0.254, -0.074],
          [-0.254, 0.016],
          [-0.285, 0.016],
        ],
        0.044,
        0.005
      ),
      polymer
    );
    root.add(buttpad);
    addHexScrew(root, 0, -0.004, 0.285, 0.0028, 'z', steelTrim, screwSocketMat);
    addHexScrew(root, 0, -0.058, 0.285, 0.0028, 'z', steelTrim, screwSocketMat);

    const cheekPad = new THREE.Mesh(
      createExtrudedProfile(
        [
          [-0.220, 0.018],
          [-0.105, 0.018],
          [-0.105, 0.036],
          [-0.220, 0.034],
        ],
        0.036,
        0.005
      ),
      polymer
    );
    root.add(cheekPad);
    // 2 grandes botões recartilhados de regulagem da bochecheira
    for (const cz of [0.132, 0.195]) {
      const thumbWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.0068, 0.0068, 0.008, 16), gunmetal);
      thumbWheel.rotation.z = Math.PI * 0.5;
      thumbWheel.position.set(0.023, 0.025, cz);
      root.add(thumbWheel);
      addHexScrew(root, 0.027, 0.025, cz, 0.0022, 'x', steelTrim, screwSocketMat);
    }

    // =========================================================================
    // BIPÉ TÁTICO NA PONTA DIANTEIRA DA ARMA ("pezinho de apoio na ponta da arma")
    // =========================================================================
    const bipodGroup = new THREE.Group();
    bipodGroup.name = 'awm_front_bipod';
    bipodGroup.position.set(0, -0.010, -0.446);

    const bipodCradle = new THREE.Mesh(createChamferedBlock(0.036, 0.016, 0.038, 0.0025, 3), darkMetal);
    bipodGroup.add(bipodCradle);
    addHexScrew(bipodGroup, 0, -0.010, 0.002, 0.0034, '-y', steelTrim, screwSocketMat);
    const tensionKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.010, 14), gunmetal);
    tensionKnob.position.set(0, -0.012, 0.014);
    bipodGroup.add(tensionKnob);

    for (const sideSign of [-1, 1]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(sideSign * 0.019, -0.004, 0);
      legPivot.rotation.z = sideSign * 0.34;
      legPivot.rotation.x = 0.52;

      addHexScrew(legPivot, sideSign * 0.006, 0, 0, 0.0030, sideSign > 0 ? 'x' : '-x', steelTrim, screwSocketMat);

      const upperLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0054, 0.115, 14), gunmetal);
      upperLeg.position.y = -0.058;
      legPivot.add(upperLeg);

      const lockCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.0078, 0.0078, 0.014, 14), darkMetal);
      lockCollar.position.y = -0.114;
      legPivot.add(lockCollar);

      const lowerLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.0044, 0.0044, 0.068, 12), steelTrim);
      lowerLeg.position.y = -0.148;
      legPivot.add(lowerLeg);

      for (let sp = 0; sp < 6; sp++) {
        const springCoil = new THREE.Mesh(new THREE.TorusGeometry(0.0042, 0.0012, 6, 12), steelTrim);
        springCoil.rotation.x = Math.PI * 0.5;
        springCoil.position.set(0, -0.032 - sp * 0.007, -0.010);
        legPivot.add(springCoil);
      }

      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0105, 0.018, 16), polymer);
      foot.position.y = -0.184;
      legPivot.add(foot);
      const footRim = new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0020, 8, 14), darkMetal);
      footRim.rotation.x = Math.PI * 0.5;
      footRim.position.y = -0.191;
      legPivot.add(footRim);

      bipodGroup.add(legPivot);
    }
    root.add(bipodGroup);

    // Receptor de aço usinado superior + trilho Picatinny
    const receiverGeo = createExtrudedProfile(
      [
        [-0.01, 0.014],
        [-0.01, 0.054],
        [0.24, 0.054],
        [0.25, 0.014],
      ],
      0.038,
      0.0062
    );
    root.add(new THREE.Mesh(receiverGeo, darkMetal));
    addPicatinnyTeeth(root, 0.015, 0.230, 0.055, 0.022, darkMetal, 0.015);

    // Conjunto completo do ferrolho AWM (gira e recua ao ciclar)
    boltMesh = new THREE.Group();
    boltMesh.name = 'weapon_bolt';
    boltMesh.position.set(0.018, 0.036, -0.045);
    const boltBody = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.09, 18), steelTrim);
    boltBody.rotation.x = Math.PI * 0.5;
    boltBody.position.set(0, 0, -0.035);
    boltMesh.add(boltBody);
    const boltStem = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.042, 12), darkMetal);
    boltStem.rotation.z = -1.15;
    boltStem.position.set(0.020, -0.014, 0);
    boltMesh.add(boltStem);
    const boltKnob = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 16, 16), darkMetal);
    boltKnob.position.set(0.038, -0.024, 0);
    boltMesh.add(boltKnob);
    root.add(boltMesh);

    // Guarda-mato + gatilho match curvo articulado
    const tg = buildTriggerGuard(darkMetal, false);
    tg.position.set(0, -0.022, -0.030);
    root.add(tg);
    triggerMesh = buildAnimatedTrigger(steelTrim, darkMetal, false);
    triggerMesh.position.set(0, -0.014, -0.026);
    root.add(triggerMesh);

    // Carregador 5 munições + base chanfrada com trava
    magGroup.add(
      new THREE.Mesh(
        createExtrudedProfile(
          [
            [0.115, -0.014],
            [0.202, -0.014],
            [0.198, -0.088],
            [0.120, -0.088],
          ],
          0.028,
          0.0042
        ),
        darkMetal
      )
    );
    addHexScrew(magGroup, 0, -0.089, -0.158, 0.0022, '-y', steelTrim, screwSocketMat);
    root.add(magGroup);

    // Cano flutuante pesado com 6 canais de alívio (flutes) + freio de boca multibaffle com parafusos inferiores
    const awmBarrel = addLatheTube(
      root,
      [
        [0.016, 0.24],
        [0.0145, 0.48],
        [0.0135, 0.84],
        [0.021, 0.85],
        [0.022, 0.87],
        [0.018, 0.875],
        [0.022, 0.885],
        [0.022, 0.92],
        [0.009, 0.925],
      ],
      darkMetal,
      30
    );
    awmBarrel.position.set(0, 0.026, 0);
    for (let fl = 0; fl < 6; fl++) {
      const ang = (fl / 6) * Math.PI * 2;
      const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.48, 8), gunmetal);
      flute.rotation.x = Math.PI * 0.5;
      flute.position.set(Math.cos(ang) * 0.0142, 0.026 + Math.sin(ang) * 0.0142, -0.58);
      root.add(flute);
    }
    const barrelCollar = new THREE.Mesh(new THREE.TorusGeometry(0.0158, 0.0024, 10, 24), gunmetal);
    barrelCollar.position.set(0, 0.026, -0.482);
    root.add(barrelCollar);
    addHexScrew(root, -0.006, 0.006, -0.856, 0.0020, '-y', steelTrim, screwSocketMat);
    addHexScrew(root, 0.006, 0.006, -0.856, 0.0020, '-y', steelTrim, screwSocketMat);
    addMuzzleBore(root, 0.026, -0.925, 0.0068);

    // Luneta 6x de precisão em Lathe + anéis com 8 parafusos + torres graduadas + LENTES CIRCULARES 3D
    for (const ringZ of [-0.065, -0.185]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0215, 0.0058, 12, 26), gunmetal);
      ring.position.set(0, 0.096, ringZ);
      root.add(ring);
      const mountBase = new THREE.Mesh(
        createExtrudedProfile(
          [
            [-ringZ - 0.013, 0.056],
            [-ringZ + 0.013, 0.056],
            [-ringZ + 0.011, 0.082],
            [-ringZ - 0.011, 0.082],
          ],
          0.024,
          0.0024
        ),
        darkMetal
      );
      root.add(mountBase);
      for (const sx of [-0.011, 0.011]) {
        for (const sz of [-0.005, 0.005]) {
          addHexScrew(root, sx, 0.121, ringZ + sz, 0.0022, 'y', steelTrim, screwSocketMat);
        }
      }
      addHexScrew(root, -0.015, 0.068, ringZ, 0.0028, '-x', steelTrim, screwSocketMat);
    }

    const scopeTube = addLatheTube(
      root,
      [
        [0.023, -0.015],
        [0.024, 0.03],
        [0.017, 0.06],
        [0.017, 0.22],
        [0.029, 0.265],
        [0.0305, 0.365],
        [0.0275, 0.37],
      ],
      darkMetal,
      32
    );
    scopeTube.position.set(0, 0.096, 0);

    const topTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.018, 18), gunmetal);
    topTurret.position.set(0, 0.118, -0.125);
    root.add(topTurret);
    const topDialRing = new THREE.Mesh(new THREE.TorusGeometry(0.0122, 0.0014, 8, 20), steelTrim);
    topDialRing.rotation.x = Math.PI * 0.5;
    topDialRing.position.set(0, 0.120, -0.125);
    root.add(topDialRing);
    addHexScrew(root, 0, 0.127, -0.125, 0.0028, 'y', steelTrim, screwSocketMat);

    const sideTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.018, 18), gunmetal);
    sideTurret.rotation.z = Math.PI * 0.5;
    sideTurret.position.set(0.022, 0.096, -0.125);
    root.add(sideTurret);
    addHexScrew(root, 0.031, 0.096, -0.125, 0.0026, 'x', steelTrim, screwSocketMat);

    const parallaxTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.015, 16), gunmetal);
    parallaxTurret.rotation.z = Math.PI * 0.5;
    parallaxTurret.position.set(-0.021, 0.096, -0.125);
    root.add(parallaxTurret);
    addHexScrew(root, -0.029, 0.096, -0.125, 0.0024, '-x', steelTrim, screwSocketMat);

    const zoomRing = new THREE.Mesh(new THREE.TorusGeometry(0.0245, 0.0032, 10, 26), gunmetal);
    zoomRing.position.set(0, 0.096, -0.025);
    root.add(zoomRing);
    const throwLever = new THREE.Mesh(new THREE.CapsuleGeometry(0.0028, 0.014, 6, 8), steelTrim);
    throwLever.rotation.z = -0.7;
    throwLever.position.set(0.026, 0.106, -0.025);
    root.add(throwLever);

    // Lentes esféricas côncavas/convexas perfeitamente circulares com anel anti-reflexo
    addCircularOpticalLens(root, 0.0205, 0.013, 0.096, false, darkMetal, scopeGlassMat);
    addCircularOpticalLens(root, 0.0265, -0.366, 0.096, true, darkMetal, scopeGlassMat);

    muzzlePoint.position.set(0, 0.026, -0.934);
    ejectPos.set(0.034, 0.038, -0.12);
    leftGripAnchor.set(-0.008, -0.042, -0.35);
    rightGripAnchor.set(0.015, -0.048, -0.042);
    adsPose = { x: 0.0, y: -0.096, z: -0.29, rx: 0, ry: 0 };

  // ===========================================================================
  // 4. DESERT EAGLE MARK XIX .50 AE — Cano fixo poligonal massivo com trilho
  //    Weaver, bloco de gás inferior, caneluras laterais, meio-slide traseiro
  //    recuando, ferrolho rotativo exposto, cão esqueleto e punho Hogue
  // ===========================================================================
  } else if (spec.id === 'deagle') {
    const hasSkin = skin.numericId > 1;
    const deagleSilverMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.20, metalness: 0.94 });
    const deagleBodyMat = hasSkin ? skinMat : deagleSilverMat;
    if (hasSkin) sideSkinnedMats.push(deagleBodyMat);
    const safetyRedDotMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const safetyWhiteDotMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

    // Conjunto massivo do cano fixo poligonal Mark XIX (z = -0.145 a -0.356)
    const barrelShroudGeo = createExtrudedProfile(
      [
        [0.146, 0.012],
        [0.146, 0.052],
        [0.158, 0.055],
        [0.332, 0.055],
        [0.356, 0.036],
        [0.356, 0.008],
        [0.146, 0.008],
      ],
      0.038,
      0.0064
    );
    root.add(new THREE.Mesh(barrelShroudGeo, deagleBodyMat));

    // Trilho Weaver superior integrado de 2 fendas + mira frontal em rampa com ponto verde trítio
    addPicatinnyTeeth(root, 0.165, 0.326, 0.057, 0.022, darkMetal, 0.022);
    const frontRamp = new THREE.Mesh(
      createExtrudedProfile(
        [
          [0.312, 0.056],
          [0.334, 0.056],
          [0.328, 0.071],
          [0.320, 0.071],
        ],
        0.007,
        0.0014
      ),
      darkMetal
    );
    root.add(frontRamp);
    const frontDot = new THREE.Mesh(new THREE.SphereGeometry(0.0024, 10, 10), tritiumMat);
    frontDot.position.set(0, 0.067, -0.321);
    root.add(frontDot);

    // Cilindro de gás e bloco inferior sob o cano fixo (característica mecânica da Desert Eagle!)
    const gasBlockTube = addLatheTube(
      root,
      [
        [0.0085, 0.148],
        [0.0095, 0.318],
        [0.0115, 0.326],
        [0.0075, 0.340],
      ],
      gunmetal,
      18
    );
    gasBlockTube.position.set(0, 0.009, 0);

    // Caneluras / rebaixos usinados nas duas laterais do cano + placas laterais chanfradas com parafusos
    for (const sx of [-1, 1]) {
      const flute = new THREE.Mesh(createChamferedBlock(0.004, 0.011, 0.132, 0.0014, 2), darkMetal);
      flute.position.set(sx * 0.0215, 0.044, -0.244);
      root.add(flute);
    }
    addSculptedSidePlates(
      root,
      [
        [0.154, 0.014],
        [0.154, 0.039],
        [0.324, 0.039],
        [0.338, 0.014],
      ],
      0.0222,
      deagleBodyMat,
      steelTrim,
      screwSocketMat,
      [
        [0.172, 0.026],
        [0.312, 0.026],
      ]
    );

    // Janela superior aberta de ejeção + cabeçote rotativo do ferrolho com ressaltos + munição .50 AE latão
    const openEjectionDeck = new THREE.Mesh(createChamferedBlock(0.024, 0.010, 0.050, 0.0018, 2), darkMetal);
    openEjectionDeck.position.set(0, 0.036, -0.156);
    root.add(openEjectionDeck);
    const rotaryBoltHead = new THREE.Mesh(new THREE.CylinderGeometry(0.0078, 0.0078, 0.024, 8), steelTrim);
    rotaryBoltHead.rotation.x = Math.PI * 0.5;
    rotaryBoltHead.position.set(0, 0.038, -0.158);
    root.add(rotaryBoltHead);
    const aeRound = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.022, 12), brassMat);
    aeRound.rotation.x = Math.PI * 0.5;
    aeRound.position.set(0.006, 0.032, -0.162);
    root.add(aeRound);

    // MEIO-SLIDE TRASEIRO RECIPROCANTE (`boltMesh`: z = -0.012 a -0.145)
    const slideGroup = new THREE.Group();
    slideGroup.name = 'weapon_bolt';
    const rearSlideGeo = createExtrudedProfile(
      [
        [0.010, 0.014],
        [0.010, 0.052],
        [0.024, 0.055],
        [0.142, 0.055],
        [0.142, 0.014],
      ],
      0.038,
      0.0060
    );
    slideGroup.add(new THREE.Mesh(rearSlideGeo, deagleBodyMat));
    // 9 ranhuras inclinadas traseiras de engatilhamento
    for (let i = 0; i < 9; i++) {
      const rib = new THREE.Mesh(createChamferedBlock(0.0415, 0.026, 0.0032, 0.0010, 2), darkMetal);
      rib.position.set(0, 0.032, -(0.034 + i * 0.0072));
      rib.rotation.x = 0.28;
      slideGroup.add(rib);
    }
    // Extrator externo no lado direito do meio-slide com pino
    const deagleExtractor = new THREE.Mesh(createChamferedBlock(0.005, 0.006, 0.028, 0.0012, 2), gunmetal);
    deagleExtractor.position.set(0.021, 0.038, -0.126);
    slideGroup.add(deagleExtractor);
    addHexScrew(slideGroup, 0.023, 0.038, -0.118, 0.0018, 'x', steelTrim, screwSocketMat);

    // Trava ambidestra em forma de gota nos dois lados com pinos e pontos vermelho/branco
    for (const sx of [-1, 1]) {
      const safetyPaddle = new THREE.Mesh(
        createExtrudedProfile(
          [
            [0.022, 0.034],
            [0.054, 0.041],
            [0.058, 0.032],
            [0.026, 0.028],
          ],
          0.005,
          0.0016
        ),
        gunmetal
      );
      safetyPaddle.position.set(sx * 0.0225, 0, 0);
      slideGroup.add(safetyPaddle);
      addHexScrew(slideGroup, sx * 0.0245, 0.035, -0.048, 0.0022, sx > 0 ? 'x' : '-x', steelTrim, screwSocketMat);
      const rDot = new THREE.Mesh(new THREE.SphereGeometry(0.0018, 8, 8), safetyRedDotMat);
      rDot.position.set(sx * 0.0225, 0.044, -0.030);
      slideGroup.add(rDot);
      const wDot = new THREE.Mesh(new THREE.SphereGeometry(0.0018, 8, 8), safetyWhiteDotMat);
      wDot.position.set(sx * 0.0225, 0.045, -0.056);
      slideGroup.add(wDot);
    }

    // Alça de mira combate traseira (3 pontos trítio)
    const deagleRearSight = new THREE.Mesh(
      createExtrudedProfile(
        [
          [0.026, 0.055],
          [0.044, 0.055],
          [0.042, 0.068],
          [0.028, 0.068],
        ],
        0.026,
        0.0020
      ),
      darkMetal
    );
    slideGroup.add(deagleRearSight);
    for (const dx of [-0.0055, 0.0055]) {
      const rTrit = new THREE.Mesh(new THREE.SphereGeometry(0.0018, 8, 8), tritiumMat);
      rTrit.position.set(dx, 0.064, -0.027);
      slideGroup.add(rTrit);
    }

    root.add(slideGroup);
    boltMesh = slideGroup;

    // Armação robusta de aço + guarda-mato quadrado com gancho frontal + trava rotativa de desmontagem
    const frameGeo = createExtrudedProfile(
      [
        [-0.008, 0.004],
        [0.024, 0.015],
        [0.348, 0.015],
        [0.348, -0.005],
        [0.145, -0.005],
        [0.040, -0.006],
      ],
      0.033,
      0.0046
    );
    root.add(new THREE.Mesh(frameGeo, deagleBodyMat));

    // Trava rotativa de desmontagem no lado esquerdo + retém longo do slide
    const takedownLatch = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.006, 14), darkMetal);
    takedownLatch.rotation.z = Math.PI * 0.5;
    takedownLatch.position.set(-0.020, 0.005, -0.184);
    root.add(takedownLatch);
    const takedownArm = new THREE.Mesh(createChamferedBlock(0.004, 0.005, 0.018, 0.0012, 2), darkMetal);
    takedownArm.position.set(-0.021, 0.005, -0.175);
    root.add(takedownArm);
    const slideStop = new THREE.Mesh(createChamferedBlock(0.005, 0.006, 0.036, 0.0014, 2), darkMetal);
    slideStop.position.set(-0.0205, 0.012, -0.118);
    root.add(slideStop);
    addCrossPin(root, 0.004, -0.132, 0.038, 0.0020, steelTrim);

    // Cão esqueleto combat exposto com furo vazado
    const hammer = new THREE.Mesh(
      createExtrudedProfile(
        [
          [-0.004, 0.020],
          [0.020, 0.045],
          [0.025, 0.031],
          [0.016, 0.014],
        ],
        0.0085,
        0.0024,
        [[[0.005, 0.026], [0.015, 0.033], [0.017, 0.024], [0.008, 0.020]]]
      ),
      darkMetal
    );
    root.add(hammer);

    const tg = buildTriggerGuard(deagleBodyMat, true);
    tg.position.set(0, -0.017, -0.148);
    root.add(tg);
    triggerMesh = buildAnimatedTrigger(steelTrim, darkMetal, false);
    triggerMesh.position.set(0, -0.008, -0.142);
    root.add(triggerMesh);

    // Punho anatômico emborrachado Hogue espesso com sulcos para dedos + 2 parafusos hexagonais por lado
    const grip = buildSculptedPistolGrip(polymer, 0.118, -0.21, 0.0195);
    grip.position.set(0, -0.062, -0.080);
    root.add(grip);
    for (const sx of [-1, 1]) {
      const gripPanel = new THREE.Mesh(
        createExtrudedProfile(
          [
            [0.056, -0.020],
            [0.100, -0.020],
            [0.094, -0.110],
            [0.054, -0.110],
          ],
          0.0045,
          0.0018
        ),
        polymer
      );
      gripPanel.rotation.x = -0.21;
      gripPanel.position.set(sx * 0.0175, -0.004, -0.004);
      root.add(gripPanel);
      addHexScrew(root, sx * 0.0205, -0.044, -0.080, 0.0028, sx > 0 ? 'x' : '-x', steelTrim, screwSocketMat);
      addHexScrew(root, sx * 0.0205, -0.088, -0.070, 0.0028, sx > 0 ? 'x' : '-x', steelTrim, screwSocketMat);
    }

    // Carregador 7 tiros .50 AE em aço com chapa espessa e pinos
    magGroup.add(
      new THREE.Mesh(
        createExtrudedProfile(
          [
            [0.060, -0.020],
            [0.104, -0.020],
            [0.104, -0.124],
            [0.110, -0.129],
            [0.110, -0.137],
            [0.058, -0.137],
            [0.058, -0.129],
            [0.060, -0.124],
          ],
          0.025,
          0.0038
        ),
        darkMetal
      )
    );
    addHexScrew(magGroup, 0, -0.138, -0.084, 0.0022, '-y', steelTrim, screwSocketMat);
    magGroup.rotation.x = -0.20;
    root.add(magGroup);

    const dMuzzle = addLatheTube(root, [[0.010, 0.342], [0.012, 0.358], [0.0076, 0.358]], darkMetal, 24);
    dMuzzle.position.set(0, 0.032, 0);
    addMuzzleBore(root, 0.032, -0.358, 0.0076);
    muzzlePoint.position.set(0, 0.032, -0.365);
    ejectPos.set(0.026, 0.046, -0.158);
    rightGripAnchor.set(0.017, -0.062, -0.080);
    leftGripAnchor.set(-0.020, -0.078, -0.090);
    adsPose = { x: 0.0, y: -0.066, z: -0.25, rx: 0.005, ry: 0 };

  // ===========================================================================
  // 5. USP-S TÁTICO (HK USP-45 — Slide angular chanfrado, trava S/F com pontos
  //    vermelho/branco, alavanca paddle de carregador, trilho HK, silenciador KAC)
  // ===========================================================================
  } else if (spec.id === 'usp') {
    const safetyRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const safetyWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

    const slideGroup = new THREE.Group();
    slideGroup.name = 'weapon_bolt';
    const slideGeo = createExtrudedProfile(
      [
        [0.034, 0.014],
        [0.034, 0.048],
        [0.046, 0.053],
        [0.234, 0.053],
        [0.248, 0.044],
        [0.248, 0.014],
      ],
      0.030,
      0.0062
    );
    slideGroup.add(new THREE.Mesh(slideGeo, skinMat));
    for (let i = 0; i < 8; i++) {
      const rib = new THREE.Mesh(createChamferedBlock(0.033, 0.026, 0.003, 0.001, 2), darkMetal);
      rib.position.set(0, 0.032, -(0.046 + i * 0.0068));
      rib.rotation.x = 0.14;
      slideGroup.add(rib);
    }
    const ejPort = new THREE.Mesh(createChamferedBlock(0.016, 0.010, 0.038, 0.0014, 2), darkMetal);
    ejPort.position.set(0.009, 0.048, -0.150);
    slideGroup.add(ejPort);
    const extractor = new THREE.Mesh(createChamferedBlock(0.004, 0.005, 0.022, 0.001, 2), steelTrim);
    extractor.position.set(0.016, 0.038, -0.148);
    slideGroup.add(extractor);
    addHexScrew(slideGroup, 0.017, 0.038, -0.138, 0.0016, 'x', steelTrim, screwSocketMat);
    buildIronSightPair(slideGroup, darkMetal, tritiumMat, -0.048, -0.232, 0.053);
    for (const dx of [-0.005, 0.005]) {
      const rDot = new THREE.Mesh(new THREE.SphereGeometry(0.0016, 8, 8), tritiumMat);
      rDot.position.set(dx, 0.061, -0.040);
      slideGroup.add(rDot);
    }

    addSculptedSidePlates(
      slideGroup,
      [
        [0.096, 0.020],
        [0.096, 0.045],
        [0.232, 0.045],
        [0.238, 0.020],
      ],
      0.0178,
      skinMat,
      steelTrim,
      screwSocketMat,
      [
        [0.110, 0.031],
        [0.220, 0.031],
      ]
    );

    root.add(slideGroup);
    boltMesh = slideGroup;

    const frameGeo = createExtrudedProfile(
      [
        [0.038, -0.010],
        [0.038, 0.014],
        [0.242, 0.014],
        [0.242, -0.009],
        [0.140, -0.009],
      ],
      0.028,
      0.0044
    );
    root.add(new THREE.Mesh(frameGeo, polymer));
    for (const sx of [-0.016, 0.016]) {
      addHexScrew(root, sx, 0.005, -0.098, 0.0022, sx > 0 ? 'x' : '-x', steelTrim, screwSocketMat);
      addHexScrew(root, sx, 0.005, -0.185, 0.0022, sx > 0 ? 'x' : '-x', steelTrim, screwSocketMat);
    }

    const hammer = new THREE.Mesh(new THREE.TorusGeometry(0.0068, 0.0028, 8, 16), darkMetal);
    hammer.rotation.y = Math.PI * 0.5;
    hammer.position.set(0, 0.041, -0.026);
    root.add(hammer);
    // Trava/desarmador lateral S/F HK com pontos vermelho e branco + pino pivô
    const safety = new THREE.Mesh(createChamferedBlock(0.0055, 0.009, 0.026, 0.0014, 2), darkMetal);
    safety.position.set(-0.0175, 0.014, -0.056);
    root.add(safety);
    addHexScrew(root, -0.019, 0.014, -0.048, 0.0020, '-x', steelTrim, screwSocketMat);
    const uspRed = new THREE.Mesh(new THREE.SphereGeometry(0.0015, 8, 8), safetyRedMat);
    uspRed.position.set(-0.0165, 0.019, -0.072);
    root.add(uspRed);
    const uspWhite = new THREE.Mesh(new THREE.SphereGeometry(0.0015, 8, 8), safetyWhiteMat);
    uspWhite.position.set(-0.0165, 0.010, -0.072);
    root.add(uspWhite);

    const tg = buildTriggerGuard(polymer, true);
    tg.position.set(0, -0.015, -0.140);
    root.add(tg);
    // Alavanca paddle ambidestra de liberação do carregador HK na base do guarda-mato
    const paddleMagRel = new THREE.Mesh(createChamferedBlock(0.024, 0.008, 0.010, 0.0016, 2), darkMetal);
    paddleMagRel.position.set(0, -0.019, -0.114);
    root.add(paddleMagRel);
    triggerMesh = buildAnimatedTrigger(steelTrim, darkMetal, false);
    triggerMesh.position.set(0, -0.007, -0.132);
    root.add(triggerMesh);

    const grip = buildSculptedPistolGrip(polymer, 0.102, -0.25);
    grip.position.set(0, -0.056, -0.082);
    root.add(grip);

    magGroup.add(
      new THREE.Mesh(
        createExtrudedProfile(
          [
            [0.068, -0.018],
            [0.102, -0.018],
            [0.102, -0.112],
            [0.108, -0.118],
            [0.064, -0.118],
            [0.068, -0.112],
          ],
          0.021,
          0.0032
        ),
        darkMetal
      )
    );
    magGroup.rotation.x = -0.22;
    root.add(magGroup);

    const supMesh = addLatheTube(
      root,
      [
        [0.009, 0.242],
        [0.009, 0.262],
        [0.0175, 0.265],
        [0.0175, 0.448],
        [0.008, 0.452],
      ],
      darkMetal,
      28
    );
    supMesh.position.set(0, 0.026, 0);
    const supCollar = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0028, 10, 22), gunmetal);
    supCollar.position.set(0, 0.026, -0.264);
    root.add(supCollar);
    addMuzzleBore(root, 0.026, -0.452, 0.0068);

    muzzlePoint.position.set(0, 0.026, -0.458);
    ejectPos.set(0.022, 0.042, -0.150);
    rightGripAnchor.set(0.015, -0.056, -0.082);
    leftGripAnchor.set(-0.018, -0.072, -0.090);
    adsPose = { x: 0.0, y: -0.062, z: -0.24, rx: 0.005, ry: 0 };

  // ===========================================================================
  // 6. G22 (Glock 22 Gen5 — Slide chanfrado, pino de segurança, gatilho c/ trava)
  // ===========================================================================
  } else if (spec.id === 'g22') {
    const slideGroup = new THREE.Group();
    slideGroup.name = 'weapon_bolt';
    const slideGeo = createExtrudedProfile(
      [
        [0.034, 0.014],
        [0.034, 0.044],
        [0.042, 0.047],
        [0.236, 0.047],
        [0.248, 0.040],
        [0.248, 0.014],
      ],
      0.029,
      0.0052
    );
    slideGroup.add(new THREE.Mesh(slideGeo, skinMat));
    for (const sz of [0.052, 0.060, 0.068, 0.076, 0.084, 0.214, 0.222, 0.230, 0.238]) {
      const rib = new THREE.Mesh(createChamferedBlock(0.0325, 0.023, 0.0032, 0.001, 2), darkMetal);
      rib.position.set(0, 0.030, -sz);
      slideGroup.add(rib);
    }
    const ejPort = new THREE.Mesh(createChamferedBlock(0.014, 0.009, 0.036, 0.0015, 2), darkMetal);
    ejPort.position.set(0.009, 0.045, -0.145);
    slideGroup.add(ejPort);
    const hoodBrass = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.016, 12), brassMat);
    hoodBrass.rotation.x = Math.PI * 0.5;
    hoodBrass.position.set(0.006, 0.041, -0.145);
    slideGroup.add(hoodBrass);
    buildIronSightPair(slideGroup, darkMetal, tritiumMat, -0.046, -0.236, 0.048);

    addSculptedSidePlates(
      slideGroup,
      [
        [0.090, 0.018],
        [0.090, 0.040],
        [0.205, 0.040],
        [0.209, 0.018],
      ],
      0.0170,
      skinMat,
      steelTrim,
      screwSocketMat,
      [
        [0.105, 0.029],
        [0.194, 0.029],
      ]
    );

    root.add(slideGroup);
    boltMesh = slideGroup;

    const frameGeo = createExtrudedProfile(
      [
        [0.038, -0.008],
        [0.038, 0.014],
        [0.244, 0.014],
        [0.244, -0.006],
        [0.212, -0.006],
        [0.212, -0.002],
        [0.202, -0.002],
        [0.202, -0.006],
        [0.140, -0.006],
      ],
      0.027,
      0.0042
    );
    root.add(new THREE.Mesh(frameGeo, polymer));
    for (const sx of [-0.0155, 0.0155]) {
      addHexScrew(root, sx, 0.005, -0.095, 0.0020, sx > 0 ? 'x' : '-x', steelTrim, screwSocketMat);
      addHexScrew(root, sx, 0.005, -0.168, 0.0020, sx > 0 ? 'x' : '-x', steelTrim, screwSocketMat);
    }

    const tg = buildTriggerGuard(polymer, true);
    tg.position.set(0, -0.014, -0.135);
    root.add(tg);
    triggerMesh = buildAnimatedTrigger(darkMetal, steelTrim, true, steelTrim);
    triggerMesh.position.set(0, -0.006, -0.130);
    root.add(triggerMesh);

    const grip = buildSculptedPistolGrip(polymer, 0.098, -0.27);
    grip.position.set(0, -0.056, -0.080);
    root.add(grip);

    magGroup.add(
      new THREE.Mesh(
        createExtrudedProfile(
          [
            [0.068, -0.018],
            [0.102, -0.018],
            [0.102, -0.108],
            [0.108, -0.114],
            [0.108, -0.122],
            [0.064, -0.122],
            [0.064, -0.114],
            [0.068, -0.108],
          ],
          0.021,
          0.0032
        ),
        darkMetal
      )
    );
    magGroup.rotation.x = -0.24;
    root.add(magGroup);

    const gBarrel = addLatheTube(root, [[0.0085, 0.240], [0.0095, 0.256], [0.006, 0.256]], darkMetal, 22);
    gBarrel.position.set(0, 0.028, 0);
    addMuzzleBore(root, 0.028, -0.256, 0.0052);
    muzzlePoint.position.set(0, 0.028, -0.262);
    ejectPos.set(0.022, 0.042, -0.145);
    rightGripAnchor.set(0.015, -0.056, -0.082);
    leftGripAnchor.set(-0.018, -0.070, -0.090);
    adsPose = { x: 0.0, y: -0.059, z: -0.24, rx: 0.005, ry: 0 };

  // ===========================================================================
  // 7. MP7A1 PDW
  // ===========================================================================
  } else if (spec.id === 'mp7') {
    const bodyGeo = createExtrudedProfile(
      [
        [0.018, -0.014],
        [0.018, 0.048],
        [0.028, 0.053],
        [0.336, 0.053],
        [0.362, 0.024],
        [0.352, -0.016],
        [0.210, -0.018],
      ],
      0.038,
      0.0065
    );
    root.add(new THREE.Mesh(bodyGeo, skinMat));

    addSculptedSidePlates(
      root,
      [
        [0.032, -0.006],
        [0.032, 0.044],
        [0.328, 0.044],
        [0.342, 0.020],
        [0.332, -0.008],
      ],
      0.0215,
      skinMat,
      steelTrim,
      screwSocketMat,
      [
        [0.048, 0.018],
        [0.165, 0.018],
        [0.310, 0.018],
      ]
    );

    addPicatinnyTeeth(root, 0.030, 0.335, 0.055, 0.022, darkMetal, 0.014);
    for (const sx of [-0.023, 0.023]) {
      const sRail = new THREE.Mesh(createChamferedBlock(0.005, 0.014, 0.085, 0.0014, 2), darkMetal);
      sRail.position.set(sx, 0.022, -0.292);
      root.add(sRail);
    }
    buildIronSightPair(root, darkMetal, tritiumMat, -0.050, -0.322, 0.058);

    const sel = new THREE.Mesh(new THREE.CapsuleGeometry(0.0032, 0.014, 6, 8), steelTrim);
    sel.rotation.x = 0.9;
    sel.position.set(-0.023, 0.004, -0.105);
    root.add(sel);
    const mp7Ej = new THREE.Mesh(createChamferedBlock(0.005, 0.016, 0.038, 0.0014, 2), darkMetal);
    mp7Ej.position.set(0.023, 0.032, -0.185);
    root.add(mp7Ej);

    for (const sx of [-0.017, 0.017]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.21, 14), darkMetal);
      rod.rotation.x = Math.PI * 0.5;
      rod.position.set(sx, 0.020, 0.088);
      root.add(rod);
    }
    const stockPad = new THREE.Mesh(
      createExtrudedProfile(
        [
          [-0.205, -0.068],
          [-0.175, -0.060],
          [-0.175, 0.036],
          [-0.205, 0.038],
        ],
        0.036,
        0.0048
      ),
      polymer
    );
    root.add(stockPad);

    const grip = buildSculptedPistolGrip(polymer, 0.105, -0.14);
    grip.position.set(0, -0.056, -0.115);
    root.add(grip);

    const tg = buildTriggerGuard(polymer, true);
    tg.position.set(0, -0.018, -0.172);
    root.add(tg);
    triggerMesh = buildAnimatedTrigger(darkMetal, steelTrim, true, steelTrim);
    triggerMesh.position.set(0, -0.009, -0.166);
    root.add(triggerMesh);

    const fg = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.088, 8, 16), polymer);
    fg.position.set(0, -0.060, -0.312);
    root.add(fg);

    magGroup.add(
      new THREE.Mesh(
        createExtrudedProfile(
          [
            [0.095, -0.025],
            [0.130, -0.025],
            [0.142, -0.195],
            [0.106, -0.198],
          ],
          0.022,
          0.0036
        ),
        darkMetal
      )
    );
    root.add(magGroup);

    boltMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.024, 6, 12), gunmetal);
    boltMesh.name = 'weapon_bolt';
    boltMesh.rotation.z = Math.PI * 0.5;
    boltMesh.position.set(0, 0.040, -0.018);
    root.add(boltMesh);

    const mp7Barrel = addLatheTube(
      root,
      [
        [0.011, 0.348],
        [0.011, 0.408],
        [0.014, 0.415],
        [0.014, 0.448],
        [0.007, 0.452],
      ],
      darkMetal,
      24
    );
    mp7Barrel.position.set(0, 0.020, 0);
    addMuzzleBore(root, 0.020, -0.452, 0.0052);

    muzzlePoint.position.set(0, 0.020, -0.458);
    ejectPos.set(0.025, 0.032, -0.180);
    leftGripAnchor.set(-0.014, -0.065, -0.312);
    rightGripAnchor.set(0.015, -0.056, -0.115);
    adsPose = { x: 0.0, y: -0.068, z: -0.25, rx: 0, ry: 0 };

  // ===========================================================================
  // 8. FN P90 BULLPUP (Chassi thumbhole, carregador superior transparente, mira reflex circular)
  // ===========================================================================
  } else if (spec.id === 'p90') {
    const chassisGeo = createExtrudedProfile(
      [
        [-0.140, -0.088],
        [-0.140, 0.024],
        [0.045, 0.048],
        [0.375, 0.048],
        [0.410, 0.020],
        [0.410, -0.018],
        [0.382, -0.020],
        [0.365, -0.048],
        [0.335, -0.048],
        [0.335, -0.020],
        [0.240, -0.025],
        [0.145, -0.072],
        [0.040, -0.088],
      ],
      0.042,
      0.0082,
      [
        [
          [-0.030, -0.052],
          [0.065, -0.052],
          [0.082, 0.004],
          [-0.015, 0.004],
        ],
        [
          [0.175, -0.045],
          [0.245, -0.045],
          [0.258, 0.008],
          [0.185, 0.008],
        ],
      ]
    );
    root.add(new THREE.Mesh(chassisGeo, skinMat));

    addSculptedSidePlates(
      root,
      [
        [-0.120, -0.065],
        [-0.120, 0.016],
        [0.035, 0.038],
        [0.360, 0.038],
        [0.372, 0.012],
        [0.155, -0.052],
      ],
      0.0245,
      skinMat,
      steelTrim,
      screwSocketMat,
      [
        [-0.095, -0.015],
        [0.050, 0.022],
        [0.160, 0.022],
        [0.330, 0.022],
      ]
    );

    triggerMesh = buildAnimatedTrigger(darkMetal, steelTrim, false);
    triggerMesh.position.set(0, -0.002, -0.232);
    root.add(triggerMesh);

    const bridgeGeo = createExtrudedProfile(
      [
        [0.205, 0.046],
        [0.245, 0.095],
        [0.375, 0.095],
        [0.392, 0.046],
      ],
      0.024,
      0.0038,
      [
        [
          [0.238, 0.054],
          [0.358, 0.054],
          [0.366, 0.080],
          [0.248, 0.080],
        ],
      ]
    );
    root.add(new THREE.Mesh(bridgeGeo, darkMetal));
    addPicatinnyTeeth(root, 0.245, 0.372, 0.097, 0.020, darkMetal, 0.014);
    const ringSight = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0030, 12, 24), gunmetal);
    ringSight.position.set(0, 0.112, -0.308);
    root.add(ringSight);
    addCircularOpticalLens(root, 0.0105, -0.308, 0.112, false, darkMetal, reflexGlassMat);

    const magBody = new THREE.Mesh(
      createExtrudedProfile(
        [
          [0.042, 0.050],
          [0.352, 0.050],
          [0.352, 0.072],
          [0.042, 0.072],
        ],
        0.038,
        0.0042
      ),
      amberMagMat
    );
    magGroup.add(magBody);
    for (let b = 0; b < 14; b++) {
      const round = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.028, 10), brassMat);
      round.rotation.z = Math.PI * 0.5;
      round.position.set(0, 0.061, -(0.065 + b * 0.019));
      magGroup.add(round);
    }
    root.add(magGroup);

    boltMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.024, 6, 12), gunmetal);
    boltMesh.name = 'weapon_bolt';
    boltMesh.rotation.z = Math.PI * 0.5;
    boltMesh.position.set(0.028, 0.028, -0.310);
    root.add(boltMesh);

    const p90Barrel = addLatheTube(
      root,
      [
        [0.012, 0.405],
        [0.012, 0.450],
        [0.016, 0.458],
        [0.016, 0.494],
        [0.008, 0.498],
      ],
      darkMetal,
      24
    );
    p90Barrel.position.set(0, 0.016, 0);
    addMuzzleBore(root, 0.016, -0.498, 0.0062);

    muzzlePoint.position.set(0, 0.016, -0.504);
    ejectPos.set(0.026, 0.024, -0.180);
    leftGripAnchor.set(-0.012, -0.050, -0.285);
    rightGripAnchor.set(0.015, -0.046, -0.135);
    adsPose = { x: 0.0, y: -0.112, z: -0.26, rx: 0, ry: 0 };

  // ===========================================================================
  // 9. SM1014 / BENELLI M4 (Escopeta tática)
  // ===========================================================================
  } else if (spec.id === 'sm1014') {
    const bufferTube = addLatheTube(root, [[0.013, -0.235], [0.013, 0.015]], darkMetal, 20);
    bufferTube.position.set(0, -0.022, 0);
    const cheekRest = new THREE.Mesh(
      createExtrudedProfile(
        [
          [-0.225, -0.006],
          [-0.085, 0.010],
          [-0.085, 0.032],
          [-0.225, 0.026],
        ],
        0.040,
        0.006
      ),
      polymer
    );
    root.add(cheekRest);
    const buttpad = new THREE.Mesh(
      createExtrudedProfile(
        [
          [-0.258, -0.082],
          [-0.232, -0.078],
          [-0.228, 0.026],
          [-0.258, 0.026],
        ],
        0.042,
        0.006
      ),
      polymer
    );
    root.add(buttpad);
    addHexScrew(root, 0, -0.004, 0.258, 0.0026, 'z', steelTrim, screwSocketMat);
    addHexScrew(root, 0, -0.062, 0.258, 0.0026, 'z', steelTrim, screwSocketMat);

    const bodyGeo = createExtrudedProfile(
      [
        [-0.015, -0.024],
        [-0.015, 0.038],
        [0.0, 0.044],
        [0.310, 0.044],
        [0.320, -0.014],
        [0.015, -0.022],
      ],
      0.040,
      0.0072
    );
    root.add(new THREE.Mesh(bodyGeo, skinMat));

    addSculptedSidePlates(
      root,
      [
        [0.005, -0.014],
        [0.005, 0.036],
        [0.295, 0.036],
        [0.302, -0.008],
      ],
      0.0235,
      skinMat,
      steelTrim,
      screwSocketMat,
      [
        [0.030, 0.012],
        [0.125, -0.002],
        [0.270, 0.012],
      ]
    );

    addPicatinnyTeeth(root, 0.045, 0.255, 0.047, 0.022, darkMetal, 0.014);

    const portRecess = new THREE.Mesh(createChamferedBlock(0.012, 0.020, 0.072, 0.002, 2), darkMetal);
    portRecess.position.set(0.020, 0.022, -0.190);
    root.add(portRecess);
    const releaseBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.006, 14), steelTrim);
    releaseBtn.rotation.z = Math.PI * 0.5;
    releaseBtn.position.set(0.026, 0.004, -0.165);
    root.add(releaseBtn);

    const ghostRing = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0032, 10, 20), darkMetal);
    ghostRing.position.set(0, 0.056, -0.040);
    root.add(ghostRing);
    const frontPost = new THREE.Mesh(
      createExtrudedProfile(
        [
          [0.695, 0.036],
          [0.728, 0.036],
          [0.718, 0.064],
          [0.704, 0.064],
        ],
        0.016,
        0.0028
      ),
      darkMetal
    );
    root.add(frontPost);
    const frontDot = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 8, 8), tritiumMat);
    frontDot.position.set(0, 0.058, -0.710);
    root.add(frontDot);

    const grip = buildSculptedPistolGrip(polymer, 0.105, -0.18);
    grip.position.set(0, -0.056, -0.036);
    root.add(grip);

    const tg = buildTriggerGuard(darkMetal, false);
    tg.position.set(0, -0.018, -0.095);
    root.add(tg);
    triggerMesh = buildAnimatedTrigger(steelTrim, darkMetal, false);
    triggerMesh.position.set(0, -0.010, -0.090);
    root.add(triggerMesh);

    addRibbedCylHandguard(root, 0.315, 0.515, 0.025, 11, polymer, darkMetal);

    const topBarrel = addLatheTube(root, [[0.014, 0.312], [0.014, 0.755], [0.017, 0.762]], darkMetal, 26);
    topBarrel.position.set(0, 0.025, 0);
    addMuzzleBore(root, 0.025, -0.762, 0.0095);
    const magTube = addLatheTube(root, [[0.0125, 0.515], [0.0125, 0.725], [0.0145, 0.742], [0.006, 0.748]], gunmetal, 22);
    magTube.position.set(0, -0.006, 0);
    const clamp = new THREE.Mesh(createChamferedBlock(0.024, 0.048, 0.020, 0.0038, 2), darkMetal);
    clamp.position.set(0, 0.010, -0.680);
    root.add(clamp);
    addHexScrew(root, 0.014, 0.010, -0.680, 0.0024, 'x', steelTrim, screwSocketMat);
    addHexScrew(root, -0.014, 0.010, -0.680, 0.0024, '-x', steelTrim, screwSocketMat);

    const shellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.042, 12), shellRedMat);
    shellBody.rotation.x = Math.PI * 0.5;
    shellBody.position.set(0, -0.014, -0.195);
    magGroup.add(shellBody);
    const shellBrass = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.016, 12), brassMat);
    shellBrass.rotation.x = Math.PI * 0.5;
    shellBrass.position.set(0, -0.014, -0.170);
    magGroup.add(shellBrass);
    root.add(magGroup);

    boltMesh = new THREE.Group();
    boltMesh.name = 'weapon_bolt';
    boltMesh.position.set(0.022, 0.022, -0.190);
    const smBoltHandle = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.024, 6, 12), gunmetal);
    smBoltHandle.rotation.z = Math.PI * 0.5;
    smBoltHandle.position.x = 0.008;
    boltMesh.add(smBoltHandle);
    const smCarrier = new THREE.Mesh(createChamferedBlock(0.006, 0.015, 0.054, 0.0015, 2), steelTrim);
    boltMesh.add(smCarrier);
    root.add(boltMesh);

    muzzlePoint.position.set(0, 0.025, -0.768);
    ejectPos.set(0.026, 0.026, -0.185);
    leftGripAnchor.set(-0.008, -0.036, -0.42);
    rightGripAnchor.set(0.015, -0.056, -0.038);
    adsPose = { x: 0.0, y: -0.057, z: -0.27, rx: 0, ry: 0 };
  }

  // Normaliza UVs apenas para armas procedurais (nunca sobrescreve UVs do ak_47.glb)
  if (spec.id !== 'ak47') {
    applyUnifiedWeaponSkinUVs(root, sideSkinnedMats);
  }

  let isDisposed = false;

  // Instancia ak_47.glb via SkeletonUtils.clone com AnimationMixer isolado por cópia
  if (spec.id === 'ak47' && AK47_GLB_CONFIG.enabled) {
    const viewMode = options.viewMode || 'firstPerson';
    const hasCustomSkin = skin.numericId > 0;
    const attachAk47Glb = (gltfData) => {
      if (!gltfData?.scene || isDisposed || root.userData?._disposed || akGlbController) return false;
      if (akFallbackGroup) {
        if (akFallbackGroup.parent) akFallbackGroup.parent.remove(akFallbackGroup);
        try { disposeObject3D(akFallbackGroup); } catch {}
        akFallbackGroup = null;
      }
      const ctrl = instantiateAk47Glb(gltfData, viewMode, skinMat, hasCustomSkin);
      akGlbController = ctrl;
      root.add(ctrl.instance);

      const align = gltfData.alignment;
      const sc = ctrl.instance.scale.x || 1;
      const off = ctrl.instance.position;
      if (align?.muzzlePos) muzzlePoint.position.copy(align.muzzlePos).multiplyScalar(sc).add(off);
      if (align?.rightGripAnchor) rightGripAnchor.copy(align.rightGripAnchor).multiplyScalar(sc).add(off);
      if (align?.leftGripAnchor) leftGripAnchor.copy(align.leftGripAnchor).multiplyScalar(sc).add(off);

      root.userData.ak47GlbLoaded = true;
      root.userData.ak47GlbNode = ctrl.instance;
      root.userData.rightGripAnchor = rightGripAnchor.clone();
      root.userData.leftGripAnchor = leftGripAnchor.clone();

      if (viewMode === 'firstPerson') {
        ctrl.triggerDraw();
      }
      for (const cb of onModelMountedCallbacks) {
        try { cb(root); } catch {}
      }
      return true;
    };

    if (_ak47GlbCache?.scene) {
      attachAk47Glb(_ak47GlbCache);
    } else {
      unsubAk47Ready = onAk47GlbReady((gltfData) => {
        attachAk47Glb(gltfData);
      });
      preloadAk47Glb();
    }
  }

  // Módulo físico StatTrak 3D na lateral esquerda do receptor quando equipado
  if (isStatTrack) {
    const stBoxGeo = createExtrudedProfile(
      [
        [0.12, 0.010],
        [0.18, 0.010],
        [0.18, 0.036],
        [0.12, 0.036],
      ],
      0.008,
      0.0022
    );
    const stBox = new THREE.Mesh(stBoxGeo, darkMetal);
    stBox.position.set(-0.0255, 0.004, 0);
    root.add(stBox);

    const stScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.052, 0.022),
      new THREE.MeshBasicMaterial({ map: createStatTrackBadgeTexture(statCount) })
    );
    stScreen.position.set(-0.0308, 0.023, -0.15);
    stScreen.rotation.y = -Math.PI * 0.5;
    root.add(stScreen);
  }

  // Muzzle point & muzzle flash
  root.add(muzzlePoint);
  const muzzleFlash = new THREE.Mesh(
    new THREE.ConeGeometry(0.048, 0.14, 14),
    new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.9,
    })
  );
  muzzleFlash.rotation.x = -Math.PI * 0.5;
  muzzleFlash.visible = false;
  muzzlePoint.add(muzzleFlash);

  const COCK_PRESETS = {
    ak47: {
      type: 'right_side_hook',
      handleLocal: new THREE.Vector3(0.042, 0.024, -0.175),
      pullVec: new THREE.Vector3(0, 0, 0.064),
      boltTravel: 0.064,
      wristPitch: -0.18,
      wristYaw: -0.35,
      wristRoll: 0.45,
      drawDuration: 0.56,
    },
    m4a1: {
      type: 'rear_t_handle',
      handleLocal: new THREE.Vector3(-0.018, 0.042, 0.008),
      pullVec: new THREE.Vector3(0, 0, 0.062),
      boltTravel: 0.062,
      wristPitch: 0.24,
      wristYaw: 0.16,
      wristRoll: 0.22,
      drawDuration: 0.52,
    },
    m16: {
      type: 'rear_t_handle',
      handleLocal: new THREE.Vector3(-0.018, 0.042, 0.008),
      pullVec: new THREE.Vector3(0, 0, 0.062),
      boltTravel: 0.062,
      wristPitch: 0.24,
      wristYaw: 0.16,
      wristRoll: 0.22,
      drawDuration: 0.54,
    },
    awm: {
      type: 'bolt_lift_pull',
      handleLocal: new THREE.Vector3(0.052, 0.012, -0.042),
      pullVec: new THREE.Vector3(0, 0.012, 0.068),
      boltTravel: 0.068,
      rotZ: 0.72,
      wristPitch: -0.22,
      wristYaw: -0.28,
      wristRoll: 0.42,
      drawDuration: 0.62,
    },
    deagle: {
      type: 'pistol_slide',
      handleLocal: new THREE.Vector3(-0.018, 0.036, -0.058),
      pullVec: new THREE.Vector3(0, 0, 0.048),
      boltTravel: 0.048,
      wristPitch: 0.16,
      wristYaw: 0.18,
      wristRoll: 0.12,
      drawDuration: 0.46,
    },
    usp: {
      type: 'pistol_slide',
      handleLocal: new THREE.Vector3(-0.016, 0.036, -0.068),
      pullVec: new THREE.Vector3(0, 0, 0.042),
      boltTravel: 0.042,
      wristPitch: 0.14,
      wristYaw: 0.18,
      wristRoll: 0.10,
      drawDuration: 0.44,
    },
    g22: {
      type: 'pistol_slide',
      handleLocal: new THREE.Vector3(-0.016, 0.034, -0.068),
      pullVec: new THREE.Vector3(0, 0, 0.040),
      boltTravel: 0.040,
      wristPitch: 0.14,
      wristYaw: 0.18,
      wristRoll: 0.10,
      drawDuration: 0.42,
    },
    mp7: {
      type: 'rear_t_handle',
      handleLocal: new THREE.Vector3(-0.016, 0.040, -0.014),
      pullVec: new THREE.Vector3(0, 0, 0.052),
      boltTravel: 0.052,
      wristPitch: 0.22,
      wristYaw: 0.14,
      wristRoll: 0.18,
      drawDuration: 0.46,
    },
    p90: {
      type: 'left_side_knob',
      handleLocal: new THREE.Vector3(-0.022, 0.028, -0.305),
      pullVec: new THREE.Vector3(0, 0, 0.048),
      boltTravel: 0.048,
      wristPitch: 0.08,
      wristYaw: 0.20,
      wristRoll: 0.20,
      drawDuration: 0.48,
    },
    sm1014: {
      type: 'right_side_hook',
      handleLocal: new THREE.Vector3(0.030, 0.022, -0.186),
      pullVec: new THREE.Vector3(0, 0, 0.058),
      boltTravel: 0.058,
      wristPitch: -0.16,
      wristYaw: -0.32,
      wristRoll: 0.40,
      drawDuration: 0.54,
    },
  };

  const cockConfig = COCK_PRESETS[spec.id] || COCK_PRESETS.ak47;
  const gripFingerConfig = isPistol
    ? {
        right: { thumb: 0.86, indexIdle: 0.36, indexFire: 0.94, middle: 0.94, ring: 0.96, pinky: 0.96 },
        left: { thumb: 0.84, index: 0.86, middle: 0.90, ring: 0.92, pinky: 0.92 },
        pinch: { thumb: 0.78, index: 0.72, middle: 0.80, ring: 0.88, pinky: 0.92, thumbSpread: 0.35 },
      }
    : {
        right: { thumb: 0.88, indexIdle: 0.38, indexFire: 0.96, middle: 0.94, ring: 0.96, pinky: 0.96 },
        left: { thumb: 0.72, index: 0.76, middle: 0.84, ring: 0.86, pinky: 0.88, thumbSpread: 0.35 },
        pinch: { thumb: 0.76, index: 0.78, middle: 0.82, ring: 0.88, pinky: 0.92, thumbSpread: 0.38 },
      };

  return {
    mesh: root,
    spec,
    skin,
    muzzlePoint,
    muzzleFlash,
    magGroup,
    triggerMesh,
    boltMesh,
    boltRestPos: boltMesh ? boltMesh.position.clone() : new THREE.Vector3(),
    handMode,
    rightGripAnchor,
    leftGripAnchor,
    ejectPos,
    adsPose,
    cockConfig,
    gripFingerConfig,
    isAk47Glb: spec.id === 'ak47',
    hasActiveGlbMixer: () => Boolean(akGlbController?.mixer),
    triggerShoot: () => akGlbController?.triggerShoot?.(),
    triggerReload: (dur = null) => akGlbController?.triggerReload?.(dur ?? spec.reloadTime),
    triggerDraw: () => akGlbController?.triggerDraw?.(),
    triggerInspect: () => akGlbController?.triggerInspect?.(),
    getReloadLeftHandTarget: (progress) => akGlbController?.getReloadLeftHandTarget?.(progress) || null,
    updateAnimation: (dt) => akGlbController?.updateAnimation?.(dt),
    onModelMounted: (cb) => {
      if (typeof cb !== 'function') return () => {};
      if (akGlbController) {
        try { cb(root); } catch {}
        return () => {};
      }
      onModelMountedCallbacks.add(cb);
      return () => onModelMountedCallbacks.delete(cb);
    },
    dispose() {
      isDisposed = true;
      root.userData._disposed = true;
      try { unsubAk47Ready?.(); } catch {}
      onModelMountedCallbacks.clear();
      try { akGlbController?.dispose?.(); } catch {}
      akGlbController = null;
      disposeObject3D(root);
    },
  };
}

/**
 * ============================================================================
 * SISTEMA DE BALÍSTICA, RECUO, GATILHO E FERROLHO ANIMADOS
 * ============================================================================
 */
export class TacticalBallisticsController {
  constructor(scene, { onHitTarget = null, onAmmoChange = null } = {}) {
    this.scene = scene;
    this.onHitTarget = onHitTarget;
    this.onAmmoChange = onAmmoChange;

    this.activeWeaponRig = null;
    this.ammoInMag = 30;
    this.cooldown = 0;
    this.isReloading = false;
    this.reloadTimer = 0;

    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.recoilZ = 0;
    this.triggerPull = 0;
    this.boltKick = 0;
    this.boltCycleTimer = 0;
    this._boltAnimActive = false;
    this.flashTimer = 0;
    this.tracers = [];
  }

  equipWeapon(weaponRig, { clip = null } = {}) {
    this.activeWeaponRig = weaponRig || null;
    const magSize = weaponRig?.spec?.magSize ?? 30;
    this.ammoInMag = typeof clip === 'number' ? Math.max(0, Math.min(magSize, clip)) : magSize;
    this.cooldown = 0;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.recoilZ = 0;
    this.triggerPull = 0;
    this.boltKick = 0;
    this.boltCycleTimer = 0;

    this.activeWeaponRig?.triggerDraw?.();

    if (this.onAmmoChange && weaponRig) {
      this.onAmmoChange(this.ammoInMag, magSize, false);
    }
  }

  reload() {
    if (!this.activeWeaponRig || this.isReloading) return;
    const magSize = this.activeWeaponRig.spec.magSize;
    if (this.ammoInMag >= magSize) return;

    this.isReloading = true;
    this.reloadTimer = this.activeWeaponRig.spec.reloadTime;
    this.activeWeaponRig.triggerReload?.(this.reloadTimer);
    if (this.onAmmoChange) {
      this.onAmmoChange(this.ammoInMag, magSize, true);
    }
  }

  fire({
    origin,
    direction,
    isAds = false,
    colliders = [],
    targets = [],
    shooterHeightY = 0,
    raycastWorldFn = null,
  }) {
    if (!this.activeWeaponRig || this.isReloading || this.cooldown > 0) {
      return { fired: false, reason: this.isReloading ? 'reloading' : 'cooldown' };
    }

    if (this.ammoInMag <= 0) {
      this.reload();
      return { fired: false, reason: 'empty' };
    }

    const spec = this.activeWeaponRig.spec;
    this.ammoInMag -= 1;
    this.cooldown = spec.fireRate;

    const spread = isAds ? spec.spreadAds : spec.spreadHip;
    const dir = direction
      .clone()
      .add(
        new THREE.Vector3(
          (Math.random() - 0.5) * spread,
          (Math.random() - 0.5) * spread,
          (Math.random() - 0.5) * spread
        )
      )
      .normalize();

    this.recoilPitch = Math.min(0.35, this.recoilPitch + spec.recoilKick.pitch);
    this.recoilYaw += (Math.random() - 0.5) * 2 * spec.recoilKick.yaw;
    this.recoilZ = Math.min(0.28, this.recoilZ + spec.recoilKick.zKick);

    // Aciona mecânica real de disparo: gatilho vai para trás e ferrolho/slide cicla
    this.triggerPull = 1.0;
    this.boltKick = 1.0;
    this.activeWeaponRig.triggerShoot?.();
    if (spec.id === 'awm') {
      this.boltCycleTimer = Math.min(0.85, spec.fireRate * 0.65);
    }

    if (this.activeWeaponRig.muzzleFlash) {
      this.activeWeaponRig.muzzleFlash.visible = true;
      this.activeWeaponRig.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
      this.flashTimer = 0.045;
    }

    const maxRange = 160;
    let hitDist = maxRange;
    let hitPoint = origin.clone().addScaledVector(dir, maxRange);
    let hitColliderTag = null;

    if (typeof raycastWorldFn === 'function') {
      const worldHit = raycastWorldFn(origin, dir, hitDist, shooterHeightY);
      if (worldHit && worldHit.distance > 0.05 && worldHit.distance < hitDist) {
        hitDist = worldHit.distance;
        hitPoint = worldHit.point ? worldHit.point.clone() : origin.clone().addScaledVector(dir, hitDist);
        hitColliderTag = worldHit.tag || 'wall';
      }
    }

    const rayList = colliders._rayGridQuery
      ? colliders._rayGridQuery(origin.x, origin.z, dir.x, dir.z, hitDist)
      : colliders;
    const glbWorldActive = typeof raycastWorldFn === 'function';
    for (const c of rayList) {
      if (c.tag === 'target') continue;
      if (glbWorldActive && c.tag !== 'barrier' && c.tag !== 'wingman_block') continue;
      if (shooterHeightY >= c.maxY - 0.15 && dir.y < 0.05) continue;

      const t = this._intersectRayCollider(origin, dir, c);
      if (t !== null && t > 0.05 && t < hitDist) {
        hitDist = t;
        hitPoint = origin.clone().addScaledVector(dir, t);
        hitColliderTag = c.tag || 'wall';
      }
    }

    let hitTargetResult = null;
    for (const target of targets) {
      const pos = target?.position || target?.pos;
      const isDead = target?.isDead ?? (target?.alive === false);
      if (!target || isDead || !pos) continue;
      const box = {
        minX: pos.x - (target.radius || 0.45),
        maxX: pos.x + (target.radius || 0.45),
        minY: pos.y,
        maxY: pos.y + (target.height || 1.8),
        minZ: pos.z - (target.radius || 0.45),
        maxZ: pos.z + (target.radius || 0.45),
      };
      const t = this._intersectRayAABB(origin, dir, box);
      if (t !== null && t > 0.05 && t < hitDist) {
        hitDist = t;
        hitPoint = origin.clone().addScaledVector(dir, t);
        const headY = pos.y + (target.height || 1.8) * 0.78;
        const isHeadshot = hitPoint.y >= headY;
        const dmg = Math.round(spec.damage * (isHeadshot ? spec.headshotMultiplier : 1));
        hitTargetResult = {
          target,
          damage: dmg,
          isHeadshot,
          hitPoint,
        };
      }
    }

    const startPos = new THREE.Vector3();
    if (this.activeWeaponRig.muzzlePoint) {
      this.activeWeaponRig.muzzlePoint.updateWorldMatrix(true, false);
      this.activeWeaponRig.muzzlePoint.getWorldPosition(startPos);
      if (startPos.distanceToSquared(origin) > 4.0) {
        const upVec = new THREE.Vector3(0, 1, 0);
        const fwd = dir.clone().normalize();
        const right = new THREE.Vector3().crossVectors(fwd, upVec);
        if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
        else right.normalize();
        const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
        startPos
          .copy(origin)
          .addScaledVector(right, 0.16)
          .addScaledVector(up, -0.09)
          .addScaledVector(fwd, 0.62);
      }
    } else {
      startPos.copy(origin);
    }
    this._spawnTracer(startPos, hitPoint);

    if (hitTargetResult && this.onHitTarget) {
      this.onHitTarget(hitTargetResult);
    }

    if (this.onAmmoChange) {
      this.onAmmoChange(this.ammoInMag, spec.magSize, false);
    }

    if (this.ammoInMag === 0) {
      this.reload();
    }

    return {
      fired: true,
      hitPoint,
      hitColliderTag,
      hitTarget: hitTargetResult,
      recoilDelta: {
        pitch: spec.recoilKick.pitch,
        yaw: (Math.random() - 0.5) * spec.recoilKick.yaw,
      },
    };
  }

  update(dt) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.05);
    this.activeWeaponRig?.updateAnimation?.(safeDt);

    if (this.cooldown > 0) {
      this.cooldown = Math.max(0, this.cooldown - safeDt);
    }

    if (this.flashTimer > 0) {
      this.flashTimer -= safeDt;
      if (this.flashTimer <= 0 && this.activeWeaponRig?.muzzleFlash) {
        this.activeWeaponRig.muzzleFlash.visible = false;
      }
    }

    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        this.ammoInMag = this.activeWeaponRig.spec.magSize;
        if (this.activeWeaponRig?.magGroup) {
          this.activeWeaponRig.magGroup.position.set(0, 0, 0);
          this.activeWeaponRig.magGroup.visible = true;
        }
        if (this.onAmmoChange) {
          this.onAmmoChange(this.ammoInMag, this.activeWeaponRig.spec.magSize, false);
        }
      }
    }

    // Recuperação suave do recuo
    const recoverSpeed = Math.min(1, dt * 14);
    this.recoilPitch = THREE.MathUtils.lerp(this.recoilPitch, 0, recoverSpeed);
    this.recoilYaw = THREE.MathUtils.lerp(this.recoilYaw, 0, recoverSpeed);
    this.recoilZ = THREE.MathUtils.lerp(this.recoilZ, 0, recoverSpeed);

    // Mecânica animada do gatilho indo para trás e retorno
    this.triggerPull = Math.max(0, this.triggerPull - dt * 6.5);
    if (this.activeWeaponRig?.triggerMesh) {
      this.activeWeaponRig.triggerMesh.rotation.x = -this.triggerPull * 0.48;
    }

    // Mecânica animada do ferrolho / slide recuando ao disparar
    const hadBoltAnim = this._boltAnimActive || this.boltKick > 0 || this.boltCycleTimer > 0;
    this.boltKick = Math.max(0, this.boltKick - dt * 11.5);
    if (this.boltCycleTimer > 0) {
      this.boltCycleTimer = Math.max(0, this.boltCycleTimer - dt);
    }
    const isBoltAnimNow = this.boltKick > 0 || this.boltCycleTimer > 0;
    this._boltAnimActive = isBoltAnimNow;

    if (this.activeWeaponRig?.boltMesh && !this.isReloading && hadBoltAnim) {
      const rest = this.activeWeaponRig.boltRestPos || new THREE.Vector3();
      const specId = this.activeWeaponRig.spec?.id;
      if (!isBoltAnimNow) {
        this.activeWeaponRig.boltMesh.position.copy(rest);
        this.activeWeaponRig.boltMesh.rotation.z = 0;
      } else if (specId === 'awm' && this.boltCycleTimer > 0) {
        const total = Math.min(0.85, (this.activeWeaponRig.spec.fireRate || 1.4) * 0.65);
        const p = 1 - this.boltCycleTimer / Math.max(0.01, total);
        const wave = Math.sin(p * Math.PI);
        this.activeWeaponRig.boltMesh.position.set(rest.x, rest.y, rest.z + wave * 0.064);
        this.activeWeaponRig.boltMesh.rotation.z = wave * 0.72;
      } else {
        const slideTravel = specId === 'deagle' || specId === 'usp' || specId === 'g22' ? 0.036 : 0.044;
        this.activeWeaponRig.boltMesh.position.set(rest.x, rest.y, rest.z + this.boltKick * slideTravel);
        this.activeWeaponRig.boltMesh.rotation.z = 0;
      }
    }

    if (this.activeWeaponRig?.mesh) {
      const parentName = this.activeWeaponRig.mesh.parent?.name || '';
      const inSocket = parentName === 'FPWeaponSocketSlot' || parentName === 'WeaponSocketSlot';
      if (inSocket) {
        this.activeWeaponRig.mesh.rotation.set(0, 0, 0);
        this.activeWeaponRig.mesh.position.set(0, 0, 0);
      } else {
        this.activeWeaponRig.mesh.rotation.x = this.recoilPitch;
        this.activeWeaponRig.mesh.rotation.y = this.recoilYaw;
        this.activeWeaponRig.mesh.position.z = this.recoilZ;
      }
    }

    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.scene.remove(tr.line);
        tr.line.geometry.dispose();
        tr.line.material.dispose();
        this.tracers.splice(i, 1);
      } else {
        tr.line.material.opacity = tr.life / tr.maxLife;
      }
    }
  }

  clearTracers() {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      this.scene.remove(tr.line);
      tr.line.geometry.dispose();
      tr.line.material.dispose();
    }
    this.tracers = [];
  }

  _spawnTracer(start, end) {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({
      color: 0xffe082,
      transparent: true,
      opacity: 0.75,
    });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0.06, maxLife: 0.06 });
  }

  _intersectRayCollider(origin, dir, c) {
    if (c.rotY && c.cx !== undefined) {
      const rx = origin.x - c.cx;
      const rz = origin.z - c.cz;
      const localOrigin = {
        x: rx * c.cos - rz * c.sin,
        y: origin.y,
        z: rx * c.sin + rz * c.cos,
      };
      const localDir = {
        x: dir.x * c.cos - dir.z * c.sin,
        y: dir.y,
        z: dir.x * c.sin + dir.z * c.cos,
      };
      return this._intersectRayAABB(localOrigin, localDir, {
        minX: -c.halfW,
        maxX: c.halfW,
        minY: c.minY,
        maxY: c.maxY,
        minZ: -c.halfD,
        maxZ: c.halfD,
      });
    }
    return this._intersectRayAABB(origin, dir, c);
  }

  _intersectRayAABB(origin, dir, box) {
    let tmin = (box.minX - origin.x) / (dir.x || 1e-8);
    let tmax = (box.maxX - origin.x) / (dir.x || 1e-8);
    if (tmin > tmax) [tmin, tmax] = [tmax, tmin];

    let tymin = (box.minY - origin.y) / (dir.y || 1e-8);
    let tymax = (box.maxY - origin.y) / (dir.y || 1e-8);
    if (tymin > tymax) [tymin, tymax] = [tymax, tymin];

    if (tmin > tymax || tymin > tmax) return null;
    if (tymin > tmin) tmin = tymin;
    if (tymax < tmax) tmax = tymax;

    let tzmin = (box.minZ - origin.z) / (dir.z || 1e-8);
    let tzmax = (box.maxZ - origin.z) / (dir.z || 1e-8);
    if (tzmin > tzmax) [tzmin, tzmax] = [tzmax, tzmin];

    if (tmin > tzmax || tzmin > tmax) return null;
    if (tzmin > tmin) tmin = tzmin;
    if (tzmax < tmax) tmax = tzmax;

    return tmin >= 0 ? tmin : tmax >= 0 ? tmax : null;
  }
}
