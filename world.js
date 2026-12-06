import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const CLASS_COLORS = {
  Knight: 0xd97706,
  Mage: 0x3b82f6,
  Ranger: 0x10b981
};

const CLASS_STATS = {
  Knight: { hp: 140, fp: 60, speed: 6.2, weapon: 'Greatsword' },
  Mage:   { hp: 90,  fp: 140, speed: 6.5, weapon: 'Glintstone Staff' },
  Ranger: { hp: 110, fp: 90,  speed: 7.4, weapon: 'Longbow' }
};

class EldenWorld {
  constructor() {
    this.active = false;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.playerMesh = null;
    this.weaponPivot = null;
    this.remotePlayers = new Map();
    this.keys = {};
    this.yaw = 0;
    this.pitch = 0.35;
    this.isDragging = false;
    this.lastMouse = { x: 0, y: 0 };

    this.pos = new THREE.Vector3(0, 0, 12);
    this.velY = 0;
    this.grounded = true;
    this.facing = Math.PI;

    // Soulslike combat state
    this.hp = 140;
    this.maxHp = 140;
    this.fp = 60;
    this.maxFp = 60;
    this.stamina = 100;
    this.maxStamina = 100;
    this.flasks = 3;
    this.runes = 0;

    this.isRolling = false;
    this.rollTimer = 0;
    this.rollDir = new THREE.Vector3();
    this.isAttacking = false;
    this.attackTimer = 0;
    this.invulnerable = false;

    this.boss = null;
    this.projectiles = [];
    this.gracePos = new THREE.Vector3(0, 0, 10);
    this.lastTime = performance.now();
    this.lastSync = 0;

    this.mountUI();
    this.bindLaunchers();
  }

