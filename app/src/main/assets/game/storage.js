import {
  SKINS_CATALOG_40,
  AGENT_SKINS,
  GLOVE_SKINS,
  WEAPON_LIST_FOR_SKINS,
  RANKS_17,
} from './skinsData.js';
import {
  ELITE_PASS_CONFIG,
  ELITE_PASS_TIERS,
} from './elitePassData.js';

const STORAGE_KEY = 'standoff_dustops_v3_save';
export const RENAME_COOLDOWN_MS = 5 * 60 * 60 * 1000;
export const KNIFE_WEAPON_IDS = [
  'karambit',
  'butterfly',
  'm9_bayonet',
];

export const DEFAULT_HUD_LAYOUT = {
  joystick: { xPct: 14, yPct: 72, scale: 1.0, opacity: 0.82 },
  fire:     { xPct: 86, yPct: 70, scale: 1.05, opacity: 0.88 },
  alt:      { xPct: 93, yPct: 50, scale: 0.95, opacity: 0.84 },
  jump:     { xPct: 92, yPct: 33, scale: 0.92, opacity: 0.82 },
  crouch:    { xPct: 81, yPct: 84, scale: 0.92, opacity: 0.82 },
  leanLeft:  { xPct: 24, yPct: 48, scale: 0.88, opacity: 0.84 },
  leanRight: { xPct: 33, yPct: 48, scale: 0.88, opacity: 0.84 },
  reload:    { xPct: 75, yPct: 68, scale: 0.90, opacity: 0.82 },
  swap:      { xPct: 82, yPct: 53, scale: 0.88, opacity: 0.82 },
  nade:      { xPct: 71, yPct: 84, scale: 0.88, opacity: 0.80 },
  drop:      { xPct: 73, yPct: 50, scale: 0.85, opacity: 0.78 },
  interact:  { xPct: 63, yPct: 68, scale: 1.0,  opacity: 0.92 },
  radar:     { xPct: 8,  yPct: 14, scale: 1.0,  opacity: 0.95 },
  score:     { xPct: 50, yPct: 6,  scale: 1.0,  opacity: 0.95 },
};

export const DEFAULT_HUD_BUTTONS = {
  swap: true,
  reload: true,
  crouch: true,
  jump: true,
  nade: true,
  drop: true,
  leanLeft: true,
  leanRight: true,
  alt: true,
};

export function createDefaultElitePass() {
  return {
    seasonId: ELITE_PASS_CONFIG.seasonId,
    xp: 0,
    unlockedPct: 0,
    claimedFree: [],
    claimedPaid: [],
    claimedMissions: [],
    missions: {
      kills: 0,
      headshots: 0,
      damageDealt: 0,
      rifleKills: 0,
      smgKills: 0,
      shotgunKills: 0,
      sniperKills: 0,
      pistolKills: 0,
      knifeKills: 0,
      grenadeKills: 0,
      c4Actions: 0,
      matches: 0,
      wins: 0,
    },
    equippedAvatarKey: '',
    unlockedAvatarIds: [],
  };
}

function createDefaultSave() {
  return {
    version: 4,
    accountUid: '',
    updatedAtMs: 0,
    playerName: 'Operador',
    lastRenameMs: 0,
    avatarId: 0,
    silverCoins: 1500,
    gold: 100,
    xp: 0,
    kills: 0,
    deaths: 0,
    wins: 0,
    lastDailyCrateMs: 0,
    claimedRankIndices: [],
    googleAccount: null,
    lastCloudSyncMs: 0,
    // Players begin with 0 purchased cosmetics and earn/buy over time
    unlockedWeaponSkins: [],
    equippedWeaponSkins: { CT: {}, TR: {} },
    unlockedAgentIds: ['cyberpunk_operator_v1'],
    equippedAgentCT: 'cyberpunk_operator_v1',
    equippedAgentTR: 'cyberpunk_operator_v1',
    unlockedGloveIds: [],
    equippedGloveCT: 'glove_tactical_black',
    equippedGloveTR: 'glove_tactical_black',
    unlockedKitIds: [],
    equippedKnifeCT: 'karambit',
    equippedKnifeTR: 'karambit',
    equippedLobbyWeaponCT: 'm4a1',
    equippedLobbyWeaponTR: 'akr',
    elitePass: createDefaultElitePass(),
    matchPrefs: {
      side: 'TR',
      mapId: 'sandstone',
      mapIds: ['sandstone'],
      gameMode: 'defuse',
      teamSize: 5,
      difficulty: 'normal',
      lowGravity: false,
    },
    settings: {
      graphicsQuality: 'high',
      shadowsEnabled: true,
      fov: 75,
      targetFps: 60,
      showFps: false,
      masterVolume: 0.85,
      sfxVolume: 1.0,
      lobbyMusicVolume: 0.65,
      muted: false,
      mouseSensitivity: 1.0,
      touchSensitivity: 1.0,
      generalSensitivity: 1.0,
      hipfireSensitivity: 1.0,
      scope2xSensitivity: 1.0,
      scope6xSensitivity: 1.0,
      invertY: false,
      touchMode: 'auto',
      hudButtons: { ...DEFAULT_HUD_BUTTONS },
    },
    hudLayout: structuredClone(DEFAULT_HUD_LAYOUT),
  };
}

