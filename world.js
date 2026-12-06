// world.js - Continent of Meluna 3D Open World + Rigged GLB Models
import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'https://unpkg.com/three@0.160.0/examples/jsm/utils/SkeletonUtils.js';

(function () {
  window.RPG = window.RPG || {};
  const RPG = window.RPG;

  // --- GLB MODEL REGISTRY ---
  const MODEL_URLS = {
    hero: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb',
    boss: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Xbot.glb'
  };

  const loadedAssets = { hero: null, boss: null };
  const loader = new GLTFLoader();

  function preloadModels() {
    loader.load(MODEL_URLS.hero, (gltf) => {
      loadedAssets.hero = gltf;
      // Upgrade existing player if already spawned
      if (state.playerGroup) applyRiggedModel(state.playerGroup, 'hero', getClassColor(RPG.player?.class || 'Knight'), 1.35);
    }, undefined, (err) => console.warn('Hero GLB load fallback:', err));

    loader.load(MODEL_URLS.boss, (gltf) => {
      loadedAssets.boss = gltf;
      state.bosses.forEach((b) => {
        if (b.group) applyRiggedModel(b.group, 'boss', b.color, 3.4);
      });
    }, undefined, (err) => console.warn('Boss GLB load fallback:', err));
  }

  function getClassColor(cls) {
    if (cls === 'Mage') return 0x3b82f6;
    if (cls === 'Ranger') return 0x10b981;
    return 0xf59e0b; // Knight
  }

  function applyRiggedModel(container, type, accentHex, scale) {
    const asset = loadedAssets[type];
    if (!asset) return false;

    // Remove fallback capsule/weapon children except aura ring
    const toRemove = [];
    container.children.forEach((child) => {
      if (!child.userData.keepOnUpgrade) toRemove.push(child);
    });
    toRemove.forEach((c) => container.remove(c));

    const clone = SkeletonUtils.clone(asset.scene);
    clone.scale.setScalar(scale);
    clone.rotation.y = Math.PI; // Face forward (-Z)

    clone.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
        if (node.material) {
          node.material = node.material.clone();
          if (type === 'boss') {
            node.material.color.lerp(new THREE.Color(accentHex), 0.55);
            node.material.emissive = new THREE.Color(accentHex);
            node.material.emissiveIntensity = 0.25;
          }
        }
      }
    });

    // Attach 3D Weapon to right hand or side
    const weapon = buildClassWeapon(type === 'boss' ? 'Boss' : (RPG.player?.class || 'Knight'), accentHex);
    weapon.position.set(type === 'boss' ? 0.45 : 0.35, type === 'boss' ? 1.1 : 0.9, 0.25);
    clone.add(weapon);

    container.add(clone);

    // Setup skeletal animation mixer
    if (asset.animations && asset.animations.length > 0) {
      const mixer = new THREE.AnimationMixer(clone);
      const actions = {};
      asset.animations.forEach((clip) => {
        actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
      });
      const idleClip = actions['idle'] || Object.values(actions)[0];
      const runClip = actions['run'] || actions['walk'] || Object.values(actions)[1] || idleClip;
      if (idleClip) idleClip.play();

      container.userData.mixer = mixer;
      container.userData.actions = { idle: idleClip, run: runClip };
      container.userData.currentAction = 'idle';
    }
    container.userData.upgraded = true;
    return true;
  }

  function buildClassWeapon(cls, colorHex) {
    const g = new THREE.Group();
    if (cls === 'Mage') {
      const staff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.04, 1.6, 8),
        new THREE.MeshStandardMaterial({ color: 0x4a2c18 })
      );
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.5 })
      );
      orb.position.y = 0.85;
      g.add(staff, orb);
    } else if (cls === 'Ranger') {
      const bow = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.03, 8, 20, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0x78350f })
      );
      bow.rotation.z = -Math.PI / 2;
      g.add(bow);
    } else {
      // Greatsword
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 1.35, 0.02),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
      );
      blade.position.y = 0.65;
      const guard = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.06, 0.06),
        new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.7 })
      );
      const hilt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8),
        new THREE.MeshStandardMaterial({ color: 0x27272a })
      );
      hilt.position.y = -0.15;
      g.add(blade, guard, hilt);
    }
    return g;
  }

  // --- WORLD STATE ---
  const state = {
    active: false,
    scene: null,
    camera: null,
    renderer: null,
    playerGroup: null,
    playerPos: new THREE.Vector3(0, 0, 40),
    playerYaw: 0,
    camYaw: 0,
    camPitch: 0.38,
    velY: 0,
    grounded: true,
    hp: 100,
    maxHp: 100,
    stamina: 100,
    maxStamina: 100,
    flasks: 3,
    runes: 0,
    rolling: 0,
    attackCooldown: 0,
    keys: {},
    bosses: [],
    graces: [],
    trackedBossIndex: 0,
    currentRegion: 'Ilyria',
    remotePlayers: {},
    projectiles: []
  };

  const REGIONS = [
    { name: 'Ilyria', x: 0, z: 0, radius: 320, color: 0x3b6e35, fog: 0x87a889, sky: 0x6b9ac4 },
    { name: 'Astraluna', x: -380, z: -380, radius: 340, color: 0xdbeafe, fog: 0xcbd5e1, sky: 0x94a3b8 },
    { name: 'Tristalya', x: 380, z: -380, radius: 340, color: 0x7c2d12, fog: 0x451a03, sky: 0x7f1d1d },
    { name: 'Solaria', x: -380, z: 380, radius: 340, color: 0xd97706, fog: 0xfde68a, sky: 0xf59e0b },
    { name: 'Florian', x: 380, z: 380, radius: 340, color: 0x14532d, fog: 0x166534, sky: 0x15803d }
  ];

  const BOSS_DATA = [
    { name: 'Godrick, Grafted Sovereign', region: 'Ilyria', x: 0, z: -85, hp: 350, maxHp: 350, color: 0xf59e0b, runes: 1200 },
    { name: 'Borealis, Frostwyrm Sentinel', region: 'Astraluna', x: -380, z: -380, hp: 500, maxHp: 500, color: 0x38bdf8, runes: 2500 },
    { name: 'Ignis, Lord of Cinder Peak', region: 'Tristalya', x: 380, z: -380, hp: 600, maxHp: 600, color: 0xef4444, runes: 3200 },
    { name: 'Radahn, Starscourge', region: 'Solaria', x: -380, z: 380, hp: 550, maxHp: 550, color: 0xf97316, runes: 2800 },
    { name: 'Sylvanus, Ancient Root Warden', region: 'Florian', x: 380, z: 380, hp: 450, maxHp: 450, color: 0x22c55e, runes: 2000 }
  ];

  const GRACE_LOCATIONS = [
    { name: 'Ilyria Gatefront', region: 'Ilyria', x: 0, z: 20 },
    { name: 'Astraluna Frostpass', region: 'Astraluna', x: -340, z: -310 },
    { name: 'Tristalya Ash Altar', region: 'Tristalya', x: 340, z: -310 },
    { name: 'Solaria Sun Oasis', region: 'Solaria', x: -340, z: 310 },
    { name: 'Florian Deepglade', region: 'Florian', x: 340, z: 310 }
  ];

  function createFallbackHero(colorHex) {
    const g = new THREE.Group();
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 24),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.03;
    aura.userData.keepOnUpgrade = true;
    g.add(aura);

    // Fallback armored knight silhouette while GLB streams
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.35, 1.1, 12),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })
    );
    torso.position.y = 0.85;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8 })
    );
    head.position.y = 1.58;
    const weapon = buildClassWeapon(RPG.player?.class || 'Knight', colorHex);
    weapon.position.set(0.4, 0.9, 0.2);
    g.add(torso, head, weapon);
    return g;
  }

  function initWorld() {
    if (state.active) return;
    state.active = true;

    // Hide main menu UI
    const uiLayer = document.getElementById('ui-layer');
    const bgCanvas = document.getElementById('bg-canvas');
    if (uiLayer) uiLayer.style.display = 'none';
    if (bgCanvas) bgCanvas.style.display = 'none';
    document.querySelectorAll('.modal-backdrop, .modal').forEach((el) => (el.style.display = 'none'));

    const mount = document.getElementById('game-mount') || document.body;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.domElement.id = 'world-canvas';
    renderer.domElement.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:50;';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x6b9ac4);
    scene.fog = new THREE.FogExp2(0x87a889, 0.0022);

    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1800);

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.6);
    sun.position.set(120, 260, 140);
    sun.castShadow = true;
    scene.add(sun);

    state.scene = scene;
    state.camera = camera;
    state.renderer = renderer;
    RPG.scene = scene;

    buildContinent(scene);
    spawnPlayer(scene);
    spawnGraces(scene);
    spawnBosses(scene);
    buildHUD();
    bindInputs();
    preloadModels();

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    let lastTime = performance.now();
    function loop(now) {
      if (!state.active) return;
      requestAnimationFrame(loop);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      update(dt);
      renderer.render(scene, camera);
    }
    requestAnimationFrame(loop);
  }

  function buildContinent(scene) {
    // Ocean base
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(3200, 3200),
      new THREE.MeshStandardMaterial({ color: 0x0c4a6e, roughness: 0.4 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.3;
    scene.add(ocean);

    // 5 Continent Biomes
    REGIONS.forEach((reg) => {
      const land = new THREE.Mesh(
        new THREE.CylinderGeometry(reg.radius, reg.radius * 1.05, 1.2, 48),
        new THREE.MeshStandardMaterial({ color: reg.color, roughness: 0.85 })
      );
      land.position.set(reg.x, -0.5, reg.z);
      land.receiveShadow = true;
      scene.add(land);
    });

    // Golden Cobblestone Roads from Ilyria to all 4 outer regions
    const roadMat = new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.9 });
    const diagonals = [
      { angle: Math.PI / 4, len: 540 },
      { angle: -Math.PI / 4, len: 540 },
      { angle: (3 * Math.PI) / 4, len: 540 },
      { angle: (-3 * Math.PI) / 4, len: 540 }
    ];
    diagonals.forEach((d) => {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(14, d.len), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.rotation.z = d.angle;
      road.position.set(Math.sin(d.angle) * (d.len / 2), 0.12, Math.cos(d.angle) * (d.len / 2));
      scene.add(road);
    });

    // Ilyria Royal Citadel & Glowing Erdtree
    const citadel = new THREE.Mesh(
      new THREE.BoxGeometry(55, 42, 55),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
    );
    citadel.position.set(0, 21, -165);
    scene.add(citadel);

    const erdtreeTrunk = new THREE.Mesh(
      new THREE.CylinderGeometry(10, 18, 190, 16),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.2 })
    );
    erdtreeTrunk.position.set(0, 95, -240);
    const erdtreeCanopy = new THREE.Mesh(
      new THREE.SphereGeometry(75, 20, 16),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.9, transparent: true, opacity: 0.85 })
    );
    erdtreeCanopy.position.set(0, 185, -240);
    scene.add(erdtreeTrunk, erdtreeCanopy);

    // Mount Ignis Volcano (Tristalya)
    const volcano = new THREE.Mesh(
      new THREE.ConeGeometry(85, 110, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x292524, side: THREE.DoubleSide })
    );
    volcano.position.set(470, 55, -470);
    const lava = new THREE.Mesh(
      new THREE.CircleGeometry(28, 20),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    lava.rotation.x = -Math.PI / 2;
    lava.position.set(470, 92, -470);
    scene.add(volcano, lava);

    // Instanced Pine Trees across Ilyria & Florian
    const treeCount = 240;
    const treeGeo = new THREE.ConeGeometry(3.2, 11, 7);
    const treeMat = new THREE.MeshStandardMaterial({ color: 0x166534 });
    const trees = new THREE.InstancedMesh(treeGeo, treeMat, treeCount);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < treeCount; i++) {
      const isFlorian = i > 110;
      const cx = isFlorian ? 380 : 0;
      const cz = isFlorian ? 380 : 0;
      const a = Math.random() * Math.PI * 2;
      const r = 45 + Math.random() * 230;
      const tx = cx + Math.cos(a) * r;
      const tz = cz + Math.sin(a) * r;
      // Keep clear of main center roads & arenas
      if (Math.abs(tx) < 24 || Math.hypot(tx - cx, tz - cz) < 42) continue;
      dummy.position.set(tx, 5.5, tz);
      dummy.scale.setScalar(0.8 + Math.random() * 0.7);
      dummy.updateMatrix();
      trees.setMatrixAt(idx++, dummy.matrix);
    }
    trees.count = idx;
    scene.add(trees);
  }

  function spawnPlayer(scene) {
    const cls = RPG.player?.class || 'Knight';
    const color = getClassColor(cls);
    const group = createFallbackHero(color);
    group.position.copy(state.playerPos);
    group.userData.isPlayer = true;
    scene.add(group);
    state.playerGroup = group;

    if (loadedAssets.hero) {
      applyRiggedModel(group, 'hero', color, 1.35);
    }
  }

  function spawnGraces(scene) {
    GRACE_LOCATIONS.forEach((g) => {
      const group = new THREE.Group();
      group.position.set(g.x, 0, g.z);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 2.6, 0.3, 16),
        new THREE.MeshStandardMaterial({ color: 0x334155 })
      );
      const flame = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      flame.position.y = 1.1;

      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.9, 140, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
      );
      beacon.position.y = 70;

      group.add(base, flame, beacon);
      scene.add(group);
      state.graces.push({ ...g, group, flame });
    });
  }

  function spawnBosses(scene) {
    BOSS_DATA.forEach((b, idx) => {
      const group = new THREE.Group();
      group.position.set(b.x, 0, b.z);
      group.userData.isBoss = true;

      // Glowing Arena Ring
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(24, 25.5, 48),
        new THREE.MeshBasicMaterial({ color: b.color, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.15;
      ring.userData.keepOnUpgrade = true;

      // Sky Beacon
      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 1.8, 180, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: b.color, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
      );
      beacon.position.y = 90;
      beacon.userData.keepOnUpgrade = true;

      // Fallback Armored Boss Titan
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.4, 3.8, 12),
        new THREE.MeshStandardMaterial({ color: b.color, metalness: 0.7, roughness: 0.25 })
      );
      body.position.y = 2.0;
      const head = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.85, 0),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.8 })
      );
      head.position.y = 4.4;

      group.add(ring, beacon, body, head);
      scene.add(group);

      const bossObj = { ...b, index: idx, group, alive: true, attackTimer: 0 };
      state.bosses.push(bossObj);

      if (loadedAssets.boss) {
        applyRiggedModel(group, 'boss', b.color, 3.4);
      }
    });
  }

  function buildHUD() {
    if (document.getElementById('rpg-hud')) return;
    const hud = document.createElement('div');
    hud.id = 'rpg-hud';
    hud.style.cssText = 'position:fixed;inset:0;z-index:60;pointer-events:none;font-family:"Cinzel",Georgia,serif;color:#f8fafc;';
    hud.innerHTML = \`
      <!-- Top-Left Player Bars -->
      <div style="position:absolute;top:18px;left:22px;background:rgba(15,23,42,0.78);border:1px solid #b48a3e;padding:12px 16px;border-radius:8px;min-width:240px;">
        <div id="hud-name" style="font-size:14px;font-weight:700;color:#fde68a;margin-bottom:6px;">Adventurer (Knight)</div>
        <div style="font-size:11px;margin-bottom:2px;">HP <span id="hud-hp-text">100/100</span></div>
        <div style="width:100%;height:9px;background:#1e293b;border-radius:4px;overflow:hidden;margin-bottom:7px;">
          <div id="hud-hp-bar" style="width:100%;height:100%;background:linear-gradient(90deg,#991b1b,#ef4444);"></div>
        </div>
        <div style="font-size:11px;margin-bottom:2px;">STAMINA</div>
        <div style="width:100%;height:7px;background:#1e293b;border-radius:4px;overflow:hidden;margin-bottom:8px;">
          <div id="hud-stam-bar" style="width:100%;height:100%;background:linear-gradient(90deg,#15803d,#22c55e);"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:#fcd34d;">
          <span>🧪 Flasks [R]: <b id="hud-flasks">3</b></span>
          <span>✨ Runes: <b id="hud-runes">0</b></span>
        </div>
      </div>

      <!-- Top-Center Boss Compass -->
      <div id="hud-compass" style="position:absolute;top:18px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,0.82);border:1px solid #b48a3e;padding:8px 20px;border-radius:999px;font-size:13px;letter-spacing:1px;">
        💀 <span id="compass-text">Godrick: 125m</span>
      </div>

      <!-- Top-Right Buttons -->
      <div style="position:absolute;top:18px;right:22px;display:flex;gap:8px;pointer-events:auto;">
        <button id="btn-open-map" style="background:rgba(15,23,42,0.85);color:#fde68a;border:1px solid #b48a3e;padding:8px 14px;border-radius:6px;cursor:pointer;font-family:inherit;">🗺️ Map [M]</button>
        <button id="btn-exit-world" style="background:rgba(15,23,42,0.85);color:#f8fafc;border:1px solid #64748b;padding:8px 14px;border-radius:6px;cursor:pointer;font-family:inherit;">Menu [Esc]</button>
      </div>

      <!-- Grace Prompt -->
      <div id="grace-prompt" style="display:none;position:absolute;bottom:140px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,0.9);border:1px solid #fde047;color:#fef08a;padding:10px 22px;border-radius:8px;font-size:14px;">
        Press <b>[E]</b> to Rest at Site of Grace
      </div>

      <!-- Bottom Boss Health Bar -->
      <div id="boss-hud" style="display:none;position:absolute;bottom:56px;left:50%;transform:translateX(-50%);width:min(680px,88vw);">
        <div id="boss-hud-name" style="font-size:16px;color:#fef3c7;text-shadow:0 2px 6px #000;margin-bottom:5px;letter-spacing:1px;">Godrick, Grafted Sovereign</div>
        <div style="width:100%;height:14px;background:rgba(15,23,42,0.88);border:1px solid #b48a3e;padding:2px;">
          <div id="boss-hud-bar" style="width:100%;height:100%;background:linear-gradient(90deg,#7f1d1d,#dc2626);transition:width 0.12s;"></div>
        </div>
      </div>

      <!-- Center Event Banner (Region / Boss Felled / You Died) -->
      <div id="center-banner" style="display:none;position:absolute;top:36%;left:0;width:100%;text-align:center;background:linear-gradient(90deg,transparent,rgba(0,0,0,0.78),transparent);padding:18px 0;font-size:34px;letter-spacing:5px;color:#fde047;text-shadow:0 0 18px rgba(245,158,11,0.8);"></div>

      <!-- Bottom Controls Strip -->
      <div style="position:absolute;bottom:14px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,0.75);border:1px solid #475569;padding:6px 16px;border-radius:999px;font-size:11px;color:#cbd5e1;white-space:nowrap;">
        WASD Move • Drag Mouse / Q-E Camera • Click / F Attack • Shift Dodge Roll • R Heal • M Map
      </div>

      <!-- Meluna Continent Map Overlay -->
      <div id="meluna-map-modal" style="display:none;position:fixed;inset:0;background:rgba(2,6,23,0.88);z-index:80;pointer-events:auto;align-items:center;justify-content:center;">
        <div style="background:#0f172a;border:2px solid #b48a3e;border-radius:12px;padding:20px;width:min(540px,92vw);text-align:center;">
          <h2 style="color:#fde68a;margin:0 0 6px;letter-spacing:2px;">CONTINENT OF MELUNA</h2>
          <p style="font-size:12px;color:#94a3b8;margin:0 0 14px;">Click any ✨ Site of Grace to Fast Travel • Click 💀 Boss to Track</p>
          <div id="map-canvas-box" style="position:relative;width:100%;aspect-ratio:1/1;max-height:420px;margin:0 auto;background:radial-gradient(circle,#1e293b,#0c4a6e);border:1px solid #b48a3e;border-radius:8px;overflow:hidden;"></div>
          <button id="btn-close-map" style="margin-top:14px;background:#b48a3e;color:#0f172a;border:none;padding:8px 22px;border-radius:6px;font-weight:700;cursor:pointer;">Close Map [M]</button>
        </div>
      </div>
    \`;
    document.body.appendChild(hud);

    document.getElementById('btn-open-map').onclick = toggleMap;
    document.getElementById('btn-close-map').onclick = toggleMap;
    document.getElementById('btn-exit-world').onclick = exitWorld;
  }

  function showBanner(text, color = '#fde047', duration = 2400) {
    const el = document.getElementById('center-banner');
    if (!el) return;
    el.textContent = text;
    el.style.color = color;
    el.style.display = 'block';
    clearTimeout(el._timer);
    el._timer = setTimeout(() => (el.style.display = 'none'), duration);
  }

  function toggleMap() {
    const modal = document.getElementById('meluna-map-modal');
    if (!modal) return;
    const isOpen = modal.style.display === 'flex';
    modal.style.display = isOpen ? 'none' : 'flex';
    if (!isOpen) renderContinentMap();
  }

  function renderContinentMap() {
    const box = document.getElementById('map-canvas-box');
    if (!box) return;
    box.innerHTML = '';

    // Draw 5 Region Circles
    REGIONS.forEach((r) => {
      const dot = document.createElement('div');
      const px = ((r.x + 700) / 1400) * 100;
      const pz = ((r.z + 700) / 1400) * 100;
      dot.style.cssText = \`position:absolute;left:\${px}%;top:\${pz}%;transform:translate(-50%,-50%);width:36%;height:36%;border-radius:50%;background:#\${r.color.toString(16).padStart(6,'0')}55;border:1px solid #ffffff33;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#f8fafc;pointer-events:none;\`;
      dot.textContent = r.name.toUpperCase();
      box.appendChild(dot);
    });

    // Sites of Grace (Fast Travel)
    state.graces.forEach((g) => {
      const btn = document.createElement('button');
      const px = ((g.x + 700) / 1400) * 100;
      const pz = ((g.z + 700) / 1400) * 100;
      btn.style.cssText = \`position:absolute;left:\${px}%;top:\${pz}%;transform:translate(-50%,-50%);background:#0f172a;border:1px solid #fde047;color:#fde047;border-radius:999px;padding:3px 7px;font-size:10px;cursor:pointer;z-index:3;\`;
      btn.textContent = '✨ ' + g.name;
      btn.onclick = () => {
        state.playerPos.set(g.x, 0, g.z + 4);
        toggleMap();
        showBanner('TRAVELED TO ' + g.name.toUpperCase());
      };
      box.appendChild(btn);
    });

    // Boss Pins (Track)
    state.bosses.forEach((b, idx) => {
      const btn = document.createElement('button');
      const px = ((b.x + 700) / 1400) * 100;
      const pz = ((b.z + 700) / 1400) * 100;
      btn.style.cssText = \`position:absolute;left:\${px}%;top:\${pz}%;transform:translate(-50%,-50%);background:#450a0a;border:1px solid #ef4444;color:#fecaca;border-radius:999px;padding:3px 7px;font-size:10px;cursor:pointer;z-index:2;\`;
      btn.textContent = (b.alive ? '💀 ' : '👑 ') + b.region + ' Boss';
      btn.onclick = () => {
        state.trackedBossIndex = idx;
        toggleMap();
        showBanner('TRACKING ' + b.name.toUpperCase());
      };
      box.appendChild(btn);
    });

    // Player Marker
    const pPin = document.createElement('div');
    const ppx = ((state.playerPos.x + 700) / 1400) * 100;
    const ppz = ((state.playerPos.z + 700) / 1400) * 100;
    pPin.style.cssText = \`position:absolute;left:\${ppx}%;top:\${ppz}%;transform:translate(-50%,-50%);width:12px;height:12px;border-radius:50%;background:#38bdf8;border:2px solid #fff;z-index:5;\`;
    pPin.title = 'You';
    box.appendChild(pPin);
  }

  function exitWorld() {
    state.active = false;
    document.getElementById('world-canvas')?.remove();
    document.getElementById('rpg-hud')?.remove();
    const uiLayer = document.getElementById('ui-layer');
    const bgCanvas = document.getElementById('bg-canvas');
    if (uiLayer) uiLayer.style.display = '';
    if (bgCanvas) bgCanvas.style.display = '';
  }

  function bindInputs() {
    window.addEventListener('keydown', (e) => {
      if (!state.active) return;
      const k = e.key.toLowerCase();
      state.keys[k] = true;
      if (k === 'm') toggleMap();
      if (k === 'escape') exitWorld();
      if (k === ' ' && state.grounded) {
        state.velY = 9.5;
        state.grounded = false;
      }
      if (k === 'shift' && state.stamina >= 20 && state.rolling <= 0) {
        state.stamina -= 20;
        state.rolling = 0.32;
      }
      if (k === 'f') performAttack();
      if (k === 'r') useFlask();
      if (k === 'e') tryRestAtGrace();
    });

    window.addEventListener('keyup', (e) => {
      state.keys[e.key.toLowerCase()] = false;
    });

    let dragging = false;
    let prevX = 0;
    let prevY = 0;
    window.addEventListener('mousedown', (e) => {
      if (!state.active || e.target.tagName === 'BUTTON') return;
      dragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      if (e.button === 0) performAttack();
    });
    window.addEventListener('mouseup', () => (dragging = false));
    window.addEventListener('mousemove', (e) => {
      if (!dragging || !state.active) return;
      state.camYaw -= (e.clientX - prevX) * 0.006;
      state.camPitch = Math.max(0.12, Math.min(1.15, state.camPitch + (e.clientY - prevY) * 0.005));
      prevX = e.clientX;
      prevY = e.clientY;
    });
  }

  function useFlask() {
    if (state.flasks <= 0 || state.hp >= state.maxHp) return;
    state.flasks--;
    state.hp = Math.min(state.maxHp, state.hp + 50);
  }

  function tryRestAtGrace() {
    const near = state.graces.find((g) => state.playerPos.distanceTo(g.group.position) < 6);
    if (!near) return;
    state.hp = state.maxHp;
    state.stamina = state.maxStamina;
    state.flasks = 3;
    state.bosses.forEach((b) => {
      b.hp = b.maxHp;
      b.alive = true;
      b.group.visible = true;
      b.group.position.set(b.x, 0, b.z);
    });
    showBanner('RESTED AT SITE OF GRACE', '#fde047', 1800);
  }

  function performAttack() {
    if (state.attackCooldown > 0 || state.stamina < 12) return;
    state.attackCooldown = 0.42;
    state.stamina -= 12;

    const cls = RPG.player?.class || 'Knight';
    const forward = new THREE.Vector3(-Math.sin(state.playerYaw), 0, -Math.cos(state.playerYaw));

    if (cls === 'Mage' || cls === 'Ranger') {
      const bolt = new THREE.Mesh(
        new THREE.SphereGeometry(cls === 'Mage' ? 0.35 : 0.2, 8, 8),
        new THREE.MeshBasicMaterial({ color: cls === 'Mage' ? 0x38bdf8 : 0x22c55e })
      );
      bolt.position.copy(state.playerPos).add(new THREE.Vector3(0, 1.3, 0)).addScaledVector(forward, 1.2);
      state.scene.add(bolt);
      state.projectiles.push({ mesh: bolt, vel: forward.clone().multiplyScalar(48), dmg: 38, life: 1.4 });
    } else {
      // Melee cleave arc
      state.bosses.forEach((b) => {
        if (!b.alive) return;
        if (state.playerPos.distanceTo(b.group.position) < 6.5) {
          damageBoss(b, 45);
        }
      });
    }
  }

  function damageBoss(boss, amount) {
    boss.hp = Math.max(0, boss.hp - amount);
    if (boss.hp === 0 && boss.alive) {
      boss.alive = false;
      boss.group.visible = false;
      state.runes += boss.runes;
      showBanner('GREAT ENEMY FELLED', '#fde047', 3000);
    }
  }

  function update(dt) {
    // Camera orbit keys
    if (state.keys['q']) state.camYaw += 2.0 * dt;
    if (state.keys['e']) state.camYaw -= 2.0 * dt;

    // Movement input
    let moveX = 0;
    let moveZ = 0;
    if (state.keys['w'] || state.keys['arrowup']) moveZ -= 1;
    if (state.keys['s'] || state.keys['arrowdown']) moveZ += 1;
    if (state.keys['a'] || state.keys['arrowleft']) moveX -= 1;
    if (state.keys['d'] || state.keys['arrowright']) moveX += 1;

    const isMoving = moveX !== 0 || moveZ !== 0;
    const speed = state.rolling > 0 ? 28 : 15;
    if (state.rolling > 0) state.rolling -= dt;
    if (state.attackCooldown > 0) state.attackCooldown -= dt;

    if (isMoving) {
      const inputAngle = Math.atan2(moveX, moveZ) + state.camYaw;
      state.playerYaw = inputAngle;
      state.playerPos.x += Math.sin(inputAngle) * speed * dt;
      state.playerPos.z += Math.cos(inputAngle) * speed * dt;
    }

    // Gravity
    if (!state.grounded) {
      state.velY -= 24 * dt;
      state.playerPos.y += state.velY * dt;
      if (state.playerPos.y <= 0) {
        state.playerPos.y = 0;
        state.velY = 0;
        state.grounded = true;
      }
    }

    // Stamina regen
    state.stamina = Math.min(state.maxStamina, state.stamina + 18 * dt);

    // Update Player Transform & Skeletal Animation
    if (state.playerGroup) {
      state.playerGroup.position.copy(state.playerPos);
      state.playerGroup.rotation.y = state.playerYaw;
      if (state.rolling > 0) state.playerGroup.rotation.x += 18 * dt;
      else state.playerGroup.rotation.x = 0;

      if (state.playerGroup.userData.mixer) {
        state.playerGroup.userData.mixer.update(dt);
        const want = isMoving ? 'run' : 'idle';
        if (state.playerGroup.userData.currentAction !== want) {
          const acts = state.playerGroup.userData.actions;
          acts[state.playerGroup.userData.currentAction]?.fadeOut(0.15);
          acts[want]?.reset().fadeIn(0.15).play();
          state.playerGroup.userData.currentAction = want;
        }
      }
    }

    // Projectiles
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      let hit = false;
      state.bosses.forEach((b) => {
        if (b.alive && p.mesh.position.distanceTo(b.group.position) < 4.5) {
          damageBoss(b, p.dmg);
          hit = true;
        }
      });
      if (hit || p.life <= 0) {
        state.scene.remove(p.mesh);
        state.projectiles.splice(i, 1);
      }
    }

    // Boss AI & Animations
    let activeBoss = null;
    state.bosses.forEach((b) => {
      if (!b.alive) return;
      if (b.group.userData.mixer) b.group.userData.mixer.update(dt);
      const dist = state.playerPos.distanceTo(b.group.position);
      if (dist < 42) {
        activeBoss = b;
        const dir = new THREE.Vector3().subVectors(state.playerPos, b.group.position).setY(0).normalize();
        b.group.rotation.y = Math.atan2(dir.x, dir.z);
        if (dist > 4.2) {
          b.group.position.addScaledVector(dir, 7.5 * dt);
        } else {
          b.attackTimer += dt;
          if (b.attackTimer > 1.3) {
            b.attackTimer = 0;
            if (state.rolling <= 0) {
              state.hp = Math.max(0, state.hp - 18);
              if (state.hp === 0) {
                showBanner('YOU DIED', '#ef4444', 2800);
                state.hp = state.maxHp;
                state.flasks = 3;
                state.playerPos.set(0, 0, 24);
              }
            }
          }
        }
      }
    });

    // Third-person camera follow
    const camDist = 11;
    const camHeight = 5.5;
    state.camera.position.set(
      state.playerPos.x + Math.sin(state.camYaw) * camDist,
      state.playerPos.y + camHeight + state.camPitch * 4,
      state.playerPos.z + Math.cos(state.camYaw) * camDist
    );
    state.camera.lookAt(state.playerPos.x, state.playerPos.y + 1.8, state.playerPos.z);

    // Region Detection
    for (const r of REGIONS) {
      if (Math.hypot(state.playerPos.x - r.x, state.playerPos.z - r.z) < r.radius * 0.75) {
        if (state.currentRegion !== r.name) {
          state.currentRegion = r.name;
          state.scene.background.setHex(r.sky);
          state.scene.fog.color.setHex(r.fog);
          showBanner(r.name.toUpperCase(), '#fde68a', 2000);
        }
        break;
      }
    }

    // Update HUD
    const pName = RPG.player?.name || 'Adventurer';
    const pCls = RPG.player?.class || 'Knight';
    const hudName = document.getElementById('hud-name');
    if (hudName) hudName.textContent = \`\${pName} (\${pCls})\`;
    document.getElementById('hud-hp-text').textContent = \`\${Math.ceil(state.hp)}/\${state.maxHp}\`;
    document.getElementById('hud-hp-bar').style.width = \`\${(state.hp / state.maxHp) * 100}%\`;
    document.getElementById('hud-stam-bar').style.width = \`\${(state.stamina / state.maxStamina) * 100}%\`;
    document.getElementById('hud-flasks').textContent = state.flasks;
    document.getElementById('hud-runes').textContent = state.runes;

    // Compass
    const tracked = state.bosses[state.trackedBossIndex] || state.bosses[0];
    if (tracked) {
      const d = Math.round(state.playerPos.distanceTo(tracked.group.position));
      document.getElementById('compass-text').textContent = tracked.alive
        ? \`\${tracked.name.split(',')[0]}: \${d}m\`
        : \`\${tracked.region} Boss Defeated (Open [M] Map)\`;
    }

    // Grace prompt
    const nearGrace = state.graces.some((g) => state.playerPos.distanceTo(g.group.position) < 6);
    document.getElementById('grace-prompt').style.display = nearGrace ? 'block' : 'none';

    // Boss HUD
    const bossHud = document.getElementById('boss-hud');
    if (activeBoss) {
      bossHud.style.display = 'block';
      document.getElementById('boss-hud-name').textContent = activeBoss.name;
      document.getElementById('boss-hud-bar').style.width = \`\${(activeBoss.hp / activeBoss.maxHp) * 100}%\`;
    } else {
      bossHud.style.display = 'none';
    }
  }

  // Hook into Continue Game & Multiplayer Launch buttons
  function attachLaunchers() {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('#tile-continue, #btn-launch-world, [data-action="continue"]');
      if (btn) {
        e.preventDefault();
        initWorld();
      }
    });
    RPG.launchWorld = initWorld;
  }

  attachLaunchers();
})();
