import * as THREE from 'three';
import {
  WEAPONS,
  ARMS_RACE_LADDER,
  createWeaponViewModel,
  createC4ViewModel,
  createDefuserViewModel,
  createWeaponWorldMesh,
  createWeaponSpecialEffects,
} from './weapons.js';
import {
  buildDetailedWeaponMesh,
  DETAILED_WEAPON_IDS,
  TacticalBallisticsController,
  preloadAk47Glb,
  isAk47GlbReady,
  computeAccurateObjectBox,
} from './tacticalWeaponsAndBallistics.js';
import { mountSkinOnScene, createGloveHand } from './characterModel3D.js';
import { buildGokuCharacterRig, preloadGokuGlb, isGokuGlbReady, onGokuGlbReady } from './gokuCharacter3D.js';
import {
  preloadCoreAssets,
  purgeLegacyCharactersAndBots,
  createCharacterInstance,
  attachWeaponToRig,
  resolveWeaponPreset,
  auditSceneAndRigs,
  attachWeaponWithAnimation,
  WEAPON_SOCKET_PRESETS,
} from './fps-rig-ak47-fix.js';
import { disposeObject3D, updateAnimatedSkinMaterials, getClothCreaseBumpTexture } from './skinMaterial.js';
if (typeof globalThis !== 'undefined') {
  if (typeof globalThis.getClothCreaseBumpTexture !== 'function') {
    globalThis.getClothCreaseBumpTexture = getClothCreaseBumpTexture;
  }
  globalThis.preloadCoreAssets = preloadCoreAssets;
  globalThis.purgeLegacyCharactersAndBots = purgeLegacyCharactersAndBots;
  globalThis.createCharacterInstance = createCharacterInstance;
  globalThis.attachWeaponToRig = attachWeaponToRig;
  globalThis.resolveWeaponPreset = resolveWeaponPreset;
  globalThis.auditSceneAndRigs = auditSceneAndRigs;
  globalThis.attachWeaponWithAnimation = attachWeaponWithAnimation;
  globalThis.WEAPON_SOCKET_PRESETS = WEAPON_SOCKET_PRESETS;
}
import { AGENT_SKINS, SKINS_CATALOG_40 } from './skinsData.js';
import { buildMap, MAPS_META, preloadFirstMapGlb, preloadProvinceMapGlb, preloadRustMapGlb, preloadZone9MapGlb, resolveCSMapId } from './map.js';
import { TacticalAudio } from './audio.js';
import { CombatSystem, resolveHorizontalCollision, resolveDynamicSeparation, hasLineOfSight } from './combat.js';
import { BotManager } from './bots.js';
import { HudController } from './hud.js';
import { HudEditorController } from './hudEditor.js';
import { LobbyUIController } from './lobbyUI.js';
import {
  loadSaveData,
  persistSaveData,
  flushCloudSync,
  getEquippedSkinForWeapon,
  getEquippedAgent,
  getEquippedGlove,
  hasDarkStormEquipped,
  incrementStatTrackKill,
  getSkinMeta,
  addElitePassXp,
  recordElitePassMissionEvent,
  isElitePassGoldName,
} from './storage.js';
import {
  pickNextLoadingPreset,
  applyShoulderStancePose,
  createCSLoadingScreenOverlay,
  createPreMatchRectangularBarrier,
  KnifeEquipAnimator,
  DualSidedWeaponShowcase,
  createEndMatchSummaryOverlay,
} from './matchFlowAndArsenal3D.js';

const TARGET_ROUNDS_TO_WIN = 8;
const DM_TARGET_KILLS = 30;
const BUY_DURATION = 10.0;
const ROUND_DURATION = 115.0;
const DM_DURATION = 300.0;

