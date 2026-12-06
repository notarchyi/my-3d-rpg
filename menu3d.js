import * as THREE from 'three';

// --- 1. FULLSCREEN RUNIC BACKDROP ---
const bgCanvas = document.getElementById('bg-canvas');
const bgRenderer = new THREE.WebGLRenderer({ canvas: bgCanvas, antialias: true, alpha: true });
bgRenderer.setSize(window.innerWidth, window.innerHeight);
bgRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const bgScene = new THREE.Scene();
const bgCamera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
bgCamera.position.z = 12;

const runeGroup = new THREE.Group();
const ringMat = new THREE.MeshBasicMaterial({ color: 0x1d6f8a, transparent: true, opacity: 0.26, wireframe: false });

const outerRing = new THREE.Mesh(new THREE.RingGeometry(4.4, 4.65, 64), ringMat);
const innerRing = new THREE.Mesh(new THREE.RingGeometry(3.1, 3.25, 48), ringMat);
runeGroup.add(outerRing, innerRing);

for (let i = 0; i < 12; i++) {
  const angle = (i / 12) * Math.PI * 2;
  const runeBlock = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.55, 0.05), ringMat);
  runeBlock.position.set(Math.cos(angle) * 3.85, Math.sin(angle) * 3.85, 0);
  runeBlock.rotation.z = angle + Math.PI / 2;
  runeGroup.add(runeBlock);
}
bgScene.add(runeGroup);

// Floating Arcane Dust
const dustCount = 90;
const dustPos = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount * 3; i++) {
  dustPos[i] = (Math.random() - 0.5) * 22;
}
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0x5eead4, size: 0.07, transparent: true, opacity: 0.55 }));
bgScene.add(dust);

// --- 2. 3D MASKED HERO INSIDE "CONTINUE GAME" CARD ---
const heroCanvas = document.getElementById('hero-canvas');
const heroRenderer = new THREE.WebGLRenderer({ canvas: heroCanvas, antialias: true, alpha: true });
const heroScene = new THREE.Scene();
const heroCamera = new THREE.PerspectiveCamera(42, 1, 0.1, 50);
heroCamera.position.set(0, 1.35, 3.6);
heroCamera.lookAt(0, 1.15, 0);

heroScene.add(new THREE.AmbientLight(0xdbeafe, 0.9));
const keyLight = new THREE.DirectionalLight(0xffe4b5, 2.2);
keyLight.position.set(2.5, 4, 3);
heroScene.add(keyLight);
const rimLight = new THREE.PointLight(0x38bdf8, 2.5, 10);
rimLight.position.set(-2, 2, -2);
heroScene.add(rimLight);

// Build Low-Poly Masked RPG Character
const character = new THREE.Group();

const tunicMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.75 });
const leatherMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 });
const maskMat = new THREE.MeshStandardMaterial({ color: 0xd6bfa3, roughness: 0.6 });
const hairMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.9 });

// Torso & Belt
const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 1.05, 8), tunicMat);
torso.position.y = 0.85;
character.add(torso);

const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.14, 8), leatherMat);
belt.position.y = 0.55;
character.add(belt);

const strap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.78), leatherMat);
strap.position.y = 0.88;
strap.rotation.z = 0.45;
character.add(strap);

// Head, Hair & Carved Wooden Mask
const headGroup = new THREE.Group();
headGroup.position.set(0, 1.65, 0);

const hair = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), hairMat);
hair.scale.set(1.05, 1.25, 1.1);
hair.position.set(0, 0.04, -0.08);
headGroup.add(hair);

const mask = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.22), maskMat);
mask.position.set(0, -0.02, 0.24);
mask.rotation.x = 0.08;
headGroup.add(mask);

// Mask Eye Slits
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.04), eyeMat);
leftEye.position.set(-0.11, 0.04, 0.35);
const rightEye = leftEye.clone();
rightEye.position.x = 0.11;
headGroup.add(leftEye, rightEye);

character.add(headGroup);
character.position.y = -0.15;
heroScene.add(character);

function resizeAll() {
  bgCamera.aspect = window.innerWidth / window.innerHeight;
  bgCamera.updateProjectionMatrix();
  bgRenderer.setSize(window.innerWidth, window.innerHeight);

  const rect = heroCanvas.parentElement.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    heroCamera.aspect = rect.width / rect.height;
    heroCamera.updateProjectionMatrix();
    heroRenderer.setSize(rect.width, rect.height, false);
  }
}
window.addEventListener('resize', resizeAll);
resizeAll();

