import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const RPG = window.RPG;

// 1. Background Runic Rings & Particles
const bgCanvas = document.getElementById('bg-canvas');
const bgRenderer = new THREE.WebGLRenderer({ canvas: bgCanvas, antialias: true, alpha: true });
bgRenderer.setSize(window.innerWidth, window.innerHeight);
bgRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const bgScene = new THREE.Scene();
const bgCamera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
bgCamera.position.z = 12;

const ringMat = new THREE.MeshBasicMaterial({ color: 0x1e5c73, transparent: true, opacity: 0.32, side: THREE.DoubleSide });
const outerRing = new THREE.Mesh(new THREE.RingGeometry(4.4, 4.75, 64), ringMat);
const innerRing = new THREE.Mesh(new THREE.RingGeometry(2.8, 3.05, 64), ringMat);
bgScene.add(outerRing, innerRing);

const runeGroup = new THREE.Group();
for (let i = 0; i < 12; i++) {
  const angle = (i / 12) * Math.PI * 2;
  const rune = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.18), ringMat);
  rune.position.set(Math.cos(angle) * 3.75, Math.sin(angle) * 3.75, 0);
  rune.rotation.z = angle;
  runeGroup.add(rune);
}
bgScene.add(runeGroup);

const pCount = 90;
const pPos = new Float32Array(pCount * 3);
for (let i = 0; i < pCount * 3; i++) pPos[i] = (Math.random() - 0.5) * 20;
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x64b5f6, size: 0.06, transparent: true, opacity: 0.6 }));
bgScene.add(particles);

// 2. Hero Card 3D Character (Spirit-Masked Forest Ranger)
const heroCanvas = document.getElementById('hero-canvas');
const heroRenderer = new THREE.WebGLRenderer({ canvas: heroCanvas, antialias: true, alpha: true });
const heroScene = new THREE.Scene();
const heroCamera = new THREE.PerspectiveCamera(42, 1, 0.1, 50);
heroCamera.position.set(0, 1.45, 4.3);
heroCamera.lookAt(0, 1.15, 0);

heroScene.add(new THREE.AmbientLight(0xdbeafe, 0.75));
const keyLight = new THREE.DirectionalLight(0xfff3d1, 1.8);
keyLight.position.set(2.5, 4, 3.5);
heroScene.add(keyLight);
const rimLight = new THREE.PointLight(0x38bdf8, 2.2, 10);
rimLight.position.set(-2, 2.5, -2);
heroScene.add(rimLight);

const heroGroup = new THREE.Group();
heroScene.add(heroGroup);

// Materials
const tunicMat = new THREE.MeshStandardMaterial({ color: 0x3b6e52, roughness: 0.7 });
const leatherMat = new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.6 });
const maskMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.45 });
const hairMat = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.8 });
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.7, roughness: 0.3 });

// Torso & Layered Tunic
const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, 1.15, 16), tunicMat);
torso.position.y = 0.85;
heroGroup.add(torso);

const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.68, 0.55, 16), tunicMat);
skirt.position.y = 0.15;
heroGroup.add(skirt);

// Crossed Chest Straps & Belt
const strap1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.12, 0.74), leatherMat);
strap1.position.y = 0.88;
strap1.rotation.z = 0.35;
heroGroup.add(strap1);

const strap2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.12, 0.74), leatherMat);
strap2.position.y = 0.88;
strap2.rotation.z = -0.35;
heroGroup.add(strap2);

const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.54, 0.14, 16), leatherMat);
belt.position.y = 0.42;
heroGroup.add(belt);

const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.08), goldMat);
buckle.position.set(0, 0.42, 0.53);
heroGroup.add(buckle);

// Shoulder Pauldrons & Arms
[-1, 1].forEach(side => {
  const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), leatherMat);
  pauldron.position.set(side * 0.46, 1.32, 0);
  pauldron.rotation.z = -side * 0.4;
  heroGroup.add(pauldron);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.72, 10), tunicMat);
  arm.position.set(side * 0.52, 0.92, 0.05);
  arm.rotation.z = side * 0.18;
  heroGroup.add(arm);
});

// Head, Flowing Hair & Spirit Mask
const headGroup = new THREE.Group();
headGroup.position.set(0, 1.78, 0.02);
heroGroup.add(headGroup);

const headBase = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 16), hairMat);
headGroup.add(headBase);

