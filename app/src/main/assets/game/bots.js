import * as THREE from 'three';
import { WEAPONS, ARMS_RACE_LADDER } from './weapons.js';
import { buildSkinCharacter } from './characters.js';
import { AGENT_SKINS, GLOVE_SKINS, SKINS_CATALOG_40 } from './skinsData.js';
import { disposeObject3D } from './skinMaterial.js';
import {
  hasLineOfSight,
  intersectRayColliders,
  resolveHorizontalCollision,
  resolveDynamicSeparation,
} from './combat.js';

const BOT_NAMES_T = [
  'Kobra', 'Viper', 'Nomad', 'Mirage', 'Phoenix', 'Raze', 'Bandit', 'Scorpion',
  'Jackal', 'Corsair', 'Reaper', 'Shade', 'Talon', 'Fang', 'Outlaw',
];
const BOT_NAMES_CT = [
  'Atlas', 'Falcon', 'Aegis', 'Spectre', 'Valkyrie', 'Sentinel', 'Orion', 'Bastion',
  'Titan', 'Vanguard', 'Warden', 'Griffin', 'Paladin', 'Nova', 'Apex',
];

const DIFFICULTY_TUNING = {
  easy: {
    reaction: 0.36,
    aimJitter: 0.054,
    fireMult: 1.24,
    speedMult: 0.96,
    coverChance: 0.68,
    headshotChance: 0.12,
    burstMax: 4,
    nadeChance: 0.14,
    flankChance: 0.32,
  },
  normal: {
    reaction: 0.17,
    aimJitter: 0.023,
    fireMult: 0.92,
    speedMult: 1.07,
    coverChance: 0.88,
    headshotChance: 0.26,
    burstMax: 5,
    nadeChance: 0.32,
    flankChance: 0.52,
  },
  hard: {
    reaction: 0.08,
    aimJitter: 0.011,
    fireMult: 0.76,
    speedMult: 1.14,
    coverChance: 0.97,
    headshotChance: 0.44,
    burstMax: 6,
    nadeChance: 0.50,
    flankChance: 0.72,
  },
};

const TACTICAL_ROLES = ['entry', 'flank', 'mid_lurk', 'anchor', 'roamer'];

// Pre-allocated scratch objects to eliminate GC pressure in Android WebView
const _tmpV1 = new THREE.Vector3();
const _tmpV2 = new THREE.Vector3();
const _tmpEye = new THREE.Vector3();
const _tmpCandPos = new THREE.Vector3();
const _tmpThreatEye = new THREE.Vector3();
const _tmpCrouchEye = new THREE.Vector3();
const _tmpPeekEye = new THREE.Vector3();
const _tmpTestSpot = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _tmpSubPrev = { x: 0, y: 0, z: 0 };
const _whiskerOut = { x: 0, z: 0, blockedFront: false };
const _crowdRes = { x: 0, z: 0 };
const _WHISKER_ANGLES = [0, 0.45, -0.45, 1.05, -1.05];
const _WHISKER_DISTS = [2.4, 2.2, 2.2, 1.65, 1.65];

function clampToMap(val, halfExtent) {
  const limit = Math.max(18, (halfExtent || 56) - 1.2);
  return Math.max(-limit, Math.min(limit, val));
}

