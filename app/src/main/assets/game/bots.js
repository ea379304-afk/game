import * as THREE from 'three';
import { WEAPONS, ARMS_RACE_LADDER } from './weapons.js';
import { buildSkinCharacter } from './characters.js';
import { AGENT_SKINS, GLOVE_SKINS, SKINS_CATALOG_40 } from './skinsData.js';
import { disposeObject3D } from './skinMaterial.js';
import { hasLineOfSight, resolveHorizontalCollision, resolveDynamicSeparation } from './combat.js';

const BOT_NAMES_T = ['Kobra', 'Viper', 'Nomad', 'Mirage', 'Phoenix', 'Raze', 'Bandit', 'Scorpion', 'Jackal', 'Corsair'];
const BOT_NAMES_CT = ['Atlas', 'Falcon', 'Aegis', 'Spectre', 'Valkyrie', 'Sentinel', 'Orion', 'Bastion', 'Titan', 'Vanguard'];

const DIFFICULTY_TUNING = {
  easy: {
    reaction: 0.38,
    aimJitter: 0.056,
    fireMult: 1.24,
    speedMult: 0.95,
    coverChance: 0.68,
    headshotChance: 0.12,
    burstMax: 4,
    nadeChance: 0.14,
    flankChance: 0.28,
  },
  normal: {
    reaction: 0.18,
    aimJitter: 0.024,
    fireMult: 0.92,
    speedMult: 1.06,
    coverChance: 0.88,
    headshotChance: 0.26,
    burstMax: 5,
    nadeChance: 0.32,
    flankChance: 0.48,
  },
  hard: {
    reaction: 0.08,
    aimJitter: 0.011,
    fireMult: 0.76,
    speedMult: 1.13,
    coverChance: 0.97,
    headshotChance: 0.44,
    burstMax: 6,
    nadeChance: 0.50,
    flankChance: 0.68,
  },
};

const TACTICAL_ROLES = ['entry', 'flank', 'mid_lurk', 'anchor', 'roamer'];

