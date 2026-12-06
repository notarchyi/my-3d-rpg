import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

(function () {
  const WEAPON_CATALOG = {
    Knight: [
      { id: 'iron_greatsword', name: 'Iron Greatsword', dmgMult: 1.0, range: 4.2, color: 0xd1d5db, glow: 0x000000, desc: 'Balanced steel greatsword.' },
      { id: 'golden_halberd', name: 'Erdtree Halberd', dmgMult: 1.35, range: 5.2, color: 0xf59e0b, glow: 0xb45309, desc: 'Long-reach golden polearm imbued with holy light.' },
      { id: 'cinder_colossal', name: 'Blasphemous Blade', dmgMult: 1.7, range: 5.0, color: 0x991b1b, glow: 0xff4500, desc: 'Molten greatsword forged in Tristalya.' }
    ],
    Mage: [
      { id: 'glintstone_staff', name: 'Glintstone Staff', dmgMult: 1.0, range: 26, color: 0x3b82f6, glow: 0x60a5fa, desc: 'Standard academy catalyst.' },
      { id: 'lusat_staff', name: 'Carian Royal Scepter', dmgMult: 1.4, range: 32, color: 0x8b5cf6, glow: 0xc084fc, desc: 'Crystalline twin-orb staff boosting sorcery.' },
      { id: 'lunar_blade', name: 'Dark Moon Greatsword', dmgMult: 1.75, range: 28, color: 0x38bdf8, glow: 0x7dd3fc, desc: 'Frost-imbued ethereal blade of Astraluna.' }
    ],
    Ranger: [
      { id: 'hunter_bow', name: 'Horned Longbow', dmgMult: 1.0, range: 28, color: 0x10b981, glow: 0x000000, desc: 'Reliable curved hunting bow.' },
      { id: 'serpent_bow', name: 'Serpent Greatbow', dmgMult: 1.4, range: 35, color: 0x84cc16, glow: 0x4d7c0f, desc: 'Venom-carved bow with piercing arrows.' },
      { id: 'star_bow', name: 'Lion Greatbow', dmgMult: 1.75, range: 38, color: 0xfbbf24, glow: 0xf59e0b, desc: 'Heavy radahn-forged bow firing golden lances.' }
    ]
  };

  function buildWeaponMesh(weaponId) {
    const g = new THREE.Group();
    g.name = 'CustomWeaponModel';

    const metal = (hex, em = 0x000000, rough = 0.25, met = 0.85) =>
      new THREE.MeshStandardMaterial({ color: hex, emissive: em, emissiveIntensity: em ? 0.65 : 0, roughness: rough, metalness: met });

    if (weaponId === 'iron_greatsword') {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.45, 8), metal(0x451a03, 0, 0.8, 0.1));
      const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), metal(0x9ca3af));
      pommel.position.y = -0.25;
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 0.12), metal(0x9ca3af));
      guard.position.y = 0.24;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.85, 0.04), metal(0xe5e7eb));
      blade.position.y = 1.18;
      const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.45, 0.05), metal(0x6b7280));
      fuller.position.y = 1.1;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.28, 4), metal(0xe5e7eb));
      tip.rotation.y = Math.PI / 4;
      tip.scale.set(1, 1, 0.25);
      tip.position.y = 2.24;
      g.add(grip, pommel, guard, blade, fuller, tip);
    } else if (weaponId === 'golden_halberd') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.5, 8), metal(0x78350f, 0, 0.7, 0.2));
      shaft.position.y = 1.0;
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 8), metal(0xf59e0b, 0xb45309));
      collar.position.y = 2.05;
      const axeBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.04, 16, 1, false, 0, Math.PI * 0.85), metal(0xfbbf24, 0xd97706));
      axeBlade.rotation.z = Math.PI / 2;
      axeBlade.position.set(0.16, 2.15, 0);
      const backSpike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 4), metal(0xf59e0b, 0xb45309));
      backSpike.rotation.z = Math.PI / 2;
      backSpike.position.set(-0.2, 2.15, 0);
      const topSpear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 4), metal(0xfde68a, 0xf59e0b));
      topSpear.position.y = 2.55;
      g.add(shaft, collar, axeBlade, backSpike, topSpear);
    } else if (weaponId === 'cinder_colossal') {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.5, 8), metal(0x1c1917, 0, 0.9, 0.1));
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.16), metal(0x7f1d1d, 0xdc2626));
      guard.position.y = 0.26;
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.1, 0.05), metal(0x450a0a, 0xff4500));
      core.position.y = 1.32;
      for (let i = 0; i < 6; i++) {
        const toothL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 4), metal(0xf97316, 0xff4500));
        toothL.rotation.z = Math.PI / 3;
        toothL.position.set(-0.15, 0.55 + i * 0.3, 0);
        const toothR = toothL.clone();
        toothR.rotation.z = -Math.PI / 3;
        toothR.position.x = 0.15;
        g.add(toothL, toothR);
      }
      g.add(grip, guard, core);
    } else if (weaponId === 'glintstone_staff') {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 2.1, 8), metal(0x1e293b, 0, 0.6, 0.4));
      rod.position.y = 0.85;
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 16), metal(0x94a3b8));
      crown.position.y = 1.98;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), metal(0x3b82f6, 0x60a5fa, 0.1, 0.2));
      gem.position.y = 1.98;
      g.add(rod, crown, gem);
    } else if (weaponId === 'lusat_staff') {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.25, 8), metal(0x312e81, 0x4338ca));
      rod.position.y = 0.9;
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 20), metal(0xfbbf24, 0xd97706));
      ring1.position.y = 2.08;
      const ring2 = ring1.clone();
      ring2.rotation.y = Math.PI / 2;
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 1), metal(0xa855f7, 0xd8b4fe, 0.1, 0.1));
      orb.position.y = 2.08;
      g.add(rod, ring1, ring2, orb);
    } else if (weaponId === 'lunar_blade') {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 8), metal(0x1e3a8a));
      const guard = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 16, Math.PI), metal(0x93c5fd, 0x38bdf8));
      guard.rotation.z = Math.PI;
      guard.position.y = 0.35;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.95, 0.04), metal(0x38bdf8, 0x7dd3fc, 0.15, 0.3));
      blade.position.y = 1.25;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.3, 4), metal(0xbae6fd, 0x7dd3fc));
      tip.rotation.y = Math.PI / 4;
      tip.scale.set(1, 1, 0.25);
      tip.position.y = 2.36;
      g.add(grip, guard, blade, tip);
    } else if (weaponId === 'hunter_bow' || weaponId === 'serpent_bow' || weaponId === 'star_bow') {
      const isSerpent = weaponId === 'serpent_bow';
      const isStar = weaponId === 'star_bow';
      const bowColor = isStar ? 0xf59e0b : isSerpent ? 0x4d7c0f : 0x78350f;
      const bowGlow = isStar ? 0xfbbf24 : isSerpent ? 0x84cc16 : 0x000000;
      const radius = isStar ? 0.95 : 0.78;
      const arc = new THREE.Mesh(new THREE.TorusGeometry(radius, isStar ? 0.045 : 0.032, 8, 24, Math.PI * 1.15), metal(bowColor, bowGlow, 0.4, 0.5));
      arc.rotation.z = -Math.PI * 0.575;
      arc.position.y = 0.6;
      const string = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, radius * 1.85, 6), metal(0xf8fafc, 0x94a3b8));
      string.position.set(-radius * 0.28, 0.6, 0);
      const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 6), metal(0xd6d3d1));
      arrow.rotation.z = Math.PI / 2;
      arrow.position.set(0.25, 0.6, 0);
      const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 4), metal(isStar ? 0xfde047 : 0x34d399, isStar ? 0xf59e0b : 0x10b981));
      arrowHead.rotation.z = -Math.PI / 2;
      arrowHead.position.set(0.84, 0.6, 0);
      g.add(arc, string, arrow, arrowHead);
    }

    return g;
  }

  window.RPG = window.RPG || {};
  window.RPG.weapons = {
    catalog: WEAPON_CATALOG,
    equipped: { Knight: 'iron_greatsword', Mage: 'glintstone_staff', Ranger: 'hunter_bow' },
    buildMesh: buildWeaponMesh
  };

  function injectArmoryUI() {
    if (document.getElementById('rpg-armory-bar')) return;

    const bar = document.createElement('div');
    bar.id = 'rpg-armory-bar';
    bar.style.cssText = 'position:fixed;bottom:52px;left:18px;z-index:10002;display:none;flex-direction:column;gap:6px;background:rgba(10,14,22,0.88);border:1px solid #b48a3e;border-radius:8px;padding:10px 12px;font-family:Cinzel,Georgia,serif;color:#f3e7c9;min-width:230px;box-shadow:0 8px 24px rgba(0,0,0,0.65);';
    document.body.appendChild(bar);

    function renderBar() {
      const cls = (window.RPG && window.RPG.player && window.RPG.player.cls) || 'Knight';
      const list = WEAPON_CATALOG[cls] || WEAPON_CATALOG.Knight;
      const activeId = window.RPG.weapons.equipped[cls];

      bar.innerHTML = '<div style="font-size:11px;letter-spacing:1.5px;color:#eab308;text-transform:uppercase;border-bottom:1px solid rgba(180,138,62,0.35);padding-bottom:4px;margin-bottom:2px;">Armory [1-3] • ' + cls + '</div>' +
        list.map((w, idx) => {
          const isEq = w.id === activeId;
          return '<button data-wid="' + w.id + '" style="display:flex;justify-content:space-between;align-items:center;padding:6px 8px;border-radius:5px;border:1px solid ' + (isEq ? '#f59e0b' : '#2d3748') + ';background:' + (isEq ? 'rgba(245,158,11,0.18)' : 'rgba(17,24,39,0.8)') + ';color:' + (isEq ? '#fde68a' : '#cbd5e1') + ';cursor:pointer;font-size:12px;text-align:left;">' +
            '<span><strong>[' + (idx + 1) + ']</strong> ' + w.name + '</span>' +
            '<span style="font-size:10px;color:#f59e0b;">' + w.dmgMult.toFixed(1) + 'x</span>' +
          '</button>';
        }).join('');

      bar.querySelectorAll('button[data-wid]').forEach(btn => {
        btn.onclick = () => equipWeapon(btn.dataset.wid);
      });
    }

    function equipWeapon(weaponId) {
      const cls = (window.RPG && window.RPG.player && window.RPG.player.cls) || 'Knight';
      window.RPG.weapons.equipped[cls] = weaponId;
      const spec = (WEAPON_CATALOG[cls] || []).find(w => w.id === weaponId);
      if (spec && window.RPG.player) {
        window.RPG.player.weapon = spec;
      }
      renderBar();
      attachWeaponToScenePlayer(true);
    }

    window.addEventListener('keydown', (e) => {
      if (['1', '2', '3'].includes(e.key) && bar.style.display === 'flex') {
        const cls = (window.RPG && window.RPG.player && window.RPG.player.cls) || 'Knight';
        const item = (WEAPON_CATALOG[cls] || [])[parseInt(e.key, 10) - 1];
        if (item) equipWeapon(item.id);
      }
    });

    function attachWeaponToScenePlayer(forceRebuild) {
      const mount = document.getElementById('game-mount');
      const inWorld = mount && mount.style.display !== 'none' && mount.children.length > 0;
      bar.style.display = inWorld ? 'flex' : 'none';
      if (!inWorld) return;

      const cls = (window.RPG && window.RPG.player && window.RPG.player.cls) || 'Knight';
      const weaponId = window.RPG.weapons.equipped[cls];

      // Find player mesh in any active Three.js scene exposed on window.RPG
      const scene = window.RPG.scene || (window.RPG.world && window.RPG.world.scene);
      if (!scene) return;

      scene.traverse((obj) => {
        if (obj.userData && (obj.userData.isPlayer || obj.userData.role === 'localPlayer')) {
          const existing = obj.getObjectByName('CustomWeaponModel');
          if (existing && !forceRebuild && existing.userData.weaponId === weaponId) return;

          // Hide simple placeholder weapon stick if present
          obj.children.forEach(c => {
            if (c.name === 'weapon' || c.userData.isWeapon) c.visible = false;
          });
          if (existing) obj.remove(existing);

          const mesh = buildWeaponMesh(weaponId);
          mesh.userData.weaponId = weaponId;
          mesh.position.set(0.55, 1.05, 0.25);
          mesh.rotation.set(0.25, 0, -0.15);
          obj.add(mesh);
        }
      });
    }

    renderBar();
    setInterval(() => attachWeaponToScenePlayer(false), 600);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectArmoryUI);
  } else {
    injectArmoryUI();
  }
})();
