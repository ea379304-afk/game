export const RARITY_CONFIG = {
  Common:    { label: 'Comum',     color: '#9aa5b1', glow: 'rgba(154, 165, 177, 0.35)', order: 1 },
  Uncommon:  { label: 'Incomum',   color: '#4fc3f7', glow: 'rgba(79, 195, 247, 0.35)', order: 2 },
  Rare:      { label: 'Raro',      color: '#2979ff', glow: 'rgba(41, 121, 255, 0.40)', order: 3 },
  Epic:      { label: 'Épico',     color: '#ab47bc', glow: 'rgba(171, 71, 188, 0.45)', order: 4 },
  Legendary: { label: 'Lendário',  color: '#ec407a', glow: 'rgba(236, 64, 122, 0.50)', order: 5 },
  Arcane:    { label: 'Arcane',    color: '#ff1744', glow: 'rgba(255, 215, 64, 0.55)', order: 6 },
};

export const WEAPON_LIST_FOR_SKINS = [
  { id: 'akr',       name: 'AKR',          cat: 'Rifle' },
  { id: 'm4a1',      name: 'M4A1',          cat: 'Rifle' },
  { id: 'm16',       name: 'M16',          cat: 'Rifle' },
  { id: 'awm',       name: 'AWM',          cat: 'Sniper' },
  { id: 'mp7',       name: 'MP7',          cat: 'SMG' },
  { id: 'p90',       name: 'P90',          cat: 'SMG' },
  { id: 'sm1014',    name: 'SM1014',       cat: 'Escopeta' },
  { id: 'deagle',    name: 'Desert Eagle', cat: 'Pistola' },
  { id: 'usp',       name: 'USP-S',        cat: 'Pistola' },
  { id: 'g22',       name: 'G22',          cat: 'Pistola' },
  { id: 'karambit',       name: 'Karambit',       cat: 'Faca' },
  { id: 'butterfly',      name: 'Butterfly',      cat: 'Faca' },
  { id: 'm9',             name: 'M9 Bayonet',     cat: 'Faca' },
  { id: 'm9_bayonet',     name: 'Baioneta M9',    cat: 'Faca' },
  { id: 'tactical_knife', name: 'Faca Tática',    cat: 'Faca' },
  { id: 'flip_knife',     name: 'Flip Knife',     cat: 'Faca' },
  { id: 'gut_knife',      name: 'Gut Knife',      cat: 'Faca' },
  { id: 'huntsman',       name: 'Huntsman',       cat: 'Faca' },
  { id: 'falchion',       name: 'Falchion',       cat: 'Faca' },
  { id: 'shadow_daggers', name: 'Shadow Daggers', cat: 'Faca' },
  { id: 'bowie',          name: 'Bowie Knife',    cat: 'Faca' },
];

