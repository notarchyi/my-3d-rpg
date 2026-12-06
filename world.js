import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

(function initMelunaOpenWorld() {
  const RPG = window.RPG || (window.RPG = {
    player: { name: 'Tarnished', heroClass: 'Knight', runes: 0 },
    network: { connected: false, peers: {}, send: null },
    hooks: {}
  });

  // --- WORLD CONFIGURATION: THE CONTINENT OF MELUNA ---
  const WORLD_SIZE = 1600; // Massive 1600x1600 open world
  const HALF_WORLD = WORLD_SIZE / 2;

  const REGIONS = [
    {
      id: 'ilyria',
      name: 'ILYRIA — THE ROYAL HEARTLAND',
      subtitle: 'Central Plains & High Citadel',
      center: { x: 0, z: 0 },
      radius: 360,
      groundColor: 0x3b6e3c,
      fogColor: 0x1a261c,
      skyColor: 0x263b2a,
      spawn: { x: 0, z: 75 },
      bossName: 'GODRICK OF THE HIGH CITADEL',
      bossPos: { x: 0, z: -130 },
      bossColor: 0xf59e0b
    },
    {
      id: 'astraluna',
      name: 'ASTRALUNA — FROSTPEAK REACH',
      subtitle: 'Glacial Mountains & Pine Wastes',
      center: { x: -340, z: -420 },
      radius: 420,
      groundColor: 0xcbd5e1,
      fogColor: 0x1e293b,
      skyColor: 0x334155,
      spawn: { x: -240, z: -340 },
      bossName: 'BOREALIS, FROSTWYRM SENTINEL',
      bossPos: { x: -410, z: -490 },
      bossColor: 0x38bdf8
    },
    {
      id: 'tristalya',
      name: 'TRISTALYA — ASHEN CALDERA',
      subtitle: 'Scorched Crags & Mount Ignis',
      center: { x: 360, z: -400 },
      radius: 400,
      groundColor: 0x6b3e26,
      fogColor: 0x29150e,
      skyColor: 0x3f1d13,
      spawn: { x: 250, z: -310 },
      bossName: 'IGNIS, LORD OF THE CINDER PEAK',
      bossPos: { x: 460, z: -480 },
      bossColor: 0xef4444
    },
    {
      id: 'solaria',
      name: 'SOLARIA — GOLDEN BADLANDS',
      subtitle: 'Sunbaked Dunes & Twin Craters',
      center: { x: -320, z: 380 },
      radius: 410,
      groundColor: 0xb47b2b,
      fogColor: 0x2b1e0e,
      skyColor: 0x453014,
      spawn: { x: -220, z: 290 },
      bossName: 'RADAHN OF THE SCORCHED CRATERS',
      bossPos: { x: -380, z: 460 },
      bossColor: 0xfacc15
    },
    {
      id: 'florian',
      name: 'FLORIAN — EMERALD WILDS',
      subtitle: 'Ancient Canopy & Coastal Ridge',
      center: { x: 330, z: 360 },
      radius: 410,
      groundColor: 0x234d2c,
      fogColor: 0x0f2414,
      skyColor: 0x17361e,
      spawn: { x: 220, z: 260 },
      bossName: 'SYLVANUS, ANCIENT ROOT WARDEN',
      bossPos: { x: 400, z: 440 },
      bossColor: 0x10b981
    }
  ];

  // --- HUD & WORLD MAP OVERLAY ---
  function injectWorldStyles() {
    if (document.getElementById('meluna-world-style')) return;
    const style = document.createElement('style');
    style.id = 'meluna-world-style';
    style.textContent = `
      #meluna-root {
        position: fixed; inset: 0; z-index: 50; background: #090c10;
        font-family: 'Cinzel', 'Georgia', serif; color: #f3e8d2; user-select: none;
      }
      #meluna-canvas { width: 100%; height: 100%; display: block; }
      .hud-bars {
        position: fixed; top: 22px; left: 24px; z-index: 55;
        display: flex; flex-direction: column; gap: 7px; width: 290px;
      }
      .hud-name {
        font-size: 15px; font-weight: 700; letter-spacing: 1px; color: #fde68a;
        text-shadow: 0 2px 6px #000;
      }
      .bar-wrap {
        width: 100%; height: 12px; background: rgba(10, 12, 16, 0.85);
        border: 1px solid #785a28; border-radius: 2px; overflow: hidden;
      }
      .bar-fill { height: 100%; transition: width 0.15s ease; }
      #hp-fill { background: linear-gradient(90deg, #7f1d1d, #dc2626); width: 100%; }
      #fp-fill { background: linear-gradient(90deg, #1e3a8a, #3b82f6); width: 100%; }
      #st-fill { background: linear-gradient(90deg, #14532d, #22c55e); width: 100%; }

      .flask-rune-row {
        position: fixed; bottom: 26px; left: 26px; z-index: 55;
        display: flex; align-items: center; gap: 14px;
      }
      .flask-box {
        background: rgba(15, 20, 26, 0.9); border: 1px solid #c89b3c;
        padding: 10px 14px; border-radius: 6px; text-align: center;
        box-shadow: 0 4px 16px rgba(0,0,0,0.7);
      }
      .flask-count { font-size: 20px; font-weight: 800; color: #ef4444; }
      .flask-label { font-size: 11px; color: #cbd5e1; letter-spacing: 1px; }

      .rune-box {
        position: fixed; bottom: 26px; right: 26px; z-index: 55;
        background: rgba(15, 20, 26, 0.9); border: 1px solid #c89b3c;
        padding: 10px 18px; border-radius: 6px; text-align: right;
      }
      .rune-val { font-size: 20px; font-weight: 800; color: #fde68a; }
      .rune-lbl { font-size: 11px; color: #94a3b8; letter-spacing: 1px; }

      .top-right-controls {
        position: fixed; top: 22px; right: 24px; z-index: 55;
        display: flex; gap: 10px; align-items: center;
      }
      .hud-btn {
        background: rgba(15, 20, 26, 0.9); border: 1px solid #c89b3c; color: #fde68a;
        padding: 8px 14px; border-radius: 4px; cursor: pointer; font-family: inherit;
        font-size: 12px; font-weight: 700; letter-spacing: 1px;
      }
      .hud-btn:hover { background: rgba(200, 155, 60, 0.25); }

      /* Minimap Radar */
      #minimap-wrap {
        position: fixed; top: 70px; right: 24px; z-index: 55;
        width: 150px; height: 150px; border-radius: 50%;
        border: 2px solid #c89b3c; background: rgba(10, 15, 20, 0.88);
        overflow: hidden; box-shadow: 0 6px 20px rgba(0,0,0,0.8);
      }
      #minimap-canvas { width: 100%; height: 100%; display: block; }

      /* Region Discovery Banner */
      #region-banner {
        position: fixed; top: 18%; left: 50%; transform: translateX(-50%); z-index: 60;
        text-align: center; pointer-events: none; opacity: 0; transition: opacity 0.6s ease;
      }
      #region-banner.show { opacity: 1; }
      #region-title {
        font-size: 30px; letter-spacing: 5px; color: #fde68a;
        text-shadow: 0 0 18px rgba(245, 158, 11, 0.8), 0 3px 8px #000;
        border-top: 1px solid rgba(200, 155, 60, 0.6);
        border-bottom: 1px solid rgba(200, 155, 60, 0.6);
        padding: 8px 28px; background: linear-gradient(90deg, transparent, rgba(0,0,0,0.7), transparent);
      }
      #region-sub { font-size: 13px; letter-spacing: 3px; color: #cbd5e1; margin-top: 6px; text-shadow: 0 2px 4px #000; }

      /* Boss Bar */
      #boss-hud {
        position: fixed; bottom: 88px; left: 50%; transform: translateX(-50%); z-index: 55;
        width: min(640px, 86vw); display: none;
      }
      #boss-name { font-size: 14px; letter-spacing: 2px; color: #fde68a; margin-bottom: 5px; text-shadow: 0 2px 4px #000; }
      #boss-bar-bg { width: 100%; height: 14px; background: rgba(10,10,12,0.9); border: 1px solid #c89b3c; }
      #boss-bar-fill { width: 100%; height: 100%; background: linear-gradient(90deg, #7f1d1d, #ef4444); transition: width 0.12s; }

      /* Interact Prompt */
      #interact-prompt {
        position: fixed; bottom: 26%; left: 50%; transform: translateX(-50%); z-index: 56;
        background: rgba(10, 14, 20, 0.92); border: 1px solid #c89b3c;
        padding: 8px 20px; border-radius: 4px; font-size: 13px; letter-spacing: 1px;
        color: #fde68a; display: none;
      }

      /* Full Continent Fast-Travel Map Modal (M key) */
      #world-map-modal {
        position: fixed; inset: 0; z-index: 70; background: rgba(5, 8, 12, 0.92);
        display: none; flex-direction: column; align-items: center; justify-content: center;
      }
      #world-map-modal.open { display: flex; }
      .map-frame {
        position: relative; width: min(680px, 92vw); aspect-ratio: 1 / 1;
        border: 3px solid #c89b3c; border-radius: 8px; background: #182b3a;
        box-shadow: 0 0 40px rgba(0,0,0,0.9); overflow: hidden;
      }
      #fullmap-canvas { width: 100%; height: 100%; display: block; cursor: pointer; }
      .map-legend {
        margin-top: 12px; font-size: 13px; color: #cbd5e1; letter-spacing: 1px; text-align: center;
      }

      /* Controls Bar */
      .controls-hint {
        position: fixed; bottom: 8px; left: 50%; transform: translateX(-50%); z-index: 55;
        font-size: 11px; color: #94a3b8; background: rgba(10, 14, 20, 0.78);
        padding: 4px 14px; border-radius: 99px; white-space: nowrap;
      }

      /* Dramatic Banner (YOU DIED / GREAT ENEMY FELLED) */
      #soul-banner {
        position: fixed; inset: 0; z-index: 65; display: none;
        align-items: center; justify-content: center;
        background: rgba(0, 0, 0, 0.65); pointer-events: none;
      }
      #soul-banner-text {
        font-size: clamp(28px, 5vw, 54px); letter-spacing: 8px; font-weight: 800;
        padding: 18px 40px; width: 100%; text-align: center;
        background: linear-gradient(90deg, transparent, rgba(0,0,0,0.9), transparent);
      }
    `;
    document.head.appendChild(style);
  }

  // --- PROCEDURAL HEIGHT & BIOME HELPERS FOR MELUNA ---
  function getRegionAt(x, z) {
    let best = REGIONS[0];
    let bestDist = Infinity;
    for (const r of REGIONS) {
      const d = Math.hypot(x - r.center.x, z - r.center.z);
      if (d < bestDist) {
        bestDist = d;
        best = r;
      }
    }
    return best;
  }

  function getTerrainHeight(x, z) {
    // Ocean border beyond radius 710
    const distFromOrigin = Math.hypot(x, z);
    if (distFromOrigin > 720) return -4;

    let h = 0;
    // Gentle rolling hills across Meluna
    h += Math.sin(x * 0.012) * Math.cos(z * 0.012) * 3.5;
    h += Math.sin(x * 0.03 + z * 0.025) * 1.4;

    // Astraluna northern snow peaks
    if (z < -260 && x < 120) {
      const northFactor = Math.min(1, (-260 - z) / 380);
      h += northFactor * (14 + Math.abs(Math.sin(x * 0.025) * Math.cos(z * 0.025)) * 26);
    }

    // Tristalya northeast volcano (Mount Ignis)
    const dVolcanoNE = Math.hypot(x - 510, z - (-510));
    if (dVolcanoNE < 170) {
      const t = 1 - dVolcanoNE / 170;
      h += t * 58;
      if (dVolcanoNE < 34) h -= (1 - dVolcanoNE / 34) * 24; // crater dip
    }

    // Solaria twin southern volcanic cones
    const dVolcanoSW1 = Math.hypot(x - (-390), z - 490);
    if (dVolcanoSW1 < 120) h += (1 - dVolcanoSW1 / 120) * 36;
    const dVolcanoSW2 = Math.hypot(x - (-250), z - 530);
    if (dVolcanoSW2 < 90) h += (1 - dVolcanoSW2 / 90) * 26;

    // Florian eastern mountain ridge
    if (x > 460 && z > -80 && z < 480) {
      const ridgeT = Math.min(1, (x - 460) / 180);
      h += ridgeT * (18 + Math.sin(z * 0.04) * 10);
    }

    // Flatten major spawn hubs & boss arenas so combat feels crisp
    for (const r of REGIONS) {
      const dSpawn = Math.hypot(x - r.spawn.x, z - r.spawn.z);
      if (dSpawn < 32) h *= dSpawn / 32;
      const dBoss = Math.hypot(x - r.bossPos.x, z - r.bossPos.z);
      if (dBoss < 48) h *= dBoss / 48;
    }
    // Flatten central Ilyria Citadel courtyard
    const dCitadel = Math.hypot(x - 0, z - (-40));
    if (dCitadel < 85) h *= Math.max(0, (dCitadel - 45) / 40);

    return h;
  }

  // --- LAUNCH THE 3D OPEN WORLD ---
  function launchMelunaWorld() {
    if (document.getElementById('meluna-root')) return;
    injectWorldStyles();

    const pData = RPG.player || { name: 'Tarnished', heroClass: 'Knight', runes: 0 };
    const heroName = pData.name || 'Tarnished';
    const heroClass = pData.heroClass || 'Knight';

    const root = document.createElement('div');
    root.id = 'meluna-root';
    root.innerHTML = `
      <canvas id="meluna-canvas"></canvas>

      <div class="hud-bars">
        <div class="hud-name">${heroName} • <span style="color:#cbd5e1">${heroClass}</span></div>
        <div class="bar-wrap"><div class="bar-fill" id="hp-fill"></div></div>
        <div class="bar-wrap" style="height:9px"><div class="bar-fill" id="fp-fill"></div></div>
        <div class="bar-wrap" style="height:10px"><div class="bar-fill" id="st-fill"></div></div>
      </div>

      <div class="top-right-controls">
        <button class="hud-btn" id="btn-open-map">🗺️ MAP [M]</button>
        <button class="hud-btn" id="btn-exit-world">MENU</button>
      </div>

      <div id="minimap-wrap" title="Click or press M to open Meluna Continent Map">
        <canvas id="minimap-canvas" width="150" height="150"></canvas>
      </div>

      <div id="region-banner">
        <div id="region-title">ILYRIA — THE ROYAL HEARTLAND</div>
        <div id="region-sub">Central Plains & High Citadel</div>
      </div>

      <div id="interact-prompt">Press [E] to Rest at Site of Grace</div>

      <div id="boss-hud">
        <div id="boss-name">GODRICK OF THE HIGH CITADEL</div>
        <div id="boss-bar-bg"><div id="boss-bar-fill"></div></div>
      </div>

      <div class="flask-rune-row">
        <div class="flask-box">
          <div class="flask-count" id="flask-count">4</div>
          <div class="flask-label">CRIMSON FLASK [R]</div>
        </div>
      </div>

      <div class="rune-box">
        <div class="rune-val" id="rune-val">${pData.runes || 0}</div>
        <div class="rune-lbl">RUNES</div>
      </div>

      <div class="controls-hint">
        WASD: Move | Mouse Drag / Q-E: Camera | Click / F: Attack | Shift: Dodge Roll | Space: Jump | R: Heal | M: World Map
      </div>

      <div id="soul-banner"><div id="soul-banner-text"></div></div>

      <div id="world-map-modal">
        <div class="map-frame">
          <canvas id="fullmap-canvas" width="680" height="680"></canvas>
        </div>
        <div class="map-legend">
          Click any <span style="color:#fde68a;font-weight:bold">Site of Grace (Gold Star)</span> across Meluna to Fast Travel • Press <strong>[M]</strong> or <strong>[ESC]</strong> to close
        </div>
      </div>
    `;
    document.body.appendChild(root);

    // Three.js Scene Setup
    const canvas = document.getElementById('meluna-canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1b2d36);
    scene.fog = new THREE.FogExp2(0x1b2d36, 0.0024);

    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.5, 950);

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xfff4d6, 0x1e293b, 0.85);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffe8b3, 1.35);
    sunLight.position.set(180, 320, 140);
    sunLight.castShadow = true;
    scene.add(sunLight);

    // --- BUILD THE CONTINENT OF MELUNA TERRAIN ---
    const segs = 160;
    const terrainGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
    terrainGeo.rotateX(-Math.PI / 2);

    const posAttr = terrainGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const cIlyria = new THREE.Color(0x4d8042);
    const cAstraluna = new THREE.Color(0xdbeafe);
    const cTristalya = new THREE.Color(0x854d27);
    const cSolaria = new THREE.Color(0xd99b38);
    const cFlorian = new THREE.Color(0x285932);
    const cSand = new THREE.Color(0xc2a878);
    const cRock = new THREE.Color(0x52525b);

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const vy = getTerrainHeight(vx, vz);
      posAttr.setY(i, vy);

      const dist = Math.hypot(vx, vz);
      let col = cIlyria.clone();

      if (dist > 675) {
        col.copy(cSand);
      } else {
        // Smoothly blend biome colors based on Meluna map geography
        if (vz < -160 && vx < 80) col.lerp(cAstraluna, Math.min(1, (-160 - vz) / 220));
        if (vz < -140 && vx >= 60) col.lerp(cTristalya, Math.min(1, (vx - 60) / 240));
        if (vz > 140 && vx < 40) col.lerp(cSolaria, Math.min(1, (vz - 140) / 220));
        if (vz > 110 && vx >= 40) col.lerp(cFlorian, Math.min(1, (vx - 40) / 220));
        if (vy > 22 && vz >= -240) col.lerp(cRock, Math.min(0.85, (vy - 22) / 24));
      }
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.05 });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    // Surrounding Math Sea Ocean Plane
    const seaGeo = new THREE.PlaneGeometry(3400, 3400);
    seaGeo.rotateX(-Math.PI / 2);
    const seaMat = new THREE.MeshStandardMaterial({ color: 0x164e63, roughness: 0.35, metalness: 0.3 });
    const seaMesh = new THREE.Mesh(seaGeo, seaMat);
    seaMesh.position.y = -2.2;
    scene.add(seaMesh);

    // --- LANDMARKS & ARCHITECTURE ACROSS MELUNA ---
    const propGroup = new THREE.Group();
    scene.add(propGroup);

    // 1. Ilyria Grand Royal Castle (Center North of Ilyria)
    function buildCitadel(cx, cz) {
      const baseY = getTerrainHeight(cx, cz);
      const stone = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.7 });
      const roof = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5 });

      const keep = new THREE.Mesh(new THREE.BoxGeometry(44, 34, 34), stone);
      keep.position.set(cx, baseY + 17, cz);
      propGroup.add(keep);

      const towerOffsets = [[-24, -18], [24, -18], [-24, 18], [24, 18], [0, -22]];
      towerOffsets.forEach(([ox, oz], idx) => {
        const h = idx === 4 ? 54 : 42;
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.8, h, 12), stone);
        tower.position.set(cx + ox, baseY + h / 2, cz + oz);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(6.5, 14, 12), roof);
        spire.position.set(cx + ox, baseY + h + 7, cz + oz);
        propGroup.add(tower, spire);
      });
    }
    buildCitadel(0, -45);

    // 2. Glowing Golden Erdtree Beacon on Central Hill
    const erdtreePos = { x: -75, z: -95 };
    const erdY = getTerrainHeight(erdtreePos.x, erdtreePos.z);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(4, 9, 85, 10),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.7 })
    );
    trunk.position.set(erdtreePos.x, erdY + 42, erdtreePos.z);
    const canopy = new THREE.Mesh(
      new THREE.DodecahedronGeometry(36, 1),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.85, transparent: true, opacity: 0.88 })
    );
    canopy.position.set(erdtreePos.x, erdY + 86, erdtreePos.z);
    propGroup.add(trunk, canopy);

    // 3. Lava Glow inside Tristalya & Solaria Volcanoes
    const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff4500 });
    const neLava = new THREE.Mesh(new THREE.CircleGeometry(28, 20), lavaMat);
    neLava.rotation.x = -Math.PI / 2;
    neLava.position.set(510, getTerrainHeight(510, -510) + 12, -510);
    const swLava = new THREE.Mesh(new THREE.CircleGeometry(16, 16), lavaMat);
    swLava.rotation.x = -Math.PI / 2;
    swLava.position.set(-390, getTerrainHeight(-390, 490) + 28, 490);
    propGroup.add(neLava, swLava);

    // 4. Scattered Trees, Snow Pines, Ruins & Boulders across all 5 regions
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x1e3a2f });
    const oakMat = new THREE.MeshStandardMaterial({ color: 0x2d6a3e });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a3525 });
    const ruinMat = new THREE.MeshStandardMaterial({ color: 0x78716c });

    for (let i = 0; i < 420; i++) {
      const rx = (Math.random() - 0.5) * 1320;
      const rz = (Math.random() - 0.5) * 1320;
      if (Math.hypot(rx, rz) > 660) continue;
      const ry = getTerrainHeight(rx, rz);
      if (ry < 0) continue;

      const reg = getRegionAt(rx, rz);
      if (reg.id === 'ilyria' || reg.id === 'florian' || reg.id === 'astraluna') {
        const tTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, 5, 6), woodMat);
        tTrunk.position.set(rx, ry + 2.5, rz);
        const leaves = new THREE.Mesh(
          reg.id === 'astraluna' ? new THREE.ConeGeometry(4.2, 11, 7) : new THREE.DodecahedronGeometry(4.2, 0),
          reg.id === 'astraluna' ? pineMat : oakMat
        );
        leaves.position.set(rx, ry + 8.5, rz);
        propGroup.add(tTrunk, leaves);
      } else {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.5 + Math.random() * 3, 0), ruinMat);
        rock.position.set(rx, ry + 1.5, rz);
        propGroup.add(rock);
      }
    }

    // --- SITES OF GRACE (1 in every region for Rest & Fast Travel) ---
    const graces = [];
    REGIONS.forEach(reg => {
      const gx = reg.spawn.x;
      const gz = reg.spawn.z - 12;
      const gy = getTerrainHeight(gx, gz);

      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 2.8, 0.5, 12),
        new THREE.MeshStandardMaterial({ color: 0x292524 })
      );
      pedestal.position.set(gx, gy + 0.25, gz);

      const flame = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.9, 0),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      flame.position.set(gx, gy + 1.8, gz);

      const light = new THREE.PointLight(0xf59e0b, 3, 22);
      light.position.set(gx, gy + 2.5, gz);

      scene.add(pedestal, flame, light);
      graces.push({ region: reg, x: gx, y: gy, z: gz, flame });
    });

    // --- REGIONAL WORLD BOSSES (5 Total — 1 per Region) ---
    const bosses = [];
    REGIONS.forEach(reg => {
      const bx = reg.bossPos.x;
      const bz = reg.bossPos.z;
      const by = getTerrainHeight(bx, bz);

      // Stone Boss Arena Ring
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(36, 38, 32),
        new THREE.MeshBasicMaterial({ color: reg.bossColor, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(bx, by + 0.2, bz);
      scene.add(ring);

      const group = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 3.0, 9.5, 10),
        new THREE.MeshStandardMaterial({ color: 0x1c1917, metalness: 0.6, roughness: 0.3 })
      );
      body.position.y = 4.75;

      const crown = new THREE.Mesh(
        new THREE.OctahedronGeometry(2.1, 0),
        new THREE.MeshStandardMaterial({ color: reg.bossColor, emissive: reg.bossColor, emissiveIntensity: 0.6 })
      );
      crown.position.y = 10.6;

      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 11, 1.8),
        new THREE.MeshStandardMaterial({ color: reg.bossColor, emissive: reg.bossColor, emissiveIntensity: 0.4 })
      );
      blade.position.set(3.4, 5.5, 1.5);
      blade.rotation.x = 0.4;

      group.add(body, crown, blade);
      group.position.set(bx, by, bz);
      scene.add(group);

      bosses.push({
        region: reg,
        group,
        blade,
        homeX: bx,
        homeZ: bz,
        hp: 400,
        maxHp: 400,
        alive: true,
        attackCooldown: 0
      });
    });

    // --- PLAYER CHARACTER (ARMORED TARNISHED) ---
    const classColors = { Knight: 0xf59e0b, Mage: 0x3b82f6, Ranger: 0x10b981 };
    const cloakHex = classColors[heroClass] || 0xf59e0b;

    const playerGroup = new THREE.Group();
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 });
    const cloakMat = new THREE.MeshStandardMaterial({ color: cloakHex, roughness: 0.7 });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 2.3, 10), armorMat);
    torso.position.y = 1.65;
    const cape = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.1, 0.25), cloakMat);
    cape.position.set(0, 1.6, -0.65);
    cape.rotation.x = 0.15;
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 12), armorMat);
    helm.position.y = 3.15;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 0.5), new THREE.MeshBasicMaterial({ color: cloakHex }));
    visor.position.set(0, 3.18, 0.45);

    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(1.05, 1.8, 0.3);
    const weaponMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, heroClass === 'Knight' ? 3.4 : 2.5, 0.45),
      new THREE.MeshStandardMaterial({ color: cloakHex, emissive: cloakHex, emissiveIntensity: 0.4 })
    );
    weaponMesh.position.y = 1.1;
    weaponPivot.add(weaponMesh);

    playerGroup.add(torso, cape, helm, visor, weaponPivot);
    playerGroup.position.set(REGIONS[0].spawn.x, getTerrainHeight(REGIONS[0].spawn.x, REGIONS[0].spawn.z), REGIONS[0].spawn.z);
    scene.add(playerGroup);

    // Remote Multiplayer Friends Map
    const remotePlayers = {};
    function syncRemotePlayer(id, info) {
      if (!remotePlayers[id]) {
        const g = new THREE.Group();
        const c = classColors[info.heroClass] || 0xf59e0b;
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 2.8, 10), new THREE.MeshStandardMaterial({ color: c }));
        m.position.y = 1.4;
        g.add(m);
        scene.add(g);
        remotePlayers[id] = g;
      }
      const rp = remotePlayers[id];
      const ry = getTerrainHeight(info.x || 0, info.z || 0);
      rp.position.set(info.x || 0, ry, info.z || 0);
      rp.rotation.y = info.rotY || 0;
    }

    // --- GAMEPLAY STATE & CONTROLS ---
    const state = {
      hp: 100, maxHp: 100,
      fp: 100, maxFp: 100,
      stamina: 100, maxStamina: 100,
      flasks: 4,
      velY: 0,
      onGround: true,
      camYaw: 0,
      camPitch: 0.38,
      dodgeTimer: 0,
      dodgeDir: new THREE.Vector3(),
      attackTimer: 0,
      currentRegionId: '',
      dead: false
    };

    const keys = {};
    const projectiles = [];

    function showRegionBanner(reg) {
      const banner = document.getElementById('region-banner');
      document.getElementById('region-title').textContent = reg.name;
      document.getElementById('region-sub').textContent = reg.subtitle;
      banner.classList.add('show');
      scene.background.setHex(reg.skyColor);
      scene.fog.color.setHex(reg.fogColor);
      clearTimeout(banner._t);
      banner._t = setTimeout(() => banner.classList.remove('show'), 3600);
    }

    function showSoulBanner(text, color) {
      const b = document.getElementById('soul-banner');
      const t = document.getElementById('soul-banner-text');
      t.textContent = text;
      t.style.color = color;
      b.style.display = 'flex';
      setTimeout(() => { b.style.display = 'none'; }, 2800);
    }

    function performAttack() {
      if (state.dead || state.attackTimer > 0 || state.stamina < 15) return;
      state.stamina -= 15;
      state.attackTimer = 0.35;

      const forward = new THREE.Vector3(Math.sin(playerGroup.rotation.y), 0, Math.cos(playerGroup.rotation.y));

      if (heroClass === 'Mage' || heroClass === 'Ranger') {
        const proj = new THREE.Mesh(
          new THREE.SphereGeometry(heroClass === 'Mage' ? 0.55 : 0.35, 8, 8),
          new THREE.MeshBasicMaterial({ color: cloakHex })
        );
        proj.position.copy(playerGroup.position).add(new THREE.Vector3(0, 2, 0)).addScaledVector(forward, 1.5);
        scene.add(proj);
        projectiles.push({ mesh: proj, dir: forward.clone(), life: 1.4, dmg: heroClass === 'Mage' ? 42 : 34 });
      } else {
        // Knight Greatsword Cleave
        bosses.forEach(b => {
          if (!b.alive) return;
          if (playerGroup.position.distanceTo(b.group.position) < 9.5) {
            damageBoss(b, 48);
          }
        });
      }
    }

    function damageBoss(boss, amount) {
      boss.hp = Math.max(0, boss.hp - amount);
      if (boss.hp === 0 && boss.alive) {
        boss.alive = false;
        boss.group.visible = false;
        RPG.player.runes = (RPG.player.runes || 0) + 2500;
        document.getElementById('rune-val').textContent = RPG.player.runes;
        showSoulBanner('GREAT ENEMY FELLED', '#fde047');
      }
    }

    function performDodge() {
      if (state.dead || state.dodgeTimer > 0 || state.stamina < 20) return;
      state.stamina -= 20;
      state.dodgeTimer = 0.38;
      state.dodgeDir.set(Math.sin(playerGroup.rotation.y), 0, Math.cos(playerGroup.rotation.y));
    }

    function healWithFlask() {
      if (state.dead || state.flasks <= 0 || state.hp >= state.maxHp) return;
      state.flasks--;
      state.hp = Math.min(state.maxHp, state.hp + 55);
      document.getElementById('flask-count').textContent = state.flasks;
    }

    function restAtGrace(grace) {
      state.hp = state.maxHp;
      state.fp = state.maxFp;
      state.stamina = state.maxStamina;
      state.flasks = 4;
      document.getElementById('flask-count').textContent = state.flasks;
      bosses.forEach(b => {
        b.alive = true;
        b.hp = b.maxHp;
        b.group.visible = true;
        b.group.position.set(b.homeX, getTerrainHeight(b.homeX, b.homeZ), b.homeZ);
      });
      showSoulBanner('SITE OF GRACE DISCOVERED', '#fde68a');
    }

    // --- CONTINENT MAP RENDERER (MINIMAP + FULL FAST-TRAVEL MAP) ---
    function drawContinentMap(ctx, size, interactiveSpots) {
      ctx.clearRect(0, 0, size, size);
      // Math Sea Ocean Background
      ctx.fillStyle = '#1e3a5f';
      ctx.fillRect(0, 0, size, size);

      const toMap = (wx, wz) => ({
        x: ((wx + HALF_WORLD) / WORLD_SIZE) * size,
        y: ((wz + HALF_WORLD) / WORLD_SIZE) * size
      });

      // Draw Continent Landmass Silhouette
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size * 0.43, 0, Math.PI * 2);
      ctx.fillStyle = '#4d8042';
      ctx.fill();
      ctx.lineWidth = size * 0.015;
      ctx.strokeStyle = '#c2a878';
      ctx.stroke();

      // Draw 5 Distinct Colored Biome Zones matching Meluna
      const zoneColors = {
        ilyria: 'rgba(86, 148, 68, 0.85)',
        astraluna: 'rgba(219, 234, 254, 0.9)',
        tristalya: 'rgba(154, 78, 38, 0.88)',
        solaria: 'rgba(217, 155, 56, 0.88)',
        florian: 'rgba(34, 84, 45, 0.88)'
      };

      REGIONS.forEach(r => {
        const p = toMap(r.center.x, r.center.z);
        const rad = (r.radius / WORLD_SIZE) * size * 0.78;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fillStyle = zoneColors[r.id];
        ctx.fill();

        if (size > 200) {
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 14px Cinzel, Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillText(r.id.toUpperCase(), p.x, p.y - 12);
        }
      });

      // Draw Sites of Grace (Fast Travel Stars)
      graces.forEach(g => {
        const gp = toMap(g.x, g.z);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(gp.x, gp.y, size > 200 ? 7 : 3, 0, Math.PI * 2);
        ctx.fill();
        if (interactiveSpots) {
          interactiveSpots.push({ x: gp.x, y: gp.y, grace: g });
        }
      });

      // Draw Player Marker
      const pp = toMap(playerGroup.position.x, playerGroup.position.z);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, size > 200 ? 7 : 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    const minimapCanvas = document.getElementById('minimap-canvas');
    const minimapCtx = minimapCanvas.getContext('2d');
    const fullmapModal = document.getElementById('world-map-modal');
    const fullmapCanvas = document.getElementById('fullmap-canvas');
    const fullmapCtx = fullmapCanvas.getContext('2d');
    let fastTravelPins = [];

    function toggleWorldMap() {
      const open = fullmapModal.classList.toggle('open');
      if (open) {
        fastTravelPins = [];
        drawContinentMap(fullmapCtx, 680, fastTravelPins);
      }
    }

    fullmapCanvas.addEventListener('click', e => {
      const rect = fullmapCanvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * 680;
      const cy = ((e.clientY - rect.top) / rect.height) * 680;
      for (const pin of fastTravelPins) {
        if (Math.hypot(cx - pin.x, cy - pin.y) < 26) {
          playerGroup.position.set(pin.grace.x, pin.grace.y + 1, pin.grace.z + 6);
          fullmapModal.classList.remove('open');
          showRegionBanner(pin.grace.region);
          break;
        }
      }
    });

    document.getElementById('btn-open-map').addEventListener('click', toggleWorldMap);
    document.getElementById('minimap-wrap').addEventListener('click', toggleWorldMap);

    // Input Listeners
    const onKeyDown = e => {
      const k = e.key.toLowerCase();
      keys[k] = true;
      if (k === 'm' || (k === 'escape' && fullmapModal.classList.contains('open'))) toggleWorldMap();
      if (k === 'f') performAttack();
      if (k === 'shift') performDodge();
      if (k === 'r') healWithFlask();
      if (k === ' ') {
        if (state.onGround) { state.velY = 16; state.onGround = false; }
      }
      if (k === 'e') {
        for (const g of graces) {
          if (Math.hypot(playerGroup.position.x - g.x, playerGroup.position.z - g.z) < 8) {
            restAtGrace(g);
            break;
          }
        }
      }
    };
    const onKeyUp = e => { keys[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let isDragging = false, lastMouseX = 0, lastMouseY = 0;
    canvas.addEventListener('mousedown', e => {
      isDragging = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      if (e.button === 0) performAttack();
    });
    window.addEventListener('mouseup', () => { isDragging = false; });
    window.addEventListener('mousemove', e => {
      if (!isDragging) return;
      state.camYaw -= (e.clientX - lastMouseX) * 0.006;
      state.camPitch = Math.max(0.12, Math.min(1.15, state.camPitch + (e.clientY - lastMouseY) * 0.005));
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    });

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    // Exit World Cleanup
    let running = true;
    document.getElementById('btn-exit-world').addEventListener('click', () => {
      running = false;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      root.remove();
    });

    // --- MAIN SIMULATION LOOP ---
    let lastTime = performance.now();
    let netTick = 0;

    function animate(now) {
      if (!running) return;
      requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Animate Erdtree & Sites of Grace
      canopy.rotation.y += dt * 0.15;
      graces.forEach(g => { g.flame.rotation.y += dt * 2.5; });

      // Camera Orbit via Q / E
      if (keys['q']) state.camYaw += dt * 2.0;
      if (keys['e'] && !document.getElementById('interact-prompt').style.display.includes('block')) {
        state.camYaw -= dt * 2.0;
      }

      // Stamina Regen
      if (state.dodgeTimer <= 0 && state.attackTimer <= 0) {
        state.stamina = Math.min(state.maxStamina, state.stamina + 26 * dt);
      }

      // Movement & Dodge Physics
      if (!state.dead && !fullmapModal.classList.contains('open')) {
        let moveX = 0, moveZ = 0;
        if (keys['w'] || keys['arrowup']) moveZ -= 1;
        if (keys['s'] || keys['arrowdown']) moveZ += 1;
        if (keys['a'] || keys['arrowleft']) moveX -= 1;
        if (keys['d'] || keys['arrowright']) moveX += 1;

        if (state.dodgeTimer > 0) {
          state.dodgeTimer -= dt;
          playerGroup.position.addScaledVector(state.dodgeDir, 38 * dt);
          playerGroup.rotation.x = Math.sin((1 - state.dodgeTimer / 0.38) * Math.PI * 2);
        } else {
          playerGroup.rotation.x = 0;
          if (moveX !== 0 || moveZ !== 0) {
            const angle = Math.atan2(moveX, moveZ) + state.camYaw;
            playerGroup.rotation.y = angle;
            const speed = 24;
            playerGroup.position.x += Math.sin(angle) * speed * dt;
            playerGroup.position.z += Math.cos(angle) * speed * dt;
          }
        }

        // Clamp within Continent Shores
        const distFromCenter = Math.hypot(playerGroup.position.x, playerGroup.position.z);
        if (distFromCenter > 685) {
          const clampScale = 685 / distFromCenter;
          playerGroup.position.x *= clampScale;
          playerGroup.position.z *= clampScale;
        }

        // Gravity & Terrain Snap
        const groundY = getTerrainHeight(playerGroup.position.x, playerGroup.position.z);
        state.velY -= 38 * dt;
        playerGroup.position.y += state.velY * dt;
        if (playerGroup.position.y <= groundY) {
          playerGroup.position.y = groundY;
          state.velY = 0;
          state.onGround = true;
        }
      }

      // Weapon Swing Animation
      if (state.attackTimer > 0) {
        state.attackTimer -= dt;
        weaponPivot.rotation.x = Math.sin((1 - state.attackTimer / 0.35) * Math.PI) * 2.1;
      } else {
        weaponPivot.rotation.x = 0;
      }

      // Projectiles Update
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.life -= dt;
        p.mesh.position.addScaledVector(p.dir, 65 * dt);
        let hit = false;
        bosses.forEach(b => {
          if (b.alive && p.mesh.position.distanceTo(b.group.position.clone().add(new THREE.Vector3(0, 4, 0))) < 5.5) {
            damageBoss(b, p.dmg);
            hit = true;
          }
        });
        if (hit || p.life <= 0) {
          scene.remove(p.mesh);
          projectiles.splice(i, 1);
        }
      }

      // Region Detection
      const curReg = getRegionAt(playerGroup.position.x, playerGroup.position.z);
      if (curReg.id !== state.currentRegionId) {
        state.currentRegionId = curReg.id;
        showRegionBanner(curReg);
      }

      // Site of Grace Proximity Prompt
      const promptEl = document.getElementById('interact-prompt');
      let nearGrace = false;
      for (const g of graces) {
        if (Math.hypot(playerGroup.position.x - g.x, playerGroup.position.z - g.z) < 8) {
          nearGrace = true;
          break;
        }
      }
      promptEl.style.display = nearGrace ? 'block' : 'none';

      // Regional Boss AI & Boss Health Bar
      let activeBoss = null;
      bosses.forEach(b => {
        if (!b.alive) return;
        const dist = playerGroup.position.distanceTo(b.group.position);
        if (dist < 62) {
          activeBoss = b;
          b.group.lookAt(playerGroup.position.x, b.group.position.y, playerGroup.position.z);
          if (dist > 7.5) {
            const dir = new THREE.Vector3().subVectors(playerGroup.position, b.group.position).setY(0).normalize();
            b.group.position.addScaledVector(dir, 11 * dt);
            b.group.position.y = getTerrainHeight(b.group.position.x, b.group.position.z);
          } else {
            b.attackCooldown -= dt;
            if (b.attackCooldown <= 0) {
              b.attackCooldown = 1.6;
              if (state.dodgeTimer <= 0 && !state.dead) {
                state.hp = Math.max(0, state.hp - 24);
                if (state.hp === 0) {
                  state.dead = true;
                  showSoulBanner('YOU DIED', '#dc2626');
                  setTimeout(() => {
                    state.dead = false;
                    const nearest = graces.reduce((a, c) =>
                      playerGroup.position.distanceTo(new THREE.Vector3(c.x, 0, c.z)) <
                      playerGroup.position.distanceTo(new THREE.Vector3(a.x, 0, a.z)) ? c : a
                    );
                    playerGroup.position.set(nearest.x, nearest.y + 1, nearest.z + 6);
                    restAtGrace(nearest);
                  }, 2600);
                }
              }
            }
          }
        }
      });

      const bossHud = document.getElementById('boss-hud');
      if (activeBoss) {
        bossHud.style.display = 'block';
        document.getElementById('boss-name').textContent = activeBoss.region.bossName;
        document.getElementById('boss-bar-fill').style.width = `${(activeBoss.hp / activeBoss.maxHp) * 100}%`;
      } else {
        bossHud.style.display = 'none';
      }

      // Third-Person Follow Camera
      const camDist = 16;
      const camX = playerGroup.position.x + Math.sin(state.camYaw) * Math.cos(state.camPitch) * camDist;
      const camY = playerGroup.position.y + 4 + Math.sin(state.camPitch) * camDist;
      const camZ = playerGroup.position.z + Math.cos(state.camYaw) * Math.cos(state.camPitch) * camDist;
      camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.18);
      camera.lookAt(playerGroup.position.x, playerGroup.position.y + 2.5, playerGroup.position.z);

      // Update HUD Bars & Radar Minimap
      document.getElementById('hp-fill').style.width = `${(state.hp / state.maxHp) * 100}%`;
      document.getElementById('fp-fill').style.width = `${(state.fp / state.maxFp) * 100}%`;
      document.getElementById('st-fill').style.width = `${(state.stamina / state.maxStamina) * 100}%`;
      drawContinentMap(minimapCtx, 150, null);

      // Multiplayer Position Broadcast
      netTick += dt;
      if (netTick > 0.08 && RPG.network && typeof RPG.network.broadcast === 'function') {
        netTick = 0;
        RPG.network.broadcast({
          type: 'pos',
          x: playerGroup.position.x,
          z: playerGroup.position.z,
          rotY: playerGroup.rotation.y,
          heroClass
        });
      }

      renderer.render(scene, camera);
    }

    requestAnimationFrame(animate);
  }

  // Hook into Continue Game & Launch 3D World buttons cleanly
  function bindLaunchTriggers() {
    document.addEventListener('click', e => {
      const btn = e.target.closest('#tile-continue, #btn-launch-world, [data-action="launch"]');
      if (btn) {
        e.preventDefault();
        launchMelunaWorld();
      }
    });
  }

  RPG.hooks.launchWorld = launchMelunaWorld;
  RPG.hooks.onRemotePos = syncRemotePlayer;
  bindLaunchTriggers();
})();
