import * as THREE from 'three';
import { SKINS_CATALOG_40 } from './skinsData.js';

/**
 * ============================================================================
 * CATÁLOGO DE ARMAS E SKINS (VISÍVEIS DOS DOIS LADOS)
 * ============================================================================
 */
export const WEAPONS_CATALOG = {
  ak47: {
    id: 'ak47',
    name: 'AK-47',
    slot: 'primary',
    category: 'rifle',
    price: 2700,
    damage: 38,
    headshotMultiplier: 3.2,
    fireRate: 0.105, // ~570 RPM
    magSize: 30,
    reloadTime: 2.0,
    recoilKick: { pitch: 0.052, yaw: 0.018, zKick: 0.055 },
    spreadHip: 0.022,
    spreadAds: 0.006,
    hasScope: false,
    length: 0.88,
  },
  m4a1: {
    id: 'm4a1',
    name: 'M4A1-S Tático',
    slot: 'primary',
    category: 'rifle',
    price: 2900,
    damage: 34,
    headshotMultiplier: 3.1,
    fireRate: 0.088, // ~680 RPM
    magSize: 30,
    reloadTime: 1.85,
    recoilKick: { pitch: 0.042, yaw: 0.014, zKick: 0.045 },
    spreadHip: 0.017,
    spreadAds: 0.004,
    hasScope: true,
    adsFov: 56,
    length: 0.84,
  },
  awm: {
    id: 'awm',
    name: 'AWM Sniper',
    slot: 'primary',
    category: 'sniper',
    price: 4750,
    damage: 115,
    headshotMultiplier: 4.0,
    fireRate: 1.15,
    magSize: 5,
    reloadTime: 2.5,
    recoilKick: { pitch: 0.145, yaw: 0.025, zKick: 0.14 },
    spreadHip: 0.075,
    spreadAds: 0.0005,
    hasScope: true,
    adsFov: 28,
    length: 1.16,
  },
  deagle: {
    id: 'deagle',
    name: 'Desert Eagle',
    slot: 'secondary',
    category: 'pistol',
    price: 700,
    damage: 56,
    headshotMultiplier: 3.4,
    fireRate: 0.24,
    magSize: 7,
    reloadTime: 1.5,
    recoilKick: { pitch: 0.085, yaw: 0.022, zKick: 0.075 },
    spreadHip: 0.024,
    spreadAds: 0.008,
    hasScope: false,
    length: 0.29,
  },
  usp: {
    id: 'usp',
    name: 'USP-Tático',
    slot: 'secondary',
    category: 'pistol',
    price: 0,
    damage: 29,
    headshotMultiplier: 3.2,
    fireRate: 0.13,
    magSize: 12,
    reloadTime: 1.35,
    recoilKick: { pitch: 0.028, yaw: 0.009, zKick: 0.028 },
    spreadHip: 0.014,
    spreadAds: 0.004,
    hasScope: false,
    length: 0.26,
  },
};

export const DETAILED_WEAPON_IDS = new Set(['ak47', 'akr', 'm4a1', 'awm', 'deagle', 'usp']);

export function resolveDetailedWeaponSpec(weaponId = 'ak47') {
  const key = weaponId === 'akr' ? 'ak47' : weaponId;
  return WEAPONS_CATALOG[key] || WEAPONS_CATALOG.ak47;
}

