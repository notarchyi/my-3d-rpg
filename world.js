import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

(function initWorldPlugin() {
  const RPG = window.RPG || (window.RPG = { player: { name: 'Adventurer', heroClass: 'Knight', color: 0xf59e0b }, network: {}, hooks: {} });
  let active = false;
  let animId = null;

  const CLASS_COLORS = {
    Knight: 0xf59e0b,
    Mage: 0x3b82f6,
    Ranger: 0x10b981
  };

  function createHeroMesh(colorHex, labelText) {
    const group = new THREE.Group();

    const cloakMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.55, metalness: 0.15 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 1.25, 12), cloakMat);
    body.position.y = 0.72;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
    );
    head.position.y = 1.55;
    group.add(head);

    const mask = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.36, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 })
    );
    mask.position.set(0, 1.55, 0.25);
    group.add(mask);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.06, 0.04),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    visor.position.set(0, 1.58, 0.31);
    group.add(visor);

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(13, 17, 23, 0.72)';
    ctx.fillRect(16, 12, 224, 40);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 12, 224, 40);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labelText || 'Hero', 128, 39);

    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true })
    );
    sprite.position.set(0, 2.25, 0);
    sprite.scale.set(2.2, 0.55, 1);
    group.add(sprite);

    return group;
  }

  function enterWorld() {
    if (active) return;
    active = true;

    const uiLayer = document.getElementById('ui-layer') || document.querySelector('.menu-shell');
    const bgCanvas = document.getElementById('bg-canvas');
    if (uiLayer) uiLayer.style.display = 'none';
    if (bgCanvas) bgCanvas.style.display = 'none';
    document.querySelectorAll('.modal, .modal-backdrop').forEach(el => {
      el.style.display = 'none';
      el.classList.add('hidden');
    });

    const mount = document.getElementById('game-mount') || document.body;
    const worldContainer = document.createElement('div');
    worldContainer.id = 'rpg-world-container';
    worldContainer.style.cssText = 'position:fixed;inset:0;z-index:50;background:#091118;overflow:hidden;';
    mount.appendChild(worldContainer);

    const pName = (document.getElementById('input-name')?.value || RPG.player?.name || 'Adventurer').trim();
    const activeCard = document.querySelector('.class-card.active');
    const pClass = activeCard?.dataset?.class || RPG.player?.heroClass || 'Knight';
    const pColor = CLASS_COLORS[pClass] || 0xf59e0b;

    const hud = document.createElement('div');
    hud.style.cssText = 'position:absolute;inset:0;pointer-events:none;font-family:Segoe UI,sans-serif;color:#f8fafc;';
    hud.innerHTML =
      '<div style="position:absolute;top:18px;left:18px;background:rgba(13,23,33,0.85);border:1px solid #b89548;border-radius:10px;padding:12px 16px;min-width:220px;">' +
        '<div style="font-weight:700;color:#fde68a;font-size:15px;margin-bottom:6px;">' + pName + ' <span style="font-size:12px;color:#94a3b8;">(' + pClass + ')</span></div>' +
        '<div style="font-size:11px;color:#cbd5e1;margin-bottom:3px;">HP 100 / 100</div>' +
        '<div style="height:8px;background:#1e293b;border-radius:4px;overflow:hidden;margin-bottom:8px;"><div id="hud-hp" style="width:100%;height:100%;background:#ef4444;"></div></div>' +
        '<div style="font-size:11px;color:#cbd5e1;margin-bottom:3px;">STAMINA</div>' +
        '<div style="height:7px;background:#1e293b;border-radius:4px;overflow:hidden;"><div id="hud-stam" style="width:100%;height:100%;background:#f59e0b;"></div></div>' +
      '</div>' +
      '<div style="position:absolute;top:18px;right:18px;pointer-events:auto;display:flex;gap:10px;">' +
        '<button id="btn-exit-world" style="background:rgba(13,23,33,0.9);color:#fde68a;border:1px solid #b89548;padding:8px 16px;border-radius:8px;font-weight:700;cursor:pointer;">Back to Menu</button>' +
      '</div>' +
      '<div style="position:absolute;bottom:18px;left:50%;transform:translateX(-50%);background:rgba(13,23,33,0.8);border:1px solid rgba(184,149,72,0.5);border-radius:99px;padding:8px 18px;font-size:12px;color:#e2e8f0;white-space:nowrap;">' +
        '<b>WASD</b> Move &nbsp;|&nbsp; <b>Drag Mouse / Q-E</b> Camera &nbsp;|&nbsp; <b>Space</b> Jump &nbsp;|&nbsp; <b>Shift</b> Sprint' +
      '</div>';
    worldContainer.appendChild(hud);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1926);
    scene.fog = new THREE.FogExp2(0x0b1926, 0.018);

    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    worldContainer.insertBefore(renderer.domElement, hud);

    scene.add(new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.9));
    const dirLight = new THREE.DirectionalLight(0xfef3c7, 1.4);
    dirLight.position.set(18, 28, 14);
    dirLight.castShadow = true;
    scene.add(dirLight);

    // Floating Sanctuary Arena
    const island = new THREE.Mesh(
      new THREE.CylinderGeometry(26, 22, 3, 32),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
    );
    island.position.y = -1.5;
    island.receiveShadow = true;
    scene.add(island);

    const grass = new THREE.Mesh(
      new THREE.CylinderGeometry(25.2, 25.2, 0.3, 32),
      new THREE.MeshStandardMaterial({ color: 0x134e4a, roughness: 0.9 })
    );
    grass.position.y = 0.05;
    grass.receiveShadow = true;
    scene.add(grass);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(5.5, 6.1, 32),
      new THREE.MeshBasicMaterial({ color: 0xd4af37, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.22;
    scene.add(ring);

    // Rune Pillars around perimeter
    const pillarGeo = new THREE.BoxGeometry(1.4, 5.5, 1.4);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
    const crystalMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const px = Math.cos(a) * 19;
      const pz = Math.sin(a) * 19;
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.set(px, 2.75, pz);
      pillar.castShadow = true;
      scene.add(pillar);

      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), crystalMat);
      orb.position.set(px, 6.2, pz);
      scene.add(orb);
    }

    // Local Player
    const playerMesh = createHeroMesh(pColor, pName + ' [' + pClass + ']');
    playerMesh.position.set(0, 0.2, 3);
    scene.add(playerMesh);

    const remoteMeshes = {};
    const keys = {};
    let camYaw = 0;
    let camPitch = 0.42;
    let dragging = false;
    let prevX = 0;
    let prevY = 0;
    let velY = 0;
    let grounded = true;
    let stamina = 100;

    const onKeyDown = e => { keys[e.code] = true; };
    const onKeyUp = e => { keys[e.code] = false; };
    const onMouseDown = e => { dragging = true; prevX = e.clientX; prevY = e.clientY; };
    const onMouseUp = () => { dragging = false; };
    const onMouseMove = e => {
      if (!dragging) return;
      camYaw -= (e.clientX - prevX) * 0.007;
      camPitch = Math.max(0.15, Math.min(1.15, camPitch + (e.clientY - prevY) * 0.006));
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('resize', onResize);

    // Sync Remote Players via RPG.network if connected
    RPG.hooks.onWorldState = function (peerId, data) {
      if (!active || !data) return;
      if (!remoteMeshes[peerId]) {
        const c = CLASS_COLORS[data.heroClass] || 0x38bdf8;
        remoteMeshes[peerId] = createHeroMesh(c, (data.name || 'Ally') + ' [' + (data.heroClass || 'Hero') + ']');
        scene.add(remoteMeshes[peerId]);
      }
      remoteMeshes[peerId].position.set(data.x || 0, data.y || 0.2, data.z || 0);
      remoteMeshes[peerId].rotation.y = data.ry || 0;
    };

    let lastSync = 0;
    let lastTime = performance.now();

    function loop(now) {
      if (!active) return;
      animId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (keys['KeyQ']) camYaw += 1.8 * dt;
      if (keys['KeyE']) camYaw -= 1.8 * dt;

      let moveX = 0;
      let moveZ = 0;
      if (keys['KeyW'] || keys['ArrowUp']) moveZ -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) moveZ += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) moveX -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;

      const sprinting = (keys['ShiftLeft'] || keys['ShiftRight']) && stamina > 5 && (moveX !== 0 || moveZ !== 0);
      if (sprinting) {
        stamina = Math.max(0, stamina - 32 * dt);
      } else {
        stamina = Math.min(100, stamina + 20 * dt);
      }
      const stamBar = document.getElementById('hud-stam');
      if (stamBar) stamBar.style.width = stamina + '%';

      const speed = sprinting ? 11.5 : 6.8;
      if (moveX !== 0 || moveZ !== 0) {
        const len = Math.hypot(moveX, moveZ);
        moveX /= len;
        moveZ /= len;
        const sin = Math.sin(camYaw);
        const cos = Math.cos(camYaw);
        const wx = moveX * cos + moveZ * sin;
        const wz = moveZ * cos - moveX * sin;

        playerMesh.position.x += wx * speed * dt;
        playerMesh.position.z += wz * speed * dt;
        playerMesh.rotation.y = Math.atan2(wx, wz);

        // Keep on island radius
        const dist = Math.hypot(playerMesh.position.x, playerMesh.position.z);
        if (dist > 23.5) {
          playerMesh.position.x = (playerMesh.position.x / dist) * 23.5;
          playerMesh.position.z = (playerMesh.position.z / dist) * 23.5;
        }
      }

      if (keys['Space'] && grounded) {
        velY = 8.5;
        grounded = false;
      }
      velY -= 22 * dt;
      playerMesh.position.y += velY * dt;
      if (playerMesh.position.y <= 0.2) {
        playerMesh.position.y = 0.2;
        velY = 0;
        grounded = true;
      }

      // Third-person camera follow
      const camDist = 8.5;
      const targetX = playerMesh.position.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist;
      const targetY = playerMesh.position.y + 1.6 + Math.sin(camPitch) * camDist;
      const targetZ = playerMesh.position.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist;
      camera.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), 0.16);
      camera.lookAt(playerMesh.position.x, playerMesh.position.y + 1.3, playerMesh.position.z);

      // Broadcast position to connected friends
      if (now - lastSync > 60 && typeof RPG.network?.broadcast === 'function') {
        lastSync = now;
        RPG.network.broadcast({
          type: 'world-pos',
          name: pName,
          heroClass: pClass,
          x: playerMesh.position.x,
          y: playerMesh.position.y,
          z: playerMesh.position.z,
          ry: playerMesh.rotation.y
        });
      }

      renderer.render(scene, camera);
    }
    animId = requestAnimationFrame(loop);

    document.getElementById('btn-exit-world').addEventListener('click', () => {
      active = false;
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      worldContainer.remove();
      if (uiLayer) uiLayer.style.display = '';
      if (bgCanvas) bgCanvas.style.display = '';
    });
  }

  RPG.hooks.enterWorld = enterWorld;

  document.addEventListener('click', e => {
    const el = e.target.closest('#tile-continue, #btn-launch-world, [data-action="continue"]');
    if (el) {
      e.preventDefault();
      enterWorld();
    }
  });
})();
