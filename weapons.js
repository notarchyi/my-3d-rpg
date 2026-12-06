import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const ARMORY = {
  Knight: [
    { id: 'iron_greatsword', name: 'Iron Greatsword', mult: 1.0, icon: '⚔️', desc: 'Balanced forged steel greatsword' },
    { id: 'erdtree_halberd', name: 'Erdtree Halberd', mult: 1.35, icon: '🔱', desc: 'Golden crescent polearm blessed by the Erdtree' },
    { id: 'blasphemous_blade', name: 'Blasphemous Blade', mult: 1.7, icon: '🔥', desc: 'Serrated magma greatsword wreathed in ember runes' }
  ],
  Mage: [
    { id: 'glintstone_staff', name: 'Glintstone Staff', mult: 1.0, icon: '🔮', desc: 'Academy catalyst tipped with raw glintstone' },
    { id: 'carian_scepter', name: 'Carian Royal Scepter', mult: 1.4, icon: '🌌', desc: 'Twin golden gyroscopic rings orbiting an astral orb' },
    { id: 'dark_moon_blade', name: 'Dark Moon Greatsword', mult: 1.75, icon: '❄️', desc: 'Frost-infused crystal blade of the full moon' }
  ],
  Ranger: [
    { id: 'horned_longbow', name: 'Horned Longbow', mult: 1.0, icon: '🏹', desc: 'Reinforced forest war-bow with emerald fletching' },
    { id: 'serpent_bow', name: 'Serpent Greatbow', mult: 1.4, icon: '🐍', desc: 'Venom-carved recurve bow firing toxic bolts' },
    { id: 'lion_greatbow', name: 'Lion Greatbow', mult: 1.75, icon: '🦁', desc: 'Colossal golden greatbow firing starlight lances' }
  ]
};