export const WEAPON_SKINS_CATALOG = {
  default: {
    id: 'default',
    name: 'Padrão de Fábrica',
    primaryColor: '#252930',
    secondaryColor: '#4b5563',
    accentColor: '#9ca3af',
    woodOrGripColor: '#6b3e26',
    pattern: 'clean',
    roughness: 0.42,
    metalness: 0.72,
  },
  redline: {
    id: 'redline',
    name: 'Linha Vermelha',
    primaryColor: '#16181d',
    secondaryColor: '#dc2626',
    accentColor: '#ef4444',
    woodOrGripColor: '#1f242d',
    pattern: 'stripes',
    roughness: 0.36,
    metalness: 0.75,
  },
  dragon_gold: {
    id: 'dragon_gold',
    name: 'Ouro Imperial',
    primaryColor: '#1b1612',
    secondaryColor: '#eab308',
    accentColor: '#fde047',
    woodOrGripColor: '#451a03',
    pattern: 'scales',
    roughness: 0.26,
    metalness: 0.88,
  },
  arctic_frost: {
    id: 'arctic_frost',
    name: 'Geada Ártica',
    primaryColor: '#e2e8f0',
    secondaryColor: '#0284c7',
    accentColor: '#38bdf8',
    woodOrGripColor: '#1e293b',
    pattern: 'camo',
    roughness: 0.32,
    metalness: 0.65,
  },
  phantom_carbon: {
    id: 'phantom_carbon',
    name: 'Carbono Fantasma',
    primaryColor: '#111317',
    secondaryColor: '#7c3aed',
    accentColor: '#c084fc',
    woodOrGripColor: '#18181b',
    pattern: 'carbon',
    roughness: 0.3,
    metalness: 0.82,
  },
};

function resolveSkinSpec(skinId = 'default', weaponSpecId = 'ak47') {
  if (typeof skinId === 'string' && WEAPON_SKINS_CATALOG[skinId]) {
    return WEAPON_SKINS_CATALOG[skinId];
  }
  const numId = Number(skinId);
  if (!Number.isFinite(numId) || numId <= 0) {
    if (weaponSpecId === 'awm') {
      return {
        ...WEAPON_SKINS_CATALOG.default,
        primaryColor: '#2f4532',
        secondaryColor: '#1e2c20',
        accentColor: '#94a3b8',
        woodOrGripColor: '#263829',
      };
    }
    return WEAPON_SKINS_CATALOG.default;
  }

  const meta = SKINS_CATALOG_40.find((s) => s.id === numId);
  if (!meta) return WEAPON_SKINS_CATALOG.default;

  const patStr = String(meta.pattern || '');
  let pattern = 'clean';
  if (patStr.includes('stripe') || patStr.includes('racing') || patStr.includes('cyber') || patStr.includes('asiimov') || patStr.includes('fade')) {
    pattern = 'stripes';
  } else if (patStr.includes('scale') || patStr.includes('dragon') || patStr.includes('tiger') || patStr.includes('lightning')) {
    pattern = 'scales';
  } else if (patStr.includes('camo') || patStr.includes('arctic') || patStr.includes('cryo') || patStr.includes('aurora') || patStr.includes('hyper')) {
    pattern = 'camo';
  } else if (patStr.includes('carbon') || patStr.includes('grid') || patStr.includes('matrix') || patStr.includes('rgb') || patStr.includes('holo')) {
    pattern = 'carbon';
  }

  return {
    id: `skin_${meta.id}`,
    name: meta.name || `Skin #${meta.id}`,
    primaryColor: meta.primary || '#252930',
    secondaryColor: meta.secondary || '#4b5563',
    accentColor: meta.accent || '#9ca3af',
    woodOrGripColor: numId === 8 ? '#6b3e26' : (meta.secondary || '#1f242d'),
    pattern,
    roughness: meta.roughness ?? 0.34,
    metalness: meta.metalness ?? 0.78,
  };
}

/**
 * Gera textura de skin para ambos os lados da arma (esquerdo e direito),
 * com marcação clara do lado ('L' / 'R') e padrão visual simétrico/detalhado.
 */
