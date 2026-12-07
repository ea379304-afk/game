import * as THREE from 'three';

const CELL_SIZE = 2.0;
const AGENT_CLEARANCE = 0.50;
const MAX_STEP_HEIGHT = 1.28;

function cross2D(ax, az, bx, bz, cx, cz) {
  return (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
}

class MinHeap {
  constructor() {
    this.data = [];
  }
  get size() {
    return this.data.length;
  }
  push(item) {
    this.data.push(item);
    let i = this.data.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.data[p].f <= this.data[i].f) break;
      const tmp = this.data[p];
      this.data[p] = this.data[i];
      this.data[i] = tmp;
      i = p;
    }
  }
  pop() {
    const top = this.data[0];
    const last = this.data.pop();
    if (this.data.length > 0) {
      this.data[0] = last;
      let i = 0;
      const n = this.data.length;
      while (true) {
        let best = i;
        const l = (i << 1) + 1;
        const r = l + 1;
        if (l < n && this.data[l].f < this.data[best].f) best = l;
        if (r < n && this.data[r].f < this.data[best].f) best = r;
        if (best === i) break;
        const tmp = this.data[i];
        this.data[i] = this.data[best];
        this.data[best] = tmp;
        i = best;
      }
    }
    return top;
  }
}

function isPointBlockedByColliders(x, y, z, radius, colliders) {
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (y >= c.maxY - 0.15) continue;
    if (y + 1.62 <= c.minY + 0.05) continue;

    if (c.rotY !== undefined && c.cx !== undefined) {
      const dx = x - c.cx;
      const dz = z - c.cz;
      const lx = dx * c.cos - dz * c.sin;
      const lz = dx * c.sin + dz * c.cos;
      if (Math.abs(lx) < c.halfW + radius && Math.abs(lz) < c.halfD + radius) {
        return true;
      }
    } else {
      if (
        x > c.minX - radius && x < c.maxX + radius &&
        z > c.minZ - radius && z < c.maxZ + radius
      ) {
        return true;
      }
    }
  }
  return false;
}

export class NavMesh {
  constructor({ polygons, geometry, cellSize, minCoord, cols }) {
    this.polygons = polygons;
    this.geometry = geometry;
    this.cellSize = cellSize;
    this.minCoord = minCoord;
    this.cols = cols;
  }

  /**
   * Finds the closest NavMesh polygon containing or nearest to a world 3D position.
   */
  getClosestPoly(pos) {
    if (!this.polygons.length || !pos) return null;
    let best = null;
    let bestScore = Infinity;

    for (let i = 0; i < this.polygons.length; i++) {
      const p = this.polygons[i];
      const cx = Math.max(p.minX, Math.min(pos.x, p.maxX));
      const cz = Math.max(p.minZ, Math.min(pos.z, p.maxZ));
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const horizDistSq = dx * dx + dz * dz;
      const dy = Math.abs((pos.y || 0) - p.y);
      const score = horizDistSq + dy * dy * 4.0;
      if (score < bestScore) {
        bestScore = score;
        best = p;
        if (horizDistSq < 0.001 && dy < 0.9) return p;
      }
    }
    return best;
  }

  addTraffic(polyIds, delta = 1) {
    if (!polyIds) return;
    for (let i = 0; i < polyIds.length; i++) {
      const p = this.polygons[polyIds[i]];
      if (p) p.traffic = Math.max(0, p.traffic + delta);
    }
  }

  resetTraffic() {
    for (let i = 0; i < this.polygons.length; i++) {
      this.polygons[i].traffic = 0;
    }
  }