export const SKINS_CATALOG_40 = [
  // ==================== BASE DE FÁBRICA (0 — PADRÃO NÃO COMPRADO) ====================
  { id: 0,  name: 'Padrão de Fábrica',   rarity: 'Common',    pattern: 'factory_clean', primary: '#2d333b', secondary: '#1b1f24', accent: '#64748b', metalness: 0.68, roughness: 0.38, priceCoins: 0,    priceGold: 0,    desc: 'Acabamento metálico original de fábrica.' },

  // ==================== COMMON (1 - 8) ====================
  { id: 1,  name: 'Urban Dust',          rarity: 'Common',    pattern: 'camo_digital',  primary: '#8d877c', secondary: '#4d4840', accent: '#d6cfc2', metalness: 0.38, roughness: 0.58, priceCoins: 450,  priceGold: 20,   desc: 'Camuflagem digital urbana em 3 tons para combate tático.' },
  { id: 2,  name: 'Sandstone Nomad',     rarity: 'Common',    pattern: 'hex_desert',    primary: '#c29b61', secondary: '#6e5128', accent: '#f5deb3', metalness: 0.32, roughness: 0.62, priceCoins: 500,  priceGold: 22,   desc: 'Padrão hexagonal desértico em areia e bronze fosco.' },
  { id: 3,  name: 'Slate Patrol',        rarity: 'Common',    pattern: 'stripes',       primary: '#3f535e', secondary: '#1e282e', accent: '#90a4ae', metalness: 0.48, roughness: 0.50, priceCoins: 550,  priceGold: 25,   desc: 'Listras cinza-ardósia com faixas diagonais de patrulha.' },
  { id: 4,  name: 'Olive Field',         rarity: 'Common',    pattern: 'camo_woodland', primary: '#4e5d3e', secondary: '#252e1c', accent: '#9cb380', metalness: 0.32, roughness: 0.62, priceCoins: 550,  priceGold: 25,   desc: 'Camuflagem militar florestal em três camadas.' },
  { id: 5,  name: 'Rusty Iron',          rarity: 'Common',    pattern: 'weathered',     primary: '#6d4c41', secondary: '#331d17', accent: '#d97706', metalness: 0.62, roughness: 0.64, priceCoins: 600,  priceGold: 28,   desc: 'Chapa industrial rebitada com desgaste oxidado.' },
  { id: 6,  name: 'Concrete Hazard',     rarity: 'Common',    pattern: 'stencil_tech',  primary: '#6b7280', secondary: '#272a30', accent: '#facc15', metalness: 0.36, roughness: 0.60, priceCoins: 600,  priceGold: 28,   desc: 'Textura urbana industrial com marcações amarelas.' },
  { id: 7,  name: 'Night Ops Carbon',    rarity: 'Common',    pattern: 'carbon',        primary: '#1f242d', secondary: '#0c0f14', accent: '#38bdf8', metalness: 0.58, roughness: 0.42, priceCoins: 650,  priceGold: 30,   desc: 'Revestimento noturno com trama carbono e filete azul.' },
  { id: 8,  name: 'Timber Line',         rarity: 'Common',    pattern: 'wood_grain',    primary: '#8d6e63', secondary: '#3e2723', accent: '#e0b084', metalness: 0.25, roughness: 0.58, priceCoins: 650,  priceGold: 30,   desc: 'Detalhes esculpidos inspirados em madeira nobre e latão.' },

  // ==================== UNCOMMON (9 - 16) ====================
  { id: 9,  name: 'Arctic Breeze',       rarity: 'Uncommon',  pattern: 'camo_arctic',   primary: '#e0f7fa', secondary: '#80deea', accent: '#00acc1', metalness: 0.45, roughness: 0.42, priceCoins: 1100, priceGold: 50,   desc: 'Camuflagem ártica com filetes azul-gelo.' },
  { id: 10, name: 'Cobalt Strike',       rarity: 'Uncommon',  pattern: 'stripes',       primary: '#1e3a5f', secondary: '#0f2036', accent: '#4fc3f7', metalness: 0.60, roughness: 0.40, priceCoins: 1200, priceGold: 55,   desc: 'Acabamento azul cobalto com faixas esportivas.' },
  { id: 11, name: 'Jungle Viper',        rarity: 'Uncommon',  pattern: 'scales',        primary: '#2e7d32', secondary: '#1b5e20', accent: '#76ff03', metalness: 0.40, roughness: 0.48, priceCoins: 1250, priceGold: 58,   desc: 'Escamas verdes venenosas de selva.' },
  { id: 12, name: 'Copper Pipe',         rarity: 'Uncommon',  pattern: 'brushed',       primary: '#b87333', secondary: '#6d4219', accent: '#ffab66', metalness: 0.78, roughness: 0.32, priceCoins: 1300, priceGold: 60,   desc: 'Metal escovado em cobre polido.' },
  { id: 13, name: 'Signal Orange',       rarity: 'Uncommon',  pattern: 'hazard',        primary: '#2b2d31', secondary: '#e65100', accent: '#ff9100', metalness: 0.50, roughness: 0.45, priceCoins: 1350, priceGold: 64,   desc: 'Faixas de alerta laranja de alto contraste.' },
  { id: 14, name: 'Steel Mesh',          rarity: 'Uncommon',  pattern: 'grid',          primary: '#546e7a', secondary: '#263238', accent: '#b0bec5', metalness: 0.72, roughness: 0.35, priceCoins: 1350, priceGold: 65,   desc: 'Malha metálica gravada a laser.' },
  { id: 15, name: 'Tundra Moss',         rarity: 'Uncommon',  pattern: 'camo_digital',  primary: '#556b2f', secondary: '#2c3818', accent: '#9acd32', metalness: 0.40, roughness: 0.52, priceCoins: 1400, priceGold: 68,   desc: 'Padrão digital musgo de reconhecimento.' },
  { id: 16, name: 'Silver Alloy',        rarity: 'Uncommon',  pattern: 'brushed',       primary: '#cfd8dc', secondary: '#78909c', accent: '#ffffff', metalness: 0.82, roughness: 0.28, priceCoins: 1500, priceGold: 72,   desc: 'Liga metálica prateada de brilho acetinado.' },

  // ==================== RARE (17 - 23) ====================
  { id: 17, name: 'Carbon Weave',        rarity: 'Rare',      pattern: 'carbon',        primary: '#1c1f24', secondary: '#0d0f12', accent: '#2979ff', metalness: 0.75, roughness: 0.30, priceCoins: 2400, priceGold: 105,  desc: 'Fibra de carbono trançada com friso azul.' },
  { id: 18, name: 'Sapphire Wave',       rarity: 'Rare',      pattern: 'waves',         primary: '#0d47a1', secondary: '#061e47', accent: '#448aff', metalness: 0.70, roughness: 0.32, priceCoins: 2500, priceGold: 110,  desc: 'Ondas metálicas em azul-safira profundo.' },
  { id: 19, name: 'Crimson Stripe',      rarity: 'Rare',      pattern: 'racing',        primary: '#1b1d21', secondary: '#b71c1c', accent: '#ff5252', metalness: 0.65, roughness: 0.35, priceCoins: 2600, priceGold: 115,  desc: 'Design agressivo preto e vermelho carmesim.' },
  { id: 20, name: 'Toxic Hazard',        rarity: 'Rare',      pattern: 'hazard',        primary: '#181a1d', secondary: '#33691e', accent: '#aeea00', metalness: 0.60, roughness: 0.38, priceCoins: 2700, priceGold: 120,  desc: 'Pintura bio-tóxica verde-ácido Zone 9.' },
  { id: 21, name: 'Frostbite',           rarity: 'Rare',      pattern: 'crystals',      primary: '#1a3b5c', secondary: '#0c1d30', accent: '#80d8ff', metalness: 0.75, roughness: 0.25, priceCoins: 2800, priceGold: 125,  desc: 'Fragmentos de gelo cristalizado sob verniz.' },
  { id: 22, name: 'Bronze Relic',        rarity: 'Rare',      pattern: 'engraved',      primary: '#5d4037', secondary: '#3e2723', accent: '#ffb74d', metalness: 0.80, roughness: 0.30, priceCoins: 2800, priceGold: 125,  desc: 'Entalhes clássicos em bronze envelhecido.' },
  { id: 23, name: 'Phantom Grid',        rarity: 'Rare',      pattern: 'grid',          primary: '#1e1b4b', secondary: '#0f0d26', accent: '#818cf8', metalness: 0.68, roughness: 0.34, priceCoins: 2900, priceGold: 135,  desc: 'Grade tática índigo com reflexo metálico.' },

  // ==================== EPIC (24 - 30 + RGB) ====================
  { id: 24, name: 'Neon Syndicate',      rarity: 'Epic',      pattern: 'cyber_lines',   primary: '#161126', secondary: '#2c134d', accent: '#e040fb', metalness: 0.78, roughness: 0.24, priceCoins: 0,    priceGold: 220,  desc: 'Circuitos cyberpunk em neon magenta.' },
  { id: 25, name: 'Amethyst Venom',      rarity: 'Epic',      pattern: 'scales',        primary: '#311b92', secondary: '#170a47', accent: '#d500f9', metalness: 0.72, roughness: 0.28, priceCoins: 0,    priceGold: 235,  desc: 'Escamas violeta com brilho ametista.' },
  { id: 26, name: 'Violet Tiger',        rarity: 'Epic',      pattern: 'tiger',         primary: '#4a148c', secondary: '#190533', accent: '#ea80fc', metalness: 0.65, roughness: 0.32, priceCoins: 0,    priceGold: 245,  desc: 'Listras felinas em roxo real e lilás.' },
  { id: 27, name: 'Plasma Core',         rarity: 'Epic',      pattern: 'circuit',       primary: '#121629', secondary: '#241442', accent: '#00e5ff', metalness: 0.82, roughness: 0.22, priceCoins: 0,    priceGold: 260,  desc: 'Núcleo energizado ciano com trilhas de alta voltagem.' },
  { id: 28, name: 'Obsidian Pulse',      rarity: 'Epic',      pattern: 'waves',         primary: '#121216', secondary: '#291036', accent: '#b388ff', metalness: 0.80, roughness: 0.25, priceCoins: 0,    priceGold: 265,  desc: 'Obsidiana polida com ondas ultravioletas.' },
  { id: 29, name: 'Royal Dusk',          rarity: 'Epic',      pattern: 'geometric',     primary: '#2a123d', secondary: '#13071c', accent: '#ff4081', metalness: 0.75, roughness: 0.28, priceCoins: 0,    priceGold: 275,  desc: 'Facetas geométricas em púrpura e rosa real.' },
  { id: 30, name: 'Synthwave 84',        rarity: 'Epic',      pattern: 'cyber_lines',   primary: '#140c24', secondary: '#3b0d59', accent: '#ff2a85', metalness: 0.76, roughness: 0.25, priceCoins: 0,    priceGold: 290,  desc: 'Estética retrô-futurista de alta definição.' },
  { id: 44, name: 'Prisma RGB',          rarity: 'Epic',      pattern: 'rgb_neon',      fxVariant: 'rgb_prism_wave', primary: '#0f172a', secondary: '#1e1b4b', accent: '#22d3ee', metalness: 0.84, roughness: 0.20, priceCoins: 0,    priceGold: 320,  hasRgbEffect: true, desc: 'Especial: faixas de luzes RGB que mudam de cor em tempo real.' },

  // ==================== LEGENDARY (31 - 35 + RGB + STORM) ====================
  { id: 31, name: 'Sakura Oni',          rarity: 'Legendary', pattern: 'dragon_wave',   primary: '#2b0d1b', secondary: '#591130', accent: '#ff80ab', metalness: 0.82, roughness: 0.22, priceCoins: 0,    priceGold: 480,  desc: 'Ilustração oriental de Sakura e dragão estilizado.' },
  { id: 32, name: 'Crimson Lotus',       rarity: 'Legendary', pattern: 'floral_geo',    primary: '#3d0814', secondary: '#1c0309', accent: '#ff1744', metalness: 0.80, roughness: 0.24, priceCoins: 0,    priceGold: 500,  desc: 'Lótus rubi gravada em aço escurecido.' },
  { id: 33, name: 'Hyper Magenta',       rarity: 'Legendary', pattern: 'circuit',       primary: '#210824', secondary: '#4d0c54', accent: '#ff4081', metalness: 0.85, roughness: 0.20, priceCoins: 0,    priceGold: 520,  desc: 'Alta voltagem cromática em acabamento espelhado.' },
  { id: 34, name: 'Valkyrie Rose',       rarity: 'Legendary', pattern: 'wings',         primary: '#2c1426', secondary: '#5c244b', accent: '#f48fb1', metalness: 0.84, roughness: 0.22, priceCoins: 0,    priceGold: 540,  desc: 'Asas metálicas estilizadas em ouro-rosa.' },
  { id: 35, name: 'Eclipse Nova',        rarity: 'Legendary', pattern: 'solar_flare',   primary: '#1a091e', secondary: '#4a123d', accent: '#ff6e40', metalness: 0.82, roughness: 0.23, priceCoins: 0,    priceGold: 560,  desc: 'Explosão solar em gradientes incandescentes.' },
  { id: 45, name: 'Hyper Spectrum RGB',  rarity: 'Legendary', pattern: 'rgb_spectrum',  fxVariant: 'rgb_hex_pulse', primary: '#090d16', secondary: '#172554', accent: '#a855f7', metalness: 0.88, roughness: 0.18, priceCoins: 0,    priceGold: 640,  hasRgbEffect: true, desc: 'Especial: circuito prismático com luzes RGB dinâmicas no corpo da arma.' },
  { id: 49, name: 'Nuvem Ônix',          rarity: 'Legendary', pattern: 'dark_storm',    fxVariant: 'storm_onyx_mist', primary: '#090c14', secondary: '#1e1b4b', accent: '#818cf8', metalness: 0.86, roughness: 0.20, priceCoins: 0,    priceGold: 690,  hasDarkStormEffect: true, desc: 'Especial de Clima: ativa céu nublado de Tempestade Negra ao equipar.' },

  // ==================== ARCANE + ULTRA-RARE LIGHTNING / STORM / RGB ====================
  { id: 36, name: 'Dragon Emperor',      rarity: 'Arcane',    pattern: 'dragon_wave',   primary: '#1c0508', secondary: '#6e0d16', accent: '#ffd700', metalness: 0.90, roughness: 0.16, priceCoins: 0,    priceGold: 980,  desc: 'Dragão imperial desenhado em vermelho e ouro maciço.' },
  { id: 37, name: 'Infernal Core',       rarity: 'Arcane',    pattern: 'magma',         primary: '#1a0404', secondary: '#7a0c0c', accent: '#ffab00', metalness: 0.88, roughness: 0.18, priceCoins: 0,    priceGold: 1020, desc: 'Veios de magma incandescente sob liga negra.' },
  { id: 38, name: 'Aurelia Sovereign',   rarity: 'Arcane',    pattern: 'royal_filigree',primary: '#171108', secondary: '#4d3812', accent: '#ffe57f', metalness: 0.92, roughness: 0.15, priceCoins: 0,    priceGold: 1100, desc: 'Filigrana dourada artesanal da coleção soberana.' },
  { id: 39, name: 'Blood Moon God',      rarity: 'Arcane',    pattern: 'eclipse',       primary: '#140306', secondary: '#590814', accent: '#ff1744', metalness: 0.88, roughness: 0.18, priceCoins: 0,    priceGold: 1150, desc: 'Eclipse sangrento com reflexo especular profundo.' },
  { id: 40, name: 'Chronos Gold',        rarity: 'Arcane',    pattern: 'circuit',       primary: '#12100b', secondary: '#3d3114', accent: '#ffea00', metalness: 0.94, roughness: 0.14, priceCoins: 0,    priceGold: 1200, desc: 'Engrenagens douradas de alta precisão.' },
  { id: 46, name: 'Omega Chroma RGB',    rarity: 'Arcane',    pattern: 'rgb_omega',     fxVariant: 'rgb_omega_halo', primary: '#080b12', secondary: '#111827', accent: '#10b981', metalness: 0.92, roughness: 0.14, priceCoins: 0,    priceGold: 1360, hasRgbEffect: true, desc: 'Ultra-rara: iluminação RGB completa animada em todo o chassi da arma.' },
  { id: 41, name: 'Tempestade Raijin',   rarity: 'Arcane',    pattern: 'lightning',     fxVariant: 'raijin_chain', primary: '#081229', secondary: '#0d2b66', accent: '#38bdf8', metalness: 0.92, roughness: 0.15, priceCoins: 0,    priceGold: 1420, hasLightningEffect: true, lightningColor: '#38bdf8', desc: 'Ultra-rara: dispara raios azuis em corrente e som de trovão ao equipar.' },
  { id: 42, name: 'Voltarc Zeus',        rarity: 'Arcane',    pattern: 'lightning_zeus', fxVariant: 'zeus_sky', primary: '#141106', secondary: '#473607', accent: '#fde047', metalness: 0.94, roughness: 0.14, priceCoins: 0,    priceGold: 1460, hasLightningEffect: true, lightningColor: '#fde047', desc: 'Ultra-rara: pilares solares dourados e descarga elétrica de Zeus.' },
  { id: 43, name: 'Trovão Carmesim',     rarity: 'Arcane',    pattern: 'lightning_crimson', fxVariant: 'carmesim_pulse', primary: '#1a061c', secondary: '#540c38', accent: '#f43f5e', metalness: 0.92, roughness: 0.15, priceCoins: 0,    priceGold: 1500, hasLightningEffect: true, lightningColor: '#ff3d71', desc: 'Ultra-rara: pulsos cardíacos rubi com arcos carmesim de alta tensão.' },
  { id: 47, name: 'Tempestade Sombria',  rarity: 'Arcane',    pattern: 'dark_storm_vortex', fxVariant: 'sombria_vortex', primary: '#070a14', secondary: '#1e1b4b', accent: '#a855f7', metalness: 0.94, roughness: 0.14, priceCoins: 0,    priceGold: 1560, hasLightningEffect: true, hasDarkStormEffect: true, lightningColor: '#c084fc', desc: 'Mítica: vórtice sombrio giratório, relâmpagos violeta e Tempestade Negra!' },
  { id: 48, name: 'Abismo Eclipse',      rarity: 'Arcane',    pattern: 'dark_storm_abyss',  fxVariant: 'abismo_rift', primary: '#05080f', secondary: '#0f172a', accent: '#38bdf8', metalness: 0.95, roughness: 0.13, priceCoins: 0,    priceGold: 1620, hasLightningEffect: true, hasDarkStormEffect: true, lightningColor: '#38bdf8', desc: 'Mítica: fenda eclipse com nuvem abissal e lâminas elétricas na arma!' },

  // ==================== COLEÇÃO ESPECIAL & EFEITOS AVANÇADOS (50 - 63) ====================
  { id: 50, name: 'Fade Arco-Íris',      rarity: 'Arcane',    pattern: 'fade_metallic', fxVariant: 'fade_shimmer', primary: '#fbbf24', secondary: '#ec4899', accent: '#38bdf8', metalness: 0.95, roughness: 0.12, priceCoins: 0,    priceGold: 1480, hasPearlescentEffect: true, desc: 'Gradiente metálico cromado ouro, magenta e ciano estilo Fade.' },
  { id: 51, name: 'Case Hardened Gem',   rarity: 'Legendary', pattern: 'case_hardened', primary: '#38bdf8', secondary: '#a855f7', accent: '#f59e0b', metalness: 0.92, roughness: 0.16, priceCoins: 0,    priceGold: 780,  desc: 'Aço temperado ao fogo com manchas azul-safira, violeta e ouro.' },
  { id: 52, name: 'Doppler Safira',      rarity: 'Arcane',    pattern: 'doppler_cosmic', fxVariant: 'doppler_orb', primary: '#040b24', secondary: '#1d4ed8', accent: '#38bdf8', metalness: 0.94, roughness: 0.13, priceCoins: 0,    priceGold: 1440, hasPulseEffect: true, desc: 'Especial: ondas cósmicas safira com núcleo pulsante animado.' },
  { id: 53, name: 'Marble Fade Mármore', rarity: 'Arcane',    pattern: 'marble_fade',   fxVariant: 'marble_gloss', primary: '#dc2626', secondary: '#facc15', accent: '#2563eb', metalness: 0.94, roughness: 0.14, priceCoins: 0,    priceGold: 1520, hasPearlescentEffect: true, desc: 'Marmorizado cromado tricolor em vermelho rubi, ouro e azul.' },
  { id: 54, name: 'Printstream Perolado',rarity: 'Legendary', pattern: 'printstream',   fxVariant: 'print_glint', primary: '#f8fafc', secondary: '#0f172a', accent: '#e879f9', metalness: 0.70, roughness: 0.20, priceCoins: 0,    priceGold: 840,  hasPearlescentEffect: true, desc: 'Especial: branco tático futurista com reflexo perolado dinâmico.' },
  { id: 55, name: 'Asiimov Tático',      rarity: 'Epic',      pattern: 'asiimov',       primary: '#f8fafc', secondary: '#111827', accent: '#f97316', metalness: 0.52, roughness: 0.28, priceCoins: 0,    priceGold: 360,  desc: 'Painéis angulares branco, carbono e laranja neon de alta precisão.' },
  { id: 56, name: 'Hyper Beast Fera',    rarity: 'Arcane',    pattern: 'hyper_beast',   fxVariant: 'hyper_fang', primary: '#0f172a', secondary: '#ec4899', accent: '#22d3ee', metalness: 0.65, roughness: 0.24, priceCoins: 0,    priceGold: 1320, hasPulseEffect: true, desc: 'Arte explosiva de fera psicodélica com mandíbulas e garras neon.' },
  { id: 57, name: 'Nébula Galáctica',    rarity: 'Arcane',    pattern: 'galaxy_nebula', fxVariant: 'galaxy_orbit', primary: '#060314', secondary: '#4c1d95', accent: '#22d3ee', metalness: 0.88, roughness: 0.16, priceCoins: 0,    priceGold: 1580, hasGalaxyEffect: true, hasPulseEffect: true, desc: 'Especial: nebulosa cósmica com estrelas brilhantes e aura orbital 3D!' },
  { id: 58, name: 'Fogo do Inferno',     rarity: 'Arcane',    pattern: 'hellfire_ember', fxVariant: 'hellfire_plume', primary: '#180404', secondary: '#991b1b', accent: '#ff6d00', metalness: 0.86, roughness: 0.18, priceCoins: 0,    priceGold: 1640, hasFireEffect: true, hasPulseEffect: true, desc: 'Especial: chamas incandescentes e faíscas de brasa subindo em 3D!' },
  { id: 59, name: 'Zero Absoluto Cryo',  rarity: 'Legendary', pattern: 'cryo_frost',    fxVariant: 'cryo_shards', primary: '#082f49', secondary: '#0284c7', accent: '#bae6fd', metalness: 0.88, roughness: 0.16, priceCoins: 0,    priceGold: 890,  hasIceEffect: true, desc: 'Especial: cristais de gelo 3D orbitando o cano com brilho glacial!' },
  { id: 60, name: 'Damascus Prata Real', rarity: 'Rare',      pattern: 'damascus',      primary: '#94a3b8', secondary: '#1e293b', accent: '#f1f5f9', metalness: 0.90, roughness: 0.20, priceCoins: 3400, priceGold: 165,  desc: 'Lâmina e chassi em aço damasco dobrado de alto contraste.' },
  { id: 61, name: 'Matrix Cyber Glitch', rarity: 'Legendary', pattern: 'matrix_code',   fxVariant: 'matrix_rain', primary: '#020b05', secondary: '#064e3b', accent: '#22c55e', metalness: 0.82, roughness: 0.20, priceCoins: 0,    priceGold: 760,  hasPulseEffect: true, desc: 'Especial: cascata digital verde neon com pulso cibernético ativo.' },
  { id: 62, name: 'Kitsune Neon',        rarity: 'Epic',      pattern: 'kitsune',       primary: '#1e1b4b', secondary: '#f8fafc', accent: '#f43f5e', metalness: 0.72, roughness: 0.24, priceCoins: 0,    priceGold: 390,  desc: 'Máscara Kitsune japonesa em branco, índigo e detalhes carmesim.' },
  { id: 63, name: 'Vácuo Quântico',      rarity: 'Arcane',    pattern: 'void_rift',     fxVariant: 'void_singularity', primary: '#05030d', secondary: '#3b0764', accent: '#c084fc', metalness: 0.95, roughness: 0.12, priceCoins: 0,    priceGold: 1720, hasVoidEffect: true, hasLightningEffect: true, hasDarkStormEffect: true, lightningColor: '#c084fc', desc: 'Mítica: singularidade dimensional 3D, raios violeta e Tempestade Negra!' },
  { id: 64, name: 'Bio-Reator Tóxico',   rarity: 'Epic',      pattern: 'toxic_reactor', fxVariant: 'toxic_bubbles', primary: '#09140c', secondary: '#14532d', accent: '#84cc16', metalness: 0.78, roughness: 0.22, priceCoins: 0,    priceGold: 420,  hasToxicEffect: true, hasPulseEffect: true, desc: 'Especial: células nucleares verde-ácido com partículas tóxicas flutuantes em 3D!' },
  { id: 65, name: 'Prisma Holográfico',  rarity: 'Arcane',    pattern: 'holo_prism',    fxVariant: 'holo_crystals', primary: '#0f172a', secondary: '#1e293b', accent: '#67e8f9', metalness: 0.95, roughness: 0.10, priceCoins: 0,    priceGold: 1590, hasHoloEffect: true, hasPearlescentEffect: true, desc: 'Ultra-rara: mosaico holográfico iridescente com cristais prismáticos 3D orbitais!' },
  { id: 66, name: 'Supernova Solar',     rarity: 'Arcane',    pattern: 'solar_flare_core', fxVariant: 'solar_corona', primary: '#1a0a02', secondary: '#9a3412', accent: '#fde047', metalness: 0.92, roughness: 0.14, priceCoins: 0,    priceGold: 1650, hasSolarEffect: true, hasPulseEffect: true, desc: 'Ultra-rara: núcleo solar incandescente com coroa dourada e faíscas orbitais 3D!' },
  { id: 67, name: 'Samurai Cyber-Dragão',rarity: 'Arcane',    pattern: 'cyber_samurai', fxVariant: 'samurai_katana_sparks', primary: '#09090b', secondary: '#7f1d1d', accent: '#22d3ee', metalness: 0.90, roughness: 0.16, priceCoins: 0,    priceGold: 1680, hasRgbEffect: true, hasHoloEffect: true, desc: 'Ultra-rara: armadura samurai cibernética com escamas RGB e lâminas neon!' },
  { id: 68, name: 'Tempestade Esmeralda',rarity: 'Arcane',    pattern: 'lightning_emerald', fxVariant: 'esmeralda_bioarc', primary: '#04170c', secondary: '#064e3b', accent: '#4ade80', metalness: 0.92, roughness: 0.14, priceCoins: 0,    priceGold: 1540, hasLightningEffect: true, hasToxicEffect: true, lightningColor: '#4ade80', desc: 'Ultra-rara: bio-espiral esmeralda com relâmpagos ácidos e trovão ao equipar!' },
  { id: 69, name: 'Faraó Dourado',       rarity: 'Legendary', pattern: 'pharaoh_gold',  fxVariant: 'pharaoh_scarab', primary: '#1e1b4b', secondary: '#92400e', accent: '#facc15', metalness: 0.94, roughness: 0.14, priceCoins: 0,    priceGold: 920,  hasSolarEffect: true, desc: 'Especial: ouro real e lápis-lazúli com partículas solares douradas em 3D!' },
  { id: 70, name: 'Aurora Boreal',       rarity: 'Legendary', pattern: 'aurora_borealis', fxVariant: 'aurora_ribbons', primary: '#04121f', secondary: '#065f46', accent: '#34d399', metalness: 0.88, roughness: 0.16, priceCoins: 0,    priceGold: 940,  hasIceEffect: true, hasPearlescentEffect: true, desc: 'Especial: ondas polares esmeralda e violeta com faixas glaciais 3D!' },
  { id: 71, name: 'Sangue de Demônio',   rarity: 'Arcane',    pattern: 'demon_blood',   fxVariant: 'demon_sigil', primary: '#090204', secondary: '#450a0a', accent: '#ef4444', metalness: 0.92, roughness: 0.15, priceCoins: 0,    priceGold: 1750, hasFireEffect: true, hasVoidEffect: true, hasPulseEffect: true, desc: 'Mítica: runas demoníacas rubi, brasas flamejantes e selo dimensional sombrio!' },

  // ==================== COLEÇÃO RAVEN ARTWORK & MUSICAL / NOVA GERAÇÃO (72 - 85) ====================
  { id: 72, name: 'Titânio Escovado',    rarity: 'Common',    pattern: 'brushed',       primary: '#3f4754', secondary: '#1c2129', accent: '#d97706', metalness: 0.76, roughness: 0.34, priceCoins: 680,  priceGold: 32,   desc: 'Aço titânio acetinado com filete esportivo em cobre.' },
  { id: 73, name: 'Selva Orgânica',      rarity: 'Uncommon',  pattern: 'camo_woodland', primary: '#3d5233', secondary: '#1b2616', accent: '#a3e635', metalness: 0.34, roughness: 0.54, priceCoins: 1450, priceGold: 68,   desc: 'Camuflagem orgânica suave em tons de floresta e oliva.' },
  { id: 74, name: 'Aço Carbono Azul',    rarity: 'Uncommon',  pattern: 'carbon',        primary: '#151c28', secondary: '#090d14', accent: '#38bdf8', metalness: 0.72, roughness: 0.32, priceCoins: 1550, priceGold: 74,   desc: 'Trama diagonal de carbono entrelaçado com friso safira.' },
  { id: 75, name: 'Koi Imperial',        rarity: 'Rare',      pattern: 'koi_wave',      primary: '#0a1e38', secondary: '#061224', accent: '#fb7185', metalness: 0.76, roughness: 0.26, priceCoins: 3100, priceGold: 145,  desc: 'Ilustração tradicional japonesa de carpas Koi e ondas marinhas.' },
  { id: 76, name: 'Lobo Ártico',         rarity: 'Rare',      pattern: 'arctic_wolf',   primary: '#0c1829', secondary: '#1e3a5f', accent: '#7dd3fc', metalness: 0.78, roughness: 0.25, priceCoins: 3250, priceGold: 155,  desc: 'Arte vetorial nítida de lobo glacial uivando sob a aurora.' },
  { id: 77, name: 'Batida Neon DJ',      rarity: 'Epic',      pattern: 'music_equalizer', fxVariant: 'dj_beat_rings', primary: '#0b081a', secondary: '#240b47', accent: '#22d3ee', metalness: 0.84, roughness: 0.20, priceCoins: 0,    priceGold: 410,  hasMusicEffect: true, hasPulseEffect: true, desc: 'Especial Musical: equalizador neon e ondas sonoras 3D girando ao redor da arma!' },
  { id: 78, name: 'Corvo Sombrio Raven', rarity: 'Epic',      pattern: 'raven_crest',   fxVariant: 'raven_feathers', primary: '#0c0d14', secondary: '#2c0b16', accent: '#f43f5e', metalness: 0.85, roughness: 0.22, priceCoins: 0,    priceGold: 435,  hasPulseEffect: true, desc: 'Edição Raven: brasão exclusivo do corvo alado sob luar carmesim.' },
  { id: 79, name: 'Kraken Abissal',      rarity: 'Epic',      pattern: 'kraken_abyss',  fxVariant: 'kraken_tentacles', primary: '#04121c', secondary: '#0b3545', accent: '#2dd4bf', metalness: 0.82, roughness: 0.22, priceCoins: 0,    priceGold: 445,  hasCyberMatrixEffect: true, desc: 'Arte detalhada do Kraken marinho com aura bioluminescente abissal 3D.' },
  { id: 80, name: 'Flor de Sakura',      rarity: 'Legendary', pattern: 'sakura_art',    fxVariant: 'sakura_blossom', primary: '#1f0b18', secondary: '#4d1435', accent: '#f9a8d4', metalness: 0.82, roughness: 0.21, priceCoins: 0,    priceGold: 860,  hasSakuraEffect: true, desc: 'Especial: cerejeira ilustrada em detalhes e pétalas de sakura flutuando em 3D!' },
  { id: 81, name: 'Sinfonia Estelar',    rarity: 'Legendary', pattern: 'music_symphony', fxVariant: 'symphony_clef', primary: '#110a24', secondary: '#31105e', accent: '#facc15', metalness: 0.88, roughness: 0.18, priceCoins: 0,    priceGold: 910,  hasMusicEffect: true, hasPearlescentEffect: true, desc: 'Especial Musical: partitura dourada com clave e notas musicais 3D!' },
  { id: 82, name: 'Fênix Dourada',       rarity: 'Legendary', pattern: 'golden_phoenix', fxVariant: 'phoenix_wings', primary: '#1c0804', secondary: '#6e1909', accent: '#fbbf24', metalness: 0.90, roughness: 0.17, priceCoins: 0,    priceGold: 950,  hasFireEffect: true, hasDragonAuraEffect: true, desc: 'Ilustração da Fênix renascendo com asas de fogo dourado 3D!' },
  { id: 83, name: 'Arco Voltaico Thor',  rarity: 'Arcane',    pattern: 'lightning_thor', fxVariant: 'thor_orbital', primary: '#07132b', secondary: '#14387d', accent: '#60a5fa', metalness: 0.94, roughness: 0.13, priceCoins: 0,    priceGold: 1690, hasLightningEffect: true, lightningColor: '#60a5fa', desc: 'Mítica Elétrica: anéis de plasma orbital e arcos voltaicos contínuos!' },
  { id: 84, name: 'Dragão Cibernético',  rarity: 'Arcane',    pattern: 'dragon_cyber',  fxVariant: 'cyber_dragon_helix', primary: '#090b16', secondary: '#3b0764', accent: '#22d3ee', metalness: 0.93, roughness: 0.14, priceCoins: 0,    priceGold: 1740, hasDragonAuraEffect: true, hasCyberMatrixEffect: true, desc: 'Mítica: dragão ilustrado em neon ciano com dupla hélice espiritual 3D!' },
  { id: 85, name: 'Maestro Cósmico RGB', rarity: 'Arcane',    pattern: 'music_cosmic',  fxVariant: 'cosmic_maestro_rgb', primary: '#070914', secondary: '#1e1b4b', accent: '#e879f9', metalness: 0.95, roughness: 0.12, priceCoins: 0,    priceGold: 1790, hasMusicEffect: true, hasRgbEffect: true, desc: 'Mítica Musical RGB: órbitas musicais cromáticas exclusivas em 3D!' },

  // ==================== COLEÇÃO EXCLUSIVA PASSE DE ELITE (86 - 92) ====================
  { id: 86, name: 'Carbono Âmbar (Passe)', rarity: 'Epic',      pattern: 'pass_amber_carbon', fxVariant: 'pass_amber_spark', primary: '#14171f', secondary: '#272017', accent: '#f59e0b', metalness: 0.84, roughness: 0.22, priceCoins: 0, priceGold: 0, passExclusive: true, hasPulseEffect: true, desc: 'Exclusiva do Passe de Elite: fibra de carbono forjada com filetes em ouro âmbar.' },
  { id: 87, name: 'Safira Vândalo (Passe)', rarity: 'Epic',     pattern: 'pass_sapphire_graffiti', fxVariant: 'pass_sapphire_mist', primary: '#09142b', secondary: '#1e3a8a', accent: '#38bdf8', metalness: 0.80, roughness: 0.24, priceCoins: 0, priceGold: 0, passExclusive: true, desc: 'Exclusiva do Passe de Elite: estêncil urbano em safira metálica e grafite.' },
  { id: 88, name: 'Rubi Dracônico (Passe)', rarity: 'Legendary', pattern: 'pass_dragon_ruby', fxVariant: 'pass_ruby_ember', primary: '#1a050a', secondary: '#6b0f1a', accent: '#fb7185', metalness: 0.90, roughness: 0.18, priceCoins: 0, priceGold: 0, passExclusive: true, hasFireEffect: true, desc: 'Exclusiva do Passe de Elite: escamas dracônicas rubi com brilhos de brasa.' },
  { id: 89, name: 'Cromo Neon Cyber (Passe)', rarity: 'Legendary', pattern: 'pass_cyber_chrome', fxVariant: 'pass_cyber_grid', primary: '#0b1021', secondary: '#1e1b4b', accent: '#22d3ee', metalness: 0.94, roughness: 0.14, priceCoins: 0, priceGold: 0, passExclusive: true, hasHoloEffect: true, desc: 'Exclusiva do Passe de Elite: aço cromado com trilhas holográficas ciano.' },
  { id: 90, name: 'Relíquia Imperial (Passe)', rarity: 'Arcane',  pattern: 'pass_imperial_relic', fxVariant: 'pass_imperial_sun', primary: '#181105', secondary: '#4d3209', accent: '#fde047', metalness: 0.96, roughness: 0.12, priceCoins: 0, priceGold: 0, passExclusive: true, hasSolarEffect: true, hasPearlescentEffect: true, desc: 'Exclusiva do Passe de Elite: gravura imperial em ouro 24k e coroa solar 3D.' },
  { id: 91, name: 'Vórtice Esmeralda (Passe)', rarity: 'Arcane', pattern: 'pass_emerald_vortex', fxVariant: 'pass_emerald_helix', primary: '#03170e', secondary: '#064e3b', accent: '#34d399', metalness: 0.94, roughness: 0.14, priceCoins: 0, priceGold: 0, passExclusive: true, hasToxicEffect: true, hasLightningEffect: true, lightningColor: '#34d399', desc: 'Exclusiva do Passe de Elite: vórtice esmeralda com arcos bioluminescentes únicos.' },
  { id: 92, name: 'Corvo Ápice (Passe)',    rarity: 'Arcane',    pattern: 'pass_apex_raven', fxVariant: 'pass_apex_crown', primary: '#070912', secondary: '#2d0a1a', accent: '#fbbf24', metalness: 0.96, roughness: 0.11, priceCoins: 0, priceGold: 0, passExclusive: true, hasDragonAuraEffect: true, hasLightningEffect: true, hasDarkStormEffect: true, lightningColor: '#fbbf24', desc: 'Mítica do Nível 20 do Passe: brasão supremo do Corvo Ápice com raios dourados e tempestade!' },
];