function createDualSideSkinTexture(skinSpec, sideTag = 'DUAL') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = skinSpec.primaryColor;
  ctx.fillRect(0, 0, 512, 512);

  if (skinSpec.pattern === 'stripes') {
    ctx.fillStyle = skinSpec.secondaryColor;
    for (let i = -256; i < 768; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 24, 0);
      ctx.lineTo(i - 120, 512);
      ctx.lineTo(i - 144, 512);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = skinSpec.accentColor;
    ctx.fillRect(0, 236, 512, 18);
  } else if (skinSpec.pattern === 'scales') {
    ctx.strokeStyle = skinSpec.secondaryColor;
    ctx.lineWidth = 4;
    for (let y = 0; y < 512; y += 32) {
      for (let x = 0; x < 512; x += 32) {
        ctx.beginPath();
        ctx.arc(x + ((y / 32) % 2) * 16, y, 16, 0, Math.PI);
        ctx.stroke();
      }
    }
  } else if (skinSpec.pattern === 'camo') {
    ctx.fillStyle = skinSpec.secondaryColor;
    for (let i = 0; i < 24; i++) {
      const cx = ((i * 97) % 440) + 36;
      const cy = ((i * 131) % 440) + 36;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 42, 20, i * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (skinSpec.pattern === 'carbon') {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 0; y < 512; y += 16) {
      for (let x = 0; x < 512; x += 16) {
        if (((x + y) / 16) % 2 === 0) ctx.fillRect(x, y, 8, 8);
      }
    }
    ctx.fillStyle = skinSpec.secondaryColor;
    ctx.fillRect(0, 120, 512, 12);
    ctx.fillRect(0, 380, 512, 12);
  } else {
    // Escovado metálico sutil para Padrão de Fábrica
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let y = 0; y < 512; y += 8) {
      ctx.fillRect(0, y, 512, 2);
    }
    ctx.fillStyle = skinSpec.secondaryColor;
    ctx.fillRect(0, 140, 512, 8);
    ctx.fillRect(0, 364, 512, 8);
  }

  // Faixa de detalhe e emblema lateral visível em ambos os lados
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(28, 175, 456, 162);
  ctx.strokeStyle = skinSpec.accentColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 175, 456, 162);

  ctx.fillStyle = skinSpec.accentColor;
  ctx.font = '900 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(skinSpec.name || 'TÁTICO').toUpperCase().slice(0, 20), 256, 242);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 22px monospace';
  ctx.fillText(`SIDE // ${sideTag}`, 256, 292);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Constrói uma arma 3D detalhada (AK-47, M4A1, AWM, Deagle, USP)
 * com placas de skin dedicadas no LADO ESQUERDO e no LADO DIREITO.
 */