  /**
   * Computes an A* polygon corridor + Funnel string-pulled path in 3D world space.
   * Supports congestion avoidance (`trafficWeight`), lane diversity (`lateralBias`),
   * and tactical threat avoidance (`avoidPos`).
   */
  findPath(startPos, endPos, options = {}) {
    const startPoly = this.getClosestPoly(startPos);
    const goalPoly = this.getClosestPoly(endPos);
    if (!startPoly || !goalPoly) {
      return { waypoints: [{ x: endPos.x, y: endPos.y || 0, z: endPos.z }], polyIds: [] };
    }

    const startPt = { x: startPos.x, y: startPoly.y, z: startPos.z };
    const endPt = {
      x: Math.max(goalPoly.minX + 0.35, Math.min(endPos.x, goalPoly.maxX - 0.35)),
      y: goalPoly.y,
      z: Math.max(goalPoly.minZ + 0.35, Math.min(endPos.z, goalPoly.maxZ - 0.35)),
    };

    if (startPoly.id === goalPoly.id) {
      return { waypoints: [endPt], polyIds: [startPoly.id] };
    }

    const {
      lateralBias = 0,
      trafficWeight = 2.4,
      avoidPos = null,
      avoidRadius = 11.0,
      avoidPenalty = 16.0,
    } = options;

    const total = this.polygons.length;
    const gScore = new Float32Array(total).fill(Infinity);
    const closed = new Uint8Array(total);
    const cameFrom = new Int32Array(total).fill(-1);
    const camePortalIdx = new Int32Array(total).fill(-1);

    // Precompute start->goal axis for lateral corridor diversity across 10v10 teammates
    const sgX = endPt.x - startPt.x;
    const sgZ = endPt.z - startPt.z;
    const sgLen = Math.hypot(sgX, sgZ) || 1;
    const perpX = -sgZ / sgLen;
    const perpZ = sgX / sgLen;

    const open = new MinHeap();
    gScore[startPoly.id] = 0;
    open.push({
      id: startPoly.id,
      f: Math.hypot(goalPoly.cx - startPoly.cx, goalPoly.cz - startPoly.cz),
    });

    let found = false;
    let expansions = 0;
    const maxExpansions = total * 2 + 64;

    while (open.size > 0 && expansions < maxExpansions) {
      const curr = open.pop();
      const cid = curr.id;
      if (closed[cid]) continue;
      closed[cid] = 1;
      expansions++;

      if (cid === goalPoly.id) {
        found = true;
        break;
      }

      const polyA = this.polygons[cid];
      const neighs = polyA.neighbors;
      for (let i = 0; i < neighs.length; i++) {
        const edge = neighs[i];
        const nid = edge.polyId;
        if (closed[nid]) continue;

        const polyB = this.polygons[nid];
        let stepCost = edge.cost + polyB.traffic * trafficWeight;

        // Lateral corridor bias spreads 10 bots onto left, center, and right lanes
        if (lateralBias !== 0) {
          const latProj = (polyB.cx - startPt.x) * perpX + (polyB.cz - startPt.z) * perpZ;
          const desiredSide = lateralBias * 14.0;
          stepCost += Math.min(8.0, Math.abs(latProj - desiredSide) * 0.14);
        }

        // Tactical threat avoidance for flanking or safe cover rotations
        if (avoidPos) {
          const dThreat = Math.hypot(polyB.cx - avoidPos.x, polyB.cz - avoidPos.z);
          if (dThreat < avoidRadius) {
            stepCost += (1 - dThreat / avoidRadius) * avoidPenalty;
          }
        }

        const tentativeG = gScore[cid] + stepCost;
        if (tentativeG < gScore[nid]) {
          gScore[nid] = tentativeG;
          cameFrom[nid] = cid;
          camePortalIdx[nid] = i;
          const h = Math.hypot(goalPoly.cx - polyB.cx, goalPoly.cz - polyB.cz) + Math.abs(goalPoly.y - polyB.y) * 1.4;
          open.push({ id: nid, f: tentativeG + h });
        }
      }
    }

    if (!found) {
      return { waypoints: [endPt], polyIds: [startPoly.id] };
    }

    // Reconstruct polygon chain + portal edges
    const polyIds = [];
    const portals = [];
    let walk = goalPoly.id;
    while (walk !== -1) {
      polyIds.push(walk);
      const prev = cameFrom[walk];
      if (prev !== -1) {
        const edge = this.polygons[prev].neighbors[camePortalIdx[walk]];
        portals.push({
          left: edge.left,
          right: edge.right,
          y: (this.polygons[prev].y + this.polygons[walk].y) * 0.5,
        });
      }
      walk = prev;
    }
    polyIds.reverse();
    portals.reverse();

    // Simple Stupid Funnel Algorithm (String Pulling) for smooth corner-hugging waypoints
    const waypoints = this._stringPull(startPt, endPt, portals);
    return { waypoints, polyIds };
  }

