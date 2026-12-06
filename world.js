import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

(function initMelunaWorld() {
  if (window.__MELUNA_LOADED__) return;
  window.__MELUNA_LOADED__ = true;

  let active = false;
  let renderer, scene, camera, animId;
  let playerGroup, weaponMesh, cloakMesh;
  let keys = {};
  let camYaw = 0, camPitch = 0.38, camDist = 11;
  let isDragging = false, prevMouse = { x: 0, y: 0 };

  // RPG Stats
  const state = {
    hp: 100, maxHp: 100,
    stamina: 100, maxStamina: 100,
    flasks: 3, maxFlasks: 3,
    runes: 0,
    velY: 0, onGround: true,
    rollTimer: 0, rollDir: new THREE.Vector3(),
    attackTimer: 0, invulnTimer: 0,
    currentRegion: '',
    mapOpen: false
  };

  const projectiles = [];
  const bosses = [];
  const graces = [];
  const remotePlayers = new Map();
  let lastNetSync = 0;

  // 5 Regions matching Meluna Map (1600 x 1600 world: X from -800 to +800, Z from -800 to +800)
  const REGIONS = [
    {
      id: 'ilyria', name: 'ILYRIA — ROYAL HEARTLAND',
      x: 0, z: 0, radius: 340,
      sky: 0x1a2634, fog: 0x1f2e3d, ground: 0x3b6e3c,
      grace: { x: 0, z: 45, label: 'Ilyria Citadel Gate' },
      boss: { x: 0, z: -95, name: 'GODRICK OF THE HIGH CITADEL', hp: 320, maxHp: 320, color: 0xf59e0b, runes: 1500 }
    },
    {
      id: 'astraluna', name: 'ASTRALUNA — FROSTPEAK REACH',
      x: -360, z: -380, radius: 420,
      sky: 0x1e2c3d, fog: 0x2a3f54, ground: 0xdbeafe,
      grace: { x: -320, z: -310, label: 'Astraluna Frost Shrine' },
      boss: { x: -420, z: -440, name: 'BOREALIS, FROSTWYRM SENTINEL', hp: 420, maxHp: 420, color: 0x38bdf8, runes: 2500 }
    },
    {
      id: 'tristalya', name: 'TRISTALYA — CINDER BADLANDS',
      x: 380, z: -360, radius: 420,
      sky: 0x2b1410, fog: 0x3d1c14, ground: 0x7c3a24,
      grace: { x: 310, z: -290, label: 'Tristalya Ash Outpost' },
      boss: { x: 450, z: -430, name: 'IGNIS, LORD OF MOUNT IGNIS', hp: 500, maxHp: 500, color: 0xef4444, runes: 3500 }
    },
    {
      id: 'solaria', name: 'SOLARIA — SCORCHED DUNES',
      x: -340, z: 360, radius: 420,
      sky: 0x362814, fog: 0x4a371b, ground: 0xd4a348,
      grace: { x: -280, z: 290, label: 'Solaria Sun Oasis' },
      boss: { x: -410, z: 430, name: 'RADAHN OF THE TWIN CRATERS', hp: 460, maxHp: 460, color: 0xf97316, runes: 3000 }
    },
    {
      id: 'florian', name: 'FLORIAN — EMERALD WOODS',
      x: 360, z: 360, radius: 420,
      sky: 0x11261d, fog: 0x183629, ground: 0x245432,
      grace: { x: 290, z: 290, label: 'Florian Deepwood Sanctuary' },
      boss: { x: 420, z: 420, name: 'SYLVANUS, ANCIENT ROOT WARDEN', hp: 380, maxHp: 380, color: 0x10b981, runes: 2200 }
    }
  ];

  function getRegionAt(x, z) {
    if (Math.hypot(x, z) < 270) return REGIONS[0]; // Ilyria center
    if (x < 0 && z < 0) return REGIONS[1]; // Astraluna NW
    if (x >= 0 && z < 0) return REGIONS[2]; // Tristalya NE
    if (x < 0 && z >= 0) return REGIONS[3]; // Solaria SW
    return REGIONS[4]; // Florian SE
  }

  function injectStyles() {
    if (document.getElementById('meluna-styles')) return;
    const style = document.createElement('style');
    style.id = 'meluna-styles';
    style.textContent = `
      #meluna-root { position: fixed; inset: 0; z-index: 9999; background: #0b0f14; font-family: 'Cinzel', Georgia, serif; color: #f3e8d2; user-select: none; }
      #meluna-canvas { width: 100%; height: 100%; display: block; }
      .m-hud-top-left { position: fixed; top: 20px; left: 24px; pointer-events: none; z-index: 10001; }
      .m-player-title { font-size: 15px; letter-spacing: 1.5px; color: #f5d076; text-shadow: 0 2px 6px #000; margin-bottom: 6px; font-weight: 700; }
      .m-bar-wrap { width: 260px; height: 12px; background: rgba(10,12,16,0.85); border: 1px solid #6b5328; margin-bottom: 6px; padding: 1px; box-shadow: 0 2px 8px rgba(0,0,0,0.7); }
      .m-bar-hp { height: 100%; width: 100%; background: linear-gradient(90deg, #7f1d1d, #dc2626); transition: width 0.12s; }
      .m-bar-stam { height: 100%; width: 100%; background: linear-gradient(90deg, #14532d, #22c55e); transition: width 0.08s; }
      .m-flask-row { display: flex; gap: 12px; align-items: center; margin-top: 6px; font-size: 13px; color: #e5d5b5; text-shadow: 0 1px 4px #000; }
      .m-hud-top-right { position: fixed; top: 20px; right: 24px; display: flex; gap: 10px; align-items: center; z-index: 10001; }
      .m-btn { background: rgba(18, 22, 29, 0.9); border: 1px solid #b48a3e; color: #f5d076; padding: 8px 14px; font-family: inherit; font-size: 12px; letter-spacing: 1px; cursor: pointer; text-transform: uppercase; transition: 0.15s; }
      .m-btn:hover { background: #b48a3e; color: #0d1117; }
      .m-runes { background: rgba(12, 15, 20, 0.88); border: 1px solid #6b5328; padding: 8px 14px; font-size: 13px; color: #fde68a; letter-spacing: 1px; }
      .m-banner { position: fixed; top: 22%; left: 50%; transform: translate(-50%, -50%); text-align: center; pointer-events: none; opacity: 0; transition: opacity 0.6s ease; z-index: 10002; width: 100%; background: linear-gradient(90deg, transparent, rgba(0,0,0,0.72), transparent); padding: 18px 0; border-top: 1px solid rgba(212,175,55,0.35); border-bottom: 1px solid rgba(212,175,55,0.35); }
      .m-banner.show { opacity: 1; }
      .m-banner-title { font-size: 32px; letter-spacing: 6px; color: #f5d076; text-shadow: 0 0 18px rgba(245, 158, 11, 0.65); }
      .m-banner-sub { font-size: 13px; letter-spacing: 3px; color: #cbd5e1; margin-top: 4px; }
      .m-boss-hud { position: fixed; bottom: 64px; left: 50%; transform: translateX(-50%); width: min(680px, 90vw); display: none; z-index: 10001; pointer-events: none; }
      .m-boss-name { font-size: 15px; letter-spacing: 2px; color: #f3e8d2; text-shadow: 0 2px 6px #000; margin-bottom: 5px; }
      .m-boss-bar-bg { width: 100%; height: 14px; background: rgba(10, 10, 12, 0.9); border: 1px solid #9a7b3c; padding: 2px; }
      .m-boss-bar-fill { height: 100%; width: 100%; background: linear-gradient(90deg, #991b1b, #ef4444); transition: width 0.1s; }
      .m-prompt { position: fixed; bottom: 26%; left: 50%; transform: translateX(-50%); background: rgba(12,15,20,0.92); border: 1px solid #d4af37; padding: 8px 20px; font-size: 13px; letter-spacing: 1.5px; color: #fde68a; display: none; z-index: 10001; }
      .m-controls { position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%); background: rgba(10,13,18,0.8); border: 1px solid #334155; padding: 6px 16px; border-radius: 99px; font-family: sans-serif; font-size: 12px; color: #94a3b8; white-space: nowrap; z-index: 10001; }
      #meluna-map-modal { position: fixed; inset: 0; background: rgba(5, 8, 12, 0.88); display: none; flex-direction: column; align-items: center; justify-content: center; z-index: 10005; }
      .m-map-card { background: #141920; border: 2px solid #b48a3e; padding: 20px; max-width: 620px; width: 92vw; text-align: center; box-shadow: 0 20px 50px #000; }
      .m-map-canvas { width: 100%; aspect-ratio: 1 / 1; max-height: 460px; background: #1c2d3d; border: 1px solid #6b5328; margin: 12px 0; cursor: pointer; }
      .m-nameplate { position: fixed; transform: translate(-50%, -100%); background: rgba(10,12,16,0.75); border: 1px solid #6b5328; padding: 2px 8px; font-size: 11px; color: #fde68a; pointer-events: none; white-space: nowrap; z-index: 10000; }
    `;
    document.head.appendChild(style);
  }

  function showBanner(title, sub = '', color = '#f5d076') {
    const el = document.getElementById('m-banner');
    if (!el) return;
    const tEl = el.querySelector('.m-banner-title');
    tEl.textContent = title;
    tEl.style.color = color;
    el.querySelector('.m-banner-sub').textContent = sub;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  function getPlayerInfo() {
    const nameInput = document.getElementById('player-name') || document.getElementById('hero-name-input');
    const name = (window.RPG?.player?.name) || (nameInput && nameInput.value.trim()) || 'Tarnished';
    const cls = (window.RPG?.player?.class) || 'Knight';
    return { name, cls };
  }

  function buildHeroMesh(cls) {
    const group = new THREE.Group();
    const classColors = { Knight: 0xd97706, Mage: 0x2563eb, Ranger: 0x059669 };
    const cloakColor = classColors[cls] || 0xd97706;

    // Armored Torso
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.5, 1.35, 10),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 })
    );
    body.position.y = 0.95;
    group.add(body);

    // Flowing Class Cloak
    cloakMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.68, 1.45, 8, 1, true),
      new THREE.MeshStandardMaterial({ color: cloakColor, side: THREE.DoubleSide, roughness: 0.85 })
    );
    cloakMesh.position.set(0, 0.88, -0.08);
    group.add(cloakMesh);

    // Helm & Glowing Visor
    const helm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.35, 0.52, 10),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.25 })
    );
    helm.position.y = 1.88;
    group.add(helm);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.08, 0.36),
      new THREE.MeshBasicMaterial({ color: 0xfde68a })
    );
    visor.position.set(0, 1.88, 0.18);
    group.add(visor);

    // Class Weapon
    weaponMesh = new THREE.Group();
    if (cls === 'Mage') {
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.1, 6), new THREE.MeshStandardMaterial({ color: 0x5c3a21 }));
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      orb.position.y = 1.1;
      weaponMesh.add(staff, orb);
    } else if (cls === 'Ranger') {
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.04, 6, 14, Math.PI), new THREE.MeshStandardMaterial({ color: 0x78350f }));
      bow.rotation.z = -Math.PI / 2;
      weaponMesh.add(bow);
    } else {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 0.05), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }));
      blade.position.y = 0.8;
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.12), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
      weaponMesh.add(blade, guard);
    }
    weaponMesh.position.set(0.58, 1.15, 0.25);
    weaponMesh.rotation.x = 0.4;
    group.add(weaponMesh);

    return group;
  }

  function buildMelunaEnvironment() {
    // Ocean / Math Sea base
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(3600, 3600),
      new THREE.MeshStandardMaterial({ color: 0x153247, roughness: 0.4, metalness: 0.3 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -1.2;
    scene.add(sea);

    // 5 Biome Grounds
    REGIONS.forEach(reg => {
      const geo = new THREE.CylinderGeometry(reg.radius, reg.radius + 25, 2.2, 32);
      const mat = new THREE.MeshStandardMaterial({ color: reg.ground, roughness: 0.9 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(reg.x, reg.id === 'ilyria' ? -0.95 : -1.0, reg.z);
      scene.add(mesh);
    });

    // Golden Cobblestone Roads connecting Ilyria to the 4 outer realms
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x8c7a5b, roughness: 0.95 });
    [
      { x: -180, z: -190, rot: Math.PI / 4, len: 520 },
      { x: 190, z: -180, rot: -Math.PI / 4, len: 520 },
      { x: -170, z: 180, rot: -Math.PI / 4, len: 500 },
      { x: 180, z: 180, rot: Math.PI / 4, len: 500 }
    ].forEach(r => {
      const road = new THREE.Mesh(new THREE.BoxGeometry(16, 0.25, r.len), roadMat);
      road.position.set(r.x, 0.05, r.z);
      road.rotation.y = r.rot;
      scene.add(road);
    });

    // ILYRIA ROYAL CITADEL & GLOWING ERDTREE
    const citadelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 });
    const keep = new THREE.Mesh(new THREE.BoxGeometry(56, 38, 44), citadelMat);
    keep.position.set(0, 19, -135);
    scene.add(keep);

    [[-32, -135, 48], [32, -135, 48], [-22, -110, 34], [22, -110, 34]].forEach(([tx, tz, th]) => {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(7, 8, th, 12), citadelMat);
      tower.position.set(tx, th / 2, tz);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(8.5, 16, 12), roofMat);
      spire.position.set(tx, th + 8, tz);
      scene.add(tower, spire);
    });

    // Towering Golden Erdtree behind Citadel
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(9, 16, 150, 12),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    trunk.position.set(0, 75, -215);
    const canopy = new THREE.Mesh(
      new THREE.DodecahedronGeometry(68, 1),
      new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.85 })
    );
    canopy.position.set(0, 155, -215);
    scene.add(trunk, canopy);

    // TRISTALYA MOUNT IGNIS VOLCANO (NE) & SOLARIA TWIN VOLCANOES (SW)
    [
      { x: 520, z: -500, r: 120, h: 115 },
      { x: -460, z: 500, r: 85, h: 78 },
      { x: -320, z: 530, r: 70, h: 62 }
    ].forEach(v => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(v.r, v.h, 16, 1, true),
        new THREE.MeshStandardMaterial({ color: 0x3b231c, roughness: 0.95, side: THREE.DoubleSide })
      );
      cone.position.set(v.x, v.h / 2, v.z);
      const lava = new THREE.Mesh(
        new THREE.CircleGeometry(v.r * 0.28, 16),
        new THREE.MeshBasicMaterial({ color: 0xff4500 })
      );
      lava.rotation.x = -Math.PI / 2;
      lava.position.set(v.x, v.h * 0.88, v.z);
      scene.add(cone, lava);
    });

    // INSTANCED TREES & MOUNTAINS (Fast 3-draw-call rendering across 1600x1600 map)
    const dummy = new THREE.Object3D();

    // 1. Pine & Forest Trees (Florian + Astraluna + Ilyria)
    const treeCount = 450;
    const treeInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(3.2, 11, 7),
      new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.85 }),
      treeCount
    );
    let tIdx = 0;
    for (let i = 0; i < treeCount; i++) {
      const rx = (Math.random() - 0.5) * 1350;
      const rz = (Math.random() - 0.5) * 1350;
      if (Math.hypot(rx, rz) < 130) continue; // keep Citadel clear
      if (rx < -100 && rz > 100) continue; // keep Solaria desert sparse
      dummy.position.set(rx, 5.5, rz);
      const s = 0.8 + Math.random() * 1.1;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      treeInst.setMatrixAt(tIdx++, dummy.matrix);
    }
    treeInst.count = tIdx;
    scene.add(treeInst);

    // 2. Astraluna Snow Peaks & Eastern Mountain Ridge
    const peakCount = 110;
    const peakInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(28, 68, 6),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8 }),
      peakCount
    );
    let pIdx = 0;
    for (let i = 0; i < peakCount; i++) {
      const isNorth = i < 75;
      const px = isNorth ? -720 + Math.random() * 1100 : 540 + Math.random() * 180;
      const pz = isNorth ? -720 + Math.random() * 240 : -150 + Math.random() * 750;
      dummy.position.set(px, 30, pz);
      const s = 0.7 + Math.random() * 1.1;
      dummy.scale.set(s, s * (0.9 + Math.random() * 0.6), s);
      dummy.updateMatrix();
      peakInst.setMatrixAt(pIdx++, dummy.matrix);
    }
    peakInst.count = pIdx;
    scene.add(peakInst);

    // Sites of Grace & Regional Bosses
    REGIONS.forEach(reg => {
      // Site of Grace
      const graceGroup = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 0.3, 12), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
      flame.position.y = 1.2;
      const light = new THREE.PointLight(0xfbbf24, 3, 22);
      light.position.y = 2;
      graceGroup.add(base, flame, light);
      graceGroup.position.set(reg.grace.x, 0, reg.grace.z);
      scene.add(graceGroup);
      graces.push({ ...reg.grace, region: reg.name, flame });

      // Regional Boss
      const b = reg.boss;
      const bossGroup = new THREE.Group();
      const bBody = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 1.8, 4.4, 10),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 })
      );
      bBody.position.y = 2.2;
      const bCrown = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), new THREE.MeshBasicMaterial({ color: b.color }));
      bCrown.position.y = 5.1;
      const bWeapon = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 0.25), new THREE.MeshStandardMaterial({ color: b.color, emissive: b.color, emissiveIntensity: 0.4 }));
      bWeapon.position.set(2.1, 2.8, 0.5);
      bossGroup.add(bBody, bCrown, bWeapon);
      bossGroup.position.set(b.x, 0, b.z);
      scene.add(bossGroup);

      bosses.push({
        ...b,
        homeX: b.x, homeZ: b.z,
        mesh: bossGroup,
        weapon: bWeapon,
        alive: true,
        attackCd: 0
      });
    });
  }

  function renderWorldMap() {
    const canvas = document.getElementById('m-map-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width = 500;
    const H = canvas.height = 500;

    // Math Sea background
    ctx.fillStyle = '#1b364d';
    ctx.fillRect(0, 0, W, H);

    const toMap = (wx, wz) => ({
      mx: ((wx + 800) / 1600) * W,
      my: ((wz + 800) / 1600) * H
    });

    // Draw 5 Regions
    const palette = {
      astraluna: '#cbd5e1',
      tristalya: '#9a472a',
      solaria: '#d9a441',
      florian: '#2d6a4f',
      ilyria: '#528f44'
    };

    REGIONS.forEach(r => {
      const p = toMap(r.x, r.z);
      ctx.beginPath();
      ctx.arc(p.mx, p.my, (r.radius / 1600) * W, 0, Math.PI * 2);
      ctx.fillStyle = palette[r.id];
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#3b2f1e';
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 12px Georgia';
      ctx.textAlign = 'center';
      ctx.fillText(r.id.toUpperCase(), p.mx, p.my - 14);
    });

    // Draw Sites of Grace (Clickable Fast Travel)
    graces.forEach(g => {
      const p = toMap(g.x, g.z);
      ctx.beginPath();
      ctx.arc(p.mx, p.my, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Draw Active Bosses (Red Skulls/Diamonds)
    bosses.forEach(b => {
      if (!b.alive) return;
      const p = toMap(b.mesh.position.x, b.mesh.position.z);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(p.mx - 5, p.my - 5, 10, 10);
    });

    // Draw Player Marker
    if (playerGroup) {
      const pp = toMap(playerGroup.position.x, playerGroup.position.z);
      ctx.beginPath();
      ctx.arc(pp.mx, pp.my, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function performAttack() {
    if (state.attackTimer > 0 || state.stamina < 15) return;
    state.stamina -= 15;
    state.attackTimer = 0.42;

    const { cls } = getPlayerInfo();
    const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), playerGroup.rotation.y);

    if (cls === 'Mage' || cls === 'Ranger') {
      const projColor = cls === 'Mage' ? 0x38bdf8 : 0x34d399;
      const proj = new THREE.Mesh(
        new THREE.SphereGeometry(cls === 'Mage' ? 0.35 : 0.2, 8, 8),
        new THREE.MeshBasicMaterial({ color: projColor })
      );
      proj.position.copy(playerGroup.position).add(new THREE.Vector3(0, 1.3, 0)).addScaledVector(forward, 1.2);
      scene.add(proj);
      projectiles.push({ mesh: proj, vel: forward.clone().multiplyScalar(48), dmg: cls === 'Mage' ? 45 : 38, life: 1.5 });
    } else {
      // Knight Greatsword Cleave
      bosses.forEach(b => {
        if (!b.alive) return;
        const dist = playerGroup.position.distanceTo(b.mesh.position);
        if (dist < 6.5) {
          damageBoss(b, 55);
        }
      });
    }
  }

  function damageBoss(b, amount) {
    b.hp = Math.max(0, b.hp - amount);
    if (b.hp === 0 && b.alive) {
      b.alive = false;
      b.mesh.visible = false;
      state.runes += b.runes;
      document.getElementById('m-runes-val').textContent = state.runes;
      showBanner('GREAT ENEMY FELLED', `+${b.runes} RUNES ACQUIRED`, '#f5d076');
    }
  }

  function launchWorld() {
    if (active) return;
    active = true;
    injectStyles();

    const { name, cls } = getPlayerInfo();

    const root = document.createElement('div');
    root.id = 'meluna-root';
    root.innerHTML = `
      <canvas id="meluna-canvas"></canvas>
      <div class="m-hud-top-left">
        <div class="m-player-title">${name} • ${cls}</div>
        <div class="m-bar-wrap"><div class="m-bar-hp" id="m-hp-bar"></div></div>
        <div class="m-bar-wrap"><div class="m-bar-stam" id="m-stam-bar"></div></div>
        <div class="m-flask-row">
          <span>🧪 Crimson Flasks: <strong id="m-flask-val">3</strong> [R]</span>
        </div>
      </div>
      <div class="m-hud-top-right">
        <div class="m-runes">✦ RUNES: <strong id="m-runes-val">0</strong></div>
        <button class="m-btn" id="m-open-map-btn">Map [M]</button>
        <button class="m-btn" id="m-exit-btn">Menu</button>
      </div>
      <div class="m-banner" id="m-banner">
        <div class="m-banner-title">ILYRIA</div>
        <div class="m-banner-sub">ROYAL HEARTLAND OF MELUNA</div>
      </div>
      <div class="m-boss-hud" id="m-boss-hud">
        <div class="m-boss-name" id="m-boss-name">BOSS</div>
        <div class="m-boss-bar-bg"><div class="m-boss-bar-fill" id="m-boss-fill"></div></div>
      </div>
      <div class="m-prompt" id="m-prompt">Press [E] to Rest at Site of Grace</div>
      <div class="m-controls">WASD Move • Drag Mouse / Q-E Camera • Space Jump • Shift Dodge Roll • Click / F Attack • R Heal • M Map</div>
      <div id="meluna-map-modal">
        <div class="m-map-card">
          <div style="font-size:20px; letter-spacing:3px; color:#f5d076;">CONTINENT OF MELUNA</div>
          <div style="font-size:12px; color:#94a3b8; margin-top:4px;">Click any Gold Site of Grace to Fast Travel</div>
          <canvas id="m-map-canvas" class="m-map-canvas"></canvas>
          <button class="m-btn" id="m-close-map-btn">Close Map [M]</button>
        </div>
      </div>
    `;
    document.body.appendChild(root);

    const canvas = document.getElementById('meluna-canvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a2634);
    scene.fog = new THREE.FogExp2(0x1f2e3d, 0.0028);

    camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.5, 1100);

    // Lighting
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.65));
    const sun = new THREE.DirectionalLight(0xfef3c7, 1.6);
    sun.position.set(180, 320, 140);
    scene.add(sun);

    buildMelunaEnvironment();

    playerGroup = buildHeroMesh(cls);
    playerGroup.position.set(0, 0, 55); // Spawn right in front of Ilyria Grace & Citadel
    scene.add(playerGroup);

    // Event Listeners
    const onKeyDown = e => {
      keys[e.code] = true;
      if (e.code === 'KeyM') toggleMap();
      if (e.code === 'KeyF') performAttack();
      if (e.code === 'KeyR') {
        if (state.flasks > 0 && state.hp < state.maxHp) {
          state.flasks--;
          state.hp = Math.min(state.maxHp, state.hp + 55);
          document.getElementById('m-flask-val').textContent = state.flasks;
        }
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        if (state.rollTimer <= 0 && state.stamina >= 20) {
          state.stamina -= 20;
          state.rollTimer = 0.36;
          state.invulnTimer = 0.42;
          state.rollDir.set(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), playerGroup.rotation.y);
        }
      }
      if (e.code === 'KeyE') {
        graces.forEach(g => {
          if (Math.hypot(playerGroup.position.x - g.x, playerGroup.position.z - g.z) < 6) {
            state.hp = state.maxHp;
            state.stamina = state.maxStamina;
            state.flasks = state.maxFlasks;
            document.getElementById('m-flask-val').textContent = state.flasks;
            bosses.forEach(b => { b.alive = true; b.hp = b.maxHp; b.mesh.visible = true; b.mesh.position.set(b.homeX, 0, b.homeZ); });
            showBanner('SITE OF GRACE RESTORED', g.label.toUpperCase(), '#fbbf24');
          }
        });
      }
    };
    const onKeyUp = e => { keys[e.code] = false; };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    canvas.addEventListener('mousedown', e => {
      if (e.button === 0) performAttack();
      isDragging = true;
      prevMouse = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('mouseup', () => { isDragging = false; });
    window.addEventListener('mousemove', e => {
      if (!isDragging) return;
      camYaw -= (e.clientX - prevMouse.x) * 0.006;
      camPitch = Math.max(0.12, Math.min(1.15, camPitch + (e.clientY - prevMouse.y) * 0.005));
      prevMouse = { x: e.clientX, y: e.clientY };
    });

    function toggleMap() {
      state.mapOpen = !state.mapOpen;
      const modal = document.getElementById('meluna-map-modal');
      modal.style.display = state.mapOpen ? 'flex' : 'none';
      if (state.mapOpen) renderWorldMap();
    }

    document.getElementById('m-open-map-btn').addEventListener('click', toggleMap);
    document.getElementById('m-close-map-btn').addEventListener('click', toggleMap);

    // Click Grace on Map to Fast Travel
    document.getElementById('m-map-canvas').addEventListener('click', e => {
      const rect = e.target.getBoundingClientRect();
      const clickX = ((e.clientX - rect.left) / rect.width) * 1600 - 800;
      const clickZ = ((e.clientY - rect.top) / rect.height) * 1600 - 800;

      for (const g of graces) {
        if (Math.hypot(clickX - g.x, clickZ - g.z) < 85) {
          playerGroup.position.set(g.x, 0, g.z + 5);
          toggleMap();
          showBanner('FAST TRAVELED', g.label.toUpperCase(), '#38bdf8');
          break;
        }
      }
    });

    document.getElementById('m-exit-btn').addEventListener('click', () => {
      active = false;
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      remotePlayers.forEach(rp => rp.label?.remove());
      remotePlayers.clear();
      root.remove();
    });

    window.addEventListener('resize', () => {
      if (!active) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Main Game Loop
    let lastTime = performance.now();
    function loop(now) {
      if (!active) return;
      animId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Camera keyboard orbit
      if (keys['KeyQ']) camYaw += 1.8 * dt;
      if (keys['KeyE']) camYaw -= 1.8 * dt;

      // Movement
      const move = new THREE.Vector3();
      if (keys['KeyW'] || keys['ArrowUp']) move.z -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) move.z += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) move.x -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) move.x += 1;

      if (state.rollTimer > 0) {
        state.rollTimer -= dt;
        playerGroup.position.addScaledVector(state.rollDir, 28 * dt);
        playerGroup.rotation.x = (1 - state.rollTimer / 0.36) * Math.PI * 2;
      } else {
        playerGroup.rotation.x = 0;
        if (move.lengthSq() > 0 && !state.mapOpen) {
          move.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), camYaw);
          const speed = 18;
          playerGroup.position.addScaledVector(move, speed * dt);
          const targetRot = Math.atan2(move.x, move.z);
          playerGroup.rotation.y = targetRot;
        }
      }

      // Clamp to Meluna continent bounds
      playerGroup.position.x = Math.max(-760, Math.min(760, playerGroup.position.x));
      playerGroup.position.z = Math.max(-760, Math.min(760, playerGroup.position.z));

      // Jump & Gravity
      if (keys['Space'] && state.onGround && !state.mapOpen) {
        state.velY = 16;
        state.onGround = false;
      }
      state.velY -= 42 * dt;
      playerGroup.position.y += state.velY * dt;
      if (playerGroup.position.y <= 0) {
        playerGroup.position.y = 0;
        state.velY = 0;
        state.onGround = true;
      }

      // Timers & Stamina Regen
      if (state.invulnTimer > 0) state.invulnTimer -= dt;
      if (state.attackTimer > 0) {
        state.attackTimer -= dt;
        weaponMesh.rotation.x = 0.4 + Math.sin((1 - state.attackTimer / 0.42) * Math.PI) * 1.9;
      } else {
        weaponMesh.rotation.x = 0.4;
      }
      state.stamina = Math.min(state.maxStamina, state.stamina + 24 * dt);

      // Update HUD bars
      document.getElementById('m-hp-bar').style.width = `${(state.hp / state.maxHp) * 100}%`;
      document.getElementById('m-stam-bar').style.width = `${(state.stamina / state.maxStamina) * 100}%`;

      // Region Detection & Atmosphere Shift
      const reg = getRegionAt(playerGroup.position.x, playerGroup.position.z);
      if (reg.id !== state.currentRegion) {
        state.currentRegion = reg.id;
        scene.background.setHex(reg.sky);
        scene.fog.color.setHex(reg.fog);
        const [title, sub] = reg.name.split(' — ');
        showBanner(title, sub || 'MELUNA REALM');
      }

      // Grace Prompt
      const nearGrace = graces.some(g => Math.hypot(playerGroup.position.x - g.x, playerGroup.position.z - g.z) < 6);
      document.getElementById('m-prompt').style.display = nearGrace ? 'block' : 'none';
      graces.forEach(g => { g.flame.rotation.y += 2 * dt; });

      // Projectiles
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.life -= dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        let hit = false;
        bosses.forEach(b => {
          if (b.alive && p.mesh.position.distanceTo(b.mesh.position) < 4.5) {
            damageBoss(b, p.dmg);
            hit = true;
          }
        });
        if (hit || p.life <= 0) {
          scene.remove(p.mesh);
          projectiles.splice(i, 1);
        }
      }

      // Boss AI & Bottom Boss Bar
      let activeBoss = null;
      bosses.forEach(b => {
        if (!b.alive) return;
        const dist = playerGroup.position.distanceTo(b.mesh.position);
        if (dist < 65) {
          activeBoss = b;
          const dir = new THREE.Vector3().subVectors(playerGroup.position, b.mesh.position);
          dir.y = 0;
          if (dir.length() > 4.2) {
            dir.normalize();
            b.mesh.position.addScaledVector(dir, 9.5 * dt);
            b.mesh.rotation.y = Math.atan2(dir.x, dir.z);
          } else if (b.attackCd <= 0) {
            b.attackCd = 1.6;
            if (state.invulnTimer <= 0) {
              state.hp = Math.max(0, state.hp - 22);
              if (state.hp === 0) {
                showBanner('YOU DIED', 'RETURNING TO LAST SITE OF GRACE', '#dc2626');
                state.hp = state.maxHp;
                state.flasks = state.maxFlasks;
                document.getElementById('m-flask-val').textContent = state.flasks;
                playerGroup.position.set(0, 0, 55);
              }
            }
          }
        }
        if (b.attackCd > 0) b.attackCd -= dt;
      });

      const bossHud = document.getElementById('m-boss-hud');
      if (activeBoss) {
        bossHud.style.display = 'block';
        document.getElementById('m-boss-name').textContent = activeBoss.name;
        document.getElementById('m-boss-fill').style.width = `${(activeBoss.hp / activeBoss.maxHp) * 100}%`;
      } else {
        bossHud.style.display = 'none';
      }

      // Third-person Camera Follow
      const camOffset = new THREE.Vector3(
        Math.sin(camYaw) * Math.cos(camPitch) * camDist,
        Math.sin(camPitch) * camDist + 2.2,
        Math.cos(camYaw) * Math.cos(camPitch) * camDist
      );
      camera.position.copy(playerGroup.position).add(camOffset);
      camera.lookAt(playerGroup.position.x, playerGroup.position.y + 1.8, playerGroup.position.z);

      // Broadcast Position to Multiplayer Peers if connected
      if (window.RPG?.network?.broadcast && now - lastNetSync > 65) {
        lastNetSync = now;
        window.RPG.network.broadcast({
          type: 'pos',
          x: playerGroup.position.x,
          y: playerGroup.position.y,
          z: playerGroup.position.z,
          ry: playerGroup.rotation.y,
          name,
          cls
        });
      }

      renderer.render(scene, camera);
    }
    loop(performance.now());
  }

  // Hook into Continue Game & Launch 3D World buttons reliably
  function bindLaunchTriggers() {
    document.addEventListener('click', e => {
      const target = e.target.closest('#tile-continue, #btn-launch-world, [data-action="continue"]');
      if (target) {
        e.preventDefault();
        launchWorld();
      }
    });
    if (window.RPG) {
      window.RPG.launchWorld = launchWorld;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindLaunchTriggers);
  } else {
    bindLaunchTriggers();
  }
})();