  mountUI() {
    if (document.getElementById('elden-hud')) return;

    const style = document.createElement('style');
    style.textContent = `
      #elden-container { position: fixed; inset: 0; z-index: 50; display: none; background: #0c0e12; font-family: 'Cinzel', Georgia, serif; }
      #elden-canvas { width: 100%; height: 100%; display: block; }
      #elden-hud { position: fixed; inset: 0; pointer-events: none; z-index: 55; display: none; color: #f3e8d2; }

      /* Top-Left Soulslike Stat Bars */
      .souls-bars { position: absolute; top: 22px; left: 26px; display: flex; flex-direction: column; gap: 6px; width: 290px; }
      .souls-name { font-size: 0.95rem; letter-spacing: 1.5px; color: #eab308; text-shadow: 0 2px 6px #000; margin-bottom: 2px; }
      .bar-wrap { height: 11px; background: rgba(10, 10, 12, 0.85); border: 1px solid #6b5b3e; box-shadow: 0 2px 6px rgba(0,0,0,0.8); position: relative; }
      .bar-fill { height: 100%; transition: width 0.1s linear; }
      #bar-hp { background: linear-gradient(90deg, #7f1d1d, #dc2626); width: 100%; }
      #bar-fp { background: linear-gradient(90deg, #1e3a8a, #3b82f6); width: 100%; height: 9px; }
      #bar-st { background: linear-gradient(90deg, #14532d, #22c55e); width: 100%; height: 9px; }

      /* Bottom-Left Flask & Weapon Slot */
      .souls-quick { position: absolute; bottom: 26px; left: 26px; display: flex; align-items: flex-end; gap: 12px; }
      .flask-box {
        width: 58px; height: 68px; background: rgba(15, 18, 22, 0.9); border: 1px solid #b48a3e;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        box-shadow: 0 0 15px rgba(234, 179, 8, 0.25); position: relative;
      }
      .flask-icon { font-size: 1.6rem; }
      .flask-count { font-size: 0.85rem; font-weight: bold; color: #fde047; }
      .flask-key { position: absolute; top: 2px; right: 5px; font-size: 0.65rem; color: #9ca3af; font-family: sans-serif; }
      .weapon-tag { background: rgba(15, 18, 22, 0.85); border: 1px solid #57482f; padding: 8px 14px; font-size: 0.8rem; color: #d6c7a9; }

      /* Bottom-Right Rune Counter */
      .rune-box {
        position: absolute; bottom: 26px; right: 26px; background: rgba(12, 14, 18, 0.88);
        border: 1px solid #786238; padding: 8px 18px; display: flex; align-items: center; gap: 10px;
        font-size: 1.05rem; color: #fde68a; letter-spacing: 1px;
      }

      /* Boss Health Bar (Bottom Center) */
      .boss-hud {
        position: absolute; bottom: 95px; left: 50%; transform: translateX(-50%);
        width: min(620px, 85vw); text-align: center; transition: opacity 0.4s;
      }
      .boss-title { font-size: 1rem; letter-spacing: 2px; color: #f5e6c8; text-shadow: 0 2px 8px #000; margin-bottom: 5px; text-transform: uppercase; }
      .boss-bar-bg { height: 14px; background: rgba(10, 10, 12, 0.9); border: 1px solid #9a7b3e; box-shadow: 0 4px 12px #000; }
      .boss-bar-fill { height: 100%; background: linear-gradient(90deg, #991b1b, #ef4444); width: 100%; transition: width 0.15s; }

      /* Center Banner (SITE OF GRACE / ENEMY FELLED / YOU DIED) */
      #souls-banner {
        position: absolute; top: 38%; left: 0; width: 100%; text-align: center;
        background: linear-gradient(90deg, transparent, rgba(0,0,0,0.85) 25%, rgba(0,0,0,0.85) 75%, transparent);
        padding: 18px 0; font-size: 2.3rem; letter-spacing: 6px; text-transform: uppercase;
        opacity: 0; transform: scale(0.95); transition: all 0.45s ease; pointer-events: none;
      }
      #souls-banner.show { opacity: 1; transform: scale(1); }

      /* Prompt & Top-Right Menu Button */
      #grace-prompt {
        position: absolute; bottom: 155px; left: 50%; transform: translateX(-50%);
        background: rgba(12, 14, 18, 0.92); border: 1px solid #d97706; padding: 8px 20px;
        font-size: 0.9rem; color: #fde68a; display: none; letter-spacing: 1px;
      }
      .top-actions { position: absolute; top: 22px; right: 26px; display: flex; gap: 10px; pointer-events: auto; }
      .hud-btn {
        background: rgba(15, 18, 22, 0.9); border: 1px solid #856832; color: #f3e8d2;
        padding: 8px 14px; cursor: pointer; font-family: 'Cinzel', serif; font-size: 0.8rem;
      }
      .hud-btn:hover { border-color: #eab308; color: #fde047; }
      .controls-hint {
        position: absolute; top: 22px; left: 50%; transform: translateX(-50%);
        background: rgba(12, 14, 18, 0.75); border: 1px solid #3f382b; padding: 6px 14px;
        font-size: 0.72rem; color: #cbd5e1; font-family: sans-serif; white-space: nowrap;
      }
      .nameplate {
        position: fixed; transform: translate(-50%, -100%); background: rgba(10, 12, 16, 0.82);
        border: 1px solid #856832; color: #fef08a; padding: 2px 8px; font-size: 0.72rem;
        pointer-events: none; z-index: 56; white-space: nowrap; font-family: sans-serif;
      }
    `;
    document.head.appendChild(style);

    const container = document.createElement('div');
    container.id = 'elden-container';
    container.innerHTML = `<canvas id="elden-canvas"></canvas>`;
    document.body.appendChild(container);

    const hud = document.createElement('div');
    hud.id = 'elden-hud';
    hud.innerHTML = `
      <div class="souls-bars">
        <div class="souls-name" id="hud-hero-title">Tarnished [Knight]</div>
        <div class="bar-wrap"><div class="bar-fill" id="bar-hp"></div></div>
        <div class="bar-wrap" style="height:8px"><div class="bar-fill" id="bar-fp"></div></div>
        <div class="bar-wrap" style="height:8px"><div class="bar-fill" id="bar-st"></div></div>
      </div>

      <div class="controls-hint">WASD: Move • Shift: Dodge Roll • Click / F: Attack • R: Flask • E: Rest at Grace • Drag: Camera</div>

      <div class="top-actions">
        <button class="hud-btn" id="btn-exit-world">Leave Lands Between</button>
      </div>

      <div id="souls-banner">LOST GRACE DISCOVERED</div>
      <div id="grace-prompt">[E] Rest at Site of Grace</div>

      <div class="boss-hud" id="boss-hud">
        <div class="boss-title">Margit's Fallen Sentinel — Warden of the Erdtree</div>
        <div class="boss-bar-bg"><div class="boss-bar-fill" id="boss-hp-fill"></div></div>
      </div>

      <div class="souls-quick">
        <div class="flask-box">
          <span class="flask-key">[R]</span>
          <div class="flask-icon">🧪</div>
          <div class="flask-count" id="flask-count">3</div>
        </div>
        <div class="weapon-tag" id="weapon-label">Right Hand: Greatsword</div>
      </div>

      <div class="rune-box">
        <span>🟡</span>
        <span id="rune-count">0</span>
      </div>
    `;
    document.body.appendChild(hud);

    document.getElementById('btn-exit-world').addEventListener('click', () => this.exit());
  }

