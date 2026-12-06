import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const RPG = window.RPG || {
  player: { name: 'Adventurer', heroClass: 'Knight', color: 0x2d7a6d },
  hooks: {}
};

// 1. Background Runic Ring & Floating Motes
const bgCanvas = document.getElementById('bg-canvas');
const bgRenderer = new THREE.WebGLRenderer({ canvas: bgCanvas, alpha: true, antialias: true });
bgRenderer.setSize(window.innerWidth, window.innerHeight);
bgRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const bgScene = new THREE.Scene();
const bgCamera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
bgCamera.position.z = 10;

const runeGroup = new THREE.Group();
const outerRing = new THREE.Mesh(
  new THREE.RingGeometry(3.3, 3.55, 64),
  new THREE.MeshBasicMaterial({ color: 0x2c8da8, side: THREE.DoubleSide, transparent: true, opacity: 0.25 })
);
const innerRing = new THREE.Mesh(
  new THREE.RingGeometry(2.4, 2.52, 48),
  new THREE.MeshBasicMaterial({ color: 0xc89d4c, side: THREE.DoubleSide, transparent: true, opacity: 0.22 })
);
runeGroup.add(outerRing, innerRing);
bgScene.add(runeGroup);

const moteGeo = new THREE.BufferGeometry();
const moteCount = 70;
const motePos = new Float32Array(moteCount * 3);
for (let i = 0; i < moteCount * 3; i++) motePos[i] = (Math.random() - 0.5) * 18;
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
const motes = new THREE.Points(
  moteGeo,
  new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.07, transparent: true, opacity: 0.55 })
);
bgScene.add(motes);

// 2. Hero Preview 3D Scene inside "Continue Game" Tile
const heroCanvas = document.getElementById('hero-canvas');
const heroRenderer = new THREE.WebGLRenderer({ canvas: heroCanvas, alpha: true, antialias: true });
const heroScene = new THREE.Scene();
const heroCamera = new THREE.PerspectiveCamera(42, 1, 0.1, 50);
heroCamera.position.set(0, 1.45, 4.4);
heroCamera.lookAt(0, 1.15, 0);

heroScene.add(new THREE.AmbientLight(0xffffff, 0.75));
const keyLight = new THREE.DirectionalLight(0xffe29e, 1.6);
keyLight.position.set(2.5, 4, 3);
heroScene.add(keyLight);
const rimLight = new THREE.PointLight(0x38bdf8, 2.2, 12);
rimLight.position.set(-2.5, 2, -1);
heroScene.add(rimLight);

const heroRig = new THREE.Group();
const tunicMat = new THREE.MeshStandardMaterial({ color: RPG.player.color, roughness: 0.65 });
const leatherMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8 });
const maskMat = new THREE.MeshStandardMaterial({ color: 0xd6c3a5, roughness: 0.5 });

const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.15, 8), tunicMat);
torso.position.y = 0.85;
const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 8), leatherMat);
belt.position.y = 0.68;
const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.52), maskMat);
head.position.y = 1.78;
const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.06), new THREE.MeshBasicMaterial({ color: 0x1e293b }));
eyeL.position.set(-0.13, 1.82, 0.26);
const eyeR = eyeL.clone();
eyeR.position.x = 0.13;

heroRig.add(torso, belt, head, eyeL, eyeR);
heroScene.add(heroRig);

function resizeAll() {
  bgCamera.aspect = window.innerWidth / window.innerHeight;
  bgCamera.updateProjectionMatrix();
  bgRenderer.setSize(window.innerWidth, window.innerHeight);

  const rect = heroCanvas.parentElement.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    heroCamera.aspect = rect.width / rect.height;
    heroCamera.updateProjectionMatrix();
    heroRenderer.setSize(rect.width, rect.height);
  }
}
window.addEventListener('resize', resizeAll);
resizeAll();

function renderLoop(t) {
  requestAnimationFrame(renderLoop);
  const time = t * 0.001;
  runeGroup.rotation.z = time * 0.08;
  motes.rotation.y = time * 0.03;
  heroRig.rotation.y = Math.sin(time * 0.7) * 0.35;
  heroRig.position.y = Math.sin(time * 1.8) * 0.04;
  bgRenderer.render(bgScene, bgCamera);
  heroRenderer.render(heroScene, heroCamera);
}
renderLoop(0);

// 3. Tile Hover Hints & Modals
const hintEl = document.getElementById('hint-text');
document.querySelectorAll('.tile').forEach(tile => {
  tile.addEventListener('mouseenter', () => {
    if (tile.dataset.hint) hintEl.textContent = tile.dataset.hint;
  });
});

const heroModal = document.getElementById('hero-modal');
const mpModal = document.getElementById('mp-modal');
const heroBadge = document.getElementById('hero-badge');

function refreshHeroBadge() {
  heroBadge.textContent = `${RPG.player.name} • ${RPG.player.heroClass}`;
  tunicMat.color.setHex(RPG.player.color);
}

document.getElementById('hero-badge').addEventListener('click', () => heroModal.classList.remove('hidden'));
document.getElementById('open-hero-btn').addEventListener('click', () => heroModal.classList.remove('hidden'));
document.getElementById('close-hero-btn').addEventListener('click', () => {
  const val = document.getElementById('hero-name-input').value.trim();
  if (val) RPG.player.name = val;
  refreshHeroBadge();
  heroModal.classList.add('hidden');
});

document.querySelectorAll('.class-opt').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.class-opt').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    RPG.player.heroClass = btn.dataset.class;
    RPG.player.color = parseInt(btn.dataset.color, 16);
    refreshHeroBadge();
  });
});

document.getElementById('tile-multiplayer').addEventListener('click', () => mpModal.classList.remove('hidden'));
document.getElementById('close-mp-btn').addEventListener('click', () => mpModal.classList.add('hidden'));

document.getElementById('tile-continue').addEventListener('click', () => {
  if (RPG.hooks.launchWorld) {
    RPG.hooks.launchWorld();
  } else {
    alert(`Ready to launch 3D World as ${RPG.player.name} (${RPG.player.heroClass})! Tell me when you want to add world.js!`);
  }
});

document.getElementById('tile-event').addEventListener('click', () => alert('Ember Solstice Event: Earn double shards in co-op dungeons!'));
document.getElementById('tile-pass').addEventListener('click', () => alert('Season 1 Battle Pass: Unlock masked armor sets & weapon trails!'));
document.getElementById('tile-dlc').addEventListener('click', () => alert('Sunken Realm DLC: New underwater temple & co-op boss fight!'));
