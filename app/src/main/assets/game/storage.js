import {
  SKINS_CATALOG_40,
  AGENT_SKINS,
  GLOVE_SKINS,
  WEAPON_LIST_FOR_SKINS,
  RANKS_17,
} from './skinsData.js';

const STORAGE_KEY = 'standoff_dustops_v3_save';
export const RENAME_COOLDOWN_MS = 5 * 60 * 60 * 1000;
export const KNIFE_WEAPON_IDS = [
  'tactical_knife',
  'butterfly',
  'karambit',
  'm9',
  'm9_bayonet',
  'flip_knife',
  'gut_knife',
  'huntsman',
  'falchion',
  'shadow_daggers',
  'bowie',
];

export const DEFAULT_HUD_LAYOUT = {
  joystick: { xPct: 14, yPct: 72, scale: 1.0, opacity: 0.82 },
  fire:     { xPct: 86, yPct: 70, scale: 1.05, opacity: 0.88 },
  alt:      { xPct: 93, yPct: 50, scale: 0.95, opacity: 0.84 },
  jump:     { xPct: 92, yPct: 33, scale: 0.92, opacity: 0.82 },
  crouch:    { xPct: 81, yPct: 84, scale: 0.92, opacity: 0.82 },
  sprint:    { xPct: 14, yPct: 48, scale: 0.94, opacity: 0.86 },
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

function createDefaultSave() {
  return {
    version: 4,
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
    unlockedAgentIds: [],
    equippedAgentCT: 'ct_default_patrol',
    equippedAgentTR: 'tr_default_raider',
    unlockedGloveIds: [],
    equippedGloveCT: 'glove_tactical_black',
    equippedGloveTR: 'glove_tactical_black',
    unlockedKitIds: [],
    equippedKnifeCT: 'karambit',
    equippedKnifeTR: 'karambit',
    matchPrefs: {
      side: 'TR',
      mapId: 'sandstone',
      gameMode: 'defuse',
      teamSize: 5,
      difficulty: 'normal',
      lowGravity: false,
    },
    settings: {
      graphicsQuality: 'high',
      shadowsEnabled: true,
      fov: 75,
      showFps: false,
      masterVolume: 0.85,
      sfxVolume: 1.0,
      lobbyMusicVolume: 0.65,
      muted: false,
      mouseSensitivity: 1.0,
      touchSensitivity: 1.0,
      invertY: false,
      touchMode: 'auto',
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
      settings: { ...def.settings, ...(parsed.settings || {}) },
      hudLayout: { ...def.hudLayout, ...(parsed.hudLayout || {}) },
      equippedWeaponSkins: {
        CT: { ...(parsed.equippedWeaponSkins?.CT || {}) },
        TR: { ...(parsed.equippedWeaponSkins?.TR || {}) },
      },
    };
    if (!Array.isArray(merged.unlockedWeaponSkins)) merged.unlockedWeaponSkins = [];
    if (!Array.isArray(merged.unlockedAgentIds)) merged.unlockedAgentIds = [];
    if (!Array.isArray(merged.unlockedGloveIds)) merged.unlockedGloveIds = [];
    if (!Array.isArray(merged.unlockedKitIds)) merged.unlockedKitIds = [];
    if (!Array.isArray(merged.claimedRankIndices)) merged.claimedRankIndices = [];
    if (merged.googleAccount && typeof merged.googleAccount !== 'object') merged.googleAccount = null;
    if (typeof merged.lastCloudSyncMs !== 'number') merged.lastCloudSyncMs = 0;
    if (!merged.equippedAgentCT) merged.equippedAgentCT = 'ct_default_patrol';
    if (!merged.equippedAgentTR) merged.equippedAgentTR = 'tr_default_raider';
    if (!merged.equippedGloveCT) merged.equippedGloveCT = 'glove_tactical_black';
    if (!merged.equippedGloveTR) merged.equippedGloveTR = 'glove_tactical_black';
    if (!KNIFE_WEAPON_IDS.includes(merged.equippedKnifeCT)) merged.equippedKnifeCT = 'karambit';
    if (!KNIFE_WEAPON_IDS.includes(merged.equippedKnifeTR)) merged.equippedKnifeTR = 'karambit';
    if (merged.equippedWeaponSkins.CT?.dagger) delete merged.equippedWeaponSkins.CT.dagger;
    if (merged.equippedWeaponSkins.TR?.dagger) delete merged.equippedWeaponSkins.TR.dagger;
    merged.unlockedWeaponSkins = merged.unlockedWeaponSkins.filter((x) => x && x.weaponId !== 'dagger');
    if (merged.matchPrefs.gameMode === 'battleroyale') merged.matchPrefs.gameMode = 'defuse';
    if (merged.matchPrefs.mapId === 'br_city') merged.matchPrefs.mapId = 'sandstone';
    if (typeof merged.lastDailyCrateMs !== 'number') merged.lastDailyCrateMs = 0;

    for (const k of Object.keys(DEFAULT_HUD_LAYOUT)) {
      if (!merged.hudLayout[k]) {
        merged.hudLayout[k] = { ...DEFAULT_HUD_LAYOUT[k] };
      }
    }
    return merged;
  } catch {
    return def;
  }
}

export function persistSaveData(save) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota or restricted context errors safely
  }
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

export function getEquippedAgent(save, team = 'TR') {
  const id = team === 'CT' ? save.equippedAgentCT : save.equippedAgentTR;
  return AGENT_SKINS.find((a) => a.id === id) || AGENT_SKINS.find((a) => a.side === (team === 'CT' ? 'CT' : 'TR'));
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
