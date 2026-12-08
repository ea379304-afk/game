import * as THREE from 'three';

export const WEAPONS_CATALOG = {
  ak47: {
    id: 'ak47',
    name: 'AK-47',
    slot: 'primary',
    category: 'rifle',
    price: 2700,
    damage: 38,
    headshotMultiplier: 3.2,
    fireRate: 0.105,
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
    fireRate: 0.088,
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

export const WEAPON_SKINS_CATALOG = {
  default: {
    id: 'default',
    name: 'Padrão de Fábrica',
    primaryColor: '#252930',
    secondaryColor: '#4b5563',
    accentColor: '#9ca3af',
    woodOrGripColor: '#6b3e26',
    pattern: 'clean',
    roughness: 0.36,
    metalness: 0.78,
  },
  redline: {
    id: 'redline',
    name: 'Linha Vermelha',
    primaryColor: '#16181d',
    secondaryColor: '#dc2626',
    accentColor: '#ef4444',
    woodOrGripColor: '#1f242d',
    pattern: 'stripes',
    roughness: 0.32,
    metalness: 0.82,
  },
  dragon_gold: {
    id: 'dragon_gold',
    name: 'Ouro Imperial',
    primaryColor: '#1b1612',
    secondaryColor: '#eab308',
    accentColor: '#fde047',
    woodOrGripColor: '#451a03',
    pattern: 'scales',
    roughness: 0.24,
    metalness: 0.9,
  },
  arctic_frost: {
    id: 'arctic_frost',
    name: 'Geada Ártica',
    primaryColor: '#e2e8f0',
    secondaryColor: '#0284c7',
    accentColor: '#38bdf8',
    woodOrGripColor: '#1e293b',
    pattern: 'camo',
    roughness: 0.28,
    metalness: 0.72,
  },
  phantom_carbon: {
    id: 'phantom_carbon',
    name: 'Carbono Fantasma',
    primaryColor: '#111317',
    secondaryColor: '#7c3aed',
    accentColor: '#c084fc',
    woodOrGripColor: '#18181b',
    pattern: 'carbon',
    roughness: 0.26,
    metalness: 0.85,
  },
};

function createBeveledShapeGeometry(points, depth, bevelSize = 0.004, bevelThickness = 0.004) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize,
    bevelThickness,
  });
  geo.center();
  return geo;
}

function createCurvedMagazineGeometry(width, height, curveAmount, isPistol = false) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -height * 0.5, isPistol ? 0.008 : curveAmount * 0.45),
    new THREE.Vector3(0, -height, isPistol ? 0.015 : curveAmount),
  ]);

  const shape = new THREE.Shape();
  const hw = width * 0.5;
  const hd = (isPistol ? 0.026 : 0.036) * 0.5;
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 10,
    extrudePath: curve,
    bevelEnabled: false,
  });
  return geo;
}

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
  }

  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(28, 175, 456, 162);
  ctx.strokeStyle = skinSpec.accentColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 175, 456, 162);

  ctx.fillStyle = skinSpec.accentColor;
  ctx.font = '900 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(skinSpec.name.toUpperCase(), 256, 242);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 22px monospace';
  ctx.fillText(`SIDE // ${sideTag}`, 256, 292);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Constrói uma arma 3D com silhueta esculpida/chanfrada (sem aspecto quadrado)
 * e skins visíveis nos dois lados (esquerdo e direito).
 */
