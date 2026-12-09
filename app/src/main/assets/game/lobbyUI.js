import {
  RARITY_CONFIG,
  WEAPON_LIST_FOR_SKINS,
  SKINS_CATALOG_40,
  GLOVE_SKINS,
  AGENT_SKINS,
  TEAM_KITS,
  DAILY_CRATE_CONFIG,
  SHOP_CASES,
  RANKS_17,
  openCase,
} from './skinsData.js';
import { MAPS_META, renderMapPreviewCanvas } from './map.js';
import {
  getWeaponPreviewUrl,
  getGlovePreviewUrl,
  getAgentPreviewUrl,
  getCasePreviewUrl,
  getKitPreviewUrl,
  buildFallbackGradientUrl,
  clearPreviewQueue,
  bindLazyPreview,
} from './preview3d.js';
import {
  persistSaveData,
  flushCloudSync,
  hasPendingCloudSync,
  mergeElitePassMonotonic,
  DEFAULT_HUD_LAYOUT,
  DEFAULT_HUD_BUTTONS,
  KNIFE_WEAPON_IDS,
  getRankForXp,
  getNextRank,
  getPlayerLevel,
  addUnlockedWeaponSkin,
  addUnlockedAgent,
  addUnlockedGlove,
  equipWeaponSkinForSide,
  applyTeamKit,
  getSkinMeta,
  claimRankReward,
  ensureElitePassState,
  normalizeElitePassObj,
  getElitePassTierInfo,
  unlockElitePassTierPct,
  claimElitePassReward,
  claimAllElitePassRewards,
  claimElitePassMission,
  isEliteRewardTrackUnlocked,
  isElitePassGoldName,
  RENAME_COOLDOWN_MS,
  migrateRemovedAgentsInSave,
} from './storage.js';
import {
  ELITE_PASS_CONFIG,
  ELITE_PASS_TIERS,
  ELITE_PASS_MISSIONS,
  AVATARS_CATALOG,
  resolveAvatarInfo,
  renderAvatarContentHtml,
  getElitePassGoldSummary,
} from './elitePassData.js';
import { WEAPONS } from './weapons.js';