export const GLOVE_SKINS = [
  { id: 'glove_tactical_black', name: 'Luvas Táticas Padrão',    rarity: 'Common',    primary: '#1e293b', accent: '#64748b', knuckle: '#0f172a', priceCoins: 0,    priceGold: 0,    desc: 'Luvas táticas pretas padrão de combate.' },
  { id: 'glove_desert_sand',    name: 'Luvas Deserto Nomad',     rarity: 'Common',    primary: '#5c4938', accent: '#d97706', knuckle: '#3e2e20', priceCoins: 900,  priceGold: 40,   desc: 'Luvas em couro reforçado cor areia.' },
  { id: 'glove_arctic_grip',    name: 'Luvas Arctic Grip',       rarity: 'Uncommon',  primary: '#334155', accent: '#38bdf8', knuckle: '#e2e8f0', priceCoins: 1600, priceGold: 75,   desc: 'Luvas de inverno com detalhes ciano.' },
  { id: 'glove_cobalt_carbon',  name: 'Carbono Cobalto',         rarity: 'Rare',      primary: '#0f172a', accent: '#2979ff', knuckle: '#1e3a8a', priceCoins: 3200, priceGold: 140,  desc: 'Fibra de carbono azul com costura esportiva.' },
  { id: 'glove_crimson_web',    name: 'Teia Carmesim',           rarity: 'Epic',      primary: '#1c1014', accent: '#ef4444', knuckle: '#7f1d1d', priceCoins: 0,    priceGold: 340,  desc: 'Luvas vermelhas com trama escura estilo aranha.' },
  { id: 'glove_cyber_neon',     name: 'Luvas Cyber Neon',        rarity: 'Epic',      primary: '#120d26', accent: '#e040fb', knuckle: '#4c1d95', priceCoins: 0,    priceGold: 360,  desc: 'Juntas iluminadas com linhas neon roxas.' },
  { id: 'glove_emerald_viper',  name: 'Víbora Esmeralda',        rarity: 'Legendary', primary: '#0f291e', accent: '#22c55e', knuckle: '#14532d', priceCoins: 0,    priceGold: 620,  desc: 'Couro de réptil verde esmeralda com placa metálica.' },
  { id: 'glove_thunder_bolt',   name: 'Luvas Trovão Azul',       rarity: 'Arcane',    primary: '#081533', accent: '#38bdf8', knuckle: '#7dd3fc', priceCoins: 0,    priceGold: 980,  hasLightningEffect: true, desc: 'Luvas eletrizadas com emblema de raio azul.' },
  { id: 'glove_royal_gold',     name: 'Luvas Soberanas Ouro',    rarity: 'Arcane',    primary: '#1c1917', accent: '#ffd700', knuckle: '#b45309', priceCoins: 0,    priceGold: 1100, desc: 'Acabamento preto fosco com placas de ouro polido.' },
  { id: 'glove_chroma_rgb',     name: 'Luvas Chroma RGB',        rarity: 'Arcane',    primary: '#0f172a', accent: '#22d3ee', knuckle: '#020617', priceCoins: 0,    priceGold: 1220, hasRgbEffect: true, desc: 'Especial: luzes RGB dinâmicas brilhando nos punhos e dedos!' },
  { id: 'glove_dark_storm',     name: 'Luvas Tempestade Negra',  rarity: 'Arcane',    primary: '#090b16', accent: '#a855f7', knuckle: '#1e1b4b', priceCoins: 0,    priceGold: 1280, hasDarkStormEffect: true, hasLightningEffect: true, desc: 'Especial: ativa clima Tempestade Negra quando equipada!' },
  { id: 'glove_pass_carbon_amber', name: 'Luvas Carbono Âmbar (Passe)', rarity: 'Epic', pattern: 'pass_carbon_amber', primary: '#18181b', accent: '#f59e0b', knuckle: '#b45309', priceCoins: 0, priceGold: 0, passExclusive: true, desc: 'Exclusiva do Passe de Elite: protetor em carbono e placas metálicas âmbar.' },
  { id: 'glove_pass_cyber_katana', name: 'Luvas Cyber Katana (Passe)', rarity: 'Legendary', pattern: 'pass_cyber_katana', primary: '#0f172a', accent: '#22d3ee', knuckle: '#f43f5e', priceCoins: 0, priceGold: 0, passExclusive: true, desc: 'Exclusiva do Passe de Elite: juntas cibernéticas em ciano e detalhe rubi.' },
  { id: 'glove_pass_dragon_scale', name: 'Luvas Escama Dragão (Passe)', rarity: 'Arcane', pattern: 'pass_dragon_scale', primary: '#1f080d', accent: '#fbbf24', knuckle: '#9f1239', priceCoins: 0, priceGold: 0, passExclusive: true, hasLightningEffect: true, desc: 'Exclusiva do Passe de Elite: escamas dracônicas carmesim e placas douradas.' },
];