export function loadSaveData() {
  const def = createDefaultSave();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return def;

    const merged = {
      ...def,
      ...parsed,
      version: 4,
      matchPrefs: { ...def.matchPrefs, ...(parsed.matchPrefs || {}) },
      settings: {
        ...def.settings,
        ...(parsed.settings || {}),
        hudButtons: {
          ...DEFAULT_HUD_BUTTONS,
          ...(parsed.settings?.hudButtons || {}),
        },
      },
      hudLayout: { ...def.hudLayout, ...(parsed.hudLayout || {}) },
      equippedWeaponSkins: {
        CT: { ...(parsed.equippedWeaponSkins?.CT || {}) },
        TR: { ...(parsed.equippedWeaponSkins?.TR || {}) },
      },
      elitePass: normalizeElitePassObj(parsed.elitePass),
    };
    if (!Array.isArray(merged.unlockedWeaponSkins)) merged.unlockedWeaponSkins = [];
    if (!Array.isArray(merged.unlockedAgentIds)) merged.unlockedAgentIds = [];
    if (!Array.isArray(merged.unlockedGloveIds)) merged.unlockedGloveIds = [];
    if (!Array.isArray(merged.unlockedKitIds)) merged.unlockedKitIds = [];
    if (!Array.isArray(merged.claimedRankIndices)) merged.claimedRankIndices = [];
    if (merged.googleAccount && typeof merged.googleAccount !== 'object') merged.googleAccount = null;
    if (typeof merged.accountUid !== 'string') merged.accountUid = merged.googleAccount?.uid || '';
    if (typeof merged.updatedAtMs !== 'number') merged.updatedAtMs = 0;
    if (typeof merged.lastCloudSyncMs !== 'number') merged.lastCloudSyncMs = 0;
    if (merged.equippedAgentCT !== 'cyberpunk_operator_v1') merged.equippedAgentCT = 'cyberpunk_operator_v1';
    if (merged.equippedAgentTR !== 'cyberpunk_operator_v1') merged.equippedAgentTR = 'cyberpunk_operator_v1';
    if (!merged.equippedGloveCT) merged.equippedGloveCT = 'glove_tactical_black';
    if (!merged.equippedGloveTR) merged.equippedGloveTR = 'glove_tactical_black';
    if (!['m4a1', 'akr', 'm16', 'awm', 'mp7', 'p90', 'sm1014', 'deagle', 'usp', 'g22', ...KNIFE_WEAPON_IDS].includes(merged.equippedLobbyWeaponCT)) {
      merged.equippedLobbyWeaponCT = merged.equippedLobbyWeaponCT === 'm9' ? 'm9_bayonet' : 'm4a1';
    }
    if (!['m4a1', 'akr', 'm16', 'awm', 'mp7', 'p90', 'sm1014', 'deagle', 'usp', 'g22', ...KNIFE_WEAPON_IDS].includes(merged.equippedLobbyWeaponTR)) {
      merged.equippedLobbyWeaponTR = merged.equippedLobbyWeaponTR === 'm9' ? 'm9_bayonet' : 'akr';
    }
    if (![60, 90, 120].includes(Number(merged.settings.targetFps))) merged.settings.targetFps = 60;
    merged.settings.targetFps = Number(merged.settings.targetFps);
    const validTeamSizes = [5, 7, 10, 15];
    const parsedSize = Number(parsed.matchPrefs?.teamSize);
    merged.matchPrefs.teamSize = validTeamSizes.includes(parsedSize) ? parsedSize : 5;
    const normalizeKnifeId = (k) => {
      if (k === 'm9' || k === 'm9_bayonet') return 'm9_bayonet';
      if (k === 'butterfly') return 'butterfly';
      if (k === 'karambit') return 'karambit';
      return 'karambit';
    };
    merged.equippedKnifeCT = normalizeKnifeId(merged.equippedKnifeCT);
    merged.equippedKnifeTR = normalizeKnifeId(merged.equippedKnifeTR);

    const legacyKnifeRemap = new Set(['tactical_knife', 'flip_knife', 'gut_knife', 'huntsman', 'falchion', 'shadow_daggers', 'bowie']);
    if (merged.equippedWeaponSkins.CT?.dagger) delete merged.equippedWeaponSkins.CT.dagger;
    if (merged.equippedWeaponSkins.TR?.dagger) delete merged.equippedWeaponSkins.TR.dagger;
    for (const sideKey of ['CT', 'TR']) {
      const sideMap = merged.equippedWeaponSkins[sideKey];
      if (sideMap?.m9 && !sideMap.m9_bayonet) {
        sideMap.m9_bayonet = sideMap.m9;
      }
      if (sideMap?.m9) delete sideMap.m9;
      for (const oldK of legacyKnifeRemap) {
        if (sideMap?.[oldK]) delete sideMap[oldK];
      }
    }
    merged.unlockedWeaponSkins = merged.unlockedWeaponSkins
      .filter((x) => x && x.weaponId !== 'dagger' && !legacyKnifeRemap.has(x.weaponId))
      .map((x) => (x.weaponId === 'm9' ? { ...x, weaponId: 'm9_bayonet' } : x));
    if (merged.matchPrefs.gameMode === 'battleroyale') merged.matchPrefs.gameMode = 'defuse';
    const validMapIds = new Set(['sandstone', 'rust', 'province', 'zone9']);
    if (!validMapIds.has(merged.matchPrefs.mapId)) {
      merged.matchPrefs.mapId = 'sandstone';
    }
    const rawMapIds = Array.isArray(merged.matchPrefs.mapIds) ? merged.matchPrefs.mapIds : [];
    const cleanMapIds = [...new Set(rawMapIds.filter((id) => validMapIds.has(id)))];
    merged.matchPrefs.mapIds = cleanMapIds.length > 0 ? cleanMapIds : [merged.matchPrefs.mapId];
    merged.matchPrefs.mapId = merged.matchPrefs.mapIds[0];
    if (typeof merged.lastDailyCrateMs !== 'number') merged.lastDailyCrateMs = 0;
    delete merged.hudLayout.sprint;

    for (const k of Object.keys(DEFAULT_HUD_LAYOUT)) {
      if (!merged.hudLayout[k]) {
        merged.hudLayout[k] = { ...DEFAULT_HUD_LAYOUT[k] };
      }
    }
    migrateRemovedAgentsInSave(merged);
    return merged;
  } catch {
    return def;
  }
}

