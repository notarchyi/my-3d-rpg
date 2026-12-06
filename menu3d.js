import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const RPG = window.RPG || {
  player: { name: 'Adventurer', heroClass: 'Knight', color: 0x3b8266 },
  hooks: {}
};

// --- 1. FULLSCREEN RUNIC ARCANE BACKDROP ---
const bgCanvas = document.getElementById('bg-canvas');
const bgRenderer = new THREE.WebGLRenderer({ canvas: bgCanvas, antialias: true, alpha: true });
bgRenderer.setSize(window.innerWidth, window.innerHeight);
bgRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const bgScene = new THREE.Scene();
const bgCamera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
bgCamera.position.set(0, 0, 12);

const runeGroup = new THREE.Group();
bgScene.add(runeGroup);

const ringMat = new THREE.MeshBasicMaterial({
  color: 0x3ba8c4,
  transparent: true,
  opacity: 0.22,
  side: THREE.DoubleSide
});

const outerRing = new THREE.Mesh(new THREE.RingGeometry(4.3, 4.55, 64), ringMat);
const midRing = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.35, 48), ringMat);
const innerRing = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.2, 32), ringMat);
runeGroup.add(outerRing, midRing, innerRing);

// Arcane Rune Nodes around ring
for (let i = 0; i < 12; i++) {
  const angle = (i / 12) * Math.PI * 2;
  const node = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.35 })
  );
  node.position.set(Math.cos(angle) * 3.85, Math.sin(angle) * 3.85, 0);
  runeGroup.add(node);
}

// Floating Dust Motes
const moteGeo = new THREE.BufferGeometry();
const moteCount = 90;
const motePos = new Float32Array(moteCount * 3);
for (let i = 0; i < moteCount * 3; i++) {
  motePos[i] = (Math.random() - 0.5) * 22;
}
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
const motes = new THREE.Points(
  moteGeo,
  new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.06, transparent: true, opacity: 0.55 })
);
bgScene.add(motes);

// --- 2. 3D MASKED FANTASY HERO INSIDE "CONTINUE GAME" CARD ---
const heroCanvas = document.getElementById('hero-canvas');
const heroRenderer = new THREE.WebGLRenderer({ canvas: heroCanvas, antialias: true, alpha: true });
const heroScene = new THREE.Scene();
const heroCamera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
heroCamera.position.set(0, 1.35, 4.4);
heroCamera.lookAt(0, 1.05, 0);

// Dramatic Rim & Key Lighting
heroScene.add(new THREE.AmbientLight(0x88c0d0, 0.85));
const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.1);
keyLight.position.set(2.5, 4.5, 3.5);
heroScene.add(keyLight);

const rimLight = new THREE.PointLight(0x2dd4bf, 2.8, 10);
rimLight.position.set(-2.2, 2.2, -1.5);
heroScene.add(rimLight);

const heroRig = new THREE.Group();
heroScene.add(heroRig);

// Tunic / Torso
const tunicMat = new THREE.MeshStandardMaterial({ color: 0x2f7a63, roughness: 0.65 });
const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.56, 1.25, 12), tunicMat);
torso.position.y = 0.72;
heroRig.add(torso);

// Leather Chest Strap & Belt
const leatherMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8 });
const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.53, 0.16, 12), leatherMat);
belt.position.y = 0.52;
heroRig.add(belt);

const sash = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.88), leatherMat);
sash.position.set(0, 0.78, 0);
sash.rotation.z = 0.42;
heroRig.add(sash);

// Shoulders & Arms
const shoulderGeo = new THREE.SphereGeometry(0.22, 10, 10);
const leftShoulder = new THREE.Mesh(shoulderGeo, tunicMat);
leftShoulder.position.set(-0.56, 1.18, 0);
const rightShoulder = new THREE.Mesh(shoulderGeo, tunicMat);
rightShoulder.position.set(0.56, 1.18, 0);
heroRig.add(leftShoulder, rightShoulder);

// Flowing Mane / Hood Hair
const hairMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.85 });
const hairBack = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.35, 10), hairMat);
hairBack.position.set(0, 1.45, -0.24);
hairBack.rotation.x = -0.25;
heroRig.add(hairBack);

// Carved Wooden Spirit Mask
const maskMat = new THREE.MeshStandardMaterial({ color: 0xd9b98e, roughness: 0.55 });
const mask = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.34), maskMat);
mask.position.set(0, 1.66, 0.12);
heroRig.add(mask);

