import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const ARMORY = {
  Knight: [
    { id: 'iron_gs', name: 'Iron Greatsword', mult: 1.0, icon: '⚔️' },
    { id: 'erdtree_halb', name: 'Erdtree Halberd', mult: 1.35, icon: '🔱' },
    { id: 'blasphemous', name: 'Blasphemous Blade', mult: 1.75, icon: '🔥' }
  ],
  Mage: [
    { id: 'glint_staff', name: 'Glintstone Staff', mult: 1.0, icon: '🔮' },
    { id: 'carian_scepter', name: 'Carian Royal Scepter', mult: 1.4, icon: '👑' },
    { id: 'dark_moon', name: 'Dark Moon Greatsword', mult: 1.8, icon: '❄️' }
  ],
  Ranger: [
    { id: 'horned_bow', name: 'Horned Longbow', mult: 1.0, icon: '🏹' },
    { id: 'serpent_bow', name: 'Serpent Greatbow', mult: 1.4, icon: '🐍' },
    { id: 'lion_bow', name: 'Lion Greatbow', mult: 1.8, icon: '🦁' }
  ]
};

function buildWeaponMesh(id) {
  const g = new THREE.Group();
  g.name = 'CustomHeroWeapon';

  const steel = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
  const darkIron = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.4 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2, emissive: 0x78350f, emissiveIntensity: 0.4 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 });

  if (id === 'iron_gs') {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 8), wood);
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), gold);
    pommel.position.y = -0.22;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.1), gold);
    guard.position.y = 0.2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.55, 0.035), steel);
    blade.position.y = 0.98;
    const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.25, 0.045), darkIron);
    fuller.position.y = 0.88;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.28, 4), steel);
    tip.rotation.y = Math.PI / 4;
    tip.scale.set(1, 1, 0.22);
    tip.position.y = 1.88;
    g.add(grip, pommel, guard, blade, fuller, tip);
  } else if (id === 'erdtree_halb') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.35, 8), wood);
    shaft.position.y = 0.75;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 8), gold);
    collar.position.y = 1.65;
    const axeBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 16, 1, false, 0, Math.PI), gold);
    axeBlade.rotation.z = Math.PI / 2;
    axeBlade.position.set(0.12, 1.75, 0);
    const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 4), gold);
    spearTip.position.y = 2.08;
    g.add(shaft, collar, axeBlade, spearTip);
  } else if (id === 'blasphemous') {
    const magma = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.9, roughness: 0.3 });
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 8), darkIron);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.12), gold);
    guard.position.y = 0.22;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.65, 0.04), magma);
    blade.position.y = 1.05;
    for (let i = 0; i < 6; i++) {
      const toothL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 4), gold);
      toothL.rotation.z = Math.PI / 2;
      toothL.position.set(-0.13, 0.45 + i * 0.22, 0);
      const toothR = toothL.clone();
      toothR.rotation.z = -Math.PI / 2;
      toothR.position.x = 0.13;
      g.add(toothL, toothR);
    }
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 4), magma);
    tip.rotation.y = Math.PI / 4;
    tip.scale.set(1, 1, 0.25);
    tip.position.y = 2.0;
    g.add(grip, guard, blade, tip);
  } else if (id === 'glint_staff') {
    const glint = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.1 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 2.0, 8), wood);
    shaft.position.y = 0.65;
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 16), darkIron);
    crown.position.y = 1.72;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glint);
    gem.position.y = 1.72;
    g.add(shaft, crown, gem);
  } else if (id === 'carian_scepter') {
    const astral = new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x9333ea, emissiveIntensity: 1.2 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 2.05, 8), gold);
    shaft.position.y = 0.65;
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 8, 20), gold);
    ring1.position.y = 1.8;
    const ring2 = ring1.clone();
    ring2.rotation.y = Math.PI / 2;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), astral);
    orb.position.y = 1.8;
    g.add(shaft, ring1, ring2, orb);
  } else if (id === 'dark_moon') {
    const frost = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.95, roughness: 0.15 });
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 8), darkIron);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 16, Math.PI), silverOrSteel(steel));
    guard.rotation.z = Math.PI;
    guard.position.y = 0.35;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.65, 0.035), frost);
    blade.position.y = 1.05;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.28, 4), frost);
    tip.rotation.y = Math.PI / 4;
    tip.scale.set(1, 1, 0.22);
    tip.position.y = 2.0;
    g.add(grip, guard, blade, tip);
  } else if (id === 'horned_bow' || id === 'serpent_bow' || id === 'lion_bow') {
    const bowColor = id === 'lion_bow' ? 0xf59e0b : id === 'serpent_bow' ? 0x10b981 : 0x78350f;
    const arrowColor = id === 'lion_bow' ? 0xc084fc : id === 'serpent_bow' ? 0x4ade80 : 0x38bdf8;
    const bowMat = new THREE.MeshStandardMaterial({ color: bowColor, metalness: id === 'lion_bow' ? 0.8 : 0.2, roughness: 0.4 });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.035, 8, 20, Math.PI), bowMat);
    arc.rotation.z = -Math.PI / 2;
    arc.position.set(0, 0.7, 0.15);
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.36, 6), steel);
    string.position.set(0, 0.7, -0.05);
    const arrowMat = new THREE.MeshStandardMaterial({ color: arrowColor, emissive: arrowColor, emissiveIntensity: 0.8 });
    const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.15, 6), arrowMat);
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 0.7, 0.35);
    g.add(arc, string, arrow);
  }
  return g;
}