export function normalizeElitePassObj(raw) {
  const base = createDefaultElitePass();
  if (!raw || typeof raw !== 'object') return base;
  const rawSeasonId = raw.seasonId == null ? ELITE_PASS_CONFIG.seasonId : Number(raw.seasonId);
  const seasonExpired = rawSeasonId !== ELITE_PASS_CONFIG.seasonId;
  const equippedAv = typeof raw.equippedAvatarKey === 'string' ? raw.equippedAvatarKey : '';
  const unlockedAv = Array.from(new Set((Array.isArray(raw.unlockedAvatarIds) ? raw.unlockedAvatarIds : []).map(String)));
  if (seasonExpired) {
    return {
      ...base,
      seasonId: ELITE_PASS_CONFIG.seasonId,
      equippedAvatarKey: equippedAv,
      unlockedAvatarIds: unlockedAv,
    };
  }
  const pct = Number(raw.unlockedPct || 0);
  const maxTier = ELITE_PASS_CONFIG.maxTiers;
  const dedupeTiers = (arr) => Array.from(
    new Set(
      (Array.isArray(arr) ? arr : [])
        .map((n) => Math.trunc(Number(n)))
        .filter((n) => Number.isFinite(n) && n >= 1 && n <= maxTier)
    )
  ).sort((a, b) => a - b);

  return {
    seasonId: ELITE_PASS_CONFIG.seasonId,
    xp: Math.max(0, Math.round(Number(raw.xp || 0))),
    unlockedPct: pct >= 100 ? 100 : pct >= 50 ? 50 : 0,
    claimedFree: dedupeTiers(raw.claimedFree),
    claimedPaid: dedupeTiers(raw.claimedPaid),
    claimedMissions: Array.from(new Set((Array.isArray(raw.claimedMissions) ? raw.claimedMissions : []).map(String))),
    missions: {
      kills: Math.max(0, Number(raw.missions?.kills || 0)),
      headshots: Math.max(0, Number(raw.missions?.headshots || 0)),
      damageDealt: Math.max(0, Number(raw.missions?.damageDealt || 0)),
      rifleKills: Math.max(0, Number(raw.missions?.rifleKills || 0)),
      smgKills: Math.max(0, Number(raw.missions?.smgKills || 0)),
      shotgunKills: Math.max(0, Number(raw.missions?.shotgunKills || 0)),
      sniperKills: Math.max(0, Number(raw.missions?.sniperKills || 0)),
      pistolKills: Math.max(0, Number(raw.missions?.pistolKills || 0)),
      knifeKills: Math.max(0, Number(raw.missions?.knifeKills || 0)),
      grenadeKills: Math.max(0, Number(raw.missions?.grenadeKills || 0)),
      c4Actions: Math.max(0, Number(raw.missions?.c4Actions || 0)),
      matches: Math.max(0, Number(raw.missions?.matches || 0)),
      wins: Math.max(0, Number(raw.missions?.wins || 0)),
    },
    equippedAvatarKey: equippedAv,
    unlockedAvatarIds: unlockedAv,
  };
}

