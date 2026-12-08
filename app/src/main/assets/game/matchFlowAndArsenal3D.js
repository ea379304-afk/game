import * as THREE from 'three';

/**
 * ============================================================================
 * 1. TELA DE CARREGAMENTO ESTILO CS:GO (DIFERENTE A CADA PARTIDA)
 * ============================================================================
 */
export const LOADING_PRESETS = [
  {
    tag: 'OPERAÇÃO ARENA TÁTICA // SETOR A-01',
    bgGradient: 'linear-gradient(135deg, #0d1117 0%, #1b2432 52%, #2c1d14 100%)',
    sceneBgHex: 0x161d28,
    accentColor: '#f0a500',
    stance: 'shoulder_guard',
    cameraPose: { x: 0.15, y: 1.48, z: 3.35 },
    tip: 'Use varandas, telhados e carros para ângulos elevados; compre antes da barreira de 10s cair.',
  },
  {
    tag: 'ASSALTO NOTURNO // ROTA PRINCIPAL',
    bgGradient: 'linear-gradient(125deg, #090d16 0%, #132238 55%, #1d142b 100%)',
    sceneBgHex: 0x0f1a2c,
    accentColor: '#38bdf8',
    stance: 'shoulder_ready',
    cameraPose: { x: 0.55, y: 1.50, z: 3.25 },
    tip: 'Troque para a faca ao flanquear para ganhar mobilidade e use o giro da Butterfly com ritmo.',
  },
  {
    tag: 'CONFRONTO URBANO // BOMBSITES A & B',
    bgGradient: 'linear-gradient(140deg, #14110f 0%, #2b1e16 50%, #18222c 100%)',
    sceneBgHex: 0x201816,
    accentColor: '#fb7185',
    stance: 'shoulder_canted',
    cameraPose: { x: -0.52, y: 1.44, z: 3.30 },
    tip: 'Controle o Meio e as portas duplas; proteja os ângulos durante os 10s iniciais de compra.',
  },
  {
    tag: 'COMPLEXO INDUSTRIAL // ALERTA MÁXIMO',
    bgGradient: 'linear-gradient(130deg, #0e1418 0%, #1c2b33 55%, #2b2312 100%)',
    sceneBgHex: 0x152229,
    accentColor: '#facc15',
    stance: 'shoulder_guard',
    cameraPose: { x: -0.18, y: 1.54, z: 3.45 },
    tip: 'Suba nas rampas e contêineres para ter visão ampla, mas não fique parado no aberto.',
  },
];

let lastLoadingPresetIndex = -1;

export function pickNextLoadingPreset() {
  if (LOADING_PRESETS.length <= 1) return { ...LOADING_PRESETS[0], index: 0 };
  let idx = Math.floor(Math.random() * LOADING_PRESETS.length);
  if (idx === lastLoadingPresetIndex) {
    idx = (idx + 1) % LOADING_PRESETS.length;
  }
  lastLoadingPresetIndex = idx;
  return { ...LOADING_PRESETS[idx], index: idx };
}

/**
 * Posiciona o personagem em pose estilo CS:GO segurando a arma no ombro.
 * Aceita um `rig` (com spine, chest, headGroup, limbs.rightArm, limbs.leftArm) e `weaponObj`.
 */
export function applyShoulderStancePose(rig, weaponObj, stance = 'shoulder_guard', time = 0) {
  if (!rig) return;
  const breath = Math.sin(time * 2.2) * 0.025;

  if (rig.pelvis) {
    rig.pelvis.position.y = 0.89 + breath * 0.06;
    rig.pelvis.rotation.set(0, stance === 'shoulder_canted' ? 0.14 : -0.08, 0);
  }
  if (rig.spine) {
    rig.spine.rotation.set(0.04 + breath * 0.4, stance === 'shoulder_canted' ? -0.14 : 0.06, 0);
  }
  if (rig.chest) {
    rig.chest.rotation.set(0.02, 0, 0);
  }
  if (rig.headGroup) {
    rig.headGroup.rotation.set(-0.04 - breath * 0.35, stance === 'shoulder_canted' ? 0.14 : -0.05, 0);
  }
  if (rig.limbs?.leftLeg) {
    rig.limbs.leftLeg.root.rotation.set(0.06, 0, 0.04);
    rig.limbs.leftLeg.joint.rotation.set(0.10, 0, 0);
  }
  if (rig.limbs?.rightLeg) {
    rig.limbs.rightLeg.root.rotation.set(-0.06, 0, -0.04);
    rig.limbs.rightLeg.joint.rotation.set(0.10, 0, 0);
  }

  const rightArm = rig.limbs?.rightArm;
  const leftArm = rig.limbs?.leftArm;

  // Braço direito erguido apoiando a arma no ombro direito
  if (rightArm) {
    rightArm.root.rotation.set(-1.18 + breath, -0.22, -0.12);
    rightArm.joint.rotation.set(-0.82, 0, 0);
    rightArm.end?.rotation?.set(0, 0, 0);
    rightArm.glove?.setGrip?.(0.92);
  }

  // Braço esquerdo cruzado segurando o guarda-mão / frente da arma
  if (leftArm) {
    leftArm.root.rotation.set(-1.05 + breath, 0.48, 0.25);
    leftArm.joint.rotation.set(-0.75, 0, 0);
    leftArm.end?.rotation?.set(0, 0, 0);
    leftArm.glove?.setGrip?.(0.84);
  }

  // Encaixa a arma apoiada no ombro direito
  if (weaponObj) {
    weaponObj.visible = true;
    const mountParent = rightArm?.handMount || rightArm?.end || rig.chest || rig.root;
    if (weaponObj.parent !== mountParent) {
      mountParent.add(weaponObj);
    }
    weaponObj.position.set(0.02, -0.16, 0.24);
    weaponObj.rotation.set(0.18, Math.PI, stance === 'shoulder_canted' ? -0.22 : -0.08);
  }
}

function _describeSkinLoadingFx(s) {
  if (!s) return 'Acabamento Tático';
  if (s.hasMusicEffect && s.hasRgbEffect) return '🎵 Sinfonia RGB 3D';
  if (s.hasMusicEffect) return '🎵 Notas Musicais 3D';
  if (s.hasDragonAuraEffect && s.hasFireEffect) return '🐉 Aura Fênix 3D';
  if (s.hasDragonAuraEffect) return '🐉 Aura Dragão 3D';
  if (s.hasLightningEffect) return '⚡ Raios Elétricos 3D';
  if (s.hasSakuraEffect) return '🌸 Pétalas Sakura 3D';
  if (s.hasCyberMatrixEffect) return '💠 Matriz Cyber 3D';
  if (s.hasFireEffect) return '🔥 Chamas Vivas 3D';
  if (s.hasIceEffect) return '❄️ Cristal Cryo 3D';
  if (s.hasGalaxyEffect) return '🌌 Nebulosa 3D';
  if (s.hasVoidEffect) return '🌀 Vácuo Cósmico 3D';
  if (s.hasRgbEffect) return '🌈 Pulso RGB 3D';
  return s.desc || 'Pintura de Precisão';
}

/**
 * Cria/atualiza o overlay HTML/CSS da tela de carregamento estilo CS:GO
 * com barra de carregamento na parte de baixo, painéis laterais organizados
 * (Skins, Personagens e Como Jogar) e centro aberto para exibir o operador 3D.
 */