function buildRankShieldSvg(rank, size = 32) {
  const tier = rank?.tier || 'bronze';
  const pips = rank?.pips || 1;
  const uid = `rk_${rank?.index ?? 0}_${Math.floor(Math.random() * 99999)}`;
  const palettes = {
    bronze:   { frame: '#d97706', frameDark: '#78350f', bg1: '#27170d', bg2: '#120a06', accent: '#f59e0b' },
    silver:   { frame: '#e2e8f0', frameDark: '#64748b', bg1: '#1e293b', bg2: '#0f172a', accent: '#f8fafc' },
    gold:     { frame: '#fde047', frameDark: '#b45309', bg1: '#29200a', bg2: '#140f04', accent: '#facc15' },
    platinum: { frame: '#38bdf8', frameDark: '#1d4ed8', bg1: '#0c2340', bg2: '#061124', accent: '#93c5fd' },
    diamond:  { frame: '#c084fc', frameDark: '#6b21a8', bg1: '#26103d', bg2: '#120720', accent: '#e879f9' },
    master:   { frame: '#f87171', frameDark: '#991b1b', bg1: '#3b0a12', bg2: '#180408', accent: '#fca5a5' },
    legend:   { frame: '#fde047', frameDark: '#b91c1c', bg1: '#381308', bg2: '#190604', accent: '#fef08a' },
  };
  const p = palettes[tier] || palettes.bronze;

  let inner = '';
  if (tier === 'bronze') {
    for (let i = 0; i < pips; i++) {
      const y = 11 + (i - (pips - 1) * 0.5) * 4.5;
      inner += `<polygon points="10,${y + 2} 22,${y - 2} 22,${y + 0.5} 10,${y + 4.5}" fill="${p.accent}" stroke="#fff" stroke-width="0.3"/>`;
    }
  } else if (tier === 'silver') {
    for (let i = 0; i < pips; i++) {
      const y = 12 + (i - (pips - 1) * 0.5) * 4.5;
      inner += `<polyline points="9,${y + 3} 16,${y - 1.5} 23,${y + 3}" fill="none" stroke="${p.accent}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  } else if (tier === 'gold') {
    for (let i = 0; i < pips; i++) {
      const cx = 16 + (i - (pips - 1) * 0.5) * 6.5;
      inner += `<polygon points="${cx},10 ${cx + 1.1},13.2 ${cx + 4.2},13.2 ${cx + 1.7},15.2 ${cx + 2.6},18.2 ${cx},16.3 ${cx - 2.6},18.2 ${cx - 1.7},15.2 ${cx - 4.2},13.2 ${cx - 1.1},13.2" fill="${p.accent}" stroke="#78350f" stroke-width="0.4"/>`;
    }
  } else if (tier === 'platinum') {
    for (let i = 0; i < pips; i++) {
      const y = 13.5 + (i - (pips - 1) * 0.5) * 4.5;
      inner += `<polygon points="16,${y - 2.5} 21.5,${y} 16,${y + 2.5} 10.5,${y}" fill="${p.accent}" stroke="#e0f2fe" stroke-width="0.6"/>`;
    }
  } else if (tier === 'diamond') {
    inner += `<polygon points="8,12 16,15 24,12 21,17 16,15.5 11,17" fill="${p.frame}" opacity="0.85"/>`;
    for (let i = 0; i < pips; i++) {
      const cx = 16 + (i - (pips - 1) * 0.5) * 5.2;
      inner += `<polygon points="${cx},8.5 ${cx + 2.1},12 ${cx},15.5 ${cx - 2.1},12" fill="#f5d0fe" stroke="#fff" stroke-width="0.4"/>`;
    }
  } else {
    // Master / Legend eagle & stars
    inner += `<path d="M7,11 L13,13.5 L16,9.5 L19,13.5 L25,11 L22.5,16.5 L16,15 L9.5,16.5 Z" fill="${p.accent}" stroke="#fff" stroke-width="0.5"/>`;
    const starCount = tier === 'legend' ? 3 : 2;
    for (let i = 0; i < starCount; i++) {
      const cx = 16 + (i - (starCount - 1) * 0.5) * 5.2;
      inner += `<circle cx="${cx}" cy="21" r="1.5" fill="${p.frame}"/>`;
    }
  }

  return `
    <svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true" style="display:block;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.65));">
      <defs>
        <linearGradient id="${uid}_f" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${p.frame}"/>
          <stop offset="100%" stop-color="${p.frameDark}"/>
        </linearGradient>
        <linearGradient id="${uid}_b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p.bg1}"/>
          <stop offset="100%" stop-color="${p.bg2}"/>
        </linearGradient>
      </defs>
      <path d="M5,4 L27,4 L27,17 C27,23.5 16,29 16,29 C16,29 5,23.5 5,17 Z" fill="url(#${uid}_b)" stroke="url(#${uid}_f)" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M8,6.5 L24,6.5 L24,16.2 C24,20.8 16,25.2 16,25.2 C16,25.2 8,20.8 8,16.2 Z" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="0.7"/>
      ${inner}
    </svg>
  `;
}

const GAME_MODES_META = [
  { id: 'defuse',       name: 'DESARME',        sub: 'Plantar ou Desarmar C4 (Melhor de 15)' },
  { id: 'tdm',          name: 'MATA-MATA',      sub: 'Respawn rápido • Primeiro a 30 abates' },
  { id: 'armsrace',     name: 'CORRIDA ARMADA', sub: 'Avance a cada 2 abates até a Faca Dourada' },
  { id: 'sniper',       name: 'SNIPER',         sub: 'Apenas AWM + Faca • Duelo de precisão' },
  { id: 'wingman',      name: 'ALIADOS',        sub: 'Tático focado no Bomb Site A (5v5 a 15v15)' },
  { id: 'pistols',      name: 'MODO PISTOLA',   sub: 'Apenas Pistolas & Facas • Respawn rápido' },
  { id: 'training',     name: 'TREINAMENTO',    sub: 'Alvos de precisão, bots e compra livre' },
];

const LOADING_TIPS = [
  'Dica tática: Pressione R com o pente cheio para inspecionar sua arma em 3D.',
  'Dica tática: Skins Especiais (Raios, Fogo, Cryo, Galáxia e Vácuo) ativam efeitos 3D exclusivos na partida!',
  'Dica tática: Em rifles e pistolas, a mira ADS aproxima a própria mira 3D da arma.',
  'Dica tática: Na AWM, o botão direito ativa a luneta telescópica 6x de longa distância.',
  'Dica tática: Bots feridos procuram cobertura atrás de caixas e paredes durante a recarga.',
  'Dica tática: Resgate a Caixa Diária grátis na Loja a cada 24 horas para ganhar skins ou moedas!',
  'Dica tática: Você pode arrastar e redimensionar todos os botões redondos em Ajustes > Personalizar HUD.',
];

const AVATARS = ['⚡', '🦅', '💀', '🎯', '🔥', '👑'];
const KNIFE_IDS = [
  'karambit',
  'butterfly',
  'm9_bayonet',
];

function getSkinFxIcon(s) {
  if (!s) return '';
  const icons = [];
  if (s.hasLightningEffect) icons.push('⚡');
  if (s.hasMusicEffect) icons.push('🎵');
  if (s.hasSakuraEffect) icons.push('🌸');
  if (s.hasDragonAuraEffect) icons.push('🐉');
  if (s.hasCyberMatrixEffect) icons.push('💠');
  if (s.hasFireEffect) icons.push('🔥');
  if (s.hasIceEffect) icons.push('❄️');
  if (s.hasGalaxyEffect) icons.push('🌌');
  if (s.hasVoidEffect) icons.push('🌀');
  if (s.hasToxicEffect) icons.push('☣️');
  if (s.hasHoloEffect) icons.push('💎');
  if (s.hasSolarEffect) icons.push('☀️');
  if (s.hasDarkStormEffect) icons.push('🌩');
  if (s.hasRgbEffect) icons.push('🌈');
  if (icons.length === 0 && (s.hasPearlescentEffect || s.hasPulseEffect)) icons.push('✨');
  return icons.length ? ` ${icons.join('')}` : '';
}

function getSkinFxLabel(s) {
  if (!s) return '';
  if (s.hasMusicEffect && s.hasRgbEffect) return ' • SINFONIA RGB 🎵🌈';
  if (s.hasMusicEffect) return ' • NOTAS MUSICAIS 3D 🎵';
  if (s.hasDragonAuraEffect && s.hasCyberMatrixEffect) return ' • DRAGÃO CYBER 🐉💠';
  if (s.hasDragonAuraEffect && s.hasFireEffect) return ' • AURA FÊNIX 🔥🐉';
  if (s.hasSakuraEffect) return ' • PÉTALAS SAKURA 🌸';
  if (s.hasCyberMatrixEffect) return ' • MATRIZ CYBER 💠';
  if (s.hasVoidEffect) return ' • VÁCUO 3D 🌀';
  if (s.hasFireEffect) return ' • CHAMAS 3D 🔥';
  if (s.hasIceEffect) return ' • CRISTAL CRYO ❄️';
  if (s.hasGalaxyEffect) return ' • GALÁXIA 3D 🌌';
  if (s.hasLightningEffect) return ' • RAIOS 3D ⚡';
  if (s.hasRgbEffect) return ' • RGB 🌈';
  if (s.hasDarkStormEffect) return ' • TEMPESTADE 🌩';
  if (s.hasPearlescentEffect || s.hasPulseEffect) return ' • ESPECIAL ✨';
  return '';
}

export class LobbyUIController {
  constructor(save, audio, callbacks) {
    this.save = save;
    this.audio = audio;
    this.cb = callbacks;

    this.activeTab = 'home';
    this.invFilter = 'all';
    this.shopTab = 'daily_cases';
    this.shopWeaponId = 'akr';
    this.shopKnifeId = 'karambit';
    this.selectedSkinUid = null;
    this.selectedAgentId = null;
    this.selectedGloveId = null;
    this.rouletteRunning = false;
    this._dailyTimerHandle = null;
    this._pendingConfirmAction = null;
    this._showcaseConfirmAction = null;
    this._epClaimBusy = false;

    this.el = {
      lobbyRoot: document.getElementById('lobby-root'),
      topAvatar: document.getElementById('lobby-avatar'),
      topRankBadge: document.getElementById('lobby-rank-badge'),
      topName: document.getElementById('lobby-player-name'),
      topLevel: document.getElementById('lobby-level'),
      topXpFill: document.getElementById('lobby-xp-fill'),
      topSilver: document.getElementById('lobby-silver-val'),
      topGold: document.getElementById('lobby-gold-val'),
      homeSummary: document.getElementById('lobby-mode-summary'),
      homeSideChip: document.getElementById('lobby-side-chip'),
      sideBtns: Array.from(document.querySelectorAll('.sb-nav-btn')),
      panelInventory: document.getElementById('panel-inventory'),
      panelShop: document.getElementById('panel-shop'),
      shopDailyBanner: document.getElementById('shop-daily-banner'),
      modeModal: document.getElementById('mode-map-modal'),
      settingsModal: document.getElementById('settings-modal'),
      ranksModal: document.getElementById('ranks-rewards-modal'),
      elitePassModal: document.getElementById('elite-pass-modal'),
      goldHubModal: document.getElementById('gold-hub-modal'),
      loadingOverlay: document.getElementById('loading-overlay'),
      loadingTitle: document.getElementById('loading-title'),
      loadingSub: document.getElementById('loading-sub'),
      loadingBarFill: document.getElementById('loading-bar-fill'),
      loadingPct: document.getElementById('loading-pct'),
      loadingShowcase: document.getElementById('loading-showcase'),
      loadingTips: document.getElementById('loading-tips'),
      rouletteModal: document.getElementById('roulette-modal'),
      rouletteTrack: document.getElementById('roulette-track'),
      rouletteResult: document.getElementById('roulette-result'),
      showcaseModal: document.getElementById('shop-showcase-modal'),
      confirmModal: document.getElementById('confirm-purchase-modal'),
      pureViewer: document.getElementById('pure-skin-viewer'),
    };
    this._pureViewerCleanup = null;
    this._pureViewerBuyAction = null;

    this._bindNavAndModals();
    this.refreshAll();
  }

  _bindNavAndModals() {
    this.el.sideBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        const tab = btn.dataset.tab;
        if (tab) this.switchTab(tab);
      });
    });

    document.getElementById('btn-open-elite-pass')?.addEventListener('click', () => {
      this.audio.unlock();
      this.openElitePassModal();
    });
    document.getElementById('btn-close-elite-pass')?.addEventListener('click', () => {
      this._setElitePassSubView('tracks');
      this.el.elitePassModal?.classList.add('hidden');
    });
    document.getElementById('btn-ep-open-missions')?.addEventListener('click', () => {
      this._setElitePassSubView('missions');
    });
    document.getElementById('btn-close-ep-missions')?.addEventListener('click', () => {
      this._setElitePassSubView('tracks');
    });
    document.getElementById('btn-shop-close')?.addEventListener('click', () => {
      this.switchTab('home');
    });
    document.getElementById('btn-ep-unlock-50')?.addEventListener('click', () => {
      if (this._epClaimBusy) return;
      const ep = ensureElitePassState(this.save);
      if (ep.unlockedPct >= 50) return;
      const cost = ELITE_PASS_CONFIG.cost50Pct;
      if ((this.save.gold || 0) < cost) {
        this.el.goldHubModal?.classList.remove('hidden');
        return;
      }
      const sum = getElitePassGoldSummary().paidHalf;
      const netGold = Math.max(0, cost - sum.gold);
      this._requestPurchaseConfirm({
        title: 'DESBLOQUEAR 50% DO PASSE DE ELITE',
        desc: 'Desbloqueia a Trilha Paga do Nível 1 ao Nível 10 com retorno imediato em moeda e skins exclusivas:',
        extraHtml: `
          <ul class="confirm-breakdown-list">
            <li><strong>Níveis liberados:</strong> 1 ao 10 (Trilha Paga)</li>
            <li><strong>Skins &amp; Faca:</strong> ${sum.weaponSkins} skins (inclui Baioneta M9 &amp; M4A1-S)</li>
            <li><strong>Operadores &amp; Luvas:</strong> ${sum.agents} Agente + ${sum.gloves} Luva + ${sum.avatars} Avatares</li>
            <li><strong>Retorno em Moedas:</strong> +${sum.gold} Golds e +${sum.coins.toLocaleString('pt-BR')} Coins</li>
            <li><strong>Custo líquido estimado:</strong> ${netGold} Golds após resgatar tudo</li>
          </ul>
        `,
        priceText: `Investimento: ${cost.toLocaleString('pt-BR')} GOLD (Saldo: ${(this.save.gold || 0).toLocaleString('pt-BR')})`,
        onConfirm: () => {
          if (this._epClaimBusy) return;
          this._epClaimBusy = true;
          try {
            const res = unlockElitePassTierPct(this.save, 50);
            if (res.ok) {
              this.audio.playCaseWin('Legendary');
              this.refreshAll();
              this.renderElitePassModal();
            }
          } finally {
            this._epClaimBusy = false;
          }
        },
      });
    });
    document.getElementById('btn-ep-unlock-100')?.addEventListener('click', () => {
      if (this._epClaimBusy) return;
      const ep = ensureElitePassState(this.save);
      if (ep.unlockedPct >= 100) return;
      const isUpgrade = ep.unlockedPct >= 50;
      const cost = isUpgrade ? ELITE_PASS_CONFIG.costUpgrade100Pct : ELITE_PASS_CONFIG.cost100Pct;
      if ((this.save.gold || 0) < cost) {
        this.el.goldHubModal?.classList.remove('hidden');
        return;
      }
      const summaryAll = getElitePassGoldSummary();
      const sum = isUpgrade ? summaryAll.paidUpgrade : summaryAll.paidFull;
      const netGold = Math.max(0, cost - sum.gold);
      this._requestPurchaseConfirm({
        title: isUpgrade ? 'COMPLETAR PASSE DE ELITE (100%)' : 'PASSE DE ELITE COMPLETO (100%)',
        desc: isUpgrade
          ? 'Libera os Níveis 11 ao 20 da Trilha Paga para concluir 100% da temporada:'
          : 'Libera 100% da Trilha Paga (Níveis 1 a 20) com todos os itens míticos da temporada:',
        extraHtml: `
          <ul class="confirm-breakdown-list">
            <li><strong>Níveis liberados:</strong> ${isUpgrade ? '11 ao 20 (Trilha Paga)' : '1 ao 20 (Temporada Completa)'}</li>
            <li><strong>Skins &amp; Facas:</strong> ${sum.weaponSkins} skins (inclui ${sum.knives} ${sum.knives > 1 ? 'facas' : 'faca'} míticas)</li>
            <li><strong>Operadores &amp; Luvas:</strong> ${sum.agents} Agentes + ${sum.gloves} Luvas + ${sum.avatars} Avatar${sum.avatars > 1 ? 'es' : ''}</li>
            <li><strong>Retorno em Moedas:</strong> +${sum.gold} Golds e +${sum.coins.toLocaleString('pt-BR')} Coins</li>
            <li><strong>Custo líquido estimado:</strong> ${netGold} Golds após resgatar tudo</li>
          </ul>
        `,
        priceText: `Investimento: ${cost.toLocaleString('pt-BR')} GOLD (Saldo: ${(this.save.gold || 0).toLocaleString('pt-BR')})`,
        onConfirm: () => {
          if (this._epClaimBusy) return;
          this._epClaimBusy = true;
          try {
            const res = unlockElitePassTierPct(this.save, 100);
            if (res.ok) {
              this.audio.playCaseWin('Arcane');
              this.refreshAll();
              this.renderElitePassModal();
            }
          } finally {
            this._epClaimBusy = false;
          }
        },
      });
    });
    document.getElementById('btn-ep-claim-all')?.addEventListener('click', () => {
      if (this._epClaimBusy) return;
      this._epClaimBusy = true;
      try {
        const claimed = claimAllElitePassRewards(this.save);
        if (claimed.length > 0) {
          this.audio.playCaseWin('Legendary');
          this.refreshAll();
          this.renderElitePassModal();
        }
      } finally {
        this._epClaimBusy = false;
      }
    });

    document.getElementById('btn-lobby-settings')?.addEventListener('click', () => this.openSettings(false));
    document.getElementById('lobby-rank-badge')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this._openRanksModal();
    });
    document.getElementById('lobby-profile-card')?.addEventListener('click', () => this.openSettings(false, 'profile'));
    document.getElementById('btn-close-ranks-modal')?.addEventListener('click', () => this.el.ranksModal?.classList.add('hidden'));
    document.getElementById('btn-open-ranks-from-settings')?.addEventListener('click', () => {
      this.el.settingsModal?.classList.add('hidden');
      this._openRanksModal();
    });

    document.getElementById('btn-gold-plus')?.addEventListener('click', () => this.el.goldHubModal?.classList.remove('hidden'));
    document.getElementById('btn-close-gold-hub')?.addEventListener('click', () => this.el.goldHubModal?.classList.add('hidden'));
    document.getElementById('btn-goldhub-daily')?.addEventListener('click', () => {
      this.el.goldHubModal?.classList.add('hidden');
      this.shopTab = 'daily_cases';
      document.querySelectorAll('.shop-tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.shoptab === 'daily_cases'));
      this.switchTab('shop');
    });
    document.getElementById('btn-goldhub-ranks')?.addEventListener('click', () => {
      this.el.goldHubModal?.classList.add('hidden');
      this._openRanksModal();
    });
    document.getElementById('btn-goldhub-play')?.addEventListener('click', () => {
      this.el.goldHubModal?.classList.add('hidden');
      this.audio.unlock();
      this.cb.onEnterMatch();
    });

    document.getElementById('btn-lobby-mute')?.addEventListener('click', () => {
      this.save.settings.muted = !this.save.settings.muted;
      persistSaveData(this.save);
      this.cb.onApplySettings();
      this.refreshHeader();
    });

    document.getElementById('btn-open-mode-modal')?.addEventListener('click', () => {
      this.el.modeModal.classList.remove('hidden');
      this._renderModeMapModal();
    });
    document.getElementById('btn-close-mode-modal')?.addEventListener('click', () => {
      this.el.modeModal.classList.add('hidden');
    });

    document.getElementById('btn-lobby-play')?.addEventListener('click', () => {
      this.audio.unlock();
      this.cb.onEnterMatch();
    });

    document.getElementById('btn-lobby-inspect-back')?.addEventListener('click', () => {
      this.switchTab('home');
    });

    document.querySelectorAll('.inv-filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.invFilter = btn.dataset.filter;
        document.querySelectorAll('.inv-filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
        this.renderInventory();
      });
    });

    document.querySelectorAll('.shop-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.shopTab = btn.dataset.shoptab;
        document.querySelectorAll('.shop-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        this.cb.onInspectTarget(null);
        this.renderShop();
      });
    });

    // Mostruário modal bindings
    const closeShowcase = () => {
      this.el.showcaseModal?.classList.add('hidden');
    };
    document.getElementById('btn-showcase-close')?.addEventListener('click', closeShowcase);
    document.getElementById('btn-showcase-cancel')?.addEventListener('click', closeShowcase);
    document.getElementById('btn-showcase-action')?.addEventListener('click', () => {
      closeShowcase();
      if (typeof this._showcaseConfirmAction === 'function') {
        const fn = this._showcaseConfirmAction;
        this._showcaseConfirmAction = null;
        fn();
      }
    });

    // Visualizador Puro 3D bindings
    document.getElementById('btn-pure-viewer-close')?.addEventListener('click', () => {
      this._closePureSkinViewer();
    });
    document.getElementById('btn-pure-viewer-buy')?.addEventListener('click', () => {
      const fn = this._pureViewerBuyAction;
      this._closePureSkinViewer();
      if (typeof fn === 'function') fn();
    });

    // Mandatory Purchase Confirmation modal bindings
    const closeConfirm = () => {
      this._pendingConfirmAction = null;
      this.el.confirmModal?.classList.add('hidden');
    };
    document.getElementById('btn-confirm-cancel')?.addEventListener('click', closeConfirm);
    document.getElementById('btn-confirm-ok')?.addEventListener('click', () => {
      const fn = this._pendingConfirmAction;
      closeConfirm();
      if (typeof fn === 'function') {
        this.audio.playConfirmClick?.();
        fn();
      }
    });

    document.getElementById('btn-roulette-close')?.addEventListener('click', () => {
      if (this.rouletteRunning) return;
      this.el.rouletteModal.classList.add('hidden');
    });

    document.querySelectorAll('.set-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.settab;
        if (target === 'hud_editor') {
          this.el.settingsModal.classList.add('hidden');
          this.cb.onOpenHudEditor();
          return;
        }
        document.querySelectorAll('.set-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.set-pane').forEach((p) => p.classList.toggle('hidden', p.id !== `set-pane-${target}`));
      });
    });

    document.getElementById('btn-close-settings')?.addEventListener('click', () => {
      this.el.settingsModal.classList.add('hidden');
      this.cb.onCloseSettings?.();
    });
    document.getElementById('btn-set-resume')?.addEventListener('click', () => {
      this.el.settingsModal.classList.add('hidden');
      this.cb.onCloseSettings?.();
    });
    document.getElementById('btn-set-exit-match')?.addEventListener('click', () => {
      this.el.settingsModal.classList.add('hidden');
      this.cb.onExitMatchToLobby?.();
    });

    this._bindSettingsInputs();
    this._bindProfileInputs();
  }

  _bindSettingsInputs() {
    const bindRange = (id, labelId, getter, setter, suffix = '') => {
      const el = document.getElementById(id);
      const lbl = document.getElementById(labelId);
      if (!el) return;
      el.addEventListener('input', () => {
        const val = Number(el.value);
        setter(val);
        if (lbl) lbl.textContent = `${val}${suffix}`;
        persistSaveData(this.save);
        this.cb.onApplySettings();
      });
    };

    bindRange('set-general-sens', 'set-general-sens-val', () => Math.round((this.save.settings.generalSensitivity ?? 1.0) * 100), (v) => {
      this.save.settings.generalSensitivity = v / 100;
    }, '%');
    bindRange('set-hipfire-sens', 'set-hipfire-sens-val', () => Math.round((this.save.settings.hipfireSensitivity ?? 1.0) * 100), (v) => {
      this.save.settings.hipfireSensitivity = v / 100;
    }, '%');
    bindRange('set-scope2x-sens', 'set-scope2x-sens-val', () => Math.round((this.save.settings.scope2xSensitivity ?? 1.0) * 100), (v) => {
      this.save.settings.scope2xSensitivity = v / 100;
    }, '%');
    bindRange('set-scope6x-sens', 'set-scope6x-sens-val', () => Math.round((this.save.settings.scope6xSensitivity ?? 1.0) * 100), (v) => {
      this.save.settings.scope6xSensitivity = v / 100;
    }, '%');
    bindRange('set-touch-sens', 'set-touch-sens-val', () => Math.round(this.save.settings.touchSensitivity * 100), (v) => {
      this.save.settings.touchSensitivity = v / 100;
    }, '%');
    bindRange('set-mouse-sens', 'set-mouse-sens-val', () => Math.round(this.save.settings.mouseSensitivity * 100), (v) => {
      this.save.settings.mouseSensitivity = v / 100;
    }, '%');
    bindRange('set-fov', 'set-fov-val', () => this.save.settings.fov, (v) => {
      this.save.settings.fov = v;
    }, '°');
    bindRange('set-master-vol', 'set-master-vol-val', () => Math.round(this.save.settings.masterVolume * 100), (v) => {
      this.save.settings.masterVolume = v / 100;
    }, '%');
    bindRange('set-sfx-vol', 'set-sfx-vol-val', () => Math.round(this.save.settings.sfxVolume * 100), (v) => {
      this.save.settings.sfxVolume = v / 100;
    }, '%');
    bindRange('set-music-vol', 'set-music-vol-val', () => Math.round(this.save.settings.lobbyMusicVolume * 100), (v) => {
      this.save.settings.lobbyMusicVolume = v / 100;
    }, '%');

    document.getElementById('set-invert-y')?.addEventListener('change', (e) => {
      this.save.settings.invertY = !!e.target.checked;
      persistSaveData(this.save);
      this.cb.onApplySettings();
    });
    document.getElementById('set-shadows')?.addEventListener('change', (e) => {
      this.save.settings.shadowsEnabled = !!e.target.checked;
      persistSaveData(this.save);
      this.cb.onApplySettings();
    });
    document.getElementById('set-show-fps')?.addEventListener('change', (e) => {
      this.save.settings.showFps = !!e.target.checked;
      persistSaveData(this.save);
      this.cb.onApplySettings();
    });
    document.getElementById('set-graphics')?.addEventListener('change', (e) => {
      this.save.settings.graphicsQuality = e.target.value;
      persistSaveData(this.save);
      this.cb.onApplySettings();
    });
    document.getElementById('set-touch-mode')?.addEventListener('change', (e) => {
      this.save.settings.touchMode = e.target.value;
      persistSaveData(this.save);
      this.cb.onApplySettings();
    });
    document.getElementById('set-muted')?.addEventListener('change', (e) => {
      this.save.settings.muted = !!e.target.checked;
      persistSaveData(this.save);
      this.cb.onApplySettings();
      this.refreshHeader();
    });

    document.getElementById('set-target-fps')?.addEventListener('change', (e) => {
      const fps = Number(e.target.value) || 60;
      this.save.settings.targetFps = [60, 90, 120].includes(fps) ? fps : 60;
      persistSaveData(this.save);
      this.cb.onApplySettings();
    });

    const hudBtnIds = [
      ['set-hbtn-swap', 'swap'],
      ['set-hbtn-reload', 'reload'],
      ['set-hbtn-crouch', 'crouch'],
      ['set-hbtn-jump', 'jump'],
      ['set-hbtn-alt', 'alt'],
      ['set-hbtn-nade', 'nade'],
      ['set-hbtn-drop', 'drop'],
      ['set-hbtn-lean-left', 'leanLeft'],
      ['set-hbtn-lean-right', 'leanRight'],
    ];
    for (const [domId, key] of hudBtnIds) {
      document.getElementById(domId)?.addEventListener('change', (e) => {
        if (!this.save.settings.hudButtons) {
          this.save.settings.hudButtons = { ...DEFAULT_HUD_BUTTONS };
        }
        this.save.settings.hudButtons[key] = !!e.target.checked;
        persistSaveData(this.save);
        this.cb.onApplySettings();
      });
    }
  }

  _bindProfileInputs() {
    document.getElementById('btn-save-name')?.addEventListener('click', () => {
      const input = document.getElementById('profile-name-input');
      const status = document.getElementById('profile-name-status');
      const next = (input?.value || '').trim().slice(0, 18);
      if (next.length < 3) {
        if (status) status.textContent = 'Use pelo menos 3 caracteres.';
        return;
      }
      const now = Date.now();
      const elapsed = now - (this.save.lastRenameMs || 0);
      if (this.save.lastRenameMs > 0 && elapsed < RENAME_COOLDOWN_MS) {
        const remMin = Math.ceil((RENAME_COOLDOWN_MS - elapsed) / 60000);
        const h = Math.floor(remMin / 60);
        const m = remMin % 60;
        if (status) status.textContent = `Aguarde ${h}h ${m}m para alterar o nome novamente.`;
        return;
      }
      this.save.playerName = next;
      this.save.lastRenameMs = now;
      persistSaveData(this.save);
      this.refreshHeader();
      if (status) status.textContent = 'Nome atualizado!';
    });

    document.getElementById('btn-google-signin')?.addEventListener('click', () => {
      const st = document.getElementById('google-auth-status');
      if (window.AndroidBridge?.signInWithGoogle) {
        if (st) st.textContent = 'Abrindo seleção de conta Google...';
        window.AndroidBridge.signInWithGoogle();
      } else {
        if (st) st.textContent = 'Conecte o app ao serviço Google/Firebase para ativar o login na nuvem.';
      }
    });

    document.getElementById('btn-cloud-sync')?.addEventListener('click', () => {
      const st = document.getElementById('google-auth-status');
      if (window.AndroidBridge?.syncCloudSave) {
        if (st) st.textContent = 'Sincronizando progresso na nuvem...';
        flushCloudSync(this.save);
        window.AndroidBridge.requestCloudLoad?.();
      }
    });

    document.getElementById('btn-google-signout')?.addEventListener('click', () => {
      flushCloudSync(this.save);
      window.AndroidBridge?.signOutGoogle?.();
      this.save.googleAccount = null;
      persistSaveData(this.save, { skipCloudSync: true });
      this._renderGoogleAuthStatus();
    });
  }

  handleGoogleAuthResult(payload) {
    if (!payload) return;
    if (payload.signedIn) {
      const nextUid = payload.uid || '';
      const switchedAccount = !!(this.save.accountUid && nextUid && this.save.accountUid !== nextUid);
      this.save.googleAccount = {
        uid: nextUid,
        email: payload.email || '',
        displayName: payload.displayName || '',
      };
      if (switchedAccount) {
        this.save.updatedAtMs = 0;
      }
      this.save.accountUid = nextUid;
      persistSaveData(this.save, { skipCloudSync: true, preserveTimestamp: true });
      const st = document.getElementById('google-auth-status');
      if (st) st.textContent = 'Conta conectada! Buscando progresso na nuvem...';
      if (window.AndroidBridge?.requestCloudLoad) {
        window.AndroidBridge.requestCloudLoad();
      } else {
        flushCloudSync(this.save);
      }
    } else if (payload.error) {
      const st = document.getElementById('google-auth-status');
      if (st) st.textContent = payload.error;
    }
    this._renderGoogleAuthStatus();
  }

  handleCloudSaveLoaded(jsonStr) {
    let appliedRemote = false;
    try {
      const remote = jsonStr ? JSON.parse(jsonStr) : null;
      if (remote && typeof remote === 'object' && Object.keys(remote).length > 0) {
        const localUid = this.save.accountUid || '';
        const remoteUid = remote.accountUid || remote.googleAccount?.uid || '';
        const sameAccount = !!localUid && (!remoteUid || remoteUid === localUid);
        const remoteTs = Number(remote.updatedAtMs || remote.lastCloudSyncMs || 0);
        const localTs = Number(this.save.updatedAtMs || 0);
        const remoteXp = Number(remote.xp || 0);
        const localXp = Number(this.save.xp || 0);
        const blockedByPending = sameAccount && hasPendingCloudSync();
        const shouldRestore =
          !blockedByPending && (
            !localUid ||
            (remoteUid && remoteUid !== localUid) ||
            localTs === 0 ||
            remoteTs > localTs ||
            (remoteTs === 0 && remoteXp > localXp)
          );

        if (shouldRestore) {
          const currentGoogle = this.save.googleAccount;
          const localEpBefore = sameAccount ? normalizeElitePassObj(this.save.elitePass) : null;
          const localRanks = sameAccount && Array.isArray(this.save.claimedRankIndices) ? [...this.save.claimedRankIndices] : [];
          const localAgents = sameAccount && Array.isArray(this.save.unlockedAgentIds) ? [...this.save.unlockedAgentIds] : [];
          const localGloves = sameAccount && Array.isArray(this.save.unlockedGloveIds) ? [...this.save.unlockedGloveIds] : [];
          const localKits = sameAccount && Array.isArray(this.save.unlockedKitIds) ? [...this.save.unlockedKitIds] : [];

          Object.assign(this.save, remote);
          if (currentGoogle?.uid) {
            this.save.googleAccount = currentGoogle;
            this.save.accountUid = currentGoogle.uid;
          }
          this.save.settings = {
            generalSensitivity: 1.0,
            hipfireSensitivity: 1.0,
            scope2xSensitivity: 1.0,
            scope6xSensitivity: 1.0,
            ...(this.save.settings || {}),
            hudButtons: {
              ...DEFAULT_HUD_BUTTONS,
              ...(remote.settings?.hudButtons || {}),
            },
          };
          this.save.hudLayout = {
            ...DEFAULT_HUD_LAYOUT,
            ...(remote.hudLayout || {}),
          };
          delete this.save.hudLayout.sprint;
          if (!this.save.equippedLobbyWeaponCT) this.save.equippedLobbyWeaponCT = 'm4a1';
          if (!this.save.equippedLobbyWeaponTR) this.save.equippedLobbyWeaponTR = 'akr';

          if (sameAccount) {
            this.save.elitePass = mergeElitePassMonotonic(localEpBefore, remote.elitePass);
            this.save.claimedRankIndices = Array.from(new Set([...localRanks, ...(this.save.claimedRankIndices || [])]));
            this.save.unlockedAgentIds = Array.from(new Set([...localAgents, ...(this.save.unlockedAgentIds || [])]));
            this.save.unlockedGloveIds = Array.from(new Set([...localGloves, ...(this.save.unlockedGloveIds || [])]));
            this.save.unlockedKitIds = Array.from(new Set([...localKits, ...(this.save.unlockedKitIds || [])]));
          } else {
            this.save.elitePass = normalizeElitePassObj(remote.elitePass || this.save.elitePass);
          }

          this.save.lastCloudSyncMs = Date.now();
          migrateRemovedAgentsInSave(this.save);
          persistSaveData(this.save, { skipCloudSync: true, preserveTimestamp: true });
          this.cb.onApplySettings?.();
          this.refreshAll();
          if (!this.el.elitePassModal?.classList.contains('hidden')) {
            this.renderElitePassModal();
          }
          this.cb.onRefreshStage?.();
          appliedRemote = true;
        } else {
          flushCloudSync(this.save);
        }
      } else if (this.save.googleAccount?.uid) {
        flushCloudSync(this.save);
      }
    } catch {
      if (this.save.googleAccount?.uid) {
        flushCloudSync(this.save);
      }
    }
    this._renderGoogleAuthStatus(appliedRemote ? 'Progresso sincronizado e restaurado da nuvem!' : null);
  }

  _renderGoogleAuthStatus(customNote = null) {
    const st = document.getElementById('google-auth-status');
    const btnIn = document.getElementById('btn-google-signin');
    const btnSync = document.getElementById('btn-cloud-sync');
    const btnOut = document.getElementById('btn-google-signout');
    const acc = this.save.googleAccount;
    if (acc && (acc.email || acc.displayName)) {
      if (st) {
        st.textContent = customNote || `Conectada: ${acc.email || acc.displayName} • Auto-sync ativo`;
      }
      btnIn?.classList.add('hidden');
      btnSync?.classList.remove('hidden');
      btnOut?.classList.remove('hidden');
    } else {
      if (st && !st.textContent?.includes('serviço Google')) {
        st.textContent = 'Não conectada • Progresso salvo apenas neste dispositivo';
      }
      btnIn?.classList.remove('hidden');
      btnSync?.classList.add('hidden');
      btnOut?.classList.add('hidden');
    }
  }

  setVisible(visible) {
    this.el.lobbyRoot?.classList.toggle('hidden', !visible);
    if (visible) {
      this.refreshAll();
    } else {
      this._stopDailyCountdown();
    }
  }

  showLoading(title, sub) {
    if (this.el.loadingTitle) this.el.loadingTitle.textContent = title;
    if (this.el.loadingSub) this.el.loadingSub.textContent = sub;
    this.setLoadingProgress(8, sub);
    this._renderLoadingShowcase();
    this.el.loadingOverlay?.classList.remove('hidden');
  }

  setLoadingProgress(pct, sub = null) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    if (this.el.loadingBarFill) this.el.loadingBarFill.style.width = `${clamped}%`;
    if (this.el.loadingPct) this.el.loadingPct.textContent = `${clamped}%`;
    if (sub && this.el.loadingSub) this.el.loadingSub.textContent = sub;
  }

  hideLoading() {
    this.el.loadingOverlay?.classList.add('hidden');
  }

  _renderLoadingShowcase() {
    if (this.el.loadingTips) {
      this.el.loadingTips.textContent = LOADING_TIPS[Math.floor(Math.random() * LOADING_TIPS.length)];
    }
    const wrap = this.el.loadingShowcase;
    if (!wrap) return;
    const raijin = SKINS_CATALOG_40.find((s) => s.id === 41) || SKINS_CATALOG_40[1];
    const thunderCase = SHOP_CASES.find((c) => c.id === 'case_thunder_arcane') || SHOP_CASES[0];
    const creaturesCase = SHOP_CASES.find((c) => c.id === 'case_criaturas_it') || SHOP_CASES[SHOP_CASES.length - 1];
    const t800 = AGENT_SKINS.find((a) => a.id === 'tr_terminator_t800') || AGENT_SKINS.find((a) => a.id === 'tr_goku');

    const cards = [
      {
        tag: `CAIXA DA LOJA • ${thunderCase.cost} GOLD`,
        name: thunderCase.name,
        sub: 'Skins Arcane com raios elétricos e som de trovão',
        color: '#38bdf8',
        img: getCasePreviewUrl(thunderCase),
      },
      {
        tag: `CAIXA DA LOJA • ${creaturesCase.cost} GOLD`,
        name: creaturesCase.name,
        sub: 'Dinossauro, Palhaço IT, T-800 e Homem de Preto',
        color: '#f59e0b',
        img: getCasePreviewUrl(creaturesCase),
      },
      {
        tag: 'SKIN ULTRA-RARA • RAIOS ⚡',
        name: `AKR | ${raijin?.name || 'Tempestade Raijin'}`,
        sub: 'Raios elétricos e trovão ao equipar em partida',
        color: '#a855f7',
        img: getWeaponPreviewUrl('akr', 41, true),
      },
      {
        tag: 'PERSONAGEM ARCANE • T-800',
        name: t800?.name || 'Exterminador (T-800)',
        sub: 'Jaqueta de couro preta e olho cibernético vermelho',
        color: '#ef4444',
        img: getAgentPreviewUrl(t800),
      },
    ];

    wrap.innerHTML = cards.map((c) => `
      <div class="loading-showcase-card" style="border-bottom-color:${c.color}">
        <img class="lsc-img" src="${c.img}" alt="${c.name}" />
        <div class="lsc-tag" style="color:${c.color}">${c.tag}</div>
        <div class="lsc-name">${c.name}</div>
        <div class="lsc-sub">${c.sub}</div>
      </div>
    `).join('');
  }

  switchTab(tab) {
    if (tab === 'profile' || tab === 'settings') {
      this.openSettings(false, tab === 'profile' ? 'profile' : 'controls');
      return;
    }
    this.activeTab = tab;
    this.el.sideBtns.forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    this.el.panelInventory?.classList.toggle('hidden', tab !== 'inventory');
    this.el.panelShop?.classList.toggle('hidden', tab !== 'shop');
    document.getElementById('lobby-home-footer')?.classList.toggle('hidden', tab !== 'home');
    document.getElementById('lobby-left-rail')?.classList.toggle('hidden', tab !== 'home');

    if (tab !== 'shop') this._stopDailyCountdown();

    if (tab === 'home') {
      this.cb.onInspectTarget(null);
      this.cb.onRefreshStage();
    } else if (tab === 'inventory') {
      this.renderInventory();
    } else if (tab === 'shop') {
      this.cb.onInspectTarget(null);
      this.renderShop();
    }
  }

  refreshAll() {
    this.refreshHeader();
    this.refreshHomeSummary();
    if (this.activeTab === 'inventory') this.renderInventory();
    else if (this.activeTab === 'shop') this.renderShop();
  }

  refreshHeader() {
    const rank = getRankForXp(this.save.xp);
    const nextRank = getNextRank(this.save.xp);
    const level = getPlayerLevel(this.save.xp);
    const claimed = this.save.claimedRankIndices || [];
    const hasPendingReward = RANKS_17.some((r) => (this.save.xp || 0) >= r.minXp && !claimed.includes(r.index));

    if (this.el.topAvatar) {
      const av = resolveAvatarInfo(this.save);
      this.el.topAvatar.innerHTML = renderAvatarContentHtml(av);
    }
    if (this.el.topRankBadge) {
      this.el.topRankBadge.innerHTML = buildRankShieldSvg(rank, 32) + (hasPendingReward ? '<span class="rank-claim-dot"></span>' : '');
      this.el.topRankBadge.style.borderColor = rank.color;
    }
    if (this.el.topName) {
      this.el.topName.textContent = this.save.playerName;
      this.el.topName.classList.toggle('gold-pass-name', isElitePassGoldName(this.save));
    }
    if (this.el.topLevel) this.el.topLevel.textContent = `Nv.${level} • ${rank.title}`;
    if (this.el.topXpFill) {
      const prevMin = rank.minXp;
      const targetXp = nextRank ? nextRank.minXp : prevMin + 1000;
      const pct = Math.max(4, Math.min(100, ((this.save.xp - prevMin) / Math.max(1, targetXp - prevMin)) * 100));
      this.el.topXpFill.style.width = `${pct}%`;
    }
    if (this.el.topSilver) this.el.topSilver.textContent = this.save.silverCoins.toLocaleString('pt-BR');
    if (this.el.topGold) this.el.topGold.textContent = this.save.gold.toLocaleString('pt-BR');

    const epInfo = getElitePassTierInfo(this.save);
    const ep = ensureElitePassState(this.save);
    const claimedMissions = ep.claimedMissions || [];
    const hasPassNotify = ELITE_PASS_TIERS.some(
      (t) =>
        epInfo.tier >= t.tier &&
        (!ep.claimedFree.includes(t.tier) || (isEliteRewardTrackUnlocked(ep, t.tier, 'paid') && !ep.claimedPaid.includes(t.tier)))
    ) || ELITE_PASS_MISSIONS.some((m) => !claimedMissions.includes(m.id) && (ep.missions?.[m.stat] || 0) >= m.target);
    document.getElementById('sb-pass-dot')?.classList.toggle('hidden', !hasPassNotify);

    const muteBtn = document.getElementById('btn-lobby-mute');
    if (muteBtn) muteBtn.textContent = this.save.settings.muted ? '✕' : '♪';
  }

  _getSelectedMapIds() {
    const valid = new Set(MAPS_META.map((m) => m.id));
    const prefs = this.save.matchPrefs || (this.save.matchPrefs = {});
    const rawList = Array.isArray(prefs.mapIds) ? prefs.mapIds : [];
    const cleaned = [...new Set(rawList.filter((id) => valid.has(id)))];
    if (cleaned.length > 0) {
      prefs.mapIds = cleaned;
      prefs.mapId = cleaned[0];
      return cleaned;
    }
    const fallbackId = valid.has(prefs.mapId) ? prefs.mapId : MAPS_META[0].id;
    prefs.mapIds = [fallbackId];
    prefs.mapId = fallbackId;
    return prefs.mapIds;
  }

  refreshHomeSummary() {
    const mode = GAME_MODES_META.find((m) => m.id === this.save.matchPrefs.gameMode) || GAME_MODES_META[0];
    const selectedIds = this._getSelectedMapIds();
    const map = MAPS_META.find((m) => m.id === selectedIds[0]) || MAPS_META[0];
    const sideLabel = this.save.matchPrefs.side === 'CT' ? 'CT' : 'TR';
    if (this.el.homeSummary) {
      this.el.homeSummary.textContent = selectedIds.length > 1
        ? `${mode.name} • ALEATÓRIO (${selectedIds.length} MAPAS)`
        : `${mode.name} • ${map.name}`;
    }
    if (this.el.homeSideChip) {
      const ts = [5, 7, 10, 15].includes(Number(this.save.matchPrefs.teamSize)) ? Number(this.save.matchPrefs.teamSize) : 5;
      this.el.homeSideChip.textContent = `${sideLabel} • ${ts}v${ts}`;
    }
  }

  _renderModeMapModal() {
    const modesWrap = document.getElementById('modal-modes-list');
    const mapsWrap = document.getElementById('modal-maps-cards');
    const optsWrap = document.getElementById('modal-match-opts');
    const modalSub = document.getElementById('mode-map-subtitle');
    if (!modesWrap || !mapsWrap || !optsWrap) return;

    const selectedMapIds = this._getSelectedMapIds();
    if (modalSub) {
      modalSub.textContent = selectedMapIds.length > 1
        ? `${selectedMapIds.length} mapas selecionados • Ordem aleatória a cada partida`
        : '1 mapa selecionado • Toque em outros mapas para jogar em ordem aleatória';
    }

    modesWrap.innerHTML = '';
    for (const m of GAME_MODES_META) {
      const btn = document.createElement('button');
      btn.className = `mode-pill-card ${this.save.matchPrefs.gameMode === m.id ? 'active' : ''}`;
      btn.innerHTML = `<div class="mpc-title">${m.name}</div><div class="mpc-sub">${m.sub}</div>`;
      btn.addEventListener('click', () => {
        this.save.matchPrefs.gameMode = m.id;
        this._getSelectedMapIds();
        persistSaveData(this.save);
        this.refreshHomeSummary();
        this._renderModeMapModal();
      });
      modesWrap.appendChild(btn);
    }

    mapsWrap.innerHTML = '';
    const mapEmblemSvg = (id, accent) => {
      if (id === 'rust') {
        return `<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="rgba(10,14,22,0.84)" stroke="${accent}" stroke-width="2.5"/>
          <circle cx="32" cy="32" r="22" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
          <rect x="20" y="21" width="9" height="23" rx="2" fill="#e2e8f0"/>
          <rect x="35" y="21" width="9" height="23" rx="2" fill="#cbd5e1"/>
          <rect x="17" y="29" width="30" height="4" rx="1" fill="${accent}"/>
          <path d="M24 19 L40 19" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>
        </svg>`;
      }
      if (id === 'province') {
        return `<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <path d="M32 5 L55 14 V33 C55 46 44 55 32 59 C20 55 9 46 9 33 V14 Z" fill="rgba(10,14,22,0.84)" stroke="${accent}" stroke-width="2.5"/>
          <path d="M32 14 L38 30 H26 Z" fill="#86efac"/>
          <rect x="20" y="34" width="24" height="5" rx="2" fill="#e7d7bc"/>
          <rect x="24" y="39" width="16" height="8" rx="1.5" fill="#38bdf8"/>
          <circle cx="32" cy="24" r="3" fill="#fef08a"/>
        </svg>`;
      }
      if (id === 'zone9') {
        return `<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
          <polygon points="32,5 56,18 56,46 32,59 8,46 8,18" fill="rgba(10,14,22,0.86)" stroke="${accent}" stroke-width="2.5"/>
          <polygon points="32,14 47,23 47,41 32,50 17,41 17,23" fill="none" stroke="rgba(56,189,248,0.45)" stroke-width="1.5"/>
          <path d="M34 17 L23 34 H32 L29 47 L42 29 H33 Z" fill="${accent}"/>
        </svg>`;
      }
      return `<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
        <circle cx="32" cy="32" r="28" fill="rgba(14,12,10,0.84)" stroke="${accent}" stroke-width="2.5"/>
        <circle cx="32" cy="32" r="22" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
        <path d="M18 44 V29 C18 20 46 20 46 29 V44 H38 V33 C38 28 26 28 26 33 V44 Z" fill="#f3d8a8"/>
        <circle cx="32" cy="20" r="4" fill="${accent}"/>
      </svg>`;
    };

    for (const mp of MAPS_META) {
      const isActive = selectedMapIds.includes(mp.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `widescreen-map-card ${isActive ? 'active' : ''}`;
      card.style.setProperty('--map-accent', mp.accent);

      const cvs = document.createElement('canvas');
      cvs.width = 360;
      cvs.height = 240;
      renderMapPreviewCanvas(mp.id, cvs);
      card.appendChild(cvs);

      const topBadge = document.createElement('div');
      topBadge.className = `wmc-check ${isActive ? 'checked' : ''}`;
      topBadge.setAttribute('aria-hidden', 'true');
      topBadge.innerHTML = isActive ? '✓' : '';
      card.appendChild(topBadge);

      const emblem = document.createElement('div');
      emblem.className = 'wmc-emblem';
      emblem.innerHTML = mapEmblemSvg(mp.id, mp.accent);
      card.appendChild(emblem);

      const overlay = document.createElement('div');
      overlay.className = 'wmc-overlay';
      overlay.innerHTML = `<div class="wmc-name">${mp.name}</div><div class="wmc-sub">${mp.subtitle}</div>`;
      card.appendChild(overlay);

      card.addEventListener('click', () => {
        const current = this._getSelectedMapIds();
        let next;
        if (current.includes(mp.id)) {
          if (current.length <= 1) return;
          next = current.filter((id) => id !== mp.id);
        } else {
          next = [...current, mp.id];
        }
        this.save.matchPrefs.mapIds = next;
        this.save.matchPrefs.mapId = next[0];
        persistSaveData(this.save);
        this.refreshHomeSummary();
        this._renderModeMapModal();
      });
      mapsWrap.appendChild(card);
    }

    const p = this.save.matchPrefs;
    const ts = [5, 7, 10, 15].includes(Number(p.teamSize)) ? Number(p.teamSize) : 5;
    optsWrap.innerHTML = `
      <div class="opt-group">
        <span>PERSONAGEM:</span>
        <button class="opt-chip ${p.side === 'TR' ? 'active' : ''}" data-act="side" data-val="TR">Terroristas (TR)</button>
        <button class="opt-chip ${p.side === 'CT' ? 'active' : ''}" data-act="side" data-val="CT">Contraterroristas (CT)</button>
      </div>
      <div class="opt-group">
        <span>EQUIPE:</span>
        <button class="opt-chip ${ts === 5 ? 'active' : ''}" data-act="size" data-val="5">5v5</button>
        <button class="opt-chip ${ts === 7 ? 'active' : ''}" data-act="size" data-val="7">7v7</button>
        <button class="opt-chip ${ts === 10 ? 'active' : ''}" data-act="size" data-val="10">10v10</button>
        <button class="opt-chip ${ts === 15 ? 'active' : ''}" data-act="size" data-val="15">15v15</button>
      </div>
      <div class="opt-group">
        <span>IA:</span>
        <button class="opt-chip ${p.difficulty === 'easy' ? 'active' : ''}" data-act="diff" data-val="easy">Fácil</button>
        <button class="opt-chip ${p.difficulty === 'normal' ? 'active' : ''}" data-act="diff" data-val="normal">Normal</button>
        <button class="opt-chip ${p.difficulty === 'hard' ? 'active' : ''}" data-act="diff" data-val="hard">Difícil</button>
      </div>
      ${p.gameMode === 'sniper' ? `
      <div class="opt-group">
        <span>GRAVIDADE:</span>
        <button class="opt-chip ${!p.lowGravity ? 'active' : ''}" data-act="grav" data-val="0">Normal</button>
        <button class="opt-chip ${p.lowGravity ? 'active' : ''}" data-act="grav" data-val="1">Baixa Gravidade</button>
      </div>` : ''}
    `;

    optsWrap.querySelectorAll('.opt-chip[data-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.act;
        const val = btn.dataset.val;
        if (act === 'side') {
          this.save.matchPrefs.side = val;
          this.cb.onRefreshStage();
        } else if (act === 'size') {
          this.save.matchPrefs.teamSize = Number(val);
        } else if (act === 'diff') {
          this.save.matchPrefs.difficulty = val;
        } else if (act === 'grav') {
          this.save.matchPrefs.lowGravity = val === '1';
        }
        persistSaveData(this.save);
        this.refreshHomeSummary();
        this._renderModeMapModal();
      });
    });
  }

  // =========================================================================
  // INVENTORY + WEAPONS + GLOVES + AGENTS
  // =========================================================================
  _renderLobbyWeaponBar() {
    const bar = document.getElementById('inv-lobby-weapon-bar');
    if (!bar) return;
    const side = this.save.matchPrefs?.side === 'CT' ? 'CT' : 'TR';
    const currentId = side === 'CT'
      ? (this.save.equippedLobbyWeaponCT || 'm4a1')
      : (this.save.equippedLobbyWeaponTR || 'akr');

    const lobbyChoices = [
      'm4a1', 'akr', 'm16', 'awm', 'mp7', 'p90', 'sm1014', 'deagle', 'usp', 'g22',
      'karambit', 'butterfly', 'm9_bayonet',
    ];
    bar.innerHTML = `<span class="ilwb-lbl">ARMA NO LOBBY (${side}):</span>`;
    for (const wId of lobbyChoices) {
      const w = WEAPONS[wId];
      if (!w) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `opt-chip ${currentId === wId ? 'active' : ''}`;
      btn.textContent = w.name;
      btn.addEventListener('click', () => {
        if (side === 'CT') this.save.equippedLobbyWeaponCT = wId;
        else this.save.equippedLobbyWeaponTR = wId;
        persistSaveData(this.save);
        this.audio.playBuy?.();
        this._renderLobbyWeaponBar();
        this.cb.onInspectTarget(null);
        this.cb.onRefreshStage?.();
      });
      bar.appendChild(btn);
    }
  }

  renderInventory() {
    const grid = document.getElementById('inv-grid');
    const detail = document.getElementById('inv-detail-panel');
    if (!grid || !detail) return;
    clearPreviewQueue();
    grid.innerHTML = '';
    this._renderLobbyWeaponBar();

    const renderEmpty = (msg, targetShopTab) => {
      grid.innerHTML = `
        <div class="inv-empty-state">
          <div>${msg}</div>
          <button id="btn-inv-goto-shop" class="primary-action-btn">IR PARA A LOJA</button>
        </div>
      `;
      grid.querySelector('#btn-inv-goto-shop')?.addEventListener('click', () => {
        this.shopTab = targetShopTab;
        document.querySelectorAll('.shop-tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.shoptab === targetShopTab));
        this.switchTab('shop');
      });
    };

    if (this.invFilter === 'agents') {
      const ownedAgents = AGENT_SKINS.filter((ag) => (this.save.unlockedAgentIds || []).includes(ag.id));
      if (ownedAgents.length === 0) {
        renderEmpty('Você ainda não comprou nenhuma roupa/personagem. Compre na Loja ou ganhe em Caixas!', 'agents');
        this.cb.onInspectTarget(null);
        detail.innerHTML = `
          <div class="inv-det-rarity" style="color:#94a3b8">INVENTÁRIO DE ROUPAS</div>
          <div class="inv-det-name">Nenhum Traje Comprado</div>
          <div class="inv-det-hint">No início você usa apenas o uniforme padrão. Adquira personagens na Loja!</div>
        `;
        return;
      }

      for (const ag of ownedAgents) {
        const equipped = (ag.side === 'CT' ? this.save.equippedAgentCT : this.save.equippedAgentTR) === ag.id;
        const rConf = RARITY_CONFIG[ag.rarity] || RARITY_CONFIG.Common;
        const pal = ag.palette || { suit: '#334155', visor: '#38bdf8' };
        const fallbackUrl = buildFallbackGradientUrl(pal.suit, pal.visor, ag.name);
        const card = document.createElement('button');
        card.className = `skin-card ${equipped ? 'equipped' : ''} ${this.selectedAgentId === ag.id ? 'selected' : ''}`;
        card.style.borderBottomColor = rConf.color;
        card.innerHTML = `
          <img class="inv-3d-thumb" src="${fallbackUrl}" alt="${ag.name}" />
          <div class="sc-meta">
            <div class="sc-title">${ag.name}</div>
            <div class="sc-sub">${ag.side} • ${rConf.label}</div>
          </div>
          ${equipped ? '<span class="sc-badge">EQ</span>' : ''}
        `;
        bindLazyPreview(
          card.querySelector('img'),
          `agent:${ag.id}:std:std`,
          () => getAgentPreviewUrl(ag),
          fallbackUrl
        );
        card.addEventListener('click', () => {
          this.selectedAgentId = ag.id;
          this.selectedSkinUid = null;
          this.cb.onInspectTarget({ type: 'agent', agent: ag });
          this._renderAgentDetail(detail, ag, true, equipped);
          this.renderInventory();
        });
        grid.appendChild(card);
      }

      const firstAg = ownedAgents.find((a) => a.id === this.selectedAgentId) || ownedAgents[0];
      if (firstAg) {
        this.selectedAgentId = firstAg.id;
        this.cb.onInspectTarget({ type: 'agent', agent: firstAg });
        this._renderAgentDetail(
          detail,
          firstAg,
          true,
          (firstAg.side === 'CT' ? this.save.equippedAgentCT : this.save.equippedAgentTR) === firstAg.id
        );
      }
      return;
    }

    if (this.invFilter === 'gloves') {
      const ownedGloves = GLOVE_SKINS.filter((gl) => (this.save.unlockedGloveIds || []).includes(gl.id));
      if (ownedGloves.length === 0) {
        renderEmpty('Você ainda não possui luvas compradas. Confira os modelos 3D na Loja!', 'gloves');
        this.cb.onInspectTarget(null);
        detail.innerHTML = `
          <div class="inv-det-rarity" style="color:#94a3b8">INVENTÁRIO DE LUVAS</div>
          <div class="inv-det-name">Luvas Padrão</div>
          <div class="inv-det-hint">Compre luvas táticas, RGB ou Tempestade Negra na Loja para vê-las aqui.</div>
        `;
        return;
      }

      for (const gl of ownedGloves) {
        const eqCT = this.save.equippedGloveCT === gl.id;
        const eqTR = this.save.equippedGloveTR === gl.id;
        const rConf = RARITY_CONFIG[gl.rarity] || RARITY_CONFIG.Common;
        const fallbackUrl = buildFallbackGradientUrl(gl.primary || '#1e293b', gl.accent || '#38bdf8', gl.name);
        const card = document.createElement('button');
        card.className = `skin-card ${(eqCT || eqTR) ? 'equipped' : ''} ${this.selectedGloveId === gl.id ? 'selected' : ''}`;
        card.style.borderBottomColor = rConf.color;
        card.innerHTML = `
          <img class="inv-3d-thumb" src="${fallbackUrl}" alt="${gl.name}" />
          <div class="sc-meta">
            <div class="sc-title">${gl.name}</div>
            <div class="sc-sub">${rConf.label}</div>
          </div>
          ${(eqCT || eqTR) ? `<span class="sc-badge">${eqCT && eqTR ? 'CT/TR' : eqCT ? 'CT' : 'TR'}</span>` : ''}
        `;
        bindLazyPreview(
          card.querySelector('img'),
          `glove:${gl.id}`,
          () => getGlovePreviewUrl(gl),
          fallbackUrl
        );
        card.addEventListener('click', () => {
          this.selectedGloveId = gl.id;
          this.cb.onInspectTarget({ type: 'glove', glove: gl });
          this._renderGloveDetail(detail, gl, true);
          this.renderInventory();
        });
        grid.appendChild(card);
      }
      const activeGl = ownedGloves.find((g) => g.id === this.selectedGloveId) || ownedGloves[0];
      if (activeGl) {
        this.selectedGloveId = activeGl.id;
        this.cb.onInspectTarget({ type: 'glove', glove: activeGl });
        this._renderGloveDetail(detail, activeGl, true);
      }
      return;
    }

    const catFilterMap = {
      all: null,
      rifles: ['Rifle', 'Sniper'],
      pistols: ['Pistola'],
      smg: ['SMG', 'Escopeta'],
      knives: ['Faca'],
    };
    const allowedCats = catFilterMap[this.invFilter] || null;

    const ownedItems = (this.save.unlockedWeaponSkins || []).filter((item) => {
      const wMeta = WEAPON_LIST_FOR_SKINS.find((w) => w.id === item.weaponId);
      return wMeta && (!allowedCats || allowedCats.includes(wMeta.cat));
    });

    if (ownedItems.length === 0) {
      renderEmpty('Nenhuma skin comprada nesta categoria. Compre com Gold ou Coins na Loja!', 'weapon_skins');
      this.cb.onInspectTarget(null);
      detail.innerHTML = `
        <div class="inv-det-rarity" style="color:#94a3b8">SEU ARSENAL</div>
        <div class="inv-det-name">Acabamento Padrão de Fábrica</div>
        <div class="inv-det-hint">Aqui aparecem apenas as armas e skins que você comprou ou ganhou em caixas.</div>
      `;
      return;
    }

    if (!ownedItems.some((i) => i.uid === this.selectedSkinUid)) {
      this.selectedSkinUid = ownedItems[0].uid;
    }

    for (const item of ownedItems) {
      const skin = getSkinMeta(item.skinId);
      const rConf = RARITY_CONFIG[skin.rarity] || RARITY_CONFIG.Common;
      const wMeta = WEAPON_LIST_FOR_SKINS.find((w) => w.id === item.weaponId);
      const isEqCT = this.save.equippedWeaponSkins.CT[item.weaponId] === item.uid;
      const isEqTR = this.save.equippedWeaponSkins.TR[item.weaponId] === item.uid;
      const isSelected = this.selectedSkinUid === item.uid;
      const fallbackUrl = buildFallbackGradientUrl('#0f172a', rConf.color, `${wMeta?.name || item.weaponId}`);

      const fxIcon = getSkinFxIcon(skin);
      const card = document.createElement('button');
      card.className = `skin-card ${isSelected ? 'selected' : ''} ${(isEqCT || isEqTR) ? 'equipped' : ''}`;
      card.style.borderBottomColor = rConf.color;
      card.innerHTML = `
        <img class="inv-3d-thumb" src="${fallbackUrl}" alt="${skin.name}" />
        <div class="sc-meta">
          <div class="sc-title">${wMeta?.name || item.weaponId} | ${skin.name}${fxIcon}</div>
          <div class="sc-sub">${rConf.label}${item.statTrack ? ` • ST ${item.statKills}` : ''}</div>
        </div>
        ${(isEqCT || isEqTR) ? `<span class="sc-badge">${isEqCT && isEqTR ? 'CT/TR' : isEqCT ? 'CT' : 'TR'}</span>` : ''}
      `;
      bindLazyPreview(
        card.querySelector('img'),
        `wpn:${item.weaponId}:${item.skinId}:${item.statTrack ? 1 : 0}`,
        () => getWeaponPreviewUrl(item.weaponId, item.skinId, item.statTrack),
        fallbackUrl
      );
      card.addEventListener('click', () => {
        this.selectedSkinUid = item.uid;
        this.selectedAgentId = null;
        this.cb.onInspectTarget({ type: 'weapon', item });
        if (skin.hasLightningEffect) this.audio.playThunderEquip?.();
        this.renderInventory();
      });
      grid.appendChild(card);
    }

    const activeOwned = ownedItems.find((i) => i.uid === this.selectedSkinUid) || ownedItems[0];
    if (activeOwned) {
      this._renderWeaponDetail(detail, activeOwned, true);
    }
  }

  _renderWeaponDetail(detail, item, isOwned) {
    const skin = getSkinMeta(item.skinId);
    const rConf = RARITY_CONFIG[skin.rarity] || RARITY_CONFIG.Common;
    const wMeta = WEAPON_LIST_FOR_SKINS.find((w) => w.id === item.weaponId);
    const isEqCT = this.save.equippedWeaponSkins.CT[item.weaponId] === item.uid;
    const isEqTR = this.save.equippedWeaponSkins.TR[item.weaponId] === item.uid;
    const fxLabel = getSkinFxLabel(skin);

    detail.innerHTML = `
      <div class="inv-det-rarity" style="color:${rConf.color}">${rConf.label.toUpperCase()}${fxLabel}</div>
      <div class="inv-det-name">${wMeta?.name || item.weaponId} | ${skin.name}</div>
      <div class="inv-det-hint">${skin.desc || 'Exibindo ambos os lados em 3D • Arraste ou escolha o lado abaixo'}</div>
      <div class="inv-det-actions" style="margin-bottom:6px;">
        <button id="btn-inv-side-both" class="opt-chip active">Ambos os Lados</button>
        <button id="btn-inv-side-left" class="opt-chip">Lado Esquerdo</button>
        <button id="btn-inv-side-right" class="opt-chip">Lado Direito</button>
      </div>
      ${item.statTrack ? `<div class="stattrack-pill">StatTrak™ Abates: ${String(item.statKills || 0).padStart(5, '0')}</div>` : ''}
      <div class="inv-det-actions">
        ${isOwned ? `
          <button id="btn-eq-ct" class="opt-chip ${isEqCT ? 'active' : ''}">Equipar CT</button>
          <button id="btn-eq-tr" class="opt-chip ${isEqTR ? 'active' : ''}">Equipar TR</button>
          <button id="btn-eq-both" class="primary-action-btn">Equipar Ambos</button>
          ${(isEqCT || isEqTR) ? '<button id="btn-uneq-wpn" class="mini-close-btn">Usar Padrão</button>' : ''}
        ` : `<div class="inv-locked-note">Compre na Loja ou abra Caixas para equipar em partida.</div>`}
      </div>
      <div class="inv-det-actions" style="margin-top:6px;">
        <button id="btn-lobby-wpn-cur" class="opt-chip">✋ Segurar no Lobby</button>
      </div>
    `;

    const sideBtns = [
      { id: '#btn-inv-side-both', side: 'both' },
      { id: '#btn-inv-side-left', side: 'left' },
      { id: '#btn-inv-side-right', side: 'right' },
    ];
    sideBtns.forEach(({ id, side }) => {
      detail.querySelector(id)?.addEventListener('click', () => {
        sideBtns.forEach((b) => detail.querySelector(b.id)?.classList.toggle('active', b.side === side));
        this.cb.onSetShowcaseSide?.(side);
      });
    });

    detail.querySelector('#btn-lobby-wpn-cur')?.addEventListener('click', () => {
      const side = this.save.matchPrefs?.side === 'CT' ? 'CT' : 'TR';
      if (isOwned) {
        equipWeaponSkinForSide(this.save, item.uid, side);
      }
      if (side === 'CT') this.save.equippedLobbyWeaponCT = item.weaponId;
      else this.save.equippedLobbyWeaponTR = item.weaponId;
      persistSaveData(this.save);
      this.audio.playBuy?.();
      this._renderLobbyWeaponBar();
      this.cb.onInspectTarget(null);
      this.cb.onRefreshStage?.();
      this.renderInventory();
    });

    if (isOwned) {
      const onEquipSide = (side) => {
        equipWeaponSkinForSide(this.save, item.uid, side);
        if (side === 'CT' || side === 'BOTH') this.save.equippedLobbyWeaponCT = item.weaponId;
        if (side === 'TR' || side === 'BOTH') this.save.equippedLobbyWeaponTR = item.weaponId;
        persistSaveData(this.save);
        if (skin.hasLightningEffect) this.audio.playThunderEquip?.();
        else this.audio.playBuy();
        this._renderLobbyWeaponBar();
        this.cb.onRefreshStage();
        this.renderInventory();
      };
      detail.querySelector('#btn-eq-ct')?.addEventListener('click', () => onEquipSide('CT'));
      detail.querySelector('#btn-eq-tr')?.addEventListener('click', () => onEquipSide('TR'));
      detail.querySelector('#btn-eq-both')?.addEventListener('click', () => onEquipSide('BOTH'));
      detail.querySelector('#btn-uneq-wpn')?.addEventListener('click', () => {
        if (this.save.equippedWeaponSkins.CT[item.weaponId] === item.uid) delete this.save.equippedWeaponSkins.CT[item.weaponId];
        if (this.save.equippedWeaponSkins.TR[item.weaponId] === item.uid) delete this.save.equippedWeaponSkins.TR[item.weaponId];
        persistSaveData(this.save);
        this.cb.onRefreshStage();
        this.renderInventory();
      });
    }
  }

  _getCoveringAgentsForSide(side) {
    const out = [];
    if (side === 'CT' || side === 'BOTH') {
      const agCT = AGENT_SKINS.find((a) => a.id === this.save.equippedAgentCT);
      if (agCT?.coversHands) out.push(`CT: ${agCT.name}`);
    }
    if (side === 'TR' || side === 'BOTH') {
      const agTR = AGENT_SKINS.find((a) => a.id === this.save.equippedAgentTR);
      if (agTR?.coversHands) out.push(`TR: ${agTR.name}`);
    }
    return out;
  }

  _showLobbyWarning(msg) {
    let toast = document.getElementById('lobby-glove-warning-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'lobby-glove-warning-toast';
      toast.className = 'lobby-warning-toast hidden';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(this._warnToastTimer);
    this._warnToastTimer = setTimeout(() => toast.classList.add('hidden'), 5200);
  }

  _warnIfFullBodyCoversGloves(side) {
    const covered = this._getCoveringAgentsForSide(side);
    if (covered.length > 0) {
      this._showLobbyWarning(
        `Aviso: Você está com uma skin completa (${covered.join(' / ')}) que cobre as mãos! A luva ficará oculta em partida até trocar o personagem.`
      );
    }
  }

  _renderGloveDetail(detail, gl, owned) {
    const rConf = RARITY_CONFIG[gl.rarity] || RARITY_CONFIG.Common;
    const eqCT = this.save.equippedGloveCT === gl.id;
    const eqTR = this.save.equippedGloveTR === gl.id;
    const covered = this._getCoveringAgentsForSide('BOTH');
    const coverNotice = covered.length
      ? `<div class="stattrack-pill" style="background:rgba(245,158,11,0.16);border-color:#f59e0b;color:#fde68a;">⚠ Skin completa cobrindo as mãos (${covered.join(' / ')}): a luva fica oculta até trocar de skin.</div>`
      : '';
    detail.innerHTML = `
      <div class="inv-det-rarity" style="color:${rConf.color}">LUVA • ${rConf.label.toUpperCase()}</div>
      <div class="inv-det-name">${gl.name}</div>
      <div class="inv-det-hint">${gl.desc}</div>
      ${coverNotice}
      <div class="inv-det-actions">
        ${owned ? `
          <button id="btn-gl-ct" class="opt-chip ${eqCT ? 'active' : ''}">Equipar CT</button>
          <button id="btn-gl-tr" class="opt-chip ${eqTR ? 'active' : ''}">Equipar TR</button>
          <button id="btn-gl-both" class="primary-action-btn">Equipar Ambos</button>
          ${(eqCT || eqTR) ? '<button id="btn-gl-uneq" class="mini-close-btn">Usar Padrão</button>' : ''}
        ` : `<div class="inv-locked-note">Disponível na aba Luvas ou Caixa de Luvas na Loja.</div>`}
      </div>
    `;
    if (owned) {
      const eq = (side) => {
        if (side === 'CT' || side === 'BOTH') this.save.equippedGloveCT = gl.id;
        if (side === 'TR' || side === 'BOTH') this.save.equippedGloveTR = gl.id;
        persistSaveData(this.save);
        this.audio.playBuy();
        this._warnIfFullBodyCoversGloves(side);
        this.cb.onRefreshStage();
        this.renderInventory();
      };
      detail.querySelector('#btn-gl-ct')?.addEventListener('click', () => eq('CT'));
      detail.querySelector('#btn-gl-tr')?.addEventListener('click', () => eq('TR'));
      detail.querySelector('#btn-gl-both')?.addEventListener('click', () => eq('BOTH'));
      detail.querySelector('#btn-gl-uneq')?.addEventListener('click', () => {
        if (eqCT) this.save.equippedGloveCT = 'glove_tactical_black';
        if (eqTR) this.save.equippedGloveTR = 'glove_tactical_black';
        persistSaveData(this.save);
        this.cb.onRefreshStage();
        this.renderInventory();
      });
    }
  }

  _renderAgentDetail(detail, agent, owned, equipped) {
    const rConf = RARITY_CONFIG[agent.rarity] || RARITY_CONFIG.Common;
    detail.innerHTML = `
      <div class="inv-det-rarity" style="color:${rConf.color}">${agent.side} • ${rConf.label.toUpperCase()}</div>
      <div class="inv-det-name">${agent.name}</div>
      <div class="inv-det-hint">${agent.desc || 'Arraste o operador 3D para inspecionar uniforme e luvas'}</div>
      <div class="inv-det-actions">
        ${owned ? (
          equipped
            ? '<div class="stattrack-pill">OPERADOR EQUIPADO</div><button id="btn-uneq-agent" class="mini-close-btn">Voltar ao Recruta</button>'
            : '<button id="btn-eq-agent" class="primary-action-btn">EQUIPAR OPERADOR</button>'
        ) : '<div class="inv-locked-note">Desbloqueie na aba Personagens ou Caixas da Loja.</div>'}
      </div>
    `;
    detail.querySelector('#btn-eq-agent')?.addEventListener('click', () => {
      if (agent.side === 'CT') {
        this.save.equippedAgentCT = agent.id;
        this.save.matchPrefs.side = 'CT';
      } else {
        this.save.equippedAgentTR = agent.id;
        this.save.matchPrefs.side = 'TR';
      }
      persistSaveData(this.save);
      this.audio.playBuy();
      this.refreshHomeSummary();
      this.cb.onInspectTarget({ type: 'agent', agent });
      this.renderInventory();
    });
    detail.querySelector('#btn-uneq-agent')?.addEventListener('click', () => {
      if (agent.side === 'CT') {
        this.save.equippedAgentCT = 'ct_default_patrol';
        this.save.matchPrefs.side = 'CT';
      } else {
        this.save.equippedAgentTR = 'tr_default_raider';
        this.save.matchPrefs.side = 'TR';
      }
      persistSaveData(this.save);
      this.refreshHomeSummary();
      this.cb.onInspectTarget(null);
      this.renderInventory();
    });
  }

  // =========================================================================
  // STORE: DAILY 24H CRATE + SHOWCASE + MANDATORY CONFIRMATION + 6 TABS
  // =========================================================================
  _stopDailyCountdown() {
    if (this._dailyTimerHandle) {
      clearInterval(this._dailyTimerHandle);
      this._dailyTimerHandle = null;
    }
  }

  _formatDuration(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
    const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
    const ss = String(totalSec % 60).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  _renderDailyBanner() {
    const banner = this.el.shopDailyBanner;
    if (!banner) return;
    if (this.shopTab !== 'daily_cases') {
      banner.classList.add('hidden');
      this._stopDailyCountdown();
      return;
    }
    banner.classList.remove('hidden');

    const updateContent = () => {
      const rem = Math.max(0, (this.save.lastDailyCrateMs || 0) + DAILY_CRATE_CONFIG.cooldownMs - Date.now());
      const ready = rem <= 0;
      banner.innerHTML = `
        <div>
          <div class="dcb-title">🎁 ${DAILY_CRATE_CONFIG.name.toUpperCase()}</div>
          <div class="dcb-sub">${DAILY_CRATE_CONFIG.subtitle}</div>
        </div>
        <div class="dcb-right">
          <div class="dcb-countdown">${ready ? 'PRONTA PARA RESGATE!' : `Próxima em ${this._formatDuration(rem)}`}</div>
          <button id="btn-daily-showcase" class="secondary-action-btn scc-preview-btn">MOSTRUÁRIO</button>
          <button id="btn-claim-daily" class="primary-action-btn" ${ready && !this.rouletteRunning ? '' : 'disabled'}>
            ${ready ? 'RESGATAR GRÁTIS' : 'AGUARDANDO'}
          </button>
        </div>
      `;
      banner.querySelector('#btn-daily-showcase')?.addEventListener('click', () => {
        this._openShowcaseModal({
          rarity: 'Arcane',
          rarityLabel: 'RECOMPENSA DIÁRIA 24H',
          title: DAILY_CRATE_CONFIG.name,
          swatchGrad: 'linear-gradient(135deg, #f59e0b, #fbbf24, #38bdf8)',
          tags: ['Custo: GRÁTIS', 'Cooldown: 24 horas', 'Pool: Moedas, Armas, Luvas e Heróis'],
          desc: DAILY_CRATE_CONFIG.subtitle,
          extraLines: [
            '• Moedas Bônus: 35%',
            '• Comum: 25% | Incomum: 18% | Raro: 12%',
            '• Épico: 6% | Lendário: 3% | Arcane: 1%',
          ],
          actionLabel: ready ? 'RESGATAR GRÁTIS' : 'INDISPONÍVEL',
          canAction: ready,
          onAction: () => this._handleOpenDailyCrate(),
        });
      });
      banner.querySelector('#btn-claim-daily')?.addEventListener('click', () => {
        if (ready) this._handleOpenDailyCrate();
      });
    };

    updateContent();
    this._stopDailyCountdown();
    this._dailyTimerHandle = setInterval(() => {
      if (this.activeTab === 'shop' && this.shopTab === 'daily_cases') {
        updateContent();
      } else {
        this._stopDailyCountdown();
      }
    }, 1000);
  }

  _disposeShowcase3D() {}

  _disposePureViewer() {
    if (this._pureViewerCleanup) {
      this._pureViewerCleanup();
      this._pureViewerCleanup = null;
    }
    this._pureViewerBuyAction = null;
  }

  _closePureSkinViewer() {
    this._disposePureViewer();
    this.el.pureViewer?.classList.add('hidden');
    this.cb.onClosePureInspect?.();
  }

  /**
   * Abre o visualizador 3D isolado reutilizando o WebGLRenderer principal (zero criação de contexto extra, zero bugs visuais).
   */
  _openPureSkinViewer({ rarity, title, mode = 'weapon', weaponItem = null, gloveSkin = null, agentSkin = null, kitSide = null, buyLabel = '', canBuy = false, onBuy = null }) {
    const viewer = this.el.pureViewer;
    const dragZone = document.getElementById('pure-skin-drag-zone');
    if (!viewer || !dragZone) return;

    this._disposePureViewer();
    viewer.classList.remove('hidden');

    const rConf = RARITY_CONFIG[rarity] || RARITY_CONFIG.Common;
    const rEl = document.getElementById('pure-viewer-rarity');
    if (rEl) {
      rEl.textContent = rConf.label.toUpperCase();
      rEl.style.color = rConf.color;
    }
    const tEl = document.getElementById('pure-viewer-title');
    if (tEl) tEl.textContent = title || '';

    const sidesBar = document.getElementById('pure-viewer-sides');
    const buyBtn = document.getElementById('btn-pure-viewer-buy');
    if (buyBtn) {
      if (canBuy && buyLabel && typeof onBuy === 'function') {
        buyBtn.textContent = buyLabel;
        buyBtn.classList.remove('hidden');
        this._pureViewerBuyAction = onBuy;
      } else {
        buyBtn.classList.add('hidden');
        this._pureViewerBuyAction = null;
      }
    }

    if (mode === 'weapon' && sidesBar) {
      sidesBar.classList.remove('hidden');
      const sideBtns = Array.from(sidesBar.querySelectorAll('[data-pv-side]'));
      sideBtns.forEach((b) => {
        b.classList.toggle('active', b.dataset.pvSide === 'both');
        b.onclick = () => {
          sideBtns.forEach((x) => x.classList.toggle('active', x === b));
          this.cb.onSetPureInspectSide?.(b.dataset.pvSide);
        };
      });
    } else {
      sidesBar?.classList.add('hidden');
    }

    let dragPos = null;
    const onDown = (e) => { dragPos = { x: e.clientX, y: e.clientY }; };
    const onMove = (e) => {
      if (!dragPos) return;
      const dx = e.clientX - dragPos.x;
      const dy = e.clientY - dragPos.y;
      dragPos = { x: e.clientX, y: e.clientY };
      this.cb.onDragPureInspect?.(dx, dy);
    };
    const onUp = () => { dragPos = null; };

    dragZone.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    this._pureViewerCleanup = () => {
      dragZone.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    this.cb.onOpenPureInspect?.({ mode, weaponItem, gloveSkin, agentSkin, kitSide });
  }

  _openRanksModal() {
    const modal = this.el.ranksModal;
    const listEl = document.getElementById('ranks-modal-list');
    const subEl = document.getElementById('ranks-modal-sub');
    if (!modal || !listEl) return;

    const currentRank = getRankForXp(this.save.xp || 0);
    if (subEl) {
      subEl.textContent = `Patente atual: ${currentRank.title} (${(this.save.xp || 0).toLocaleString('pt-BR')} XP)`;
    }

    const claimed = this.save.claimedRankIndices || [];
    listEl.innerHTML = '';
    for (const r of RANKS_17) {
      const unlocked = (this.save.xp || 0) >= r.minXp;
      const isClaimed = claimed.includes(r.index);
      const isCurrent = currentRank.index === r.index;
      const row = document.createElement('div');
      row.className = `rank-reward-card ${unlocked ? 'unlocked' : ''} ${isCurrent ? 'current' : ''}`;
      row.style.borderColor = unlocked ? r.color : 'rgba(255,255,255,0.1)';
      row.innerHTML = `
        <div class="rrc-shield">${buildRankShieldSvg(r, 40)}</div>
        <div class="rrc-info">
          <div class="rrc-title" style="color:${r.color}">${r.title} ${isCurrent ? '<span class="rrc-now">ATUAL</span>' : ''}</div>
          <div class="rrc-xp">Requer ${r.minXp.toLocaleString('pt-BR')} XP</div>
          <div class="rrc-prize">Prêmio: +${r.rewardCoins.toLocaleString('pt-BR')} Coins • +${r.rewardGold} Golds</div>
        </div>
        <div class="rrc-action">
          ${isClaimed
            ? '<span class="rrc-badge claimed">RESGATADA</span>'
            : unlocked
              ? `<button class="primary-action-btn rrc-claim-btn" data-rank-idx="${r.index}">RESGATAR</button>`
              : '<span class="rrc-badge locked">BLOQUEADA</span>'}
        </div>
      `;
      row.querySelector('.rrc-claim-btn')?.addEventListener('click', () => {
        const res = claimRankReward(this.save, r);
        if (res.claimed) {
          this.audio.playDailyReward?.();
          this.refreshHeader();
          this._openRanksModal();
        }
      });
      listEl.appendChild(row);
    }
    modal.classList.remove('hidden');
  }

  _renderRarityGroupedCards(container, items, getRarityFn, buildCardFn) {
    const tiers = new Map();
    for (const item of items) {
      const rKey = getRarityFn(item) || 'Common';
      if (!tiers.has(rKey)) tiers.set(rKey, []);
      tiers.get(rKey).push(item);
    }
    const sortedTiers = Array.from(tiers.entries()).sort(([ra], [rb]) => {
      const oa = RARITY_CONFIG[ra]?.order ?? 0;
      const ob = RARITY_CONFIG[rb]?.order ?? 0;
      return oa - ob; // Comum primeiro no topo, Arcane (mais rara) em baixo
    });

    for (const [rKey, groupItems] of sortedTiers) {
      const rConf = RARITY_CONFIG[rKey] || RARITY_CONFIG.Common;
      const header = document.createElement('div');
      header.className = 'shop-rarity-section-header';
      header.style.borderLeftColor = rConf.color;
      header.innerHTML = `
        <span class="srsh-label" style="color:${rConf.color}">${rConf.label}</span>
        <span class="srsh-count">${groupItems.length} ${groupItems.length === 1 ? 'item' : 'itens'}</span>
      `;
      container.appendChild(header);
      for (const item of groupItems) {
        container.appendChild(buildCardFn(item, rConf));
      }
    }
  }

  _openShowcaseModal({ rarity, rarityLabel, title, previewUrl = null, showcaseWeapon = null, swatchGrad, tags = [], desc, extraLines = [], actionLabel, canAction, onAction }) {
    const modal = this.el.showcaseModal;
    if (!modal) return;

    const rConf = RARITY_CONFIG[rarity] || RARITY_CONFIG.Common;
    const rEl = document.getElementById('showcase-rarity');
    if (rEl) {
      rEl.textContent = rarityLabel || rConf.label.toUpperCase();
      rEl.style.color = rConf.color;
    }
    const tEl = document.getElementById('showcase-title');
    if (tEl) tEl.textContent = title;

    const prevEl = document.getElementById('showcase-preview');
    if (prevEl) {
      const imgSrc = previewUrl || (showcaseWeapon ? getWeaponPreviewUrl(showcaseWeapon.weaponId, showcaseWeapon.skinId, !!showcaseWeapon.statTrack) : null);
      prevEl.innerHTML = `
        ${imgSrc
          ? `<img class="showcase-3d-img" src="${imgSrc}" alt="${title}" />`
          : `<div class="showcase-swatch-bar" style="background:${swatchGrad}"></div>`}
        <div class="showcase-tag-list">${tags.map((t) => `<span>${t}</span>`).join('')}</div>
      `;
    }
    const dEl = document.getElementById('showcase-desc');
    if (dEl) dEl.textContent = desc || '';

    const exEl = document.getElementById('showcase-extra');
    if (exEl) {
      exEl.innerHTML = extraLines.map((l) => `<div>${l}</div>`).join('');
      exEl.classList.toggle('hidden', extraLines.length === 0);
    }

    const actBtn = document.getElementById('btn-showcase-action');
    if (actBtn) {
      actBtn.textContent = actionLabel || 'COMPRAR';
      actBtn.disabled = !canAction;
    }
    this._showcaseConfirmAction = canAction ? onAction : null;
    modal.classList.remove('hidden');
  }

  _requestPurchaseConfirm({ title, previewUrl = null, desc, extraHtml = '', priceText, onConfirm }) {
    const modal = this.el.confirmModal;
    if (!modal) return;
    const tEl = document.getElementById('confirm-purchase-title');
    const pWrap = document.getElementById('confirm-purchase-preview');
    const dEl = document.getElementById('confirm-purchase-desc');
    const pEl = document.getElementById('confirm-purchase-price');
    if (tEl) tEl.textContent = title || 'CONFIRMAR COMPRA';
    if (pWrap) {
      if (previewUrl) {
        pWrap.innerHTML = `<img class="confirm-3d-img" src="${previewUrl}" alt="${title}" />`;
        pWrap.classList.remove('hidden');
      } else {
        pWrap.innerHTML = '';
        pWrap.classList.add('hidden');
      }
    }
    if (dEl) {
      if (extraHtml) {
        dEl.innerHTML = '';
        const lead = document.createElement('div');
        lead.className = 'confirm-desc-lead';
        lead.textContent = desc || 'Deseja confirmar esta compra?';
        dEl.appendChild(lead);
        const box = document.createElement('div');
        box.innerHTML = extraHtml;
        while (box.firstChild) dEl.appendChild(box.firstChild);
      } else {
        dEl.textContent = desc || 'Deseja confirmar esta compra?';
      }
    }
    if (pEl) pEl.textContent = priceText || '';
    this._pendingConfirmAction = onConfirm;
    modal.classList.remove('hidden');
  }

  _buildPurchaseButtonsHtml(owned, ownedLabel, goldCost, coinsCost) {
    if (owned) {
      return `<button class="primary-action-btn scc-buy-btn" disabled>${ownedLabel}</button>`;
    }
    const parts = [];
    if (goldCost > 0) {
      const canGold = this.save.gold >= goldCost;
      parts.push(`<button class="primary-action-btn scc-buy-btn scc-buy-gold" data-pay="gold" ${canGold ? '' : 'disabled'}>★ ${goldCost.toLocaleString('pt-BR')} GOLD</button>`);
    }
    if (coinsCost > 0) {
      const canCoins = this.save.silverCoins >= coinsCost;
      parts.push(`<button class="primary-action-btn scc-buy-btn scc-buy-coins" data-pay="coins" ${canCoins ? '' : 'disabled'}>● ${coinsCost.toLocaleString('pt-BR')} COINS</button>`);
    }
    return parts.join('');
  }

  renderShop() {
    const container = document.getElementById('shop-grid');
    if (!container) return;
    clearPreviewQueue();
    this._renderDailyBanner();
    container.innerHTML = '';

    // 1. TAB: CAIXAS & DIÁRIA (12 CAIXAS + CAIXA DIÁRIA)
    if (this.shopTab === 'daily_cases') {
      for (const box of SHOP_CASES) {
        const isGold = box.currency === 'Gold';
        const balance = isGold ? this.save.gold : this.save.silverCoins;
        const canAfford = balance >= box.cost;
        const priceLabel = `${box.cost.toLocaleString('pt-BR')} ${isGold ? 'GOLD' : 'COINS'}`;
        const poolName = box.poolType === 'weapons'
          ? 'CAIXA DE ARMA'
          : box.poolType === 'gloves'
            ? 'CAIXA DE LUVA'
            : box.poolType === 'agents'
              ? 'CAIXA DE PERSONAGEM'
              : box.poolType === 'rgb_mix'
                ? 'ESPECIAL RGB'
                : box.poolType === 'storm_mix'
                  ? 'ESPECIAL TEMPESTADE'
                  : box.poolType === 'symphony_mix'
                    ? 'SINFONIA & LENDAS 🎵'
                    : 'CAIXA MISTA';
        const fallbackUrl = buildFallbackGradientUrl('#1e293b', '#f59e0b', box.name);

        const card = document.createElement('div');
        card.className = 'shop-case-card';
        card.innerHTML = `
          <div class="scc-badge">${poolName}</div>
          <div class="scc-title">${box.name}</div>
          <img class="preview-3d-thumb" src="${fallbackUrl}" alt="${box.name}" />
          <div class="scc-sub">${box.subtitle}</div>
          <div class="scc-rates">
            <span style="color:#9aa5b1">Comum ${Math.round((box.dropRates.Common || 0) * 100)}%</span> •
            <span style="color:#ab47bc">Épico ${Math.round((box.dropRates.Epic || 0) * 100)}%</span> •
            <span style="color:#ff1744">Arcane ${Math.round((box.dropRates.Arcane || 0) * 100)}%</span>
          </div>
          <div class="scc-actions-row">
            <button class="secondary-action-btn scc-preview-btn">VER</button>
            <button class="primary-action-btn scc-buy-btn ${isGold ? 'scc-buy-gold' : 'scc-buy-coins'}" ${canAfford ? '' : 'disabled'}>ABRIR • ${priceLabel}</button>
          </div>
        `;
        const imgEl = card.querySelector('img');
        bindLazyPreview(imgEl, `case:${box.id}`, () => getCasePreviewUrl(box), fallbackUrl);
        const getPreview = () => (imgEl?.src?.startsWith('data:image') ? imgEl.src : getCasePreviewUrl(box));
        const confirmOpen = () => {
          if (!canAfford) return;
          this._requestPurchaseConfirm({
            title: `ABRIR ${box.name.toUpperCase()}`,
            previewUrl: getPreview(),
            desc: 'Você está prestes a abrir esta caixa na roleta de itens.',
            priceText: `Valor: ${priceLabel}`,
            onConfirm: () => this._handleOpenCase(box),
          });
        };
        card.querySelector('.scc-preview-btn')?.addEventListener('click', () => {
          this._openShowcaseModal({
            rarity: box.poolType === 'weapons' || box.poolType === 'storm_mix' || box.poolType === 'rgb_mix' || box.poolType === 'symphony_mix' ? 'Arcane' : 'Legendary',
            rarityLabel: poolName,
            title: box.name,
            previewUrl: getPreview(),
            tags: [`Preço: ${priceLabel}`, box.statTrackChance > 0 ? `Chance StatTrak: ${Math.round(box.statTrackChance * 100)}%` : 'Coleção Garantida'],
            desc: box.subtitle,
            extraLines: [
              `• Comum: ${Math.round((box.dropRates.Common || 0) * 100)}% | Incomum: ${Math.round((box.dropRates.Uncommon || 0) * 100)}% | Raro: ${Math.round((box.dropRates.Rare || 0) * 100)}%`,
              `• Épico: ${Math.round((box.dropRates.Epic || 0) * 100)}% | Lendário: ${Math.round((box.dropRates.Legendary || 0) * 100)}% | Arcane: ${Math.round((box.dropRates.Arcane || 0) * 100)}%`,
            ],
            actionLabel: `ABRIR • ${priceLabel}`,
            canAction: canAfford,
            onAction: confirmOpen,
          });
        });
        card.querySelector('.scc-buy-btn')?.addEventListener('click', confirmOpen);
        container.appendChild(card);
      }
      return;
    }

    // 2. TAB: SKINS DE ARMA OR 5. TAB: FACAS (Separadas por raridade - mais raras em baixo)
    if (this.shopTab === 'weapon_skins' || this.shopTab === 'knives') {
      const isKnifeTab = this.shopTab === 'knives';
      const weaponOptions = WEAPON_LIST_FOR_SKINS.filter((w) => isKnifeTab ? KNIFE_IDS.includes(w.id) : !KNIFE_IDS.includes(w.id));
      const activeWId = isKnifeTab ? this.shopKnifeId : this.shopWeaponId;
      const activeWMeta = weaponOptions.find((w) => w.id === activeWId) || weaponOptions[0];

      const selectorBar = document.createElement('div');
      selectorBar.className = 'shop-case-card';
      selectorBar.style.gridColumn = '1 / -1';
      selectorBar.innerHTML = `
        <div class="scc-badge">${isKnifeTab ? 'ESCOLHA O MODELO DA FACA' : 'ESCOLHA A ARMA PARA APLICAR OU COMPRAR'}</div>
        <select id="shop-weapon-select" class="weapon-pick-select">
          ${weaponOptions.map((w) => `<option value="${w.id}" ${w.id === activeWMeta.id ? 'selected' : ''}>${w.name} (${w.cat})</option>`).join('')}
        </select>
      `;
      selectorBar.querySelector('#shop-weapon-select')?.addEventListener('change', (e) => {
        if (isKnifeTab) this.shopKnifeId = e.target.value;
        else this.shopWeaponId = e.target.value;
        this.renderShop();
      });
      container.appendChild(selectorBar);

      const skinItems = SKINS_CATALOG_40.filter((s) => s.id !== 0 && !s.passExclusive);
      this._renderRarityGroupedCards(
        container,
        skinItems,
        (s) => s.rarity,
        (skin, rConf) => {
          const owned = this.save.unlockedWeaponSkins.some((i) => i.weaponId === activeWMeta.id && Number(i.skinId) === skin.id);
          const goldCost = skin.priceGold || 0;
          const coinsCost = skin.priceCoins || 0;
          const canAny = (goldCost > 0 && this.save.gold >= goldCost) || (coinsCost > 0 && this.save.silverCoins >= coinsCost);
          const fallbackUrl = buildFallbackGradientUrl('#0f172a', rConf.color);
          const fxTag = getSkinFxIcon(skin);

          const card = document.createElement('div');
          card.className = 'shop-case-card';
          card.style.borderTopColor = rConf.color;
          card.innerHTML = `
            <div class="scc-badge" style="color:${rConf.color}">${activeWMeta.name} • ${rConf.label}${fxTag}</div>
            <div class="scc-title">${skin.name}</div>
            <img class="preview-3d-thumb" src="${fallbackUrl}" alt="${activeWMeta.name} ${skin.name}" />
            <div class="scc-sub">${skin.desc}</div>
            <div class="scc-actions-row">
              <button class="secondary-action-btn scc-preview-btn">VISUALIZAR</button>
              ${this._buildPurchaseButtonsHtml(owned, 'NO INVENTÁRIO', goldCost, coinsCost)}
            </div>
          `;
          const imgEl = card.querySelector('img');
          bindLazyPreview(
            imgEl,
            `wpn:${activeWMeta.id}:${skin.id}:${skin.id >= 24 ? 1 : 0}`,
            () => getWeaponPreviewUrl(activeWMeta.id, skin.id, skin.id >= 24),
            fallbackUrl
          );
          const getPreview = () => (imgEl?.src?.startsWith('data:image') ? imgEl.src : getWeaponPreviewUrl(activeWMeta.id, skin.id, skin.id >= 24));
          const confirmBuyWith = (payMode) => {
            const useGold = payMode === 'gold' || (payMode !== 'coins' && goldCost > 0);
            const cost = useGold ? goldCost : coinsCost;
            if (owned || cost <= 0) return;
            if ((useGold ? this.save.gold : this.save.silverCoins) < cost) return;
            const priceLabel = `${cost.toLocaleString('pt-BR')} ${useGold ? 'GOLD' : 'COINS'}`;
            this._requestPurchaseConfirm({
              title: `COMPRAR ${activeWMeta.name} | ${skin.name}`,
              previewUrl: getPreview(),
              desc: skin.hasLightningEffect
                ? 'Skin com raios 3D e trovão ao equipar. Deseja confirmar esta compra?'
                : `Desbloquear ${activeWMeta.name} | ${skin.name} no seu inventário?`,
              priceText: `Preço: ${priceLabel}`,
              onConfirm: () => {
                if (useGold) this.save.gold -= cost;
                else this.save.silverCoins -= cost;
                const entry = addUnlockedWeaponSkin(this.save, activeWMeta.id, skin.id, skin.id >= 24);
                equipWeaponSkinForSide(this.save, entry.uid, 'BOTH');
                if (skin.hasLightningEffect) this.audio.playThunderEquip?.();
                else this.audio.playCaseWin(skin.rarity);
                this.cb.onRefreshStage();
                this.refreshHeader();
                this.renderShop();
              },
            });
          };
          card.querySelector('.scc-preview-btn')?.addEventListener('click', () => {
            if (skin.hasLightningEffect) this.audio.playThunderEquip?.();
            const preferredMode = (goldCost > 0 && this.save.gold >= goldCost) ? 'gold' : (coinsCost > 0 ? 'coins' : 'gold');
            const primaryLabel = goldCost > 0 ? `${goldCost} GOLD` : `${coinsCost} COINS`;
            this._openPureSkinViewer({
              rarity: skin.rarity,
              title: `${activeWMeta.name} | ${skin.name}${fxTag}`,
              mode: 'weapon',
              weaponItem: {
                weaponId: activeWMeta.id,
                skinId: skin.id,
                statTrack: skin.id >= 24,
                statKills: 0,
              },
              buyLabel: owned ? '' : `COMPRAR • ${primaryLabel}`,
              canBuy: !owned && canAny,
              onBuy: () => confirmBuyWith(preferredMode),
            });
          });
          card.querySelector('[data-pay="gold"]')?.addEventListener('click', () => confirmBuyWith('gold'));
          card.querySelector('[data-pay="coins"]')?.addEventListener('click', () => confirmBuyWith('coins'));
          return card;
        }
      );
      return;
    }

    // 3. TAB: PERSONAGENS (Separados por raridade - mais raros em baixo)
    if (this.shopTab === 'agents') {
      const purchasableAgents = AGENT_SKINS.filter((ag) => !ag.passExclusive && !(ag.priceCoins === 0 && ag.priceGold === 0));
      this._renderRarityGroupedCards(
        container,
        purchasableAgents,
        (ag) => ag.rarity,
        (ag, rConf) => {
          const owned = this.save.unlockedAgentIds.includes(ag.id);
          const goldCost = ag.priceGold || 0;
          const coinsCost = ag.priceCoins || 0;
          const canAny = (goldCost > 0 && this.save.gold >= goldCost) || (coinsCost > 0 && this.save.silverCoins >= coinsCost);
          const pal = ag.palette || { suit: '#334155', visor: '#38bdf8' };
          const fallbackUrl = buildFallbackGradientUrl(pal.suit, pal.visor);

          const card = document.createElement('div');
          card.className = 'shop-case-card';
          card.style.borderTopColor = rConf.color;
          card.innerHTML = `
            <div class="scc-badge" style="color:${rConf.color}">${ag.side} • ${rConf.label}</div>
            <div class="scc-title">${ag.name}</div>
            <img class="preview-3d-thumb" src="${fallbackUrl}" alt="${ag.name}" />
            <div class="scc-sub">${ag.desc || ''}</div>
            <div class="scc-actions-row">
              <button class="secondary-action-btn scc-preview-btn">VISUALIZAR</button>
              ${this._buildPurchaseButtonsHtml(owned, 'DESBLOQUEADO', goldCost, coinsCost)}
            </div>
          `;
          const imgEl = card.querySelector('img');
          bindLazyPreview(imgEl, `agent:${ag.id}:std:std`, () => getAgentPreviewUrl(ag), fallbackUrl);
          const getPreview = () => (imgEl?.src?.startsWith('data:image') ? imgEl.src : getAgentPreviewUrl(ag));
          const confirmBuyWith = (payMode) => {
            const useGold = payMode === 'gold' || (payMode !== 'coins' && goldCost > 0);
            const cost = useGold ? goldCost : coinsCost;
            if (owned || cost <= 0) return;
            if ((useGold ? this.save.gold : this.save.silverCoins) < cost) return;
            const priceLabel = `${cost.toLocaleString('pt-BR')} ${useGold ? 'GOLD' : 'COINS'}`;
            this._requestPurchaseConfirm({
              title: `COMPRAR OPERADOR ${ag.name.toUpperCase()}`,
              previewUrl: getPreview(),
              desc: `Personagem exclusivo do time ${ag.side}. Será adicionado ao seu inventário.`,
              priceText: `Preço: ${priceLabel}`,
              onConfirm: () => {
                if (useGold) this.save.gold -= cost;
                else this.save.silverCoins -= cost;
                addUnlockedAgent(this.save, ag.id);
                if (ag.side === 'CT') {
                  this.save.equippedAgentCT = ag.id;
                  this.save.matchPrefs.side = 'CT';
                } else {
                  this.save.equippedAgentTR = ag.id;
                  this.save.matchPrefs.side = 'TR';
                }
                persistSaveData(this.save);
                this.audio.playCaseWin(ag.rarity);
                this.refreshHomeSummary();
                this.cb.onInspectTarget({ type: 'agent', agent: ag });
                this.refreshHeader();
                this.renderShop();
              },
            });
          };
          card.querySelector('.scc-preview-btn')?.addEventListener('click', () => {
            const preferredMode = (goldCost > 0 && this.save.gold >= goldCost) ? 'gold' : (coinsCost > 0 ? 'coins' : 'gold');
            const primaryLabel = goldCost > 0 ? `${goldCost} GOLD` : `${coinsCost} COINS`;
            this._openPureSkinViewer({
              rarity: ag.rarity,
              title: `${ag.side} • ${ag.name}`,
              mode: 'agent',
              agentSkin: ag,
              buyLabel: owned ? '' : `COMPRAR • ${primaryLabel}`,
              canBuy: !owned && canAny,
              onBuy: () => confirmBuyWith(preferredMode),
            });
          });
          card.querySelector('[data-pay="gold"]')?.addEventListener('click', () => confirmBuyWith('gold'));
          card.querySelector('[data-pay="coins"]')?.addEventListener('click', () => confirmBuyWith('coins'));
          return card;
        }
      );
      return;
    }

    // 4. TAB: LUVAS (Separadas por raridade - mais raras em baixo)
    if (this.shopTab === 'gloves') {
      const purchasableGloves = GLOVE_SKINS.filter((gl) => !gl.passExclusive && !(gl.priceCoins === 0 && gl.priceGold === 0));
      this._renderRarityGroupedCards(
        container,
        purchasableGloves,
        (gl) => gl.rarity,
        (gl, rConf) => {
          const owned = (this.save.unlockedGloveIds || []).includes(gl.id);
          const goldCost = gl.priceGold || 0;
          const coinsCost = gl.priceCoins || 0;
          const canAny = (goldCost > 0 && this.save.gold >= goldCost) || (coinsCost > 0 && this.save.silverCoins >= coinsCost);
          const fallbackUrl = buildFallbackGradientUrl(gl.primary || '#1e293b', gl.accent || '#38bdf8');

          const card = document.createElement('div');
          card.className = 'shop-case-card';
          card.style.borderTopColor = rConf.color;
          card.innerHTML = `
            <div class="scc-badge" style="color:${rConf.color}">LUVA TÁTICA • ${rConf.label}</div>
            <div class="scc-title">${gl.name}</div>
            <img class="preview-3d-thumb" src="${fallbackUrl}" alt="${gl.name}" />
            <div class="scc-sub">${gl.desc}</div>
            <div class="scc-actions-row">
              <button class="secondary-action-btn scc-preview-btn">VISUALIZAR</button>
              ${this._buildPurchaseButtonsHtml(owned, 'NO INVENTÁRIO', goldCost, coinsCost)}
            </div>
          `;
          const imgEl = card.querySelector('img');
          bindLazyPreview(imgEl, `glove:${gl.id}`, () => getGlovePreviewUrl(gl), fallbackUrl);
          const getPreview = () => (imgEl?.src?.startsWith('data:image') ? imgEl.src : getGlovePreviewUrl(gl));
          const confirmBuyWith = (payMode) => {
            const useGold = payMode === 'gold' || (payMode !== 'coins' && goldCost > 0);
            const cost = useGold ? goldCost : coinsCost;
            if (owned || cost <= 0) return;
            if ((useGold ? this.save.gold : this.save.silverCoins) < cost) return;
            const priceLabel = `${cost.toLocaleString('pt-BR')} ${useGold ? 'GOLD' : 'COINS'}`;
            this._requestPurchaseConfirm({
              title: `COMPRAR ${gl.name.toUpperCase()}`,
              previewUrl: getPreview(),
              desc: 'Luva 3D articulada exibida em primeira pessoa com todas as armas.',
              priceText: `Preço: ${priceLabel}`,
              onConfirm: () => {
                if (useGold) this.save.gold -= cost;
                else this.save.silverCoins -= cost;
                addUnlockedGlove(this.save, gl.id);
                this.save.equippedGloveCT = gl.id;
                this.save.equippedGloveTR = gl.id;
                persistSaveData(this.save);
                this.audio.playCaseWin(gl.rarity);
                this._warnIfFullBodyCoversGloves('BOTH');
                this.cb.onInspectTarget({ type: 'glove', glove: gl });
                this.refreshHeader();
                this.renderShop();
              },
            });
          };
          card.querySelector('.scc-preview-btn')?.addEventListener('click', () => {
            const preferredMode = (goldCost > 0 && this.save.gold >= goldCost) ? 'gold' : (coinsCost > 0 ? 'coins' : 'gold');
            const primaryLabel = goldCost > 0 ? `${goldCost} GOLD` : `${coinsCost} COINS`;
            this._openPureSkinViewer({
              rarity: gl.rarity,
              title: gl.name,
              mode: 'glove',
              gloveSkin: gl,
              buyLabel: owned ? '' : `COMPRAR • ${primaryLabel}`,
              canBuy: !owned && canAny,
              onBuy: () => confirmBuyWith(preferredMode),
            });
          });
          card.querySelector('[data-pay="gold"]')?.addEventListener('click', () => confirmBuyWith('gold'));
          card.querySelector('[data-pay="coins"]')?.addEventListener('click', () => confirmBuyWith('coins'));
          return card;
        }
      );
      return;
    }

    // 6. TAB: KITS DE TIME (Separados por raridade - mais raros em baixo)
    this._renderRarityGroupedCards(
      container,
      TEAM_KITS,
      (kit) => kit.rarity,
      (kit, rConf) => {
        const owned = (this.save.unlockedKitIds || []).includes(kit.id);
        const goldCost = kit.priceGold || 0;
        const coinsCost = kit.priceCoins || 0;
        const canAny = (goldCost > 0 && this.save.gold >= goldCost) || (coinsCost > 0 && this.save.silverCoins >= coinsCost);
        const ag = AGENT_SKINS.find((a) => a.id === kit.agentId);
        const gl = GLOVE_SKINS.find((g) => g.id === kit.gloveId);
        const sk = getSkinMeta(kit.weaponSkinId);
        const pal = ag?.palette || { suit: '#1e293b', visor: rConf.color };
        const fallbackUrl = buildFallbackGradientUrl(pal.suit, pal.visor || rConf.color);

        const card = document.createElement('div');
        card.className = 'shop-case-card';
        card.style.borderTopColor = rConf.color;
        card.innerHTML = `
          <div class="scc-badge" style="color:${rConf.color}">KIT ${kit.side} • ${rConf.label}</div>
          <div class="scc-title">${kit.name}</div>
          <img class="preview-3d-thumb" src="${fallbackUrl}" alt="${kit.name}" />
          <div class="scc-sub">${kit.desc}</div>
          <div class="scc-actions-row">
            <button class="secondary-action-btn scc-preview-btn">VISUALIZAR</button>
            ${this._buildPurchaseButtonsHtml(owned, 'KIT ADQUIRIDO', goldCost, coinsCost)}
          </div>
        `;
        const imgEl = card.querySelector('img');
        if (ag) {
          bindLazyPreview(
            imgEl,
            `agent:${ag.id}:${kit.side === 'CT' ? 'm4a1' : 'akr'}:${gl?.id || 'std'}`,
            () => getKitPreviewUrl(kit, ag, gl),
            fallbackUrl
          );
        }
        const getPreview = () => (imgEl?.src?.startsWith('data:image') ? imgEl.src : getKitPreviewUrl(kit, ag, gl));
        const confirmBuyWith = (payMode) => {
          const useGold = payMode === 'gold' || (payMode !== 'coins' && goldCost > 0);
          const cost = useGold ? goldCost : coinsCost;
          if (owned || cost <= 0) return;
          if ((useGold ? this.save.gold : this.save.silverCoins) < cost) return;
          const priceLabel = `${cost.toLocaleString('pt-BR')} ${useGold ? 'GOLD' : 'COINS'}`;
          this._requestPurchaseConfirm({
            title: `COMPRAR ${kit.name.toUpperCase()}`,
            previewUrl: getPreview(),
            desc: `Pacote completo ${kit.side}: desbloqueia e equipa automaticamente Operador + Luva + Skin de Arma.`,
            priceText: `Preço: ${priceLabel}`,
            onConfirm: () => {
              if (useGold) this.save.gold -= cost;
              else this.save.silverCoins -= cost;
              applyTeamKit(this.save, kit);
              this.save.matchPrefs.side = kit.side === 'CT' ? 'CT' : 'TR';
              persistSaveData(this.save);
              if (sk.hasLightningEffect) this.audio.playThunderEquip?.();
              else this.audio.playCaseWin(kit.rarity);
              this.refreshHomeSummary();
              if (ag) this.cb.onInspectTarget({ type: 'agent', agent: ag });
              else this.cb.onRefreshStage();
              this.refreshHeader();
              this.renderShop();
            },
          });
        };
        card.querySelector('.scc-preview-btn')?.addEventListener('click', () => {
          const preferredMode = (goldCost > 0 && this.save.gold >= goldCost) ? 'gold' : (coinsCost > 0 ? 'coins' : 'gold');
          const primaryLabel = goldCost > 0 ? `${goldCost} GOLD` : `${coinsCost} COINS`;
          this._openPureSkinViewer({
            rarity: kit.rarity,
            title: `${kit.name} (${kit.side})`,
            mode: 'agent',
            agentSkin: ag || AGENT_SKINS[0],
            gloveSkin: gl || null,
            weaponItem: { weaponId: kit.side === 'CT' ? 'm4a1' : 'akr', skinId: kit.weaponSkinId || 0, statTrack: false },
            kitSide: kit.side,
            buyLabel: owned ? '' : `COMPRAR KIT • ${primaryLabel}`,
            canBuy: !owned && canAny,
            onBuy: () => confirmBuyWith(preferredMode),
          });
        });
        card.querySelector('[data-pay="gold"]')?.addEventListener('click', () => confirmBuyWith('gold'));
        card.querySelector('[data-pay="coins"]')?.addEventListener('click', () => confirmBuyWith('coins'));
        return card;
      }
    );
  }

  _handleOpenDailyCrate() {
    if (this.rouletteRunning) return;
    const rem = Math.max(0, (this.save.lastDailyCrateMs || 0) + DAILY_CRATE_CONFIG.cooldownMs - Date.now());
    if (rem > 0) return;

    this.save.lastDailyCrateMs = Date.now();
    persistSaveData(this.save);
    this.audio.playDailyReward?.();

    const dailyBox = { ...DAILY_CRATE_CONFIG, poolType: 'daily_mix', statTrackChance: 0.15 };
    const wonResult = openCase(dailyBox);
    this._grantRouletteReward(wonResult);
    this._runRouletteAnimation(dailyBox, wonResult);
  }

  _handleOpenCase(box) {
    if (this.rouletteRunning) return;
    const isGold = box.currency === 'Gold';
    if ((isGold ? this.save.gold : this.save.silverCoins) < box.cost) return;

    if (isGold) this.save.gold -= box.cost;
    else this.save.silverCoins -= box.cost;
    persistSaveData(this.save);
    this.refreshHeader();

    const wonResult = openCase(box);
    this._grantRouletteReward(wonResult);
    this._runRouletteAnimation(box, wonResult);
  }

  _grantRouletteReward(wonResult) {
    if (wonResult.itemCategory === 'coins_bundle') {
      this.save.silverCoins += wonResult.silver || 0;
      this.save.gold += wonResult.gold || 0;
      persistSaveData(this.save);
      this.refreshHeader();
    } else if (wonResult.itemCategory === 'weapon_skin') {
      const entry = addUnlockedWeaponSkin(this.save, wonResult.weaponId, wonResult.item.id, wonResult.statTrack);
      wonResult.entryUid = entry.uid;
    } else if (wonResult.itemCategory === 'glove_skin') {
      addUnlockedGlove(this.save, wonResult.item.id);
    } else if (wonResult.itemCategory === 'agent_skin') {
      addUnlockedAgent(this.save, wonResult.item.id);
    }
  }

  _runRouletteAnimation(box, wonResult) {
    this.rouletteRunning = true;
    const modal = this.el.rouletteModal;
    const track = this.el.rouletteTrack;
    const resultBox = this.el.rouletteResult;
    const closeBtn = document.getElementById('btn-roulette-close');
    if (closeBtn) closeBtn.disabled = true;
    resultBox.innerHTML = '';
    track.innerHTML = '';
    track.style.transition = 'none';
    track.style.transform = 'translateX(0px)';
    modal.classList.remove('hidden');

    const totalSlots = 42;
    const winIdx = 34;
    for (let i = 0; i < totalSlots; i++) {
      const itemData = i === winIdx ? wonResult : openCase(box);
      const rConf = RARITY_CONFIG[itemData.rarity] || RARITY_CONFIG.Common;
      const cell = document.createElement('div');
      cell.className = 'roulette-cell';
      cell.style.borderBottomColor = rConf.color;
      if (itemData.itemCategory === 'coins_bundle') {
        const s = itemData.item;
        cell.innerHTML = `
          <div class="rc-swatch" style="background:linear-gradient(135deg,${s.primary},${s.secondary},${s.accent})"></div>
          <div class="rc-name">MOEDAS</div>
          <div class="rc-skin">${s.name}</div>
        `;
      } else if (itemData.itemCategory === 'weapon_skin') {
        const s = itemData.item;
        const ic = getSkinFxIcon(s);
        cell.innerHTML = `
          <div class="rc-swatch" style="background:linear-gradient(135deg,${s.primary},${s.secondary},${s.accent})"></div>
          <div class="rc-name">${itemData.weaponName}</div>
          <div class="rc-skin">${s.name}${ic}</div>
        `;
      } else if (itemData.itemCategory === 'glove_skin') {
        const gl = itemData.item;
        cell.innerHTML = `
          <div class="rc-swatch" style="background:linear-gradient(135deg,${gl.primary},${gl.knuckle},${gl.accent})"></div>
          <div class="rc-name">LUVA 3D</div>
          <div class="rc-skin">${gl.name}</div>
        `;
      } else {
        const ag = itemData.item;
        cell.innerHTML = `
          <div class="rc-swatch" style="background:linear-gradient(135deg,${ag.palette.suit},${ag.palette.vest},${ag.palette.visor})"></div>
          <div class="rc-name">${ag.side} OPERADOR</div>
          <div class="rc-skin">${ag.name}</div>
        `;
      }
      track.appendChild(cell);
    }

    const cardStep = 128;
    const jitter = (Math.random() - 0.5) * 44;
    const targetX = -(winIdx * cardStep - 220 + jitter);

    requestAnimationFrame(() => {
      track.style.transition = 'transform 3.8s cubic-bezier(0.08, 0.85, 0.14, 1)';
      track.style.transform = `translateX(${targetX}px)`;
    });

    let tickCount = 0;
    const tickTimer = setInterval(() => {
      tickCount++;
      if (tickCount < 18) this.audio.playCaseTick();
    }, 170);

    setTimeout(() => {
      clearInterval(tickTimer);
      this.rouletteRunning = false;
      if (closeBtn) closeBtn.disabled = false;
      if (wonResult.item?.hasLightningEffect) this.audio.playThunderEquip?.();
      else this.audio.playCaseWin(wonResult.rarity);

      const rConf = RARITY_CONFIG[wonResult.rarity] || RARITY_CONFIG.Common;
      let title = wonResult.item.name;
      if (wonResult.itemCategory === 'weapon_skin') {
        title = `${wonResult.weaponName} | ${wonResult.item.name}${wonResult.statTrack ? ' (StatTrak™)' : ''}`;
      } else if (wonResult.itemCategory === 'agent_skin') {
        title = `${wonResult.item.side} • ${wonResult.item.name}`;
      } else if (wonResult.itemCategory === 'glove_skin') {
        title = `Luva • ${wonResult.item.name}`;
      }

      const canEquip = wonResult.itemCategory !== 'coins_bundle';
      resultBox.innerHTML = `
        <div class="rr-rarity" style="color:${rConf.color}">${rConf.label.toUpperCase()}</div>
        <div class="rr-title">${title}</div>
        ${canEquip ? '<button id="btn-roulette-equip" class="primary-action-btn">EQUIPAR AGORA</button>' : ''}
      `;

      resultBox.querySelector('#btn-roulette-equip')?.addEventListener('click', () => {
        if (wonResult.itemCategory === 'weapon_skin' && wonResult.entryUid) {
          equipWeaponSkinForSide(this.save, wonResult.entryUid, 'BOTH');
          if (wonResult.item?.hasLightningEffect) this.audio.playThunderEquip?.();
          this.cb.onRefreshStage();
        } else if (wonResult.itemCategory === 'glove_skin') {
          this.save.equippedGloveCT = wonResult.item.id;
          this.save.equippedGloveTR = wonResult.item.id;
          persistSaveData(this.save);
          this._warnIfFullBodyCoversGloves('BOTH');
          this.cb.onInspectTarget({ type: 'glove', glove: wonResult.item });
        } else if (wonResult.itemCategory === 'agent_skin') {
          if (wonResult.item.side === 'CT') {
            this.save.equippedAgentCT = wonResult.item.id;
            this.save.matchPrefs.side = 'CT';
          } else {
            this.save.equippedAgentTR = wonResult.item.id;
            this.save.matchPrefs.side = 'TR';
          }
          persistSaveData(this.save);
          this.refreshHomeSummary();
          this.cb.onInspectTarget({ type: 'agent', agent: wonResult.item });
        }
        modal.classList.add('hidden');
      });
      this.refreshHeader();
      this.renderShop();
    }, 3950);
  }

  // =========================================================================
  // PROFILE & ACCOUNT INSIDE SETTINGS
  // =========================================================================
  renderProfile() {
    const rank = getRankForXp(this.save.xp);
    const next = getNextRank(this.save.xp);
    const kd = this.save.deaths > 0 ? (this.save.kills / this.save.deaths).toFixed(2) : this.save.kills.toFixed(2);

    const nameInp = document.getElementById('profile-name-input');
    if (nameInp) {
      nameInp.value = this.save.playerName;
      nameInp.classList.toggle('gold-pass-name', isElitePassGoldName(this.save));
    }

    const statsEl = document.getElementById('profile-stats-grid');
    if (statsEl) {
      statsEl.innerHTML = `
        <div class="pstat-card"><div class="ps-lbl">PATENTE</div><div class="ps-val" style="color:${rank.color}">${rank.title}</div></div>
        <div class="pstat-card"><div class="ps-lbl">XP TOTAL</div><div class="ps-val">${this.save.xp}${next ? ` / ${next.minXp}` : ''}</div></div>
        <div class="pstat-card"><div class="ps-lbl">ABATES / MORTES</div><div class="ps-val">${this.save.kills} / ${this.save.deaths} (K/D ${kd})</div></div>
        <div class="pstat-card"><div class="ps-lbl">VITÓRIAS</div><div class="ps-val">${this.save.wins}</div></div>
      `;
    }

    const avatarRow = document.getElementById('profile-avatar-row');
    if (avatarRow) {
      avatarRow.innerHTML = '';
      const ep = ensureElitePassState(this.save);
      const currentKey = ep.equippedAvatarKey || '';
      AVATARS_CATALOG.forEach((av) => {
        const isOwned = !av.passExclusive || ep.unlockedAvatarIds.includes(av.key);
        const isActive = av.passExclusive
          ? currentKey === av.key
          : !currentKey && Number(this.save.avatarId) === av.id;
        const b = document.createElement('button');
        b.type = 'button';
        b.title = isOwned ? av.name : `${av.name} (Exclusivo Passe de Elite)`;
        b.className = `avatar-pick-btn ${isActive ? 'active' : ''} ${av.passExclusive ? 'exclusive-av' : ''} ${!isOwned ? 'pass-locked' : ''}`;
        b.innerHTML = renderAvatarContentHtml(av);
        b.addEventListener('click', () => {
          if (!isOwned) {
            this.el.settingsModal?.classList.add('hidden');
            this.openElitePassModal();
            return;
          }
          if (av.passExclusive) {
            ep.equippedAvatarKey = av.key;
          } else {
            ep.equippedAvatarKey = '';
            this.save.avatarId = av.id;
          }
          persistSaveData(this.save);
          this.refreshHeader();
          this.renderProfile();
        });
        avatarRow.appendChild(b);
      });
    }

    this._renderGoogleAuthStatus();
  }

  _setElitePassSubView(view = 'tracks') {
    const showMissions = view === 'missions';
    document.getElementById('ep-tracks-view')?.classList.toggle('hidden', showMissions);
    document.getElementById('ep-missions-view')?.classList.toggle('hidden', !showMissions);
  }

  openElitePassModal() {
    this._setElitePassSubView('tracks');
    this.renderElitePassModal();
    this.el.elitePassModal?.classList.remove('hidden');
  }

  _buildPassRewardVisualData(reward) {
    if (!reward) return { html: '<span>—</span>', lazy: null };
    if (reward.type === 'coins') {
      return {
        html: `<div class="ep-cur-amt coins">+${reward.amount.toLocaleString('pt-BR')}<span>COINS</span></div>`,
        lazy: null,
      };
    }
    if (reward.type === 'gold') {
      return {
        html: `<div class="ep-cur-amt gold">+${reward.amount}<span>GOLD</span></div>`,
        lazy: null,
      };
    }
    if (reward.type === 'avatar') {
      const av = AVATARS_CATALOG.find((a) => a.key === reward.avatarKey);
      return { html: av ? renderAvatarContentHtml(av) : '<span>★</span>', lazy: null };
    }
    const rConf = RARITY_CONFIG[reward.rarity || 'Common'] || RARITY_CONFIG.Common;
    if (reward.type === 'weapon_skin') {
      const skinMeta = SKINS_CATALOG_40.find((s) => s.id === Number(reward.skinId));
      const c1 = skinMeta?.colors?.[0] || '#12161f';
      const c2 = skinMeta?.colors?.[1] || rConf.color || '#cbd5e1';
      const fallbackUrl = buildFallbackGradientUrl(c1, c2, String(reward.weaponId || 'ARMA').toUpperCase());
      const cacheKey = `wpn:${reward.weaponId}:${reward.skinId}:${reward.statTrack ? 1 : 0}`;
      return {
        html: `<img class="ep-lazy-img" src="${fallbackUrl}" alt="${reward.label || ''}" />`,
        lazy: {
          cacheKey,
          fallbackUrl,
          renderFn: () => getWeaponPreviewUrl(reward.weaponId, reward.skinId, !!reward.statTrack),
        },
      };
    }
    if (reward.type === 'glove') {
      const gl = GLOVE_SKINS.find((g) => g.id === reward.gloveId);
      const fallbackUrl = buildFallbackGradientUrl(gl?.primary || '#181d26', gl?.accent || rConf.color || '#cbd5e1', 'LUVA');
      const cacheKey = `glove:${gl?.id || 'default'}`;
      return {
        html: `<img class="ep-lazy-img" src="${fallbackUrl}" alt="${reward.label || ''}" />`,
        lazy: gl ? { cacheKey, fallbackUrl, renderFn: () => getGlovePreviewUrl(gl) } : null,
      };
    }
    if (reward.type === 'agent') {
      const ag = AGENT_SKINS.find((a) => a.id === reward.agentId);
      const pal = ag?.palette || { suit: '#1e2430', visor: '#cbd5e1' };
      const fallbackUrl = buildFallbackGradientUrl(pal.suit, pal.visor, ag?.name || 'AGENTE');
      const cacheKey = `agent:${ag?.id || 'default'}:std:std`;
      return {
        html: `<img class="ep-lazy-img" src="${fallbackUrl}" alt="${reward.label || ''}" />`,
        lazy: ag ? { cacheKey, fallbackUrl, renderFn: () => getAgentPreviewUrl(ag) } : null,
      };
    }
    if (reward.type === 'bundle') {
      const subAg = reward.items?.find((x) => x.type === 'agent');
      const subWpn = reward.items?.find((x) => x.type === 'weapon_skin');
      if (subAg) {
        const ag = AGENT_SKINS.find((a) => a.id === subAg.agentId);
        if (ag) {
          const pal = ag.palette || { suit: '#1e2430', visor: '#f8fafc' };
          const fallbackUrl = buildFallbackGradientUrl(pal.suit, pal.visor, ag.name || 'AGENTE');
          const cacheKey = `agent:${ag.id}:std:std`;
          return {
            html: `<img class="ep-lazy-img" src="${fallbackUrl}" alt="${reward.label || ''}" />`,
            lazy: { cacheKey, fallbackUrl, renderFn: () => getAgentPreviewUrl(ag) },
          };
        }
      }
      if (subWpn) {
        const skinMeta = SKINS_CATALOG_40.find((s) => s.id === Number(subWpn.skinId));
        const fallbackUrl = buildFallbackGradientUrl(skinMeta?.colors?.[0] || '#12161f', skinMeta?.colors?.[1] || '#f8fafc', String(subWpn.weaponId || '').toUpperCase());
        const cacheKey = `wpn:${subWpn.weaponId}:${subWpn.skinId}:${subWpn.statTrack ? 1 : 0}`;
        return {
          html: `<img class="ep-lazy-img" src="${fallbackUrl}" alt="${reward.label || ''}" />`,
          lazy: { cacheKey, fallbackUrl, renderFn: () => getWeaponPreviewUrl(subWpn.weaponId, subWpn.skinId, !!subWpn.statTrack) },
        };
      }
    }
    return { html: '<span>★</span>', lazy: null };
  }

  renderElitePassModal() {
    clearPreviewQueue();
    const ep = ensureElitePassState(this.save);
    const info = getElitePassTierInfo(this.save);

    const tierPill = document.getElementById('ep-tier-pill');
    const statusPill = document.getElementById('ep-status-pill');
    const xpFill = document.getElementById('ep-xp-fill');
    const xpText = document.getElementById('ep-xp-text');
    const btn50 = document.getElementById('btn-ep-unlock-50');
    const btn100 = document.getElementById('btn-ep-unlock-100');
    const goldDetailBar = document.getElementById('ep-gold-detail-bar');
    const missionsBtn = document.getElementById('btn-ep-open-missions');
    const missionsDot = document.getElementById('ep-missions-dot');
    const claimAllBtn = document.getElementById('btn-ep-claim-all');

    if (tierPill) tierPill.textContent = `NÍVEL ${info.tier} / ${info.maxTiers}`;
    if (statusPill) {
      statusPill.className = `ep-status-pill ${ep.unlockedPct >= 100 ? 'pct100' : ep.unlockedPct >= 50 ? 'pct50' : ''}`;
      statusPill.textContent = ep.unlockedPct >= 100
        ? 'PASSE COMPLETO (100%)'
        : ep.unlockedPct >= 50
          ? 'PASSE 50% ATIVO'
          : 'GRATUITO';
    }
    if (xpFill) xpFill.style.width = `${info.pctInTier}%`;
    if (xpText) {
      xpText.textContent = info.tier >= info.maxTiers
        ? `${info.xp.toLocaleString('pt-BR')} XP • NÍVEL MÁXIMO`
        : `${info.currentTierXp} / ${info.xpPerTier} XP (Próx. Nv.${info.tier + 1})`;
    }
    if (btn50) {
      btn50.disabled = ep.unlockedPct >= 50;
      btn50.textContent = ep.unlockedPct >= 50 ? 'Passe 50% Ativo ✓' : 'Comprar por 500 golds • Passe 50%';
    }
    if (btn100) {
      btn100.disabled = ep.unlockedPct >= 100;
      btn100.textContent = ep.unlockedPct >= 100
        ? 'Passe Completo ✓'
        : ep.unlockedPct >= 50
          ? 'Completar 1100 golds • Passe completo'
          : 'Comprar 1600 golds • Passe completo';
    }
    if (goldDetailBar) {
      if (ep.unlockedPct >= 100) {
        goldDetailBar.innerHTML = '<span><strong>PASSE COMPLETO ATIVO:</strong> Toda a Trilha Gratuita e Trilha Paga (Nv.1–20) liberadas conforme seu nível.</span>';
      } else if (ep.unlockedPct >= 50) {
        goldDetailBar.innerHTML = '<span><strong>PASSE 50% ATIVO (Nv.1–10):</strong> Complete por <strong>1.100 Golds</strong> para liberar Nv.11–20 (+260 Golds, +3.000 Coins, 5 Skins, Karambit Corvo Ápice, Oni &amp; Phantom).</span>';
      } else {
        goldDetailBar.innerHTML = `
          <span><strong>500 GOLDS (50%):</strong> Nv.1–10 • 4 Skins (Baioneta M9), 1 Agente, 1 Luva, +300G &amp; +1.800C</span>
          <span class="ep-gdb-sep">|</span>
          <span><strong>1.600 GOLDS (100%):</strong> Nv.1–20 • 9 Skins (Karambit Ápice), 3 Agentes, 3 Luvas, +560G &amp; +4.800C</span>
        `;
      }
    }

    const claimedMissionIds = ep.claimedMissions || [];
    const readyMissionsCount = ELITE_PASS_MISSIONS.filter(
      (m) => !claimedMissionIds.includes(m.id) && Number(ep.missions?.[m.stat] || 0) >= m.target
    ).length;
    missionsDot?.classList.toggle('hidden', readyMissionsCount === 0);
    if (missionsBtn) {
      const lbl = missionsBtn.querySelector('span:first-child');
      if (lbl) lbl.textContent = readyMissionsCount > 0 ? `Missões (${readyMissionsCount})` : 'Missões';
    }

    const hasClaimableTier = ELITE_PASS_TIERS.some(
      (t) =>
        info.tier >= t.tier &&
        (!ep.claimedFree.includes(t.tier) || (isEliteRewardTrackUnlocked(ep, t.tier, 'paid') && !ep.claimedPaid.includes(t.tier)))
    );
    if (claimAllBtn) claimAllBtn.disabled = !hasClaimableTier;

    const viewport = document.getElementById('ep-tracks-viewport');
    const prevScrollLeft = viewport ? viewport.scrollLeft : 0;
    const grid = document.getElementById('ep-tracks-grid');
    if (grid) {
      grid.innerHTML = '';
      ELITE_PASS_TIERS.forEach((tObj) => {
        const reached = info.tier >= tObj.tier;
        const col = document.createElement('div');
        col.className = `ep-tier-col ${reached ? 'reached' : ''}`;

        const freeVisual = this._buildPassRewardVisualData(tObj.free);
        const paidVisual = this._buildPassRewardVisualData(tObj.paid);

        const buildTrackCard = (reward, track, visual) => {
          const rConf = RARITY_CONFIG[reward?.rarity || 'Common'] || RARITY_CONFIG.Common;
          const isPaid = track === 'paid';
          const passOk = isEliteRewardTrackUnlocked(ep, tObj.tier, track);
          const isClaimed = isPaid ? ep.claimedPaid.includes(tObj.tier) : ep.claimedFree.includes(tObj.tier);
          const canClaim = reached && passOk && !isClaimed;

          let btnLabel = 'BLOQUEADO';
          let btnClass = '';
          if (isClaimed) {
            btnLabel = 'JÁ RESGATADO ✓';
            btnClass = 'claimed';
          } else if (canClaim) {
            btnLabel = 'RESGATAR';
            btnClass = 'claimable';
          } else if (!passOk) {
            btnLabel = `NÍVEL ${tObj.tier}`;
          } else {
            btnLabel = `NÍVEL ${tObj.tier}`;
          }

          return `
            <div class="ep-reward-card ${track} ${isClaimed ? 'claimed' : ''} ${!reached || !passOk ? 'locked' : ''}" data-eptrackcard="${track}" style="border-top-color:${rConf.color}">
              <div class="ep-rc-tag">
                <span class="ep-rc-track-lbl">${isPaid ? 'PAGO' : 'GRÁTIS'}</span>
                <span class="ep-rc-rar" style="color:${rConf.color}">${rConf.label.toUpperCase()}</span>
              </div>
              <div class="ep-rc-mid">
                <div class="ep-rc-thumb">${visual.html}</div>
                <div class="ep-rc-name">${reward?.label || ''}</div>
              </div>
              <button type="button" class="ep-rc-btn ${btnClass}" data-eptier="${tObj.tier}" data-eptrack="${track}" ${canClaim ? '' : 'disabled'}>${btnLabel}</button>
            </div>
          `;
        };

        col.innerHTML = `
          ${buildTrackCard(tObj.free, 'free', freeVisual)}
          <div class="ep-tier-node">NV.${tObj.tier}${tObj.isHalfMilestone ? ' • 50%' : tObj.isFinalMilestone ? ' • 100% ★' : ''}</div>
          ${buildTrackCard(tObj.paid, 'paid', paidVisual)}
        `;

        if (freeVisual.lazy) {
          const imgEl = col.querySelector('[data-eptrackcard="free"] img.ep-lazy-img');
          if (imgEl) bindLazyPreview(imgEl, freeVisual.lazy.cacheKey, freeVisual.lazy.renderFn, freeVisual.lazy.fallbackUrl);
        }
        if (paidVisual.lazy) {
          const imgEl = col.querySelector('[data-eptrackcard="paid"] img.ep-lazy-img');
          if (imgEl) bindLazyPreview(imgEl, paidVisual.lazy.cacheKey, paidVisual.lazy.renderFn, paidVisual.lazy.fallbackUrl);
        }

        col.querySelectorAll('.ep-rc-btn.claimable').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (this._epClaimBusy || btn.disabled) return;
            this._epClaimBusy = true;
            btn.disabled = true;
            btn.textContent = 'JÁ RESGATADO ✓';
            btn.className = 'ep-rc-btn claimed';
            try {
              const tierNum = Number(btn.dataset.eptier);
              const track = btn.dataset.eptrack;
              const res = claimElitePassReward(this.save, tierNum, track);
              if (res.ok) {
                this.audio.playCaseWin(res.reward?.rarity || 'Rare');
                this.refreshAll();
                this.renderElitePassModal();
              } else {
                this.renderElitePassModal();
              }
            } finally {
              this._epClaimBusy = false;
            }
          });
        });
        grid.appendChild(col);

        if (tObj.tier === ELITE_PASS_CONFIG.halfTier) {
          const div = document.createElement('div');
          div.className = 'ep-milestone-divider';
          div.innerHTML = '<span>50% (500G)</span>';
          grid.appendChild(div);
        }
      });

      if (viewport && prevScrollLeft > 0) {
        viewport.scrollLeft = prevScrollLeft;
      }
    }

    const missionsRow = document.getElementById('ep-missions-row');
    if (missionsRow) {
      missionsRow.innerHTML = '';
      const claimedIds = ep.claimedMissions || [];
      ELITE_PASS_MISSIONS.forEach((m) => {
        const cur = Number(ep.missions?.[m.stat] || 0);
        const isClaimed = claimedIds.includes(m.id);
        const pct = isClaimed ? 100 : Math.min(100, Math.round((cur / m.target) * 100));
        const ready = !isClaimed && cur >= m.target;
        const mBtnLabel = isClaimed ? 'CONCLUÍDA ✓' : ready ? 'RESGATAR' : 'ATIVO';
        const mBtnClass = isClaimed ? 'claimed' : ready ? 'ready' : '';
        const card = document.createElement('div');
        card.className = `ep-mission-card ${isClaimed ? 'claimed' : ''}`;
        card.innerHTML = `
          <div class="ep-m-top">
            <span>${m.title}</span>
            <span class="ep-m-xp">+${m.xpReward} XP</span>
          </div>
          <div class="ep-m-desc">${m.desc}</div>
          <div class="ep-m-bar-wrap">
            <div class="ep-m-track"><div class="ep-m-fill" style="width:${pct}%"></div></div>
            <span class="ep-m-prog">${isClaimed ? m.target : Math.min(cur, m.target)}/${m.target}</span>
            <button type="button" class="ep-m-claim-btn ${mBtnClass}" ${ready ? '' : 'disabled'}>${mBtnLabel}</button>
          </div>
        `;
        card.querySelector('.ep-m-claim-btn.ready')?.addEventListener('click', (e) => {
          const btn = e.currentTarget;
          if (this._epClaimBusy || btn.disabled) return;
          this._epClaimBusy = true;
          btn.disabled = true;
          try {
            const res = claimElitePassMission(this.save, m);
            if (res.ok) {
              this.audio.playDailyReward?.();
              this.refreshAll();
              this.renderElitePassModal();
            }
          } finally {
            this._epClaimBusy = false;
          }
        });
        missionsRow.appendChild(card);
      });
    }
  }

  openSettings(isInMatch = false, defaultTab = 'controls') {
    const s = this.save.settings;
    const setVal = (id, lblId, val, suffix = '') => {
      const el = document.getElementById(id);
      const lbl = document.getElementById(lblId);
      if (el) el.value = String(val);
      if (lbl) lbl.textContent = `${val}${suffix}`;
    };

    setVal('set-general-sens', 'set-general-sens-val', Math.round((s.generalSensitivity ?? 1.0) * 100), '%');
    setVal('set-hipfire-sens', 'set-hipfire-sens-val', Math.round((s.hipfireSensitivity ?? 1.0) * 100), '%');
    setVal('set-scope2x-sens', 'set-scope2x-sens-val', Math.round((s.scope2xSensitivity ?? 1.0) * 100), '%');
    setVal('set-scope6x-sens', 'set-scope6x-sens-val', Math.round((s.scope6xSensitivity ?? 1.0) * 100), '%');
    setVal('set-touch-sens', 'set-touch-sens-val', Math.round(s.touchSensitivity * 100), '%');
    setVal('set-mouse-sens', 'set-mouse-sens-val', Math.round(s.mouseSensitivity * 100), '%');
    setVal('set-fov', 'set-fov-val', s.fov, '°');
    setVal('set-master-vol', 'set-master-vol-val', Math.round(s.masterVolume * 100), '%');
    setVal('set-sfx-vol', 'set-sfx-vol-val', Math.round(s.sfxVolume * 100), '%');
    setVal('set-music-vol', 'set-music-vol-val', Math.round(s.lobbyMusicVolume * 100), '%');

    const invY = document.getElementById('set-invert-y');
    if (invY) invY.checked = !!s.invertY;
    const sh = document.getElementById('set-shadows');
    if (sh) sh.checked = !!s.shadowsEnabled;
    const fps = document.getElementById('set-show-fps');
    if (fps) fps.checked = !!s.showFps;
    const gr = document.getElementById('set-graphics');
    if (gr) gr.value = s.graphicsQuality || 'high';
    const tfps = document.getElementById('set-target-fps');
    if (tfps) tfps.value = String(s.targetFps || 60);
    const tm = document.getElementById('set-touch-mode');
    if (tm) tm.value = s.touchMode || 'auto';
    const mu = document.getElementById('set-muted');
    if (mu) mu.checked = !!s.muted;

    const hb = s.hudButtons || DEFAULT_HUD_BUTTONS;
    const setHbtn = (id, key) => {
      const el = document.getElementById(id);
      if (el) el.checked = hb[key] !== false;
    };
    setHbtn('set-hbtn-swap', 'swap');
    setHbtn('set-hbtn-reload', 'reload');
    setHbtn('set-hbtn-crouch', 'crouch');
    setHbtn('set-hbtn-jump', 'jump');
    setHbtn('set-hbtn-alt', 'alt');
    setHbtn('set-hbtn-nade', 'nade');
    setHbtn('set-hbtn-drop', 'drop');
    setHbtn('set-hbtn-lean-left', 'leanLeft');
    setHbtn('set-hbtn-lean-right', 'leanRight');

    const profileTabBtn = document.querySelector('.set-tab-btn[data-settab="profile"]');
    profileTabBtn?.classList.toggle('hidden', !!isInMatch);
    const safeTab = (isInMatch && defaultTab === 'profile') ? 'controls' : defaultTab;

    if (!isInMatch) {
      this.renderProfile();
    } else {
      document.getElementById('set-pane-profile')?.classList.add('hidden');
    }

    document.querySelectorAll('.set-tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.settab === safeTab));
    document.querySelectorAll('.set-pane').forEach((p) => {
      if (isInMatch && p.id === 'set-pane-profile') {
        p.classList.add('hidden');
      } else {
        p.classList.toggle('hidden', p.id !== `set-pane-${safeTab}`);
      }
    });

    document.getElementById('set-match-actions')?.classList.toggle('hidden', !isInMatch);
    this.el.settingsModal?.classList.remove('hidden');
  }
}
