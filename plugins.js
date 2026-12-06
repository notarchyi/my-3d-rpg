// plugins.js — Master Plugin Loader & Click/Modal Fix
window.RPG = window.RPG || {
  player: {
    name: localStorage.getItem('rpg_name') || 'Adventurer',
    heroClass: localStorage.getItem('rpg_class') || 'Knight',
    color: parseInt(localStorage.getItem('rpg_color') || '0xf59e0b', 16)
  },
  network: {
    isHost: false,
    roomCode: null,
    peers: {},
    broadcast: null
  },
  hooks: {}
};

// 1. Guarantee background 3D canvas never blocks clicks
function fixClickLayers() {
  const bg = document.getElementById('bg-canvas');
  if (bg) bg.style.pointerEvents = 'none';

  const ui = document.getElementById('ui-layer') || document.querySelector('.menu-shell');
  if (ui) {
    ui.style.position = 'relative';
    ui.style.zIndex = '10';
    ui.style.pointerEvents = 'auto';
  }
}

// 2. Wire up all menu tiles & modals reliably
function bindMenuUI() {
  fixClickLayers();

  const mpModal = document.getElementById('mp-modal');
  const heroModal = document.getElementById('hero-modal');

  const openModal = (el) => {
    if (!el) return;
    el.classList.remove('hidden');
    el.style.display = 'flex';
    el.style.zIndex = '100';
  };

  const closeModal = (el) => {
    if (!el) return;
    el.classList.add('hidden');
    el.style.display = 'none';
  };

  // Multiplayer tile & button
  ['tile-mp', 'btn-mp', 'open-mp'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.style.cursor = 'pointer';
      el.onclick = (e) => {
        e.stopPropagation();
        openModal(mpModal);
      };
    }
  });

  // Hero / Class customizer
  ['tile-hero', 'hero-badge', 'btn-hero'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.style.cursor = 'pointer';
      el.onclick = (e) => {
        e.stopPropagation();
        openModal(heroModal);
      };
    }
  });

  // Continue Game / Start 3D World
  ['tile-continue', 'btn-play', 'start-world-btn'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.style.cursor = 'pointer';
      el.onclick = (e) => {
        e.stopPropagation();
        if (typeof window.RPG.hooks.startWorld === 'function') {
          window.RPG.hooks.startWorld();
        } else {
          alert('3D World plugin (world.js) is next! Click Multiplayer to test co-op rooms right now.');
        }
      };
    }
  });

  // Other fantasy tiles feedback
  [
    ['tile-event', 'Crimson Shrine Event: Coming in a future update!'],
    ['tile-pass', 'Season 1 Battle Pass: Coming in a future update!'],
    ['tile-dlc', 'Sunken Realm Expansion: Coming in a future update!']
  ].forEach(([id, msg]) => {
    const el = document.getElementById(id);
    if (el) {
      el.style.cursor = 'pointer';
      el.onclick = () => alert(msg);
    }
  });

  // Close buttons
  document.querySelectorAll('.modal-close, #close-mp, #close-hero').forEach(btn => {
    btn.onclick = () => {
      closeModal(mpModal);
      closeModal(heroModal);
    };
  });

  // Class cards in Hero modal
  document.querySelectorAll('.class-card').forEach(card => {
    card.onclick = () => {
      document.querySelectorAll('.class-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      window.RPG.player.heroClass = card.dataset.class || 'Knight';
      window.RPG.player.color = parseInt(card.dataset.color || '0xf59e0b', 16);
      localStorage.setItem('rpg_class', window.RPG.player.heroClass);
      localStorage.setItem('rpg_color', '0x' + window.RPG.player.color.toString(16));
      if (typeof window.RPG.hooks.onClassChange === 'function') {
        window.RPG.hooks.onClassChange(window.RPG.player);
      }
      const badgeClass = document.getElementById('hud-class');
      if (badgeClass) badgeClass.textContent = window.RPG.player.heroClass;
    };
  });

  const saveHeroBtn = document.getElementById('save-hero-btn');
  if (saveHeroBtn) {
    saveHeroBtn.onclick = () => {
      const nameInput = document.getElementById('player-name-input') || document.getElementById('player-name');
      if (nameInput && nameInput.value.trim()) {
        window.RPG.player.name = nameInput.value.trim();
        localStorage.setItem('rpg_name', window.RPG.player.name);
        const hudName = document.getElementById('hud-name');
        if (hudName) hudName.textContent = window.RPG.player.name;
      }
      closeModal(heroModal);
    };
  }
}

// 3. Load all game plugins with cache-busting
const PLUGINS = [
  './menu3d.js',
  './multiplayer.js'
];

async function boot() {
  if (document.readyState === 'loading') {
    await new Promise(r => document.addEventListener('DOMContentLoaded', r));
  }
  bindMenuUI();
  const bust = Date.now();
  for (const src of PLUGINS) {
    try {
      await import(`${src}?v=${bust}`);
      fixClickLayers();
    } catch (err) {
      console.warn('Plugin load warning:', src, err);
    }
  }
  bindMenuUI();
}

boot();
