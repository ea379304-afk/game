import { WEAPONS, UTILITY_ITEMS } from './weapons.js';
import { ALL_KNIVES_CATALOG } from './matchFlowAndArsenal3D.js';

export class HudController {
  constructor(callbacks) {
    this.cb = callbacks;
    this.el = {
      hudRoot: document.getElementById('hud-root'),
      minimap: document.getElementById('minimap-canvas'),
      radarWrap: document.getElementById('hud-radar-wrap'),
      scoreWrap: document.getElementById('hud-score-wrap'),
      zone: document.getElementById('zone-label'),
      fps: document.getElementById('fps-counter'),
      scoreT: document.getElementById('score-t'),
      scoreCt: document.getElementById('score-ct'),
      timer: document.getElementById('round-timer'),
      phase: document.getElementById('round-phase'),
      aliveT: document.getElementById('alive-t'),
      aliveCt: document.getElementById('alive-ct'),
      killfeed: document.getElementById('killfeed'),
      crosshair: document.getElementById('crosshair'),
      hitmarker: document.getElementById('hitmarker'),
      damageFloatLayer: document.getElementById('damage-float-layer'),
      dropLabelsLayer: document.getElementById('dropped-labels-layer'),
      scopeOverlay: document.getElementById('scope-overlay'),
      rifleSightOverlay: document.getElementById('rifle-sight-overlay'),
      deathScreen: document.getElementById('death-screen'),
      deathKiller: document.getElementById('death-killer'),
      deathTimer: document.getElementById('death-timer'),
      flashOverlay: document.getElementById('flash-overlay'),
      damageOverlay: document.getElementById('damage-overlay'),
      contextPrompt: document.getElementById('context-prompt'),
      bombProgressBox: document.getElementById('bomb-progress-box'),
      bombProgressLabel: document.getElementById('bomb-progress-label'),
      bombProgressFill: document.getElementById('bomb-progress-fill'),
      pointerBanner: document.getElementById('pointer-lock-banner'),
      hp: document.getElementById('hud-hp'),
      hpWrap: document.querySelector('.vital-num'),
      hpFill: document.getElementById('hud-hp-fill'),
      armor: document.getElementById('hud-armor'),
      armorFill: document.getElementById('hud-armor-fill'),
      kit: document.getElementById('hud-kit'),
      c4: document.getElementById('hud-c4'),
      money: document.getElementById('hud-money'),
      weaponName: document.getElementById('hud-weapon-name'),
      weaponSkinTag: document.getElementById('hud-weapon-skin-tag'),
      reloadBadge: document.getElementById('hud-reload-badge'),
      ammoClip: document.getElementById('hud-ammo-clip'),
      ammoReserve: document.getElementById('hud-ammo-reserve'),
      buyMenu: document.getElementById('buy-menu'),
      buyGrid: document.getElementById('buy-grid'),
      buyMoney: document.getElementById('buy-money'),
      buySubtitle: document.getElementById('buy-subtitle'),
      scoreboard: document.getElementById('scoreboard-modal'),
      sbMatchInfo: document.getElementById('scoreboard-match-info'),
      sbScoreT: document.getElementById('sb-score-t'),
      sbScoreCt: document.getElementById('sb-score-ct'),
      sbListT: document.getElementById('sb-list-t'),
      sbListCt: document.getElementById('sb-list-ct'),
      roundBanner: document.getElementById('round-banner'),
      roundBannerTitle: document.getElementById('round-banner-title'),
      roundBannerSub: document.getElementById('round-banner-sub'),
      matchEndActions: document.getElementById('match-end-actions'),
      touchControls: document.getElementById('touch-controls'),
      tbtnInteract: document.getElementById('tbtn-interact'),
      tbtnCrouch: document.getElementById('tbtn-crouch'),
      tbtnLeanLeft: document.getElementById('tbtn-lean-left'),
      tbtnLeanRight: document.getElementById('tbtn-lean-right'),
      desktopStanceBar: document.getElementById('desktop-stance-bar'),
      dbtnLeanLeft: document.getElementById('dbtn-lean-left'),
      dbtnLeanRight: document.getElementById('dbtn-lean-right'),
      btnMute: document.getElementById('btn-hud-mute'),
      btnBuy: document.getElementById('btn-hud-buy'),
      spectateBar: document.getElementById('spectate-bar'),
      spectateKicker: document.getElementById('spectate-kicker'),
      spectateTargetName: document.getElementById('spectate-target-name'),
      btnSpecPrev: document.getElementById('btn-spec-prev'),
      btnSpecNext: document.getElementById('btn-spec-next'),
    };

    this.mmCtx = this.el.minimap.getContext('2d');
    this.hitTimer = null;
    this._autoSprinting = false;
    this._hudCache = {};
    this._radarFovGrad = null;
    this._radarGradHalf = 0;
    this.touchInput = {
      moveX: 0,
      moveY: 0,
      walkOnly: false,
      lookDX: 0,
      lookDY: 0,
      firing: false,
      crouch: false,
      sprint: false,
      interactHeld: false,
      usedTouch: false,
    };

    this._bindButtons();
    this._bindTouchControls();
  }