export const AGENT_SKINS = [
  // ==================== TÁTICOS CT & TR ====================
  {
    id: 'ct_default_patrol', name: 'Patrol Officer', side: 'CT', rarity: 'Common',
    archetype: 'tactical_ct', muscularity: 'standard', priceGold: 0, priceCoins: 0,
    desc: 'Operador padrão das forças contraterroristas.',
    palette: { helmet: '#2b4c7e', visor: '#4fc3f7', vest: '#1e293b', suit: '#334155', pants: '#273447', gloves: '#1e293b', gloveAccent: '#4fc3f7', skin: '#d8a682' }
  },
  {
    id: 'tr_default_raider', name: 'Sandstone Raider', side: 'TR', rarity: 'Common',
    archetype: 'tactical_tr', muscularity: 'standard', priceGold: 0, priceCoins: 0,
    desc: 'Insurgente padrão com balaclava e colete leve.',
    palette: { helmet: '#8c6d3f', visor: '#ff9800', vest: '#4e342e', suit: '#6d4c41', pants: '#4a372d', gloves: '#3e2723', gloveAccent: '#f59e0b', skin: '#cfa07b' }
  },
  {
    id: 'ct_urban_tactical', name: 'Urban Tactical', side: 'CT', rarity: 'Common',
    archetype: 'urban_swat', muscularity: 'standard', priceGold: 45, priceCoins: 1800,
    desc: 'Uniforme urbano cinza-aço de invasão rápida.',
    palette: { helmet: '#374151', visor: '#93c5fd', vest: '#1f2937', suit: '#4b5563', pants: '#374151', gloves: '#111827', gloveAccent: '#60a5fa', skin: '#d8a682' }
  },
  {
    id: 'tr_desert_shadow', name: 'Desert Shadow', side: 'TR', rarity: 'Uncommon',
    archetype: 'desert_nomad', muscularity: 'standard', priceGold: 95, priceCoins: 2900,
    desc: 'Especialista do deserto em tons ocre e carbono.',
    palette: { helmet: '#a16207', visor: '#fde047', vest: '#292524', suit: '#785c3a', pants: '#57432a', gloves: '#1c1917', gloveAccent: '#fbbf24', skin: '#c99772' }
  },
  {
    id: 'ct_cobalt_breacher', name: 'Cobalt Breacher', side: 'CT', rarity: 'Rare',
    archetype: 'cobalt_breacher', muscularity: 'athletic', priceGold: 260, priceCoins: 7500,
    desc: 'Blindagem reforçada azul cobalto para entrada tática.',
    palette: { helmet: '#1565c0', visor: '#80d8ff', vest: '#0d47a1', suit: '#1e293b', pants: '#172554', gloves: '#1e3a8a', gloveAccent: '#38bdf8', skin: '#d8a682' }
  },
  {
    id: 'tr_rust_enforcer', name: 'Rust Enforcer', side: 'TR', rarity: 'Rare',
    archetype: 'rust_enforcer', muscularity: 'athletic', priceGold: 240, priceCoins: 6800,
    desc: 'Combatente da refinaria com máscara e visor rubro.',
    palette: { helmet: '#7f1d1d', visor: '#ff5252', vest: '#450a0a', suit: '#292524', pants: '#1c1917', gloves: '#450a0a', gloveAccent: '#ef4444', skin: '#cfa07b' }
  },

  // ==================== MARVEL & DC HEROES / VILLAINS ====================
  {
    id: 'tr_deadpool', name: 'Deadpool', side: 'TR', rarity: 'Legendary',
    archetype: 'deadpool', muscularity: 'athletic', coversHands: true, priceGold: 760, priceCoins: 0,
    desc: 'Mercenário Tagarela: traje vermelho e preto com katanas nas costas e máscara expressiva.',
    palette: { helmet: '#b91c1c', visor: '#ffffff', vest: '#18181b', suit: '#dc2626', pants: '#991b1b', gloves: '#18181b', gloveAccent: '#dc2626', skin: '#d8a682' }
  },
  {
    id: 'ct_spiderman', name: 'Homem-Aranha', side: 'CT', rarity: 'Epic',
    archetype: 'spiderman', muscularity: 'athletic', coversHands: true, priceGold: 560, priceCoins: 0,
    desc: 'Herói ágil em uniforme vermelho e azul com teias desenhadas e lentes brancas.',
    palette: { helmet: '#dc2626', visor: '#ffffff', vest: '#1d4ed8', suit: '#ef4444', pants: '#1d4ed8', gloves: '#dc2626', gloveAccent: '#1d4ed8', skin: '#d8a682' }
  },
  {
    id: 'tr_symbiote', name: 'Aranha Simbionte (Preto)', side: 'TR', rarity: 'Legendary',
    archetype: 'symbiote', muscularity: 'athletic', coversHands: true, priceGold: 820, priceCoins: 0,
    desc: 'Traje simbionte negro brilhante com grande aranha branca no peito e olhos afilados.',
    palette: { helmet: '#0b0b0f', visor: '#f8fafc', vest: '#14141c', suit: '#0f0f15', pants: '#0a0a0f', gloves: '#09090d', gloveAccent: '#ffffff', skin: '#111111' }
  },
  {
    id: 'ct_batman', name: 'Batman', side: 'CT', rarity: 'Legendary',
    archetype: 'batman', muscularity: 'heavy_muscle', coversHands: true, priceGold: 880, priceCoins: 0,
    desc: 'Cavaleiro das Trevas: capuz com orelhas, capa escura, emblema no peito e cinto dourado.',
    palette: { helmet: '#18181b', visor: '#f8fafc', vest: '#27272a', suit: '#3f3f46', pants: '#27272a', gloves: '#18181b', gloveAccent: '#eab308', skin: '#d8a682' }
  },
  {
    id: 'ct_superman', name: 'Superman', side: 'CT', rarity: 'Legendary',
    archetype: 'superman', muscularity: 'heavy_muscle', priceGold: 900, priceCoins: 0,
    desc: 'Homem de Aço: musculatura atlética, brasão S no peito, capa vermelha e cinto dourado.',
    palette: { helmet: '#1e1b18', visor: '#38bdf8', vest: '#b91c1c', suit: '#1d4ed8', pants: '#1e40af', gloves: '#1d4ed8', gloveAccent: '#eab308', skin: '#e2b28e' }
  },
  {
    id: 'tr_hulk', name: 'Hulk (Colosso)', side: 'TR', rarity: 'Arcane',
    archetype: 'hulk', muscularity: 'hulk', coversHands: true, priceGold: 1380, priceCoins: 0,
    desc: 'Gigante Esmeralda (~1.98m): trapézio elevado, peitoral largo, bíceps e abdômen esculpidos e bermuda roxa.',
    palette: { helmet: '#142616', visor: '#dcfce7', vest: '#2e7d32', suit: '#388e3c', pants: '#6d28d9', gloves: '#2e7d32', gloveAccent: '#86efac', skin: '#388e3c' }
  },
  {
    id: 'ct_ironman', name: 'Homem de Ferro', side: 'CT', rarity: 'Arcane',
    archetype: 'ironman', muscularity: 'athletic', coversHands: true, priceGold: 1320, priceCoins: 0,
    desc: 'Armadura metálica vermelho e ouro com Reator Arc ciano luminoso no tórax.',
    palette: { helmet: '#b91c1c', visor: '#38bdf8', vest: '#facc15', suit: '#991b1b', pants: '#991b1b', gloves: '#b91c1c', gloveAccent: '#38bdf8', skin: '#d8a682' }
  },
  {
    id: 'ct_flash', name: 'Flash', side: 'CT', rarity: 'Epic',
    archetype: 'flash', muscularity: 'athletic', coversHands: true, priceGold: 540, priceCoins: 0,
    desc: 'Velocista Escarlate com asas douradas no capuz e emblema de raio no peito.',
    palette: { helmet: '#dc2626', visor: '#fef08a', vest: '#facc15', suit: '#b91c1c', pants: '#b91c1c', gloves: '#dc2626', gloveAccent: '#facc15', skin: '#e2b28e' }
  },
  {
    id: 'tr_joker', name: 'Coringa (Príncipe)', side: 'TR', rarity: 'Epic',
    archetype: 'joker', muscularity: 'standard', priceGold: 520, priceCoins: 0,
    desc: 'Vilão de terno roxo, colete verde, cabelos verdes e maquiagem clássica.',
    palette: { helmet: '#16a34a', visor: '#fef08a', vest: '#15803d', suit: '#6b21a8', pants: '#581c87', gloves: '#581c87', gloveAccent: '#22c55e', skin: '#f1f5f9' }
  },
  {
    id: 'tr_deathstroke', name: 'Exterminador (Slade)', side: 'TR', rarity: 'Rare',
    archetype: 'deathstroke', muscularity: 'heavy_muscle', priceGold: 340, priceCoins: 8500,
    desc: 'Armadura tática laranja e grafite com máscara bicolor e espada tática nas costas.',
    palette: { helmet: '#ea580c', visor: '#111827', vest: '#1e293b', suit: '#334155', pants: '#1e293b', gloves: '#ea580c', gloveAccent: '#f97316', skin: '#d8a682' }
  },
  {
    id: 'tr_terminator_t800', name: 'Exterminador (T-800)', side: 'TR', rarity: 'Arcane',
    archetype: 't800', muscularity: 'heavy_muscle', priceGold: 1290, priceCoins: 0,
    desc: 'Ciborgue implacável: jaqueta de couro preta com zíperes, calça preta, botas pesadas e rosto danificado com metal cromado e olho vermelho.',
    palette: { helmet: '#18181b', visor: '#ff1744', vest: '#09090b', suit: '#111114', pants: '#09090b', gloves: '#111114', gloveAccent: '#cbd5e1', skin: '#cfa07b' }
  },

  // ==================== TEMAS ESPECIAIS SOLICITADOS ====================
  {
    id: 'tr_saw', name: 'Billy (Jogos Mortais)', side: 'TR', rarity: 'Epic',
    archetype: 'saw', muscularity: 'standard', coversHands: true, priceGold: 580, priceCoins: 0,
    desc: 'Terno preto elegante, camisa branca, gravata borboleta vermelha e máscara com espirais.',
    palette: { helmet: '#111115', visor: '#dc2626', vest: '#18181b', suit: '#141418', pants: '#0f0f13', gloves: '#f1f5f9', gloveAccent: '#ef4444', skin: '#f8fafc' }
  },
  {
    id: 'tr_lacasa', name: 'Assaltante (La Casa de Papel)', side: 'TR', rarity: 'Rare',
    archetype: 'lacasa', muscularity: 'standard', priceGold: 320, priceCoins: 7800,
    desc: 'Macacão vermelho com capuz e a clássica máscara branca de bigode curvado.',
    palette: { helmet: '#dc2626', visor: '#1e293b', vest: '#18181b', suit: '#dc2626', pants: '#b91c1c', gloves: '#18181b', gloveAccent: '#ef4444', skin: '#f8fafc' }
  },
  {
    id: 'ct_mario', name: 'Super Mario', side: 'CT', rarity: 'Rare',
    archetype: 'mario', muscularity: 'standard', priceGold: 350, priceCoins: 8200,
    desc: 'Boné vermelho com emblema M, macacão azul com botões dourados, bigode e luvas brancas.',
    palette: { helmet: '#dc2626', visor: '#38bdf8', vest: '#1d4ed8', suit: '#dc2626', pants: '#1d4ed8', gloves: '#f8fafc', gloveAccent: '#facc15', skin: '#e8b896' }
  },
  {
    id: 'ct_chaves', name: 'Chaves (Vila)', side: 'CT', rarity: 'Rare',
    archetype: 'chaves', muscularity: 'standard', priceGold: 310, priceCoins: 7400,
    desc: 'Gorro xadrez com abas, camiseta listrada clássica, suspensórios laranja e tênis de pano.',
    palette: { helmet: '#3f6212', visor: '#d97706', vest: '#ea580c', suit: '#d6c3a5', pants: '#5c4028', gloves: '#9a7b5c', gloveAccent: '#ea580c', skin: '#e6b892' }
  },
  {
    id: 'tr_pennywise', name: 'Palhaço IT (A Coisa)', side: 'TR', rarity: 'Legendary',
    archetype: 'pennywise', muscularity: 'athletic', coversHands: true, priceGold: 860, priceCoins: 0,
    desc: 'Palhaço macabro vitoriano com gola plissada, pompons vermelhos, maquiagem branca, testa alta e cabelo ruivo lateral.',
    palette: { helmet: '#dc2626', visor: '#f59e0b', vest: '#94a3b8', suit: '#cbd5e1', pants: '#94a3b8', gloves: '#f8fafc', gloveAccent: '#dc2626', skin: '#f8fafc' }
  },

  // ==================== NOVAS SKINS: DINOSSAURO, PROFISSÕES & HOMEM DE PRETO ====================
  {
    id: 'tr_dinossauro', name: 'Dinossauro Predador', side: 'TR', rarity: 'Arcane',
    archetype: 'dinossauro', muscularity: 'heavy_muscle', coversHands: true, priceGold: 1350, priceCoins: 0,
    desc: 'Predador pré-histórico completo com focinho 3D, dentes afiados, placas dorsais, garras e rabo longo articulado.',
    palette: { helmet: '#14532d', visor: '#f59e0b', vest: '#bef264', suit: '#15803d', pants: '#166534', gloves: '#14532d', gloveAccent: '#facc15', skin: '#15803d', belly: '#d9f99d' }
  },
  {
    id: 'ct_pedreiro', name: 'Pedreiro (Obra)', side: 'CT', rarity: 'Rare',
    archetype: 'pedreiro', muscularity: 'athletic', priceGold: 230, priceCoins: 6400,
    desc: 'Capacete amarelo com óculos, colete refletivo laranja, cinto com martelo e colher de pedreiro e botina de obra.',
    palette: { helmet: '#facc15', visor: '#38bdf8', vest: '#ea580c', suit: '#2563eb', pants: '#475569', gloves: '#92400e', gloveAccent: '#facc15', skin: '#c9916b' }
  },
  {
    id: 'ct_mecanico', name: 'Mecânico de Oficina', side: 'CT', rarity: 'Uncommon',
    archetype: 'mecanico', muscularity: 'athletic', priceGold: 120, priceCoins: 3500,
    desc: 'Macacão azul manchado de graxa, boné de oficina, luvas nitrílicas e chave inglesa cromada no cinto.',
    palette: { helmet: '#1e3a8a', visor: '#38bdf8', vest: '#0f172a', suit: '#1d4ed8', pants: '#1e3a8a', gloves: '#18181b', gloveAccent: '#f97316', skin: '#d4a37f' }
  },
  {
    id: 'tr_lenhador', name: 'Lenhador Bruto', side: 'TR', rarity: 'Rare',
    archetype: 'lenhador', muscularity: 'heavy_muscle', priceGold: 290, priceCoins: 7600,
    desc: 'Camisa flanela xadrez vermelha, barba cheia 3D, gorro de lã, suspensórios de couro e machado nas costas.',
    palette: { helmet: '#b91c1c', visor: '#1c1917', vest: '#451a03', suit: '#dc2626', pants: '#1e3a8a', gloves: '#78350f', gloveAccent: '#d97706', skin: '#d8a682' }
  },
  {
    id: 'ct_homem_de_preto', name: 'Homem de Preto (Terno)', side: 'CT', rarity: 'Epic',
    archetype: 'homem_de_preto', muscularity: 'athletic', priceGold: 590, priceCoins: 0,
    desc: 'Agente secreto em terno preto sob medida, gravata slim, camisa branca, ponto eletrônico e óculos escuros.',
    palette: { helmet: '#09090b', visor: '#020617', vest: '#09090b', suit: '#111827', pants: '#09090b', gloves: '#111827', gloveAccent: '#e2e8f0', skin: '#e0b08d' }
  },
  // ==================== PERSONAGENS EXCLUSIVOS PASSE DE ELITE ====================
  {
    id: 'ct_valkyrie_prime', name: 'Valquíria Prime (Passe)', side: 'CT', rarity: 'Legendary',
    archetype: 'valkyrie_prime', muscularity: 'athletic', passExclusive: true, priceGold: 0, priceCoins: 0,
    desc: 'Exclusivo Passe de Elite: exoesqueleto branco-titânio com ombreiras aladas e visor holográfico ciano.',
    palette: { helmet: '#e2e8f0', visor: '#38bdf8', vest: '#0f172a', suit: '#f1f5f9', pants: '#1e293b', gloves: '#0f172a', gloveAccent: '#38bdf8', skin: '#e2b28e' }
  },
  {
    id: 'tr_oni_samurai', name: 'Oni Samurai (Passe)', side: 'TR', rarity: 'Arcane',
    archetype: 'oni_samurai', muscularity: 'athletic', coversHands: true, passExclusive: true, priceGold: 0, priceCoins: 0,
    desc: 'Exclusivo Passe de Elite: armadura samurai cibernética vermelha, máscara Oni dourada e katana nas costas.',
    palette: { helmet: '#991b1b', visor: '#22d3ee', vest: '#18181b', suit: '#7f1d1d', pants: '#18181b', gloves: '#18181b', gloveAccent: '#fbbf24', skin: '#cfa07b' }
  },
  {
    id: 'ct_phantom_specter', name: 'Phantom Specter (Passe)', side: 'CT', rarity: 'Arcane',
    archetype: 'phantom_specter', muscularity: 'athletic', coversHands: true, passExclusive: true, priceGold: 0, priceCoins: 0,
    desc: 'Exclusivo Nível 20 do Passe: manto tático preto e ouro com capuz blindado e máscara luminosa âmbar.',
    palette: { helmet: '#09090b', visor: '#fbbf24', vest: '#1c1917', suit: '#111827', pants: '#09090b', gloves: '#09090b', gloveAccent: '#fbbf24', skin: '#d8a682' }
  },
];

