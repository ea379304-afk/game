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
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    color: #f8fafc;
    background: radial-gradient(circle at 50% 45%, rgba(8,12,20,0.04) 0%, rgba(10,14,22,0.48) 58%, rgba(5,8,13,0.92) 100%);
  `;

  el.innerHTML = `
    <div id="cs-load-tint" style="
      position: absolute;
      inset: 0;
      opacity: 0.30;
      pointer-events: none;
      z-index: 0;
    "></div>

    <div style="
      position: relative;
      z-index: 1;
      padding: 16px 26px 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: linear-gradient(180deg, rgba(4,7,12,0.88) 0%, rgba(4,7,12,0) 100%);
    ">
      <div style="display:flex;align-items:center;gap:12px;">
        <img src="./logo_raven.png" alt="Raven" style="width:46px;height:46px;border-radius:10px;border:1.5px solid rgba(255,255,255,0.24);object-fit:cover;box-shadow:0 4px 14px rgba(0,0,0,0.6);" />
        <div>
          <div id="cs-load-tag" style="font-size: 11px; letter-spacing: 2.2px; font-weight: 800; color: #f0a500; text-transform: uppercase;">
            RAVEN // OPERAÇÃO TÁTICA
          </div>
          <div id="cs-load-map" style="font-size: 24px; font-weight: 900; letter-spacing: 1px; margin-top: 1px; text-shadow: 0 2px 12px rgba(0,0,0,0.8);">
            CARREGANDO MAPA
          </div>
        </div>
      </div>
      <div id="cs-load-mode" style="
        padding: 6px 14px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 1.4px;
        background: rgba(15,23,42,0.78);
        border: 1px solid rgba(255,255,255,0.22);
        text-transform: uppercase;
      ">COMPETITIVO</div>
    </div>

    <div style="
      position: relative;
      z-index: 1;
      flex: 1;
      min-height: 0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 4px 22px;
      gap: 16px;
      pointer-events: none;
    ">
      <!-- Left Panel: Featured Skins -->
      <div style="
        width: clamp(195px, 26vw, 275px);
        max-height: 100%;
        overflow: hidden;
        background: rgba(9, 14, 24, 0.78);
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-left: 3px solid #f0a500;
        border-radius: 10px;
        padding: 10px 11px;
        backdrop-filter: blur(8px);
        box-shadow: 0 12px 30px rgba(0,0,0,0.45);
      ">
        <div style="font-size: 10px; font-weight: 900; letter-spacing: 1.2px; color: #f0a500; margin-bottom: 7px;">
          SKINS EM DESTAQUE
        </div>
        <div id="cs-load-skins-list" style="display:flex;flex-direction:column;gap:6px;"></div>
      </div>

      <!-- Center intentionally open for 3D shoulder-pose operator -->
      <div style="flex:1;min-width:120px;"></div>

      <!-- Right Panel: Featured Characters & How To Play -->
      <div style="
        width: clamp(205px, 27vw, 285px);
        max-height: 100%;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        gap: 8px;
      ">
        <div style="
          background: rgba(9, 14, 24, 0.78);
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-right: 3px solid #38bdf8;
          border-radius: 10px;
          padding: 9px 11px;
          backdrop-filter: blur(8px);
          box-shadow: 0 12px 30px rgba(0,0,0,0.45);
        ">
          <div style="font-size: 10px; font-weight: 900; letter-spacing: 1.2px; color: #38bdf8; margin-bottom: 6px;">
            PERSONAGENS NA ARENA
          </div>
          <div id="cs-load-agents-list" style="display:flex;flex-direction:column;gap:6px;"></div>
        </div>

        <div style="
          background: rgba(9, 14, 24, 0.80);
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-right: 3px solid #10b981;
          border-radius: 10px;
          padding: 9px 11px;
          backdrop-filter: blur(8px);
          box-shadow: 0 12px 30px rgba(0,0,0,0.45);
        ">
          <div style="font-size: 10px; font-weight: 900; letter-spacing: 1.2px; color: #10b981; margin-bottom: 5px;">
            COMO JOGAR
          </div>
          <div style="display:flex;flex-direction:column;gap:4px;font-size:10.5px;line-height:1.35;color:#cbd5e1;">
            <div><strong style="color:#f8fafc;">• Corrida e Slide:</strong> Empurre o analógico p/ cima para correr na hora e aperte Agachar para escorregar!</div>
            <div><strong style="color:#f8fafc;">• Mira Tática:</strong> Use ADS 2x ou luneta 6x p/ precisão total.</div>
            <div><strong style="color:#f8fafc;">• Compra 10s:</strong> Adquira armas, colete e Kit Médico antes do retângulo abrir.</div>
          </div>
        </div>
      </div>
    </div>

    <div style="
      position: relative;
      z-index: 1;
      padding: 14px 26px 20px;
      background: linear-gradient(0deg, rgba(5,8,13,0.95) 0%, rgba(5,8,13,0.74) 72%, rgba(5,8,13,0) 100%);
    ">
      <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 6px;">
        <span id="cs-load-status" style="font-size: 12px; font-weight: 700; color: #cbd5e1;">
          Preparando operadores e texturas...
        </span>
        <span id="cs-load-percent" style="font-size: 17px; font-weight: 900; color: #f0a500;">0%</span>
      </div>

      <div style="
        width: 100%;
        height: 8px;
        background: rgba(255,255,255,0.14);
        border-radius: 999px;
        overflow: hidden;
        box-shadow: inset 0 1px 3px rgba(0,0,0,0.6);
      ">
        <div id="cs-load-bar-fill" style="
          width: 0%;
          height: 100%;
          background: #f0a500;
          transition: width 0.12s linear;
        "></div>
      </div>

      <div id="cs-load-tip" style="margin-top: 8px; font-size: 11px; color: #cbd5e1;"></div>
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
      if (tipEl) tipEl.textContent = `DICA: ${p.tip}`;
      if (fillEl) {
        fillEl.style.width = '0%';
        fillEl.style.background = p.accentColor;
      }
      if (pctEl) {
        pctEl.textContent = '0%';
        pctEl.style.color = p.accentColor;
      }
      if (statusEl) {
        statusEl.textContent = 'Preparando operadores e texturas...';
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
                    <div style="font-size:9.5px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ag.desc || 'Agente especialRaven'}</div>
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
 * 3. CATÁLOGO DE TODAS AS FACAS + EFEITO DE PEGAR + BUTTERFLY SEM BUG NA MÃO
 * ============================================================================
 */
export const ALL_KNIVES_CATALOG = [
  { id: 'tactical_knife', name: 'Faca Tática', price: 0, drawStyle: 'slash', bladeColor: 0xcfd8dc, handleColor: 0x1e242b },
  { id: 'butterfly', name: 'Butterfly', price: 900, drawStyle: 'butterfly_flip', bladeColor: 0xe2e8f0, handleColor: 0x334155 },
  { id: 'karambit', name: 'Karambit', price: 1100, drawStyle: 'karambit_spin', bladeColor: 0xdbeafe, handleColor: 0x111827 },
  { id: 'm9_bayonet', name: 'Baioneta M9', price: 1000, drawStyle: 'bayonet_thrust', bladeColor: 0xe5e7eb, handleColor: 0x27272a },
  { id: 'flip_knife', name: 'Flip Knife', price: 850, drawStyle: 'flip_snap', bladeColor: 0xf1f5f9, handleColor: 0x1f2937 },
  { id: 'gut_knife', name: 'Gut Knife', price: 800, drawStyle: 'gut_arc', bladeColor: 0xe2e8f0, handleColor: 0x3f2e21 },
  { id: 'huntsman', name: 'Huntsman', price: 950, drawStyle: 'huntsman_cleave', bladeColor: 0xf8fafc, handleColor: 0x18181b },
  { id: 'falchion', name: 'Falchion', price: 900, drawStyle: 'falchion_twirl', bladeColor: 0xe2e8f0, handleColor: 0x292524 },
  { id: 'shadow_daggers', name: 'Shadow Daggers', price: 1050, drawStyle: 'twin_strike', bladeColor: 0xf1f5f9, handleColor: 0x0f172a },
  { id: 'bowie', name: 'Bowie Knife', price: 1000, drawStyle: 'bowie_heavy', bladeColor: 0xe5e7eb, handleColor: 0x3b2f2f },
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
    curveSegments: 10,
  });
  geo.translate(0, 0, -thickness / 2);
  // ExtrudeGeometry uses X=length, Y=width, Z=thickness; rotate -PI/2 around Y so +X -> +Z (forward)!
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Cria o modelo 3D da faca com pivô no cabo para encaixar na mão sem bug.
 * Suporta todas as 10 facas do catálogo (`ALL_KNIVES_CATALOG` + alias `m9`).
 */
