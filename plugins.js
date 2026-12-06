// Master Plugin Loader for Realm of Embers
window.RPG = window.RPG || {
  player: {
    name: 'Adventurer',
    cls: 'Knight',
    color: 0xf59e0b,
    hp: 100,
    maxHp: 100,
    stamina: 100,
    runes: 0
  },
  network: {
    peer: null,
    isHost: false,
    roomCode: null,
    connections: {},
    players: {}
  },
  hooks: {}
};

const PLUGINS = [
  './menu3d.js',
  './multiplayer.js',
  './world.js',
  './models.js',
  './weapons.js'
];

(async function loadPlugins() {
  const ver = Date.now();
  for (const src of PLUGINS) {
    try {
      await import(`${src}?v=${ver}`);
      console.log(`[RPG Plugin Loaded] ${src}`);
    } catch (err) {
      console.warn(`[RPG Plugin Skipped] ${src}:`, err);
    }
  }
})();