function createWeaponModel(id) {
  const g = new THREE.Group();
  g.name = 'CustomArmoryWeapon';

  const steel = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.85, roughness: 0.2 });
  const darkIron = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.8, roughness: 0.35 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2, emissive: 0x78350f, emissiveIntensity: 0.4 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });

  if (id === 'iron_greatsword') {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.55, 10), leather);
    grip.position.y = 0.22;
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), gold);
    pommel.position.y = -0.06;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.11, 0.16), gold);
    guard.position.y = 0.52;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.85, 0.05), steel);
    blade.position.y = 1.48;
    const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.5, 0.065), darkIron);
    fuller.position.y = 1.38;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.36, 4), steel);
    tip.rotation.y = Math.PI / 4;
    tip.position.y = 2.58;
    g.add(grip, pommel, guard, blade, fuller, tip);
  } else if (id === 'erdtree_halberd') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 2.75, 10), leather);
    shaft.position.y = 1.15;
    const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.28, 10), gold);
    ferrule.position.y = 2.25;
    const spear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 4), gold);
    spear.position.y = 2.75;
    const axeBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 16, 1, false, 0, Math.PI), gold);
    axeBlade.rotation.z = Math.PI / 2;
    axeBlade.position.set(0.18, 2.25, 0);
    const backSpike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, 4), gold);
    backSpike.rotation.z = Math.PI / 2;
    backSpike.position.set(-0.22, 2.25, 0);
    g.add(shaft, ferrule, spear, axeBlade, backSpike);
  } else if (id === 'blasphemous_blade') {
    const magma = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.4, roughness: 0.3 });
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.58, 10), darkIron);
    grip.position.y = 0.22;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.15, 0.2), darkIron);
    guard.position.y = 0.54;
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.05, 0.06), magma);
    core.position.y = 1.6;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.4, 4), magma);
    tip.rotation.y = Math.PI / 4;
    tip.position.y = 2.8;
    g.add(grip, guard, core, tip);
    for (let i = 0; i < 6; i++) {
      const toothL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 4), gold);
      toothL.rotation.z = Math.PI / 3;
      toothL.position.set(-0.16, 0.78 + i * 0.3, 0);
      const toothR = toothL.clone();
      toothR.rotation.z = -Math.PI / 3;
      toothR.position.x = 0.16;
      g.add(toothL, toothR);
    }
  } else if (id === 'glintstone_staff') {
    const glint = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.6 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.4, 10), leather);
    shaft.position.y = 1.05;
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 8, 16), gold);
    crown.position.y = 2.38;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), glint);
    crystal.scale.set(0.85, 1.5, 0.85);
    crystal.position.y = 2.42;
    g.add(shaft, crown, crystal);
  } else if (id === 'carian_scepter') {
    const astral = new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x9333ea, emissiveIntensity: 1.7 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.45, 10), darkIron);
    shaft.position.y = 1.08;
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.03, 8, 20), gold);
    ring1.position.y = 2.45;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 20), gold);
    ring2.rotation.y = Math.PI / 2;
    ring2.position.y = 2.45;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), astral);
    orb.position.y = 2.45;
    g.add(shaft, ring1, ring2, orb);
  } else if (id === 'dark_moon_blade') {
    const frost = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 1.3, metalness: 0.4, roughness: 0.15 });
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.55, 10), darkIron);
    grip.position.y = 0.22;
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 16, Math.PI), silverOrGold(0xbae6fd));
    guard.rotation.z = Math.PI;
    guard.position.y = 0.62;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.0, 0.055), frost);
    blade.position.y = 1.58;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.4, 4), frost);
    tip.rotation.y = Math.PI / 4;
    tip.position.y = 2.76;
    g.add(grip, guard, blade, tip);
  } else if (id === 'horned_longbow' || id === 'serpent_bow' || id === 'lion_greatbow') {
    const bowColor = id === 'serpent_bow' ? 0x10b981 : id === 'lion_greatbow' ? 0xf59e0b : 0x78350f;
    const arrowColor = id === 'serpent_bow' ? 0x4ade80 : id === 'lion_greatbow' ? 0xfde047 : 0x38bdf8;
    const bowMat = new THREE.MeshStandardMaterial({ color: bowColor, metalness: id === 'lion_greatbow' ? 0.8 : 0.2, roughness: 0.4 });
    const arrowMat = new THREE.MeshStandardMaterial({ color: arrowColor, emissive: arrowColor, emissiveIntensity: 1.2 });
    const radius = id === 'lion_greatbow' ? 1.15 : 0.92;
    const arc = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.055, 8, 22, Math.PI * 1.15), bowMat);
    arc.rotation.z = -Math.PI * 0.575;
    arc.position.set(-0.2, 1.1, 0);
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, radius * 1.9, 6), steel);
    string.position.set(-0.2, 1.1, 0);
    const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.55, 8), arrowMat);
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0.05, 1.1, 0.35);
    const arrowhead = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 4), arrowMat);
    arrowhead.rotation.x = Math.PI / 2;
    arrowhead.position.set(0.05, 1.1, 1.18);
    g.add(arc, string, arrow, arrowhead);
  }
  return g;
}

function silverOrGold(hex) {
  return new THREE.MeshStandardMaterial({ color: hex, metalness: 0.8, roughness: 0.2, emissive: hex, emissiveIntensity: 0.5 });
}

let activeIdx = 0;
let currentEquippedId = null;
let uiBuilt = false;

function getPlayerClass() {
  return (window.RPG && window.RPG.player && window.RPG.player.cls) || 'Knight';
}

function buildArmoryHUD() {
  if (uiBuilt || document.getElementById('armory-bar')) return;
  uiBuilt = true;

  const bar = document.createElement('div');
  bar.id = 'armory-bar';
  bar.style.cssText = 'position:fixed;bottom:52px;left:18px;z-index:9999;display:flex;gap:8px;align-items:center;pointer-events:auto;font-family:Cinzel,Georgia,serif;';
  document.body.appendChild(bar);
  refreshArmoryHUD();
}