export function createCSLoadingScreenOverlay() {
  let el = document.getElementById('cs-match-loading-overlay');
  if (el) el.remove();

  if (!document.getElementById('cs-match-loading-keyframes')) {
    const st = document.createElement('style');
    st.id = 'cs-match-loading-keyframes';
    st.textContent = `
      @keyframes csLoadSweep {
        0% { transform: translateY(-100%); opacity: 0.0; }
        25% { opacity: 0.55; }
        75% { opacity: 0.55; }
        100% { transform: translateY(100vh); opacity: 0.0; }
      }
      @keyframes csLoadSpin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
      @keyframes csLoadPulse {
        0%, 100% { opacity: 0.45; transform: scale(0.97); }
        50% { opacity: 1; transform: scale(1.03); }
      }
      @keyframes csBarShimmer {
        0% { background-position: 0% 50%; }
        100% { background-position: 200% 50%; }
      }
    `;
    document.head.appendChild(st);
  }

  el = document.createElement('div');
  el.id = 'cs-match-loading-overlay';
  el.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: none;
    flex-direction: column;
    justify-content: space-between;
    pointer-events: auto;
    overflow: hidden;
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    color: #f8fafc;
    background: radial-gradient(circle at 50% 45%, rgba(8,12,20,0.03) 0%, rgba(8,13,22,0.52) 56%, rgba(4,7,12,0.95) 100%);
  `;

  el.innerHTML = `
    <div id="cs-load-tint" style="
      position: absolute;
      inset: 0;
      opacity: 0.36;
      pointer-events: none;
      z-index: 0;
    "></div>

    <div style="
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 0;
      background-image:
        linear-gradient(rgba(56,189,248,0.05) 1px, transparent 1px),
        linear-gradient(90deg, rgba(56,189,248,0.05) 1px, transparent 1px);
      background-size: 40px 40px;
      mask-image: radial-gradient(circle at 50% 48%, rgba(0,0,0,0.92), transparent 82%);
    "></div>

    <div style="
      position: absolute;
      left: 0;
      right: 0;
      height: 110px;
      pointer-events: none;
      z-index: 0;
      background: linear-gradient(180deg, transparent 0%, rgba(240,165,0,0.12) 50%, transparent 100%);
      animation: csLoadSweep 4.2s linear infinite;
    "></div>

    <div style="
      position: relative;
      z-index: 1;
      padding: 16px 26px 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      background: linear-gradient(180deg, rgba(4,7,12,0.92) 0%, rgba(4,7,12,0) 100%);
      border-bottom: 1px solid rgba(255,255,255,0.06);
    ">
      <div style="display:flex;align-items:center;gap:14px;">
        <div style="position:relative;width:52px;height:52px;display:flex;align-items:center;justify-content:center;">
          <div style="position:absolute;inset:-3px;border-radius:14px;border:1.5px dashed rgba(240,165,0,0.65);animation:csLoadSpin 10s linear infinite;"></div>
          <img src="./logo_raven.png" alt="Raven" style="width:46px;height:46px;border-radius:10px;border:1.5px solid rgba(255,255,255,0.28);object-fit:cover;box-shadow:0 4px 16px rgba(0,0,0,0.75);" />
        </div>
        <div>
          <div id="cs-load-tag" style="font-size: 11px; letter-spacing: 2.4px; font-weight: 900; color: #f0a500; text-transform: uppercase;">
            RAVEN // OPERAÇÃO TÁTICA
          </div>
          <div id="cs-load-map" style="font-size: 25px; font-weight: 900; letter-spacing: 1.2px; margin-top: 1px; text-shadow: 0 3px 16px rgba(0,0,0,0.85);">
            CARREGANDO MAPA
          </div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:10px;">
        <div style="
          display:flex;align-items:center;gap:6px;
          padding: 6px 11px;
          border-radius: 6px;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1px;
          background: rgba(16,185,129,0.14);
          border: 1px solid rgba(16,185,129,0.42);
          color: #6ee7b7;
        ">
          <span style="width:7px;height:7px;border-radius:99px;background:#34d399;animation:csLoadPulse 1.4s ease-in-out infinite;"></span>
          SERVIDOR TÁTICO ONLINE
        </div>
        <div id="cs-load-mode" style="
          padding: 7px 14px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 1.5px;
          background: rgba(15,23,42,0.84);
          border: 1px solid rgba(255,255,255,0.24);
          text-transform: uppercase;
        ">COMPETITIVO</div>
      </div>
    </div>

    <div style="
      position: relative;
      z-index: 1;
      flex: 1;
      min-height: 0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 6px 22px;
      gap: 16px;
      pointer-events: none;
    ">
      <!-- Left Panel: Featured Skins -->
      <div style="
        width: clamp(200px, 26vw, 280px);
        max-height: 100%;
        overflow: hidden;
        background: rgba(8, 13, 23, 0.82);
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-left: 3px solid #f0a500;
        border-radius: 10px;
        padding: 11px 12px;
        backdrop-filter: blur(10px);
        box-shadow: 0 14px 34px rgba(0,0,0,0.52);
      ">
        <div style="font-size: 10px; font-weight: 900; letter-spacing: 1.4px; color: #f0a500; margin-bottom: 8px; display:flex; justify-content:space-between;">
          <span>ARSENAL EM DESTAQUE</span>
          <span style="color:#94a3b8;">3D</span>
        </div>
        <div id="cs-load-skins-list" style="display:flex;flex-direction:column;gap:6px;"></div>
      </div>

      <!-- Center intentionally open for 3D shoulder-pose operator -->
      <div style="flex:1;min-width:120px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;padding-bottom:10px;">
        <div style="
          padding: 4px 12px;
          border-radius: 999px;
          background: rgba(8, 13, 23, 0.72);
          border: 1px solid rgba(255,255,255,0.14);
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.6px;
          color: #e2e8f0;
        ">OPERADOR PRONTO PARA IMPLANTAÇÃO</div>
      </div>

      <!-- Right Panel: Featured Characters & How To Play -->
      <div style="
        width: clamp(210px, 27vw, 290px);
        max-height: 100%;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        gap: 8px;
      ">
        <div style="
          background: rgba(8, 13, 23, 0.82);
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-right: 3px solid #38bdf8;
          border-radius: 10px;
          padding: 10px 12px;
          backdrop-filter: blur(10px);
          box-shadow: 0 14px 34px rgba(0,0,0,0.52);
        ">
          <div style="font-size: 10px; font-weight: 900; letter-spacing: 1.4px; color: #38bdf8; margin-bottom: 6px;">
            ESQUADRÃO NA ARENA
          </div>
          <div id="cs-load-agents-list" style="display:flex;flex-direction:column;gap:6px;"></div>
        </div>

        <div style="
          background: rgba(8, 13, 23, 0.84);
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-right: 3px solid #10b981;
          border-radius: 10px;
          padding: 10px 12px;
          backdrop-filter: blur(10px);
          box-shadow: 0 14px 34px rgba(0,0,0,0.52);
        ">
          <div style="font-size: 10px; font-weight: 900; letter-spacing: 1.4px; color: #10b981; margin-bottom: 5px;">
            BRIEFING RÁPIDO
          </div>
          <div style="display:flex;flex-direction:column;gap:4px;font-size:10.5px;line-height:1.35;color:#cbd5e1;">
            <div><strong style="color:#f8fafc;">• Radar Tático:</strong> Detecta inimigos próximos ou em campo de visão direto.</div>
            <div><strong style="color:#f8fafc;">• Sensibilidade Dual:</strong> Ajuste mira 2x, 6x, geral e sem mira nos Ajustes.</div>
            <div><strong style="color:#f8fafc;">• Compra 10s:</strong> Equipe armamento, colete e utilitários antes do portão abrir.</div>
          </div>
        </div>
      </div>
    </div>

    <div style="
      position: relative;
      z-index: 1;
      padding: 14px 26px 20px;
      background: linear-gradient(0deg, rgba(4,7,12,0.97) 0%, rgba(4,7,12,0.78) 72%, rgba(4,7,12,0) 100%);
    ">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 7px;">
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="width:14px;height:14px;border-radius:50%;border:2px solid rgba(240,165,0,0.3);border-top-color:#f0a500;display:inline-block;animation:csLoadSpin 0.85s linear infinite;"></span>
          <span id="cs-load-status" style="font-size: 12px; font-weight: 700; color: #e2e8f0; letter-spacing: 0.4px;">
            Preparando operadores e texturas...
          </span>
        </div>
        <span id="cs-load-percent" style="font-size: 18px; font-weight: 900; color: #f0a500; font-variant-numeric: tabular-nums;">0%</span>
      </div>

      <div style="
        width: 100%;
        height: 10px;
        background: rgba(255,255,255,0.12);
        border: 1px solid rgba(255,255,255,0.12);
        border-radius: 999px;
        overflow: hidden;
        box-shadow: inset 0 1px 4px rgba(0,0,0,0.75);
      ">
        <div id="cs-load-bar-fill" style="
          width: 0%;
          height: 100%;
          background: linear-gradient(90deg, #f59e0b, #fde047, #f59e0b);
          background-size: 200% 100%;
          animation: csBarShimmer 1.6s linear infinite;
          box-shadow: 0 0 14px rgba(240,165,0,0.75);
          transition: width 0.14s ease-out;
        "></div>
      </div>

      <div id="cs-load-tip" style="margin-top: 8px; font-size: 11px; color: #cbd5e1; letter-spacing: 0.2px;"></div>
    </div>
  `;

  document.body.appendChild(el);

  return {
    element: el,
    show(preset, mapName = 'MAPA TÁTICO', modeName = 'PARTIDA', details = {}) {
      const p = preset || pickNextLoadingPreset();
      const tintEl = el.querySelector('#cs-load-tint');
      if (tintEl) tintEl.style.background = p.bgGradient;
      el.style.display = 'flex';

      const tagEl = el.querySelector('#cs-load-tag');
      const mapEl = el.querySelector('#cs-load-map');
      const modeEl = el.querySelector('#cs-load-mode');
      const tipEl = el.querySelector('#cs-load-tip');
      const fillEl = el.querySelector('#cs-load-bar-fill');
      const pctEl = el.querySelector('#cs-load-percent');
      const statusEl = el.querySelector('#cs-load-status');
      const skinsListEl = el.querySelector('#cs-load-skins-list');
      const agentsListEl = el.querySelector('#cs-load-agents-list');

      if (tagEl) {
        tagEl.textContent = p.tag;
        tagEl.style.color = p.accentColor;
      }
      if (mapEl) mapEl.textContent = String(mapName).toUpperCase();
      if (modeEl) modeEl.textContent = String(modeName).toUpperCase();
      if (tipEl) tipEl.textContent = `DICA TÁTICA: ${p.tip}`;
      if (fillEl) {
        fillEl.style.width = '0%';
        fillEl.style.background = `linear-gradient(90deg, ${p.accentColor}, #ffffff, ${p.accentColor})`;
        fillEl.style.backgroundSize = '200% 100%';
      }
      if (pctEl) {
        pctEl.textContent = '0%';
        pctEl.style.color = p.accentColor;
      }
      if (statusEl) {
        statusEl.textContent = details.statusText || 'Preparando operadores e texturas...';
      }

      if (skinsListEl) {
        const skins = Array.isArray(details.featuredSkins) ? details.featuredSkins.slice(0, 3) : [];
        skinsListEl.innerHTML = skins.length
          ? skins.map((s) => `
              <div style="display:flex;align-items:center;gap:8px;padding:6px 7px;border-radius:7px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);">
                <div style="width:14px;height:30px;border-radius:4px;flex-shrink:0;background:linear-gradient(180deg,${s.primary || '#1e293b'},${s.secondary || '#334155'},${s.accent || p.accentColor});border:1px solid rgba(255,255,255,0.22);"></div>
                <div style="min-width:0;flex:1;">
                  <div style="font-size:11px;font-weight:900;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${s.name || 'Skin Tática'}</div>
                  <div style="font-size:9.5px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${_describeSkinLoadingFx(s)}</div>
                </div>
              </div>
            `).join('')
          : `<div style="font-size:10.5px;color:#94a3b8;">Personalize armas e facas com efeitos 3D na Loja.</div>`;
      }

      if (agentsListEl) {
        const agents = Array.isArray(details.featuredAgents) ? details.featuredAgents.slice(0, 2) : [];
        agentsListEl.innerHTML = agents.length
          ? agents.map((ag) => {
              const pal = ag.palette || {};
              const sideColor = ag.side === 'CT' ? '#38bdf8' : '#f59e0b';
              return `
                <div style="display:flex;align-items:center;gap:8px;padding:6px 7px;border-radius:7px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);">
                  <div style="width:26px;height:26px;border-radius:6px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:900;background:${pal.suit || '#1e293b'};border:1.5px solid ${pal.visor || sideColor};color:${sideColor};">${ag.side || 'OP'}</div>
                  <div style="min-width:0;flex:1;">
                    <div style="font-size:11px;font-weight:900;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ag.name || 'Operador'}</div>
                    <div style="font-size:9.5px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ag.desc || 'Agente especial Raven'}</div>
                  </div>
                </div>
              `;
            }).join('')
          : `<div style="font-size:10.5px;color:#94a3b8;">Escolha entre CT e TR nas configurações da partida.</div>`;
      }
    },
    setProgress(progress01, statusText) {
      const pct = Math.round(THREE.MathUtils.clamp(progress01, 0, 1) * 100);
      const fillEl = el.querySelector('#cs-load-bar-fill');
      const pctEl = el.querySelector('#cs-load-percent');
      const statusEl = el.querySelector('#cs-load-status');
      if (fillEl) fillEl.style.width = `${pct}%`;
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (statusEl && statusText) statusEl.textContent = statusText;
    },
    hide() {
      el.style.display = 'none';
    },
  };
}