function normalizeAngleDiff(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class BotManager {
  constructor(scene, map, combat, audio) {
    this.scene = scene;
    this.map = map;
    this.combat = combat;
    this.audio = audio;
    this.bots = [];
    this._frameCounter = 0;
    this._mergedCoverCache = null;
    this._mergedCoverMapRef = null;
    this._aliveSepPool = [];
    this._poseArgs = {
      walkPhase: 0,
      speed: 0,
      crouching: false,
      aiming: false,
      recoil: 0,
      reloading: false,
      reloadProgress: 0,
      grounded: true,
      vy: 0,
      aimPitch: 0,
      hitReact: 0,
      dt: 0.016,
    };
    this.teamIntel = {
      T: { threatPos: null, threatTime: -30, clearedZones: new Map() },
      CT: { threatPos: null, threatTime: -30, clearedZones: new Map() },
    };
  }

  setMap(map) {
    this.map = map;
    this._mergedCoverCache = null;
    this._mergedCoverMapRef = null;
  }

  _applyBotPose(bot, walkPhase, crouching, aiming, recoil, dt, lookTargetPos = null) {
    if (!bot?.poseCombat) return;
    const safeDt = Math.max(0.001, dt || 0.016);
    const getY = this.map?.getGroundHeightAt || this.map?.getGroundHeight;
    const prevX = Number.isFinite(bot._prevFrameX) ? bot._prevFrameX : bot.pos.x;
    const prevZ = Number.isFinite(bot._prevFrameZ) ? bot._prevFrameZ : bot.pos.z;
    const prevY = Number.isFinite(bot.prevPosY) ? bot.prevPosY : bot.pos.y;
    const instSpeed = Math.hypot(bot.pos.x - prevX, bot.pos.z - prevZ) / safeDt;
    bot._currentSpeed = bot._currentSpeed !== undefined
      ? bot._currentSpeed + (instSpeed - bot._currentSpeed) * Math.min(1, safeDt * 14)
      : instSpeed;
    const vy = (bot.pos.y - prevY) / safeDt;
    const gy = getY ? getY(bot.pos.x, bot.pos.z, bot.pos.y) : bot.pos.y;
    const grounded = !Number.isFinite(gy) || (bot.pos.y - gy) <= 0.14;
    bot.vy = vy;
    bot.grounded = grounded;

    const wMeta = WEAPONS[bot.weaponId] || WEAPONS.akr;
    const totalReload = Math.max(1.35, wMeta.reloadTime || 2.1);
    const reloading = bot.reloadTimer > 0;
    const reloadProgress = reloading ? THREE.MathUtils.clamp(1.0 - (bot.reloadTimer / totalReload), 0, 1) : 0;

    let aimPitch = 0;
    const pitchTarget = lookTargetPos || (bot.threatPos && ((performance.now() * 0.001) - (bot.lastThreatTime || -10) < 2.2) ? bot.threatPos : null);
    if (pitchTarget) {
      const hDist = Math.max(0.5, Math.hypot(pitchTarget.x - bot.pos.x, pitchTarget.z - bot.pos.z));
      const targetY = Number.isFinite(pitchTarget.chestY)
        ? pitchTarget.chestY
        : (Number.isFinite(pitchTarget.y) ? pitchTarget.y : (bot.pos.y + 1.44));
      aimPitch = THREE.MathUtils.clamp(Math.atan2(targetY - (bot.pos.y + 1.44), hDist), -0.65, 0.65);
    }

    const args = this._poseArgs;
    args.walkPhase = walkPhase;
    args.speed = bot._currentSpeed;
    args.crouching = !!crouching;
    args.aiming = !!aiming;
    args.recoil = recoil || 0;
    args.reloading = reloading;
    args.reloadProgress = reloadProgress;
    args.grounded = grounded;
    args.vy = vy;
    args.aimPitch = aimPitch;
    args.hitReact = bot.hitPulse || 0;
    args.dt = safeDt;
    try {
      bot.poseCombat(args);
    } catch (err) {
      console.warn('Bot poseCombat warning:', err);
    }
  }

  _isPointNavigable(x, refY, z, radius = 0.36, maxDeltaY = 1.35) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    const mapObj = this.map;
    if (!mapObj) return true;
    const mb = mapObj.mapBounds;
    if (mb) {
      if (x < mb.minX + radius + 0.06 || x > mb.maxX - radius - 0.06) return false;
      if (z < mb.minZ + radius + 0.06 || z > mb.maxZ - radius - 0.06) return false;
    } else {
      const limit = Math.max(18, (mapObj.halfExtent || 56) - 1.2);
      if (x < -limit || x > limit || z < -limit || z > limit) return false;
    }

    const getY = mapObj.getGroundHeightAt || mapObj.getGroundHeight;
    const gy = getY ? getY(x, z, refY) : refY;
    if (!Number.isFinite(gy)) return false;
    if (mapObj.isGlbMap) {
      const useExactOobY = mapObj.mapKey === 'nuke_yard' || mapObj.mapKey === 'inferno_town' || mapObj.mapKey === 'zone9_lab';
      const floorLimit = (useExactOobY && mb && Number.isFinite(mb.oobMinY))
        ? mb.oobMinY
        : (mb ? mb.minY - 1.2 : -Infinity);
      if (mb && gy < floorLimit) return false;
      if (Number.isFinite(refY) && Math.abs(gy - refY) > maxDeltaY) return false;
    }
    if (mapObj.isActorBlockedAt && mapObj.isActorBlockedAt(x, gy, z, radius, 1.62, 0.62)) {
      return false;
    }
    if (mapObj.getCeilingHeightAt) {
      const ceilY = mapObj.getCeilingHeightAt(x, z, gy);
      if (Number.isFinite(ceilY) && ceilY - gy < 1.68) return false;
    }
    return true;
  }

  clearBots() {
    this.map?.navMesh?.resetTraffic?.();
    for (const b of this.bots) {
      try { b.dispose?.(); } catch {}
      this.scene.remove(b.group);
      disposeObject3D(b.group);
    }
    this.bots = [];
    this.teamIntel.T.threatPos = null;
    this.teamIntel.T.threatTime = -30;
    this.teamIntel.T.clearedZones.clear();
    this.teamIntel.CT.threatPos = null;
    this.teamIntel.CT.threatTime = -30;
    this.teamIntel.CT.clearedZones.clear();
  }

  spawnTeams({
    playerTeam,
    teamSize,
    difficulty,
    roundNumber,
    carryOverBots,
    gameMode,
    ctAgentSkin,
    trAgentSkin,
  }) {
    this.clearBots();
    const rawSize = Math.round(Number(teamSize) || 5);
    const effectiveSize = Math.max(5, Math.min(15, rawSize));
    const tCount = playerTeam === 'T' ? effectiveSize - 1 : effectiveSize;
    const ctCount = playerTeam === 'CT' ? effectiveSize - 1 : effectiveSize;

    const shuffle = (arr) => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    const ctPool = shuffle(AGENT_SKINS.filter((a) => a.side === 'CT' && (!ctAgentSkin || a.id !== ctAgentSkin.id)));
    const trPool = shuffle(AGENT_SKINS.filter((a) => a.side === 'TR' && (!trAgentSkin || a.id !== trAgentSkin.id)));
    const fullCtFallback = shuffle(AGENT_SKINS.filter((a) => a.side === 'CT'));
    const fullTrFallback = shuffle(AGENT_SKINS.filter((a) => a.side === 'TR'));
    const glovePool = shuffle(GLOVE_SKINS);
    const botSeedOffset = Math.floor(Math.random() * 100);

    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
    const spawnRad = this.map.isGlbMap ? 0.34 : 0.44;
    const createRoster = (team, count, names) => {
      const spawns = this.map?.spawns?.[team];
      if (!spawns || !spawns.length) return;
      const primaryPool = team === 'CT' ? (ctPool.length ? ctPool : fullCtFallback) : (trPool.length ? trPool : fullTrFallback);
      for (let i = 0; i < count; i++) {
        const slotIdx = i + (team === playerTeam ? 1 : 0);
        const sp = spawns[slotIdx % spawns.length];
        const rowWrap = Math.floor(slotIdx / spawns.length);
        const spY = sp.y ?? getY(sp.x, sp.z, 4.0);
        let sx = sp.x;
        let sz = sp.z;
        if (rowWrap > 0) {
          const baseAng = (slotIdx * 2.39996) % (Math.PI * 2);
          const off = 1.25 * rowWrap;
          let placed = false;
          for (let attempt = 0; attempt < 4; attempt++) {
            const ang = baseAng + attempt * (Math.PI * 0.5);
            _tmpTestSpot.set(
              clampToMap(sp.x + Math.cos(ang) * off, this.map.halfExtent),
              spY,
              clampToMap(sp.z + Math.sin(ang) * off, this.map.halfExtent)
            );
            resolveHorizontalCollision(_tmpTestSpot, spawnRad, this.map.colliders, _tmpTestSpot.y, 1.65, null, this.map);
            if (this._isPointNavigable(_tmpTestSpot.x, spY, _tmpTestSpot.z, spawnRad, 0.85)) {
              sx = _tmpTestSpot.x;
              sz = _tmpTestSpot.z;
              placed = true;
              break;
            }
          }
          if (!placed) {
            sx = sp.x;
            sz = sp.z;
          }
        }
        const prev = carryOverBots.find((c) => c.id === `${team}_${i}`);
        const ladderIdx = prev ? (prev.ladderIdx || 0) : 0;
        const weaponId = this._pickBotWeapon(team, roundNumber, gameMode, ladderIdx);
        const skinId = 1 + ((Math.floor(Math.random() * SKINS_CATALOG_40.length) + i * 5 + botSeedOffset) % SKINS_CATALOG_40.length);
        const agent = primaryPool[i % primaryPool.length];
        const gloveSkin = glovePool[(i + (team === 'CT' ? 1 : 3)) % glovePool.length];

        const bot = this._createBotEntity({
          id: `${team}_${i}`,
          name: `${names[(i + (team === 'CT' ? 1 : 2)) % names.length]} [BOT]`,
          team,
          slotIndex: i,
          spawnX: sx,
          spawnY: spY,
          spawnZ: sz,
          weaponId,
          weaponSkinId: skinId,
          agentSkin: agent,
          gloveSkin,
          difficulty,
          kills: prev ? prev.kills : 0,
          deaths: prev ? prev.deaths : 0,
          money: prev ? prev.money : 800,
          ladderIdx,
          hasC4: (gameMode === 'defuse' || gameMode === 'wingman') && team === 'T' && playerTeam === 'CT' && i === 0,
          gameMode,
        });
        this.bots.push(bot);
      }
    };

    createRoster('T', tCount, BOT_NAMES_T);
    createRoster('CT', ctCount, BOT_NAMES_CT);
  }

  _pickBotWeapon(team, roundNumber, gameMode, ladderIdx = 0) {
    if (gameMode === 'sniper') return 'awm';
    if (gameMode === 'pistols') {
      const r = Math.random();
      if (r < 0.42) return 'deagle';
      return team === 'T' ? 'g22' : 'usp';
    }
    if (gameMode === 'armsrace') {
      return ARMS_RACE_LADDER[Math.min(ARMS_RACE_LADDER.length - 1, ladderIdx)];
    }
    if (roundNumber === 1 && (gameMode === 'defuse' || gameMode === 'wingman')) {
      return team === 'T' ? 'g22' : 'usp';
    }
    const r = Math.random();
    if (r < 0.52) return team === 'T' ? 'akr' : (Math.random() < 0.5 ? 'm4a1' : 'm16');
    if (r < 0.72) return Math.random() < 0.5 ? 'mp7' : 'p90';
    if (r < 0.86) return 'sm1014';
    return 'awm';
  }

  _pickGrenade(gameMode, tune) {
    if (gameMode === 'sniper' || gameMode === 'pistols' || gameMode === 'armsrace' || gameMode === 'training') {
      return null;
    }
    if (Math.random() > tune.nadeChance) return null;
    return Math.random() < 0.62 ? 'he' : 'flash';
  }

  _getCoverSpotsPool() {
    const navRef = this.map?.navMesh;
    if (this._mergedCoverCache && this._mergedCoverMapRef === navRef) {
      return this._mergedCoverCache;
    }
    const base = this.map?.coverSpots || [];
    const navAnchors = navRef?.coverAnchors || [];
    const merged = [...base];
    for (let i = 0; i < navAnchors.length; i++) {
      const a = navAnchors[i];
      let dup = false;
      for (let k = 0; k < merged.length; k++) {
        if ((merged[k].x - a.x) ** 2 + (merged[k].z - a.z) ** 2 < 4.5) {
          dup = true;
          break;
        }
      }
      if (!dup) merged.push(a);
    }
    this._mergedCoverCache = merged;
    this._mergedCoverMapRef = navRef;
    return merged;
  }

  _createBotEntity({ id, name, team, slotIndex = 0, spawnX, spawnY, spawnZ, weaponId, weaponSkinId, agentSkin, gloveSkin, difficulty, kills, deaths, money, ladderIdx, hasC4, gameMode }) {
    const isGokuAgent = agentSkin?.id === 'tr_goku' || agentSkin?.archetype === 'goku';
    let pendingBotRef = null;
    const registerGlbMeshes = (meshes) => {
      if (!pendingBotRef || !Array.isArray(meshes)) return;
      for (let mIdx = 0; mIdx < meshes.length; mIdx++) {
        const m = meshes[mIdx];
        if (!m || (!m.isMesh && !m.isSkinnedMesh)) continue;
        if (!m.userData) m.userData = {};
        const nm = String(m.name || '').toLowerCase();
        const zone = /(head|hair|helmet|visor|face|mask)/.test(nm) ? 'head' : 'auto';
        m.userData.bot = pendingBotRef;
        m.userData.zone = zone;
        if (!pendingBotRef.hitMeshes.includes(m)) {
          pendingBotRef.hitMeshes.push(m);
        }
      }
    };

    let op;
    if (isGokuAgent) {
      op = buildSkinCharacter(
        agentSkin?.id || 'tr_goku',
        gloveSkin?.id || 'glove_tactical_black',
        {
          team,
          agentSkin,
          gloveSkin,
          weaponId,
          weaponSkinId,
          isStatTrack: false,
          onModelMounted: (_sceneObj, meshes) => registerGlbMeshes(meshes),
        }
      );
    } else {
      try {
        op = buildSkinCharacter(
          agentSkin?.id || (team === 'CT' ? 'ct_default_patrol' : 'tr_default_raider'),
          gloveSkin?.id || 'glove_tactical_black',
          {
            team,
            agentSkin,
            gloveSkin,
            weaponId,
            weaponSkinId,
            isStatTrack: false,
          }
        );
      } catch (err) {
        console.warn('Bot buildSkinCharacter fallback to default operator:', err);
        const fallbackId = team === 'CT' ? 'ct_default_patrol' : 'tr_default_raider';
        op = buildSkinCharacter(fallbackId, 'glove_tactical_black', {
          team,
          weaponId,
          weaponSkinId,
          isStatTrack: false,
        });
      }
    }

    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
    const preserveSpawnY = this.map?.mapKey === 'nuke_yard' || this.map?.mapKey === 'inferno_town' || this.map?.mapKey === 'zone9_lab';
    const refY = (preserveSpawnY && Number.isFinite(spawnY)) ? spawnY + 0.25 : 4.0;
    const gy = getY(spawnX, spawnZ, refY);
    op.group.position.set(spawnX, gy, spawnZ);
    this.scene.add(op.group);

    const role = TACTICAL_ROLES[(slotIndex + (team === 'CT' ? 2 : 0)) % TACTICAL_ROLES.length];
    const assignedSite = gameMode === 'wingman' ? 'A' : (slotIndex % 2 === 0 ? 'A' : 'B');
    const route = this._buildRoute(team, assignedSite, slotIndex, gameMode, role);
    const wMeta = WEAPONS[weaponId] || WEAPONS.akr;
    const tune = DIFFICULTY_TUNING[difficulty] || DIFFICULTY_TUNING.normal;

    const spreadBand = ((slotIndex % 5) - 2) * 2.1 + (Math.random() - 0.5) * 1.1;

    const hitMeshes = [];
    if (op.headMesh?.isMesh) hitMeshes.push(op.headMesh);
    if (op.bodyMesh?.isMesh) hitMeshes.push(op.bodyMesh);
    const bot = {
      id,
      name,
      team,
      slotIndex,
      role,
      isPlayer: false,
      alive: true,
      hp: 100,
      armor: 100,
      helmet: true,
      weaponId,
      weaponSkinId,
      ammoClip: wMeta.clipSize || 30,
      reloadTimer: 0,
      ladderIdx,
      difficulty,
      kills,
      deaths,
      money,
      hasC4,
      grenadeType: this._pickGrenade(gameMode, tune),
      nadeCooldown: 2.0 + Math.random() * 2.5,
      group: op.group,
      pos: op.group.position,
      upperBody: op.upperBody,
      bodyMesh: op.bodyMesh,
      headMesh: op.headMesh,
      leftLeg: op.leftLeg,
      rightLeg: op.rightLeg,
      hitMeshes,
      isGlbCharacter: !!op.isGlbCharacter,
      isArticulatedGoku: !!op.isArticulatedGoku,
      equipWeapon: op.equipWeapon,
      poseCombat: op.poseCombat,
      poseSkydiving: op.poseSkydiving,
      poseDeath: op.poseDeath,
      triggerShoot: op.triggerShoot,
      triggerHit: op.triggerHit,
      resetPose: op.resetPose,
      updateAnimation: op.updateAnimation,
      setFirstPersonMode: op.setFirstPersonMode,
      setFirstPersonHidden: op.setFirstPersonHidden,
      dispose: op.dispose,
      route,
      routeIdx: 0,
      assignedSite,
      laneJitter: spreadBand,
      aiState: 'ADVANCE',
      coverMode: 'NONE',
      coverSpot: null,
      peekSpot: null,
      coverHoldTimer: 0,
      peekTimer: 0,
      coverScanCooldown: Math.random() * 0.6,
      coverEvalCooldown: 0,
      wasPlayerDetected: false,
      lastCoverObs: null,
      fireCooldown: 0.35,
      reactionTimer: 0,
      flashTimer: 0,
      respawnTimer: 0,
      deathTilt: 0,
      walkPhase: Math.random() * 6,
      strafeDir: slotIndex % 2 === 0 ? 1 : -1,
      strafeTimer: 0.8 + Math.random() * 0.7,
      scanPhase: Math.random() * Math.PI * 2,
      plantProgress: 0,
      defuseProgress: 0,
      lastSpottedTime: -10,
      lastThreatTime: -10,
      lastDamagedTime: -10,
      threatPos: null,
      burstCount: 0,
      burstCooldown: 0,
      recoilVis: 0,
      lastPos: new THREE.Vector3(spawnX, gy, spawnZ),
      _prevFrameX: spawnX,
      _prevFrameZ: spawnZ,
      prevPosY: gy,
      _currentSpeed: 0,
      vy: 0,
      grounded: true,
      hitPulse: 0,
      stuckTimer: 0,
      unstuckFlipCooldown: 0,
      _stuckWindowTimer: 0,
      _stuckAnchorX: spawnX,
      _stuckAnchorZ: spawnZ,
      _stuckCycleCount: 0,
      _stuckTotalTime: 0,
      _stuckEscapeTimer: 0,
      _stuckEscapeDirX: 0,
      _stuckEscapeDirZ: 0,
      _lastColNormalX: 0,
      _lastColNormalZ: 0,
      _whiskerCooldown: (slotIndex % 3) * 0.03,
      _whiskerSteerX: 0,
      _whiskerSteerZ: 0,
      _whiskerBlockedFront: false,
      _wantsMoveThisTick: false,
      _unreachableDest: false,
      _blockedZoneKey: '',
      targetYaw: team === 'T' ? 0 : Math.PI,
      navPath: [],
      navIdx: 0,
      navPolyIds: [],
      navGoalKey: '',
      navRepathTimer: (slotIndex % 6) * 0.12,
      lateralBias: ((slotIndex % 5) - 2) * 0.45,
      sweepTarget: null,
      sweepZoneKey: '',
      sweepTimer: 0,
      _lockedTarget: null,
      _cachedTargetResult: { target: null, targetInfo: null, targetDist: 92 },
      _losScanCooldown: (slotIndex % 3) * 0.04,
    };

    pendingBotRef = bot;
    if (op.bodyMesh) op.bodyMesh.userData = { bot, zone: 'body' };
    if (op.headMesh) op.headMesh.userData = { bot, zone: 'head' };
    if (typeof op.getAllMeshes === 'function') {
      registerGlbMeshes(op.getAllMeshes());
    }

    const attachLimbHitbox = (root, zone) => {
      if (!root) return;
      root.traverse((child) => {
        if (child.isMesh && child !== op.headMesh && child !== op.bodyMesh) {
          child.userData = { bot, zone };
          hitMeshes.push(child);
        }
      });
    };
    attachLimbHitbox(op.leftLeg, 'limb');
    attachLimbHitbox(op.rightLeg, 'limb');
    attachLimbHitbox(op.limbs?.leftArm?.root, 'limb');
    attachLimbHitbox(op.limbs?.rightArm?.root, 'limb');

    const arrowColor = team === 'T' ? 0xfacc15 : 0xef4444;
    const arrowGroup = new THREE.Group();
    arrowGroup.position.set(0, 2.22, 0);
    arrowGroup.visible = false;
    const coneMat = new THREE.MeshBasicMaterial({
      color: arrowColor,
      depthTest: true,
      depthWrite: true,
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.17, 4), coneMat);
    cone.rotation.x = Math.PI;
    cone.rotation.y = Math.PI * 0.25;
    arrowGroup.add(cone);

    const capMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      depthTest: true,
      depthWrite: false,
    });
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.11), capMat);
    cap.position.y = 0.105;
    cap.rotation.y = Math.PI * 0.25;
    arrowGroup.add(cap);

    op.group.add(arrowGroup);
    bot.teamArrow = arrowGroup;
    bot._cachedLos = false;
    bot._losCheckTimer = Math.random() * 0.08;
    bot._radarVisible = false;

    return bot;
  }

  _buildRoute(team, site, slotIndex = 0, gameMode = 'defuse', role = 'entry') {
    const isRespawn = gameMode === 'tdm' || gameMode === 'armsrace' || gameMode === 'sniper' || gameMode === 'pistols' || gameMode === 'training';
    if (gameMode === 'wingman') {
      if (team === 'T') {
        return slotIndex % 2 === 0
          ? ['a_entry', 'a_lane', 'site_a']
          : ['t_mid', 'mid_center', 'a_lane', 'site_a'];
      }
      return slotIndex % 2 === 0
        ? ['site_a_ct', 'site_a']
        : ['ct_mid', 'mid_center', 'a_lane'];
    }

    if (isRespawn) {
      const patrolPool = team === 'T'
        ? [
            ['a_entry', 'a_lane', 'site_a', 'site_a_ct', 'ct_mid'],
            ['b_entry', 'b_lane', 'site_b', 'site_b_ct', 'ct_mid'],
            ['t_mid', 'mid_center', 'a_lane', 'site_a'],
            ['t_mid', 'mid_center', 'b_lane', 'site_b'],
            ['a_entry', 't_mid', 'mid_center', 'ct_mid', 'site_b_ct'],
            ['b_entry', 't_mid', 'mid_center', 'ct_mid', 'site_a_ct'],
            ['a_lane', 'site_a', 'ct_mid', 'site_b', 'b_lane'],
          ]
        : [
            ['site_a_ct', 'site_a', 'a_lane', 'a_entry', 't_mid'],
            ['site_b_ct', 'site_b', 'b_lane', 'b_entry', 't_mid'],
            ['ct_mid', 'mid_center', 't_mid', 'a_entry'],
            ['ct_mid', 'mid_center', 't_mid', 'b_entry'],
            ['site_a_ct', 'ct_mid', 'mid_center', 'b_lane', 'site_b'],
            ['site_b_ct', 'ct_mid', 'mid_center', 'a_lane', 'site_a'],
            ['mid_center', 'a_lane', 'site_a_ct', 'site_b_ct', 'b_lane'],
          ];
      const idx = (slotIndex + Math.floor(Math.random() * patrolPool.length)) % patrolPool.length;
      return patrolPool[idx];
    }

    const pick = (slotIndex + (role === 'flank' ? 3 : role === 'mid_lurk' ? 2 : 0)) % 6;
    if (team === 'T') {
      if (site === 'A') {
        if (pick === 0) return ['a_entry', 'a_lane', 'site_a'];
        if (pick === 1) return ['t_mid', 'mid_center', 'a_lane', 'site_a'];
        if (pick === 2) return ['t_mid', 'mid_center', 'ct_mid', 'site_a_ct', 'site_a'];
        if (pick === 3) return ['b_entry', 't_mid', 'mid_center', 'a_lane', 'site_a'];
        if (pick === 4) return ['a_entry', 'a_lane', 'site_a', 'site_a_ct'];
        return ['t_mid', 'a_entry', 'a_lane', 'site_a'];
      }
      if (pick === 0) return ['b_entry', 'b_lane', 'site_b'];
      if (pick === 1) return ['t_mid', 'mid_center', 'b_lane', 'site_b'];
      if (pick === 2) return ['t_mid', 'mid_center', 'ct_mid', 'site_b_ct', 'site_b'];
      if (pick === 3) return ['a_entry', 't_mid', 'mid_center', 'b_lane', 'site_b'];
      if (pick === 4) return ['b_entry', 'b_lane', 'site_b', 'site_b_ct'];
      return ['t_mid', 'b_entry', 'b_lane', 'site_b'];
    } else {
      if (site === 'A') {
        if (pick === 0) return ['site_a_ct', 'site_a'];
        if (pick === 1) return ['ct_mid', 'mid_center', 'a_lane'];
        if (pick === 2) return ['site_a_ct', 'site_a', 'a_lane'];
        if (pick === 3) return ['ct_mid', 'site_a_ct', 'site_a'];
        if (pick === 4) return ['site_a_ct', 'ct_mid', 'mid_center'];
        return ['site_a_ct', 'site_a', 'a_lane', 'a_entry'];
      }
      if (pick === 0) return ['site_b_ct', 'site_b'];
      if (pick === 1) return ['ct_mid', 'mid_center', 'b_lane'];
      if (pick === 2) return ['site_b_ct', 'site_b', 'b_lane'];
      if (pick === 3) return ['ct_mid', 'site_b_ct', 'site_b'];
      if (pick === 4) return ['site_b_ct', 'ct_mid', 'mid_center'];
      return ['site_b_ct', 'site_b', 'b_lane', 'b_entry'];
    }
  }

  /**
   * Selects the next route-by-route target across the ENTIRE map so bots actively explore
   * every lane, room, staircase, elevated floor, and flank until enemies are found.
   */
  _pickNextSweepTarget(bot, nowSec, gameMode) {
    const navMesh = this.map?.navMesh;
    const intel = this.teamIntel[bot.team];

    // Prune expired cleared zones
    if (intel.clearedZones.size > 0) {
      for (const [k, exp] of intel.clearedZones) {
        if (exp <= nowSec) intel.clearedZones.delete(k);
      }
    }

    // Check shared team threat intel first if recent and reachable via NavMesh
    if (intel.threatPos && nowSec - intel.threatTime < 7.0) {
      const distIntel = Math.hypot(intel.threatPos.x - bot.pos.x, intel.threatPos.z - bot.pos.z);
      const intelKey = `intel_${Math.round(intel.threatPos.x / 10)}_${Math.round(intel.threatPos.z / 10)}`;
      const threatReachable = !navMesh || !this.map?.isGlbMap || navMesh.findPath(bot.pos, intel.threatPos).reachable !== false;
      if (distIntel > 6.0 && threatReachable && bot._blockedZoneKey !== intelKey) {
        // Flankers route through an adjacent elevated/choke sector near the enemy threat
        if (bot.role === 'flank' && navMesh?.tacticalZones?.length) {
          let bestFlank = null;
          let bestScore = Infinity;
          for (let i = 0; i < navMesh.tacticalZones.length; i++) {
            const z = navMesh.tacticalZones[i];
            if (z.key === bot._blockedZoneKey) continue;
            const dEnemy = Math.hypot(z.x - intel.threatPos.x, z.z - intel.threatPos.z);
            if (dEnemy < 7.0 || dEnemy > 26.0) continue;
            const dBot = Math.hypot(z.x - bot.pos.x, z.z - bot.pos.z);
            const score = dBot * 0.7 + dEnemy * 0.5 - (z.isElevated ? 4 : 0) - (z.isChoke ? 3 : 0);
            if (score < bestScore) {
              bestScore = score;
              bestFlank = z;
            }
          }
          if (bestFlank) {
            bot.sweepTarget = { x: bestFlank.x, y: bestFlank.y, z: bestFlank.z };
            bot.sweepZoneKey = bestFlank.key;
            bot.sweepTimer = 7.5;
            return bot.sweepTarget;
          }
        }
        bot.sweepTarget = { x: intel.threatPos.x, y: intel.threatPos.y || 0, z: intel.threatPos.z };
        bot.sweepZoneKey = intelKey;
        bot.sweepTimer = 6.5;
        return bot.sweepTarget;
      }
    }

    // Whole-map sector-by-sector search using NavMesh tacticalZones
    const zones = navMesh?.tacticalZones;
    if (zones && zones.length > 0) {
      let bestZone = null;
      let bestScore = Infinity;

      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        const dBot = Math.hypot(z.x - bot.pos.x, z.z - bot.pos.z);
        if (dBot < 6.5) continue;
        if (z.key === bot.sweepZoneKey) continue;

        let score = Math.abs(dBot - 22.0) * 0.65;
        if (z.key === bot._blockedZoneKey) score += 52;
        if (intel.clearedZones.has(z.key)) score += 38;
        if (z.isChoke) score -= 5.0;
        if (z.isElevated) score -= 3.5;

        // Bias toward enemy half in objective/respawn modes so teams clash naturally
        if (bot.team === 'T' && z.z < 10) score -= 4.0;
        if (bot.team === 'CT' && z.z > -10) score -= 4.0;

        // Spread teammates across distinct routes
        for (let t = 0; t < this.bots.length; t++) {
          const other = this.bots[t];
          if (!other.alive || other === bot || other.team !== bot.team) continue;
          if (other.sweepZoneKey === z.key) {
            score += 26;
          } else if (other.sweepTarget) {
            const dOther = (other.sweepTarget.x - z.x) ** 2 + (other.sweepTarget.z - z.z) ** 2;
            if (dOther < 80) score += 12;
          }
        }

        // Deterministic slight per-slot diversity
        score += ((i + bot.slotIndex * 3) % 5) * 1.4;

        if (score < bestScore) {
          bestScore = score;
          bestZone = z;
        }
      }

      if (bestZone) {
        bot.sweepTarget = { x: bestZone.x, y: bestZone.y, z: bestZone.z };
        bot.sweepZoneKey = bestZone.key;
        bot.sweepTimer = 8.0 + Math.random() * 3.0;
        return bot.sweepTarget;
      }
    }

    // Fallback to map waypoints
    const wps = Object.values(this.map?.wpMap || {});
    if (wps.length > 0) {
      const pickWp = wps[(bot.slotIndex + Math.floor(Math.random() * wps.length)) % wps.length];
      bot.sweepTarget = { x: pickWp.x, y: pickWp.y || 0, z: pickWp.z };
      bot.sweepZoneKey = `wp_${Math.round(pickWp.x)}_${Math.round(pickWp.z)}`;
      bot.sweepTimer = 7.0;
      return bot.sweepTarget;
    }
    return null;
  }

  _crowdingPenalty(x, z, bot) {
    let penalty = 0;
    for (let i = 0; i < this.bots.length; i++) {
      const other = this.bots[i];
      if (!other.alive || other === bot || other.team !== bot.team) continue;
      const dSq = (other.pos.x - x) ** 2 + (other.pos.z - z) ** 2;
      if (dSq < 16) penalty += 26;
      else if (dSq < 34) penalty += 9;

      if (other.coverSpot) {
        const cSq = (other.coverSpot.x - x) ** 2 + (other.coverSpot.z - z) ** 2;
        if (cSq < 14) penalty += 32;
      }
    }
    return penalty;
  }

  _findBestCoverSpot(bot, threatPos, forwardGoal = null) {
    const spots = this._getCoverSpotsPool();
    if (!spots || spots.length === 0) return null;

    const candidates = [];
    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i];
      const distBot = Math.hypot(sp.x - bot.pos.x, sp.z - bot.pos.z);
      if (distBot < 1.1 || distBot > 28) continue;
      if (bot.lastCoverObs && Math.hypot(sp.x - bot.lastCoverObs.x, sp.z - bot.lastCoverObs.z) < 1.5 && distBot < 4.5) {
        continue;
      }
      candidates.push({ sp, distBot });
    }
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => a.distBot - b.distBot);
    const checkCount = Math.min(10, candidates.length);

    let best = null;
    let bestScore = Infinity;
    if (threatPos) {
      _tmpThreatEye.set(threatPos.x, (threatPos.y || 0) + 1.42, threatPos.z);
    }

    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
    for (let i = 0; i < checkCount; i++) {
      const { sp, distBot } = candidates[i];
      let score = distBot + this._crowdingPenalty(sp.x, sp.z, bot);

      if (threatPos) {
        const spY = sp.y ?? getY(sp.x, sp.z, bot.pos.y);
        _tmpCrouchEye.set(sp.x, spY + 1.12, sp.z);
        const exposed = hasLineOfSight(_tmpCrouchEye, _tmpThreatEye, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders, true, this.map);
        if (exposed) score += 28;
        const distThreat = Math.hypot(sp.x - _tmpThreatEye.x, sp.z - _tmpThreatEye.z);
        if (distThreat < 5.0) score += 16;
      }

      if (forwardGoal) {
        const goalDistNow = Math.hypot(forwardGoal.x - bot.pos.x, forwardGoal.z - bot.pos.z);
        const goalDistSpot = Math.hypot(forwardGoal.x - sp.x, forwardGoal.z - sp.z);
        score += (goalDistSpot - goalDistNow) * 0.55;
      }

      if (score < bestScore) {
        bestScore = score;
        best = sp;
      }
    }
    return best;
  }

  /**
   * Fast analytical collider-grid cover scan (waist 0.72m vs head 1.48m) for CROUCH_COVER or CORNER_PEEK.
   */
  detectCoverObstacleViaRaycasting(bot, threatPos) {
    if (!threatPos || (!this.map?.colliders?.length && !this.map?.hasGlbTriGrid?.())) return null;

    const toThreatX = threatPos.x - bot.pos.x;
    const toThreatZ = threatPos.z - bot.pos.z;
    const threatDist = Math.hypot(toThreatX, toThreatZ);
    if (threatDist < 1.2) return null;

    const baseAng = Math.atan2(toThreatZ, toThreatX);
    const scanOffsets = [
      Math.PI * 0.5, -Math.PI * 0.5,
      Math.PI * 0.3, -Math.PI * 0.3,
      Math.PI * 0.72, -Math.PI * 0.72,
      0, Math.PI,
    ];

    _tmpThreatEye.set(threatPos.x, (threatPos.y || 0) + 1.44, threatPos.z);
    const maxScanDist = 8.5;
    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
    let bestCandidate = null;
    let bestScore = Infinity;

    for (let i = 0; i < scanOffsets.length; i++) {
      const ang = baseAng + scanOffsets[i];
      const dx = Math.cos(ang);
      const dz = Math.sin(ang);

      _rayOrigin.set(bot.pos.x, bot.pos.y + 0.72, bot.pos.z);
      _rayDir.set(dx, 0, dz);
      const waistHit = intersectRayColliders(_rayOrigin, _rayDir, maxScanDist, this.map.colliders, this.map);
      if (!waistHit || waistHit.distance < 0.75) continue;

      const hitDist = waistHit.distance;
      const hitX = bot.pos.x + dx * hitDist;
      const hitZ = bot.pos.z + dz * hitDist;

      _rayOrigin.set(bot.pos.x, bot.pos.y + 1.48, bot.pos.z);
      const headHit = intersectRayColliders(_rayOrigin, _rayDir, hitDist + 0.85, this.map.colliders, this.map);
      const isLowCover = !headHit || headHit.distance > hitDist + 0.65;

      const standDist = Math.max(0.15, hitDist - 0.95);
      const cx = clampToMap(bot.pos.x + dx * standDist, this.map.halfExtent);
      const cz = clampToMap(bot.pos.z + dz * standDist, this.map.halfExtent);
      const cy = getY(cx, cz, bot.pos.y);
      if (bot.pos.y - cy > 1.45) continue;

      _tmpTestSpot.set(cx, cy, cz);
      resolveHorizontalCollision(_tmpTestSpot, 0.44, this.map.colliders, cy, 1.65, null, this.map);
      if (Math.hypot(_tmpTestSpot.x - cx, _tmpTestSpot.z - cz) > 0.45) continue;

      if (bot.lastCoverObs && Math.hypot(_tmpTestSpot.x - bot.lastCoverObs.x, _tmpTestSpot.z - bot.lastCoverObs.z) < 1.3 && hitDist < 3.5) {
        continue;
      }

      const spotX = _tmpTestSpot.x;
      const spotZ = _tmpTestSpot.z;

      if (isLowCover) {
        _tmpCrouchEye.set(spotX, cy + 0.92, spotZ);
        if (hasLineOfSight(_tmpCrouchEye, _tmpThreatEye, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders, true, this.map)) {
          continue;
        }
        const score = hitDist + this._crowdingPenalty(spotX, spotZ, bot);
        if (score < bestScore) {
          bestScore = score;
          bestCandidate = {
            mode: 'CROUCH_COVER',
            coverSpot: { x: spotX, z: spotZ, y: cy, obsX: hitX, obsZ: hitZ },
            peekSpot: null,
          };
        }
      } else {
        _tmpCrouchEye.set(spotX, cy + 1.32, spotZ);
        if (hasLineOfSight(_tmpCrouchEye, _tmpThreatEye, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders, true, this.map)) {
          continue;
        }

        const tangentX = -dz;
        const tangentZ = dx;
        let foundCorner = null;
        let foundCoverNearCorner = { x: spotX, z: spotZ };

        const sideOrder = bot.strafeDir >= 0 ? [1, -1] : [-1, 1];
        for (const s of sideOrder) {
          for (const latDist of [1.5, 2.5, 3.6]) {
            const px = clampToMap(spotX + tangentX * s * latDist, this.map.halfExtent);
            const pz = clampToMap(spotZ + tangentZ * s * latDist, this.map.halfExtent);
            const py = getY(px, pz, cy);
            if (cy - py > 1.45) continue;

            _tmpTestSpot.set(px, py, pz);
            resolveHorizontalCollision(_tmpTestSpot, 0.44, this.map.colliders, py, 1.65, null, this.map);
            if (Math.hypot(_tmpTestSpot.x - px, _tmpTestSpot.z - pz) > 0.38) continue;

            _tmpPeekEye.set(_tmpTestSpot.x, py + 1.54, _tmpTestSpot.z);
            if (hasLineOfSight(_tmpPeekEye, _tmpThreatEye, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders, true, this.map)) {
              foundCorner = { x: _tmpTestSpot.x, z: _tmpTestSpot.z };
              const tuckX = clampToMap(_tmpTestSpot.x - tangentX * s * 1.35, this.map.halfExtent);
              const tuckZ = clampToMap(_tmpTestSpot.z - tangentZ * s * 1.35, this.map.halfExtent);
              _tmpTestSpot.set(tuckX, py, tuckZ);
              resolveHorizontalCollision(_tmpTestSpot, 0.44, this.map.colliders, py, 1.65, null, this.map);
              _tmpCrouchEye.set(_tmpTestSpot.x, py + 1.32, _tmpTestSpot.z);
              if (!hasLineOfSight(_tmpCrouchEye, _tmpThreatEye, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders, true, this.map)) {
                foundCoverNearCorner = { x: _tmpTestSpot.x, z: _tmpTestSpot.z };
              }
              break;
            }
          }
          if (foundCorner) break;
        }

        const score = hitDist + (foundCorner ? -2.0 : 8.0) + this._crowdingPenalty(foundCoverNearCorner.x, foundCoverNearCorner.z, bot);
        if (score < bestScore) {
          bestScore = score;
          bestCandidate = {
            mode: 'CORNER_PEEK',
            coverSpot: { x: foundCoverNearCorner.x, z: foundCoverNearCorner.z, y: cy, obsX: hitX, obsZ: hitZ },
            peekSpot: foundCorner,
          };
        }
      }
    }

    return bestCandidate;
  }

  evaluateCoverState(bot, target, targetInfo, targetDist, weapon, tune) {
    if (!target || !targetInfo) {
      bot.wasPlayerDetected = false;
      return false;
    }

    const isPlayerThreat = !!target.isPlayer;
    const justDetectedPlayer = isPlayerThreat && !bot.wasPlayerDetected;
    if (isPlayerThreat) bot.wasPlayerDetected = true;

    if (bot._isPrimaryDefuser) return false;
    if ((weapon.slot === 3 || (weapon.id === 'sm1014' && targetDist < 10.5)) && bot.hp >= 50) return false;
    if (!justDetectedPlayer && bot.coverEvalCooldown > 0) return false;
    if (bot.aiState === 'TAKE_COVER' || bot.aiState === 'HOLD_COVER' || bot.aiState === 'PEEK_FIRE') return false;
    if (this._coverScanBudget <= 0 && !justDetectedPlayer) return false;

    bot.coverEvalCooldown = isPlayerThreat ? 1.35 : 2.1;
    const triggerChance = isPlayerThreat
      ? Math.min(0.98, tune.coverChance + 0.14)
      : tune.coverChance * 0.65;

    if (targetDist < 4.2 && bot.hp > 55) return false;
    if (Math.random() > triggerChance) return false;

    this._coverScanBudget = Math.max(0, this._coverScanBudget - 1);
    const threatPos = bot.threatPos || targetInfo;
    const rayCover = this.detectCoverObstacleViaRaycasting(bot, threatPos);
    if (rayCover) {
      bot.coverMode = rayCover.mode;
      bot.coverSpot = rayCover.coverSpot;
      bot.peekSpot = rayCover.peekSpot;
      bot.aiState = 'TAKE_COVER';
      bot.coverHoldTimer = rayCover.mode === 'CROUCH_COVER'
        ? (0.42 + Math.random() * 0.35)
        : (0.38 + Math.random() * 0.32);
      return true;
    }

    if (targetDist > 11.5 || bot.hp < 65) {
      const sp = this._findBestCoverSpot(bot, threatPos);
      if (sp && Math.hypot(sp.x - bot.pos.x, sp.z - bot.pos.z) < 11.5) {
        bot.coverMode = 'CORNER_PEEK';
        bot.coverSpot = sp;
        bot.peekSpot = null;
        bot.aiState = 'TAKE_COVER';
        bot.coverHoldTimer = 0.40 + Math.random() * 0.35;
        return true;
      }
    }
    return false;
  }

  _computePeekPosition(bot, coverSpot, threatPos) {
    if (!coverSpot || !threatPos) return null;
    _tmpThreatEye.set(threatPos.x, (threatPos.y || 0) + 1.42, threatPos.z);

    if (bot.coverMode === 'CROUCH_COVER') {
      const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
      const cy = coverSpot.y ?? getY(coverSpot.x, coverSpot.z, bot.pos.y);
      _tmpPeekEye.set(coverSpot.x, cy + 1.56, coverSpot.z);
      if (hasLineOfSight(_tmpPeekEye, _tmpThreatEye, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders, true, this.map)) {
        return { x: coverSpot.x, z: coverSpot.z, isStandPeek: true };
      }
    }

    const tx = threatPos.x - coverSpot.x;
    const tz = threatPos.z - coverSpot.z;
    const tLen = Math.hypot(tx, tz);
    if (tLen < 0.5) return null;

    const rx = -tz / tLen;
    const rz = tx / tLen;
    const obsX = coverSpot.obsX ?? coverSpot.x;
    const obsZ = coverSpot.obsZ ?? coverSpot.z;
    const sideOrder = bot.strafeDir >= 0 ? [1, -1] : [-1, 1];
    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;

    for (const sign of sideOrder) {
      for (const distOut of [1.75, 2.45]) {
        const outFromObsX = coverSpot.x - obsX;
        const outFromObsZ = coverSpot.z - obsZ;
        const obsLen = Math.hypot(outFromObsX, outFromObsZ) || 1;
        const px = clampToMap(coverSpot.x + rx * sign * distOut + (outFromObsX / obsLen) * 0.35, this.map.halfExtent);
        const pz = clampToMap(coverSpot.z + rz * sign * distOut + (outFromObsZ / obsLen) * 0.35, this.map.halfExtent);

        const py = getY(px, pz, bot.pos.y);
        if (bot.pos.y - py > 1.45) continue;
        _tmpTestSpot.set(px, py, pz);
        resolveHorizontalCollision(_tmpTestSpot, 0.44, this.map.colliders, py, 1.65, null, this.map);
        if (Math.hypot(_tmpTestSpot.x - px, _tmpTestSpot.z - pz) > 0.35) continue;

        _tmpPeekEye.set(_tmpTestSpot.x, py + 1.54, _tmpTestSpot.z);
        if (hasLineOfSight(_tmpPeekEye, _tmpThreatEye, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders, true, this.map)) {
          return { x: _tmpTestSpot.x, z: _tmpTestSpot.z, isStandPeek: false };
        }
      }
    }
    return null;
  }

  alertGunshot(origin, shooterTeam, radius = 34) {
    if (!origin) return;
    const nowSec = performance.now() * 0.001;
    const oppTeam = shooterTeam === 'T' ? 'CT' : 'T';
    const oppIntel = this.teamIntel[oppTeam];
    if (oppIntel) {
      if (!oppIntel.threatPos) oppIntel.threatPos = new THREE.Vector3();
      oppIntel.threatPos.set(origin.x, origin.y || 0, origin.z);
      oppIntel.threatTime = nowSec;
    }

    for (let i = 0; i < this.bots.length; i++) {
      const b = this.bots[i];
      if (!b.alive || b.team === shooterTeam) continue;
      const d = Math.hypot(b.pos.x - origin.x, b.pos.z - origin.z);
      if (d > radius) continue;

      if (nowSec - b.lastSpottedTime > 1.2) {
        if (!b.threatPos) b.threatPos = new THREE.Vector3();
        b.threatPos.set(origin.x, origin.y || 0, origin.z);
        b.lastThreatTime = nowSec;
        const tune = DIFFICULTY_TUNING[b.difficulty] || DIFFICULTY_TUNING.normal;
        if (!b.coverSpot && d < 24 && Math.random() < tune.coverChance * 0.55) {
          const sp = this._findBestCoverSpot(b, b.threatPos);
          if (sp) {
            b.coverSpot = sp;
            b.aiState = 'TAKE_COVER';
            b.coverHoldTimer = 0.5 + Math.random() * 0.45;
          }
        }
      }
    }
  }

  damageBot(bot, dmg, attackerPos = null) {
    if (!bot.alive) return false;
    const nowSec = performance.now() * 0.001;
    bot.hp -= dmg;
    bot.lastDamagedTime = nowSec;
    bot._losScanCooldown = 0; // Immediately scan when hit
    if (attackerPos) {
      if (!bot.threatPos) bot.threatPos = new THREE.Vector3();
      bot.threatPos.set(attackerPos.x, attackerPos.y || 0, attackerPos.z);
      bot.lastThreatTime = nowSec;
      bot.targetYaw = Math.atan2(-(bot.threatPos.x - bot.pos.x), -(bot.threatPos.z - bot.pos.z));

      const intel = this.teamIntel[bot.team];
      if (intel) {
        if (!intel.threatPos) intel.threatPos = new THREE.Vector3();
        intel.threatPos.copy(bot.threatPos);
        intel.threatTime = nowSec;
      }
    }

    if (bot.hp <= 0) {
      bot.hp = 0;
      bot.alive = false;
      if (bot.teamArrow) bot.teamArrow.visible = false;
      bot._radarVisible = false;
      this._clearBotNavTraffic(bot);
      bot.deaths += 1;
      bot.respawnTimer = 3.5;
      bot.deathTilt = 0.01;
      if (this.combat && bot.weaponId) {
        const w = WEAPONS[bot.weaponId];
        if (w && w.slot !== 3) {
          this.combat.spawnDroppedWeapon(
            bot.weaponId,
            new THREE.Vector3(bot.pos.x, bot.pos.y + 1.0, bot.pos.z),
            Math.max(1, bot.ammoClip || w.clipSize),
            w.reserveMax,
            bot.weaponSkinId || 1,
            false,
            0
          );
        }
      }
      return true;
    }

    const hitStr = Math.min(1.0, Math.max(0.4, (dmg || 25) / 42));
    bot.hitPulse = Math.max(bot.hitPulse || 0, hitStr);
    bot.triggerHit?.(hitStr);

    const tune = DIFFICULTY_TUNING[bot.difficulty] || DIFFICULTY_TUNING.normal;
    if (bot.aiState !== 'TAKE_COVER' && (bot.hp < 68 || bot.reloadTimer > 0) && Math.random() < tune.coverChance) {
      const sp = this._findBestCoverSpot(bot, bot.threatPos);
      if (sp) {
        bot.coverSpot = sp;
        bot.peekSpot = null;
        bot.aiState = 'TAKE_COVER';
        bot.coverHoldTimer = 0.75 + Math.random() * 0.6;
      }
    }
    return false;
  }

  advanceArmsRace(bot) {
    bot.ladderIdx = Math.min(ARMS_RACE_LADDER.length - 1, (bot.ladderIdx || 0) + 1);
    bot.weaponId = ARMS_RACE_LADDER[bot.ladderIdx];
    const wMeta = WEAPONS[bot.weaponId] || WEAPONS.akr;
    bot.ammoClip = wMeta.clipSize || 0;
    bot.reloadTimer = 0;
    try {
      bot.equipWeapon?.(bot.weaponId, bot.weaponSkinId || 1, false, 0);
    } catch (err) {
      console.warn('Bot advanceArmsRace equipWeapon warning:', err);
    }
  }

  _respawnBot(bot, gameMode) {
    const spawns = this.map.spawns[bot.team];
    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
    let sp = spawns[0];
    const preserveSpawnY = this.map?.mapKey === 'nuke_yard' || this.map?.mapKey === 'inferno_town' || this.map?.mapKey === 'zone9_lab';
    if (spawns.length > 1) {
      const startIdx = Math.floor(Math.random() * spawns.length);
      for (let i = 0; i < spawns.length; i++) {
        const cand = spawns[(startIdx + i) % spawns.length];
        const cy = cand.y ?? getY(cand.x, cand.z, (preserveSpawnY && Number.isFinite(cand.y)) ? cand.y + 0.25 : 4.0);
        if (!this.map.isGlbMap || this._isPointNavigable(cand.x, cy, cand.z, 0.34, 1.35)) {
          sp = cand;
          break;
        }
      }
    }
    const gy = sp.y ?? getY(sp.x, sp.z, (preserveSpawnY && Number.isFinite(sp.y)) ? sp.y + 0.25 : 4.0);
    bot.group.rotation.x = 0;
    bot.deathTilt = 0;
    bot.hitPulse = 0;
    bot.vy = 0;
    bot.grounded = true;
    bot.pos.set(sp.x, gy, sp.z);
    bot._prevFrameX = sp.x;
    bot._prevFrameZ = sp.z;
    bot.prevPosY = gy;
    bot._currentSpeed = 0;
    bot.hp = 100;
    bot.armor = 100;
    bot.alive = true;
    try { bot.resetPose?.(); } catch {}
    bot.weaponId = this._pickBotWeapon(bot.team, 2, gameMode, bot.ladderIdx || 0);
    const wMeta = WEAPONS[bot.weaponId] || WEAPONS.akr;
    bot.ammoClip = wMeta.clipSize || 30;
    bot.reloadTimer = 0;
    try {
      bot.equipWeapon?.(bot.weaponId, bot.weaponSkinId || 1, false, 0);
    } catch (err) {
      console.warn('Bot respawn equipWeapon warning:', err);
    }

    const tune = DIFFICULTY_TUNING[bot.difficulty] || DIFFICULTY_TUNING.normal;
    bot.grenadeType = this._pickGrenade(gameMode, tune);
    bot.nadeCooldown = 2.5 + Math.random() * 2.5;
    const site = gameMode === 'wingman' ? 'A' : (Math.random() < 0.5 ? 'A' : 'B');
    bot.route = this._buildRoute(bot.team, site, bot.slotIndex || 0, gameMode, bot.role);
    bot.routeIdx = 0;
    bot.reactionTimer = 0;
    bot.flashTimer = 0;
    bot.aiState = 'ADVANCE';
    bot.coverMode = 'NONE';
    bot.coverSpot = null;
    bot.peekSpot = null;
    bot.coverHoldTimer = 0;
    bot.peekTimer = 0;
    bot.coverEvalCooldown = 0;
    bot.wasPlayerDetected = false;
    bot.threatPos = null;
    bot.lastThreatTime = -10;
    bot.burstCount = 0;
    bot.burstCooldown = 0;
    bot.stuckTimer = 0;
    bot.unstuckFlipCooldown = 0;
    bot._stuckWindowTimer = 0;
    bot._stuckAnchorX = sp.x;
    bot._stuckAnchorZ = sp.z;
    bot._stuckCycleCount = 0;
    bot._stuckTotalTime = 0;
    bot._stuckEscapeTimer = 0;
    bot._stuckEscapeDirX = 0;
    bot._stuckEscapeDirZ = 0;
    bot._lastColNormalX = 0;
    bot._lastColNormalZ = 0;
    bot._whiskerCooldown = 0;
    bot._whiskerSteerX = 0;
    bot._whiskerSteerZ = 0;
    bot._whiskerBlockedFront = false;
    bot._wantsMoveThisTick = false;
    bot._unreachableDest = false;
    bot._blockedZoneKey = '';
    bot.sweepTarget = null;
    bot.sweepZoneKey = '';
    bot.sweepTimer = 0;
    bot._lockedTarget = null;
    bot._cachedTargetResult = { target: null, targetInfo: null, targetDist: 92 };
    bot._losScanCooldown = 0;
    this._clearBotNavTraffic(bot);
    bot.navRepathTimer = 0;
    bot.lastPos.copy(bot.pos);
  }

  _clearBotNavTraffic(bot) {
    if (bot.navPolyIds?.length && this.map?.navMesh) {
      this.map.navMesh.addTraffic(bot.navPolyIds, -1);
    }
    bot.navPolyIds = [];
    bot.navPath = [];
    bot.navIdx = 0;
    bot.navGoalKey = '';
  }

  _computeCrowdAvoidance(bot, desiredDirX, desiredDirZ, playerState, isNarrowDoor = false) {
    let steerX = 0;
    let steerZ = 0;
    const avoidRadius = isNarrowDoor ? 1.45 : 2.65;

    for (let i = 0; i < this.bots.length; i++) {
      const other = this.bots[i];
      if (!other.alive || other === bot) continue;
      if (Math.abs(other.pos.y - bot.pos.y) > 1.4) continue;

      const ox = bot.pos.x - other.pos.x;
      if (ox > avoidRadius || ox < -avoidRadius) continue;
      const oz = bot.pos.z - other.pos.z;
      if (oz > avoidRadius || oz < -avoidRadius) continue;
      const dSq = ox * ox + oz * oz;
      if (dSq >= avoidRadius * avoidRadius || dSq < 0.0001) continue;

      const d = Math.sqrt(dSq);
      const strength = (avoidRadius - d) / avoidRadius;
      const nx = ox / d;
      const nz = oz / d;

      steerX += nx * strength * (isNarrowDoor ? 0.45 : 0.90);
      steerZ += nz * strength * (isNarrowDoor ? 0.45 : 0.90);

      const forwardAlign = -(nx * desiredDirX + nz * desiredDirZ);
      if (forwardAlign > 0.25 && !isNarrowDoor) {
        const passSign = (bot.id < other.id ? 1 : -1) * (bot.team === other.team ? 1 : 0.65);
        steerX += (-desiredDirZ * passSign) * strength * 0.80;
        steerZ += (desiredDirX * passSign) * strength * 0.80;
      }
    }

    if (playerState?.alive && Math.abs(playerState.pos.y - bot.pos.y) < 1.4) {
      const px = bot.pos.x - playerState.pos.x;
      const pz = bot.pos.z - playerState.pos.z;
      const pSq = px * px + pz * pz;
      const pRad = isNarrowDoor ? 1.35 : 2.15;
      if (pSq < pRad * pRad && pSq > 0.0001) {
        const pd = Math.sqrt(pSq);
        const s = (pRad - pd) / pRad;
        steerX += (px / pd) * s * 0.75;
        steerZ += (pz / pd) * s * 0.75;
      }
    }

    _crowdRes.x = steerX;
    _crowdRes.z = steerZ;
    return _crowdRes;
  }

  /**
   * Zero-allocation fan whisker probe ahead of the bot (center, +/-26deg, +/-60deg)
   * to steer cleanly around house walls and corners before getting wedged.
   */
  _computeWhiskerSteering(bot, dirX, dirZ) {
    if (bot._whiskerCooldown > 0 && bot.stuckTimer <= 0.12 && bot._stuckEscapeTimer <= 0) {
      _whiskerOut.x = bot._whiskerSteerX;
      _whiskerOut.z = bot._whiskerSteerZ;
      _whiskerOut.blockedFront = !!bot._whiskerBlockedFront;
      return _whiskerOut;
    }
    bot._whiskerCooldown = 0.08;

    const mapObj = this.map;
    const colliders = mapObj?.colliders;
    const isGlb = !!mapObj?.isGlbMap;
    if (!colliders?.length && !mapObj?.hasGlbTriGrid?.()) {
      bot._whiskerSteerX = 0;
      bot._whiskerSteerZ = 0;
      bot._whiskerBlockedFront = false;
      _whiskerOut.x = 0;
      _whiskerOut.z = 0;
      _whiskerOut.blockedFront = false;
      return _whiskerOut;
    }

    const originY = bot.pos.y + 0.88;
    const headY = bot.pos.y + 1.44;
    let frontClear = _WHISKER_DISTS[0];
    let leftScore = 0;
    let rightScore = 0;
    let avoidX = 0;
    let avoidZ = 0;

    for (let i = 0; i < _WHISKER_ANGLES.length; i++) {
      const ang = _WHISKER_ANGLES[i];
      const maxD = _WHISKER_DISTS[i];
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const rx = dirX * cosA - dirZ * sinA;
      const rz = dirX * sinA + dirZ * cosA;

      _rayOrigin.set(bot.pos.x, originY, bot.pos.z);
      _rayDir.set(rx, 0, rz);
      let hit = intersectRayColliders(_rayOrigin, _rayDir, maxD, colliders, mapObj);
      let d = hit ? hit.distance : maxD;

      if (isGlb && i < 3) {
        _rayOrigin.set(bot.pos.x, headY, bot.pos.z);
        const headHit = intersectRayColliders(_rayOrigin, _rayDir, maxD, colliders, mapObj);
        if (headHit && headHit.distance < d) d = headHit.distance;
      }

      if (i === 0) frontClear = d;
      if (ang > 0) rightScore += d / maxD;
      else if (ang < 0) leftScore += d / maxD;

      if (d < maxD) {
        const urgency = (maxD - d) / maxD;
        if (i === 0) {
          // Front obstacle pushes laterally toward clearer side
          const turnSign = Math.abs(rightScore - leftScore) > 0.08
            ? (rightScore > leftScore ? 1 : -1)
            : (bot.strafeDir || 1);
          avoidX += (-dirZ * turnSign) * urgency * 1.15;
          avoidZ += (dirX * turnSign) * urgency * 1.15;
        } else {
          // Lateral whisker pushes away from the obstructed ray toward opposite tangent
          const latSign = ang > 0 ? -1 : 1;
          avoidX += (-dirZ * latSign) * urgency * 0.85;
          avoidZ += (dirX * latSign) * urgency * 0.85;
        }
      }
    }

    if (frontClear < 1.65) {
      const preferRight = rightScore > leftScore + 0.08
        ? true
        : (leftScore > rightScore + 0.08 ? false : (bot.strafeDir || 1) > 0);
      const sideSign = preferRight ? 1 : -1;
      const frontUrgency = (1.65 - frontClear) / 1.65;
      avoidX += (-dirZ * sideSign) * frontUrgency * 0.95;
      avoidZ += (dirX * sideSign) * frontUrgency * 0.95;
    }

    const aLen = Math.hypot(avoidX, avoidZ);
    if (aLen > 1.35) {
      const inv = 1.35 / aLen;
      avoidX *= inv;
      avoidZ *= inv;
    }
    bot._whiskerSteerX = avoidX;
    bot._whiskerSteerZ = avoidZ;
    bot._whiskerBlockedFront = frontClear < 1.35;
    _whiskerOut.x = avoidX;
    _whiskerOut.z = avoidZ;
    _whiskerOut.blockedFront = bot._whiskerBlockedFront;
    return _whiskerOut;
  }

  _moveAlongNavMesh(bot, dest, speed, dt, playerState = null, facePos = null, avoidPos = null) {
    const dxTotal = dest.x - bot.pos.x;
    const dzTotal = dest.z - bot.pos.z;
    const distTotal = Math.hypot(dxTotal, dzTotal);
    if (distTotal < 0.25) return false;

    bot._unreachableDest = false;
    const navMesh = this.map?.navMesh;
    let moveTargetX = dest.x;
    let moveTargetZ = dest.z;
    let currPoly = null;

    if (navMesh) {
      currPoly = navMesh.getClosestPoly(bot.pos);
    }

    if (navMesh && distTotal > 1.2) {
      const goalKey = `${Math.round(dest.x * 0.5)}_${Math.round(dest.z * 0.5)}_${avoidPos ? 1 : 0}`;
      const forceStuckRepath = bot.stuckTimer > 0.55;
      if (bot.navGoalKey !== goalKey || bot.navRepathTimer <= 0 || bot.navIdx >= bot.navPath.length || forceStuckRepath) {
        if (bot.navPolyIds?.length) {
          navMesh.addTraffic(bot.navPolyIds, -1);
        }
        let dynAvoid = avoidPos;
        if (forceStuckRepath && !dynAvoid) {
          const fwdX = Math.sin(-bot.group.rotation.y);
          const fwdZ = -Math.cos(bot.group.rotation.y);
          dynAvoid = { x: bot.pos.x + fwdX * 2.2, z: bot.pos.z + fwdZ * 2.2 };
        }
        const res = navMesh.findPath(bot.pos, dest, {
          lateralBias: forceStuckRepath ? -bot.lateralBias : (bot.lateralBias || 0),
          trafficWeight: 2.8,
          avoidPos: dynAvoid,
          avoidRadius: forceStuckRepath ? 5.5 : 11.5,
          avoidPenalty: forceStuckRepath ? 24.0 : 16.0,
        });
        bot.navPath = res.waypoints;
        bot.navPolyIds = res.polyIds;
        if (res && res.reachable === false && distTotal > 3.2) {
          bot._unreachableDest = true;
        }
        navMesh.addTraffic(bot.navPolyIds, 1);
        bot.navIdx = 0;
        bot.navGoalKey = goalKey;
        bot.navRepathTimer = forceStuckRepath ? 0.55 : (0.95 + Math.random() * 0.55);
      }

      while (bot.navIdx < bot.navPath.length - 1) {
        const wp = bot.navPath[bot.navIdx];
        if (Math.hypot(wp.x - bot.pos.x, wp.z - bot.pos.z) < 1.25) {
          bot.navIdx++;
        } else {
          break;
        }
      }

      const activeWp = bot.navPath[Math.min(bot.navIdx, bot.navPath.length - 1)];
      if (activeWp) {
        moveTargetX = activeWp.x;
        moveTargetZ = activeWp.z;
      }
    }

    // Emergency unstuck: if wedged against a doorframe or corner for > 1.05s, nudge gently toward nearest NavMesh polygon center
    if (bot.stuckTimer > 1.05 && currPoly && Math.abs(currPoly.y - bot.pos.y) <= 1.25) {
      const pullDx = currPoly.cx - bot.pos.x;
      const pullDz = currPoly.cz - bot.pos.z;
      const pullDist = Math.hypot(pullDx, pullDz);
      if (pullDist > 0.3) {
        const pullStep = Math.min(pullDist, speed * dt * 1.1);
        bot.pos.x = clampToMap(bot.pos.x + (pullDx / pullDist) * pullStep, this.map.halfExtent);
        bot.pos.z = clampToMap(bot.pos.z + (pullDz / pullDist) * pullStep, this.map.halfExtent);
        resolveHorizontalCollision(bot.pos, this.map.isGlbMap ? 0.30 : 0.42, this.map.colliders, bot.pos.y, 1.65, null, this.map);
        bot.stuckTimer = 0.25;
        bot._wantsMoveThisTick = true;
        return true;
      }
    }

    const mdx = moveTargetX - bot.pos.x;
    const mdz = moveTargetZ - bot.pos.z;
    const mDist = Math.hypot(mdx, mdz);
    if (mDist < 0.12) return false;

    let dirX = mdx / mDist;
    let dirZ = mdz / mDist;

    const isNarrowDoor = !!(currPoly && (currPoly.isDoorway || currPoly.width <= 2.3));
    const steer = this._computeCrowdAvoidance(bot, dirX, dirZ, playerState, isNarrowDoor);
    if (steer.x !== 0 || steer.z !== 0) {
      const steerScale = isNarrowDoor ? 0.25 : 0.72;
      const blendX = dirX + steer.x * steerScale;
      const blendZ = dirZ + steer.z * steerScale;
      const bLen = Math.hypot(blendX, blendZ);
      if (bLen > 0.05) {
        dirX = blendX / bLen;
        dirZ = blendZ / bLen;
      }
    }

    const activeWp = bot.navPath?.[Math.min(bot.navIdx, (bot.navPath?.length || 1) - 1)];
    const allowDrop = !!(activeWp && activeWp.y !== undefined && bot.pos.y - activeWp.y > 0.8);
    const lookAhead = Math.min(mDist, Math.max(1.2, speed * dt * 3));
    return this._moveToward(
      bot,
      bot.pos.x + dirX * lookAhead,
      bot.pos.z + dirZ * lookAhead,
      speed,
      dt,
      facePos,
      allowDrop,
      true
    );
  }

  /**
   * Moves bot toward (targetX, targetZ) with fan-whisker steering, explicit wall-tangent sliding,
   * stairs/ramp elevation traversal, and automatic hole/pit drop guard.
   */
  _moveToward(bot, targetX, targetZ, speed, dt, facePos = null, allowDrop = false, countForAntiStuck = true) {
    const dx = targetX - bot.pos.x;
    const dz = targetZ - bot.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.15) return false;

    if (countForAntiStuck && speed > 0.4) {
      bot._wantsMoveThisTick = true;
    }

    let dirX = dx / dist;
    let dirZ = dz / dist;

    if (bot._stuckEscapeTimer > 0 && (bot._stuckEscapeDirX !== 0 || bot._stuckEscapeDirZ !== 0)) {
      dirX = bot._stuckEscapeDirX;
      dirZ = bot._stuckEscapeDirZ;
    } else if (dist > 0.45) {
      const whisker = this._computeWhiskerSteering(bot, dirX, dirZ);
      if (whisker.x !== 0 || whisker.z !== 0) {
        const wWeight = whisker.blockedFront ? 0.92 : 0.65;
        const bx = dirX + whisker.x * wWeight;
        const bz = dirZ + whisker.z * wWeight;
        const bLen = Math.hypot(bx, bz);
        if (bLen > 0.05) {
          dirX = bx / bLen;
          dirZ = bz / bLen;
        }
      }
    }

    const step = Math.min(dist, speed * dt);
    const prevX = bot.pos.x;
    const prevZ = bot.pos.z;
    const prevY = bot.pos.y;

    const side = bot.strafeDir || 1;
    const angles = [0, side * 0.42, -side * 0.42, side * 0.88, -side * 0.88, side * 1.38, -side * 1.38, side * 1.95, -side * 1.95];
    let bestX = prevX;
    let bestZ = prevZ;
    let bestProgress = -Infinity;
    let chosenDirX = dirX;
    let chosenDirZ = dirZ;

    const isGlb = !!this.map?.isGlbMap;
    const isProtectedGlbMap = isGlb && (this.map?.mapKey === 'nuke_yard' || this.map?.mapKey === 'inferno_town' || this.map?.mapKey === 'zone9_lab');
    const botRadius = isGlb ? 0.30 : 0.40;
    const maxStepUp = isGlb ? 0.65 : 0.72;
    const minValidY = (isProtectedGlbMap && this.map.mapBounds && Number.isFinite(this.map.mapBounds.oobMinY))
      ? this.map.mapBounds.oobMinY
      : (isGlb && this.map.mapBounds ? this.map.mapBounds.minY - 1.5 : -Infinity);
    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
    let bestY = prevY;
    const subSteps = (isGlb && step > 0.16) ? Math.min(4, Math.ceil(step / 0.14)) : 1;
    const subStepDist = step / subSteps;

    for (let i = 0; i < angles.length; i++) {
      const ang = angles[i];
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const ax = dirX * cosA - dirZ * sinA;
      const az = dirX * sinA + dirZ * cosA;

      let subOk = true;
      let curX = prevX;
      let curZ = prevZ;
      let curY = prevY;
      for (let ss = 0; ss < subSteps; ss++) {
        _tmpSubPrev.x = curX;
        _tmpSubPrev.y = curY;
        _tmpSubPrev.z = curZ;
        _tmpV1.set(curX + ax * subStepDist, curY, curZ + az * subStepDist);
        const probeY = getY(_tmpV1.x, _tmpV1.z, curY);

        if (probeY < minValidY || probeY - curY > maxStepUp) {
          subOk = false;
          break;
        }
        if (isProtectedGlbMap && probeY > curY + 0.12 && this.map.getCeilingHeightAt && (this.map.getCeilingHeightAt(_tmpV1.x, _tmpV1.z, probeY) - probeY < 1.66)) {
          subOk = false;
          break;
        }
        // Avoid blindly walking off ledges, balconies, or pits/holes (> 1.50m sheer drop)
        if (!allowDrop && curY - probeY > 1.50) {
          subOk = false;
          break;
        }

        const stepFeetY = (probeY > curY && probeY - curY <= maxStepUp) ? probeY : curY;
        const preColX = _tmpV1.x;
        const preColZ = _tmpV1.z;
        resolveHorizontalCollision(_tmpV1, botRadius, this.map.colliders, stepFeetY, 1.65, null, this.map, 0.60, _tmpSubPrev);

        const pushX = _tmpV1.x - preColX;
        const pushZ = _tmpV1.z - preColZ;
        const pushLen = Math.hypot(pushX, pushZ);
        if (pushLen > 0.001) {
          const nx = pushX / pushLen;
          const nz = pushZ / pushLen;
          if (i === 0) {
            bot._lastColNormalX = nx;
            bot._lastColNormalZ = nz;
          }
          // Project blocked displacement along the wall tangent so bots glide along GLB walls & corners
          const intoWall = ax * nx + az * nz;
          if (intoWall < -0.15) {
            const t1x = -nz;
            const t1z = nx;
            const dot1 = ax * t1x + az * t1z;
            let slideSign = dot1 >= 0 ? 1 : -1;
            if (Math.abs(dot1) < 0.12) {
              const wDot = bot._whiskerSteerX * t1x + bot._whiskerSteerZ * t1z;
              slideSign = Math.abs(wDot) > 0.05 ? (wDot >= 0 ? 1 : -1) : side;
            }
            const tx = t1x * slideSign;
            const tz = t1z * slideSign;
            const slideDist = subStepDist * 0.92;
            const slideCandX = curX + tx * slideDist;
            const slideCandZ = curZ + tz * slideDist;
            const slideProbeY = getY(slideCandX, slideCandZ, curY);
            if (slideProbeY >= minValidY && slideProbeY - curY <= maxStepUp && (allowDrop || curY - slideProbeY <= 1.50)) {
              const origMovedSq = (_tmpV1.x - curX) ** 2 + (_tmpV1.z - curZ) ** 2;
              _tmpTestSpot.set(slideCandX, slideProbeY > curY ? slideProbeY : curY, slideCandZ);
              resolveHorizontalCollision(_tmpTestSpot, botRadius, this.map.colliders, _tmpTestSpot.y, 1.65, null, this.map, 0.60, _tmpSubPrev);
              const slideMovedSq = (_tmpTestSpot.x - curX) ** 2 + (_tmpTestSpot.z - curZ) ** 2;
              if (slideMovedSq > origMovedSq * 1.15 && slideMovedSq > 0.0001) {
                _tmpV1.x = _tmpTestSpot.x;
                _tmpV1.z = _tmpTestSpot.z;
              }
            }
          }
        }

        const postY = getY(_tmpV1.x, _tmpV1.z, curY);
        if (postY < minValidY || postY - curY > maxStepUp) {
          subOk = false;
          break;
        }
        if (isProtectedGlbMap && postY > curY + 0.12 && this.map.getCeilingHeightAt && (this.map.getCeilingHeightAt(_tmpV1.x, _tmpV1.z, postY) - postY < 1.66)) {
          subOk = false;
          break;
        }
        if (!allowDrop && curY - postY > 1.50) {
          subOk = false;
          break;
        }
        curX = _tmpV1.x;
        curZ = _tmpV1.z;
        curY = postY;
      }
      if (!subOk) continue;

      const moved = Math.hypot(curX - prevX, curZ - prevZ);
      const progress = (curX - prevX) * dirX + (curZ - prevZ) * dirZ;
      if (moved >= step * 0.72 && (i === 0 || progress > bestProgress)) {
        bestX = curX;
        bestZ = curZ;
        bestY = curY;
        bestProgress = progress;
        chosenDirX = ax;
        chosenDirZ = az;
        if (i === 0) break;
      } else if (moved > step * 0.22 && (bestProgress === -Infinity || progress > bestProgress)) {
        bestX = curX;
        bestZ = curZ;
        bestY = curY;
        bestProgress = progress;
        chosenDirX = ax;
        chosenDirZ = az;
      }
    }

    const totalMoved = Math.hypot(bestX - prevX, bestZ - prevZ);
    if (this.map.mapBounds) {
      const mb = this.map.mapBounds;
      bot.pos.x = Math.max(mb.minX + 0.36, Math.min(mb.maxX - 0.36, bestX));
      bot.pos.z = Math.max(mb.minZ + 0.36, Math.min(mb.maxZ - 0.36, bestZ));
    } else {
      bot.pos.x = clampToMap(bestX, this.map.halfExtent);
      bot.pos.z = clampToMap(bestZ, this.map.halfExtent);
    }
    const nextY = getY(bot.pos.x, bot.pos.z, bestY);
    if (nextY >= minValidY && nextY - bestY <= maxStepUp) {
      bot.pos.y = nextY;
    } else {
      bot.pos.x = prevX;
      bot.pos.z = prevZ;
      bot.pos.y = prevY;
    }

    if (totalMoved < step * 0.30) {
      bot.stuckTimer += dt;
    } else {
      bot.stuckTimer = Math.max(0, bot.stuckTimer - dt * 1.8);
    }

    if (facePos) {
      bot.targetYaw = Math.atan2(-(facePos.x - bot.pos.x), -(facePos.z - bot.pos.z));
    } else if (totalMoved > 0.01) {
      const moveHeadingX = (bot.pos.x - prevX) / totalMoved;
      const moveHeadingZ = (bot.pos.z - prevZ) / totalMoved;
      bot.targetYaw = Math.atan2(-moveHeadingX, -moveHeadingZ);
    } else {
      bot.targetYaw = Math.atan2(-chosenDirX, -chosenDirZ);
    }
    return true;
  }

  _performAntiStuckEscape(bot, nowSec, gameMode) {
    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
    const botRadius = this.map?.isGlbMap ? 0.32 : 0.42;

    // Step back slightly along the collision normal if we hit a wall/corner
    if (bot._lastColNormalX !== 0 || bot._lastColNormalZ !== 0) {
      _tmpTestSpot.set(
        clampToMap(bot.pos.x + bot._lastColNormalX * 0.42, this.map.halfExtent),
        bot.pos.y,
        clampToMap(bot.pos.z + bot._lastColNormalZ * 0.42, this.map.halfExtent)
      );
      resolveHorizontalCollision(_tmpTestSpot, botRadius, this.map.colliders, bot.pos.y, 1.65, null, this.map);
      const backY = getY(_tmpTestSpot.x, _tmpTestSpot.z, bot.pos.y);
      if (Math.abs(backY - bot.pos.y) <= 0.72 && (!this.map.isActorBlockedAt || !this.map.isActorBlockedAt(_tmpTestSpot.x, backY, _tmpTestSpot.z, botRadius, 1.62, 0.62))) {
        bot.pos.x = _tmpTestSpot.x;
        bot.pos.y = backY;
        bot.pos.z = _tmpTestSpot.z;
      }
    }

    if (bot._stuckCycleCount >= 2 && bot.unstuckFlipCooldown <= 0) {
      bot.strafeDir *= -1;
      bot.unstuckFlipCooldown = 1.35;
    }

    // Rotate movement heading away from current forward/wall normal
    const baseYaw = bot.group.rotation.y || 0;
    const fwdX = Math.sin(-baseYaw);
    const fwdZ = -Math.cos(baseYaw);
    const rotAng = (bot.strafeDir || 1) * 1.83; // ~105 deg turn
    const cosR = Math.cos(rotAng);
    const sinR = Math.sin(rotAng);
    bot._stuckEscapeDirX = fwdX * cosR - fwdZ * sinR;
    bot._stuckEscapeDirZ = fwdX * sinR + fwdZ * cosR;
    bot._stuckEscapeTimer = 0.78;
    bot._whiskerCooldown = 0;

    if (bot.aiState === 'TAKE_COVER' || bot.aiState === 'PEEK_FIRE') {
      bot.lastCoverObs = bot.coverSpot;
      bot.coverSpot = null;
      bot.peekSpot = null;
      bot.coverMode = 'NONE';
      bot.aiState = 'ADVANCE';
    }

    if (bot.sweepZoneKey) {
      bot._blockedZoneKey = bot.sweepZoneKey;
    }
    bot.navGoalKey = '';
    bot.navRepathTimer = 0;
    if (bot.route && bot.routeIdx < bot.route.length && bot._stuckCycleCount >= 2) {
      bot.routeIdx++;
    } else if (!bot._isPrimaryDefuser) {
      bot.sweepTarget = null;
      this._pickNextSweepTarget(bot, nowSec, gameMode);
    }
  }

  _relocateStuckBot(bot, nowSec, gameMode) {
    const mapObj = this.map;
    const getY = mapObj.getGroundHeightAt || mapObj.getGroundHeight;
    const radius = mapObj.isGlbMap ? 0.36 : 0.44;
    let foundX = null;
    let foundY = bot.pos.y;
    let foundZ = null;
    let bestScore = Infinity;

    const consider = (cx, cy, cz, bonus = 0) => {
      if (!Number.isFinite(cx) || !Number.isFinite(cz)) return;
      const dist = Math.hypot(cx - bot.pos.x, cz - bot.pos.z);
      if (dist < 2.8 || dist > 26.0) return;
      if (!this._isPointNavigable(cx, bot.pos.y, cz, radius, 1.8)) return;
      const gy = getY(cx, cz, Number.isFinite(cy) ? cy : bot.pos.y);
      const score = dist + Math.abs(gy - bot.pos.y) * 2.5 + bonus;
      if (score < bestScore) {
        bestScore = score;
        foundX = cx;
        foundY = gy;
        foundZ = cz;
      }
    };

    const polys = mapObj.navMesh?.polygons;
    if (polys && polys.length) {
      const stride = Math.max(1, Math.floor(polys.length / 64));
      for (let i = 0; i < polys.length; i += stride) {
        const p = polys[i];
        if (!p.neighbors || p.neighbors.length === 0) continue;
        consider(p.cx, p.y, p.cz, p.isDoorway ? 3.5 : 0);
      }
    }

    if (foundX === null && mapObj.navMesh?.tacticalZones) {
      const zones = mapObj.navMesh.tacticalZones;
      for (let i = 0; i < zones.length; i++) {
        consider(zones[i].x, zones[i].y, zones[i].z);
      }
    }

    if (foundX === null && mapObj.wpMap) {
      const wps = Object.values(mapObj.wpMap);
      for (let i = 0; i < wps.length; i++) {
        consider(wps[i].x, wps[i].y ?? bot.pos.y, wps[i].z);
      }
    }

    if (foundX === null && mapObj.spawns?.[bot.team]?.length) {
      const spawns = mapObj.spawns[bot.team];
      const sp = spawns[bot.slotIndex % spawns.length];
      if (sp) {
        foundX = sp.x;
        foundY = sp.y ?? getY(sp.x, sp.z, 4.0);
        foundZ = sp.z;
      }
    }

    if (foundX !== null) {
      bot.pos.set(foundX, foundY, foundZ);
      bot.lastPos.copy(bot.pos);
    }

    bot._stuckWindowTimer = 0;
    bot._stuckAnchorX = bot.pos.x;
    bot._stuckAnchorZ = bot.pos.z;
    bot._stuckCycleCount = 0;
    bot._stuckTotalTime = 0;
    bot._stuckEscapeTimer = 0;
    bot._stuckEscapeDirX = 0;
    bot._stuckEscapeDirZ = 0;
    bot._lastColNormalX = 0;
    bot._lastColNormalZ = 0;
    bot.stuckTimer = 0;
    bot.coverSpot = null;
    bot.peekSpot = null;
    bot.coverMode = 'NONE';
    bot.aiState = 'ADVANCE';
    bot._unreachableDest = false;
    this._clearBotNavTraffic(bot);
    bot.navRepathTimer = 0;
    if (bot.sweepZoneKey) bot._blockedZoneKey = bot.sweepZoneKey;
    bot.sweepTarget = null;
    if (!bot._isPrimaryDefuser) {
      this._pickNextSweepTarget(bot, nowSec, gameMode);
    }
  }

  _updateBotAntiStuck(bot, dt, nowSec, gameMode) {
    if (!bot._wantsMoveThisTick) {
      bot._stuckWindowTimer = 0;
      bot._stuckAnchorX = bot.pos.x;
      bot._stuckAnchorZ = bot.pos.z;
      bot._stuckTotalTime = Math.max(0, (bot._stuckTotalTime || 0) - dt * 1.5);
      if (bot._stuckTotalTime === 0) bot._stuckCycleCount = 0;
      return;
    }

    bot._stuckWindowTimer = (bot._stuckWindowTimer || 0) + dt;
    if (bot._stuckWindowTimer < 0.75) return;

    const netMoved = Math.hypot(bot.pos.x - bot._stuckAnchorX, bot.pos.z - bot._stuckAnchorZ);
    bot._stuckAnchorX = bot.pos.x;
    bot._stuckAnchorZ = bot.pos.z;
    bot._stuckWindowTimer = 0;

    if (netMoved < 0.85) {
      bot._stuckCycleCount = (bot._stuckCycleCount || 0) + 1;
      bot._stuckTotalTime = (bot._stuckTotalTime || 0) + 0.75;
      bot.stuckTimer = Math.max(bot.stuckTimer || 0, 0.75);

      if (bot._stuckTotalTime >= 2.4 || bot._stuckCycleCount >= 4) {
        this._relocateStuckBot(bot, nowSec, gameMode);
      } else {
        this._performAntiStuckEscape(bot, nowSec, gameMode);
      }
    } else {
      bot._stuckCycleCount = 0;
      bot._stuckTotalTime = Math.max(0, (bot._stuckTotalTime || 0) - 0.75);
      bot._blockedZoneKey = '';
    }
  }

  _tryThrowGrenade(bot, nowSec, playerState) {
    if (!bot.grenadeType || bot.nadeCooldown > 0 || !bot.threatPos) return false;
    if (nowSec - bot.lastThreatTime > 3.6) return false;

    const d = Math.hypot(bot.threatPos.x - bot.pos.x, bot.threatPos.z - bot.pos.z);
    if (d < 9.5 || d > 27) return false;

    if (bot.grenadeType === 'he') {
      for (const other of this.bots) {
        if (!other.alive || other === bot || other.team !== bot.team) continue;
        if (Math.hypot(other.pos.x - bot.threatPos.x, other.pos.z - bot.threatPos.z) < 8.5) {
          return false;
        }
      }
      if (playerState.alive && playerState.team === bot.team) {
        if (Math.hypot(playerState.pos.x - bot.threatPos.x, playerState.pos.z - bot.threatPos.z) < 8.5) {
          return false;
        }
      }
    }

    const origin = new THREE.Vector3(bot.pos.x, bot.pos.y + 1.58, bot.pos.z);
    const aimAt = new THREE.Vector3(bot.threatPos.x, (bot.threatPos.y || 0) + 1.2 + d * 0.08, bot.threatPos.z);
    const dir = aimAt.sub(origin).normalize();
    const clearCheck = origin.clone().addScaledVector(dir, 2.2);
    if (!hasLineOfSight(origin, clearCheck, this.map.meshObstacles, [], this.map.colliders, true, this.map)) return false;

    this.combat.throwGrenade(bot.grenadeType, origin, dir, bot);
    bot.grenadeType = null;
    bot.nadeCooldown = 8.0;
    return true;
  }

  _selectBestTarget(bot, eye, playerState, dt) {
    bot._losScanCooldown = Math.max(0, (bot._losScanCooldown || 0) - dt);

    // If scan cooldown active and we have a cached alive target, do quick single validation ray
    if (bot._losScanCooldown > 0) {
      const cached = bot._cachedTargetResult;
      if (cached.target && cached.target.alive) {
        const ent = cached.target;
        const posY = ent.isPlayer ? playerState.eyeY - 0.14 : ent.pos.y + 1.44;
        _tmpCandPos.set(ent.pos.x, posY, ent.pos.z);
        const d = eye.distanceTo(_tmpCandPos);
        if (d <= 92 && hasLineOfSight(eye, _tmpCandPos, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders, true, this.map)) {
          cached.targetDist = d;
          cached.targetInfo.x = ent.pos.x;
          cached.targetInfo.y = posY;
          cached.targetInfo.z = ent.pos.z;
          cached.targetInfo.headY = ent.isPlayer ? playerState.eyeY - 0.02 : ent.pos.y + 1.65;
          cached.targetInfo.chestY = ent.isPlayer ? playerState.eyeY - 0.24 : ent.pos.y + 1.38;
          cached.targetInfo.velX = ent.isPlayer ? (playerState.velX || 0) : 0;
          cached.targetInfo.velZ = ent.isPlayer ? (playerState.velZ || 0) : 0;
          return cached;
        }
      }
      return { target: null, targetInfo: null, targetDist: 92 };
    }

    // Stagger full enemy scans across frames (0.09s - 0.14s) for Android WebView smoothness
    bot._losScanCooldown = 0.09 + (bot.slotIndex % 3) * 0.022;

    let bestTarget = null;
    let bestPos = null;
    let bestDist = 92;
    let bestScore = Infinity;

    const evaluateCandidate = (ent, posY, velX = 0, velZ = 0) => {
      _tmpCandPos.set(ent.pos.x, posY, ent.pos.z);
      const d = eye.distanceTo(_tmpCandPos);
      if (d > 92) return;
      if (!hasLineOfSight(eye, _tmpCandPos, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders, true, this.map)) return;

      const score = d + (ent.hp || 100) * 0.09;
      if (score < bestScore) {
        bestScore = score;
        bestTarget = ent;
        bestDist = d;
        bestPos = {
          x: ent.pos.x,
          y: posY,
          z: ent.pos.z,
          headY: ent.isPlayer ? playerState.eyeY - 0.02 : ent.pos.y + 1.65,
          chestY: ent.isPlayer ? playerState.eyeY - 0.24 : ent.pos.y + 1.38,
          velX,
          velZ,
        };
      }
    };

    if (playerState.alive && playerState.team !== bot.team) {
      evaluateCandidate(playerState, playerState.eyeY - 0.14, playerState.velX || 0, playerState.velZ || 0);
    }
    for (let i = 0; i < this.bots.length; i++) {
      const other = this.bots[i];
      if (!other.alive || other.team === bot.team) continue;
      evaluateCandidate(other, other.pos.y + 1.44, 0, 0);
    }

    bot._cachedTargetResult = { target: bestTarget, targetInfo: bestPos, targetDist: bestDist };
    return bot._cachedTargetResult;
  }

  _fireAtTarget(bot, eye, targetInfo, targetDist, weapon, tune, onBotFire) {
    const useHead = bot.burstCount < 2 && Math.random() < tune.headshotChance;
    const aimY = useHead ? targetInfo.headY : targetInfo.chestY;
    const leadT = Math.min(0.14, targetDist / 160);
    _tmpV2.set(
      targetInfo.x + (targetInfo.velX || 0) * leadT,
      aimY,
      targetInfo.z + (targetInfo.velZ || 0) * leadT
    );

    bot.fireCooldown = Math.max(0.11, weapon.fireRate * tune.fireMult);
    if (weapon.slot !== 3) {
      bot.ammoClip = Math.max(0, (bot.ammoClip || weapon.clipSize) - 1);
      bot.burstCount++;
      const maxBurst = weapon.automatic ? tune.burstMax : 1;
      if (bot.burstCount >= maxBurst) {
        bot.burstCount = 0;
        bot.burstCooldown = weapon.id === 'awm' ? 0.55 : (0.20 + Math.random() * 0.22);
      }
    }
    bot.recoilVis = 1.0;
    bot.triggerShoot?.();
    const dir = _tmpV2.sub(eye).normalize();
    onBotFire(bot, eye, dir, weapon, tune.aimJitter);
  }

  _stepBotTick(bot, bi, dt, nowSec, {
    c4Planted,
    isDefuseMode,
    primaryDefuserId,
    gameMode,
    playerState,
    onBotFire,
    onBotPlantC4,
    onBotDefuseC4,
  }) {
    bot._isPrimaryDefuser = !!(isDefuseMode && c4Planted && bot.team === 'CT' && bot.id === primaryDefuserId);
    if (isDefuseMode && c4Planted && !bot._c4Alerted) {
      bot._c4Alerted = true;
      bot.aiState = 'ADVANCE';
      bot.coverSpot = null;
      bot.peekSpot = null;
      bot.sweepTarget = null;
      bot.navGoalKey = '';
      bot.navRepathTimer = 0;
      bot.defuseProgress = 0;
    } else if (!c4Planted) {
      bot._c4Alerted = false;
      bot.defuseProgress = 0;
    }

    const tune = DIFFICULTY_TUNING[bot.difficulty] || DIFFICULTY_TUNING.normal;
    const weapon = WEAPONS[bot.weaponId] || WEAPONS.akr;
    bot.fireCooldown = Math.max(0, bot.fireCooldown - dt);
    bot.burstCooldown = Math.max(0, bot.burstCooldown - dt);
    bot.recoilVis = Math.max(0, bot.recoilVis - dt * 5.5);
    bot.coverScanCooldown = Math.max(0, bot.coverScanCooldown - dt);
    bot.coverEvalCooldown = Math.max(0, bot.coverEvalCooldown - dt);
    bot.navRepathTimer = Math.max(0, (bot.navRepathTimer || 0) - dt);
    bot.nadeCooldown = Math.max(0, bot.nadeCooldown - dt);
    bot.unstuckFlipCooldown = Math.max(0, (bot.unstuckFlipCooldown || 0) - dt);
    bot._stuckEscapeTimer = Math.max(0, (bot._stuckEscapeTimer || 0) - dt);
    bot._whiskerCooldown = Math.max(0, (bot._whiskerCooldown || 0) - dt);
    bot.sweepTimer = Math.max(0, (bot.sweepTimer || 0) - dt);
    bot.scanPhase += dt * 1.8;

    if (bot.reloadTimer > 0) {
      bot.reloadTimer -= dt;
      if (bot.reloadTimer <= 0) {
        bot.ammoClip = weapon.clipSize || 30;
      }
    }

    const yawDiff = normalizeAngleDiff((bot.targetYaw ?? bot.group.rotation.y) - bot.group.rotation.y);
    bot.group.rotation.y += yawDiff * Math.min(1, dt * 13);

    // Pose update throttle for far-away bots (> 28m) to boost Android FPS
    const distPlayerSq = playerState?.pos
      ? (bot.pos.x - playerState.pos.x) ** 2 + (bot.pos.z - playerState.pos.z) ** 2
      : 0;
    const shouldPoseThisFrame = distPlayerSq < 784 || ((this._frameCounter + bi) & 1) === 0;

    _tmpEye.set(bot.pos.x, bot.pos.y + 1.56, bot.pos.z);
    const { target, targetInfo, targetDist } = this._selectBestTarget(bot, _tmpEye, playerState, dt);

    if (target && targetInfo) {
      bot.lastSpottedTime = nowSec;
      bot.lastThreatTime = nowSec;
      if (!bot.threatPos) bot.threatPos = new THREE.Vector3();
      bot.threatPos.set(targetInfo.x, targetInfo.chestY, targetInfo.z);

      const intel = this.teamIntel[bot.team];
      if (intel) {
        if (!intel.threatPos) intel.threatPos = new THREE.Vector3();
        intel.threatPos.copy(bot.threatPos);
        intel.threatTime = nowSec;
      }
    } else if (bot.sweepTarget && Math.hypot(bot.sweepTarget.x - bot.pos.x, bot.sweepTarget.z - bot.pos.z) < 4.0) {
      // Mark swept zone as clear for 14s so squad routes onward to other parts of the map
      const intel = this.teamIntel[bot.team];
      if (intel && bot.sweepZoneKey) {
        intel.clearedZones.set(bot.sweepZoneKey, nowSec + 14.0);
      }
      bot.sweepTarget = null;
    }

    // Urgent C4 Defusal commitment
    if (bot._isPrimaryDefuser && c4Planted) {
      const distToBomb = Math.hypot(bot.pos.x - c4Planted.pos.x, bot.pos.z - c4Planted.pos.z);
      const urgentTime = c4Planted.timer < 12.5;
      if (distToBomb < 2.85 && (!target || urgentTime || targetDist > 7.5)) {
        bot.targetYaw = Math.atan2(-(c4Planted.pos.x - bot.pos.x), -(c4Planted.pos.z - bot.pos.z));
        bot.defuseProgress += dt;
        if (shouldPoseThisFrame) this._applyBotPose(bot, 0, true, false, 0, dt, c4Planted.pos);
        if (bot.defuseProgress >= 6.5) {
          onBotDefuseC4(bot);
        }
        return;
      }
      if (distToBomb >= 2.85) {
        bot.defuseProgress = Math.max(0, bot.defuseProgress - dt * 0.5);
      }
    }

    // Auto-reload & sprint for cover if clip empty
    if (weapon.slot !== 3 && bot.ammoClip <= 0 && bot.reloadTimer <= 0) {
      bot.reloadTimer = Math.max(1.35, weapon.reloadTime || 2.1);
      if (!bot._isPrimaryDefuser) {
        const sp = this._findBestCoverSpot(bot, bot.threatPos);
        if (sp) {
          bot.coverSpot = sp;
          bot.peekSpot = null;
          bot.aiState = 'TAKE_COVER';
          bot.coverHoldTimer = bot.reloadTimer + 0.15;
        }
      }
    }

    // STATE 1: MOVING TO COVER ('TAKE_COVER')
    if (bot.aiState === 'TAKE_COVER' && bot.coverSpot) {
      const cdx = bot.coverSpot.x - bot.pos.x;
      const cdz = bot.coverSpot.z - bot.pos.z;
      const cdist = Math.hypot(cdx, cdz);
      if (cdist > 0.75 && bot.stuckTimer < 1.15) {
        const speed = weapon.moveSpeed * 0.94 * tune.speedMult;
        this._moveAlongNavMesh(bot, bot.coverSpot, speed, dt, playerState, null, bot.threatPos);
        bot.walkPhase += dt * 11;
        if (shouldPoseThisFrame) this._applyBotPose(bot, bot.walkPhase, false, false, bot.recoilVis, dt, targetInfo || bot.threatPos);
        if (target && targetDist < 12 && bot.fireCooldown <= 0 && bot.reloadTimer <= 0 && bot.reactionTimer >= tune.reaction) {
          this._fireAtTarget(bot, _tmpEye, targetInfo, targetDist, weapon, tune, onBotFire);
        }
        return;
      } else if (bot.stuckTimer >= 1.15 || bot._unreachableDest) {
        bot.lastCoverObs = bot.coverSpot;
        bot.coverSpot = null;
        bot.aiState = 'ADVANCE';
        bot.stuckTimer = 0;
        bot._unreachableDest = false;
      } else {
        bot.aiState = 'HOLD_COVER';
        bot.coverHoldTimer = Math.max(bot.coverHoldTimer, 0.42 + Math.random() * 0.42);
        bot.lastCoverObs = bot.coverSpot;
        if (shouldPoseThisFrame) this._applyBotPose(bot, 0, true, false, bot.recoilVis, dt, bot.threatPos);
        return;
      }
    }

    // STATE 2: HOLDING COVER ('HOLD_COVER')
    if (bot.aiState === 'HOLD_COVER') {
      if (bot.threatPos) {
        bot.targetYaw = Math.atan2(-(bot.threatPos.x - bot.pos.x), -(bot.threatPos.z - bot.pos.z));
      }
      bot.coverHoldTimer -= dt;
      if (shouldPoseThisFrame) this._applyBotPose(bot, 0, true, true, bot.recoilVis, dt, bot.threatPos);

      if (target && targetDist < 9.5 && bot.reloadTimer <= 0) {
        bot.aiState = 'ADVANCE';
        bot.coverSpot = null;
      } else if (bot.reloadTimer <= 0 && bot.coverHoldTimer <= 0) {
        if (!target && bot.threatPos && this._tryThrowGrenade(bot, nowSec, playerState)) {
          bot.coverHoldTimer = 0.55;
          return;
        }

        if (bot.threatPos && (nowSec - bot.lastThreatTime < 6.5) && bot.coverSpot) {
          const peek = (bot.peekSpot && bot.coverMode === 'CORNER_PEEK')
            ? bot.peekSpot
            : this._computePeekPosition(bot, bot.coverSpot, bot.threatPos);
          if (peek) {
            bot.peekSpot = peek;
            bot.aiState = 'PEEK_FIRE';
            bot.peekTimer = 0.85 + (bot.difficulty === 'hard' ? 0.35 : 0.15);
            bot.burstCount = 0;
            bot.burstCooldown = 0;
            bot.reactionTimer = tune.reaction * 0.45;
            return;
          }
        }
        bot.coverSpot = null;
        bot.coverMode = 'NONE';
        bot.aiState = 'ADVANCE';
      }
      return;
    }

    // STATE 3: PEEKING FROM COVER ('PEEK_FIRE')
    if (bot.aiState === 'PEEK_FIRE' && bot.peekSpot) {
      bot.peekTimer -= dt;
      const pdx = bot.peekSpot.x - bot.pos.x;
      const pdz = bot.peekSpot.z - bot.pos.z;
      const pdist = Math.hypot(pdx, pdz);

      if (!bot.peekSpot.isStandPeek && pdist > 0.45 && bot.stuckTimer < 0.75) {
        const speed = weapon.moveSpeed * 0.88 * tune.speedMult;
        this._moveToward(bot, bot.peekSpot.x, bot.peekSpot.z, speed, dt, bot.threatPos, false, true);
        bot.walkPhase += dt * 9;
      } else {
        bot.walkPhase = 0;
        if (bot.threatPos) {
          bot.targetYaw = Math.atan2(-(bot.threatPos.x - bot.pos.x), -(bot.threatPos.z - bot.pos.z));
        }
      }
      if (shouldPoseThisFrame) this._applyBotPose(bot, bot.walkPhase, false, true, bot.recoilVis, dt, targetInfo || bot.threatPos);

      if (target && targetInfo) {
        bot.reactionTimer += dt;
        const shotgunOutOfRange = weapon.id === 'sm1014' && targetDist > 14.5;
        if (!shotgunOutOfRange && bot.reactionTimer >= tune.reaction && bot.fireCooldown <= 0 && bot.burstCooldown <= 0 && bot.reloadTimer <= 0) {
          this._fireAtTarget(bot, _tmpEye, targetInfo, targetDist, weapon, tune, onBotFire);
        }
      }

      if (bot.peekTimer <= 0 || bot.hp < 42 || bot.reloadTimer > 0 || (bot.burstCooldown > 0 && bot.coverSpot)) {
        if (bot.coverSpot) {
          bot.aiState = bot.peekSpot.isStandPeek ? 'HOLD_COVER' : 'TAKE_COVER';
          bot.coverHoldTimer = 0.45 + Math.random() * 0.40;
          bot.strafeDir *= -1;
        } else {
          bot.aiState = 'ADVANCE';
          bot.coverMode = 'NONE';
        }
        bot.peekSpot = null;
      }
      return;
    }

    // STATE 4: ENEMY SPOTTED -> COVER OR COUNTER-STRAFE ENGAGEMENT
    if (target && targetInfo) {
      bot.targetYaw = Math.atan2(-(targetInfo.x - bot.pos.x), -(targetInfo.z - bot.pos.z));

      if (this.evaluateCoverState(bot, target, targetInfo, targetDist, weapon, tune)) {
        return;
      }

      bot.strafeTimer -= dt;
      if (bot.strafeTimer <= 0) {
        bot.strafeTimer = 0.55 + Math.random() * 0.85;
        bot.strafeDir *= -1;
      }

      const isShotgun = weapon.id === 'sm1014';
      const isSniper = weapon.id === 'awm';
      const isKnife = weapon.slot === 3;

      if (isKnife || (isShotgun && targetDist > 8.5)) {
        const chaseSpeed = weapon.moveSpeed * 0.96 * tune.speedMult;
        if (targetDist > 4.5 || bot.stuckTimer > 0.25) {
          this._moveAlongNavMesh(bot, targetInfo, chaseSpeed, dt, playerState, targetInfo, null);
        } else {
          this._moveToward(bot, targetInfo.x, targetInfo.z, chaseSpeed, dt, targetInfo, false, true);
        }
        bot.walkPhase += dt * 11;
        if (isKnife && targetDist <= (weapon.range || 2.65) && bot.fireCooldown <= 0) {
          bot.fireCooldown = weapon.fireRate * tune.fireMult;
          bot.recoilVis = 1.0;
          _tmpV1.set(targetInfo.x - _tmpEye.x, targetInfo.chestY - _tmpEye.y, targetInfo.z - _tmpEye.z).normalize();
          onBotFire(bot, _tmpEye, _tmpV1, weapon, 0.02);
        }
      } else {
        const firingNow = bot.burstCooldown <= 0 && bot.reactionTimer >= tune.reaction;
        const strafeSpeed = isSniper && firingNow ? 0.15 : (firingNow ? 1.15 : (targetDist > 14 ? 2.8 : 1.9));
        const rx = Math.cos(bot.group.rotation.y);
        const rz = -Math.sin(bot.group.rotation.y);
        const goalX = bot.pos.x + rx * bot.strafeDir * strafeSpeed * 0.4;
        const goalZ = bot.pos.z + rz * bot.strafeDir * strafeSpeed * 0.4;
        this._moveToward(bot, goalX, goalZ, strafeSpeed * tune.speedMult, dt, targetInfo, false, strafeSpeed > 1.35);
        bot.walkPhase += dt * (strafeSpeed * 3.0);
      }

      const crouching = (bot.hp < 44 && targetDist > 8) || (isSniper && bot.burstCooldown <= 0);
      if (shouldPoseThisFrame) this._applyBotPose(bot, bot.walkPhase, crouching, true, bot.recoilVis, dt, targetInfo);

      bot.reactionTimer += dt;
      const shotgunOutOfRange = isShotgun && targetDist > 14.5;
      if (!isKnife && !shotgunOutOfRange && bot.reactionTimer >= tune.reaction && bot.fireCooldown <= 0 && bot.burstCooldown <= 0 && bot.reloadTimer <= 0) {
        this._fireAtTarget(bot, _tmpEye, targetInfo, targetDist, weapon, tune, onBotFire);
      }
      return;
    }

    bot.wasPlayerDetected = false;
    bot.reactionTimer = Math.max(0, bot.reactionTimer - dt * 2.5);

    if (bot.threatPos && (nowSec - bot.lastThreatTime < 3.6)) {
      if (this._tryThrowGrenade(bot, nowSec, playerState)) {
        return;
      }
    }

    // STATE 5: OBJECTIVE + WHOLE-MAP ROUTE-BY-ROUTE ENEMY HUNTING
    let dest = null;
    if (isDefuseMode) {
      if (bot.team === 'CT' && c4Planted) {
        const distToBomb = Math.hypot(bot.pos.x - c4Planted.pos.x, bot.pos.z - c4Planted.pos.z);
        if (bot._isPrimaryDefuser) {
          dest = { x: c4Planted.pos.x, z: c4Planted.pos.z };
          if (distToBomb < 2.85) {
            bot.targetYaw = Math.atan2(-(c4Planted.pos.x - bot.pos.x), -(c4Planted.pos.z - bot.pos.z));
            bot.defuseProgress += dt;
            if (shouldPoseThisFrame) this._applyBotPose(bot, 0, true, false, 0, dt, c4Planted.pos);
            if (bot.defuseProgress >= 6.5) {
              onBotDefuseC4(bot);
            }
            return;
          }
        } else {
          const escortAng = ((bot.slotIndex * 1.45) + 0.6) % (Math.PI * 2);
          const gx = clampToMap(c4Planted.pos.x + Math.cos(escortAng) * 6.5, this.map.halfExtent);
          const gz = clampToMap(c4Planted.pos.z + Math.sin(escortAng) * 6.5, this.map.halfExtent);
          const guardPos = this._isPointNavigable(gx, c4Planted.pos.y, gz, 0.36, 1.4)
            ? { x: gx, z: gz }
            : { x: c4Planted.pos.x, z: c4Planted.pos.z };
          if (distToBomb > 9.5) {
            dest = guardPos;
          } else {
            const escortCover = this._findBestCoverSpot(bot, null, c4Planted.pos);
            dest = (escortCover && Math.hypot(escortCover.x - c4Planted.pos.x, escortCover.z - c4Planted.pos.z) < 11.5)
              ? escortCover
              : guardPos;
          }
        }
      } else if (bot.team === 'T' && c4Planted) {
        const distToBomb = Math.hypot(bot.pos.x - c4Planted.pos.x, bot.pos.z - c4Planted.pos.z);
        let defusingCt = null;
        if (playerState.alive && playerState.team === 'CT' && Math.hypot(playerState.pos.x - c4Planted.pos.x, playerState.pos.z - c4Planted.pos.z) < 9.0) {
          defusingCt = playerState.pos;
        } else {
          for (const ct of this.bots) {
            if (!ct.alive || ct.team !== 'CT') continue;
            if (Math.hypot(ct.pos.x - c4Planted.pos.x, ct.pos.z - c4Planted.pos.z) < 9.0) {
              defusingCt = ct.pos;
              break;
            }
          }
        }
        if (defusingCt) {
          dest = { x: c4Planted.pos.x, z: c4Planted.pos.z };
        } else if (distToBomb > 11.5) {
          const ang = (bot.slotIndex * 1.35) % (Math.PI * 2);
          const gx = clampToMap(c4Planted.pos.x + Math.cos(ang) * 6.8, this.map.halfExtent);
          const gz = clampToMap(c4Planted.pos.z + Math.sin(ang) * 6.8, this.map.halfExtent);
          dest = this._isPointNavigable(gx, c4Planted.pos.y, gz, 0.36, 1.4)
            ? { x: gx, z: gz }
            : { x: c4Planted.pos.x, z: c4Planted.pos.z };
        } else {
          const defCover = this._findBestCoverSpot(bot, { x: 0, z: -36 }, c4Planted.pos);
          if (defCover && Math.hypot(defCover.x - c4Planted.pos.x, defCover.z - c4Planted.pos.z) < 11.0) {
            bot.coverSpot = defCover;
            bot.aiState = 'TAKE_COVER';
            bot.coverHoldTimer = 1.6;
            if (!bot.threatPos) bot.threatPos = new THREE.Vector3();
            bot.threatPos.set(c4Planted.pos.x, c4Planted.pos.y + 1.2, c4Planted.pos.z);
            bot.lastThreatTime = nowSec;
            return;
          } else {
            bot.targetYaw = Math.atan2(-(c4Planted.pos.x - bot.pos.x), -(c4Planted.pos.z - bot.pos.z)) + Math.sin(bot.scanPhase) * 0.45;
            if (shouldPoseThisFrame) this._applyBotPose(bot, 0, false, true, bot.recoilVis, dt, c4Planted.pos);
            return;
          }
        }
      } else if (bot.team === 'T' && bot.hasC4 && !c4Planted) {
        const site = this.map.sites[bot.assignedSite];
        const distToSite = Math.hypot(bot.pos.x - site.x, bot.pos.z - site.z);
        if (distToSite < site.radius * 0.82) {
          bot.plantProgress += dt;
          if (shouldPoseThisFrame) this._applyBotPose(bot, 0, true, false, 0, dt);
          if (bot.plantProgress >= 3.2) {
            bot.hasC4 = false;
            onBotPlantC4(bot, site, bot.pos);
          }
          return;
        }
        dest = { x: site.x, z: site.z };
      }
    }

    if (!dest) {
      // First traverse initial tactical route waypoints, then switch into dynamic whole-map route-by-route hunting
      if (bot.route && bot.routeIdx < bot.route.length) {
        const wpId = bot.route[bot.routeIdx];
        const wp = this.map.wpMap[wpId];
        if (wp) {
          const toWpX = wp.x - bot.pos.x;
          const toWpZ = wp.z - bot.pos.z;
          const toWpLen = Math.hypot(toWpX, toWpZ) || 1;
          const perpX = -toWpZ / toWpLen;
          const perpZ = toWpX / toWpLen;
          const latScale = Math.min(1.0, toWpLen / 12.0);
          const jx = clampToMap(wp.x + perpX * bot.laneJitter * latScale, this.map.halfExtent);
          const jz = clampToMap(wp.z + perpZ * bot.laneJitter * latScale, this.map.halfExtent);
          const refY = wp.y ?? bot.pos.y;
          if (!this.map.isGlbMap || this._isPointNavigable(jx, refY, jz, 0.36, 1.45)) {
            dest = { x: jx, z: jz };
          } else {
            const hx = clampToMap(wp.x + perpX * bot.laneJitter * latScale * 0.35, this.map.halfExtent);
            const hz = clampToMap(wp.z + perpZ * bot.laneJitter * latScale * 0.35, this.map.halfExtent);
            dest = this._isPointNavigable(hx, refY, hz, 0.36, 1.45)
              ? { x: hx, z: hz }
              : { x: wp.x, z: wp.z };
          }

          if (Math.hypot(bot.pos.x - wp.x, bot.pos.z - wp.z) < 4.0 || bot.stuckTimer > 1.25 || bot._unreachableDest) {
            bot.stuckTimer = 0;
            bot._unreachableDest = false;
            bot.routeIdx++;
            bot.sweepTarget = null;
          }
        } else {
          bot.routeIdx++;
        }
      }

      // Initial route finished (or fresh team intel available) -> sweep routes across the whole map!
      if (!dest) {
        if (!bot.sweepTarget || bot.sweepTimer <= 0 || bot.stuckTimer > 1.20 || bot._unreachableDest) {
          if (bot._unreachableDest && bot.sweepZoneKey) {
            bot._blockedZoneKey = bot.sweepZoneKey;
          }
          bot.stuckTimer = 0;
          bot._unreachableDest = false;
          this._pickNextSweepTarget(bot, nowSec, gameMode);
        }
        dest = bot.sweepTarget;
      }
    }

    if (dest && !bot._isPrimaryDefuser && bot.coverScanCooldown <= 0 && (nowSec - bot.lastThreatTime < 9.0 || Math.abs(bot.pos.z) < 34)) {
      bot.coverScanCooldown = 3.2 + Math.random() * 1.8;
      if (Math.random() < tune.coverChance * 0.42) {
        const hop = this._findBestCoverSpot(bot, bot.threatPos, dest);
        if (hop) {
          const hopDist = Math.hypot(hop.x - bot.pos.x, hop.z - bot.pos.z);
          const destDistNow = Math.hypot(dest.x - bot.pos.x, dest.z - bot.pos.z);
          const destDistHop = Math.hypot(dest.x - hop.x, dest.z - hop.z);
          if (hopDist >= 3.5 && hopDist <= 14.0 && destDistHop < destDistNow + 2.0) {
            bot.coverSpot = hop;
            bot.aiState = 'TAKE_COVER';
            bot.coverHoldTimer = 0.45 + Math.random() * 0.45;
            return;
          }
        }
      }
    }

    if (dest) {
      const dist = Math.hypot(dest.x - bot.pos.x, dest.z - bot.pos.z);
      if (dist > 0.75) {
        const speedMultUrgency = bot._isPrimaryDefuser ? 0.98 : 0.88;
        const speed = weapon.moveSpeed * speedMultUrgency * tune.speedMult;
        const lookTarget = (bot.threatPos && nowSec - bot.lastThreatTime < 4.0) ? bot.threatPos : null;
        const avoidThreat = (bot.threatPos && nowSec - bot.lastThreatTime < 7.0 && bot.role === 'flank' && !bot._isPrimaryDefuser) ? bot.threatPos : null;
        this._moveAlongNavMesh(bot, dest, speed, dt, playerState, lookTarget, avoidThreat);
        if (!lookTarget) {
          bot.targetYaw += Math.sin(bot.scanPhase) * 0.16;
        }
        bot.walkPhase += dt * 10;
        if (shouldPoseThisFrame) this._applyBotPose(bot, bot.walkPhase, false, !!lookTarget, bot.recoilVis, dt, lookTarget);
      } else if (bot.sweepTarget) {
        const intel = this.teamIntel[bot.team];
        if (intel && bot.sweepZoneKey) {
          intel.clearedZones.set(bot.sweepZoneKey, nowSec + 14.0);
        }
        bot.sweepTarget = null;
        if (shouldPoseThisFrame) this._applyBotPose(bot, 0, false, false, bot.recoilVis, dt);
      } else if (shouldPoseThisFrame) {
        this._applyBotPose(bot, 0, false, false, bot.recoilVis, dt);
      }
    } else if (shouldPoseThisFrame) {
      this._applyBotPose(bot, 0, false, false, bot.recoilVis, dt);
    }
  }

  update(dt, { roundPhase, gameMode, playerState, onBotFire, onBotPlantC4, onBotDefuseC4 }) {
    if (roundPhase === 'BUY' || roundPhase === 'ROUND_END' || roundPhase === 'MATCH_END') {
      if (roundPhase === 'BUY' || roundPhase === 'ROUND_END') {
        for (let bi = 0; bi < this.bots.length; bi++) {
          const bot = this.bots[bi];
          if (!bot.alive) continue;
          bot.hitPulse = Math.max(0, (bot.hitPulse || 0) - dt * 4.5);
          this._applyBotPose(bot, 0, false, false, 0, dt);
          bot._prevFrameX = bot.pos.x;
          bot._prevFrameZ = bot.pos.z;
          bot.prevPosY = bot.pos.y;
        }
      }
      return;
    }

    this._frameCounter++;
    this._coverScanBudget = 2; // Max 2 full cover obstacle scans per frame for steady Android framerate
    const c4Planted = this.combat.c4;
    const isDefuseMode = gameMode === 'defuse' || gameMode === 'wingman';
    const isRespawnMode = gameMode === 'tdm' || gameMode === 'armsrace' || gameMode === 'sniper' || gameMode === 'pistols' || gameMode === 'training';
    const nowSec = performance.now() * 0.001;
    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;

    let primaryDefuserId = null;
    if (isDefuseMode && c4Planted) {
      let bestCtDist = Infinity;
      for (let i = 0; i < this.bots.length; i++) {
        const b = this.bots[i];
        if (!b.alive || b.team !== 'CT') continue;
        const d = Math.hypot(b.pos.x - c4Planted.pos.x, b.pos.z - c4Planted.pos.z);
        if (d < bestCtDist) {
          bestCtDist = d;
          primaryDefuserId = b.id;
        }
      }
    }

    for (let bi = 0; bi < this.bots.length; bi++) {
      const bot = this.bots[bi];
      if (!bot.alive) {
        let hasDeathAnim = false;
        try {
          hasDeathAnim = !!bot.poseDeath?.(dt);
        } catch (err) {
          console.warn('Bot poseDeath warning:', err);
        }
        if (!hasDeathAnim && bot.deathTilt > 0 && bot.deathTilt < Math.PI / 2) {
          bot.deathTilt = Math.min(Math.PI / 2, bot.deathTilt + dt * 5.2);
          bot.group.rotation.x = -bot.deathTilt;
          bot.pos.y = getY(bot.pos.x, bot.pos.z, bot.pos.y) + (bot.deathTilt / (Math.PI / 2)) * 0.16;
        }
        if (isRespawnMode) {
          bot.respawnTimer -= dt;
          if (bot.respawnTimer <= 0) {
            this._respawnBot(bot, gameMode);
          }
        }
        continue;
      }

      bot.hitPulse = Math.max(0, (bot.hitPulse || 0) - dt * 4.5);

      if (bot.flashTimer > 0) {
        bot.flashTimer -= dt;
        bot._wantsMoveThisTick = false;
        this._applyBotPose(bot, 0, false, false, 0, dt);
        this._updateBotAntiStuck(bot, dt, nowSec, gameMode);
        bot._prevFrameX = bot.pos.x;
        bot._prevFrameZ = bot.pos.z;
        bot.prevPosY = bot.pos.y;
        continue;
      }

      bot._wantsMoveThisTick = false;
      this._stepBotTick(bot, bi, dt, nowSec, {
        c4Planted,
        isDefuseMode,
        primaryDefuserId,
        gameMode,
        playerState,
        onBotFire,
        onBotPlantC4,
        onBotDefuseC4,
      });
      if ((this.map?.mapKey === 'nuke_yard' || this.map?.mapKey === 'inferno_town' || this.map?.mapKey === 'zone9_lab') && this.map.isGlbMap && this.map.mapBounds) {
        const mb = this.map.mapBounds;
        const oobY = Number.isFinite(mb.oobMinY) ? mb.oobMinY : mb.minY - 2.0;
        if (
          !Number.isFinite(bot.pos.x) || !Number.isFinite(bot.pos.y) || !Number.isFinite(bot.pos.z) ||
          bot.pos.x < mb.minX - 0.35 || bot.pos.x > mb.maxX + 0.35 ||
          bot.pos.z < mb.minZ - 0.35 || bot.pos.z > mb.maxZ + 0.35 ||
          bot.pos.y < oobY
        ) {
          const teamSpawns = this.map.spawns?.[bot.team];
          const sp = teamSpawns?.length ? teamSpawns[(bot.slotIndex || 0) % teamSpawns.length] : null;
          if (sp) {
            const safeY = sp.y ?? getY(sp.x, sp.z, (Number.isFinite(sp.y) ? sp.y + 0.25 : 4.0));
            bot.pos.set(sp.x, safeY, sp.z);
            bot.lastPos.copy(bot.pos);
            bot.stuckTimer = 0;
            bot._stuckWindowTimer = 0;
            bot._stuckAnchorX = sp.x;
            bot._stuckAnchorZ = sp.z;
          }
        }
      }
      this._updateBotAntiStuck(bot, dt, nowSec, gameMode);
      bot._prevFrameX = bot.pos.x;
      bot._prevFrameZ = bot.pos.z;
      bot.prevPosY = bot.pos.y;
    }

    // Reuse separation array instead of allocating 15 objects per frame
    const pool = this._aliveSepPool;
    let aliveCount = 0;
    const sepRad = this.map?.isGlbMap ? 0.30 : 0.42;
    for (let i = 0; i < this.bots.length; i++) {
      const b = this.bots[i];
      if (b.alive) {
        if (!pool[aliveCount]) {
          pool[aliveCount] = { pos: b.pos, radius: sepRad, height: 1.65 };
        } else {
          pool[aliveCount].pos = b.pos;
          pool[aliveCount].radius = sepRad;
        }
        aliveCount++;
      }
    }
    pool.length = aliveCount;
    if (aliveCount > 1) {
      resolveDynamicSeparation(pool, this.map.colliders, this.map.halfExtent, this.map);
    }
  }
}