export function buildDetailedWeaponMesh(weaponId = 'ak47', skinId = 'default') {
  const spec = resolveDetailedWeaponSpec(weaponId);
  const skin = resolveSkinSpec(skinId, spec.id);

  const root = new THREE.Group();
  root.name = `weapon_${spec.id}_${skin.id}`;

  const leftTex = createDualSideSkinTexture(skin, 'LEFT');
  const rightTex = createDualSideSkinTexture(skin, 'RIGHT');

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: leftTex,
    roughness: skin.roughness,
    metalness: skin.metalness,
  });

  const leftSideSkinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: leftTex,
    roughness: skin.roughness,
    metalness: skin.metalness,
  });

  const rightSideSkinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: rightTex,
    roughness: skin.roughness,
    metalness: skin.metalness,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x181b20,
    roughness: 0.35,
    metalness: 0.88,
  });

  const furnitureMat = new THREE.MeshStandardMaterial({
    color: skin.woodOrGripColor,
    roughness: 0.58,
    metalness: 0.18,
  });

  // Receptor central (cano aponta para -Z no espaço da arma)
  const recLen = spec.category === 'pistol' ? 0.18 : 0.34;
  const recH = spec.category === 'pistol' ? 0.055 : 0.085;
  const recW = spec.category === 'pistol' ? 0.036 : 0.056;

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(recW, recH, recLen), bodyMat);
  receiver.position.set(0, 0.02, 0);
  receiver.castShadow = true;
  root.add(receiver);

  // Placas laterais dedicadas (garantem que LADO ESQUERDO e LADO DIREITO tenham arte nítida)
  const leftPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.008, recH * 0.84, recLen * 0.88),
    leftSideSkinMat
  );
  leftPlate.position.set(recW * 0.5 + 0.004, 0.02, 0);
  leftPlate.name = 'weapon_left_side_plate';
  root.add(leftPlate);

  const rightPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.008, recH * 0.84, recLen * 0.88),
    rightSideSkinMat
  );
  rightPlate.position.set(-recW * 0.5 - 0.004, 0.02, 0);
  rightPlate.name = 'weapon_right_side_plate';
  root.add(rightPlate);

  // Empunhadura (grip) + guarda-mato
  const grip = new THREE.Mesh(
    new THREE.BoxGeometry(recW * 0.82, 0.11, 0.042),
    furnitureMat
  );
  grip.position.set(0, -0.055, recLen * 0.35);
  grip.rotation.x = 0.24;
  root.add(grip);

  const triggerGuard = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 0.022, 0.044),
    darkSteelMat
  );
  triggerGuard.position.set(0, -0.026, recLen * 0.15);
  root.add(triggerGuard);

  // Carregador (magazine)
  const magGroup = new THREE.Group();
  magGroup.name = 'weapon_magazine';
  if (spec.category !== 'pistol') {
    const isAk = spec.id === 'ak47';
    const mag = new THREE.Mesh(
      new THREE.BoxGeometry(recW * 0.72, isAk ? 0.19 : 0.15, isAk ? 0.062 : 0.048),
      isAk ? furnitureMat : darkSteelMat
    );
    mag.position.set(0, -0.095, -0.04);
    mag.rotation.x = isAk ? 0.32 : 0.14;
    magGroup.add(mag);
  }
  root.add(magGroup);

  // Cano dianteiro e guarda-mão / silenciador
  const barrelLen = spec.id === 'awm' ? 0.58 : spec.category === 'pistol' ? 0.08 : 0.34;
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.013, barrelLen, 14),
    darkSteelMat
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.035, -recLen * 0.5 - barrelLen * 0.5);
  root.add(barrel);

  let extraMuzzleLen = 0;
  if (spec.id === 'm4a1' || spec.id === 'usp') {
    const suppLen = spec.id === 'm4a1' ? 0.15 : 0.14;
    const suppRad = spec.id === 'm4a1' ? 0.020 : 0.016;
    const suppressor = new THREE.Mesh(
      new THREE.CylinderGeometry(suppRad, suppRad, suppLen, 14),
      darkSteelMat
    );
    suppressor.rotation.x = Math.PI / 2;
    suppressor.position.set(0, 0.035, -recLen * 0.5 - barrelLen - suppLen * 0.36);
    root.add(suppressor);
    extraMuzzleLen = suppLen * 0.72;
  }

  if (spec.category !== 'pistol') {
    const handguard = new THREE.Mesh(
      new THREE.BoxGeometry(recW * 1.04, recH * 0.82, barrelLen * 0.62),
      spec.id === 'ak47' ? furnitureMat : darkSteelMat
    );
    handguard.position.set(0, 0.025, -recLen * 0.5 - barrelLen * 0.32);
    root.add(handguard);

    // Coronha traseira
    const stock = new THREE.Mesh(
      new THREE.BoxGeometry(recW * 0.9, recH * 0.92, 0.24),
      spec.id === 'ak47' ? furnitureMat : darkSteelMat
    );
    stock.position.set(0, 0.005, recLen * 0.5 + 0.12);
    stock.rotation.x = -0.08;
    root.add(stock);
  }

  // Mira telescópica na AWM ou trilho/mira na M4A1 ou alça de mira na AK-47 / pistolas
  if (spec.id === 'awm') {
    const scopeTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.024, 0.26, 16),
      darkSteelMat
    );
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0, 0.088, -0.02);
    root.add(scopeTube);

    const lensMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.1,
      metalness: 0.9,
    });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.02, 16), lensMat);
    lens.rotation.y = Math.PI;
    lens.position.set(0, 0.088, -0.151);
    root.add(lens);
  } else if (spec.id === 'm4a1') {
    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.036, 0.09), darkSteelMat);
    sight.position.set(0, 0.075, -0.01);
    root.add(sight);
  } else {
    const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.014, 0.02), darkSteelMat);
    rearSight.position.set(0, 0.052, recLen * 0.35);
    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.016, 0.014), darkSteelMat);
    frontSight.position.set(0, 0.052, -recLen * 0.44);
    root.add(rearSight, frontSight);
  }

  // Ponto da boca do cano (muzzle) para disparo e flash
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.035, -recLen * 0.5 - barrelLen - extraMuzzleLen - 0.02);
  root.add(muzzlePoint);

  const muzzleFlash = new THREE.Mesh(
    new THREE.ConeGeometry(0.055, 0.16, 10),
    new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.9,
    })
  );
  muzzleFlash.rotation.x = -Math.PI / 2;
  muzzleFlash.visible = false;
  muzzlePoint.add(muzzleFlash);

  return {
    mesh: root,
    spec,
    skin,
    muzzlePoint,
    muzzleFlash,
    magGroup,
    dispose() {
      root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      leftTex.dispose();
      rightTex.dispose();
    },
  };
}

