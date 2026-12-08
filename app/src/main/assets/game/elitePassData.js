export const ELITE_PASS_CONFIG = {
  seasonId: 1,
  seasonActive: true,
  seasonTitle: 'TEMPORADA 1 — PROTOCOLO CORVO',
  maxTiers: 20,
  xpPerTier: 480,
  halfTier: 10,
  cost50Pct: 500,
  cost100Pct: 1600,
  costUpgrade100Pct: 1100,
};

export const AVATARS_CATALOG = [
  { id: 0, key: 'preset_0', name: 'Raio Tático', emoji: '⚡', passExclusive: false, bg: '#1e293b' },
  { id: 1, key: 'preset_1', name: 'Alvo Certeiro', emoji: '🎯', passExclusive: false, bg: '#1e293b' },
  { id: 2, key: 'preset_2', name: 'Escudo Aegis', emoji: '🛡️', passExclusive: false, bg: '#1e293b' },
  { id: 3, key: 'preset_3', name: 'Lobo Urbano', emoji: '🐺', passExclusive: false, bg: '#1e293b' },
  { id: 4, key: 'preset_4', name: 'Fúria Flamejante', emoji: '🔥', passExclusive: false, bg: '#1e293b' },
  { id: 5, key: 'preset_5', name: 'Fantasma Sombrio', emoji: '💀', passExclusive: false, bg: '#1e293b' },
  {
    id: 10,
    key: 'avatar_raven_silver',
    name: 'Corvo Prateado',
    passExclusive: true,
    rarity: 'Rare',
    bg: '#0f172a',
    accent: '#38bdf8',
    svg: `<svg viewBox="0 0 64 64" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="avRvG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e3a8a"/></linearGradient></defs><rect width="64" height="64" rx="12" fill="url(#avRvG)"/><circle cx="32" cy="32" r="26" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="6 3"/><path d="M16 44 C18 26 28 16 42 15 L52 21 L41 25 C44 33 40 43 32 50 C25 48 20 46 16 44 Z" fill="#e2e8f0" stroke="#38bdf8" stroke-width="1.6"/><circle cx="38" cy="21" r="2.2" fill="#0ea5e9"/><path d="M18 44 L29 33 L24 47 Z" fill="#94a3b8"/></svg>`,
  },
  {
    id: 11,
    key: 'avatar_wolf_crest',
    name: 'Alcateia Ônix',
    passExclusive: true,
    rarity: 'Epic',
    bg: '#18181b',
    accent: '#f59e0b',
    svg: `<svg viewBox="0 0 64 64" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" rx="12" fill="#111827"/><polygon points="32,6 54,18 50,48 32,58 14,48 10,18" fill="#1f2937" stroke="#f59e0b" stroke-width="2.2"/><path d="M20 20 L27 27 L32 23 L37 27 L44 20 L46 38 L32 50 L18 38 Z" fill="#f8fafc"/><polygon points="24,31 29,33 25,35" fill="#f59e0b"/><polygon points="40,31 35,33 39,35" fill="#f59e0b"/><polygon points="32,40 28,44 32,47 36,44" fill="#0f172a"/></svg>`,
  },
  {
    id: 12,
    key: 'avatar_cyber_oni',
    name: 'Oni Cibernético',
    passExclusive: true,
    rarity: 'Legendary',
    bg: '#1c0612',
    accent: '#f43f5e',
    svg: `<svg viewBox="0 0 64 64" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" rx="12" fill="#180814"/><path d="M18 14 L24 25 L40 25 L46 14 L49 27 L45 48 L32 55 L19 48 L15 27 Z" fill="#881337" stroke="#fb7185" stroke-width="1.8"/><path d="M22 31 L29 34 L23 36 Z" fill="#22d3ee"/><path d="M42 31 L35 34 L41 36 Z" fill="#22d3ee"/><path d="M23 44 L27 39 L32 43 L37 39 L41 44" fill="none" stroke="#fef08a" stroke-width="2.2" stroke-linecap="round"/><line x1="12" y1="22" x2="18" y2="26" stroke="#22d3ee" stroke-width="2"/><line x1="52" y1="22" x2="46" y2="26" stroke="#22d3ee" stroke-width="2"/></svg>`,
  },
  {
    id: 13,
    key: 'avatar_valkyrie_wing',
    name: 'Asa de Valquíria',
    passExclusive: true,
    rarity: 'Legendary',
    bg: '#081b2e',
    accent: '#67e8f9',
    svg: `<svg viewBox="0 0 64 64" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" rx="12" fill="#071526"/><circle cx="32" cy="32" r="24" fill="#0c2642" stroke="#67e8f9" stroke-width="1.8"/><path d="M11 26 L26 24 L29 36 L14 38 Z" fill="#38bdf8"/><path d="M53 26 L38 24 L35 36 L50 38 Z" fill="#38bdf8"/><path d="M32 13 L40 26 L36 49 L32 53 L28 49 L24 26 Z" fill="#f8fafc" stroke="#facc15" stroke-width="1.6"/><circle cx="32" cy="27" r="3.5" fill="#0ea5e9"/></svg>`,
  },
  {
    id: 14,
    key: 'avatar_apex_dragon',
    name: 'Dragão Ápice',
    passExclusive: true,
    rarity: 'Arcane',
    bg: '#160708',
    accent: '#fbbf24',
    svg: `<svg viewBox="0 0 64 64" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="avDrg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#2b070c"/><stop offset="100%" stop-color="#7c1910"/></linearGradient></defs><rect width="64" height="64" rx="12" fill="url(#avDrg)"/><circle cx="32" cy="32" r="26" fill="none" stroke="#fbbf24" stroke-width="2.2"/><path d="M16 20 L26 22 L32 12 L38 22 L48 20 L44 37 L32 52 L20 37 Z" fill="#fbbf24" stroke="#fef08a" stroke-width="1.4"/><polygon points="24,30 30,33 25,36" fill="#ff1744"/><polygon points="40,30 34,33 39,36" fill="#ff1744"/><path d="M27 42 L32 46 L37 42" fill="none" stroke="#180506" stroke-width="2.2"/></svg>`,
  },
];