/**
 * ============================================================================
 * 2. BARREIRA RETANGULAR DE PRÉ-PARTIDA (10 SEGUNDOS PARA COMPRAR)
 * ============================================================================
 */
export function createPreMatchRectangularBarrier({
  minX = -5,
  maxX = 5,
  minZ = -5,
  maxZ = 5,
  x = null,
  z = null,
  width = null,
  depth = null,
  height = 2.35,
  wallThickness = 0.28,
  y = 0,
  durationSeconds = 10,
  color = 0x00e5ff,
} = {}) {
  let bx0 = minX;
  let bx1 = maxX;
  let bz0 = minZ;
  let bz1 = maxZ;
  if (x !== null && z !== null && width !== null && depth !== null) {
    bx0 = x - width / 2;
    bx1 = x + width / 2;
    bz0 = z - depth / 2;
    bz1 = z + depth / 2;
  }
  const cx = (bx0 + bx1) * 0.5;
  const cz = (bz0 + bz1) * 0.5;
  const spanX = Math.max(3.6, bx1 - bx0);
  const spanZ = Math.max(3.6, bz1 - bz0);
  const hx = spanX * 0.5;
  const hz = spanZ * 0.5;
  const t = Math.max(0.18, wallThickness);

  const group = new THREE.Group();
  group.name = 'prematch_rectangular_barrier';
  group.position.set(cx, y, cz);

  const panelMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const barMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.72,
  });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });

  const disposables = [];
  const colliders = [];

  const addWall = (lx, lz, w, d) => {
    const geo = new THREE.BoxGeometry(w, height, d);
    const mesh = new THREE.Mesh(geo, panelMat);
    mesh.position.set(lx, height * 0.5, lz);
    group.add(mesh);

    const edges = new THREE.EdgesGeometry(geo);
    const outline = new THREE.LineSegments(edges, edgeMat);
    outline.position.copy(mesh.position);
    group.add(outline);

    // Subtle horizontal scan strips along the perimeter rectangle
    const railLen = Math.max(w, d);
    const railX = w >= d ? railLen : t + 0.04;
    const railZ = d > w ? railLen : t + 0.04;
    const railGeo = new THREE.BoxGeometry(railX, 0.055, railZ);
    for (const ry of [0.22, height * 0.5, height - 0.06]) {
      const rail = new THREE.Mesh(railGeo, barMat);
      rail.position.set(lx, ry, lz);
      group.add(rail);
    }

    disposables.push(geo, edges, railGeo);
    colliders.push({
      minX: cx + lx - w * 0.5,
      maxX: cx + lx + w * 0.5,
      minY: y - 0.5,
      maxY: y + height + 1.5,
      minZ: cz + lz - d * 0.5,
      maxZ: cz + lz + d * 0.5,
      tag: 'prematch_barrier',
    });
  };

  // Compact 4-wall rectangle enclosing only the team's spawn zone
  addWall(0, -hz, spanX, t);
  addWall(0, hz, spanX, t);
  addWall(-hx, 0, t, spanZ);
  addWall(hx, 0, t, spanZ);

  // Corner tactical pylons
  const postGeo = new THREE.CylinderGeometry(0.08, 0.10, height + 0.12, 8);
  disposables.push(postGeo);
  for (const [px, pz] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]]) {
    const post = new THREE.Mesh(postGeo, barMat);
    post.position.set(px, (height + 0.12) * 0.5, pz);
    group.add(post);
  }

  let remaining = durationSeconds;
  let active = true;

  function update(dt) {
    if (!active) return { active: false, remaining: 0 };
    remaining = Math.max(0, remaining - dt);

    const pulse = 0.20 + Math.sin(performance.now() * 0.008) * 0.08;
    panelMat.opacity = pulse;

    if (remaining <= 0) {
      active = false;
      group.visible = false;
      return { active: false, remaining: 0, justExpired: true };
    }
    return { active: true, remaining: Math.ceil(remaining), exactRemaining: remaining };
  }

  function getCollidersIfActive() {
    return active ? colliders : [];
  }

  function skipNow() {
    remaining = 0;
    active = false;
    group.visible = false;
  }

  function dispose() {
    for (const d of disposables) d.dispose();
    panelMat.dispose();
    edgeMat.dispose();
    barMat.dispose();
  }

  return {
    group,
    colliders,
    collider: colliders[0],
    update,
    getColliderIfActive: () => (active ? colliders[0] : null),
    getCollidersIfActive,
    skipNow,
    dispose,
    isActive: () => active,
    getRemainingSeconds: () => Math.ceil(remaining),
  };
}

/**
 * ============================================================================
 * 3. CATÁLOGO EXCLUSIVO DE 3 FACAS (KARAMBIT, BUTTERFLY, M9 BAYONET) + ANIMAÇÕES
 * ============================================================================
 */
