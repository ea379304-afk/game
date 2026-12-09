import * as THREE from 'three';
import { WEAPONS, createWeaponWorldMesh } from './weapons.js';
import { SKINS_CATALOG_40, RARITY_CONFIG } from './skinsData.js';
import { disposeObject3D, createC4LcdTexture } from './skinMaterial.js';

const _raycaster = new THREE.Raycaster();
const _tmpVec = new THREE.Vector3();
const _tmpVec2 = new THREE.Vector3();
const _tmpDir = new THREE.Vector3();
const _projVec = new THREE.Vector3();

const _sparkGeom = new THREE.SphereGeometry(0.032, 6, 5);
function _makeBottleNeckShellGeo(scaleR = 1.0, scaleL = 1.0, neckLen = 0.22) {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.0062 * scaleR, 0.0),
    new THREE.Vector2(0.0062 * scaleR, 0.0022 * scaleL),
    new THREE.Vector2(0.0048 * scaleR, 0.0026 * scaleL),
    new THREE.Vector2(0.0058 * scaleR, 0.0038 * scaleL),
    new THREE.Vector2(0.0053 * scaleR, 0.025 * scaleL * (1 - neckLen)),
    new THREE.Vector2(0.0039 * scaleR, 0.028 * scaleL),
    new THREE.Vector2(0.0038 * scaleR, 0.036 * scaleL),
    new THREE.Vector2(0.0028 * scaleR, 0.036 * scaleL),
  ];
  const g = new THREE.LatheGeometry(pts, 12);
  g.rotateZ(Math.PI / 2);
  g.center();
  return g;
}
function _makeStraightShellGeo(radius = 0.0054, len = 0.022) {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(radius * 1.06, 0.0),
    new THREE.Vector2(radius * 1.06, 0.0018),
    new THREE.Vector2(radius * 0.86, 0.0022),
    new THREE.Vector2(radius, 0.0034),
    new THREE.Vector2(radius * 0.98, len),
    new THREE.Vector2(radius * 0.78, len),
  ];
  const g = new THREE.LatheGeometry(pts, 12);
  g.rotateZ(Math.PI / 2);
  g.center();
  return g;
}
const _rifleShellGeom = _makeBottleNeckShellGeo(1.05, 1.08, 0.24);
const _sniperShellGeom = _makeBottleNeckShellGeo(1.22, 1.38, 0.22);
const _pistolShellGeom = _makeStraightShellGeo(0.0052, 0.021);
const _magnumShellGeom = _makeStraightShellGeo(0.0068, 0.030);
const _shotgunHullGeom = new THREE.CylinderGeometry(0.0092, 0.0092, 0.038, 12);
_shotgunHullGeom.rotateZ(Math.PI / 2);
const _shotgunBrassGeom = new THREE.CylinderGeometry(0.0096, 0.0098, 0.015, 12);
_shotgunBrassGeom.rotateZ(Math.PI / 2);

const _shellBrassMat = new THREE.MeshStandardMaterial({ color: 0xe5b94c, metalness: 0.92, roughness: 0.20 });
const _shellNickelMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, metalness: 0.94, roughness: 0.16 });
const _shellRedHullMat = new THREE.MeshStandardMaterial({ color: 0xc81e1e, metalness: 0.12, roughness: 0.45 });
function _makeMagExtrude(pts, width, bevel = 0.003) {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (p.length === 4) shape.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    else shape.lineTo(p[0], p[1]);
  }
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 8,
  });
  g.translate(0, 0, -width / 2);
  g.rotateY(Math.PI / 2);
  return g;
}

const _rifleMagGeom = _makeMagExtrude([
  [-0.032, 0.082],
  [0.032, 0.082],
  [0.044, -0.005, 0.068, -0.095],
  [0.006, -0.102],
  [-0.018, -0.012, -0.032, 0.082],
], 0.025, 0.0035);
const _pistolMagGeom = _makeMagExtrude([
  [-0.016, 0.052],
  [0.016, 0.052],
  [0.019, -0.046],
  [0.024, -0.054],
  [-0.019, -0.054],
  [-0.016, -0.046],
], 0.018, 0.0025);
const _smgMagGeom = _makeMagExtrude([
  [-0.018, 0.085],
  [0.018, 0.085],
  [0.024, -0.088],
  [-0.014, -0.092],
], 0.022, 0.003);
const _p90MagGeom = _makeMagExtrude([
  [-0.145, 0.012],
  [0.145, 0.012],
  [0.145, -0.012],
  [-0.145, -0.012],
], 0.036, 0.003);
const _magMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.42 });
const _p90MagMat = new THREE.MeshStandardMaterial({
  color: 0x92400e,
  roughness: 0.25,
  metalness: 0.12,
  transparent: true,
  opacity: 0.78,
});

const _sparkMatCache = new Map();
function getSparkMat(colorHex) {
  if (!_sparkMatCache.has(colorHex)) {
    _sparkMatCache.set(colorHex, new THREE.MeshBasicMaterial({ color: colorHex }));
  }
  return _sparkMatCache.get(colorHex);
}

/**
 * Resolves horizontal sphere-vs-OBB (oriented bounding box) & legacy AABB collisions.
 */
export function resolveHorizontalCollision(pos, radius, colliders, playerFeetY, playerHeight = 1.65, skipTag = null, mapObj = null, stepAllow = 0.60, prevPos = null) {
  let list = colliders;
  if (mapObj?.hasGlbTriGrid?.()) {
    mapObj.resolveActorCollision(pos, radius, playerFeetY, playerHeight, stepAllow, prevPos);
    if (!colliders || !colliders.length) return;
    list = colliders._gridQuery ? colliders._gridQuery(pos.x, pos.z, radius + 4.5) : colliders;
  } else {
    if (!colliders || !colliders.length) return;
    list = colliders._gridQuery ? colliders._gridQuery(pos.x, pos.z, radius + 4.5) : colliders;
  }
  const glbRuntimeOnly = !!mapObj?.hasGlbTriGrid?.();
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < list.length; i++) {
      const box = list[i];
      if (glbRuntimeOnly && box.tag !== 'barrier' && box.tag !== 'wingman_block') continue;
      if (skipTag && box.tag === skipTag) continue;
      if (playerFeetY >= box.maxY - 0.15) continue;
      if (playerFeetY + playerHeight <= box.minY + 0.05) continue;

      if (box.rotY !== undefined && box.cx !== undefined) {
        const dx = pos.x - box.cx;
        const dz = pos.z - box.cz;
        const lx = dx * box.cos - dz * box.sin;
        const lz = dx * box.sin + dz * box.cos;

        const clx = Math.max(-box.halfW, Math.min(lx, box.halfW));
        const clz = Math.max(-box.halfD, Math.min(lz, box.halfD));
        const ox = lx - clx;
        const oz = lz - clz;
        const distSq = ox * ox + oz * oz;

        if (distSq < radius * radius) {
          let pushLx = 0;
          let pushLz = 0;
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const push = radius - dist;
            pushLx = (ox / dist) * push;
            pushLz = (oz / dist) * push;
          } else {
            const pLeft = Math.abs(lx + box.halfW);
            const pRight = Math.abs(box.halfW - lx);
            const pFront = Math.abs(lz + box.halfD);
            const pBack = Math.abs(box.halfD - lz);
            const m = Math.min(pLeft, pRight, pFront, pBack);
            if (m === pLeft) pushLx = -(pLeft + radius);
            else if (m === pRight) pushLx = pRight + radius;
            else if (m === pFront) pushLz = -(pFront + radius);
            else pushLz = pBack + radius;
          }
          // Inverse rotation back to world XZ
          pos.x += pushLx * box.cos + pushLz * box.sin;
          pos.z += -pushLx * box.sin + pushLz * box.cos;
        }
      } else {
        const closestX = Math.max(box.minX, Math.min(pos.x, box.maxX));
        const closestZ = Math.max(box.minZ, Math.min(pos.z, box.maxZ));
        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const push = radius - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          } else {
            const pLeft = Math.abs(pos.x - box.minX);
            const pRight = Math.abs(box.maxX - pos.x);
            const pFront = Math.abs(pos.z - box.minZ);
            const pBack = Math.abs(box.maxZ - pos.z);
            const m = Math.min(pLeft, pRight, pFront, pBack);
            if (m === pLeft) pos.x = box.minX - radius;
            else if (m === pRight) pos.x = box.maxX + radius;
            else if (m === pFront) pos.z = box.minZ - radius;
            else pos.z = box.maxZ + radius;
          }
        }
      }
    }
  }
}