/**
 * ============================================================================
 * SISTEMA DE BALÍSTICA, RECUO E DISPAROS
 * ============================================================================
 */
export class TacticalBallisticsController {
  constructor(scene, { onHitTarget = null, onAmmoChange = null } = {}) {
    this.scene = scene;
    this.onHitTarget = onHitTarget;
    this.onAmmoChange = onAmmoChange;

    this.activeWeaponRig = null;
    this.ammoInMag = 30;
    this.cooldown = 0;
    this.isReloading = false;
    this.reloadTimer = 0;

    // Estado de recuo (kick) e recuperação suave
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.recoilZ = 0;
    this.flashTimer = 0;
    this.tracers = [];
  }

  equipWeapon(weaponRig, { clip = null } = {}) {
    this.activeWeaponRig = weaponRig || null;
    const magSize = weaponRig?.spec?.magSize ?? 30;
    this.ammoInMag = typeof clip === 'number' ? Math.max(0, Math.min(magSize, clip)) : magSize;
    this.cooldown = 0;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.recoilZ = 0;

    if (this.onAmmoChange && weaponRig) {
      this.onAmmoChange(this.ammoInMag, magSize, false);
    }
  }

  reload() {
    if (!this.activeWeaponRig || this.isReloading) return;
    const magSize = this.activeWeaponRig.spec.magSize;
    if (this.ammoInMag >= magSize) return;

    this.isReloading = true;
    this.reloadTimer = this.activeWeaponRig.spec.reloadTime;
    if (this.onAmmoChange) {
      this.onAmmoChange(this.ammoInMag, magSize, true);
    }
  }