export function buildKnifeMesh(knifeId = 'tactical_knife', customMats = {}) {
  const normalizedId = knifeId === 'm9' ? 'm9_bayonet' : knifeId;
  const spec = ALL_KNIVES_CATALOG.find((k) => k.id === normalizedId) || ALL_KNIVES_CATALOG[0];
  const root = new THREE.Group();
  root.name = `knife_${spec.id}`;

  const handleMat = customMats.handleMat || new THREE.MeshStandardMaterial({ color: spec.handleColor, roughness: 0.55, metalness: 0.25 });
  const bladeMat = customMats.bladeMat || new THREE.MeshStandardMaterial({ color: spec.bladeColor, roughness: 0.22, metalness: 0.88 });
  const guardMat = customMats.guardMat || new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.75 });

  let leftHandlePivot = null;
  let rightHandlePivot = null;

  if (spec.id === 'karambit') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0052, 12, 24), bladeMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(0, -0.022, -0.058);
    root.add(ring);

    const handle = new THREE.Mesh(
      _extrudeKnifeProfile([
        [-0.045, -0.010], [-0.015, 0.005], [0.032, 0.012], [0.062, 0.008],
        [0.066, -0.018], [0.030, -0.016], [-0.015, -0.018],
      ], 0.015, 0.0024),
      handleMat
    );
    root.add(handle);

    const blade = new THREE.Mesh(
      _extrudeKnifeProfile([
        [0.058, 0.006],
        [0.135, 0.032, 0.195, 0.012],
        [0.238, -0.024, 0.226, -0.076],
        [0.172, -0.022, 0.062, -0.016],
      ], 0.005, 0.0018),
      bladeMat
    );
    root.add(blade);
  } else if (spec.id === 'butterfly') {
    // Pivô central em (0, 0, 0) onde os dedos seguram o punho
    const tang = new THREE.Mesh(
      _extrudeKnifeProfile([
        [-0.008, 0.018], [0.012, 0.022], [0.016, 0.010],
        [0.016, -0.010], [0.012, -0.022], [-0.008, -0.018],
      ], 0.006, 0.0015),
      guardMat
    );
    tang.position.z = 0.055;
    root.add(tang);

    const blade = new THREE.Mesh(
      _extrudeKnifeProfile([
        [0.010, 0.011], [0.145, 0.011], [0.175, 0.004],
        [0.205, -0.006], [0.160, -0.012], [0.010, -0.011],
      ], 0.0046, 0.0016),
      bladeMat
    );
    blade.position.z = 0.055;
    root.add(blade);

    const buildBalisongHandle = (yOff, hasLatch) => {
      const piv = new THREE.Group();
      piv.position.set(0, yOff, 0.055);
      const bar = new THREE.Mesh(
        _extrudeKnifeProfile([
          [0.006, -0.008], [0.006, 0.008], [-0.118, 0.0095],
          [-0.124, 0.0], [-0.118, -0.0095],
        ], 0.009, 0.0018),
        handleMat
      );
      piv.add(bar);
      for (let i = 0; i < 4; i++) {
        const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.012, 10), guardMat);
        hole.rotation.z = Math.PI / 2;
        hole.position.set(0, 0, -0.022 - i * 0.022);
        piv.add(hole);
      }
      if (hasLatch) {
        const latch = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.022, 8), guardMat);
        latch.rotation.x = Math.PI * 0.35;
        latch.position.set(0, -0.010, -0.118);
        piv.add(latch);
      }
      root.add(piv);
      return piv;
    };

    leftHandlePivot = buildBalisongHandle(0.011, false);
    rightHandlePivot = buildBalisongHandle(-0.011, true);
  } else if (spec.id === 'm9_bayonet') {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.0155, 0.115, 14), handleMat);
    grip.rotation.x = Math.PI / 2;
    root.add(grip);

    const guard = new THREE.Mesh(
      _extrudeKnifeProfile([[0.054, 0.022], [0.068, 0.022], [0.068, -0.036], [0.054, -0.036]], 0.020, 0.002),
      guardMat
    );
    root.add(guard);

    const barrelRing = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0034, 10, 18), guardMat);
    barrelRing.position.set(0, 0.030, 0.061);
    root.add(barrelRing);

    const blade = new THREE.Mesh(
      _extrudeKnifeProfile([
        [0.068, 0.018], [0.084, 0.018], [0.090, 0.024], [0.098, 0.018],
        [0.106, 0.024], [0.114, 0.018], [0.122, 0.024], [0.132, 0.018],
        [0.195, 0.018], [0.258, 0.002], [0.212, -0.017], [0.068, -0.017],
      ], 0.0054, 0.0018, [[[0.180, 0.004], [0.198, 0.004], [0.198, 0.011], [0.180, 0.011]]]),
      bladeMat
    );
    root.add(blade);
  } else if (spec.id === 'shadow_daggers') {
    const tBar = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.086, 12), handleMat);
    tBar.rotation.z = Math.PI / 2;
    root.add(tBar);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.035, 10), guardMat);
    neck.rotation.x = Math.PI / 2;
    neck.position.z = 0.018;
    root.add(neck);

    const blade = new THREE.Mesh(
      _extrudeKnifeProfile([
        [0.030, 0.022], [0.120, 0.016], [0.178, 0.0], [0.120, -0.016], [0.030, -0.022],
      ], 0.0055, 0.002),
      bladeMat
    );
    root.add(blade);
  } else {
    // Handle centered at (0,0,0) pointing along +Z
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0155, 0.11, 14), handleMat);
    handle.rotation.x = Math.PI / 2;
    root.add(handle);

    const guard = new THREE.Mesh(
      _extrudeKnifeProfile([[0.050, 0.020], [0.064, 0.020], [0.064, -0.024], [0.050, -0.024]], 0.018, 0.002),
      guardMat
    );
    root.add(guard);

    let bladePts;
    if (spec.id === 'gut_knife') {
      bladePts = [
        [0.062, 0.016], [0.165, 0.018], [0.182, 0.028], [0.194, 0.016],
        [0.228, 0.004], [0.190, -0.018], [0.062, -0.016],
      ];
    } else if (spec.id === 'flip_knife') {
      bladePts = [
        [0.062, 0.010], [0.155, 0.018], [0.224, 0.016], [0.185, -0.014], [0.062, -0.014],
      ];
    } else if (spec.id === 'huntsman') {
      bladePts = [
        [0.062, 0.022], [0.095, 0.022], [0.105, 0.028], [0.115, 0.022],
        [0.125, 0.028], [0.135, 0.022], [0.195, 0.020], [0.252, -0.002],
        [0.205, -0.022], [0.062, -0.020],
      ];
    } else if (spec.id === 'falchion') {
      bladePts = [
        [0.062, 0.014], [0.155, 0.018], [0.190, 0.008], [0.232, 0.014],
        [0.196, -0.018], [0.062, -0.014],
      ];
    } else if (spec.id === 'bowie') {
      bladePts = [
        [0.062, 0.022], [0.175, 0.022], [0.215, 0.010], [0.268, 0.008],
        [0.220, -0.022], [0.062, -0.020],
      ];
    } else {
      // tactical_knife (tanto combat blade)
      bladePts = [
        [0.062, 0.016], [0.182, 0.016], [0.232, 0.004], [0.196, -0.016], [0.062, -0.016],
      ];
    }
    const blade = new THREE.Mesh(_extrudeKnifeProfile(bladePts, 0.0052, 0.0018), bladeMat);
    root.add(blade);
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
 * Na Butterfly, o giro é aplicado de forma sincronizada no `knifeRig.mesh` e nos dois cabos,
 * mantendo a mão do boneco (`rightHandNode`) acompanhando o punho sem desconectar.
 */