function pointInsideCollider(p, box, margin = 0.12) {
  if (p.y < box.minY - margin || p.y > box.maxY + margin) return false;
  if (box.rotY !== undefined && box.cx !== undefined) {
    const dx = p.x - box.cx;
    const dz = p.z - box.cz;
    const lx = dx * box.cos - dz * box.sin;
    const lz = dx * box.sin + dz * box.cos;
    return Math.abs(lx) < box.halfW + margin && Math.abs(lz) < box.halfD + margin;
  }
  return (
    p.x > box.minX - margin && p.x < box.maxX + margin &&
    p.z > box.minZ - margin && p.z < box.maxZ + margin
  );
}

/**
 * Prevents cylindrical characters (player & bots) from passing through one another.
 */
export function resolveDynamicSeparation(entities, colliders = null, halfExtent = 100, mapObj = null) {
  const n = entities.length;
  for (let i = 0; i < n; i++) {
    const a = entities[i];
    if (!a || !a.pos) continue;
    const rA = a.radius || 0.42;
    for (let j = i + 1; j < n; j++) {
      const b = entities[j];
      if (!b || !b.pos) continue;
      const rB = b.radius || 0.42;
      if (Math.abs(a.pos.y - b.pos.y) > 1.45) continue;

      const dx = b.pos.x - a.pos.x;
      const minDist = rA + rB;
      if (dx > minDist || dx < -minDist) continue;
      const dz = b.pos.z - a.pos.z;
      if (dz > minDist || dz < -minDist) continue;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        let nx = 1;
        let nz = 0;
        if (dist > 0.0005) {
          nx = dx / dist;
          nz = dz / dist;
        }
        const push = (minDist - dist) * 0.52;
        const wA = a.weight || 1;
        const wB = b.weight || 1;
        const tot = wA + wB;
        const shareA = wB / tot;
        const shareB = wA / tot;
        a.pos.x -= nx * push * shareA * 2;
        a.pos.z -= nz * push * shareA * 2;
        b.pos.x += nx * push * shareB * 2;
        b.pos.z += nz * push * shareB * 2;
      }
    }
  }

  if (colliders || mapObj?.hasGlbTriGrid?.()) {
    const mb = mapObj?.mapBounds;
    const limit = Math.max(18, (halfExtent || 56) - 1.2);
    for (let i = 0; i < n; i++) {
      const e = entities[i];
      if (!e || !e.pos) continue;
      const er = e.radius || 0.42;
      resolveHorizontalCollision(e.pos, er, colliders, e.pos.y, e.height || 1.65, null, mapObj);
      if (mb) {
        e.pos.x = Math.max(mb.minX + er + 0.04, Math.min(mb.maxX - er - 0.04, e.pos.x));
        e.pos.z = Math.max(mb.minZ + er + 0.04, Math.min(mb.maxZ - er - 0.04, e.pos.z));
      } else {
        e.pos.x = Math.max(-limit, Math.min(limit, e.pos.x));
        e.pos.z = Math.max(-limit, Math.min(limit, e.pos.z));
      }
    }
  }
}

function rayCapsuleClosest(origin, dir, segA, segB, radius, maxDist) {
  const u = dir;
  const vX = segB.x - segA.x;
  const vY = segB.y - segA.y;
  const vZ = segB.z - segA.z;
  const wX = origin.x - segA.x;
  const wY = origin.y - segA.y;
  const wZ = origin.z - segA.z;

  const a = u.x * u.x + u.y * u.y + u.z * u.z;
  const b = u.x * vX + u.y * vY + u.z * vZ;
  const c = vX * vX + vY * vY + vZ * vZ;
  const d = u.x * wX + u.y * wY + u.z * wZ;
  const e = vX * wX + vY * wY + vZ * wZ;
  const D = a * c - b * b;

  let sc;
  let tc;
  if (D < 1e-6) {
    sc = 0;
    tc = c > 1e-6 ? Math.max(0, Math.min(1, e / c)) : 0;
  } else {
    sc = (b * e - c * d) / D;
    tc = (a * e - b * d) / D;
    if (tc < 0) {
      tc = 0;
      sc = -d / a;
    } else if (tc > 1) {
      tc = 1;
      sc = (b - d) / a;
    }
  }
  if (sc <= 0.15 || sc >= maxDist) return null;

  const pX = origin.x + u.x * sc;
  const pY = origin.y + u.y * sc;
  const pZ = origin.z + u.z * sc;
  const qX = segA.x + vX * tc;
  const qY = segA.y + vY * tc;
  const qZ = segA.z + vZ * tc;

  const distSq = (pX - qX) ** 2 + (pY - qY) ** 2 + (pZ - qZ) ** 2;
  if (distSq <= radius * radius) {
    return { distance: sc, point: new THREE.Vector3(pX, pY, pZ), t: tc };
  }
  return null;
}

export function rayIntersectsSmoke(origin, target, smokeVolumes) {
  if (!smokeVolumes.length) return false;
  const line = _tmpDir.subVectors(target, origin);
  const lenSq = line.lengthSq();
  if (lenSq < 0.001) return false;

  for (let i = 0; i < smokeVolumes.length; i++) {
    const s = smokeVolumes[i];
    const toCenter = _tmpVec.subVectors(s.pos, origin);
    const t = Math.max(0, Math.min(1, toCenter.dot(line) / lenSq));
    const closest = _tmpVec.copy(origin).addScaledVector(line, t);
    if (closest.distanceToSquared(s.pos) <= s.radius * s.radius) {
      return true;
    }
  }
  return false;
}

/**
 * Analytical ray-vs-AABB/OBB intersection against `map.colliders` so bullets and LOS never pass through solid geometry.
 */
