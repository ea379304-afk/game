import * as THREE from 'three';
import { SKINS_CATALOG_40 } from './skinsData.js';

const _materialCache = new Map();
const _gloveTexCache = new Map();
const _suitTexCache = new Map();
const _faceTexCache = new Map();
const _bumpTexCache = new Map();
export const ANIMATED_RGB_MATERIALS = new Set();
export const ANIMATED_PULSE_MATERIALS = new Set();
export const ANIMATED_PEARL_MATERIALS = new Set();

export function getClothCreaseBumpTexture(style = 'cloth') {
  if (_bumpTexCache.has(style)) return _bumpTexCache.get(style);
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  const r = seededRand(style === 'armor' ? 313 : style === 'muscle' ? 719 : style === 'cargo' ? 509 : 211);

  if (style === 'armor') {
    // Sleek brushed titanium/composite grain + crisp beveled panel seams
    for (let y = 0; y < 512; y += 2) {
      const sh = 123 + Math.floor(r() * 10);
      ctx.fillStyle = `rgb(${sh},${sh},${sh})`;
      ctx.fillRect(0, y, 512, 1.3);
    }
    ctx.strokeStyle = '#383838';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 464, 464);
    ctx.beginPath();
    ctx.moveTo(0, 180); ctx.lineTo(512, 180);
    ctx.moveTo(0, 340); ctx.lineTo(512, 340);
    ctx.moveTo(170, 24); ctx.lineTo(170, 488);
    ctx.moveTo(342, 24); ctx.lineTo(342, 488);
    ctx.stroke();
  } else if (style === 'muscle') {
    // Subtle anatomical striation & dermal micro-grain for Hulk/Dino
    for (let i = 0; i < 420; i++) {
      const x = r() * 512;
      const y = r() * 512;
      const w = 18 + r() * 56;
      const sh = r() > 0.5 ? 142 : 112;
      ctx.strokeStyle = `rgba(${sh},${sh},${sh},0.22)`;
      ctx.lineWidth = 2.5 + r() * 2.5;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.5, y);
      ctx.quadraticCurveTo(x, y + (r() - 0.5) * 16, x + w * 0.5, y);
      ctx.stroke();
    }
  } else {
    // Realistic woven fabric + diagonal cloth creases & pinched tension folds
    for (let y = 0; y < 512; y += 3) {
      const sh = 124 + Math.floor(r() * 8);
      ctx.fillStyle = `rgb(${sh},${sh},${sh})`;
      ctx.fillRect(0, y, 512, 1.5);
    }
    for (let x = 0; x < 512; x += 4) {
      ctx.fillStyle = 'rgba(0,0,0,0.05)';
      ctx.fillRect(x, 0, 1.5, 512);
    }
    const creaseCount = style === 'cargo' ? 42 : 34;
    for (let i = 0; i < creaseCount; i++) {
      const cx = 40 + r() * 432;
      const cy = 28 + r() * 456;
      const span = 54 + r() * 110;
      const slope = (r() - 0.5) * 34;
      const grad = ctx.createLinearGradient(cx - span, cy - 10, cx - span, cy + 12);
      grad.addColorStop(0, 'rgba(68,68,68,0)');
      grad.addColorStop(0.35, 'rgba(54,54,54,0.65)');
      grad.addColorStop(0.55, 'rgba(196,196,196,0.58)');
      grad.addColorStop(1, 'rgba(128,128,128,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 5 + r() * 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - span * 0.5, cy - slope * 0.5);
      ctx.quadraticCurveTo(cx, cy + slope * 0.35, cx + span * 0.5, cy + slope * 0.5);
      ctx.stroke();
    }
    // Stitched vertical/horizontal tailoring seams
    ctx.strokeStyle = 'rgba(42,42,42,0.55)';
    ctx.setLineDash([7, 4]);
    ctx.lineWidth = 2.2;
    ctx.strokeRect(118, 22, 276, 468);
    ctx.setLineDash([]);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.userData = { sharedTex: true };
  _bumpTexCache.set(style, tex);
  return tex;
}

if (typeof globalThis !== 'undefined' && typeof globalThis.getClothCreaseBumpTexture !== 'function') {
  globalThis.getClothCreaseBumpTexture = getClothCreaseBumpTexture;
}

let _sharedWeaponBumpTex = null;
function getSharedWeaponBumpTexture() {
  if (_sharedWeaponBumpTex) return _sharedWeaponBumpTex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  // Subtle CNC milled horizontal brushing
  const r = seededRand(907);
  for (let y = 0; y < 512; y += 2) {
    const shade = 122 + Math.floor(r() * 14);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 512, 1.4);
  }
  // Tactical grip micro-stippling band
  for (let i = 0; i < 650; i++) {
    const gx = r() * 512;
    const gy = 320 + r() * 170;
    const v = r() > 0.5 ? 148 : 104;
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(gx, gy, 2.2, 2.2);
  }
  // Machined receiver panel grooves & rivet recesses
  ctx.strokeStyle = '#505050';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, 476, 476);
  ctx.beginPath();
  ctx.moveTo(0, 176); ctx.lineTo(512, 176);
  ctx.moveTo(0, 316); ctx.lineTo(512, 316);
  ctx.moveTo(192, 18); ctx.lineTo(192, 316);
  ctx.moveTo(356, 18); ctx.lineTo(356, 316);
  ctx.stroke();
  for (const [rx, ry] of [[38, 38], [176, 38], [208, 38], [340, 38], [372, 38], [474, 38], [38, 298], [474, 298]]) {
    ctx.fillStyle = '#484848';
    ctx.beginPath(); ctx.arc(rx, ry, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a8a8a8';
    ctx.beginPath(); ctx.arc(rx - 1, ry - 1, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.userData = { sharedTex: true };
  _sharedWeaponBumpTex = tex;
  return tex;
}

export function updateAnimatedSkinMaterials(elapsedSec = 0) {
  if (ANIMATED_RGB_MATERIALS.size > 0) {
    const hue = (elapsedSec * 0.34) % 1.0;
    const col = new THREE.Color().setHSL(hue, 0.92, 0.54);
    for (const mat of ANIMATED_RGB_MATERIALS) {
      if (mat && mat.emissive) {
        mat.emissive.copy(col);
      }
    }
  }
  if (ANIMATED_PULSE_MATERIALS.size > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 3.1);
    for (const mat of ANIMATED_PULSE_MATERIALS) {
      if (mat && mat.emissive) {
        const baseI = mat.userData?.baseEmissiveIntensity ?? 0.55;
        mat.emissiveIntensity = baseI * (0.62 + pulse * 0.72);
      }
    }
  }
  if (ANIMATED_PEARL_MATERIALS.size > 0) {
    const hue = (0.52 + 0.45 * Math.sin(elapsedSec * 1.15) + 1) % 1.0;
    const pearlCol = new THREE.Color().setHSL(hue, 0.78, 0.60);
    for (const mat of ANIMATED_PEARL_MATERIALS) {
      if (mat && mat.emissive) {
        mat.emissive.copy(pearlCol);
        mat.emissiveIntensity = 0.24 + 0.14 * Math.sin(elapsedSec * 2.2);
      }
    }
  }
}

function seededRand(seed) {
  let s = (seed * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function createProceduralWeaponMaterial(skinId, isStatTrack = false, statCount = 0) {
  const numericId = Number(skinId) || 0;
  const cacheKey = `${numericId}_${isStatTrack ? 'st' : 'std'}_${isStatTrack ? Math.min(statCount, 99999) : 0}`;
  if (_materialCache.has(cacheKey)) {
    return _materialCache.get(cacheKey);
  }

  const skin = SKINS_CATALOG_40.find((s) => s.id === numericId) || SKINS_CATALOG_40[0];
  const rand = seededRand(numericId * 37 + 13);

  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(1.5, 1.5); // Logical 512x512 coordinate space rendered at crisp 768x768 anti-aliased resolution

  ctx.fillStyle = skin.primary;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = skin.accent;
  ctx.fillStyle = skin.secondary;

  switch (skin.pattern) {
    case 'factory_clean': {
      // Rich brushed gunmetal steel with subtle CNC milled striations & darker bevel recesses
      const fg = ctx.createLinearGradient(0, 0, 512, 512);
      fg.addColorStop(0, '#2a3038');
      fg.addColorStop(0.5, '#353c46');
      fg.addColorStop(1, '#20252c');
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 220; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(0, rand() * 512, 512, 1 + rand() * 2);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 18, 476, 476);
      break;
    }
    case 'hex_desert': {
      const hg = ctx.createLinearGradient(0, 0, 512, 512);
      hg.addColorStop(0, skin.primary);
      hg.addColorStop(1, skin.secondary);
      ctx.fillStyle = hg;
      ctx.fillRect(0, 0, 512, 512);
      const r = 24;
      const dx = r * 1.5;
      const dy = r * Math.sqrt(3);
      for (let col = -1; col < 16; col++) {
        for (let row = -1; row < 14; row++) {
          const cx = col * dx;
          const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);
          const pick = rand();
          ctx.fillStyle = pick > 0.72 ? skin.accent : pick > 0.35 ? skin.secondary : skin.primary;
          ctx.globalAlpha = pick > 0.72 ? 0.45 : 0.75;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            const px = cx + Math.cos(a) * (r - 2);
            const py = cy + Math.sin(a) * (r - 2);
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 0.35;
          ctx.strokeStyle = '#3f2e18';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'stencil_tech': {
      const sg = ctx.createLinearGradient(0, 0, 512, 512);
      sg.addColorStop(0, skin.primary);
      sg.addColorStop(0.5, '#4b5563');
      sg.addColorStop(1, skin.secondary);
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, 512, 512);
      // Fine milled micro-brushed metal streaks (smooth, zero blocky squares)
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(0, rand() * 512, 512, 1.2);
      }
      // Diagonal stencil hazard stripe across upper-mid
      ctx.fillStyle = skin.secondary;
      ctx.fillRect(0, 190, 512, 74);
      ctx.fillStyle = skin.accent;
      for (let x = -80; x < 580; x += 42) {
        ctx.beginPath();
        ctx.moveTo(x, 196);
        ctx.lineTo(x + 20, 196);
        ctx.lineTo(x + 48, 258);
        ctx.lineTo(x + 28, 258);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('SECTOR-09 // MIL-SPEC', 26, 318);
      break;
    }
    case 'fade_metallic': {
      const fade = ctx.createLinearGradient(0, 60, 512, 452);
      fade.addColorStop(0.0, '#fbbf24');
      fade.addColorStop(0.32, '#f97316');
      fade.addColorStop(0.58, '#ec4899');
      fade.addColorStop(0.80, '#8b5cf6');
      fade.addColorStop(1.0, '#38bdf8');
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, 512, 512);
      // Brushed anodized sheen lines
      for (let y = 0; y < 512; y += 3) {
        ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(0, y, 512, 1.5);
      }
      break;
    }
    case 'case_hardened': {
      // Heat-treated steel base + vibrant sapphire blue / violet / burnt gold pools
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, 0, 512, 512);
      const colors = ['#0284c7', '#38bdf8', '#7e22ce', '#f59e0b', '#cbd5e1'];
      for (let i = 0; i < 72; i++) {
        const col = colors[Math.floor(rand() * colors.length)];
        const cx = rand() * 512;
        const cy = rand() * 512;
        const rad = 24 + rand() * 68;
        const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
        g.addColorStop(0, col);
        g.addColorStop(0.7, col);
        g.addColorStop(1, 'rgba(148,163,184,0)');
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'doppler_cosmic': {
      const dg = ctx.createLinearGradient(0, 0, 512, 512);
      dg.addColorStop(0, '#020617');
      dg.addColorStop(0.5, '#0f172a');
      dg.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = dg;
      ctx.fillRect(0, 0, 512, 512);
      for (let w = 0; w < 22; w++) {
        ctx.strokeStyle = w % 3 === 0 ? '#38bdf8' : w % 2 === 0 ? '#2563eb' : '#0284c7';
        ctx.lineWidth = 10 + rand() * 14;
        ctx.globalAlpha = 0.34;
        ctx.beginPath();
        const y0 = w * 26 - 30;
        ctx.moveTo(0, y0);
        ctx.bezierCurveTo(160, y0 + 60 * Math.sin(w), 350, y0 - 60 * Math.cos(w), 512, y0 + 18);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'marble_fade': {
      const mg = ctx.createLinearGradient(0, 0, 512, 512);
      mg.addColorStop(0, '#1d4ed8');
      mg.addColorStop(0.45, '#dc2626');
      mg.addColorStop(1, '#facc15');
      ctx.fillStyle = mg;
      ctx.fillRect(0, 0, 512, 512);
      const bands = ['#dc2626', '#facc15', '#2563eb', '#f97316'];
      for (let i = 0; i < 28; i++) {
        ctx.strokeStyle = bands[i % bands.length];
        ctx.lineWidth = 16 + rand() * 20;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.moveTo(-40, i * 24);
        ctx.bezierCurveTo(140, i * 24 - 80, 360, i * 24 + 90, 552, i * 24 - 20);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'printstream': {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 512, 512);
      // Matte black geometric diagonal split
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(0, 340);
      ctx.lineTo(310, 340);
      ctx.lineTo(390, 260);
      ctx.lineTo(512, 260);
      ctx.lineTo(512, 512);
      ctx.lineTo(0, 512);
      ctx.closePath();
      ctx.fill();
      // Pearlescent holographic ribbon
      const pg = ctx.createLinearGradient(0, 240, 512, 290);
      pg.addColorStop(0, '#38bdf8');
      pg.addColorStop(0.5, '#e879f9');
      pg.addColorStop(1, '#67e8f9');
      ctx.fillStyle = pg;
      ctx.fillRect(0, 248, 512, 10);
      // Signature Printstream X / diamond marks
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      for (const mx of [82, 154, 226]) {
        ctx.beginPath();
        ctx.moveTo(mx - 12, 120 - 12); ctx.lineTo(mx + 12, 120 + 12);
        ctx.moveTo(mx + 12, 120 - 12); ctx.lineTo(mx - 12, 120 + 12);
        ctx.stroke();
      }
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 20px monospace';
      ctx.fillText('XX // PRINTSTREAM', 28, 430);
      break;
    }
    case 'asiimov': {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 512, 512);
      // Charcoal angular wedge
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.moveTo(0, 340);
      ctx.lineTo(260, 180);
      ctx.lineTo(512, 180);
      ctx.lineTo(512, 285);
      ctx.lineTo(210, 440);
      ctx.lineTo(0, 440);
      ctx.closePath();
      ctx.fill();
      // Signature vivid orange Asiimov stripes
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(60, 90);
      ctx.lineTo(310, 90);
      ctx.lineTo(250, 155);
      ctx.lineTo(20, 155);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(280, 315);
      ctx.lineTo(490, 315);
      ctx.lineTo(435, 385);
      ctx.lineTo(225, 385);
      ctx.closePath();
      ctx.fill();
      // Precision circle + crosshair lines
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(380, 125, 28, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'hyper_beast': {
      const hbg = ctx.createLinearGradient(0, 0, 512, 512);
      hbg.addColorStop(0, '#090d1a');
      hbg.addColorStop(0.5, '#3b0764');
      hbg.addColorStop(1, '#083344');
      ctx.fillStyle = hbg;
      ctx.fillRect(0, 0, 512, 512);
      // Neon tentacles & slashes
      const neons = ['#ec4899', '#22d3ee', '#a3e635', '#f97316'];
      for (let i = 0; i < 18; i++) {
        ctx.strokeStyle = neons[i % neons.length];
        ctx.lineWidth = 10 + (i % 4) * 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rand() * 140, rand() * 512);
        ctx.bezierCurveTo(180, rand() * 512, 340, rand() * 512, 512, rand() * 512);
        ctx.stroke();
      }
      // Sharp glowing beast teeth silhouette across center
      ctx.fillStyle = '#f8fafc';
      for (let tx = 80; tx < 420; tx += 46) {
        ctx.beginPath();
        ctx.moveTo(tx, 210);
        ctx.lineTo(tx + 20, 285);
        ctx.lineTo(tx + 38, 210);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#a3e635';
      ctx.beginPath(); ctx.arc(385, 145, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.beginPath(); ctx.ellipse(385, 145, 6, 16, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'galaxy_nebula': {
      const gg = ctx.createRadialGradient(256, 256, 20, 256, 256, 350);
      gg.addColorStop(0, '#4c1d95');
      gg.addColorStop(0.45, '#1e1b4b');
      gg.addColorStop(1, '#04020e');
      ctx.fillStyle = gg;
      ctx.fillRect(0, 0, 512, 512);
      for (let n = 0; n < 18; n++) {
        const cx = rand() * 512;
        const cy = rand() * 512;
        const rad = 50 + rand() * 90;
        const ng = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
        ng.addColorStop(0, n % 2 === 0 ? 'rgba(34,211,238,0.34)' : 'rgba(232,121,249,0.32)');
        ng.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ng;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      // Crisp twinkling stars
      for (let s = 0; s < 140; s++) {
        const sx = rand() * 512;
        const sy = rand() * 512;
        const sr = rand() > 0.85 ? 3 : 1.3;
        ctx.fillStyle = s % 5 === 0 ? '#67e8f9' : '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'hellfire_ember': {
      ctx.fillStyle = '#140303';
      ctx.fillRect(0, 0, 512, 512);
      // Glowing magma fissures
      for (let f = 0; f < 22; f++) {
        let fx = rand() * 512;
        let fy = rand() * 512;
        ctx.shadowColor = '#ff6d00';
        ctx.shadowBlur = 18;
        ctx.strokeStyle = f % 2 === 0 ? '#ff6d00' : '#dc2626';
        ctx.lineWidth = 4 + rand() * 5;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        for (let seg = 0; seg < 6; seg++) {
          fx += (rand() - 0.5) * 95;
          fy += (rand() - 0.5) * 95;
          ctx.lineTo(fx, fy);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      // Floating ember sparks
      for (let e = 0; e < 65; e++) {
        ctx.fillStyle = e % 2 === 0 ? '#fbbf24' : '#fb923c';
        ctx.beginPath();
        ctx.arc(rand() * 512, rand() * 512, 1.5 + rand() * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'cryo_frost': {
      const cg = ctx.createLinearGradient(0, 0, 512, 512);
      cg.addColorStop(0, '#082f49');
      cg.addColorStop(0.55, '#0369a1');
      cg.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 36; i++) {
        const cx = rand() * 512;
        const cy = rand() * 512;
        const sz = 24 + rand() * 52;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(224,242,254,0.65)' : 'rgba(56,189,248,0.42)';
        ctx.beginPath();
        ctx.moveTo(cx, cy - sz);
        ctx.lineTo(cx + sz * 0.45, cy);
        ctx.lineTo(cx, cy + sz * 0.7);
        ctx.lineTo(cx - sz * 0.45, cy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f0f9ff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      break;
    }
    case 'damascus': {
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 0, 512, 512);
      for (let y = -40; y < 560; y += 16) {
        ctx.strokeStyle = (Math.floor(y / 16) % 2 === 0) ? '#e2e8f0' : '#1e293b';
        ctx.lineWidth = 6;
        ctx.beginPath();
        for (let x = 0; x <= 512; x += 16) {
          const wy = y + Math.sin(x * 0.032 + y * 0.02) * 18 + Math.cos(x * 0.07) * 7;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
      break;
    }
    case 'matrix_code': {
      ctx.fillStyle = '#020b05';
      ctx.fillRect(0, 0, 512, 512);
      ctx.font = 'bold 18px monospace';
      for (let x = 10; x < 512; x += 22) {
        const startY = rand() * 240;
        const len = 10 + Math.floor(rand() * 14);
        for (let k = 0; k < len; k++) {
          const py = (startY + k * 20) % 512;
          ctx.fillStyle = k === len - 1 ? '#bbf7d0' : k > len - 4 ? '#4ade80' : '#166534';
          ctx.fillText(rand() > 0.5 ? '1' : '0', x, py);
        }
      }
      break;
    }
    case 'kitsune': {
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(0, 0, 512, 512);
      // Crimson diagonal brush slashes
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(40, 420); ctx.lineTo(460, 90); ctx.stroke();
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(70, 450); ctx.lineTo(480, 125); ctx.stroke();
      // Stylized geometric Kitsune fox mask centered
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(256, 360);
      ctx.lineTo(175, 220);
      ctx.lineTo(192, 130);
      ctx.lineTo(234, 190);
      ctx.lineTo(278, 190);
      ctx.lineTo(320, 130);
      ctx.lineTo(337, 220);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath(); ctx.ellipse(226, 232, 16, 6, 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(286, 232, 16, 6, -0.35, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'void_rift': {
      const vg = ctx.createRadialGradient(256, 256, 18, 256, 256, 340);
      vg.addColorStop(0, '#581c87');
      vg.addColorStop(0.45, '#1e0b36');
      vg.addColorStop(1, '#04020a');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, 512, 512);
      for (let r = 34; r < 300; r += 38) {
        ctx.strokeStyle = r % 76 === 34 ? '#c084fc' : '#7e22ce';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(256, 256, r, rand() * Math.PI, rand() * Math.PI + 3.8);
        ctx.stroke();
      }
      for (let b = 0; b < 7; b++) {
        let bx = 256, by = 256;
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 16;
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        const ang = (b / 7) * Math.PI * 2;
        for (let s = 1; s <= 6; s++) {
          bx += Math.cos(ang + (rand() - 0.5) * 0.7) * 38;
          by += Math.sin(ang + (rand() - 0.5) * 0.7) * 38;
          ctx.lineTo(bx, by);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      break;
    }
    case 'rgb_neon': {
      // Dark carbon chassis + illuminated rainbow neon spectrum rails & chevrons
      const bg = ctx.createLinearGradient(0, 0, 512, 512);
      bg.addColorStop(0, '#070910');
      bg.addColorStop(0.5, '#111827');
      bg.addColorStop(1, '#090b14');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 512);

      // Subtle hex tech grid
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 512; i += 24) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
      }

      // Rainbow spectrum bars
      const spec = ctx.createLinearGradient(0, 0, 512, 0);
      spec.addColorStop(0.0, '#ff1744');
      spec.addColorStop(0.2, '#ffea00');
      spec.addColorStop(0.4, '#00e676');
      spec.addColorStop(0.6, '#00e5ff');
      spec.addColorStop(0.8, '#651fff');
      spec.addColorStop(1.0, '#ff4081');

      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 16;
      ctx.fillStyle = spec;
      ctx.fillRect(0, 110, 512, 20);
      ctx.fillRect(0, 382, 512, 18);

      ctx.strokeStyle = spec;
      ctx.lineWidth = 9;
      for (let x = 28; x < 480; x += 68) {
        ctx.beginPath();
        ctx.moveTo(x, 290);
        ctx.lineTo(x + 28, 224);
        ctx.lineTo(x + 56, 290);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      break;
    }
    case 'dark_storm': {
      // Swirling dark storm cloud vortex + glowing arcane cracks & forked bolts
      const sg = ctx.createRadialGradient(256, 256, 24, 256, 256, 340);
      sg.addColorStop(0, '#1e1b4b');
      sg.addColorStop(0.55, '#090c18');
      sg.addColorStop(1, '#03050b');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, 512, 512);

      for (let c = 0; c < 18; c++) {
        ctx.fillStyle = c % 2 === 0 ? 'rgba(30, 41, 59, 0.34)' : 'rgba(15, 23, 42, 0.42)';
        ctx.beginPath();
        ctx.arc(rand() * 512, rand() * 512, 42 + rand() * 72, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let b = 0; b < 8; b++) {
        let bx = rand() * 512;
        let by = rand() * 140;
        ctx.shadowColor = skin.accent;
        ctx.shadowBlur = 20;
        ctx.strokeStyle = skin.accent;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        for (let seg = 0; seg < 10; seg++) {
          bx += (rand() - 0.5) * 90;
          by += 38 + rand() * 32;
          ctx.lineTo(bx, by);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      break;
    }
    case 'lightning': {
      const grad = ctx.createLinearGradient(0, 0, 512, 512);
      grad.addColorStop(0, skin.primary);
      grad.addColorStop(0.5, skin.secondary);
      grad.addColorStop(1, skin.primary);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      for (let b = 0; b < 9; b++) {
        let bx = rand() * 512;
        let by = (b % 2 === 0) ? 0 : rand() * 200;
        ctx.shadowColor = skin.accent;
        ctx.shadowBlur = 18;
        ctx.strokeStyle = skin.accent;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        for (let seg = 0; seg < 10; seg++) {
          bx += (rand() - 0.5) * 95;
          by += 42 + rand() * 34;
          ctx.lineTo(bx, by);
        }
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      break;
    }
    case 'camo_digital':
    case 'camo_arctic':
    case 'camo_woodland': {
      const cg = ctx.createLinearGradient(0, 0, 512, 512);
      cg.addColorStop(0, skin.primary);
      cg.addColorStop(1, skin.secondary);
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, 512, 512);
      // Smooth organic layered military camo patches (NO blocky pixel squares!)
      const layers = [
        { col: skin.secondary, count: 22, rMin: 36, rMax: 84, alpha: 0.85 },
        { col: 'rgba(10,14,20,0.34)', count: 16, rMin: 24, rMax: 62, alpha: 0.72 },
        { col: skin.accent, count: 12, rMin: 14, rMax: 38, alpha: 0.55 },
      ];
      for (const lay of layers) {
        ctx.fillStyle = lay.col;
        ctx.globalAlpha = lay.alpha;
        for (let i = 0; i < lay.count; i++) {
          const cx = rand() * 512;
          const cy = rand() * 512;
          const rx = lay.rMin + rand() * (lay.rMax - lay.rMin);
          const ry = rx * (0.45 + rand() * 0.45);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rand() * Math.PI);
          ctx.beginPath();
          ctx.moveTo(-rx, 0);
          ctx.bezierCurveTo(-rx, -ry * 1.1, rx * 0.3, -ry * 0.9, rx, -ry * 0.15);
          ctx.bezierCurveTo(rx * 1.1, ry * 0.8, -rx * 0.2, ry * 1.1, -rx, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      // Sleek matte anodized tactical band
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fillRect(0, 224, 512, 40);
      ctx.fillStyle = skin.accent;
      ctx.fillRect(0, 232, 512, 6);
      break;
    }
    case 'carbon':
    case 'grid': {
      const bg = ctx.createLinearGradient(0, 0, 512, 512);
      bg.addColorStop(0, skin.primary);
      bg.addColorStop(0.5, skin.secondary);
      bg.addColorStop(1, skin.primary);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 512);
      // Smooth 2x2 diagonal twill carbon-fiber weave (zero pixelated squares)
      ctx.lineCap = 'round';
      for (let d = -512; d < 1024; d += 12) {
        ctx.strokeStyle = 'rgba(255,255,255,0.075)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(d, 0);
        ctx.lineTo(d + 512, 512);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(d + 6, 0);
        ctx.lineTo(d - 506, 512);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.moveTo(0, 310); ctx.lineTo(512, 160); ctx.lineTo(512, 212); ctx.lineTo(0, 362);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = skin.accent;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(0, 305); ctx.lineTo(512, 155);
      ctx.moveTo(0, 362); ctx.lineTo(512, 212);
      ctx.stroke();
      break;
    }
    case 'tiger':
    case 'stripes':
    case 'racing': {
      const sg = ctx.createLinearGradient(0, 0, 512, 512);
      sg.addColorStop(0, skin.primary);
      sg.addColorStop(0.55, skin.secondary);
      sg.addColorStop(1, skin.primary);
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, 512, 512);
      for (let i = -256; i < 768; i += 40) {
        ctx.strokeStyle = (Math.floor(i / 40) % 2 === 0) ? skin.secondary : skin.accent;
        ctx.lineWidth = skin.pattern === 'racing' ? 14 : 18;
        ctx.beginPath();
        ctx.moveTo(i, 0);
        if (skin.pattern === 'tiger') {
          ctx.bezierCurveTo(i + 55, 160, i - 35, 340, i + 120, 512);
        } else {
          ctx.quadraticCurveTo(i + 65, 256, i + 145, 512);
        }
        ctx.stroke();
      }
      ctx.fillStyle = skin.accent;
      ctx.fillRect(0, 376, 512, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(0, 392, 512, 4);
      break;
    }
    case 'hazard': {
      ctx.fillStyle = skin.primary;
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.16)';
        ctx.fillRect(rand() * 512, rand() * 512, 8 + rand() * 14, 2);
      }
      ctx.fillStyle = skin.secondary;
      ctx.fillRect(0, 290, 512, 222);
      ctx.fillStyle = skin.accent;
      for (let x = -128; x < 640; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 310);
        ctx.lineTo(x + 22, 310);
        ctx.lineTo(x + 64, 480);
        ctx.lineTo(x + 42, 480);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 282, 512, 10);
      break;
    }
    case 'scales': {
      ctx.fillStyle = skin.primary;
      ctx.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 540; y += 32) {
        for (let x = 0; x < 540; x += 32) {
          const ox = (Math.floor(y / 32) % 2) * 16;
          const sg = ctx.createRadialGradient(x + ox, y - 4, 2, x + ox, y, 18);
          sg.addColorStop(0, skin.accent);
          sg.addColorStop(0.55, skin.secondary);
          sg.addColorStop(1, skin.primary);
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(x + ox, y, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = skin.accent;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      break;
    }
    case 'cyber_lines':
    case 'circuit': {
      const grad = ctx.createLinearGradient(0, 0, 512, 512);
      grad.addColorStop(0, skin.primary);
      grad.addColorStop(1, skin.secondary);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = skin.accent;
      ctx.lineWidth = 5;
      for (let i = 0; i < 16; i++) {
        const y = 24 + i * 32;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(140 + (i % 4) * 55, y);
        ctx.lineTo(190 + (i % 4) * 55, y + 22);
        ctx.lineTo(512, y + 22);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(140 + (i % 4) * 55, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'dragon_wave': {
      // Rich Oriental Dragon Illustration with scales, dorsal crests, coiled body, roaring head, whiskers & crashing waves
      const grad = ctx.createLinearGradient(0, 0, 512, 512);
      grad.addColorStop(0, skin.primary);
      grad.addColorStop(0.5, skin.secondary);
      grad.addColorStop(1, skin.primary);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      // Subtle swirling mist & crashing waves at bottom
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 3;
      for (let w = 0; w < 4; w++) {
        ctx.beginPath();
        ctx.moveTo(0, 410 + w * 22);
        ctx.bezierCurveTo(130, 370 + w * 18, 280, 445 + w * 14, 512, 395 + w * 20);
        ctx.stroke();
      }

      // Coiled Dragon Body (layered metallic glow + dorsal spine spikes)
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = skin.accent;
      ctx.shadowBlur = 16;
      ctx.strokeStyle = skin.accent;
      ctx.lineWidth = 30;
      ctx.beginPath();
      ctx.moveTo(30, 365);
      ctx.bezierCurveTo(120, 145, 210, 405, 315, 225);
      ctx.bezierCurveTo(360, 145, 400, 175, 425, 195);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Inner contrasting dragon belly & scale ribs
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(32, 365);
      ctx.bezierCurveTo(122, 148, 212, 405, 315, 226);
      ctx.stroke();

      // Dorsal flame fins along spine
      ctx.fillStyle = skin.accent;
      for (let k = 0; k < 10; k++) {
        const sx = 52 + k * 36;
        const sy = 275 + Math.sin(k * 0.85) * 72;
        ctx.beginPath();
        ctx.moveTo(sx - 8, sy - 10);
        ctx.lineTo(sx + 4, sy - 34);
        ctx.lineTo(sx + 16, sy - 8);
        ctx.closePath();
        ctx.fill();
      }

      // Detailed Roaring Dragon Head (jaw, horns, glowing eye, flowing whiskers)
      ctx.fillStyle = skin.accent;
      ctx.beginPath();
      ctx.moveTo(405, 175);
      ctx.lineTo(465, 142);
      ctx.lineTo(486, 162);
      ctx.lineTo(458, 184);
      ctx.lineTo(482, 206);
      ctx.lineTo(452, 224);
      ctx.lineTo(410, 205);
      ctx.closePath();
      ctx.fill();

      // Dragon Horns & Whiskers
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(426, 160); ctx.quadraticCurveTo(404, 112, 378, 108);
      ctx.moveTo(438, 154); ctx.quadraticCurveTo(428, 105, 405, 92);
      ctx.stroke();
      ctx.strokeStyle = skin.accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(476, 168); ctx.bezierCurveTo(496, 145, 498, 195, 508, 165);
      ctx.moveTo(474, 200); ctx.bezierCurveTo(495, 225, 488, 260, 506, 250);
      ctx.stroke();

      // Piercing Dragon Eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(446, 172, 7, 4.2, -0.35, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'royal_filigree':
    case 'waves': {
      const grad = ctx.createLinearGradient(0, 0, 512, 512);
      grad.addColorStop(0, skin.primary);
      grad.addColorStop(0.55, skin.secondary);
      grad.addColorStop(1, skin.primary);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      for (let i = 0; i < 8; i++) {
        ctx.strokeStyle = i % 2 === 0 ? skin.accent : 'rgba(255,255,255,0.45)';
        ctx.lineWidth = i % 2 === 0 ? 7 : 3;
        ctx.beginPath();
        const y0 = 60 + i * 54;
        ctx.moveTo(0, y0);
        ctx.bezierCurveTo(140, y0 - 65, 340, y0 + 65, 512, y0 - 15);
        ctx.stroke();
      }
      ctx.strokeStyle = skin.accent;
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 18, 476, 476);
      break;
    }
    case 'magma':
    case 'solar_flare':
    case 'eclipse': {
      const rg = ctx.createRadialGradient(256, 256, 20, 256, 256, 280);
      rg.addColorStop(0, skin.accent);
      rg.addColorStop(0.45, skin.secondary);
      rg.addColorStop(1, skin.primary);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = skin.accent;
      ctx.lineWidth = 4;
      for (let i = 0; i < 20; i++) {
        ctx.beginPath();
        ctx.moveTo(rand() * 512, rand() * 512);
        ctx.quadraticCurveTo(rand() * 512, rand() * 512, rand() * 512, rand() * 512);
        ctx.stroke();
      }
      break;
    }
    case 'crystals':
    case 'geometric':
    case 'wings':
    case 'floral_geo': {
      const bg = ctx.createLinearGradient(0, 0, 512, 512);
      bg.addColorStop(0, skin.primary);
      bg.addColorStop(1, skin.secondary);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 32; i++) {
        ctx.fillStyle = i % 3 === 0 ? skin.accent : skin.secondary;
        ctx.globalAlpha = i % 3 === 0 ? 0.72 : 0.85;
        ctx.beginPath();
        const cx = rand() * 512;
        const cy = rand() * 512;
        ctx.moveTo(cx, cy - 48);
        ctx.lineTo(cx + 44, cy + 14);
        ctx.lineTo(cx - 26, cy + 44);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'brushed': {
      // Anisotropic metallic sheen + machined racing pinstripe + tactical bevel grid
      const bg = ctx.createLinearGradient(0, 0, 512, 512);
      bg.addColorStop(0, skin.secondary);
      bg.addColorStop(0.5, skin.primary);
      bg.addColorStop(1, skin.secondary);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
        ctx.fillRect(0, rand() * 512, 512, 1.5);
      }
      ctx.fillStyle = skin.accent;
      ctx.fillRect(0, 170, 512, 16);
      ctx.fillStyle = skin.secondary;
      ctx.fillRect(0, 192, 512, 8);
      ctx.strokeStyle = skin.accent;
      ctx.lineWidth = 3;
      ctx.strokeRect(18, 22, 476, 468);
      break;
    }
    case 'wood_grain': {
      // Rich carved walnut burl + brass inlay band + diamond checkering
      const wg = ctx.createLinearGradient(0, 0, 512, 0);
      wg.addColorStop(0, skin.secondary);
      wg.addColorStop(0.5, skin.primary);
      wg.addColorStop(1, skin.secondary);
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 10) {
        ctx.strokeStyle = y % 20 === 0 ? '#2b1810' : '#a17a58';
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let x = 0; x <= 512; x += 24) {
          const wy = y + Math.sin(x * 0.025 + y * 0.04) * 9;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // Brass & inlaid crest strip
      ctx.fillStyle = skin.accent;
      ctx.fillRect(0, 232, 512, 14);
      ctx.fillStyle = '#26140c';
      ctx.fillRect(0, 246, 512, 6);
      break;
    }
    case 'weathered': {
      // Riveted industrial steel plates + rust streaks + caution trim
      ctx.fillStyle = skin.primary;
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = skin.secondary;
      ctx.fillRect(0, 256, 512, 256);
      for (let i = 0; i < 60; i++) {
        const cx = rand() * 512;
        const cy = rand() * 512;
        const rg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26 + rand() * 36);
        rg.addColorStop(0, skin.accent);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(cx, cy, 48, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#140c08';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, 256); ctx.lineTo(512, 256); ctx.stroke();
      for (let rx = 28; rx < 500; rx += 56) {
        ctx.fillStyle = skin.accent;
        ctx.beginPath(); ctx.arc(rx, 236, 6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(rx, 276, 6, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'engraved': {
      // Ornate gold/bronze scroll filigree over dark metal
      const eg = ctx.createLinearGradient(0, 0, 512, 512);
      eg.addColorStop(0, skin.secondary);
      eg.addColorStop(0.5, skin.primary);
      eg.addColorStop(1, skin.secondary);
      ctx.fillStyle = eg;
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = skin.accent;
      ctx.lineWidth = 4;
      for (let y = 44; y < 500; y += 88) {
        for (let x = 44; x < 500; x += 88) {
          ctx.beginPath();
          ctx.arc(x, y, 28, 0, Math.PI * 1.6);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x + 16, y + 16, 16, Math.PI * 0.5, Math.PI * 2.1);
          ctx.stroke();
        }
      }
      ctx.strokeRect(14, 14, 484, 484);
      break;
    }
    case 'toxic_reactor': {
      const tg = ctx.createLinearGradient(0, 0, 512, 512);
      tg.addColorStop(0, '#040a06');
      tg.addColorStop(0.5, '#0b2915');
      tg.addColorStop(1, '#051209');
      ctx.fillStyle = tg;
      ctx.fillRect(0, 0, 512, 512);
      ctx.shadowColor = '#84cc16';
      ctx.shadowBlur = 18;
      ctx.strokeStyle = '#a3e635';
      ctx.lineWidth = 5;
      for (let i = 0; i < 10; i++) {
        const y = 36 + i * 48;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(180 + (i % 3) * 40, y);
        ctx.lineTo(220 + (i % 3) * 40, y + 20);
        ctx.lineTo(512, y + 20);
        ctx.stroke();
      }
      for (let b = 0; b < 32; b++) {
        ctx.fillStyle = b % 2 === 0 ? '#bef264' : '#22c55e';
        ctx.beginPath();
        ctx.arc(rand() * 512, rand() * 512, 4 + rand() * 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      break;
    }
    case 'holo_prism': {
      const cols = ['#22d3ee', '#e879f9', '#facc15', '#818cf8', '#34d399', '#fb7185'];
      ctx.fillStyle = '#090d1a';
      ctx.fillRect(0, 0, 512, 512);
      const sz = 64;
      for (let y = 0; y < 512; y += sz) {
        for (let x = 0; x < 512; x += sz) {
          const c1 = cols[Math.floor(rand() * cols.length)];
          const c2 = cols[Math.floor(rand() * cols.length)];
          ctx.fillStyle = c1;
          ctx.globalAlpha = 0.72;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sz, y); ctx.lineTo(x + sz * 0.5, y + sz); ctx.closePath(); ctx.fill();
          ctx.fillStyle = c2;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sz * 0.5, y + sz); ctx.lineTo(x, y + sz); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x, y, sz, sz);
        }
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'solar_flare_core': {
      const sg = ctx.createRadialGradient(256, 256, 28, 256, 256, 330);
      sg.addColorStop(0, '#fef08a');
      sg.addColorStop(0.32, '#f97316');
      sg.addColorStop(0.68, '#9a3412');
      sg.addColorStop(1, '#140602');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, 512, 512);
      for (let r = 0; r < 18; r++) {
        ctx.strokeStyle = r % 2 === 0 ? '#fde047' : '#fb923c';
        ctx.lineWidth = 4 + rand() * 5;
        ctx.beginPath();
        const a = (r / 18) * Math.PI * 2;
        ctx.moveTo(256 + Math.cos(a) * 30, 256 + Math.sin(a) * 30);
        ctx.quadraticCurveTo(256 + Math.cos(a + 0.5) * 140, 256 + Math.sin(a + 0.5) * 140, 256 + Math.cos(a - 0.2) * 280, 256 + Math.sin(a - 0.2) * 280);
        ctx.stroke();
      }
      break;
    }
    case 'cyber_samurai': {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, 512, 512);
      // Crimson samurai scales + cyan neon cyber trim
      for (let y = 0; y < 512; y += 34) {
        for (let x = 0; x < 512; x += 34) {
          ctx.fillStyle = ((x + y) % 68 === 0) ? '#7f1d1d' : '#18181b';
          ctx.beginPath(); ctx.arc(x + 17, y + 17, 15, 0, Math.PI); ctx.fill();
        }
      }
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 16;
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(20, 440); ctx.lineTo(480, 70); ctx.stroke();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(45, 470); ctx.lineTo(495, 110); ctx.stroke();
      ctx.shadowBlur = 0;
      break;
    }
    case 'pharaoh_gold': {
      const pg = ctx.createLinearGradient(0, 0, 512, 512);
      pg.addColorStop(0, '#1e1b4b');
      pg.addColorStop(0.5, '#172554');
      pg.addColorStop(1, '#312e81');
      ctx.fillStyle = pg;
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = '#facc15';
      ctx.fillStyle = '#eab308';
      ctx.lineWidth = 5;
      for (let y = 48; y < 480; y += 96) {
        ctx.strokeRect(24, y, 464, 56);
        for (let x = 56; x < 480; x += 64) {
          ctx.beginPath();
          ctx.moveTo(x, y + 10);
          ctx.lineTo(x + 18, y + 28);
          ctx.lineTo(x, y + 46);
          ctx.lineTo(x - 18, y + 28);
          ctx.closePath();
          ctx.fill();
        }
      }
      break;
    }
    case 'aurora_borealis': {
      const ag = ctx.createLinearGradient(0, 0, 512, 512);
      ag.addColorStop(0, '#040b18');
      ag.addColorStop(0.35, '#065f46');
      ag.addColorStop(0.68, '#0284c7');
      ag.addColorStop(1, '#581c87');
      ctx.fillStyle = ag;
      ctx.fillRect(0, 0, 512, 512);
      const ribbons = ['#34d399', '#22d3ee', '#a855f7'];
      for (let r = 0; r < 14; r++) {
        ctx.strokeStyle = ribbons[r % ribbons.length];
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(0, r * 42);
        ctx.bezierCurveTo(160, r * 42 - 70, 340, r * 42 + 80, 512, r * 42 - 15);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (let s = 0; s < 60; s++) {
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(rand() * 512, rand() * 512, 2.5, 2.5);
      }
      break;
    }
    case 'demon_blood': {
      const dg = ctx.createRadialGradient(256, 256, 16, 256, 256, 330);
      dg.addColorStop(0, '#450a0a');
      dg.addColorStop(0.55, '#170306');
      dg.addColorStop(1, '#050102');
      ctx.fillStyle = dg;
      ctx.fillRect(0, 0, 512, 512);
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 18;
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4;
      for (let i = 0; i < 14; i++) {
        const cx = 60 + rand() * 392;
        const cy = 60 + rand() * 392;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 28); ctx.lineTo(cx + 20, cy + 18); ctx.lineTo(cx - 20, cy + 18); ctx.closePath();
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      break;
    }
    case 'koi_wave': {
      const kg = ctx.createLinearGradient(0, 0, 512, 512);
      kg.addColorStop(0, '#071426');
      kg.addColorStop(0.55, '#0c2d4d');
      kg.addColorStop(1, '#040c18');
      ctx.fillStyle = kg;
      ctx.fillRect(0, 0, 512, 512);
      // Swirling ocean wave crests
      for (let w = 0; w < 6; w++) {
        ctx.strokeStyle = w % 2 === 0 ? 'rgba(125,211,252,0.45)' : 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(140 + w * 60, 410 - (w % 2) * 35, 78, Math.PI * 0.85, Math.PI * 2.05);
        ctx.stroke();
      }
      // Draw detailed swimming Koi fish helper
      const drawKoi = (cx, cy, rot, bodyCol, spotCol) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        // Flowing tail fin
        ctx.fillStyle = spotCol;
        ctx.beginPath();
        ctx.moveTo(-64, 0);
        ctx.quadraticCurveTo(-110, -34, -124, -18);
        ctx.quadraticCurveTo(-92, 0, -124, 24);
        ctx.quadraticCurveTo(-105, 36, -64, 0);
        ctx.fill();
        // Side pectoral fins
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath(); ctx.ellipse(-10, -28, 22, 10, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(-10, 28, 22, 10, 0.5, 0, Math.PI * 2); ctx.fill();
        // Sleek tapered Koi body
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.moveTo(64, 0);
        ctx.bezierCurveTo(42, -32, -32, -26, -66, 0);
        ctx.bezierCurveTo(-32, 26, 42, 32, 64, 0);
        ctx.closePath();
        ctx.fill();
        // Koi markings & eyes
        ctx.fillStyle = spotCol;
        ctx.beginPath(); ctx.ellipse(18, -6, 18, 12, 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(-20, 5, 15, 9, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(46, -10, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(46, 10, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      };
      drawKoi(290, 200, -0.32, '#f8fafc', '#fb7185');
      drawKoi(195, 330, 0.42, '#fb923c', '#f8fafc');
      break;
    }
    case 'arctic_wolf': {
      const wg = ctx.createLinearGradient(0, 0, 512, 512);
      wg.addColorStop(0, '#091322');
      wg.addColorStop(0.55, '#162f4d');
      wg.addColorStop(1, '#080e18');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, 512, 512);
      // Aurora ice streaks behind wolf
      ctx.strokeStyle = 'rgba(125,211,252,0.34)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(0, 140); ctx.bezierCurveTo(160, 70, 350, 185, 512, 105);
      ctx.stroke();
      // Crisp Vector Wolf Head & Mane
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(256, 390);
      ctx.lineTo(155, 285);
      ctx.lineTo(132, 210);
      ctx.lineTo(174, 185);
      ctx.lineTo(188, 108); // left ear
      ctx.lineTo(226, 168);
      ctx.lineTo(286, 168);
      ctx.lineTo(324, 108); // right ear
      ctx.lineTo(338, 185);
      ctx.lineTo(380, 210);
      ctx.lineTo(357, 285);
      ctx.closePath();
      ctx.fill();
      // Faceted glacial shadow planes
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(256, 168); ctx.lineTo(256, 390); ctx.lineTo(357, 285); ctx.lineTo(338, 185);
      ctx.closePath();
      ctx.fill();
      // Dark snout + glowing icy cyan eyes
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(256, 265); ctx.lineTo(234, 338); ctx.lineTo(256, 355); ctx.lineTo(278, 338);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.moveTo(195, 224); ctx.lineTo(228, 234); ctx.lineTo(205, 245); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(317, 224); ctx.lineTo(284, 234); ctx.lineTo(307, 245); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
      break;
    }
    case 'music_equalizer': {
      const mg = ctx.createLinearGradient(0, 0, 512, 512);
      mg.addColorStop(0, '#070514');
      mg.addColorStop(0.5, '#1d0b3d');
      mg.addColorStop(1, '#08182e');
      ctx.fillStyle = mg;
      ctx.fillRect(0, 0, 512, 512);
      // Glowing soundwave sine lines across middle
      const waveCols = ['#22d3ee', '#e879f9', '#facc15'];
      waveCols.forEach((col, wi) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let x = 0; x <= 512; x += 10) {
          const y = 256 + Math.sin(x * 0.025 + wi * 1.3) * (46 + wi * 14);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      // Equalizer spectrum bars across lower band
      for (let bx = 18; bx < 494; bx += 22) {
        const h = 36 + Math.abs(Math.sin(bx * 0.045)) * 120;
        const barG = ctx.createLinearGradient(0, 480 - h, 0, 480);
        barG.addColorStop(0, '#22d3ee');
        barG.addColorStop(0.5, '#e879f9');
        barG.addColorStop(1, '#4f46e5');
        ctx.fillStyle = barG;
        ctx.beginPath();
        ctx.roundRect(bx, 480 - h, 14, h, 4);
        ctx.fill();
      }
      // Drawn Vinyl Disc + Crisp Musical Notes (♪ ♫)
      ctx.fillStyle = '#09090b';
      ctx.beginPath(); ctx.arc(140, 145, 76, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 2;
      for (const r of [38, 52, 66]) {
        ctx.beginPath(); ctx.arc(140, 145, r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#e879f9';
      ctx.beginPath(); ctx.arc(140, 145, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.beginPath(); ctx.arc(140, 145, 6, 0, Math.PI * 2); ctx.fill();

      // Painted Musical Notes (beamed pair + eighth note)
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 6;
      // Note heads
      ctx.beginPath(); ctx.ellipse(298, 178, 16, 11, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(364, 162, 16, 11, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(311, 174); ctx.lineTo(311, 96); ctx.lineTo(377, 80); ctx.lineTo(377, 158); ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.ellipse(438, 172, 15, 10, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.beginPath(); ctx.moveTo(450, 168); ctx.lineTo(450, 96); ctx.quadraticCurveTo(476, 112, 468, 134); ctx.stroke();
      ctx.shadowBlur = 0;
      break;
    }
    case 'music_symphony': {
      const sg = ctx.createLinearGradient(0, 0, 512, 512);
      sg.addColorStop(0, '#0f0821');
      sg.addColorStop(0.5, '#2b0f54');
      sg.addColorStop(1, '#120b24');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, 512, 512);
      // Curved golden musical staff lines sweeping across
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 2.6;
      for (let s = 0; s < 5; s++) {
        ctx.beginPath();
        const y0 = 180 + s * 22;
        ctx.moveTo(0, y0 + 25);
        ctx.bezierCurveTo(150, y0 - 45, 350, y0 + 55, 512, y0 - 20);
        ctx.stroke();
      }
      // Golden musical notes along the staff
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 12;
      for (const [nx, ny] of [[110, 210], [185, 178], [260, 232], [345, 198], [420, 164]]) {
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.ellipse(nx, ny, 14, 9.5, -0.35, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.moveTo(nx + 11, ny - 3); ctx.lineTo(nx + 11, ny - 64); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(nx + 11, ny - 64); ctx.quadraticCurveTo(nx + 34, ny - 48, nx + 26, ny - 30); ctx.stroke();
      }
      ctx.shadowBlur = 0;
      break;
    }
    case 'raven_crest': {
      const rg = ctx.createRadialGradient(256, 220, 20, 256, 256, 340);
      rg.addColorStop(0, '#7f1d1d');
      rg.addColorStop(0.45, '#1f0812');
      rg.addColorStop(1, '#07080d');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, 512, 512);
      // Glowing crimson moon behind the Raven
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath(); ctx.arc(256, 220, 108, 0, Math.PI * 2); ctx.fill();
      // Detailed Spread-Winged Raven Silhouette
      ctx.fillStyle = '#05060a';
      ctx.beginPath();
      ctx.moveTo(256, 138); // head crown
      ctx.lineTo(276, 146);
      ctx.lineTo(294, 154); // sharp beak
      ctx.lineTo(274, 166);
      ctx.lineTo(286, 192);
      // Right wing spread
      ctx.lineTo(448, 128);
      ctx.lineTo(422, 164);
      ctx.lineTo(456, 168);
      ctx.lineTo(395, 204);
      ctx.lineTo(426, 214);
      ctx.lineTo(324, 245);
      // Tail feathers
      ctx.lineTo(292, 355);
      ctx.lineTo(256, 336);
      ctx.lineTo(220, 355);
      // Left wing spread
      ctx.lineTo(188, 245);
      ctx.lineTo(86, 214);
      ctx.lineTo(117, 204);
      ctx.lineTo(56, 168);
      ctx.lineTo(90, 164);
      ctx.lineTo(64, 128);
      ctx.lineTo(226, 192);
      ctx.lineTo(240, 152);
      ctx.closePath();
      ctx.fill();
      // Feather silver highlights & fierce eye
      ctx.strokeStyle = 'rgba(248,250,252,0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(220, 200); ctx.lineTo(106, 152);
      ctx.moveTo(292, 200); ctx.lineTo(406, 152);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(266, 152, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RAVEN', 256, 422);
      ctx.textAlign = 'left';
      break;
    }
    case 'kraken_abyss': {
      const kg = ctx.createRadialGradient(256, 190, 18, 256, 256, 340);
      kg.addColorStop(0, '#0e4c5c');
      kg.addColorStop(0.55, '#06202b');
      kg.addColorStop(1, '#02090f');
      ctx.fillStyle = kg;
      ctx.fillRect(0, 0, 512, 512);
      // Sweeping glowing Kraken tentacles
      ctx.lineCap = 'round';
      for (let t = 0; t < 6; t++) {
        const side = t < 3 ? -1 : 1;
        const idx = t % 3;
        ctx.strokeStyle = idx % 2 === 0 ? '#2dd4bf' : '#0ea5e9';
        ctx.lineWidth = 14 - idx * 2.5;
        ctx.beginPath();
        ctx.moveTo(256 + side * 22, 230);
        ctx.bezierCurveTo(
          256 + side * (95 + idx * 45), 270 + idx * 25,
          256 + side * (45 + idx * 65), 375 - idx * 22,
          256 + side * (160 + idx * 32), 455 - idx * 34
        );
        ctx.stroke();
      }
      // Kraken mantle head & glowing abyssal eyes
      ctx.fillStyle = '#0f766e';
      ctx.beginPath();
      ctx.moveTo(256, 86);
      ctx.bezierCurveTo(324, 130, 314, 218, 256, 236);
      ctx.bezierCurveTo(198, 218, 188, 130, 256, 86);
      ctx.fill();
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.ellipse(234, 194, 8, 4.5, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(278, 194, 8, 4.5, -0.3, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'sakura_art': {
      const sg = ctx.createLinearGradient(0, 0, 512, 512);
      sg.addColorStop(0, '#1c0916');
      sg.addColorStop(0.55, '#471232');
      sg.addColorStop(1, '#190814');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, 512, 512);
      // Glowing full moon
      ctx.fillStyle = 'rgba(253, 242, 248, 0.22)';
      ctx.beginPath(); ctx.arc(365, 165, 92, 0, Math.PI * 2); ctx.fill();
      // Gnarled cherry blossom branch sweeping across
      ctx.strokeStyle = '#180710';
      ctx.lineCap = 'round';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(10, 385);
      ctx.bezierCurveTo(150, 310, 255, 225, 470, 135);
      ctx.stroke();
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(185, 290); ctx.quadraticCurveTo(235, 195, 295, 128);
      ctx.moveTo(295, 218); ctx.quadraticCurveTo(365, 255, 445, 245);
      ctx.stroke();
      // Detailed 5-petal Sakura flowers
      const drawBlossom = (bx, by, rad) => {
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.save();
          ctx.translate(bx + Math.cos(a) * rad * 0.55, by + Math.sin(a) * rad * 0.55);
          ctx.rotate(a);
          ctx.fillStyle = p % 2 === 0 ? '#fbcfe8' : '#f9a8d4';
          ctx.beginPath(); ctx.ellipse(0, 0, rad * 0.58, rad * 0.36, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#be185d';
        ctx.beginPath(); ctx.arc(bx, by, rad * 0.22, 0, Math.PI * 2); ctx.fill();
      };
      for (const [bx, by, r] of [
        [115, 325, 22], [195, 272, 28], [268, 175, 26], [308, 128, 22],
        [345, 200, 30], [428, 152, 25], [435, 245, 22], [140, 165, 14], [385, 355, 15],
      ]) {
        drawBlossom(bx, by, r);
      }
      break;
    }
    case 'golden_phoenix': {
      const pg = ctx.createRadialGradient(256, 230, 18, 256, 256, 335);
      pg.addColorStop(0, '#9a3412');
      pg.addColorStop(0.45, '#450a0a');
      pg.addColorStop(1, '#120303');
      ctx.fillStyle = pg;
      ctx.fillRect(0, 0, 512, 512);
      // Outstretched blazing Phoenix wings & feathers
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 18;
      for (const dir of [-1, 1]) {
        for (let f = 0; f < 5; f++) {
          ctx.fillStyle = f % 2 === 0 ? '#fbbf24' : '#f97316';
          ctx.beginPath();
          ctx.moveTo(256 + dir * 18, 225);
          ctx.quadraticCurveTo(
            256 + dir * (110 + f * 22), 115 + f * 26,
            256 + dir * (195 - f * 12), 120 + f * 38
          );
          ctx.quadraticCurveTo(256 + dir * 105, 195 + f * 22, 256 + dir * 18, 245);
          ctx.closePath();
          ctx.fill();
        }
      }
      // Rising Phoenix torso, crest & sweeping tail plumes
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(256, 118);
      ctx.lineTo(274, 156);
      ctx.lineTo(268, 255);
      ctx.lineTo(298, 405);
      ctx.lineTo(256, 355);
      ctx.lineTo(214, 405);
      ctx.lineTo(244, 255);
      ctx.lineTo(238, 156);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      break;
    }
    case 'lightning_zeus': {
      const zg = ctx.createRadialGradient(256, 220, 20, 256, 256, 340);
      zg.addColorStop(0, '#59420a');
      zg.addColorStop(0.55, '#1f1806');
      zg.addColorStop(1, '#090702');
      ctx.fillStyle = zg;
      ctx.fillRect(0, 0, 512, 512);
      // Olympic golden clouds & sun-pillars
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
        ctx.fillRect(40 + i * 78, 0, 24, 512);
      }
      for (let b = 0; b < 8; b++) {
        let bx = 40 + rand() * 432;
        let by = rand() * 100;
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 22;
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        for (let s = 0; s < 9; s++) {
          bx += (rand() - 0.5) * 84;
          by += 45 + rand() * 28;
          ctx.lineTo(bx, by);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#fffbeb';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 5;
      ctx.strokeRect(20, 20, 472, 472);
      break;
    }
    case 'lightning_crimson': {
      const cg = ctx.createLinearGradient(0, 0, 512, 512);
      cg.addColorStop(0, '#140414');
      cg.addColorStop(0.5, '#4c072e');
      cg.addColorStop(1, '#120309');
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, 512, 512);
      // Heartbeat pulse line & crimson capacitor nodes
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 260);
      ctx.lineTo(135, 260); ctx.lineTo(165, 195); ctx.lineTo(195, 325); ctx.lineTo(225, 210); ctx.lineTo(255, 260);
      ctx.lineTo(512, 260);
      ctx.stroke();
      for (let b = 0; b < 9; b++) {
        let bx = rand() * 512;
        let by = rand() * 140;
        ctx.shadowColor = '#ff3d71';
        ctx.shadowBlur = 20;
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        for (let s = 0; s < 9; s++) {
          bx += (rand() - 0.5) * 90;
          by += 40 + rand() * 32;
          ctx.lineTo(bx, by);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffe4e6';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
      break;
    }
    case 'lightning_emerald': {
      const eg = ctx.createLinearGradient(0, 0, 512, 512);
      eg.addColorStop(0, '#031209');
      eg.addColorStop(0.5, '#064e3b');
      eg.addColorStop(1, '#021208');
      ctx.fillStyle = eg;
      ctx.fillRect(0, 0, 512, 512);
      // Bio-hex nodes + vivid emerald lightning
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.22)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const cx = rand() * 512;
        const cy = rand() * 512;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const px = cx + Math.cos(a) * 26;
          const py = cy + Math.sin(a) * 26;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
      for (let b = 0; b < 8; b++) {
        let bx = rand() * 512;
        let by = rand() * 110;
        ctx.shadowColor = '#4ade80';
        ctx.shadowBlur = 18;
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        for (let s = 0; s < 9; s++) {
          bx += (rand() - 0.5) * 90;
          by += 44 + rand() * 28;
          ctx.lineTo(bx, by);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#dcfce7';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
      break;
    }
    case 'lightning_thor': {
      const tg = ctx.createLinearGradient(0, 0, 512, 512);
      tg.addColorStop(0, '#061126');
      tg.addColorStop(0.5, '#13326e');
      tg.addColorStop(1, '#081533');
      ctx.fillStyle = tg;
      ctx.fillRect(0, 0, 512, 512);
      // Norse Mjolnir diamond runes + orbital rings
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.36)';
      ctx.lineWidth = 3.5;
      for (let r = 80; r <= 200; r += 40) {
        ctx.beginPath(); ctx.arc(256, 256, r, 0, Math.PI * 2); ctx.stroke();
      }
      for (let x = 56; x < 480; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 60); ctx.lineTo(x + 14, 88); ctx.lineTo(x, 116); ctx.lineTo(x - 14, 88); ctx.closePath();
        ctx.stroke();
      }
      for (let b = 0; b < 9; b++) {
        let bx = rand() * 512;
        let by = rand() * 120;
        ctx.shadowColor = '#60a5fa';
        ctx.shadowBlur = 22;
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        for (let s = 0; s < 10; s++) {
          bx += (rand() - 0.5) * 85;
          by += 40 + rand() * 30;
          ctx.lineTo(bx, by);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#eff6ff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      break;
    }
    case 'dark_storm_vortex': {
      const vg = ctx.createRadialGradient(256, 256, 12, 256, 256, 330);
      vg.addColorStop(0, '#6d28d9');
      vg.addColorStop(0.35, '#1e1b4b');
      vg.addColorStop(0.75, '#070a14');
      vg.addColorStop(1, '#020308');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, 512, 512);
      // Swirling vortex spiral arms
      for (let arm = 0; arm < 5; arm++) {
        ctx.strokeStyle = arm % 2 === 0 ? '#a855f7' : '#6366f1';
        ctx.lineWidth = 6;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        const baseA = (arm / 5) * Math.PI * 2;
        for (let t = 0; t <= 42; t++) {
          const rad = 14 + t * 5.8;
          const ang = baseA + t * 0.22;
          const px = 256 + Math.cos(ang) * rad;
          const py = 256 + Math.sin(ang) * rad;
          if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (let b = 0; b < 6; b++) {
        let bx = 256, by = 256;
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 16;
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        const a = (b / 6) * Math.PI * 2;
        for (let s = 0; s < 6; s++) {
          bx += Math.cos(a + (rand() - 0.5) * 0.7) * 40;
          by += Math.sin(a + (rand() - 0.5) * 0.7) * 40;
          ctx.lineTo(bx, by);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      break;
    }
    case 'dark_storm_abyss': {
      const ag = ctx.createRadialGradient(256, 256, 28, 256, 256, 340);
      ag.addColorStop(0, '#02040a');
      ag.addColorStop(0.26, '#02040a');
      ag.addColorStop(0.32, '#38bdf8');
      ag.addColorStop(0.55, '#0f172a');
      ag.addColorStop(1, '#02050b');
      ctx.fillStyle = ag;
      ctx.fillRect(0, 0, 512, 512);
      // Abyssal cyan eclipse corona + jagged vertical rifts
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 22;
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(256, 256, 86, 0, Math.PI * 2); ctx.stroke();
      for (let r = 0; r < 6; r++) {
        let rx = 44 + r * 84;
        let ry = 0;
        ctx.strokeStyle = r % 2 === 0 ? '#38bdf8' : '#e0f2fe';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        for (let s = 0; s < 10; s++) {
          rx += (rand() - 0.5) * 32;
          ry += 52;
          ctx.lineTo(rx, ry);
        }
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      break;
    }
    case 'rgb_spectrum': {
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, 512, 512);
      const specCols = ['#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#8b5cf6', '#ec4899'];
      const r = 24;
      const dx = r * 1.5;
      const dy = r * Math.sqrt(3);
      for (let col = 0; col < 15; col++) {
        for (let row = 0; row < 13; row++) {
          const cx = col * dx;
          const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);
          const c = specCols[(col + row) % specCols.length];
          ctx.strokeStyle = c;
          ctx.globalAlpha = 0.58;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            const px = cx + Math.cos(a) * (r - 3);
            const py = cy + Math.sin(a) * (r - 3);
            if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'rgb_omega': {
      ctx.fillStyle = '#05070d';
      ctx.fillRect(0, 0, 512, 512);
      const og = ctx.createLinearGradient(0, 0, 512, 512);
      og.addColorStop(0.0, '#ff1744');
      og.addColorStop(0.25, '#facc15');
      og.addColorStop(0.5, '#10b981');
      og.addColorStop(0.75, '#06b6d4');
      og.addColorStop(1.0, '#d946ef');
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 18;
      ctx.strokeStyle = og;
      ctx.lineWidth = 10;
      for (let r = 46; r <= 230; r += 46) {
        ctx.beginPath();
        ctx.arc(256, 256, r, Math.PI * 0.72, Math.PI * 2.28);
        ctx.stroke();
      }
      ctx.fillStyle = og;
      ctx.fillRect(0, 44, 512, 16);
      ctx.fillRect(0, 452, 512, 16);
      ctx.shadowBlur = 0;
      break;
    }
    case 'music_cosmic': {
      const mcg = ctx.createRadialGradient(256, 256, 24, 256, 256, 350);
      mcg.addColorStop(0, '#4c1d95');
      mcg.addColorStop(0.45, '#1e1b4b');
      mcg.addColorStop(1, '#04060e');
      ctx.fillStyle = mcg;
      ctx.fillRect(0, 0, 512, 512);
      for (let s = 0; s < 90; s++) {
        ctx.fillStyle = s % 3 === 0 ? '#38bdf8' : s % 2 === 0 ? '#f472b6' : '#ffffff';
        ctx.beginPath(); ctx.arc(rand() * 512, rand() * 512, 1.4 + rand() * 2, 0, Math.PI * 2); ctx.fill();
      }
      const mCols = ['#22d3ee', '#e879f9', '#facc15', '#4ade80'];
      for (let w = 0; w < 4; w++) {
        ctx.strokeStyle = mCols[w];
        ctx.lineWidth = 5;
        ctx.beginPath();
        for (let x = 0; x <= 512; x += 12) {
          const y = 256 + Math.sin(x * 0.024 + w * 1.1) * (54 + w * 16);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const nx = 64 + i * 76;
        const ny = 150 + Math.sin(i * 1.4) * 58;
        ctx.fillStyle = mCols[i % 4];
        ctx.beginPath(); ctx.ellipse(nx, ny, 14, 9, -0.35, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(nx + 9, ny - 52, 5, 52);
      }
      break;
    }
    case 'dragon_cyber': {
      ctx.fillStyle = '#070914';
      ctx.fillRect(0, 0, 512, 512);
      // Perspective cyber matrix grid
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.18)';
      ctx.lineWidth = 2;
      for (let g = 0; g < 512; g += 32) {
        ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, 512); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(512, g); ctx.stroke();
      }
      // Neon Cyber Dragon Body & Angular Mecha Head
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 16;
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 24;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(32, 390);
      ctx.bezierCurveTo(130, 140, 240, 410, 340, 210);
      ctx.lineTo(420, 180);
      ctx.stroke();
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(36, 390);
      ctx.bezierCurveTo(130, 145, 240, 410, 340, 210);
      ctx.stroke();
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.moveTo(400, 162); ctx.lineTo(476, 142); ctx.lineTo(492, 174); ctx.lineTo(445, 198); ctx.lineTo(474, 218); ctx.lineTo(416, 216);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath(); ctx.ellipse(446, 170, 8, 4, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      break;
    }
    case 'pass_amber_carbon': {
      ctx.fillStyle = '#14171f';
      ctx.fillRect(0, 0, 512, 512);
      for (let d = -512; d < 1024; d += 14) {
        ctx.strokeStyle = 'rgba(255,255,255,0.075)';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d + 512, 512); ctx.stroke();
      }
      ctx.fillStyle = '#272017';
      ctx.beginPath(); ctx.moveTo(0, 280); ctx.lineTo(512, 140); ctx.lineTo(512, 230); ctx.lineTo(0, 370); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(0, 280); ctx.lineTo(512, 140); ctx.moveTo(0, 370); ctx.lineTo(512, 230); ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('PASSE ELITE // AMBAR', 32, 430);
      break;
    }
    case 'pass_sapphire_graffiti': {
      const sg = ctx.createLinearGradient(0, 0, 512, 512);
      sg.addColorStop(0, '#09142b');
      sg.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, 512, 512);
      // Street graffiti slashes & chevrons
      const gCols = ['#38bdf8', '#f8fafc', '#60a5fa'];
      for (let i = 0; i < 14; i++) {
        ctx.strokeStyle = gCols[i % gCols.length];
        ctx.lineWidth = 8 + (i % 3) * 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rand() * 180, rand() * 512);
        ctx.lineTo(280 + rand() * 220, rand() * 512);
        ctx.stroke();
      }
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('VANDAL // S01', 42, 265);
      break;
    }
    case 'pass_dragon_ruby': {
      ctx.fillStyle = '#1a050a';
      ctx.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 540; y += 34) {
        const ox = (Math.floor(y / 34) % 2) * 18;
        for (let x = -18; x < 540; x += 36) {
          const rg = ctx.createRadialGradient(x + ox, y - 4, 2, x + ox, y, 20);
          rg.addColorStop(0, '#fb7185');
          rg.addColorStop(0.5, '#9f1239');
          rg.addColorStop(1, '#2d060f');
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.arc(x + ox, y, 18, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fda4af';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }
      break;
    }
    case 'pass_cyber_chrome': {
      const cg = ctx.createLinearGradient(0, 0, 512, 512);
      cg.addColorStop(0, '#0b1021');
      cg.addColorStop(0.5, '#334155');
      cg.addColorStop(1, '#0b1021');
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, 512, 512);
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 14;
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 4.5;
      for (let y = 36; y < 480; y += 44) {
        ctx.beginPath();
        ctx.moveTo(0, y); ctx.lineTo(180 + (y % 88), y); ctx.lineTo(220 + (y % 88), y + 20); ctx.lineTo(512, y + 20);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      break;
    }
    case 'pass_imperial_relic': {
      const ig = ctx.createLinearGradient(0, 0, 512, 512);
      ig.addColorStop(0, '#181105');
      ig.addColorStop(0.5, '#4d3209');
      ig.addColorStop(1, '#120c02');
      ctx.fillStyle = ig;
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 5;
      for (let y = 44; y < 480; y += 88) {
        for (let x = 44; x < 480; x += 88) {
          ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 1.6); ctx.stroke();
        }
      }
      // Imperial Crown emblem
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(186, 286); ctx.lineTo(174, 210); ctx.lineTo(216, 246); ctx.lineTo(256, 186);
      ctx.lineTo(296, 246); ctx.lineTo(338, 210); ctx.lineTo(326, 286); ctx.closePath();
      ctx.fill();
      ctx.strokeRect(18, 18, 476, 476);
      break;
    }
    case 'pass_emerald_vortex': {
      const vg = ctx.createRadialGradient(256, 256, 14, 256, 256, 330);
      vg.addColorStop(0, '#34d399');
      vg.addColorStop(0.4, '#065f46');
      vg.addColorStop(1, '#02120b');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, 512, 512);
      for (let arm = 0; arm < 6; arm++) {
        ctx.strokeStyle = arm % 2 === 0 ? '#6ee7b7' : '#10b981';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        const baseA = (arm / 6) * Math.PI * 2;
        for (let t = 0; t <= 40; t++) {
          const rad = 16 + t * 5.8;
          const ang = baseA + t * 0.24;
          const px = 256 + Math.cos(ang) * rad;
          const py = 256 + Math.sin(ang) * rad;
          if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      break;
    }
    case 'pass_apex_raven': {
      const ag = ctx.createRadialGradient(256, 220, 18, 256, 256, 340);
      ag.addColorStop(0, '#881337');
      ag.addColorStop(0.45, '#1f0612');
      ag.addColorStop(1, '#070912');
      ctx.fillStyle = ag;
      ctx.fillRect(0, 0, 512, 512);
      // Golden Apex Halo behind Raven Crest
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 20;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(256, 224, 124, 0, Math.PI * 2); ctx.stroke();
      ctx.shadowBlur = 0;
      // Spread-Winged Golden-Trimmed Apex Raven
      ctx.fillStyle = '#09090b';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(256, 134); ctx.lineTo(294, 152); ctx.lineTo(276, 168); ctx.lineTo(448, 126);
      ctx.lineTo(405, 198); ctx.lineTo(324, 246); ctx.lineTo(294, 360); ctx.lineTo(256, 336);
      ctx.lineTo(218, 360); ctx.lineTo(188, 246); ctx.lineTo(107, 198); ctx.lineTo(64, 126);
      ctx.lineTo(236, 168);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('APEX RAVEN XX', 256, 434);
      ctx.textAlign = 'left';
      break;
    }
    case 'speckle':
    default: {
      const dg = ctx.createLinearGradient(0, 0, 512, 512);
      dg.addColorStop(0, skin.primary);
      dg.addColorStop(0.5, skin.secondary);
      dg.addColorStop(1, skin.primary);
      ctx.fillStyle = dg;
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = i % 3 === 0 ? skin.accent : 'rgba(255,255,255,0.08)';
        ctx.globalAlpha = 0.25;
        ctx.beginPath();
        ctx.arc(rand() * 512, rand() * 512, 1.5 + rand() * 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (numericId > 0) {
        ctx.fillStyle = skin.accent;
        ctx.fillRect(0, 212, 512, 10);
      }
      break;
    }
  }

  ctx.restore();

  // Realism pass: subtle gunmetal panel seams, chamfer highlights & Torx fasteners so skins sit ON the weapon hardware
  if (numericId >= 0) {
    ctx.save();
    ctx.scale(1.5, 1.5);
    ctx.strokeStyle = 'rgba(10, 14, 20, 0.38)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 176); ctx.lineTo(512, 176);
    ctx.moveTo(0, 316); ctx.lineTo(512, 316);
    ctx.moveTo(192, 18); ctx.lineTo(192, 316);
    ctx.moveTo(356, 18); ctx.lineTo(356, 316);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 178.5); ctx.lineTo(512, 178.5);
    ctx.moveTo(0, 318.5); ctx.lineTo(512, 318.5);
    ctx.stroke();

    for (const [rx, ry] of [[38, 38], [176, 38], [208, 38], [340, 38], [372, 38], [474, 38], [38, 298], [474, 298]]) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
      ctx.beginPath(); ctx.arc(rx, ry, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  if (isStatTrack) {
    ctx.fillStyle = '#090b0f';
    ctx.fillRect(30, 30, 240, 74);
    ctx.strokeStyle = '#ff6d00';
    ctx.lineWidth = 4;
    ctx.strokeRect(30, 30, 240, 74);
    ctx.fillStyle = '#ff6d00';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(`ST ${String(statCount).padStart(5, '0')}`, 48, 80);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;

  const isRgb = !!skin.hasRgbEffect;
  const isStorm = !!skin.hasDarkStormEffect;
  const isPulse = !!skin.hasPulseEffect;
  const isPearl = !!(skin.hasPearlescentEffect || skin.hasHoloEffect);
  const hasSpecialGlow = !!(
    skin.hasLightningEffect || isRgb || isStorm || isPulse || isPearl ||
    skin.hasFireEffect || skin.hasIceEffect || skin.hasGalaxyEffect || skin.hasVoidEffect ||
    skin.hasToxicEffect || skin.hasHoloEffect || skin.hasSolarEffect ||
    skin.hasMusicEffect || skin.hasSakuraEffect || skin.hasDragonAuraEffect || skin.hasCyberMatrixEffect
  );

  // Selective emissiveMap mask: ONLY crisp circuit traces, pinstripes & tactical nodes glow — never flood whole gun!
  let emissiveMapTex = null;
  if (hasSpecialGlow) {
    const gCan = document.createElement('canvas');
    gCan.width = 512;
    gCan.height = 512;
    const gCtx = gCan.getContext('2d');
    gCtx.fillStyle = '#000000';
    gCtx.fillRect(0, 0, 512, 512);

    // Pinstripes along receiver panel seams & tactical edges
    gCtx.strokeStyle = isRgb ? '#d8d8d8' : '#b8b8b8';
    gCtx.lineWidth = 4;
    gCtx.beginPath();
    gCtx.moveTo(0, 176); gCtx.lineTo(512, 176);
    gCtx.moveTo(0, 316); gCtx.lineTo(512, 316);
    gCtx.stroke();

    gCtx.strokeStyle = '#909090';
    gCtx.lineWidth = 2.5;
    gCtx.strokeRect(18, 18, 476, 476);

    // Diagonal cyber/energy veins across middle panel (keeps top/bottom metal rich & matte)
    gCtx.strokeStyle = '#ffffff';
    gCtx.lineWidth = 3.2;
    for (let x = 24; x < 480; x += 92) {
      gCtx.beginPath();
      gCtx.moveTo(x, 184);
      gCtx.lineTo(x + 28, 224);
      gCtx.lineTo(x + 56, 224);
      gCtx.lineTo(x + 74, 298);
      gCtx.stroke();
      gCtx.fillStyle = '#e5e5e5';
      gCtx.beginPath();
      gCtx.arc(x + 28, 224, 3.6, 0, Math.PI * 2);
      gCtx.fill();
    }

    emissiveMapTex = new THREE.CanvasTexture(gCan);
    emissiveMapTex.wrapS = THREE.RepeatWrapping;
    emissiveMapTex.wrapT = THREE.RepeatWrapping;
    emissiveMapTex.minFilter = THREE.LinearMipmapLinearFilter;
    emissiveMapTex.magFilter = THREE.LinearFilter;
  }

  const baseEmissiveIntensity = isRgb ? 0.85
    : isStorm ? 0.62
    : skin.hasFireEffect ? 0.78
    : skin.hasVoidEffect ? 0.78
    : skin.hasSolarEffect ? 0.76
    : skin.hasMusicEffect ? 0.68
    : skin.hasDragonAuraEffect ? 0.72
    : skin.hasCyberMatrixEffect ? 0.70
    : skin.hasSakuraEffect ? 0.56
    : skin.hasToxicEffect ? 0.74
    : skin.hasGalaxyEffect ? 0.68
    : skin.hasIceEffect ? 0.62
    : isPulse ? 0.66
    : skin.hasLightningEffect ? 0.60
    : isPearl ? 0.42 : 0;

  const mat = new THREE.MeshStandardMaterial({
    map: texture,
    bumpMap: getSharedWeaponBumpTexture(),
    bumpScale: 0.0042,
    metalness: Math.min(0.92, Math.max(skin.metalness, numericId === 0 ? 0.82 : 0.45)),
    roughness: Math.max(0.18, skin.roughness),
    emissive: hasSpecialGlow ? new THREE.Color(skin.accent) : new THREE.Color(0x000000),
    emissiveMap: emissiveMapTex,
    emissiveIntensity: baseEmissiveIntensity,
  });
  mat.userData.baseEmissiveIntensity = baseEmissiveIntensity;

  if (isRgb) {
    ANIMATED_RGB_MATERIALS.add(mat);
  } else if (isPulse || skin.hasFireEffect || skin.hasGalaxyEffect || skin.hasVoidEffect || skin.hasMusicEffect || skin.hasDragonAuraEffect) {
    ANIMATED_PULSE_MATERIALS.add(mat);
  } else if (isPearl) {
    ANIMATED_PEARL_MATERIALS.add(mat);
  }

  if (_materialCache.size > 140) {
    const firstKey = _materialCache.keys().next().value;
    const oldMat = _materialCache.get(firstKey);
    ANIMATED_RGB_MATERIALS.delete(oldMat);
    ANIMATED_PULSE_MATERIALS.delete(oldMat);
    ANIMATED_PEARL_MATERIALS.delete(oldMat);
    oldMat.map?.dispose();
    oldMat.emissiveMap?.dispose();
    oldMat.dispose();
    _materialCache.delete(firstKey);
  }
  _materialCache.set(cacheKey, mat);
  return mat;
}

export function createStatTrackBadgeTexture(kills = 0) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#090b0f';
  ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = '#ff6d00';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 122, 58);
  ctx.fillStyle = '#ff7b00';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(kills).padStart(5, '0'), 64, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGloveTexture(paletteOrGlove) {
  const primary = paletteOrGlove?.primary || paletteOrGlove?.gloves || '#1e293b';
  const accent = paletteOrGlove?.accent || paletteOrGlove?.gloveAccent || paletteOrGlove?.visor || '#38bdf8';
  const knuckle = paletteOrGlove?.knuckle || '#0f172a';
  const pattern = paletteOrGlove?.pattern || '';
  const isRgb = !!paletteOrGlove?.hasRgbEffect;
  const isStorm = !!paletteOrGlove?.hasDarkStormEffect;
  const key = `${primary}_${accent}_${knuckle}_${pattern}_${isRgb ? 'rgb' : isStorm ? 'storm' : 'std'}`;
  if (_gloveTexCache.has(key)) return _gloveTexCache.get(key);

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 256, 256);

  if (pattern === 'pass_carbon_amber') {
    for (let d = -256; d < 512; d += 12) {
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d + 256, 256); ctx.stroke();
    }
    ctx.fillStyle = knuckle;
    ctx.fillRect(0, 72, 256, 46);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 114, 256, 12);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    for (let x = 28; x < 240; x += 48) {
      ctx.strokeRect(x, 80, 32, 26);
    }
  } else if (pattern === 'pass_cyber_katana') {
    ctx.strokeStyle = 'rgba(34,211,238,0.28)';
    ctx.lineWidth = 2;
    for (let y = 24; y < 240; y += 28) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(140, y); ctx.lineTo(175, y + 18); ctx.lineTo(256, y + 18); ctx.stroke();
    }
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath(); ctx.moveTo(0, 180); ctx.lineTo(256, 40); ctx.lineTo(256, 58); ctx.lineTo(0, 198); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(0, 112, 256, 14);
  } else if (pattern === 'pass_dragon_scale') {
    for (let y = 0; y < 272; y += 22) {
      const ox = (Math.floor(y / 22) % 2) * 14;
      for (let x = -14; x < 272; x += 28) {
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath(); ctx.arc(x + ox, y, 13, 0, Math.PI); ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(0, 116, 256, 12);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    for (let y = 0; y < 256; y += 12) {
      for (let x = 0; x < 256; x += 12) {
        if (((x + y) / 12) % 2 === 0) ctx.fillRect(x, y, 9, 9);
      }
    }

    ctx.fillStyle = knuckle;
    ctx.fillRect(0, 74, 256, 44);
    if (isRgb) {
      const spec = ctx.createLinearGradient(0, 0, 256, 0);
      spec.addColorStop(0, '#ff1744');
      spec.addColorStop(0.25, '#ffea00');
      spec.addColorStop(0.5, '#00e676');
      spec.addColorStop(0.75, '#00e5ff');
      spec.addColorStop(1, '#d500f9');
      ctx.fillStyle = spec;
    } else {
      ctx.fillStyle = accent;
    }
    ctx.fillRect(0, 118, 256, 16);

    if (isStorm) {
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(20, 40); ctx.lineTo(90, 95); ctx.lineTo(65, 145); ctx.lineTo(140, 220);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 16, 240, 224);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.userData = { sharedTex: true };
  _gloveTexCache.set(key, tex);
  return tex;
}

export function createSuitTexture(archetype, palette) {
  const key = `suit_${archetype}_${palette.suit}_${palette.vest}_${palette.helmet}`;
  if (_suitTexCache.has(key)) return _suitTexCache.get(key);

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = palette.suit || '#334155';
  ctx.fillRect(0, 0, 512, 512);

  if (archetype === 'spiderman' || archetype === 'symbiote') {
    const isSym = archetype === 'symbiote';
    if (!isSym) {
      // Classic Red & Blue Spider-Man torso & sleeve panels
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(0, 0, 118, 512);
      ctx.fillRect(394, 0, 118, 512);
      ctx.fillRect(0, 340, 512, 172);
    }
    ctx.strokeStyle = isSym ? 'rgba(255,255,255,0.16)' : '#0f172a';
    ctx.lineWidth = 3;
    for (let y = 0; y <= 512; y += 44) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(256, y + 14, 512, y);
      ctx.stroke();
    }
    for (let x = 0; x <= 512; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    // Chest spider emblem (front center ~ x:256, y:190)
    ctx.fillStyle = isSym ? '#f8fafc' : '#09090b';
    ctx.beginPath();
    ctx.ellipse(256, 195, isSym ? 22 : 14, isSym ? 34 : 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isSym ? '#f8fafc' : '#09090b';
    ctx.lineWidth = isSym ? 7 : 4;
    for (const dir of [-1, 1]) {
      for (let leg = 0; leg < 4; leg++) {
        ctx.beginPath();
        ctx.moveTo(256 + dir * 10, 185 + leg * 8);
        ctx.lineTo(256 + dir * (38 + leg * 8), 160 + leg * 24);
        ctx.stroke();
      }
    }
  } else if (archetype === 'deadpool') {
    // Classic Deadpool Red suit with Black shoulder/side tactical panels
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 110, 512);
    ctx.fillRect(402, 0, 110, 512);
    ctx.fillRect(0, 0, 512, 68);
    // Diagonal chest harness straps
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(140, 40);
    ctx.lineTo(372, 420);
    ctx.moveTo(372, 40);
    ctx.lineTo(140, 420);
    ctx.stroke();
  } else if (archetype === 'batman') {
    // Dark charcoal Kevlar segmented torso armor + subtle diagonal cloth creases
    ctx.fillStyle = '#242933';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#0f1217';
    ctx.lineWidth = 6;
    ctx.strokeRect(128, 92, 256, 162);
    ctx.strokeRect(156, 266, 200, 152);
    ctx.beginPath();
    ctx.moveTo(128, 170); ctx.lineTo(256, 194); ctx.lineTo(384, 170);
    ctx.stroke();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.ellipse(256, 170, 56, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (archetype === 'superman') {
    // Royal blue ribbed kryptonian weave + subtle muscle shading & crimson waist piping
    const sg = ctx.createRadialGradient(256, 185, 24, 256, 210, 210);
    sg.addColorStop(0, 'rgba(96, 165, 250, 0.24)');
    sg.addColorStop(1, 'rgba(15, 23, 42, 0.28)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let x = 0; x < 512; x += 22) ctx.fillRect(x, 0, 3, 512);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 430, 512, 82);
  } else if (archetype === 'ironman') {
    // Precision Mark 85 anodized crimson + titanium gold articulated rib plates
    const ig = ctx.createLinearGradient(0, 60, 0, 460);
    ig.addColorStop(0, '#991b1b');
    ig.addColorStop(0.5, '#b91c1c');
    ig.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = ig;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#f5b719';
    ctx.fillRect(138, 76, 48, 124);
    ctx.fillRect(326, 76, 48, 124);
    ctx.fillRect(166, 286, 180, 30);
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 4;
    ctx.strokeRect(128, 74, 256, 276);
    ctx.beginPath();
    ctx.moveTo(148, 224); ctx.lineTo(364, 224);
    ctx.moveTo(164, 316); ctx.lineTo(348, 316);
    ctx.stroke();
  } else if (archetype === 'flash') {
    // Scarlet Speedforce composite suit with angular golden energy seams
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 4;
    ctx.strokeRect(142, 88, 228, 180);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 260);
    ctx.lineTo(160, 230);
    ctx.lineTo(190, 275);
    ctx.lineTo(320, 245);
    ctx.lineTo(512, 270);
    ctx.stroke();
  } else if (archetype === 'joker') {
    // Purple pinstripe coat with tailored emerald waistcoat & orange satin shirt
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let x = 0; x < 512; x += 18) ctx.fillRect(x, 0, 3, 512);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(184, 72, 144, 360);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(228, 66, 56, 145);
  } else if (archetype === 'saw') {
    // Crisp black tuxedo + white pleated dress shirt V + crimson silk pocket square
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(206, 54);
    ctx.lineTo(306, 54);
    ctx.lineTo(256, 260);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    for (const px of [238, 250, 262, 274]) {
      ctx.beginPath(); ctx.moveTo(px, 60); ctx.lineTo(px, 210); ctx.stroke();
    }
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(318, 148, 36, 18);
  } else if (archetype === 'lacasa') {
    // Iconic crimson coverall jumpsuit with fabric drape pleats, front zipper & chest pockets
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 512, 512);
    // Natural cloth drape shadows down chest & waist
    for (let i = 0; i < 18; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(140 + i * 13, 95);
      ctx.quadraticCurveTo(144 + i * 13, 280, 136 + i * 13, 470);
      ctx.stroke();
    }
    ctx.fillStyle = '#18181b';
    ctx.fillRect(251, 50, 10, 460);
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 4;
    ctx.strokeRect(156, 132, 66, 76);
    ctx.strokeRect(290, 132, 66, 76);
  } else if (archetype === 'mario') {
    // Red sleeves + Blue denim overalls bib with stitching
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(145, 130, 222, 382);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let y = 140; y < 512; y += 16) ctx.fillRect(145, y, 222, 3);
  } else if (archetype === 'chaves') {
    const stripes = ['#d6c3a5', '#5c4028', '#ea580c', '#c2a67d'];
    for (let y = 0, idx = 0; y < 512; y += 36, idx++) {
      ctx.fillStyle = stripes[idx % stripes.length];
      ctx.fillRect(0, y, 512, 36);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(216, 40, 80, 24);
  } else if (archetype === 'hulk') {
    // Rich sculpted muscle shading: pectoral highlight + sternum hollow + rib striations & veins
    const rg = ctx.createRadialGradient(256, 210, 30, 256, 256, 270);
    rg.addColorStop(0, '#4ade80');
    rg.addColorStop(0.55, '#2e7d32');
    rg.addColorStop(1, '#14532d');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 512, 512);
    // Sternum & abdominal shading contour lines
    ctx.strokeStyle = 'rgba(10, 42, 16, 0.42)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(256, 70); ctx.lineTo(256, 430);
    ctx.stroke();
    for (const py of [185, 255, 315, 375]) {
      ctx.beginPath();
      ctx.moveTo(168, py);
      ctx.quadraticCurveTo(256, py + 12, 344, py);
      ctx.stroke();
    }
    // Subtle dark gamma veins
    ctx.strokeStyle = 'rgba(20, 83, 45, 0.45)';
    ctx.lineWidth = 2.5;
    for (const vx of [156, 356]) {
      ctx.beginPath();
      ctx.moveTo(vx, 120); ctx.lineTo(vx + (vx < 256 ? 22 : -22), 205); ctx.lineTo(vx, 280);
      ctx.stroke();
    }
  } else if (archetype === 'pennywise') {
    // Victorian silvery-white pleated clown tunic with vertical metallic folds & crimson piping
    ctx.fillStyle = '#d1d5db';
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 16; x < 512; x += 32) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.fillRect(x, 0, 6, 512);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(x + 8, 0, 5, 512);
    }
    // Crimson Victorian trim down chest and waist flare
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(256, 40);
    ctx.lineTo(256, 500);
    ctx.stroke();
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 442, 512, 16);
  } else if (archetype === 'dinossauro') {
    // Rich emerald-moss reptile scales + dark predator stripes + lighter ribbed belly scutes
    const rand = seededRand(841);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, 512, 512);
    // Darker predator dorsal stripes on sides/back
    ctx.fillStyle = '#052e16';
    for (let y = 30; y < 500; y += 56) {
      ctx.beginPath();
      ctx.ellipse(72, y, 64, 14, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(440, y, 64, 14, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    // Overlapping organic scales
    for (let y = 0; y < 528; y += 22) {
      const off = (Math.floor(y / 22) % 2) * 14;
      for (let x = -14; x < 528; x += 28) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(22, 101, 52, 0.55)' : 'rgba(74, 222, 128, 0.16)';
        ctx.beginPath();
        ctx.arc(x + off, y, 13, 0, Math.PI);
        ctx.fill();
        ctx.strokeStyle = 'rgba(5, 46, 22, 0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    // Ribbed cream/lime belly scutes centered at front (x=256)
    ctx.fillStyle = palette.belly || '#d9f99d';
    ctx.fillRect(190, 90, 132, 400);
    ctx.strokeStyle = '#3f6212';
    ctx.lineWidth = 4;
    for (let y = 104; y < 485; y += 28) {
      ctx.beginPath();
      ctx.moveTo(190, y);
      ctx.quadraticCurveTo(256, y + 10, 322, y);
      ctx.stroke();
    }
  } else if (archetype === 'pedreiro') {
    // Blue work shirt + High-Visibility neon orange reflective safety vest + cement dust
    const rand = seededRand(312);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(0, 0, 512, 512);
    // High-vis orange vest body (torso center)
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(108, 40, 296, 450);
    // Horizontal high-vis silver reflective strips + lime edging
    for (const ry of [200, 330]) {
      ctx.fillStyle = '#bef264';
      ctx.fillRect(108, ry - 6, 296, 38);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(108, ry, 296, 26);
    }
    // Vertical shoulder reflective bands
    for (const rx of [146, 338]) {
      ctx.fillStyle = '#bef264';
      ctx.fillRect(rx - 4, 40, 36, 160);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(rx, 40, 28, 160);
    }
    // Zipper & chest pocket with carpenter pencil
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(252, 80, 8, 410);
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 4;
    ctx.strokeRect(142, 118, 56, 62);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(156, 98, 7, 32);
    // Subtle cement dust smudges
    ctx.fillStyle = 'rgba(226, 232, 240, 0.18)';
    for (let i = 0; i < 26; i++) {
      ctx.beginPath();
      ctx.arc(rand() * 512, rand() * 512, 8 + rand() * 20, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (archetype === 'mecanico') {
    // Navy blue mechanic jumpsuit with zipper, white tee collar, garage patch & oil stains
    const rand = seededRand(517);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 512, 512);
    // Twill workwear texture
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    for (let y = 0; y < 512; y += 8) ctx.fillRect(0, y, 512, 2);
    // White undershirt V at collar
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.moveTo(212, 42);
    ctx.lineTo(300, 42);
    ctx.lineTo(256, 146);
    ctx.closePath();
    ctx.fill();
    // Brass front zipper + pockets
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(252, 144, 8, 360);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.strokeRect(144, 142, 74, 70);
    // Oval mechanic patch ("OFICINA")
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(328, 174, 40, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Realistic motor-oil & grease smudges
    ctx.fillStyle = 'rgba(9, 9, 11, 0.34)';
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      ctx.ellipse(rand() * 512, 140 + rand() * 350, 10 + rand() * 26, 6 + rand() * 14, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (archetype === 'lenhador') {
    // Authentic Red & Black Buffalo Plaid Flannel Shirt
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(15, 15, 18, 0.56)';
    for (let x = 0; x < 512; x += 64) ctx.fillRect(x, 0, 32, 512);
    for (let y = 0; y < 512; y += 64) ctx.fillRect(0, y, 512, 32);
    // Fine woven flannel cross-threads
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let i = 0; i < 512; i += 8) {
      ctx.fillRect(i, 0, 2, 512);
      ctx.fillRect(0, i, 512, 2);
    }
    // Button placket down chest center
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(244, 50, 24, 462);
    ctx.fillStyle = '#e7e5e4';
    for (let by = 92; by < 480; by += 56) {
      ctx.beginPath();
      ctx.arc(256, by, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (archetype === 'homem_de_preto') {
    // Sleek MIB Black Tailored Suit + crisp white dress shirt V + slim black silk tie
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, 512, 512);
    // Subtle dark herringbone weave
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let x = 0; x < 512; x += 12) ctx.fillRect(x, 0, 2, 512);
    // Crisp white dress shirt opening
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(212, 48);
    ctx.lineTo(300, 48);
    ctx.lineTo(256, 286);
    ctx.closePath();
    ctx.fill();
    // Slim black silk tie + silver tie clip
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.moveTo(246, 52);
    ctx.lineTo(266, 52);
    ctx.lineTo(263, 276);
    ctx.lineTo(256, 294);
    ctx.lineTo(249, 276);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(248, 174, 18, 5);
    // Crisp white breast pocket square
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(306, 152, 40, 12);
    // Suit buttons
    ctx.fillStyle = '#27272a';
    for (const by of [315, 375]) {
      ctx.beginPath();
      ctx.arc(256, by, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (archetype === 't800') {
    // Black structured leather biker jacket with metallic silver zipper, chest pocket zip & dark grey shirt V
    ctx.fillStyle = '#0f0f12';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    for (let y = 0; y < 512; y += 16) ctx.fillRect(0, y, 512, 2);
    // Grey undershirt V
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(222, 48);
    ctx.lineTo(290, 48);
    ctx.lineTo(256, 200);
    ctx.closePath();
    ctx.fill();
    // Diagonal metallic silver main zipper + chest zip
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(276, 62);
    ctx.lineTo(246, 480);
    ctx.moveTo(298, 162);
    ctx.lineTo(356, 148);
    ctx.stroke();
    // Snap studs on collar lapels
    ctx.fillStyle = '#e2e8f0';
    for (const [sx, sy] of [[216, 86], [296, 86], [208, 142], [304, 142]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (archetype === 'joker') {
    // Purple longcoat outer + green/orange patterned vest front
    ctx.fillStyle = '#581c87';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(198, 56, 116, 320);
    ctx.fillStyle = '#f97316';
    for (let y = 80; y < 340; y += 36) {
      ctx.fillRect(216, y, 80, 12);
    }
    ctx.fillStyle = '#facc15';
    for (let y = 110; y < 320; y += 52) {
      ctx.beginPath();
      ctx.arc(256, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (archetype === 'deathstroke') {
    // Graphite ballistic base + dark armor paneling + metallic orange accents & cross chest strap
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let y = 0; y < 512; y += 12) ctx.fillRect(0, y, 512, 2);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(120, 72, 272, 180);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(156, 260, 200, 180);
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(130, 32);
    ctx.lineTo(382, 430);
    ctx.stroke();
  } else if (archetype === 'urban_swat') {
    // Authentic SWAT black combat shirt with fabric creases, rolled shirt collar, buttoned storm placket & embroidered unit arm patches
    ctx.fillStyle = '#14171c';
    ctx.fillRect(0, 0, 512, 512);
    // Subtle ripstop weave + diagonal cloth folds
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < 512; y += 5) ctx.fillRect(0, y, 512, 1.2);
    for (let x = 0; x < 512; x += 6) ctx.fillRect(x, 0, 1.2, 512);
    for (let i = 0; i < 16; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(0,0,0,0.45)' : 'rgba(148,163,184,0.08)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(120 + i * 16, 340);
      ctx.quadraticCurveTo(132 + i * 15, 420, 118 + i * 16, 505);
      ctx.stroke();
    }
    // Shirt collar & buttoned front placket
    ctx.fillStyle = '#0c0e12';
    ctx.fillRect(246, 52, 20, 440);
    for (let y = 84; y < 440; y += 44) {
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.arc(256, y, 4, 0, Math.PI * 2); ctx.fill();
    }
    // Breast pocket seams
    for (const px of [146, 294]) {
      ctx.fillStyle = 'rgba(9, 11, 15, 0.55)';
      ctx.fillRect(px, 148, 72, 88);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px, 148, 72, 88);
    }
    // Embroidered SWAT sleeve shield patches
    for (const px of [18, 422]) {
      ctx.fillStyle = '#090b0f';
      ctx.fillRect(px, 108, 72, 88);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(px, 108, 72, 88);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SWAT', px + 36, 132);
      // Wing emblem
      ctx.beginPath();
      ctx.moveTo(px + 12, 154); ctx.lineTo(px + 36, 168); ctx.lineTo(px + 60, 154);
      ctx.lineTo(px + 48, 178); ctx.lineTo(px + 36, 166); ctx.lineTo(px + 24, 178);
      ctx.closePath();
      ctx.fill();
    }
  } else if (archetype === 'desert_nomad') {
    // Desert Tiger-Stripe coat + stitched field pockets + weathered canvas weave
    const rand = seededRand(409);
    ctx.fillStyle = palette.suit || '#785c3a';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 48; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#a16207' : (i % 3 === 1 ? '#451a03' : '#d6b384');
      ctx.globalAlpha = 0.38;
      ctx.beginPath();
      ctx.ellipse(rand() * 512, rand() * 512, 34 + rand() * 54, 8 + rand() * 14, -0.3 + rand() * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Heavy canvas weave
    ctx.fillStyle = 'rgba(0,0,0,0.09)';
    for (let y = 0; y < 512; y += 5) ctx.fillRect(0, y, 512, 1.2);
    // Buttoned field jacket front & double lower utility pockets
    ctx.fillStyle = '#57432a';
    ctx.fillRect(248, 60, 16, 420);
    for (let y = 90; y < 440; y += 64) {
      ctx.fillStyle = '#292524';
      ctx.beginPath(); ctx.arc(256, y, 5, 0, Math.PI * 2); ctx.fill();
    }
    for (const px of [144, 294]) {
      ctx.fillStyle = 'rgba(41, 37, 36, 0.36)';
      ctx.fillRect(px, 286, 74, 96);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px, 286, 74, 96);
      ctx.fillStyle = '#451a03';
      ctx.fillRect(px - 2, 284, 78, 28);
    }
  } else if (archetype === 'cobalt_breacher') {
    // High-tech carbon-kevlar compression combat shirt + cobalt shoulder armor print + glowing seam piping
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#1e293b';
    for (let y = 0; y < 512; y += 8) {
      for (let x = ((y / 8) % 2) * 4; x < 512; x += 8) {
        ctx.fillRect(x, y, 4, 4);
      }
    }
    // Cobalt armored chest & shoulder paneling
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.moveTo(96, 48); ctx.lineTo(416, 48); ctx.lineTo(366, 250); ctx.lineTo(146, 250);
    ctx.closePath(); ctx.fill();
    // Cyan piping seams
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(140, 64); ctx.lineTo(192, 260); ctx.lineTo(192, 460);
    ctx.moveTo(372, 64); ctx.lineTo(320, 260); ctx.lineTo(320, 460);
    ctx.stroke();
    // Stitched forearm/shoulder tactical pockets
    ctx.fillStyle = '#0d47a1';
    ctx.fillRect(18, 114, 72, 86);
    ctx.fillRect(422, 114, 72, 86);
    ctx.strokeStyle = '#80d8ff';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(18, 114, 72, 86);
    ctx.strokeRect(422, 114, 72, 86);
  } else if (archetype === 'rust_enforcer') {
    // Industrial dark foundry leather jacket + burnt-crimson & hazard orange stripes + riveted pockets
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 0, 512, 512);
    const rand = seededRand(777);
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(127, 29, 29, 0.28)' : 'rgba(180, 83, 9, 0.16)';
      ctx.beginPath();
      ctx.arc(rand() * 512, rand() * 512, 16 + rand() * 34, 0, Math.PI * 2);
      ctx.fill();
    }
    // Hazard stripes across upper sleeves & ribs
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 128, 108, 34);
    ctx.fillRect(404, 128, 108, 34);
    ctx.fillStyle = '#f97316';
    for (let x = 8; x < 98; x += 24) {
      ctx.fillRect(x, 134, 12, 22);
      ctx.fillRect(400 + x, 134, 12, 22);
    }
    // Center brass zipper + stitched leather chest pockets
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(256, 56); ctx.lineTo(256, 480); ctx.stroke();
    for (const px of [146, 296]) {
      ctx.fillStyle = '#292524';
      ctx.fillRect(px, 152, 70, 82);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(px, 152, 70, 82);
    }
  } else if (archetype === 'valkyrie_prime') {
    // White titanium aerodynamic flight suit + slate carbon sides + glowing cyan conduits
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 110, 512);
    ctx.fillRect(402, 0, 110, 512);
    ctx.fillRect(184, 280, 144, 232);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(148, 60); ctx.lineTo(256, 210); ctx.lineTo(364, 60);
    ctx.moveTo(256, 210); ctx.lineTo(256, 460);
    ctx.stroke();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.strokeRect(148, 92, 216, 152);
  } else if (archetype === 'oni_samurai') {
    // Crimson cyber-samurai lamellae plates + dark obsidian weave + golden mon filigree
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 60; y < 480; y += 34) {
      ctx.fillStyle = (Math.floor(y / 34) % 2 === 0) ? '#991b1b' : '#7f1d1d';
      ctx.fillRect(112, y, 288, 26);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(112, y, 288, 26);
    }
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(112, 80); ctx.lineTo(112, 460);
    ctx.moveTo(400, 80); ctx.lineTo(400, 460);
    ctx.stroke();
  } else if (archetype === 'phantom_specter') {
    // Matte obsidian stealth jacket + 24k gold embroidered crest & diagonal trim
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let d = -512; d < 1024; d += 14) {
      ctx.fillRect(d, 0, 2, 512);
    }
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(142, 76, 228, 340);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(148, 60); ctx.lineTo(256, 260); ctx.lineTo(364, 60);
    ctx.stroke();
    ctx.strokeRect(156, 110, 200, 220);
  } else {
    // Rich Multi-Tone Tactical Camo Ripstop BDU Shirt (distinct per CT/TR palette, NEVER solid flat color)
    const rand = seededRand((palette.suit || '#334155').charCodeAt(1) * 23 + (palette.vest || '#1e293b').charCodeAt(1) * 7);
    const vestCol = palette.vest || '#1e293b';
    const helmetCol = palette.helmet || '#475569';
    // Organic 3-tone camo blotches across chest, back & sleeves
    for (let i = 0; i < 64; i++) {
      ctx.fillStyle = i % 3 === 0 ? vestCol : (i % 3 === 1 ? helmetCol : 'rgba(15, 23, 42, 0.28)');
      ctx.globalAlpha = i % 3 === 2 ? 0.55 : 0.42;
      ctx.beginPath();
      ctx.ellipse(rand() * 512, rand() * 512, 22 + rand() * 44, 14 + rand() * 26, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Ripstop crosshatch weave
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    for (let y = 0; y < 512; y += 8) ctx.fillRect(0, y, 512, 1.5);
    for (let x = 0; x < 512; x += 8) ctx.fillRect(x, 0, 1.5, 512);
    // Front stitched shirt placket & dual buttoned chest pockets
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(247, 56, 18, 420);
    for (const px of [148, 294]) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
      ctx.fillRect(px, 148, 70, 84);
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px, 148, 70, 84);
      ctx.fillStyle = vestCol;
      ctx.fillRect(px - 2, 146, 74, 24);
    }
    // Sleeve velcro patches & collar seam
    ctx.fillStyle = vestCol;
    ctx.fillRect(18, 108, 72, 92);
    ctx.fillRect(422, 108, 72, 92);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 108, 72, 92);
    ctx.strokeRect(422, 108, 72, 92);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(180, 38, 152, 24);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData = { sharedTex: true };
  _suitTexCache.set(key, tex);
  return tex;
}

export function createPantsTexture(archetype, palette) {
  const key = `pants_${archetype}_${palette.pants}_${palette.suit}`;
  if (_suitTexCache.has(key)) return _suitTexCache.get(key);

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = palette.pants || palette.suit || '#273447';
  ctx.fillRect(0, 0, 256, 256);

  if (archetype === 'spiderman') {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 175, 256, 81);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    for (let y = 180; y < 256; y += 22) ctx.strokeRect(0, y, 256, 22);
  } else if (archetype === 'joker') {
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (let x = 0; x < 256; x += 14) ctx.fillRect(x, 0, 3, 256);
  } else if (archetype === 'hulk') {
    // Torn purple shorts fiber + jagged fringe
    ctx.fillStyle = '#4c1d95';
    for (let i = 0; i < 36; i++) ctx.fillRect((i * 19) % 256, (i * 37) % 240, 20, 8);
  } else if (archetype === 'dinossauro') {
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#052e16';
    for (let y = 16; y < 256; y += 34) {
      ctx.fillRect(0, y, 256, 10);
    }
    for (let y = 0; y < 256; y += 18) {
      for (let x = 0; x < 256; x += 22) {
        ctx.strokeStyle = 'rgba(5, 46, 22, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x + ((y / 18) % 2) * 11, y, 9, 0, Math.PI);
        ctx.stroke();
      }
    }
  } else if (archetype === 'lenhador') {
    // Indigo denim jeans texture
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let y = 0; y < 256; y += 4) ctx.fillRect(0, y, 256, 1.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(64, 96, 128, 48); // subtle worn knee fade
  } else if (archetype === 'pedreiro' || archetype === 'mecanico') {
    ctx.fillStyle = palette.pants || '#475569';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = archetype === 'mecanico' ? 'rgba(9, 9, 11, 0.32)' : 'rgba(226, 232, 240, 0.16)';
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.arc((i * 43) % 256, (i * 71) % 256, 8 + (i % 4) * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (archetype === 'pennywise') {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#94a3b8';
    for (let x = 10; x < 256; x += 24) ctx.fillRect(x, 0, 4, 256);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 236, 256, 12);
  } else if (archetype === 'homem_de_preto') {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.fillRect(126, 0, 4, 256);
  } else if (archetype === 'valkyrie_prime') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(46, 36, 62, 130);
    ctx.fillRect(148, 36, 62, 130);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(124, 0, 8, 256);
  } else if (archetype === 'oni_samurai') {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#991b1b';
    for (let y = 24; y < 220; y += 36) {
      ctx.fillRect(24, y, 208, 18);
    }
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(124, 0, 8, 256);
  } else if (archetype === 'phantom_specter') {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 64, 54, 72);
    ctx.strokeRect(176, 64, 54, 72);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(126, 0, 4, 256);
  } else {
    // Tactical Multi-Tone Camo Ripstop Cargo Pants + Side Cargo Pockets + Knee Reinforcement Seams
    const rand = seededRand((palette.pants || '#273447').charCodeAt(1) * 31 + archetype.length * 13);
    const patchCol = palette.vest || '#1e293b';
    const altCol = palette.suit || '#334155';
    const isDigital = archetype === 'urban_swat';
    const isCobalt = archetype === 'cobalt_breacher';
    const isRust = archetype === 'rust_enforcer';
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = i % 2 === 0 ? patchCol : altCol;
      ctx.globalAlpha = 0.42;
      if (isDigital) {
        ctx.fillRect(Math.floor(rand() * 16) * 16, Math.floor(rand() * 16) * 16, 24, 14);
      } else {
        ctx.beginPath();
        ctx.ellipse(rand() * 256, rand() * 256, 16 + rand() * 26, 10 + rand() * 18, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = 0; y < 256; y += 6) ctx.fillRect(0, y, 256, 1.5);
    // Side cargo pockets on outer thigh wrap
    for (const cx of [32, 176]) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(cx, 72, 48, 64);
      ctx.strokeStyle = isCobalt ? '#38bdf8' : (isRust ? '#ef4444' : 'rgba(255,255,255,0.16)');
      ctx.lineWidth = 2;
      ctx.strokeRect(cx, 72, 48, 64);
      ctx.fillStyle = patchCol;
      ctx.fillRect(cx - 2, 70, 52, 18);
    }
    if (isCobalt || isRust) {
      ctx.fillStyle = isCobalt ? '#2563eb' : '#dc2626';
      ctx.fillRect(124, 0, 6, 256);
    }
    for (const fy of [68, 124, 184]) {
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(0, fy, 256, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(0, fy + 4, 256, 2);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData = { sharedTex: true };
  _suitTexCache.set(key, tex);
  return tex;
}

export function createChavesCapTexture() {
  const key = 'chaves_plaid_cap';
  if (_suitTexCache.has(key)) return _suitTexCache.get(key);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3f6212';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#65a30d';
  for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 14, 256);
  ctx.fillStyle = 'rgba(20, 83, 45, 0.55)';
  for (let y = 0; y < 256; y += 32) ctx.fillRect(0, y, 256, 14);
  ctx.fillStyle = '#fde047';
  for (let x = 22; x < 256; x += 32) ctx.fillRect(x, 0, 2, 256);
  for (let y = 22; y < 256; y += 32) ctx.fillRect(0, y, 256, 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.userData = { sharedTex: true };
  _suitTexCache.set(key, tex);
  return tex;
}

export function createMarioBadgeTexture() {
  const key = 'mario_m_badge';
  if (_suitTexCache.has(key)) return _suitTexCache.get(key);
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 88px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('M', 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData = { sharedTex: true };
  _suitTexCache.set(key, tex);
  return tex;
}

export function createSwatPatchTexture(label = 'SWAT', accent = '#e2e8f0', bg = '#0b0d12') {
  const key = `swat_patch_${label}_${accent}_${bg}`;
  if (_suitTexCache.has(key)) return _suitTexCache.get(key);

  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 160, 192);

  // Shield border
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(16, 16); ctx.lineTo(144, 16);
  ctx.lineTo(144, 118); ctx.quadraticCurveTo(80, 182, 16, 118);
  ctx.closePath();
  ctx.stroke();

  // Upper unit text
  ctx.fillStyle = accent;
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 80, 48);

  // Stylized spread raven/eagle emblem
  ctx.beginPath();
  ctx.moveTo(80, 74);
  ctx.lineTo(128, 92);
  ctx.lineTo(110, 114);
  ctx.lineTo(90, 108);
  ctx.lineTo(80, 146);
  ctx.lineTo(70, 108);
  ctx.lineTo(50, 114);
  ctx.lineTo(32, 92);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData = { sharedTex: true };
  _suitTexCache.set(key, tex);
  return tex;
}

export function createVestPlacardTexture(label = 'SWAT', bg = '#11161d', fg = '#f8fafc') {
  const key = `placard_${label}_${bg}_${fg}`;
  if (_suitTexCache.has(key)) return _suitTexCache.get(key);

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 96);
  // Nylon stitching border
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.setLineDash([6, 4]);
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, 244, 84);
  ctx.setLineDash([]);
  // Crisp tactical stencil label
  ctx.fillStyle = fg;
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 52);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData = { sharedTex: true };
  _suitTexCache.set(key, tex);
  return tex;
}

export function createVestTexture(palette) {
  const key = `vest_v2_${palette.vest}_${palette.helmet}_${palette.visor || ''}`;
  if (_suitTexCache.has(key)) return _suitTexCache.get(key);

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = palette.vest || '#14171c';
  ctx.fillRect(0, 0, 512, 512);

  // Heavy 1000D Cordura ballistic nylon cross-weave
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 0; y < 512; y += 6) ctx.fillRect(0, y, 512, 2);
  for (let x = 0; x < 512; x += 6) ctx.fillRect(x, 0, 2, 512);

  // Horizontal MOLLE webbing PALS loops + vertical bar-tack stitching
  for (let y = 52; y < 480; y += 44) {
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(0, y, 512, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, y + 16, 512, 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    for (let x = 24; x < 512; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 16); ctx.stroke();
    }
  }
  // Upper front & back Velcro loop panels
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fillRect(148, 86, 216, 58);
  ctx.strokeStyle = palette.visor || 'rgba(255,255,255,0.24)';
  ctx.lineWidth = 3;
  ctx.strokeRect(148, 86, 216, 58);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData = { sharedTex: true };
  _suitTexCache.set(key, tex);
  return tex;
}

export function createArchetypeFaceTexture(archetype, palette) {
  const key = `face_v2_${archetype}_${palette.skin || '#d8a682'}_${palette.suit || '#334155'}`;
  if (_faceTexCache.has(key)) return _faceTexCache.get(key);

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Full sphere wrap: u=0.5 (x=256) is dead-center front (-Z), y=256 is equator (eye level)
  const isMaskedFull = archetype === 'spiderman' || archetype === 'symbiote' || archetype === 'deadpool' || archetype === 'deathstroke';
  const isBalaclavaTr = archetype === 'tactical_tr';
  const isSawOrJokerOrItOrDali = archetype === 'saw' || archetype === 'joker' || archetype === 'pennywise' || archetype === 'lacasa';

  let baseTone = palette.skin || '#e0ad88';
  if (isMaskedFull) baseTone = palette.suit || '#dc2626';
  else if (isSawOrJokerOrItOrDali) baseTone = '#f8fafc';
  else if (archetype === 'ironman') baseTone = '#facc15';

  ctx.fillStyle = baseTone;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle cheekbone & temple shading around center front (x=256, y=256)
  if (!isMaskedFull && archetype !== 'ironman') {
    const faceGrad = ctx.createRadialGradient(256, 260, 28, 256, 260, 145);
    faceGrad.addColorStop(0, 'rgba(255,255,255,0.06)');
    faceGrad.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = faceGrad;
    ctx.fillRect(0, 0, 512, 512);
  }

  // Helper to draw crisp symmetrical eyes around (256 +/- 34, 244)
  const drawEyePair = (eyeColor = '#334155', sclera = '#ffffff', angry = false, browCol = '#1c1917') => {
    for (const ex of [224, 288]) {
      // Eye socket shadow
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(ex, 244, 17, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = sclera;
      ctx.beginPath();
      ctx.ellipse(ex, 244, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(ex, 244, 5.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(ex, 244, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Specular catchlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + 1.8, 242, 1.3, 0, Math.PI * 2);
      ctx.fill();

      // Eyebrow
      ctx.strokeStyle = browCol;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (angry) {
        ctx.moveTo(ex - 15, ex < 256 ? 225 : 233);
        ctx.lineTo(ex + 15, ex < 256 ? 233 : 225);
      } else {
        ctx.moveTo(ex - 14, 227);
        ctx.lineTo(ex + 14, 227);
      }
      ctx.stroke();
    }
  };

  if (archetype === 'spiderman' || archetype === 'symbiote') {
    const isSym = archetype === 'symbiote';
    ctx.strokeStyle = isSym ? 'rgba(255,255,255,0.16)' : '#0f172a';
    ctx.lineWidth = 2.5;
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(256, 268);
      ctx.lineTo(256 + Math.cos(ang) * 240, 268 + Math.sin(ang) * 240);
      ctx.stroke();
    }
    for (let r = 34; r <= 170; r += 34) {
      ctx.beginPath();
      ctx.arc(256, 268, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (archetype === 'deadpool') {
    // Classic black eye patches over red mask
    ctx.fillStyle = '#09090b';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(256 + dir * 32, 244, 22, 17, dir * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (archetype === 'deathstroke') {
    // Iconic split orange (right) & black (left) ballistic mask
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(256, 0, 256, 512);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(288, 244, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (isBalaclavaTr) {
    // Tactical TR half-balaclava covering lower face + nose bridge, leaving eyes & brow sharp
    drawEyePair('#334155', '#f8fafc', true, '#1c1917');
    ctx.fillStyle = palette.suit || '#4e342e';
    ctx.fillRect(0, 266, 512, 246);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, 266, 512, 6);
  } else if (archetype === 'pennywise') {
    // Authentic IT Clown greasepaint: chalk white, fiery brows, golden eyes, vertical crimson smile lines & sinister grin
    drawEyePair('#f59e0b', '#fef9c3', true, '#dc2626');
    ctx.strokeStyle = '#dc2626';
    ctx.lineCap = 'round';
    ctx.lineWidth = 9;
    for (const ex of [224, 288]) {
      ctx.beginPath();
      ctx.moveTo(ex, 204);
      ctx.quadraticCurveTo(ex + (ex < 256 ? -4 : 4), 266, ex < 256 ? 232 : 280, 326);
      ctx.stroke();
    }
    // Wide sinister painted crimson smile
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.arc(256, 304, 34, 0.12, Math.PI - 0.12);
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(256, 302, 36, 0.1, Math.PI - 0.1);
    ctx.stroke();
    // Hint of upper teeth inside smile
    ctx.fillStyle = '#fef2f2';
    ctx.fillRect(236, 312, 40, 6);
  } else if (archetype === 'dinossauro') {
    // Reptile scale head skin base (3D snout, teeth, jaw & amber eyes are sculpted on top)
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 22) {
      for (let x = 0; x < 512; x += 24) {
        ctx.strokeStyle = 'rgba(5, 46, 22, 0.48)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x + ((y / 22) % 2) * 12, y, 11, 0, Math.PI);
        ctx.stroke();
      }
    }
  } else if (archetype === 'pedreiro' || archetype === 'mecanico' || archetype === 'lenhador' || archetype === 'homem_de_preto') {
    const isAgent = archetype === 'homem_de_preto';
    const isLumber = archetype === 'lenhador';
    const isMech = archetype === 'mecanico';
    const eyeCol = isLumber ? '#2563eb' : isAgent ? '#1e293b' : '#451a03';
    drawEyePair(eyeCol, '#ffffff', isAgent || isLumber, isLumber ? '#3f2314' : '#1c1917');
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    ctx.fillRect(247, 252, 18, 38);
    ctx.fillStyle = 'rgba(135, 65, 55, 0.55)';
    ctx.fillRect(236, 316, 40, 6);
    if (archetype === 'pedreiro' || isMech) {
      // Stubble beard
      ctx.fillStyle = 'rgba(28, 25, 23, 0.24)';
      ctx.fillRect(190, 294, 132, 74);
    }
    if (isMech) {
      // Workshop grease smudge on left cheek & nose
      ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.beginPath();
      ctx.ellipse(204, 282, 18, 7, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(262, 266, 9, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (isLumber) {
      // Full dark-brown beard base painting under 3D beard
      ctx.fillStyle = '#3f2314';
      ctx.fillRect(172, 288, 168, 110);
    }
  } else if (archetype === 'saw') {
    drawEyePair('#dc2626', '#18181b', true, '#18181b');
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 5;
    for (const cx of [200, 312]) {
      ctx.beginPath();
      for (let a = 0; a < 18; a++) {
        const r = a * 1.15;
        const px = cx + Math.cos(a) * r;
        const py = 286 + Math.sin(a) * r;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 4;
    ctx.strokeRect(228, 322, 56, 22);
  } else if (archetype === 'lacasa') {
    drawEyePair('#1e293b', '#f8fafc', false, '#18181b');
    // Salvador Dali upturned black mustache
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(256, 296);
    ctx.quadraticCurveTo(222, 310, 204, 276);
    ctx.moveTo(256, 296);
    ctx.quadraticCurveTo(290, 310, 308, 276);
    ctx.stroke();
    // Subtle goatee
    ctx.fillStyle = '#111827';
    ctx.fillRect(248, 336, 16, 12);
  } else if (archetype === 't800') {
    // Half-human skin + battle-damaged chrome endoskeleton plate & glowing red cybernetic eye
    drawEyePair('#451a03', '#ffffff', true, '#1c1917');
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(247, 252, 18, 38);
    ctx.fillStyle = 'rgba(135, 65, 55, 0.50)';
    ctx.fillRect(236, 316, 40, 6);
    // Torn flesh edge & metallic chrome skull plate around right eye (x ~ 274..336)
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(290, 246, 36, 32, -0.18, 0, Math.PI * 2);
    ctx.fill();
    const chromeGrad = ctx.createLinearGradient(264, 214, 322, 276);
    chromeGrad.addColorStop(0, '#f8fafc');
    chromeGrad.addColorStop(0.5, '#94a3b8');
    chromeGrad.addColorStop(1, '#475569');
    ctx.fillStyle = chromeGrad;
    ctx.beginPath();
    ctx.ellipse(292, 246, 30, 26, -0.18, 0, Math.PI * 2);
    ctx.fill();
    // Dark socket + bright glowing red cybernetic visor eye
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(288, 244, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff1744';
    ctx.beginPath();
    ctx.arc(288, 244, 6.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (archetype === 'joker') {
    drawEyePair('#16a34a', '#ffffff', true, '#15803d');
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(256, 302, 36, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (archetype === 'mario') {
    drawEyePair('#2563eb', '#ffffff', false, '#292524');
    // Classic bushy Mario mustache
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.ellipse(256, 296, 38, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (archetype === 'chaves') {
    drawEyePair('#451a03', '#ffffff', false, '#451a03');
    ctx.fillStyle = '#9a3412';
    for (const [fx, fy] of [[212, 278], [222, 286], [208, 290], [300, 278], [290, 286], [304, 290]]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(256, 312, 20, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (archetype === 'batman' || archetype === 'flash') {
    // Upper cowl over forehead/eyes + exposed realistic lower jaw & mouth
    ctx.fillStyle = palette.helmet || '#18181b';
    ctx.fillRect(0, 0, 512, 272);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(234, 318);
    ctx.lineTo(278, 318);
    ctx.stroke();
  } else if (archetype !== 'ironman') {
    // Realistic Tactical CT Soldier / Hulk / Superman face
    drawEyePair(
      archetype === 'hulk' ? '#dcfce7' : '#334155',
      '#ffffff',
      archetype === 'hulk' || archetype === 'tactical_ct',
      archetype === 'hulk' ? '#14532d' : '#1c1917'
    );
    // Subtle nose & jawline shadow + natural neutral lips
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    ctx.fillRect(247, 252, 18, 38);
    ctx.fillStyle = archetype === 'hulk' ? '#14532d' : 'rgba(135, 65, 55, 0.55)';
    ctx.fillRect(236, 316, 40, 6);
    if (archetype === 'tactical_ct') {
      // Light tactical jawline stubble for realistic soldier look
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.fillRect(195, 300, 122, 62);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData = { sharedTex: true };
  _faceTexCache.set(key, tex);
  return tex;
}

export function createC4LcdTexture(digitsText = '*******', armed = false) {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 144;
  const ctx = c.getContext('2d');

  // Outer gunmetal bezel frame + corner hex bolts
  ctx.fillStyle = '#11161d';
  ctx.fillRect(0, 0, 384, 144);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 378, 138);
  for (const [bx, by] of [[12, 12], [372, 12], [12, 132], [372, 132]]) {
    ctx.fillStyle = '#64748b';
    ctx.beginPath(); ctx.arc(bx, by, 4, 0, Math.PI * 2); ctx.fill();
  }

  // Backlit LCD window
  const gx = 18;
  const gy = 16;
  const gw = 348;
  const gh = 112;
  const bg = ctx.createLinearGradient(gx, gy, gx, gy + gh);
  if (armed) {
    bg.addColorStop(0, '#450a0a');
    bg.addColorStop(1, '#7f1d1d');
  } else {
    bg.addColorStop(0, '#4d7c0f');
    bg.addColorStop(1, '#84cc16');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeStyle = armed ? '#f87171' : '#1a2e05';
  ctx.lineWidth = 3;
  ctx.strokeRect(gx, gy, gw, gh);

  // Header status bar
  ctx.fillStyle = armed ? 'rgba(0,0,0,0.45)' : 'rgba(20,38,5,0.18)';
  ctx.fillRect(gx + 3, gy + 3, gw - 6, 26);
  ctx.fillStyle = armed ? '#fecaca' : '#0f1f04';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('RAVEN-C4 // MK-IV', gx + 12, gy + 16);
  ctx.textAlign = 'right';
  ctx.fillText(armed ? 'ARMADO!' : 'ATIVAR PIN', gx + gw - 12, gy + 16);

  // 7 crisp individual digit slots so each typed digit is unmistakably readable
  const chars = String(digitsText || '*******').padEnd(7, '_').slice(0, 7).split('');
  const slotW = 40;
  const slotGap = 6;
  const startX = gx + Math.floor((gw - (slotW * 7 + slotGap * 6)) * 0.5);
  const slotY = gy + 38;
  const slotH = 62;
  for (let i = 0; i < 7; i++) {
    const ch = chars[i];
    const entered = ch !== '*' && ch !== '_';
    const sx = startX + i * (slotW + slotGap);
    ctx.fillStyle = armed
      ? 'rgba(239, 68, 68, 0.24)'
      : entered ? 'rgba(20, 38, 5, 0.16)' : 'rgba(20, 38, 5, 0.08)';
    ctx.fillRect(sx, slotY, slotW, slotH);
    ctx.strokeStyle = armed ? 'rgba(254, 202, 202, 0.5)' : 'rgba(20, 38, 5, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx, slotY, slotW, slotH);

    ctx.fillStyle = armed
      ? '#ffffff'
      : entered ? '#091402' : 'rgba(20, 38, 5, 0.42)';
    ctx.font = 'bold 40px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, sx + slotW * 0.5, slotY + slotH * 0.54);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function disposeObject3D(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.userData) obj.userData._disposed = true;
    if (obj.geometry && !obj.userData?.sharedGeo) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m.userData?.sharedMat) continue;
        let isCached = false;
        for (const cached of _materialCache.values()) {
          if (cached === m) {
            isCached = true;
            break;
          }
        }
        if (!isCached) {
          if (m.map && !m.map.userData?.sharedTex && !m.userData?.sharedTex) m.map.dispose();
          if (m.bumpMap && !m.bumpMap.userData?.sharedTex && !m.userData?.sharedTex) m.bumpMap.dispose();
          if (m.emissiveMap && !m.emissiveMap.userData?.sharedTex && !m.userData?.sharedTex) m.emissiveMap.dispose();
          m.dispose();
        }
      }
    }
  });
}
