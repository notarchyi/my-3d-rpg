// plugins.js — Master Modular Plugin Loader (Auto Cache-Busting)
(function () {
  window.RPG = window.RPG || {
    player: {
      name: 'Tarnished',
      heroClass: 'Knight',
      color: '#f59e0b'
    },
    network: {
      peer: null,
      connections: [],
      isHost: false,
      roomCode: null,
      players: {}
    },
    hooks: {}
  };

  // Ensure background 3D canvas never blocks UI clicks
  const bgCanvas = document.getElementById('bg-canvas');
  if (bgCanvas) bgCanvas.style.pointerEvents = 'none';

  // Wire up modal triggers safely
  function bindModal(triggerId, modalId) {
    const trigger = document.getElementById(triggerId);
    const modal = document.getElementById(modalId);
    if (trigger && modal) {
      trigger.addEventListener('click', () => modal.classList.remove('hidden'));
    }
  }

  bindModal('tile-mp', 'modal-mp');
  bindModal('tile-hero', 'modal-hero');
  bindModal('footer-hero', 'modal-hero');
  bindModal('tile-event', 'modal-event');
  bindModal('tile-bp', 'modal-bp');
  bindModal('tile-dlc', 'modal-dlc');

  document.querySelectorAll('.modal-close, [data-close]').forEach(btn => {
    btn.addEventListener('click', () => {
      const overlay = btn.closest('.modal-overlay');
      if (overlay) overlay.classList.add('hidden');
    });
  });

  // Hero & Class customization sync
  const nameInput = document.getElementById('hero-name-input');
  const displayHeroName = document.getElementById('display-hero-name');
  const displayHeroClass = document.getElementById('display-hero-class');

  if (nameInput) {
    nameInput.addEventListener('input', () => {
      const val = nameInput.value.trim() || 'Tarnished';
      window.RPG.player.name = val;
      if (displayHeroName) displayHeroName.textContent = val;
    });
  }

  document.querySelectorAll('.class-option, .class-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.class-option, .class-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      const cls = card.dataset.class || 'Knight';
      window.RPG.player.heroClass = cls;
      if (displayHeroClass) displayHeroClass.textContent = cls;
    });
  });

  // Load all active game plugins with automatic cache-busting
  const plugins = [
    './menu3d.js',
    './multiplayer.js',
    './world.js',
    './models.js'
  ];

  const v = Date.now();
  plugins.forEach(src => {
    import(`${src}?v=${v}`).catch(err => {
      console.warn(`[RPG Plugin Loader] Optional or pending plugin ${src}:`, err);
    });
  });
})();