export function resolveAvatarInfo(save) {
  const eqKey = save?.elitePass?.equippedAvatarKey;
  if (eqKey) {
    const byKey = AVATARS_CATALOG.find((a) => a.key === eqKey);
    if (byKey) return byKey;
  }
  const idx = Number(save?.avatarId ?? 0);
  return AVATARS_CATALOG.find((a) => a.id === idx) || AVATARS_CATALOG[0];
}

export function renderAvatarContentHtml(avatarObj) {
  if (!avatarObj) return '⚡';
  if (avatarObj.svg) return avatarObj.svg;
  return avatarObj.emoji || '⚡';
}

export const ELITE_PASS_TIERS = [
  {
    tier: 1, xpRequired: 0,
    free: { type: 'coins', amount: 600, label: '600 Coins', rarity: 'Common' },
    paid: { type: 'weapon_skin', weaponId: 'usp', skinId: 88, statTrack: true, label: 'USP-S Rubi Dracônico', rarity: 'Legendary' },
  },
  {
    tier: 2, xpRequired: 480,
    free: { type: 'gold', amount: 25, label: '25 Golds', rarity: 'Uncommon' },
    paid: { type: 'avatar', avatarKey: 'avatar_cyber_oni', label: 'Avatar Oni Cibernético', rarity: 'Legendary' },
  },
  {
    tier: 3, xpRequired: 960,
    free: { type: 'weapon_skin', weaponId: 'g22', skinId: 17, statTrack: false, label: 'G22 Carbon Weave', rarity: 'Rare' },
    paid: { type: 'coins', amount: 1800, label: '1.800 Coins', rarity: 'Rare' },
  },
  {
    tier: 4, xpRequired: 1440,
    free: { type: 'avatar', avatarKey: 'avatar_raven_silver', label: 'Avatar Corvo Prateado', rarity: 'Rare' },
    paid: { type: 'glove', gloveId: 'glove_pass_carbon_amber', label: 'Luvas Carbono Âmbar', rarity: 'Epic' },
  },
  {
    tier: 5, xpRequired: 1920,
    free: { type: 'coins', amount: 1100, label: '1.100 Coins', rarity: 'Uncommon' },
    paid: { type: 'gold', amount: 120, label: '120 Golds', rarity: 'Epic' },
  },
  {
    tier: 6, xpRequired: 2400,
    free: { type: 'weapon_skin', weaponId: 'mp7', skinId: 86, statTrack: false, label: 'MP7 Carbono Âmbar', rarity: 'Epic' },
    paid: { type: 'agent', agentId: 'ct_valkyrie_prime', label: 'Agente Valquíria Prime (CT)', rarity: 'Legendary' },
  },
  {
    tier: 7, xpRequired: 2880,
    free: { type: 'gold', amount: 40, label: '40 Golds', rarity: 'Rare' },
    paid: { type: 'weapon_skin', weaponId: 'sm1014', skinId: 87, statTrack: true, label: 'SM1014 Safira Vândalo', rarity: 'Epic' },
  },
  {
    tier: 8, xpRequired: 3360,
    free: { type: 'coins', amount: 1500, label: '1.500 Coins', rarity: 'Rare' },
    paid: { type: 'weapon_skin', weaponId: 'm4a1', skinId: 89, statTrack: true, label: 'M4A1-S Cromo Neon Cyber', rarity: 'Legendary' },
  },
  {
    tier: 9, xpRequired: 3840,
    free: { type: 'weapon_skin', weaponId: 'deagle', skinId: 87, statTrack: false, label: 'Deagle Safira Vândalo', rarity: 'Epic' },
    paid: { type: 'gold', amount: 180, label: '180 Golds', rarity: 'Legendary' },
  },
  {
    tier: 10, xpRequired: 4320, isHalfMilestone: true,
    free: { type: 'avatar', avatarKey: 'avatar_wolf_crest', label: 'Avatar Alcateia Ônix', rarity: 'Epic' },
    paid: {
      type: 'bundle',
      label: 'Baioneta M9 Rubi Dracônico + Asa Valquíria',
      rarity: 'Legendary',
      items: [
        { type: 'weapon_skin', weaponId: 'm9_bayonet', skinId: 88, statTrack: true },
        { type: 'avatar', avatarKey: 'avatar_valkyrie_wing' },
      ],
    },
  },
  {
    tier: 11, xpRequired: 4800,
    free: { type: 'coins', amount: 1800, label: '1.800 Coins', rarity: 'Rare' },
    paid: { type: 'weapon_skin', weaponId: 'p90', skinId: 89, statTrack: true, label: 'P90 Cromo Neon Cyber', rarity: 'Legendary' },
  },
  {
    tier: 12, xpRequired: 5280,
    free: { type: 'gold', amount: 60, label: '60 Golds', rarity: 'Rare' },
    paid: { type: 'glove', gloveId: 'glove_pass_cyber_katana', label: 'Luvas Cyber Katana', rarity: 'Legendary' },
  },
  {
    tier: 13, xpRequired: 5760,
    free: { type: 'weapon_skin', weaponId: 'm4a1', skinId: 60, statTrack: false, label: 'M4A1-S Damascus Prata', rarity: 'Rare' },
    paid: { type: 'coins', amount: 3000, label: '3.000 Coins', rarity: 'Epic' },
  },
  {
    tier: 14, xpRequired: 6240,
    free: { type: 'coins', amount: 2200, label: '2.200 Coins', rarity: 'Epic' },
    paid: { type: 'weapon_skin', weaponId: 'awm', skinId: 90, statTrack: true, label: 'AWM Relíquia Imperial', rarity: 'Arcane' },
  },
  {
    tier: 15, xpRequired: 6720,
    free: { type: 'gold', amount: 85, label: '85 Golds', rarity: 'Epic' },
    paid: { type: 'agent', agentId: 'tr_oni_samurai', label: 'Agente Oni Samurai (TR)', rarity: 'Arcane' },
  },
  {
    tier: 16, xpRequired: 7200,
    free: { type: 'weapon_skin', weaponId: 'm16', skinId: 86, statTrack: false, label: 'M16 Carbono Âmbar', rarity: 'Epic' },
    paid: { type: 'gold', amount: 260, label: '260 Golds', rarity: 'Arcane' },
  },
  {
    tier: 17, xpRequired: 7680,
    free: { type: 'coins', amount: 2600, label: '2.600 Coins', rarity: 'Epic' },
    paid: { type: 'weapon_skin', weaponId: 'akr', skinId: 91, statTrack: true, label: 'AKR Vórtice Esmeralda', rarity: 'Arcane' },
  },
  {
    tier: 18, xpRequired: 8160,
    free: { type: 'gold', amount: 110, label: '110 Golds', rarity: 'Legendary' },
    paid: { type: 'glove', gloveId: 'glove_pass_dragon_scale', label: 'Luvas Escama de Dragão', rarity: 'Arcane' },
  },
  {
    tier: 19, xpRequired: 8640,
    free: { type: 'weapon_skin', weaponId: 'akr', skinId: 87, statTrack: false, label: 'AKR Safira Vândalo', rarity: 'Epic' },
    paid: { type: 'avatar', avatarKey: 'avatar_apex_dragon', label: 'Avatar Dragão Ápice', rarity: 'Arcane' },
  },
  {
    tier: 20, xpRequired: 9120, isFinalMilestone: true,
    free: { type: 'weapon_skin', weaponId: 'flip_knife', skinId: 86, statTrack: true, label: 'Flip Knife Carbono Âmbar', rarity: 'Legendary' },
    paid: {
      type: 'bundle',
      label: 'Phantom Specter + AKR & Karambit Corvo Ápice',
      rarity: 'Arcane',
      items: [
        { type: 'agent', agentId: 'ct_phantom_specter' },
        { type: 'weapon_skin', weaponId: 'akr', skinId: 92, statTrack: true },
        { type: 'weapon_skin', weaponId: 'karambit', skinId: 92, statTrack: true },
      ],
    },
  },
];