function silverOrSteel(m) { return m; }

function findPlayerHero(scene) {
  if (!scene) return null;
  if (window.RPG?.playerMesh && window.RPG.playerMesh.parent) return window.RPG.playerMesh;

  // Player in world.js is the character group closest to camera target with scale <= 1.2 (bosses are scaled >= 1.8)
  let bestCandidate = null;
  let smallestScale = Infinity;

  scene.traverse((obj) => {
    if (obj.userData?.isBoss) return;
    if (obj.userData?.isPlayer) {
      bestCandidate = obj;
      smallestScale = 0;
      return;
    }
    // Check if object is a character rig (contains multiple child meshes and is near ground y)
    if (obj.type === 'Group' && obj.children.length >= 4 && obj.scale.x <= 1.35) {
      const box = new THREE.Box3().setFromObject(obj);
      const height = box.max.y - box.min.y;
      if (height > 1.2 && height < 3.4 && obj.scale.x < smallestScale) {
        smallestScale = obj.scale.x;
        bestCandidate = obj;
      }
    }
  });

  if (bestCandidate) {
    bestCandidate.userData.isPlayer = true;
    window.RPG.playerMesh = bestCandidate;
  }
  return bestCandidate;
}

function createArmoryHUD() {
  if (document.getElementById('rpg-armory-bar')) return;
  const bar = document.createElement('div');
  bar.id = 'rpg-armory-bar';
  Object.assign(bar.style, {
    position: 'fixed',
    bottom: '22px',
    left: '22px',
    zIndex: '9999',
    display: 'none',
    gap: '8px',
    background: 'rgba(13, 17, 23, 0.88)',
    border: '1px solid #d4af37',
    borderRadius: '10px',
    padding: '8px 12px',
    boxShadow: '0 8px 24px rgba(0,0,0,0.65)',
    fontFamily: 'Segoe UI, sans-serif',
    color: '#f0f6fc'
  });
  document.body.appendChild(bar);
}

let activeSlot = 0;
let lastHeroUuid = null;
let lastClass = null;

function equipWeapon(slotIndex) {
  activeSlot = slotIndex;
  const cls = window.RPG?.player?.class || 'Knight';
  const list = ARMORY[cls] || ARMORY.Knight;
  const weaponData = list[activeSlot] || list[0];

  if (window.RPG) {
    window.RPG.weaponMultiplier = weaponData.mult;
    window.RPG.activeWeapon = weaponData;
  }

  const scene = window.RPG?.scene;
  const hero = findPlayerHero(scene);
  if (hero) {
    // Hide ONLY the player's original default weapon mesh (never touch bosses!)
    hero.traverse((child) => {
      if (child.name === 'CustomHeroWeapon') return;
      if (child.isMesh && !child.userData.hiddenDefault) {
        // Default weapon in world.js sits offset on the right hand (x > 0.35 or z > 0.25)
        if (Math.abs(child.position.x) > 0.38 && child.position.y > 0.6) {
          child.visible = false;
          child.userData.hiddenDefault = true;
        }
      }
    });

    const oldCustom = hero.getObjectByName('CustomHeroWeapon');
    if (oldCustom) hero.remove(oldCustom);

    const newMesh = buildWeaponMesh(weaponData.id);
    newMesh.position.set(0.58, 0.95, 0.28);
    newMesh.rotation.x = 0.28;
    hero.add(newMesh);
  }

  renderArmoryBar();
}

function renderArmoryBar() {
  createArmoryHUD();
  const bar = document.getElementById('rpg-armory-bar');
  if (!bar) return;

  const inWorld = Boolean(window.RPG?.scene && findPlayerHero(window.RPG.scene));
  bar.style.display = inWorld ? 'flex' : 'none';
  if (!inWorld) return;

  const cls = window.RPG?.player?.class || 'Knight';
  const list = ARMORY[cls] || ARMORY.Knight;

  bar.innerHTML = list.map((w, idx) => {
    const active = idx === activeSlot;
    return `
      <button data-slot="${idx}" style="
        background: ${active ? 'rgba(212, 175, 55, 0.25)' : '#161b22'};
        border: 1px solid ${active ? '#f59e0b' : '#30363d'};
        color: ${active ? '#fde68a' : '#c9d1d9'};
        border-radius: 7px;
        padding: 6px 10px;
        cursor: pointer;
        font-size: 12px;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 6px;
      ">
        <span style="background:#0d1117;border:1px solid #484f58;padding:1px 5px;border-radius:4px;color:#f59e0b;">${idx + 1}</span>
        <span>${w.icon} ${w.name}</span>
      </button>
    `;
  }).join('');

  bar.querySelectorAll('button').forEach((btn) => {
    btn.onclick = () => equipWeapon(Number(btn.dataset.slot));
  });
}

window.addEventListener('keydown', (e) => {
  if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
  if (e.key === '1') equipWeapon(0);
  if (e.key === '2') equipWeapon(1);
  if (e.key === '3') equipWeapon(2);
});

setInterval(() => {
  const scene = window.RPG?.scene;
  const hero = findPlayerHero(scene);
  const cls = window.RPG?.player?.class || 'Knight';
  if (hero && (hero.uuid !== lastHeroUuid || cls !== lastClass)) {
    lastHeroUuid = hero.uuid;
    lastClass = cls;
    equipWeapon(activeSlot);
  } else {
    renderArmoryBar();
  }
}, 500);
