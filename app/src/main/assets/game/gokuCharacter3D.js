import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export const GOKU_GLB_URL =
  'https://raw.githubusercontent.com/ea379304-afk/glbs/fe5e15cd810e2f88ac1d64068816629579b0436c/goku.glb';

const TARGET_CHARACTER_HEIGHT = 1.78;

let _cachedAsset = null;
let _loadPromise = null;
const _readyListeners = new Set();

const _sharedHitMat = new THREE.MeshBasicMaterial({
  visible: false,
  depthWrite: false,
});
_sharedHitMat.userData = { sharedMat: true };

const _headGeo = new THREE.SphereGeometry(0.148, 8, 6);
const _bodyGeo = new THREE.BoxGeometry(0.46, 0.74, 0.30);
const _armHitGeo = new THREE.BoxGeometry(0.16, 0.56, 0.16);
const _legHitGeo = new THREE.BoxGeometry(0.19, 0.78, 0.21);

function _tagSharedResources(root) {
  root.traverse((obj) => {
    if (!obj) return;
    obj.frustumCulled = true;
    if (!obj.isMesh && !obj.isSkinnedMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = false;
    obj.userData = { ...(obj.userData || {}), sharedGeo: true };
    if (obj.isSkinnedMesh) {
      obj.computeBoundingBox?.();
      obj.computeBoundingSphere?.();
    }
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (!m) continue;
      m.userData = { ...(m.userData || {}), sharedMat: true };
      const texKeys = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap'];
      for (const tk of texKeys) {
        const tex = m[tk];
        if (tex) {
          tex.anisotropy = Math.min(2, tex.anisotropy || 2);
          tex.userData = { ...(tex.userData || {}), sharedTex: true };
        }
      }
    }
  });
}

function _computeSceneBox(sceneObj) {
  sceneObj.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const meshBox = new THREE.Box3();
  sceneObj.traverse((obj) => {
    if (!obj.isMesh && !obj.isSkinnedMesh) return;
    if (obj.isSkinnedMesh && typeof obj.computeBoundingBox === 'function') {
      obj.computeBoundingBox();
    } else if (obj.geometry && !obj.geometry.boundingBox) {
      obj.geometry.computeBoundingBox();
    }
    const localBox = obj.boundingBox || obj.geometry?.boundingBox;
    if (localBox && !localBox.isEmpty()) {
      meshBox.copy(localBox).applyMatrix4(obj.matrixWorld);
      box.union(meshBox);
    }
  });
  if (box.isEmpty()) {
    box.setFromObject(sceneObj);
  }
  return box;
}