  /**
   * Dispara a partir da câmera/origem na direção da mira, testando colisão
   * contra `colliders` (respeitando altura Y para permitir atirar sobre/de cima de coberturas)
   * e contra alvos/bots (`targets`).
   */
  fire({
    origin,
    direction,
    isAds = false,
    colliders = [],
    targets = [],
    shooterHeightY = 0,
  }) {
    if (!this.activeWeaponRig || this.isReloading || this.cooldown > 0) {
      return { fired: false, reason: this.isReloading ? 'reloading' : 'cooldown' };
    }

    if (this.ammoInMag <= 0) {
      this.reload();
      return { fired: false, reason: 'empty' };
    }

    const spec = this.activeWeaponRig.spec;
    this.ammoInMag -= 1;
    this.cooldown = spec.fireRate;

    // Aplica dispersão da mira
    const spread = isAds ? spec.spreadAds : spec.spreadHip;
    const dir = direction
      .clone()
      .add(
        new THREE.Vector3(
          (Math.random() - 0.5) * spread,
          (Math.random() - 0.5) * spread,
          (Math.random() - 0.5) * spread
        )
      )
      .normalize();

    // Aplica recuo (kick) na arma e câmera
    this.recoilPitch = Math.min(0.35, this.recoilPitch + spec.recoilKick.pitch);
    this.recoilYaw += (Math.random() - 0.5) * 2 * spec.recoilKick.yaw;
    this.recoilZ = Math.min(0.28, this.recoilZ + spec.recoilKick.zKick);

    // Ativa muzzle flash
    if (this.activeWeaponRig.muzzleFlash) {
      this.activeWeaponRig.muzzleFlash.visible = true;
      this.activeWeaponRig.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
      this.flashTimer = 0.045;
    }

    // Calcula distância até o primeiro obstáculo sólido do mapa
    const maxRange = 160;
    let hitDist = maxRange;
    let hitPoint = origin.clone().addScaledVector(dir, maxRange);
    let hitColliderTag = null;

    for (const c of colliders) {
      if (c.tag === 'target') continue;
      // Se o atirador está no alto de uma estrutura/telhado/carro e mira abaixo do topo, ignora colisão do próprio piso
      if (shooterHeightY >= c.maxY - 0.15 && dir.y < 0.05) continue;

      const t = this._intersectRayCollider(origin, dir, c);
      if (t !== null && t > 0.05 && t < hitDist) {
        hitDist = t;
        hitPoint = origin.clone().addScaledVector(dir, t);
        hitColliderTag = c.tag || 'wall';
      }
    }

    // Verifica acerto em alvos/bots antes do obstáculo
    let hitTargetResult = null;
    for (const target of targets) {
      const pos = target?.position || target?.pos;
      const isDead = target?.isDead ?? (target?.alive === false);
      if (!target || isDead || !pos) continue;
      const box = {
        minX: pos.x - (target.radius || 0.45),
        maxX: pos.x + (target.radius || 0.45),
        minY: pos.y,
        maxY: pos.y + (target.height || 1.8),
        minZ: pos.z - (target.radius || 0.45),
        maxZ: pos.z + (target.radius || 0.45),
      };
      const t = this._intersectRayAABB(origin, dir, box);
      if (t !== null && t > 0.05 && t < hitDist) {
        hitDist = t;
        hitPoint = origin.clone().addScaledVector(dir, t);
        const headY = pos.y + (target.height || 1.8) * 0.78;
        const isHeadshot = hitPoint.y >= headY;
        const dmg = Math.round(spec.damage * (isHeadshot ? spec.headshotMultiplier : 1));
        hitTargetResult = {
          target,
          damage: dmg,
          isHeadshot,
          hitPoint,
        };
      }
    }

    // Cria rastro visual rápido do tiro (mapeia muzzle de viewmodel para mundo se estiver em cena separada)
    const startPos = new THREE.Vector3();
    if (this.activeWeaponRig.muzzlePoint) {
      this.activeWeaponRig.muzzlePoint.updateWorldMatrix(true, false);
      this.activeWeaponRig.muzzlePoint.getWorldPosition(startPos);
      if (startPos.distanceToSquared(origin) > 4.0) {
        const upVec = new THREE.Vector3(0, 1, 0);
        const fwd = dir.clone().normalize();
        const right = new THREE.Vector3().crossVectors(fwd, upVec);
        if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
        else right.normalize();
        const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
        startPos
          .copy(origin)
          .addScaledVector(right, 0.16)
          .addScaledVector(up, -0.09)
          .addScaledVector(fwd, 0.62);
      }
    } else {
      startPos.copy(origin);
    }
    this._spawnTracer(startPos, hitPoint);

    if (hitTargetResult && this.onHitTarget) {
      this.onHitTarget(hitTargetResult);
    }

    if (this.onAmmoChange) {
      this.onAmmoChange(this.ammoInMag, spec.magSize, false);
    }

    if (this.ammoInMag === 0) {
      this.reload();
    }

    return {
      fired: true,
      hitPoint,
      hitColliderTag,
      hitTarget: hitTargetResult,
      recoilDelta: {
        pitch: spec.recoilKick.pitch,
        yaw: (Math.random() - 0.5) * spec.recoilKick.yaw,
      },
    };
  }

