const CELL_SIZE = 1.5;
const AGENT_CLEARANCE = 0.36;
const MAX_STEP_HEIGHT = 1.32;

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
  const list = colliders._gridQuery ? colliders._gridQuery(x, z, radius + 1.5) : colliders;
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (c.tag === 'target') continue;
    if (y >= c.maxY - 0.15) continue;
    if (y + 1.62 <= c.minY + 0.05) continue;

    if (c.rotY !== undefined && c.cx !== undefined && c.rotY !== 0) {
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
  constructor({
    polygons,
    geometry = null,
    cellSize,
    minCoord,
    cols,
    polyGridLayers = null,
    tacticalZones = [],
    coverAnchors = [],
  }) {
    this.polygons = polygons;
    this.geometry = geometry;
    this.cellSize = cellSize;
    this.minCoord = minCoord;
    this.cols = cols;
    this.polyGridLayers = polyGridLayers;
    this.tacticalZones = tacticalZones;
    this.coverAnchors = coverAnchors;
  }

  /**
   * Finds the closest NavMesh polygon containing or nearest to a world 3D position in O(1) via grid lookup.
   */
  getClosestPoly(pos) {
    if (!this.polygons.length || !pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.z)) return null;
    const py = Number.isFinite(pos.y) ? pos.y : 0;

    if (this.polyGridLayers) {
      const gx = Math.max(0, Math.min(this.cols - 1, Math.floor((pos.x - this.minCoord) / this.cellSize)));
      const gz = Math.max(0, Math.min(this.cols - 1, Math.floor((pos.z - this.minCoord) / this.cellSize)));

      let best = null;
      let bestScore = Infinity;
      const layers = this.polyGridLayers;

      for (let r = 0; r <= 2; r++) {
        for (let dz = -r; dz <= r; dz++) {
          const cz = gz + dz;
          if (cz < 0 || cz >= this.cols) continue;
          for (let dx = -r; dx <= r; dx++) {
            if (r > 0 && Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
            const cx = gx + dx;
            if (cx < 0 || cx >= this.cols) continue;
            const cIdx = cz * this.cols + cx;
            for (let l = 0; l < layers.length; l++) {
              const pid = layers[l][cIdx];
              if (pid === -1) continue;
              const p = this.polygons[pid];
              if (!p) continue;
              const clampX = Math.max(p.minX, Math.min(pos.x, p.maxX));
              const clampZ = Math.max(p.minZ, Math.min(pos.z, p.maxZ));
              const hSq = (pos.x - clampX) ** 2 + (pos.z - clampZ) ** 2;
              const dy = Math.abs(py - p.y);
              const score = hSq + dy * dy * 4.0;
              if (score < bestScore) {
                bestScore = score;
                best = p;
              }
            }
          }
        }
        if (best && bestScore < 0.8) return best;
      }
      if (best) return best;
    }

    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < this.polygons.length; i++) {
      const p = this.polygons[i];
      const cx = Math.max(p.minX, Math.min(pos.x, p.maxX));
      const cz = Math.max(p.minZ, Math.min(pos.z, p.maxZ));
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const horizDistSq = dx * dx + dz * dz;
      const dy = Math.abs(py - p.y);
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
   */
  findPath(startPos, endPos, options = {}) {
    const startPoly = this.getClosestPoly(startPos);
    const goalPoly = this.getClosestPoly(endPos);
    if (!startPoly || !goalPoly) {
      return { waypoints: [{ x: endPos.x, y: endPos.y || 0, z: endPos.z }], polyIds: [], reachable: false };
    }

    const startPt = { x: startPos.x, y: startPoly.y, z: startPos.z };
    const endPt = {
      x: Math.max(goalPoly.minX + 0.25, Math.min(endPos.x, goalPoly.maxX - 0.25)),
      y: goalPoly.y,
      z: Math.max(goalPoly.minZ + 0.25, Math.min(endPos.z, goalPoly.maxZ - 0.25)),
    };

    if (startPoly.id === goalPoly.id) {
      return { waypoints: [endPt], polyIds: [startPoly.id], reachable: true };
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
    const maxExpansions = total * 2 + 128;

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

        if (lateralBias !== 0) {
          const latProj = (polyB.cx - startPt.x) * perpX + (polyB.cz - startPt.z) * perpZ;
          const desiredSide = lateralBias * 12.0;
          stepCost += Math.min(7.5, Math.abs(latProj - desiredSide) * 0.13);
        }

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
      return { waypoints: [endPt], polyIds: [startPoly.id], reachable: false };
    }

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

    const waypoints = this._stringPull(startPt, endPt, portals);
    return { waypoints, polyIds, reachable: true };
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

      if (cross2D(apex.x, apex.z, right.x, right.z, pRight.x, pRight.z) <= 0.0001) {
        if (
          (apex.x === right.x && apex.z === right.z) ||
          cross2D(apex.x, apex.z, left.x, left.z, pRight.x, pRight.z) > 0.0001
        ) {
          right = { x: pRight.x, y: pY, z: pRight.z };
          rightIndex = i;
        } else {
          if (!pts.length || Math.hypot(left.x - pts[pts.length - 1].x, left.z - pts[pts.length - 1].z) > 0.55) {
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

      if (cross2D(apex.x, apex.z, left.x, left.z, pLeft.x, pLeft.z) >= -0.0001) {
        if (
          (apex.x === left.x && apex.z === left.z) ||
          cross2D(apex.x, apex.z, right.x, right.z, pLeft.x, pLeft.z) < -0.0001
        ) {
          left = { x: pLeft.x, y: pY, z: pLeft.z };
          leftIndex = i;
        } else {
          if (!pts.length || Math.hypot(right.x - pts[pts.length - 1].x, right.z - pts[pts.length - 1].z) > 0.55) {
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

    if (!pts.length || Math.hypot(endPt.x - pts[pts.length - 1].x, endPt.z - pts[pts.length - 1].z) > 0.45) {
      pts.push(endPt);
    }
    return pts;
  }

  dispose() {
    this.geometry?.dispose?.();
  }
}

/**
 * Generates a dual-layer 2.5D NavMesh (ground + elevated decks/stairs),
 * centers doorway pass-points, excludes sheer holes/drops, and extracts
 * whole-map tactical zones and cover anchors for smart bot routing.
 */
export function buildMapNavMesh({
  colliders,
  spawns,
  sites,
  waypoints,
  halfExtent,
  getGroundHeight,
  cellSize: customCellSize = null,
  getGroundLayersAt = null,
  isBlockedFn = null,
  getCeilingHeightAt = null,
}) {
  const cellSize = customCellSize || CELL_SIZE;
  const bound = Math.max(24, (halfExtent || 56) - 0.5);
  const minCoord = -bound;
  const cols = Math.floor((bound * 2) / cellSize);
  const totalCells = cols * cols;
  const layerCount = getGroundLayersAt ? 4 : 2;
  const totalNodes = totalCells * layerCount;

  const nodeY = new Float32Array(totalNodes);
  const nodePassX = new Float32Array(totalNodes);
  const nodePassZ = new Float32Array(totalNodes);
  const nodeValid = new Uint8Array(totalNodes);
  const nodeBlocked = new Uint8Array(totalNodes);
  const nodeNudged = new Uint8Array(totalNodes);
  const reachable = new Uint8Array(totalNodes);

  const polyGridLayers = [];
  for (let l = 0; l < layerCount; l++) {
    polyGridLayers.push(new Int32Array(totalCells).fill(-1));
  }

  const checkBlocked = (x, y, z, r) =>
    (isBlockedFn ? isBlockedFn(x, y, z, r) : isPointBlockedByColliders(x, y, z, r, colliders));

  const cellCenterX = (gx) => minCoord + (gx + 0.5) * cellSize;
  const cellCenterZ = (gz) => minCoord + (gz + 0.5) * cellSize;
  const toGrid = (v) => Math.max(0, Math.min(cols - 1, Math.floor((v - minCoord) / cellSize)));

  const subStep = Math.min(0.36, cellSize * 0.28);
  const subOffsets = [
    [subStep, 0], [-subStep, 0], [0, subStep], [0, -subStep],
    [subStep, subStep], [-subStep, subStep], [subStep, -subStep], [-subStep, -subStep],
  ];

  const sampleWalkableNode = (nIdx, wx, wy, wz) => {
    nodeValid[nIdx] = 1;
    nodeY[nIdx] = wy;
    nodePassX[nIdx] = wx;
    nodePassZ[nIdx] = wz;
    if (getCeilingHeightAt && (getCeilingHeightAt(wx, wz, wy) - wy < 1.66)) {
      nodeBlocked[nIdx] = 1;
      return;
    }
    if (!checkBlocked(wx, wy, wz, AGENT_CLEARANCE)) {
      return;
    }
    // Sub-cell doorway centering so narrow 1.0-1.8m doorways & stairs remain connected
    for (let s = 0; s < subOffsets.length; s++) {
      const px = wx + subOffsets[s][0];
      const pz = wz + subOffsets[s][1];
      const py = getGroundHeight(px, pz, wy + 0.65);
      if (Math.abs(py - wy) > 0.65) continue;
      if (!checkBlocked(px, py, pz, 0.30)) {
        nodeY[nIdx] = py;
        nodePassX[nIdx] = px;
        nodePassZ[nIdx] = pz;
        nodeNudged[nIdx] = 1;
        return;
      }
    }
    nodeBlocked[nIdx] = 1;
  };

  for (let gz = 0; gz < cols; gz++) {
    const wz = cellCenterZ(gz);
    for (let gx = 0; gx < cols; gx++) {
      const idx = gz * cols + gx;
      const wx = cellCenterX(gx);
      if (getGroundLayersAt) {
        const layers = getGroundLayersAt(wx, wz);
        const count = Math.min(layerCount, layers ? layers.length : 0);
        for (let l = 0; l < count; l++) {
          sampleWalkableNode(l * totalCells + idx, wx, layers[l], wz);
        }
      } else {
        const yLower = getGroundHeight(wx, wz, 2.2);
        sampleWalkableNode(idx, wx, yLower, wz);

        const yUpper = getGroundHeight(wx, wz, 8.8);
        if (yUpper > yLower + 1.85) {
          sampleWalkableNode(totalCells + idx, wx, yUpper, wz);
        }
      }
    }
  }

  // Multi-seed BFS flood fill across all elevation layers (connects stairs/ramps & excludes pits)
  const queue = new Int32Array(totalNodes);
  let qHead = 0;
  let qTail = 0;

  const trySeed = (pt) => {
    if (!pt) return;
    const sgx = toGrid(pt.x);
    const sgz = toGrid(pt.z);
    const targetY = typeof pt.y === 'number' ? pt.y : null;

    let bestIdx = -1;
    let bestScore = Infinity;
    for (let r = 0; r <= 3; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const gx = sgx + dx;
          const gz = sgz + dz;
          if (gx < 0 || gx >= cols || gz < 0 || gz >= cols) continue;
          const cIdx = gz * cols + gx;
          for (let l = 0; l < layerCount; l++) {
            const nIdx = l * totalCells + cIdx;
            if (!nodeValid[nIdx] || nodeBlocked[nIdx]) continue;
            const dGrid = dx * dx + dz * dz;
            const dy = targetY !== null ? Math.abs(nodeY[nIdx] - targetY) : (nodeY[nIdx] > 3.5 ? 2.0 : 0);
            const score = dGrid + dy * 4.0;
            if (score < bestScore) {
              bestScore = score;
              bestIdx = nIdx;
            }
          }
        }
      }
      if (bestIdx !== -1 && (targetY === null || bestScore < 4.5)) break;
    }

    if (bestIdx !== -1 && !reachable[bestIdx]) {
      reachable[bestIdx] = 1;
      queue[qTail++] = bestIdx;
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
    const cellIdx = curr % totalCells;
    const gx = cellIdx % cols;
    const gz = (cellIdx / cols) | 0;
    const yA = nodeY[curr];
    const xA = nodePassX[curr];
    const zA = nodePassZ[curr];

    for (let d = 0; d < 4; d++) {
      const nx = gx + dirs[d][0];
      const nz = gz + dirs[d][1];
      if (nx < 0 || nx >= cols || nz < 0 || nz >= cols) continue;
      const nCell = nz * cols + nx;

      for (let nLayer = 0; nLayer < layerCount; nLayer++) {
        const nIdx = nLayer * totalCells + nCell;
        if (!nodeValid[nIdx] || reachable[nIdx] || nodeBlocked[nIdx]) continue;

        const yB = nodeY[nIdx];
        if (Math.abs(yA - yB) > MAX_STEP_HEIGHT) continue;

        const midX = (xA + nodePassX[nIdx]) * 0.5;
        const midZ = (zA + nodePassZ[nIdx]) * 0.5;
        if (getGroundLayersAt && Math.abs(yA - yB) > 0.62) {
          const midY = getGroundHeight(midX, midZ, Math.max(yA, yB) + 0.35);
          if (Math.abs(midY - yA) > 0.64 || Math.abs(midY - yB) > 0.64) continue;
        }
        if (checkBlocked(midX, Math.min(yA, yB), midZ, 0.28)) continue;

        reachable[nIdx] = 1;
        queue[qTail++] = nIdx;
      }
    }
  }

  // Greedy maximal convex quad merging per layer (nudged doorway cells stay 1x1 centered in doorway)
  const polygons = [];
  for (let layer = 0; layer < layerCount; layer++) {
    const layerOffset = layer * totalCells;
    const polyGrid = polyGridLayers[layer];

    for (let gz = 0; gz < cols; gz++) {
      for (let gx = 0; gx < cols; gx++) {
        const cStart = gz * cols + gx;
        const nStart = layerOffset + cStart;
        if (!reachable[nStart] || polyGrid[cStart] !== -1) continue;

        const baseY = nodeY[nStart];
        const isNudged = nodeNudged[nStart] === 1;
        let w = 1;
        let h = 1;

        if (!isNudged) {
          while (gx + w < cols) {
            const nextC = gz * cols + (gx + w);
            const nextN = layerOffset + nextC;
            if (!reachable[nextN] || polyGrid[nextC] !== -1 || nodeNudged[nextN]) break;
            if (Math.abs(nodeY[nextN] - baseY) > 0.35) break;
            w++;
          }

          expandH: while (gz + h < cols) {
            for (let k = 0; k < w; k++) {
              const checkC = (gz + h) * cols + (gx + k);
              const checkN = layerOffset + checkC;
              if (!reachable[checkN] || polyGrid[checkC] !== -1 || nodeNudged[checkN]) break expandH;
              if (Math.abs(nodeY[checkN] - baseY) > 0.35) break expandH;
            }
            h++;
          }
        }

        const pid = polygons.length;
        let sumY = 0;
        for (let dz = 0; dz < h; dz++) {
          for (let dx = 0; dx < w; dx++) {
            const cIdx = (gz + dz) * cols + (gx + dx);
            polyGrid[cIdx] = pid;
            sumY += nodeY[layerOffset + cIdx];
          }
        }

        let minX = minCoord + gx * cellSize;
        let maxX = minCoord + (gx + w) * cellSize;
        let minZ = minCoord + gz * cellSize;
        let maxZ = minCoord + (gz + h) * cellSize;
        if (isNudged) {
          const px = nodePassX[nStart];
          const pz = nodePassZ[nStart];
          const halfC = cellSize * 0.45;
          minX = px - halfC;
          maxX = px + halfC;
          minZ = pz - halfC;
          maxZ = pz + halfC;
        }
        const avgY = sumY / (w * h);

        polygons.push({
          id: pid,
          layer,
          gx0: gx,
          gz0: gz,
          gx1: gx + w - 1,
          gz1: gz + h - 1,
          minX,
          maxX,
          minZ,
          maxZ,
          cx: isNudged ? nodePassX[nStart] : (minX + maxX) * 0.5,
          cz: isNudged ? nodePassZ[nStart] : (minZ + maxZ) * 0.5,
          y: avgY,
          isDoorway: isNudged,
          width: Math.min(maxX - minX, maxZ - minZ),
          traffic: 0,
          neighbors: [],
        });
      }
    }
  }

  // Build shared portal edges between adjacent polygons (same-layer & cross-layer stair transitions)
  const pairSeen = new Set();
  const tryConnectPolys = (idA, idB) => {
    if (idA === -1 || idB === -1 || idA === idB) return;
    const key = idA < idB ? `${idA}_${idB}` : `${idB}_${idA}`;
    if (pairSeen.has(key)) return;
    pairSeen.add(key);

    const A = polygons[idA];
    const B = polygons[idB];
    if (Math.abs(A.y - B.y) > MAX_STEP_HEIGHT) return;

    const gridA_minX = minCoord + A.gx0 * cellSize;
    const gridA_maxX = minCoord + (A.gx1 + 1) * cellSize;
    const gridA_minZ = minCoord + A.gz0 * cellSize;
    const gridA_maxZ = minCoord + (A.gz1 + 1) * cellSize;
    const gridB_minX = minCoord + B.gx0 * cellSize;
    const gridB_maxX = minCoord + (B.gx1 + 1) * cellSize;
    const gridB_minZ = minCoord + B.gz0 * cellSize;
    const gridB_maxZ = minCoord + (B.gz1 + 1) * cellSize;

    let p0x, p0z, p1x, p1z;
    if (Math.abs(gridA_maxX - gridB_minX) < 0.05 || Math.abs(gridB_maxX - gridA_minX) < 0.05) {
      const edgeX = Math.abs(gridA_maxX - gridB_minX) < 0.05 ? gridA_maxX : gridB_maxX;
      const z0 = Math.max(A.minZ, B.minZ);
      const z1 = Math.min(A.maxZ, B.maxZ);
      if (z1 - z0 >= cellSize * 0.35) {
        const inset = Math.min(0.30, (z1 - z0) * 0.2);
        p0x = edgeX; p0z = z0 + inset;
        p1x = edgeX; p1z = z1 - inset;
      }
    } else if (Math.abs(gridA_maxZ - gridB_minZ) < 0.05 || Math.abs(gridB_maxZ - gridA_minZ) < 0.05) {
      const edgeZ = Math.abs(gridA_maxZ - gridB_minZ) < 0.05 ? gridA_maxZ : gridB_maxZ;
      const x0 = Math.max(A.minX, B.minX);
      const x1 = Math.min(A.maxX, B.maxX);
      if (x1 - x0 >= cellSize * 0.35) {
        const inset = Math.min(0.30, (x1 - x0) * 0.2);
        p0x = x0 + inset; p0z = edgeZ;
        p1x = x1 - inset; p1z = edgeZ;
      }
    }

    // Fallback narrow/nudged portal centered between polygon centers
    if (p0x === undefined) {
      const mx = (A.cx + B.cx) * 0.5;
      const mz = (A.cz + B.cz) * 0.5;
      const dx = B.cx - A.cx;
      const dz = B.cz - A.cz;
      const len = Math.hypot(dx, dz) || 1;
      const px = (-dz / len) * 0.32;
      const pz = (dx / len) * 0.32;
      p0x = mx - px; p0z = mz - pz;
      p1x = mx + px; p1z = mz + pz;
    }

    const midX = (p0x + p1x) * 0.5;
    const midZ = (p0z + p1z) * 0.5;
    if (getGroundLayersAt && Math.abs(A.y - B.y) > 0.62) {
      const midY = getGroundHeight(midX, midZ, Math.max(A.y, B.y) + 0.35);
      if (Math.abs(midY - A.y) > 0.64 || Math.abs(midY - B.y) > 0.64) return;
    }
    if (checkBlocked(midX, Math.min(A.y, B.y), midZ, 0.28)) return;

    const cost = Math.hypot(B.cx - A.cx, B.cz - A.cz) + Math.abs(B.y - A.y) * 1.4;

    const addDirectedPortal = (fromPoly, toPoly) => {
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
    if (p.gx1 + 1 < cols) {
      for (let gz = p.gz0; gz <= p.gz1; gz++) {
        const cRight = gz * cols + (p.gx1 + 1);
        for (let nl = 0; nl < layerCount; nl++) {
          const nid = polyGridLayers[nl][cRight];
          if (nid !== -1) tryConnectPolys(p.id, nid);
        }
      }
    }
    if (p.gz1 + 1 < cols) {
      for (let gx = p.gx0; gx <= p.gx1; gx++) {
        const cDown = (p.gz1 + 1) * cols + gx;
        for (let nl = 0; nl < layerCount; nl++) {
          const nid = polyGridLayers[nl][cDown];
          if (nid !== -1) tryConnectPolys(p.id, nid);
        }
      }
    }
  }

  // Mark narrow polygons (corridors/doorways) so bots suppress jitter when passing through
  for (let i = 0; i < polygons.length; i++) {
    const p = polygons[i];
    if (p.width <= cellSize * 1.15 && p.neighbors.length <= 3) {
      p.isDoorway = true;
    }
  }

  // Discover whole-map tactical sectors across ALL reachable polygons (all floors, routes, chokes)
  const sectorMap = new Map();
  const sectorSize = 11.5;
  for (let i = 0; i < polygons.length; i++) {
    const p = polygons[i];
    if (!p.neighbors.length) continue;
    const sx = Math.floor(p.cx / sectorSize);
    const sz = Math.floor(p.cz / sectorSize);
    const key = `${sx}_${sz}_${p.layer}`;
    const priority = (p.isDoorway ? 3 : 0) + (p.y > 0.8 ? 2 : 0) + Math.min(4, p.neighbors.length);
    const prev = sectorMap.get(key);
    if (!prev || priority > prev.priority) {
      sectorMap.set(key, {
        key,
        x: p.cx,
        y: p.y,
        z: p.cz,
        polyId: p.id,
        layer: p.layer,
        isChoke: p.isDoorway,
        isElevated: p.y > 0.85,
        priority,
      });
    }
  }
  const tacticalZones = Array.from(sectorMap.values());

  // Auto-discover cover / hiding anchors along solid obstacle borders across ALL layers
  const coverAnchors = [];
  for (let l = 0; l < layerCount && coverAnchors.length < 220; l++) {
    const layerOff = l * totalCells;
    const gridL = polyGridLayers[l];
    for (let gz = 1; gz < cols - 1 && coverAnchors.length < 220; gz++) {
      for (let gx = 1; gx < cols - 1 && coverAnchors.length < 220; gx++) {
        const cIdx = gz * cols + gx;
        const pid = gridL[cIdx];
        if (pid === -1) continue;
        const nIdx = layerOff + cIdx;
        const px = nodePassX[nIdx];
        const pz = nodePassZ[nIdx];
        const py = nodeY[nIdx];

        let obsX = null;
        let obsZ = null;
        for (let d = 0; d < 4; d++) {
          const nx = gx + dirs[d][0];
          const nz = gz + dirs[d][1];
          const nbCell = nz * cols + nx;
          const nbNode = layerOff + nbCell;
          if (nodeBlocked[nbNode] || (l === 0 && !nodeValid[nbNode])) {
            obsX = cellCenterX(nx);
            obsZ = cellCenterZ(nz);
            break;
          }
        }
        if (obsX === null) continue;

        let tooClose = false;
        for (let k = 0; k < coverAnchors.length; k++) {
          const a = coverAnchors[k];
          if (Math.abs(a.y - py) < 1.2 && (a.x - px) ** 2 + (a.z - pz) ** 2 < 9.0) {
            tooClose = true;
            break;
          }
        }
        if (!tooClose) {
          coverAnchors.push({ x: px, y: py, z: pz, obsX, obsZ });
        }
      }
    }
  }

  return new NavMesh({
    polygons,
    geometry: null,
    cellSize,
    minCoord,
    cols,
    polyGridLayers,
    tacticalZones,
    coverAnchors,
  });
}
