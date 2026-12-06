import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

window.RPG = {
  THREE,
  player: {
    name: 'Adventurer',
    heroClass: 'Knight',
    color: 0xd97706
  },
  network: {
    roomCode: null,
    isHost: false,
    peers: {}
  },
  hooks: {}
};

const v = Date.now();

async function boot() {
  try {
    await import(`./menu3d.js?v=${v}`);
    await import(`./multiplayer.js?v=${v}`);
    console.log('Realm of Embers plugins loaded cleanly.');
  } catch (err) {
    console.error('Plugin load error:', err);
  }
}

boot();
