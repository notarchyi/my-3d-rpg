import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

window.RPG = window.RPG || {};

function makeMat(color, metal = 0.3, rough = 0.5, emissive = 0x000000, emissiveIntensity = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    metalness: metal,
    roughness: rough,
    emissive,
    emissiveIntensity
  });
}

export function createHeroModel(className = 'Knight') {
  const root = new THREE.Group();
  root.userData.isCustomModel = true;
  root.userData.className = className;

  const palette = {
    Knight: { primary: 0x3b4252, trim: 0xd97706, cloak: 0x7f1d1d, glow: 0xf59e0b },
    Mage:   { primary: 0x1e3a8a, trim: 0x60a5fa, cloak: 0x1e1b4b, glow: 0x38bdf8 },
    Ranger: { primary: 0x14532d, trim: 0x854d0e, cloak: 0x064e3b, glow: 0x10b981 }
  }[className] || { primary: 0x3b4252, trim: 0xd97706, cloak: 0x7f1d1d, glow: 0xf59e0b };

  const armorMat = makeMat(palette.primary, 0.75, 0.3);
  const trimMat = makeMat(palette.trim, 0.85, 0.25);
  const cloakMat = makeMat(palette.cloak, 0.1, 0.85);
  const glowMat = makeMat(palette.glow, 0.2, 0.2, palette.glow, 1.5);
  const darkMat = makeMat(0x111827, 0.5, 0.6);

  // Legs
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.75, 0.26), darkMat);
  leftLeg.position.set(-0.18, 0.38, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.75, 0.26), darkMat);
  rightLeg.position.set(0.18, 0.38, 0);
  root.add(leftLeg, rightLeg);

  // Torso Cuirass
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.85, 8), armorMat);
  torso.position.y = 1.15;
  root.add(torso);

  // Belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.14, 8), trimMat);
  belt.position.y = 0.78;
  root.add(belt);

  // Pauldrons (Shoulders)
  const leftShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), trimMat);
  leftShoulder.position.set(-0.46, 1.48, 0);
  const rightShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), trimMat);
  rightShoulder.position.set(0.46, 1.48, 0);
  root.add(leftShoulder, rightShoulder);

  // Flowing Cape
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.15, 0.06), cloakMat);
  cape.position.set(0, 1.0, -0.32);
  cape.rotation.x = 0.18;
  root.add(cape);

  // Head & Class Headgear
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.82, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.36), armorMat);
  headGroup.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.06), glowMat);
  visor.position.set(0, 0.02, 0.17);
  headGroup.add(visor);

  if (className === 'Knight') {
    const hornGeo = new THREE.ConeGeometry(0.07, 0.36, 6);
    const lHorn = new THREE.Mesh(hornGeo, trimMat);
    lHorn.position.set(-0.22, 0.24, 0);
    lHorn.rotation.z = 0.45;
    const rHorn = new THREE.Mesh(hornGeo, trimMat);
    rHorn.position.set(0.22, 0.24, 0);
    rHorn.rotation.z = -0.45;
    headGroup.add(lHorn, rHorn);
  } else if (className === 'Mage') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.04, 12), cloakMat);
    brim.position.y = 0.18;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.65, 10), cloakMat);
    cone.position.set(0, 0.48, -0.05);
    cone.rotation.x = -0.2;
    headGroup.add(brim, cone);
  } else {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.45, 8), cloakMat);
    hood.position.set(0, 0.22, -0.06);
    hood.rotation.x = -0.3;
    headGroup.add(hood);
  }
  root.add(headGroup);

  // Right Arm & Weapon Pivot
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.52, 1.35, 0.1);

  if (className === 'Knight') {
    // Greatsword + Left Shield
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.35, 6), trimMat);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.1), trimMat);
    guard.position.y = 0.18;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.04), makeMat(0xe5e7eb, 0.9, 0.15));
    blade.position.y = 0.92;
    weaponPivot.add(hilt, guard, blade);
    weaponPivot.rotation.x = 0.55;

    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.55), trimMat);
    shield.position.set(-0.56, 1.15, 0.15);
    root.add(shield);
  } else if (className === 'Mage') {
    // Glintstone Staff
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.85, 8), makeMat(0x78350f, 0.2, 0.7));
    staff.position.y = 0.4;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowMat);
    orb.position.y = 1.42;
    weaponPivot.add(staff, orb);
    weaponPivot.rotation.x = 0.35;
  } else {
    // Longbow + Quiver
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.035, 6, 16, Math.PI), trimMat);
    bow.rotation.z = -Math.PI / 2;
    bow.position.set(0, 0.1, 0.25);
    weaponPivot.add(bow);

    const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.75, 8), trimMat);
    quiver.position.set(-0.22, 1.25, -0.36);
    quiver.rotation.z = -0.35;
    root.add(quiver);
  }

  root.add(weaponPivot);
  root.userData.parts = { leftLeg, rightLeg, cape, weaponPivot, headGroup };
  root.traverse(obj => { if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; } });
  return root;
}

