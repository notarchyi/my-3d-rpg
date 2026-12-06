// models.js — Articulated 3D Hero & Regional Boss Models for Meluna
import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

(function () {
  window.RPG = window.RPG || {};

  function mat(color, opts = {}) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.45,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.35,
      emissive: opts.emissive || 0x000000,
      emissiveIntensity: opts.emissiveIntensity || 0,
      side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide
    });
  }

  // --- 1. ARTICULATED HERO BUILDER (Knight, Mage, Ranger) ---
  function buildHeroModel(heroClass = 'Knight') {
    const root = new THREE.Group();
    root.userData.isArticulatedHero = true;
    root.userData.heroClass = heroClass;

    const limbs = {};

    // Legs
    const legGeo = new THREE.BoxGeometry(0.24, 0.75, 0.26);
    const bootMat = mat(heroClass === 'Knight' ? 0x2b303a : 0x3b281c, { metalness: 0.5 });

    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.18, 0.78, 0);
    const leftLeg = new THREE.Mesh(legGeo, bootMat);
    leftLeg.position.y = -0.36;
    leftLeg.castShadow = true;
    leftLegPivot.add(leftLeg);
    root.add(leftLegPivot);
    limbs.leftLeg = leftLegPivot;

    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.18, 0.78, 0);
    const rightLeg = new THREE.Mesh(legGeo, bootMat);
    rightLeg.position.y = -0.36;
    rightLeg.castShadow = true;
    rightLegPivot.add(rightLeg);
    root.add(rightLegPivot);
    limbs.rightLeg = rightLegPivot;

    // Torso
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 1.15, 0);
    root.add(torsoGroup);
    limbs.torso = torsoGroup;

    if (heroClass === 'Knight') {
      // Steel Plate Cuirass
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.78, 0.42), mat(0x3a414e, { metalness: 0.75, roughness: 0.3 }));
      chest.castShadow = true;
      torsoGroup.add(chest);

      // Gold Trim Belt
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.45), mat(0xd97706, { metalness: 0.8 }));
      belt.position.y = -0.34;
      torsoGroup.add(belt);

      // Pauldrons (Shoulder Guards)
      const pauldronGeo = new THREE.SphereGeometry(0.24, 10, 8);
      const pL = new THREE.Mesh(pauldronGeo, mat(0x4b5563, { metalness: 0.8 }));
      pL.position.set(-0.44, 0.3, 0);
      pL.scale.set(1.1, 0.85, 1.1);
      torsoGroup.add(pL);

      const pR = pL.clone();
      pR.position.x = 0.44;
      torsoGroup.add(pR);

      // Flowing Crimson Cape
      const capePivot = new THREE.Group();
      capePivot.position.set(0, 0.34, 0.22);
      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.18, 0.05), mat(0x881337, { roughness: 0.85 }));
      cape.position.set(0, -0.58, 0.06);
      cape.rotation.x = 0.16;
      capePivot.add(cape);
      torsoGroup.add(capePivot);
      limbs.cape = capePivot;

      // Head: Horned Greathelm + Glowing Amber Visor
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.62, 0);
      const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.44, 12), mat(0x3a414e, { metalness: 0.8 }));
      helm.castShadow = true;
      headGroup.add(helm);

      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.08, 0.24),
        mat(0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 1.6 })
      );
      visor.position.set(0, 0.02, -0.14);
      headGroup.add(visor);

      const visorVert = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.22, 0.24),
        mat(0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 1.6 })
      );
      visorVert.position.set(0, -0.04, -0.14);
      headGroup.add(visorVert);

      // Curved Helm Horns
      const hornGeo = new THREE.ConeGeometry(0.06, 0.34, 8);
      const hornMat = mat(0xd4d4d8, { metalness: 0.6 });
      const hL = new THREE.Mesh(hornGeo, hornMat);
      hL.position.set(-0.26, 0.22, 0);
      hL.rotation.z = 0.45;
      headGroup.add(hL);

      const hR = new THREE.Mesh(hornGeo, hornMat);
      hR.position.set(0.26, 0.22, 0);
      hR.rotation.z = -0.45;
      headGroup.add(hR);

      torsoGroup.add(headGroup);
      limbs.head = headGroup;

      // Right Arm + Heavy Greatsword
      const rArm = new THREE.Group();
      rArm.position.set(0.46, 0.24, 0);
      const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.64, 0.2), mat(0x3a414e, { metalness: 0.7 }));
      rArmMesh.position.y = -0.28;
      rArm.add(rArmMesh);

      const swordGroup = new THREE.Group();
      swordGroup.position.set(0, -0.54, -0.1);
      swordGroup.rotation.x = -Math.PI / 2.4;
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 8), mat(0x451a03));
      swordGroup.add(hilt);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.07, 0.1), mat(0xf59e0b, { metalness: 0.85 }));
      guard.position.y = 0.18;
      swordGroup.add(guard);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.45, 0.04), mat(0xe2e8f0, { metalness: 0.9, roughness: 0.2 }));
      blade.position.y = 0.92;
      blade.castShadow = true;
      swordGroup.add(blade);
      rArm.add(swordGroup);
      torsoGroup.add(rArm);
      limbs.rightArm = rArm;

      // Left Arm + Kite Shield
      const lArm = new THREE.Group();
      lArm.position.set(-0.46, 0.24, 0);
      const lArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.64, 0.2), mat(0x3a414e, { metalness: 0.7 }));
      lArmMesh.position.y = -0.28;
      lArm.add(lArmMesh);

      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.78, 0.08), mat(0x1e293b, { metalness: 0.7 }));
      shield.position.set(-0.12, -0.35, -0.12);
      shield.rotation.y = 0.4;
      const shieldRim = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.82, 0.05), mat(0xd97706, { metalness: 0.8 }));
      shield.add(shieldRim);
      lArm.add(shield);
      torsoGroup.add(lArm);
      limbs.leftArm = lArm;

    } else if (heroClass === 'Mage') {
      // Astral Blue Robes
      const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.52, 1.15, 12), mat(0x1e3a8a, { roughness: 0.8 }));
      robe.position.y = -0.15;
      robe.castShadow = true;
      torsoGroup.add(robe);

      const mantle = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.36, 12), mat(0x172554, { roughness: 0.75 }));
      mantle.position.y = 0.26;
      torsoGroup.add(mantle);

      const capePivot = new THREE.Group();
      capePivot.position.set(0, 0.3, 0.2);
      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.1, 0.04), mat(0x1d4ed8, { roughness: 0.85 }));
      cape.position.set(0, -0.55, 0.05);
      capePivot.add(cape);
      torsoGroup.add(capePivot);
      limbs.cape = capePivot;

      // Head + Wide-Brimmed Astral Hat
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.6, 0);
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 10), mat(0x0f172a));
      headGroup.add(face);
      const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.16), mat(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.8 }));
      eyes.position.set(0, 0.02, -0.14);
      headGroup.add(eyes);

      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.04, 16), mat(0x1e3a8a, { roughness: 0.8 }));
      brim.position.y = 0.16;
      brim.rotation.x = -0.12;
      headGroup.add(brim);

      const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 12), mat(0x1e3a8a, { roughness: 0.8 }));
      hatCone.position.set(0, 0.45, 0.05);
      hatCone.rotation.x = -0.25;
      headGroup.add(hatCone);
      torsoGroup.add(headGroup);
      limbs.head = headGroup;

      // Right Arm + Glintstone Staff
      const rArm = new THREE.Group();
      rArm.position.set(0.4, 0.22, 0);
      const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.6, 8), mat(0x1e3a8a));
      rSleeve.position.y = -0.26;
      rArm.add(rSleeve);

      const staff = new THREE.Group();
      staff.position.set(0, -0.45, -0.18);
      staff.rotation.x = 0.25;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.85, 8), mat(0x451a03));
      staff.add(shaft);
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        mat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 2.0 })
      );
      crystal.position.y = 0.98;
      staff.add(crystal);
      rArm.add(staff);
      torsoGroup.add(rArm);
      limbs.rightArm = rArm;

      const lArm = new THREE.Group();
      lArm.position.set(-0.4, 0.22, 0);
      const lSleeve = rSleeve.clone();
      lArm.add(lSleeve);
      torsoGroup.add(lArm);
      limbs.leftArm = lArm;

    } else {
      // Ranger: Forest Tunic, Spirit Mask, Quiver & Longbow
      const tunic = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.38), mat(0x065f46, { roughness: 0.8 }));
      tunic.castShadow = true;
      torsoGroup.add(tunic);

      const chestStrap = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.1, 0.41), mat(0x451a03));
      chestStrap.rotation.z = 0.55;
      torsoGroup.add(chestStrap);

      // Quiver on back
      const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.65, 8), mat(0x78350f));
      quiver.position.set(0.15, 0.1, 0.24);
      quiver.rotation.z = -0.35;
      torsoGroup.add(quiver);

      const capePivot = new THREE.Group();
      capePivot.position.set(0, 0.34, 0.2);
      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.05, 0.04), mat(0x064e3b, { roughness: 0.9 }));
      cape.position.set(0, -0.5, 0.05);
      capePivot.add(cape);
      torsoGroup.add(capePivot);
      limbs.cape = capePivot;

      // Hooded Spirit Mask
      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.6, 0);
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 10), mat(0x064e3b, { roughness: 0.85 }));
      headGroup.add(hood);
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.12), mat(0xfef3c7, { roughness: 0.5 }));
      mask.position.set(0, -0.02, -0.2);
      headGroup.add(mask);
      const mEyes = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.06), mat(0x34d399, { emissive: 0x10b981, emissiveIntensity: 1.8 }));
      mEyes.position.set(0, 0.04, -0.25);
      headGroup.add(mEyes);
      torsoGroup.add(headGroup);
      limbs.head = headGroup;

      const rArm = new THREE.Group();
      rArm.position.set(0.4, 0.24, 0);
      const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.6, 0.18), mat(0x065f46));
      rArmMesh.position.y = -0.26;
      rArm.add(rArmMesh);
      torsoGroup.add(rArm);
      limbs.rightArm = rArm;

      // Left Arm + Longbow
      const lArm = new THREE.Group();
      lArm.position.set(-0.4, 0.24, 0);
      const lArmMesh = rArmMesh.clone();
      lArm.add(lArmMesh);

      const bow = new THREE.Mesh(
        new THREE.TorusGeometry(0.58, 0.03, 6, 16, Math.PI),
        mat(0x92400e, { roughness: 0.5 })
      );
      bow.position.set(-0.08, -0.35, -0.2);
      bow.rotation.y = Math.PI / 2;
      lArm.add(bow);
      torsoGroup.add(lArm);
      limbs.leftArm = lArm;
    }

    root.userData.limbs = limbs;
    return root;
  }

  // --- 2. 5 UNIQUE REGIONAL 3D BOSS MODELS ---
  function buildBossModel(regionId) {
    const bossGroup = new THREE.Group();
    bossGroup.userData.isArticulatedBoss = true;
    bossGroup.userData.regionId = regionId;

    if (regionId === 'ilyria') {
      // Godrick, Grafted Sovereign — Golden Armored Lord with Spiked Crown & Dual Colossal Axes
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.9, 0.95), mat(0xd97706, { metalness: 0.85, roughness: 0.25 }));
      body.position.y = 2.1;
      body.castShadow = true;
      bossGroup.add(body);

      const legs = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.75), mat(0x78350f, { metalness: 0.7 }));
      legs.position.y = 0.6;
      bossGroup.add(legs);

      const cape = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.5, 0.12), mat(0x7f1d1d, { roughness: 0.85 }));
      cape.position.set(0, 1.8, 0.56);
      cape.rotation.x = 0.15;
      bossGroup.add(cape);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), mat(0xe2e8f0));
      head.position.set(0, 3.35, 0);
      bossGroup.add(head);

      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.28, 8), mat(0xfbbf24, { metalness: 0.9, emissive: 0xd97706, emissiveIntensity: 0.4 }));
      crown.position.set(0, 3.72, 0);
      bossGroup.add(crown);

      // Dual Colossal Greataxes
      [-1.15, 1.15].forEach((side, idx) => {
        const arm = new THREE.Group();
        arm.position.set(side, 2.75, 0);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 8), mat(0x451a03));
        shaft.position.set(0, -0.5, -0.5);
        shaft.rotation.x = Math.PI / 3;
        arm.add(shaft);

        const axeHead = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.75), mat(0xf59e0b, { metalness: 0.9, roughness: 0.2 }));
        axeHead.position.set(0, -1.1, -1.35);
        axeHead.rotation.x = Math.PI / 3;
        arm.add(axeHead);
        bossGroup.add(arm);
        if (idx === 0) bossGroup.userData.leftWeapon = arm;
        else bossGroup.userData.rightWeapon = arm;
      });

    } else if (regionId === 'astraluna') {
      // Borealis, Frostwyrm — Winged Crystalline Ice Dragon
      const torso = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.8, 8), mat(0x38bdf8, { metalness: 0.5, roughness: 0.2, emissive: 0x0284c7, emissiveIntensity: 0.4 }));
      torso.position.set(0, 1.9, 0);
      torso.rotation.x = Math.PI / 3;
      torso.castShadow = true;
      bossGroup.add(torso);

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 1.6, 8), mat(0x7dd3fc, { metalness: 0.4 }));
      neck.position.set(0, 3.1, -0.8);
      neck.rotation.x = -0.35;
      bossGroup.add(neck);

      const dragonHead = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.25, 6), mat(0xe0f2fe, { emissive: 0x38bdf8, emissiveIntensity: 0.5 }));
      dragonHead.position.set(0, 3.85, -1.25);
      dragonHead.rotation.x = -Math.PI / 2.2;
      bossGroup.add(dragonHead);

      // Ice Wings
      [-1, 1].forEach((dir, idx) => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 1.35), mat(0x0ea5e9, { roughness: 0.25, emissive: 0x0369a1, emissiveIntensity: 0.35 }));
        wing.position.set(dir * 1.65, 2.6, 0.1);
        wing.rotation.z = dir * 0.35;
        bossGroup.add(wing);
        if (idx === 0) bossGroup.userData.leftWeapon = wing;
        else bossGroup.userData.rightWeapon = wing;
      });

    } else if (regionId === 'tristalya') {
      // Ignis, Cinder Lord — Magma-Cracked Obsidian Titan with Molten Greatsword
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), mat(0x1c1917, { roughness: 0.7, emissive: 0xea580c, emissiveIntensity: 0.45 }));
      torso.position.y = 2.1;
      torso.castShadow = true;
      bossGroup.add(torso);

      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), mat(0xf97316, { emissive: 0xf97316, emissiveIntensity: 2.0 }));
      core.position.set(0, 2.15, -0.75);
      bossGroup.add(core);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.75), mat(0x292524, { emissive: 0xdc2626, emissiveIntensity: 0.6 }));
      head.position.y = 3.55;
      bossGroup.add(head);

      const magmaSword = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.2, 0.12), mat(0xfb923c, { emissive: 0xea580c, emissiveIntensity: 1.8 }));
      magmaSword.position.set(1.4, 2.2, -0.8);
      magmaSword.rotation.x = -0.65;
      bossGroup.add(magmaSword);
      bossGroup.userData.rightWeapon = magmaSword;

    } else if (regionId === 'solaria') {
      // Radahn, Starscourge — Red-Maned Warlord with Twin Curved Gravity Blades
      const armor = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 2.4, 10), mat(0x78350f, { metalness: 0.8, roughness: 0.3 }));
      armor.position.y = 1.6;
      armor.castShadow = true;
      bossGroup.add(armor);

      const mane = new THREE.Mesh(new THREE.SphereGeometry(0.82, 10, 10), mat(0xdc2626, { roughness: 0.8, emissive: 0x991b1b, emissiveIntensity: 0.4 }));
      mane.position.set(0, 3.15, 0.15);
      bossGroup.add(mane);

      const helm = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.7, 8), mat(0xfbbf24, { metalness: 0.9 }));
      helm.position.set(0, 3.45, -0.1);
      bossGroup.add(helm);

      [-1.3, 1.3].forEach((side, idx) => {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.7, 0.1), mat(0xa855f7, { metalness: 0.8, emissive: 0x7e22ce, emissiveIntensity: 1.1 }));
        blade.position.set(side, 2.1, -0.7);
        blade.rotation.x = -0.6;
        bossGroup.add(blade);
        if (idx === 0) bossGroup.userData.leftWeapon = blade;
        else bossGroup.userData.rightWeapon = blade;
      });

    } else {
      // Florian: Sylvanus, Root Warden — Ancient Treant Colossus with Emerald Rune Antlers
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.25, 3.2, 9), mat(0x3f2e21, { roughness: 0.95 }));
      trunk.position.y = 1.6;
      trunk.castShadow = true;
      bossGroup.add(trunk);

      const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 0), mat(0x15803d, { roughness: 0.85 }));
      canopy.position.set(0, 3.55, 0);
      bossGroup.add(canopy);

      const runeEye = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mat(0x34d399, { emissive: 0x10b981, emissiveIntensity: 2.2 }));
      runeEye.position.set(0, 2.55, -0.82);
      bossGroup.add(runeEye);

      [-1.15, 1.15].forEach((side, idx) => {
        const branchArm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.3, 7), mat(0x3f2e21, { roughness: 0.95 }));
        branchArm.position.set(side, 2.0, -0.5);
        branchArm.rotation.x = -0.65;
        bossGroup.add(branchArm);
        if (idx === 0) bossGroup.userData.leftWeapon = branchArm;
        else bossGroup.userData.rightWeapon = branchArm;
      });
    }

    return bossGroup;
  }

  // --- 3. HOOK INTO WORLD.JS AUTOMATICALLY ---
  window.RPG.Models = {
    buildHeroModel,
    buildBossModel,
    applyToWorld(worldApi) {
      if (!worldApi || !worldApi.scene) return;

      // Replace local player mesh with articulated hero
      if (worldApi.playerGroup) {
        const heroClass = (window.RPG.player && window.RPG.player.heroClass) || 'Knight';
        const existingArticulated = worldApi.playerGroup.children.find(c => c.userData && c.userData.isArticulatedHero);
        if (!existingArticulated || existingArticulated.userData.heroClass !== heroClass) {
          // Clear old capsule/box meshes
          for (let i = worldApi.playerGroup.children.length - 1; i >= 0; i--) {
            const child = worldApi.playerGroup.children[i];
            if (!child.isSprite) worldApi.playerGroup.remove(child);
          }
          const newHero = buildHeroModel(heroClass);
          worldApi.playerGroup.add(newHero);
          worldApi.heroRig = newHero;
        }
      }

      // Replace boss meshes with custom 3D regional boss models
      if (Array.isArray(worldApi.bosses)) {
        worldApi.bosses.forEach(b => {
          if (!b.mesh) return;
          const alreadyUpgraded = b.mesh.children.find(c => c.userData && c.userData.isArticulatedBoss);
          if (!alreadyUpgraded) {
            for (let i = b.mesh.children.length - 1; i >= 0; i--) {
              const child = b.mesh.children[i];
              if (!child.isSprite) b.mesh.remove(child);
            }
            const customBoss = buildBossModel(b.regionId || 'ilyria');
            b.mesh.add(customBoss);
            b.rig = customBoss;
          }
        });
      }
    }
  };

  // Watch for world launch and upgrade models automatically
  const watcher = setInterval(() => {
    if (window.RPG && window.RPG.World) {
      window.RPG.Models.applyToWorld(window.RPG.World);
    }
  }, 500);

  // Animate limbs & weapons smoothly
  let lastT = performance.now();
  function animateRigs(now) {
    requestAnimationFrame(animateRigs);
    const dt = (now - lastT) * 0.001;
    lastT = now;
    const t = now * 0.001;

    const w = window.RPG && window.RPG.World;
    if (w && w.heroRig && w.heroRig.userData.limbs) {
      const limbs = w.heroRig.userData.limbs;
      const isMoving = Boolean(w.isMoving);
      const isAttacking = Boolean(w.isAttacking);

      if (isMoving) {
        limbs.leftLeg.rotation.x = Math.sin(t * 10) * 0.65;
        limbs.rightLeg.rotation.x = -Math.sin(t * 10) * 0.65;
        if (!isAttacking) limbs.rightArm.rotation.x = -Math.sin(t * 10) * 0.45;
        limbs.leftArm.rotation.x = Math.sin(t * 10) * 0.35;
        if (limbs.cape) limbs.cape.rotation.x = 0.35 + Math.sin(t * 12) * 0.1;
      } else {
        limbs.leftLeg.rotation.x *= 0.85;
        limbs.rightLeg.rotation.x *= 0.85;
        if (!isAttacking) limbs.rightArm.rotation.x *= 0.85;
        limbs.leftArm.rotation.x *= 0.85;
        if (limbs.cape) limbs.cape.rotation.x = 0.16 + Math.sin(t * 2.5) * 0.04;
      }

      if (isAttacking && limbs.rightArm) {
        limbs.rightArm.rotation.x = -1.6 + Math.sin(t * 22) * 0.9;
      }
    }

    if (w && Array.isArray(w.bosses)) {
      w.bosses.forEach((b, idx) => {
        if (b.rig) {
          b.rig.position.y = Math.sin(t * 2.2 + idx) * 0.08;
          if (b.rig.userData.rightWeapon) {
            b.rig.userData.rightWeapon.rotation.x = -0.5 + Math.sin(t * 3 + idx) * 0.25;
          }
          if (b.rig.userData.leftWeapon) {
            b.rig.userData.leftWeapon.rotation.x = -0.5 - Math.sin(t * 3 + idx) * 0.25;
          }
        }
      });
    }
  }
  requestAnimationFrame(animateRigs);
})();