function refreshArmoryHUD() {
  const bar = document.getElementById('armory-bar');
  if (!bar) return;
  const cls = getPlayerClass();
  const list = ARMORY[cls] || ARMORY.Knight;
  if (activeIdx >= list.length) activeIdx = 0;

  bar.innerHTML = '';
  list.forEach((w, idx) => {
    const selected = idx === activeIdx;
    const slot = document.createElement('button');
    slot.style.cssText = `
      background:${selected ? 'rgba(28,22,12,0.95)' : 'rgba(12,15,20,0.85)'};
      border:2px solid ${selected ? '#f59e0b' : '#334155'};
      color:${selected ? '#fde68a' : '#94a3b8'};
      padding:8px 12px;border-radius:8px;cursor:pointer;text-align:left;
      box-shadow:${selected ? '0 0 14px rgba(245,158,11,0.45)' : 'none'};
      transition:all 0.15s ease;min-width:130px;
    `;
    slot.innerHTML = `
      <div style="font-size:11px;opacity:0.75;">[${idx + 1}] ${w.icon} ${w.mult}x DMG</div>
      <div style="font-size:13px;font-weight:700;margin-top:2px;">${w.name}</div>
    `;
    slot.onclick = () => equipSlot(idx);
    bar.appendChild(slot);
  });
}

function findPlayerRoot(scene) {
  if (!scene) return null;
  if (window.RPG && window.RPG.playerMesh) return window.RPG.playerMesh;
  let found = null;
  scene.traverse(obj => {
    if (found) return;
    if (obj.userData && (obj.userData.isPlayer || obj.userData.role === 'player')) {
      found = obj;
    }
  });
  return found;
}

function attachWeaponToPlayer(weaponId) {
  const scene = window.RPG && window.RPG.scene;
  const playerRoot = findPlayerRoot(scene);
  if (!playerRoot) return false;

  // Hide or strip old single-stick weapons from world.js
  const toRemove = [];
  playerRoot.traverse(child => {
    if (child.name === 'CustomArmoryWeapon') {
      toRemove.push(child);
    } else if (child.isMesh && child !== playerRoot) {
      // Detect the thin vertical stick/blade mesh from world.js (tall & skinny box/cylinder offset to the right)
      const g = child.geometry;
      if (g && g.parameters) {
        const w = g.parameters.width || g.parameters.radiusTop * 2 || 0;
        const h = g.parameters.height || 0;
        if (h > 0.9 && w > 0 && w < 0.25 && child.position.x > 0.2) {
          child.visible = false;
        }
      }
    }
  });
  toRemove.forEach(c => c.parent && c.parent.remove(c));

  const weaponModel = createWeaponModel(weaponId);
  weaponModel.position.set(0.62, 0.72, 0.18);
  weaponModel.rotation.x = 0.25;
  playerRoot.add(weaponModel);

  if (window.RPG && window.RPG.player) {
    const cls = getPlayerClass();
    const list = ARMORY[cls] || ARMORY.Knight;
    const item = list.find(i => i.id === weaponId) || list[0];
    window.RPG.player.weaponMultiplier = item.mult;
    window.RPG.player.weaponName = item.name;
  }
  currentEquippedId = weaponId;
  return true;
}

function equipSlot(idx) {
  const cls = getPlayerClass();
  const list = ARMORY[cls] || ARMORY.Knight;
  activeIdx = idx % list.length;
  const chosen = list[activeIdx];
  refreshArmoryHUD();
  attachWeaponToPlayer(chosen.id);
}

window.addEventListener('keydown', e => {
  if (['1', '2', '3'].includes(e.key)) {
    const worldMounted = document.getElementById('hud-panel') || document.getElementById('armory-bar');
    if (worldMounted) equipSlot(parseInt(e.key, 10) - 1);
  }
});

// Active watcher that mounts the Armory bar & attaches the 3D weapon as soon as the 3D world spawns
setInterval(() => {
  const scene = window.RPG && window.RPG.scene;
  const playerRoot = findPlayerRoot(scene);
  if (!playerRoot) {
    const bar = document.getElementById('armory-bar');
    if (bar) bar.style.display = 'none';
    currentEquippedId = null;
    return;
  }

  buildArmoryHUD();
  const bar = document.getElementById('armory-bar');
  if (bar) bar.style.display = 'flex';

  const cls = getPlayerClass();
  const list = ARMORY[cls] || ARMORY.Knight;
  const targetWeapon = list[activeIdx] || list[0];

  const hasWeapon = playerRoot.getObjectByName('CustomArmoryWeapon');
  if (!hasWeapon || currentEquippedId !== targetWeapon.id) {
    refreshArmoryHUD();
    attachWeaponToPlayer(targetWeapon.id);
  }
}, 400);