export class KnifeEquipAnimator {
  constructor() {
    this.active = false;
    this.elapsed = 0;
    this.duration = 0.55;
    this.knifeRig = null;
    this.rightHandNode = null;
    this._handBasePos = new THREE.Vector3();
    this._handBaseRot = new THREE.Euler();
  }

  triggerEquip(knifeRig, rightHandNode = null) {
    this.knifeRig = knifeRig;
    this.rightHandNode = rightHandNode;
    if (rightHandNode) {
      this._handBasePos.copy(rightHandNode.position);
      this._handBaseRot.copy(rightHandNode.rotation);
    }
    this.active = true;
    this.elapsed = 0;
  }

  update(dt) {
    if (!this.active || !this.knifeRig) return false;
    this.elapsed += dt;
    const t = Math.min(1, this.elapsed / this.duration);
    const ease = 1 - Math.pow(1 - t, 3);
    const style = this.knifeRig.spec?.drawStyle || 'slash';

    if (style === 'butterfly_flip') {
      const spinAngle = (1 - ease) * Math.PI * 2;
      this.knifeRig.mesh.rotation.x = spinAngle;
      this.knifeRig.mesh.rotation.z = Math.sin(t * Math.PI) * 0.35;

      if (this.knifeRig.leftHandlePivot && this.knifeRig.rightHandlePivot) {
        const openAngle = Math.sin(t * Math.PI) * 0.65;
        this.knifeRig.leftHandlePivot.rotation.x = openAngle;
        this.knifeRig.rightHandlePivot.rotation.x = -openAngle;
      }

      // Mão acompanha o eixo do punho sem sair da empunhadura
      if (this.rightHandNode) {
        this.rightHandNode.rotation.x = this._handBaseRot.x + Math.sin(t * Math.PI) * 0.32;
        this.rightHandNode.rotation.z = this._handBaseRot.z + Math.sin(t * Math.PI) * 0.18;
      }
    } else if (style === 'karambit_spin' || style === 'falchion_twirl') {
      this.knifeRig.mesh.rotation.y = (1 - ease) * Math.PI * 2;
      if (this.rightHandNode) {
        this.rightHandNode.rotation.y = this._handBaseRot.y + Math.sin(t * Math.PI) * 0.35;
      }
    } else if (style === 'bayonet_thrust') {
      this.knifeRig.mesh.position.z = -Math.sin(t * Math.PI) * 0.08;
      if (this.rightHandNode) {
        this.rightHandNode.position.z = this._handBasePos.z - Math.sin(t * Math.PI) * 0.05;
      }
    } else {
      this.knifeRig.mesh.rotation.z = Math.sin(t * Math.PI) * 0.65;
      this.knifeRig.mesh.rotation.x = (1 - ease) * 0.7;
      if (this.rightHandNode) {
        this.rightHandNode.rotation.z = this._handBaseRot.z + Math.sin(t * Math.PI) * 0.25;
      }
    }

    if (t >= 1) {
      this.active = false;
      this.knifeRig.mesh.rotation.set(0, 0, 0);
      this.knifeRig.mesh.position.set(0, 0, 0);
      if (this.knifeRig.leftHandlePivot) this.knifeRig.leftHandlePivot.rotation.set(0, 0, 0);
      if (this.knifeRig.rightHandlePivot) this.knifeRig.rightHandlePivot.rotation.set(0, 0, 0);
      if (this.rightHandNode) {
        this.rightHandNode.rotation.copy(this._handBaseRot);
        this.rightHandNode.position.copy(this._handBasePos);
      }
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
export function createEndMatchSummaryOverlay({ onPlayAgain, onBackToLobby } = {}) {
  let el = document.getElementById('cs-end-match-overlay');
  if (el) el.remove();

  el = document.createElement('div');
  el.id = 'cs-end-match-overlay';
  el.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 9998;
    display: none;
    align-items: center;
    justify-content: center;
    background: rgba(6, 10, 16, 0.84);
    backdrop-filter: blur(6px);
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    color: #f8fafc;
  `;

  el.innerHTML = `
    <div style="
      width: min(560px, 92vw);
      background: #111827;
      border: 1px solid rgba(255,255,255,0.14);
      border-radius: 12px;
      padding: 24px 28px;
      box-shadow: 0 24px 60px rgba(0,0,0,0.65);
    ">
      <div id="cs-end-result" style="font-size: 13px; font-weight: 800; letter-spacing: 2px; color: #f0a500; text-transform: uppercase;">
        FIM DE PARTIDA
      </div>
      <h2 id="cs-end-title" style="margin: 4px 0 18px; font-size: 26px; font-weight: 800;">
        RESUMO DA PARTIDA
      </h2>

      <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-bottom: 16px;">
        <div style="background: rgba(255,255,255,0.04); padding: 14px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.08);">
          <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase;">Pontuação Ganha</div>
          <div id="cs-end-score" style="font-size: 24px; font-weight: 800; color: #38bdf8; margin-top: 4px;">+0 PTS</div>
        </div>
        <div style="background: rgba(255,255,255,0.04); padding: 14px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.08);">
          <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase;">Moedas Ganhas</div>
          <div id="cs-end-coins" style="font-size: 24px; font-weight: 800; color: #facc15; margin-top: 4px;">+0</div>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 22px;">
        <div style="background: rgba(255,255,255,0.03); padding: 10px; border-radius: 8px; text-align: center;">
          <div style="font-size: 11px; color: #94a3b8;">ABATES</div>
          <div id="cs-end-kills" style="font-size: 18px; font-weight: 700; margin-top: 2px;">0</div>
        </div>
        <div style="background: rgba(255,255,255,0.03); padding: 10px; border-radius: 8px; text-align: center;">
          <div style="font-size: 11px; color: #94a3b8;">MORTES</div>
          <div id="cs-end-deaths" style="font-size: 18px; font-weight: 700; margin-top: 2px;">0</div>
        </div>
        <div style="background: rgba(255,255,255,0.03); padding: 10px; border-radius: 8px; text-align: center;">
          <div style="font-size: 11px; color: #94a3b8;">HEADSHOTS</div>
          <div id="cs-end-hs" style="font-size: 18px; font-weight: 700; margin-top: 2px;">0</div>
        </div>
        <div style="background: rgba(255,255,255,0.03); padding: 10px; border-radius: 8px; text-align: center;">
          <div style="font-size: 11px; color: #94a3b8;">PRECISÃO</div>
          <div id="cs-end-acc" style="font-size: 18px; font-weight: 700; margin-top: 2px;">0%</div>
        </div>
      </div>

      <div style="display: flex; gap: 12px; justify-content: flex-end;">
        <button id="cs-end-lobby-btn" style="
          padding: 10px 18px;
          border-radius: 6px;
          border: 1px solid rgba(255,255,255,0.2);
          background: transparent;
          color: #f8fafc;
          font-weight: 700;
          cursor: pointer;
        ">VOLTAR AO LOBBY</button>
        <button id="cs-end-again-btn" style="
          padding: 10px 20px;
          border-radius: 6px;
          border: none;
          background: #f0a500;
          color: #090d16;
          font-weight: 800;
          cursor: pointer;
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

  return {
    element: el,
    open(stats = {}) {
      const victory = stats.victory ?? true;
      const resEl = el.querySelector('#cs-end-result');
      const titleEl = el.querySelector('#cs-end-title');
      if (resEl) {
        resEl.textContent = victory ? 'VITÓRIA DA EQUIPE' : 'PARTIDA ENCERRADA';
        resEl.style.color = victory ? '#4ade80' : '#f87171';
      }
      if (titleEl) titleEl.textContent = stats.mapName ? `RESUMO // ${stats.mapName}` : 'RESUMO DA PARTIDA';

      el.querySelector('#cs-end-score').textContent = `+${stats.scoreEarned ?? 0} PTS`;
      el.querySelector('#cs-end-coins').textContent = `+${stats.coinsEarned ?? 0}`;
      el.querySelector('#cs-end-kills').textContent = String(stats.kills ?? 0);
      el.querySelector('#cs-end-deaths').textContent = String(stats.deaths ?? 0);
      el.querySelector('#cs-end-hs').textContent = String(stats.headshots ?? 0);
      el.querySelector('#cs-end-acc').textContent = `${stats.accuracyPercent ?? 0}%`;

      el.style.display = 'flex';
    },
    close() {
      el.style.display = 'none';
    },
  };
}