export const ALL_KNIVES_CATALOG = [
  { id: 'karambit', name: 'Karambit', price: 1100, drawStyle: 'karambit_spin', bladeColor: 0xdbeafe, handleColor: 0x111827 },
  { id: 'butterfly', name: 'Butterfly', price: 900, drawStyle: 'butterfly_flip', bladeColor: 0xe2e8f0, handleColor: 0x334155 },
  { id: 'm9_bayonet', name: 'Baioneta M9', price: 1000, drawStyle: 'bayonet_thrust', bladeColor: 0xe5e7eb, handleColor: 0x27272a },
];

function _extrudeKnifeProfile(pts, thickness, bevel = 0.0018, holes = null) {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (p.length === 4) shape.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    else shape.lineTo(p[0], p[1]);
  }
  shape.closePath();
  if (holes && holes.length) {
    for (const hPts of holes) {
      const path = new THREE.Path();
      path.moveTo(hPts[0][0], hPts[0][1]);
      for (let i = 1; i < hPts.length; i++) path.lineTo(hPts[i][0], hPts[i][1]);
      path.closePath();
      shape.holes.push(path);
    }
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.translate(0, 0, -thickness / 2);
  // ExtrudeGeometry uses X=length, Y=width, Z=thickness; rotate -PI/2 around Y so +X -> +Z (blade axis)
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function _addKnifeTorxScrew(parent, x, y, z, radius = 0.0020, headMat, slotMat) {
  const head = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.05, 0.0022, 10), headMat);
  head.rotation.z = Math.PI / 2;
  head.position.set(x, y, z);
  parent.add(head);
  const sock = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.48, radius * 0.48, 0.0026, 6), slotMat);
  sock.rotation.z = Math.PI / 2;
  sock.position.set(x, y, z);
  parent.add(sock);
}

/**
 * Cria o modelo 3D hiperdetalhado de uma das 3 facas permitidas (karambit, butterfly, m9_bayonet).
 * Pivô do cabo centrado próximo à origem para encaixar perfeitamente no punho fechado.
 */
export function buildKnifeMesh(knifeId = 'karambit', customMats = {}) {
  const normalizedId = (knifeId === 'm9' || knifeId === 'gold_knife') ? 'm9_bayonet' : knifeId;
  const spec = ALL_KNIVES_CATALOG.find((k) => k.id === normalizedId) || ALL_KNIVES_CATALOG[0];
  const root = new THREE.Group();
  root.name = `knife_${spec.id}`;

  const handleMat = customMats.handleMat || new THREE.MeshStandardMaterial({ color: spec.handleColor, roughness: 0.56, metalness: 0.22 });
  const bladeMat = customMats.bladeMat || new THREE.MeshStandardMaterial({ color: spec.bladeColor, roughness: 0.20, metalness: 0.90 });
  const guardMat = customMats.guardMat || new THREE.MeshStandardMaterial({ color: 0x3b4453, roughness: 0.30, metalness: 0.82 });
  const screwMat = new THREE.MeshStandardMaterial({ color: 0x9aa6b5, roughness: 0.22, metalness: 0.92 });
  const darkSlotMat = new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.50, metalness: 0.70 });

  let leftHandlePivot = null;
  let rightHandlePivot = null;

  if (spec.id === 'karambit') {
    // Anel tático de retenção chanfrado + colar metálico
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0175, 0.0050, 14, 28), bladeMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(0, -0.020, -0.060);
    root.add(ring);

    const ringCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.010, 0.014, 14), guardMat);
    ringCollar.rotation.x = Math.PI * 0.42;
    ringCollar.position.set(0, -0.010, -0.044);
    root.add(ringCollar);

    // Espinha full-tang metálica + talas G10 ergonômicas nos dois lados com 3 parafusos Torx cada
    const tang = new THREE.Mesh(
      _extrudeKnifeProfile([
        [-0.046, -0.011], [-0.016, 0.006], [0.034, 0.013], [0.066, 0.009],
        [0.070, -0.019], [0.030, -0.017], [-0.016, -0.019],
      ], 0.0055, 0.0014),
      guardMat
    );
    root.add(tang);

    const handleScales = new THREE.Mesh(
      _extrudeKnifeProfile([
        [-0.040, -0.009], [-0.012, 0.005], [0.032, 0.011], [0.060, 0.007],
        [0.062, -0.016], [0.030, -0.015], [-0.012, -0.017],
      ], 0.0165, 0.0028),
      handleMat
    );
    root.add(handleScales);

    // 3 parafusos Torx em cada lado da tala do cabo
    for (const sx of [-0.0098, 0.0098]) {
      _addKnifeTorxScrew(root, sx, -0.006, -0.024, 0.0019, screwMat, darkSlotMat);
      _addKnifeTorxScrew(root, sx, -0.002, 0.010, 0.0019, screwMat, darkSlotMat);
      _addKnifeTorxScrew(root, sx, -0.004, 0.046, 0.0021, screwMat, darkSlotMat);
    }

    // Lâmina Hawkbill curva com sulco fuller nos dois lados e bisel afiado
    const blade = new THREE.Mesh(
      _extrudeKnifeProfile([
        [0.060, 0.008],
        [0.135, 0.034, 0.198, 0.014],
        [0.242, -0.022, 0.228, -0.078],
        [0.175, -0.024, 0.064, -0.016],
      ], 0.0048, 0.0018),
      bladeMat
    );
    root.add(blade);

    // Sulco fuller curvo reforçado ao longo da espinha da lâmina
    const fullerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.003, 0.078),
      new THREE.Vector3(0, 0.014, 0.138),
      new THREE.Vector3(0, 0.002, 0.195),
    ]);
    const fullerRib = new THREE.Mesh(new THREE.TubeGeometry(fullerCurve, 14, 0.0028, 8, false), guardMat);
    root.add(fullerRib);
  } else if (spec.id === 'butterfly') {
    // Pivô central próximo a (0,0,0) onde a mão envolve os cabos fechados
    const tang = new THREE.Mesh(
      _extrudeKnifeProfile([
        [-0.008, 0.019], [0.014, 0.023], [0.018, 0.011],
        [0.018, -0.011], [0.014, -0.023], [-0.008, -0.019],
      ], 0.0062, 0.0016),
      guardMat
    );
    tang.position.z = 0.056;
    root.add(tang);

    // Pinos limitadores (tang pins)
    const tangPin = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.016, 10), screwMat);
    tangPin.rotation.z = Math.PI / 2;
    tangPin.position.set(0, 0, 0.064);
    root.add(tangPin);

    // Lâmina Clip-Point Balisong chanfrada com swedge dorsal e fuller central
    const blade = new THREE.Mesh(
      _extrudeKnifeProfile([
        [0.012, 0.011], [0.148, 0.011], [0.178, 0.004],
        [0.214, -0.006], [0.162, -0.013], [0.012, -0.011],
      ], 0.0044, 0.0016),
      bladeMat
    );
    blade.position.z = 0.056;
    root.add(blade);

    const bladeFuller = new THREE.Mesh(
      _extrudeKnifeProfile([[0.028, 0.003], [0.140, 0.003], [0.140, -0.002], [0.028, -0.002]], 0.0050, 0.0008),
      guardMat
    );
    bladeFuller.position.z = 0.056;
    root.add(bladeFuller);

    const buildBalisongHandle = (yOff, hasLatch) => {
      const piv = new THREE.Group();
      piv.position.set(0, yOff, 0.056);

      // Cabo usinado com janelas ovais de alívio de peso
      const handleHoles = [];
      for (let i = 0; i < 3; i++) {
        const zA = -0.028 - i * 0.028;
        const zB = zA - 0.018;
        handleHoles.push([[zA, 0.0045], [zB, 0.0045], [zB, -0.0045], [zA, -0.0045]]);
      }
      const bar = new THREE.Mesh(
        _extrudeKnifeProfile([
          [0.007, -0.0085], [0.007, 0.0085], [-0.118, 0.0098],
          [-0.125, 0.0], [-0.118, -0.0098],
        ], 0.0096, 0.0018, handleHoles),
        handleMat
      );
      piv.add(bar);

      // Bolster metálico + 2 parafusos Torx do pivô e do espaçador traseiro nos dois lados
      for (const sx of [-0.0062, 0.0062]) {
        _addKnifeTorxScrew(piv, sx, 0, -0.002, 0.0026, screwMat, darkSlotMat);
        _addKnifeTorxScrew(piv, sx, 0, -0.114, 0.0021, screwMat, darkSlotMat);
      }

      if (hasLatch) {
        const latch = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.024, 10), screwMat);
        latch.rotation.x = Math.PI * 0.36;
        latch.position.set(0, -0.010, -0.120);
        piv.add(latch);
      }
      root.add(piv);
      return piv;
    };

    leftHandlePivot = buildBalisongHandle(0.0115, false);
    rightHandlePivot = buildBalisongHandle(-0.0115, true);
  } else {
    // M9 BAYONET — Cabo anelado ergonômico, pomo com trava e parafuso, guarda com anel de cano, serrilhado e sulco fuller
    const gripGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0.006, -0.058),
      new THREE.Vector2(0.0155, -0.052),
      new THREE.Vector2(0.0168, -0.044),
      new THREE.Vector2(0.0138, -0.036),
      new THREE.Vector2(0.0172, -0.028),
      new THREE.Vector2(0.0140, -0.020),
      new THREE.Vector2(0.0175, -0.012),
      new THREE.Vector2(0.0140, -0.004),
      new THREE.Vector2(0.0175, 0.004),
      new THREE.Vector2(0.0140, 0.012),
      new THREE.Vector2(0.0172, 0.020),
      new THREE.Vector2(0.0138, 0.028),
      new THREE.Vector2(0.0162, 0.038),
      new THREE.Vector2(0.0152, 0.052),
      new THREE.Vector2(0.006, 0.055),
    ], 18);
    gripGeo.rotateX(Math.PI / 2);
    const grip = new THREE.Mesh(gripGeo, handleMat);
    root.add(grip);

    // Pomo metálico traseiro + pino passante + parafuso da espiga
    const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.0168, 0.0152, 0.014, 16), guardMat);
    pommel.rotation.x = Math.PI / 2;
    pommel.position.z = -0.059;
    root.add(pommel);
    const buttScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.004, 12), screwMat);
    buttScrew.rotation.x = Math.PI / 2;
    buttScrew.position.z = -0.066;
    root.add(buttScrew);
    for (const sx of [-0.016, 0.016]) {
      _addKnifeTorxScrew(root, sx, 0, -0.058, 0.0022, screwMat, darkSlotMat);
    }

    // Guarda-mão pesada em aço + furo para cano do fuzil + trava
    const guard = new THREE.Mesh(
      _extrudeKnifeProfile([[0.052, 0.024], [0.068, 0.024], [0.068, -0.036], [0.052, -0.036]], 0.021, 0.0024),
      guardMat
    );
    root.add(guard);

    const barrelRing = new THREE.Mesh(new THREE.TorusGeometry(0.0115, 0.0036, 12, 22), guardMat);
    barrelRing.position.set(0, 0.032, 0.060);
    root.add(barrelRing);

    // Lâmina Bowie militar M9 com 10 dentes de serra no dorso e furo cortador de arame
    const blade = new THREE.Mesh(
      _extrudeKnifeProfile([
        [0.068, 0.019], [0.082, 0.019],
        [0.088, 0.024], [0.095, 0.019],
        [0.101, 0.024], [0.108, 0.019],
        [0.114, 0.024], [0.121, 0.019],
        [0.127, 0.024], [0.134, 0.019],
        [0.140, 0.024], [0.148, 0.019],
        [0.198, 0.019], [0.262, 0.002], [0.214, -0.018], [0.068, -0.018],
      ], 0.0054, 0.0018, [[[0.180, 0.004], [0.200, 0.004], [0.200, 0.012], [0.180, 0.012]]]),
      bladeMat
    );
    root.add(blade);

    // Sulco fuller longitudinal nos dois lados da lâmina
    const m9Fuller = new THREE.Mesh(
      _extrudeKnifeProfile([[0.078, 0.008], [0.168, 0.008], [0.168, 0.001], [0.078, 0.001]], 0.0062, 0.0008),
      guardMat
    );
    root.add(m9Fuller);
  }

  return {
    mesh: root,
    spec,
    leftHandlePivot,
    rightHandlePivot,
  };
}