export function createBossModel(regionName = 'Ilyria') {
  const root = new THREE.Group();
  root.userData.isCustomModel = true;

  const goldMat = makeMat(0xd97706, 0.85, 0.25);
  const crimsonMat = makeMat(0x7f1d1d, 0.2, 0.8);
  const steelMat = makeMat(0x9ca3af, 0.9, 0.2);
  const iceMat = makeMat(0x38bdf8, 0.4, 0.2, 0x0284c7, 0.8);
  const magmaMat = makeMat(0x1f2937, 0.3, 0.8, 0xea580c, 1.2);
  const barkMat = makeMat(0x3f2e21, 0.1, 0.9);
  const emeraldMat = makeMat(0x10b981, 0.3, 0.3, 0x059669, 1.2);

  if (regionName === 'Astraluna') {
    // Borealis, Frostwyrm
    const body = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.6, 8), iceMat);
    body.rotation.x = Math.PI / 2;
    body.position.y = 1.6;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.5, 6), iceMat);
    head.rotation.x = Math.PI / 2.2;
    head.position.set(0, 2.5, 1.8);
    const lWing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 1.5), makeMat(0xbae6fd, 0.5, 0.3));
    lWing.position.set(-2.0, 2.3, 0.2);
    lWing.rotation.z = 0.35;
    const rWing = lWing.clone();
    rWing.position.set(2.0, 2.3, 0.2);
    rWing.rotation.z = -0.35;
    root.add(body, head, lWing, rWing);
  } else if (regionName === 'Tristalya') {
    // Ignis, Cinder Lord
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 0), magmaMat);
    torso.position.y = 2.4;
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), magmaMat);
    head.position.y = 4.1;
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.8, 0.12), makeMat(0xf97316, 0.4, 0.2, 0xf97316, 1.8));
    sword.position.set(1.7, 2.2, 0.6);
    sword.rotation.x = 0.4;
    root.add(torso, head, sword);
  } else if (regionName === 'Solaria') {
    // Radahn, Starscourge
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.95, 2.6, 8), crimsonMat);
    torso.position.y = 2.2;
    const mane = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 10), makeMat(0xdc2626, 0.1, 0.8));
    mane.position.set(0, 3.7, -0.15);
    const lBlade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 0.1), steelMat);
    lBlade.position.set(-1.6, 2.1, 0.7);
    lBlade.rotation.set(0.4, 0, 0.3);
    const rBlade = lBlade.clone();
    rBlade.position.set(1.6, 2.1, 0.7);
    rBlade.rotation.set(0.4, 0, -0.3);
    root.add(torso, mane, lBlade, rBlade);
  } else if (regionName === 'Florian') {
    // Sylvanus, Root Warden
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 3.8, 7), barkMat);
    trunk.position.y = 1.9;
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.8, 0), emeraldMat);
    crown.position.y = 4.1;
    root.add(trunk, crown);
  } else {
    // Default Ilyria: Godrick, Grafted Sovereign
    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 1.5, 8), crimsonMat);
    legs.position.y = 0.75;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.9, 2.1, 8), goldMat);
    torso.position.y = 2.4;
    const cape = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.9, 0.15), crimsonMat);
    cape.position.set(0, 2.1, -0.95);
    cape.rotation.x = 0.2;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.8, 0.75), makeMat(0xd1d5db, 0.3, 0.6));
    head.position.y = 3.85;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.45, 0.35, 8), goldMat);
    crown.position.y = 4.35;

    // Dual Colossal Greataxes
    const makeAxe = (side) => {
      const g = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 8), makeMat(0x451a03, 0.3, 0.7));
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.3, 1.1), goldMat);
      blade.position.set(0, 1.35, 0.35);
      g.add(shaft, blade);
      g.position.set(side * 1.65, 2.3, 0.65);
      g.rotation.set(0.55, 0, side * -0.25);
      return g;
    };

    root.add(legs, torso, cape, head, crown, makeAxe(-1), makeAxe(1));
  }

  root.traverse(obj => { if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; } });
  return root;
}

window.RPG.createHeroModel = createHeroModel;
window.RPG.createBossModel = createBossModel;

// Live Scene Upgrade Watcher: swaps placeholder capsule/box meshes in any active Three.js scene
function upgradeExistingMeshes() {
  const scene = window.RPG?.scene;
  if (!scene) return;

  scene.traverse(obj => {
    if (obj.userData?.isPlayer && !obj.userData.upgradedModel) {
      const cls = obj.userData.className || window.RPG?.player?.className || 'Knight';
      const oldChildren = [...obj.children];
      oldChildren.forEach(c => {
        if (!c.userData?.keepUI) obj.remove(c);
      });
      const heroMesh = createHeroModel(cls);
      obj.add(heroMesh);
      obj.userData.upgradedModel = true;
      obj.userData.heroMesh = heroMesh;
    }

    if (obj.userData?.isBoss && !obj.userData.upgradedModel) {
      const region = obj.userData.region || 'Ilyria';
      const oldChildren = [...obj.children];
      oldChildren.forEach(c => {
        if (!c.userData?.keepUI) obj.remove(c);
      });
      const bossMesh = createBossModel(region);
      obj.add(bossMesh);
      obj.userData.upgradedModel = true;
      obj.userData.bossMesh = bossMesh;
    }
  });
}

setInterval(upgradeExistingMeshes, 500);
