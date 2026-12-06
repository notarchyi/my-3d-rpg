// plugins.js — Master Plugin Loader with Scene Capture & Cache-Busting
import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const OrigScene = THREE.Scene;
window.RPG = window.RPG || {
  player: { name: 'Adventurer', class: 'Knight', level: 1, runes: 0 },
  network: { connected: false, isHost: false, roomCode: '', peers: {} },
  hooks: {}
};

// Capture the active Three.js world scene automatically
const _scenes = [];
const _origAdd = OrigScene.prototype.add;
OrigScene.prototype.add = function(...args) {
  if (!_scenes.includes(this)) {
    _scenes.push(this);
    if (_scenes.length >= 2) window.RPG.scene = this;
  }
  return _origAdd.apply(this, args);
};

// Ensure background menu canvas never blocks clicks
const bgCanvas = document.getElementById('bg-canvas');
if (bgCanvas) bgCanvas.style.pointerEvents = 'none';

const PLUGINS = [
  './menu3d.js',
  './multiplayer.js',
  './world.js',
  './models.js',
  './weapons.js'
];

const bust = Date.now();
for (const path of PLUGINS) {
  import(`${path}?v=${bust}`).catch(err => {
    console.warn('[RPG Plugin] Optional or loading note for', path, err);
  });
}
