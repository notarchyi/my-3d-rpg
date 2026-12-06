window.RPG = window.RPG || {
  player: {
    name: 'Adventurer',
    heroClass: 'Knight',
    color: 0xf59e0b,
    hp: 100,
    maxHp: 100,
    stamina: 100,
    maxStamina: 100
  },
  network: {
    isHost: false,
    roomCode: null,
    peers: {},
    broadcast: null
  },
  hooks: {}
};

(async function bootPlugins() {
  const v = Date.now();
  const bg = document.getElementById('bg-canvas');
  if (bg) bg.style.pointerEvents = 'none';

  const modules = ['./menu3d.js', './multiplayer.js', './world.js'];
  for (const mod of modules) {
    try {
      await import(`${mod}?v=${v}`);
    } catch (err) {
      console.warn('Plugin load warning:', mod, err);
    }
  }
})();