let _cloudSyncDebounce = null;
let _localSaveDebounce = null;

export function hasPendingCloudSync() {
  return !!_cloudSyncDebounce;
}

export function mergeElitePassMonotonic(localEpRaw, remoteEpRaw) {
  const localEp = normalizeElitePassObj(localEpRaw);
  const remoteEp = normalizeElitePassObj(remoteEpRaw);
  const unionTiers = (a, b) => Array.from(new Set([...a, ...b])).sort((x, y) => x - y);
  const mergedMissions = {};
  for (const k of Object.keys(localEp.missions)) {
    mergedMissions[k] = Math.max(localEp.missions[k] || 0, remoteEp.missions[k] || 0);
  }
  return {
    seasonId: ELITE_PASS_CONFIG.seasonId,
    xp: Math.max(localEp.xp, remoteEp.xp),
    unlockedPct: Math.max(localEp.unlockedPct, remoteEp.unlockedPct),
    claimedFree: unionTiers(localEp.claimedFree, remoteEp.claimedFree),
    claimedPaid: unionTiers(localEp.claimedPaid, remoteEp.claimedPaid),
    claimedMissions: Array.from(new Set([...(localEp.claimedMissions || []), ...(remoteEp.claimedMissions || [])])),
    missions: mergedMissions,
    equippedAvatarKey: remoteEp.equippedAvatarKey || localEp.equippedAvatarKey || '',
    unlockedAvatarIds: Array.from(new Set([...localEp.unlockedAvatarIds, ...remoteEp.unlockedAvatarIds])),
  };
}