  _bindTap(el, handler) {
    if (!el) return;
    let lastTouchMs = 0;
    el.addEventListener('touchstart', (e) => {
      e.preventDefault();
      e.stopPropagation();
      lastTouchMs = performance.now();
      this.touchInput.usedTouch = true;
      handler();
    });
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (performance.now() - lastTouchMs < 420) return;
      handler();
    });
  }

  _bindButtons() {
    this._bindTap(document.getElementById('btn-hud-buy'), () => this.cb.toggleBuyMenu());
    this._bindTap(document.getElementById('btn-close-buy'), () => this.cb.toggleBuyMenu(false));
    this._bindTap(document.getElementById('btn-hud-score'), () => this.cb.toggleScoreboard());
    this._bindTap(document.getElementById('btn-close-scoreboard'), () => this.cb.toggleScoreboard(false));
    this._bindTap(this.el.btnMute, () => this.cb.toggleMute());
    this._bindTap(document.getElementById('btn-hud-pause'), () => this.cb.requestPause());
    this._bindTap(document.getElementById('btn-play-again'), () => this.cb.restartMatch());
    this._bindTap(document.getElementById('btn-back-lobby'), () => this.cb.exitToLobby());
    this._bindTap(this.el.dbtnLeanLeft, () => this.cb.onToggleLean?.(-1));
    this._bindTap(this.el.dbtnLeanRight, () => this.cb.onToggleLean?.(1));
    this._bindTap(this.el.tbtnLeanLeft, () => this.cb.onToggleLean?.(-1));
    this._bindTap(this.el.tbtnLeanRight, () => this.cb.onToggleLean?.(1));
    this._bindTap(this.el.btnSpecPrev, () => this.cb.onCycleSpectate?.(-1));
    this._bindTap(this.el.btnSpecNext, () => this.cb.onCycleSpectate?.(1));
  }

  _bindTouchControls() {
    const markTouch = () => {
      this.touchInput.usedTouch = true;
    };
    window.addEventListener('touchstart', markTouch, { passive: true });

    const joyZone = document.getElementById('touch-joystick-zone');
    const joyKnob = document.getElementById('touch-joystick-knob');
    let joyTouchId = null;
    let joyCenter = { x: 0, y: 0 };
    const maxR = 42;

    const resetJoy = () => {
      joyTouchId = null;
      this.touchInput.moveX = 0;
      this.touchInput.moveY = 0;
      this.touchInput.walkOnly = false;
      if (this._autoSprinting) {
        this._autoSprinting = false;
        this.cb.onSetSprint?.(false);
      }
      joyKnob.style.transform = 'translate(-50%, -50%)';
    };

    joyZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      markTouch();
      const t = e.changedTouches[0];
      joyTouchId = t.identifier;
      const rect = joyZone.getBoundingClientRect();
      joyCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    });

    joyZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === joyTouchId) {
          const dx = t.clientX - joyCenter.x;
          const dy = t.clientY - joyCenter.y;
          const dist = Math.hypot(dx, dy);
          const clamped = Math.min(maxR, dist);
          const nx = dist > 0.01 ? (dx / dist) * clamped : 0;
          const ny = dist > 0.01 ? (dy / dist) * clamped : 0;
          joyKnob.style.transform = `translate(calc(-50% + ${nx}px), calc(-50% + ${ny}px))`;
          this.touchInput.moveX = nx / maxR;
          this.touchInput.moveY = -ny / maxR;
          this.touchInput.walkOnly = dist < maxR * 0.42;
          const shouldSprint = this.touchInput.moveY >= 0.45 && !this.touchInput.walkOnly && !this.touchInput.crouch;
          if (shouldSprint !== this._autoSprinting) {
            this._autoSprinting = shouldSprint;
            this.cb.onSetSprint?.(shouldSprint);
          }
        }
      }
    });

    joyZone.addEventListener('touchend', resetJoy);
    joyZone.addEventListener('touchcancel', resetJoy);

    const lookZone = document.getElementById('touch-look-zone');
    let lookTouchId = null;
    let lastLook = { x: 0, y: 0 };

    lookZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      markTouch();
      if (lookTouchId === null) {
        const t = e.changedTouches[0];
        lookTouchId = t.identifier;
        lastLook = { x: t.clientX, y: t.clientY };
      }
    });

    lookZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === lookTouchId) {
          this.touchInput.lookDX += t.clientX - lastLook.x;
          this.touchInput.lookDY += t.clientY - lastLook.y;
          lastLook = { x: t.clientX, y: t.clientY };
        }
      }
    });

    const endLook = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === lookTouchId) lookTouchId = null;
      }
    };
    lookZone.addEventListener('touchend', endLook);
    lookZone.addEventListener('touchcancel', endLook);

    const fireBtn = document.getElementById('tbtn-fire');
    let fireTouchId = null;
    let fireLast = { x: 0, y: 0 };
    fireBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      markTouch();
      if (fireTouchId !== null) return;
      const t = e.changedTouches[0];
      fireTouchId = t.identifier;
      fireLast = { x: t.clientX, y: t.clientY };
      this.touchInput.firing = true;
      this.cb.onTriggerFire();
    });
    fireBtn.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === fireTouchId) {
          this.touchInput.lookDX += t.clientX - fireLast.x;
          this.touchInput.lookDY += t.clientY - fireLast.y;
          fireLast = { x: t.clientX, y: t.clientY };
        }
      }
    });
    const endFire = () => {
      fireTouchId = null;
      this.touchInput.firing = false;
    };
    fireBtn.addEventListener('touchend', endFire);
    fireBtn.addEventListener('touchcancel', endFire);

    document.getElementById('tbtn-alt').addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.cb.onAltFire();
    });
    document.getElementById('tbtn-jump').addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.cb.onJump();
    });
    this.el.tbtnCrouch.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.touchInput.crouch = !this.touchInput.crouch;
      if (this.touchInput.crouch) {
        this._autoSprinting = false;
      }
      this.el.tbtnCrouch.classList.toggle('active', this.touchInput.crouch);
    });
    document.getElementById('tbtn-reload').addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.cb.onReload();
    });
    document.getElementById('tbtn-swap').addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.cb.onCycleWeapon();
    });
    document.getElementById('tbtn-nade').addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.cb.selectSlot(4);
    });
    document.getElementById('tbtn-drop').addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.cb.onDropWeapon();
    });

    this.el.tbtnInteract.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.touchInput.interactHeld = true;
      this.cb.onInteractTap();
    });
    this.el.tbtnInteract.addEventListener('touchend', () => {
      this.touchInput.interactHeld = false;
    });
    this.el.tbtnInteract.addEventListener('touchcancel', () => {
      this.touchInput.interactHeld = false;
    });
  }

  applySafeInsets(insets) {
    if (!insets) return;
    const r = document.documentElement.style;
    r.setProperty('--safe-top', `${insets.top || 0}px`);
    r.setProperty('--safe-right', `${insets.right || 0}px`);
    r.setProperty('--safe-bottom', `${insets.bottom || 0}px`);
    r.setProperty('--safe-left', `${insets.left || 0}px`);
  }

  /**
   * Positions, scales, and fades every touch button and HUD widget according to saved layout.
   */
  applyHudLayout(layout) {
    if (!layout) return;
    const mapIds = {
      joystick:  document.getElementById('touch-joystick-zone'),
      fire:      document.getElementById('tbtn-fire'),
      alt:       document.getElementById('tbtn-alt'),
      jump:      document.getElementById('tbtn-jump'),
      crouch:    document.getElementById('tbtn-crouch'),
      leanLeft:  this.el.tbtnLeanLeft,
      leanRight: this.el.tbtnLeanRight,
      reload:    document.getElementById('tbtn-reload'),
      swap:      document.getElementById('tbtn-swap'),
      nade:      document.getElementById('tbtn-nade'),
      drop:      document.getElementById('tbtn-drop'),
      interact:  document.getElementById('tbtn-interact'),
      radar:     this.el.radarWrap,
      score:     this.el.scoreWrap,
    };

    for (const [key, elem] of Object.entries(mapIds)) {
      const cfg = layout[key];
      if (!elem || !cfg) continue;
      elem.style.left = `${cfg.xPct}%`;
      elem.style.top = `${cfg.yPct}%`;
      elem.style.right = 'auto';
      elem.style.bottom = 'auto';
      elem.style.transform = `translate(-50%, -50%) scale(${cfg.scale || 1})`;
      elem.style.opacity = String(cfg.opacity ?? 0.85);
    }
  }

  applyHudButtonsVisibility(hudButtons = {}) {
    const toggleVis = (el, key) => {
      if (!el) return;
      el.style.display = hudButtons[key] === false ? 'none' : '';
    };
    toggleVis(document.getElementById('tbtn-swap'), 'swap');
    toggleVis(document.getElementById('tbtn-reload'), 'reload');
    toggleVis(document.getElementById('tbtn-crouch'), 'crouch');
    toggleVis(document.getElementById('tbtn-jump'), 'jump');
    toggleVis(document.getElementById('tbtn-nade'), 'nade');
    toggleVis(document.getElementById('tbtn-drop'), 'drop');
    toggleVis(document.getElementById('tbtn-alt'), 'alt');
    toggleVis(this.el.tbtnLeanLeft, 'leanLeft');
    toggleVis(this.el.tbtnLeanRight, 'leanRight');
    toggleVis(this.el.dbtnLeanLeft, 'leanLeft');
    toggleVis(this.el.dbtnLeanRight, 'leanRight');
  }

  updateTouchAutoSprint() {
    const shouldSprint = this.touchInput.moveY >= 0.45 && !this.touchInput.crouch && !this.touchInput.walkOnly;
    if (shouldSprint !== this._autoSprinting) {
      this._autoSprinting = shouldSprint;
      this.cb.onSetSprint?.(shouldSprint);
    }
  }

  syncStanceButtons(leanTarget = 0, _sprinting = false, crouching = false) {
    this.el.tbtnLeanLeft?.classList.toggle('active', leanTarget < 0);
    this.el.tbtnLeanRight?.classList.toggle('active', leanTarget > 0);
    this.el.dbtnLeanLeft?.classList.toggle('active', leanTarget < 0);
    this.el.dbtnLeanRight?.classList.toggle('active', leanTarget > 0);
    this.el.tbtnCrouch?.classList.toggle('active', !!crouching);
  }

  updateTouchVisibility(touchMode, modalOpen) {
    let show = false;
    if (!modalOpen) {
      if (touchMode === 'always') show = true;
      else if (touchMode === 'hidden') show = false;
      else show = this.touchInput.usedTouch || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
    }
    this.el.touchControls.classList.toggle('hidden', !show);
    this.el.desktopStanceBar?.classList.toggle('hidden', show || modalOpen);
    this.el.pointerBanner.classList.toggle('hidden', show || document.pointerLockElement !== null || modalOpen);
  }

  setInMatchVisible(inMatch) {
    this.el.hudRoot?.classList.toggle('hidden', !inMatch);
    if (!inMatch) {
      this.el.touchControls?.classList.add('hidden');
      this.el.desktopStanceBar?.classList.add('hidden');
      this.el.pointerBanner?.classList.add('hidden');
      this.el.deathScreen?.classList.add('hidden');
      this.el.scopeOverlay?.classList.add('hidden');
      this.el.rifleSightOverlay?.classList.add('hidden');
      this.el.buyMenu?.classList.add('hidden');
      this.el.scoreboard?.classList.add('hidden');
      this.el.roundBanner?.classList.add('hidden');
      this.el.spectateBar?.classList.add('hidden');
      this.el.damageOverlay?.classList.remove('damage-flicker', 'low-hp-pulse');
      this.el.damageOverlay?.style.setProperty('--dmg-alpha', '0');
      if (this.el.dropLabelsLayer) this.el.dropLabelsLayer.innerHTML = '';
    }
  }

  setBuyButtonVisible(visible) {
    this.el.btnBuy?.classList.toggle('hidden', !visible);
  }

  setMuteLabel(muted) {
    if (!this.el.btnMute) return;
    this.el.btnMute.textContent = muted ? '✕' : '♪';
    this.el.btnMute.style.borderColor = muted ? '#ef4444' : '';
  }

  setFps(fpsValue, visible) {
    if (!this.el.fps) return;
    this.el.fps.classList.toggle('hidden', !visible);
    if (visible) this.el.fps.textContent = `${Math.round(fpsValue)} FPS`;
  }

  triggerHitmarker(dmg, isHeadshot, isKill) {
    this.el.hitmarker.classList.add('active');
    this.el.hitmarker.classList.toggle('kill', isKill || isHeadshot);
    clearTimeout(this.hitTimer);
    this.hitTimer = setTimeout(() => {
      this.el.hitmarker.classList.remove('active', 'kill');
    }, 150);

    const div = document.createElement('div');
    div.className = `dmg-float ${isHeadshot ? 'hs' : ''}`;
    div.textContent = isHeadshot ? `HS -${dmg}` : `-${dmg}`;
    this.el.damageFloatLayer.appendChild(div);
    setTimeout(() => div.remove(), 660);
  }

  setSpectating(active, targetName = '', allyCount = 0) {
    if (!this.el.spectateBar) return;
    this.el.spectateBar.classList.toggle('hidden', !active);
    if (active) {
      if (this.el.spectateTargetName) this.el.spectateTargetName.textContent = targetName || 'Aliado';
      if (this.el.spectateKicker) {
        this.el.spectateKicker.textContent = allyCount > 1
          ? 'TELA DO COMPANHEIRO • Q/C TROCAR'
          : 'TELA DO COMPANHEIRO';
      }
      if (this.el.btnSpecPrev) this.el.btnSpecPrev.style.display = allyCount > 1 ? '' : 'none';
      if (this.el.btnSpecNext) this.el.btnSpecNext.style.display = allyCount > 1 ? '' : 'none';
    }
  }

  addKillfeed(killerName, victimName, weaponName, isHeadshot, killerIsGold = false, victimIsGold = false) {
    const entry = document.createElement('div');
    entry.className = `kf-entry ${isHeadshot ? 'hs' : ''}`;
    const kSpan = document.createElement('span');
    if (killerIsGold) kSpan.className = 'gold-pass-name';
    kSpan.textContent = killerName;
    const midSpan = document.createElement('span');
    midSpan.textContent = ` [${weaponName}${isHeadshot ? ' ★' : ''}] `;
    const vSpan = document.createElement('span');
    if (victimIsGold) vSpan.className = 'gold-pass-name';
    vSpan.textContent = victimName;
    entry.append(kSpan, midSpan, vSpan);
    this.el.killfeed.prepend(entry);
    while (this.el.killfeed.children.length > 4) {
      this.el.killfeed.lastChild.remove();
    }
    setTimeout(() => entry.remove(), 5000);
  }

  triggerDamagePulse() {
    const ov = this.el.damageOverlay;
    if (!ov) return;
    ov.classList.remove('damage-flicker');
    void ov.offsetWidth;
    ov.classList.add('damage-flicker');
    clearTimeout(this.dmgPulseTimer);
    this.dmgPulseTimer = setTimeout(() => {
      ov.classList.remove('damage-flicker');
    }, 440);
  }

  showDeathScreen(killerName, weaponName, remainingSec, respawnEnabled) {
    const wasHidden = this.el.deathScreen.classList.contains('hidden');
    this.el.deathScreen.classList.remove('hidden');
    if (wasHidden) {
      this.el.deathScreen.querySelectorAll('.blood-drip, .death-blood-edge').forEach((node) => {
        node.style.animation = 'none';
        void node.offsetWidth;
        node.style.animation = '';
      });
    }
    this.el.deathKiller.textContent = `${killerName} [${weaponName}]`;
    const s = Math.max(1, Math.ceil(remainingSec));
    this.el.deathTimer.textContent = respawnEnabled ? `Voltando em ${s}s...` : `Aguarde ${s}s...`;
  }

  hideDeathScreen() {
    this.el.deathScreen.classList.add('hidden');
    this.el.damageOverlay?.classList.remove('damage-flicker', 'low-hp-pulse');
  }

  showBanner(title, sub, isMatchEnd = false) {
    this.el.roundBannerTitle.textContent = title;
    this.el.roundBannerSub.textContent = sub;
    this.el.matchEndActions.classList.toggle('hidden', !isMatchEnd);
    this.el.roundBanner.classList.toggle('gg-victory', title === 'GG');
    this.el.roundBanner.classList.remove('hidden');
  }

  hideBanner() {
    this.el.roundBanner.classList.remove('gg-victory');
    this.el.roundBanner.classList.add('hidden');
  }

  updateDroppedWeaponLabels(labels) {
    const layer = this.el.dropLabelsLayer;
    if (!layer) return;
    if (!labels || !labels.length) {
      if (layer.childElementCount > 0) layer.innerHTML = '';
      return;
    }
    layer.innerHTML = '';
    for (const l of labels) {
      const pill = document.createElement('div');
      pill.className = 'drop-float-pill';
      pill.style.left = `${l.x}px`;
      pill.style.top = `${l.y}px`;
      pill.style.borderColor = l.color;
      pill.textContent = `${l.label} (${l.timeLeft.toFixed(1)}s)`;
      layer.appendChild(pill);
    }
  }

  renderBuyMenu(playerState, canBuy, onBuyWeapon, onBuyUtility, gameMode = 'defuse') {
    this.el.buyMoney.textContent = `$${playerState.money}`;
    this.el.buySubtitle.textContent = canBuy
      ? 'Loja ativa • Toque para comprar e equipar na partida'
      : 'Volte para perto da base ou aguarde a fase de compra da próxima rodada';

    const grid = this.el.buyGrid;
    grid.innerHTML = '';

    const weaponOrder = gameMode === 'pistols'
      ? ['deagle', 'usp', 'g22']
      : ['akr', 'm4a1', 'awm', 'deagle', 'usp', 'g22', 'mp7', 'p90', 'sm1014', 'm16'];
    for (const id of weaponOrder) {
      const w = WEAPONS[id];
      if (!w || (w.team !== 'BOTH' && w.team !== playerState.team)) continue;
      const owned = playerState.slots[w.slot] === id;
      const canAfford = playerState.money >= w.price;
      const btn = document.createElement('button');
      btn.className = `buy-item ${owned ? 'owned' : ''}`;
      btn.disabled = !canBuy || !canAfford || owned;
      btn.innerHTML = `
        <div class="buy-item-top"><span>${w.name}</span><span class="buy-item-price">${owned ? 'EQUIPADA' : `$${w.price}`}</span></div>
        <div class="buy-item-cat">${w.category}</div>
        <div class="buy-item-desc">${w.desc}</div>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onBuyWeapon(id);
      });
      grid.appendChild(btn);
    }

    for (const u of UTILITY_ITEMS) {
      if (u.team && u.team !== playerState.team) continue;
      let alreadyMax = false;
      let badgeLabel = `$${u.price}`;
      if (u.id === 'medkit') {
        if ((playerState.medkitBoughtCount || 0) >= 1) {
          alreadyMax = true;
          badgeLabel = 'COMPRADO';
        } else if (playerState.hp >= 100) {
          alreadyMax = true;
          badgeLabel = 'HP CHEIO';
        }
      }
      if (u.id === 'kevlar' && playerState.armor >= 100) { alreadyMax = true; badgeLabel = 'EQUIPADO'; }
      if (u.id === 'helmet' && playerState.armor >= 100 && playerState.helmet) { alreadyMax = true; badgeLabel = 'EQUIPADO'; }
      if (u.id === 'defuse' && playerState.hasDefuseKit) { alreadyMax = true; badgeLabel = 'EQUIPADO'; }
      if (['he', 'smoke', 'flash'].includes(u.id) && playerState.nades[u.id] >= 1) { alreadyMax = true; badgeLabel = 'EQUIPADO'; }

      const btn = document.createElement('button');
      btn.className = `buy-item ${alreadyMax ? 'owned' : ''}`;
      btn.disabled = !canBuy || playerState.money < u.price || alreadyMax;
      btn.innerHTML = `
        <div class="buy-item-top"><span>${u.name}</span><span class="buy-item-price">${badgeLabel}</span></div>
        <div class="buy-item-cat">${u.cat}</div>
        <div class="buy-item-desc">${u.desc}</div>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onBuyUtility(u.id);
      });
      grid.appendChild(btn);
    }

    for (const k of ALL_KNIVES_CATALOG) {
      const kWeapon = WEAPONS[k.id];
      const kPrice = kWeapon ? kWeapon.price : k.price;
      const owned = playerState.slots[3] === k.id || (k.id === 'm9_bayonet' && playerState.slots[3] === 'm9');
      const canAfford = playerState.money >= kPrice;
      const btn = document.createElement('button');
      btn.className = `buy-item ${owned ? 'owned' : ''}`;
      btn.disabled = !canBuy || !canAfford || owned;
      btn.innerHTML = `
        <div class="buy-item-top"><span>🔪 ${k.name.toUpperCase()}</span><span class="buy-item-price">${owned ? 'EQUIPADA' : `$${kPrice}`}</span></div>
        <div class="buy-item-cat">Faca • Slot 3</div>
        <div class="buy-item-desc">${k.drawStyle === 'butterfly_flip' ? 'Balisong articulada com giro fluido na mão.' : k.drawStyle === 'karambit_spin' ? 'Lâmina curva com anel giratório tático.' : 'Baioneta militar serrilhada de combate.'}</div>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onBuyWeapon(k.id);
      });
      grid.appendChild(btn);
    }
  }

  renderScoreboard(playerState, playerName, bots, scoreT, scoreCT, gameMode = 'defuse', playerIsGold = false) {
    this.el.sbScoreT.textContent = scoreT;
    this.el.sbScoreCt.textContent = scoreCT;
    const modeLabels = {
      defuse: 'DESARME • MELHOR DE 15',
      wingman: 'ALIADOS • SITE A',
      tdm: 'MATA-MATA • 30 ABATES',
      armsrace: 'CORRIDA ARMADA',
      sniper: 'DUELO DE SNIPERS',
      pistols: 'MODO PISTOLA • 30 ABATES',
      training: 'TREINAMENTO TÁTICO',
    };
    this.el.sbMatchInfo.textContent = modeLabels[gameMode] || 'PARTIDA TÁTICA';

    const all = [
      {
        name: `${playerName} (VOCÊ)`,
        team: playerState.team,
        kills: playerState.kills,
        deaths: playerState.deaths,
        alive: playerState.alive,
        isPlayer: true,
        isGold: !!playerIsGold,
      },
      ...bots.map((b) => ({
        name: b.name,
        team: b.team,
        kills: b.kills,
        deaths: b.deaths,
        alive: b.alive,
        isPlayer: false,
        isGold: false,
      })),
    ];

    const renderTeam = (team, container) => {
      container.innerHTML = '';
      all
        .filter((p) => p.team === team)
        .sort((a, b) => b.kills - a.kills)
        .forEach((p) => {
          const row = document.createElement('div');
          row.className = `sb-row ${p.isPlayer ? 'me' : ''} ${p.alive ? '' : 'dead'}`;
          const nameEl = document.createElement('span');
          nameEl.className = `sb-name ${p.isGold ? 'gold-pass-name' : ''}`;
          nameEl.textContent = p.name;
          const kdEl = document.createElement('span');
          kdEl.className = 'sb-kd';
          kdEl.textContent = `${p.kills} / ${p.deaths}`;
          row.append(nameEl, kdEl);
          container.appendChild(row);
        });
    };

    renderTeam('T', this.el.sbListT);
    renderTeam('CT', this.el.sbListCt);
  }

  updateHud({
    playerState,
    bots,
    map,
    c4,
    scoreT,
    scoreCT,
    roundPhase,
    roundTimer,
    spreadPx,
    isScoped,
    scopeMode,
    flashAlpha,
    damageAlpha,
    contextPrompt,
    bombProgress,
    bombProgressLabel,
    skinName,
  }) {
    const c = this._hudCache;
    const setText = (k, el, val) => {
      if (!el) return;
      const s = String(val);
      if (c[k] !== s) {
        c[k] = s;
        el.textContent = s;
      }
    };

    if (!c.scoreShown) {
      c.scoreShown = true;
      this.el.scoreWrap?.classList.remove('hidden');
    }
    setText('scoreT', this.el.scoreT, scoreT);
    setText('scoreCT', this.el.scoreCt, scoreCT);

    const secs = Math.max(0, Math.ceil(roundTimer));
    const timerStr = c4
      ? `${Math.ceil(c4.timer)}s`
      : `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
    setText('timer', this.el.timer, timerStr);

    const phaseMap = {
      BUY: 'COMPRA',
      LIVE: 'COMBATE',
      PLANTED: 'C4 ATIVA',
      ROUND_END: 'FIM RODADA',
      MATCH_END: 'ENCERRADO',
      DM: 'MATA-MATA',
      ARMSRACE: 'CORRIDA ARMADA',
      SNIPER: 'SNIPERS',
      PISTOLS: 'PISTOLAS',
      TRAINING: 'TREINAMENTO',
    };
    setText('phase', this.el.phase, phaseMap[roundPhase] || roundPhase);

    let aliveT = playerState.team === 'T' && playerState.alive ? 1 : 0;
    let aliveCT = playerState.team === 'CT' && playerState.alive ? 1 : 0;
    for (let i = 0; i < bots.length; i++) {
      const b = bots[i];
      if (!b.alive) continue;
      if (b.team === 'T') aliveT++;
      else aliveCT++;
    }
    setText('aliveT', this.el.aliveT, aliveT);
    setText('aliveCT', this.el.aliveCt, aliveCT);

    const hpClamped = Math.max(0, Math.round(playerState.hp));
    const armorClamped = Math.max(0, Math.round(playerState.armor));
    setText('hp', this.el.hp, hpClamped);
    const isLowHp = playerState.hp <= 30;
    if (c.isLowHp !== isLowHp) {
      c.isLowHp = isLowHp;
      this.el.hpWrap.classList.toggle('low', isLowHp);
    }
    const hpW = `${Math.min(100, hpClamped)}%`;
    if (this.el.hpFill && c.hpW !== hpW) {
      c.hpW = hpW;
      this.el.hpFill.style.width = hpW;
    }
    setText('armor', this.el.armor, armorClamped);
    const armorW = `${Math.min(100, armorClamped)}%`;
    if (this.el.armorFill && c.armorW !== armorW) {
      c.armorW = armorW;
      this.el.armorFill.style.width = armorW;
    }
    const hideKit = !playerState.hasDefuseKit;
    if (c.hideKit !== hideKit) {
      c.hideKit = hideKit;
      this.el.kit.classList.toggle('hidden', hideKit);
    }
    const hideC4 = !playerState.hasC4;
    if (c.hideC4 !== hideC4) {
      c.hideC4 = hideC4;
      this.el.c4.classList.toggle('hidden', hideC4);
    }
    setText('money', this.el.money, `$${playerState.money}`);
    setText('zone', this.el.zone, map.getZoneName(playerState.pos.x, playerState.pos.z));

    const wId = playerState.slots[playerState.activeSlot] || 'karambit';
    const w = WEAPONS[wId] || WEAPONS.karambit;
    setText('weaponName', this.el.weaponName, w.name);
    if (this.el.weaponSkinTag) {
      const skText = skinName || '';
      setText('weaponSkinTag', this.el.weaponSkinTag, skText);
      const hideSkin = !skText;
      if (c.hideSkin !== hideSkin) {
        c.hideSkin = hideSkin;
        this.el.weaponSkinTag.classList.toggle('hidden', hideSkin);
      }
    }

    if (playerState.activeSlot === 3) {
      setText('ammoClip', this.el.ammoClip, '∞');
      setText('ammoReserve', this.el.ammoReserve, '--');
    } else if (playerState.activeSlot === 4) {
      const totalNades = playerState.nades.he + playerState.nades.smoke + playerState.nades.flash;
      setText('ammoClip', this.el.ammoClip, playerState.nades[playerState.activeNade] || 0);
      setText('ammoReserve', this.el.ammoReserve, totalNades);
    } else {
      const ammo = playerState.ammo[wId] || { clip: 0, reserve: 0 };
      setText('ammoClip', this.el.ammoClip, ammo.clip);
      setText('ammoReserve', this.el.ammoReserve, ammo.reserve);
    }

    const hideReload = playerState.reloadTimer <= 0;
    if (c.hideReload !== hideReload) {
      c.hideReload = hideReload;
      this.el.reloadBadge.classList.toggle('hidden', hideReload);
    }

    const gapPx = `${Math.round(Math.max(4, Math.min(28, spreadPx)) * 10) / 10}px`;
    if (c.gapPx !== gapPx) {
      c.gapPx = gapPx;
      this.el.crosshair.style.setProperty('--ch-gap', gapPx);
    }
    const hideCrosshair = !!(isScoped && scopeMode === '6x');
    if (c.hideCrosshair !== hideCrosshair) {
      c.hideCrosshair = hideCrosshair;
      this.el.crosshair.classList.toggle('hidden', hideCrosshair);
    }
    const hideScope = !(isScoped && scopeMode === '6x');
    if (c.hideScope !== hideScope) {
      c.hideScope = hideScope;
      this.el.scopeOverlay.classList.toggle('hidden', hideScope);
    }
    const hideSight2x = !(isScoped && scopeMode === '2x');
    if (c.hideSight2x !== hideSight2x) {
      c.hideSight2x = hideSight2x;
      this.el.rifleSightOverlay.classList.toggle('hidden', hideSight2x);
    }

    const flashOp = String(Math.round(Math.min(1, flashAlpha) * 100) / 100);
    if (c.flashOp !== flashOp) {
      c.flashOp = flashOp;
      this.el.flashOverlay.style.opacity = flashOp;
    }
    const dmgAlphaStr = String(Math.round(Math.min(0.75, damageAlpha) * 100) / 100);
    if (c.dmgAlphaStr !== dmgAlphaStr) {
      c.dmgAlphaStr = dmgAlphaStr;
      this.el.damageOverlay.style.setProperty('--dmg-alpha', dmgAlphaStr);
    }
    const lowHpPulse = !!(playerState.alive && playerState.hp <= 30);
    if (c.lowHpPulse !== lowHpPulse) {
      c.lowHpPulse = lowHpPulse;
      this.el.damageOverlay.classList.toggle('low-hp-pulse', lowHpPulse);
    }

    if (contextPrompt) {
      setText('contextPrompt', this.el.contextPrompt, contextPrompt);
      if (c.ctxVisible !== true) {
        c.ctxVisible = true;
        this.el.contextPrompt.classList.remove('hidden');
        this.el.tbtnInteract.classList.remove('hidden');
      }
    } else if (c.ctxVisible !== false) {
      c.ctxVisible = false;
      this.el.contextPrompt.classList.add('hidden');
      this.el.tbtnInteract.classList.add('hidden');
    }

    if (bombProgress > 0) {
      if (c.bombVis !== true) {
        c.bombVis = true;
        this.el.bombProgressBox.classList.remove('hidden');
      }
      setText('bombLabel', this.el.bombProgressLabel, bombProgressLabel);
      const bW = `${Math.min(100, bombProgress * 100)}%`;
      if (c.bW !== bW) {
        c.bW = bW;
        this.el.bombProgressFill.style.width = bW;
      }
    } else if (c.bombVis !== false) {
      c.bombVis = false;
      this.el.bombProgressBox.classList.add('hidden');
    }

    this._renderRadar(playerState, bots, map, c4);
  }

  _renderRadar(playerState, bots, map, c4) {
    const ctx = this.mmCtx;
    const size = this.el.minimap.width;
    const half = size * 0.5;
    const scale = map?.halfExtent > 50 ? 1.05 : 1.65;

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = 'rgba(12, 17, 25, 0.92)';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(half, half, half * 0.55, 0, Math.PI * 2);
    ctx.moveTo(half, 0);
    ctx.lineTo(half, size);
    ctx.moveTo(0, half);
    ctx.lineTo(size, half);
    ctx.stroke();

    const toRadar = (wx, wz) => {
      const dx = wx - playerState.pos.x;
      const dz = wz - playerState.pos.z;
      const cos = Math.cos(playerState.yaw);
      const sin = Math.sin(playerState.yaw);
      const rx = dx * cos - dz * sin;
      const rz = dx * sin + dz * cos;
      return {
        x: half + rx * scale,
        y: half + rz * scale,
      };
    };

    // Subtle forward field-of-view cone on minimap
    if (!this._radarFovGrad || this._radarGradHalf !== half) {
      this._radarGradHalf = half;
      const g = ctx.createRadialGradient(half, half, 4, half, half, half * 0.92);
      g.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
      g.addColorStop(1, 'rgba(56, 189, 248, 0.02)');
      this._radarFovGrad = g;
    }
    ctx.fillStyle = this._radarFovGrad;
    ctx.beginPath();
    ctx.moveTo(half, half);
    ctx.arc(half, half, half * 0.92, -Math.PI * 0.5 - 0.62, -Math.PI * 0.5 + 0.62);
    ctx.closePath();
    ctx.fill();

    // Very-close proximity ring (~9m radius)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(half, half, 9.0 * scale, 0, Math.PI * 2);
    ctx.stroke();

    Object.values(map.sites).forEach((s) => {
      const p = toRadar(s.x, s.z);
      ctx.fillStyle = s.id === 'A' ? 'rgba(245, 158, 11, 0.85)' : 'rgba(56, 189, 248, 0.85)';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.id, p.x, p.y);
    });

    if (c4) {
      const p = toRadar(c4.pos.x, c4.pos.z);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const b of bots) {
      if (!b.alive || !b._radarVisible) continue;
      const p = toRadar(b.pos.x, b.pos.z);
      ctx.fillStyle = b.team === 'T' ? '#facc15' : '#ef4444';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.65)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.moveTo(half, half - 5);
    ctx.lineTo(half - 4, half + 4);
    ctx.lineTo(half + 4, half + 4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}
