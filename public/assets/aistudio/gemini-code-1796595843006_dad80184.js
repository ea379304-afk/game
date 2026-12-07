import * as THREE from 'three';

/**
 * ============================================================================
 * 1. TELA DE CARREGAMENTO ESTILO CS:GO (DIFERENTE A CADA PARTIDA)
 * ============================================================================
 */
const LOADING_PRESETS = [
  {
    tag: 'OPERAÇÃO ARENA TÁTICA // SETOR A-01',
    bgGradient: 'linear-gradient(135deg, #0d1117 0%, #1b2432 52%, #2c1d14 100%)',
    accentColor: '#f0a500',
    stance: 'shoulder_guard', // arma apoiada no ombro direito
    cameraPose: { x: 0, y: 1.48, z: 3.6 },
    tip: 'Use varandas, telhados e carros para ângulos elevados; compre antes da barreira de 10s cair.',
  },
  {
    tag: 'ASSALTO NOTURNO // ROTA PRINCIPAL',
    bgGradient: 'linear-gradient(125deg, #090d16 0%, #132238 55%, #1d142b 100%)',
    accentColor: '#38bdf8',
    stance: 'shoulder_ready',
    cameraPose: { x: 0.45, y: 1.52, z: 3.45 },
    tip: 'Troque para a faca ao flanquear para ganhar mobilidade e use o giro da Butterfly com ritmo.',
  },
  {
    tag: 'CONFRONTO URBANO // BOMBSITES A & B',
    bgGradient: 'linear-gradient(140deg, #14110f 0%, #2b1e16 50%, #18222c 100%)',
    accentColor: '#fb7185',
    stance: 'shoulder_canted',
    cameraPose: { x: -0.45, y: 1.45, z: 3.55 },
    tip: 'Controle o Meio e as portas duplas; proteja os ângulos durante os 10s iniciais de compra.',
  },
  {
    tag: 'COMPLEXO INDUSTRIAL // ALERTA MÁXIMO',
    bgGradient: 'linear-gradient(130deg, #0e1418 0%, #1c2b33 55%, #2b2312 100%)',
    accentColor: '#facc15',
    stance: 'shoulder_guard',
    cameraPose: { x: 0, y: 1.55, z: 3.7 },
    tip: 'Suba nas rampas e contêineres para ter visão ampla, mas não fique parado no aberto.',
  },
];

let lastLoadingPresetIndex = -1;

export function pickNextLoadingPreset() {
  if (LOADING_PRESETS.length <= 1) return LOADING_PRESETS[0];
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

  if (rig.spine) {
    rig.spine.rotation.set(0.04 + breath * 0.5, stance === 'shoulder_canted' ? -0.14 : 0.06, 0);
  }
  if (rig.headGroup) {
    rig.headGroup.rotation.set(-0.04 - breath * 0.4, stance === 'shoulder_canted' ? 0.14 : -0.05, 0);
  }

  const rightArm = rig.limbs?.rightArm;
  const leftArm = rig.limbs?.leftArm;

  // Braço direito erguido apoiando a arma no ombro direito
  if (rightArm) {
    rightArm.root.rotation.set(-1.18 + breath, -0.22, -0.12);
    rightArm.joint.rotation.set(-0.82, 0, 0);
  }

  // Braço esquerdo cruzado segurando o guarda-mão / frente da arma
  if (leftArm) {
    leftArm.root.rotation.set(-1.05 + breath, 0.48, 0.25);
    leftArm.joint.rotation.set(-0.75, 0, 0);
  }

  // Encaixa a arma apoiada no ombro direito
  if (weaponObj) {
    const mountParent = rightArm?.handMount || rightArm?.end || rig.chest || rig.root;
    if (weaponObj.parent !== mountParent) {
      mountParent.add(weaponObj);
    }
    weaponObj.position.set(0.02, -0.16, 0.24);
    weaponObj.rotation.set(0.18, Math.PI, stance === 'shoulder_canted' ? -0.22 : -0.08);
  }
}