function _prepareGokuTemplate(gltf) {
  const rawScene = gltf?.scene || gltf?.scenes?.[0];
  if (!rawScene) return null;

  _tagSharedResources(rawScene);
  const rawBox = _computeSceneBox(rawScene);
  if (rawBox.isEmpty()) return null;

  const rawSize = rawBox.getSize(new THREE.Vector3());
  const rawCenter = rawBox.getCenter(new THREE.Vector3());
  const safeH = rawSize.y > 0.001 ? rawSize.y : 1.0;
  const normScale = TARGET_CHARACTER_HEIGHT / safeH;

  const templatePivot = new THREE.Group();
  templatePivot.name = 'goku_template_pivot';
  rawScene.scale.setScalar(normScale);
  rawScene.position.set(
    -rawCenter.x * normScale,
    -rawBox.min.y * normScale,
    -rawCenter.z * normScale
  );
  templatePivot.add(rawScene);

  // Micro-correction pass to ensure feet sit strictly at y = 0 and X/Z centered
  const verifyBox = _computeSceneBox(templatePivot);
  if (!verifyBox.isEmpty()) {
    const vCenter = verifyBox.getCenter(new THREE.Vector3());
    rawScene.position.x -= vCenter.x;
    rawScene.position.z -= vCenter.z;
    rawScene.position.y -= verifyBox.min.y;
  }
  templatePivot.updateMatrixWorld(true);

  const finalBox = _computeSceneBox(templatePivot);
  const finalHeight = finalBox.isEmpty() ? TARGET_CHARACTER_HEIGHT : finalBox.max.y - finalBox.min.y;

  // Classify separable head/hair sub-meshes for 1st-person visibility safety
  const meshes = [];
  templatePivot.traverse((obj) => {
    if (obj.isMesh || obj.isSkinnedMesh) meshes.push(obj);
  });

  const headRegex = /head|hair|face|eye|brow|ear|mouth|jaw|neck|scalp|cabeca|cabelo|rosto/i;
  let headCount = 0;
  for (const m of meshes) {
    const label = `${m.name || ''} ${m.parent?.name || ''}`;
    let isHead = headRegex.test(label);
    if (!isHead && meshes.length > 1) {
      const mBox = _computeSceneBox(m);
      if (!mBox.isEmpty() && mBox.min.y >= finalHeight * 0.76) {
        isHead = true;
      }
    }
    m.userData = { ...(m.userData || {}), isGokuHeadPart: isHead };
    if (isHead) headCount++;
  }

  const hasSeparateHead = meshes.length > 1 && headCount > 0 && headCount < meshes.length;

  return {
    templatePivot,
    animations: Array.isArray(gltf.animations) ? gltf.animations : [],
    hasSeparateHead,
    height: finalHeight,
  };
}

export function isGokuGlbReady() {
  return !!_cachedAsset;
}

export function onGokuGlbReady(cb) {
  if (typeof cb !== 'function') return;
  if (_cachedAsset) {
    cb(_cachedAsset);
    return;
  }
  _readyListeners.add(cb);
  preloadGokuGlb();
}

export function preloadGokuGlb() {
  if (_cachedAsset) return Promise.resolve(_cachedAsset);
  if (_loadPromise) return _loadPromise;

  _loadPromise = new Promise((resolve) => {
    const loader = new GLTFLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      GOKU_GLB_URL,
      (gltf) => {
        try {
          const prepared = _prepareGokuTemplate(gltf);
          _cachedAsset = prepared;
          if (!prepared) _loadPromise = null;
          const listeners = Array.from(_readyListeners);
          _readyListeners.clear();
          for (const fn of listeners) {
            try { fn(prepared); } catch {}
          }
          resolve(prepared);
        } catch (err) {
          console.warn('Goku GLB prepare failed:', err);
          _loadPromise = null;
          _readyListeners.clear();
          resolve(null);
        }
      },
      undefined,
      (err) => {
        console.warn('Goku GLB load failed:', err);
        _loadPromise = null;
        _readyListeners.clear();
        resolve(null);
      }
    );
  });

  return _loadPromise;
}

function _buildFallbackSilhouette() {
  const grp = new THREE.Group();
  grp.name = 'goku_loading_silhouette';
  const giMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.65, metalness: 0.08 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55, metalness: 0.10 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.65, metalness: 0.05 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72, metalness: 0.05 });

  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.82, 10), giMat);
  legs.position.y = 0.41;
  legs.castShadow = true;
  grp.add(legs);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.17, 0.12, 10), beltMat);
  belt.position.y = 0.88;
  grp.add(belt);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.52, 10), giMat);
  torso.position.y = 1.18;
  torso.castShadow = true;
  grp.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), skinMat);
  head.position.y = 1.56;
  head.userData = { isGokuHeadPart: true };
  grp.add(head);

  const hair = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.22, 6), hairMat);
  hair.position.y = 1.70;
  hair.userData = { isGokuHeadPart: true };
  grp.add(hair);

  return grp;
}

function _pickClip(clips, regex, fallback = null) {
  if (!Array.isArray(clips) || !clips.length) return fallback;
  return clips.find((c) => regex.test(c?.name || '')) || fallback;
}