  _stringPull(startPt, endPt, portals) {
    if (!portals.length) return [endPt];

    const pts = [];
    const funnelPortals = [
      { left: startPt, right: startPt, y: startPt.y },
      ...portals,
      { left: endPt, right: endPt, y: endPt.y },
    ];

    let apex = startPt;
    let left = startPt;
    let right = startPt;
    let apexIndex = 0;
    let leftIndex = 0;
    let rightIndex = 0;

    for (let i = 1; i < funnelPortals.length; i++) {
      const pLeft = funnelPortals[i].left;
      const pRight = funnelPortals[i].right;
      const pY = funnelPortals[i].y;

      // Tighten right side
      if (cross2D(apex.x, apex.z, right.x, right.z, pRight.x, pRight.z) <= 0.0001) {
        if (
          (apex.x === right.x && apex.z === right.z) ||
          cross2D(apex.x, apex.z, left.x, left.z, pRight.x, pRight.z) > 0.0001
        ) {
          right = { x: pRight.x, y: pY, z: pRight.z };
          rightIndex = i;
        } else {
          // Right crossed over left -> emit left apex
          if (!pts.length || Math.hypot(left.x - pts[pts.length - 1].x, left.z - pts[pts.length - 1].z) > 0.6) {
            pts.push({ x: left.x, y: left.y ?? pY, z: left.z });
          }
          apex = left;
          apexIndex = leftIndex;
          left = apex;
          right = apex;
          leftIndex = apexIndex;
          rightIndex = apexIndex;
          i = apexIndex;
          continue;
        }
      }

      // Tighten left side
      if (cross2D(apex.x, apex.z, left.x, left.z, pLeft.x, pLeft.z) >= -0.0001) {
        if (
          (apex.x === left.x && apex.z === left.z) ||
          cross2D(apex.x, apex.z, right.x, right.z, pLeft.x, pLeft.z) < -0.0001
        ) {
          left = { x: pLeft.x, y: pY, z: pLeft.z };
          leftIndex = i;
        } else {
          // Left crossed over right -> emit right apex
          if (!pts.length || Math.hypot(right.x - pts[pts.length - 1].x, right.z - pts[pts.length - 1].z) > 0.6) {
            pts.push({ x: right.x, y: right.y ?? pY, z: right.z });
          }
          apex = right;
          apexIndex = rightIndex;
          left = apex;
          right = apex;
          leftIndex = apexIndex;
          rightIndex = apexIndex;
          i = apexIndex;
          continue;
        }
      }
    }

    if (!pts.length || Math.hypot(endPt.x - pts[pts.length - 1].x, endPt.z - pts[pts.length - 1].z) > 0.5) {
      pts.push(endPt);
    }
    return pts;
  }

  dispose() {
    this.geometry?.dispose();
  }
}

/**
 * Generates a connected 2.5D NavMesh directly from the 3D map colliders, ramps, platforms, and spawns.
 */