class StandoffEngine {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.autoClear = false;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      if (this.mode === 'LOBBY') this._rebuildLobbyStageActor();
      else if (this.mode === 'MATCH') this._rebuildWeaponRig();
    });

    // 1. World Match Scene
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.08, 340);
    this.scene.add(this.camera);

    // 2. Dedicated First-Person Viewmodel Scene (prevents wall clipping & arm detachment)
    this.viewmodelScene = new THREE.Scene();
    this.viewmodelCamera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.02, 12);
    this.viewmodelScene.add(this.viewmodelCamera);
    const vmHemi = new THREE.HemisphereLight(0xfff7ed, 0x334155, 1.45);
    const vmKey = new THREE.DirectionalLight(0xffffff, 1.25);
    vmKey.position.set(1.5, 3.0, 2.0);
    const vmFill = new THREE.DirectionalLight(0xe2e8f0, 0.85);
    vmFill.position.set(-1.8, 1.2, 1.5);
    this.viewmodelScene.add(vmHemi, vmKey, vmFill);

    // 3. Interactive 3D Lobby Stage Scene
    this.lobbyScene = new THREE.Scene();
    this.lobbyCamera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 80);
    this.lobbyCamera.position.set(0.25, 1.32, 3.45);
    this.lobbyCamera.lookAt(0, 1.05, 0);
    this._setupLobbyStage();

    this.save = loadSaveData();
    this.audio = new TacticalAudio();
    this.mode = 'LOBBY'; // 'LOBBY' | 'MATCH'
    this.map = null;
    this.combat = new CombatSystem(this.scene, null, this.audio);
    this.botManager = new BotManager(this.scene, null, this.combat, this.audio);
    this._reloadAudioPlaying = false;
    this.ballistics = new TacticalBallisticsController(this.scene, {
      onHitTarget: ({ target, damage, isHeadshot, hitPoint }) => {
        if (!target || !this.player) return;
        if (target._isShootingTarget) {
          this.combat.spawnSparks(hitPoint, 0x22c55e, 6);
          const grp = target.group || target.mesh?.parent;
          if (grp) {
            grp.rotation.x = -0.38;
            setTimeout(() => { if (grp) grp.rotation.x = 0; }, 320);
          }
          this.audio.playHit(false, false);
          this.hud.triggerHitmarker(100, true, false);
          return;
        }
        const bot = target._botRef || target;
        if (!bot || !bot.alive) return;
        const activeWId = this.player.slots[this.player.activeSlot];
        const w = WEAPONS[activeWId] || WEAPONS.akr;
        let finalDmg = damage;
        if (bot.armor > 0 && (!isHeadshot || bot.helmet)) {
          finalDmg = Math.max(1, Math.round(damage * (0.55 + (w.armorPen || 0.7) * 0.45)));
          bot.armor = Math.max(0, bot.armor - finalDmg * 0.25);
        }
        this.combat.spawnSparks(hitPoint, 0xef4444, 4);
        this._handleBotHit(bot, finalDmg, isHeadshot, this.player, w, this.camera.position);
      },
      onAmmoChange: (clip, _magSize, isReloading) => {
        if (!this.player) return;
        const wId = this.player.slots[this.player.activeSlot];
        const w = WEAPONS[wId];
        const ammo = this.player.ammo?.[wId];
        if (!w || !ammo || w.clipSize <= 0) return;
        if (isReloading) {
          if (ammo.reserve <= 0) {
            this.ballistics.isReloading = false;
            this.ballistics.reloadTimer = 0;
            this.player.reloadTimer = 0;
            this._reloadAudioPlaying = false;
            return;
          }
          this.player.scoped = false;
          this.player.reloadTimer = this.ballistics.reloadTimer;
          if (!this._reloadAudioPlaying) {
            this._reloadAudioPlaying = true;
            this._magEjectedInReload = false;
            this._cockPlayedInReload = false;
            this.audio.playReload();
          }
        } else {
          const wasReloading = this._reloadAudioPlaying;
          this._reloadAudioPlaying = false;
          if (wasReloading) {
            const needed = Math.max(0, w.clipSize - ammo.clip);
            const loaded = Math.min(needed, ammo.reserve);
            ammo.clip += loaded;
            ammo.reserve -= loaded;
            this.ballistics.ammoInMag = ammo.clip;
          } else {
            ammo.clip = clip;
          }
          this.player.reloadTimer = 0;
        }
      },
    });

    this.externalPaused = false;
    this.buyMenuOpen = false;
    this.scoreboardOpen = false;
    this.keys = {};
    this.mouseDown = false;
    this._triggerLatched = false;
    this._leanProbe = new THREE.Vector3();
    this._aimPtVec = new THREE.Vector3();
    this._toBotVec = new THREE.Vector3();
    this._hudStanceCache = { lean: 0, sprint: false, crouch: false };
    this.matchRewardsSent = false;
    this.spectateBotId = null;

    this.scoreT = 0;
    this.scoreCT = 0;
    this.roundNumber = 1;
    this.tLossStreak = 0;
    this.ctLossStreak = 0;
    this.roundPhase = 'BUY';
    this.roundTimer = BUY_DURATION;
    this.phaseDelay = 0;

    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.fpsCurrent = 60;

    this.player = null;
    this.playerGokuRig = null;
    this.weaponRig = null;
    this.c4Rig = null;
    this.defuserRig = null;
    this.weaponAnim = { draw: 0, recoil: 0, slash: 0, flash: 0, inspect: 0, bobPhase: 0 };
    this._drawDuration = 0.28;
    this._cockDrawPending = false;
    this._knifeSlashDuration = 0.24;
    this._butterflySnapPlayed = false;
    this.adsLerp = 0;
    this.elapsedTime = 0;
    this._lastKeypadDigit = -1;
    this._magEjectedInReload = false;

    // Lobby 3D stage state (stationary construction site + manual drag only)
    this.lobbyStageActor = null;
    this.lobbyOperator = null;
    this.lobbyWeaponFx = null;
    this._lobbySpecialFxTimer = 2.5;
    this.lobbyInspectTarget = null;
    this.pureInspectActive = false;
    this.pureInspectConfig = null;
    this._pureStudioColor = new THREE.Color(0x080c14);
    this.lobbyRotY = Math.PI - 0.24;
    this.lobbyRotX = 0;
    this._lobbyDrag = null;
    this.lobbyStormActive = false;
    this._lobbyLightningTimer = 5.5;
    this._lobbyFlashDecay = 0;
    this.stormActive = false;
    this._matchLightningTimer = 7.0;
    this._matchFlashDecay = 0;
    this._matchBaseBgHex = 0x7cb9e8;
    this._matchBaseFogHex = 0xdfbe8f;
    this._matchBaseFogDens = 0.0028;

    this.loadingPreset = null;
    this.roundBarriers = [];
    this.knifeEquipAnimator = new KnifeEquipAnimator();
    this.weaponShowcase = null;
    this._lastMatchRewards = null;
    this._highlightBuffer = [];
    this.highlightClips = [];
    this._highlightSampleAccum = 0;
    this._currentStreak = 0;
    this._bestStreak = 0;
    this._lastSummaryStats = null;
    this.replayState = null;
    this.csLoadingOverlay = createCSLoadingScreenOverlay();
    this.endMatchOverlay = createEndMatchSummaryOverlay({
      onPlayAgain: () => this.startMatchFromPrefs(),
      onBackToLobby: () => this.returnToLobby(),
      onWatchReplay: () => this.startHighlightReplay(),
    });

    this.hud = new HudController({
      toggleBuyMenu: (force) => this.toggleBuyMenu(force),
      toggleScoreboard: (force) => this.toggleScoreboard(force),
      toggleMute: () => this.toggleMute(),
      requestPause: () => this.openMatchPauseSettings(),
      restartMatch: () => this.startMatchFromPrefs(),
      exitToLobby: () => this.returnToLobby(),
      selectSlot: (slot) => this.selectSlot(slot),
      onTriggerFire: () => this.triggerFire(true),
      onAltFire: () => this.handleAltFire(),
      onJump: () => this.tryJump(),
      onReload: () => this.startReload(),
      onCycleWeapon: () => this.cycleSlot(1),
      onDropWeapon: () => this.dropCurrentWeapon(),
      onInteractTap: () => {},
      onToggleLean: (dir) => this.toggleLean(dir),
      onToggleSprint: () => this.toggleSprint(),
      onSetSprint: (val) => this.setSprint(val),
      onCycleSpectate: (dir) => this.cycleSpectate(dir),
    });

    this.hudEditor = new HudEditorController(
      this.save,
      (layout) => this.hud.applyHudLayout(layout),
      () => {
        if (this.mode === 'MATCH') this.externalPaused = false;
      }
    );

    this.lobbyUI = new LobbyUIController(this.save, this.audio, {
      onEnterMatch: () => this.startMatchFromPrefs(),
      onRefreshStage: () => this._rebuildLobbyStageActor(),
      onInspectTarget: (target) => {
        this.lobbyInspectTarget = target;
        this._rebuildLobbyStageActor();
      },
      onSetShowcaseSide: (side) => {
        this.weaponShowcase?.setSide(side);
      },
      onOpenPureInspect: (cfg) => this.enterPureInspect(cfg),
      onClosePureInspect: () => this.exitPureInspect(),
      onDragPureInspect: (dx, dy) => this.dragPureInspect(dx, dy),
      onSetPureInspectSide: (side) => this.setPureInspectSide(side),
      onApplySettings: () => this.applySavedSettings(),
      onOpenHudEditor: () => {
        if (this.mode === 'MATCH') this.externalPaused = true;
        this.hudEditor.open(this.save);
      },
      onCloseSettings: () => {
        if (this.mode === 'MATCH') this.externalPaused = false;
      },
      onExitMatchToLobby: () => this.returnToLobby(),
    });

    this._bindEvents();
    this.applySavedSettings();
    this.hud.applyHudLayout(this.save.hudLayout);
    this.hud.setInMatchVisible(false);
    preloadCoreAssets();
    preloadGokuGlb();
    preloadAk47Glb();
    onGokuGlbReady(() => {
      if (this.mode === 'LOBBY') {
        if (!this.lobbyOperator) {
          this._rebuildLobbyStageActor();
        } else {
          this.lobbyOperator.poseLobbyIdle?.(this.elapsedTime);
        }
      } else if (this.mode === 'MATCH' && !this.playerGokuRig && this.player) {
        this._syncPlayerBodyRig();
      }
    });
    purgeLegacyCharactersAndBots(this.scene);
    purgeLegacyCharactersAndBots(this.lobbyScene);
    this._rebuildLobbyStageActor();
    this._syncLobbyMusic();
    preloadFirstMapGlb();
    const initialMapKey = resolveCSMapId(this.save?.matchPrefs?.mapId);
    if (initialMapKey === 'inferno_town') {
      preloadProvinceMapGlb();
    } else if (initialMapKey === 'nuke_yard') {
      preloadRustMapGlb();
    } else if (initialMapKey === 'zone9_lab') {
      preloadZone9MapGlb();
    }

    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  _updateLobbyBgAspect() {
    const tex = this._lobbyBgTex;
    if (!tex || !tex.image || !tex.image.width || !tex.image.height) return;
    const w = Math.max(1, window.innerWidth || 1);
    const h = Math.max(1, window.innerHeight || 1);
    const viewAspect = w / h;
    const imgAspect = tex.image.width / tex.image.height;
    tex.matrixAutoUpdate = false;
    if (viewAspect > imgAspect) {
      const scaleY = imgAspect / viewAspect;
      tex.repeat.set(1, scaleY);
      tex.offset.set(0, (1 - scaleY) * 0.5);
    } else {
      const scaleX = viewAspect / imgAspect;
      tex.repeat.set(scaleX, 1);
      tex.offset.set((1 - scaleX) * 0.5, 0);
    }
    tex.updateMatrix();
  }

  _setupLobbyStage() {
    this._lobbyBgColor = new THREE.Color(0x090b10);
    this._lobbyBgTex = null;
    this.lobbyScene.background = this._lobbyBgColor;
    this.lobbyScene.fog = null;

    const loader = new THREE.TextureLoader();
    loader.load('./lobby_bg.jpg', (tex) => {
      const img = tex.image;
      if (img && img.width && img.height) {
        const cvs = document.createElement('canvas');
        cvs.width = img.width;
        cvs.height = img.height;
        const ctx = cvs.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#07090d';
          ctx.fillRect(0, 0, cvs.width, cvs.height);
          ctx.globalAlpha = 0.62;
          ctx.drawImage(img, 0, 0);
          ctx.globalAlpha = 1.0;
          const vig = ctx.createRadialGradient(
            cvs.width * 0.5,
            cvs.height * 0.45,
            cvs.height * 0.16,
            cvs.width * 0.5,
            cvs.height * 0.5,
            Math.max(cvs.width, cvs.height) * 0.72
          );
          vig.addColorStop(0, 'rgba(8, 10, 14, 0.06)');
          vig.addColorStop(1, 'rgba(5, 7, 11, 0.62)');
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, cvs.width, cvs.height);
          const compTex = new THREE.CanvasTexture(cvs);
          compTex.colorSpace = THREE.SRGBColorSpace;
          tex.dispose();
          this._lobbyBgTex = compTex;
        } else {
          tex.colorSpace = THREE.SRGBColorSpace;
          this._lobbyBgTex = tex;
        }
      } else {
        tex.colorSpace = THREE.SRGBColorSpace;
        this._lobbyBgTex = tex;
      }
      this._updateLobbyBgAspect();
      if (!this.lobbyStormActive && !this.loadingPreset && !this.pureInspectActive) {
        this.lobbyScene.background = this._lobbyBgTex;
      }
    });

    this.lobbyHemi = new THREE.HemisphereLight(0xe2e8f0, 0x283244, 1.4);
    this.lobbySun = new THREE.DirectionalLight(0xf8fafc, 2.15);
    this.lobbySun.position.set(4.2, 6.8, 4.5);
    this.lobbySun.castShadow = true;
    this.lobbySun.shadow.mapSize.set(1024, 1024);
    this.lobbySun.shadow.bias = -0.0005;
    this.lobbySun.shadow.normalBias = 0.03;
    this.lobbyRim = new THREE.DirectionalLight(0xcbd5e1, 1.45);
    this.lobbyRim.position.set(-3.8, 2.8, -3.6);
    this.lobbyLightning = new THREE.DirectionalLight(0xa5b4fc, 0);
    this.lobbyLightning.position.set(-2.5, 9.0, 2.0);
    this.lobbyScene.add(this.lobbyHemi, this.lobbySun, this.lobbyRim, this.lobbyLightning);

    const shadowFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.ShadowMaterial({ opacity: 0.48 })
    );
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.receiveShadow = true;
    this.lobbyScene.add(shadowFloor);

    const moteCount = 40;
    const pos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 6.5;
      pos[i * 3 + 1] = 0.15 + Math.random() * 2.8;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 4.5;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.lobbyMotes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({ color: 0xcbd5e1, size: 0.022, transparent: true, opacity: 0.34 })
    );
    this.lobbyScene.add(this.lobbyMotes);
  }

  _applyLobbyWeather(isStorm) {
    this.lobbyStormActive = !!isStorm;
    if (isStorm) {
      this._lobbyBgColor.setHex(0x0b1220);
      this.lobbyScene.background = this._lobbyBgColor;
      this.lobbyScene.fog = new THREE.FogExp2(0x0f172a, 0.068);
      this.lobbyHemi.color.setHex(0x64748b);
      this.lobbyHemi.groundColor.setHex(0x0f172a);
      this.lobbyHemi.intensity = 0.65;
      this.lobbySun.color.setHex(0x94a3b8);
      this.lobbySun.intensity = 0.72;
      this.lobbyRim.color.setHex(0x38bdf8);
      this.lobbyRim.intensity = 1.15;
    } else {
      this.lobbyScene.background = this._lobbyBgTex || this._lobbyBgColor;
      this.lobbyScene.fog = null;
      this.lobbyHemi.color.setHex(0xe2e8f0);
      this.lobbyHemi.groundColor.setHex(0x283244);
      this.lobbyHemi.intensity = 1.4;
      this.lobbySun.color.setHex(0xf8fafc);
      this.lobbySun.intensity = 2.15;
      this.lobbyRim.color.setHex(0xcbd5e1);
      this.lobbyRim.intensity = 1.45;
      this.lobbyLightning.intensity = 0;
    }
  }

  _rebuildLobbyStageActor() {
    purgeLegacyCharactersAndBots(this.lobbyScene);
    try { this.lobbyOperator?.dispose?.(); } catch {}
    try { this._lobbyDetailedWeaponRig?.dispose?.(); } catch {}
    this._lobbyDetailedWeaponRig = null;
    this.lobbyOperator = null;
    this.lobbyWeaponFx = null;
    this.weaponShowcase = null;

    if (this.pureInspectActive && this.pureInspectConfig) {
      if (this.lobbyStageActor) {
        this.lobbyScene.remove(this.lobbyStageActor);
        disposeObject3D(this.lobbyStageActor);
        this.lobbyStageActor = null;
      }
      const cfg = this.pureInspectConfig;
      this.lobbyScene.background = this._pureStudioColor;
      this.lobbyScene.fog = null;
      if (this.lobbyMotes) this.lobbyMotes.visible = false;

      if (cfg.mode === 'weapon' && cfg.weaponItem) {
        const it = cfg.weaponItem;
        let wMesh;
        let specialFx = null;
        let detailedRig = null;
        if (DETAILED_WEAPON_IDS.has(it.weaponId)) {
          detailedRig = buildDetailedWeaponMesh(it.weaponId, it.skinId, {
            isStatTrack: !!it.statTrack,
            statCount: it.statKills || 0,
            viewMode: 'inspect',
          });
          this._lobbyDetailedWeaponRig = detailedRig;
          wMesh = detailedRig.mesh;
          const skinMeta = SKINS_CATALOG_40.find((s) => s.id === Number(it.skinId));
          specialFx = createWeaponSpecialEffects(wMesh, skinMeta, false);
        } else {
          wMesh = createWeaponWorldMesh(it.weaponId, it.skinId, it.statTrack, it.statKills || 0);
          specialFx = wMesh.userData?.specialFx || null;
        }
        const wrap = new THREE.Group();
        wrap.add(wMesh);
        const fitWrap = () => {
          wMesh.position.set(0, 0, 0);
          const box = computeAccurateObjectBox(wMesh);
          if (!box.isEmpty()) {
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            wMesh.position.sub(center);
            const maxDim = Math.max(size.x, size.y, size.z, 0.25);
            wrap.scale.setScalar(1.06 / maxDim);
          } else {
            wrap.scale.setScalar(1.0);
          }
        };
        fitWrap();
        detailedRig?.onModelMounted?.(() => {
          fitWrap();
        });
        wrap.position.set(0, 0, 0);
        this.lobbyStageActor = wrap;
        this.lobbyScene.add(wrap);
        this.lobbyWeaponFx = specialFx;
        this._lobbySpecialFxTimer = 2.6;
        this.lobbyWeaponFx?.trigger?.();
        this.lobbyCamera.position.set(0, 0.12, 1.48);
        this.lobbyCamera.lookAt(0, 0, 0);
        this.lobbyRotX = 0.04;
        this.lobbyRotY = -0.5;
        this.weaponShowcase = new DualSidedWeaponShowcase(wrap, { autoSweepSpeed: 1.05 });
      } else if (cfg.mode === 'glove' && cfg.gloveSkin) {
        const gl = cfg.gloveSkin;
        const wrap = new THREE.Group();
        const makeGlove = (isLeft, xOff, yawSign) => {
          const outer = new THREE.Group();
          const api = createGloveHand({
            isLeft,
            gloveId: gl.id || 'default',
            scale: 1.38,
            gloveSkin: gl,
          });
          api.setGrip(0.28);
          api.group.rotation.z = Math.PI;
          outer.add(api.group);
          outer.position.set(xOff, 0, 0);
          outer.rotation.set(0.20, yawSign * Math.PI * 0.36, 0);
          return outer;
        };
        wrap.add(makeGlove(false, -0.115, -1), makeGlove(true, 0.115, 1));
        this.lobbyStageActor = wrap;
        this.lobbyScene.add(wrap);
        this.lobbyCamera.position.set(0, 0.16, 0.78);
        this.lobbyCamera.lookAt(0, 0.02, 0);
        this.lobbyRotX = 0.04;
        this.lobbyRotY = 0;
      } else if (cfg.mode === 'agent' && cfg.agentSkin) {
        const ag = cfg.agentSkin;
        const side = cfg.kitSide || ag.side || 'CT';
        const wId = side === 'CT'
          ? (this.save.equippedLobbyWeaponCT || 'm4a1')
          : (this.save.equippedLobbyWeaponTR || 'akr');
        const op = mountSkinOnScene(
          this.lobbyScene,
          null,
          ag.id || 'cyberpunk_operator_v1',
          cfg.gloveSkin?.id || 'tactical_default',
          {
            team: side === 'CT' ? 'CT' : 'T',
            agentSkin: ag,
            gloveSkin: cfg.gloveSkin || null,
            weaponId: wId,
            weaponSkinId: cfg.weaponItem?.skinId || getEquippedSkinForWeapon(this.save, wId, side).skinId,
            isStatTrack: !!cfg.weaponItem?.statTrack,
            statCount: 0,
          }
        );
        this.lobbyOperator = op;
        this.lobbyStageActor = op.root;
        this.lobbyCamera.position.set(0, 1.08, 2.75);
        this.lobbyCamera.lookAt(0, 0.96, 0);
        this.lobbyRotX = 0;
        this.lobbyRotY = Math.PI - 0.18;
      }
      return;
    }

    if (this.lobbyMotes) this.lobbyMotes.visible = true;
    this.lobbyCamera.position.set(0.25, 1.32, 3.45);
    this.lobbyCamera.lookAt(0, 1.05, 0);

    if (this.lobbyInspectTarget?.type === 'weapon') {
      if (this.lobbyStageActor) {
        this.lobbyScene.remove(this.lobbyStageActor);
        disposeObject3D(this.lobbyStageActor);
        this.lobbyStageActor = null;
      }
      const it = this.lobbyInspectTarget.item;
      const isStorm = getSkinMeta(it.skinId)?.hasDarkStormEffect;
      this._applyLobbyWeather(isStorm);
      let wMesh;
      let specialFx = null;
      let detailedRig = null;
      if (DETAILED_WEAPON_IDS.has(it.weaponId)) {
        detailedRig = buildDetailedWeaponMesh(it.weaponId, it.skinId, {
          isStatTrack: !!it.statTrack,
          statCount: it.statKills || 0,
          viewMode: 'inspect',
        });
        this._lobbyDetailedWeaponRig = detailedRig;
        wMesh = detailedRig.mesh;
        const skinMeta = SKINS_CATALOG_40.find((s) => s.id === Number(it.skinId));
        specialFx = createWeaponSpecialEffects(wMesh, skinMeta, false);
        const fitLobbyInspect = () => {
          wMesh.position.set(0, 0, 0);
          wMesh.scale.setScalar(1.0);
          const box = computeAccurateObjectBox(wMesh);
          if (!box.isEmpty()) {
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z, 0.25);
            const s = 1.38 / maxDim;
            wMesh.scale.setScalar(s);
            wMesh.position.copy(center).multiplyScalar(-s);
          }
        };
        fitLobbyInspect();
        detailedRig.onModelMounted?.(() => {
          fitLobbyInspect();
        });
      } else {
        wMesh = createWeaponWorldMesh(it.weaponId, it.skinId, it.statTrack, it.statKills);
        wMesh.scale.setScalar(2.35);
        specialFx = wMesh.userData?.specialFx || null;
      }
      this.lobbyWeaponFx = specialFx;
      this._lobbySpecialFxTimer = 2.6;
      this.lobbyWeaponFx?.trigger?.();
      const wrap = new THREE.Group();
      wrap.position.set(0.15, 1.05, 0.45);
      wrap.add(wMesh);
      this.lobbyStageActor = wrap;
      this.lobbyScene.add(wrap);
      this.lobbyRotX = 0.05;
      this.lobbyRotY = -0.6;
      this.weaponShowcase = new DualSidedWeaponShowcase(wrap, { autoSweepSpeed: 1.15 });
      return;
    }

    if (this.lobbyInspectTarget?.type === 'agent') {
      const ag = this.lobbyInspectTarget.agent;
      const team = ag.side === 'CT' ? 'CT' : 'T';
      const sideKey = team === 'CT' ? 'CT' : 'TR';
      const glove = getEquippedGlove(this.save, team);
      const wId = sideKey === 'CT'
        ? (this.save.equippedLobbyWeaponCT || 'm4a1')
        : (this.save.equippedLobbyWeaponTR || 'akr');
      this._applyLobbyWeather(hasDarkStormEquipped(this.save, team));
      const op = mountSkinOnScene(
        this.lobbyScene,
        this.lobbyStageActor,
        ag?.id || 'cyberpunk_operator_v1',
        glove?.id || 'tactical_default',
        {
          team,
          agentSkin: ag,
          gloveSkin: glove,
          weaponId: wId,
          weaponSkinId: getEquippedSkinForWeapon(this.save, wId, team).skinId,
        }
      );
      this.lobbyOperator = op;
      this.lobbyStageActor = op.root;
      this.lobbyRotX = 0;
      this.lobbyRotY = Math.PI - 0.18;
      return;
    }

    if (this.lobbyInspectTarget?.type === 'glove') {
      const gl = this.lobbyInspectTarget.glove;
      const sideKey = this.save.matchPrefs.side === 'CT' ? 'CT' : 'TR';
      const team = sideKey === 'CT' ? 'CT' : 'T';
      this._applyLobbyWeather(hasDarkStormEquipped(this.save, team) || !!gl?.hasDarkStormEffect);
      const wId = sideKey === 'CT'
        ? (this.save.equippedLobbyWeaponCT || 'm4a1')
        : (this.save.equippedLobbyWeaponTR || 'akr');
      const sk = getEquippedSkinForWeapon(this.save, wId, team);
      const agent = getEquippedAgent(this.save, team);
      const op = mountSkinOnScene(
        this.lobbyScene,
        this.lobbyStageActor,
        agent?.id || 'cyberpunk_operator_v1',
        gl?.id || 'tactical_default',
        {
          team,
          agentSkin: agent,
          gloveSkin: gl,
          weaponId: wId,
          weaponSkinId: sk.skinId,
          isStatTrack: sk.statTrack,
          statCount: sk.statKills,
        }
      );
      this.lobbyOperator = op;
      this.lobbyStageActor = op.root;
      this.lobbyRotX = 0;
      this.lobbyRotY = Math.PI - 0.22;
      return;
    }

    // Default Lobby Stage: Stationary Operator with weapon chosen in Inventory
    const sideKey = this.save.matchPrefs.side === 'CT' ? 'CT' : 'TR';
    const team = sideKey === 'CT' ? 'CT' : 'T';
    this._applyLobbyWeather(hasDarkStormEquipped(this.save, team));
    const wId = sideKey === 'CT'
      ? (this.save.equippedLobbyWeaponCT || 'm4a1')
      : (this.save.equippedLobbyWeaponTR || 'akr');
    const sk = getEquippedSkinForWeapon(this.save, wId, team);
    const agent = getEquippedAgent(this.save, team);
    const glove = getEquippedGlove(this.save, team);
    const op = mountSkinOnScene(
      this.lobbyScene,
      this.lobbyStageActor,
      agent?.id || 'cyberpunk_operator_v1',
      glove?.id || 'tactical_default',
      {
        team,
        agentSkin: agent,
        gloveSkin: glove,
        weaponId: wId,
        weaponSkinId: sk.skinId,
        isStatTrack: sk.statTrack,
        statCount: sk.statKills,
      }
    );
    this.lobbyOperator = op;
    this.lobbyStageActor = op.root;
    this.lobbyRotX = 0;
    this.lobbyRotY = Math.PI - 0.22;
    if (!this._auditedLobbyOnce) {
      this._auditedLobbyOnce = true;
      setTimeout(() => {
        try { auditSceneAndRigs(this.lobbyScene, 'LOBBY'); } catch {}
      }, 650);
    }
  }

  enterPureInspect(cfg) {
    this.pureInspectActive = true;
    this.pureInspectConfig = cfg;
    document.getElementById('lobby-root')?.classList.add('pure-inspect-hidden');
    this._rebuildLobbyStageActor();
  }

  exitPureInspect() {
    if (!this.pureInspectActive) return;
    this.pureInspectActive = false;
    this.pureInspectConfig = null;
    document.getElementById('lobby-root')?.classList.remove('pure-inspect-hidden');
    if (this.lobbyMotes) this.lobbyMotes.visible = true;
    this.lobbyCamera.position.set(0.25, 1.32, 3.45);
    this.lobbyCamera.lookAt(0, 1.05, 0);
    this._rebuildLobbyStageActor();
  }

  dragPureInspect(dx, dy) {
    if (!this.pureInspectActive) return;
    if (this.weaponShowcase) {
      this.weaponShowcase.addDragRotation(dx);
      this.lobbyRotX = Math.max(-0.7, Math.min(0.7, this.lobbyRotX + dy * 0.008));
    } else {
      this.lobbyRotY += dx * 0.012;
      if (this.pureInspectConfig?.mode === 'glove') {
        this.lobbyRotX = Math.max(-0.7, Math.min(0.7, this.lobbyRotX + dy * 0.008));
      }
    }
  }

  setPureInspectSide(side) {
    this.weaponShowcase?.setSide(side);
  }

  _syncLobbyMusic() {
    const s = this.save.settings;
    const shouldPlay = this.mode === 'LOBBY';
    const vol = s.muted ? 0 : Math.max(0, Math.min(1, s.lobbyMusicVolume * s.masterVolume));
    window.AndroidBridge?.setLobbyMusicState(shouldPlay, vol, !!s.muted);
  }

  applySavedSettings() {
    const s = this.save.settings;
    const dpr = window.devicePixelRatio || 1;
    const ratio = s.graphicsQuality === 'low' ? 1.0 : s.graphicsQuality === 'medium' ? Math.min(dpr, 1.35) : Math.min(dpr, 1.65);
    this.renderer.setPixelRatio(ratio);
    this.renderer.shadowMap.enabled = !!s.shadowsEnabled;
    this.camera.fov = s.fov || 75;
    this.camera.updateProjectionMatrix();
    this.audio.setMuted(!!s.muted);
    this.audio.setVolumes(s.masterVolume, s.sfxVolume);
    this.hud.setMuteLabel(!!s.muted);
    this.hud.applyHudButtonsVisibility(s.hudButtons);
    window.AndroidBridge?.setTargetFps?.(Number(s.targetFps) || 60);
    this._syncLobbyMusic();
  }

  // =========================================================================
  // TRANSITION: LOBBY <-> MATCH WITH VARIED CS:GO LOADING & SHOULDER STANCE
  // =========================================================================
  _pickNextSelectedMapId() {
    const valid = new Set(MAPS_META.map((m) => m.id));
    const prefs = this.save?.matchPrefs || {};
    const rawList = Array.isArray(prefs.mapIds) ? prefs.mapIds : [];
    let pool = [...new Set(rawList.filter((id) => valid.has(id)))];
    if (pool.length === 0) {
      const single = valid.has(prefs.mapId) ? prefs.mapId : MAPS_META[0].id;
      pool = [single];
    }
    if (pool.length === 1) {
      this._randomMapQueue = [];
      this._lastPlayedMapId = pool[0];
      return pool[0];
    }
    const poolSet = new Set(pool);
    this._randomMapQueue = (this._randomMapQueue || []).filter((id) => poolSet.has(id));
    if (this._randomMapQueue.length === 0) {
      const shuffled = [...pool];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      if (shuffled.length > 1 && shuffled[0] === this._lastPlayedMapId) {
        const swapIdx = 1 + Math.floor(Math.random() * (shuffled.length - 1));
        [shuffled[0], shuffled[swapIdx]] = [shuffled[swapIdx], shuffled[0]];
      }
      this._randomMapQueue = shuffled;
    }
    const nextMapId = this._randomMapQueue.shift();
    this._lastPlayedMapId = nextMapId;
    return nextMapId;
  }

  startMatchFromPrefs() {
    if (this._startingMatch) return;
    this._startingMatch = true;
    this.endMatchOverlay?.close();
    this.hud.hideBanner();
    const basePrefs = this.save.matchPrefs;
    const chosenMapId = this._pickNextSelectedMapId();
    this.activeMatchMapId = chosenMapId;
    const prefs = { ...basePrefs, mapId: chosenMapId };
    const mapMeta = MAPS_META.find((m) => m.id === chosenMapId) || MAPS_META[0];
    const modeNames = {
      defuse: 'DESARME',
      tdm: 'MATA-MATA',
      armsrace: 'CORRIDA ARMADA',
      sniper: 'SNIPER',
      wingman: 'ALIADOS',
      pistols: 'MODO PISTOLA',
      training: 'TREINAMENTO',
    };
    const ts = Math.max(5, Math.min(15, Math.round(Number(prefs.teamSize) || 5)));
    const modeLabel = `${modeNames[prefs.gameMode] || 'PARTIDA'} • ${ts}v${ts}`;

    try {
      if (this.lobbyInspectTarget) {
        this.lobbyInspectTarget = null;
        this._rebuildLobbyStageActor();
      } else if (!this.lobbyOperator) {
        this._rebuildLobbyStageActor();
      }
    } catch (e) {
      console.warn('Lobby stage prep warning:', e);
    }

    const preset = pickNextLoadingPreset();
    this.loadingPreset = preset;
    this.lobbyUI.setVisible(false);
    this.hud.setInMatchVisible(false);
    this._lobbyBgColor.setHex(preset.sceneBgHex || 0x161d28);
    this.lobbyScene.background = this._lobbyBgColor;
    if (preset.cameraPose) {
      this.lobbyCamera.position.set(preset.cameraPose.x, preset.cameraPose.y, preset.cameraPose.z);
      this.lobbyCamera.lookAt(0, 1.12, 0);
    }
    this.lobbyRotY = Math.PI - 0.14;
    this.lobbyRotX = 0;

    const featuredSkins = [
      SKINS_CATALOG_40.find((s) => s.id === 41) || SKINS_CATALOG_40[1],
      SKINS_CATALOG_40.find((s) => s.hasMusicEffect) || SKINS_CATALOG_40[2],
      SKINS_CATALOG_40.find((s) => s.hasDragonAuraEffect || s.hasFireEffect || s.hasVoidEffect) || SKINS_CATALOG_40[3],
    ].filter(Boolean);
    const featuredAgents = [
      AGENT_SKINS.find((a) => a.id === 'cyberpunk_operator_v1') || AGENT_SKINS[0],
    ].filter(Boolean);

    this.csLoadingOverlay.show(preset, mapMeta.name, modeLabel, {
      featuredSkins,
      featuredAgents,
    });
    this.csLoadingOverlay.setProgress(0.15, `Carregando texturas de ${mapMeta.name}...`);

    const restoreLobbyStageCam = () => {
      this.loadingPreset = null;
      this.lobbyCamera.position.set(0.25, 1.32, 3.45);
      this.lobbyCamera.lookAt(0, 1.05, 0);
      this._rebuildLobbyStageActor();
    };

    const runAsyncLoad = async () => {
      try {
        if (!isGokuGlbReady() || !isAk47GlbReady()) {
          this.csLoadingOverlay.setProgress(0.24, 'Carregando modelos 3D (Cyberpunk & AK-47)...');
          try {
            await Promise.race([
              Promise.all([preloadGokuGlb(), preloadAk47Glb()]),
              new Promise((resolve) => setTimeout(() => resolve(false), 6000)),
            ]);
          } catch {}
        }
        if (resolveCSMapId(chosenMapId) === 'dust_mirage') {
          this.csLoadingOverlay.setProgress(0.32, 'Carregando cenário Sandstone 3D e colisões...');
          await preloadFirstMapGlb();
        } else if (resolveCSMapId(chosenMapId) === 'inferno_town') {
          this.csLoadingOverlay.setProgress(0.32, `Carregando cenário ${mapMeta.name} 3D e colisões...`);
          await preloadProvinceMapGlb();
        } else if (resolveCSMapId(chosenMapId) === 'nuke_yard') {
          this.csLoadingOverlay.setProgress(0.32, `Carregando cenário ${mapMeta.name} 3D e colisões...`);
          await preloadRustMapGlb();
        } else if (resolveCSMapId(chosenMapId) === 'zone9_lab') {
          this.csLoadingOverlay.setProgress(0.32, `Carregando cenário ${mapMeta.name} 3D e colisões...`);
          await preloadZone9MapGlb();
        }
        this.csLoadingOverlay.setProgress(0.66, 'Construindo mapa 3D tático e pontos de cobertura...');
        await new Promise((r) => setTimeout(r, 60));

        this._enterMatch(prefs);
        this.csLoadingOverlay.setProgress(0.92, 'Posicionando esquadrões e ativando barreira de 10s...');
        setTimeout(() => {
          try { this.csLoadingOverlay.setProgress(1.0, 'Pronto para o combate!'); } catch {}
          setTimeout(() => {
            this._startingMatch = false;
            try { this.csLoadingOverlay.hide(); } catch {}
            try { restoreLobbyStageCam(); } catch {}
          }, 180);
        }, 100);
      } catch (err) {
        console.error('Match load error:', err);
        this._startingMatch = false;
        this.mode = 'LOBBY';
        try { this.csLoadingOverlay.hide(); } catch (_) {}
        try { restoreLobbyStageCam(); } catch (_) {}
        try { this.hud.setInMatchVisible(false); } catch (_) {}
        try { this.lobbyUI.setVisible(true); } catch (_) {}
        showEngineErrorBanner({
          title: 'ERRO AO INICIAR PARTIDA',
          message: `Falha ao preparar ${mapMeta?.name || 'o mapa'}: ${String(err?.message || err)}`,
          retryLabel: 'TENTAR NOVAMENTE',
          showCloseToLobby: true,
          onRetry: () => {
            this.startMatchFromPrefs();
          },
        });
      }
    };

    runAsyncLoad();
  }

  _enterMatch(prefs) {
    this.mode = 'MATCH';
    this.lobbyUI.setVisible(false);
    this.hud.setInMatchVisible(true);
    this.hud.applyHudLayout(this.save.hudLayout);
    this._syncLobbyMusic();

    this.camera.far = 340;
    this.camera.updateProjectionMatrix();

    if (this.map) {
      this.map.dispose();
      this.map = null;
    }
    this.combat.clearRoundEntities();
    this.botManager.clearBots();
    this._clearPlayerBodyRig();
    purgeLegacyCharactersAndBots(this.scene);
    purgeLegacyCharactersAndBots(this.viewmodelScene);

    this.map = buildMap(this.scene, prefs.mapId, prefs.gameMode);
    this._syncedGlbVersion = Math.max(
      this.map?.group?.userData?.firstMapGlbReadyVersion || 0,
      this.map?.group?.userData?.glbReadyVersion || 0
    );
    if (this.map.isGlbMap) {
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.shadowMap.needsUpdate = true;
    } else {
      this.renderer.shadowMap.autoUpdate = true;
    }
    this.combat.setMap(this.map);
    this.botManager.setMap(this.map);

    const team = prefs.side === 'CT' ? 'CT' : 'T';
    this.stormActive = hasDarkStormEquipped(this.save, team);
    this._matchLightningTimer = 4.5 + Math.random() * 5;
    this._matchFlashDecay = 0;
    if (this.stormActive) {
      this._applyMatchStormWeather();
    }

    this.scoreT = 0;
    this.scoreCT = 0;
    this.roundNumber = 1;
    this.tLossStreak = 0;
    this.ctLossStreak = 0;
    this.matchRewardsSent = false;
    this._lastMatchRewards = null;
    this._highlightBuffer = [];
    this.highlightClips = [];
    this._highlightSampleAccum = 0;
    this._currentStreak = 0;
    this._bestStreak = 0;
    this._lastSummaryStats = null;
    this._stopHighlightReplay(false);
    this.externalPaused = false;
    this.buyMenuOpen = false;
    this.scoreboardOpen = false;
    this.spectateBotId = null;
    this.hud.setSpectating(false);

    const startMoney = (prefs.gameMode === 'defuse' || prefs.gameMode === 'wingman') ? 800 : 16000;
    this.player = this._createFreshPlayer(team, startMoney, prefs.gameMode);

    this._startNewRound(true);
    this.hud.hideBanner();
    this.hud.hideDeathScreen();
    setTimeout(() => {
      try {
        auditSceneAndRigs(this.scene, 'MATCH');
        auditSceneAndRigs(this.viewmodelScene, 'VIEWMODEL_1P');
      } catch {}
    }, 650);
  }

  _applyMatchStormWeather() {
    if (!this.map) return;
    this.scene.background = new THREE.Color(0x0b1222);
    this.scene.fog = new THREE.FogExp2(0x10182b, 0.0068);
    this.map.group.traverse((child) => {
      if (child.isHemisphereLight) {
        child.color.setHex(0x64748b);
        child.groundColor.setHex(0x0f172a);
        child.intensity = 0.56;
      } else if (child.isDirectionalLight) {
        child.color.setHex(0x94a3b8);
        child.intensity = 0.72;
      }
    });
    if (!this._matchStormFlashLight) {
      this._matchStormFlashLight = new THREE.DirectionalLight(0xc7d2fe, 0);
      this._matchStormFlashLight.position.set(-40, 85, 30);
    }
    this.map.group.add(this._matchStormFlashLight);
  }

  _clearRoundBarriers() {
    if (!this.roundBarriers?.length) return;
    for (const b of this.roundBarriers) {
      this.scene.remove(b.group);
      if (this.map?.colliders) {
        const list = Array.isArray(b.colliders) ? b.colliders : (b.collider ? [b.collider] : []);
        for (const col of list) {
          const idx = this.map.colliders.indexOf(col);
          if (idx !== -1) this.map.colliders.splice(idx, 1);
        }
      }
      b.dispose?.();
    }
    this.roundBarriers = [];
  }

  returnToLobby() {
    this._stopHighlightReplay(false);
    this.endMatchOverlay?.close();
    this._restoreAllBotHeads();
    this.spectateBotId = null;
    this.hud.setSpectating(false);
    const loadingSub = this.matchRewardsSent
      ? 'Salvando progresso, XP, patente e moedas...'
      : 'Partida encerrada antes do fim — nenhuma recompensa creditada.';
    this.lobbyUI.showLoading('RETORNANDO AO LOBBY...', loadingSub);
    this.lobbyUI.setLoadingProgress(35, 'Limpando estado da partida...');
    document.exitPointerLock?.();

    setTimeout(() => {
      this.lobbyUI.setLoadingProgress(70, 'Limpando cena de combate...');
      this.mode = 'LOBBY';
      this.externalPaused = false;
      this.buyMenuOpen = false;
      this.scoreboardOpen = false;
      this._clearRoundBarriers();
      this.combat.clearRoundEntities();
      this.ballistics?.clearTracers?.();
      this.botManager.clearBots();
      this._clearViewmodels();
      this._clearPlayerBodyRig();
      purgeLegacyCharactersAndBots(this.scene);
      purgeLegacyCharactersAndBots(this.viewmodelScene);
      purgeLegacyCharactersAndBots(this.lobbyScene);
      if (this.map) {
        this.map.dispose();
        this.map = null;
      }
      this.renderer.shadowMap.autoUpdate = true;
      this.hud.setInMatchVisible(false);
      this.lobbyUI.setVisible(true);
      this.lobbyUI.refreshAll?.();
      this._rebuildLobbyStageActor();
      this._syncLobbyMusic();
      this.lobbyUI.setLoadingProgress(100, 'Lobby carregado!');
      setTimeout(() => this.lobbyUI.hideLoading(), 180);
    }, 240);
  }

  _commitMatchRewards(won, forceCommit = false) {
    if (this.matchRewardsSent) {
      return this._lastMatchRewards || { scoreEarned: 0, coinsEarned: 0, xpEarned: 0, silverEarned: 0, goldEarned: 0 };
    }
    if (!this.player || !forceCommit) {
      return { scoreEarned: 0, coinsEarned: 0, xpEarned: 0, silverEarned: 0, goldEarned: 0 };
    }
    this.matchRewardsSent = true;
    const kills = this.player.kills || 0;
    const deaths = this.player.deaths || 0;
    const headshots = this.player.headshots || 0;
    const c4Acts = this.player.c4ActionsCount || 0;
    const dmg = Math.round(this.player.matchDamage || 0);
    const roundsWon = this.player.team === 'T' ? this.scoreT : this.scoreCT;
    const roundsLost = this.player.team === 'T' ? this.scoreCT : this.scoreT;
    const kdr = kills / Math.max(1, deaths);

    const perfBonusXp = Math.round(kills * 48 + headshots * 24 + c4Acts * 65 + Math.min(240, dmg * 0.14) + roundsWon * 22);
    const perfBonusSilver = Math.round(kills * 42 + headshots * 20 + c4Acts * 55 + Math.min(200, dmg * 0.12) + roundsWon * 20);
    const xpEarned = Math.max(40, perfBonusXp + (won ? 210 : 65));
    const silverEarned = Math.max(45, perfBonusSilver + (won ? 220 : 75));

    let goldEarned = won ? 18 : (kills >= 8 ? 6 : 2);
    if (kills >= 12) goldEarned += 5;
    if (headshots >= 5) goldEarned += 3;
    if (kdr >= 2.0 && kills >= 6) goldEarned += 4;
    if (roundsWon - roundsLost >= 4 && won) goldEarned += 4;

    this.save.xp += xpEarned;
    this.save.silverCoins += silverEarned;
    this.save.gold += goldEarned;
    this.save.kills += kills;
    this.save.deaths += deaths;
    if (won) this.save.wins += 1;

    // Commit StatTrack weapon kills buffered during the completed match
    const teamCosm = this._getCosmeticTeam();
    const wkMap = this.player.matchWeaponKills || {};
    for (const [wId, count] of Object.entries(wkMap)) {
      const cnt = Math.max(0, Math.floor(count || 0));
      for (let i = 0; i < cnt; i++) {
        incrementStatTrackKill(this.save, wId, teamCosm);
      }
    }

    const passXpEarned = Math.max(60, Math.round(kills * 22 + headshots * 14 + c4Acts * 45 + roundsWon * 16 + (won ? 180 : 75)));
    addElitePassXp(this.save, passXpEarned);

    const ms = this.player.matchMissionStats || {};
    recordElitePassMissionEvent(this.save, {
      kills: ms.kills || 0,
      damageDealt: Math.round(this.player.matchDamage || 0),
      headshots: ms.headshots || 0,
      knifeKills: ms.knifeKills || 0,
      sniperKills: ms.sniperKills || 0,
      pistolKills: ms.pistolKills || 0,
      rifleKills: ms.rifleKills || 0,
      smgKills: ms.smgKills || 0,
      shotgunKills: ms.shotgunKills || 0,
      grenadeKills: ms.grenadeKills || 0,
      c4Actions: ms.c4Actions || 0,
      matches: 1,
      wins: won ? 1 : 0,
    });

    persistSaveData(this.save, { immediateCloud: true });
    flushCloudSync(this.save);
    this._lastMatchRewards = {
      scoreEarned: xpEarned,
      coinsEarned: silverEarned + goldEarned,
      xpEarned,
      silverEarned,
      goldEarned,
    };
    return this._lastMatchRewards;
  }

  _getCosmeticTeam() {
    if (!this.player) {
      return this.save.matchPrefs.side === 'CT' ? 'CT' : 'T';
    }
    return this.player.team;
  }

  _createFreshPlayer(team, money, gameMode) {
    const cosmeticTeam = team === 'CT' ? 'CT' : 'T';
    const startPistol = cosmeticTeam === 'T' ? 'g22' : 'usp';
    const knifeId = cosmeticTeam === 'CT' ? (this.save.equippedKnifeCT || 'karambit') : (this.save.equippedKnifeTR || 'karambit');
    const spawnList = this.map.spawns[team] || [{ x: 0, z: 0 }];
    const spawn = spawnList[0];
    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
    const gy = spawn.y ?? getY(spawn.x, spawn.z, 4.0);

    let slot1 = null;
    let slot2 = startPistol;
    let activeSlot = 2;

    if (gameMode === 'tdm' || gameMode === 'training') {
      slot1 = team === 'T' ? 'akr' : 'm4a1';
      activeSlot = 1;
    } else if (gameMode === 'pistols') {
      slot1 = null;
      slot2 = startPistol;
      activeSlot = 2;
    } else if (gameMode === 'sniper') {
      slot1 = 'awm';
      slot2 = null;
      activeSlot = 1;
    } else if (gameMode === 'armsrace') {
      slot1 = ARMS_RACE_LADDER[0];
      slot2 = null;
      activeSlot = 1;
    }

    const ammo = {
      [startPistol]: { clip: WEAPONS[startPistol].clipSize, reserve: WEAPONS[startPistol].reserveMax },
      akr: { clip: WEAPONS.akr.clipSize, reserve: WEAPONS.akr.reserveMax },
      m4a1: { clip: WEAPONS.m4a1.clipSize, reserve: WEAPONS.m4a1.reserveMax },
      awm: { clip: WEAPONS.awm.clipSize, reserve: WEAPONS.awm.reserveMax },
    };

    const freeArmor = gameMode !== 'defuse' && gameMode !== 'wingman';

    return {
      isPlayer: true,
      team,
      alive: true,
      hp: 100,
      armor: freeArmor ? 100 : 0,
      helmet: freeArmor,
      hasDefuseKit: false,
      hasC4: team === 'T' && (gameMode === 'defuse' || gameMode === 'wingman'),
      money,
      kills: 0,
      deaths: 0,
      headshots: 0,
      shotsFired: 0,
      shotsHit: 0,
      armsRaceIdx: 0,
      armsRaceStepKills: 0,
      pos: new THREE.Vector3(spawn.x, gy, spawn.z),
      velX: 0,
      velZ: 0,
      velY: 0,
      grounded: true,
      crouching: false,
      prevCrouchHeld: false,
      slideTimer: 0,
      slideCooldown: 0,
      slideDirX: 0,
      slideDirZ: 0,
      sprinting: false,
      sprintLerp: 0,
      medkitBoughtCount: 0,
      leanTarget: 0,
      leanLerp: 0,
      eyeY: gy + 1.62,
      yaw: team === 'T' ? 0 : Math.PI,
      pitch: 0,
      lookDir: new THREE.Vector3(0, 0, -1),
      slots: { 1: slot1, 2: slot2, 3: knifeId },
      activeSlot,
      activeNade: 'he',
      nades: { he: 0, smoke: 0, flash: 0 },
      ammo,
      fireCooldown: 0,
      reloadTimer: 0,
      recoilAccum: 0,
      scoped: false,
      footstepTimer: 0,
      flashAlpha: 0,
      damageAlpha: 0,
      shakeIntensity: 0,
      plantProgress: 0,
      defuseProgress: 0,
      lastMoveSpeed: 0,
      deathTimer: 0,
      lastKiller: null,
      pickupLockUntil: 0,
      vault: null,
      c4ActionsCount: 0,
      matchDamage: 0,
      matchMissionStats: {
        kills: 0,
        damageDealt: 0,
        headshots: 0,
        knifeKills: 0,
        sniperKills: 0,
        pistolKills: 0,
        rifleKills: 0,
        smgKills: 0,
        shotgunKills: 0,
        grenadeKills: 0,
        c4Actions: 0,
      },
      matchWeaponKills: {},
    };
  }

  _clearPlayerBodyRig() {
    if (this.playerGokuRig) {
      try { this.playerGokuRig.dispose?.(); } catch {}
      this.scene.remove(this.playerGokuRig.root);
      disposeObject3D(this.playerGokuRig.root);
      this.playerGokuRig = null;
    }
  }

  _syncPlayerBodyRig() {
    this._clearPlayerBodyRig();
    if (!this.player) return;
    const cosmeticTeam = this._getCosmeticTeam();
    const agent = getEquippedAgent(this.save, cosmeticTeam);
    const gloveSkin = getEquippedGlove(this.save, cosmeticTeam);
    const wId = this.player.activeSlot === 4 ? 'nade' : (this.player.slots[this.player.activeSlot] || 'karambit');
    const sk = getEquippedSkinForWeapon(this.save, wId, cosmeticTeam);
    this.playerGokuRig = buildGokuCharacterRig({
      options: {
        team: this.player.team,
        agentSkin: agent,
        gloveSkin,
        weaponId: wId,
        weaponSkinId: sk.skinId,
        isStatTrack: sk.statTrack,
        statCount: sk.statKills,
      },
      createWeaponWorldMesh,
    });
    this.playerGokuRig.root.position.copy(this.player.pos);
    this.playerGokuRig.root.rotation.y = this.player.yaw;
    this.playerGokuRig.setFirstPersonMode?.(!!this.player.alive);
    this.scene.add(this.playerGokuRig.root);
  }

  _clearViewmodels() {
    this._reloadAudioPlaying = false;
    this.ballistics?.equipWeapon(null);
    if (this.weaponRig) {
      this.weaponRig.rightArm?.dispose?.();
      this.weaponRig.leftArm?.dispose?.();
      this.viewmodelScene.remove(this.weaponRig.group);
      this.weaponRig.detailedRig?.dispose?.();
      disposeObject3D(this.weaponRig.group);
      this.weaponRig = null;
    }
    if (this.c4Rig) {
      this.c4Rig.rightArm?.dispose?.();
      this.c4Rig.leftArm?.dispose?.();
      this.viewmodelScene.remove(this.c4Rig.group);
      disposeObject3D(this.c4Rig.group);
      this.c4Rig = null;
    }
    if (this.defuserRig) {
      this.defuserRig.rightArm?.dispose?.();
      this.defuserRig.leftArm?.dispose?.();
      this.viewmodelScene.remove(this.defuserRig.group);
      disposeObject3D(this.defuserRig.group);
      this.defuserRig = null;
    }
  }

  _rebuildWeaponRig() {
    this._clearViewmodels();
    if (!this.player) return;
    const cosmeticTeam = this._getCosmeticTeam();
    const wId = this.player.activeSlot === 4 ? 'nade' : (this.player.slots[this.player.activeSlot] || 'karambit');
    const sk = getEquippedSkinForWeapon(this.save, wId, cosmeticTeam);
    const agent = getEquippedAgent(this.save, cosmeticTeam);

    // Override skin if weapon was picked up off the ground with another player's skin
    const override = this.player.pickedSkinOverrides?.[wId];
    const skinId = override ? override.skinId : sk.skinId;
    const isSt = override ? override.statTrack : sk.statTrack;
    const stCount = override ? override.statKills : sk.statKills;

    this.playerGokuRig?.equipWeapon?.(wId, skinId, isSt, stCount);

    const gloveSkin = getEquippedGlove(this.save, cosmeticTeam);
    this.weaponRig = createWeaponViewModel(wId, skinId, isSt, stCount, agent?.palette, gloveSkin, agent);
    this.weaponRig.weaponCategory = this._getWeaponCategory(wId);
    this.weaponRig.magRestPos = this.weaponRig.magMesh ? this.weaponRig.magMesh.position.clone() : new THREE.Vector3();
    this.weaponRig.magRestRot = this.weaponRig.magMesh ? this.weaponRig.magMesh.rotation.clone() : new THREE.Euler();
    this.viewmodelScene.add(this.weaponRig.group);
    if (this._lastAuditedWeaponId !== wId) {
      this._lastAuditedWeaponId = wId;
      setTimeout(() => {
        try { auditSceneAndRigs(this.viewmodelScene, `VIEWMODEL_1P:${wId}`); } catch {}
      }, 300);
    }
    if (this.weaponRig.detailedRig) {
      const existingAmmo = this.player.ammo?.[wId];
      this.ballistics.equipWeapon(this.weaponRig.detailedRig, { clip: existingAmmo?.clip });
    } else {
      this.ballistics.equipWeapon(null);
    }
    this._cockPlayedInDraw = false;
    this._butterflySnapPlayed = false;
    this.adsLerp = 0;
    if (this.weaponRig.knifeRig) {
      const hasKnifeSkin = wId === 'gold_knife' || Number(skinId) > 0;
      this.knifeEquipAnimator.triggerEquip(this.weaponRig.knifeRig, this.weaponRig.rightHandNode, hasKnifeSkin);
      this._drawDuration = this.knifeEquipAnimator.duration || 1.55;
      this._cockDrawPending = false;
    } else {
      this.knifeEquipAnimator.active = false;
      this._drawDuration = 0.08;
      this._cockDrawPending = false;
    }
    this.weaponAnim.draw = this._drawDuration;
    if (this.weaponRig.specialFx) {
      this.weaponRig.specialFx.trigger?.();
      if (this.weaponRig.lightningFx) this.audio.playThunderEquip?.();
    }
  }

  _getWeaponCategory(weaponId) {
    const id = String(weaponId || '').toLowerCase();
    const meta = WEAPONS[id];
    if (meta?.slot === 3 || id.includes('karambit') || id.includes('butterfly') || id.includes('bayonet') || id.includes('knife')) {
      return 'knife';
    }
    if (meta?.slot === 2 || id === 'deagle' || id === 'usp' || id === 'g22') {
      return 'pistol';
    }
    return 'rifle';
  }

  _ensureC4ViewModel(show) {
    const cosmeticTeam = this._getCosmeticTeam();
    if (show && !this.c4Rig) {
      const agent = getEquippedAgent(this.save, cosmeticTeam);
      const gloveSkin = getEquippedGlove(this.save, cosmeticTeam);
      this.c4Rig = createC4ViewModel(agent?.palette, gloveSkin, agent);
      this.viewmodelScene.add(this.c4Rig.group);
    } else if (!show && this.c4Rig) {
      this.c4Rig.rightArm?.dispose?.();
      this.c4Rig.leftArm?.dispose?.();
      this.viewmodelScene.remove(this.c4Rig.group);
      disposeObject3D(this.c4Rig.group);
      this.c4Rig = null;
      this._lastKeypadDigit = -1;
    }
  }

  _ensureDefuserViewModel(show) {
    const cosmeticTeam = this._getCosmeticTeam();
    if (show && !this.defuserRig) {
      const agent = getEquippedAgent(this.save, cosmeticTeam);
      const gloveSkin = getEquippedGlove(this.save, cosmeticTeam);
      this.defuserRig = createDefuserViewModel(agent?.palette, gloveSkin, agent);
      this.viewmodelScene.add(this.defuserRig.group);
    } else if (!show && this.defuserRig) {
      this.defuserRig.rightArm?.dispose?.();
      this.defuserRig.leftArm?.dispose?.();
      this.viewmodelScene.remove(this.defuserRig.group);
      disposeObject3D(this.defuserRig.group);
      this.defuserRig = null;
    }
  }

  // =========================================================================
  // ROUND LIFECYCLE
  // =========================================================================
  _startNewRound(isFirstRound) {
    const prefs = this.save.matchPrefs;
    this.combat.clearRoundEntities();
    purgeLegacyCharactersAndBots(this.scene);
    purgeLegacyCharactersAndBots(this.viewmodelScene);
    this.ballistics?.clearTracers?.();
    this.hud.hideBanner();
    this.hud.hideDeathScreen();
    this._restoreAllBotHeads();
    this.spectateBotId = null;
    this.hud.setSpectating(false);

    const spawn = this.map.spawns[this.player.team][0];
    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
    const gy = spawn.y ?? getY(spawn.x, spawn.z, 4.0);
    this.player.alive = true;
    this.player.hp = 100;
    this.player.pos.set(spawn.x, gy, spawn.z);
    this.player.velX = 0;
    this.player.velZ = 0;
    this.player.velY = 0;
    this.player.vault = null;
    this.player.yaw = this.player.team === 'T' ? 0 : Math.PI;
    this.player.pitch = 0;
    this.player.scoped = false;
    this.player.crouching = false;
    this.player.prevCrouchHeld = false;
    this.player.slideTimer = 0;
    this.player.slideCooldown = 0;
    this.player.medkitBoughtCount = 0;
    this.player.sprinting = false;
    this.player.sprintLerp = 0;
    this.player.leanTarget = 0;
    this.player.leanLerp = 0;
    this.hud.touchInput.crouch = false;
    this.hud.touchInput.sprint = false;
    this._syncHudStance(0, false, false);
    this.player.reloadTimer = 0;
    this.player.deathTimer = 0;
    this.player.plantProgress = 0;
    this.player.defuseProgress = 0;
    this.player.hasC4 = this.player.team === 'T' && (prefs.gameMode === 'defuse' || prefs.gameMode === 'wingman');

    for (const wId of Object.values(this.player.slots)) {
      if (wId && WEAPONS[wId]?.clipSize > 0) {
        this.player.ammo[wId] = { clip: WEAPONS[wId].clipSize, reserve: WEAPONS[wId].reserveMax };
      }
    }

    const ctAgent = getEquippedAgent(this.save, 'CT');
    const trAgent = getEquippedAgent(this.save, 'TR');

    this.botManager.spawnTeams({
      playerTeam: this.player.team,
      teamSize: prefs.teamSize,
      difficulty: prefs.difficulty,
      roundNumber: this.roundNumber,
      carryOverBots: isFirstRound ? [] : this.botManager.bots,
      gameMode: prefs.gameMode,
      ctAgentSkin: ctAgent,
      trAgentSkin: trAgent,
    });

    const modeCombatMap = {
      tdm: { phase: 'DM', dur: DM_DURATION },
      armsrace: { phase: 'ARMSRACE', dur: DM_DURATION },
      sniper: { phase: 'SNIPER', dur: DM_DURATION },
      pistols: { phase: 'PISTOLS', dur: DM_DURATION },
      training: { phase: 'TRAINING', dur: 999 },
      defuse: { phase: 'LIVE', dur: ROUND_DURATION },
      wingman: { phase: 'LIVE', dur: ROUND_DURATION },
    };
    const combatSpec = modeCombatMap[prefs.gameMode] || modeCombatMap.defuse;
    this._postBuyPhase = combatSpec.phase;
    this._postBuyDuration = combatSpec.dur;

    this._clearRoundBarriers();
    if (isFirstRound) {
      // Compact 4-wall rectangular perimeter hugging each team's spawn operators during the 10s buy phase
      this.roundPhase = 'BUY';
      this.roundTimer = BUY_DURATION;
      this._buyUnlockedByElimination = false;
      this._eliminatedInMatch = false;
      this._spawnBuyBarriers(BUY_DURATION);
    } else {
      // Rodadas seguintes: sem barreira; loja só aparece se o jogador foi eliminado
      this.roundPhase = combatSpec.phase;
      this.roundTimer = combatSpec.dur;
      this._buyUnlockedByElimination = !!this._eliminatedInMatch;
      this._eliminatedInMatch = false;
    }

    this.buyMenuOpen = false;
    this.hud.el.buyMenu?.classList.add('hidden');
    this.hud.setBuyButtonVisible(this._isBuyAllowed());
    if (!this.playerGokuRig) {
      this._syncPlayerBodyRig();
    } else {
      this.playerGokuRig.resetPose?.();
      this.playerGokuRig.setFirstPersonMode?.(true);
    }
    this._rebuildWeaponRig();
  }

  _spawnBuyBarriers(durationSeconds = BUY_DURATION) {
    this._clearRoundBarriers();
    const getY = this.map?.getGroundHeightAt || this.map?.getGroundHeight;
    if (!getY) return;
    const computeTeamBox = (teamKey, color) => {
      const pts = [];
      const spawns = this.map?.spawns?.[teamKey] || [];
      const preserveSpawnY = this.map?.mapKey === 'nuke_yard' || this.map?.mapKey === 'inferno_town' || this.map?.mapKey === 'zone9_lab';
      for (const sp of spawns) {
        pts.push({
          x: sp.x,
          z: sp.z,
          y: (preserveSpawnY && Number.isFinite(sp.y)) ? sp.y : getY(sp.x, sp.z, 2.5),
        });
      }
      if (this.player?.team === teamKey) {
        pts.push({ x: this.player.pos.x, z: this.player.pos.z, y: this.player.pos.y });
      }
      for (const b of this.botManager.bots) {
        if (b.alive && b.team === teamKey) pts.push({ x: b.pos.x, z: b.pos.z, y: b.pos.y });
      }
      if (!pts.length) return null;
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, baseY = pts[0].y;
      for (const p of pts) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.z < minZ) minZ = p.z;
        if (p.z > maxZ) maxZ = p.z;
        baseY = Math.min(baseY, p.y);
      }
      const pad = 2.2;
      return {
        minX: minX - pad,
        maxX: maxX + pad,
        minZ: minZ - pad,
        maxZ: maxZ + pad,
        y: baseY,
        height: 2.35,
        wallThickness: 0.28,
        durationSeconds,
        color,
      };
    };

    const barrierSpecs = [
      computeTeamBox('T', 0xf59e0b),
      computeTeamBox('CT', 0x00e5ff),
    ].filter(Boolean);

    for (const spec of barrierSpecs) {
      const barrier = createPreMatchRectangularBarrier(spec);
      this.scene.add(barrier.group);
      const cols = barrier.getCollidersIfActive();
      if (this.map?.colliders && cols.length) {
        this.map.colliders.push(...cols);
      }
      this.roundBarriers.push(barrier);
    }
  }

  _syncActorsToLoadedGlb() {
    if (!this.map || !this.player) return;
    if (this.map.isGlbMap) {
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.shadowMap.needsUpdate = true;
    }
    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
    const pSpawns = this.map.spawns?.[this.player.team] || [];
    const preserveSpawnY = this.map.mapKey === 'inferno_town' || this.map.mapKey === 'nuke_yard' || this.map.mapKey === 'zone9_lab';
    if (pSpawns.length && this.player.alive) {
      const sp = pSpawns[0];
      const refY = (preserveSpawnY && Number.isFinite(sp.y)) ? sp.y + 0.25 : 4.0;
      const gy = getY(sp.x, sp.z, refY);
      this.player.pos.set(sp.x, gy, sp.z);
      this.player.velX = 0;
      this.player.velY = 0;
      this.player.velZ = 0;
      this.player.grounded = true;
      this.player.eyeY = gy + (this.player.crouching ? 1.06 : 1.62);
    }

    const mode = this.save?.matchPrefs?.gameMode || 'defuse';
    const bots = this.botManager?.bots || [];
    for (let i = 0; i < bots.length; i++) {
      const b = bots[i];
      const teamSpawns = this.map.spawns?.[b.team] || [];
      if (b.alive && teamSpawns.length) {
        const sp = teamSpawns[(b.slotIndex + (b.team === this.player.team ? 1 : 0)) % teamSpawns.length];
        const refY = (preserveSpawnY && Number.isFinite(sp.y)) ? sp.y + 0.25 : 4.0;
        const by = getY(sp.x, sp.z, refY);
        b.pos.set(sp.x, by, sp.z);
        b.route = this.botManager._buildRoute(b.team, b.assignedSite || 'A', b.slotIndex || 0, mode, b.role);
        b.routeIdx = 0;
        b.navPath = null;
        b.navPolyIds = null;
      }
    }

    if (this.roundPhase === 'BUY' && this.roundTimer > 0.25) {
      this._spawnBuyBarriers(this.roundTimer);
    }
  }

  _isBuyCapableMode(mode = this.save?.matchPrefs?.gameMode) {
    return mode === 'defuse' || mode === 'wingman' || mode === 'tdm' || mode === 'pistols' || mode === 'training';
  }

  _isBuyAllowed() {
    if (this.mode !== 'MATCH' || !this.player?.alive) return false;
    if (!this._isBuyCapableMode()) return false;
    return this.roundPhase === 'BUY' || this._buyUnlockedByElimination === true;
  }

  _syncHudStance(lean, sprint, crouch) {
    const c = this._hudStanceCache;
    if (c.lean !== lean || c.sprint !== sprint || c.crouch !== crouch) {
      c.lean = lean;
      c.sprint = sprint;
      c.crouch = crouch;
      this.hud.syncStanceButtons(lean, sprint, crouch);
    }
  }

  toggleLean(dir) {
    if (this.mode !== 'MATCH' || !this.player?.alive || this.externalPaused || this.buyMenuOpen || this.scoreboardOpen) return;
    this.player.leanTarget = this.player.leanTarget === dir ? 0 : dir;
    this._syncHudStance(this.player.leanTarget, this.player.sprinting, this.player.crouching);
  }

  setSprint(enabled) {
    const val = !!enabled;
    this.hud.touchInput.sprint = val;
    if (this.player) {
      if (val) {
        this.hud.touchInput.crouch = false;
        this.player.crouching = false;
        this.player.scoped = false;
      }
      this.player.sprinting = val;
      this._syncHudStance(this.player.leanTarget, this.player.sprinting, this.player.crouching);
    } else {
      this.hud.syncStanceButtons(0, val, this.hud.touchInput.crouch);
    }
  }

  toggleSprint() {
    if (this.mode !== 'MATCH' || !this.player?.alive || this.externalPaused || this.buyMenuOpen || this.scoreboardOpen) return;
    this.setSprint(!this.hud.touchInput.sprint);
  }

  _openEndMatchSummary(victory) {
    const rewards = this._commitMatchRewards(victory, true);
    const shotsFired = this.player?.shotsFired || 0;
    const shotsHit = this.player?.shotsHit || 0;
    const accuracyPercent = shotsFired > 0 ? Math.min(100, Math.round((shotsHit / shotsFired) * 100)) : 0;
    const mapMeta = MAPS_META.find((m) => m.id === (this.activeMatchMapId || this.save.matchPrefs.mapId));
    this.hud.hideBanner();
    this._lastSummaryStats = {
      victory,
      mapName: mapMeta?.name || 'ARENA',
      scoreT: this.scoreT,
      scoreCT: this.scoreCT,
      scoreText: `TR ${this.scoreT} × ${this.scoreCT} CT`,
      scoreEarned: rewards.scoreEarned,
      coinsEarned: rewards.silverEarned ?? rewards.coinsEarned,
      goldEarned: rewards.goldEarned || 0,
      kills: this.player?.kills || 0,
      deaths: this.player?.deaths || 0,
      headshots: this.player?.headshots || 0,
      accuracyPercent,
      bestStreak: Math.max(this._bestStreak || 0, this.player?.kills > 0 ? 1 : 0),
      highlights: this.highlightClips || [],
    };
    this.endMatchOverlay.open(this._lastSummaryStats);
    document.exitPointerLock?.();
  }

  _finishRound(winningTeam, reason) {
    if (this.roundPhase === 'ROUND_END' || this.roundPhase === 'MATCH_END') return;
    if (winningTeam === 'T') {
      this.scoreT++;
      this.tLossStreak = 0;
      this.ctLossStreak++;
    } else {
      this.scoreCT++;
      this.ctLossStreak = 0;
      this.tLossStreak++;
    }

    const playerWonRound = this.player.team === winningTeam;
    this.audio.playRoundEnd(playerWonRound);

    if (this.scoreT >= TARGET_ROUNDS_TO_WIN || this.scoreCT >= TARGET_ROUNDS_TO_WIN) {
      this.roundPhase = 'MATCH_END';
      const playerWonMatch = this.player.team === (this.scoreT > this.scoreCT ? 'T' : 'CT');
      this._openEndMatchSummary(playerWonMatch);
      return;
    }

    this.roundPhase = 'ROUND_END';
    this.phaseDelay = 4.2;
    this.hud.showBanner(winningTeam === 'T' ? 'TERRORISTAS VENCEM' : 'CONTRATERRORISTAS VENCEM', reason, false);

    const winBonus = 3250;
    const tBonus = winningTeam === 'T' ? winBonus : Math.min(3400, 1400 + this.tLossStreak * 500);
    const ctBonus = winningTeam === 'CT' ? winBonus : Math.min(3400, 1400 + this.ctLossStreak * 500);
    this.player.money = Math.min(16000, this.player.money + (this.player.team === 'T' ? tBonus : ctBonus));
    this.roundNumber++;
  }

  _finishArenaMode(won, title, sub) {
    this.roundPhase = 'MATCH_END';
    this._openEndMatchSummary(won);
  }

  // =========================================================================
  // COMBAT, SHELL EJECTION, MAG DROP & 2x/6x SCOPES
  // =========================================================================
  selectSlot(slot) {
    if (!this.player || !this.player.alive || this.roundPhase === 'MATCH_END') return;
    if (slot === 4) {
      const avail = ['he', 'smoke', 'flash'].filter((k) => this.player.nades[k] > 0);
      if (!avail.length) return;
      if (this.player.activeSlot === 4) {
        this.player.activeNade = avail[(avail.indexOf(this.player.activeNade) + 1) % avail.length];
      } else {
        this.player.activeNade = avail[0];
      }
      this.player.activeSlot = 4;
    } else if (this.player.slots[slot]) {
      this.player.activeSlot = slot;
    } else {
      return;
    }
    this.player.reloadTimer = 0;
    this.player.scoped = false;
    this._rebuildWeaponRig();
  }

  cycleSlot(dir) {
    const order = [1, 2, 3, 4].filter((s) =>
      s === 4 ? (this.player.nades.he + this.player.nades.smoke + this.player.nades.flash > 0) : !!this.player.slots[s]
    );
    if (!order.length) return;
    const idx = order.indexOf(this.player.activeSlot);
    const next = order[(idx + dir + order.length) % order.length];
    this.selectSlot(next);
  }

  triggerFire(isInitialClick) {
    if (this.mode !== 'MATCH' || !this.player?.alive || this.externalPaused || this.buyMenuOpen || this.scoreboardOpen) return;
    if (this.roundPhase === 'BUY' || this.roundPhase === 'MATCH_END') return;
    if (this.player.plantProgress > 0 || this.player.defuseProgress > 0) return;

    if (this.player.activeSlot === 4) {
      if (!isInitialClick || this.player.fireCooldown > 0) return;
      const type = this.player.activeNade;
      if (this.player.nades[type] > 0) {
        this.player.nades[type]--;
        this.player.fireCooldown = 0.6;
        const origin = this.camera.position.clone().addScaledVector(this.player.lookDir, 0.55);
        this.combat.throwGrenade(type, origin, this.player.lookDir, this.player);
        this.audio.playKnife(false);
        if (this.player.nades.he + this.player.nades.smoke + this.player.nades.flash === 0) {
          this.selectSlot(this.player.slots[1] ? 1 : this.player.slots[2] ? 2 : 3);
        }
      }
      return;
    }

    const wId = this.player.slots[this.player.activeSlot];
    const weapon = WEAPONS[wId];
    if (!weapon) return;

    if (weapon.slot === 3) {
      if (this.player.fireCooldown > 0 || this.player.reloadTimer > 0) return;
      if (!isInitialClick) return;
      this.player.fireCooldown = weapon.fireRate;
      this._knifeSlashDuration = 0.24;
      this.weaponAnim.slash = 0.24;
      if (this.knifeEquipAnimator?.active && this.weaponRig?.knifeRig?.mesh) {
        this.knifeEquipAnimator.active = false;
        this.knifeEquipAnimator.fingerOpenRatio = 0;
        this.weaponRig.knifeRig.mesh.position.set(0, 0, 0);
        this.weaponRig.knifeRig.mesh.rotation.set(0, 0, 0);
      }
      this.audio.playKnife(false);
      this.playerGokuRig?.triggerShoot?.();
      this.combat.knifeSlash({
        origin: this.camera.position,
        forward: this.player.lookDir,
        heavy: false,
        shooter: this.player,
        weapon,
        bots: this.botManager.bots,
        onHitBot: (bot, dmg, isHead, shooter, w, origin) => this._handleBotHit(bot, dmg, isHead, shooter, w, origin),
      });
      return;
    }

    if (!weapon.automatic && !isInitialClick) return;

    const ammo = this.player.ammo[wId];
    if (this.weaponRig?.detailedRig) {
      if (!ammo || ammo.clip <= 0) {
        if (isInitialClick) {
          this.audio.playDryFire();
          if (ammo && ammo.reserve > 0) this.startReload();
        }
        return;
      }

      this.camera.getWorldDirection(this.player.lookDir);
      if (this.hud.touchInput.usedTouch) {
        this._applyMobileAimAssist(0.08, true);
        this.camera.getWorldDirection(this.player.lookDir);
      }

      const targets = [];
      for (const b of this.botManager.bots) {
        if (b.alive && b.team !== this.player.team) {
          targets.push({
            _botRef: b,
            position: b.pos,
            isDead: !b.alive,
            radius: 0.45,
            height: 1.78,
          });
        }
      }
      if (this.map?.targets?.length) {
        for (const tm of this.map.targets) {
          const grpPos = tm.group?.position;
          if (!grpPos) continue;
          targets.push({
            _isShootingTarget: true,
            group: tm.group,
            mesh: tm.mesh,
            position: new THREE.Vector3(grpPos.x, grpPos.y, grpPos.z),
            isDead: false,
            radius: 0.72,
            height: 2.35,
          });
        }
      }

      const fireRes = this.ballistics.fire({
        origin: this.camera.position.clone(),
        direction: this.player.lookDir.clone(),
        isAds: !!this.player.scoped,
        colliders: this.map?.colliders || [],
        targets,
        shooterHeightY: this.player.pos.y,
        raycastWorldFn: this.map?.hasGlbTriGrid?.()
          ? (orig, dir, maxD) => this.map.raycastTriGrid(orig, dir, maxD)
          : null,
      });

      if (!fireRes.fired) {
        if (fireRes.reason === 'empty' && isInitialClick) {
          this.audio.playDryFire();
        }
        return;
      }

      this.player.shotsFired = (this.player.shotsFired || 0) + 1;
      this.player.fireCooldown = weapon.fireRate;
      this.weaponAnim.draw = 0;
      this._cockDrawPending = false;
      this.weaponAnim.recoil = 0.14;
      this.weaponAnim.flash = 0.045;
      this.weaponAnim.inspect = 0;

      this.audio.playShot(wId, 1.0, true);
      this.playerGokuRig?.triggerShoot?.();

      const rightDir = new THREE.Vector3().crossVectors(this.player.lookDir, new THREE.Vector3(0, 1, 0)).normalize();
      const upDir = new THREE.Vector3().crossVectors(rightDir, this.player.lookDir).normalize();
      const portDist = (wId === 'g22' || wId === 'usp' || wId === 'deagle') ? 0.34 : 0.44;
      const ejectWorld = this.camera.position.clone()
        .addScaledVector(this.player.lookDir, portDist)
        .addScaledVector(rightDir, 0.20)
        .addScaledVector(upDir, -0.085);
      this.combat.spawnShellCasing(ejectWorld, rightDir, upDir, wId, this.player.lookDir);

      if (!fireRes.hitTarget && fireRes.hitColliderTag && fireRes.hitPoint) {
        this.combat.spawnSparks(fireRes.hitPoint, 0xfcd34d, 3);
      }

      const soundRadius = (wId === 'm4a1' || wId === 'usp') ? 15 : 38;
      this.botManager.alertGunshot?.(this.player.pos, this.player.team, soundRadius);

      const crouchMult = this.player.crouching ? 0.72 : 1.0;
      this.player.pitch = Math.min(1.45, this.player.pitch + (fireRes.recoilDelta?.pitch ?? weapon.recoilPitch) * crouchMult * 0.55);
      this.player.yaw += (fireRes.recoilDelta?.yaw ?? 0) * 1.4;
      this.player.recoilAccum = Math.min(0.14, this.player.recoilAccum + 0.025);

      if (wId === 'awm' && this.player.scoped) this.player.scoped = false;
      return;
    }

    if (this.player.fireCooldown > 0 || this.player.reloadTimer > 0) return;

    if (!ammo || ammo.clip <= 0) {
      if (isInitialClick) {
        this.audio.playDryFire();
        this.startReload();
      }
      return;
    }

    ammo.clip--;
    this.player.shotsFired = (this.player.shotsFired || 0) + 1;
    this.player.fireCooldown = weapon.fireRate;
    this.weaponAnim.draw = 0;
    this._cockDrawPending = false;
    this.weaponAnim.recoil = 0.14;
    this.weaponAnim.flash = 0.045;
    this.weaponAnim.inspect = 0;

    this.audio.playShot(wId, 1.0, true);
    this.playerGokuRig?.triggerShoot?.();

    // Physical Caliber-Matched Shell Ejection from weapon ejection port
    const rightDir = new THREE.Vector3().crossVectors(this.player.lookDir, new THREE.Vector3(0, 1, 0)).normalize();
    const upDir = new THREE.Vector3().crossVectors(rightDir, this.player.lookDir).normalize();
    const portDist = (wId === 'g22' || wId === 'usp' || wId === 'deagle') ? 0.34 : 0.44;
    const ejectWorld = this.camera.position.clone()
      .addScaledVector(this.player.lookDir, portDist)
      .addScaledVector(rightDir, 0.20)
      .addScaledVector(upDir, -0.085);
    this.combat.spawnShellCasing(ejectWorld, rightDir, upDir, wId, this.player.lookDir);

    if (this.hud.touchInput.usedTouch) {
      this._applyMobileAimAssist(0.08, true);
    }

    let spread = weapon.spreadBase;
    if (wId === 'awm' && !this.player.scoped) spread = weapon.unscopedSpread || 0.068;
    else if (this.player.scoped && (weapon.scopeMode === '2x' || weapon.scopeMode === 'ads')) spread *= 0.48;
    if (!this.player.grounded) spread += 0.048;
    else if (this.player.lastMoveSpeed > 1.2) spread += 0.011;
    if (this.player.crouching) spread *= 0.65;
    spread += this.player.recoilAccum * 0.42;

    this.camera.getWorldDirection(this.player.lookDir);

    this.combat.fireWeapon({
      origin: this.camera.position.clone(),
      forward: this.player.lookDir,
      spread,
      weapon,
      shooter: this.player,
      bots: this.botManager.bots,
      playerState: this.player,
      onHitBot: (bot, dmg, isHead, shooter, w, origin) => this._handleBotHit(bot, dmg, isHead, shooter, w, origin),
      onHitPlayer: () => {},
      onHitTarget: () => {
        this.audio.playHit(false, false);
        this.hud.triggerHitmarker(100, true, false);
      },
    });

    const soundRadius = (wId === 'm4a1' || wId === 'usp') ? 15 : 38;
    this.botManager.alertGunshot?.(this.player.pos, this.player.team, soundRadius);

    this.player.pitch = Math.min(1.45, this.player.pitch + weapon.recoilPitch * (this.player.crouching ? 0.72 : 1.0));
    this.player.yaw += (Math.random() - 0.5) * weapon.recoilYaw * 2;
    this.player.recoilAccum = Math.min(0.14, this.player.recoilAccum + 0.025);

    if (wId === 'awm' && this.player.scoped) this.player.scoped = false;
    if (ammo.clip === 0 && ammo.reserve > 0) this.startReload();
  }

  handleAltFire() {
    if (this.mode !== 'MATCH' || !this.player?.alive || this.externalPaused || this.buyMenuOpen) return;
    const wId = this.player.slots[this.player.activeSlot];
    const weapon = WEAPONS[wId];
    if (!weapon) return;

    if (weapon.slot === 3) {
      if (this.player.fireCooldown > 0) return;
      this.player.fireCooldown = weapon.heavyFireRate;
      this._knifeSlashDuration = 0.30;
      this.weaponAnim.slash = 0.30;
      if (this.knifeEquipAnimator?.active && this.weaponRig?.knifeRig?.mesh) {
        this.knifeEquipAnimator.active = false;
        this.knifeEquipAnimator.fingerOpenRatio = 0;
        this.weaponRig.knifeRig.mesh.position.set(0, 0, 0);
        this.weaponRig.knifeRig.mesh.rotation.set(0, 0, 0);
      }
      this.audio.playKnife(true);
      this.combat.knifeSlash({
        origin: this.camera.position,
        forward: this.player.lookDir,
        heavy: true,
        shooter: this.player,
        weapon,
        bots: this.botManager.bots,
        onHitBot: (bot, dmg, isHead, shooter, w, origin) => this._handleBotHit(bot, dmg, isHead, shooter, w, origin),
      });
      return;
    }

    if (weapon.scopeMode && weapon.scopeMode !== 'none') {
      this.player.scoped = !this.player.scoped;
      if (this.player.scoped) this.setSprint(false);
      this.audio.playDryFire();
    }
  }

  startReload() {
    if (this.mode !== 'MATCH' || !this.player?.alive || this.player.reloadTimer > 0) return;
    const wId = this.player.slots[this.player.activeSlot];
    const w = WEAPONS[wId];
    if (!w) return;
    if (w.slot === 3) {
      this.weaponAnim.inspect = 1.65;
      if (this.weaponRig?.knifeRig) {
        const sk = getEquippedSkinForWeapon(this.save, wId, this._getCosmeticTeam());
        const override = this.player.pickedSkinOverrides?.[wId];
        const skinId = override ? override.skinId : sk.skinId;
        const hasKnifeSkin = wId === 'gold_knife' || Number(skinId) > 0;
        this.knifeEquipAnimator.triggerEquip(this.weaponRig.knifeRig, this.weaponRig.rightHandNode, hasKnifeSkin);
      }
      return;
    }
    const ammo = this.player.ammo[wId];
    if (!ammo) return;
    if (ammo.clip >= w.clipSize || ammo.reserve <= 0) {
      // Full mag? Showcase 3D inspect animation!
      this.weaponAnim.inspect = 1.65;
      this.weaponRig?.detailedRig?.triggerInspect?.();
      return;
    }
    if (this.weaponRig?.detailedRig) {
      this.ballistics.ammoInMag = ammo.clip;
      this.ballistics.reload();
      return;
    }
    this.player.scoped = false;
    this.player.reloadTimer = w.reloadTime;
    this._magEjectedInReload = false;
    this._cockPlayedInReload = false;
    this.audio.playReload();
  }

  dropCurrentWeapon() {
    if (this.mode !== 'MATCH' || !this.player?.alive) return;
    const slot = this.player.activeSlot;
    if (slot !== 1 && slot !== 2) return;
    if (this.save.matchPrefs.gameMode === 'armsrace' || this.save.matchPrefs.gameMode === 'sniper') return;
    const wId = this.player.slots[slot];
    if (!wId) return;

    const ammo = this.player.ammo[wId] || { clip: 0, reserve: 0 };
    const sk = getEquippedSkinForWeapon(this.save, wId, this._getCosmeticTeam());
    const dropPos = this.player.pos.clone().addScaledVector(this.player.lookDir, 0.9);
    dropPos.y += 1.2;

    this.combat.spawnDroppedWeapon(wId, dropPos, ammo.clip, ammo.reserve, sk.skinId, sk.statTrack, sk.statKills, this.player.lookDir);
    this.player.slots[slot] = null;
    this.player.pickupLockUntil = performance.now() + 550;
    this.selectSlot(this.player.slots[2] ? 2 : this.player.slots[1] ? 1 : 3);
  }

  _findVaultWindow() {
    if (!this.player?.alive || !this.player.grounded || this.player.vault || !this.map?.windows?.length) return null;
    const pos = this.player.pos;
    const fwdX = -Math.sin(this.player.yaw);
    const fwdZ = -Math.cos(this.player.yaw);
    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;

    for (let i = 0; i < this.map.windows.length; i++) {
      const win = this.map.windows[i];
      if (Math.abs(pos.y - Math.max(0, (win.sillY || 1.15) - 1.15)) > 0.65) continue;

      if (win.axis === 'x') {
        const dx = pos.x - win.cx;
        const dz = pos.z - win.cz;
        const absDx = Math.abs(dx);
        if (Math.abs(dz) > (win.spanW * 0.5)) continue;
        if (absDx < (win.halfT + 0.14) || absDx > (win.halfT + 1.55)) continue;
        const dirToWall = dx > 0 ? -1 : 1;
        if (fwdX * dirToWall < 0.18) continue;

        const endX = win.cx + dirToWall * (win.halfT + 0.92);
        const clampHalf = Math.max(0.25, win.spanW * 0.42);
        const endZ = Math.max(win.cz - clampHalf, Math.min(win.cz + clampHalf, pos.z));
        const endY = getY(endX, endZ, pos.y);
        if (endY > pos.y + 0.95) continue;
        return {
          startX: pos.x,
          startY: pos.y,
          startZ: pos.z,
          endX,
          endY,
          endZ,
          peakY: Math.max(pos.y, win.sillY || 1.15) + 0.46,
        };
      } else {
        const dx = pos.x - win.cx;
        const dz = pos.z - win.cz;
        const absDz = Math.abs(dz);
        if (Math.abs(dx) > (win.spanW * 0.5)) continue;
        if (absDz < (win.halfT + 0.14) || absDz > (win.halfT + 1.55)) continue;
        const dirToWall = dz > 0 ? -1 : 1;
        if (fwdZ * dirToWall < 0.18) continue;

        const endZ = win.cz + dirToWall * (win.halfT + 0.92);
        const clampHalf = Math.max(0.25, win.spanW * 0.42);
        const endX = Math.max(win.cx - clampHalf, Math.min(win.cx + clampHalf, pos.x));
        const endY = getY(endX, endZ, pos.y);
        if (endY > pos.y + 0.95) continue;
        return {
          startX: pos.x,
          startY: pos.y,
          startZ: pos.z,
          endX,
          endY,
          endZ,
          peakY: Math.max(pos.y, win.sillY || 1.15) + 0.46,
        };
      }
    }
    return null;
  }

  _restoreAllBotHeads() {
    if (!this.botManager?.bots) return;
    for (const b of this.botManager.bots) {
      try {
        if (b.setFirstPersonHidden) {
          b.setFirstPersonHidden(false);
        } else if (b.headMesh?.parent) {
          b.headMesh.parent.visible = true;
        } else if (b.headMesh) {
          b.headMesh.visible = true;
        }
      } catch {}
    }
  }

  cycleSpectate(dir = 1) {
    if (this.mode !== 'MATCH' || !this.player || this.player.alive) return;
    const mode = this.save.matchPrefs.gameMode;
    if (mode !== 'defuse' && mode !== 'wingman') return;
    const allies = this.botManager.bots.filter((b) => b.alive && b.team === this.player.team);
    if (!allies.length) return;
    const curIdx = allies.findIndex((b) => b.id === this.spectateBotId);
    const nextIdx = curIdx === -1 ? 0 : (curIdx + dir + allies.length) % allies.length;
    this.spectateBotId = allies[nextIdx].id;
  }

  tryJump() {
    if (this.mode !== 'MATCH' || !this.player?.alive || this.externalPaused || this.buyMenuOpen) return;
    if (this.player.vault) return;

    const vaultTarget = this._findVaultWindow();
    if (vaultTarget) {
      this.player.slideTimer = 0;
      this.player.crouching = false;
      this.hud.touchInput.crouch = false;
      this.player.sprinting = false;
      this.hud.touchInput.sprint = false;
      this._syncHudStance(this.player.leanTarget, false, false);
      this.player.grounded = false;
      this.player.velX = 0;
      this.player.velZ = 0;
      this.player.velY = 0;
      this.player.vault = {
        ...vaultTarget,
        elapsed: 0,
        duration: 0.42,
      };
      this._drawDuration = 0.28;
      this._cockDrawPending = false;
      this.weaponAnim.draw = 0.28;
      this.audio.playFootstep?.(false);
      return;
    }

    if (this.player.grounded) {
      // Bloodstrike slide-jump cancel: jumping during slide launches cleanly out of the slide
      if (this.player.slideTimer > 0) {
        this.player.slideTimer = 0;
        this.player.crouching = false;
        this.hud.touchInput.crouch = false;
      }
      this.player.velY = this.save.matchPrefs.lowGravity ? 9.8 : 8.1;
      this.player.grounded = false;
    }
  }

  // =========================================================================
  // HIT & KILL HANDLERS (ARMS RACE, STATTRACK, GAME OVER)
  // =========================================================================
  _handleBotHit(bot, dmg, isHeadshot, shooter, weapon, attackerPos = null) {
    const killed = this.botManager.damageBot(bot, dmg, attackerPos || shooter?.pos);
    if (shooter.isPlayer) {
      this.player.shotsHit = (this.player.shotsHit || 0) + 1;
      const dmgAmt = Math.max(1, Math.round(dmg || 0));
      this.player.matchDamage = (this.player.matchDamage || 0) + dmgAmt;
      if (isHeadshot) {
        this.player.headshots = (this.player.headshots || 0) + 1;
      }
      this.audio.playHit(isHeadshot, killed);
      this.hud.triggerHitmarker(dmg, isHeadshot, killed);
    }
    if (!killed) return;

    shooter.kills = (shooter.kills || 0) + 1;
    const mode = this.save.matchPrefs.gameMode;
    this.hud.addKillfeed(
      shooter.isPlayer ? this.save.playerName : shooter.name,
      bot.name,
      weapon.name,
      isHeadshot,
      { killerIsGold: shooter.isPlayer && isElitePassGoldName(this.save), victimIsGold: false }
    );

    if (shooter.isPlayer) {
      this.player.money = Math.min(16000, this.player.money + (weapon.killReward || 300));
      const wkId = weapon.id || (weapon.name === 'HE' ? 'he' : '');
      if (wkId) {
        this.player.matchWeaponKills = this.player.matchWeaponKills || {};
        this.player.matchWeaponKills[wkId] = (this.player.matchWeaponKills[wkId] || 0) + 1;
      }

      this._currentStreak = (this._currentStreak || 0) + 1;
      if (this._currentStreak > (this._bestStreak || 0)) {
        this._bestStreak = this._currentStreak;
      }
      const isKnifeKill = weapon.slot === 3 || weapon.id === 'gold_knife';
      const isSniperKill = weapon.id === 'awm';
      const isPistolKill = weapon.slot === 2;
      const isRifleKill = weapon.id === 'akr' || weapon.id === 'm4a1' || weapon.id === 'm16';
      const isSmgKill = weapon.id === 'mp7' || weapon.id === 'p90';
      const isShotgunKill = weapon.id === 'sm1014';
      const isGrenadeKill = weapon.id === 'he' || weapon.name === 'HE';
      const ms = this.player.matchMissionStats;
      if (ms) {
        ms.kills += 1;
        if (isHeadshot) ms.headshots += 1;
        if (isKnifeKill) ms.knifeKills += 1;
        if (isSniperKill) ms.sniperKills += 1;
        if (isPistolKill) ms.pistolKills += 1;
        if (isRifleKill) ms.rifleKills += 1;
        if (isSmgKill) ms.smgKills += 1;
        if (isShotgunKill) ms.shotgunKills += 1;
        if (isGrenadeKill) ms.grenadeKills += 1;
      }
      this._captureHighlightClip(bot, weapon, isHeadshot);

      if (mode === 'armsrace') {
        this.player.armsRaceStepKills++;
        if (this.player.armsRaceStepKills >= 2 || weapon.id === 'gold_knife') {
          this.player.armsRaceStepKills = 0;
          if (weapon.id === 'gold_knife') {
            this._finishArenaMode(true, 'CAMPEÃO DA CORRIDA ARMADA!', `${this.save.playerName} finalizou com a Faca Dourada!`);
            return;
          }
          this.player.armsRaceIdx = Math.min(ARMS_RACE_LADDER.length - 1, this.player.armsRaceIdx + 1);
          const nextWId = ARMS_RACE_LADDER[this.player.armsRaceIdx];
          if (nextWId === 'gold_knife') {
            this.player.slots[1] = null;
            this.player.slots[3] = 'gold_knife';
            this.selectSlot(3);
          } else {
            this.player.slots[1] = nextWId;
            this.player.ammo[nextWId] = { clip: WEAPONS[nextWId].clipSize, reserve: WEAPONS[nextWId].reserveMax };
            this.selectSlot(1);
          }
          this.audio.playCaseWin('Epic');
        }
      }
    } else if (mode === 'armsrace') {
      bot.armsStep = (bot.armsStep || 0) + 1;
      if (bot.armsStep >= 2) {
        bot.armsStep = 0;
        this.botManager.advanceArmsRace(bot);
      }
    }

    if (mode === 'tdm' || mode === 'sniper' || mode === 'pistols') {
      if (shooter.team === 'T') this.scoreT++;
      else this.scoreCT++;
      if (this.scoreT >= DM_TARGET_KILLS || this.scoreCT >= DM_TARGET_KILLS) {
        const won = (this.scoreT >= DM_TARGET_KILLS ? 'T' : 'CT') === this.player.team;
        this._finishArenaMode(won, won ? 'VITÓRIA DA EQUIPE!' : 'DERROTA DA EQUIPE!', `Placar: TR ${this.scoreT} x ${this.scoreCT} CT`);
      }
      return;
    }

    if (mode === 'defuse' || mode === 'wingman') {
      this._checkRoundElimination();
    }
  }

  _handlePlayerHit(dmg, isHeadshot, shooter, weapon) {
    if (!this.player.alive || this.roundPhase === 'MATCH_END') return;
    this.player.hp -= dmg;
    this.player.damageAlpha = Math.min(0.72, this.player.damageAlpha + 0.44);
    this.player.shakeIntensity = Math.min(0.08, this.player.shakeIntensity + 0.03);
    this.playerGokuRig?.triggerHit?.();
    this.hud.triggerDamagePulse();

    if (this.player.hp <= 0) {
      const mode = this.save.matchPrefs.gameMode;
      const isRespawnMode = mode === 'tdm' || mode === 'armsrace' || mode === 'sniper' || mode === 'pistols' || mode === 'training';
      const deathDelay = isRespawnMode ? 4.0 : 2.0;

      this.player.hp = 0;
      this.player.alive = false;
      this.player.vault = null;
      this.player.deaths++;
      this._currentStreak = 0;
      this.player.scoped = false;
      this.player.sprinting = false;
      this.player.leanTarget = 0;
      this.player.deathTimer = deathDelay;
      this.player.lastKiller = { name: shooter?.name || 'Inimigo', weapon: weapon?.name || 'Rifle' };
      this._clearViewmodels();

      const cosmeticTeam = this._getCosmeticTeam();
      if (this.player.slots[1]) {
        const w1 = this.player.slots[1];
        const sk = getEquippedSkinForWeapon(this.save, w1, cosmeticTeam);
        const a = this.player.ammo[w1] || { clip: 0, reserve: 0 };
        this.combat.spawnDroppedWeapon(w1, this.player.pos, a.clip, a.reserve, sk.skinId, sk.statTrack, sk.statKills);
      }

      if (shooter && shooter.isPlayer === false) shooter.kills = (shooter.kills || 0) + 1;
      if (mode === 'tdm' || mode === 'sniper' || mode === 'pistols') {
        if (shooter?.team === 'T') this.scoreT++;
        else this.scoreCT++;
      }

      this.hud.addKillfeed(
        shooter?.name || 'Bot',
        this.save.playerName,
        weapon?.name || 'Rifle',
        isHeadshot,
        { killerIsGold: false, victimIsGold: isElitePassGoldName(this.save) }
      );
      this._eliminatedInMatch = true;
      this._buyUnlockedByElimination = false;
      if (this.buyMenuOpen) this.toggleBuyMenu(false);
      this.hud.setBuyButtonVisible(false);

      this.hud.showDeathScreen(this.player.lastKiller.name, this.player.lastKiller.weapon, deathDelay, isRespawnMode);

      if (mode === 'defuse' || mode === 'wingman') {
        this._checkRoundElimination();
      }
    }
  }

  _respawnPlayer() {
    const spawns = this.map.spawns[this.player.team];
    const sp = spawns[Math.floor(Math.random() * spawns.length)];
    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
    const gy = sp.y ?? getY(sp.x, sp.z, 4.0);
    this._restoreAllBotHeads();
    this.spectateBotId = null;
    this.hud.setSpectating(false);
    this.player.pos.set(sp.x, gy, sp.z);
    this.player.velX = 0;
    this.player.velZ = 0;
    this.player.velY = 0;
    this.player.vault = null;
    this.player.eyeY = gy + 1.62;
    this.player.hp = 100;
    this.player.armor = 100;
    this.player.alive = true;
    this.player.deathTimer = 0;
    this.player.reloadTimer = 0;
    this.player.crouching = false;
    this.player.prevCrouchHeld = false;
    this.player.slideTimer = 0;
    this.player.slideCooldown = 0;
    this.player.medkitBoughtCount = 0;
    this.player.sprinting = false;
    this.player.sprintLerp = 0;
    this.player.leanTarget = 0;
    this.player.leanLerp = 0;
    this.hud.touchInput.crouch = false;
    this.hud.touchInput.sprint = false;
    this._syncHudStance(0, false, false);
    for (const wId of Object.values(this.player.slots)) {
      if (wId && WEAPONS[wId]?.clipSize > 0) {
        this.player.ammo[wId] = { clip: WEAPONS[wId].clipSize, reserve: WEAPONS[wId].reserveMax };
      }
    }
    this.hud.hideDeathScreen();
    this._buyUnlockedByElimination = true;
    this._eliminatedInMatch = false;
    this.hud.setBuyButtonVisible(this._isBuyAllowed());
    this.playerGokuRig?.resetPose?.();
    this.playerGokuRig?.setFirstPersonMode?.(true);
    this._rebuildWeaponRig();
  }

  _checkRoundElimination() {
    if (this.roundPhase !== 'LIVE' && this.roundPhase !== 'PLANTED') return;
    const tAlive = (this.player.team === 'T' && this.player.alive ? 1 : 0) + this.botManager.bots.filter((b) => b.team === 'T' && b.alive).length;
    const ctAlive = (this.player.team === 'CT' && this.player.alive ? 1 : 0) + this.botManager.bots.filter((b) => b.team === 'CT' && b.alive).length;
    if (ctAlive === 0) this._finishRound('T', 'Todos os Defensores foram eliminados!');
    else if (tAlive === 0 && !this.combat.c4) this._finishRound('CT', 'Todos os Terroristas foram eliminados!');
  }

  // =========================================================================
  // BUY MENU & SCOREBOARD & SETTINGS
  // =========================================================================
  toggleBuyMenu(force) {
    if (this.mode !== 'MATCH' || this.externalPaused || !this.player?.alive) return;
    const mode = this.save.matchPrefs.gameMode;
    if (!this._isBuyCapableMode(mode)) return;

    const canBuy = this._isBuyAllowed();
    if (!canBuy && force !== false) {
      this.buyMenuOpen = false;
      this.hud.el.buyMenu.classList.add('hidden');
      this.hud.setBuyButtonVisible(false);
      return;
    }

    this.buyMenuOpen = typeof force === 'boolean' ? force : !this.buyMenuOpen;
    if (this.buyMenuOpen) document.exitPointerLock?.();
    this.hud.el.buyMenu.classList.toggle('hidden', !this.buyMenuOpen);
    if (this.buyMenuOpen) {
      this.hud.renderBuyMenu(
        this.player,
        canBuy,
        (wId) => {
          const w = WEAPONS[wId] || (wId === 'm9_bayonet' ? WEAPONS.m9 : null);
          if (!w || !canBuy || this.player.money < w.price) return;
          if (this.player.slots[w.slot] === w.id) return;
          this.player.money -= w.price;
          this.player.slots[w.slot] = w.id;
          if (w.clipSize > 0) {
            this.player.ammo[w.id] = { clip: w.clipSize, reserve: w.reserveMax };
          }
          if (this.player.pickedSkinOverrides) delete this.player.pickedSkinOverrides[w.id];
          this.audio.playBuy();
          this.selectSlot(w.slot);
          this.toggleBuyMenu(true);
        },
        (uId) => {
          const costs = { medkit: 350, kevlar: 650, helmet: 1000, defuse: 400, he: 300, smoke: 300, flash: 200 };
          const price = costs[uId];
          if (!canBuy || price == null || this.player.money < price) return;
          if (uId === 'medkit') {
            if ((this.player.medkitBoughtCount || 0) >= 1 || this.player.hp >= 100) return;
            this.player.money -= price;
            this.player.hp = Math.min(100, this.player.hp + 65);
            this.player.medkitBoughtCount = (this.player.medkitBoughtCount || 0) + 1;
            this.audio.playMedkitHeal?.();
            this.toggleBuyMenu(true);
            return;
          }
          this.player.money -= price;
          if (uId === 'kevlar') this.player.armor = 100;
          else if (uId === 'helmet') { this.player.armor = 100; this.player.helmet = true; }
          else if (uId === 'defuse') this.player.hasDefuseKit = true;
          else { this.player.nades[uId] = 1; this.player.activeNade = uId; }
          this.audio.playBuy();
          this.toggleBuyMenu(true);
        },
        mode
      );
    }
  }

  toggleScoreboard(force) {
    if (this.mode !== 'MATCH') return;
    this.scoreboardOpen = typeof force === 'boolean' ? force : !this.scoreboardOpen;
    this.hud.el.scoreboard.classList.toggle('hidden', !this.scoreboardOpen);
    if (this.scoreboardOpen) {
      this.hud.renderScoreboard(
        this.player,
        this.save.playerName,
        this.botManager.bots,
        this.scoreT,
        this.scoreCT,
        this.save.matchPrefs.gameMode,
        isElitePassGoldName(this.save)
      );
    }
  }

  toggleMute() {
    this.save.settings.muted = !this.save.settings.muted;
    persistSaveData(this.save);
    this.applySavedSettings();
    this.lobbyUI.refreshHeader();
  }

  openMatchPauseSettings() {
    if (this.mode !== 'MATCH') return;
    this.externalPaused = true;
    document.exitPointerLock?.();
    this.lobbyUI.openSettings(true);
  }

  handleAndroidBack() {
    if (!document.getElementById('hud-editor-overlay')?.classList.contains('hidden')) {
      this.hudEditor.close();
      return true;
    }
    if (!document.getElementById('confirm-purchase-modal')?.classList.contains('hidden')) {
      document.getElementById('confirm-purchase-modal')?.classList.add('hidden');
      return true;
    }
    if (!document.getElementById('pure-skin-viewer')?.classList.contains('hidden')) {
      this.lobbyUI._closePureSkinViewer?.();
      return true;
    }
    if (!document.getElementById('ranks-rewards-modal')?.classList.contains('hidden')) {
      document.getElementById('ranks-rewards-modal')?.classList.add('hidden');
      return true;
    }
    if (!document.getElementById('gold-hub-modal')?.classList.contains('hidden')) {
      document.getElementById('gold-hub-modal')?.classList.add('hidden');
      return true;
    }
    if (!document.getElementById('shop-showcase-modal')?.classList.contains('hidden')) {
      document.getElementById('shop-showcase-modal')?.classList.add('hidden');
      return true;
    }
    if (this.replayState?.active) {
      this._stopHighlightReplay(true);
      return true;
    }
    if (this.endMatchOverlay?.element?.style.display === 'flex') {
      this.endMatchOverlay.close();
      this.returnToLobby();
      return true;
    }
    if (!document.getElementById('elite-pass-modal')?.classList.contains('hidden')) {
      const missionsView = document.getElementById('ep-missions-view');
      if (missionsView && !missionsView.classList.contains('hidden')) {
        this.lobbyUI?._setElitePassSubView?.('tracks');
      } else {
        document.getElementById('elite-pass-modal')?.classList.add('hidden');
      }
      return true;
    }
    if (!document.getElementById('settings-modal')?.classList.contains('hidden')) {
      document.getElementById('settings-modal')?.classList.add('hidden');
      if (this.mode === 'MATCH') this.externalPaused = false;
      return true;
    }
    if (!document.getElementById('mode-map-modal')?.classList.contains('hidden')) {
      document.getElementById('mode-map-modal')?.classList.add('hidden');
      return true;
    }
    if (this.mode === 'MATCH') {
      if (this.buyMenuOpen) { this.toggleBuyMenu(false); return true; }
      if (this.scoreboardOpen) { this.toggleScoreboard(false); return true; }
      this.openMatchPauseSettings();
      return true;
    }
    return false;
  }

  // =========================================================================
  // INPUT EVENTS (3D LOBBY DRAG + MATCH MOUSE/KEYBOARD)
  // =========================================================================
  _bindEvents() {
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.viewmodelCamera.aspect = w / h;
      this.viewmodelCamera.updateProjectionMatrix();
      this.lobbyCamera.aspect = w / h;
      this.lobbyCamera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this._updateLobbyBgAspect();
    });

    // Drag to rotate 3D Lobby operator / weapon inspector
    this.canvas.addEventListener('pointerdown', (e) => {
      this.audio.unlock();
      if (this.mode === 'LOBBY') {
        this._lobbyDrag = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
        try { this.canvas.setPointerCapture?.(e.pointerId); } catch {}
      }
    });
    window.addEventListener('pointermove', (e) => {
      if (this.mode === 'LOBBY' && this._lobbyDrag) {
        if (this._lobbyDrag.pointerId !== undefined && e.pointerId !== this._lobbyDrag.pointerId) return;
        const dx = e.clientX - this._lobbyDrag.x;
        const dy = e.clientY - this._lobbyDrag.y;
        this._lobbyDrag.x = e.clientX;
        this._lobbyDrag.y = e.clientY;
        this.lobbyRotY += dx * 0.011;
        if (this.weaponShowcase) {
          this.weaponShowcase.addDragRotation(dx);
        }
        if (this.lobbyInspectTarget?.type === 'weapon') {
          this.lobbyRotX = Math.max(-0.85, Math.min(0.85, this.lobbyRotX + dy * 0.009));
        }
      }
    });
    const endLobbyDrag = (e) => {
      if (!this._lobbyDrag) return;
      if (e && this._lobbyDrag.pointerId !== undefined && e.pointerId !== this._lobbyDrag.pointerId) return;
      try {
        if (e?.pointerId !== undefined && this.canvas.hasPointerCapture?.(e.pointerId)) {
          this.canvas.releasePointerCapture(e.pointerId);
        }
      } catch {}
      this._lobbyDrag = null;
    };
    window.addEventListener('pointerup', endLobbyDrag);
    window.addEventListener('pointercancel', endLobbyDrag);

    this.canvas.addEventListener('click', () => {
      this.audio.unlock();
      if (this.mode === 'MATCH' && !this.externalPaused && !this.buyMenuOpen && !this.scoreboardOpen) {
        if (!this.hud.touchInput.usedTouch && document.pointerLockElement !== this.canvas) {
          this.canvas.requestPointerLock?.();
        }
      }
    });

    document.addEventListener('mousemove', (e) => {
      if (this.mode !== 'MATCH' || document.pointerLockElement !== this.canvas) return;
      if (this.externalPaused || this.buyMenuOpen || this.replayState?.active) return;
      const w = WEAPONS[this.player.slots[this.player.activeSlot]];
      const s = this.save.settings;
      const general = s.generalSensitivity ?? 1.0;
      const hipfire = s.hipfireSensitivity ?? 1.0;
      const s2x = s.scope2xSensitivity ?? 1.0;
      const s6x = s.scope6xSensitivity ?? 1.0;
      const aimScale = this.player.scoped
        ? (w?.scopeMode === '6x' ? 0.25 * s6x : w?.scopeMode === '2x' ? 0.55 * s2x : 0.78 * hipfire)
        : hipfire;
      const sens = 0.0022 * s.mouseSensitivity * general * aimScale;
      this.player.yaw -= e.movementX * sens;
      const ySign = s.invertY ? 1 : -1;
      this.player.pitch = Math.max(-1.45, Math.min(1.45, this.player.pitch + e.movementY * sens * ySign));
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (this.mode !== 'MATCH' || this.externalPaused || this.buyMenuOpen) return;
      if (e.button === 0) {
        if (!this.player?.alive && this.player?.deathTimer <= 0) {
          this.cycleSpectate(1);
          return;
        }
        if (!this._triggerLatched) {
          this.mouseDown = true;
          this._triggerLatched = true;
          this.triggerFire(true);
        }
      } else if (e.button === 2) {
        this.handleAltFire();
      }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        this.mouseDown = false;
        this._triggerLatched = false;
      }
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('wheel', (e) => {
      if (this.mode !== 'MATCH' || this.externalPaused || this.buyMenuOpen) return;
      this.cycleSlot(e.deltaY > 0 ? 1 : -1);
    }, { passive: true });

    window.addEventListener('keydown', (e) => {
      this.audio.unlock();
      const code = e.code;
      this.keys[code] = true;
      if (this.mode !== 'MATCH') return;

      if (code === 'Escape') {
        if (this.buyMenuOpen) this.toggleBuyMenu(false);
        else if (this.scoreboardOpen) this.toggleScoreboard(false);
        else this.openMatchPauseSettings();
        return;
      }
      if (this.externalPaused) return;
      if (code === 'KeyB') { this.toggleBuyMenu(); return; }
      if (code === 'Tab') { e.preventDefault(); this.toggleScoreboard(true); return; }
      if (this.buyMenuOpen) return;

      if (code === 'Digit1') this.selectSlot(1);
      else if (code === 'Digit2') this.selectSlot(2);
      else if (code === 'Digit3') this.selectSlot(3);
      else if (code === 'Digit4') this.selectSlot(4);
      else if (code === 'KeyR') this.startReload();
      else if (code === 'KeyG') this.dropCurrentWeapon();
      else if (code === 'Space') { e.preventDefault(); this.tryJump(); }
      else if (code === 'KeyQ' && !e.repeat) {
        if (!this.player?.alive && this.player?.deathTimer <= 0) this.cycleSpectate(-1);
        else this.toggleLean(-1);
      }
      else if (code === 'KeyC' && !e.repeat) {
        if (!this.player?.alive && this.player?.deathTimer <= 0) this.cycleSpectate(1);
        else this.toggleLean(1);
      }
      else if (code === 'KeyV' && !e.repeat) this.cycleSlot(1);
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      if (this.mode === 'MATCH' && e.code === 'Tab') this.toggleScoreboard(false);
    });
  }

  // =========================================================================
  // MAIN FRAME LOOP
  // =========================================================================
  _loop(now) {
    requestAnimationFrame((t) => this._loop(t));
    const targetFps = Number(this.save?.settings?.targetFps) || 60;
    const minFrameMs = targetFps >= 120 ? 0 : (1000 / targetFps) - 1.5;
    const rawMs = now - this.lastTime;
    if (minFrameMs > 0 && rawMs < minFrameMs) return;

    const dt = Math.min(0.05, Math.max(0.001, rawMs / 1000));
    this.lastTime = now;
    this.elapsedTime += dt;
    updateAnimatedSkinMaterials(this.elapsedTime);

    if (this.mode === 'LOBBY' || this.loadingPreset) {
      if (this.lobbyOperator) {
        try {
          if (this.loadingPreset) {
            applyShoulderStancePose(
              this.lobbyOperator,
              this.lobbyOperator.getWeaponMesh?.(),
              this.loadingPreset.stance || 'shoulder_guard',
              this.elapsedTime
            );
          } else {
            if (typeof this.lobbyOperator.update === 'function') {
              this.lobbyOperator.update(dt, { isLobby: true, isGrounded: true, speed: 0 });
            } else {
              this.lobbyOperator.poseLobbyIdle?.(this.elapsedTime);
            }
          }
          this.lobbyOperator.weaponAttachment?.update?.(dt);
        } catch (err) {
          console.warn('Lobby operator pose warning:', err);
        }
      }
      this._lobbyDetailedWeaponRig?.updateAnimation?.(dt);
      if (this.lobbyWeaponFx) {
        this.lobbyWeaponFx.update?.(dt);
        this._lobbySpecialFxTimer -= dt;
        if (this._lobbySpecialFxTimer <= 0) {
          this._lobbySpecialFxTimer = 3.1;
          this.lobbyWeaponFx.trigger?.();
        }
      }
      if (this.weaponShowcase && !this.loadingPreset) {
        this.weaponShowcase.update(dt);
        if (this.lobbyStageActor) {
          this.lobbyStageActor.rotation.x = this.lobbyRotX;
        }
      } else if (this.lobbyStageActor) {
        if (this.pureInspectActive && this.pureInspectConfig?.mode === 'glove' && !this._pureAutoDrag) {
          this.lobbyRotY += dt * 0.55;
        }
        this.lobbyStageActor.rotation.y = this.lobbyRotY;
        this.lobbyStageActor.rotation.x = this.lobbyRotX;
      }
      if (this.lobbyMotes && !this.pureInspectActive) {
        this.lobbyMotes.rotation.y += dt * 0.015;
      }
      if (this.lobbyStormActive && !this.loadingPreset && !this.pureInspectActive) {
        this._lobbyLightningTimer -= dt;
        if (this._lobbyLightningTimer <= 0) {
          this._lobbyLightningTimer = 5.5 + Math.random() * 6.5;
          this._lobbyFlashDecay = 1.0;
          this.audio.playDistantThunder?.();
        }
        if (this._lobbyFlashDecay > 0) {
          this._lobbyFlashDecay = Math.max(0, this._lobbyFlashDecay - dt * 5.2);
          this.lobbyLightning.intensity = this._lobbyFlashDecay * 4.5;
          this._lobbyBgColor.setHex(this._lobbyFlashDecay > 0.45 ? 0x334155 : 0x0b1220);
          this.lobbyScene.background = this._lobbyBgColor;
        } else {
          this.lobbyLightning.intensity = 0;
        }
      }
      this.renderer.clear();
      this.renderer.render(this.lobbyScene, this.lobbyCamera);
      return;
    }

    this.fpsAccum += dt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.45) {
      this.fpsCurrent = this.fpsFrames / this.fpsAccum;
      this.fpsAccum = 0;
      this.fpsFrames = 0;
      this.hud.setFps(this.fpsCurrent, !!this.save.settings.showFps);
    }

    if (this.replayState?.active) {
      this._updateHighlightReplay(dt);
      this.renderer.clear();
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (!this.externalPaused) {
      this._updateMatch(dt);
      this.ballistics.update(dt);
      this.weaponRig?.weaponAttachment?.update?.(dt);
    }

    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    this.renderer.clearDepth();
    if (this.player?.alive) {
      this.renderer.render(this.viewmodelScene, this.viewmodelCamera);
    }
  }

  _updateMatch(dt) {
    const readyVer = Math.max(
      this.map?.group?.userData?.firstMapGlbReadyVersion || 0,
      this.map?.group?.userData?.glbReadyVersion || 0
    );
    if (readyVer > (this._syncedGlbVersion || 0)) {
      this._syncedGlbVersion = readyVer;
      this._syncActorsToLoadedGlb();
    }
    const mode = this.save.matchPrefs.gameMode;
    this.map?.updateAmbient?.(dt);

    if (this.roundBarriers.length > 0) {
      for (const b of this.roundBarriers) {
        const res = b.update(dt);
        if (res.justExpired || !b.isActive()) {
          if (this.map?.colliders) {
            const list = Array.isArray(b.colliders) ? b.colliders : (b.collider ? [b.collider] : []);
            for (const col of list) {
              const idx = this.map.colliders.indexOf(col);
              if (idx !== -1) this.map.colliders.splice(idx, 1);
            }
          }
          this.scene.remove(b.group);
        }
      }
    }

    if (this.roundPhase === 'BUY') {
      this.roundTimer -= dt;
      if (this.roundTimer <= 0) {
        this._clearRoundBarriers();
        this.roundPhase = this._postBuyPhase || 'LIVE';
        this.roundTimer = this._postBuyDuration || ROUND_DURATION;
        this._buyUnlockedByElimination = false;
        if (this.buyMenuOpen) this.toggleBuyMenu(false);
        this.hud.setBuyButtonVisible(false);
      }
    } else if (this.roundPhase === 'LIVE') {
      this.roundTimer -= dt;
      if (this.roundTimer <= 0) this._finishRound('CT', 'Tempo esgotado! Os Defensores seguraram o bomb.');
    } else if (this.roundPhase === 'ROUND_END') {
      this.phaseDelay -= dt;
      if (this.phaseDelay <= 0) this._startNewRound(false);
    } else if (this.roundPhase === 'DM' || this.roundPhase === 'ARMSRACE' || this.roundPhase === 'SNIPER' || this.roundPhase === 'PISTOLS') {
      this.roundTimer -= dt;
      if (this.roundTimer <= 0) {
        const won = (this.scoreT >= this.scoreCT ? 'T' : 'CT') === this.player.team;
        this._finishArenaMode(won, 'TEMPO ESGOTADO!', `Placar Final: TR ${this.scoreT} x ${this.scoreCT} CT`);
      }
    }

    // 4-Second "GAME OVER" Death Screen
    if (!this.player.alive && this.roundPhase !== 'MATCH_END' && this.player.deathTimer > 0) {
      this.player.deathTimer -= dt;
      const isRespawnMode = mode === 'tdm' || mode === 'armsrace' || mode === 'sniper' || mode === 'pistols' || mode === 'training';
      this.hud.showDeathScreen(this.player.lastKiller?.name || 'Bot', this.player.lastKiller?.weapon || 'Rifle', this.player.deathTimer, isRespawnMode);
      if (this.player.deathTimer <= 0) {
        if (isRespawnMode) this._respawnPlayer();
        else this.hud.hideDeathScreen();
      }
    }

    if (this.stormActive && this._matchStormFlashLight) {
      this._matchLightningTimer -= dt;
      if (this._matchLightningTimer <= 0) {
        this._matchLightningTimer = 6.5 + Math.random() * 8.5;
        this._matchFlashDecay = 1.0;
        this.audio.playDistantThunder?.();
      }
      if (this._matchFlashDecay > 0) {
        this._matchFlashDecay = Math.max(0, this._matchFlashDecay - dt * 5.0);
        this._matchStormFlashLight.intensity = this._matchFlashDecay * 4.2;
        this.scene.background?.setHex(this._matchFlashDecay > 0.45 ? 0x334155 : 0x0b1222);
      } else {
        this._matchStormFlashLight.intensity = 0;
      }
    }

    this.hud.updateTouchAutoSprint(dt);
    const tIn = this.hud.touchInput;
    if (tIn.lookDX !== 0 || tIn.lookDY !== 0) {
      const w = WEAPONS[this.player.slots[this.player.activeSlot]];
      const s = this.save.settings;
      const general = s.generalSensitivity ?? 1.0;
      const hipfire = s.hipfireSensitivity ?? 1.0;
      const s2x = s.scope2xSensitivity ?? 1.0;
      const s6x = s.scope6xSensitivity ?? 1.0;
      const aimScale = this.player.scoped
        ? (w?.scopeMode === '6x' ? 0.25 * s6x : w?.scopeMode === '2x' ? 0.55 * s2x : 0.78 * hipfire)
        : hipfire;
      const tSens = 0.005 * s.touchSensitivity * general * aimScale;
      this.player.yaw -= tIn.lookDX * tSens;
      const ySign = s.invertY ? 1 : -1;
      this.player.pitch = Math.max(-1.45, Math.min(1.45, this.player.pitch + tIn.lookDY * tSens * ySign));
      tIn.lookDX = 0;
      tIn.lookDY = 0;
    }

    if (tIn.usedTouch && (tIn.firing || this.player.scoped)) {
      this._applyMobileAimAssist(dt, false);
    }

    this._updatePlayerPhysics(dt);
    if (this.playerGokuRig && this.player) {
      const activeW = WEAPONS[this.player.slots[this.player.activeSlot]];
      const totalReload = this.weaponRig?.detailedRig?.spec?.reloadTime || activeW?.reloadTime || 2.0;
      const reloadProgress = (this.player.reloadTimer > 0 && totalReload > 0)
        ? Math.max(0, Math.min(1, 1.0 - this.player.reloadTimer / totalReload))
        : 0;
      this.playerGokuRig.root.position.copy(this.player.pos);
      this.playerGokuRig.root.rotation.y = this.player.yaw;
      this.playerGokuRig.setFirstPersonMode?.(!!this.player.alive);
      const updatePlayerRig = this.playerGokuRig.update || this.playerGokuRig.updateAnimation;
      updatePlayerRig?.call(this.playerGokuRig, dt, {
        speed: this.player.lastMoveSpeed || 0,
        isGrounded: !!this.player.grounded,
        vy: this.player.velY || 0,
        isCrouching: !!this.player.crouching,
        isSliding: (this.player.slideTimer || 0) > 0,
        isSprinting: !!(this.player.sprinting && !this.player.crouching && !this.player.scoped),
        isAiming: !!this.player.scoped,
        isReloading: (this.player.reloadTimer || 0) > 0,
        reloadProgress,
        isDead: !this.player.alive,
        aimPitch: this.player.pitch || 0,
        lean: this.player.leanLerp || 0,
      });
      this.playerGokuRig.weaponAttachment?.update?.(dt);
    }
    this._updateWeaponAnimations(dt);
    this.weaponRig?.weaponAttachment?.update?.(dt);
    this.weaponRig?.update?.(dt);

    if ((this.mouseDown || tIn.firing) && this.player.activeSlot === 1) {
      this.triggerFire(false);
    }

    this.botManager.update(dt, {
      roundPhase: this.roundPhase,
      gameMode: mode,
      playerState: this.player,
      onBotFire: (bot, eye, dir, weap, jitter) => {
        const distToPlayer = eye.distanceTo(this.player.pos);
        if (weap.slot === 3) {
          if (distToPlayer < 24) this.audio.playKnife(false);
        } else if (distToPlayer < 78) {
          this.audio.playShot(weap.id, Math.max(0.08, 1.0 - distToPlayer / 78), false);
        }
        this.combat.fireWeapon({
          origin: eye,
          forward: dir,
          spread: jitter,
          weapon: weap,
          shooter: bot,
          bots: this.botManager.bots,
          playerState: this.player,
          onHitBot: (targetBot, dmg, isHead, shooter, w, origin) => this._handleBotHit(targetBot, dmg, isHead, shooter, w, origin),
          onHitPlayer: (dmg, isHead, shooter, w) => this._handlePlayerHit(dmg, isHead, shooter, w),
        });
      },
      onBotPlantC4: (bot, site, pos) => {
        if (!this.combat.c4 && this.roundPhase === 'LIVE') {
          this.combat.plantC4(site, pos);
          this.roundPhase = 'PLANTED';
          this.audio.playPlantStart();
          this.hud.addKillfeed(bot.name, `SITE ${site.id}`, 'C4 PLANTADA', false);
        }
      },
      onBotDefuseC4: (bot) => {
        if (this.combat.c4 && this.roundPhase === 'PLANTED') {
          this.scene.remove(this.combat.c4.group);
          disposeObject3D(this.combat.c4.group);
          this.combat.c4 = null;
          this.hud.addKillfeed(bot.name, 'C4', 'DESARMADA', false);
          this._finishRound('CT', 'Bomba C4 desarmada pelos Defensores!');
        }
      },
    });

    this.combat.update(dt, {
      playerState: this.player,
      bots: this.botManager.bots,
      onHeDamageBot: (b, dmg, owner) => this._handleBotHit(b, dmg, false, owner, { name: 'HE', killReward: 300 }),
      onHeDamagePlayer: (dmg, _blastPos, shake) => {
        this.player.shakeIntensity = Math.max(this.player.shakeIntensity, shake * 0.12);
        this._handlePlayerHit(dmg, false, { name: 'Granada HE' }, { name: 'HE' });
      },
      onPlayerFlash: (intensity) => { this.player.flashAlpha = Math.max(this.player.flashAlpha, intensity); },
      onBombExplode: (blastPos) => {
        if (this.player.pos.distanceTo(blastPos) < 28 && this.player.alive) {
          this._handlePlayerHit(200, false, { name: 'C4' }, { name: 'C4' });
        }
        this._finishRound('T', 'C4 detonada com sucesso!');
      },
    });

    const { contextPrompt, bombProgress, bombProgressLabel } = this._updateInteractions(dt);

    const activeWId = this.player.slots[this.player.activeSlot] || 'karambit';
    const activeWeapon = WEAPONS[activeWId] || WEAPONS.karambit;
    const scopeMode = activeWeapon.scopeMode || 'none';
    const baseFov = this.save.settings.fov || 75;
    let targetFov = baseFov;
    if (this.player.scoped) {
      if (scopeMode === '6x') targetFov = activeWeapon.scopeFov || 14;
      else if (scopeMode === '2x') targetFov = Math.round(baseFov * 0.5);
    } else if (this.player.slideTimer > 0) {
      targetFov = baseFov + 7;
    } else if (this.player.sprinting && this.player.lastMoveSpeed > 5.0) {
      targetFov = baseFov + 5;
    }
    this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-16 * dt));
    this.camera.updateProjectionMatrix();

    const spreadPx = 6 + (this.player.lastMoveSpeed * 2.2) + (this.player.recoilAccum * 130) +
      (this.player.crouching ? -2 : 0) + (!this.player.grounded ? 14 : 0) + ((activeWeapon.spreadBase || 0) * 240);

    const cosmeticTeam = this._getCosmeticTeam();
    const equippedSk = getEquippedSkinForWeapon(this.save, activeWId, cosmeticTeam);
    const skinMeta = getSkinMeta(equippedSk.skinId);

    this._updateTacticalVisibility(dt);
    this._recordHighlightSnapshot(dt);

    const modalBlocking = this.buyMenuOpen || this.scoreboardOpen || this.externalPaused;
    this.hud.updateTouchVisibility(this.save.settings.touchMode, modalBlocking);
    this.hud.updateDroppedWeaponLabels(this.combat.getDroppedWeaponLabels(this.camera, window.innerWidth, window.innerHeight, this.player.pos));
    this.hud.updateHud({
      playerState: this.player,
      bots: this.botManager.bots,
      map: this.map,
      c4: this.combat.c4,
      scoreT: this.scoreT,
      scoreCT: this.scoreCT,
      roundPhase: this.roundPhase,
      roundTimer: this.roundTimer,
      spreadPx,
      isScoped: this.player.scoped,
      scopeMode,
      flashAlpha: this.player.flashAlpha,
      damageAlpha: this.player.damageAlpha,
      contextPrompt,
      bombProgress,
      bombProgressLabel,
      skinName: equippedSk.skinId > 0 ? skinMeta.name : '',
    });
  }

  _updatePlayerPhysics(dt) {
    this.player.flashAlpha = Math.max(0, this.player.flashAlpha - dt * 0.42);
    this.player.damageAlpha = Math.max(0, this.player.damageAlpha - dt * 2.1);
    this.player.shakeIntensity = Math.max(0, this.player.shakeIntensity - dt * 0.38);
    this.player.recoilAccum = Math.max(0, this.player.recoilAccum - dt * 0.44);
    this.player.fireCooldown = Math.max(0, this.player.fireCooldown - dt);
    this.player.slideCooldown = Math.max(0, (this.player.slideCooldown || 0) - dt);

    if (this.weaponRig?.detailedRig && this.ballistics.isReloading) {
      this.player.reloadTimer = Math.max(0, this.ballistics.reloadTimer);
      const wId = this.player.slots[this.player.activeSlot];
      const w = WEAPONS[wId];
      const totalReload = this.weaponRig.detailedRig.spec?.reloadTime || w?.reloadTime || 2.0;
      if (!this._magEjectedInReload && w && this.player.reloadTimer < totalReload * 0.72) {
        this._magEjectedInReload = true;
        const rightDir = new THREE.Vector3(Math.cos(this.player.yaw), 0, -Math.sin(this.player.yaw));
        const magWorld = this.camera.position.clone()
          .addScaledVector(this.player.lookDir, 0.38)
          .addScaledVector(rightDir, 0.14)
          .add(new THREE.Vector3(0, -0.22, 0));
        this.combat.spawnDroppedMag(magWorld, this.player.lookDir, wId, rightDir);
      }
    } else if (this.player.reloadTimer > 0) {
      const wId = this.player.slots[this.player.activeSlot];
      const w = WEAPONS[wId];
      if (!this._magEjectedInReload && w && this.player.reloadTimer < w.reloadTime * 0.72) {
        this._magEjectedInReload = true;
        if (wId !== 'sm1014') {
          const rightDir = new THREE.Vector3(Math.cos(this.player.yaw), 0, -Math.sin(this.player.yaw));
          const magWorld = this.camera.position.clone()
            .addScaledVector(this.player.lookDir, 0.38)
            .addScaledVector(rightDir, 0.14)
            .add(new THREE.Vector3(0, wId === 'p90' ? -0.04 : -0.22, 0));
          this.combat.spawnDroppedMag(magWorld, this.player.lookDir, wId, rightDir);
        }
      }
      this.player.reloadTimer -= dt;
      if (this.player.reloadTimer <= 0) {
        const ammo = this.player.ammo[wId];
        if (w && ammo) {
          const needed = w.clipSize - ammo.clip;
          const load = Math.min(needed, ammo.reserve);
          ammo.clip += load;
          ammo.reserve -= load;
        }
      }
    }

    if (!this.player.alive) {
      const mode = this.save.matchPrefs.gameMode;
      if ((mode === 'defuse' || mode === 'wingman') && this.player.deathTimer <= 0 && this.roundPhase !== 'MATCH_END') {
        const allies = this.botManager.bots.filter((b) => b.alive && b.team === this.player.team);
        const specBot = allies.find((b) => b.id === this.spectateBotId) || allies[0] || null;
        if (specBot) {
          this.spectateBotId = specBot.id;
          for (const b of this.botManager.bots) {
            const hide = b === specBot;
            try {
              if (b.setFirstPersonHidden) b.setFirstPersonHidden(hide);
              else if (b.headMesh?.parent) b.headMesh.parent.visible = !hide;
              else if (b.headMesh) b.headMesh.visible = !hide;
            } catch {}
            if (hide && b.teamArrow) b.teamArrow.visible = false;
          }
          const bYaw = specBot.group.rotation.y;
          const bFwdX = -Math.sin(bYaw);
          const bFwdZ = -Math.cos(bYaw);
          let bPitch = -0.04;
          if (specBot.threatPos && (performance.now() * 0.001 - (specBot.lastThreatTime || 0)) < 1.5) {
            const hDist = Math.max(0.5, Math.hypot(specBot.threatPos.x - specBot.pos.x, specBot.threatPos.z - specBot.pos.z));
            bPitch = Math.max(-0.65, Math.min(0.65, Math.atan2(specBot.threatPos.y - (specBot.pos.y + 1.56), hDist)));
          }
          this.camera.position.set(
            specBot.pos.x + bFwdX * 0.20,
            specBot.pos.y + 1.56,
            specBot.pos.z + bFwdZ * 0.20
          );
          this.camera.rotation.order = 'YXZ';
          this.camera.rotation.y = bYaw;
          this.camera.rotation.x = bPitch;
          this.camera.rotation.z = 0;
          this.camera.getWorldDirection(this.player.lookDir);
          const wMeta = WEAPONS[specBot.weaponId];
          this.hud.setSpectating(true, specBot.name, allies.length, `HP ${Math.max(1, Math.round(specBot.hp))} • ${wMeta?.name || ''}`);
          return;
        }
      }
      this._restoreAllBotHeads();
      this.hud.setSpectating(false);
      this.camera.position.set(this.player.pos.x, this.player.pos.y + 0.55, this.player.pos.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.player.yaw;
      this.camera.rotation.x = -0.35;
      return;
    }

    if (this.player.vault) {
      const v = this.player.vault;
      v.elapsed += dt;
      const rawT = Math.min(1, v.elapsed / v.duration);
      const t = 1 - Math.pow(1 - rawT, 2.2);
      this.player.pos.x = THREE.MathUtils.lerp(v.startX, v.endX, t);
      this.player.pos.z = THREE.MathUtils.lerp(v.startZ, v.endZ, t);
      const baseY = THREE.MathUtils.lerp(v.startY, v.endY, t);
      const arcHeight = Math.max(0.45, v.peakY - Math.min(v.startY, v.endY));
      this.player.pos.y = baseY + Math.sin(rawT * Math.PI) * arcHeight;
      resolveHorizontalCollision(this.player.pos, 0.40, this.map.colliders, this.player.pos.y, 1.48, 'window_sill', this.map, 0.60);

      const vaultCamDip = Math.sin(rawT * Math.PI) * 0.10;
      const vaultRoll = Math.sin(rawT * Math.PI) * -0.075;
      this.player.eyeY = this.player.pos.y + 1.54 - vaultCamDip;
      this.camera.position.set(this.player.pos.x, this.player.eyeY, this.player.pos.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.player.yaw;
      this.camera.rotation.x = this.player.pitch - Math.sin(rawT * Math.PI) * 0.14;
      this.camera.rotation.z = vaultRoll;
      this.camera.getWorldDirection(this.player.lookDir);
      this.player.lastMoveSpeed = 6.2;

      if (rawT >= 1) {
        const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
        this.player.pos.y = getY(this.player.pos.x, this.player.pos.z, this.player.pos.y);
        this.player.vault = null;
        this.player.grounded = true;
        this.player.velY = 0;
        this.audio.playFootstep?.(false);
      }
      return;
    }

    const forwardInput = (this.keys.KeyW ? 1 : 0) - (this.keys.KeyS ? 1 : 0) + this.hud.touchInput.moveY;
    const strafeInput = (this.keys.KeyD ? 1 : 0) - (this.keys.KeyA ? 1 : 0) + this.hud.touchInput.moveX;
    const crouchHeld = !!(this.keys.ControlLeft || this.keys.ControlRight || this.hud.touchInput.crouch);
    const walking = !!(this.hud.touchInput.walkOnly || this.keys.AltLeft);
    const sprintKey = !!(this.keys.ShiftLeft || this.keys.ShiftRight);
    const instantForwardSprint = forwardInput >= 0.45 && !walking && !this.player.scoped && this.roundPhase !== 'BUY';

    const fwdX = -Math.sin(this.player.yaw);
    const fwdZ = -Math.cos(this.player.yaw);
    const rightX = Math.cos(this.player.yaw);
    const rightZ = -Math.sin(this.player.yaw);
    const mx = fwdX * forwardInput + rightX * strafeInput;
    const mz = fwdZ * forwardInput + rightZ * strafeInput;
    const mag = Math.hypot(mx, mz);

    // Bloodstrike-style Tactical Slide: pressing Crouch while sprinting forward triggers a burst forward slide
    const justCrouched = crouchHeld && !this.player.prevCrouchHeld;
    this.player.prevCrouchHeld = crouchHeld;

    const wasSprinting = !!(
      (this.player.sprinting || this.hud.touchInput.sprint || sprintKey || instantForwardSprint) &&
      !this.player.scoped &&
      this.roundPhase !== 'BUY'
    );

    if (
      justCrouched &&
      this.player.grounded &&
      wasSprinting &&
      forwardInput > 0.25 &&
      mag > 0.05 &&
      (this.player.slideCooldown || 0) <= 0
    ) {
      this.player.slideTimer = 0.60;
      this.player.slideCooldown = 0.90;
      this.player.slideDirX = mx / mag;
      this.player.slideDirZ = mz / mag;
      this.audio.playSlide?.();
    }

    const isSliding = (this.player.slideTimer || 0) > 0;
    if (isSliding) {
      this.player.slideTimer = Math.max(0, this.player.slideTimer - dt);
      if (this.player.slideTimer <= 0 && this.hud.touchInput.usedTouch && this.hud.touchInput.moveY >= 0.45 && !this.hud.touchInput.walkOnly) {
        // After a touch slide ends while still pushing the analog forward, smoothly resume sprint
        this.hud.touchInput.crouch = false;
      }
    }

    this.player.crouching = crouchHeld || isSliding;
    const wantsSprint = !isSliding && !this.player.crouching && !this.player.scoped && this.roundPhase !== 'BUY' &&
      !!(this.hud.touchInput.sprint || sprintKey || instantForwardSprint);
    const movingForwardOrSide = forwardInput > -0.15 && (Math.abs(forwardInput) > 0.05 || Math.abs(strafeInput) > 0.05);
    const isSprinting = wantsSprint && movingForwardOrSide;
    this.player.sprinting = isSprinting;
    this._syncHudStance(this.player.leanTarget, this.player.sprinting, this.player.crouching);

    const wId = this.player.slots[this.player.activeSlot] || 'karambit';
    const w = WEAPONS[wId] || WEAPONS.karambit;
    let speed = w.moveSpeed || 6.0;
    if (this.player.crouching) speed *= 0.52;
    else if (isSprinting) speed *= 1.38;
    else if (walking) speed *= 0.58;
    if (this.player.scoped) speed *= 0.62;

    let targetVX = 0;
    let targetVZ = 0;
    if (isSliding) {
      const progress = 1.0 - (this.player.slideTimer / 0.60);
      const slideSpeed = 11.4 - 6.6 * (progress * progress);
      targetVX = this.player.slideDirX * slideSpeed;
      targetVZ = this.player.slideDirZ * slideSpeed;
    } else if (mag > 0.001) {
      const norm = Math.max(1, mag);
      targetVX = (mx / norm) * speed;
      targetVZ = (mz / norm) * speed;
    }

    const accelRate = isSliding
      ? 24.5
      : (mag > 0.001 ? (this.player.grounded ? 21.5 : 7.8) : (this.player.grounded ? 22.5 : 3.2));
    const blend = 1 - Math.exp(-accelRate * dt);
    this.player.velX = (this.player.velX || 0) + (targetVX - (this.player.velX || 0)) * blend;
    this.player.velZ = (this.player.velZ || 0) + (targetVZ - (this.player.velZ || 0)) * blend;

    const isGlb = !!this.map?.isGlbMap;
    const isProtectedGlbMap = isGlb && (this.map?.mapKey === 'nuke_yard' || this.map?.mapKey === 'inferno_town' || this.map?.mapKey === 'zone9_lab');
    const playerRadius = isGlb ? 0.30 : 0.42;
    const MAX_STEP_UP = isGlb ? 0.65 : 0.62;
    const colHeight = isSliding ? 1.0 : (this.player.crouching ? 1.15 : 1.68);
    const getY = this.map.getGroundHeightAt || this.map.getGroundHeight;
    const prevFeetY = this.player.pos.y;

    const moveDX = this.player.velX * dt;
    const moveDZ = this.player.velZ * dt;
    this.player.lastMoveSpeed = Math.hypot(this.player.velX, this.player.velZ);

    if (isGlb) {
      const moveDist = Math.hypot(moveDX, moveDZ);
      const subSteps = Math.min(8, Math.max(1, Math.ceil(moveDist / 0.14)));
      const stepDX = moveDX / subSteps;
      const stepDZ = moveDZ / subSteps;
      const subPrevPos = { x: 0, y: 0, z: 0 };
      const effectiveStepUp = (isProtectedGlbMap && !this.player.grounded) ? 0.22 : MAX_STEP_UP;
      for (let s = 0; s < subSteps; s++) {
        const subPrevX = this.player.pos.x;
        const subPrevZ = this.player.pos.z;
        const curFeetY = this.player.pos.y;
        subPrevPos.x = subPrevX;
        subPrevPos.y = curFeetY;
        subPrevPos.z = subPrevZ;
        this.player.pos.x += stepDX;
        this.player.pos.z += stepDZ;
        const probeY = getY(this.player.pos.x, this.player.pos.z, curFeetY);
        const stepElevationY = (probeY > curFeetY && (probeY - curFeetY) <= effectiveStepUp)
          ? probeY
          : curFeetY;
        resolveHorizontalCollision(
          this.player.pos,
          playerRadius,
          this.map.colliders,
          stepElevationY,
          colHeight,
          null,
          this.map,
          0.60,
          subPrevPos
        );
        const postProbeY = getY(this.player.pos.x, this.player.pos.z, curFeetY);
        if (postProbeY - curFeetY > MAX_STEP_UP) {
          this.player.pos.x = subPrevX;
          this.player.pos.z = subPrevZ;
        } else if (postProbeY > curFeetY && (postProbeY - curFeetY) <= effectiveStepUp && (this.player.velY || 0) <= 0.1) {
          if (isProtectedGlbMap && this.map.getCeilingHeightAt && (this.map.getCeilingHeightAt(this.player.pos.x, this.player.pos.z, postProbeY) - postProbeY < colHeight)) {
            this.player.pos.x = subPrevX;
            this.player.pos.z = subPrevZ;
          } else {
            this.player.pos.y = postProbeY;
          }
        }
      }
    } else {
      this.player.pos.x += moveDX;
      this.player.pos.z += moveDZ;
      const probeY = getY(this.player.pos.x, this.player.pos.z, this.player.pos.y);
      const stepElevationY = (probeY > this.player.pos.y && (probeY - this.player.pos.y) <= MAX_STEP_UP) ? probeY : this.player.pos.y;
      resolveHorizontalCollision(this.player.pos, playerRadius, this.map.colliders, stepElevationY, colHeight, null, this.map);
    }

    // Solid cylinder collision between player and alive bots
    const sepEntities = [{ pos: this.player.pos, radius: playerRadius, weight: 1.2, height: colHeight }];
    for (let i = 0; i < this.botManager.bots.length; i++) {
      const b = this.botManager.bots[i];
      if (b.alive) sepEntities.push({ pos: b.pos, radius: playerRadius, weight: 1.0, height: 1.65 });
    }
    if (sepEntities.length > 1) {
      resolveDynamicSeparation(sepEntities, this.map.colliders, this.map.halfExtent, this.map);
    }
    if (this.map.mapBounds) {
      const mb = this.map.mapBounds;
      this.player.pos.x = Math.max(mb.minX + 0.36, Math.min(mb.maxX - 0.36, this.player.pos.x));
      this.player.pos.z = Math.max(mb.minZ + 0.36, Math.min(mb.maxZ - 0.36, this.player.pos.z));
    } else if (sepEntities.length <= 1) {
      const limit = Math.max(18, (this.map.halfExtent || 56) - 1.2);
      this.player.pos.x = Math.max(-limit, Math.min(limit, this.player.pos.x));
      this.player.pos.z = Math.max(-limit, Math.min(limit, this.player.pos.z));
    }

    const preGravY = this.player.pos.y;
    const grav = this.save.matchPrefs.lowGravity ? 9.8 : 20.0;
    this.player.velY -= grav * dt;
    this.player.pos.y += this.player.velY * dt;

    if (isGlb && this.player.velY > 0 && this.map.getCeilingHeightAt) {
      const ceilY = this.map.getCeilingHeightAt(this.player.pos.x, this.player.pos.z, preGravY);
      if (ceilY < Infinity && this.player.pos.y + colHeight + 0.08 > ceilY) {
        this.player.pos.y = Math.max(preGravY, ceilY - colHeight - 0.08);
        this.player.velY = 0;
      }
    }

    const gy = getY(this.player.pos.x, this.player.pos.z, preGravY);
    const vertStepCap = isProtectedGlbMap ? (this.player.grounded ? MAX_STEP_UP : 0.22) : MAX_STEP_UP;
    if (isGlb && gy > preGravY + vertStepCap) {
      this.player.grounded = false;
    } else if (this.player.pos.y <= gy) {
      this.player.pos.y = gy;
      this.player.velY = 0;
      this.player.grounded = true;
    } else {
      this.player.grounded = false;
    }

    const mb = this.map.mapBounds;
    const oobFloorY = (isProtectedGlbMap && mb && Number.isFinite(mb.oobMinY)) ? mb.oobMinY : (mb ? mb.minY - 3.0 : -Infinity);
    const isOutOfProtectedBounds = isProtectedGlbMap && mb && (
      !Number.isFinite(this.player.pos.x) || !Number.isFinite(this.player.pos.y) || !Number.isFinite(this.player.pos.z) ||
      this.player.pos.x < mb.minX - 0.5 || this.player.pos.x > mb.maxX + 0.5 ||
      this.player.pos.z < mb.minZ - 0.5 || this.player.pos.z > mb.maxZ + 0.5 ||
      this.player.pos.y < oobFloorY
    );
    if ((isGlb && mb && this.player.pos.y < oobFloorY) || isOutOfProtectedBounds) {
      const fallbackSpawn = this.map.spawns?.[this.player.team]?.[0] || { x: 0, z: 0 };
      const safeRefY = (isProtectedGlbMap && Number.isFinite(fallbackSpawn.y)) ? fallbackSpawn.y + 0.25 : 4.0;
      const safeY = getY(fallbackSpawn.x, fallbackSpawn.z, safeRefY);
      this.player.pos.set(fallbackSpawn.x, safeY, fallbackSpawn.z);
      this.player.velX = 0;
      this.player.velY = 0;
      this.player.velZ = 0;
      this.player.grounded = true;
    }

    if (!isSliding && this.player.grounded && this.player.lastMoveSpeed > 1.2) {
      this.player.footstepTimer -= dt * (this.player.lastMoveSpeed / 5.5);
      if (this.player.footstepTimer <= 0) {
        this.player.footstepTimer = isSprinting ? 0.27 : 0.36;
        this.audio.playFootstep(walking || this.player.crouching);
      }
      this.weaponAnim.bobPhase += dt * (this.player.lastMoveSpeed * (isSprinting ? 1.85 : 1.65));
    }

    this.player.leanLerp += (this.player.leanTarget - this.player.leanLerp) * (1 - Math.exp(-15 * dt));
    const leanOffset = 0.34 * this.player.leanLerp;
    this._leanProbe.set(
      this.player.pos.x + rightX * leanOffset,
      this.player.pos.y,
      this.player.pos.z + rightZ * leanOffset
    );
    if (Math.abs(this.player.leanLerp) > 0.01) {
      resolveHorizontalCollision(this._leanProbe, 0.34, this.map.colliders, Math.max(this.player.pos.y, gy), colHeight, null, this.map, 0.45, this.player.pos);
    }

    const eyeOffset = isSliding ? 0.84 : (this.player.crouching ? 1.06 : 1.62);
    const targetEye = this.player.pos.y + eyeOffset;
    this.player.eyeY += (targetEye - this.player.eyeY) * (1 - Math.exp(-18 * dt));

    const bobY = (!isSliding && this.player.grounded) ? Math.sin(this.weaponAnim.bobPhase) * 0.024 * Math.min(1, this.player.lastMoveSpeed / 5) : 0;
    const shakeX = (Math.random() - 0.5) * this.player.shakeIntensity;
    const shakeY = (Math.random() - 0.5) * this.player.shakeIntensity;
    const leanDip = Math.abs(this.player.leanLerp) * 0.055;
    const slideRoll = isSliding ? -0.085 * Math.sin((this.player.slideTimer / 0.60) * Math.PI) : 0;

    this.camera.position.set(this._leanProbe.x + shakeX, this.player.eyeY - leanDip + bobY + shakeY, this._leanProbe.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.player.yaw;
    this.camera.rotation.x = this.player.pitch;
    this.camera.rotation.z = -this.player.leanLerp * 0.165 - strafeInput * 0.015 + slideRoll;
    this.camera.getWorldDirection(this.player.lookDir);
  }

  _applyMobileAimAssist(dt, isSnapShot = false) {
    if (!this.player?.alive || !this.map) return;
    const eye = this.camera.position;
    let bestTargetYaw = null;
    let bestTargetPitch = null;
    let bestAngle = isSnapShot ? 0.095 : 0.11; // ~5.5-6.3 deg cone around crosshair

    const aimPt = this._aimPtVec;
    const toBot = this._toBotVec;
    for (const b of this.botManager.bots) {
      if (!b.alive || b.team === this.player.team) continue;
      aimPt.set(b.pos.x, b.pos.y + 1.38, b.pos.z);
      toBot.subVectors(aimPt, eye);
      const dist = toBot.length();
      if (dist < 1.2 || dist > 58) continue;

      toBot.divideScalar(dist);
      const ang = Math.acos(Math.max(-1, Math.min(1, this.player.lookDir.dot(toBot))));
      if (ang < bestAngle && hasLineOfSight(eye, aimPt, this.map.meshObstacles, this.combat.smokeVolumes, this.map.colliders, false, this.map)) {
        bestAngle = ang;
        bestTargetYaw = Math.atan2(-toBot.x, -toBot.z);
        bestTargetPitch = Math.asin(Math.max(-0.98, Math.min(0.98, toBot.y)));
      }
    }

    if (bestTargetYaw !== null) {
      let dyaw = bestTargetYaw - this.player.yaw;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      const dpitch = bestTargetPitch - this.player.pitch;
      const strength = isSnapShot ? 0.42 : Math.min(0.45, dt * 7.8);
      this.player.yaw += dyaw * strength;
      this.player.pitch = Math.max(-1.45, Math.min(1.45, this.player.pitch + dpitch * strength));
      this.camera.rotation.y = this.player.yaw;
      this.camera.rotation.x = this.player.pitch;
    }
  }

  _updateWeaponAnimations(dt) {
    if (!this.weaponRig) return;
    this.weaponRig.specialFx?.update(dt);

    const isPlantingOrDefusing = this.player.plantProgress > 0 || this.player.defuseProgress > 0;
    const activeW = WEAPONS[this.player.slots[this.player.activeSlot]] || WEAPONS.karambit;
    const hideForScope = this.player.scoped && activeW.scopeMode === '6x';
    this.weaponRig.group.visible = !hideForScope && !isPlantingOrDefusing;

    this.weaponAnim.draw = Math.max(0, this.weaponAnim.draw - dt);
    this.weaponAnim.recoil = Math.max(0, this.weaponAnim.recoil - dt);
    this.weaponAnim.slash = Math.max(0, this.weaponAnim.slash - dt);
    this.weaponAnim.flash = Math.max(0, this.weaponAnim.flash - dt);
    this.weaponAnim.inspect = Math.max(0, this.weaponAnim.inspect - dt);

    const bobX = Math.cos(this.weaponAnim.bobPhase * 0.5) * 0.008 * Math.min(1, this.player.lastMoveSpeed / 5);
    const bobY = Math.abs(Math.sin(this.weaponAnim.bobPhase)) * 0.009 * Math.min(1, this.player.lastMoveSpeed / 5);
    const drawDur = this._drawDuration || 0.08;
    const drawNorm = Math.min(1, this.weaponAnim.draw / drawDur);
    if (this.weaponAnim.draw <= 0) this._cockDrawPending = false;
    const drawOffset = activeW.slot === 3 ? drawNorm * -0.025 : 0;
    const recoilZ = (this.weaponAnim.recoil / 0.14) * 0.036;

    const slashDur = this._knifeSlashDuration || 0.24;
    const slashNorm = this.weaponAnim.slash > 0 ? Math.max(0, Math.min(1, this.weaponAnim.slash / slashDur)) : 0;
    const slashProg = 1 - slashNorm;
    const knifeThrust = this.weaponAnim.slash > 0 ? Math.sin(slashProg * Math.PI) : 0;
    const slashZ = activeW.slot === 3 ? -knifeThrust * 0.065 : 0;

    // Gatilho sincronizado com o dedo indicador direito ao atirar
    const trigPull = Math.min(1, Math.max(this.ballistics?.triggerPull || 0, this.weaponAnim.recoil / 0.14));
    if (this.weaponRig.triggerMesh && !this.weaponRig.detailedRig) {
      this.weaponRig.triggerMesh.rotation.x = -trigPull * 0.48;
    }

    // 3-Phase Reload: (1) Hand grabs & drops empty mag -> (2) Inserts fresh mag -> (3) Racks charging handle/slide
    let reloadTiltZ = 0;
    let reloadDip = 0;
    let reloadYaw = 0;
    const boltRest = this.weaponRig.boltRestPos || new THREE.Vector3();
    const magRest = this.weaponRig.magRestPos || new THREE.Vector3();
    const gfc = this.weaponRig.gripFingerConfig;
    const cCfg = this.weaponRig.cockConfig;

    // Knife & Butterfly Equip / Inspect Animator (sincroniza giro da faca e mão em tempo real)
    const knifeAnimPlaying = this.knifeEquipAnimator.update(dt);
    if (this.weaponRig.butterflyRig && !knifeAnimPlaying) {
      const { bladeGroup, handleL, handleR } = this.weaponRig.butterflyRig;
      handleL.rotation.x = -0.26;
      handleR.rotation.x = 0.26;
      bladeGroup.rotation.set(0, 0, 0);
    }

    // 1. Atualiza primeiro a mão direita (que carrega o weaponSocket -> weaponRoot) como uma única hierarquia
    if (this.weaponRig.handMode === 'knife') {
      const openR = knifeAnimPlaying ? (this.knifeEquipAnimator.fingerOpenRatio || 0) : 0;
      const swing = this.weaponAnim.slash > 0 ? Math.min(1, knifeThrust * 1.15) : 0;
      if (this.weaponRig.rightArm) {
        const ra = this.weaponRig.rightGripAnchor;
        this.weaponRig.rightArm.poseToWrist(
          new THREE.Vector3(
            ra.x - swing * 0.095,
            ra.y - swing * 0.045,
            ra.z - swing * 0.185
          ),
          {
            pitch: -0.06 - swing * 0.56,
            yaw: swing * 0.34,
            roll: -swing * 0.44,
          }
        );
        this.weaponRig.rightArm.setFingerPose({
          thumb: Math.max(0.24, 0.92 - openR * 0.62),
          index: Math.max(0.20, 0.98 - openR * 0.74),
          middle: Math.max(0.22, 1.0 - openR * 0.72),
          ring: Math.max(0.24, 1.0 - openR * 0.70),
          pinky: Math.max(0.28, 1.0 - openR * 0.66),
          thumbSpread: openR * 0.60,
          indexSpread: openR * 0.32,
        });
      }
    } else if (this.weaponRig.rightArm) {
      // Mão direita nas armas de fogo: indicador fora do gatilho no saque/recarga e puxando o gatilho no tiro
      const ra = this.weaponRig.rightGripAnchor;
      const ballisticsPitch = this.ballistics?.recoilPitch ? this.ballistics.recoilPitch * 0.35 : 0;
      const ballisticsYaw = this.ballistics?.recoilYaw ? this.ballistics.recoilYaw * 0.35 : 0;
      this.weaponRig.rightArm.poseToWrist(ra, {
        pitch: ballisticsPitch,
        yaw: ballisticsYaw,
        roll: 0,
      });
      if (gfc?.right) {
        const rg = gfc.right;
        const safeOff = this.player.reloadTimer > 0 || (this._cockDrawPending && this.weaponAnim.draw > 0);
        const targetIndex = safeOff
          ? rg.indexIdle
          : THREE.MathUtils.lerp(rg.indexIdle + 0.16, rg.indexFire, trigPull);
        this.weaponRig.rightArm.setFingerPose({
          thumb: rg.thumb,
          index: targetIndex,
          middle: rg.middle,
          ring: rg.ring,
          pinky: rg.pinky,
          thumbSpread: 0,
          indexSpread: safeOff ? 0.25 : 0,
        });
      } else {
        this.weaponRig.rightArm.setFingerPose({
          thumb: 0.88,
          index: THREE.MathUtils.lerp(0.45, 0.96, trigPull),
          middle: 0.94,
          ring: 0.96,
          pinky: 0.96,
        });
      }
    }
    this.weaponRig.rightArm?.updateFingers?.(dt);

    // Resolve live leftGripAnchor in weaponRig.group space from actual weaponRoot inside r hand_011 weaponSocket
    const liveLeftAnchor = this._tmpLiveLeftAnchor || (this._tmpLiveLeftAnchor = new THREE.Vector3());
    if (this.weaponRig.weaponRoot && this.weaponRig.handMode !== 'knife' && this.weaponRig.handMode !== 'nade') {
      this.weaponRig.group.updateMatrixWorld(true);
      liveLeftAnchor.copy(this.weaponRig.leftGripAnchor);
      this.weaponRig.weaponRoot.localToWorld(liveLeftAnchor);
      this.weaponRig.group.worldToLocal(liveLeftAnchor);
    } else {
      liveLeftAnchor.copy(this.weaponRig.leftGripAnchor);
    }

    // 2. 3-Phase Reload & Left Hand tracking onto actual forend/mag/charging handle:
    if (this.player.reloadTimer > 0 && activeW.reloadTime > 0) {
      const totalReload = this.weaponRig.detailedRig?.spec?.reloadTime || activeW.reloadTime;
      const p = 1.0 - Math.max(0, Math.min(1, this.player.reloadTimer / totalReload));
      const anchor = liveLeftAnchor;
      const syncedReloadHand = this.weaponRig.detailedRig?.getReloadLeftHandTarget?.(p);

      if (syncedReloadHand && this.weaponRig.weaponRoot) {
        reloadDip = -Math.sin(p * Math.PI) * 0.024;
        reloadTiltZ = Math.sin(p * Math.PI) * 0.09;
        reloadYaw = (syncedReloadHand.isBoltStage ? -0.05 : 0.04) * Math.sin(p * Math.PI);

        if (!this._cockPlayedInReload && (syncedReloadHand.boltPulling || p >= 0.78)) {
          this._cockPlayedInReload = true;
          this.audio.playCock?.();
        }
        if (this.weaponRig.leftArm && this.weaponRig.handMode !== 'knife' && this.weaponRig.handMode !== 'nade') {
          const targetWrist = this._tmpSyncReloadWrist || (this._tmpSyncReloadWrist = new THREE.Vector3());
          this.weaponRig.group.updateMatrixWorld(true);
          targetWrist.copy(syncedReloadHand.pos);
          this.weaponRig.weaponRoot.localToWorld(targetWrist);
          this.weaponRig.group.worldToLocal(targetWrist);

          const boltPoseMode = (cCfg?.type === 'right_side_hook' || cCfg?.type === 'bolt_lift_pull') ? 'boltRight' : 'boltLeft';
          if (syncedReloadHand.isBoltStage) {
            this.weaponRig.leftArm.poseToWrist(targetWrist, {
              poseMode: boltPoseMode,
              blendWeight: 0.92,
            });
            this.weaponRig.leftArm.setFingerPose(
              gfc?.pinch || { thumb: 0.78, index: 0.78, middle: 0.84, ring: 0.88, pinky: 0.92, thumbSpread: 0.35 }
            );
          } else if (syncedReloadHand.isMagStage) {
            this.weaponRig.leftArm.poseToWrist(targetWrist, {
              poseMode: 'mag',
              blendWeight: 0.90,
            });
            this.weaponRig.leftArm.setFingerPose(
              gfc?.pinch || { thumb: 0.80, index: 0.82, middle: 0.86, ring: 0.90, pinky: 0.92 }
            );
          } else {
            this.weaponRig.leftArm.poseToWrist(targetWrist, { poseMode: 'cup', blendWeight: 0 });
            this.weaponRig.leftArm.setFingerPose(
              gfc?.left || { thumb: 0.72, index: 0.76, middle: 0.84, ring: 0.86, pinky: 0.88 }
            );
          }
        }
      } else {
      const isCockPhase = p >= 0.72;
      const isPistol = activeW.slot === 2;
      const isP90 = activeW.id === 'p90';
      const isShotgun = activeW.id === 'sm1014';

      if (!isCockPhase) {
        const mp = p / 0.72; // 0..1 across mag swap / shell insert
        reloadDip = -Math.sin(mp * Math.PI) * 0.016;
        reloadTiltZ = Math.sin(mp * Math.PI) * (isP90 ? -0.10 : 0.12);

        if (isShotgun) {
          const shellPhase = (mp * 2.0) % 1.0;
          const pushUp = Math.sin(shellPhase * Math.PI);
          if (this.weaponRig.leftArm) {
            this.weaponRig.leftArm.poseToWrist(
              new THREE.Vector3(anchor.x + 0.015, anchor.y - 0.15 + pushUp * 0.14, -0.195 + (1 - pushUp) * 0.08),
              { poseMode: 'mag', blendWeight: pushUp * 0.85 }
            );
            this.weaponRig.leftArm.setFingerPose(gfc?.pinch || { thumb: 0.78, index: 0.76, middle: 0.82, ring: 0.88, pinky: 0.90 });
          }
          if (this.weaponRig.magMesh) {
            this.weaponRig.magMesh.visible = true;
            this.weaponRig.magMesh.position.set(
              magRest.x,
              magRest.y - (1 - pushUp) * 0.11,
              magRest.z + (1 - pushUp) * 0.06
            );
          }
        } else if (isP90) {
          if (this.weaponRig.leftArm) {
            const lift = Math.sin(mp * Math.PI);
            this.weaponRig.leftArm.poseToWrist(
              new THREE.Vector3(anchor.x - lift * 0.05, 0.08 + lift * 0.10, -0.22 + lift * 0.08),
              { poseMode: 'mag', blendWeight: lift * 0.85 }
            );
            this.weaponRig.leftArm.setFingerPose(gfc?.pinch || { thumb: 0.78, index: 0.78, middle: 0.82, ring: 0.86, pinky: 0.90 });
          }
          if (this.weaponRig.magMesh) {
            if (mp < 0.42) {
              const t = mp / 0.42;
              this.weaponRig.magMesh.visible = mp < 0.38;
              this.weaponRig.magMesh.position.set(magRest.x - t * 0.08, magRest.y + t * 0.15, magRest.z);
            } else if (mp < 0.54) {
              this.weaponRig.magMesh.visible = false;
            } else {
              const insertT = (mp - 0.54) / 0.46;
              this.weaponRig.magMesh.visible = true;
              this.weaponRig.magMesh.position.set(
                magRest.x - (1 - insertT) * 0.07,
                magRest.y + (1 - insertT) * 0.15,
                magRest.z
              );
            }
          }
        } else {
          const magTargetZ = isPistol ? -0.085 : (activeW.id === 'mp7' ? -0.12 : -0.22);
          if (this.weaponRig.leftArm && this.weaponRig.handMode !== 'knife') {
            const pullDown = mp < 0.48
              ? -Math.sin((mp / 0.48) * Math.PI * 0.5) * 0.20
              : -Math.cos(((mp - 0.48) / 0.52) * Math.PI * 0.5) * 0.20;
            const reachLerp = Math.sin(mp * Math.PI);
            this.weaponRig.leftArm.poseToWrist(
              new THREE.Vector3(anchor.x + reachLerp * 0.025, anchor.y + pullDown, anchor.z + (magTargetZ - anchor.z) * reachLerp),
              { poseMode: 'mag', blendWeight: reachLerp * 0.90 }
            );
            this.weaponRig.leftArm.setFingerPose(gfc?.pinch || { thumb: 0.80, index: 0.82, middle: 0.86, ring: 0.90, pinky: 0.92 });
          }
          if (this.weaponRig.magMesh && !(this.weaponRig.detailedRig?.hasActiveGlbMixer?.())) {
            const slopeZ = isPistol ? 0.24 : 0.05;
            if (mp < 0.42) {
              const distOut = (mp / 0.42) * 0.26;
              this.weaponRig.magMesh.position.set(magRest.x, magRest.y - distOut, magRest.z + distOut * slopeZ);
              this.weaponRig.magMesh.visible = mp < 0.36;
            } else if (mp < 0.54) {
              this.weaponRig.magMesh.visible = false;
            } else {
              const insertT = (mp - 0.54) / 0.46;
              const distRem = (1 - insertT) * 0.24;
              this.weaponRig.magMesh.visible = true;
              this.weaponRig.magMesh.position.set(magRest.x, magRest.y - distRem, magRest.z + distRem * slopeZ);
            }
          }
        }

        if (this.weaponRig.boltMesh) {
          this.weaponRig.boltMesh.position.copy(boltRest);
          this.weaponRig.boltMesh.rotation.z = 0;
        }
      } else {
        // Phase 3 (0.72..1.0): Mão esquerda vai exatamente ao ferrolho/slide/alavanca e engatilha!
        const cp = (p - 0.72) / 0.28; // 0..1
        const reachWeight = cp < 0.20 ? cp / 0.20 : (cp > 0.82 ? (1 - cp) / 0.18 : 1.0);
        const rackWave = (cp >= 0.18 && cp <= 0.84) ? Math.sin(((cp - 0.18) / 0.66) * Math.PI) : 0;
        reloadDip = -rackWave * 0.035;
        reloadTiltZ = rackWave * -0.16;
        reloadYaw = rackWave * -0.10;

        if (!this._cockPlayedInReload && cp > 0.24) {
          this._cockPlayedInReload = true;
          this.audio.playCock?.();
        }
        if (this.weaponRig.magMesh && !(this.weaponRig.detailedRig?.hasActiveGlbMixer?.())) {
          this.weaponRig.magMesh.position.copy(magRest);
          this.weaponRig.magMesh.visible = true;
        }
        const boltTravel = cCfg?.boltTravel ?? 0.068;
        if (this.weaponRig.boltMesh) {
          this.weaponRig.boltMesh.position.set(
            boltRest.x,
            boltRest.y,
            boltRest.z + rackWave * boltTravel
          );
          const rotZMax = cCfg?.rotZ ?? (activeW.id === 'awm' ? 0.72 : 0);
          if (rotZMax) {
            this.weaponRig.boltMesh.rotation.z = rackWave * rotZMax;
          }
        }
        if (this.weaponRig.leftArm && this.weaponRig.handMode !== 'knife' && this.weaponRig.handMode !== 'nade') {
          if (cCfg) {
            const hl = cCfg.handleLocal;
            const pv = cCfg.pullVec;
            const cockPos = this._tmpCockPos || (this._tmpCockPos = new THREE.Vector3());
            cockPos.set(hl.x + pv.x * rackWave, hl.y + pv.y * rackWave, hl.z + pv.z * rackWave);
            if (this.weaponRig.weaponRoot) {
              this.weaponRig.group.updateMatrixWorld(true);
              this.weaponRig.weaponRoot.localToWorld(cockPos);
              this.weaponRig.group.worldToLocal(cockPos);
            }
            const targetWrist = new THREE.Vector3(
              THREE.MathUtils.lerp(anchor.x, cockPos.x, reachWeight),
              THREE.MathUtils.lerp(anchor.y, cockPos.y, reachWeight),
              THREE.MathUtils.lerp(anchor.z, cockPos.z, reachWeight)
            );
            const boltMode = (cCfg.type === 'right_side_hook' || cCfg.type === 'bolt_lift_pull') ? 'boltRight' : 'boltLeft';
            this.weaponRig.leftArm.poseToWrist(targetWrist, {
              poseMode: boltMode,
              blendWeight: reachWeight * 0.92,
            });
            const pPose = gfc?.pinch || { thumb: 0.78, index: 0.78, middle: 0.84, ring: 0.88, pinky: 0.92, thumbSpread: 0.35 };
            const lPose = gfc?.left || { thumb: 0.72, index: 0.76, middle: 0.84, ring: 0.86, pinky: 0.88, thumbSpread: 0.35 };
            this.weaponRig.leftArm.setFingerPose({
              thumb: THREE.MathUtils.lerp(lPose.thumb, pPose.thumb, reachWeight),
              index: THREE.MathUtils.lerp(lPose.index, pPose.index, reachWeight),
              middle: THREE.MathUtils.lerp(lPose.middle, pPose.middle, reachWeight),
              ring: THREE.MathUtils.lerp(lPose.ring, pPose.ring, reachWeight),
              pinky: THREE.MathUtils.lerp(lPose.pinky, pPose.pinky, reachWeight),
              thumbSpread: THREE.MathUtils.lerp(lPose.thumbSpread || 0, pPose.thumbSpread || 0.35, reachWeight),
            });
          } else {
            const chX = isPistol ? 0.01 : 0.025;
            const chY = isPistol ? 0.015 : 0.035;
            const chZ = -0.14 + rackWave * 0.075;
            this.weaponRig.leftArm.poseToWrist(new THREE.Vector3(chX, chY, chZ), { poseMode: 'boltLeft', blendWeight: 0.85 });
          }
        }
      }
      }
    } else {
      if (this.weaponRig.magMesh && !(this.weaponRig.detailedRig?.hasActiveGlbMixer?.())) {
        this.weaponRig.magMesh.position.copy(magRest);
        this.weaponRig.magMesh.visible = true;
      }
      // Engatilhamento realista ao sacar arma de fogo (draw)
      const isCockingDraw =
        this._cockDrawPending &&
        this.weaponAnim.draw > 0 &&
        this.weaponRig.handMode !== 'knife' &&
        this.weaponRig.handMode !== 'nade';

      let drawRackWave = 0;
      let drawReachWeight = 0;
      if (isCockingDraw) {
        const dtProg = 1.0 - drawNorm; // 0 -> 1 ao longo do saque
        if (dtProg < 0.28) {
          drawReachWeight = dtProg / 0.28;
        } else if (dtProg <= 0.68) {
          drawReachWeight = 1.0;
          drawRackWave = Math.sin(((dtProg - 0.28) / 0.40) * Math.PI);
        } else {
          drawReachWeight = Math.max(0, 1.0 - (dtProg - 0.68) / 0.32);
        }
        reloadDip -= drawRackWave * 0.018;
        reloadTiltZ -= drawRackWave * 0.12;
        if (!this._cockPlayedInDraw && dtProg > 0.34) {
          this._cockPlayedInDraw = true;
          this.audio.playCock?.();
        }
      }

      if (this.weaponRig.boltMesh) {
        const ballisticsOwnsBolt =
          !!this.weaponRig.detailedRig &&
          (this.ballistics?.boltKick > 0 || this.ballistics?.boltCycleTimer > 0);
        if (!ballisticsOwnsBolt) {
          const boltTravel = cCfg?.boltTravel ?? 0.048;
          let boltBack = 0;
          if (isCockingDraw) {
            boltBack = drawRackWave * boltTravel;
          } else if (this.weaponAnim.recoil > 0) {
            boltBack = (this.weaponAnim.recoil / 0.14) * 0.042;
          }
          this.weaponRig.boltMesh.position.set(boltRest.x, boltRest.y, boltRest.z + boltBack);
          const rotZMax = cCfg?.rotZ ?? (activeW.id === 'awm' ? 0.72 : 0);
          if (rotZMax && isCockingDraw) {
            this.weaponRig.boltMesh.rotation.z = drawRackWave * rotZMax;
          } else if (activeW.id === 'awm') {
            this.weaponRig.boltMesh.rotation.z = boltBack * 6.5;
          }
        }
      }

      if (this.weaponRig.leftArm && this.weaponRig.handMode !== 'knife' && this.weaponRig.handMode !== 'nade') {
        const anchor = liveLeftAnchor;
        if (isCockingDraw && cCfg) {
          const hl = cCfg.handleLocal;
          const pv = cCfg.pullVec;
          const cockPos = this._tmpCockPos || (this._tmpCockPos = new THREE.Vector3());
          cockPos.set(hl.x + pv.x * drawRackWave, hl.y + pv.y * drawRackWave, hl.z + pv.z * drawRackWave);
          if (this.weaponRig.weaponRoot) {
            this.weaponRig.group.updateMatrixWorld(true);
            this.weaponRig.weaponRoot.localToWorld(cockPos);
            this.weaponRig.group.worldToLocal(cockPos);
          }
          const targetWrist = new THREE.Vector3(
            THREE.MathUtils.lerp(anchor.x, cockPos.x, drawReachWeight),
            THREE.MathUtils.lerp(anchor.y, cockPos.y, drawReachWeight),
            THREE.MathUtils.lerp(anchor.z, cockPos.z, drawReachWeight)
          );
          const boltMode = (cCfg.type === 'right_side_hook' || cCfg.type === 'bolt_lift_pull') ? 'boltRight' : 'boltLeft';
          this.weaponRig.leftArm.poseToWrist(targetWrist, {
            poseMode: boltMode,
            blendWeight: drawReachWeight * 0.92,
          });
          const pPose = gfc?.pinch || { thumb: 0.78, index: 0.78, middle: 0.84, ring: 0.88, pinky: 0.92, thumbSpread: 0.35 };
          const lPose = gfc?.left || { thumb: 0.72, index: 0.76, middle: 0.84, ring: 0.86, pinky: 0.88, thumbSpread: 0.35 };
          this.weaponRig.leftArm.setFingerPose({
            thumb: THREE.MathUtils.lerp(lPose.thumb, pPose.thumb, drawReachWeight),
            index: THREE.MathUtils.lerp(lPose.index, pPose.index, drawReachWeight),
            middle: THREE.MathUtils.lerp(lPose.middle, pPose.middle, drawReachWeight),
            ring: THREE.MathUtils.lerp(lPose.ring, pPose.ring, drawReachWeight),
            pinky: THREE.MathUtils.lerp(lPose.pinky, pPose.pinky, drawReachWeight),
            thumbSpread: THREE.MathUtils.lerp(lPose.thumbSpread || 0, pPose.thumbSpread || 0.35, drawReachWeight),
          });
        } else {
          this.weaponRig.leftArm.poseToWrist(anchor, { poseMode: 'cup', blendWeight: 0 });
          if (gfc?.left) {
            this.weaponRig.leftArm.setFingerPose(gfc.left);
          } else {
            this.weaponRig.leftArm.setFingerPose(this.weaponRig.handMode === 'pistol' ? 0.84 : 0.76);
          }
        }
      }
    }

    // Atualiza interpolação suave dos dedos da mão esquerda
    this.weaponRig.leftArm?.updateFingers?.(dt);

    // Smooth ADS interpolation keeping rifles/SMGs/shotguns/pistols centered with the full weapon visible
    const wantsAds = this.player.scoped && activeW.scopeMode !== '6x' && activeW.scopeMode !== 'none' && this.player.reloadTimer <= 0;
    this.adsLerp += ((wantsAds ? 1 : 0) - this.adsLerp) * Math.min(1, dt * 18);
    const pose = this.weaponRig.adsPose || { x: 0.0, y: -0.075, z: -0.23, rx: 0, ry: 0 };
    const wCat = this.weaponRig.weaponCategory || (this.weaponRig.handMode === 'knife' ? 'knife' : this.weaponRig.handMode === 'pistol' ? 'pistol' : 'rifle');
    const isRifleCat = wCat === 'rifle';
    const isPistolCat = wCat === 'pistol';
    const hipBaseX = isRifleCat ? 0.155 : (isPistolCat ? 0.155 : 0.165);
    const hipBaseY = isRifleCat ? -0.105 : (isPistolCat ? -0.110 : -0.115);
    const hipBaseZ = isRifleCat ? -0.57 : (isPistolCat ? -0.45 : -0.42);
    const baseX = hipBaseX + (pose.x - hipBaseX) * this.adsLerp;
    const unscoped = 1 - this.adsLerp;
    const baseY = hipBaseY + (pose.y - hipBaseY) * this.adsLerp + (this.weaponRig.hipOffset?.y || 0) * unscoped;
    const baseZ = hipBaseZ + (pose.z - hipBaseZ) * this.adsLerp + (this.weaponRig.hipOffset?.z || 0) * unscoped;
    const hipRx = isRifleCat ? 0.018 : (isPistolCat ? 0.015 : 0.012);
    const hipRy = isRifleCat ? 0.065 : (isPistolCat ? 0.045 : 0.035);
    const hipRz = isRifleCat ? -0.022 : -0.015;
    const adsRx = hipRx + ((pose.rx || 0) - hipRx) * this.adsLerp;
    const adsRy = hipRy + ((pose.ry || 0) - hipRy) * this.adsLerp;
    const baseRz = hipRz * (1 - this.adsLerp);
    const swayScale = 1 - 0.65 * this.adsLerp;
    const idleBreathX = Math.cos(this.elapsedTime * 1.45) * 0.0020 * swayScale;
    const idleBreathY = Math.sin(this.elapsedTime * 2.15) * 0.0022 * swayScale;

    let inspectYaw = 0;
    let inspectRoll = 0;
    let inspectShiftX = 0;
    if (this.weaponAnim.inspect > 0) {
      const p = Math.sin((this.weaponAnim.inspect / 1.65) * Math.PI);
      inspectYaw = p * (this.weaponRig.butterflyRig ? 0.32 : 0.72);
      inspectRoll = p * (this.weaponRig.butterflyRig ? -0.18 : -0.45);
      inspectShiftX = p * -0.09;
    }

    const sprintTarget = (
      this.player.sprinting &&
      !this.player.crouching &&
      !this.player.scoped &&
      this.player.lastMoveSpeed > 5.0 &&
      this.weaponAnim.recoil <= 0 &&
      this.player.reloadTimer <= 0
    ) ? 1 : 0;
    this.player.sprintLerp += (sprintTarget - (this.player.sprintLerp || 0)) * Math.min(1, dt * 11);
    const sp = this.player.sprintLerp;
    const leanVal = this.player.leanLerp || 0;

    this.weaponRig.group.position.set(
      baseX + bobX * swayScale + idleBreathX + inspectShiftX + leanVal * 0.018 - sp * 0.014,
      baseY - bobY * swayScale + idleBreathY + drawOffset + reloadDip - sp * 0.010,
      baseZ + recoilZ * swayScale + slashZ
    );
    this.weaponRig.group.rotation.set(
      adsRx + (this.weaponAnim.recoil / 0.14) * 0.10 * swayScale - knifeThrust * 0.05 - sp * 0.04,
      adsRy + inspectYaw + reloadYaw + sp * 0.14,
      baseRz + inspectRoll + reloadTiltZ - leanVal * 0.10
    );
    this.weaponRig.weaponAttachment?.update?.(dt);
    this.weaponRig.flash.material.opacity = this.weaponAnim.flash > 0 ? 0.92 : 0;
  }

  _updateInteractions(dt) {
    let contextPrompt = '';
    let bombProgress = 0;
    let bombProgressLabel = '';

    const mode = this.save.matchPrefs.gameMode;
    if (!this.player.alive || this.roundPhase === 'MATCH_END' || this.roundPhase === 'ROUND_END') {
      this.player.plantProgress = 0;
      this.player.defuseProgress = 0;
      this._ensureC4ViewModel(false);
      this._ensureDefuserViewModel(false);
      return { contextPrompt, bombProgress, bombProgressLabel };
    }

    const interactHeld = !!(this.keys.KeyE || this.hud.touchInput.interactHeld);
    const nowMs = performance.now();

    // Pickup / Swap Dropped Weapons (7s lifetime)
    if (mode !== 'armsrace' && mode !== 'sniper' && nowMs > this.player.pickupLockUntil) {
      for (let i = this.combat.droppedWeapons.length - 1; i >= 0; i--) {
        const d = this.combat.droppedWeapons[i];
        if (this.player.pos.distanceTo(d.pos) < 1.85) {
          const w = WEAPONS[d.weaponId];
          if (!this.player.slots[w.slot]) {
            this.player.slots[w.slot] = d.weaponId;
            this.player.ammo[d.weaponId] = { clip: d.clip, reserve: d.reserve };
            this.player.pickedSkinOverrides = this.player.pickedSkinOverrides || {};
            this.player.pickedSkinOverrides[d.weaponId] = { skinId: d.skinId, statTrack: d.statTrack, statKills: d.statKills };
            this.scene.remove(d.group);
            disposeObject3D(d.group);
            this.combat.droppedWeapons.splice(i, 1);
            this.audio.playReload();
            this.selectSlot(w.slot);
            break;
          } else {
            contextPrompt = `[E] Trocar por ${d.label}`;
            if (interactHeld) {
              this.keys.KeyE = false;
              this.hud.touchInput.interactHeld = false;
              const oldId = this.player.slots[w.slot];
              if (oldId) {
                const oldAmmo = this.player.ammo[oldId] || { clip: 0, reserve: 0 };
                const oldSk = getEquippedSkinForWeapon(this.save, oldId, this._getCosmeticTeam());
                this.combat.spawnDroppedWeapon(oldId, this.player.pos, oldAmmo.clip, oldAmmo.reserve, oldSk.skinId, oldSk.statTrack, oldSk.statKills);
              }
              this.player.slots[w.slot] = d.weaponId;
              this.player.ammo[d.weaponId] = { clip: d.clip, reserve: d.reserve };
              this.player.pickedSkinOverrides = this.player.pickedSkinOverrides || {};
              this.player.pickedSkinOverrides[d.weaponId] = { skinId: d.skinId, statTrack: d.statTrack, statKills: d.statKills };
              this.scene.remove(d.group);
              disposeObject3D(d.group);
              this.combat.droppedWeapons.splice(i, 1);
              this.audio.playReload();
              this.selectSlot(w.slot);
            }
            break;
          }
        }
      }
    }

    // C4 Plant with 3D Keypad Viewmodel + '7355608' digits
    let showC4Vm = false;
    let showDefuseVm = false;

    if ((mode === 'defuse' || mode === 'wingman') && this.player.team === 'T' && this.player.hasC4 && !this.combat.c4 && this.roundPhase === 'LIVE') {
      const site = Object.values(this.map.sites).find(
        (s) => (mode !== 'wingman' || s.id === 'A') && Math.hypot(this.player.pos.x - s.x, this.player.pos.z - s.z) <= s.radius
      );
      if (site) {
        contextPrompt = `[E] Plantar C4 (Site ${site.id})`;
        if (interactHeld) {
          showC4Vm = true;
          this.player.plantProgress += dt / 3.5;
          bombProgress = this.player.plantProgress;
          bombProgressLabel = `DIGITANDO 7355608 (SITE ${site.id})...`;
          this._ensureC4ViewModel(true);
          if (this.c4Rig) {
            this.c4Rig.setDigitsProgress(this.player.plantProgress);
            const digitIdx = Math.min(6, Math.floor(this.player.plantProgress * 7.2));
            if (digitIdx !== this._lastKeypadDigit && this.player.plantProgress > 0.05) {
              this._lastKeypadDigit = digitIdx;
              this.audio.playKeypadBeep(digitIdx);
            }
          }
          if (this.player.plantProgress >= 1.0) {
            this.player.plantProgress = 0;
            this.player.hasC4 = false;
            this._ensureC4ViewModel(false);
            this.combat.plantC4(site, this.player.pos);
            this.roundPhase = 'PLANTED';
            this.audio.playPlantStart();
            this.player.money = Math.min(16000, this.player.money + 300);
            this.player.c4ActionsCount = (this.player.c4ActionsCount || 0) + 1;
            if (this.player.matchMissionStats) this.player.matchMissionStats.c4Actions += 1;
            this.hud.addKillfeed(
              this.save.playerName,
              `SITE ${site.id}`,
              'C4 PLANTADA',
              false,
              { killerIsGold: isElitePassGoldName(this.save), victimIsGold: false }
            );
          }
        } else {
          this.player.plantProgress = 0;
        }
      } else {
        this.player.plantProgress = 0;
      }
    }

    // C4 Defuse with 3D Multimeter Viewmodel
    if ((mode === 'defuse' || mode === 'wingman') && this.player.team === 'CT' && this.combat.c4 && this.roundPhase === 'PLANTED') {
      const dBomb = Math.hypot(this.player.pos.x - this.combat.c4.pos.x, this.player.pos.z - this.combat.c4.pos.z);
      if (dBomb <= 2.7) {
        const defuseTime = this.player.hasDefuseKit ? 5.0 : 10.0;
        contextPrompt = `[E] Desarmar C4 (${defuseTime.toFixed(0)}s)`;
        if (interactHeld) {
          showDefuseVm = true;
          this._ensureDefuserViewModel(true);
          this.player.defuseProgress += dt / defuseTime;
          bombProgress = this.player.defuseProgress;
          bombProgressLabel = this.player.hasDefuseKit ? 'DESARMANDO C4 (KIT)...' : 'DESARMANDO C4...';
          if (this.player.defuseProgress >= 1.0) {
            this.player.defuseProgress = 0;
            this._ensureDefuserViewModel(false);
            this.scene.remove(this.combat.c4.group);
            disposeObject3D(this.combat.c4.group);
            this.combat.c4 = null;
            this.player.c4ActionsCount = (this.player.c4ActionsCount || 0) + 1;
            if (this.player.matchMissionStats) this.player.matchMissionStats.c4Actions += 1;
            this.hud.addKillfeed(
              this.save.playerName,
              'C4',
              'DESARMADA',
              false,
              { killerIsGold: isElitePassGoldName(this.save), victimIsGold: false }
            );
            this._finishRound('CT', 'Bomba C4 desarmada a tempo!');
          }
        } else {
          this.player.defuseProgress = 0;
        }
      } else {
        this.player.defuseProgress = 0;
      }
    }

    if (!contextPrompt && this._findVaultWindow()) {
      contextPrompt = '[PULAR] Pular janela';
    }

    if (!showC4Vm) this._ensureC4ViewModel(false);
    if (!showDefuseVm) this._ensureDefuserViewModel(false);
    return { contextPrompt, bombProgress, bombProgressLabel };
  }

  /**
   * Controls Red/Yellow overhead team arrows AND top-left radar visibility:
   * - Arrows appear ONLY when a bot is alive, within 28m, inside player's forward FOV, and unobstructed by walls.
   * - Radar shows bots ONLY if very close (<= 9m) OR in front of the player with clear line of sight.
   */
  _updateTacticalVisibility(dt) {
    if (!this.player || !this.map) return;
    const eye = this.camera.position;
    const bots = this.botManager?.bots || [];
    const targetPt = new THREE.Vector3();
    const toBot = new THREE.Vector3();

    for (let i = 0; i < bots.length; i++) {
      const b = bots[i];
      if (!b.alive || !this.player.alive) {
        if (b.teamArrow) b.teamArrow.visible = false;
        b._radarVisible = false;
        continue;
      }

      targetPt.set(b.pos.x, b.pos.y + 1.48, b.pos.z);
      toBot.copy(targetPt).sub(eye);
      const dist = toBot.length();
      if (dist > 0.001) toBot.divideScalar(dist);
      const dot = this.player.lookDir.dot(toBot);

      const inArrowFov = dist <= 28.0 && dot >= 0.56;
      const inRadarFov = dist <= 30.0 && dot >= 0.42;
      const veryClose = dist <= 9.0;

      if (inArrowFov || inRadarFov) {
        b._losCheckTimer = (b._losCheckTimer || 0) - dt;
        if (b._losCheckTimer <= 0) {
          b._losCheckTimer = 0.065;
          b._cachedLos = hasLineOfSight(
            eye,
            targetPt,
            this.map.meshObstacles,
            this.combat.smokeVolumes,
            this.map.colliders,
            false,
            this.map
          );
        }
      } else {
        b._cachedLos = false;
      }

      if (b.teamArrow) {
        const showArrow = inArrowFov && b._cachedLos;
        b.teamArrow.visible = showArrow;
        if (showArrow) {
          b.teamArrow.rotation.y = this.player.yaw;
          b.teamArrow.position.y = 2.22 + Math.sin(this.elapsedTime * 4.2 + i) * 0.035;
        }
      }

      b._radarVisible = veryClose || (inRadarFov && b._cachedLos);
    }
  }

  _recordHighlightSnapshot(dt) {
    if (!this.player || !this.player.alive || this.roundPhase === 'BUY' || this.roundPhase === 'MATCH_END') return;
    this._highlightSampleAccum += dt;
    if (this._highlightSampleAccum < 0.05) return;
    this._highlightSampleAccum = 0;

    const snap = {
      camX: this.camera.position.x,
      camY: this.camera.position.y,
      camZ: this.camera.position.z,
      yaw: this.player.yaw,
      pitch: this.player.pitch,
      bots: this.botManager.bots.map((b) => ({
        id: b.id,
        x: b.pos.x,
        y: b.pos.y,
        z: b.pos.z,
        yaw: b.group.rotation.y,
        alive: b.alive,
      })),
    };
    this._highlightBuffer.push(snap);
    if (this._highlightBuffer.length > 44) {
      this._highlightBuffer.shift();
    }
  }

  _captureHighlightClip(victimBot, weapon, isHeadshot) {
    if (!this._highlightBuffer.length) return;
    const frames = this._highlightBuffer.slice(-34).map((f) => ({
      ...f,
      bots: f.bots.map((b) => ({ ...b })),
    }));
    // Append final impact hold frames so the elimination moment reads clearly
    const last = frames[frames.length - 1];
    if (last) {
      for (let k = 0; k < 6; k++) {
        frames.push({
          ...last,
          bots: last.bots.map((b) => ({ ...b })),
        });
      }
    }
    const score = (isHeadshot ? 120 : 60) + (weapon?.slot === 3 ? 80 : 0) + (this._currentStreak || 1) * 25;
    const clip = {
      score,
      headshot: !!isHeadshot,
      title: `${weapon?.name || 'Arma'} • ${victimBot?.name || 'Adversário'}`,
      subtitle: `${isHeadshot ? 'Eliminação na cabeça' : 'Eliminação em combate'} • Seq. ${this._currentStreak || 1}x`,
      frames,
    };
    this.highlightClips.push(clip);
    this.highlightClips.sort((a, b) => b.score - a.score);
    if (this.highlightClips.length > 3) this.highlightClips.length = 3;
  }

  startHighlightReplay() {
    if (!this.highlightClips?.length) return;
    this.endMatchOverlay?.close();
    this.hud.setInMatchVisible(false);
    document.exitPointerLock?.();

    let hudEl = document.getElementById('cs-replay-hud');
    if (hudEl) hudEl.remove();
    hudEl = document.createElement('div');
    hudEl.id = 'cs-replay-hud';
    hudEl.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: 9999;
      pointer-events: none;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: max(18px, env(safe-area-inset-top)) 24px max(22px, env(safe-area-inset-bottom));
      font-family: 'Segoe UI', system-ui, sans-serif;
    `;
    hudEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div style="display:flex;align-items:center;gap:10px;padding:8px 14px;border-radius:10px;background:rgba(7,11,19,0.85);border:1px solid rgba(56,189,248,0.45);color:#f8fafc;">
          <span style="width:9px;height:9px;border-radius:99px;background:#ef4444;"></span>
          <span id="cs-replay-label" style="font-size:12px;font-weight:900;letter-spacing:1.5px;">REPLAY • MELHOR JOGADA 1/1</span>
        </div>
        <button id="btn-exit-replay" style="pointer-events:auto;padding:9px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.28);background:rgba(15,23,42,0.9);color:#f8fafc;font-weight:800;font-size:12px;cursor:pointer;">
          VOLTAR AO RESUMO
        </button>
      </div>
      <div style="align-self:center;padding:8px 18px;border-radius:99px;background:rgba(7,11,19,0.86);border:1px solid rgba(240,165,0,0.42);color:#fde047;font-size:12px;font-weight:800;" id="cs-replay-sub">
        Câmera Lenta Tática
      </div>
    `;
    document.body.appendChild(hudEl);
    hudEl.querySelector('#btn-exit-replay')?.addEventListener('click', () => {
      this._stopHighlightReplay(true);
    });

    this.replayState = {
      active: true,
      clipIdx: 0,
      framePos: 0,
      hudEl,
    };
    this._syncReplayLabels();
  }

  _syncReplayLabels() {
    if (!this.replayState?.active) return;
    const clip = this.highlightClips[this.replayState.clipIdx];
    const lbl = document.getElementById('cs-replay-label');
    const sub = document.getElementById('cs-replay-sub');
    if (lbl) lbl.textContent = `REPLAY • MELHOR JOGADA ${this.replayState.clipIdx + 1}/${this.highlightClips.length}`;
    if (sub && clip) sub.textContent = `${clip.title} — ${clip.subtitle}`;
  }

  _updateHighlightReplay(dt) {
    const rs = this.replayState;
    if (!rs?.active) return;
    const clip = this.highlightClips[rs.clipIdx];
    if (!clip || !clip.frames.length) {
      this._stopHighlightReplay(true);
      return;
    }

    // Smooth slow-motion replay (~0.55x speed at 20 samples/s)
    rs.framePos += dt * 11.5;
    if (rs.framePos >= clip.frames.length - 1) {
      rs.clipIdx += 1;
      rs.framePos = 0;
      if (rs.clipIdx >= this.highlightClips.length) {
        this._stopHighlightReplay(true);
        return;
      }
      this._syncReplayLabels();
    }

    const activeClip = this.highlightClips[rs.clipIdx];
    const i0 = Math.min(activeClip.frames.length - 1, Math.floor(rs.framePos));
    const i1 = Math.min(activeClip.frames.length - 1, i0 + 1);
    const alpha = rs.framePos - i0;
    const f0 = activeClip.frames[i0];
    const f1 = activeClip.frames[i1];

    this.camera.position.set(
      THREE.MathUtils.lerp(f0.camX, f1.camX, alpha),
      THREE.MathUtils.lerp(f0.camY, f1.camY, alpha),
      THREE.MathUtils.lerp(f0.camZ, f1.camZ, alpha)
    );
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = THREE.MathUtils.lerp(f0.yaw, f1.yaw, alpha);
    this.camera.rotation.x = THREE.MathUtils.lerp(f0.pitch, f1.pitch, alpha);
    this.camera.rotation.z = 0;
    this.camera.fov = this.save.settings.fov || 75;
    this.camera.updateProjectionMatrix();

    for (const b of this.botManager.bots) {
      if (b.teamArrow) b.teamArrow.visible = false;
      const b0 = f0.bots.find((x) => x.id === b.id);
      const b1 = f1.bots.find((x) => x.id === b.id);
      if (b0 && b1) {
        b.group.position.set(
          THREE.MathUtils.lerp(b0.x, b1.x, alpha),
          THREE.MathUtils.lerp(b0.y, b1.y, alpha),
          THREE.MathUtils.lerp(b0.z, b1.z, alpha)
        );
        b.group.rotation.y = THREE.MathUtils.lerp(b0.yaw, b1.yaw, alpha);
        if (b.isGlbCharacter || b.isArticulatedGoku) {
          b.group.rotation.x = 0;
          if (!b0.alive) {
            b.poseDeath?.(dt * 0.55);
          } else {
            b.poseCombat?.({ walkPhase: 0, speed: 0, crouching: false, aiming: true, recoil: 0, dt: dt * 0.55 });
          }
        } else {
          b.group.rotation.x = b0.alive ? 0 : Math.PI * 0.45;
        }
      }
    }
  }

  _stopHighlightReplay(reopenSummary = false) {
    if (this.replayState?.hudEl) {
      this.replayState.hudEl.remove();
    } else {
      document.getElementById('cs-replay-hud')?.remove();
    }
    this.replayState = null;
    if (reopenSummary && this._lastSummaryStats) {
      this.endMatchOverlay?.open(this._lastSummaryStats);
    }
  }
}

function showEngineErrorBanner({
  title = 'FALHA AO CARREGAR THREE.JS',
  message = 'Ocorreu um erro inesperado no motor 3D.',
  retryLabel = 'TENTAR NOVAMENTE',
  showCloseToLobby = false,
  onRetry = () => location.reload(),
} = {}) {
  const banner = document.getElementById('engine-error-banner');
  const titleEl = document.getElementById('engine-error-title');
  const msgEl = document.getElementById('engine-error-msg');
  const retryBtn = document.getElementById('btn-retry-load');
  const closeBtn = document.getElementById('btn-error-close');

  if (titleEl) titleEl.textContent = title;
  if (msgEl) msgEl.textContent = message;
  if (closeBtn) {
    closeBtn.classList.toggle('hidden', !showCloseToLobby);
    closeBtn.onclick = () => {
      banner?.classList.add('hidden');
    };
  }
  if (retryBtn) {
    retryBtn.textContent = retryLabel;
    retryBtn.onclick = () => {
      banner?.classList.add('hidden');
      onRetry();
    };
  }
  banner?.classList.remove('hidden');
}

try {
  const engine = new StandoffEngine();
  window.__ravenEngineBooted = true;
  window.DustOpsBridge = {
    applySafeInsets: (insets) => engine.hud.applySafeInsets(insets),
    handleAndroidBack: () => engine.handleAndroidBack(),
    setExternalPaused: (paused) => { engine.externalPaused = !!paused; },
    onGoogleAuthResult: (payload) => engine.lobbyUI?.handleGoogleAuthResult?.(payload),
    onCloudSaveLoaded: (jsonStr) => engine.lobbyUI?.handleCloudSaveLoaded?.(jsonStr),
  };
  window.AndroidBridge?.notifyEngineReady();
} catch (err) {
  console.error('StandoffEngine init error:', err);
  window.AndroidBridge?.notifyEngineReady();
  const threeLoaded = typeof THREE !== 'undefined' && typeof THREE.WebGLRenderer === 'function';
  showEngineErrorBanner({
    title: threeLoaded ? 'ERRO AO INICIALIZAR MOTOR 3D' : 'FALHA AO CARREGAR THREE.JS',
    message: String(err?.message || err),
    retryLabel: 'TENTAR NOVAMENTE',
    showCloseToLobby: false,
    onRetry: () => location.reload(),
  });
}