/**
 * Cria/atualiza o overlay HTML/CSS da tela de carregamento estilo CS:GO
 * com barra de carregamento na parte de baixo.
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
    pointer-events: none;
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    color: #f8fafc;
    background: linear-gradient(135deg, #0d1117 0%, #1b2432 55%, #2c1d14 100%);
  `;

  el.innerHTML = `
    <div style="
      padding: 24px 32px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0) 100%);
    ">
      <div>
        <div id="cs-load-tag" style="font-size: 12px; letter-spacing: 2.5px; font-weight: 700; color: #f0a500; text-transform: uppercase;">
          OPERAÇÃO TÁTICA
        </div>
        <div id="cs-load-map" style="font-size: 28px; font-weight: 800; letter-spacing: 1px; margin-top: 2px;">
          CARREGANDO MAPA
        </div>
      </div>
      <div id="cs-load-mode" style="
        padding: 6px 14px;
        border-radius: 4px;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 1.5px;
        background: rgba(255,255,255,0.08);
        border: 1px solid rgba(255,255,255,0.18);
        text-transform: uppercase;
      ">COMPETITIVO</div>
    </div>

    <div style="
      padding: 22px 32px 28px;
      background: linear-gradient(0deg, rgba(5,8,13,0.92) 0%, rgba(5,8,13,0.65) 70%, rgba(5,8,13,0) 100%);
    ">
      <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 8px;">
        <span id="cs-load-status" style="font-size: 13px; font-weight: 600; color: #cbd5e1;">
          Preparando operadores e texturas...
        </span>
        <span id="cs-load-percent" style="font-size: 18px; font-weight: 800; color: #f0a500;">0%</span>
      </div>

      <div style="
        width: 100%;
        height: 8px;
        background: rgba(255,255,255,0.12);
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

      <div id="cs-load-tip" style="margin-top: 10px; font-size: 12px; color: #94a3b8;"></div>
    </div>
  `;

  document.body.appendChild(el);

  return {
    element: el,
    show(preset, mapName = 'MAPA TÁTICO', modeName = 'PARTIDA') {
      const p = preset || pickNextLoadingPreset();
      el.style.background = p.bgGradient;
      el.style.display = 'flex';

      const tagEl = el.querySelector('#cs-load-tag');
      const mapEl = el.querySelector('#cs-load-map');
      const modeEl = el.querySelector('#cs-load-mode');
      const tipEl = el.querySelector('#cs-load-tip');
      const fillEl = el.querySelector('#cs-load-bar-fill');
      const pctEl = el.querySelector('#cs-load-percent');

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
  width = 24,
  height = 4.2,
  depth = 0.45,
  x = 0,
  y = 0,
  z = 0,
  durationSeconds = 10,
  color = 0x00e5ff,
} = {}) {
  const group = new THREE.Group();
  group.name = 'prematch_rectangular_barrier';
  group.position.set(x, y, z);

  // Painel retangular semitransparente
  const panelMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), panelMat);
  panel.position.y = height / 2;
  group.add(panel);

  // Moldura retangular brilhante nas bordas
  const edgeMat = new THREE.MeshBasicMaterial({ color });
  const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(width, height, depth));
  const outline = new THREE.LineSegments(edges, edgeMat);
  outline.position.y = height / 2;
  group.add(outline);

  // Linhas horizontais de grade dentro do retângulo
  const barMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.35,
  });
  for (let i = 1; i <= 4; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(width - 0.2, 0.04, 0.08), barMat);
    bar.position.y = (height / 5) * i;
    group.add(bar);
  }

  let remaining = durationSeconds;
  let active = true;

  const collider = {
    minX: x - width / 2,
    maxX: x + width / 2,
    minY: y,
    maxY: y + height,
    minZ: z - depth / 2,
    maxZ: z + depth / 2,
    tag: 'prematch_barrier',
  };

  function update(dt) {
    if (!active) return { active: false, remaining: 0 };
    remaining = Math.max(0, remaining - dt);

    // Pulso visual suave enquanto ativa
    const pulse = 0.12 + Math.sin(performance.now() * 0.008) * 0.05;
    panelMat.opacity = pulse;

    if (remaining <= 0) {
      active = false;
      group.visible = false;
      return { active: false, remaining: 0, justExpired: true };
    }
    return { active: true, remaining: Math.ceil(remaining), exactRemaining: remaining };
  }

  function getColliderIfActive() {
    return active ? collider : null;
  }

  function skipNow() {
    remaining = 0;
    active = false;
    group.visible = false;
  }

  return {
    group,
    collider,
    update,
    getColliderIfActive,
    skipNow,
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

/**
 * Cria o modelo 3D da faca com pivô no cabo para encaixar na mão sem bug.
 */