// Mask Ears / Horns
const earGeo = new THREE.ConeGeometry(0.11, 0.28, 6);
const leftEar = new THREE.Mesh(earGeo, maskMat);
leftEar.position.set(-0.2, 2.1, 0.12);
leftEar.rotation.z = 0.18;
const rightEar = new THREE.Mesh(earGeo, maskMat);
rightEar.position.set(0.2, 2.1, 0.12);
rightEar.rotation.z = -0.18;
heroRig.add(leftEar, rightEar);

// Glowing Mask Eyes
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.05), eyeMat);
leftEye.position.set(-0.12, 1.68, 0.29);
const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.05), eyeMat);
rightEye.position.set(0.12, 1.68, 0.29);
heroRig.add(leftEye, rightEye);

// Subtle Arcane Ground Glow under Hero
const pedestalGlow = new THREE.Mesh(
  new THREE.CircleGeometry(1.1, 24),
  new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.18 })
);
pedestalGlow.rotation.x = -Math.PI / 2;
pedestalGlow.position.y = 0.05;
heroScene.add(pedestalGlow);

function resizeCanvases() {
  bgCamera.aspect = window.innerWidth / window.innerHeight;
  bgCamera.updateProjectionMatrix();
  bgRenderer.setSize(window.innerWidth, window.innerHeight);

  const rect = heroCanvas.parentElement.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    heroRenderer.setSize(rect.width, rect.height, false);
    heroCamera.aspect = rect.width / rect.height;
    heroCamera.updateProjectionMatrix();
  }
}
window.addEventListener('resize', resizeCanvases);
resizeCanvases();

function animate(ms) {
  requestAnimationFrame(animate);
  const t = ms * 0.001;

  runeGroup.rotation.z = t * 0.07;
  motes.rotation.y = t * 0.03;

  heroRig.rotation.y = Math.sin(t * 0.85) * 0.28;
  heroRig.position.y = Math.sin(t * 1.8) * 0.04;

  bgRenderer.render(bgScene, bgCamera);
  heroRenderer.render(heroScene, heroCamera);
}
requestAnimationFrame(animate);

// --- 3. MENU INTERACTIONS & MODALS ---
const hoverHint = document.getElementById('hover-hint');
document.querySelectorAll('.tile').forEach(tile => {
  tile.addEventListener('mouseenter', () => {
    if (tile.dataset.hint) hoverHint.textContent = tile.dataset.hint;
  });
});

// Hero Customizer Modal
const heroModal = document.getElementById('hero-modal');
const heroBadgeText = document.getElementById('hero-badge-text');
const nameInput = document.getElementById('hero-name-input');

function openHeroModal() {
  heroModal.classList.remove('hidden');
}

document.getElementById('open-hero-modal').addEventListener('click', openHeroModal);
document.getElementById('footer-hero-btn').addEventListener('click', openHeroModal);
document.getElementById('close-hero-modal').addEventListener('click', () => heroModal.classList.add('hidden'));

document.querySelectorAll('.class-opt').forEach(opt => {
  opt.addEventListener('click', () => {
    document.querySelectorAll('.class-opt').forEach(o => o.classList.remove('active'));
    opt.classList.add('active');
    RPG.player.heroClass = opt.dataset.class;
    RPG.player.color = parseInt(opt.dataset.color, 16);
    tunicMat.color.setHex(RPG.player.color);
    eyeMat.color.setHex(RPG.player.color);
  });
});

document.getElementById('save-hero-btn').addEventListener('click', () => {
  const cleanName = nameInput.value.trim() || 'Adventurer';
  RPG.player.name = cleanName;
  heroBadgeText.textContent = cleanName + ' • ' + RPG.player.heroClass;
  heroModal.classList.add('hidden');
});

// Multiplayer Modal & Tile Triggers
const mpModal = document.getElementById('mp-modal');
document.getElementById('tile-multiplayer').addEventListener('click', () => mpModal.classList.remove('hidden'));
document.getElementById('close-mp-modal').addEventListener('click', () => mpModal.classList.add('hidden'));

document.getElementById('tile-continue').addEventListener('click', () => {
  if (typeof RPG.hooks.launchWorld === 'function') {
    RPG.hooks.launchWorld();
  } else {
    alert('Launching Realm of Embers as ' + RPG.player.name + ' (' + RPG.player.heroClass + ')! Ready to add world.js next.');
  }
});

document.getElementById('tile-event').addEventListener('click', () => {
  hoverHint.textContent = 'Crimson Eclipse Event: Defeat the Ember Titan with friends for bonus loot!';
});
document.getElementById('tile-battlepass').addEventListener('click', () => {
  hoverHint.textContent = 'Season 1 Ember Pass — Tier 1 Unlocked!';
});
document.getElementById('tile-dlc').addEventListener('click', () => {
  hoverHint.textContent = 'Sunken Realm Expansion — Coming in a future update!';
});