/**
 * Controlador de animação ao pegar/equipar faca.
 * Calcula `fingerOpenRatio` (0 = punho fechado, 1 = dedos abertos durante o lançamento/giro)
 * para os dedos da mão acompanharem os movimentos em tempo real sem atravessar a faca.
 */
export class KnifeEquipAnimator {
  constructor() {
    this.active = false;
    this.elapsed = 0;
    this.duration = 1.45;
    this.trickType = 'aerial_toss_catch';
    this.knifeRig = null;
    this.rightHandNode = null;
    this.hasFx = false;
    this.fingerOpenRatio = 0;
    this._handBasePos = new THREE.Vector3();
    this._handBaseRot = new THREE.Euler();
    this._fxGroup = null;
    this._fxRing = null;
    this._fxHalo = null;
    this._fxSparks = null;
    this._fxVelocities = [];
  }

  _ensureFx(knifeRig) {
    if (!knifeRig?.mesh) return;
    if (this._fxGroup && this._fxGroup.parent !== knifeRig.mesh) {
      knifeRig.mesh.add(this._fxGroup);
    }
    if (this._fxGroup) return;

    const grp = new THREE.Group();
    grp.name = 'knife_equip_fx';

    const style = knifeRig.spec?.drawStyle || 'bayonet_thrust';
    const fxColor = style === 'butterfly_flip' ? 0x38bdf8 : style === 'karambit_spin' ? 0xfacc15 : 0xf97316;

    const ringGeo = new THREE.TorusGeometry(0.11, 0.0045, 8, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: fxColor,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.5;
    grp.add(ring);

    const haloGeo = new THREE.TorusGeometry(0.15, 0.0028, 6, 24, Math.PI * 1.4);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.y = Math.PI * 0.5;
    grp.add(halo);

    const sparkCount = 16;
    const positions = new Float32Array(sparkCount * 3);
    this._fxVelocities = [];
    for (let i = 0; i < sparkCount; i++) {
      const a = (i / sparkCount) * Math.PI * 2;
      positions[i * 3] = Math.cos(a) * 0.04;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 0.05;
      positions[i * 3 + 2] = 0.06 + Math.sin(a) * 0.04;
      this._fxVelocities.push(
        new THREE.Vector3(Math.cos(a) * (0.28 + Math.random() * 0.2), 0.14 + Math.random() * 0.32, Math.sin(a) * 0.25)
      );
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: fxColor,
      size: 0.022,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    grp.add(sparks);

    knifeRig.mesh.add(grp);
    this._fxGroup = grp;
    this._fxRing = ring;
    this._fxHalo = halo;
    this._fxSparks = sparks;
  }

  _resetFx() {
    if (this._fxGroup) {
      this._fxGroup.visible = false;
      this._fxGroup.scale.setScalar(1);
    }
  }

  triggerEquip(knifeRig, rightHandNode = null, hasSkin = false) {
    this.knifeRig = knifeRig;
    this.rightHandNode = rightHandNode;
    this.hasFx = !!hasSkin;
    this.fingerOpenRatio = 0;
    if (rightHandNode) {
      this._handBasePos.copy(rightHandNode.position);
      this._handBaseRot.copy(rightHandNode.rotation);
    }
    const style = knifeRig?.spec?.drawStyle || 'bayonet_thrust';
    if (style === 'butterfly_flip') {
      const variants = ['aerial_toss_flip', 'tornado_fan', 'reverse_aerial_catch'];
      this.trickType = variants[Math.floor(Math.random() * variants.length)];
      this.duration = 1.42 + Math.random() * 0.36;
    } else if (style === 'karambit_spin') {
      const variants = ['finger_ring_orbit', 'aerial_toss_catch'];
      this.trickType = variants[Math.floor(Math.random() * variants.length)];
      this.duration = 1.24 + Math.random() * 0.36;
    } else {
      const variants = ['aerial_toss_catch', 'wrist_roll_flick', 'backhand_spin'];
      this.trickType = variants[Math.floor(Math.random() * variants.length)];
      this.duration = 1.18 + Math.random() * 0.38;
    }

    if (this.hasFx) {
      this._ensureFx(knifeRig);
      if (this._fxGroup) {
        this._fxGroup.visible = true;
        const posAttr = this._fxSparks?.geometry?.attributes?.position;
        if (posAttr) {
          for (let i = 0; i < posAttr.count; i++) {
            const a = (i / posAttr.count) * Math.PI * 2;
            posAttr.setXYZ(i, Math.cos(a) * 0.03, 0.0, 0.06 + Math.sin(a) * 0.03);
          }
          posAttr.needsUpdate = true;
        }
      }
    } else {
      this._resetFx();
    }
    this.active = true;
    this.elapsed = 0;
  }

  update(dt) {
    if (!this.active || !this.knifeRig) {
      this.fingerOpenRatio = 0;
      return false;
    }
    this.elapsed += dt;
    const t = Math.min(1, this.elapsed / this.duration);
    const style = this.knifeRig.spec?.drawStyle || 'bayonet_thrust';

    // Parabolic toss arc: 0 -> peak 1 at t=0.52 -> catch 0 at t=0.84 -> settle shock at 1.0
    const tossPhase = Math.max(0, Math.min(1, (t - 0.12) / 0.68));
    const tossArc = Math.sin(tossPhase * Math.PI);
    const catchImpact = t > 0.78 ? Math.sin(((t - 0.78) / 0.22) * Math.PI) : 0;

    if (style === 'butterfly_flip') {
      this.fingerOpenRatio = tossArc * 0.85;
      if (this.trickType === 'tornado_fan') {
        const spin = Math.pow(1 - t, 1.15) * Math.PI * 6;
        this.knifeRig.mesh.position.set(Math.sin(t * Math.PI * 2) * 0.024, 0, tossArc * 0.11 - catchImpact * 0.022);
        this.knifeRig.mesh.rotation.set(spin, Math.sin(t * Math.PI * 3) * 0.45, spin * 0.35);
      } else if (this.trickType === 'reverse_aerial_catch') {
        this.knifeRig.mesh.position.set(-Math.sin(t * Math.PI) * 0.026, -tossArc * 0.03, tossArc * 0.18 - catchImpact * 0.026);
        this.knifeRig.mesh.rotation.set(-tossPhase * Math.PI * 4, Math.PI * Math.sin(t * Math.PI), Math.sin(t * Math.PI * 2) * 0.55);
      } else {
        this.knifeRig.mesh.position.set(0, tossArc * 0.026, tossArc * 0.22 - catchImpact * 0.028);
        this.knifeRig.mesh.rotation.set(tossPhase * Math.PI * 4, Math.sin(t * Math.PI * 2) * 0.36, Math.sin(t * Math.PI) * 0.45);
      }

      if (this.knifeRig.leftHandlePivot && this.knifeRig.rightHandlePivot) {
        const fan = Math.sin(t * Math.PI * 2.5) * 1.12 * (1 - t * 0.35);
        this.knifeRig.leftHandlePivot.rotation.x = fan;
        this.knifeRig.rightHandlePivot.rotation.x = -fan;
      }

      if (this.rightHandNode) {
        const reachY = tossArc * 0.03 - catchImpact * 0.026;
        this.rightHandNode.position.set(
          this._handBasePos.x,
          this._handBasePos.y + reachY,
          this._handBasePos.z
        );
        this.rightHandNode.rotation.set(
          this._handBaseRot.x + Math.sin(t * Math.PI * 2) * 0.34 - catchImpact * 0.20,
          this._handBaseRot.y + Math.sin(t * Math.PI) * 0.20,
          this._handBaseRot.z + Math.sin(t * Math.PI * 3) * 0.22
        );
      }
    } else if (style === 'karambit_spin') {
      this.fingerOpenRatio = this.trickType === 'aerial_toss_catch' ? tossArc * 0.78 : Math.sin(t * Math.PI) * 0.48;
      if (this.trickType === 'aerial_toss_catch') {
        this.knifeRig.mesh.position.set(0, 0, tossArc * 0.19 - catchImpact * 0.022);
        this.knifeRig.mesh.rotation.set(tossPhase * Math.PI * 4, (1 - t) * Math.PI * 2, Math.sin(t * Math.PI) * 0.35);
      } else {
        this.knifeRig.mesh.position.set(Math.sin(t * Math.PI * 2) * 0.018, 0, Math.sin(t * Math.PI) * 0.045);
        this.knifeRig.mesh.rotation.set(Math.sin(t * Math.PI * 2) * 0.38, (1 - t) * Math.PI * 6, Math.cos(t * Math.PI * 2) * 0.24);
      }
      if (this.rightHandNode) {
        this.rightHandNode.position.set(this._handBasePos.x, this._handBasePos.y - catchImpact * 0.022, this._handBasePos.z);
        this.rightHandNode.rotation.set(
          this._handBaseRot.x + Math.sin(t * Math.PI * 2) * 0.26,
          this._handBaseRot.y + Math.sin(t * Math.PI) * 0.36,
          this._handBaseRot.z
        );
      }
    } else if (this.trickType === 'aerial_toss_catch') {
      this.fingerOpenRatio = tossArc * 0.80;
      this.knifeRig.mesh.position.set(Math.sin(t * Math.PI) * 0.022, -tossArc * 0.025, tossArc * 0.20 - catchImpact * 0.025);
      this.knifeRig.mesh.rotation.set(tossPhase * Math.PI * 4, Math.sin(t * Math.PI) * 0.32, Math.sin(t * Math.PI * 2) * 0.28);
      if (this.rightHandNode) {
        this.rightHandNode.position.set(this._handBasePos.x, this._handBasePos.y + tossArc * 0.026 - catchImpact * 0.026, this._handBasePos.z);
        this.rightHandNode.rotation.set(
          this._handBaseRot.x + Math.sin(t * Math.PI) * 0.34 - catchImpact * 0.22,
          this._handBaseRot.y,
          this._handBaseRot.z + Math.sin(t * Math.PI) * 0.14
        );
      }
    } else if (this.trickType === 'backhand_spin') {
      this.fingerOpenRatio = Math.sin(t * Math.PI) * 0.56;
      this.knifeRig.mesh.position.set(-Math.sin(t * Math.PI) * 0.024, -Math.sin(t * Math.PI) * 0.04, Math.sin(t * Math.PI) * 0.08);
      this.knifeRig.mesh.rotation.set(-Math.sin(t * Math.PI) * 0.58, (1 - t) * Math.PI * 4, (1 - t) * Math.PI * 2);
      if (this.rightHandNode) {
        this.rightHandNode.rotation.set(
          this._handBaseRot.x + Math.sin(t * Math.PI) * 0.30,
          this._handBaseRot.y - Math.sin(t * Math.PI) * 0.32,
          this._handBaseRot.z + Math.sin(t * Math.PI * 2) * 0.20
        );
      }
    } else {
      // wrist_roll_flick
      this.fingerOpenRatio = Math.sin(t * Math.PI) * 0.52;
      this.knifeRig.mesh.position.set(0, -Math.sin(t * Math.PI) * 0.04, Math.sin(t * Math.PI) * 0.07 - catchImpact * 0.018);
      this.knifeRig.mesh.rotation.set((1 - t) * Math.PI * 2, Math.sin(t * Math.PI * 3) * 0.40, Math.sin(t * Math.PI * 2) * 0.72);
      if (this.rightHandNode) {
        this.rightHandNode.position.set(this._handBasePos.x, this._handBasePos.y - catchImpact * 0.018, this._handBasePos.z);
        this.rightHandNode.rotation.set(
          this._handBaseRot.x + Math.sin(t * Math.PI * 2) * 0.30,
          this._handBaseRot.y,
          this._handBaseRot.z + Math.sin(t * Math.PI) * 0.26
        );
      }
    }

    if (this.hasFx && this._fxGroup) {
      const fxAlpha = Math.sin(t * Math.PI);
      this._fxGroup.visible = fxAlpha > 0.03;
      if (this._fxRing) {
        this._fxRing.rotation.z += dt * 11;
        this._fxRing.rotation.x += dt * 7;
        this._fxRing.scale.setScalar(0.8 + fxAlpha * 0.55);
        this._fxRing.material.opacity = fxAlpha * 0.72;
      }
      if (this._fxHalo) {
        this._fxHalo.rotation.z -= dt * 15;
        this._fxHalo.scale.setScalar(0.75 + fxAlpha * 0.65);
        this._fxHalo.material.opacity = fxAlpha * 0.55;
      }
      if (this._fxSparks) {
        const posAttr = this._fxSparks.geometry.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
          const v = this._fxVelocities[i];
          posAttr.setXYZ(
            i,
            posAttr.getX(i) + v.x * dt,
            posAttr.getY(i) + v.y * dt,
            posAttr.getZ(i) + v.z * dt
          );
        }
        posAttr.needsUpdate = true;
        this._fxSparks.material.opacity = fxAlpha * 0.9;
      }
    }

    if (t >= 1) {
      this.active = false;
      this.fingerOpenRatio = 0;
      this.knifeRig.mesh.rotation.set(0, 0, 0);
      this.knifeRig.mesh.position.set(0, 0, 0);
      if (this.knifeRig.leftHandlePivot) this.knifeRig.leftHandlePivot.rotation.set(0, 0, 0);
      if (this.knifeRig.rightHandlePivot) this.knifeRig.rightHandlePivot.rotation.set(0, 0, 0);
      if (this.rightHandNode) {
        this.rightHandNode.rotation.copy(this._handBaseRot);
        this.rightHandNode.position.copy(this._handBasePos);
      }
      this._resetFx();
      return false;
    }
    return true;
  }
}

/**
 * ============================================================================
 * 4. MOSTRUÁRIO / INSPEÇÃO DE SKINS DE ARMA MOSTRANDO OS DOIS LADOS
 * ============================================================================
 */
export class DualSidedWeaponShowcase {
  constructor(weaponObject, { autoSweepSpeed = 1.15 } = {}) {
    this.weaponObject = weaponObject;
    this.autoSweepSpeed = autoSweepSpeed;
    this.manualYaw = 0;
    this.elapsed = 0;
    this.forceBothSides = true;
  }