export const ELITE_PASS_MISSIONS = [
  // Eliminations ladder
  { id: 'm_kills_12', title: 'Batismo de Fogo', desc: 'Elimine 12 inimigos em partidas finalizadas', target: 12, xpReward: 160, stat: 'kills' },
  { id: 'm_kills_35', title: 'Caçador Tático', desc: 'Elimine 35 inimigos em partidas finalizadas', target: 35, xpReward: 260, stat: 'kills' },
  { id: 'm_kills_75', title: 'Domínio Letal', desc: 'Elimine 75 inimigos em partidas finalizadas', target: 75, xpReward: 420, stat: 'kills' },
  { id: 'm_kills_150', title: 'Lenda do Campo', desc: 'Elimine 150 inimigos em partidas finalizadas', target: 150, xpReward: 650, stat: 'kills' },

  // Headshots ladder
  { id: 'm_hs_5', title: 'Mira Cirúrgica', desc: 'Consiga 5 tiros na cabeça (Headshots)', target: 5, xpReward: 185, stat: 'headshots' },
  { id: 'm_hs_15', title: 'Precisão Implacável', desc: 'Consiga 15 headshots em partidas completas', target: 15, xpReward: 310, stat: 'headshots' },
  { id: 'm_hs_35', title: 'Atirador de Elite', desc: 'Consiga 35 headshots na temporada', target: 35, xpReward: 480, stat: 'headshots' },
  { id: 'm_hs_65', title: 'Execução Fria', desc: 'Consiga 65 headshots na temporada', target: 65, xpReward: 680, stat: 'headshots' },

  // Damage ladder
  { id: 'm_dmg_3000', title: 'Poder de Fogo', desc: 'Cause 3.000 de dano total aos inimigos', target: 3000, xpReward: 190, stat: 'damageDealt' },
  { id: 'm_dmg_9000', title: 'Artilharia Pesada', desc: 'Cause 9.000 de dano total em combate', target: 9000, xpReward: 340, stat: 'damageDealt' },
  { id: 'm_dmg_20000', title: 'Tempestade de Aço', desc: 'Cause 20.000 de dano total em combate', target: 20000, xpReward: 540, stat: 'damageDealt' },
  { id: 'm_dmg_40000', title: 'Devastação Total', desc: 'Cause 40.000 de dano total na temporada', target: 40000, xpReward: 740, stat: 'damageDealt' },

  // Weapon class mastery
  { id: 'm_rifle_15', title: 'Infantaria de Assalto', desc: 'Elimine 15 inimigos com AKR, M4A1 ou M16', target: 15, xpReward: 230, stat: 'rifleKills' },
  { id: 'm_rifle_45', title: 'Mestre dos Rifles', desc: 'Elimine 45 inimigos com AKR, M4A1 ou M16', target: 45, xpReward: 460, stat: 'rifleKills' },
  { id: 'm_smg_12', title: 'Pressão Curta', desc: 'Elimine 12 inimigos usando MP7 ou P90', target: 12, xpReward: 220, stat: 'smgKills' },
  { id: 'm_smg_35', title: 'Tempestade Submetralhadora', desc: 'Elimine 35 inimigos usando MP7 ou P90', target: 35, xpReward: 430, stat: 'smgKills' },
  { id: 'm_shotgun_8', title: 'Impacto Brutal', desc: 'Consiga 8 abates com a Escopeta SM1014', target: 8, xpReward: 240, stat: 'shotgunKills' },
  { id: 'm_shotgun_22', title: 'Quebra-Portas', desc: 'Consiga 22 abates com a Escopeta SM1014', target: 22, xpReward: 450, stat: 'shotgunKills' },
  { id: 'm_sniper_8', title: 'Olho de Águia', desc: 'Consiga 8 abates de precisão com AWM', target: 8, xpReward: 260, stat: 'sniperKills' },
  { id: 'm_sniper_22', title: 'Fantasma da Torre', desc: 'Consiga 22 abates de precisão com AWM', target: 22, xpReward: 490, stat: 'sniperKills' },
  { id: 'm_pistol_10', title: 'Saque Rápido', desc: 'Consiga 10 abates com Pistolas (G22, USP ou Deagle)', target: 10, xpReward: 230, stat: 'pistolKills' },
  { id: 'm_pistol_28', title: 'Pistoleiro Letal', desc: 'Consiga 28 abates com Pistolas na temporada', target: 28, xpReward: 440, stat: 'pistolKills' },

  // High skill & tactical utility
  { id: 'm_knife_4', title: 'Lâmina Oculta', desc: 'Consiga 4 abates corpo a corpo com Facas', target: 4, xpReward: 280, stat: 'knifeKills' },
  { id: 'm_knife_12', title: 'Sombra Silenciosa', desc: 'Consiga 12 abates corpo a corpo com Facas', target: 12, xpReward: 520, stat: 'knifeKills' },
  { id: 'm_nade_4', title: 'Explosivo Tático', desc: 'Elimine 4 inimigos usando Granada HE', target: 4, xpReward: 270, stat: 'grenadeKills' },
  { id: 'm_nade_10', title: 'Especialista em Demolição', desc: 'Elimine 10 inimigos usando Granada HE', target: 10, xpReward: 490, stat: 'grenadeKills' },

  // Bomb & Match endurance
  { id: 'm_c4_3', title: 'Operação Desarme', desc: 'Plante ou desarme a C4 3 vezes', target: 3, xpReward: 260, stat: 'c4Actions' },
  { id: 'm_c4_8', title: 'Protocolo Explosivo', desc: 'Plante ou desarme a C4 8 vezes', target: 8, xpReward: 460, stat: 'c4Actions' },
  { id: 'm_matches_3', title: 'Linha de Frente', desc: 'Conclua 3 partidas completas sem abandonar', target: 3, xpReward: 220, stat: 'matches' },
  { id: 'm_matches_8', title: 'Veterano em Serviço', desc: 'Conclua 8 partidas completas sem abandonar', target: 8, xpReward: 400, stat: 'matches' },
  { id: 'm_wins_2', title: 'Vitória de Esquadrão', desc: 'Vença 2 partidas completas até o fim', target: 2, xpReward: 280, stat: 'wins' },
  { id: 'm_wins_6', title: 'Comandante Invicto', desc: 'Vença 6 partidas completas até o fim', target: 6, xpReward: 540, stat: 'wins' },
];