export function buildMapNavMesh({ colliders, spawns, sites, waypoints, halfExtent, getGroundHeight }) {
  const bound = Math.max(24, (halfExtent || 56) - 0.5);
  const minCoord = -bound;
  const cols = Math.floor((bound * 2) / CELL_SIZE);
  const totalCells = cols * cols;

  const cellY = new Float32Array(totalCells);
  const cellBlocked = new Uint8Array(totalCells);
  const reachable = new Uint8Array(totalCells);
  const polyGrid = new Int32Array(totalCells).fill(-1);

  const cellCenterX = (gx) => minCoord + (gx + 0.5) * CELL_SIZE;
  const cellCenterZ = (gz) => minCoord + (gz + 0.5) * CELL_SIZE;
  const toGrid = (v) => Math.max(0, Math.min(cols - 1, Math.floor((v - minCoord) / CELL_SIZE)));

  for (let gz = 0; gz < cols; gz++) {
    const wz = cellCenterZ(gz);
    for (let gx = 0; gx < cols; gx++) {
      const idx = gz * cols + gx;
      const wx = cellCenterX(gx);
      const wy = getGroundHeight(wx, wz, 2.2);
      cellY[idx] = wy;
      if (isPointBlockedByColliders(wx, wy, wz, AGENT_CLEARANCE, colliders)) {
        cellBlocked[idx] = 1;
      }
    }
  }

  // Multi-seed BFS flood fill inside perimeter walls so exterior space is automatically excluded
  const queue = new Int32Array(totalCells);
  let qHead = 0;
  let qTail = 0;

  const trySeed = (pt) => {
    if (!pt) return;
    const sgx = toGrid(pt.x);
    const sgz = toGrid(pt.z);
    for (let r = 0; r <= 3; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const gx = sgx + dx;
          const gz = sgz + dz;
          if (gx < 0 || gx >= cols || gz < 0 || gz >= cols) continue;
          const idx = gz * cols + gx;
          if (!cellBlocked[idx]) {
            if (!reachable[idx]) {
              reachable[idx] = 1;
              queue[qTail++] = idx;
            }
            return;
          }
        }
      }
    }
  };

  if (spawns?.T?.length) spawns.T.forEach(trySeed);
  if (spawns?.CT?.length) spawns.CT.forEach(trySeed);
  if (sites?.A) trySeed(sites.A);
  if (sites?.B) trySeed(sites.B);
  if (waypoints) Object.values(waypoints).forEach(trySeed);

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (qHead < qTail) {
    const curr = queue[qHead++];
    const gx = curr % cols;
    const gz = (curr / cols) | 0;
    const yA = cellY[curr];
    const xA = cellCenterX(gx);
    const zA = cellCenterZ(gz);

    for (let d = 0; d < 4; d++) {
      const nx = gx + dirs[d][0];
      const nz = gz + dirs[d][1];
      if (nx < 0 || nx >= cols || nz < 0 || nz >= cols) continue;
      const nIdx = nz * cols + nx;
      if (reachable[nIdx] || cellBlocked[nIdx]) continue;

      const yB = cellY[nIdx];
      if (Math.abs(yA - yB) > MAX_STEP_HEIGHT) continue;

      const midX = (xA + cellCenterX(nx)) * 0.5;
      const midZ = (zA + cellCenterZ(nz)) * 0.5;
      if (isPointBlockedByColliders(midX, Math.min(yA, yB), midZ, 0.34, colliders)) continue;

      reachable[nIdx] = 1;
      queue[qTail++] = nIdx;
    }
  }

  // Greedy maximal convex quad merging (keeps flat ground large and ramps fine-grained)
  const polygons = [];
  for (let gz = 0; gz < cols; gz++) {
    for (let gx = 0; gx < cols; gx++) {
      const startIdx = gz * cols + gx;
      if (!reachable[startIdx] || polyGrid[startIdx] !== -1) continue;

      const baseY = cellY[startIdx];
      let w = 1;
      while (gx + w < cols) {
        const nextIdx = gz * cols + (gx + w);
        if (!reachable[nextIdx] || polyGrid[nextIdx] !== -1) break;
        if (Math.abs(cellY[nextIdx] - baseY) > 0.35) break;
        w++;
      }

      let h = 1;
      expandH: while (gz + h < cols) {
        for (let k = 0; k < w; k++) {
          const checkIdx = (gz + h) * cols + (gx + k);
          if (!reachable[checkIdx] || polyGrid[checkIdx] !== -1) break expandH;
          if (Math.abs(cellY[checkIdx] - baseY) > 0.35) break expandH;
        }
        h++;
      }

      const pid = polygons.length;
      let sumY = 0;
      for (let dz = 0; dz < h; dz++) {
        for (let dx = 0; dx < w; dx++) {
          const cIdx = (gz + dz) * cols + (gx + dx);
          polyGrid[cIdx] = pid;
          sumY += cellY[cIdx];
        }
      }

      const minX = minCoord + gx * CELL_SIZE;
      const maxX = minCoord + (gx + w) * CELL_SIZE;
      const minZ = minCoord + gz * CELL_SIZE;
      const maxZ = minCoord + (gz + h) * CELL_SIZE;
      const avgY = sumY / (w * h);

      polygons.push({
        id: pid,
        gx0: gx,
        gz0: gz,
        gx1: gx + w - 1,
        gz1: gz + h - 1,
        minX,
        maxX,
        minZ,
        maxZ,
        cx: (minX + maxX) * 0.5,
        cz: (minZ + maxZ) * 0.5,
        y: avgY,
        traffic: 0,
        neighbors: [],
      });
    }
  }

  // Build shared portal edges between adjacent NavMesh polygons
  const pairSeen = new Set();
  const tryConnectPolys = (idA, idB) => {
    if (idA === -1 || idB === -1 || idA === idB) return;
    const key = idA < idB ? `${idA}_${idB}` : `${idB}_${idA}`;
    if (pairSeen.has(key)) return;
    pairSeen.add(key);

    const A = polygons[idA];
    const B = polygons[idB];
    if (Math.abs(A.y - B.y) > MAX_STEP_HEIGHT) return;

    let p0x, p0z, p1x, p1z;
    // Vertical shared edge (X aligned)
    if (Math.abs(A.maxX - B.minX) < 0.05 || Math.abs(B.maxX - A.minX) < 0.05) {
      const edgeX = Math.abs(A.maxX - B.minX) < 0.05 ? A.maxX : B.maxX;
      const z0 = Math.max(A.minZ, B.minZ);
      const z1 = Math.min(A.maxZ, B.maxZ);
      if (z1 - z0 < CELL_SIZE * 0.45) return;
      const inset = Math.min(0.42, (z1 - z0) * 0.2);
      p0x = edgeX; p0z = z0 + inset;
      p1x = edgeX; p1z = z1 - inset;
    } else if (Math.abs(A.maxZ - B.minZ) < 0.05 || Math.abs(B.maxZ - A.minZ) < 0.05) {
      // Horizontal shared edge (Z aligned)
      const edgeZ = Math.abs(A.maxZ - B.minZ) < 0.05 ? A.maxZ : B.maxZ;
      const x0 = Math.max(A.minX, B.minX);
      const x1 = Math.min(A.maxX, B.maxX);
      if (x1 - x0 < CELL_SIZE * 0.45) return;
      const inset = Math.min(0.42, (x1 - x0) * 0.2);
      p0x = x0 + inset; p0z = edgeZ;
      p1x = x1 - inset; p1z = edgeZ;
    } else {
      return;
    }

    const midX = (p0x + p1x) * 0.5;
    const midZ = (p0z + p1z) * 0.5;
    if (isPointBlockedByColliders(midX, Math.min(A.y, B.y), midZ, 0.34, colliders)) return;

    const cost = Math.hypot(B.cx - A.cx, B.cz - A.cz) + Math.abs(B.y - A.y) * 1.4;

    const addDirectedPortal = (fromPoly, toPoly) => {
      // Enforce consistent Left/Right portal winding relative to fromPoly -> toPoly
      const cross = cross2D(fromPoly.cx, fromPoly.cz, p0x, p0z, p1x, p1z);
      const right = cross <= 0 ? { x: p0x, z: p0z } : { x: p1x, z: p1z };
      const left = cross <= 0 ? { x: p1x, z: p1z } : { x: p0x, z: p0z };
      fromPoly.neighbors.push({ polyId: toPoly.id, left, right, cost });
    };

    addDirectedPortal(A, B);
    addDirectedPortal(B, A);
  };

  for (let i = 0; i < polygons.length; i++) {
    const p = polygons[i];
    // Scan right boundary cells
    if (p.gx1 + 1 < cols) {
      for (let gz = p.gz0; gz <= p.gz1; gz++) {
        const nid = polyGrid[gz * cols + (p.gx1 + 1)];
        if (nid !== -1) tryConnectPolys(p.id, nid);
      }
    }
    // Scan bottom boundary cells
    if (p.gz1 + 1 < cols) {
      for (let gx = p.gx0; gx <= p.gx1; gx++) {
        const nid = polyGrid[(p.gz1 + 1) * cols + gx];
        if (nid !== -1) tryConnectPolys(p.id, nid);
      }
    }
  }

  // Construct Three.js BufferGeometry representing the triangulated NavMesh surface
  const positions = new Float32Array(polygons.length * 18); // 2 triangles * 3 verts * 3 floats
  let ptr = 0;
  for (let i = 0; i < polygons.length; i++) {
    const p = polygons[i];
    const y00 = getGroundHeight(p.minX + 0.1, p.minZ + 0.1, 2.2) + 0.05;
    const y10 = getGroundHeight(p.maxX - 0.1, p.minZ + 0.1, 2.2) + 0.05;
    const y11 = getGroundHeight(p.maxX - 0.1, p.maxZ - 0.1, 2.2) + 0.05;
    const y01 = getGroundHeight(p.minX + 0.1, p.maxZ - 0.1, 2.2) + 0.05;

    // Tri 1
    positions[ptr++] = p.minX; positions[ptr++] = y00; positions[ptr++] = p.minZ;
    positions[ptr++] = p.maxX; positions[ptr++] = y11; positions[ptr++] = p.maxZ;
    positions[ptr++] = p.maxX; positions[ptr++] = y10; positions[ptr++] = p.minZ;
    // Tri 2
    positions[ptr++] = p.minX; positions[ptr++] = y00; positions[ptr++] = p.minZ;
    positions[ptr++] = p.minX; positions[ptr++] = y01; positions[ptr++] = p.maxZ;
    positions[ptr++] = p.maxX; positions[ptr++] = y11; positions[ptr++] = p.maxZ;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.computeVertexNormals();

  return new NavMesh({
    polygons,
    geometry,
    cellSize: CELL_SIZE,
    minCoord,
    cols,
  });
}