export function buildKnifeMesh(knifeId = 'tactical_knife') {
  const spec = ALL_KNIVES_CATALOG.find((k) => k.id === knifeId) || ALL_KNIVES_CATALOG[0];
  const root = new THREE.Group();
  root.name = `knife_${spec.id}`;

  const handleMat = new THREE.MeshStandardMaterial({ color: spec.handleColor, roughness: 0.55, metalness: 0.25 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: spec.bladeColor, roughness: 0.22, metalness: 0.88 });
  const guardMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.75 });

  // Cabo (pivô em y=0 na empunhadura)
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.11, 12), handleMat);
  handle.position.set(0, -0.02, 0);
  root.add(handle);

  // Guarda / anel
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.014, 0.045), guardMat);
  guard.position.set(0, 0.038, 0);
  root.add(guard);

  // Lâmina apontando para frente (+Z)
  const bladeLen = spec.id === 'bowie' || spec.id === 'huntsman' ? 0.22 : 0.17;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.034, bladeLen), bladeMat);
  blade.position.set(0, 0.042, bladeLen * 0.5 + 0.01);
  root.add(blade);

  // Se for Butterfly, adiciona os dois cabos articulados
  let leftHandlePivot = null;
  let rightHandlePivot = null;
  if (spec.id === 'butterfly') {
    leftHandlePivot = new THREE.Group();
    leftHandlePivot.position.set(0, 0.038, 0);
    const hL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.12), handleMat);
    hL.position.set(0, -0.01, -0.055);
    leftHandlePivot.add(hL);
    root.add(leftHandlePivot);

    rightHandlePivot = new THREE.Group();
    rightHandlePivot.position.set(0, 0.038, 0);
    const hR = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.12), handleMat);
    hR.position.set(0, -0.01, -0.055);
    rightHandlePivot.add(hR);
    root.add(rightHandlePivot);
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
  }

  triggerEquip(knifeRig, rightHandNode = null) {
    this.knifeRig = knifeRig;
    this.rightHandNode = rightHandNode;
    this.active = true;
    this.elapsed = 0;
  }

  update(dt) {
    if (!this.active || !this.knifeRig) return false;
    this.elapsed += dt;
    const t = Math.min(1, this.elapsed / this.duration);
    // Ease-out cúbico suave
    const ease = 1 - Math.pow(1 - t, 3);
    const style = this.knifeRig.spec?.drawStyle || 'slash';

    if (style === 'butterfly_flip') {
      // Giro sincronizado da lâmina e dos dois cabos da Butterfly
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
        this.rightHandNode.rotation.x = Math.sin(t * Math.PI) * 0.32;
        this.rightHandNode.rotation.z = Math.sin(t * Math.PI) * 0.18;
      }
    } else if (style === 'karambit_spin' || style === 'falchion_twirl') {
      this.knifeRig.mesh.rotation.y = (1 - ease) * Math.PI * 2;
      if (this.rightHandNode) {
        this.rightHandNode.rotation.y = Math.sin(t * Math.PI) * 0.35;
      }
    } else if (style === 'bayonet_thrust') {
      this.knifeRig.mesh.position.z = Math.sin(t * Math.PI) * 0.08;
      if (this.rightHandNode) {
        this.rightHandNode.position.z = Math.sin(t * Math.PI) * 0.05;
      }
    } else {
      // Corte/movimento padrão de pegar para todas as outras facas
      this.knifeRig.mesh.rotation.z = Math.sin(t * Math.PI) * 0.65;
      this.knifeRig.mesh.rotation.x = (1 - ease) * 0.7;
      if (this.rightHandNode) {
        this.rightHandNode.rotation.z = Math.sin(t * Math.PI) * 0.25;
      }
    }

    if (t >= 1) {
      this.active = false;
      this.knifeRig.mesh.rotation.set(0, 0, 0);
      this.knifeRig.mesh.position.set(0, 0, 0);
      if (this.knifeRig.leftHandlePivot) this.knifeRig.leftHandlePivot.rotation.set(0, 0, 0);
      if (this.knifeRig.rightHandlePivot) this.knifeRig.rightHandlePivot.rotation.set(0, 0, 0);
      if (this.rightHandNode) {
        this.rightHandNode.rotation.set(0, 0, 0);
        this.rightHandNode.position.set(0, 0, 0);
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
 * Garante que a arma gire para exibir tanto o lado esquerdo quanto o lado direito
 * (e não fique travada mostrando apenas um lado).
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
      // Oscila suavemente entre -105° e +105° para mostrar ambos os lados da arma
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