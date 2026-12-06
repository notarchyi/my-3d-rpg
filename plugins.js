// ============================================================
// MASTER PLUGIN LOADER (plugins.js)
// Add new feature scripts to the PLUGINS list below.
// index.html stays permanent forever!
// ============================================================

window.RPG = {
  version: 'v0.3',
  player: {
    name: 'Adventurer',
    heroClass: 'Knight',
    colorHex: 0xd4af37,
    colorCss: '#d4af37'
  },
  network: {
    isHost: false,
    roomCode: null,
    peers: {}
  },
  hooks: {}
};

const PLUGINS = [
  './menu3d.js',
  './multiplayer.js'
  // Future updates — just uncomment or add new .js files here:
  // './world.js',
  // './combat.js',
  // './enemies.js'
];

async function bootPlugins() {
  for (const path of PLUGINS) {
    try {
      await import(path);
      console.log('[RPG Plugin Loaded]', path);
    } catch (err) {
      console.warn('[RPG Plugin Skipped/Pending]', path, err);
    }
  }
}

bootPlugins();