const _tmpV1 = new THREE.Vector3();
const _tmpV2 = new THREE.Vector3();
const _coverRaycaster = new THREE.Raycaster();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();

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
  }

  setMap(map) {
    this.map = map;
  }

  clearBots() {
    this.map?.navMesh?.resetTraffic?.();
    for (const b of this.bots) {
      this.scene.remove(b.group);
      disposeObject3D(b.group);
    }
    this.bots = [];
  }

  spawnTeams({ playerTeam, teamSize, difficulty, roundNumber, carryOverBots, gameMode, ctAgentSkin, trAgentSkin }) {
    this.clearBots();
    const effectiveSize = gameMode === 'wingman' ? 2 : Math.max(2, Math.min(10, teamSize || 5));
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

    const createRoster = (team, count, names) => {
      const spawns = this.map.spawns[team];
      const primaryPool = team === 'CT' ? (ctPool.length ? ctPool : fullCtFallback) : (trPool.length ? trPool : fullTrFallback);
      for (let i = 0; i < count; i++) {
        const sp = spawns[(i + (team === playerTeam ? 1 : 0)) % spawns.length];
        const prev = carryOverBots.find((c) => c.id === `${team}_${i}`);
        const ladderIdx = prev ? (prev.ladderIdx || 0) : 0;
        const weaponId = this._pickBotWeapon(team, roundNumber, gameMode, ladderIdx);
        // Varied random skins across bots (including teammates!) rather than copying player loadout
        const skinId = 1 + ((Math.floor(Math.random() * SKINS_CATALOG_40.length) + i * 5 + botSeedOffset) % SKINS_CATALOG_40.length);
        const agent = primaryPool[i % primaryPool.length];
        const gloveSkin = glovePool[(i + (team === 'CT' ? 1 : 3)) % glovePool.length];

        const bot = this._createBotEntity({
          id: `${team}_${i}`,
          name: `${names[(i + (team === 'CT' ? 1 : 2)) % names.length]} [BOT]`,
          team,
          slotIndex: i,
          spawnX: sp.x,
          spawnZ: sp.z,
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

  _createBotEntity({ id, name, team, slotIndex = 0, spawnX, spawnZ, weaponId, weaponSkinId, agentSkin, gloveSkin, difficulty, kills, deaths, money, ladderIdx, hasC4, gameMode }) {
    const op = buildSkinCharacter(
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

    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
    const gy = getY(spawnX, spawnZ, 0);
    op.group.position.set(spawnX, gy, spawnZ);
    this.scene.add(op.group);

    const role = TACTICAL_ROLES[(slotIndex + (team === 'CT' ? 2 : 0)) % TACTICAL_ROLES.length];
    const assignedSite = gameMode === 'wingman' ? 'A' : (slotIndex % 2 === 0 ? 'A' : 'B');
    const route = this._buildRoute(team, assignedSite, slotIndex, gameMode, role);
    const wMeta = WEAPONS[weaponId] || WEAPONS.akr;
    const tune = DIFFICULTY_TUNING[difficulty] || DIFFICULTY_TUNING.normal;

    // Stagger lateral spread so 10v10 squads naturally fan out across lanes (-5.5m to +5.5m)
    const spreadBand = ((slotIndex % 5) - 2) * 2.5 + (Math.random() - 0.5) * 1.4;

    const hitMeshes = [op.headMesh, op.bodyMesh];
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
      equipWeapon: op.equipWeapon,
      poseCombat: op.poseCombat,
      poseSkydiving: op.poseSkydiving,
      route,
      routeIdx: 0,
      assignedSite,
      laneJitter: spreadBand,
      aiState: 'ADVANCE', // 'ADVANCE' | 'TAKE_COVER' | 'HOLD_COVER' | 'PEEK_FIRE'
      coverMode: 'NONE', // 'NONE' | 'CROUCH_COVER' | 'CORNER_PEEK'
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
      stuckTimer: 0,
      targetYaw: team === 'T' ? 0 : Math.PI,
      navPath: [],
      navIdx: 0,
      navPolyIds: [],
      navGoalKey: '',
      navRepathTimer: (slotIndex % 6) * 0.14,
      lateralBias: ((slotIndex % 5) - 2) * 0.45,
    };

    op.bodyMesh.userData = { bot, zone: 'body' };
    op.headMesh.userData = { bot, zone: 'head' };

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

    // Small Red (CT) or Yellow (T) tactical chevron arrow floating clearly above the bot's head.
    // depthTest: true ensures it is strictly occluded by walls and map geometry.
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
   * Penalizes cover spots or patrol positions too close to alive teammates so squads spread wide.
   */
  _crowdingPenalty(x, z, bot) {
    let penalty = 0;
    for (let i = 0; i < this.bots.length; i++) {
      const other = this.bots[i];
      if (!other.alive || other === bot || other.team !== bot.team) continue;
      const dSq = (other.pos.x - x) ** 2 + (other.pos.z - z) ** 2;
      if (dSq < 18) penalty += 30;
      else if (dSq < 36) penalty += 10;

      if (other.coverSpot) {
        const cSq = (other.coverSpot.x - x) ** 2 + (other.coverSpot.z - z) ** 2;
        if (cSq < 16) penalty += 36;
      }
    }
    return penalty;
  }

  _findBestCoverSpot(bot, threatPos, forwardGoal = null) {
    const spots = this.map.coverSpots;
    if (!spots || spots.length === 0) return null;

    // Collect top 14 closest spots first to keep raycasting super fast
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
    const checkCount = Math.min(14, candidates.length);

    let best = null;
    let bestScore = Infinity;
    const threatEye = threatPos
      ? new THREE.Vector3(threatPos.x, (threatPos.y || 0) + 1.42, threatPos.z)
      : null;

    for (let i = 0; i < checkCount; i++) {
      const { sp, distBot } = candidates[i];
      let score = distBot + this._crowdingPenalty(sp.x, sp.z, bot);

      if (threatEye) {
        const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
        const spY = sp.y ?? getY(sp.x, sp.z, 2.0);
        const spEye = new THREE.Vector3(sp.x, spY + 1.12, sp.z);
        const exposed = hasLineOfSight(spEye, threatEye, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders);
        // Huge preference for spots that genuinely shield from the threat
        if (exposed) score += 28;
        const distThreat = Math.hypot(sp.x - threatEye.x, sp.z - threatEye.z);
        if (distThreat < 5.0) score += 16; // Avoid hugging an enemy while seeking cover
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
   * Raycasts around the bot at waist (0.72m) and head (1.48m) height to classify nearby obstacles:
   * - Low obstacles (waist hit, head clear) -> CROUCH_COVER (crouch behind obstacle, pop up to shoot)
   * - Tall obstacles/walls (both hit) -> CORNER_PEEK (find wall edge and peek around corner)
   */
  detectCoverObstacleViaRaycasting(bot, threatPos) {
    if (!threatPos || !this.map?.meshObstacles?.length) return null;

    const toThreatX = threatPos.x - bot.pos.x;
    const toThreatZ = threatPos.z - bot.pos.z;
    const threatDist = Math.hypot(toThreatX, toThreatZ);
    if (threatDist < 1.2) return null;

    const baseAng = Math.atan2(toThreatZ, toThreatX);
    // Prioritize lateral & slightly angled cover directions first so bots sidestep into cover naturally
    const scanOffsets = [
      Math.PI * 0.5, -Math.PI * 0.5,
      Math.PI * 0.3, -Math.PI * 0.3,
      Math.PI * 0.72, -Math.PI * 0.72,
      0, Math.PI,
    ];

    const threatEye = new THREE.Vector3(threatPos.x, (threatPos.y || 0) + 1.44, threatPos.z);
    const maxScanDist = 9.0;
    let bestCandidate = null;
    let bestScore = Infinity;

    for (let i = 0; i < scanOffsets.length; i++) {
      const ang = baseAng + scanOffsets[i];
      const dx = Math.cos(ang);
      const dz = Math.sin(ang);

      _rayOrigin.set(bot.pos.x, bot.pos.y + 0.72, bot.pos.z);
      _rayDir.set(dx, 0, dz);
      _coverRaycaster.set(_rayOrigin, _rayDir);
      _coverRaycaster.far = maxScanDist;

      const waistHits = _coverRaycaster.intersectObjects(this.map.meshObstacles, false);
      if (!waistHits.length) continue;
      const hit = waistHits[0];
      if (hit.distance < 0.75 || hit.distance > maxScanDist) continue;
      if (hit.face) {
        _tmpV1.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
        if (Math.abs(_tmpV1.y) > 0.55) continue;
      }

      // Test head-height ray along the same direction to distinguish low cover vs full-height wall
      _rayOrigin.set(bot.pos.x, bot.pos.y + 1.48, bot.pos.z);
      _coverRaycaster.set(_rayOrigin, _rayDir);
      _coverRaycaster.far = hit.distance + 0.9;
      const headHits = _coverRaycaster.intersectObjects(this.map.meshObstacles, false);
      const isLowCover = headHits.length === 0 || headHits[0].distance > hit.distance + 0.7;

      // Position just on the bot's side of the hit obstacle (0.95m back from hit point)
      const standDist = Math.max(0.15, hit.distance - 0.95);
      const cx = clampToMap(bot.pos.x + dx * standDist, this.map.halfExtent);
      const cz = clampToMap(bot.pos.z + dz * standDist, this.map.halfExtent);
      const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
      const cy = getY(cx, cz, bot.pos.y);

      // Verify candidate spot is walkable (not jammed inside collider)
      const testSpot = new THREE.Vector3(cx, cy, cz);
      resolveHorizontalCollision(testSpot, 0.44, this.map.colliders, cy, 1.65);
      if (Math.hypot(testSpot.x - cx, testSpot.z - cz) > 0.45) continue;

      if (bot.lastCoverObs && Math.hypot(testSpot.x - bot.lastCoverObs.x, testSpot.z - bot.lastCoverObs.z) < 1.3 && hit.distance < 3.5) {
        continue;
      }

      if (isLowCover) {
        // Low cover is valid if crouching (0.92m) blocks LOS to threat while standing (1.56m) can shoot over
        const crouchEye = new THREE.Vector3(testSpot.x, cy + 0.92, testSpot.z);
        const crouchExposed = hasLineOfSight(crouchEye, threatEye, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders);
        if (crouchExposed) continue;

        const score = hit.distance + this._crowdingPenalty(testSpot.x, testSpot.z, bot);
        if (score < bestScore) {
          bestScore = score;
          bestCandidate = {
            mode: 'CROUCH_COVER',
            coverSpot: { x: testSpot.x, z: testSpot.z, y: cy, obsX: hit.point.x, obsZ: hit.point.z },
            peekSpot: null,
          };
        }
      } else {
        // Tall wall: check if crouched/standing at testSpot breaks LOS from threat, then probe for corner edge
        const shieldEye = new THREE.Vector3(testSpot.x, cy + 1.32, testSpot.z);
        const wallExposed = hasLineOfSight(shieldEye, threatEye, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders);
        if (wallExposed) continue;

        const tangentX = -dz;
        const tangentZ = dx;
        let foundCorner = null;
        let foundCoverNearCorner = { x: testSpot.x, z: testSpot.z };

        const sideOrder = bot.strafeDir >= 0 ? [1, -1] : [-1, 1];
        for (const s of sideOrder) {
          for (const latDist of [1.5, 2.5, 3.6]) {
            const px = clampToMap(testSpot.x + tangentX * s * latDist, this.map.halfExtent);
            const pz = clampToMap(testSpot.z + tangentZ * s * latDist, this.map.halfExtent);
            const py = getY(px, pz, cy);
            const pTest = new THREE.Vector3(px, py, pz);
            resolveHorizontalCollision(pTest, 0.44, this.map.colliders, py, 1.65);
            if (Math.hypot(pTest.x - px, pTest.z - pz) > 0.38) continue;

            const peekEye = new THREE.Vector3(pTest.x, py + 1.54, pTest.z);
            if (hasLineOfSight(peekEye, threatEye, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders)) {
              foundCorner = { x: pTest.x, z: pTest.z };
              // Tuck the cover anchor 1.25m back inside the corner so the bot ducks cleanly behind the edge
              const tuckX = clampToMap(pTest.x - tangentX * s * 1.35, this.map.halfExtent);
              const tuckZ = clampToMap(pTest.z - tangentZ * s * 1.35, this.map.halfExtent);
              const tuckTest = new THREE.Vector3(tuckX, py, tuckZ);
              resolveHorizontalCollision(tuckTest, 0.44, this.map.colliders, py, 1.65);
              if (!hasLineOfSight(new THREE.Vector3(tuckTest.x, py + 1.32, tuckTest.z), threatEye, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders)) {
                foundCoverNearCorner = { x: tuckTest.x, z: tuckTest.z };
              }
              break;
            }
          }
          if (foundCorner) break;
        }

        const score = hit.distance + (foundCorner ? -2.0 : 8.0) + this._crowdingPenalty(foundCoverNearCorner.x, foundCoverNearCorner.z, bot);
        if (score < bestScore) {
          bestScore = score;
          bestCandidate = {
            mode: 'CORNER_PEEK',
            coverSpot: { x: foundCoverNearCorner.x, z: foundCoverNearCorner.z, y: cy, obsX: hit.point.x, obsZ: hit.point.z },
            peekSpot: foundCorner,
          };
        }
      }
    }

    return bestCandidate;
  }

  /**
   * Explicit Cover State function triggered whenever the player (or active enemy threat) is detected.
   * Uses raycasting to pick between crouching behind low cover or peeking around a wall corner.
   */
  evaluateCoverState(bot, target, targetInfo, targetDist, weapon, tune) {
    if (!target || !targetInfo) {
      bot.wasPlayerDetected = false;
      return false;
    }

    const isPlayerThreat = !!target.isPlayer;
    const justDetectedPlayer = isPlayerThreat && !bot.wasPlayerDetected;
    if (isPlayerThreat) bot.wasPlayerDetected = true;

    // Designated C4 defusers rush directly instead of hiding in long cover cycles
    if (bot._isPrimaryDefuser) {
      return false;
    }

    // Shotgun rushers & knife bots close distance aggressively instead of camping cover unless wounded
    if ((weapon.slot === 3 || (weapon.id === 'sm1014' && targetDist < 10.5)) && bot.hp >= 50) {
      return false;
    }

    // Immediate evaluation when the player is newly spotted, otherwise throttled
    if (!justDetectedPlayer && bot.coverEvalCooldown > 0) {
      return false;
    }

    // Already inside an active cover/peek cycle
    if (bot.aiState === 'TAKE_COVER' || bot.aiState === 'HOLD_COVER' || bot.aiState === 'PEEK_FIRE') {
      return false;
    }

    bot.coverEvalCooldown = isPlayerThreat ? 1.35 : 2.1;
    const triggerChance = isPlayerThreat
      ? Math.min(0.98, tune.coverChance + 0.14)
      : tune.coverChance * 0.65;

    if (targetDist < 4.2 && bot.hp > 55) return false;
    if (Math.random() > triggerChance) return false;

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

    // Fallback to map cover nodes if no raycast surface was within 9m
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

  /**
   * Computes a lateral or pop-up peek position from cover so a bot can shoot bursts and duck back.
   */
  _computePeekPosition(bot, coverSpot, threatPos) {
    if (!coverSpot || !threatPos) return null;
    const threatEye = new THREE.Vector3(threatPos.x, (threatPos.y || 0) + 1.42, threatPos.z);

    // For low cover, check if simply standing up at coverSpot gives clean LOS over the obstacle
    if (bot.coverMode === 'CROUCH_COVER') {
      const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
      const cy = coverSpot.y ?? getY(coverSpot.x, coverSpot.z, 2.0);
      const standEye = new THREE.Vector3(coverSpot.x, cy + 1.56, coverSpot.z);
      if (hasLineOfSight(standEye, threatEye, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders)) {
        return { x: coverSpot.x, z: coverSpot.z, isStandPeek: true };
      }
    }

    const tx = threatPos.x - coverSpot.x;
    const tz = threatPos.z - coverSpot.z;
    const tLen = Math.hypot(tx, tz);
    if (tLen < 0.5) return null;

    // Perpendicular tangent to the threat direction
    const rx = -tz / tLen;
    const rz = tx / tLen;
    const obsX = coverSpot.obsX ?? coverSpot.x;
    const obsZ = coverSpot.obsZ ?? coverSpot.z;

    // Try stepping sideways left or right (~1.75m) to clear the obstacle edge
    const sideOrder = bot.strafeDir >= 0 ? [1, -1] : [-1, 1];

    for (const sign of sideOrder) {
      for (const distOut of [1.75, 2.45]) {
        const outFromObsX = coverSpot.x - obsX;
        const outFromObsZ = coverSpot.z - obsZ;
        const obsLen = Math.hypot(outFromObsX, outFromObsZ) || 1;
        const px = clampToMap(coverSpot.x + rx * sign * distOut + (outFromObsX / obsLen) * 0.35, this.map.halfExtent);
        const pz = clampToMap(coverSpot.z + rz * sign * distOut + (outFromObsZ / obsLen) * 0.35, this.map.halfExtent);

        const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
        const py = getY(px, pz, 2.0);
        const testPos = new THREE.Vector3(px, py, pz);
        resolveHorizontalCollision(testPos, 0.44, this.map.colliders, py, 1.65);
        if (Math.hypot(testPos.x - px, testPos.z - pz) > 0.35) continue;

        const peekEye = new THREE.Vector3(testPos.x, py + 1.54, testPos.z);
        if (hasLineOfSight(peekEye, threatEye, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders)) {
          return { x: testPos.x, z: testPos.z, isStandPeek: false };
        }
      }
    }
    return null;
  }

  /**
   * Notifies enemy bots within hearing radius of unsuppressed/suppressed gunfire.
   */
  alertGunshot(origin, shooterTeam, radius = 34) {
    if (!origin) return;
    const nowSec = performance.now() * 0.001;
    for (let i = 0; i < this.bots.length; i++) {
      const b = this.bots[i];
      if (!b.alive || b.team === shooterTeam) continue;
      const d = Math.hypot(b.pos.x - origin.x, b.pos.z - origin.z);
      if (d > radius) continue;

      if (nowSec - b.lastSpottedTime > 1.2) {
        b.threatPos = origin.clone ? origin.clone() : new THREE.Vector3(origin.x, origin.y || 0, origin.z);
        b.lastThreatTime = nowSec;
        const tune = DIFFICULTY_TUNING[b.difficulty] || DIFFICULTY_TUNING.normal;
        // Normal/Hard bots hearing nearby fire snap into cover or move to flank
        if (!b.coverSpot && d < 24 && Math.random() < tune.coverChance * 0.65) {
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
    if (attackerPos) {
      bot.threatPos = attackerPos.clone ? attackerPos.clone() : new THREE.Vector3(attackerPos.x, attackerPos.y, attackerPos.z);
      bot.lastThreatTime = nowSec;
      // Snap turn toward flanker immediately
      bot.targetYaw = Math.atan2(-(bot.threatPos.x - bot.pos.x), -(bot.threatPos.z - bot.pos.z));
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

    // Immediate tactical cover retreat when hit or low HP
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
    bot.equipWeapon(bot.weaponId, bot.weaponSkinId || 1, false, 0);
  }

  _respawnBot(bot, gameMode) {
    const spawns = this.map.spawns[bot.team];
    const sp = spawns[Math.floor(Math.random() * spawns.length)];
    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
    const gy = getY(sp.x, sp.z, 0);
    bot.group.rotation.x = 0;
    bot.deathTilt = 0;
    bot.pos.set(sp.x, gy, sp.z);
    bot.hp = 100;
    bot.armor = 100;
    bot.alive = true;
    bot.weaponId = this._pickBotWeapon(bot.team, 2, gameMode, bot.ladderIdx || 0);
    const wMeta = WEAPONS[bot.weaponId] || WEAPONS.akr;
    bot.ammoClip = wMeta.clipSize || 30;
    bot.reloadTimer = 0;
    bot.equipWeapon(bot.weaponId, bot.weaponSkinId || 1, false, 0);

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

  /**
   * Computes predictive local crowd avoidance against nearby teammates, enemies, and the player
   * so 10v10 squads pass smoothly without clumping or deadlocking in doorways.
   */
  _computeCrowdAvoidance(bot, desiredDirX, desiredDirZ, playerState) {
    let steerX = 0;
    let steerZ = 0;
    const avoidRadius = 2.85;

    for (let i = 0; i < this.bots.length; i++) {
      const other = this.bots[i];
      if (!other.alive || other === bot) continue;
      if (Math.abs(other.pos.y - bot.pos.y) > 1.4) continue;

      const ox = bot.pos.x - other.pos.x;
      const oz = bot.pos.z - other.pos.z;
      const dSq = ox * ox + oz * oz;
      if (dSq >= avoidRadius * avoidRadius || dSq < 0.0001) continue;

      const d = Math.sqrt(dSq);
      const strength = (avoidRadius - d) / avoidRadius;
      const nx = ox / d;
      const nz = oz / d;

      // Repel away from crowded neighbor
      steerX += nx * strength * 0.95;
      steerZ += nz * strength * 0.95;

      // Deterministic shoulder-pass tangent when approaching head-on so bots never mirror-block
      const forwardAlign = -(nx * desiredDirX + nz * desiredDirZ);
      if (forwardAlign > 0.25) {
        const passSign = (bot.id < other.id ? 1 : -1) * (bot.team === other.team ? 1 : 0.65);
        steerX += (-desiredDirZ * passSign) * strength * 0.85;
        steerZ += (desiredDirX * passSign) * strength * 0.85;
      }
    }

    if (playerState?.alive && Math.abs(playerState.pos.y - bot.pos.y) < 1.4) {
      const px = bot.pos.x - playerState.pos.x;
      const pz = bot.pos.z - playerState.pos.z;
      const pSq = px * px + pz * pz;
      const pRad = 2.25;
      if (pSq < pRad * pRad && pSq > 0.0001) {
        const pd = Math.sqrt(pSq);
        const s = (pRad - pd) / pRad;
        steerX += (px / pd) * s * 0.85;
        steerZ += (pz / pd) * s * 0.85;
      }
    }

    return { x: steerX, z: steerZ };
  }

  /**
   * Routes a bot toward `dest` using the map's 2.5D NavMesh (A* + Funnel string-pulling + traffic weights)
   * combined with predictive crowd avoidance and multi-whisker collision fallback.
   */
  _moveAlongNavMesh(bot, dest, speed, dt, playerState = null, facePos = null, avoidPos = null) {
    const dxTotal = dest.x - bot.pos.x;
    const dzTotal = dest.z - bot.pos.z;
    const distTotal = Math.hypot(dxTotal, dzTotal);
    if (distTotal < 0.25) return false;

    const navMesh = this.map?.navMesh;
    let moveTargetX = dest.x;
    let moveTargetZ = dest.z;

    if (navMesh && distTotal > 2.4) {
      const goalKey = `${Math.round(dest.x * 0.5)}_${Math.round(dest.z * 0.5)}_${avoidPos ? 1 : 0}`;
      if (bot.navGoalKey !== goalKey || bot.navRepathTimer <= 0 || bot.navIdx >= bot.navPath.length || bot.stuckTimer > 0.75) {
        if (bot.navPolyIds?.length) {
          navMesh.addTraffic(bot.navPolyIds, -1);
        }
        const res = navMesh.findPath(bot.pos, dest, {
          lateralBias: bot.lateralBias || 0,
          trafficWeight: 2.8,
          avoidPos,
          avoidRadius: 11.5,
          avoidPenalty: 16.0,
        });
        bot.navPath = res.waypoints;
        bot.navPolyIds = res.polyIds;
        navMesh.addTraffic(bot.navPolyIds, 1);
        bot.navIdx = 0;
        bot.navGoalKey = goalKey;
        bot.navRepathTimer = 0.85 + Math.random() * 0.55;
      }

      while (bot.navIdx < bot.navPath.length - 1) {
        const wp = bot.navPath[bot.navIdx];
        if (Math.hypot(wp.x - bot.pos.x, wp.z - bot.pos.z) < 1.35) {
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

    const mdx = moveTargetX - bot.pos.x;
    const mdz = moveTargetZ - bot.pos.z;
    const mDist = Math.hypot(mdx, mdz);
    if (mDist < 0.12) return false;

    let dirX = mdx / mDist;
    let dirZ = mdz / mDist;

    const steer = this._computeCrowdAvoidance(bot, dirX, dirZ, playerState);
    if (steer.x !== 0 || steer.z !== 0) {
      const blendX = dirX + steer.x * 0.72;
      const blendZ = dirZ + steer.z * 0.72;
      const bLen = Math.hypot(blendX, blendZ);
      if (bLen > 0.05) {
        dirX = blendX / bLen;
        dirZ = blendZ / bLen;
      }
    }

    const lookAhead = Math.min(mDist, Math.max(1.2, speed * dt * 3));
    return this._moveToward(
      bot,
      bot.pos.x + dirX * lookAhead,
      bot.pos.z + dirZ * lookAhead,
      speed,
      dt,
      facePos
    );
  }

  /**
   * Moves bot toward (targetX, targetZ) using multi-angle whisker probing so 10v10 squads steer smoothly around obstacles.
   */
  _moveToward(bot, targetX, targetZ, speed, dt, facePos = null) {
    const dx = targetX - bot.pos.x;
    const dz = targetZ - bot.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.15) return false;

    const dirX = dx / dist;
    const dirZ = dz / dist;
    const step = Math.min(dist, speed * dt);
    const prevX = bot.pos.x;
    const prevZ = bot.pos.z;
    const prevY = bot.pos.y;

    const side = bot.strafeDir || 1;
    const angles = [0, side * 0.55, -side * 0.55, side * 1.15, -side * 1.15, side * 1.7, -side * 1.7];
    let bestX = prevX;
    let bestZ = prevZ;
    let bestProgress = -1;
    let chosenDirX = dirX;
    let chosenDirZ = dirZ;

    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
    for (let i = 0; i < angles.length; i++) {
      const ang = angles[i];
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const ax = dirX * cosA - dirZ * sinA;
      const az = dirX * sinA + dirZ * cosA;

      _tmpV1.set(prevX + ax * step, prevY, prevZ + az * step);
      const probeY = getY(_tmpV1.x, _tmpV1.z, prevY);
      const stepFeetY = (probeY > prevY && probeY - prevY <= 0.65) ? probeY : prevY;
      resolveHorizontalCollision(_tmpV1, 0.42, this.map.colliders, stepFeetY, 1.65);

      const moved = Math.hypot(_tmpV1.x - prevX, _tmpV1.z - prevZ);
      const progress = (_tmpV1.x - prevX) * dirX + (_tmpV1.z - prevZ) * dirZ;
      if (moved >= step * 0.72 && (i === 0 || progress > bestProgress)) {
        bestX = _tmpV1.x;
        bestZ = _tmpV1.z;
        bestProgress = progress;
        chosenDirX = ax;
        chosenDirZ = az;
        if (i === 0) break;
      } else if (progress > bestProgress && moved > step * 0.30) {
        bestX = _tmpV1.x;
        bestZ = _tmpV1.z;
        bestProgress = progress;
        chosenDirX = ax;
        chosenDirZ = az;
      }
    }

    const totalMoved = Math.hypot(bestX - prevX, bestZ - prevZ);
    bot.pos.x = clampToMap(bestX, this.map.halfExtent);
    bot.pos.z = clampToMap(bestZ, this.map.halfExtent);
    bot.pos.y = getY(bot.pos.x, bot.pos.z, prevY);

    if (totalMoved < step * 0.32) {
      bot.stuckTimer += dt;
    } else {
      bot.stuckTimer = Math.max(0, bot.stuckTimer - dt * 1.5);
    }

    if (facePos) {
      bot.targetYaw = Math.atan2(-(facePos.x - bot.pos.x), -(facePos.z - bot.pos.z));
    } else {
      bot.targetYaw = Math.atan2(-chosenDirX, -chosenDirZ);
    }
    return true;
  }

  _tryThrowGrenade(bot, nowSec, playerState) {
    if (!bot.grenadeType || bot.nadeCooldown > 0 || !bot.threatPos) return false;
    if (nowSec - bot.lastThreatTime > 3.6) return false;

    const d = Math.hypot(bot.threatPos.x - bot.pos.x, bot.threatPos.z - bot.pos.z);
    if (d < 9.5 || d > 27) return false;

    // Do not throw HE into friendly teammates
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
    // Ensure throw lane isn't immediately blocked by a wall right in front of the bot
    const clearCheck = origin.clone().addScaledVector(dir, 2.2);
    if (!hasLineOfSight(origin, clearCheck, this.map.meshObstacles, [], this.map.colliders)) return false;

    this.combat.throwGrenade(bot.grenadeType, origin, dir, bot);
    bot.grenadeType = null;
    bot.nadeCooldown = 8.0;
    return true;
  }

  _selectBestTarget(bot, eye, playerState) {
    let bestTarget = null;
    let bestPos = null;
    let bestDist = 92;
    let bestScore = Infinity;

    const evaluateCandidate = (ent, posY, velX = 0, velZ = 0) => {
      const cPos = new THREE.Vector3(ent.pos.x, posY, ent.pos.z);
      const d = eye.distanceTo(cPos);
      if (d > 92) return;
      if (!hasLineOfSight(eye, cPos, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders)) return;

      // Prioritize closer and lower-HP targets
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
    return { target: bestTarget, targetInfo: bestPos, targetDist: bestDist };
  }

  _fireAtTarget(bot, eye, targetInfo, targetDist, weapon, tune, onBotFire) {
    const useHead = bot.burstCount < 2 && Math.random() < tune.headshotChance;
    const aimY = useHead ? targetInfo.headY : targetInfo.chestY;
    // Slight velocity lead against moving targets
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
    const dir = _tmpV2.sub(eye).normalize();
    onBotFire(bot, eye, dir, weapon, tune.aimJitter);
  }

  update(dt, { roundPhase, gameMode, playerState, onBotFire, onBotPlantC4, onBotDefuseC4 }) {
    if (roundPhase === 'BUY' || roundPhase === 'ROUND_END' || roundPhase === 'MATCH_END') return;

    const c4Planted = this.combat.c4;
    const isDefuseMode = gameMode === 'defuse' || gameMode === 'wingman';
    const isRespawnMode = gameMode === 'tdm' || gameMode === 'armsrace' || gameMode === 'sniper' || gameMode === 'pistols' || gameMode === 'training';
    const nowSec = performance.now() * 0.001;

    // Identify primary CT defuser (closest alive CT bot) & detect bomb-plant alert transitions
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
        if (bot.deathTilt > 0 && bot.deathTilt < Math.PI / 2) {
          bot.deathTilt = Math.min(Math.PI / 2, bot.deathTilt + dt * 5.2);
          bot.group.rotation.x = -bot.deathTilt;
          const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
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

      if (bot.flashTimer > 0) {
        bot.flashTimer -= dt;
        continue;
      }

      // When C4 is planted in Defuse, wake BOTH teams immediately out of stale opposite-site routes or cover holds!
      bot._isPrimaryDefuser = !!(isDefuseMode && c4Planted && bot.team === 'CT' && bot.id === primaryDefuserId);
      if (isDefuseMode && c4Planted && !bot._c4Alerted) {
        bot._c4Alerted = true;
        bot.aiState = 'ADVANCE';
        bot.coverSpot = null;
        bot.peekSpot = null;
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
      bot.scanPhase += dt * 1.8;

      if (bot.reloadTimer > 0) {
        bot.reloadTimer -= dt;
        if (bot.reloadTimer <= 0) {
          bot.ammoClip = weapon.clipSize || 30;
        }
      }

      // Smoothly turn body yaw toward targetYaw
      const yawDiff = normalizeAngleDiff((bot.targetYaw ?? bot.group.rotation.y) - bot.group.rotation.y);
      bot.group.rotation.y += yawDiff * Math.min(1, dt * 13);

      const eye = new THREE.Vector3(bot.pos.x, bot.pos.y + 1.56, bot.pos.z);
      const { target, targetInfo, targetDist } = this._selectBestTarget(bot, eye, playerState);

      if (target && targetInfo) {
        bot.lastSpottedTime = nowSec;
        bot.lastThreatTime = nowSec;
        bot.threatPos = new THREE.Vector3(targetInfo.x, targetInfo.chestY, targetInfo.z);
      }

      // Urgent C4 Defusal commitment for primary CT defuser at bomb site
      if (bot._isPrimaryDefuser && c4Planted) {
        const distToBomb = Math.hypot(bot.pos.x - c4Planted.pos.x, bot.pos.z - c4Planted.pos.z);
        const urgentTime = c4Planted.timer < 12.5;
        if (distToBomb < 2.85 && (!target || urgentTime || targetDist > 7.5)) {
          bot.targetYaw = Math.atan2(-(c4Planted.pos.x - bot.pos.x), -(c4Planted.pos.z - bot.pos.z));
          bot.defuseProgress += dt;
          bot.poseCombat?.({ walkPhase: 0, crouching: true, aiming: false, recoil: 0 });
          if (bot.defuseProgress >= 6.5) {
            onBotDefuseC4(bot);
          }
          continue;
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

      // ---------------------------------------------------------------------
      // STATE 1: MOVING TO COVER ('TAKE_COVER')
      // ---------------------------------------------------------------------
      if (bot.aiState === 'TAKE_COVER' && bot.coverSpot) {
        const cdx = bot.coverSpot.x - bot.pos.x;
        const cdz = bot.coverSpot.z - bot.pos.z;
        const cdist = Math.hypot(cdx, cdz);
        if (cdist > 0.75 && bot.stuckTimer < 1.3) {
          const speed = weapon.moveSpeed * 0.94 * tune.speedMult;
          this._moveAlongNavMesh(bot, bot.coverSpot, speed, dt, playerState, null, bot.threatPos);
          bot.walkPhase += dt * 11;
          bot.poseCombat?.({ walkPhase: bot.walkPhase, crouching: false, aiming: false, recoil: bot.recoilVis });
          // Opportunistic return fire if threat is right in front while retreating
          if (target && targetDist < 12 && bot.fireCooldown <= 0 && bot.reloadTimer <= 0 && bot.reactionTimer >= tune.reaction) {
            this._fireAtTarget(bot, eye, targetInfo, targetDist, weapon, tune, onBotFire);
          }
          continue;
        } else if (bot.stuckTimer >= 1.3) {
          bot.lastCoverObs = bot.coverSpot;
          bot.coverSpot = null;
          bot.aiState = 'ADVANCE';
          bot.stuckTimer = 0;
        } else {
          bot.aiState = 'HOLD_COVER';
          bot.coverHoldTimer = Math.max(bot.coverHoldTimer, 0.42 + Math.random() * 0.42);
          bot.lastCoverObs = bot.coverSpot;
          continue;
        }
      }

      // ---------------------------------------------------------------------
      // STATE 2: HOLDING COVER ('HOLD_COVER') — Crouch, Reload, Throw Grenade, or Prepare Peek
      // ---------------------------------------------------------------------
      if (bot.aiState === 'HOLD_COVER') {
        if (bot.threatPos) {
          bot.targetYaw = Math.atan2(-(bot.threatPos.x - bot.pos.x), -(bot.threatPos.z - bot.pos.z));
        }
        bot.coverHoldTimer -= dt;
        bot.poseCombat?.({ walkPhase: 0, crouching: true, aiming: true, recoil: 0 });

        // If enemy approaches directly into our cover angle, defend immediately
        if (target && targetDist < 9.5 && bot.reloadTimer <= 0) {
          bot.aiState = 'ADVANCE';
          bot.coverSpot = null;
        } else if (bot.reloadTimer <= 0 && bot.coverHoldTimer <= 0) {
          // Throw HE/Flash if enemy was recently spotted behind cover
          if (!target && bot.threatPos && this._tryThrowGrenade(bot, nowSec, playerState)) {
            bot.coverHoldTimer = 0.55;
            continue;
          }

          // Peek out from cover (stand-up peek over low cover, or sidestep corner peek around tall wall)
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
              continue;
            }
          }
          bot.coverSpot = null;
          bot.coverMode = 'NONE';
          bot.aiState = 'ADVANCE';
        }
        continue;
      }

      // ---------------------------------------------------------------------
      // STATE 3: PEEKING FROM COVER ('PEEK_FIRE') — Pop up or corner-peek, fire burst, duck back!
      // ---------------------------------------------------------------------
      if (bot.aiState === 'PEEK_FIRE' && bot.peekSpot) {
        bot.peekTimer -= dt;
        const pdx = bot.peekSpot.x - bot.pos.x;
        const pdz = bot.peekSpot.z - bot.pos.z;
        const pdist = Math.hypot(pdx, pdz);

        if (!bot.peekSpot.isStandPeek && pdist > 0.45 && bot.stuckTimer < 0.8) {
          const speed = weapon.moveSpeed * 0.88 * tune.speedMult;
          this._moveToward(bot, bot.peekSpot.x, bot.peekSpot.z, speed, dt, bot.threatPos);
          bot.walkPhase += dt * 9;
        } else {
          bot.walkPhase = 0;
          if (bot.threatPos) {
            bot.targetYaw = Math.atan2(-(bot.threatPos.x - bot.pos.x), -(bot.threatPos.z - bot.pos.z));
          }
        }
        bot.poseCombat?.({ walkPhase: bot.walkPhase, crouching: false, aiming: true, recoil: bot.recoilVis });

        if (target && targetInfo) {
          bot.reactionTimer += dt;
          const shotgunOutOfRange = weapon.id === 'sm1014' && targetDist > 14.5;
          if (!shotgunOutOfRange && bot.reactionTimer >= tune.reaction && bot.fireCooldown <= 0 && bot.burstCooldown <= 0 && bot.reloadTimer <= 0) {
            this._fireAtTarget(bot, eye, targetInfo, targetDist, weapon, tune, onBotFire);
          }
        }

        // Duck back behind low cover or slip behind the corner after burst / low HP / timer end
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
        continue;
      }

      // ---------------------------------------------------------------------
      // STATE 4: PLAYER/ENEMY DETECTED -> EVALUATE RAYCAST COVER STATE OR COUNTER-STRAFE
      // ---------------------------------------------------------------------
      if (target && targetInfo) {
        bot.targetYaw = Math.atan2(-(targetInfo.x - bot.pos.x), -(targetInfo.z - bot.pos.z));

        // Raycast nearby obstacles to crouch behind low cover or peek a wall corner whenever player/enemy is detected
        if (this.evaluateCoverState(bot, target, targetInfo, targetDist, weapon, tune)) {
          continue;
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
          // Close the gap aggressively
          this._moveToward(bot, targetInfo.x, targetInfo.z, weapon.moveSpeed * 0.96 * tune.speedMult, dt, targetInfo);
          bot.walkPhase += dt * 11;
          if (isKnife && targetDist <= (weapon.range || 2.65) && bot.fireCooldown <= 0) {
            bot.fireCooldown = weapon.fireRate * tune.fireMult;
            bot.recoilVis = 1.0;
            const dir = new THREE.Vector3(targetInfo.x - eye.x, targetInfo.chestY - eye.y, targetInfo.z - eye.z).normalize();
            onBotFire(bot, eye, dir, weapon, 0.02);
          }
        } else {
          // Counter-strafe: pause briefly during sniper shot / accurate rifle burst, strafe between bursts
          const firingNow = bot.burstCooldown <= 0 && bot.reactionTimer >= tune.reaction;
          const strafeSpeed = isSniper && firingNow ? 0.15 : (firingNow ? 1.15 : (targetDist > 14 ? 2.8 : 1.9));
          const rx = Math.cos(bot.group.rotation.y);
          const rz = -Math.sin(bot.group.rotation.y);
          const goalX = bot.pos.x + rx * bot.strafeDir * strafeSpeed * 0.4;
          const goalZ = bot.pos.z + rz * bot.strafeDir * strafeSpeed * 0.4;
          this._moveToward(bot, goalX, goalZ, strafeSpeed * tune.speedMult, dt, targetInfo);
          bot.walkPhase += dt * (strafeSpeed * 3.0);
        }

        const crouching = (bot.hp < 44 && targetDist > 8) || (isSniper && bot.burstCooldown <= 0);
        bot.poseCombat?.({ walkPhase: bot.walkPhase, crouching, aiming: true, recoil: bot.recoilVis });

        bot.reactionTimer += dt;
        const shotgunOutOfRange = isShotgun && targetDist > 14.5;
        if (!isKnife && !shotgunOutOfRange && bot.reactionTimer >= tune.reaction && bot.fireCooldown <= 0 && bot.burstCooldown <= 0 && bot.reloadTimer <= 0) {
          this._fireAtTarget(bot, eye, targetInfo, targetDist, weapon, tune, onBotFire);
        }
        continue;
      }

      bot.wasPlayerDetected = false;
      bot.reactionTimer = Math.max(0, bot.reactionTimer - dt * 2.5);

      // Recently lost sight of threat: consider grenade throw or flank cover push!
      if (bot.threatPos && (nowSec - bot.lastThreatTime < 3.6)) {
        if (this._tryThrowGrenade(bot, nowSec, playerState)) {
          continue;
        }
      }

      // ---------------------------------------------------------------------
      // STATE 5: OBJECTIVE, SMART C4 PLANT/DEFUSE/GUARD & COVER HOPPING
      // ---------------------------------------------------------------------
      let dest = null;
      if (isDefuseMode) {
        if (bot.team === 'CT' && c4Planted) {
          const distToBomb = Math.hypot(bot.pos.x - c4Planted.pos.x, bot.pos.z - c4Planted.pos.z);
          if (bot._isPrimaryDefuser) {
            dest = { x: c4Planted.pos.x, z: c4Planted.pos.z };
            if (distToBomb < 2.85) {
              bot.targetYaw = Math.atan2(-(c4Planted.pos.x - bot.pos.x), -(c4Planted.pos.z - bot.pos.z));
              bot.defuseProgress += dt;
              bot.poseCombat?.({ walkPhase: 0, crouching: true, aiming: false, recoil: 0 });
              if (bot.defuseProgress >= 6.5) {
                onBotDefuseC4(bot);
              }
              continue;
            }
          } else {
            // Escort CT bots sweep around the bombsite to cover the defuser and clear defenders
            const escortAng = ((bot.slotIndex * 1.45) + 0.6) % (Math.PI * 2);
            const guardPos = {
              x: clampToMap(c4Planted.pos.x + Math.cos(escortAng) * 6.5, this.map.halfExtent),
              z: clampToMap(c4Planted.pos.z + Math.sin(escortAng) * 6.5, this.map.halfExtent),
            };
            if (distToBomb > 9.5) {
              dest = guardPos;
            } else {
              const escortCover = this._findBestCoverSpot(bot, null, c4Planted.pos);
              if (escortCover && Math.hypot(escortCover.x - c4Planted.pos.x, escortCover.z - c4Planted.pos.z) < 11.5) {
                dest = escortCover;
              } else {
                dest = guardPos;
              }
            }
          }
        } else if (bot.team === 'T' && c4Planted) {
          // TR team immediately defends planted C4 from cover positions around the bomb!
          const distToBomb = Math.hypot(bot.pos.x - c4Planted.pos.x, bot.pos.z - c4Planted.pos.z);
          // Check if any enemy CT is close to C4 trying to defuse -> intercept directly!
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
            dest = {
              x: clampToMap(c4Planted.pos.x + Math.cos(ang) * 6.8, this.map.halfExtent),
              z: clampToMap(c4Planted.pos.z + Math.sin(ang) * 6.8, this.map.halfExtent),
            };
          } else {
            const defCover = this._findBestCoverSpot(bot, { x: 0, z: -36 }, c4Planted.pos);
            if (defCover && Math.hypot(defCover.x - c4Planted.pos.x, defCover.z - c4Planted.pos.z) < 11.0) {
              bot.coverSpot = defCover;
              bot.aiState = 'TAKE_COVER';
              bot.coverHoldTimer = 1.6;
              bot.threatPos = new THREE.Vector3(c4Planted.pos.x, c4Planted.pos.y + 1.2, c4Planted.pos.z);
              bot.lastThreatTime = nowSec;
              continue;
            } else {
              // Hold angle watching bomb from ~5.5m away
              bot.targetYaw = Math.atan2(-(c4Planted.pos.x - bot.pos.x), -(c4Planted.pos.z - bot.pos.z)) + Math.sin(bot.scanPhase) * 0.45;
              bot.poseCombat?.({ walkPhase: 0, crouching: false, aiming: true, recoil: 0 });
              continue;
            }
          }
        } else if (bot.team === 'T' && bot.hasC4 && !c4Planted) {
          const site = this.map.sites[bot.assignedSite];
          const distToSite = Math.hypot(bot.pos.x - site.x, bot.pos.z - site.z);
          if (distToSite < site.radius * 0.82) {
            bot.plantProgress += dt;
            bot.poseCombat?.({ walkPhase: 0, crouching: true, aiming: false, recoil: 0 });
            if (bot.plantProgress >= 3.2) {
              bot.hasC4 = false;
              onBotPlantC4(bot, site, bot.pos);
            }
            continue;
          }
          dest = { x: site.x, z: site.z };
        }
      }

      if (!dest) {
        const wpId = bot.route[Math.min(bot.routeIdx, bot.route.length - 1)];
        const wp = this.map.wpMap[wpId];
        if (wp) {
          // Offset each bot laterally from waypoint center so 10v10 teammates fan across lanes
          const toWpX = wp.x - bot.pos.x;
          const toWpZ = wp.z - bot.pos.z;
          const toWpLen = Math.hypot(toWpX, toWpZ) || 1;
          const perpX = -toWpZ / toWpLen;
          const perpZ = toWpX / toWpLen;
          const latScale = Math.min(1.0, toWpLen / 12.0);
          dest = {
            x: clampToMap(wp.x + perpX * bot.laneJitter * latScale, this.map.halfExtent),
            z: clampToMap(wp.z + perpZ * bot.laneJitter * latScale, this.map.halfExtent),
          };

          if (Math.hypot(bot.pos.x - wp.x, bot.pos.z - wp.z) < 4.2 || bot.stuckTimer > 1.45) {
            bot.stuckTimer = 0;
            if (bot.routeIdx < bot.route.length - 1) {
              bot.routeIdx++;
            } else if (isRespawnMode) {
              const nextSite = Math.random() < 0.5 ? 'A' : 'B';
              bot.route = this._buildRoute(bot.team, nextSite, bot.slotIndex, gameMode, bot.role);
              bot.routeIdx = 0;
            } else if (bot.team === 'CT' && bot.role === 'anchor') {
              const site = this.map.sites[bot.assignedSite];
              const anchorCover = this._findBestCoverSpot(bot, { x: 0, z: 40 }, site);
              if (anchorCover) {
                bot.coverSpot = anchorCover;
                bot.aiState = 'TAKE_COVER';
                bot.coverHoldTimer = 1.6;
              }
            }
          }
        }
      }

      // Opportunistic cover-to-cover bounding when moving through contested zones (skip if primary CT defuser racing the timer)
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
              continue;
            }
          }
        }
      }

      if (dest) {
        const dist = Math.hypot(dest.x - bot.pos.x, dest.z - bot.pos.z);
        if (dist > 0.75) {
          const speedMultUrgency = bot._isPrimaryDefuser ? 0.98 : 0.85;
          const speed = weapon.moveSpeed * speedMultUrgency * tune.speedMult;
          const lookTarget = (bot.threatPos && nowSec - bot.lastThreatTime < 4.0) ? bot.threatPos : null;
          const avoidThreat = (bot.threatPos && nowSec - bot.lastThreatTime < 7.0 && bot.role === 'flank' && !bot._isPrimaryDefuser) ? bot.threatPos : null;
          this._moveAlongNavMesh(bot, dest, speed, dt, playerState, lookTarget, avoidThreat);
          if (!lookTarget) {
            bot.targetYaw += Math.sin(bot.scanPhase) * 0.16;
          }
          bot.walkPhase += dt * 10;
          bot.poseCombat?.({ walkPhase: bot.walkPhase, crouching: false, aiming: !!lookTarget, recoil: 0 });
        }
      }
    }

    // Resolve bot-vs-bot cylinder separation so 10v10 squads never overlap into one spot
    const aliveBots = [];
    for (let i = 0; i < this.bots.length; i++) {
      const b = this.bots[i];
      if (b.alive) {
        aliveBots.push({ pos: b.pos, radius: 0.44, height: 1.65 });
      }
    }
    if (aliveBots.length > 1) {
      resolveDynamicSeparation(aliveBots, this.map.colliders, this.map.halfExtent);
    }
  }
}