  bindLaunchers() {
    const launch = (e) => {
      e?.preventDefault();
      this.enter();
    };

    const hook = () => {
      ['tile-continue', 'btn-launch-world', 'start-game-btn'].forEach(id => {
        const el = document.getElementById(id);
        if (el && !el.dataset.eldenHooked) {
          el.dataset.eldenHooked = '1';
          el.addEventListener('click', launch);
        }
      });
    };
    hook();
    setInterval(hook, 1000);
  }

  enter() {
    if (this.active) return;
    this.active = true;

    const rpg = window.RPG || {};
    const pName = rpg.player?.name || document.getElementById('input-name')?.value || 'Tarnished';
    const pClass = rpg.player?.heroClass || 'Knight';
    const stats = CLASS_STATS[pClass] || CLASS_STATS.Knight;

    this.maxHp = stats.hp;
    this.hp = stats.hp;
    this.maxFp = stats.fp;
    this.fp = stats.fp;
    this.stamina = 100;
    this.flasks = 3;

    document.getElementById('hud-hero-title').textContent = `${pName} [${pClass}]`;
    document.getElementById('weapon-label').textContent = `Right Hand: ${stats.weapon}`;
    document.getElementById('elden-container').style.display = 'block';
    document.getElementById('elden-hud').style.display = 'block';

    if (!this.renderer) {
      this.initThree(pName, pClass);
    } else {
      this.updatePlayerAppearance(pName, pClass);
    }

    this.respawnAtGrace();
    this.showBanner('THE LANDS BETWEEN', '#eab308');
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  exit() {
    this.active = false;
    document.getElementById('elden-container').style.display = 'none';
    document.getElementById('elden-hud').style.display = 'none';
    document.querySelectorAll('.nameplate').forEach(el => el.remove());
  }

  initThree(pName, pClass) {
    const canvas = document.getElementById('elden-canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;

    this.scene = new THREE.Scene();
    // Golden-hour Limgrave mist & sky
    this.scene.background = new THREE.Color(0x1e242b);
    this.scene.fog = new THREE.FogExp2(0x1e242b, 0.017);

    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 220);

    // Atmospheric Lights (Warm Erdtree Golden Sun + Cool Sky Fill)
    const hemi = new THREE.HemisphereLight(0xfde68a, 0x1f2937, 0.85);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfbbf24, 2.1);
    sun.position.set(25, 45, -35);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    this.scene.add(sun);

    // Terrain: Weathered Stone & Mossy Limgrave Plateau
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(58, 62, 4, 48),
      new THREE.MeshStandardMaterial({ color: 0x263028, roughness: 0.92 })
    );
    ground.position.y = -2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Ancient Stone Boss Arena Ring
    const arenaFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(24, 24, 0.25, 48),
      new THREE.MeshStandardMaterial({ color: 0x373a40, roughness: 0.85 })
    );
    arenaFloor.position.set(0, 0.02, -14);
    arenaFloor.receiveShadow = true;
    this.scene.add(arenaFloor);

    // Giant Glowing Erdtree in the Distance
    this.buildErdtree();

    // Shattered Gothic Ruins & Pillars
    this.buildRuins();

    // Site of Grace (Golden Resting Point)
    this.buildSiteOfGrace();

    // Build Player Character (Armored Tarnished + Cape + Weapon)
    this.playerMesh = this.createCharacterMesh(pName, pClass, true);
    this.scene.add(this.playerMesh);

    // Build Boss Enemy
    this.spawnBoss();

    // Input Listeners
    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      const k = e.key.toLowerCase();
      this.keys[k] = true;
      if (k === 'shift') this.tryDodgeRoll();
      if (k === 'f') this.tryAttack();
      if (k === 'r') this.useFlask();
      if (k === 'e') this.tryRestAtGrace();
    });
    window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });

    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0 && !this.isDragging) this.tryAttack();
      this.isDragging = true;
      this.lastMouse = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('mouseup', () => { this.isDragging = false; });
    window.addEventListener('mousemove', (e) => {
      if (!this.isDragging || !this.active) return;
      this.yaw -= (e.clientX - this.lastMouse.x) * 0.0065;
      this.pitch = Math.max(0.1, Math.min(1.15, this.pitch + (e.clientY - this.lastMouse.y) * 0.005));
      this.lastMouse = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('resize', () => {
      if (!this.renderer) return;
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  buildErdtree() {
    const treeGroup = new THREE.Group();
    treeGroup.position.set(0, 0, -85);

    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 1.6,
      roughness: 0.4
    });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 7, 65, 16), trunkMat);
    trunk.position.y = 32;
    treeGroup.add(trunk);

    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.3,
      transparent: true,
      opacity: 0.85
    });
    for (let i = 0; i < 5; i++) {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(14 - i * 1.5, 1), canopyMat);
      crown.position.set((Math.random() - 0.5) * 14, 54 + i * 4, (Math.random() - 0.5) * 10);
      treeGroup.add(crown);
    }

    const erdLight = new THREE.PointLight(0xfbbf24, 4, 140);
    erdLight.position.set(0, 40, 10);
    treeGroup.add(erdLight);

    this.scene.add(treeGroup);
  }

  buildRuins() {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.9 });
    const coords = [
      [-18, -8, 7], [18, -8, 9], [-22, -24, 11], [22, -24, 6],
      [-12, 16, 5], [14, 15, 8], [-28, 4, 10], [27, 2, 7]
    ];
    coords.forEach(([x, z, h]) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.2, h, 2.2), stoneMat);
      pillar.position.set(x, h / 2 - 0.3, z);
      pillar.rotation.z = (Math.random() - 0.5) * 0.14;
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      this.scene.add(pillar);
    });

    // Golden falling leaves
    const geo = new THREE.BufferGeometry();
    const count = 160;
    const pts = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pts[i * 3] = (Math.random() - 0.5) * 90;
      pts[i * 3 + 1] = Math.random() * 25;
      pts[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    this.goldenLeaves = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: 0xfde047, size: 0.22 })
    );
    this.scene.add(this.goldenLeaves);
  }

  buildSiteOfGrace() {
    const group = new THREE.Group();
    group.position.copy(this.gracePos);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.3, 0.2, 16),
      new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.9 })
    );
    group.add(base);

    const flame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 2.2 })
    );
    flame.position.y = 0.75;
    group.add(flame);
    this.graceFlame = flame;

    const light = new THREE.PointLight(0xfbbf24, 2.5, 12);
    light.position.y = 1.1;
    group.add(light);

    this.scene.add(group);
  }

  createCharacterMesh(name, heroClass, isLocal = false) {
    const group = new THREE.Group();
    const color = CLASS_COLORS[heroClass] || CLASS_COLORS.Knight;

    // Armored Torso
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.65, roughness: 0.35 });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.95, 12), armorMat);
    torso.position.y = 0.95;
    torso.castShadow = true;
    group.add(torso);

    // Class-colored Cloak / Cape
    const capeMat = new THREE.MeshStandardMaterial({ color, roughness: 0.8, side: THREE.DoubleSide });
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.95, 0.08), capeMat);
    cape.position.set(0, 0.9, -0.22);
    cape.rotation.x = 0.16;
    group.add(cape);

    // Helm / Hood
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), armorMat);
    head.position.y = 1.62;
    head.castShadow = true;
    group.add(head);

    // Glowing Visor Slit
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.06, 0.12),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    visor.position.set(0, 1.63, 0.2);
    group.add(visor);

    // Weapon Pivot (Right Hand)
    const pivot = new THREE.Group();
    pivot.position.set(0.42, 1.05, 0.15);

    if (heroClass === 'Mage') {
      const staff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.04, 1.7, 8),
        new THREE.MeshStandardMaterial({ color: 0x78350f })
      );
      staff.position.y = 0.4;
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14),
        new THREE.MeshBasicMaterial({ color: 0x60a5fa })
      );
      orb.position.y = 1.3;
      pivot.add(staff, orb);
    } else if (heroClass === 'Ranger') {
      const bow = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.03, 6, 16, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0x92400e })
      );
      bow.rotation.z = -Math.PI / 2;
      bow.position.set(0, 0.1, 0.25);
      pivot.add(bow);
    } else {
      // Greatsword
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 1.55, 0.04),
        new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.85, roughness: 0.2 })
      );
      blade.position.set(0, 0.72, 0.15);
      blade.rotation.x = 0.35;
      const guard = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.07, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.8 })
      );
      guard.position.set(0, 0.05, 0.05);
      pivot.add(blade, guard);
    }

    group.add(pivot);
    if (isLocal) this.weaponPivot = pivot;

    // Nameplate
    const tag = document.createElement('div');
    tag.className = 'nameplate';
    tag.textContent = `${name} [${heroClass}]`;
    document.body.appendChild(tag);
    group.userData.nameplate = tag;

    return group;
  }

  updatePlayerAppearance(name, heroClass) {
    if (this.playerMesh) {
      this.playerMesh.userData.nameplate?.remove();
      this.scene.remove(this.playerMesh);
    }
    this.playerMesh = this.createCharacterMesh(name, heroClass, true);
    this.scene.add(this.playerMesh);
  }

  spawnBoss() {
    if (this.boss?.mesh) this.scene.remove(this.boss.mesh);

    const group = new THREE.Group();
    group.position.set(0, 0, -16);

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.7, roughness: 0.3 });
    const cloakMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.85 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 2.8, 12), cloakMat);
    body.position.y = 1.4;
    body.castShadow = true;
    group.add(body);

    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 1.0), bodyMat);
    chest.position.y = 2.2;
    group.add(chest);

    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55), bodyMat);
    head.position.y = 3.15;
    group.add(head);

    // Boss Glowing Great Hammer
    const hammerPivot = new THREE.Group();
    hammerPivot.position.set(1.2, 2.2, 0.3);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8), bodyMat);
    shaft.position.y = 0.8;
    const headHammer = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.7, 1.2),
      new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x991b1b, emissiveIntensity: 0.8 })
    );
    headHammer.position.y = 2.1;
    hammerPivot.add(shaft, headHammer);
    group.add(hammerPivot);

    this.scene.add(group);
    this.boss = {
      mesh: group,
      hammer: hammerPivot,
      hp: 600,
      maxHp: 600,
      alive: true,
      attackCooldown: 2.0,
      swingTimer: 0
    };
    document.getElementById('boss-hud').style.opacity = '1';
    document.getElementById('boss-hp-fill').style.width = '100%';
  }

  tryDodgeRoll() {
    if (this.isRolling || this.stamina < 22) return;
    this.stamina -= 22;
    this.isRolling = true;
    this.invulnerable = true;
    this.rollTimer = 0.42;

    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const dir = new THREE.Vector3();
    if (this.keys['w']) dir.add(forward);
    if (this.keys['s']) dir.sub(forward);
    if (this.keys['d']) dir.add(right);
    if (this.keys['a']) dir.sub(right);
    if (dir.lengthSq() === 0) dir.set(Math.sin(this.facing), 0, Math.cos(this.facing));
    this.rollDir.copy(dir.normalize());
  }

  tryAttack() {
    if (this.isAttacking || this.isRolling || this.stamina < 18) return;
    this.stamina -= 18;
    this.isAttacking = true;
    this.attackTimer = 0.38;

    const heroClass = window.RPG?.player?.heroClass || 'Knight';
    const lookDir = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing)).normalize();

    if (heroClass === 'Mage' || heroClass === 'Ranger') {
      // Ranged Glintstone Bolt / Spectral Arrow
      const isMage = heroClass === 'Mage';
      const bolt = new THREE.Mesh(
        isMage ? new THREE.SphereGeometry(0.22, 8, 8) : new THREE.ConeGeometry(0.1, 0.7, 6),
        new THREE.MeshBasicMaterial({ color: isMage ? 0x38bdf8 : 0x34d399 })
      );
      bolt.position.copy(this.pos).add(new THREE.Vector3(0, 1.2, 0)).addScaledVector(lookDir, 0.8);
      if (!isMage) {
        bolt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), lookDir);
      }
      this.scene.add(bolt);
      this.projectiles.push({ mesh: bolt, vel: lookDir.clone().multiplyScalar(26), life: 1.5, dmg: isMage ? 55 : 45 });
    } else {
      // Knight Greatsword Cleave
      if (this.boss?.alive) {
        const dist = this.pos.distanceTo(this.boss.mesh.position);
        if (dist < 4.4) {
          this.damageBoss(75);
        }
      }
    }
  }

  damageBoss(amount) {
    if (!this.boss?.alive) return;
    this.boss.hp = Math.max(0, this.boss.hp - amount);
    document.getElementById('boss-hp-fill').style.width = `${(this.boss.hp / this.boss.maxHp) * 100}%`;

    if (this.boss.hp <= 0) {
      this.boss.alive = false;
      this.scene.remove(this.boss.mesh);
      document.getElementById('boss-hud').style.opacity = '0';
      this.runes += 2500;
      document.getElementById('rune-count').textContent = this.runes.toLocaleString();
      this.showBanner('GREAT ENEMY FELLED', '#fde047');
    }
  }

  damagePlayer(amount) {
    if (this.invulnerable || this.hp <= 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnerable = true;
    setTimeout(() => { this.invulnerable = false; }, 650);

    if (this.hp <= 0) {
      this.runes = 0;
      document.getElementById('rune-count').textContent = '0';
      this.showBanner('YOU DIED', '#dc2626');
      setTimeout(() => this.respawnAtGrace(), 2200);
    }
  }

  useFlask() {
    if (this.flasks <= 0 || this.hp >= this.maxHp) return;
    this.flasks--;
    this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.6));
    document.getElementById('flask-count').textContent = this.flasks;
  }

  tryRestAtGrace() {
    if (this.pos.distanceTo(this.gracePos) > 3.6) return;
    this.hp = this.maxHp;
    this.fp = this.maxFp;
    this.stamina = this.maxStamina;
    this.flasks = 3;
    document.getElementById('flask-count').textContent = '3';
    this.spawnBoss();
    this.showBanner('LOST GRACE DISCOVERED', '#eab308');
  }

  respawnAtGrace() {
    this.pos.set(0, 0, 12);
    this.hp = this.maxHp;
    this.fp = this.maxFp;
    this.stamina = this.maxStamina;
    this.flasks = 3;
    document.getElementById('flask-count').textContent = '3';
    if (!this.boss?.alive) this.spawnBoss();
  }

  showBanner(text, color = '#eab308') {
    const el = document.getElementById('souls-banner');
    el.textContent = text;
    el.style.color = color;
    el.classList.add('show');
    clearTimeout(this.bannerTimeout);
    this.bannerTimeout = setTimeout(() => el.classList.remove('show'), 2400);
  }

  loop(now) {
    if (!this.active) return;
    requestAnimationFrame((t) => this.loop(t));

    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    this.updatePlayer(dt);
    this.updateProjectiles(dt);
    this.updateBoss(dt);
    this.updateRemotePlayers();
    this.updateHUD();

    if (this.graceFlame) {
      this.graceFlame.rotation.y += dt * 2.5;
      this.graceFlame.position.y = 0.75 + Math.sin(now * 0.004) * 0.08;
    }
    if (this.goldenLeaves) {
      this.goldenLeaves.rotation.y += dt * 0.04;
    }

    this.renderer.render(this.scene, this.camera);
  }

  updatePlayer(dt) {
    const heroClass = window.RPG?.player?.heroClass || 'Knight';
    const baseSpeed = (CLASS_STATS[heroClass]?.speed || 6.2);

    // Camera keyboard orbit
    if (this.keys['q']) this.yaw += dt * 2.0;
    if (this.keys['e'] && this.pos.distanceTo(this.gracePos) > 3.6) this.yaw -= dt * 2.0;

    if (this.isRolling) {
      this.rollTimer -= dt;
      this.pos.addScaledVector(this.rollDir, 13.5 * dt);
      this.playerMesh.rotation.x = ((0.42 - this.rollTimer) / 0.42) * Math.PI * 2;
      if (this.rollTimer <= 0) {
        this.isRolling = false;
        this.invulnerable = false;
        this.playerMesh.rotation.x = 0;
      }
    } else {
      const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      const move = new THREE.Vector3();

      if (this.keys['w'] || this.keys['arrowup']) move.add(forward);
      if (this.keys['s'] || this.keys['arrowdown']) move.sub(forward);
      if (this.keys['d'] || this.keys['arrowright']) move.add(right);
      if (this.keys['a'] || this.keys['arrowleft']) move.sub(right);

      if (move.lengthSq() > 0) {
        move.normalize();
        this.pos.addScaledVector(move, baseSpeed * dt);
        this.facing = Math.atan2(move.x, move.z);
      }

      // Regenerate Stamina
      this.stamina = Math.min(this.maxStamina, this.stamina + 26 * dt);
    }

    // Jump
    if (this.keys[' '] && this.grounded) {
      this.velY = 8.5;
      this.grounded = false;
    }
    this.velY -= 22 * dt;
    this.pos.y += this.velY * dt;
    if (this.pos.y <= 0) {
      this.pos.y = 0;
      this.velY = 0;
      this.grounded = true;
    }

    // Keep on plateau
    const r = Math.hypot(this.pos.x, this.pos.z);
    if (r > 54) {
      this.pos.x *= 54 / r;
      this.pos.z *= 54 / r;
    }

    // Weapon swing animation
    if (this.isAttacking && this.weaponPivot) {
      this.attackTimer -= dt;
      this.weaponPivot.rotation.x = Math.sin((1 - this.attackTimer / 0.38) * Math.PI) * 1.8;
      if (this.attackTimer <= 0) {
        this.isAttacking = false;
        this.weaponPivot.rotation.x = 0;
      }
    }

    this.playerMesh.position.copy(this.pos);
    this.playerMesh.rotation.y = this.facing;

    // Third-person Soulslike camera follow
    const camDist = 7.5;
    const camX = this.pos.x + Math.sin(this.yaw) * Math.cos(this.pitch) * camDist;
    const camY = this.pos.y + 1.8 + Math.sin(this.pitch) * camDist;
    const camZ = this.pos.z + Math.cos(this.yaw) * Math.cos(this.pitch) * camDist;
    this.camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.18);
    this.camera.lookAt(this.pos.x, this.pos.y + 1.4, this.pos.z);

    // Site of Grace prompt
    const nearGrace = this.pos.distanceTo(this.gracePos) < 3.6;
    document.getElementById('grace-prompt').style.display = nearGrace ? 'block' : 'none';
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);

      if (this.boss?.alive && p.mesh.position.distanceTo(this.boss.mesh.position.clone().add(new THREE.Vector3(0, 1.8, 0))) < 2.2) {
        this.damageBoss(p.dmg);
        p.life = 0;
      }

      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  updateBoss(dt) {
    if (!this.boss?.alive) return;
    const bPos = this.boss.mesh.position;
    const dist = bPos.distanceTo(this.pos);

    // Aggro when player enters the stone ring
    if (dist < 28) {
      const dir = new THREE.Vector3().subVectors(this.pos, bPos);
      dir.y = 0;
      const angle = Math.atan2(dir.x, dir.z);
      this.boss.mesh.rotation.y = angle;

      if (dist > 3.6) {
        dir.normalize();
        bPos.addScaledVector(dir, 3.4 * dt);
      } else {
        this.boss.attackCooldown -= dt;
        if (this.boss.attackCooldown <= 0) {
          this.boss.attackCooldown = 2.1;
          this.boss.swingTimer = 0.45;
          if (dist < 4.2) this.damagePlayer(32);
        }
      }
    }

    if (this.boss.swingTimer > 0) {
      this.boss.swingTimer -= dt;
      this.boss.hammer.rotation.x = Math.sin((1 - this.boss.swingTimer / 0.45) * Math.PI) * 2.0;
    } else {
      this.boss.hammer.rotation.x = 0;
    }
  }

  updateRemotePlayers() {
    const net = window.RPG?.network;
    if (!net || !net.connected) return;

    const now = performance.now();
    if (now - this.lastSync > 65) {
      this.lastSync = now;
      net.broadcast?.({
        type: 'world_pos',
        id: net.peerId,
        name: window.RPG?.player?.name || 'Cooperator',
        heroClass: window.RPG?.player?.heroClass || 'Knight',
        x: this.pos.x,
        y: this.pos.y,
        z: this.pos.z,
        ry: this.facing
      });
    }

    const peers = window.RPG?.remoteStates || {};
    Object.entries(peers).forEach(([id, state]) => {
      if (!state || state.x === undefined) return;
      let mesh = this.remotePlayers.get(id);
      if (!mesh) {
        mesh = this.createCharacterMesh(state.name || 'Phantom', state.heroClass || 'Knight', false);
        this.scene.add(mesh);
        this.remotePlayers.set(id, mesh);
      }
      mesh.position.lerp(new THREE.Vector3(state.x, state.y || 0, state.z), 0.25);
      mesh.rotation.y = state.ry || 0;
      this.projectNameplate(mesh);
    });

    this.projectNameplate(this.playerMesh);
  }

  projectNameplate(mesh) {
    const tag = mesh?.userData?.nameplate;
    if (!tag || !this.camera) return;
    const headPos = mesh.position.clone().add(new THREE.Vector3(0, 2.25, 0));
    headPos.project(this.camera);
    if (headPos.z > 1) {
      tag.style.display = 'none';
      return;
    }
    tag.style.display = 'block';
    tag.style.left = `${(headPos.x * 0.5 + 0.5) * window.innerWidth}px`;
    tag.style.top = `${(-headPos.y * 0.5 + 0.5) * window.innerHeight}px`;
  }

  updateHUD() {
    document.getElementById('bar-hp').style.width = `${(this.hp / this.maxHp) * 100}%`;
    document.getElementById('bar-fp').style.width = `${(this.fp / this.maxFp) * 100}%`;
    document.getElementById('bar-st').style.width = `${(this.stamina / this.maxStamina) * 100}%`;
  }
}

window.EldenWorld = new EldenWorld();