export const TEAM_KITS = [
  {
    id: 'kit_avengers_ct',
    name: 'Kit Heróis Marvel (CT)',
    side: 'CT',
    rarity: 'Arcane',
    priceGold: 1650,
    priceCoins: 0,
    agentId: 'ct_ironman',
    gloveId: 'glove_thunder_bolt',
    weaponSkinId: 41,
    desc: 'Conjunto completo CT: Homem de Ferro + Luvas Trovão Azul + Skin Tempestade Raijin (com raios e trovão).',
  },
  {
    id: 'kit_justice_ct',
    name: 'Kit Cavaleiro & Aço (CT)',
    side: 'CT',
    rarity: 'Legendary',
    priceGold: 1200,
    priceCoins: 0,
    agentId: 'ct_batman',
    gloveId: 'glove_royal_gold',
    weaponSkinId: 38,
    desc: 'Conjunto CT: Batman + Luvas Soberanas Ouro + Skin Aurelia Sovereign.',
  },
  {
    id: 'kit_colosso_tr',
    name: 'Kit Colosso & Fúria (TR)',
    side: 'TR',
    rarity: 'Arcane',
    priceGold: 1680,
    priceCoins: 0,
    agentId: 'tr_hulk',
    gloveId: 'glove_emerald_viper',
    weaponSkinId: 42,
    desc: 'Conjunto TR: Hulk Musculoso + Luvas Víbora Esmeralda + Skin Voltarc Zeus (raios e trovão).',
  },
  {
    id: 'kit_rgb_pro',
    name: 'Kit Neon Chroma RGB (CT)',
    side: 'CT',
    rarity: 'Arcane',
    priceGold: 1750,
    priceCoins: 0,
    agentId: 'ct_cobalt_breacher',
    gloveId: 'glove_chroma_rgb',
    weaponSkinId: 46,
    desc: 'Conjunto RGB: Cobalt Breacher + Luvas Chroma RGB + Skin Omega Chroma RGB animada.',
  },
  {
    id: 'kit_storm_tr',
    name: 'Kit Tempestade Negra (TR)',
    side: 'TR',
    rarity: 'Arcane',
    priceGold: 1850,
    priceCoins: 0,
    agentId: 'tr_symbiote',
    gloveId: 'glove_dark_storm',
    weaponSkinId: 47,
    desc: 'Conjunto Clima Mítico: Aranha Simbionte + Luvas Tempestade Negra + Skin Tempestade Sombria!',
  },
  {
    id: 'kit_heist_tr',
    name: 'Kit Assalto & Terror (TR)',
    side: 'TR',
    rarity: 'Epic',
    priceGold: 740,
    priceCoins: 0,
    agentId: 'tr_lacasa',
    gloveId: 'glove_crimson_web',
    weaponSkinId: 19,
    desc: 'Conjunto TR: Assaltante La Casa de Papel + Luvas Teia Carmesim + Skin Crimson Stripe.',
  },
  {
    id: 'kit_nostalgia_ct',
    name: 'Kit Clássicos da Vila (CT)',
    side: 'CT',
    rarity: 'Rare',
    priceGold: 520,
    priceCoins: 11000,
    agentId: 'ct_chaves',
    gloveId: 'glove_desert_sand',
    weaponSkinId: 12,
    desc: 'Conjunto CT divertido: Chaves + Luvas Deserto Nomad + Skin Copper Pipe.',
  },
];

