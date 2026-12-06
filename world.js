import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'https://unpkg.com/three@0.160.0/examples/jsm/utils/SkeletonUtils.js';

(function initMelunaWorld() {
  const RPG = (window.RPG = window.RPG || {});
  if (RPG.worldLoaded) return;
  RPG.worldLoaded = true;

  const REGIONS = [
    {
      id: 'ilyria',
      name: 'Ilyria — Royal Heartland',
      x: 0,
      z: 0,
      radius: 260,
      groundColor: 0x3b6e35,
      skyColor: 0x6b8e9b,
      fogDensity: 0.0014,
      grace: { x: 0, z: 22, name: 'Ilyria Citadel Gate' },
      boss: {
        name: 'Godrick, Grafted Sovereign',
        x: 0,
        z: -55,
        hp: 500,
        maxHp: 500,
        dmg: 18,
        runes: 1200,
        color: 0xd4af37,
        scale: 2.3,
        defeated: false
      }
    },
    {
      id: 'astraluna',
      name: 'Astraluna — Glacial Peaks',
      x: -360,
      z: -360,
      radius: 260,
      groundColor: 0xdce8f2,
      skyColor: 0x9bb7d4,
      fogDensity: 0.0016,
      grace: { x: -310, z: -310, name: 'Astraluna Frost Shrine' },
      boss: {
        name: 'Borealis, Frostwyrm Sentinel',
        x: -390,
        z: -390,
        hp: 750,
        maxHp: 750,
        dmg: 24,
        runes: 2200,
        color: 0x38bdf8,
        scale: 2.6,
        defeated: false
      }
    },
    {
      id: 'tristalya',
      name: 'Tristalya — Mount Ignis Badlands',
      x: 360,
      z: -360,
      radius: 260,
      groundColor: 0x5c3424,
      skyColor: 0x7c3a27,
      fogDensity: 0.0016,
      grace: { x: 310, z: -310, name: 'Cinder Ridge Grace' },
      boss: {
        name: 'Ignis, Lord of Cinder Peak',
        x: 390,
        z: -390,
        hp: 900,
        maxHp: 900,
        dmg: 28,
        runes: 3000,
        color: 0xf97316,
        scale: 2.7,
        defeated: false
      }
    },
    {
      id: 'solaria',
      name: 'Solaria — Scorched Dunes',
      x: -360,
      z: 360,
      radius: 260,
      groundColor: 0xc99e48,
      skyColor: 0xd9a760,
      fogDensity: 0.0014,
      grace: { x: -310, z: 310, name: 'Solaria Oasis Grace' },
      boss: {
        name: 'Radahn, Starscourge Warlord',
        x: -390,
        z: 390,
        hp: 850,
        maxHp: 850,
        dmg: 26,
        runes: 2600,
        color: 0xef4444,
        scale: 2.7,
        defeated: false
      }
    },
    {
      id: 'florian',
      name: 'Florian — Emerald Deepwoods',
      x: 360,
      z: 360,
      radius: 260,
      groundColor: 0x244d29,
      skyColor: 0x4b7355,
      fogDensity: 0.0017,
      grace: { x: 310, z: 310, name: 'Florian Canopy Grace' },
      boss: {
        name: 'Sylvanus, Ancient Root Warden',
        x: 390,
        z: 390,
        hp: 700,
        maxHp: 700,
        dmg: 22,
        runes: 2000,
        color: 0x10b981,
        scale: 2.5,
        defeated: false
      }
    }
  ];

  const CLASS_CONFIG = {
    Knight: { color: 0xd97706, hp: 140, stamina: 110, speed: 16, dmg: 38, range: 6.5 },
    Mage: { color: 0x3b82f6, hp: 95, stamina: 100, speed: 15.5, dmg: 46, range: 28 },
    Ranger: { color: 0x10b981, hp: 115, stamina: 130, speed: 18.5, dmg: 34, range: 32 }
  };

  let active = false;
  let scene, camera, renderer, clock;
  let playerGroup, playerMixer, playerActions = {};
  let currentActionName = '';
  let trackedBossIndex = 0;
  let currentRegionId = 'ilyria';
  let loadedSoldierGLTF = null;

  const bossEntities = [];
  const remotePlayers = new Map();
  const projectiles = [];
  const keys = {};

  const playerState = {
    hp: 140,
    maxHp: 140,
    stamina: 110,
    maxStamina: 110,
    flasks: 3,
    maxFlasks: 3,
    runes: 0,
    velY: 0,
    grounded: true,
    rollTimer: 0,
    invulnTimer: 0,
    attackCooldown: 0,
    camYaw: 0,
    camPitch: 0.38,
    camDist: 14,
    dragging: false,
    lastMouseX: 0,
    lastMouseY: 0
  };

  function getPlayerProfile() {
    const nameInput = document.getElementById('player-name') || document.getElementById('hero-name-input');
    const name = (RPG.player && RPG.player.name) || (nameInput && nameInput.value.trim()) || 'Tarnished';
    const cls = (RPG.player && RPG.player.heroClass) || (RPG.player && RPG.player.class) || 'Knight';
    return { name, heroClass: CLASS_CONFIG[cls] ? cls : 'Knight' };
  }

  function createFallbackCharacter(colorHex, isBoss) {
    const group = new THREE.Group();
    const scale = isBoss ? 1.8 : 1.0;
    group.scale.set(scale, scale, scale);

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 });
    const trimMat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.25, roughness: 0.3 });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 1.35, 12), bodyMat);
    torso.position.y = 1.1;
    torso.castShadow = true;
    group.add(torso);

    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.45, 12, 1, true), trimMat);
    cloak.position.set(0, 1.05, -0.08);
    group.add(cloak);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), bodyMat);
    head.position.y = 2.02;
    group.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.25), trimMat);
    visor.position.set(0, 2.04, 0.22);
    group.add(visor);

    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.22), trimMat);
    sword.position.set(0.65, 1.35, 0.25);
    sword.rotation.x = 0.35;
    group.add(sword);
    group.userData.weapon = sword;

    return group;
  }

  function attachWeaponToModel(container, heroClass, colorHex) {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.35,
      metalness: 0.7,
      roughness: 0.2
    });
    const weapon = new THREE.Mesh(
      heroClass === 'Mage'
        ? new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8)
        : new THREE.BoxGeometry(0.1, 1.75, 0.22),
      mat
    );
    weapon.position.set(0.55, 1.25, 0.35);
    weapon.rotation.x = 0.45;
    container.add(weapon);
    container.userData.weapon = weapon;
  }

  function loadSoldierModelAsync() {
    return new Promise((resolve) => {
      if (loadedSoldierGLTF) {
        resolve(loadedSoldierGLTF);
        return;
      }
      const loader = new GLTFLoader();
      const timeout = setTimeout(() => resolve(null), 5000);
      loader.load(
        'https://threejs.org/examples/models/gltf/Soldier.glb',
        (gltf) => {
          clearTimeout(timeout);
          loadedSoldierGLTF = gltf;
          resolve(gltf);
        },
        undefined,
        () => {
          clearTimeout(timeout);
          resolve(null);
        }
      );
    });
  }

  function applyRiggedModel(targetGroup, heroClass, colorHex, isBoss) {
    const profile = CLASS_CONFIG[heroClass] || CLASS_CONFIG.Knight;
    const finalColor = colorHex || profile.color;

    while (targetGroup.children.length > 0) {
      targetGroup.remove(targetGroup.children[0]);
    }
    const fallback = createFallbackCharacter(finalColor, isBoss);
    targetGroup.add(fallback);
    targetGroup.userData.visual = fallback;

    loadSoldierModelAsync().then((gltf) => {
      if (!gltf || !targetGroup.parent) return;
      try {
        const clone = SkeletonUtils.clone(gltf.scene);
        const s = isBoss ? 2.4 : 1.25;
        clone.scale.set(s, s, s);
        clone.rotation.y = Math.PI;
        clone.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            if (isBoss && child.material) {
              child.material = child.material.clone();
              child.material.color.setHex(finalColor);
            }
          }
        });

        const aura = new THREE.Mesh(
          new THREE.RingGeometry(isBoss ? 1.6 : 0.65, isBoss ? 2.0 : 0.85, 24),
          new THREE.MeshBasicMaterial({ color: finalColor, side: THREE.DoubleSide })
        );
        aura.rotation.x = -Math.PI / 2;
        aura.position.y = 0.05;

        while (targetGroup.children.length > 0) {
          targetGroup.remove(targetGroup.children[0]);
        }
        targetGroup.add(clone);
        targetGroup.add(aura);
        attachWeaponToModel(targetGroup, heroClass, finalColor);
        targetGroup.userData.visual = clone;

        if (gltf.animations && gltf.animations.length > 0) {
          const mixer = new THREE.AnimationMixer(clone);
          const actions = {};
          gltf.animations.forEach((clip) => {
            actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
          });
          const idleClip = actions.idle || Object.values(actions)[0];
          if (idleClip) idleClip.play();

          if (!isBoss && targetGroup === playerGroup) {
            playerMixer = mixer;
            playerActions = actions;
            currentActionName = 'idle';
          } else {
            targetGroup.userData.mixer = mixer;
            targetGroup.userData.actions = actions;
          }
        }
      } catch (err) {
        console.warn('GLTF clone fallback kept:', err);
      }
    });
  }

  function buildHUD() {
    let hud = document.getElementById('meluna-hud');
    if (hud) hud.remove();

    hud = document.createElement('div');
    hud.id = 'meluna-hud';
    hud.style.cssText =
      'position:fixed;inset:0;z-index:50;pointer-events:none;font-family:"Cinzel",Georgia,serif;color:#f8fafc;';

    hud.innerHTML = `
      <div style="position:absolute;top:18px;left:18px;background:rgba(10,15,24,0.82);border:1px solid #b48a3e;border-radius:10px;padding:12px 16px;min-width:240px;box-shadow:0 8px 24px rgba(0,0,0,0.6);">
        <div id="hud-player-title" style="font-size:0.95rem;font-weight:700;color:#fde68a;margin-bottom:6px;">Tarnished (Knight)</div>
        <div style="font-size:0.72rem;color:#cbd5e1;margin-bottom:2px;">HP <span id="hud-hp-text">140 / 140</span></div>
        <div style="width:100%;height:10px;background:#1e293b;border-radius:4px;overflow:hidden;margin-bottom:8px;border:1px solid #475569;">
          <div id="hud-hp-bar" style="width:100%;height:100%;background:linear-gradient(90deg,#991b1b,#ef4444);transition:width 0.12s;"></div>
        </div>
        <div style="font-size:0.72rem;color:#cbd5e1;margin-bottom:2px;">STAMINA</div>
        <div style="width:100%;height:8px;background:#1e293b;border-radius:4px;overflow:hidden;margin-bottom:8px;border:1px solid #475569;">
          <div id="hud-stam-bar" style="width:100%;height:100%;background:linear-gradient(90deg,#15803d,#22c55e);transition:width 0.08s;"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:#fbbf24;">
          <span>🧪 Flasks [R]: <strong id="hud-flasks">3</strong></span>
          <span>✨ Runes: <strong id="hud-runes">0</strong></span>
        </div>
      </div>

      <div style="position:absolute;top:18px;left:50%;transform:translateX(-50%);background:rgba(10,15,24,0.82);border:1px solid #b48a3e;border-radius:999px;padding:8px 20px;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,0.55);">
        <div id="hud-compass-text" style="font-size:0.85rem;color:#fde68a;letter-spacing:1px;">💀 Godrick: 75m (N)</div>
      </div>

      <div style="position:absolute;top:18px;right:18px;display:flex;gap:8px;pointer-events:auto;">
        <button id="hud-map-btn" style="background:rgba(15,23,42,0.9);color:#fde68a;border:1px solid #b48a3e;border-radius:8px;padding:9px 14px;font-weight:700;cursor:pointer;">🗺️ Map [M]</button>
        <button id="hud-exit-btn" style="background:rgba(15,23,42,0.9);color:#f8fafc;border:1px solid #64748b;border-radius:8px;padding:9px 14px;font-weight:700;cursor:pointer;">Menu [Esc]</button>
      </div>

      <div id="hud-prompt" style="display:none;position:absolute;bottom:145px;left:50%;transform:translateX(-50%);background:rgba(10,15,24,0.9);border:1px solid #f59e0b;color:#fde68a;padding:8px 18px;border-radius:8px;font-size:0.9rem;">
        Press <strong>[E]</strong> to Rest at Site of Grace
      </div>

      <div id="hud-boss-box" style="display:none;position:absolute;bottom:56px;left:50%;transform:translateX(-50%);width:min(680px,90vw);">
        <div id="hud-boss-name" style="font-size:1rem;color:#fde68a;text-shadow:0 2px 6px #000;margin-bottom:4px;letter-spacing:1px;">Godrick, Grafted Sovereign</div>
        <div style="width:100%;height:14px;background:rgba(15,23,42,0.9);border:1px solid #b48a3e;border-radius:4px;overflow:hidden;">
          <div id="hud-boss-bar" style="width:100%;height:100%;background:linear-gradient(90deg,#7f1d1d,#dc2626);transition:width 0.15s;"></div>
        </div>
      </div>

      <div id="hud-banner" style="display:none;position:absolute;top:32%;left:0;width:100%;text-align:center;background:linear-gradient(90deg,transparent,rgba(0,0,0,0.82),transparent);padding:18px 0;font-size:2.2rem;letter-spacing:5px;color:#fbbf24;text-shadow:0 0 20px rgba(251,191,36,0.7);">
        ILVRIA
      </div>

      <div style="position:absolute;bottom:14px;left:50%;transform:translateX(-50%);background:rgba(10,15,24,0.78);border:1px solid #334155;border-radius:999px;padding:6px 18px;font-size:0.76rem;color:#cbd5e1;white-space:nowrap;">
        WASD Move • Drag Mouse / Q-E Camera • Click / F Attack • Shift Roll • Space Jump • R Heal • M Map
      </div>

      <div id="meluna-map-modal" style="display:none;position:fixed;inset:0;background:rgba(5,10,18,0.88);z-index:60;pointer-events:auto;align-items:center;justify-content:center;">
        <div style="background:#0f172a;border:2px solid #b48a3e;border-radius:14px;padding:20px;width:min(540px,94vw);text-align:center;box-shadow:0 20px 50px rgba(0,0,0,0.8);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h2 style="margin:0;color:#fde68a;font-size:1.25rem;">Continent of Meluna</h2>
            <button id="map-close-btn" style="background:#1e293b;color:#fff;border:1px solid #475569;border-radius:6px;padding:4px 10px;cursor:pointer;">✕</button>
          </div>
          <p style="font-size:0.8rem;color:#94a3b8;margin:0 0 12px;">Click a <strong>⭐ Site of Grace</strong> to Fast Travel, or a <strong>💀 Boss</strong> to track it.</p>
          <div id="meluna-map-canvas" style="position:relative;width:100%;aspect-ratio:1/1;max-height:420px;margin:0 auto;border:1px solid #b48a3e;border-radius:10px;overflow:hidden;background:radial-gradient(circle at 50% 50%, #3b6e35 0%, #2b5430 45%, #1e3a5f 100%);">
            <div style="position:absolute;top:14%;left:16%;color:#e0f2fe;font-weight:700;font-size:0.85rem;text-shadow:0 1px 4px #000;">ASTRALUNA</div>
            <div style="position:absolute;top:14%;right:14%;color:#fed7aa;font-weight:700;font-size:0.85rem;text-shadow:0 1px 4px #000;">TRISTALYA</div>
            <div style="position:absolute;top:46%;left:45%;color:#fef08a;font-weight:700;font-size:0.9rem;text-shadow:0 1px 4px #000;">ILYRIA</div>
            <div style="position:absolute;bottom:16%;left:16%;color:#fde68a;font-weight:700;font-size:0.85rem;text-shadow:0 1px 4px #000;">SOLARIA</div>
            <div style="position:absolute;bottom:16%;right:16%;color:#bbf7d0;font-weight:700;font-size:0.85rem;text-shadow:0 1px 4px #000;">FLORIAN</div>
            <div id="map-player-dot" title="You" style="position:absolute;width:12px;height:12px;background:#38bdf8;border:2px solid #fff;border-radius:50%;transform:translate(-50%,-50%);z-index:5;"></div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(hud);

    const mapCanvas = document.getElementById('meluna-map-canvas');
    REGIONS.forEach((reg, idx) => {
      const gx = ((reg.grace.x + 600) / 1200) * 100;
      const gz = ((reg.grace.z + 600) / 1200) * 100;
      const graceBtn = document.createElement('button');
      graceBtn.textContent = '⭐';
      graceBtn.title = 'Fast Travel: ' + reg.grace.name;
      graceBtn.style.cssText = `position:absolute;left:${gx}%;top:${gz}%;transform:translate(-50%,-50%);background:rgba(15,23,42,0.85);border:1px solid #fbbf24;border-radius:50%;width:26px;height:26px;cursor:pointer;font-size:0.8rem;z-index:4;`;
      graceBtn.onclick = () => {
        playerGroup.position.set(reg.grace.x, 0, reg.grace.z + 4);
        toggleMap(false);
        showBanner('TRAVELED TO ' + reg.grace.name.toUpperCase());
      };
      mapCanvas.appendChild(graceBtn);

      const bx = ((reg.boss.x + 600) / 1200) * 100;
      const bz = ((reg.boss.z + 600) / 1200) * 100;
      const bossBtn = document.createElement('button');
      bossBtn.textContent = '💀';
      bossBtn.title = 'Track Boss: ' + reg.boss.name;
      bossBtn.style.cssText = `position:absolute;left:${bx}%;top:${bz}%;transform:translate(-50%,-50%);background:rgba(127,29,29,0.9);border:1px solid #f87171;border-radius:50%;width:26px;height:26px;cursor:pointer;font-size:0.8rem;z-index:4;`;
      bossBtn.onclick = () => {
        trackedBossIndex = idx;
        toggleMap(false);
        showBanner('TRACKING ' + reg.boss.name.toUpperCase());
      };
      mapCanvas.appendChild(bossBtn);
    });

    document.getElementById('hud-map-btn').onclick = () => toggleMap();
    document.getElementById('map-close-btn').onclick = () => toggleMap(false);
    document.getElementById('hud-exit-btn').onclick = exitWorld;
  }

  function toggleMap(forceState) {
    const modal = document.getElementById('meluna-map-modal');
    if (!modal) return;
    const show = typeof forceState === 'boolean' ? forceState : modal.style.display === 'none';
    modal.style.display = show ? 'flex' : 'none';
    if (show && playerGroup) {
      const dot = document.getElementById('map-player-dot');
      const px = Math.min(96, Math.max(4, ((playerGroup.position.x + 600) / 1200) * 100));
      const pz = Math.min(96, Math.max(4, ((playerGroup.position.z + 600) / 1200) * 100));
      dot.style.left = px + '%';
      dot.style.top = pz + '%';
    }
  }

  function showBanner(text, color = '#fbbf24') {
    const banner = document.getElementById('hud-banner');
    if (!banner) return;
    banner.textContent = text;
    banner.style.color = color;
    banner.style.display = 'block';
    clearTimeout(banner._timer);
    banner._timer = setTimeout(() => {
      banner.style.display = 'none';
    }, 2600);
  }

  function buildWorldScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x6b8e9b);
    scene.fog = new THREE.FogExp2(0x6b8e9b, 0.0014);

    camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 1400);
    clock = new THREE.Clock();

    let canvas = document.getElementById('meluna-world-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'meluna-world-canvas';
      canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:40;display:block;';
      document.body.appendChild(canvas);
    }

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;

    scene.add(new THREE.HemisphereLight(0xfffbeb, 0x1e293b, 1.1));
    const sun = new THREE.DirectionalLight(0xfef3c7, 1.5);
    sun.position.set(160, 280, 140);
    sun.castShadow = true;
    scene.add(sun);

    // Ocean surrounding Meluna
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(3200, 3200),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -1.2;
    scene.add(ocean);

    // Main Continent Base
    const continent = new THREE.Mesh(
      new THREE.CylinderGeometry(640, 680, 2.4, 48),
      new THREE.MeshStandardMaterial({ color: 0x3b6e35, roughness: 0.9 })
    );
    continent.position.y = -1.2;
    continent.receiveShadow = true;
    scene.add(continent);

    // Biome Grounds, Sites of Grace & Regional Bosses
    bossEntities.length = 0;
    REGIONS.forEach((reg, idx) => {
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(reg.radius, reg.radius + 15, 0.3, 36),
        new THREE.MeshStandardMaterial({ color: reg.groundColor, roughness: 0.92 })
      );
      disc.position.set(reg.x, 0.02 + idx * 0.005, reg.z);
      disc.receiveShadow = true;
      scene.add(disc);

      // Golden Road from Ilyria to outer regions
      if (idx > 0) {
        const dist = Math.hypot(reg.grace.x, reg.grace.z);
        const road = new THREE.Mesh(
          new THREE.PlaneGeometry(10, dist),
          new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.95 })
        );
        road.rotation.x = -Math.PI / 2;
        road.position.set(reg.grace.x / 2, 0.08, reg.grace.z / 2);
        road.rotation.z = -Math.atan2(reg.grace.x, reg.grace.z);
        scene.add(road);
      }

      // Site of Grace + Sky Beacon
      const graceBase = new THREE.Mesh(
        new THREE.CylinderGeometry(2.4, 3.0, 0.4, 16),
        new THREE.MeshStandardMaterial({ color: 0x334155 })
      );
      graceBase.position.set(reg.grace.x, 0.2, reg.grace.z);
      scene.add(graceBase);

      const graceFlame = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.65, 0),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
      );
      graceFlame.position.set(reg.grace.x, 1.4, reg.grace.z);
      scene.add(graceFlame);

      const graceBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.75, 160, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
      );
      graceBeam.position.set(reg.grace.x, 80, reg.grace.z);
      scene.add(graceBeam);

      // Boss Arena Ring + Sky Beacon + Boss Group
      const arenaRing = new THREE.Mesh(
        new THREE.RingGeometry(24, 26, 48),
        new THREE.MeshBasicMaterial({ color: reg.boss.color, side: THREE.DoubleSide })
      );
      arenaRing.rotation.x = -Math.PI / 2;
      arenaRing.position.set(reg.boss.x, 0.12, reg.boss.z);
      scene.add(arenaRing);

      const bossBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 1.4, 220, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: reg.boss.color, transparent: true, opacity: 0.18, side: THREE.DoubleSide })
      );
      bossBeam.position.set(reg.boss.x, 110, reg.boss.z);
      scene.add(bossBeam);

      const bossGroup = new THREE.Group();
      bossGroup.position.set(reg.boss.x, 0, reg.boss.z);
      scene.add(bossGroup);
      applyRiggedModel(bossGroup, 'Knight', reg.boss.color, true);

      bossEntities.push({
        data: reg.boss,
        group: bossGroup,
        homeX: reg.boss.x,
        homeZ: reg.boss.z,
        attackTimer: 0
      });
    });

    // Royal Citadel & Erdtree in Ilyria
    const citadel = new THREE.Mesh(
      new THREE.BoxGeometry(44, 34, 44),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
    );
    citadel.position.set(0, 17, -140);
    scene.add(citadel);

    const erdtreeTrunk = new THREE.Mesh(
      new THREE.CylinderGeometry(9, 16, 170, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    erdtreeTrunk.position.set(0, 85, -210);
    scene.add(erdtreeTrunk);

    const erdtreeCanopy = new THREE.Mesh(
      new THREE.SphereGeometry(68, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.72 })
    );
    erdtreeCanopy.position.set(0, 175, -210);
    scene.add(erdtreeCanopy);

    // Mount Ignis Volcano in Tristalya
    const volcano = new THREE.Mesh(
      new THREE.ConeGeometry(85, 110, 24),
      new THREE.MeshStandardMaterial({ color: 0x3f2318, roughness: 0.95 })
    );
    volcano.position.set(430, 55, -430);
    scene.add(volcano);

    // Instanced Trees & Rocks (Ultra-Fast GPU Rendering)
    const treeCount = 320;
    const treeInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(3.2, 11, 7),
      new THREE.MeshStandardMaterial({ color: 0x1e4620, roughness: 0.9 }),
      treeCount
    );
    const dummy = new THREE.Object3D();
    let placed = 0;
    for (let i = 0; i < 600 && placed < treeCount; i++) {
      const tx = (Math.random() - 0.5) * 1050;
      const tz = (Math.random() - 0.5) * 1050;
      const nearCenter = Math.hypot(tx, tz) < 85;
      const nearBoss = REGIONS.some((r) => Math.hypot(tx - r.boss.x, tz - r.boss.z) < 42 || Math.hypot(tx - r.grace.x, tz - r.grace.z) < 25);
      if (nearCenter || nearBoss) continue;
      dummy.position.set(tx, 5.5, tz);
      const sc = 0.8 + Math.random() * 0.9;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      treeInst.setMatrixAt(placed++, dummy.matrix);
    }
    treeInst.count = placed;
    scene.add(treeInst);

    // Player Setup
    const profile = getPlayerProfile();
    const cfg = CLASS_CONFIG[profile.heroClass];
    playerState.maxHp = cfg.hp;
    playerState.hp = cfg.hp;
    playerState.maxStamina = cfg.stamina;
    playerState.stamina = cfg.stamina;

    playerGroup = new THREE.Group();
    playerGroup.position.set(0, 0, 14);
    scene.add(playerGroup);
    applyRiggedModel(playerGroup, profile.heroClass, cfg.color, false);

    RPG.scene = scene;
    RPG.playerGroup = playerGroup;
  }

  function playPlayerAnim(name) {
    if (!playerActions || currentActionName === name) return;
    const next = playerActions[name] || playerActions.idle;
    if (!next) return;
    const prev = playerActions[currentActionName];
    if (prev && prev !== next) prev.fadeOut(0.15);
    next.reset().fadeIn(0.15).play();
    currentActionName = name;
  }

  function performAttack() {
    if (!active || playerState.attackCooldown > 0 || playerState.stamina < 15) return;
    const profile = getPlayerProfile();
    const cfg = CLASS_CONFIG[profile.heroClass];
    playerState.stamina -= 15;
    playerState.attackCooldown = 0.55;

    const weapon = playerGroup.userData.weapon;
    if (weapon) {
      weapon.rotation.x = 1.65;
      setTimeout(() => {
        if (weapon) weapon.rotation.x = 0.45;
      }, 220);
    }

    const forward = new THREE.Vector3(Math.sin(playerGroup.rotation.y), 0, Math.cos(playerGroup.rotation.y));

    if (profile.heroClass === 'Knight') {
      bossEntities.forEach((b) => {
        if (b.data.defeated) return;
        const dist = playerGroup.position.distanceTo(b.group.position);
        if (dist <= cfg.range + 3.5) {
          damageBoss(b, cfg.dmg);
        }
      });
    } else {
      const bolt = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 8, 8),
        new THREE.MeshBasicMaterial({ color: cfg.color })
      );
      bolt.position.copy(playerGroup.position).add(new THREE.Vector3(0, 1.4, 0));
      scene.add(bolt);
      projectiles.push({
        mesh: bolt,
        vel: forward.multiplyScalar(48),
        dmg: cfg.dmg,
        life: 1.2
      });
    }
  }

  function damageBoss(bossObj, amount) {
    if (bossObj.data.defeated) return;
    bossObj.data.hp = Math.max(0, bossObj.data.hp - amount);
    if (bossObj.data.hp <= 0) {
      bossObj.data.defeated = true;
      bossObj.group.visible = false;
      playerState.runes += bossObj.data.runes;
      showBanner('GREAT ENEMY FELLED', '#fbbf24');
    }
  }

  function restAtGrace() {
    playerState.hp = playerState.maxHp;
    playerState.stamina = playerState.maxStamina;
    playerState.flasks = playerState.maxFlasks;
    bossEntities.forEach((b) => {
      b.data.defeated = false;
      b.data.hp = b.data.maxHp;
      b.group.visible = true;
      b.group.position.set(b.homeX, 0, b.homeZ);
    });
    showBanner('SITE OF GRACE RESTORED', '#fde047');
  }

  function useFlask() {
    if (playerState.flasks <= 0 || playerState.hp >= playerState.maxHp) return;
    playerState.flasks -= 1;
    playerState.hp = Math.min(playerState.maxHp, playerState.hp + Math.round(playerState.maxHp * 0.55));
  }

  function updateLoop() {
    if (!active) return;
    requestAnimationFrame(updateLoop);

    const dt = Math.min(0.05, clock.getDelta());
    if (playerMixer) playerMixer.update(dt);

    const profile = getPlayerProfile();
    const cfg = CLASS_CONFIG[profile.heroClass];

    // Camera orbit keys
    if (keys['KeyQ']) playerState.camYaw += 1.8 * dt;
    if (keys['KeyE'] && !nearGrace()) playerState.camYaw -= 1.8 * dt;

    // Movement input
    let moveForward = 0;
    let moveRight = 0;
    if (keys['KeyW'] || keys['ArrowUp']) moveForward += 1;
    if (keys['KeyS'] || keys['ArrowDown']) moveForward -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) moveRight += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) moveRight -= 1;

    playerState.attackCooldown = Math.max(0, playerState.attackCooldown - dt);
    playerState.rollTimer = Math.max(0, playerState.rollTimer - dt);
    playerState.invulnTimer = Math.max(0, playerState.invulnTimer - dt);

    const isMoving = moveForward !== 0 || moveRight !== 0;
    if (isMoving || playerState.rollTimer > 0) {
      const forwardVec = new THREE.Vector3(-Math.sin(playerState.camYaw), 0, -Math.cos(playerState.camYaw));
      const rightVec = new THREE.Vector3(Math.cos(playerState.camYaw), 0, -Math.sin(playerState.camYaw));
      const dir = new THREE.Vector3()
        .addScaledVector(forwardVec, moveForward)
        .addScaledVector(rightVec, moveRight);
      if (dir.lengthSq() === 0) dir.copy(forwardVec);
      dir.normalize();

      const speed = playerState.rollTimer > 0 ? cfg.speed * 1.85 : cfg.speed;
      playerGroup.position.addScaledVector(dir, speed * dt);
      playerGroup.rotation.y = Math.atan2(dir.x, dir.z);
      playPlayerAnim('run');
    } else {
      playPlayerAnim('idle');
    }

    // Clamp to Continent Bounds
    const distFromCenter = Math.hypot(playerGroup.position.x, playerGroup.position.z);
    if (distFromCenter > 615) {
      const ratio = 615 / distFromCenter;
      playerGroup.position.x *= ratio;
      playerGroup.position.z *= ratio;
    }

    // Jump & Gravity
    if (!playerState.grounded) {
      playerState.velY -= 36 * dt;
      playerGroup.position.y += playerState.velY * dt;
      if (playerGroup.position.y <= 0) {
        playerGroup.position.y = 0;
        playerState.velY = 0;
        playerState.grounded = true;
      }
    }

    // Stamina regen
    if (playerState.rollTimer <= 0 && playerState.attackCooldown <= 0) {
      playerState.stamina = Math.min(playerState.maxStamina, playerState.stamina + 24 * dt);
    }

    // Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      let hit = false;
      bossEntities.forEach((b) => {
        if (!b.data.defeated && p.mesh.position.distanceTo(b.group.position) < 4.5) {
          damageBoss(b, p.dmg);
          hit = true;
        }
      });
      if (hit || p.life <= 0) {
        scene.remove(p.mesh);
        projectiles.splice(i, 1);
      }
    }

    // Boss AI & Animations
    let activeBoss = null;
    bossEntities.forEach((b) => {
      if (b.group.userData.mixer) b.group.userData.mixer.update(dt);
      if (b.data.defeated) return;
      const dist = playerGroup.position.distanceTo(b.group.position);
      if (dist < 42) {
        activeBoss = b.data;
        const toPlayer = new THREE.Vector3().subVectors(playerGroup.position, b.group.position);
        toPlayer.y = 0;
        if (toPlayer.length() > 4.2) {
          toPlayer.normalize();
          b.group.position.addScaledVector(toPlayer, 7.5 * dt);
          b.group.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
        } else {
          b.attackTimer += dt;
          if (b.attackTimer >= 1.5) {
            b.attackTimer = 0;
            if (playerState.invulnTimer <= 0) {
              playerState.hp = Math.max(0, playerState.hp - b.data.dmg);
              if (playerState.hp <= 0) {
                showBanner('YOU DIED', '#ef4444');
                setTimeout(() => {
                  playerGroup.position.set(0, 0, 14);
                  restAtGrace();
                }, 1500);
              }
            }
          }
        }
      }
    });

    // Region Detection
    let detected = REGIONS[0];
    let bestD = Infinity;
    REGIONS.forEach((r) => {
      const d = Math.hypot(playerGroup.position.x - r.x, playerGroup.position.z - r.z);
      if (d < bestD) {
        bestD = d;
        detected = r;
      }
    });
    if (detected.id !== currentRegionId) {
      currentRegionId = detected.id;
      scene.background.setHex(detected.skyColor);
      scene.fog.color.setHex(detected.skyColor);
      showBanner(detected.name.toUpperCase());
    }

    // Third-Person Camera
    const camX = playerGroup.position.x + Math.sin(playerState.camYaw) * playerState.camDist;
    const camZ = playerGroup.position.z + Math.cos(playerState.camYaw) * playerState.camDist;
    camera.position.lerp(new THREE.Vector3(camX, playerGroup.position.y + 6.5, camZ), 0.16);
    camera.lookAt(playerGroup.position.x, playerGroup.position.y + 1.8, playerGroup.position.z);

    // Update HUD
    document.getElementById('hud-player-title').textContent = `${profile.name} (${profile.heroClass})`;
    document.getElementById('hud-hp-text').textContent = `${Math.ceil(playerState.hp)} / ${playerState.maxHp}`;
    document.getElementById('hud-hp-bar').style.width = `${(playerState.hp / playerState.maxHp) * 100}%`;
    document.getElementById('hud-stam-bar').style.width = `${(playerState.stamina / playerState.maxStamina) * 100}%`;
    document.getElementById('hud-flasks').textContent = playerState.flasks;
    document.getElementById('hud-runes').textContent = playerState.runes;

    const tracked = REGIONS[trackedBossIndex].boss;
    const bossDist = Math.round(Math.hypot(tracked.x - playerGroup.position.x, tracked.z - playerGroup.position.z));
    document.getElementById('hud-compass-text').textContent = tracked.defeated
      ? `✅ ${tracked.name.split(',')[0]} Felled`
      : `💀 ${tracked.name.split(',')[0]}: ${bossDist}m`;

    const prompt = document.getElementById('hud-prompt');
    prompt.style.display = nearGrace() ? 'block' : 'none';

    const bossBox = document.getElementById('hud-boss-box');
    if (activeBoss) {
      bossBox.style.display = 'block';
      document.getElementById('hud-boss-name').textContent = activeBoss.name;
      document.getElementById('hud-boss-bar').style.width = `${(activeBoss.hp / activeBoss.maxHp) * 100}%`;
    } else {
      bossBox.style.display = 'none';
    }

    renderer.render(scene, camera);
  }

  function nearGrace() {
    if (!playerGroup) return false;
    return REGIONS.some((r) => Math.hypot(playerGroup.position.x - r.grace.x, playerGroup.position.z - r.grace.z) < 7);
  }

  function enterWorld() {
    if (active) return;
    active = true;
    const menuIds = ['ui-layer', 'main-menu', 'menu-container', 'bg-canvas'];
    menuIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
    document.querySelectorAll('.modal, .modal-backdrop').forEach((el) => el.classList.add('hidden'));

    if (!scene) buildWorldScene();
    buildHUD();

    const canvas = document.getElementById('meluna-world-canvas');
    if (canvas) canvas.style.display = 'block';
    showBanner('ILVRIA — ROYAL HEARTLAND');
    updateLoop();
  }

  function exitWorld() {
    active = false;
    const canvas = document.getElementById('meluna-world-canvas');
    if (canvas) canvas.style.display = 'none';
    const hud = document.getElementById('meluna-hud');
    if (hud) hud.remove();

    ['ui-layer', 'main-menu', 'menu-container', 'bg-canvas'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = '';
    });
  }

  // Input Listeners
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (!active) return;
    if (e.code === 'Space' && playerState.grounded) {
      playerState.velY = 14;
      playerState.grounded = false;
    }
    if (e.code === 'ShiftLeft' && playerState.stamina >= 20 && playerState.rollTimer <= 0) {
      playerState.stamina -= 20;
      playerState.rollTimer = 0.32;
      playerState.invulnTimer = 0.42;
    }
    if (e.code === 'KeyF') performAttack();
    if (e.code === 'KeyR') useFlask();
    if (e.code === 'KeyE' && nearGrace()) restAtGrace();
    if (e.code === 'KeyM') toggleMap();
    if (e.code === 'Escape') exitWorld();
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  window.addEventListener('mousedown', (e) => {
    if (!active || e.target.tagName === 'BUTTON') return;
    playerState.dragging = true;
    playerState.lastMouseX = e.clientX;
    if (e.button === 0) performAttack();
  });

  window.addEventListener('mousemove', (e) => {
    if (!active || !playerState.dragging) return;
    const dx = e.clientX - playerState.lastMouseX;
    playerState.lastMouseX = e.clientX;
    playerState.camYaw -= dx * 0.007;
  });

  window.addEventListener('mouseup', () => {
    playerState.dragging = false;
  });

  window.addEventListener('resize', () => {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Bind Launch Buttons Safely
  function bindLaunchTriggers() {
    const selectors = ['#tile-continue', '#btn-continue', '#start-game-btn', '#launch-world-btn'];
    selectors.forEach((sel) => {
      const btn = document.querySelector(sel);
      if (btn && !btn.dataset.worldBound) {
        btn.dataset.worldBound = '1';
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          enterWorld();
        });
      }
    });

    document.querySelectorAll('button, .tile, .bento-tile').forEach((el) => {
      if (el.dataset.worldBound) return;
      const txt = (el.textContent || '').toLowerCase();
      if (txt.includes('continue game') || txt.includes('launch 3d world') || txt.includes('enter 3d world')) {
        el.dataset.worldBound = '1';
        el.addEventListener('click', (e) => {
          e.preventDefault();
          enterWorld();
        });
      }
    });
  }

  RPG.enterWorld = enterWorld;
  RPG.exitWorld = exitWorld;

  bindLaunchTriggers();
  setInterval(bindLaunchTriggers, 1000);
})();
