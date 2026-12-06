import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

(function () {
  if (window.__MELUNA_WORLD_LOADED__) return;
  window.__MELUNA_WORLD_LOADED__ = true;

  let activeCleanup = null;

  function showBanner(text, color = '#f59e0b', sub = '') {
    let banner = document.getElementById('meluna-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'meluna-banner';
      banner.style.cssText = [
        'position:fixed', 'top:22%', 'left:50%', 'transform:translate(-50%,-50%)',
        'z-index:10050', 'pointer-events:none', 'text-align:center',
        'padding:14px 48px', 'background:linear-gradient(90deg,transparent,rgba(8,10,14,0.92),transparent)',
        'font-family:Cinzel,Georgia,serif', 'letter-spacing:4px', 'text-transform:uppercase',
        'transition:opacity 0.4s ease', 'opacity:0'
      ].join(';');
      document.body.appendChild(banner);
    }
    banner.innerHTML =
      '<div style="font-size:28px;font-weight:700;color:' + color + ';text-shadow:0 0 18px rgba(0,0,0,0.9);">' + text + '</div>' +
      (sub ? '<div style="font-size:13px;color:#d6d3d1;margin-top:4px;letter-spacing:2px;">' + sub + '</div>' : '');
    banner.style.opacity = '1';
    clearTimeout(banner._t);
    banner._t = setTimeout(() => { banner.style.opacity = '0'; }, 2600);
  }

  function createArmoredHero(heroClass, isBoss = false, scale = 1, bossColor = 0xf59e0b) {
    const group = new THREE.Group();
    const primaryColor = isBoss
      ? bossColor
      : (heroClass === 'Mage' ? 0x3b82f6 : heroClass === 'Ranger' ? 0x10b981 : 0x94a3b8);
    const capeColor = isBoss
      ? 0x7f1d1d
      : (heroClass === 'Mage' ? 0x1e3a8a : heroClass === 'Ranger' ? 0x064e3b : 0x991b1b);

    const armorMat = new THREE.MeshStandardMaterial({ color: primaryColor, metalness: 0.65, roughness: 0.3 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.35 });
    const capeMat = new THREE.MeshStandardMaterial({ color: capeColor, roughness: 0.85, side: THREE.DoubleSide });
    const glowMat = new THREE.MeshBasicMaterial({ color: isBoss ? 0xef4444 : 0xfbbf24 });

    // Legs
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.75, 0.28), darkSteel);
    leftLeg.position.set(-0.2, 0.38, 0);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.75, 0.28), darkSteel);
    rightLeg.position.set(0.2, 0.38, 0);
    group.add(leftLeg, rightLeg);

    // Torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.85, 8), armorMat);
    torso.position.y = 1.15;
    group.add(torso);

    // Pauldrons
    const leftShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), armorMat);
    leftShoulder.position.set(-0.46, 1.45, 0);
    const rightShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), armorMat);
    rightShoulder.position.set(0.46, 1.45, 0);
    group.add(leftShoulder, rightShoulder);

    // Cape
    const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.25), capeMat);
    cape.position.set(0, 0.95, -0.34);
    cape.rotation.x = 0.18;
    group.add(cape);

    // Helmet / Head
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.42, 8), armorMat);
    head.position.y = 1.82;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.12), glowMat);
    visor.position.set(0, 1.84, 0.22);
    group.add(head, visor);

    // Crown or Horns
    if (isBoss) {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.18, 6), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 }));
      crown.position.y = 2.08;
      group.add(crown);
    } else if (heroClass === 'Mage') {
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.75, 10), capeMat);
      hat.position.y = 2.25;
      group.add(hat);
    } else {
      const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.35, 6), darkSteel);
      hornL.position.set(-0.24, 2.08, 0);
      hornL.rotation.z = 0.35;
      const hornR = hornL.clone();
      hornR.position.x = 0.24;
      hornR.rotation.z = -0.35;
      group.add(hornL, hornR);
    }

    // Weapon Arm
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.55, 1.35, 0.1);
    if (isBoss) {
      const axeShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 6), darkSteel);
      axeShaft.position.set(0, 0.4, 0.4);
      axeShaft.rotation.x = Math.PI / 3;
      const axeBlade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.55), glowMat);
      axeBlade.position.set(0, 0.9, 0.85);
      weaponPivot.add(axeShaft, axeBlade);
    } else if (heroClass === 'Mage') {
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 6), darkSteel);
      staff.position.set(0, 0.3, 0.25);
      staff.rotation.x = 0.25;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      orb.position.set(0, 1.25, 0.48);
      weaponPivot.add(staff, orb);
    } else if (heroClass === 'Ranger') {
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 6, 14, Math.PI), darkSteel);
      bow.position.set(0, 0.1, 0.35);
      bow.rotation.y = Math.PI / 2;
      weaponPivot.add(bow);
    } else {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.55, 0.04), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 }));
      blade.position.set(0, 0.65, 0.35);
      blade.rotation.x = 0.35;
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.1), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
      guard.position.set(0, 0.05, 0.15);
      weaponPivot.add(blade, guard);
    }
    group.add(weaponPivot);

    // Aura ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.82, 24),
      new THREE.MeshBasicMaterial({ color: isBoss ? bossColor : primaryColor, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    group.add(ring);

    group.scale.setScalar(scale);
    group.userData.animParts = { leftLeg, rightLeg, weaponPivot, cape };
    return group;
  }

  function launchMelunaWorld() {
    try {
      if (activeCleanup) {
        activeCleanup();
        activeCleanup = null;
      }

      const rpg = window.RPG || {};
      const playerName = (rpg.player && rpg.player.name) || 'Tarnished';
      const playerClass = (rpg.player && rpg.player.heroClass) || 'Knight';

      // Hide menu overlays cleanly without breaking DOM
      const menuRoot = document.querySelector('.menu-shell, #main-menu, .bento-grid')?.parentElement || document.querySelector('.menu-shell');
      if (menuRoot) menuRoot.style.display = 'none';
      document.querySelectorAll('.modal-backdrop').forEach(m => { m.style.display = 'none'; });
      const bgCanvas = document.getElementById('bg-canvas');
      if (bgCanvas) bgCanvas.style.display = 'none';

      // Create full-screen world mount
      let mount = document.getElementById('meluna-world-mount');
      if (!mount) {
        mount = document.createElement('div');
        mount.id = 'meluna-world-mount';
        document.body.appendChild(mount);
      }
      mount.style.cssText = 'position:fixed;inset:0;z-index:9000;background:#0b131e;overflow:hidden;font-family:Cinzel,Georgia,serif;';
      mount.innerHTML = '';

      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      mount.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x162436);
      scene.fog = new THREE.FogExp2(0x162436, 0.0022);

      const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.5, 1400);

      // Lighting
      const hemi = new THREE.HemisphereLight(0xfffbeb, 0x1e293b, 1.1);
      scene.add(hemi);
      const dirLight = new THREE.DirectionalLight(0xfef3c7, 1.4);
      dirLight.position.set(120, 260, 140);
      scene.add(dirLight);

      // Continent of Meluna Ground (1600 x 1600)
      const groundGeo = new THREE.PlaneGeometry(1600, 1600, 48, 48);
      groundGeo.rotateX(-Math.PI / 2);
      const posAttr = groundGeo.attributes.position;
      const colors = new Float32Array(posAttr.count * 3);
      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const z = posAttr.getZ(i);
        let r = 0.22, g = 0.42, b = 0.24; // Ilyria green
        if (x < -120 && z < -120) { r = 0.85; g = 0.91; b = 0.96; } // Astraluna snow
        else if (x > 120 && z < -120) { r = 0.42; g = 0.22; b = 0.16; } // Tristalya volcanic
        else if (x < -100 && z > 120) { r = 0.78; g = 0.62; b = 0.28; } // Solaria desert
        else if (x > 100 && z > 120) { r = 0.14; g = 0.34; b = 0.22; } // Florian deep woods
        colors[i * 3] = r; colors[i * 3 + 1] = g; colors[i * 3 + 2] = b;
      }
      groundGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
      scene.add(ground);

      // Golden Cobblestone Roads from Ilyria Center
      const roadMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.95 });
      const roadTargets = [
        { x: -360, z: -360 }, // Astraluna
        { x: 360, z: -360 },  // Tristalya
        { x: -340, z: 360 },  // Solaria
        { x: 340, z: 360 }    // Florian
      ];
      roadTargets.forEach(t => {
        const len = Math.hypot(t.x, t.z);
        const road = new THREE.Mesh(new THREE.PlaneGeometry(14, len), roadMat);
        road.rotation.x = -Math.PI / 2;
        road.rotation.z = -Math.atan2(t.x, t.z);
        road.position.set(t.x * 0.5, 0.08, t.z * 0.5);
        scene.add(road);
      });

      // Central Royal Citadel + Glowing Erdtree in Ilyria
      const citadel = new THREE.Mesh(
        new THREE.BoxGeometry(46, 36, 46),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
      );
      citadel.position.set(0, 18, -95);
      scene.add(citadel);

      const erdtreeTrunk = new THREE.Mesh(
        new THREE.CylinderGeometry(8, 16, 190, 12),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
      );
      erdtreeTrunk.position.set(0, 95, -160);
      const erdtreeCrown = new THREE.Mesh(
        new THREE.SphereGeometry(72, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.72 })
      );
      erdtreeCrown.position.set(0, 185, -160);
      scene.add(erdtreeTrunk, erdtreeCrown);

      // Instanced Trees & Rocks (Zero Lag)
      const treeGeo = new THREE.ConeGeometry(4.5, 16, 6);
      const treeMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 });
      const treeInst = new THREE.InstancedMesh(treeGeo, treeMat, 260);
      const dummy = new THREE.Object3D();
      let idx = 0;
      for (let i = 0; i < 320 && idx < 260; i++) {
        const tx = (Math.random() - 0.5) * 1350;
        const tz = (Math.random() - 0.5) * 1350;
        if (Math.hypot(tx, tz) < 75) continue; // Keep spawn clear
        dummy.position.set(tx, 8, tz);
        dummy.scale.setScalar(0.8 + Math.random() * 1.1);
        dummy.updateMatrix();
        treeInst.setMatrixAt(idx++, dummy.matrix);
      }
      treeInst.count = idx;
      scene.add(treeInst);

      // Sites of Grace + 5 Regional Bosses
      const graces = [
        { name: 'Ilyria Gatefront', x: 0, z: 0 },
        { name: 'Astraluna Peak', x: -340, z: -320 },
        { name: 'Tristalya Caldera', x: 340, z: -320 },
        { name: 'Solaria Oasis', x: -320, z: 320 },
        { name: 'Florian Sanctuary', x: 320, z: 320 }
      ];

      graces.forEach(g => {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.2, 0.5, 16), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        base.position.set(g.x, 0.25, g.z);
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.45, 140, 10, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
        );
        beam.position.set(g.x, 70, g.z);
        scene.add(base, beam);
      });

      const bosses = [
        { id: 'ilyria', name: 'Godrick, Grafted Sovereign', region: 'Ilyria', x: 0, z: -48, hp: 300, maxHp: 300, color: 0xf59e0b, runes: 500 },
        { id: 'astraluna', name: 'Borealis, Frostwyrm', region: 'Astraluna', x: -380, z: -380, hp: 450, maxHp: 450, color: 0x38bdf8, runes: 900 },
        { id: 'tristalya', name: 'Ignis, Cinder Lord', region: 'Tristalya', x: 380, z: -380, hp: 500, maxHp: 500, color: 0xef4444, runes: 1100 },
        { id: 'solaria', name: 'Radahn, Starscourge', region: 'Solaria', x: -360, z: 380, hp: 550, maxHp: 550, color: 0xf97316, runes: 1300 },
        { id: 'florian', name: 'Sylvanus, Root Warden', region: 'Florian', x: 360, z: 380, hp: 480, maxHp: 480, color: 0x22c55e, runes: 1000 }
      ];

      bosses.forEach(b => {
        const mesh = createArmoredHero('Knight', true, 2.2, b.color);
        mesh.position.set(b.x, 0, b.z);
        const arena = new THREE.Mesh(
          new THREE.RingGeometry(18, 19.5, 48),
          new THREE.MeshBasicMaterial({ color: b.color, side: THREE.DoubleSide })
        );
        arena.rotation.x = -Math.PI / 2;
        arena.position.set(b.x, 0.12, b.z);
        const beacon = new THREE.Mesh(
          new THREE.CylinderGeometry(0.8, 0.8, 180, 12, 1, true),
          new THREE.MeshBasicMaterial({ color: b.color, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
        );
        beacon.position.set(b.x, 90, b.z);
        scene.add(mesh, arena, beacon);
        b.mesh = mesh;
        b.arena = arena;
        b.beacon = beacon;
      });

      // Player Character
      const playerMesh = createArmoredHero(playerClass, false, 1.15);
      playerMesh.position.set(0, 0, 14);
      scene.add(playerMesh);

      const playerState = {
        hp: 100, maxHp: 100,
        stamina: 100, maxStamina: 100,
        flasks: 3, runes: 0,
        velY: 0, onGround: true,
        rollTimer: 0, attackTimer: 0, invuln: 0,
        yaw: 0, pitch: 0.35
      };

      let trackedBoss = bosses[0];
      const remotePlayers = new Map();

      // HUD Overlay
      const hud = document.createElement('div');
      hud.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9100;color:#f8fafc;';
      hud.innerHTML =
        '<div style="position:absolute;top:16px;left:16px;background:rgba(10,14,20,0.82);border:1px solid #b45309;padding:12px 16px;border-radius:8px;min-width:230px;">' +
          '<div style="font-size:14px;color:#fbbf24;font-weight:700;">' + playerName + ' (' + playerClass + ')</div>' +
          '<div style="margin-top:8px;font-size:11px;">HP <span id="hud-hp-txt">100/100</span></div>' +
          '<div style="height:8px;background:#1e293b;border-radius:4px;overflow:hidden;margin-top:2px;"><div id="hud-hp-bar" style="height:100%;width:100%;background:#dc2626;"></div></div>' +
          '<div style="margin-top:6px;font-size:11px;">STAMINA</div>' +
          '<div style="height:7px;background:#1e293b;border-radius:4px;overflow:hidden;margin-top:2px;"><div id="hud-stam-bar" style="height:100%;width:100%;background:#16a34a;"></div></div>' +
          '<div style="margin-top:8px;font-size:12px;color:#fde68a;">Flasks [R]: <span id="hud-flasks">3</span> &nbsp;|&nbsp; Runes: <span id="hud-runes">0</span></div>' +
        '</div>' +
        '<div id="hud-compass" style="position:absolute;top:16px;left:50%;transform:translateX(-50%);background:rgba(10,14,20,0.82);border:1px solid #78350f;padding:8px 18px;border-radius:20px;font-size:13px;color:#fde68a;">💀 Godrick: 62m</div>' +
        '<div style="position:absolute;top:16px;right:16px;display:flex;gap:8px;pointer-events:auto;">' +
          '<button id="btn-open-map" style="background:#1e293b;color:#fbbf24;border:1px solid #b45309;padding:8px 14px;border-radius:6px;cursor:pointer;font-family:inherit;font-weight:700;">Map [M]</button>' +
          '<button id="btn-exit-world" style="background:#1e293b;color:#f8fafc;border:1px solid #475569;padding:8px 14px;border-radius:6px;cursor:pointer;font-family:inherit;">Menu</button>' +
        '</div>' +
        '<div id="boss-hud" style="display:none;position:absolute;bottom:54px;left:50%;transform:translateX(-50%);width:min(640px,88vw);text-align:center;">' +
          '<div id="boss-hud-name" style="font-size:16px;color:#fef3c7;text-shadow:0 2px 6px #000;margin-bottom:4px;letter-spacing:2px;"></div>' +
          '<div style="height:12px;background:rgba(15,23,42,0.9);border:1px solid #b45309;padding:1px;"><div id="boss-hud-bar" style="height:100%;width:100%;background:linear-gradient(90deg,#7f1d1d,#dc2626);"></div></div>' +
        '</div>' +
        '<div style="position:absolute;bottom:14px;left:50%;transform:translateX(-50%);background:rgba(10,14,20,0.8);border:1px solid #334155;padding:6px 16px;border-radius:16px;font-size:12px;color:#cbd5e1;white-space:nowrap;">WASD Move | Drag Mouse Camera | Left-Click / F Attack | Shift Dodge | R Heal | E Rest | M Map</div>';
      mount.appendChild(hud);

      // Interactive Continent Map Modal
      const mapModal = document.createElement('div');
      mapModal.style.cssText = 'display:none;position:fixed;inset:0;z-index:9200;background:rgba(5,8,14,0.88);align-items:center;justify-content:center;pointer-events:auto;';
      mapModal.innerHTML =
        '<div style="background:#0f172a;border:2px solid #b45309;border-radius:12px;padding:18px;width:min(540px,92vw);text-align:center;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
            '<span style="color:#fbbf24;font-size:18px;font-weight:700;">Continent of Meluna — Fast Travel</span>' +
            '<button id="btn-close-map" style="background:#1e293b;color:#fff;border:1px solid #475569;padding:4px 10px;border-radius:4px;cursor:pointer;">✕</button>' +
          '</div>' +
          '<div id="meluna-map-board" style="position:relative;width:100%;aspect-ratio:1/1;background:radial-gradient(circle,#1e3a2f 0%,#0f172a 100%);border:1px solid #78350f;border-radius:8px;overflow:hidden;">' +
            '<span style="position:absolute;top:14%;left:16%;color:#bae6fd;font-size:13px;font-weight:700;">ASTRALUNA</span>' +
            '<span style="position:absolute;top:14%;right:16%;color:#fca5a5;font-size:13px;font-weight:700;">TRISTALYA</span>' +
            '<span style="position:absolute;top:46%;left:50%;transform:translateX(-50%);color:#bbf7d0;font-size:14px;font-weight:700;">ILYRIA</span>' +
            '<span style="position:absolute;bottom:16%;left:16%;color:#fde047;font-size:13px;font-weight:700;">SOLARIA</span>' +
            '<span style="position:absolute;bottom:16%;right:16%;color:#86efac;font-size:13px;font-weight:700;">FLORIAN</span>' +
            '<div id="map-player-dot" style="position:absolute;width:12px;height:12px;background:#38bdf8;border:2px solid #fff;border-radius:50%;transform:translate(-50%,-50%);z-index:5;" title="You"></div>' +
          '</div>' +
          '<div style="margin-top:8px;font-size:12px;color:#94a3b8;">Click ✨ Site of Grace to Fast Travel &nbsp;|&nbsp; Click 💀 Boss to Track</div>' +
        '</div>';
      mount.appendChild(mapModal);

      const board = mapModal.querySelector('#meluna-map-board');
      graces.forEach(g => {
        const btn = document.createElement('button');
        btn.textContent = '✨';
        btn.title = 'Fast Travel: ' + g.name;
        btn.style.cssText = 'position:absolute;left:' + ((g.x + 800) / 1600 * 100) + '%;top:' + ((g.z + 800) / 1600 * 100) + '%;transform:translate(-50%,-50%);background:none;border:none;font-size:18px;cursor:pointer;';
        btn.onclick = () => {
          playerMesh.position.set(g.x, 0, g.z + 8);
          mapModal.style.display = 'none';
          showBanner(g.name, '#fbbf24', 'Site of Grace');
        };
        board.appendChild(btn);
      });

      bosses.forEach(b => {
        const btn = document.createElement('button');
        btn.textContent = '💀';
        btn.title = 'Track Boss: ' + b.name;
        btn.style.cssText = 'position:absolute;left:' + ((b.x + 800) / 1600 * 100) + '%;top:' + ((b.z + 800) / 1600 * 100) + '%;transform:translate(-50%,-50%);background:none;border:none;font-size:17px;cursor:pointer;';
        btn.onclick = () => {
          trackedBoss = b;
          mapModal.style.display = 'none';
          showBanner('Tracking ' + b.name, '#ef4444', b.region);
        };
        board.appendChild(btn);
      });

      function toggleMap() {
        const open = mapModal.style.display === 'flex';
        mapModal.style.display = open ? 'none' : 'flex';
        if (!open) {
          const dot = mapModal.querySelector('#map-player-dot');
          dot.style.left = ((playerMesh.position.x + 800) / 1600 * 100) + '%';
          dot.style.top = ((playerMesh.position.z + 800) / 1600 * 100) + '%';
        }
      }

      hud.querySelector('#btn-open-map').onclick = toggleMap;
      mapModal.querySelector('#btn-close-map').onclick = toggleMap;

      // Controls
      const keys = {};
      let dragging = false, lastX = 0, lastY = 0;

      function triggerAttack() {
        if (playerState.attackTimer > 0 || playerState.stamina < 15) return;
        playerState.attackTimer = 0.38;
        playerState.stamina = Math.max(0, playerState.stamina - 15);
        const range = playerClass === 'Knight' ? 7.5 : 26;
        const dmg = playerClass === 'Mage' ? 48 : playerClass === 'Ranger' ? 40 : 42;
        bosses.forEach(b => {
          if (b.hp <= 0) return;
          const dist = playerMesh.position.distanceTo(b.mesh.position);
          if (dist <= range) {
            b.hp = Math.max(0, b.hp - dmg);
            if (b.hp === 0) {
              b.mesh.visible = false;
              b.beacon.visible = false;
              playerState.runes += b.runes;
              showBanner('GREAT ENEMY FELLED', '#fbbf24', '+' + b.runes + ' Runes');
            }
          }
        });
      }

      const onKeyDown = (e) => {
        const k = e.key.toLowerCase();
        keys[k] = true;
        if (k === 'm') toggleMap();
        if (k === 'f') triggerAttack();
        if (k === 'shift' && playerState.rollTimer <= 0 && playerState.stamina >= 20) {
          playerState.rollTimer = 0.35;
          playerState.invuln = 0.4;
          playerState.stamina -= 20;
        }
        if (k === 'r' && playerState.flasks > 0 && playerState.hp < playerState.maxHp) {
          playerState.flasks--;
          playerState.hp = Math.min(playerState.maxHp, playerState.hp + 50);
          showBanner('FLASK RESTORED HP', '#38bdf8');
        }
        if (k === 'e') {
          const nearGrace = graces.find(g => Math.hypot(playerMesh.position.x - g.x, playerMesh.position.z - g.z) < 10);
          if (nearGrace) {
            playerState.hp = playerState.maxHp;
            playerState.stamina = playerState.maxStamina;
            playerState.flasks = 3;
            bosses.forEach(b => { b.hp = b.maxHp; b.mesh.visible = true; b.beacon.visible = true; });
            showBanner('LOST GRACE DISCOVERED', '#fbbf24', nearGrace.name);
          }
        }
      };
      const onKeyUp = (e) => { keys[e.key.toLowerCase()] = false; };
      const onMouseDown = (e) => {
        if (e.target.tagName === 'BUTTON') return;
        dragging = true; lastX = e.clientX; lastY = e.clientY;
        if (e.button === 0) triggerAttack();
      };
      const onMouseMove = (e) => {
        if (!dragging) return;
        playerState.yaw -= (e.clientX - lastX) * 0.007;
        playerState.pitch = Math.max(0.1, Math.min(1.1, playerState.pitch + (e.clientY - lastY) * 0.005));
        lastX = e.clientX; lastY = e.clientY;
      };
      const onMouseUp = () => { dragging = false; };
      const onResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      };

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      mount.addEventListener('mousedown', onMouseDown);
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
      window.addEventListener('resize', onResize);

      // Multiplayer Sync Loop
      const netInterval = setInterval(() => {
        const net = window.RPG && window.RPG.network;
        if (net && typeof net.broadcast === 'function') {
          net.broadcast({
            type: 'pos',
            name: playerName,
            heroClass: playerClass,
            x: playerMesh.position.x,
            y: playerMesh.position.y,
            z: playerMesh.position.z,
            ry: playerMesh.rotation.y
          });
        }
      }, 60);

      if (window.RPG && window.RPG.hooks) {
        window.RPG.hooks.onNetMessage = (peerId, data) => {
          if (!data || data.type !== 'pos') return;
          let rp = remotePlayers.get(peerId);
          if (!rp) {
            const mesh = createArmoredHero(data.heroClass || 'Knight', false, 1.15);
            scene.add(mesh);
            rp = { mesh };
            remotePlayers.set(peerId, rp);
          }
          rp.mesh.position.set(data.x || 0, data.y || 0, data.z || 0);
          rp.mesh.rotation.y = data.ry || 0;
        };
      }

      // Animation & Game Loop
      let rafId = 0;
      let lastTime = performance.now();
      showBanner('ILYRIA', '#fbbf24', 'Heartland of Meluna');

      function animate(now) {
        rafId = requestAnimationFrame(animate);
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        // Movement
        let moveX = 0, moveZ = 0;
        if (keys['w'] || keys['arrowup']) moveZ -= 1;
        if (keys['s'] || keys['arrowdown']) moveZ += 1;
        if (keys['a'] || keys['arrowleft']) moveX -= 1;
        if (keys['d'] || keys['arrowright']) moveX += 1;
        if (keys['q']) playerState.yaw += 2.2 * dt;
        if (keys['e'] && !graces.some(g => Math.hypot(playerMesh.position.x - g.x, playerMesh.position.z - g.z) < 10)) playerState.yaw -= 2.2 * dt;

        const moving = moveX !== 0 || moveZ !== 0;
        if (moving) {
          const angle = Math.atan2(moveX, moveZ) + playerState.yaw;
          const speed = playerState.rollTimer > 0 ? 34 : 18;
          playerMesh.position.x = Math.max(-760, Math.min(760, playerMesh.position.x + Math.sin(angle) * speed * dt));
          playerMesh.position.z = Math.max(-760, Math.min(760, playerMesh.position.z + Math.cos(angle) * speed * dt));
          playerMesh.rotation.y = angle;
        }

        // Limb & Weapon Animation
        const parts = playerMesh.userData.animParts;
        if (parts) {
          const swing = moving ? Math.sin(now * 0.012) * 0.65 : 0;
          parts.leftLeg.rotation.x = swing;
          parts.rightLeg.rotation.x = -swing;
          parts.weaponPivot.rotation.x = playerState.attackTimer > 0 ? -1.4 : 0;
        }

        if (playerState.rollTimer > 0) playerState.rollTimer -= dt;
        if (playerState.attackTimer > 0) playerState.attackTimer -= dt;
        if (playerState.invuln > 0) playerState.invuln -= dt;
        playerState.stamina = Math.min(playerState.maxStamina, playerState.stamina + 22 * dt);

        // Camera Follow
        const camDist = 13;
        camera.position.x = playerMesh.position.x + Math.sin(playerState.yaw) * Math.cos(playerState.pitch) * camDist;
        camera.position.y = playerMesh.position.y + Math.sin(playerState.pitch) * camDist + 2.5;
        camera.position.z = playerMesh.position.z + Math.cos(playerState.yaw) * Math.cos(playerState.pitch) * camDist;
        camera.lookAt(playerMesh.position.x, playerMesh.position.y + 1.6, playerMesh.position.z);

        // Boss AI & HUD
        let activeBoss = null;
        bosses.forEach(b => {
          if (b.hp <= 0) return;
          const dist = playerMesh.position.distanceTo(b.mesh.position);
          if (dist < 42) {
            activeBoss = b;
            b.mesh.lookAt(playerMesh.position.x, 0, playerMesh.position.z);
            if (dist > 4.2) {
              const dir = new THREE.Vector3().subVectors(playerMesh.position, b.mesh.position).normalize();
              b.mesh.position.addScaledVector(dir, 7.5 * dt);
            } else if (playerState.invuln <= 0) {
              playerState.hp = Math.max(0, playerState.hp - 18 * dt);
              if (playerState.hp === 0) {
                showBanner('YOU DIED', '#dc2626');
                playerMesh.position.set(0, 0, 14);
                playerState.hp = playerState.maxHp;
                playerState.flasks = 3;
              }
            }
          }
        });

        // Update HUD
        hud.querySelector('#hud-hp-txt').textContent = Math.ceil(playerState.hp) + '/' + playerState.maxHp;
        hud.querySelector('#hud-hp-bar').style.width = (playerState.hp / playerState.maxHp * 100) + '%';
        hud.querySelector('#hud-stam-bar').style.width = (playerState.stamina / playerState.maxStamina * 100) + '%';
        hud.querySelector('#hud-flasks').textContent = playerState.flasks;
        hud.querySelector('#hud-runes').textContent = playerState.runes;

        if (trackedBoss && trackedBoss.hp > 0) {
          const d = Math.round(playerMesh.position.distanceTo(trackedBoss.mesh.position));
          hud.querySelector('#hud-compass').textContent = '💀 ' + trackedBoss.name.split(',')[0] + ': ' + d + 'm';
        }

        const bossHud = hud.querySelector('#boss-hud');
        if (activeBoss) {
          bossHud.style.display = 'block';
          hud.querySelector('#boss-hud-name').textContent = activeBoss.name;
          hud.querySelector('#boss-hud-bar').style.width = (activeBoss.hp / activeBoss.maxHp * 100) + '%';
        } else {
          bossHud.style.display = 'none';
        }

        renderer.render(scene, camera);
      }
      rafId = requestAnimationFrame(animate);

      activeCleanup = () => {
        cancelAnimationFrame(rafId);
        clearInterval(netInterval);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
        window.removeEventListener('resize', onResize);
        renderer.dispose();
        mount.remove();
        if (menuRoot) menuRoot.style.display = '';
        if (bgCanvas) bgCanvas.style.display = '';
      };

      hud.querySelector('#btn-exit-world').onclick = () => {
        if (activeCleanup) activeCleanup();
        activeCleanup = null;
      };
    } catch (err) {
      alert('World load error: ' + err.message);
    }
  }

  // Bulletproof button hook (captures clicks even if menu re-renders)
  document.addEventListener('click', (e) => {
    const target = e.target.closest('#tile-continue, #btn-launch-world, [data-action="continue"], [data-action="launch"]');
    const label = (e.target.textContent || '').trim().toLowerCase();
    if (target || label === 'continue game' || label === 'launch 3d world' || label === 'enter 3d world') {
      e.preventDefault();
      e.stopPropagation();
      launchMelunaWorld();
    }
  }, true);

  window.RPG = window.RPG || {};
  window.RPG.launchWorld = launchMelunaWorld;
})();
