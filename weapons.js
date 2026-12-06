// weapons.js — 3D Armory & Weapon Swapper Plugin (Keys 1, 2, 3)
import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const ARMORY = {
  Knight: [
    { name: 'Iron Greatsword', mult: 1.0, color: 0xcbd5e1, glow: 0x000000, type: 'greatsword' },
    { name: 'Erdtree Halberd', mult: 1.35, color: 0xf59e0b, glow: 0x78350f, type: 'halberd' },
    { name: 'Blasphemous Blade', mult: 1.7, color: 0xef4444, glow: 0x991b1b, type: 'blasphemous' }
  ],
  Mage: [
    { name: 'Glintstone Staff', mult: 1.0, color: 0x3b82f6, glow: 0x1d4ed8, type: 'staff' },
    { name: 'Carian Royal Scepter', mult: 1.4, color: 0xa855f7, glow: 0x6b21a8, type: 'scepter' },
    { name: 'Dark Moon Greatsword', mult: 1.75, color: 0x38bdf8, glow: 0x0369a1, type: 'moonblade' }
  ],
  Ranger: [
    { name: 'Horned Longbow', mult: 1.0, color: 0x92400e, glow: 0x10b981, type: 'bow' },
    { name: 'Serpent Greatbow', mult: 1.4, color: 0x10b981, glow: 0x065f46, type: 'serpentbow' },
    { name: 'Lion Greatbow', mult: 1.75, color: 0xfbbf24, glow: 0x92400e, type: 'lionbow' }
  ]
};

let currentSlot = 0;
let currentClass = 'Knight';
let attachedGroup = null;
let weaponHolder = null;

function buildWeaponMesh(spec) {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({
    color: spec.color,
    emissive: spec.glow,
    emissiveIntensity: spec.glow ? 0.55 : 0,
    metalness: 0.75,
    roughness: 0.25
  });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 });

  if (spec.type === 'greatsword' || spec.type === 'moonblade') {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.35, 8), wood);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.1), gold);
    guard.position.y = 0.2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.45, 0.04), metal);
    blade.position.y = 0.95;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 4), metal);
    tip.rotation.y = Math.PI / 4;
    tip.position.y = 1.8;
    g.add(grip, guard, blade, tip);
  } else if (spec.type === 'halberd') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.1, 8), wood);
    shaft.position.y = 0.8;
    const axe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 16, 1, false, 0, Math.PI), metal);
    axe.rotation.z = Math.PI / 2;
    axe.position.set(0.12, 1.65, 0);
    const spear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 6), metal);
    spear.position.y = 1.98;
    g.add(shaft, axe, spear);
  } else if (spec.type === 'blasphemous') {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.38, 8), wood);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.12), gold);
    guard.position.y = 0.22;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.55, 0.05), metal);
    blade.position.y = 1.02;
    for (let i = 0; i < 6; i++) {
      const barb = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 4), gold);
      barb.rotation.z = i % 2 === 0 ? -Math.PI / 3 : Math.PI / 3;
      barb.position.set(i % 2 === 0 ? 0.13 : -0.13, 0.45 + i * 0.2, 0);
      g.add(barb);
    }
    g.add(grip, guard, blade);
  } else if (spec.type === 'staff' || spec.type === 'scepter') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.95, 8), wood);
    shaft.position.y = 0.75;
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 20), gold);
    crown.position.y = 1.82;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 1), metal);
    orb.position.y = 1.82;
    g.add(shaft, crown, orb);
  } else {
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.04, 8, 24, Math.PI), metal);
    bow.rotation.z = -Math.PI / 2;
    bow.position.set(0.15, 0.7, 0);
    const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), gold);
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0.15, 0.7, 0.2);
    g.add(bow, arrow);
  }
  return g;
}

function createArmoryHUD() {
  if (document.getElementById('rpg-armory-hud')) return;
  const hud = document.createElement('div');
  hud.id = 'rpg-armory-hud';
  hud.style.cssText = [
    'position:fixed', 'bottom:18px', 'left:18px', 'z-index:9999',
    'display:flex', 'gap:8px', 'background:rgba(13,17,23,0.9)',
    'border:1px solid #d97706', 'border-radius:10px', 'padding:8px 10px',
    'font-family:Cinzel,Georgia,serif', 'box-shadow:0 8px 24px rgba(0,0,0,0.65)'
  ].join(';');
  document.body.appendChild(hud);
  renderArmoryHUD();
}

function renderArmoryHUD() {
  const hud = document.getElementById('rpg-armory-hud');
  if (!hud) return;
  const list = ARMORY[currentClass] || ARMORY.Knight;
  hud.innerHTML = list.map((w, idx) => {
    const active = idx === currentSlot;
    return `<button data-slot="${idx}" style="
      cursor:pointer; padding:6px 10px; border-radius:7px; font-size:0.78rem; font-weight:700;
      border:1px solid ${active ? '#fbbf24' : '#30363d'};
      background:${active ? 'rgba(245,158,11,0.22)' : '#161b22'};
      color:${active ? '#fde68a' : '#9ca3af'};
    ">[${idx + 1}] ${w.name}</button>`;
  }).join('');
  hud.querySelectorAll('button').forEach(btn => {
    btn.onclick = () => equipSlot(parseInt(btn.dataset.slot, 10));
  });
}

function findPlayerHero(scene) {
  if (!scene) return null;
  let found = null;
  scene.traverse(obj => {
    if (found) return;
    if (obj.isGroup && obj.children.length >= 4 && obj.position.y < 5) {
      const hasSword = obj.children.some(c => c.isMesh && c.geometry?.type === 'BoxGeometry' && c.scale.y >= 1);
      const hasRing = obj.children.some(c => c.isMesh && c.geometry?.type === 'RingGeometry');
      if (hasSword || hasRing) found = obj;
    }
  });
  return found;
}

function equipSlot(idx) {
  const list = ARMORY[currentClass] || ARMORY.Knight;
  currentSlot = idx % list.length;
  const spec = list[currentSlot];
  if (window.RPG) window.RPG.weaponMultiplier = spec.mult;
  renderArmoryHUD();

  if (!weaponHolder) return;
  while (weaponHolder.children.length) weaponHolder.remove(weaponHolder.children[0]);
  weaponHolder.add(buildWeaponMesh(spec));
}

window.addEventListener('keydown', e => {
  if (e.key === '1') equipSlot(0);
  if (e.key === '2') equipSlot(1);
  if (e.key === '3') equipSlot(2);
});

setInterval(() => {
  const worldCanvas = Array.from(document.querySelectorAll('canvas')).find(c => c.id !== 'bg-canvas');
  const hud = document.getElementById('rpg-armory-hud');
  if (!worldCanvas) {
    if (hud) hud.style.display = 'none';
    return;
  }
  createArmoryHUD();
  if (hud) hud.style.display = 'flex';

  const cls = window.RPG?.player?.class || 'Knight';
  if (cls !== currentClass) {
    currentClass = cls;
    equipSlot(currentSlot);
  }

  const scene = window.RPG?.scene;
  if (!scene) return;
  const hero = findPlayerHero(scene);
  if (hero && hero !== attachedGroup) {
    attachedGroup = hero;
    // Hide default placeholder weapon mesh in right hand
    hero.children.forEach(c => {
      if (c.isMesh && c.position.x > 0.3 && c.position.y > 0.6) c.visible = false;
    });
    weaponHolder = new THREE.Group();
    weaponHolder.position.set(0.55, 0.85, 0.15);
    hero.add(weaponHolder);
    equipSlot(currentSlot);
  }
}, 500);