export function buildGokuCharacterRig({ options = {}, createWeaponWorldMesh }) {
  const root = new THREE.Group();
  root.name = 'skin_goku';

  // Rotate inner pivot 180 deg so +Z glTF front faces -Z in root world space
  const modelPivot = new THREE.Group();
  modelPivot.rotation.y = Math.PI;
  root.add(modelPivot);

  const animPivot = new THREE.Group();
  animPivot.name = 'goku_anim_pivot';
  modelPivot.add(animPivot);

  const visualRoot = new THREE.Group();
  visualRoot.name = 'goku_visual_root';
  animPivot.add(visualRoot);

  // Invisible proportional hitboxes (skipped by WebGL render, hit cleanly by Raycaster)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.92, 0);
  modelPivot.add(pelvis);

  const spine = new THREE.Group();
  spine.position.set(0, 0.08, 0);
  pelvis.add(spine);

  const chest = new THREE.Group();
  chest.position.set(0, 0.23, 0);
  spine.add(chest);

  const neck = new THREE.Group();
  neck.position.set(0, 0.21, 0);
  chest.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.09, 0);
  neck.add(headGroup);

  const bodyMesh = new THREE.Mesh(_bodyGeo, _sharedHitMat);
  bodyMesh.position.set(0, 1.12, 0);
  bodyMesh.userData = { sharedGeo: true };
  modelPivot.add(bodyMesh);

  const headHitParent = new THREE.Group();
  headHitParent.position.set(0, 1.60, 0);
  modelPivot.add(headHitParent);

  const headMesh = new THREE.Mesh(_headGeo, _sharedHitMat);
  headMesh.userData = { sharedGeo: true };
  headHitParent.add(headMesh);

  const makeHitLimb = (name, x, y, geo) => {
    const limbRoot = new THREE.Group();
    limbRoot.name = name;
    limbRoot.position.set(x, y, 0);
    const hitMesh = new THREE.Mesh(geo, _sharedHitMat);
    hitMesh.userData = { sharedGeo: true };
    limbRoot.add(hitMesh);
    modelPivot.add(limbRoot);
    return limbRoot;
  };

  const leftLegRoot = makeHitLimb('leftLeg', 0.11, 0.42, _legHitGeo);
  const rightLegRoot = makeHitLimb('rightLeg', -0.11, 0.42, _legHitGeo);
  const leftArmRoot = makeHitLimb('leftArm', 0.26, 1.16, _armHitGeo);
  const rightArmRoot = makeHitLimb('rightArm', -0.26, 1.16, _armHitGeo);

  const weaponMount = new THREE.Group();
  weaponMount.name = 'weaponMount';
  weaponMount.position.set(-0.17, 1.16, 0.25);
  weaponMount.rotation.set(0.04, 0.28, -0.05);
  animPivot.add(weaponMount);

  let currentWeaponMesh = null;
  const equipWeapon = (weaponId, skinId = 0, isStatTrack = false, statCount = 0) => {
    while (weaponMount.children.length > 0) {
      weaponMount.remove(weaponMount.children.pop());
    }
    currentWeaponMesh = null;
    if (!weaponId || typeof createWeaponWorldMesh !== 'function') return null;
    currentWeaponMesh = createWeaponWorldMesh(weaponId, skinId, isStatTrack, statCount);
    if (currentWeaponMesh) {
      currentWeaponMesh.scale.setScalar(0.95);
      weaponMount.add(currentWeaponMesh);
    }
    return currentWeaponMesh;
  };
  if (options.weaponId) {
    equipWeapon(options.weaponId, options.weaponSkinId || 0, !!options.isStatTrack, options.statCount || 0);
  }

  let _mixer = null;
  let _actions = null;
  let _activeActionKey = '';
  let _hasSeparateHead = true;
  let _firstPersonHidden = false;
  let _lastWalkPhase = 0;
  let _lastWallMs = performance.now();
  let _lastIdleTime = null;
  let _isDead = false;

  const _applyVisibility = () => {
    if (!_hasSeparateHead) {
      visualRoot.visible = !_firstPersonHidden;
      return;
    }
    visualRoot.visible = true;
    visualRoot.traverse((obj) => {
      if (obj.userData?.isGokuHeadPart) {
        obj.visible = !_firstPersonHidden;
      }
    });
  };

  const _mountAsset = (asset) => {
    if (!asset || root.userData?._disposed) return;
    while (visualRoot.children.length > 0) {
      visualRoot.remove(visualRoot.children.pop());
    }
    const cloned = SkeletonUtils.clone(asset.templatePivot);
    cloned.traverse((obj) => {
      if (obj.isMesh || obj.isSkinnedMesh) {
        obj.frustumCulled = true;
        obj.castShadow = true;
        obj.receiveShadow = false;
        obj.userData = { ...(obj.userData || {}), sharedGeo: true };
      }
    });
    visualRoot.add(cloned);
    _hasSeparateHead = !!asset.hasSeparateHead;

    if (asset.animations?.length > 0) {
      _mixer = new THREE.AnimationMixer(cloned);
      const idleClip = _pickClip(asset.animations, /idle|stand|breath|wait/i, asset.animations[0]);
      const runClip = _pickClip(asset.animations, /run|walk|move|jog|sprint/i, idleClip);
      const crouchClip = _pickClip(asset.animations, /crouch|sneak/i, null);
      const deathClip = _pickClip(asset.animations, /death|die|dead|fall/i, null);

      _actions = {
        idle: idleClip ? _mixer.clipAction(idleClip) : null,
        run: runClip ? _mixer.clipAction(runClip) : null,
        crouch: crouchClip ? _mixer.clipAction(crouchClip) : null,
        death: deathClip ? _mixer.clipAction(deathClip) : null,
      };
      if (_actions.death) {
        _actions.death.setLoop(THREE.LoopOnce, 1);
        _actions.death.clampWhenFinished = true;
      }
      _activeActionKey = '';
      if (_actions.idle) {
        _actions.idle.reset().play();
        _activeActionKey = 'idle';
      }
    } else {
      _mixer = null;
      _actions = null;
    }
    _applyVisibility();
  };

  if (_cachedAsset) {
    _mountAsset(_cachedAsset);
  } else {
    visualRoot.add(_buildFallbackSilhouette());
    preloadGokuGlb().then((asset) => {
      if (asset) _mountAsset(asset);
    });
  }

  const _switchAction = (key) => {
    if (!_actions || _activeActionKey === key) return;
    const next = _actions[key] || _actions.idle;
    if (!next) return;
    const prev = _actions[_activeActionKey];
    if (prev && prev !== next) {
      next.reset();
      next.enabled = true;
      next.play();
      prev.crossFadeTo(next, 0.16, true);
    } else {
      next.reset().play();
    }
    _activeActionKey = key;
  };

  const _stepMixerWall = () => {
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - _lastWallMs) * 0.001));
    _lastWallMs = now;
    _mixer?.update(dt);
    return dt;
  };

  const poseLobbyIdle = (t = 0) => {
    _isDead = false;
    if (_mixer) {
      const dt = _lastIdleTime === null ? 0.016 : Math.min(0.05, Math.max(0, t - _lastIdleTime));
      _lastIdleTime = t;
      _switchAction('idle');
      if (dt > 0) _mixer.update(dt);
    }
    const breath = Math.sin(t * 2.1);
    animPivot.position.set(0, 0, 0);
    animPivot.scale.set(1, 1 + breath * (_mixer ? 0.004 : 0.012), 1);
    animPivot.rotation.set(0, Math.sin(t * 1.05) * (_mixer ? 0.015 : 0.035), 0);

    if (currentWeaponMesh) {
      currentWeaponMesh.visible = true;
      weaponMount.position.set(-0.17, 1.16 + breath * 0.006, 0.25);
      weaponMount.rotation.set(0.04, 0.28, -0.05);
    }
  };

  const poseCombat = ({ walkPhase = 0, crouching = false, aiming = false, recoil = 0 } = {}) => {
    _isDead = false;
    const phaseDelta = Math.abs(walkPhase - _lastWalkPhase);
    _lastWalkPhase = walkPhase;
    const isMoving = phaseDelta > 0.002;

    if (_mixer) {
      _stepMixerWall();
      if (crouching && _actions?.crouch) _switchAction('crouch');
      else if (isMoving && _actions?.run) _switchAction('run');
      else _switchAction('idle');
    }

    const crouchScaleY = (crouching && !_actions?.crouch) ? 0.74 : 1.0;
    const strideBob = isMoving && !_mixer ? Math.abs(Math.sin(walkPhase)) * 0.036 : 0;
    const strideSway = isMoving && !_mixer ? Math.sin(walkPhase) * 0.025 : 0;
    const leanX = (crouching ? 0.07 : isMoving ? 0.05 : 0) - recoil * 0.07;

    animPivot.position.set(0, strideBob, 0);
    animPivot.scale.set(1, crouchScaleY, 1);
    animPivot.rotation.set(leanX, aiming ? 0.10 : 0, strideSway);

    if (currentWeaponMesh) {
      currentWeaponMesh.visible = true;
      const mode = currentWeaponMesh.userData?.handMode || 'rifle';
      const baseY = mode === 'pistol' ? 1.24 : 1.18;
      weaponMount.position.set(
        -0.16,
        baseY + (aiming ? 0.04 : 0) + recoil * 0.015,
        0.26 - recoil * 0.035
      );
      weaponMount.rotation.set(-0.02 - recoil * 0.16, aiming ? 0.20 : 0.30, -0.04);
    }
  };

  const poseSkydiving = (t = 0) => {
    _isDead = false;
    if (currentWeaponMesh) currentWeaponMesh.visible = false;
    if (_mixer) {
      _stepMixerWall();
      _switchAction('idle');
    }
    animPivot.position.set(0, 0, 0);
    animPivot.scale.set(1, 1, 1);
    animPivot.rotation.set(-1.12 + Math.sin(t * 14) * 0.04, 0, Math.sin(t * 3.5) * 0.08);
  };

  const poseDeath = () => {
    const hasDeathClip = !!_actions?.death;
    if (_isDead) {
      if (_mixer) _stepMixerWall();
      return hasDeathClip;
    }
    _isDead = true;
    if (hasDeathClip) {
      _switchAction('death');
    }
    return hasDeathClip;
  };

  const setFirstPersonHidden = (hide) => {
    const next = !!hide;
    if (_firstPersonHidden === next) return;
    _firstPersonHidden = next;
    _applyVisibility();
  };

  poseLobbyIdle(0);

  return {
    root,
    group: root,
    skinKey: 'goku',
    isGlbCharacter: true,
    pelvis,
    spine,
    chest,
    neck,
    headGroup,
    upperBody: pelvis,
    bodyMesh,
    headMesh,
    leftLeg: leftLegRoot,
    rightLeg: rightLegRoot,
    limbs: {
      leftArm: { root: leftArmRoot, joint: leftArmRoot, end: leftArmRoot },
      rightArm: { root: rightArmRoot, joint: rightArmRoot, end: rightArmRoot },
      leftLeg: { root: leftLegRoot, joint: leftLegRoot },
      rightLeg: { root: rightLegRoot, joint: rightLegRoot },
    },
    weaponMount,
    getWeaponMesh: () => currentWeaponMesh,
    equipWeapon,
    poseLobbyIdle,
    poseCombat,
    poseSkydiving,
    poseDeath,
    setFirstPersonHidden,
    clampRig: () => {},
  };
}
