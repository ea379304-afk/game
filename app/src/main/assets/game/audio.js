export class TacticalAudio {
  constructor() {
    this.ctx = null;
    this.masterBus = null;
    this.muted = false;
    this.masterVolume = 0.85;
    this.sfxVolume = 1.0;
    this.noiseBuffer = null;
    this.shotSampleBuffer = null;
    this._loadingSample = false;

    this._activeShots = 0;
    this._lastBotShotTime = 0;
    this._lastWeaponShotTime = {};
    this._lastShellTime = 0;
    this._lastThunderTime = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.003;
      comp.release.value = 0.14;
      comp.connect(this.ctx.destination);
      this.masterBus = comp;

      this.noiseBuffer = this._createNoiseBuffer(1.8);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.shotSampleBuffer && !this._loadingSample) {
      this._loadingSample = true;
      fetch('./tiro.mp3')
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((buf) => (buf && this.ctx ? this.ctx.decodeAudioData(buf) : null))
        .then((decoded) => {
          if (decoded) this.shotSampleBuffer = decoded;
        })
        .catch(() => {})
        .finally(() => {
          this._loadingSample = false;
        });
    }
  }

  setMuted(muted) {
    this.muted = !!muted;
  }

  setVolumes(master, sfx) {
    if (typeof master === 'number') this.masterVolume = Math.max(0, Math.min(1, master));
    if (typeof sfx === 'number') this.sfxVolume = Math.max(0, Math.min(1, sfx));
  }

  _volScale(base = 1.0) {
    return base * this.masterVolume * this.sfxVolume;
  }

  _out() {
    return this.masterBus || this.ctx.destination;
  }

  _createNoiseBuffer(seconds) {
    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, Math.floor(sr * seconds), sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  _ready() {
    if (this.muted || this.masterVolume <= 0.001 || !this.ctx || this.ctx.state !== 'running') return false;
    return true;
  }

  playShot(weaponId, distanceFactor = 1.0, isPlayer = false) {
    if (!this._ready()) return;
    const nowMs = performance.now();

    if (!isPlayer) {
      if (this._activeShots >= 6) return;
      if (nowMs - this._lastBotShotTime < 50 && distanceFactor < 0.75) return;
      const prevW = this._lastWeaponShotTime[weaponId] || 0;
      if (nowMs - prevW < 60) return;
      this._lastBotShotTime = nowMs;
      this._lastWeaponShotTime[weaponId] = nowMs;
    }

    const now = this.ctx.currentTime;
    const atten = isPlayer ? 1.0 : Math.pow(Math.max(0.05, Math.min(1, distanceFactor)), 1.32) * 0.68;
    const vol = this._volScale(atten);
    if (vol <= 0.008) return;

    // Distinct caliber / suppressor / burst acoustic profiles with heavy sub-bass punch
    const weaponProfiles = {
      usp:     { rate: 1.28, gain: 0.42, lpFreq: 1350, shelfDb: 7.5,  subStart: 132, subEnd: 46, subDur: 0.11, subGain: 0.34, dur: 0.19, crackGain: 0.12, suppressed: true },
      g22:     { rate: 1.10, gain: 0.58, lpFreq: 2150, shelfDb: 8.5,  subStart: 155, subEnd: 48, subDur: 0.13, subGain: 0.42, dur: 0.22, crackGain: 0.28, suppressed: false },
      glock:   { rate: 1.10, gain: 0.58, lpFreq: 2150, shelfDb: 8.5,  subStart: 155, subEnd: 48, subDur: 0.13, subGain: 0.42, dur: 0.22, crackGain: 0.28, suppressed: false },
      deagle:  { rate: 0.72, gain: 0.92, lpFreq: 2650, shelfDb: 12.0, subStart: 142, subEnd: 33, subDur: 0.26, subGain: 0.68, dur: 0.38, crackGain: 0.50, suppressed: false },
      mp7:     { rate: 1.24, gain: 0.50, lpFreq: 2450, shelfDb: 7.0,  subStart: 175, subEnd: 56, subDur: 0.09, subGain: 0.36, dur: 0.17, crackGain: 0.25, suppressed: false },
      p90:     { rate: 1.32, gain: 0.48, lpFreq: 2700, shelfDb: 6.5,  subStart: 185, subEnd: 60, subDur: 0.085, subGain: 0.34, dur: 0.16, crackGain: 0.24, suppressed: false },
      mp5:     { rate: 1.16, gain: 0.52, lpFreq: 2100, shelfDb: 8.0,  subStart: 162, subEnd: 52, subDur: 0.11, subGain: 0.38, dur: 0.19, crackGain: 0.24, suppressed: false },
      akr:     { rate: 0.84, gain: 0.88, lpFreq: 2350, shelfDb: 11.5, subStart: 138, subEnd: 38, subDur: 0.21, subGain: 0.62, dur: 0.33, crackGain: 0.44, suppressed: false },
      ak47:    { rate: 0.84, gain: 0.88, lpFreq: 2350, shelfDb: 11.5, subStart: 138, subEnd: 38, subDur: 0.21, subGain: 0.62, dur: 0.33, crackGain: 0.44, suppressed: false },
      m4a1:    { rate: 1.18, gain: 0.46, lpFreq: 1280, shelfDb: 8.5,  subStart: 128, subEnd: 44, subDur: 0.13, subGain: 0.40, dur: 0.21, crackGain: 0.14, suppressed: true },
      m16:     { rate: 0.98, gain: 0.72, lpFreq: 2600, shelfDb: 9.5,  subStart: 158, subEnd: 45, subDur: 0.16, subGain: 0.50, dur: 0.27, crackGain: 0.38, suppressed: false },
      m4a4:    { rate: 0.98, gain: 0.72, lpFreq: 2600, shelfDb: 9.5,  subStart: 158, subEnd: 45, subDur: 0.16, subGain: 0.50, dur: 0.27, crackGain: 0.38, suppressed: false },
      awm:     { rate: 0.54, gain: 1.00, lpFreq: 2450, shelfDb: 13.5, subStart: 108, subEnd: 27, subDur: 0.38, subGain: 0.82, dur: 0.62, crackGain: 0.60, suppressed: false },
      awp:     { rate: 0.54, gain: 1.00, lpFreq: 2450, shelfDb: 13.5, subStart: 108, subEnd: 27, subDur: 0.38, subGain: 0.82, dur: 0.62, crackGain: 0.60, suppressed: false },
      sm1014:  { rate: 0.66, gain: 0.95, lpFreq: 1850, shelfDb: 13.0, subStart: 124, subEnd: 31, subDur: 0.30, subGain: 0.76, dur: 0.45, crackGain: 0.48, suppressed: false },
      shotgun: { rate: 0.66, gain: 0.95, lpFreq: 1850, shelfDb: 13.0, subStart: 124, subEnd: 31, subDur: 0.30, subGain: 0.76, dur: 0.45, crackGain: 0.48, suppressed: false },
    };
    const p = weaponProfiles[weaponId] || weaponProfiles.akr;

    // Layer 1: Dedicated chest-thumping sub-bass punch oscillator (gives visceral weight on mobile & headphones)
    const subOsc = this.ctx.createOscillator();
    const subGainNode = this.ctx.createGain();
    subOsc.type = (weaponId === 'awm' || weaponId === 'awp' || weaponId === 'sm1014' || weaponId === 'akr') ? 'triangle' : 'sine';
    subOsc.frequency.setValueAtTime(p.subStart * (0.97 + Math.random() * 0.06), now);
    subOsc.frequency.exponentialRampToValueAtTime(Math.max(24, p.subEnd), now + p.subDur * 0.75);
    subGainNode.gain.setValueAtTime(Math.min(0.95, vol * p.subGain), now);
    subGainNode.gain.exponentialRampToValueAtTime(0.001, now + p.subDur);
    subOsc.connect(subGainNode).connect(this._out());
    subOsc.start(now);
    subOsc.stop(now + p.subDur + 0.015);

    if (this.shotSampleBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.shotSampleBuffer;
      src.playbackRate.value = p.rate * (0.975 + Math.random() * 0.05);

      const bassBoost = this.ctx.createBiquadFilter();
      bassBoost.type = 'lowshelf';
      bassBoost.frequency.value = 145;
      bassBoost.gain.value = p.shelfDb;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = isPlayer ? p.lpFreq : Math.min(p.lpFreq, 1150 + distanceFactor * 1150);

      const gain = this.ctx.createGain();
      const peak = Math.min(0.98, vol * p.gain);
      gain.gain.setValueAtTime(peak, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + p.dur);

      src.connect(bassBoost).connect(lp).connect(gain).connect(this._out());
      this._activeShots++;
      src.onended = () => {
        this._activeShots = Math.max(0, this._activeShots - 1);
      };
      src.start(now, 0, Math.min(this.shotSampleBuffer.duration, p.dur + 0.06));
      return;
    }

    // Fallback Procedural Synth: Bass-boosted explosion + supersonic crack / suppressed hiss
    const nSrc = this.ctx.createBufferSource();
    nSrc.buffer = this.noiseBuffer;

    const nShelf = this.ctx.createBiquadFilter();
    nShelf.type = 'lowshelf';
    nShelf.frequency.value = 180;
    nShelf.gain.value = p.shelfDb;

    const nLp = this.ctx.createBiquadFilter();
    nLp.type = p.suppressed ? 'lowpass' : 'bandpass';
    nLp.frequency.setValueAtTime(p.suppressed ? p.lpFreq : p.lpFreq * 0.72, now);
    if (!p.suppressed) nLp.Q.value = 0.62;

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(Math.min(0.95, vol * (p.suppressed ? 0.45 : p.crackGain + 0.32)), now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + p.dur);

    nSrc.connect(nShelf).connect(nLp).connect(nGain).connect(this._out());
    nSrc.start(now);
    nSrc.stop(now + p.dur + 0.02);
  }

  /**
   * Layered electric zap + crackle + sub-bass thunder roll when equipping
   * ultra-rare lightning/thunder weapon skins. Cooldown-protected against spam.
   */
  playThunderEquip() {
    if (!this._ready()) return;
    const nowMs = performance.now();
    if (nowMs - this._lastThunderTime < 1600) return;
    this._lastThunderTime = nowMs;

    const now = this.ctx.currentTime;
    const vol = this._volScale(0.68);
    if (vol <= 0.01) return;

    // 1. Sharp electrical arc snap
    const zap = this.ctx.createOscillator();
    const zapGain = this.ctx.createGain();
    zap.type = 'sawtooth';
    zap.frequency.setValueAtTime(2200, now);
    zap.frequency.exponentialRampToValueAtTime(340, now + 0.11);
    zapGain.gain.setValueAtTime(vol * 0.34, now);
    zapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    zap.connect(zapGain).connect(this._out());
    zap.start(now);
    zap.stop(now + 0.14);

    // 2. High-frequency spark crackle
    const crackleSrc = this.ctx.createBufferSource();
    crackleSrc.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2600, now);
    hp.Q.value = 1.4;
    const crackleGain = this.ctx.createGain();
    crackleGain.gain.setValueAtTime(vol * 0.42, now);
    crackleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    crackleSrc.connect(hp).connect(crackleGain).connect(this._out());
    crackleSrc.start(now);
    crackleSrc.stop(now + 0.30);

    // 3. Deep sub-bass thunder rumble roll
    const boomOsc = this.ctx.createOscillator();
    const boomGain = this.ctx.createGain();
    boomOsc.type = 'triangle';
    boomOsc.frequency.setValueAtTime(115, now + 0.04);
    boomOsc.frequency.exponentialRampToValueAtTime(34, now + 0.95);
    boomGain.gain.setValueAtTime(0.001, now);
    boomGain.gain.linearRampToValueAtTime(vol * 0.72, now + 0.09);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
    boomOsc.connect(boomGain).connect(this._out());
    boomOsc.start(now);
    boomOsc.stop(now + 1.18);

    const rumbleSrc = this.ctx.createBufferSource();
    rumbleSrc.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(620, now + 0.04);
    lp.frequency.exponentialRampToValueAtTime(95, now + 1.35);
    const rumbleGain = this.ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.001, now);
    rumbleGain.gain.linearRampToValueAtTime(vol * 0.65, now + 0.12);
    rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    rumbleSrc.connect(lp).connect(rumbleGain).connect(this._out());
    rumbleSrc.start(now);
    rumbleSrc.stop(now + 1.48);
  }

  playDistantThunder() {
    if (!this._ready()) return;
    const nowMs = performance.now();
    if (nowMs - this._lastThunderTime < 4500) return;
    this._lastThunderTime = nowMs;

    const now = this.ctx.currentTime;
    const vol = this._volScale(0.36);
    if (vol <= 0.008) return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, now);
    lp.frequency.exponentialRampToValueAtTime(58, now + 2.2);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol * 0.78, now + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.45);
    src.connect(lp).connect(gain).connect(this._out());
    src.start(now);
    src.stop(now + 2.5);
  }

  playConfirmClick() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(1040, now + 0.06);
    gain.gain.setValueAtTime(this._volScale(0.14), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain).connect(this._out());
    osc.start(now);
    osc.stop(now + 0.085);
  }

  playDailyReward() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(this._volScale(0.20), now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.34);
      osc.connect(gain).connect(this._out());
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.36);
    });
  }

  playShellBounce() {
    if (!this._ready()) return;
    const nowMs = performance.now();
    if (nowMs - this._lastShellTime < 45) return;
    this._lastShellTime = nowMs;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 2900 + Math.random() * 850;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.75, now + 0.045);
    gain.gain.setValueAtTime(this._volScale(0.065), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain).connect(this._out());
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playKeypadBeep(stepIdx = 0) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const tones = [1209, 1336, 1477, 1336, 1477, 1633, 1209];
    const freq = tones[stepIdx % tones.length];
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(this._volScale(0.14), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain).connect(this._out());
    osc.start(now);
    osc.stop(now + 0.075);
  }

  playWeaponDrop() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(410, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.09);
    gain.gain.setValueAtTime(this._volScale(0.14), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain).connect(this._out());
    osc.start(now);
    osc.stop(now + 0.10);
  }

  playCaseTick() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(840, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.03);
    gain.gain.setValueAtTime(this._volScale(0.12), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain).connect(this._out());
    osc.start(now);
    osc.stop(now + 0.04);
  }

  playCaseWin(rarity = 'Common') {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const isHigh = rarity === 'Arcane' || rarity === 'Legendary' || rarity === 'Epic';
    const notes = isHigh ? [523, 659, 784, 1046] : [440, 554, 659];
    notes.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      gain.gain.setValueAtTime(this._volScale(0.18), now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.28);
      osc.connect(gain).connect(this._out());
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.30);
    });
  }

  playKnife(heavy = false, knifeId = 'karambit') {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const startFreq = knifeId === 'm9' ? 1200 : 1550;
    filter.frequency.setValueAtTime(heavy ? startFreq * 0.65 : startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(380, now + 0.14);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(this._volScale(heavy ? 0.35 : 0.22), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    src.connect(filter).connect(gain).connect(this._out());
    src.start(now);
    src.stop(now + 0.16);
  }

  playButterflyFlip() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    [0, 0.16, 0.34, 0.52].forEach((offset, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const freq = idx === 3 ? 1680 : 1120 + idx * 140;
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.58, now + offset + 0.045);
      gain.gain.setValueAtTime(this._volScale(idx === 3 ? 0.18 : 0.11), now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.05);
      osc.connect(gain).connect(this._out());
      osc.start(now + offset);
      osc.stop(now + offset + 0.055);
    });
  }

  playMagOut() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.08);
    gain.gain.setValueAtTime(this._volScale(0.14), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(this._out());
    osc.start(now);
    osc.stop(now + 0.10);
  }

  playMagIn() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(790, now + 0.055);
    gain.gain.setValueAtTime(this._volScale(0.15), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain).connect(this._out());
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playReload() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.05);
    gain.gain.setValueAtTime(this._volScale(0.09), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain).connect(this._out());
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playDryFire() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1100, now);
    gain.gain.setValueAtTime(this._volScale(0.09), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain).connect(this._out());
    osc.start(now);
    osc.stop(now + 0.035);
  }

  playFootstep(quiet = false) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 360;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(this._volScale(quiet ? 0.035 : 0.11), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    src.connect(filter).connect(gain).connect(this._out());
    src.start(now);
    src.stop(now + 0.09);
  }

  playHit(headshot = false, kill = false) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = headshot ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(headshot ? 1480 : kill ? 920 : 660, now);
    osc.frequency.exponentialRampToValueAtTime(headshot ? 980 : 420, now + 0.09);
    gain.gain.setValueAtTime(this._volScale(headshot ? 0.25 : 0.16), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain).connect(this._out());
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playGrenadeBounce() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.06);
    gain.gain.setValueAtTime(this._volScale(0.14), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain).connect(this._out());
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playExplosion(distanceFactor = 1.0) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const vol = this._volScale(Math.max(0.12, Math.min(1, distanceFactor)));
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + 0.75);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.85 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    src.connect(filter).connect(gain).connect(this._out());
    src.start(now);
    src.stop(now + 0.88);
  }

  playSmokeHiss() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(this._volScale(0.18), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    src.connect(filter).connect(gain).connect(this._out());
    src.start(now);
    src.stop(now + 0.66);
  }

  playFlashbang(intensity = 1.0) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(3100, now);
    gain.gain.setValueAtTime(this._volScale(0.22 * Math.max(0.2, intensity)), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
    osc.connect(gain).connect(this._out());
    osc.start(now);
    osc.stop(now + 1.28);
  }

  playBombBeep(urgent = false) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(urgent ? 2350 : 1950, now);
    gain.gain.setValueAtTime(this._volScale(0.14), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain).connect(this._out());
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playPlantStart() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    [880, 1320].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      gain.gain.setValueAtTime(this._volScale(0.12), now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.06);
      osc.connect(gain).connect(this._out());
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.07);
    });
  }

  playRoundEnd(won) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const notes = won ? [440, 554, 659] : [330, 277, 220];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.11);
      gain.gain.setValueAtTime(this._volScale(0.16), now + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.25);
      osc.connect(gain).connect(this._out());
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.26);
    });
  }

  playBuy() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1180, now + 0.05);
    gain.gain.setValueAtTime(this._volScale(0.14), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain).connect(this._out());
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playCock() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    // Metallic rack pull + bolt snap forward
    [
      { t: 0.0, freq: 720, end: 420, dur: 0.06, g: 0.16 },
      { t: 0.095, freq: 1180, end: 640, dur: 0.075, g: 0.22 },
    ].forEach((step) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(step.freq, now + step.t);
      osc.frequency.exponentialRampToValueAtTime(step.end, now + step.t + step.dur);
      gain.gain.setValueAtTime(this._volScale(step.g), now + step.t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + step.t + step.dur);
      osc.connect(gain).connect(this._out());
      osc.start(now + step.t);
      osc.stop(now + step.t + step.dur + 0.01);

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = step.freq * 2.1;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(this._volScale(step.g * 0.7), now + step.t);
      ng.gain.exponentialRampToValueAtTime(0.001, now + step.t + step.dur);
      src.connect(bp).connect(ng).connect(this._out());
      src.start(now + step.t);
      src.stop(now + step.t + step.dur + 0.01);
    });
  }

  playParachuteOpen() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(420, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + 0.55);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(this._volScale(0.45), now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    src.connect(lp).connect(gain).connect(this._out());
    src.start(now);
    src.stop(now + 0.65);
  }

  playSlide() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(1.15, now);
    bp.frequency.setValueAtTime(920, now);
    bp.frequency.exponentialRampToValueAtTime(220, now + 0.50);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(this._volScale(0.36), now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
    src.connect(bp).connect(gain).connect(this._out());
    src.start(now);
    src.stop(now + 0.56);
  }

  playMedkitHeal() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(this._volScale(0.16), now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.25);
      osc.connect(gain).connect(this._out());
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.27);
    });
  }

  playCoinPickup() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    [1318.5, 1760].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      gain.gain.setValueAtTime(this._volScale(0.15), now + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.14);
      osc.connect(gain).connect(this._out());
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.15);
    });
  }

  playChestOpen() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.18);
    gain.gain.setValueAtTime(this._volScale(0.24), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain).connect(this._out());
    osc.start(now);
    osc.stop(now + 0.24);
  }
}