  setSide(side = 'both') {
    if (side === 'left') {
      this.forceBothSides = false;
      this.manualYaw = Math.PI * 0.5;
    } else if (side === 'right') {
      this.forceBothSides = false;
      this.manualYaw = -Math.PI * 0.5;
    } else {
      this.forceBothSides = true;
    }
  }

  addDragRotation(deltaX) {
    this.forceBothSides = false;
    this.manualYaw += deltaX * 0.012;
  }

  update(dt) {
    if (!this.weaponObject) return;
    this.elapsed += dt;

    if (this.forceBothSides) {
      const yaw = Math.sin(this.elapsed * this.autoSweepSpeed) * (Math.PI * 0.58);
      this.weaponObject.rotation.y = yaw;
    } else {
      this.weaponObject.rotation.y = THREE.MathUtils.lerp(
        this.weaponObject.rotation.y,
        this.manualYaw,
        Math.min(1, dt * 12)
      );
    }
  }
}

/**
 * ============================================================================
 * 5. TELA DE FIM DE PARTIDA (PONTUAÇÃO, MOEDAS, ABATES E ESTATÍSTICAS)
 * ============================================================================
 */
export function createEndMatchSummaryOverlay({ onPlayAgain, onBackToLobby, onWatchReplay } = {}) {
  let el = document.getElementById('cs-end-match-overlay');
  if (el) el.remove();

  el = document.createElement('div');
  el.id = 'cs-end-match-overlay';
  el.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 9998;
    display: none;
    flex-direction: column;
    justify-content: space-between;
    overflow-y: auto;
    padding: max(18px, env(safe-area-inset-top)) max(22px, env(safe-area-inset-right)) max(18px, env(safe-area-inset-bottom)) max(22px, env(safe-area-inset-left));
    background:
      radial-gradient(circle at 18% 12%, rgba(240, 165, 0, 0.14), transparent 46%),
      radial-gradient(circle at 82% 85%, rgba(56, 189, 248, 0.14), transparent 46%),
      linear-gradient(135deg, #060911 0%, #0d1422 52%, #070b13 100%);
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    color: #f8fafc;
  `;

  el.innerHTML = `
    <div style="
      position: fixed;
      inset: 0;
      pointer-events: none;
      background-image:
        linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px);
      background-size: 44px 44px;
      opacity: 0.65;
    "></div>

    <!-- Top Full-Screen Hero Header -->
    <div style="
      position: relative;
      z-index: 1;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
      padding: 14px 20px;
      border-radius: 14px;
      background: rgba(11, 18, 32, 0.88);
      border: 1px solid rgba(255,255,255,0.12);
      box-shadow: 0 18px 40px rgba(0,0,0,0.45);
    ">
      <div style="display:flex;align-items:center;gap:14px;">
        <img src="./logo_raven.png" alt="Raven" style="width:52px;height:52px;border-radius:12px;border:1.5px solid rgba(240,165,0,0.5);object-fit:cover;" />
        <div>
          <div id="cs-end-result" style="font-size: 12px; font-weight: 900; letter-spacing: 2.6px; color: #4ade80; text-transform: uppercase;">
            VITÓRIA DA EQUIPE
          </div>
          <h2 id="cs-end-title" style="margin: 2px 0 0; font-size: clamp(22px, 3vw, 32px); font-weight: 900; letter-spacing: 0.8px;">
            RESUMO TÁTICO DA PARTIDA
          </h2>
        </div>
      </div>

      <div style="display:flex;align-items:center;gap:12px;">
        <div id="cs-end-scoreboard" style="
          padding: 8px 16px;
          border-radius: 10px;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.14);
          font-size: 18px;
          font-weight: 900;
          letter-spacing: 1px;
        ">TR 0 × 0 CT</div>
        <div id="cs-end-mvp-badge" style="
          padding: 8px 14px;
          border-radius: 10px;
          background: rgba(240,165,0,0.14);
          border: 1px solid rgba(240,165,0,0.45);
          color: #fde047;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 1.2px;
        ">OPERAÇÃO CONCLUÍDA</div>
      </div>
    </div>