export function intersectRayColliders(origin, dir, maxDist, colliders, mapObj = null) {
  let triHit = null;
  let searchMax = maxDist;
  const glbTri = !!mapObj?.hasGlbTriGrid?.();
  if (glbTri) {
    triHit = mapObj.raycastTriGrid(origin, dir, maxDist);
    if (triHit) searchMax = Math.min(maxDist, triHit.distance);
  }
  if (!colliders || !colliders.length) return triHit;
  const list = colliders._rayGridQuery
    ? colliders._rayGridQuery(origin.x, origin.z, dir.x, dir.z, searchMax)
    : colliders;
  if (!list.length) return triHit;

  let closestT = searchMax;
  let hitBox = null;

  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (glbTri && c.tag !== 'barrier' && c.tag !== 'wingman_block') continue;
    if (c.tag === 'target') continue;

    let ox = origin.x;
    let oz = origin.z;
    let dx = dir.x;
    let dz = dir.z;
    let minX = c.minX;
    let maxX = c.maxX;
    let minZ = c.minZ;
    let maxZ = c.maxZ;

    if (c.rotY && c.cx !== undefined) {
      const rx = origin.x - c.cx;
      const rz = origin.z - c.cz;
      ox = rx * c.cos - rz * c.sin;
      oz = rx * c.sin + rz * c.cos;
      dx = dir.x * c.cos - dir.z * c.sin;
      dz = dir.x * c.sin + dir.z * c.cos;
      minX = -c.halfW;
      maxX = c.halfW;
      minZ = -c.halfD;
      maxZ = c.halfD;
    }

    let tMin = 0;
    let tMax = closestT;

    // X slab
    if (Math.abs(dx) < 1e-8) {
      if (ox < minX || ox > maxX) continue;
    } else {
      const inv = 1 / dx;
      let t1 = (minX - ox) * inv;
      let t2 = (maxX - ox) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) continue;
    }

    // Y slab
    if (Math.abs(dir.y) < 1e-8) {
      if (origin.y < c.minY || origin.y > c.maxY) continue;
    } else {
      const inv = 1 / dir.y;
      let t1 = (c.minY - origin.y) * inv;
      let t2 = (c.maxY - origin.y) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) continue;
    }

    // Z slab
    if (Math.abs(dz) < 1e-8) {
      if (oz < minZ || oz > maxZ) continue;
    } else {
      const inv = 1 / dz;
      let t1 = (minZ - oz) * inv;
      let t2 = (maxZ - oz) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) continue;
    }

    if (tMin > 0.01 && tMin < closestT) {
      closestT = tMin;
      hitBox = c;
    }
  }

  return hitBox ? { distance: closestT, collider: hitBox } : triHit;
}

export function hasLineOfSight(from, to, meshObstacles, smokeVolumes = [], colliders = null, collidersOnly = false, mapObj = null) {
  if (rayIntersectsSmoke(from, to, smokeVolumes)) return false;
  _tmpDir.subVectors(to, from);
  const dist = _tmpDir.length();
  if (dist < 0.05) return true;
  _tmpDir.divideScalar(dist);
  const maxCheck = dist - 0.12;
  const hasTri = !!mapObj?.hasGlbTriGrid?.();
  if ((colliders || hasTri) && intersectRayColliders(from, _tmpDir, maxCheck, colliders, mapObj)) {
    return false;
  }
  if (collidersOnly || hasTri || !meshObstacles || !meshObstacles.length) {
    return true;
  }
  _raycaster.set(from, _tmpDir);
  _raycaster.far = maxCheck;
  const hits = _raycaster.intersectObjects(meshObstacles, false);
  return hits.length === 0;
}

export class CombatSystem {
  constructor(scene, map, audio) {
    this.scene = scene;
    this.map = map;
    this.audio = audio;

    this.tracers = [];
    this.particles = [];
    this.shells = [];
    this.droppedMags = [];
    this.grenades = [];
    this.smokeVolumes = [];
    this.droppedWeapons = [];
    this.c4 = null;
  }

  setMap(map) {
    this.map = map;
  }

  clearRoundEntities() {
    for (const t of this.tracers) {
      this.scene.remove(t.line);
      t.line.geometry.dispose();
      t.line.material.dispose();
    }
    this.tracers = [];

    for (const p of this.particles) {
      this.scene.remove(p.mesh);
    }
    this.particles = [];

    for (const sh of this.shells) {
      this.scene.remove(sh.mesh);
    }
    this.shells = [];

    for (const mg of this.droppedMags) {
      this.scene.remove(mg.mesh);
    }
    this.droppedMags = [];

    for (const g of this.grenades) {
      this.scene.remove(g.mesh);
      g.mesh.geometry?.dispose();
      g.mesh.material?.dispose();
    }
    this.grenades = [];

    for (const s of this.smokeVolumes) {
      this.scene.remove(s.group);
      disposeObject3D(s.group);
    }
    this.smokeVolumes = [];

    for (const d of this.droppedWeapons) {
      this.scene.remove(d.group);
      disposeObject3D(d.group);
    }
    this.droppedWeapons = [];

    if (this.c4) {
      this.scene.remove(this.c4.group);
      disposeObject3D(this.c4.group);
      this.c4 = null;
    }
  }