function animate(t) {
  requestAnimationFrame(animate);
  const time = t * 0.001;
  runeGroup.rotation.z = time * 0.06;
  dust.rotation.y = time * 0.03;

  character.rotation.y = Math.sin(time * 0.9) * 0.28;
  character.position.y = -0.15 + Math.sin(time * 2) * 0.03;
  headGroup.rotation.z = Math.sin(time * 1.4) * 0.04;

  bgRenderer.render(bgScene, bgCamera);
  heroRenderer.render(heroScene, heroCamera);
}
animate(0);

// --- 3. MENU & MODAL INTERACTIONS ---
let heroName = 'Adventurer';
let heroClass = 'Knight';

const hintText = document.getElementById('hint-text');
document.querySelectorAll('.card').forEach(card => {
  card.addEventListener('mouseenter', () => {
    hintText.textContent = card.dataset.hint;
  });
});

// Hero Modal
const heroModal = document.getElementById('hero-modal');
document.getElementById('open-hero-btn').addEventListener('click', () => heroModal.classList.remove('hidden'));
document.getElementById('footer-hero-btn').addEventListener('click', () => heroModal.classList.remove('hidden'));
document.getElementById('close-hero-btn').addEventListener('click', () => heroModal.classList.add('hidden'));

let pendingClass = heroClass;
let pendingDotColor = '#d4af37';
let pendingTunicHex = 0x2d6a4f;

document.querySelectorAll('.class-opt').forEach(opt => {
  opt.addEventListener('click', () => {
    document.querySelectorAll('.class-opt').forEach(o => o.classList.remove('active'));
    opt.classList.add('active');
    pendingClass = opt.dataset.class;
    pendingDotColor = opt.dataset.color;
    pendingTunicHex = parseInt(opt.dataset.hex, 16);
  });
});

document.getElementById('save-hero-btn').addEventListener('click', () => {
  heroName = document.getElementById('name-input').value.trim() || 'Adventurer';
  heroClass = pendingClass;
  document.getElementById('hero-summary').textContent = heroName + ' • ' + heroClass;
  document.getElementById('hero-dot').style.background = pendingDotColor;
  tunicMat.color.setHex(pendingTunicHex);
  heroModal.classList.add('hidden');
});

// Multiplayer Modal
const mpModal = document.getElementById('mp-modal');
const mpSetup = document.getElementById('mp-setup');
const mpLobby = document.getElementById('mp-lobby');
const partyList = document.getElementById('party-list');
const roomCodeDisplay = document.getElementById('room-code-display');

document.getElementById('btn-multiplayer').addEventListener('click', () => mpModal.classList.remove('hidden'));
document.getElementById('close-mp-btn').addEventListener('click', () => mpModal.classList.add('hidden'));

function enterLobby(code, isHost) {
  roomCodeDisplay.textContent = code;
  mpSetup.classList.add('hidden');
  mpLobby.classList.remove('hidden');
  const badge = isHost ? 'HOST' : 'READY';
  partyList.innerHTML =
    '<div class="party-row"><span><strong>' + heroName + '</strong> (' + heroClass + ')</span><span style="color:#f3cf7a;">' + badge + '</span></div>' +
    '<div class="party-row" style="color:#64748b;"><span>Waiting for friends to connect...</span></div>';
}

document.getElementById('create-room-btn').addEventListener('click', () => {
  const code = Math.random().toString(36).substring(2, 8).toUpperCase();
  enterLobby(code, true);
});

document.getElementById('join-room-btn').addEventListener('click', () => {
  const code = document.getElementById('room-input').value.trim().toUpperCase();
  if (code.length < 4) return alert('Enter a valid room code!');
  enterLobby(code, false);
});

roomCodeDisplay.addEventListener('click', () => {
  navigator.clipboard?.writeText(roomCodeDisplay.textContent);
  alert('Copied Room Code: ' + roomCodeDisplay.textContent);
});

document.getElementById('leave-room-btn').addEventListener('click', () => {
  mpLobby.classList.add('hidden');
  mpSetup.classList.remove('hidden');
});

// Placeholder Alerts for Next Modules (world.js)
document.getElementById('btn-continue').addEventListener('click', () => {
  alert('Ready for Module 2 (world.js)! Launching ' + heroName + ' (' + heroClass + ') into the 3D world next.');
});
document.getElementById('launch-coop-btn').addEventListener('click', () => {
  alert('Ready for Module 2 & 3 (multiplayer.js + world.js)!');
});
document.getElementById('btn-event').addEventListener('click', () => {
  alert('Ember Shrine Raid — unlocks once world.js is added!');
});
document.getElementById('btn-pass').addEventListener('click', () => {
  alert('Season 1 Battle Pass — cosmetic rewards coming soon!');
});
document.getElementById('btn-dlc').addEventListener('click', () => {
  alert('Sunken Realm Expansion — new dungeon zone coming soon!');
});