export function flushCloudSync(save) {
  if (_localSaveDebounce) {
    clearTimeout(_localSaveDebounce);
    _localSaveDebounce = null;
  }
  if (_cloudSyncDebounce) {
    clearTimeout(_cloudSyncDebounce);
    _cloudSyncDebounce = null;
  }
  if (!save?.googleAccount?.uid || !window.AndroidBridge?.syncCloudSave) return false;
  try {
    save.accountUid = save.googleAccount.uid;
    save.lastCloudSyncMs = Date.now();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    window.AndroidBridge.syncCloudSave(JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function persistSaveData(save, opts = {}) {
  try {
    if (save && !opts.preserveTimestamp) {
      save.updatedAtMs = Date.now();
    }
    if (save?.googleAccount?.uid && !save.accountUid) {
      save.accountUid = save.googleAccount.uid;
    }
    if (_localSaveDebounce) {
      clearTimeout(_localSaveDebounce);
      _localSaveDebounce = null;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    if (save?.googleAccount?.uid && !opts.skipCloudSync && window.AndroidBridge?.syncCloudSave) {
      if (opts.immediateCloud) {
        flushCloudSync(save);
      } else {
        if (_cloudSyncDebounce) clearTimeout(_cloudSyncDebounce);
        _cloudSyncDebounce = setTimeout(() => {
          _cloudSyncDebounce = null;
          flushCloudSync(save);
        }, 650);
      }
    }
  } catch {
    // Ignore storage quota or restricted context errors safely
  }
}

function scheduleDeferredLocalPersist(save) {
  if (_localSaveDebounce) return;
  _localSaveDebounce = setTimeout(() => {
    _localSaveDebounce = null;
    persistSaveData(save, { skipCloudSync: true });
  }, 1800);
}

export function getRankForXp(xp) {
  let current = RANKS_17[0];
  for (const r of RANKS_17) {
    if (xp >= r.minXp) current = r;
  }
  return current;
}

export function getNextRank(xp) {
  for (const r of RANKS_17) {
    if (xp < r.minXp) return r;
  }
  return null;
}

export function getPlayerLevel(xp) {
  return Math.max(1, 1 + Math.floor(xp / 350));
}

export function getEquippedSkinForWeapon(save, weaponId, team = 'TR') {
  const sideKey = team === 'CT' ? 'CT' : 'TR';
  const lookupIds = weaponId === 'm9_bayonet' ? ['m9_bayonet', 'm9'] : weaponId === 'm9' ? ['m9', 'm9_bayonet'] : [weaponId];
  for (const wId of lookupIds) {
    const uid = save.equippedWeaponSkins?.[sideKey]?.[wId];
    const item = save.unlockedWeaponSkins.find((x) => x.uid === uid && x.weaponId === wId);
    if (item) return item;
  }
  return { uid: null, weaponId, skinId: 0, statTrack: false, statKills: 0 };
}

export function migrateRemovedAgentsInSave(save) {
  if (!save || typeof save !== 'object') return false;
  let changed = false;
  if (save.equippedAgentTR !== 'cyberpunk_operator_v1') {
    save.equippedAgentTR = 'cyberpunk_operator_v1';
    changed = true;
  }
  if (save.equippedAgentCT !== 'cyberpunk_operator_v1') {
    save.equippedAgentCT = 'cyberpunk_operator_v1';
    changed = true;
  }
  const cleanAgents = (Array.isArray(save.unlockedAgentIds) ? save.unlockedAgentIds : []).filter(
    (id) => id === 'cyberpunk_operator_v1'
  );
  if (!cleanAgents.includes('cyberpunk_operator_v1')) cleanAgents.unshift('cyberpunk_operator_v1');
  if (
    !Array.isArray(save.unlockedAgentIds) ||
    save.unlockedAgentIds.length !== cleanAgents.length ||
    save.unlockedAgentIds.some((id, idx) => id !== cleanAgents[idx])
  ) {
    save.unlockedAgentIds = cleanAgents;
    changed = true;
  }
  if (Array.isArray(save.unlockedKitIds) && save.unlockedKitIds.length > 0) {
    save.unlockedKitIds = [];
    changed = true;
  }
  return changed;
}

export function getEquippedAgent(_save, _team = 'TR') {
  return AGENT_SKINS[0];
}

export function getEquippedGlove(save, team = 'TR') {
  const id = team === 'CT' ? save.equippedGloveCT : save.equippedGloveTR;
  return GLOVE_SKINS.find((g) => g.id === id) || GLOVE_SKINS[0];
}

export function hasDarkStormEquipped(save, team = 'TR') {
  const glove = getEquippedGlove(save, team);
  if (glove?.hasDarkStormEffect) return true;
  const sideKey = team === 'CT' ? 'CT' : 'TR';
  const eq = save.equippedWeaponSkins?.[sideKey] || {};
  for (const uid of Object.values(eq)) {
    const item = save.unlockedWeaponSkins.find((x) => x.uid === uid);
    if (item && getSkinMeta(item.skinId)?.hasDarkStormEffect) return true;
  }
  return false;
}

export function addUnlockedWeaponSkin(save, weaponId, skinId, statTrack = false) {
  const uid = `sk_${weaponId}_${skinId}_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
  const entry = { uid, weaponId, skinId: Number(skinId), statTrack: !!statTrack, statKills: 0 };
  save.unlockedWeaponSkins.unshift(entry);
  persistSaveData(save);
  return entry;
}

export function addUnlockedAgent(save, agentId) {
  if (!save.unlockedAgentIds.includes(agentId)) {
    save.unlockedAgentIds.push(agentId);
    persistSaveData(save);
    return true;
  }
  return false;
}

export function addUnlockedGlove(save, gloveId) {
  if (!Array.isArray(save.unlockedGloveIds)) save.unlockedGloveIds = [];
  if (!save.unlockedGloveIds.includes(gloveId)) {
    save.unlockedGloveIds.push(gloveId);
    persistSaveData(save);
    return true;
  }
  return false;
}

export function equipWeaponSkinForSide(save, uid, side = 'BOTH') {
  const item = save.unlockedWeaponSkins.find((x) => x.uid === uid);
  if (!item) return false;
  const isKnife = KNIFE_WEAPON_IDS.includes(item.weaponId);
  if (side === 'CT' || side === 'BOTH') {
    save.equippedWeaponSkins.CT[item.weaponId] = uid;
    if (isKnife) save.equippedKnifeCT = item.weaponId;
  }
  if (side === 'TR' || side === 'BOTH') {
    save.equippedWeaponSkins.TR[item.weaponId] = uid;
    if (isKnife) save.equippedKnifeTR = item.weaponId;
  }
  persistSaveData(save);
  return true;
}

export function applyTeamKit(save, kit) {
  if (!kit) return;
  if (!Array.isArray(save.unlockedKitIds)) save.unlockedKitIds = [];
  if (!save.unlockedKitIds.includes(kit.id)) {
    save.unlockedKitIds.push(kit.id);
  }
  if (kit.agentId) {
    addUnlockedAgent(save, kit.agentId);
    if (kit.side === 'CT') save.equippedAgentCT = kit.agentId;
    else save.equippedAgentTR = kit.agentId;
  }
  if (kit.gloveId) {
    addUnlockedGlove(save, kit.gloveId);
    if (kit.side === 'CT') save.equippedGloveCT = kit.gloveId;
    else save.equippedGloveTR = kit.gloveId;
  }
  if (kit.weaponSkinId) {
    const primaryWeapon = kit.side === 'CT' ? 'm4a1' : 'akr';
    const existing = save.unlockedWeaponSkins.find(
      (i) => i.weaponId === primaryWeapon && Number(i.skinId) === Number(kit.weaponSkinId)
    );
    const entry = existing || addUnlockedWeaponSkin(save, primaryWeapon, kit.weaponSkinId, true);
    equipWeaponSkinForSide(save, entry.uid, kit.side);
  }
  persistSaveData(save);
}

export function incrementStatTrackKill(save, weaponId, team) {
  const sideKey = team === 'CT' ? 'CT' : 'TR';
  const uid = save.equippedWeaponSkins?.[sideKey]?.[weaponId];
  const item = save.unlockedWeaponSkins.find((x) => x.uid === uid);
  if (item && item.statTrack) {
    item.statKills = (item.statKills || 0) + 1;
    persistSaveData(save);
    return item.statKills;
  }
  return null;
}

export function getSkinMeta(skinId) {
  return SKINS_CATALOG_40.find((s) => s.id === Number(skinId)) || SKINS_CATALOG_40[0];
}

export function claimRankReward(save, rankObj) {
  if (!save || !rankObj) return { claimed: false };
  if ((save.xp || 0) < (rankObj.minXp || 0)) return { claimed: false };
  if (!Array.isArray(save.claimedRankIndices)) save.claimedRankIndices = [];
  if (save.claimedRankIndices.includes(rankObj.index)) return { claimed: false };
  save.claimedRankIndices.push(rankObj.index);
  const coins = rankObj.rewardCoins || 0;
  const gold = rankObj.rewardGold || 0;
  save.silverCoins = (save.silverCoins || 0) + coins;
  save.gold = (save.gold || 0) + gold;
  persistSaveData(save);
  return { claimed: true, coins, gold };
}

export function ensureElitePassState(save) {
  if (!save) return createDefaultElitePass();
  if (!save.elitePass || typeof save.elitePass !== 'object') {
    save.elitePass = createDefaultElitePass();
    return save.elitePass;
  }
  const ep = save.elitePass;
  if (ep.seasonId != null && Number(ep.seasonId) !== ELITE_PASS_CONFIG.seasonId) {
    save.elitePass = normalizeElitePassObj(ep);
    return save.elitePass;
  }
  ep.seasonId = ELITE_PASS_CONFIG.seasonId;
  if (typeof ep.xp !== 'number' || !Number.isFinite(ep.xp) || ep.xp < 0) {
    ep.xp = Math.max(0, Math.round(Number(ep.xp || 0)));
  }
  const pct = Number(ep.unlockedPct || 0);
  ep.unlockedPct = pct >= 100 ? 100 : pct >= 50 ? 50 : 0;
  if (!Array.isArray(ep.claimedFree)) ep.claimedFree = [];
  if (!Array.isArray(ep.claimedPaid)) ep.claimedPaid = [];
  if (!Array.isArray(ep.claimedMissions)) ep.claimedMissions = [];
  if (!ep.missions || typeof ep.missions !== 'object') ep.missions = {};
  const missionKeys = [
    'kills', 'headshots', 'damageDealt', 'rifleKills', 'smgKills', 'shotgunKills',
    'sniperKills', 'pistolKills', 'knifeKills', 'grenadeKills', 'c4Actions', 'matches', 'wins',
  ];
  for (const k of missionKeys) {
    if (typeof ep.missions[k] !== 'number' || !Number.isFinite(ep.missions[k]) || ep.missions[k] < 0) {
      ep.missions[k] = Math.max(0, Number(ep.missions[k] || 0));
    }
  }
  if (typeof ep.equippedAvatarKey !== 'string') ep.equippedAvatarKey = '';
  if (!Array.isArray(ep.unlockedAvatarIds)) ep.unlockedAvatarIds = [];
  return ep;
}

export function isElitePassGoldName(save) {
  if (!ELITE_PASS_CONFIG.seasonActive) return false;
  const ep = save?.elitePass;
  if (!ep) return false;
  const sid = ep.seasonId == null ? ELITE_PASS_CONFIG.seasonId : Number(ep.seasonId);
  if (sid !== ELITE_PASS_CONFIG.seasonId) return false;
  return Number(ep.unlockedPct || 0) >= 50;
}

export function getElitePassTierInfo(save) {
  const ep = ensureElitePassState(save);
  const xp = Math.max(0, Number(ep.xp || 0));
  const perTier = ELITE_PASS_CONFIG.xpPerTier;
  const maxTiers = ELITE_PASS_CONFIG.maxTiers;
  const tier = Math.min(maxTiers, 1 + Math.floor(xp / perTier));
  const currentTierFloor = (tier - 1) * perTier;
  const nextTierXp = tier >= maxTiers ? (maxTiers - 1) * perTier : tier * perTier;
  const pctInTier = tier >= maxTiers ? 100 : Math.min(100, Math.round(((xp - currentTierFloor) / perTier) * 100));
  return {
    xp,
    tier,
    maxTiers,
    xpPerTier: perTier,
    currentTierXp: xp - currentTierFloor,
    nextTierXp,
    pctInTier,
    unlockedPct: ep.unlockedPct,
  };
}

export function unlockElitePassTierPct(save, targetPct) {
  const ep = ensureElitePassState(save);
  const cur = ep.unlockedPct || 0;
  if (targetPct === 50) {
    if (cur >= 50) return { ok: false, reason: 'already_unlocked' };
    const cost = ELITE_PASS_CONFIG.cost50Pct;
    if ((save.gold || 0) < cost) return { ok: false, reason: 'insufficient_gold', cost };
    save.gold -= cost;
    ep.unlockedPct = 50;
    persistSaveData(save, { immediateCloud: true });
    return { ok: true, unlockedPct: 50, cost };
  }
  if (targetPct === 100) {
    if (cur >= 100) return { ok: false, reason: 'already_unlocked' };
    const cost = cur >= 50 ? ELITE_PASS_CONFIG.costUpgrade100Pct : ELITE_PASS_CONFIG.cost100Pct;
    if ((save.gold || 0) < cost) return { ok: false, reason: 'insufficient_gold', cost };
    save.gold -= cost;
    ep.unlockedPct = 100;
    persistSaveData(save, { immediateCloud: true });
    return { ok: true, unlockedPct: 100, cost };
  }
  return { ok: false, reason: 'invalid_pct' };
}

function grantSingleEliteReward(save, reward) {
  if (!reward || !save) return;
  const ep = ensureElitePassState(save);
  switch (reward.type) {
    case 'coins':
      save.silverCoins = (save.silverCoins || 0) + (reward.amount || 0);
      break;
    case 'gold':
      save.gold = (save.gold || 0) + (reward.amount || 0);
      break;
    case 'avatar':
      if (reward.avatarKey && !ep.unlockedAvatarIds.includes(reward.avatarKey)) {
        ep.unlockedAvatarIds.push(reward.avatarKey);
      }
      break;
    case 'glove':
      if (reward.gloveId) {
        if (!Array.isArray(save.unlockedGloveIds)) save.unlockedGloveIds = [];
        if (!save.unlockedGloveIds.includes(reward.gloveId)) {
          save.unlockedGloveIds.push(reward.gloveId);
        } else {
          save.silverCoins = (save.silverCoins || 0) + 750;
        }
      }
      break;
    case 'agent':
      if (reward.agentId) {
        if (!Array.isArray(save.unlockedAgentIds)) save.unlockedAgentIds = [];
        if (!save.unlockedAgentIds.includes(reward.agentId)) {
          save.unlockedAgentIds.push(reward.agentId);
        } else {
          save.silverCoins = (save.silverCoins || 0) + 1200;
        }
      }
      break;
    case 'weapon_skin':
      if (reward.weaponId && reward.skinId != null) {
        const uid = `sk_${reward.weaponId}_${reward.skinId}_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
        save.unlockedWeaponSkins.unshift({
          uid,
          weaponId: reward.weaponId,
          skinId: Number(reward.skinId),
          statTrack: !!reward.statTrack,
          statKills: 0,
        });
      }
      break;
    case 'bundle':
      if (Array.isArray(reward.items)) {
        for (const sub of reward.items) grantSingleEliteReward(save, sub);
      }
      break;
    default:
      break;
  }
}

export function isEliteRewardTrackUnlocked(ep, tierNum, track) {
  if (track === 'free') return true;
  if (track === 'paid') {
    const pct = ep?.unlockedPct || 0;
    if (tierNum <= ELITE_PASS_CONFIG.halfTier) return pct >= 50;
    return pct >= 100;
  }
  return false;
}

export function claimElitePassReward(save, tierNum, track) {
  const info = getElitePassTierInfo(save);
  const ep = ensureElitePassState(save);
  const tInt = Math.trunc(Number(tierNum));
  const tierObj = ELITE_PASS_TIERS.find((t) => t.tier === tInt);
  if (!tierObj) return { ok: false, reason: 'invalid_tier' };
  if (info.tier < tierObj.tier) return { ok: false, reason: 'tier_locked' };
  if (!isEliteRewardTrackUnlocked(ep, tierObj.tier, track)) return { ok: false, reason: 'pass_locked' };

  const claimedArr = track === 'paid' ? ep.claimedPaid : ep.claimedFree;
  if (claimedArr.includes(tierObj.tier)) return { ok: false, reason: 'already_claimed' };

  const reward = track === 'paid' ? tierObj.paid : tierObj.free;
  if (!reward) return { ok: false, reason: 'no_reward' };

  claimedArr.push(tierObj.tier);
  if (track === 'paid') {
    ep.claimedPaid = Array.from(new Set(ep.claimedPaid)).sort((a, b) => a - b);
  } else {
    ep.claimedFree = Array.from(new Set(ep.claimedFree)).sort((a, b) => a - b);
  }
  grantSingleEliteReward(save, reward);
  persistSaveData(save, { immediateCloud: true });
  return { ok: true, reward, tier: tierObj.tier, track };
}

export function claimAllElitePassRewards(save) {
  const ep = ensureElitePassState(save);
  const info = getElitePassTierInfo(save);
  const claimed = [];
  for (const tierObj of ELITE_PASS_TIERS) {
    if (info.tier < tierObj.tier) break;
    if (!ep.claimedFree.includes(tierObj.tier) && tierObj.free) {
      ep.claimedFree.push(tierObj.tier);
      grantSingleEliteReward(save, tierObj.free);
      claimed.push({ tier: tierObj.tier, track: 'free', reward: tierObj.free });
    }
    if (isEliteRewardTrackUnlocked(ep, tierObj.tier, 'paid') && !ep.claimedPaid.includes(tierObj.tier) && tierObj.paid) {
      ep.claimedPaid.push(tierObj.tier);
      grantSingleEliteReward(save, tierObj.paid);
      claimed.push({ tier: tierObj.tier, track: 'paid', reward: tierObj.paid });
    }
  }
  ep.claimedFree = Array.from(new Set(ep.claimedFree)).sort((a, b) => a - b);
  ep.claimedPaid = Array.from(new Set(ep.claimedPaid)).sort((a, b) => a - b);
  if (claimed.length > 0) {
    persistSaveData(save, { immediateCloud: true });
  }
  return claimed;
}

export function addElitePassXp(save, amount) {
  const ep = ensureElitePassState(save);
  const add = Math.max(0, Math.round(Number(amount || 0)));
  if (!add) return getElitePassTierInfo(save);
  ep.xp = Math.max(0, (ep.xp || 0) + add);
  persistSaveData(save);
  return getElitePassTierInfo(save);
}

export function recordElitePassMissionEvent(
  save,
  {
    kills = 0,
    headshots = 0,
    damageDealt = 0,
    rifleKills = 0,
    smgKills = 0,
    shotgunKills = 0,
    sniperKills = 0,
    pistolKills = 0,
    knifeKills = 0,
    grenadeKills = 0,
    c4Actions = 0,
    matches = 0,
    wins = 0,
  } = {},
  opts = {}
) {
  const ep = ensureElitePassState(save);
  ep.missions.kills = Math.max(0, (ep.missions.kills || 0) + Math.max(0, kills));
  ep.missions.headshots = Math.max(0, (ep.missions.headshots || 0) + Math.max(0, headshots));
  ep.missions.damageDealt = Math.max(0, (ep.missions.damageDealt || 0) + Math.max(0, Math.round(damageDealt)));
  ep.missions.rifleKills = Math.max(0, (ep.missions.rifleKills || 0) + Math.max(0, rifleKills));
  ep.missions.smgKills = Math.max(0, (ep.missions.smgKills || 0) + Math.max(0, smgKills));
  ep.missions.shotgunKills = Math.max(0, (ep.missions.shotgunKills || 0) + Math.max(0, shotgunKills));
  ep.missions.sniperKills = Math.max(0, (ep.missions.sniperKills || 0) + Math.max(0, sniperKills));
  ep.missions.pistolKills = Math.max(0, (ep.missions.pistolKills || 0) + Math.max(0, pistolKills));
  ep.missions.knifeKills = Math.max(0, (ep.missions.knifeKills || 0) + Math.max(0, knifeKills));
  ep.missions.grenadeKills = Math.max(0, (ep.missions.grenadeKills || 0) + Math.max(0, grenadeKills));
  ep.missions.c4Actions = Math.max(0, (ep.missions.c4Actions || 0) + Math.max(0, c4Actions));
  ep.missions.matches = Math.max(0, (ep.missions.matches || 0) + Math.max(0, matches));
  ep.missions.wins = Math.max(0, (ep.missions.wins || 0) + Math.max(0, wins));
  if (opts.deferred) {
    scheduleDeferredLocalPersist(save);
  } else {
    persistSaveData(save);
  }
}

export function claimElitePassMission(save, missionObj) {
  if (!save || !missionObj) return { ok: false };
  const ep = ensureElitePassState(save);
  if (ep.claimedMissions.includes(missionObj.id)) return { ok: false, reason: 'already_claimed' };
  const stat = missionObj.stat;
  const cur = Number(ep.missions?.[stat] || 0);
  if (cur < missionObj.target) return { ok: false, reason: 'incomplete' };
  ep.claimedMissions.push(missionObj.id);
  ep.xp = (ep.xp || 0) + (missionObj.xpReward || 120);
  persistSaveData(save, { immediateCloud: true });
  return { ok: true, xpReward: missionObj.xpReward, info: getElitePassTierInfo(save) };
}