// Back Hair Locks
for (let i = -2; i <= 2; i++) {
  const lock = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.85, 8), hairMat);
  lock.position.set(i * 0.13, -0.25, -0.24);
  lock.rotation.x = 0.25;
  lock.rotation.z = i * 0.08;
  headGroup.add(lock);
}

// Carved Spirit Mask
const maskPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.56, 12, 1, false, -Math.PI * 0.42, Math.PI * 0.84), maskMat);
maskPlate.position.set(0, -0.02, 0.08);
headGroup.add(maskPlate);

const browCrest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.16), maskMat);
browCrest.position.set(0, 0.16, 0.34);
headGroup.add(browCrest);

// Mask Horns
[-1, 1].forEach(side => {
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.36, 8), maskMat);
  horn.position.set(side * 0.22, 0.38, 0.22);
  horn.rotation.z = -side * 0.28;
  horn.rotation.x = 0.2;
  headGroup.add(horn);

  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeMat);
  eye.position.set(side * 0.12, 0.04, 0.38);
  headGroup.add(eye);
});

// Glowing Pedestal Ring
const pedestal = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.9, 32), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.45 }));
pedestal.rotation.x = -Math.PI / 2;
pedestal.position.y = -0.12;
heroGroup.add(pedestal);

// 3. Custom SVG Art for Right-Side Tiles
const tileArtwork = {
  'tile-multiplayer': `
    <svg viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="mpGlow" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stop-color="#1e607a" stop-opacity="0.7"/>
          <stop offset="100%" stop-color="#06141d" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="300" height="200" fill="url(#mpGlow)"/>
      <circle cx="150" cy="95" r="56" fill="none" stroke="#d4af37" stroke-opacity="0.25" stroke-width="1.5" stroke-dasharray="6 4"/>
      <g fill="#123547" stroke="#d4af37" stroke-width="1.2">
        <circle cx="105" cy="82" r="14"/>
        <path d="M82 145 C82 115, 128 115, 128 145 Z"/>
        <circle cx="195" cy="82" r="14"/>
        <path d="M172 145 C172 115, 218 115, 218 145 Z"/>
        <circle cx="150" cy="72" r="17" fill="#19485e"/>
        <path d="M122 148 C122 110, 178 110, 178 148 Z" fill="#19485e"/>
      </g>
    </svg>`,
  'tile-event': `
    <svg viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="evGlow" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stop-color="#8e2424" stop-opacity="0.55"/>
          <stop offset="100%" stop-color="#06141d" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="300" height="200" fill="url(#evGlow)"/>
      <g stroke="#e57373" stroke-width="2" fill="#2b1216">
        <path d="M90 65 Q150 52 210 65 L202 74 Q150 64 98 74 Z"/>
        <rect x="115" y="74" width="10" height="72"/>
        <rect x="175" y="74" width="10" height="72"/>
        <rect x="105" y="92" width="90" height="7"/>
      </g>
      <circle cx="150" cy="118" r="10" fill="#ffb74d" opacity="0.85"/>
    </svg>`,
  'tile-battlepass': `
    <svg viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="bpGlow" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stop-color="#b38b28" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#06141d" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="300" height="200" fill="url(#bpGlow)"/>
      <g stroke="#f5d061" stroke-width="1.8" fill="none">
        <path d="M110 55 L190 135 M190 55 L110 135" stroke-width="3"/>
        <path d="M150 52 L182 68 L176 115 L150 138 L124 115 L118 68 Z" fill="#133344"/>
        <polygon points="150,74 162,95 150,116 138,95" fill="#d4af37"/>
      </g>
    </svg>`,
  'tile-dlc': `
    <svg viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="dlcGlow" cx="50%" cy="40%" r="58%">
          <stop offset="0%" stop-color="#26a69a" stop-opacity="0.5"/>
          <stop offset="100%" stop-color="#06141d" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="300" height="200" fill="url(#dlcGlow)"/>
      <g stroke="#80cbc4" stroke-width="1.6" fill="#0d2c38">
        <polygon points="150,48 205,78 95,78"/>
        <rect x="110" y="78" width="12" height="62"/>
        <rect x="144" y="78" width="12" height="62"/>
        <rect x="178" y="78" width="12" height="62"/>
        <rect x="92" y="140" width="116" height="9"/>
      </g>
    </svg>`
};

Object.entries(tileArtwork).forEach(([id, svg]) => {
  const el = document.querySelector(`#${id} .tile-art`);
  if (el) el.innerHTML = svg;
});

