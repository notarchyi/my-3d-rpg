import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'https://unpkg.com/three@0.160.0/examples/jsm/utils/SkeletonUtils.js';

const loader = new GLTFLoader();

const MODEL_URLS = {
  Knight: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb',
  Mage: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Xbot.glb',
  Ranger: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb',
  Boss: 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/RobotExpressive/RobotExpressive.glb'
};

const CLASS_TINTS = {
  Knight: { color: 0xf59e0b, weapon: 'greatsword' },
  Mage:   { color: 0x38bdf8, weapon: 'staff' },
  Ranger: { color: 0x10b981, weapon: 'bow' }
};

const BOSS_STYLES = {
  Ilyria:    { color: 0xfbbf24, scale: 2.3 },
  Astraluna: { color: 0x38bdf8, scale: 2.5 },
  Tristalya: { color: 0xef4444, scale: 2.5 },
  Solaria:   { color: 0xf97316, scale: 2.4 },
  Florian:   { color: 0x22c55e, scale: 2.4 }
};

const gltfCache = {};
const mixers = [];

function loadGLTF(url) {
  if (!gltfCache[url]) {
    gltfCache[url] = new Promise((resolve, reject) => {
      loader.load(url, resolve, undefined, reject);
    });
  }
  return gltfCache[url];
}

function clearOldMeshes(group) {
  const toRemove = [];
  group.traverse((child) => {
    if (child !== group && !child.userData.keepUI) {
      toRemove.push(child);
    }
  });
  toRemove.forEach((c) => {
    if (c.parent) c.parent.remove(c);
  });
}

function attachWeapon(parent, type, accentHex) {
  const wGroup = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
  const glowMat = new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.7 });

  if (type === 'greatsword') {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 0.03), metalMat);
    blade.position.y = 0.85;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.08), glowMat);
    guard.position.y = 0.08;
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35), metalMat);
    hilt.position.y = -0.12;
    wGroup.add(blade, guard, hilt);
  } else if (type === 'staff') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.75), metalMat);
    shaft.position.y = 0.85;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), glowMat);
    orb.position.y = 1.8;
    wGroup.add(shaft, orb);
  } else {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.03, 8, 20, Math.PI), glowMat);
    arc.rotation.z = -Math.PI / 2;
    arc.position.y = 0.8;
    wGroup.add(arc);
  }

  wGroup.position.set(0.45, 0.95, 0.25);
  wGroup.rotation.x = 0.35;
  parent.add(wGroup);
  return wGroup;
}

async function upgradePlayerGroup(group, heroClass = 'Knight') {
  if (group.userData.glbApplied === heroClass) return;
  group.userData.glbApplied = heroClass;

  const cfg = CLASS_TINTS[heroClass] || CLASS_TINTS.Knight;
  const url = MODEL_URLS[heroClass] || MODEL_URLS.Knight;

  try {
    const gltf = await loadGLTF(url);
    clearOldMeshes(group);

    const model = SkeletonUtils.clone(gltf.scene);
    model.scale.set(1.25, 1.25, 1.25);
    model.rotation.y = Math.PI;
    model.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
        if (node.material) {
          node.material = node.material.clone();
          node.material.emissive = new THREE.Color(cfg.color);
          node.material.emissiveIntensity = 0.14;
        }
      }
    });

    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 32),
      new THREE.MeshBasicMaterial({ color: cfg.color, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.03;

    const weapon = attachWeapon(model, cfg.weapon, cfg.color);
    group.add(model, aura);

    if (gltf.animations && gltf.animations.length > 0) {
      const mixer = new THREE.AnimationMixer(model);
      const idleClip = gltf.animations.find((a) => /idle/i.test(a.name)) || gltf.animations[0];
      const runClip = gltf.animations.find((a) => /run|walk/i.test(a.name)) || idleClip;

      const idleAction = mixer.clipAction(idleClip);
      const runAction = mixer.clipAction(runClip);
      idleAction.play();

      mixers.push({ mixer, group, idleAction, runAction, weapon, lastPos: group.position.clone(), active: 'idle' });
    }
  } catch (err) {
    console.warn('[Models] GLB load fallback:', err);
  }
}

async function upgradeBossGroup(group, regionName = 'Ilyria') {
  if (group.userData.glbBossApplied) return;
  group.userData.glbBossApplied = true;

  const style = BOSS_STYLES[regionName] || BOSS_STYLES.Ilyria;

  try {
    const gltf = await loadGLTF(MODEL_URLS.Boss);
    clearOldMeshes(group);

    const bossModel = SkeletonUtils.clone(gltf.scene);
    bossModel.scale.set(style.scale, style.scale, style.scale);
    bossModel.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
        if (node.material) {
          node.material = node.material.clone();
          node.material.color.lerp(new THREE.Color(style.color), 0.55);
          node.material.emissive = new THREE.Color(style.color);
          node.material.emissiveIntensity = 0.25;
        }
      }
    });

    const leftAxe = attachWeapon(bossModel, 'greatsword', style.color);
    leftAxe.position.set(1.1, 1.8, 0.3);
    leftAxe.scale.set(1.5, 1.5, 1.5);

    const rightAxe = attachWeapon(bossModel, 'greatsword', style.color);
    rightAxe.position.set(-1.1, 1.8, 0.3);
    rightAxe.scale.set(1.5, 1.5, 1.5);

    group.add(bossModel);

    if (gltf.animations && gltf.animations.length > 0) {
      const mixer = new THREE.AnimationMixer(bossModel);
      const clip = gltf.animations.find((a) => /idle|walk|combat|dance/i.test(a.name)) || gltf.animations[0];
      mixer.clipAction(clip).play();
      mixers.push({ mixer, group, isBoss: true });
    }
  } catch (err) {
    console.warn('[Models] Boss GLB load fallback:', err);
  }
}

const clock = new THREE.Clock();

function scanAndUpgradeScene() {
  const RPG = window.RPG;
  if (!RPG || !RPG.scene) return;

  const heroClass = (RPG.player && RPG.player.heroClass) || 'Knight';

  RPG.scene.traverse((obj) => {
    if (obj.userData && (obj.userData.isPlayer || obj.name === 'localPlayer')) {
      upgradePlayerGroup(obj, heroClass);
    }
    if (obj.userData && obj.userData.isRemotePlayer) {
      upgradePlayerGroup(obj, obj.userData.heroClass || 'Knight');
    }
    if (obj.userData && (obj.userData.isBoss || obj.name === 'regionalBoss')) {
      upgradeBossGroup(obj, obj.userData.region || 'Ilyria');
    }
  });
}

function updateAnimations() {
  requestAnimationFrame(updateAnimations);
  const dt = Math.min(clock.getDelta(), 0.1);
  scanAndUpgradeScene();

  for (const entry of mixers) {
    entry.mixer.update(dt);
    if (!entry.isBoss && entry.lastPos) {
      const moved = entry.group.position.distanceTo(entry.lastPos);
      entry.lastPos.copy(entry.group.position);

      const shouldRun = moved > 0.015;
      if (shouldRun && entry.active !== 'run') {
        entry.idleAction.fadeOut(0.18);
        entry.runAction.reset().fadeIn(0.18).play();
        entry.active = 'run';
      } else if (!shouldRun && entry.active !== 'idle') {
        entry.runAction.fadeOut(0.18);
        entry.idleAction.reset().fadeIn(0.18).play();
        entry.active = 'idle';
      }
    }
  }
}

// Preload models immediately
Object.values(MODEL_URLS).forEach((u) => loadGLTF(u).catch(() => {}));
updateAnimations();
console.log('[Meluna] Real 3D GLB rigged models plugin active.');