export function buildDetailedWeaponMesh(weaponId = 'ak47', skinId = 'default') {
  const spec = WEAPONS_CATALOG[weaponId] || WEAPONS_CATALOG.ak47;
  const skin = WEAPON_SKINS_CATALOG[skinId] || WEAPON_SKINS_CATALOG.default;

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
    color: 0x16191f,
    roughness: 0.3,
    metalness: 0.9,
  });

  const furnitureMat = new THREE.MeshStandardMaterial({
    color: skin.woodOrGripColor,
    roughness: 0.52,
    metalness: 0.22,
  });

  const isPistol = spec.category === 'pistol';
  const recW = isPistol ? 0.028 : 0.044;

  // 1. Receptor esculpido com chanfro (perfil lateral em Z, Y)
  const receiverProfile = isPistol
    ? [
        [-0.09, -0.015],
        [0.09, -0.015],
        [0.1, 0.012],
        [0.085, 0.036],
        [-0.085, 0.036],
        [-0.1, 0.012],
      ]
    : [
        [-0.17, -0.032],
        [0.16, -0.032],
        [0.18, 0.01],
        [0.15, 0.048],
        [-0.15, 0.048],
        [-0.18, 0.008],
      ];

  const receiverGeo = createBeveledShapeGeometry(receiverProfile, recW, 0.0045, 0.0045);
  receiverGeo.rotateY(Math.PI / 2);
  const receiver = new THREE.Mesh(receiverGeo, bodyMat);
  receiver.position.set(0, 0.02, 0);
  receiver.castShadow = true;
  root.add(receiver);

  // Placas laterais dedicadas para visualização nítida da skin em ambos os lados
  const plateH = isPistol ? 0.038 : 0.066;
  const plateLen = isPistol ? 0.15 : 0.29;
  const leftPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.005, plateH, plateLen),
    leftSideSkinMat
  );
  leftPlate.position.set(recW * 0.5 + 0.006, 0.022, 0);
  leftPlate.name = 'weapon_left_side_plate';
  root.add(leftPlate);

  const rightPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.005, plateH, plateLen),
    rightSideSkinMat
  );
  rightPlate.position.set(-recW * 0.5 - 0.006, 0.022, 0);
  rightPlate.name = 'weapon_right_side_plate';
  root.add(rightPlate);

  // 2. Empunhadura inclinada com chanfro
  const gripProfile = [
    [-0.02, -0.095],
    [0.022, -0.095],
    [0.032, 0.0],
    [-0.015, 0.0],
  ];
  const gripGeo = createBeveledShapeGeometry(gripProfile, recW * 0.78, 0.003, 0.003);
  gripGeo.rotateY(Math.PI / 2);
  const grip = new THREE.Mesh(gripGeo, furnitureMat);
  grip.position.set(0, -0.045, isPistol ? 0.055 : 0.115);
  grip.rotation.x = -0.22;
  root.add(grip);

  // 3. Carregador curvo (mag)
  const magGroup = new THREE.Group();
  magGroup.name = 'weapon_magazine';
  const magHeight = isPistol ? 0.075 : spec.id === 'ak47' ? 0.175 : 0.135;
  const magCurve = spec.id === 'ak47' ? 0.065 : spec.id === 'deagle' ? 0.015 : 0.02;
  const magGeo = createCurvedMagazineGeometry(
    recW * 0.72,
    magHeight,
    magCurve,
    isPistol
  );
  const magMesh = new THREE.Mesh(
    magGeo,
    spec.id === 'ak47' ? furnitureMat : darkSteelMat
  );
  magMesh.position.set(0, -0.008, isPistol ? 0.01 : -0.035);
  magGroup.add(magMesh);
  root.add(magGroup);

  // 4. Cano cilíndrico chanfrado + quebra-chamas / supressor
  const barrelLen = spec.id === 'awm' ? 0.56 : isPistol ? 0.085 : 0.32;
  const barrelRadius = spec.id === 'awm' ? 0.012 : isPistol ? 0.009 : 0.01;
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelRadius * 0.92, barrelRadius, barrelLen, 18),
    darkSteelMat
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.034, -(isPistol ? 0.09 : 0.17) - barrelLen * 0.5);
  root.add(barrel);

  const muzzleBreak = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelRadius * 1.35, barrelRadius * 1.2, 0.045, 16),
    darkSteelMat
  );
  muzzleBreak.rotation.x = Math.PI / 2;
  muzzleBreak.position.set(0, 0.034, -(isPistol ? 0.09 : 0.17) - barrelLen);
  root.add(muzzleBreak);

  // 5. Guarda-mão e coronha esculpidos para armas longas
  if (!isPistol) {
    const hgProfile = [
      [-0.14, -0.022],
      [0.14, -0.022],
      [0.15, 0.022],
      [-0.14, 0.022],
    ];
    const hgGeo = createBeveledShapeGeometry(hgProfile, recW * 0.96, 0.004, 0.004);
    hgGeo.rotateY(Math.PI / 2);
    const handguard = new THREE.Mesh(
      hgGeo,
      spec.id === 'ak47' ? furnitureMat : darkSteelMat
    );
    handguard.position.set(0, 0.024, -0.31);
    root.add(handguard);

    const stockProfile =
      spec.id === 'awm'
        ? [
            [-0.24, -0.055],
            [0.0, -0.032],
            [0.0, 0.036],
            [-0.24, 0.025],
          ]
        : [
            [-0.22, -0.068],
            [0.0, -0.028],
            [0.0, 0.036],
            [-0.22, 0.018],
          ];
    const stockGeo = createBeveledShapeGeometry(stockProfile, recW * 0.86, 0.0045, 0.0045);
    stockGeo.rotateY(Math.PI / 2);
    const stock = new THREE.Mesh(
      stockGeo,
      spec.id === 'ak47' ? furnitureMat : darkSteelMat
    );
    stock.position.set(0, 0.005, 0.27);
    root.add(stock);
  }

  // 6. Mira telescópica (AWM) ou trilho/mira (M4A1 / Pistolas)
  if (spec.id === 'awm') {
    const scopeTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.021, 0.023, 0.25, 20),
      darkSteelMat
    );
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0, 0.086, -0.02);
    root.add(scopeTube);

    for (const ringZ of [-0.09, 0.05]) {
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.022, 18),
        darkSteelMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.086, ringZ);
      root.add(ring);
    }

    const lensMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.08,
      metalness: 0.92,
    });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.019, 20), lensMat);
    lens.rotation.y = Math.PI;
    lens.position.set(0, 0.086, -0.146);
    root.add(lens);
  } else if (spec.id === 'm4a1') {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.014, 0.24), darkSteelMat);
    rail.position.set(0, 0.062, -0.04);
    root.add(rail);

    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.028, 0.055), darkSteelMat);
    sight.position.set(0, 0.078, -0.02);
    root.add(sight);
  }

  // Ponto da boca do cano e muzzle flash
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.034, -(isPistol ? 0.09 : 0.17) - barrelLen - 0.03);
  root.add(muzzlePoint);

  const muzzleFlash = new THREE.Mesh(
    new THREE.ConeGeometry(0.048, 0.14, 12),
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

    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.recoilZ = 0;
    this.flashTimer = 0;
    this.tracers = [];
  }

  equipWeapon(weaponRig) {
    this.activeWeaponRig = weaponRig;
    this.ammoInMag = weaponRig?.spec?.magSize ?? 30;
    this.cooldown = 0;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.recoilZ = 0;

    if (this.onAmmoChange) {
      this.onAmmoChange(this.ammoInMag, weaponRig?.spec?.magSize ?? 30, false);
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

    this.recoilPitch = Math.min(0.35, this.recoilPitch + spec.recoilKick.pitch);
    this.recoilYaw += (Math.random() - 0.5) * 2 * spec.recoilKick.yaw;
    this.recoilZ = Math.min(0.28, this.recoilZ + spec.recoilKick.zKick);

    if (this.activeWeaponRig.muzzleFlash) {
      this.activeWeaponRig.muzzleFlash.visible = true;
      this.activeWeaponRig.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
      this.flashTimer = 0.045;
    }

    const maxRange = 160;
    let hitDist = maxRange;
    let hitPoint = origin.clone().addScaledVector(dir, maxRange);
    let hitColliderTag = null;

    for (const c of colliders) {
      if (shooterHeightY >= c.maxY - 0.15 && dir.y < 0.05) continue;

      const t = this._intersectRayAABB(origin, dir, c);
      if (t !== null && t > 0.05 && t < hitDist) {
        hitDist = t;
        hitPoint = origin.clone().addScaledVector(dir, t);
        hitColliderTag = c.tag || 'wall';
      }
    }

    let hitTargetResult = null;
    for (const target of targets) {
      if (!target || target.isDead || !target.position) continue;
      const box = {
        minX: target.position.x - (target.radius || 0.45),
        maxX: target.position.x + (target.radius || 0.45),
        minY: target.position.y,
        maxY: target.position.y + (target.height || 1.8),
        minZ: target.position.z - (target.radius || 0.45),
        maxZ: target.position.z + (target.radius || 0.45),
      };
      const t = this._intersectRayAABB(origin, dir, box);
      if (t !== null && t > 0.05 && t < hitDist) {
        hitDist = t;
        hitPoint = origin.clone().addScaledVector(dir, t);
        const headY = target.position.y + (target.height || 1.8) * 0.78;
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

    const startPos = new THREE.Vector3();
    if (this.activeWeaponRig.muzzlePoint) {
      this.activeWeaponRig.muzzlePoint.getWorldPosition(startPos);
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

    const recoverSpeed = Math.min(1, dt * 14);
    this.recoilPitch = THREE.MathUtils.lerp(this.recoilPitch, 0, recoverSpeed);
    this.recoilYaw = THREE.MathUtils.lerp(this.recoilYaw, 0, recoverSpeed);
    this.recoilZ = THREE.MathUtils.lerp(this.recoilZ, 0, recoverSpeed);

    if (this.activeWeaponRig?.mesh) {
      this.activeWeaponRig.mesh.rotation.x = this.recoilPitch;
      this.activeWeaponRig.mesh.rotation.y = this.recoilYaw;
      this.activeWeaponRig.mesh.position.z = this.recoilZ;
    }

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