    <!-- Main Full-Screen Content Grid -->
    <div style="
      position: relative;
      z-index: 1;
      flex: 1;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 16px;
      margin: 16px 0;
      align-content: stretch;
    ">
      <!-- Left Column: Rewards + Full Combat Stats -->
      <div style="
        display: flex;
        flex-direction: column;
        gap: 14px;
        background: rgba(11, 18, 32, 0.84);
        border: 1px solid rgba(255,255,255,0.11);
        border-radius: 14px;
        padding: 18px;
      ">
        <div style="font-size: 11px; font-weight: 900; letter-spacing: 1.8px; color: #f0a500;">
          RECOMPENSAS & PROGRESSO
        </div>

        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
          <div style="background: linear-gradient(145deg, rgba(56,189,248,0.16), rgba(15,23,42,0.75)); padding: 14px; border-radius: 10px; border: 1px solid rgba(56,189,248,0.32);">
            <div style="font-size: 10px; color: #93c5fd; font-weight: 800; text-transform: uppercase;">Pontuação / XP</div>
            <div id="cs-end-score" style="font-size: clamp(20px, 2.4vw, 28px); font-weight: 900; color: #38bdf8; margin-top: 4px;">+0 PTS</div>
          </div>
          <div style="background: linear-gradient(145deg, rgba(250,204,21,0.16), rgba(15,23,42,0.75)); padding: 14px; border-radius: 10px; border: 1px solid rgba(250,204,21,0.34);">
            <div style="font-size: 10px; color: #fde68a; font-weight: 800; text-transform: uppercase;">Moedas Ganhas</div>
            <div id="cs-end-coins" style="font-size: clamp(20px, 2.4vw, 28px); font-weight: 900; color: #facc15; margin-top: 4px;">+0</div>
          </div>
          <div style="background: linear-gradient(145deg, rgba(249,115,22,0.16), rgba(15,23,42,0.75)); padding: 14px; border-radius: 10px; border: 1px solid rgba(249,115,22,0.34);">
            <div style="font-size: 10px; color: #fdba74; font-weight: 800; text-transform: uppercase;">Golds Bônus</div>
            <div id="cs-end-gold" style="font-size: clamp(20px, 2.4vw, 28px); font-weight: 900; color: #fb923c; margin-top: 4px;">+0</div>
          </div>
        </div>

        <div style="font-size: 11px; font-weight: 900; letter-spacing: 1.8px; color: #38bdf8; margin-top: 4px;">
          ESTATÍSTICAS DE COMBATE
        </div>

        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; flex: 1;">
          <div style="background: rgba(255,255,255,0.04); padding: 14px 10px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.08); text-align: center; display:flex; flex-direction:column; justify-content:center;">
            <div style="font-size: 10px; color: #94a3b8; font-weight: 800;">ABATES</div>
            <div id="cs-end-kills" style="font-size: 24px; font-weight: 900; margin-top: 4px; color: #f8fafc;">0</div>
          </div>
          <div style="background: rgba(255,255,255,0.04); padding: 14px 10px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.08); text-align: center; display:flex; flex-direction:column; justify-content:center;">
            <div style="font-size: 10px; color: #94a3b8; font-weight: 800;">MORTES</div>
            <div id="cs-end-deaths" style="font-size: 24px; font-weight: 900; margin-top: 4px; color: #cbd5e1;">0</div>
          </div>
          <div style="background: rgba(255,255,255,0.04); padding: 14px 10px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.08); text-align: center; display:flex; flex-direction:column; justify-content:center;">
            <div style="font-size: 10px; color: #94a3b8; font-weight: 800;">TAXA K/D</div>
            <div id="cs-end-kd" style="font-size: 24px; font-weight: 900; margin-top: 4px; color: #4ade80;">0.00</div>
          </div>
          <div style="background: rgba(255,255,255,0.04); padding: 14px 10px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.08); text-align: center; display:flex; flex-direction:column; justify-content:center;">
            <div style="font-size: 10px; color: #94a3b8; font-weight: 800;">HEADSHOTS</div>
            <div id="cs-end-hs" style="font-size: 24px; font-weight: 900; margin-top: 4px; color: #f43f5e;">0</div>
          </div>
          <div style="background: rgba(255,255,255,0.04); padding: 14px 10px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.08); text-align: center; display:flex; flex-direction:column; justify-content:center;">
            <div style="font-size: 10px; color: #94a3b8; font-weight: 800;">PRECISÃO</div>
            <div id="cs-end-acc" style="font-size: 24px; font-weight: 900; margin-top: 4px; color: #38bdf8;">0%</div>
          </div>
          <div style="background: rgba(255,255,255,0.04); padding: 14px 10px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.08); text-align: center; display:flex; flex-direction:column; justify-content:center;">
            <div style="font-size: 10px; color: #94a3b8; font-weight: 800;">MELHOR SEQUÊNCIA</div>
            <div id="cs-end-streak" style="font-size: 24px; font-weight: 900; margin-top: 4px; color: #facc15;">0</div>
          </div>
        </div>
      </div>