  spawnTracer(start, end, colorHex = 0xffe4a0) {
    if (this.tracers.length > 26) {
      const oldest = this.tracers.shift();
      this.scene.remove(oldest.line);
      oldest.line.geometry.dispose();
      oldest.line.material.dispose();
    }
    const geom = new THREE.BufferGeometry().setFromPoints([start.clone(), end.clone()]);
    const mat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.72,
    });
    const line = new THREE.Line(geom, mat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0.075 });
  }

  spawnSparks(pos, colorHex = 0xffb703, count = 5) {
    if (this.particles.length > 48) return;
    const mat = getSparkMat(colorHex);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(_sparkGeom, mat);
      mesh.position.copy(pos);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 6,
          1.5 + Math.random() * 4.5,
          (Math.random() - 0.5) * 6
        ),
        life: 0.22 + Math.random() * 0.18,
        gravity: 14,
      });
    }
  }

  /**
   * Ejects a physical spinning caliber-accurate shell casing from the weapon ejection port.
   */
  spawnShellCasing(pos, rightDir, upDir, weaponId = 'akr', forwardDir = null) {
    if (this.shells.length > 38) {
      const old = this.shells.shift();
      this.scene.remove(old.mesh);
    }
    let mesh;
    if (weaponId === 'sm1014') {
      const g = new THREE.Group();
      const hull = new THREE.Mesh(_shotgunHullGeom, _shellRedHullMat);
      hull.position.x = 0.008;
      hull.userData.sharedGeo = true;
      const rim = new THREE.Mesh(_shotgunBrassGeom, _shellBrassMat);
      rim.position.x = -0.018;
      rim.userData.sharedGeo = true;
      g.add(hull, rim);
      mesh = g;
    } else if (weaponId === 'deagle') {
      mesh = new THREE.Mesh(_magnumShellGeom, _shellNickelMat);
      mesh.userData.sharedGeo = true;
    } else if (weaponId === 'awm') {
      mesh = new THREE.Mesh(_sniperShellGeom, _shellBrassMat);
      mesh.userData.sharedGeo = true;
    } else if (weaponId === 'g22' || weaponId === 'usp' || weaponId === 'mp7' || weaponId === 'p90') {
      mesh = new THREE.Mesh(_pistolShellGeom, _shellBrassMat);
      mesh.userData.sharedGeo = true;
    } else {
      mesh = new THREE.Mesh(_rifleShellGeom, _shellBrassMat);
      mesh.userData.sharedGeo = true;
    }
    mesh.position.copy(pos);
    if (forwardDir) {
      mesh.rotation.y = Math.atan2(-forwardDir.x, -forwardDir.z);
    }
    this.scene.add(mesh);

    const isHeavy = weaponId === 'awm' || weaponId === 'sm1014' || weaponId === 'deagle';
    const sideSpeed = (isHeavy ? 2.45 : 2.1) + Math.random() * 1.1;
    const upSpeed = (isHeavy ? 2.05 : 1.7) + Math.random() * 0.85;
    const fwdBias = forwardDir ? (weaponId === 'akr' ? 0.65 : 0.25) : 0;

    const vel = new THREE.Vector3()
      .addScaledVector(rightDir, sideSpeed)
      .addScaledVector(upDir, upSpeed);
    if (forwardDir) vel.addScaledVector(forwardDir, fwdBias);

    this.shells.push({
      mesh,
      vel,
      spin: new THREE.Vector3(14 + Math.random() * 10, 18 + Math.random() * 8, 12 + Math.random() * 8),
      grounded: false,
      groundTimer: 1.0,
      maxLife: 4.5,
      bounced: false,
    });
  }

  /**
   * Spawns a physical empty sculpted magazine falling from the weapon during reload (stays 2.2s on ground).
   */
  spawnDroppedMag(pos, forwardDir, weaponId = 'akr', rightDir = null) {
    if (weaponId === 'sm1014') return;
    if (this.droppedMags.length > 14) {
      const old = this.droppedMags.shift();
      this.scene.remove(old.mesh);
    }
    const isPistol = weaponId === 'g22' || weaponId === 'usp' || weaponId === 'deagle';
    const isP90 = weaponId === 'p90';
    const isSmg = weaponId === 'mp7';
    const geom = isP90 ? _p90MagGeom : isPistol ? _pistolMagGeom : isSmg ? _smgMagGeom : _rifleMagGeom;
    const mat = isP90 ? _p90MagMat : _magMat;
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.copy(pos);
    mesh.rotation.y = Math.atan2(-forwardDir.x, -forwardDir.z);
    if (isPistol) mesh.rotation.x = -0.22;
    this.scene.add(mesh);

    const side = rightDir ? -0.55 : (Math.random() - 0.5) * 0.45;
    const rx = rightDir ? rightDir.x * side : 0;
    const rz = rightDir ? rightDir.z * side : 0;
    const vel = new THREE.Vector3(
      forwardDir.x * 0.75 + rx + (Math.random() - 0.5) * 0.35,
      -0.45,
      forwardDir.z * 0.75 + rz + (Math.random() - 0.5) * 0.35
    );
    this.droppedMags.push({
      mesh,
      vel,
      spin: new THREE.Vector3(5.2 + Math.random() * 2.5, (Math.random() - 0.5) * 4, 3.8 + Math.random() * 2),
      grounded: false,
      groundTimer: 2.2,
      maxLife: 5.5,
    });
  }

  fireWeapon({
    origin,
    forward,
    spread,
    weapon,
    shooter,
    bots,
    playerState,
    onHitBot,
    onHitPlayer,
    onHitTarget,
  }) {
    const pellets = weapon.pellets || 1;
    const targetMeshes = [];
    for (const b of bots) {
      if (b.alive && b !== shooter) {
        if (Array.isArray(b.hitMeshes) && b.hitMeshes.length) {
          for (let hIdx = 0; hIdx < b.hitMeshes.length; hIdx++) {
            targetMeshes.push(b.hitMeshes[hIdx]);
          }
        } else {
          if (b.headMesh?.isMesh) targetMeshes.push(b.headMesh);
          if (b.bodyMesh?.isMesh) targetMeshes.push(b.bodyMesh);
        }
      }
    }
    if (this.map.targets && this.map.targets.length && shooter.isPlayer) {
      for (const tm of this.map.targets) {
        const m = tm.mesh || tm;
        m.userData.isTarget = true;
        if (tm.group) m.userData.targetGroup = tm.group;
        targetMeshes.push(m);
      }
    }

    for (let i = 0; i < pellets; i++) {
      const dir = _tmpVec2.copy(forward);
      dir.x += (Math.random() - 0.5) * 2 * spread;
      dir.y += (Math.random() - 0.5) * 2 * spread;
      dir.z += (Math.random() - 0.5) * 2 * spread;
      dir.normalize();

      _raycaster.set(origin, dir);
      const maxRange = weapon.range || 120;
      let wallDist = maxRange;
      let hitWallSurface = false;
      if (this.map.hasGlbTriGrid?.()) {
        const triOrColHit = intersectRayColliders(origin, dir, maxRange, this.map.colliders, this.map);
        if (triOrColHit) {
          wallDist = triOrColHit.distance;
          hitWallSurface = true;
        }
        _raycaster.far = wallDist;
      } else {
        let colliderWallHit = null;
        if (this.map.isGlbMap && this.map.colliders?._rayGridQuery) {
          colliderWallHit = intersectRayColliders(origin, dir, maxRange, this.map.colliders);
          _raycaster.far = colliderWallHit ? Math.min(maxRange, colliderWallHit.distance + 0.25) : maxRange;
        } else {
          _raycaster.far = maxRange;
        }

        const wallHits = _raycaster.intersectObjects(this.map.meshObstacles, false);
        const realWallHit = wallHits.find((wh) => !wh.object.userData?.isTarget);
        const meshWallDist = realWallHit ? realWallHit.distance : maxRange;
        if (!colliderWallHit) {
          colliderWallHit = intersectRayColliders(origin, dir, meshWallDist, this.map.colliders);
        }
        wallDist = colliderWallHit ? Math.min(meshWallDist, colliderWallHit.distance) : meshWallDist;
        hitWallSurface = !!realWallHit || !!colliderWallHit;
      }

      let closestDist = wallDist;
      let hitBot = null;
      let hitTarget = null;
      let hitZone = 'body';
      const hitPoint = origin.clone().addScaledVector(dir, wallDist);

      if (targetMeshes.length > 0) {
        const botHits = _raycaster.intersectObjects(targetMeshes, false);
        for (const h of botHits) {
          if (h.distance <= closestDist + 0.001) {
            if (h.object.userData.isTarget) {
              closestDist = h.distance;
              hitTarget = h.object;
              hitPoint.copy(h.point);
              break;
            }
            const b = h.object.userData.bot;
            if (b && b.team !== shooter.team) {
              closestDist = h.distance;
              hitBot = b;
              const rawZone = h.object.userData.zone || 'body';
              if (rawZone === 'auto') {
                const relY = h.point.y - b.pos.y;
                hitZone = relY >= 1.38 ? 'head' : (relY <= 0.72 ? 'limb' : 'body');
              } else {
                hitZone = rawZone;
              }
              hitPoint.copy(h.point);
              break;
            }
          }
        }
      }

      // Expanded capsule ray fallback for mobile precision (registers grazing limb/torso shots reliably)
      if (!hitBot && !hitTarget && shooter.isPlayer) {
        for (const b of bots) {
          if (!b.alive || b.team === shooter.team) continue;
          const headCenter = new THREE.Vector3(b.pos.x, b.pos.y + 1.66, b.pos.z);
          const headHit = rayCapsuleClosest(origin, dir, headCenter, headCenter, 0.21, closestDist);
          if (headHit) {
            closestDist = headHit.distance;
            hitBot = b;
            hitZone = 'head';
            hitPoint.copy(headHit.point);
            continue;
          }
          const footPt = new THREE.Vector3(b.pos.x, b.pos.y + 0.16, b.pos.z);
          const neckPt = new THREE.Vector3(b.pos.x, b.pos.y + 1.50, b.pos.z);
          const bodyHit = rayCapsuleClosest(origin, dir, footPt, neckPt, 0.37, closestDist);
          if (bodyHit) {
            closestDist = bodyHit.distance;
            hitBot = b;
            hitZone = bodyHit.t > 0.85 ? 'head' : 'body';
            hitPoint.copy(bodyHit.point);
          }
        }
      }

      let hitPlayer = false;
      let playerHeadshot = false;
      if (!shooter.isPlayer && shooter.team !== playerState.team && playerState.alive) {
        const playerCenter = _tmpVec.set(playerState.pos.x, playerState.eyeY - 0.45, playerState.pos.z);
        const toPlayer = _tmpDir.subVectors(playerCenter, origin);
        const proj = toPlayer.dot(dir);
        if (proj > 0.3 && proj < closestDist) {
          const perp = origin.clone().addScaledVector(dir, proj).distanceTo(playerCenter);
          if (perp < 0.46) {
            const hitY = origin.y + dir.y * proj;
            playerHeadshot = hitY > playerState.eyeY - 0.16;
            hitPlayer = true;
            closestDist = proj;
            hitPoint.copy(origin).addScaledVector(dir, proj);
          }
        }
      }

      const tracerStart = shooter.isPlayer
        ? origin.clone().addScaledVector(dir, 0.55).add(new THREE.Vector3(0, -0.09, 0))
        : origin.clone().addScaledVector(dir, 0.4);
      this.spawnTracer(tracerStart, hitPoint, shooter.isPlayer ? 0xffe49e : 0xff9f68);

      const applyFalloff = (baseDmg, dist) => {
        if (!weapon.falloffEnd) return baseDmg;
        if (dist >= weapon.falloffEnd) return 0;
        const start = weapon.falloffStart || 0;
        if (dist <= start) return baseDmg;
        const t = (dist - start) / Math.max(0.1, weapon.falloffEnd - start);
        return baseDmg * Math.pow(1 - t, 1.85);
      };

      if (hitTarget) {
        this.spawnSparks(hitPoint, 0x22c55e, 6);
        const grp = hitTarget.userData?.targetGroup || hitTarget.parent;
        if (grp) {
          grp.rotation.x = -0.38;
          setTimeout(() => { if (grp) grp.rotation.x = 0; }, 320);
        }
        if (onHitTarget) onHitTarget(hitTarget, hitPoint);
      } else if (hitBot) {
        const isHead = hitZone === 'head';
        let dmg = applyFalloff(weapon.damage * (isHead ? weapon.headshotMult : 1.0), closestDist);
        if (dmg >= 0.5) {
          if (hitBot.armor > 0 && (!isHead || hitBot.helmet)) {
            dmg *= 0.55 + weapon.armorPen * 0.45;
            hitBot.armor = Math.max(0, hitBot.armor - dmg * 0.25);
          }
          const finalDmg = Math.max(1, Math.round(dmg));
          this.spawnSparks(hitPoint, 0xef4444, 4);
          onHitBot(hitBot, finalDmg, isHead, shooter, weapon, origin);
        }
      } else if (hitPlayer) {
        let dmg = applyFalloff(weapon.damage * (playerHeadshot ? weapon.headshotMult : 1.0), closestDist);
        if (dmg >= 0.5) {
          if (playerState.armor > 0 && (!playerHeadshot || playerState.helmet)) {
            dmg *= 0.55 + weapon.armorPen * 0.45;
            playerState.armor = Math.max(0, Math.round(playerState.armor - dmg * 0.25));
          }
          const finalDmg = Math.max(1, Math.round(dmg));
          onHitPlayer(finalDmg, playerHeadshot, shooter, weapon, origin);
        }
      } else if (hitWallSurface) {
        this.spawnSparks(hitPoint, 0xfcd34d, 3);
      }
    }
  }

  knifeSlash({ origin, forward, heavy, shooter, weapon, bots, onHitBot }) {
    const range = weapon.range || 2.65;
    let bestBot = null;
    let bestDist = range;
    for (const b of bots) {
      if (!b.alive || b.team === shooter.team) continue;
      const center = _tmpVec.set(b.pos.x, b.pos.y + 1.1, b.pos.z);
      const toBot = _tmpDir.subVectors(center, origin);
      const dist = toBot.length();
      if (dist <= bestDist) {
        toBot.normalize();
        if (toBot.dot(forward) > 0.52 && hasLineOfSight(origin, center, this.map.meshObstacles, [], this.map.colliders, false, this.map)) {
          bestDist = dist;
          bestBot = b;
        }
      }
    }
    if (bestBot) {
      const dmg = heavy ? weapon.heavyDamage : weapon.damage;
      this.spawnSparks(new THREE.Vector3(bestBot.pos.x, bestBot.pos.y + 1.2, bestBot.pos.z), 0xef4444, 6);
      onHitBot(bestBot, dmg, false, shooter, weapon, origin);
      return true;
    }
    return false;
  }

  throwGrenade(type, origin, dir, owner) {
    const colorMap = { he: 0x4d6b3c, smoke: 0x94a3b8, flash: 0xe2e8f0 };
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 10),
      new THREE.MeshStandardMaterial({ color: colorMap[type] || 0x4d6b3c, roughness: 0.45 })
    );
    mesh.position.copy(origin);
    mesh.castShadow = true;
    this.scene.add(mesh);

    const vel = dir.clone().multiplyScalar(17.5);
    vel.y += 3.2;

    this.grenades.push({
      type,
      mesh,
      pos: mesh.position,
      vel,
      owner,
      fuse: type === 'flash' ? 1.25 : type === 'he' ? 1.55 : 1.35,
    });
  }

  /**
   * Drops a sculpted 3D weapon physically onto the ground, retaining exact skin,
   * glowing rarity halo, and despawning strictly after 7.0 seconds.
   */
  spawnDroppedWeapon(weaponId, pos, clip, reserve, skinId = 1, statTrack = false, statKills = 0, throwDir = null) {
    const weapon = WEAPONS[weaponId];
    if (!weapon || weapon.slot === 3) return;

    const dropGroup = new THREE.Group();
    const weaponMesh = createWeaponWorldMesh(weaponId, skinId, statTrack, statKills);
    weaponMesh.rotation.z = Math.PI / 2 * 0.82;
    weaponMesh.scale.setScalar(1.15);
    dropGroup.add(weaponMesh);

    const skinObj = SKINS_CATALOG_40.find((s) => s.id === Number(skinId)) || SKINS_CATALOG_40[0];
    const rConf = RARITY_CONFIG[skinObj.rarity] || RARITY_CONFIG.Common;

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.44, 24),
      new THREE.MeshBasicMaterial({
        color: rConf.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.10;
    dropGroup.add(ring);

    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
    const startY = Math.max(getY(pos.x, pos.z, pos.y + 0.5) + 0.3, pos.y);
    dropGroup.position.set(pos.x, startY, pos.z);
    dropGroup.rotation.y = Math.random() * Math.PI * 2;
    this.scene.add(dropGroup);

    const vel = throwDir
      ? new THREE.Vector3(throwDir.x * 5.2, 2.8, throwDir.z * 5.2)
      : new THREE.Vector3((Math.random() - 0.5) * 2.2, 2.6, (Math.random() - 0.5) * 2.2);

    this.droppedWeapons.push({
      weaponId,
      skinId,
      statTrack,
      statKills,
      label: `${weapon.name}${skinId > 1 ? ` • ${skinObj.name}` : ''}`,
      rarityColor: rConf.color,
      group: dropGroup,
      weaponMesh,
      ring,
      pos: dropGroup.position,
      vel,
      clip,
      reserve,
      life: 7.0,
      maxLife: 7.0,
    });
    this.audio.playWeaponDrop();
  }

  getDroppedWeaponLabels(camera, viewW, viewH, playerPos) {
    const labels = [];
    for (const d of this.droppedWeapons) {
      const dist = playerPos.distanceTo(d.pos);
      if (dist > 14.0) continue;
      _projVec.set(d.pos.x, d.pos.y + 0.42, d.pos.z);
      _projVec.project(camera);
      if (_projVec.z > 1) continue;
      const sx = (_projVec.x * 0.5 + 0.5) * viewW;
      const sy = (-_projVec.y * 0.5 + 0.5) * viewH;
      labels.push({
        label: d.label,
        timeLeft: d.life,
        color: d.rarityColor,
        x: sx,
        y: sy,
        dist,
      });
    }
    return labels;
  }

  plantC4(site, pos) {
    const group = new THREE.Group();
    const packMat = new THREE.MeshStandardMaterial({ color: 0xc4ab6d, roughness: 0.78, metalness: 0.06 });
    const wrapMat = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.68, metalness: 0.16 });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x161c24, roughness: 0.56, metalness: 0.24 });
    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.52 });
    const bezelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.34, metalness: 0.65 });
    const keyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.32, metalness: 0.14 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.24, metalness: 0.90 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.26, metalness: 0.88 });

    // Dual explosive C4 bricks with chamfered end caps resting flat on ground
    const brickGeo = new THREE.BoxGeometry(0.165, 0.086, 0.33);
    for (const bx of [-0.088, 0.088]) {
      const brick = new THREE.Mesh(brickGeo, packMat);
      brick.position.set(bx, 0, 0);
      brick.castShadow = true;
      brick.receiveShadow = true;
      group.add(brick);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.169, 0.062, 0.055), wrapMat);
      collar.position.set(bx, 0, 0.13);
      group.add(collar);
    }

    // Binding tactical nylon straps + cam buckles on right edge
    const strapGeo = new THREE.BoxGeometry(0.352, 0.094, 0.036);
    const buckleGeo = new THREE.BoxGeometry(0.022, 0.034, 0.044);
    for (const sz of [-0.095, 0.095]) {
      const strap = new THREE.Mesh(strapGeo, strapMat);
      strap.position.set(0, 0, sz);
      strap.castShadow = true;
      group.add(strap);

      const buckle = new THREE.Mesh(buckleGeo, steelMat);
      buckle.position.set(0.174, 0.015, sz);
      group.add(buckle);
    }

    // Top PCB housing + corner screws + recessed LCD bezel + 4x3 keypad (center zone kept 100% wire-free)
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.024, 0.285), pcbMat);
    pcb.position.set(0, 0.052, 0);
    pcb.castShadow = true;
    group.add(pcb);

    const screwGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.008, 8);
    for (const sx of [-0.112, 0.112]) {
      for (const sz of [-0.128, 0.128]) {
        const screw = new THREE.Mesh(screwGeo, steelMat);
        screw.position.set(sx, 0.065, sz);
        group.add(screw);
      }
    }

    const lcdBezel = new THREE.Mesh(new THREE.BoxGeometry(0.162, 0.008, 0.076), bezelMat);
    lcdBezel.position.set(0.002, 0.064, -0.078);
    group.add(lcdBezel);

    const lcdMat = new THREE.MeshBasicMaterial({ map: createC4LcdTexture('7355608', true) });
    const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.148, 0.062), lcdMat);
    lcd.position.set(0.002, 0.069, -0.078);
    lcd.rotation.x = -Math.PI / 2;
    group.add(lcd);

    const keypadWell = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.006, 0.148), bezelMat);
    keypadWell.position.set(0.002, 0.064, 0.054);
    group.add(keypadWell);

    const keyGeo = new THREE.BoxGeometry(0.030, 0.014, 0.025);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        const key = new THREE.Mesh(keyGeo, keyMat);
        key.position.set(-0.036 + c * 0.038, 0.070, 0.002 + r * 0.034);
        group.add(key);
      }
    }

    // Side terminal blocks + brass blasting cap + cleanly routed perimeter wires (never crossing keypad or LCD)
    const termGeo = new THREE.BoxGeometry(0.024, 0.018, 0.062);
    const leftTerm = new THREE.Mesh(termGeo, bezelMat);
    leftTerm.position.set(-0.102, 0.068, 0.068);
    const rightTerm = new THREE.Mesh(termGeo, bezelMat);
    rightTerm.position.set(0.102, 0.068, -0.012);
    group.add(leftTerm, rightTerm);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.068, 10), brassMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(-0.102, 0.066, -0.078);
    group.add(cap);

    // Cleanly harnessed perimeter wiring: left side channel (red & yellow) + right/rear channel (blue)
    const wireSpecs = [
      {
        color: 0xef4444,
        pts: [
          new THREE.Vector3(-0.102, 0.068, -0.046),
          new THREE.Vector3(-0.126, 0.072, 0.002),
          new THREE.Vector3(-0.126, 0.068, 0.048),
          new THREE.Vector3(-0.102, 0.068, 0.068),
        ],
      },
      {
        color: 0xfacc15,
        pts: [
          new THREE.Vector3(-0.095, 0.066, -0.106),
          new THREE.Vector3(-0.118, 0.062, -0.126),
          new THREE.Vector3(0.0, 0.062, -0.132),
          new THREE.Vector3(0.102, 0.066, -0.118),
        ],
      },
      {
        color: 0x3b82f6,
        pts: [
          new THREE.Vector3(0.102, 0.068, -0.042),
          new THREE.Vector3(0.126, 0.070, 0.015),
          new THREE.Vector3(0.122, 0.064, 0.078),
          new THREE.Vector3(0.095, 0.062, 0.112),
        ],
      },
    ];
    for (const spec of wireSpecs) {
      const curve = new THREE.CatmullRomCurve3(spec.pts);
      const wire = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 14, 0.0046, 7, false),
        new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.42 })
      );
      group.add(wire);
    }

    const armSwitch = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.022, 8), steelMat);
    armSwitch.position.set(0.102, 0.074, 0.082);
    armSwitch.rotation.z = -0.35;
    group.add(armSwitch);

    const ledMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), ledMat);
    led.position.set(0.102, 0.073, -0.078);
    group.add(led);

    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
    const groundY = getY(pos.x, pos.z, pos.y + 0.5);
    group.position.set(pos.x, groundY + 0.045, pos.z);
    group.rotation.y = (pos.x + pos.z) * 0.35;
    this.scene.add(group);

    this.c4 = {
      siteId: site.id,
      pos: group.position.clone(),
      group,
      led,
      ledMat,
      timer: 40.0,
      beepCooldown: 1.0,
      blinkTimer: 0,
      defuseProgress: 0,
    };
  }

  update(dt, { playerState, bots, onHeDamageBot, onHeDamagePlayer, onPlayerFlash, onBombExplode }) {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      t.line.material.opacity = Math.max(0, t.life / 0.075);
      if (t.life <= 0) {
        this.scene.remove(t.line);
        t.line.geometry.dispose();
        t.line.material.dispose();
        this.tracers.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < 0.05) {
        p.mesh.position.y = 0.05;
        p.vel.y *= -0.35;
      }
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    // Physical Brass Shell Casings (1.0s grounded lifetime + solid collider bounce)
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const sh = this.shells[i];
      sh.maxLife -= dt;
      if (!sh.grounded) {
        sh.vel.y -= 15.0 * dt;
        sh.mesh.position.addScaledVector(sh.vel, dt);
        resolveHorizontalCollision(sh.mesh.position, 0.03, this.map.colliders, sh.mesh.position.y, 0.06, null, this.map, 0.08);
        sh.mesh.rotation.x += sh.spin.x * dt;
        sh.mesh.rotation.y += sh.spin.y * dt;

        const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
        const gy = getY(sh.mesh.position.x, sh.mesh.position.z, sh.mesh.position.y) + 0.015;
        if (sh.mesh.position.y <= gy) {
          sh.mesh.position.y = gy;
          if (Math.abs(sh.vel.y) > 0.72) {
            sh.vel.y *= -0.44;
            sh.vel.x *= 0.58;
            sh.vel.z *= 0.58;
            if (!sh.bounced) {
              sh.bounced = true;
              this.audio.playShellBounce();
            }
          } else {
            sh.vel.set(0, 0, 0);
            sh.spin.set(0, 0, 0);
            sh.mesh.rotation.x = 0;
            sh.mesh.rotation.z = 0;
            sh.grounded = true;
          }
        }
      } else {
        sh.groundTimer -= dt;
      }

      if (sh.groundTimer <= 0 || sh.maxLife <= 0) {
        this.scene.remove(sh.mesh);
        this.shells.splice(i, 1);
      }
    }

    // Physical Dropped Magazines on Reload (2.0s grounded lifetime + solid collider bounce)
    for (let i = this.droppedMags.length - 1; i >= 0; i--) {
      const mg = this.droppedMags[i];
      mg.maxLife -= dt;
      if (!mg.grounded) {
        mg.vel.y -= 14.5 * dt;
        mg.mesh.position.addScaledVector(mg.vel, dt);
        resolveHorizontalCollision(mg.mesh.position, 0.06, this.map.colliders, mg.mesh.position.y, 0.14, null, this.map, 0.08);
        mg.mesh.rotation.x += (mg.spin?.x || 4.5) * dt;
        mg.mesh.rotation.z += (mg.spin?.z || 2.5) * dt;
        const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
        const gy = getY(mg.mesh.position.x, mg.mesh.position.z, mg.mesh.position.y) + 0.025;
        if (mg.mesh.position.y <= gy) {
          mg.mesh.position.y = gy;
          if (Math.abs(mg.vel.y) > 0.85) {
            mg.vel.y *= -0.28;
            mg.vel.x *= 0.52;
            mg.vel.z *= 0.52;
          } else {
            mg.vel.set(0, 0, 0);
            mg.mesh.rotation.x = Math.PI / 2;
            mg.mesh.rotation.z = Math.PI / 2;
            mg.grounded = true;
          }
        }
      } else {
        mg.groundTimer -= dt;
      }

      if (mg.groundTimer <= 0 || mg.maxLife <= 0) {
        this.scene.remove(mg.mesh);
        this.droppedMags.splice(i, 1);
      }
    }

    // Physical Dropped Weapons (Exact 7.0s timer + gravity + gentle hover spin + fade/shrink out)
    for (let i = this.droppedWeapons.length - 1; i >= 0; i--) {
      const d = this.droppedWeapons[i];
      d.life -= dt;

      d.vel.y -= 17.5 * dt;
      d.pos.addScaledVector(d.vel, dt);
      resolveHorizontalCollision(d.pos, 0.35, this.map.colliders, d.pos.y, 0.45, null, this.map, 0.12);

      const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
      const gy = getY(d.pos.x, d.pos.z, d.pos.y) + 0.14;
      if (d.pos.y <= gy) {
        d.pos.y = gy;
        if (Math.abs(d.vel.y) > 1.0) {
          d.vel.y *= -0.32;
          d.vel.x *= 0.55;
          d.vel.z *= 0.55;
        } else {
          d.vel.set(0, 0, 0);
        }
      }

      d.weaponMesh.rotation.y += dt * 1.1;
      if (d.life < 0.75) {
        const s = Math.max(0.01, d.life / 0.75);
        d.group.scale.setScalar(s);
        d.ring.material.opacity = 0.55 * s;
      }

      if (d.life <= 0) {
        this.scene.remove(d.group);
        disposeObject3D(d.group);
        this.droppedWeapons.splice(i, 1);
      }
    }

    for (let i = this.smokeVolumes.length - 1; i >= 0; i--) {
      const s = this.smokeVolumes[i];
      s.life -= dt;
      if (s.life < 2.2) {
        const fade = Math.max(0, s.life / 2.2);
        s.group.children.forEach((m) => {
          m.material.opacity = 0.78 * fade;
        });
      }
      if (s.life <= 0) {
        this.scene.remove(s.group);
        disposeObject3D(s.group);
        this.smokeVolumes.splice(i, 1);
      }
    }

    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.fuse -= dt;
      g.vel.y -= 18.0 * dt;

      const prevX = g.pos.x;
      const prevZ = g.pos.z;
      g.pos.addScaledVector(g.vel, dt);

      if (this.map.hasGlbTriGrid?.()) {
        const preX = g.pos.x;
        const preZ = g.pos.z;
        this.map.resolveActorCollision(g.pos, 0.14, g.pos.y - 0.14, 0.28, 0.02, { x: prevX, y: g.pos.y, z: prevZ });
        const dxN = g.pos.x - preX;
        const dzN = g.pos.z - preZ;
        const nLen = Math.hypot(dxN, dzN);
        if (nLen > 0.001) {
          const nx = dxN / nLen;
          const nz = dzN / nLen;
          const vn = g.vel.x * nx + g.vel.z * nz;
          if (vn < 0) {
            g.vel.x -= 1.52 * vn * nx;
            g.vel.z -= 1.52 * vn * nz;
          } else {
            g.vel.x *= 0.65;
            g.vel.z *= 0.65;
          }
          this.audio.playGrenadeBounce();
        }
      }
      const gColliders = this.map.colliders._gridQuery
        ? this.map.colliders._gridQuery(g.pos.x, g.pos.z, 2.5)
        : this.map.colliders;
      const glbRuntimeOnly = !!this.map.hasGlbTriGrid?.();
      for (const box of gColliders) {
        if (glbRuntimeOnly && box.tag !== 'barrier' && box.tag !== 'wingman_block') continue;
        if (pointInsideCollider(g.pos, box, 0.13)) {
          g.pos.x = prevX;
          g.pos.z = prevZ;
          g.vel.x *= -0.52;
          g.vel.z *= -0.52;
          this.audio.playGrenadeBounce();
          break;
        }
      }

      const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
      const gy = getY(g.pos.x, g.pos.z, g.pos.y) + 0.12;
      if (g.pos.y <= gy) {
        g.pos.y = gy;
        if (Math.abs(g.vel.y) > 1.4) {
          g.vel.y *= -0.45;
          g.vel.x *= 0.72;
          g.vel.z *= 0.72;
          this.audio.playGrenadeBounce();
        } else {
          g.vel.y = 0;
          g.vel.x *= 0.85;
          g.vel.z *= 0.85;
        }
      }

      if (g.fuse <= 0) {
        const detPos = g.pos.clone();
        this.scene.remove(g.mesh);
        g.mesh.geometry?.dispose();
        g.mesh.material?.dispose();
        this.grenades.splice(i, 1);

        if (g.type === 'he') {
          this._detonateHE(detPos, g.owner, bots, playerState, onHeDamageBot, onHeDamagePlayer);
        } else if (g.type === 'smoke') {
          this._detonateSmoke(detPos);
        } else if (g.type === 'flash') {
          this._detonateFlash(detPos, g.owner, bots, playerState, onPlayerFlash);
        }
      }
    }

    if (this.c4) {
      this.c4.timer -= dt;
      this.c4.beepCooldown -= dt;
      if (this.c4.blinkTimer > 0) {
        this.c4.blinkTimer -= dt;
        if (this.c4.blinkTimer <= 0) {
          this.c4.ledMat.color.setHex(0xff1e1e);
          this.c4.led.scale.setScalar(1.0);
        }
      }
      if (this.c4.beepCooldown <= 0) {
        const urgent = this.c4.timer < 10.0;
        const interval = Math.max(0.14, (this.c4.timer / 40.0) * 1.15);
        this.c4.beepCooldown = interval;
        this.audio.playBombBeep(urgent);
        this.c4.ledMat.color.setHex(0xffffff);
        this.c4.led.scale.setScalar(1.45);
        this.c4.blinkTimer = 0.08;
      }
      if (this.c4.timer <= 0) {
        const blastPos = this.c4.pos.clone();
        this.scene.remove(this.c4.group);
        disposeObject3D(this.c4.group);
        this.c4 = null;
        this.audio.playExplosion(1.0);
        this.spawnSparks(blastPos, 0xff5500, 24);
        onBombExplode(blastPos);
      }
    }
  }

  _detonateHE(pos, owner, bots, playerState, onHeDamageBot, onHeDamagePlayer) {
    const pDist = pos.distanceTo(playerState.pos);
    this.audio.playExplosion(Math.max(0.15, 1.0 - pDist / 45));
    this.spawnSparks(pos, 0xff6b00, 20);

    const isBotOwner = owner && !owner.isPlayer;
    const radius = 8.5;
    for (const b of bots) {
      if (!b.alive) continue;
      if (isBotOwner && b.team === owner.team) continue;
      const bPos = new THREE.Vector3(b.pos.x, b.pos.y + 1.0, b.pos.z);
      const d = pos.distanceTo(bPos);
      if (d < radius && hasLineOfSight(pos.clone().add(new THREE.Vector3(0, 0.3, 0)), bPos, this.map.meshObstacles, [], this.map.colliders, false, this.map)) {
        const dmg = Math.round(92 * (1 - d / radius));
        if (dmg > 2) onHeDamageBot(b, dmg, owner);
      }
    }

    if (playerState.alive && !(isBotOwner && owner.team === playerState.team)) {
      const pPos = new THREE.Vector3(playerState.pos.x, playerState.eyeY - 0.5, playerState.pos.z);
      const d = pos.distanceTo(pPos);
      if (d < radius && hasLineOfSight(pos.clone().add(new THREE.Vector3(0, 0.3, 0)), pPos, this.map.meshObstacles, [], this.map.colliders, false, this.map)) {
        const raw = 92 * (1 - d / radius);
        const dmg = Math.round(raw * (playerState.armor > 0 ? 0.65 : 1.0));
        onHeDamagePlayer(dmg, pos, Math.max(0, 1 - d / 14));
      }
    }
  }

  _detonateSmoke(pos) {
    this.audio.playSmokeHiss();
    const group = new THREE.Group();
    const puffs = [
      [0, 1.3, 0, 2.7],
      [-1.5, 1.0, 0.9, 2.2],
      [1.5, 1.1, -0.8, 2.2],
      [0.6, 2.3, 1.1, 2.1],
      [-0.9, 2.1, -1.2, 2.1],
    ];
    for (const [ox, oy, oz, r] of puffs) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(r, 12, 10),
        new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          transparent: true,
          opacity: 0.78,
          roughness: 1.0,
          depthWrite: false,
        })
      );
      m.position.set(pos.x + ox, pos.y + oy, pos.z + oz);
      group.add(m);
    }
    this.scene.add(group);
    this.smokeVolumes.push({
      pos: pos.clone().add(new THREE.Vector3(0, 1.4, 0)),
      radius: 4.1,
      group,
      life: 14.0,
    });
  }

  _detonateFlash(pos, owner, bots, playerState, onPlayerFlash) {
    this.spawnSparks(pos, 0xffffff, 10);
    const isBotOwner = owner && !owner.isPlayer;

    if (playerState.alive && !(isBotOwner && owner.team === playerState.team)) {
      const eye = new THREE.Vector3(playerState.pos.x, playerState.eyeY, playerState.pos.z);
      const toFlash = pos.clone().sub(eye);
      const dist = toFlash.length();
      if (dist < 32 && hasLineOfSight(eye, pos.clone().add(new THREE.Vector3(0, 0.25, 0)), this.map.meshObstacles, [], this.map.colliders, false, this.map)) {
        toFlash.normalize();
        const facing = playerState.lookDir.dot(toFlash);
        if (facing > -0.15) {
          const factor = Math.min(1.0, (0.35 + Math.max(0, facing) * 0.75) * Math.max(0.25, 1 - dist / 34));
          this.audio.playFlashbang(factor);
          onPlayerFlash(factor);
        }
      }
    }

    for (const b of bots) {
      if (!b.alive) continue;
      if (isBotOwner && b.team === owner.team) continue;
      const eye = new THREE.Vector3(b.pos.x, b.pos.y + 1.5, b.pos.z);
      if (eye.distanceTo(pos) < 22 && hasLineOfSight(eye, pos, this.map.meshObstacles, [], this.map.colliders, false, this.map)) {
        b.flashTimer = 2.6;
      }
    }
  }
}