export function getElitePassGoldSummary() {
  const sumRange = (minTier, maxTier, track) => {
    let coins = 0;
    let gold = 0;
    let weaponSkins = 0;
    let knives = 0;
    let agents = 0;
    let gloves = 0;
    let avatars = 0;
    const countReward = (r) => {
      if (!r) return;
      if (r.type === 'coins') coins += r.amount || 0;
      else if (r.type === 'gold') gold += r.amount || 0;
      else if (r.type === 'avatar') avatars++;
      else if (r.type === 'agent') agents++;
      else if (r.type === 'glove') gloves++;
      else if (r.type === 'weapon_skin') {
        weaponSkins++;
        if (['karambit', 'm9_bayonet', 'm9', 'flip_knife', 'butterfly'].includes(r.weaponId)) knives++;
      } else if (r.type === 'bundle' && Array.isArray(r.items)) {
        r.items.forEach(countReward);
      }
    };
    for (const t of ELITE_PASS_TIERS) {
      if (t.tier >= minTier && t.tier <= maxTier) {
        countReward(track === 'paid' ? t.paid : t.free);
      }
    }
    return { coins, gold, weaponSkins, knives, agents, gloves, avatars };
  };
  return {
    paidHalf: sumRange(1, ELITE_PASS_CONFIG.halfTier, 'paid'),
    paidUpgrade: sumRange(ELITE_PASS_CONFIG.halfTier + 1, ELITE_PASS_CONFIG.maxTiers, 'paid'),
    paidFull: sumRange(1, ELITE_PASS_CONFIG.maxTiers, 'paid'),
    freeFull: sumRange(1, ELITE_PASS_CONFIG.maxTiers, 'free'),
  };
}