  /**
   * Atualiza recuo, recarga, muzzle flash e rastros de tiro.
   * Retorna o deslocamento de recuo aplicado na malha da arma.
   */
  update(dt) {
    if (this.cooldown > 0) {
      this.cooldown = Math.max(0, this.cooldown - dt);
    }

    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0 && this.activeWeaponRig?.muzzleFlash) {
        this.activeWeaponRig.muzzleFlash.visible = false;
      }
    }

    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.activeWeaponRig?.magGroup) {
        const prog = 1 - Math.max(0, this.reloadTimer / this.activeWeaponRig.spec.reloadTime);
        this.activeWeaponRig.magGroup.position.y = -Math.sin(prog * Math.PI) * 0.14;
      }
      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        this.ammoInMag = this.activeWeaponRig.spec.magSize;
        if (this.activeWeaponRig?.magGroup) {
          this.activeWeaponRig.magGroup.position.y = 0;
        }
        if (this.onAmmoChange) {
          this.onAmmoChange(this.ammoInMag, this.activeWeaponRig.spec.magSize, false);
        }
      }
    }

    // Recuperação suave do recuo
    const recoverSpeed = Math.min(1, dt * 14);
    this.recoilPitch = THREE.MathUtils.lerp(this.recoilPitch, 0, recoverSpeed);
    this.recoilYaw = THREE.MathUtils.lerp(this.recoilYaw, 0, recoverSpeed);
    this.recoilZ = THREE.MathUtils.lerp(this.recoilZ, 0, recoverSpeed);

    if (this.activeWeaponRig?.mesh) {
      this.activeWeaponRig.mesh.rotation.x = this.recoilPitch;
      this.activeWeaponRig.mesh.rotation.y = this.recoilYaw;
      this.activeWeaponRig.mesh.position.z = this.recoilZ;
    }

    // Atualiza rastros de tiro
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.scene.remove(tr.line);
        tr.line.geometry.dispose();
        tr.line.material.dispose();
        this.tracers.splice(i, 1);
      } else {
        tr.line.material.opacity = tr.life / tr.maxLife;
      }
    }
  }

  clearTracers() {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      this.scene.remove(tr.line);
      tr.line.geometry.dispose();
      tr.line.material.dispose();
    }
    this.tracers = [];
  }

  _spawnTracer(start, end) {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({
      color: 0xffe082,
      transparent: true,
      opacity: 0.75,
    });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0.06, maxLife: 0.06 });
  }

  _intersectRayCollider(origin, dir, c) {
    if (c.rotY && c.cx !== undefined) {
      const rx = origin.x - c.cx;
      const rz = origin.z - c.cz;
      const localOrigin = {
        x: rx * c.cos - rz * c.sin,
        y: origin.y,
        z: rx * c.sin + rz * c.cos,
      };
      const localDir = {
        x: dir.x * c.cos - dir.z * c.sin,
        y: dir.y,
        z: dir.x * c.sin + dir.z * c.cos,
      };
      return this._intersectRayAABB(localOrigin, localDir, {
        minX: -c.halfW,
        maxX: c.halfW,
        minY: c.minY,
        maxY: c.maxY,
        minZ: -c.halfD,
        maxZ: c.halfD,
      });
    }
    return this._intersectRayAABB(origin, dir, c);
  }

  _intersectRayAABB(origin, dir, box) {
    let tmin = (box.minX - origin.x) / (dir.x || 1e-8);
    let tmax = (box.maxX - origin.x) / (dir.x || 1e-8);
    if (tmin > tmax) [tmin, tmax] = [tmax, tmin];

    let tymin = (box.minY - origin.y) / (dir.y || 1e-8);
    let tymax = (box.maxY - origin.y) / (dir.y || 1e-8);
    if (tymin > tymax) [tymin, tymax] = [tymax, tymin];

    if (tmin > tymax || tymin > tmax) return null;
    if (tymin > tmin) tmin = tymin;
    if (tymax < tmax) tmax = tymax;

    let tzmin = (box.minZ - origin.z) / (dir.z || 1e-8);
    let tzmax = (box.maxZ - origin.z) / (dir.z || 1e-8);
    if (tzmin > tzmax) [tzmin, tzmax] = [tzmax, tzmin];

    if (tmin > tzmax || tzmin > tmax) return null;
    if (tzmin > tmin) tmin = tzmin;
    if (tzmax < tmax) tmax = tzmax;

    return tmin >= 0 ? tmin : tmax >= 0 ? tmax : null;
  }
}