export const DAILY_CRATE_CONFIG = {
  id: 'case_daily_24h',
  name: 'Recompensa Diária 24h',
  subtitle: 'Resgate grátis a cada 24 horas: Gold, Coins ou skins de armas, luvas e operadores!',
  cooldownMs: 24 * 60 * 60 * 1000,
  dropRates: { Coins: 0.30, Common: 0.24, Uncommon: 0.20, Rare: 0.14, Epic: 0.07, Legendary: 0.035, Arcane: 0.015 },
};

export const SHOP_CASES = [
  // --- CAIXAS DE SKIN DE ARMA (ORIGINAIS + NOVAS) ---
  {
    id: 'case_origin_sand',
    name: 'Origin Sand Box',
    subtitle: 'Camuflagens e padrões táticos clássicos para todas as armas.',
    currency: 'SilverCoins',
    cost: 1200,
    statTrackChance: 0.14,
    dropRates: { Coins: 0.08, Common: 0.42, Uncommon: 0.26, Rare: 0.14, Epic: 0.06, Legendary: 0.03, Arcane: 0.01 },
    poolType: 'weapons',
  },
  {
    id: 'case_pistols_street',
    name: 'Caixa Pistolas & SMGs',
    subtitle: 'Focada em Desert Eagle, USP-S, G22, MP7 e P90 com custo acessível.',
    currency: 'SilverCoins',
    cost: 950,
    statTrackChance: 0.16,
    dropRates: { Coins: 0.06, Common: 0.36, Uncommon: 0.30, Rare: 0.18, Epic: 0.07, Legendary: 0.02, Arcane: 0.01 },
    poolType: 'weapons',
    weaponFilter: ['deagle', 'usp', 'g22', 'mp7', 'p90'],
  },
  {
    id: 'case_syndicate_cyber',
    name: 'Syndicate Cyber Case',
    subtitle: 'Carbono, neon e padrões de alta voltagem.',
    currency: 'Gold',
    cost: 90,
    statTrackChance: 0.20,
    dropRates: { Coins: 0.05, Common: 0.20, Uncommon: 0.24, Rare: 0.22, Epic: 0.16, Legendary: 0.08, Arcane: 0.05 },
    poolType: 'weapons',
  },
  {
    id: 'case_sniper_elite',
    name: 'Caixa Precisão & Rifles',
    subtitle: 'Exclusiva para AWM, AKR, M4A1-S e M16 de alto calibre.',
    currency: 'Gold',
    cost: 165,
    statTrackChance: 0.25,
    dropRates: { Coins: 0.04, Common: 0.10, Uncommon: 0.20, Rare: 0.28, Epic: 0.22, Legendary: 0.11, Arcane: 0.05 },
    poolType: 'weapons',
    weaponFilter: ['awm', 'akr', 'm4a1', 'm16'],
  },
  {
    id: 'case_rgb_chroma',
    name: 'Caixa Chroma RGB',
    subtitle: 'Alta chance de skins e luvas especiais com LUZES RGB animadas!',
    currency: 'Gold',
    cost: 360,
    statTrackChance: 0.28,
    dropRates: { Coins: 0.04, Common: 0.05, Uncommon: 0.10, Rare: 0.18, Epic: 0.28, Legendary: 0.20, Arcane: 0.15 },
    poolType: 'rgb_mix',
  },
  {
    id: 'case_thunder_arcane',
    name: 'Caixa Trovão & Arcane',
    subtitle: 'Inclui as skins ultra-raras com animação de RAIOS e som de TROVÃO ao equipar!',
    currency: 'Gold',
    cost: 320,
    statTrackChance: 0.30,
    dropRates: { Coins: 0.04, Common: 0.06, Uncommon: 0.12, Rare: 0.22, Epic: 0.24, Legendary: 0.18, Arcane: 0.14 },
    poolType: 'weapons',
  },
  {
    id: 'case_dark_storm',
    name: 'Caixa Tempestade Negra',
    subtitle: 'Coleção sombria com chance elevada de skins de CLIMA Tempestade Negra e Raios!',
    currency: 'Gold',
    cost: 440,
    statTrackChance: 0.32,
    dropRates: { Coins: 0.03, Common: 0.04, Uncommon: 0.08, Rare: 0.15, Epic: 0.22, Legendary: 0.24, Arcane: 0.24 },
    poolType: 'storm_mix',
  },
  {
    id: 'case_knife_vault',
    name: 'Cofre de Facas Elite',
    subtitle: '100% Facas (Karambit, Butterfly e M9 Bayonet) com alta raridade!',
    currency: 'Gold',
    cost: 560,
    statTrackChance: 0.35,
    dropRates: { Coins: 0.0, Common: 0.0, Uncommon: 0.10, Rare: 0.24, Epic: 0.30, Legendary: 0.22, Arcane: 0.14 },
    poolType: 'weapons',
    weaponFilter: ['karambit', 'butterfly', 'm9', 'm9_bayonet', 'flip_knife', 'huntsman', 'bowie'],
  },
  {
    id: 'case_symphony_legends',
    name: 'Caixa Sinfonia & Lendas',
    subtitle: 'Inclui skins Musicais com Notas 3D, Flor de Sakura, Fênix Dourada, Raven e Dragão Cibernético!',
    currency: 'Gold',
    cost: 380,
    statTrackChance: 0.30,
    dropRates: { Coins: 0.03, Common: 0.0, Uncommon: 0.10, Rare: 0.22, Epic: 0.28, Legendary: 0.22, Arcane: 0.15 },
    poolType: 'symphony_mix',
  },

  // --- CAIXAS DE PERSONAGENS & HERÓIS ---
  {
    id: 'case_agents_pop',
    name: 'Caixa Clássicos & Assalto',
    subtitle: 'Operadores táticos, Mecânico, Pedreiro, Lenhador, La Casa de Papel, Chaves, Mario e Jogos Mortais.',
    currency: 'SilverCoins',
    cost: 2200,
    statTrackChance: 0,
    dropRates: { Coins: 0.10, Common: 0.24, Uncommon: 0.24, Rare: 0.26, Epic: 0.12, Legendary: 0.03, Arcane: 0.01 },
    poolType: 'agents',
  },
  {
    id: 'case_profissoes_crew',
    name: 'Caixa Profissões & Terno',
    subtitle: 'Focada em Pedreiro, Mecânico, Lenhador e Homem de Preto (Terno) com chance alta!',
    currency: 'SilverCoins',
    cost: 2600,
    statTrackChance: 0,
    dropRates: { Coins: 0.08, Common: 0.12, Uncommon: 0.30, Rare: 0.30, Epic: 0.17, Legendary: 0.03, Arcane: 0.0 },
    poolType: 'agents',
    agentFilter: ['ct_mecanico', 'ct_pedreiro', 'tr_lenhador', 'ct_homem_de_preto', 'ct_urban_tactical', 'tr_desert_shadow'],
  },
  {
    id: 'case_criaturas_it',
    name: 'Caixa Dinossauro & IT',
    subtitle: 'Especial para dropar Dinossauro Predador, Palhaço IT (A Coisa), Homem de Preto e Lenhador!',
    currency: 'Gold',
    cost: 280,
    statTrackChance: 0,
    dropRates: { Coins: 0.04, Common: 0.0, Uncommon: 0.12, Rare: 0.22, Epic: 0.24, Legendary: 0.24, Arcane: 0.14 },
    poolType: 'agents',
    agentFilter: ['tr_dinossauro', 'tr_pennywise', 'tr_terminator_t800', 'ct_homem_de_preto', 'tr_lenhador', 'ct_pedreiro', 'tr_saw', 'tr_hulk'],
  },
  {
    id: 'case_heroes_legends',
    name: 'Caixa Heróis & Lendas',
    subtitle: 'Dinossauro, Palhaço IT, Hulk, Homem de Preto, Batman, Superman, Homem-Aranha, Deadpool e Homem de Ferro!',
    currency: 'Gold',
    cost: 240,
    statTrackChance: 0,
    dropRates: { Coins: 0.05, Common: 0.05, Uncommon: 0.10, Rare: 0.20, Epic: 0.25, Legendary: 0.22, Arcane: 0.13 },
    poolType: 'agents',
  },

  // --- CAIXA DE LUVAS & CAIXA MISTA ---
  {
    id: 'case_gloves_pro',
    name: 'Caixa de Luvas Táticas',
    subtitle: 'Desbloqueie luvas 3D raras, RGB e Tempestade Negra para combate.',
    currency: 'Gold',
    cost: 190,
    statTrackChance: 0,
    dropRates: { Coins: 0.08, Common: 0.22, Uncommon: 0.20, Rare: 0.20, Epic: 0.15, Legendary: 0.09, Arcane: 0.06 },
    poolType: 'gloves',
  },
  {
    id: 'case_mega_arsenal',
    name: 'Mega Caixa Arsenal (Coins)',
    subtitle: 'Caixa mista comprada com Coins: pode dropar Armas, Luvas ou Roupas de Operador!',
    currency: 'SilverCoins',
    cost: 3400,
    statTrackChance: 0.18,
    dropRates: { Coins: 0.05, Common: 0.22, Uncommon: 0.26, Rare: 0.24, Epic: 0.14, Legendary: 0.06, Arcane: 0.03 },
    poolType: 'daily_mix',
  },
];