      <!-- Right Column: Best Plays & Highlight Replay Launcher -->
      <div style="
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 14px;
        background: rgba(11, 18, 32, 0.84);
        border: 1px solid rgba(255,255,255,0.11);
        border-radius: 14px;
        padding: 18px;
      ">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span style="font-size: 11px; font-weight: 900; letter-spacing: 1.8px; color: #a78bfa;">
              MELHORES JOGADAS & CENAS (REPLAY)
            </span>
            <span id="cs-end-clips-count" style="font-size: 10px; font-weight: 800; padding: 3px 8px; border-radius: 99px; background: rgba(167,139,250,0.18); color: #ddd6fe;">
              0 CENAS GRAVADAS
            </span>
          </div>
          <div id="cs-end-highlights-list" style="display:flex;flex-direction:column;gap:9px;"></div>
        </div>

        <button id="cs-end-replay-btn" style="
          width: 100%;
          padding: 14px 18px;
          border-radius: 10px;
          border: 1px solid rgba(56,189,248,0.55);
          background: linear-gradient(90deg, #0284c7 0%, #2563eb 100%);
          color: #ffffff;
          font-size: 13px;
          font-weight: 900;
          letter-spacing: 1px;
          cursor: pointer;
          box-shadow: 0 10px 24px rgba(37, 99, 235, 0.35);
        ">▶ VER REPLAY (MELHORES JOGADAS)</button>
      </div>
    </div>

    <!-- Bottom Action Bar -->
    <div style="
      position: relative;
      z-index: 1;
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      justify-content: space-between;
      align-items: center;
      padding: 12px 18px;
      border-radius: 12px;
      background: rgba(11, 18, 32, 0.88);
      border: 1px solid rgba(255,255,255,0.1);
    ">
      <div id="cs-end-tip-footer" style="font-size: 11.5px; color: #94a3b8;">
        Suas estatísticas, moedas e progresso do Passe de Elite foram salvos automaticamente.
      </div>
      <div style="display: flex; gap: 10px; flex-wrap: wrap;">
        <button id="cs-end-lobby-btn" style="
          padding: 12px 20px;
          border-radius: 8px;
          border: 1px solid rgba(255,255,255,0.25);
          background: rgba(255,255,255,0.06);
          color: #f8fafc;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 0.8px;
          cursor: pointer;
        ">VOLTAR AO LOBBY</button>
        <button id="cs-end-again-btn" style="
          padding: 12px 24px;
          border-radius: 8px;
          border: none;
          background: linear-gradient(90deg, #f59e0b, #fbbf24);
          color: #090d16;
          font-size: 12px;
          font-weight: 900;
          letter-spacing: 0.8px;
          cursor: pointer;
          box-shadow: 0 8px 20px rgba(245, 158, 11, 0.32);
        ">JOGAR NOVAMENTE</button>
      </div>
    </div>
  `;

  document.body.appendChild(el);

  el.querySelector('#cs-end-again-btn')?.addEventListener('click', () => {
    el.style.display = 'none';
    if (onPlayAgain) onPlayAgain();
  });

  el.querySelector('#cs-end-lobby-btn')?.addEventListener('click', () => {
    el.style.display = 'none';
    if (onBackToLobby) onBackToLobby();
  });

  el.querySelector('#cs-end-replay-btn')?.addEventListener('click', () => {
    if (onWatchReplay) onWatchReplay();
  });

  return {
    element: el,
    open(stats = {}) {
      const victory = stats.victory ?? true;
      const resEl = el.querySelector('#cs-end-result');
      const titleEl = el.querySelector('#cs-end-title');
      const sbEl = el.querySelector('#cs-end-scoreboard');
      const mvpEl = el.querySelector('#cs-end-mvp-badge');
      const listEl = el.querySelector('#cs-end-highlights-list');
      const clipsCountEl = el.querySelector('#cs-end-clips-count');
      const replayBtn = el.querySelector('#cs-end-replay-btn');

      if (resEl) {
        resEl.textContent = victory ? 'VITÓRIA DA EQUIPE' : 'DERROTA TÁTICA';
        resEl.style.color = victory ? '#4ade80' : '#f87171';
      }
      if (titleEl) {
        titleEl.textContent = stats.mapName ? `${stats.mapName.toUpperCase()} // RELATÓRIO FINAL` : 'RESUMO DA PARTIDA';
      }
      if (sbEl) {
        sbEl.textContent = stats.scoreText || `TR ${stats.scoreT ?? 0} × ${stats.scoreCT ?? 0} CT`;
      }
      if (mvpEl) {
        const kills = stats.kills ?? 0;
        mvpEl.textContent = kills >= 5 ? 'DESTAQUE DA PARTIDA ★' : 'COMBATE FINALIZADO';
      }

      const kills = stats.kills ?? 0;
      const deaths = stats.deaths ?? 0;
      const kd = deaths > 0 ? (kills / deaths).toFixed(2) : kills.toFixed(2);

      el.querySelector('#cs-end-score').textContent = `+${stats.scoreEarned ?? 0} PTS`;
      el.querySelector('#cs-end-coins').textContent = `+${stats.coinsEarned ?? 0}`;
      el.querySelector('#cs-end-gold').textContent = `+${stats.goldEarned ?? 0}`;
      el.querySelector('#cs-end-kills').textContent = String(kills);
      el.querySelector('#cs-end-deaths').textContent = String(deaths);
      el.querySelector('#cs-end-kd').textContent = kd;
      el.querySelector('#cs-end-hs').textContent = String(stats.headshots ?? 0);
      el.querySelector('#cs-end-acc').textContent = `${stats.accuracyPercent ?? 0}%`;
      el.querySelector('#cs-end-streak').textContent = String(stats.bestStreak ?? kills);

      const clips = Array.isArray(stats.highlights) ? stats.highlights : [];
      if (clipsCountEl) {
        clipsCountEl.textContent = clips.length === 1 ? '1 CENA GRAVADA' : `${clips.length} CENAS GRAVADAS`;
      }
      if (replayBtn) {
        replayBtn.disabled = clips.length === 0;
        replayBtn.style.opacity = clips.length > 0 ? '1' : '0.45';
        replayBtn.style.cursor = clips.length > 0 ? 'pointer' : 'not-allowed';
        replayBtn.textContent = clips.length > 0
          ? `▶ VER REPLAY (${clips.length} MELHOR${clips.length > 1 ? 'ES JOGADAS' : ' JOGADA'})`
          : 'REPLAY INDISPONÍVEL (SEM ABATES NA PARTIDA)';
      }
      if (listEl) {
        listEl.innerHTML = clips.length
          ? clips.map((clip, idx) => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,0.045);border:1px solid rgba(255,255,255,0.09);">
                <div style="display:flex;align-items:center;gap:10px;">
                  <div style="width:28px;height:28px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:12px;background:rgba(240,165,0,0.18);color:#facc15;border:1px solid rgba(240,165,0,0.4);">
                    #${idx + 1}
                  </div>
                  <div>
                    <div style="font-size:12px;font-weight:900;color:#f8fafc;">${clip.title || 'Eliminação Tática'}</div>
                    <div style="font-size:10.5px;color:#94a3b8;">${clip.subtitle || 'Câmera lenta de ação'}</div>
                  </div>
                </div>
                <span style="font-size:10px;font-weight:800;color:${clip.headshot ? '#fb7185' : '#38bdf8'};padding:3px 7px;border-radius:6px;background:rgba(255,255,255,0.05);">
                  ${clip.headshot ? 'HEADSHOT' : 'ABATE'}
                </span>
              </div>
            `).join('')
          : `<div style="padding:16px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px dashed rgba(255,255,255,0.14);font-size:12px;color:#94a3b8;text-align:center;">
               Elimine adversários durante a partida para gravar suas melhores jogadas em câmera lenta.
             </div>`;
      }

      el.style.display = 'flex';
    },
    close() {
      el.style.display = 'none';
    },
  };
}