function resizeHeroCanvas() {
  const card = document.getElementById('tile-continue');
  if (!card) return;
  const rect = card.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    heroRenderer.setSize(rect.width, rect.height);
    heroCamera.aspect = rect.width / rect.height;
    heroCamera.updateProjectionMatrix();
  }
}

window.addEventListener('resize', () => {
  bgCamera.aspect = window.innerWidth / window.innerHeight;
  bgCamera.updateProjectionMatrix();
  bgRenderer.setSize(window.innerWidth, window.innerHeight);
  resizeHeroCanvas();
});

resizeHeroCanvas();
setTimeout(resizeHeroCanvas, 100);

function animate(t) {
  requestAnimationFrame(animate);
  const time = t * 0.001;
  outerRing.rotation.z = time * 0.08;
  innerRing.rotation.z = -time * 0.12;
  runeGroup.rotation.z = time * 0.05;
  particles.rotation.y = time * 0.03;

  heroGroup.rotation.y = Math.sin(time * 0.7) * 0.32;
  heroGroup.position.y = Math.sin(time * 1.8) * 0.04;
  headGroup.rotation.y = Math.sin(time * 1.1) * 0.12;

  bgRenderer.render(bgScene, bgCamera);
  heroRenderer.render(heroScene, heroCamera);
}
animate(0);

// 4. UI & Class Color Sync
const classThemes = {
  Knight: { tunic: 0x3b6e52, eye: 0x38bdf8 },
  Mage: { tunic: 0x283593, eye: 0xe040fb },
  Ranger: { tunic: 0x2e7d32, eye: 0x76ff03 }
};

function updateClassVisuals(cls) {
  const theme = classThemes[cls] || classThemes.Knight;
  tunicMat.color.setHex(theme.tunic);
  eyeMat.color.setHex(theme.eye);
  rimLight.color.setHex(theme.eye);
  pedestal.material.color.setHex(theme.eye);
}

const heroModal = document.getElementById('hero-modal');
const mpModal = document.getElementById('mp-modal');
const heroBadge = document.getElementById('hero-badge');

function refreshHeroBadge() {
  heroBadge.textContent = `${RPG.player.name} • ${RPG.player.class}`;
  updateClassVisuals(RPG.player.class);
}

document.getElementById('hero-badge').addEventListener('click', () => heroModal.classList.remove('hidden'));
document.getElementById('open-hero-btn').addEventListener('click', () => heroModal.classList.remove('hidden'));
document.getElementById('close-hero-btn').addEventListener('click', () => heroModal.classList.add('hidden'));

document.querySelectorAll('.class-card').forEach(card => {
  card.addEventListener('click', () => {
    document.querySelectorAll('.class-card').forEach(c => c.classList.remove('active'));
    card.classList.add('active');
    RPG.player.class = card.dataset.class;
    updateClassVisuals(RPG.player.class);
  });
});

document.getElementById('save-hero-btn').addEventListener('click', () => {
  const val = document.getElementById('player-name').value.trim();
  if (val) RPG.player.name = val;
  refreshHeroBadge();
  heroModal.classList.add('hidden');
});

document.getElementById('tile-multiplayer').addEventListener('click', () => mpModal.classList.remove('hidden'));
document.getElementById('close-mp-btn').addEventListener('click', () => mpModal.classList.add('hidden'));

// Tile Hover Hints
const hintEl = document.getElementById('hint-text');
const hints = {
  'tile-continue': 'Enter the 3D realm solo or with your connected party',
  'tile-multiplayer': 'Host a co-op room or join a friend using their room code',
  'tile-event': 'Limited-time Crimson Shrine raid event',
  'tile-battlepass': 'Unlock seasonal armor, spirit masks, and weapon trails',
  'tile-dlc': 'Explore the Sunken Temple expansion zone'
};

Object.entries(hints).forEach(([id, text]) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('mouseenter', () => { hintEl.textContent = text; });
    el.addEventListener('mouseleave', () => { hintEl.textContent = 'Continue your adventure'; });
  }
});

document.getElementById('tile-continue').addEventListener('click', () => {
  if (RPG.hooks.startWorld) {
    RPG.hooks.startWorld();
  } else {
    alert(`Launching 3D World as ${RPG.player.name} (${RPG.player.class})! Ready to install world.js next.`);
  }
});