export const RANKS_17 = [
  { index: 0,  title: 'Bronze 1',   tag: 'B1',  minXp: 0,     color: '#cd7f32', tier: 'bronze',   pips: 1, rewardCoins: 250,  rewardGold: 10 },
  { index: 1,  title: 'Bronze 2',   tag: 'B2',  minXp: 450,   color: '#cd7f32', tier: 'bronze',   pips: 2, rewardCoins: 350,  rewardGold: 15 },
  { index: 2,  title: 'Bronze 3',   tag: 'B3',  minXp: 1050,  color: '#d98c45', tier: 'bronze',   pips: 3, rewardCoins: 500,  rewardGold: 20 },
  { index: 3,  title: 'Prata 1',    tag: 'P1',  minXp: 1800,  color: '#cbd5e1', tier: 'silver',   pips: 1, rewardCoins: 650,  rewardGold: 25 },
  { index: 4,  title: 'Prata 2',    tag: 'P2',  minXp: 2800,  color: '#cbd5e1', tier: 'silver',   pips: 2, rewardCoins: 800,  rewardGold: 30 },
  { index: 5,  title: 'Prata 3',    tag: 'P3',  minXp: 4000,  color: '#e2e8f0', tier: 'silver',   pips: 3, rewardCoins: 1000, rewardGold: 40 },
  { index: 6,  title: 'Ouro 1',     tag: 'O1',  minXp: 5500,  color: '#facc15', tier: 'gold',     pips: 1, rewardCoins: 1200, rewardGold: 50 },
  { index: 7,  title: 'Ouro 2',     tag: 'O2',  minXp: 7400,  color: '#facc15', tier: 'gold',     pips: 2, rewardCoins: 1450, rewardGold: 65 },
  { index: 8,  title: 'Ouro 3',     tag: 'O3',  minXp: 9800,  color: '#fde047', tier: 'gold',     pips: 3, rewardCoins: 1750, rewardGold: 80 },
  { index: 9,  title: 'Platina 1',  tag: 'PL1', minXp: 12600, color: '#38bdf8', tier: 'platinum', pips: 1, rewardCoins: 2100, rewardGold: 95 },
  { index: 10, title: 'Platina 2',  tag: 'PL2', minXp: 15800, color: '#38bdf8', tier: 'platinum', pips: 2, rewardCoins: 2500, rewardGold: 115 },
  { index: 11, title: 'Platina 3',  tag: 'PL3', minXp: 19500, color: '#60a5fa', tier: 'platinum', pips: 3, rewardCoins: 3000, rewardGold: 135 },
  { index: 12, title: 'Diamante 1', tag: 'D1',  minXp: 24000, color: '#a855f7', tier: 'diamond',  pips: 1, rewardCoins: 3600, rewardGold: 160 },
  { index: 13, title: 'Diamante 2', tag: 'D2',  minXp: 29000, color: '#a855f7', tier: 'diamond',  pips: 2, rewardCoins: 4200, rewardGold: 190 },
  { index: 14, title: 'Diamante 3', tag: 'D3',  minXp: 35000, color: '#c084fc', tier: 'diamond',  pips: 3, rewardCoins: 5000, rewardGold: 225 },
  { index: 15, title: 'Mestre 1',   tag: 'M1',  minXp: 42000, color: '#ef4444', tier: 'master',   pips: 1, rewardCoins: 6500, rewardGold: 280 },
  { index: 16, title: 'Mestre 2',   tag: 'M2',  minXp: 52000, color: '#fbbf24', tier: 'legend',   pips: 2, rewardCoins: 9000, rewardGold: 400 },
];

