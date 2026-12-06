import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

(function initMelunaWorld() {
  if (window.__MELUNA_WORLD_LOADED__) return;
  window.__MELUNA_WORLD_LOADED__ = true;

  const REGIONS = [
    {
      id: 'ilyria', name: 'ILYRIA — ROYAL HEARTLAND', short: 'Ilyria',
      x: 0, z: 0, color: 0x4b7c3f, mapColor: '#4b7c3f', fog: 0x87a889, sky: 0x6ea4bf,
      grace: { x: 0, z: 45, label: 'Ilyria Citadel Gate' },
      boss: { name: 'Godrick of the High Citadel', x: 0, z: -65, hp: 500, maxHp: 500, dmg: 18, color: 0xf59e0b, scale: 2.2, alive: true }
    },
    {
      id: 'astraluna', name: 'ASTRALUNA — FROST PEAKS', short: 'Astraluna',
      x: -420, z: -420, color: 0xdbeafe, mapColor: '#cbd5e1', fog: 0xbdd5ea, sky: 0x93c5fd,
      grace: { x: -380, z: -360, label: 'Astraluna Glacier Camp' },
      boss: { name: 'Borealis, Frostwyrm Sentinel', x: -460, z: -470, hp: 750, maxHp: 750, dmg: 24, color: 0x38bdf8, scale: 2.6, alive: true }
    },
    {
      id: 'tristalya', name: 'TRISTALYA — CINDER BADLANDS', short: 'Tristalya',
      x: 420, z: -420, color: 0x9a3412, mapColor: '#b45309', fog: 0x5c2614, sky: 0x7c2d12,
      grace: { x: 360, z: -360, label: 'Ashen Ridge Grace' },
      boss: { name: 'Ignis, Lord of the Cinder Peak', x: 460, z: -470, hp: 900, maxHp: 900, dmg: 28, color: 0xef4444, scale: 2.8, alive: true }
    },
    {
      id: 'solaria', name: 'SOLARIA — SCORCHED DUNES', short: 'Solaria',
      x: -420, z: 420, color: 0xd97706, mapColor: '#eab308', fog: 0xd9a05b, sky: 0xf59e0b,
      grace: { x: -360, z: 360, label: 'Sunbaked Oasis Grace' },
      boss: { name: 'Radahn of the Scorched Craters', x: -470, z: 470, hp: 850, maxHp: 850, dmg: 26, color: 0xf97316, scale: 2.7, alive: true }
    },
    {
      id: 'florian', name: 'FLORIAN — ANCIENT WOODS', short: 'Florian',
      x: 420, z: 420, color: 0x15803d, mapColor: '#166534', fog: 0x2f5e41, sky: 0x3b8260,
      grace: { x: 360, z: 360, label: 'Florian Deepwood Grace' },
      boss: { name: 'Sylvanus, Ancient Root Warden', x: 460, z: 460, hp: 700, maxHp: 700, dmg: 22, color: 0x22c55e, scale: 2.5, alive: true }
    }
  ];

  const CLASS_CFG = {
    Knight: { color: 0xf59e0b, maxHp: 140, maxStam: 120, dmg: 45, range: 6.5, speed: 24, type: 'melee' },
    Mage:   { color: 0x3b82f6, maxHp: 95,  maxStam: 100, dmg: 60, range: 45,  speed: 23, type: 'magic' },
    Ranger: { color: 0x10b981, maxHp: 115, maxStam: 145, dmg: 40, range: 55,  speed: 28, type: 'arrow' }
  };

  let active = false;
  let renderer, scene, camera, playerMesh, swordPivot;
  let bossMeshes = [], projectiles = [], remotePlayers = {};
  let keys = {}, camYaw = 0, camPitch = 0.38, isDragging = false, lastMouse = { x: 0, y: 0 };
  let velY = 0, onGround = true, dodgeTimer = 0, attackCooldown = 0, syncTimer = 0;
  let currentRegionId = '';
  let mapOpen = false;
  let trackedTarget = { x: 0, z: -65, label: 'Godrick of the High Citadel' };

  const state = {
    hp: 140, maxHp: 140,
    stam: 120, maxStam: 120,
    flasks: 3, maxFlasks: 3,
    runes: 0,
    cls: 'Knight',
    name: 'Tarnished'
  };

  function getPlayerInfo() {
    const nameInput = document.getElementById('player-name');
    const activeCard = document.querySelector('.class-card.active');
    const rpgP = (window.RPG && window.RPG.player) || {};
    return {
      name: (nameInput && nameInput.value.trim()) || rpgP.name || 'Tarnished',
      cls: (activeCard && activeCard.dataset.class) || rpgP.class || 'Knight'
    };
  }

  function injectStyles() {
    if (document.getElementById('meluna-world-css')) return;
    const s = document.createElement('style');
    s.id = 'meluna-world-css';
    s.textContent = `
      #meluna-root { position: fixed; inset: 0; z-index: 9999; background: #090d14; font-family: 'Cinzel', Georgia, serif; color: #f8fafc; user-select: none; }
      #meluna-canvas { width: 100%; height: 100%; display: block; }
      .m-hud-tl { position: fixed; top: 18px; left: 20px; z-index: 10001; background: rgba(10,14,22,0.78); border: 1px solid rgba(212,175,55,0.45); border-radius: 10px; padding: 12px 16px; min-width: 240px; backdrop-filter: blur(6px); }
      .m-name { font-size: 0.95rem; font-weight: 700; color: #fde68a; margin-bottom: 8px; letter-spacing: 1px; }
      .m-bar-wrap { margin-bottom: 7px; }
      .m-bar-lbl { display: flex; justify-content: space-between; font-size: 0.72rem; color: #cbd5e1; margin-bottom: 3px; font-family: sans-serif; }
      .m-bar-bg { width: 100%; height: 9px; background: #1e293b; border-radius: 5px; overflow: hidden; border: 1px solid rgba(255,255,255,0.1); }
      .m-hp-fill { height: 100%; background: linear-gradient(90deg, #991b1b, #ef4444); transition: width 0.12s; }
      .m-st-fill { height: 100%; background: linear-gradient(90deg, #15803d, #22c55e); transition: width 0.08s; }
      .m-flask-row { display: flex; justify-content: space-between; align-items: center; margin-top: 8px; font-size: 0.8rem; color: #fbbf24; font-family: sans-serif; }

      /* Top-Center Compass & Boss Tracker */
      .m-compass-wrap { position: fixed; top: 16px; left: 50%; transform: translateX(-50%); z-index: 10001; text-align: center; pointer-events: none; }
      .m-compass-bar { width: 320px; height: 28px; background: rgba(10,14,22,0.82); border: 1px solid rgba(212,175,55,0.55); border-radius: 999px; position: relative; overflow: hidden; margin: 0 auto; box-shadow: 0 4px 16px rgba(0,0,0,0.6); }
      .m-compass-pin { position: absolute; top: 3px; transform: translateX(-50%); font-size: 0.95rem; transition: left 0.05s linear; }
      .m-compass-txt { font-size: 0.78rem; color: #fde68a; margin-top: 5px; text-shadow: 0 2px 6px #000; letter-spacing: 0.8px; font-family: sans-serif; font-weight: 600; }

      /* Top-Right Minimap & Buttons */
      .m-hud-tr { position: fixed; top: 18px; right: 20px; z-index: 10001; display: flex; flex-direction: column; align-items: flex-end; gap: 10px; }
      .m-btn-row { display: flex; gap: 8px; }
      .m-btn { background: rgba(15,23,42,0.88); border: 1px solid #d4af37; color: #fde68a; padding: 8px 14px; border-radius: 8px; cursor: pointer; font-weight: 700; font-size: 0.82rem; letter-spacing: 0.8px; }
      .m-btn:hover { background: rgba(212,175,55,0.22); }
      .m-runes { background: rgba(10,14,22,0.85); border: 1px solid rgba(212,175,55,0.45); padding: 6px 14px; border-radius: 8px; color: #fde68a; font-weight: 700; font-size: 0.9rem; }
      #m-minimap { width: 150px; height: 150px; border-radius: 50%; border: 2px solid #d4af37; background: #0f172a; box-shadow: 0 6px 20px rgba(0,0,0,0.75); cursor: pointer; }

      /* Boss Bar */
      #m-boss-hud { position: fixed; bottom: 58px; left: 50%; transform: translateX(-50%); z-index: 10001; width: min(640px, 88vw); display: none; text-align: center; }
      .m-boss-title { font-size: 1.05rem; color: #fde68a; text-shadow: 0 2px 8px #000; margin-bottom: 6px; letter-spacing: 1.5px; }
      .m-boss-bg { width: 100%; height: 14px; background: rgba(15,23,42,0.9); border: 1px solid #d4af37; border-radius: 4px; overflow: hidden; }
      #m-boss-fill { height: 100%; width: 100%; background: linear-gradient(90deg, #7f1d1d, #dc2626); transition: width 0.15s; }

      /* Banners & Prompts */
      #m-banner { position: fixed; top: 26%; left: 50%; transform: translate(-50%, -50%); z-index: 10002; pointer-events: none; font-size: clamp(1.5rem, 3.5vw, 2.6rem); font-weight: 800; color: #fde68a; text-shadow: 0 0 24px rgba(245,158,11,0.85), 0 4px 12px #000; letter-spacing: 4px; opacity: 0; transition: opacity 0.45s; text-align: center; border-top: 1px solid rgba(212,175,55,0.6); border-bottom: 1px solid rgba(212,175,55,0.6); padding: 12px 36px; background: linear-gradient(90deg, transparent, rgba(0,0,0,0.72), transparent); }
      #m-prompt { position: fixed; bottom: 115px; left: 50%; transform: translateX(-50%); z-index: 10001; background: rgba(10,14,22,0.9); border: 1px solid #d4af37; color: #fde68a; padding: 8px 18px; border-radius: 8px; font-size: 0.9rem; display: none; }
      .m-controls { position: fixed; bottom: 14px; left: 50%; transform: translateX(-50%); z-index: 10001; background: rgba(10,14,22,0.75); border: 1px solid rgba(255,255,255,0.14); padding: 6px 16px; border-radius: 999px; font-size: 0.76rem; color: #cbd5e1; font-family: sans-serif; white-space: nowrap; }

      /* Full Continent Map Modal */
      #m-map-modal { position: fixed; inset: 0; z-index: 10005; background: rgba(5,8,15,0.88); display: none; flex-direction: column; align-items: center; justify-content: center; backdrop-filter: blur(8px); padding: 20px; }
      .m-map-box { background: #0f172a; border: 2px solid #d4af37; border-radius: 14px; padding: 18px; text-align: center; max-width: 680px; width: 100%; box-shadow: 0 20px 50px rgba(0,0,0,0.85); }
      .m-map-title { font-size: 1.35rem; color: #fde68a; letter-spacing: 2px; margin-bottom: 4px; }
      .m-map-sub { font-size: 0.82rem; color: #94a3b8; font-family: sans-serif; margin-bottom: 12px; }
      #m-fullmap { width: 100%; max-width: 520px; aspect-ratio: 1 / 1; border: 2px solid #92400e; border-radius: 10px; cursor: crosshair; background: #1e3a5f; }
    `;
    document.head.appendChild(s);
  }

  function showBanner(text, color = '#fde68a', duration = 2600) {
    const b = document.getElementById('m-banner');
    if (!b) return;
    b.textContent = text;
    b.style.color = color;
    b.style.opacity = '1';
    clearTimeout(b._t);
    b._t = setTimeout(() => { b.style.opacity = '0'; }, duration);
  }

  function buildHUD() {
    const root = document.createElement('div');
    root.id = 'meluna-root';
    root.innerHTML = `
      <canvas id="meluna-canvas"></canvas>
      <div class="m-hud-tl">
        <div class="m-name" id="m-player-title">Tarnished [Knight]</div>
        <div class="m-bar-wrap">
          <div class="m-bar-lbl"><span>HP</span><span id="m-hp-txt">140 / 140</span></div>
          <div class="m-bar-bg"><div class="m-hp-fill" id="m-hp-bar"></div></div>
        </div>
        <div class="m-bar-wrap">
          <div class="m-bar-lbl"><span>STAMINA</span><span id="m-st-txt">120 / 120</span></div>
          <div class="m-bar-bg"><div class="m-st-fill" id="m-st-bar"></div></div>
        </div>
        <div class="m-flask-row">
          <span>🧪 Flasks [R]: <strong id="m-flasks">3 / 3</strong></span>
          <span id="m-region-tag" style="color:#94a3b8;">Ilyria</span>
        </div>
      </div>

      <div class="m-compass-wrap">
        <div class="m-compass-bar">
          <div class="m-compass-pin" id="m-boss-pin" title="Boss Beacon">💀</div>
          <div class="m-compass-pin" id="m-grace-pin" title="Nearest Grace">✨</div>
        </div>
        <div class="m-compass-txt" id="m-compass-txt">💀 Boss Beacon: 110m</div>
      </div>

      <div class="m-hud-tr">
        <div class="m-btn-row">
          <button class="m-btn" id="m-open-map">🗺️ Map [M]</button>
          <button class="m-btn" id="m-exit-btn">Menu</button>
        </div>
        <div class="m-runes">🪙 Runes: <span id="m-runes-val">0</span></div>
        <canvas id="m-minimap" width="150" height="150" title="Click to open full Meluna Map"></canvas>
      </div>

      <div id="m-boss-hud">
        <div class="m-boss-title" id="m-boss-name">Boss Name</div>
        <div class="m-boss-bg"><div id="m-boss-fill"></div></div>
      </div>

      <div id="m-prompt">Press [E] to Rest at Site of Grace</div>
      <div id="m-banner"></div>
      <div class="m-controls">WASD Move • Drag Mouse / Q-E Camera • Left-Click / F Attack • Shift Dodge • Space Jump • R Heal • M Map</div>

      <div id="m-map-modal">
        <div class="m-map-box">
          <div class="m-map-title">CONTINENT OF MELUNA</div>
          <div class="m-map-sub">Click any ✨ Site of Grace to Fast Travel • Click any 💀 Boss Skull to Track</div>
          <canvas id="m-fullmap" width="520" height="520"></canvas>
          <div style="margin-top:12px;">
            <button class="m-btn" id="m-close-map">Close Map [M]</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(root);

    document.getElementById('m-exit-btn').onclick = exitWorld;
    document.getElementById('m-open-map').onclick = () => toggleMap(true);
    document.getElementById('m-minimap').onclick = () => toggleMap(true);
    document.getElementById('m-close-map').onclick = () => toggleMap(false);
    document.getElementById('m-fullmap').onclick = handleMapClick;
  }

  function buildScene() {
    const canvas = document.getElementById('meluna-canvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x6ea4bf);
    scene.fog = new THREE.FogExp2(0x87a889, 0.0022);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.5, 1400);

    // Lighting
    const hemi = new THREE.HemisphereLight(0xfffbeb, 0x1e293b, 1.1);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfef3c7, 1.4);
    sun.position.set(180, 320, 140);
    scene.add(sun);

    // Math Sea Ocean Base
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(3600, 3600),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4, metalness: 0.2 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -1.2;
    scene.add(sea);

    // Continent Ground Plate + 5 Colored Biome Quadrants
    const baseLand = new THREE.Mesh(
      new THREE.CylinderGeometry(780, 810, 2.4, 48),
      new THREE.MeshStandardMaterial({ color: 0x4b7c3f, roughness: 0.9 })
    );
    baseLand.position.y = -1.1;
    scene.add(baseLand);

    REGIONS.forEach(r => {
      if (r.id === 'ilyria') return;
      const patch = new THREE.Mesh(
        new THREE.CircleGeometry(390, 32),
        new THREE.MeshStandardMaterial({ color: r.color, roughness: 0.9 })
      );
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(r.x, 0.05, r.z);
      scene.add(patch);
    });

    // Golden Cobblestone Roads connecting Ilyria to all 4 outer regions!
    const roadMat = new THREE.MeshStandardMaterial({ color: 0xd6c39c, roughness: 0.85 });
    REGIONS.forEach(r => {
      if (r.id === 'ilyria') return;
      const dist = Math.hypot(r.x, r.z);
      const road = new THREE.Mesh(new THREE.PlaneGeometry(14, dist), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.rotation.z = -Math.atan2(r.x, r.z);
      road.position.set(r.x * 0.5, 0.12, r.z * 0.5);
      scene.add(road);
    });

    // Towering Golden Erdtree in Ilyria
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(8, 16, 160, 12),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.8 })
    );
    trunk.position.set(0, 80, -140);
    scene.add(trunk);

    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(68, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.95, transparent: true, opacity: 0.88 })
    );
    canopy.position.set(0, 165, -140);
    scene.add(canopy);

    // Royal Citadel Walls in Ilyria
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
    const citadel = new THREE.Mesh(new THREE.BoxGeometry(56, 26, 40), wallMat);
    citadel.position.set(0, 13, -105);
    scene.add(citadel);

    // Mount Ignis Volcano in Tristalya & Twin Craters in Solaria
    const ignis = new THREE.Mesh(
      new THREE.ConeGeometry(75, 110, 16),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 })
    );
    ignis.position.set(520, 55, -520);
    scene.add(ignis);

    const lavaCap = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 22, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0xff4500 })
    );
    lavaCap.position.set(520, 109, -520);
    scene.add(lavaCap);

    // Instanced Trees & Mountains (Ultra-fast single draw calls!)
    const treeGeo = new THREE.ConeGeometry(4.5, 16, 7);
    const treeMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 });
    const treeInst = new THREE.InstancedMesh(treeGeo, treeMat, 450);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < 450; i++) {
      const tx = (Math.random() - 0.5) * 1350;
      const tz = (Math.random() - 0.5) * 1350;
      // Keep roads and boss arenas clear
      if (Math.hypot(tx, tz) < 95) continue;
      if (Math.abs(Math.abs(tx) - Math.abs(tz)) < 26) continue;
      dummy.position.set(tx, 8, tz);
      dummy.scale.setScalar(0.8 + Math.random() * 0.9);
      dummy.updateMatrix();
      treeInst.setMatrixAt(idx++, dummy.matrix);
    }
    treeInst.count = idx;
    scene.add(treeInst);

    // Snow Mountain Peaks in Astraluna
    const peakGeo = new THREE.ConeGeometry(34, 85, 6);
    const peakMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 });
    const peakInst = new THREE.InstancedMesh(peakGeo, peakMat, 35);
    for (let i = 0; i < 35; i++) {
      dummy.position.set(-220 - Math.random() * 460, 42, -320 - Math.random() * 360);
      dummy.scale.setScalar(0.7 + Math.random() * 0.8);
      dummy.updateMatrix();
      peakInst.setMatrixAt(i, dummy.matrix);
    }
    scene.add(peakInst);

    // Build Sites of Grace + Tall Golden Sky Pillars so they are easy to spot!
    REGIONS.forEach(r => {
      const gGroup = new THREE.Group();
      gGroup.position.set(r.grace.x, 0.2, r.grace.z);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 0.5, 16), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      flame.position.y = 2.0;
      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.9, 140, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.26, side: THREE.DoubleSide })
      );
      beacon.position.y = 70;
      gGroup.add(base, flame, beacon);
      scene.add(gGroup);
    });

    // Build All 5 Regional Bosses + Crimson Sky Pillars + Glowing Arena Rings!
    bossMeshes = [];
    REGIONS.forEach(r => {
      const b = r.boss;
      b.alive = true;
      b.hp = b.maxHp;

      // Glowing Arena Ring on the ground
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(26, 28, 48),
        new THREE.MeshBasicMaterial({ color: b.color, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(b.x, 0.22, b.z);
      scene.add(ring);

      // Tall Sky Beacon so you can spot the Boss from across the map!
      const skyBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 2.2, 220, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: b.color, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
      );
      skyBeam.position.set(b.x, 110, b.z);
      scene.add(skyBeam);

      // Boss 3D Model
      const bossGroup = new THREE.Group();
      bossGroup.position.set(b.x, 0, b.z);
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.6 * b.scale, 4.2 * b.scale, 1.8 * b.scale),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 })
      );
      body.position.y = 2.1 * b.scale;

      const crown = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.1 * b.scale, 0),
        new THREE.MeshBasicMaterial({ color: b.color })
      );
      crown.position.y = 4.9 * b.scale;

      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.45 * b.scale, 5.2 * b.scale, 0.9 * b.scale),
        new THREE.MeshStandardMaterial({ color: b.color, emissive: b.color, emissiveIntensity: 0.5 })
      );
      blade.position.set(2.1 * b.scale, 2.6 * b.scale, 0.8 * b.scale);
      blade.rotation.x = 0.5;

      bossGroup.add(body, crown, blade);
      scene.add(bossGroup);
      bossMeshes.push({ region: r, data: b, mesh: bossGroup, beam: skyBeam, spawnX: b.x, spawnZ: b.z });
    });

    // Build Player Avatar
    const cfg = CLASS_CFG[state.cls] || CLASS_CFG.Knight;
    playerMesh = new THREE.Group();
    const armor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.95, 2.5, 12),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 })
    );
    armor.position.y = 1.25;

    const cloak = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 2.3, 12, 1, true),
      new THREE.MeshStandardMaterial({ color: cfg.color, side: THREE.DoubleSide })
    );
    cloak.position.set(0, 1.25, -0.15);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 })
    );
    head.position.y = 2.85;

    swordPivot = new THREE.Group();
    swordPivot.position.set(0.95, 1.6, 0.3);
    const weapon = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 2.6, 0.35),
      new THREE.MeshStandardMaterial({ color: cfg.color, emissive: cfg.color, emissiveIntensity: 0.4 })
    );
    weapon.position.y = 1.1;
    swordPivot.add(weapon);

    playerMesh.add(armor, cloak, head, swordPivot);
    playerMesh.position.set(0, 0, 55);
    scene.add(playerMesh);
  }

  function performAttack() {
    if (attackCooldown > 0 || state.stam < 15) return;
    const cfg = CLASS_CFG[state.cls] || CLASS_CFG.Knight;
    state.stam = Math.max(0, state.stam - 16);
    attackCooldown = 0.42;

    // Swing animation
    swordPivot.rotation.x = Math.PI * 0.65;
    setTimeout(() => { if (swordPivot) swordPivot.rotation.x = 0; }, 180);

    const forward = new THREE.Vector3(Math.sin(playerMesh.rotation.y), 0, Math.cos(playerMesh.rotation.y));

    if (cfg.type === 'melee') {
      bossMeshes.forEach(bm => {
        if (!bm.data.alive) return;
        const d = playerMesh.position.distanceTo(bm.mesh.position);
        if (d <= cfg.range + 4.5) damageBoss(bm, cfg.dmg);
      });
    } else {
      const proj = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 8, 8),
        new THREE.MeshBasicMaterial({ color: cfg.color })
      );
      proj.position.copy(playerMesh.position).add(new THREE.Vector3(0, 1.8, 0));
      scene.add(proj);
      projectiles.push({ mesh: proj, vel: forward.multiplyScalar(68), life: 1.1, dmg: cfg.dmg });
    }
  }

  function damageBoss(bm, dmg) {
    bm.data.hp = Math.max(0, bm.data.hp - dmg);
    if (bm.data.hp === 0 && bm.data.alive) {
      bm.data.alive = false;
      bm.mesh.visible = false;
      bm.beam.visible = false;
      state.runes += 1200;
      document.getElementById('m-runes-val').textContent = state.runes;
      showBanner('GREAT ENEMY FELLED', '#fde68a', 3200);
    }
  }

  function restAtGrace(region) {
    state.hp = state.maxHp;
    state.stam = state.maxStam;
    state.flasks = state.maxFlasks;
    bossMeshes.forEach(bm => {
      bm.data.alive = true;
      bm.data.hp = bm.data.maxHp;
      bm.mesh.visible = true;
      bm.beam.visible = true;
      bm.mesh.position.set(bm.spawnX, 0, bm.spawnZ);
    });
    showBanner('LOST GRACE DISCOVERED', '#fde047', 2200);
  }

  function toggleMap(force) {
    mapOpen = typeof force === 'boolean' ? force : !mapOpen;
    const modal = document.getElementById('m-map-modal');
    if (modal) {
      modal.style.display = mapOpen ? 'flex' : 'none';
      if (mapOpen) drawContinentMap(document.getElementById('m-fullmap'), 520, true);
    }
  }

  function worldToMap(wx, wz, size) {
    const scale = size / 1600;
    return { x: size * 0.5 + wx * scale, y: size * 0.5 + wz * scale };
  }

  function mapToWorld(mx, my, size) {
    const scale = 1600 / size;
    return { x: (mx - size * 0.5) * scale, z: (my - size * 0.5) * scale };
  }

  function drawContinentMap(canvas, size, isFull) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    // Math Sea
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(0, 0, size, size);

    // Continent landmass
    ctx.fillStyle = '#4b7c3f';
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, size * 0.45, 0, Math.PI * 2);
    ctx.fill();

    // 4 Outer Region Biomes
    REGIONS.forEach(r => {
      if (r.id === 'ilyria') return;
      const p = worldToMap(r.x, r.z, size);
      ctx.fillStyle = r.mapColor;
      ctx.beginPath();
      ctx.arc(p.x, p.y, size * 0.22, 0, Math.PI * 2);
      ctx.fill();
    });

    // Golden Roads connecting regions
    ctx.strokeStyle = '#e7d5a8';
    ctx.lineWidth = isFull ? 4 : 2;
    const center = worldToMap(0, 0, size);
    REGIONS.forEach(r => {
      if (r.id === 'ilyria') return;
      const p = worldToMap(r.x, r.z, size);
      ctx.beginPath();
      ctx.moveTo(center.x, center.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    });

    // Sites of Grace & Boss Skulls
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    REGIONS.forEach(r => {
      const gp = worldToMap(r.grace.x, r.grace.z, size);
      ctx.font = isFull ? '18px sans-serif' : '11px sans-serif';
      ctx.fillText('✨', gp.x, gp.y);

      if (r.boss.alive) {
        const bp = worldToMap(r.boss.x, r.boss.z, size);
        ctx.font = isFull ? '20px sans-serif' : '12px sans-serif';
        ctx.fillText('💀', bp.x, bp.y);
      }

      if (isFull) {
        const lp = worldToMap(r.x, r.z + 95, size);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 13px Cinzel, serif';
        ctx.fillText(r.short.toUpperCase(), lp.x, lp.y);
      }
    });

    // Player Marker
    if (playerMesh) {
      const pp = worldToMap(playerMesh.position.x, playerMesh.position.z, size);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, isFull ? 7 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function handleMapClick(e) {
    const canvas = e.target;
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * 520;
    const my = ((e.clientY - rect.top) / rect.height) * 520;
    const w = mapToWorld(mx, my, 520);

    // Check if clicked near a Site of Grace -> Fast Travel!
    for (const r of REGIONS) {
      if (Math.hypot(w.x - r.grace.x, w.z - r.grace.z) < 75) {
        playerMesh.position.set(r.grace.x, 0, r.grace.z + 8);
        trackedTarget = { x: r.boss.x, z: r.boss.z, label: r.boss.name };
        toggleMap(false);
        showBanner('TRAVELED TO ' + r.grace.label.toUpperCase(), '#fde68a', 2200);
        return;
      }
      if (Math.hypot(w.x - r.boss.x, w.z - r.boss.z) < 85) {
        trackedTarget = { x: r.boss.x, z: r.boss.z, label: r.boss.name };
        toggleMap(false);
        showBanner('TRACKING: ' + r.boss.name.toUpperCase(), '#fca5a5', 2000);
        return;
      }
    }
  }

  function updateHUD(dt) {
    document.getElementById('m-hp-txt').textContent = `${Math.ceil(state.hp)} / ${state.maxHp}`;
    document.getElementById('m-hp-bar').style.width = `${(state.hp / state.maxHp) * 100}%`;
    document.getElementById('m-st-txt').textContent = `${Math.ceil(state.stam)} / ${state.maxStam}`;
    document.getElementById('m-st-bar').style.width = `${(state.stam / state.maxStam) * 100}%`;
    document.getElementById('m-flasks').textContent = `${state.flasks} / ${state.maxFlasks}`;

    // Region Detection
    let closestR = REGIONS[0], bestD = Infinity;
    REGIONS.forEach(r => {
      const d = Math.hypot(playerMesh.position.x - r.x, playerMesh.position.z - r.z);
      if (d < bestD) { bestD = d; closestR = r; }
    });
    if (closestR.id !== currentRegionId) {
      currentRegionId = closestR.id;
      document.getElementById('m-region-tag').textContent = closestR.short;
      scene.background.setHex(closestR.sky);
      scene.fog.color.setHex(closestR.fog);
      showBanner(closestR.name, '#fde68a', 2400);
      if (closestR.boss.alive) {
        trackedTarget = { x: closestR.boss.x, z: closestR.boss.z, label: closestR.boss.name };
      }
    }

    // Update Top Compass Pin toward active Boss & Grace
    const dx = trackedTarget.x - playerMesh.position.x;
    const dz = trackedTarget.z - playerMesh.position.z;
    const dist = Math.round(Math.hypot(dx, dz));
    const targetAngle = Math.atan2(-dx, -dz);
    let diff = targetAngle - camYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const pct = Math.max(6, Math.min(94, 50 + (diff / (Math.PI * 0.65)) * 44));
    document.getElementById('m-boss-pin').style.left = `${pct}%`;
    document.getElementById('m-compass-txt').textContent = `💀 ${trackedTarget.label}: ${dist}m`;

    // Grace Interaction Prompt
    const nearGrace = REGIONS.find(r => Math.hypot(playerMesh.position.x - r.grace.x, playerMesh.position.z - r.grace.z) < 9);
    const prompt = document.getElementById('m-prompt');
    prompt.style.display = nearGrace ? 'block' : 'none';
    if (nearGrace && keys['KeyE']) {
      keys['KeyE'] = false;
      restAtGrace(nearGrace);
    }

    // Boss Fight Logic
    const bossHud = document.getElementById('m-boss-hud');
    let activeBoss = null;
    bossMeshes.forEach(bm => {
      if (!bm.data.alive) return;
      const d = playerMesh.position.distanceTo(bm.mesh.position);
      if (d < 42) {
        activeBoss = bm;
        bm.mesh.lookAt(playerMesh.position.x, 0, playerMesh.position.z);
        if (d > 5.5) {
          bm.mesh.position.x += Math.sin(bm.mesh.rotation.y) * 11 * dt;
          bm.mesh.position.z += Math.cos(bm.mesh.rotation.y) * 11 * dt;
        } else if (dodgeTimer <= 0) {
          state.hp = Math.max(0, state.hp - bm.data.dmg * dt);
          if (state.hp === 0) {
            showBanner('YOU DIED', '#ef4444', 2800);
            playerMesh.position.set(closestR.grace.x, 0, closestR.grace.z + 8);
            restAtGrace(closestR);
          }
        }
      }
    });

    if (activeBoss) {
      bossHud.style.display = 'block';
      document.getElementById('m-boss-name').textContent = activeBoss.data.name;
      document.getElementById('m-boss-fill').style.width = `${(activeBoss.data.hp / activeBoss.data.maxHp) * 100}%`;
    } else {
      bossHud.style.display = 'none';
    }

    drawContinentMap(document.getElementById('m-minimap'), 150, false);
  }

  let lastTime = performance.now();
  function loop(now) {
    if (!active) return;
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    const cfg = CLASS_CFG[state.cls] || CLASS_CFG.Knight;
    if (attackCooldown > 0) attackCooldown -= dt;
    if (dodgeTimer > 0) dodgeTimer -= dt;
    state.stam = Math.min(state.maxStam, state.stam + 22 * dt);

    // Camera Orbit
    if (keys['KeyQ']) camYaw += 2.1 * dt;
    if (keys['KeyE'] && !REGIONS.some(r => Math.hypot(playerMesh.position.x - r.grace.x, playerMesh.position.z - r.grace.z) < 9)) camYaw -= 2.1 * dt;

    // Movement
    let moveX = 0, moveZ = 0;
    if (keys['KeyW'] || keys['ArrowUp']) moveZ -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) moveZ += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) moveX -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;

    if (moveX !== 0 || moveZ !== 0) {
      const ang = Math.atan2(moveX, moveZ) + camYaw;
      const spd = dodgeTimer > 0 ? cfg.speed * 1.85 : cfg.speed;
      playerMesh.position.x += Math.sin(ang) * spd * dt;
      playerMesh.position.z += Math.cos(ang) * spd * dt;
      playerMesh.rotation.y = ang;
    }

    // Keep within Meluna Continent bounds
    const rDist = Math.hypot(playerMesh.position.x, playerMesh.position.z);
    if (rDist > 755) {
      playerMesh.position.x *= 755 / rDist;
      playerMesh.position.z *= 755 / rDist;
    }

    // Jump & Gravity
    if (!onGround) {
      velY -= 46 * dt;
      playerMesh.position.y += velY * dt;
      if (playerMesh.position.y <= 0) {
        playerMesh.position.y = 0;
        velY = 0;
        onGround = true;
      }
    }

    // Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      let hit = false;
      bossMeshes.forEach(bm => {
        if (bm.data.alive && p.mesh.position.distanceTo(bm.mesh.position) < 6.5) {
          damageBoss(bm, p.dmg);
          hit = true;
        }
      });
      if (hit || p.life <= 0) {
        scene.remove(p.mesh);
        projectiles.splice(i, 1);
      }
    }

    // Third-person Camera Follow
    const camDist = 17;
    camera.position.set(
      playerMesh.position.x + Math.sin(camYaw) * camDist,
      playerMesh.position.y + 8.5 + camPitch * 8,
      playerMesh.position.z + Math.cos(camYaw) * camDist
    );
    camera.lookAt(playerMesh.position.x, playerMesh.position.y + 2.5, playerMesh.position.z);

    // Multiplayer Position Sync
    syncTimer += dt;
    if (syncTimer > 0.08 && window.RPG && window.RPG.network && window.RPG.network.broadcast) {
      syncTimer = 0;
      window.RPG.network.broadcast({
        type: 'pos',
        x: playerMesh.position.x,
        z: playerMesh.position.z,
        ry: playerMesh.rotation.y,
        cls: state.cls,
        name: state.name
      });
    }

    updateHUD(dt);
    renderer.render(scene, camera);
  }

  function launchWorld() {
    if (active) return;
    active = true;
    const info = getPlayerInfo();
    const cfg = CLASS_CFG[info.cls] || CLASS_CFG.Knight;
    state.name = info.name;
    state.cls = info.cls;
    state.maxHp = state.hp = cfg.maxHp;
    state.maxStam = state.stam = cfg.maxStam;
    state.flasks = state.maxFlasks = 3;

    injectStyles();
    buildHUD();
    document.getElementById('m-player-title').textContent = `${state.name} [${state.cls}]`;
    buildScene();
    lastTime = performance.now();
    loop(lastTime);
  }

  function exitWorld() {
    active = false;
    const root = document.getElementById('meluna-root');
    if (root) root.remove();
  }

  // Global Input Listeners
  window.addEventListener('keydown', e => {
    if (!active) return;
    keys[e.code] = true;
    if (e.code === 'Space' && onGround) { velY = 19; onGround = false; }
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && dodgeTimer <= 0 && state.stam >= 20) {
      state.stam -= 20;
      dodgeTimer = 0.34;
    }
    if (e.code === 'KeyF') performAttack();
    if (e.code === 'KeyR' && state.flasks > 0 && state.hp < state.maxHp) {
      state.flasks--;
      state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * 0.55));
    }
    if (e.code === 'KeyM') toggleMap();
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; });
  window.addEventListener('mousedown', e => {
    if (!active || mapOpen || e.target.closest('button, canvas#m-minimap')) return;
    isDragging = true;
    lastMouse = { x: e.clientX, y: e.clientY };
    if (e.button === 0) performAttack();
  });
  window.addEventListener('mousemove', e => {
    if (!isDragging || !active) return;
    camYaw -= (e.clientX - lastMouse.x) * 0.0065;
    camPitch = Math.max(0.1, Math.min(0.85, camPitch + (e.clientY - lastMouse.y) * 0.005));
    lastMouse = { x: e.clientX, y: e.clientY };
  });
  window.addEventListener('mouseup', () => { isDragging = false; });
  window.addEventListener('resize', () => {
    if (!active || !renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Hook into Continue Game & Launch 3D World buttons reliably
  document.addEventListener('click', e => {
    const btn = e.target.closest('#tile-continue, #btn-launch, [data-action="continue"]');
    if (btn) {
      e.preventDefault();
      launchWorld();
    }
  }, true);

  window.RPG = window.RPG || {};
  window.RPG.launchWorld = launchWorld;
})();