export function rollRarity(dropRates) {
  const entries = Object.entries(dropRates);
  const totalWeight = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = Math.random() * totalWeight;
  for (const [rarity, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return rarity;
  }
  return entries[0][0];
}

export function openCase(caseObj, weaponSkins = SKINS_CATALOG_40, agentSkins = AGENT_SKINS, weaponPool = WEAPON_LIST_FOR_SKINS, glovePool = GLOVE_SKINS) {
  const rolledRarity = rollRarity(caseObj.dropRates);
  const purchasableWeaponSkins = weaponSkins.filter((s) => s.id > 0 && !s.passExclusive);
  const purchasableAgents = agentSkins.filter((a) => !a.passExclusive && (a.priceCoins > 0 || a.priceGold > 0));
  const purchasableGloves = glovePool.filter((g) => !g.passExclusive && (g.priceCoins > 0 || g.priceGold > 0));

  if (rolledRarity === 'Coins') {
    const isDaily = caseObj.id === 'case_daily_24h';
    const silverAmt = isDaily ? (650 + Math.floor(Math.random() * 850)) : (400 + Math.floor(Math.random() * 700));
    const goldAmt = isDaily ? (35 + Math.floor(Math.random() * 55)) : (Math.random() < 0.35 ? (15 + Math.floor(Math.random() * 25)) : 0);
    return {
      itemCategory: 'coins_bundle',
      rarity: goldAmt > 0 ? 'Rare' : 'Common',
      silver: silverAmt,
      gold: goldAmt,
      item: {
        name: goldAmt > 0 ? `+${silverAmt} Coins & +${goldAmt} Gold` : `+${silverAmt} Coins`,
        primary: '#f59e0b',
        secondary: '#b45309',
        accent: '#fde047',
      },
    };
  }

  let effectivePoolType = caseObj.poolType;
  if (effectivePoolType === 'daily_mix') {
    const r = Math.random();
    effectivePoolType = r < 0.55 ? 'weapons' : r < 0.80 ? 'gloves' : 'agents';
  } else if (effectivePoolType === 'rgb_mix') {
    if (Math.random() < 0.25 && (rolledRarity === 'Arcane' || rolledRarity === 'Epic')) {
      const rgbGlove = purchasableGloves.find((g) => g.hasRgbEffect) || purchasableGloves[0];
      return { itemCategory: 'glove_skin', rarity: rgbGlove.rarity, item: rgbGlove, weaponId: null, statTrack: false };
    }
    const rgbSkins = purchasableWeaponSkins.filter((s) => s.hasRgbEffect || s.hasPearlescentEffect || s.hasGalaxyEffect || s.hasHoloEffect || s.hasMusicEffect || s.pattern === 'cyber_lines' || s.pattern === 'circuit');
    const cands = rgbSkins.filter((s) => s.rarity === rolledRarity);
    const chosenSkin = (cands.length ? cands : rgbSkins)[Math.floor(Math.random() * (cands.length ? cands.length : rgbSkins.length))];
    const chosenWeapon = weaponPool[Math.floor(Math.random() * weaponPool.length)];
    return {
      itemCategory: 'weapon_skin',
      rarity: chosenSkin.rarity,
      item: chosenSkin,
      weaponId: chosenWeapon.id,
      weaponName: chosenWeapon.name,
      statTrack: Math.random() < (caseObj.statTrackChance || 0.2),
    };
  } else if (effectivePoolType === 'symphony_mix') {
    const symSkins = purchasableWeaponSkins.filter((s) => s.id >= 75 || s.hasMusicEffect || s.hasSakuraEffect || s.hasDragonAuraEffect || s.hasCyberMatrixEffect);
    const cands = symSkins.filter((s) => s.rarity === rolledRarity);
    const pool = cands.length ? cands : symSkins;
    const chosenSkin = pool[Math.floor(Math.random() * pool.length)];
    const chosenWeapon = weaponPool[Math.floor(Math.random() * weaponPool.length)];
    return {
      itemCategory: 'weapon_skin',
      rarity: chosenSkin.rarity,
      item: chosenSkin,
      weaponId: chosenWeapon.id,
      weaponName: chosenWeapon.name,
      statTrack: Math.random() < (caseObj.statTrackChance || 0.28),
    };
  } else if (effectivePoolType === 'storm_mix') {
    if (Math.random() < 0.22 && rolledRarity === 'Arcane') {
      const stormGlove = purchasableGloves.find((g) => g.hasDarkStormEffect) || purchasableGloves[0];
      return { itemCategory: 'glove_skin', rarity: stormGlove.rarity, item: stormGlove, weaponId: null, statTrack: false };
    }
    const stormSkins = purchasableWeaponSkins.filter((s) => s.hasDarkStormEffect || s.hasLightningEffect || s.hasVoidEffect || s.hasFireEffect || s.hasIceEffect || s.hasSolarEffect || s.hasToxicEffect || s.hasDragonAuraEffect || s.pattern === 'eclipse');
    const cands = stormSkins.filter((s) => s.rarity === rolledRarity);
    const pool = cands.length ? cands : stormSkins;
    const chosenSkin = pool[Math.floor(Math.random() * pool.length)];
    const chosenWeapon = weaponPool[Math.floor(Math.random() * weaponPool.length)];
    return {
      itemCategory: 'weapon_skin',
      rarity: chosenSkin.rarity,
      item: chosenSkin,
      weaponId: chosenWeapon.id,
      weaponName: chosenWeapon.name,
      statTrack: Math.random() < (caseObj.statTrackChance || 0.25),
    };
  }

  if (effectivePoolType === 'agents') {
    const filteredAgents = Array.isArray(caseObj.agentFilter) && caseObj.agentFilter.length
      ? purchasableAgents.filter((a) => caseObj.agentFilter.includes(a.id))
      : purchasableAgents;
    const pool = filteredAgents.length ? filteredAgents : purchasableAgents;
    let candidates = pool.filter((a) => a.rarity === rolledRarity);
    if (!candidates.length) candidates = pool;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    return {
      itemCategory: 'agent_skin',
      rarity: chosen.rarity,
      item: chosen,
      weaponId: null,
      statTrack: false,
    };
  }

  if (effectivePoolType === 'gloves') {
    let candidates = purchasableGloves.filter((g) => g.rarity === rolledRarity);
    if (!candidates.length) candidates = purchasableGloves;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    return {
      itemCategory: 'glove_skin',
      rarity: chosen.rarity,
      item: chosen,
      weaponId: null,
      statTrack: false,
    };
  }

  const filteredWeapons = Array.isArray(caseObj.weaponFilter) && caseObj.weaponFilter.length
    ? weaponPool.filter((w) => caseObj.weaponFilter.includes(w.id))
    : weaponPool;
  let candidates = purchasableWeaponSkins.filter((w) => w.rarity === rolledRarity);
  if (!candidates.length) candidates = purchasableWeaponSkins;
  const chosenSkin = candidates[Math.floor(Math.random() * candidates.length)];
  const chosenWeapon = filteredWeapons[Math.floor(Math.random() * filteredWeapons.length)];
  const statTrack = Math.random() < (caseObj.statTrackChance || 0);

  return {
    itemCategory: 'weapon_skin',
    rarity: chosenSkin.rarity,
    item: chosenSkin,
    weaponId: chosenWeapon.id,
    weaponName: chosenWeapon.name,
    statTrack,
  };
}
