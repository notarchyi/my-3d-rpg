// multiplayer.js — Self-Healing PeerJS Co-op Lobby Plugin
(function () {
  if (window.__EMBER_MP_INIT__) return;
  window.__EMBER_MP_INIT__ = true;

  const state = {
    peer: null,
    isHost: false,
    roomCode: '',
    connections: [],
    hostConn: null,
    players: {}
  };

  window.RPG = window.RPG || {};
  window.RPG.network = state;

  function getLocalPlayer() {
    const p = (window.RPG && window.RPG.player) || {};
    const nameInput = document.querySelector('#hero-name-input, #player-name, input[placeholder*="name" i]');
    const name = (nameInput && nameInput.value.trim()) || p.name || 'Adventurer';
    const cls = p.heroClass || p.class || 'Knight';
    const color = p.color || '#f59e0b';
    return { name, heroClass: cls, color };
  }

  function loadPeerJS() {
    return new Promise((resolve, reject) => {
      if (window.Peer) return resolve(window.Peer);
      const existing = document.querySelector('script[src*="peerjs"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.Peer));
        existing.addEventListener('error', reject);
        return;
      }
      const s = document.createElement('script');
      s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
      s.onload = () => resolve(window.Peer);
      s.onerror = () => reject(new Error('Failed to load PeerJS CDN'));
      document.head.appendChild(s);
    });
  }

  function ensureModal() {
    let modal = document.getElementById('ember-mp-modal');
    if (modal) return modal;

    const oldModal = document.getElementById('modal-mp');
    if (oldModal) oldModal.remove();

    modal = document.createElement('div');
    modal.id = 'ember-mp-modal';
    modal.style.cssText = [
      'position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;',
      'background:rgba(4,10,16,0.82);backdrop-filter:blur(6px);padding:16px;'
    ].join('');

    modal.innerHTML = `
      <div style="
        width:100%;max-width:440px;background:linear-gradient(180deg,#0c1d29,#07121a);
        border:2px solid #c9a154;border-radius:10px;padding:24px 26px;color:#f4ebd9;
        box-shadow:0 20px 50px rgba(0,0,0,0.8),inset 0 0 24px rgba(201,161,84,0.12);
        font-family:'Cinzel',Georgia,serif;position:relative;
      ">
        <button id="emp-close" style="
          position:absolute;top:12px;right:14px;background:none;border:none;color:#c9a154;
          font-size:22px;cursor:pointer;line-height:1;
        ">&times;</button>

        <h2 style="margin:0 0 4px;font-size:22px;letter-spacing:2px;color:#f5d58c;text-align:center;">
          CO-OP PARTY LOBBY
        </h2>
        <div id="emp-status" style="
          font-family:system-ui,sans-serif;font-size:13px;color:#8bb3c9;text-align:center;margin-bottom:18px;
        ">Create a room or enter a friend's code</div>

        <div id="emp-setup">
          <button id="emp-create-btn" style="
            width:100%;padding:12px;border:1px solid #f5d58c;border-radius:6px;cursor:pointer;
            background:linear-gradient(135deg,#c9a154,#9a732c);color:#081219;font-weight:700;
            font-size:15px;letter-spacing:1px;margin-bottom:14px;
          ">CREATE CO-OP ROOM</button>

          <div style="display:flex;gap:8px;">
            <input id="emp-code-input" type="text" placeholder="EMBER-XXXX" maxlength="12" style="
              flex:1;padding:10px 12px;background:#050d13;border:1px solid #4a6375;border-radius:6px;
              color:#f5d58c;font-family:monospace;font-size:15px;text-transform:uppercase;outline:none;
            " />
            <button id="emp-join-btn" style="
              padding:0 18px;background:#132a3a;border:1px solid #c9a154;border-radius:6px;
              color:#f5d58c;font-weight:700;cursor:pointer;letter-spacing:1px;
            ">JOIN</button>
          </div>
        </div>

        <div id="emp-lobby" style="display:none;">
          <div style="text-align:center;margin-bottom:14px;">
            <div style="font-family:system-ui,sans-serif;font-size:11px;color:#8bb3c9;margin-bottom:4px;">
              ROOM CODE (CLICK TO COPY)
            </div>
            <div id="emp-room-badge" style="
              display:inline-block;padding:8px 18px;background:#050d13;border:1px dashed #c9a154;
              border-radius:6px;font-family:monospace;font-size:19px;letter-spacing:3px;
              color:#f5d58c;cursor:pointer;
            ">EMBER-0000</div>
          </div>

          <div id="emp-roster" style="
            background:#050d13;border:1px solid #243b4a;border-radius:6px;padding:10px 12px;
            margin-bottom:16px;font-family:system-ui,sans-serif;font-size:14px;
          "></div>

          <button id="emp-start-btn" style="
            width:100%;padding:12px;border:1px solid #f5d58c;border-radius:6px;cursor:pointer;
            background:linear-gradient(135deg,#c9a154,#9a732c);color:#081219;font-weight:700;
            font-size:15px;letter-spacing:1px;margin-bottom:8px;
          ">LAUNCH 3D WORLD</button>

          <button id="emp-leave-btn" style="
            width:100%;padding:9px;background:#10222e;border:1px solid #355063;border-radius:6px;
            color:#a5c2d4;cursor:pointer;font-size:13px;
          ">LEAVE ROOM</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector('#emp-close').addEventListener('click', () => {
      modal.style.display = 'none';
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.style.display = 'none';
    });
    modal.querySelector('#emp-create-btn').addEventListener('click', createRoom);
    modal.querySelector('#emp-join-btn').addEventListener('click', joinRoom);
    modal.querySelector('#emp-leave-btn').addEventListener('click', leaveRoom);
    modal.querySelector('#emp-room-badge').addEventListener('click', () => {
      navigator.clipboard?.writeText(state.roomCode);
      setStatus('Copied room code: ' + state.roomCode);
    });
    modal.querySelector('#emp-start-btn').addEventListener('click', () => {
      if (typeof window.RPG.startWorld === 'function') {
        modal.style.display = 'none';
        window.RPG.startWorld();
      } else {
        setStatus('Party ready! Add world.js next to enter the 3D arena.');
      }
    });

    return modal;
  }

  function setStatus(msg, isErr) {
    const el = document.getElementById('emp-status');
    if (el) {
      el.textContent = msg;
      el.style.color = isErr ? '#f87171' : '#8bb3c9';
    }
  }

  function renderRoster() {
    const roster = document.getElementById('emp-roster');
    if (!roster) return;
    const entries = Object.values(state.players);
    roster.innerHTML = entries.map((p) => `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 2px;border-bottom:1px solid #132530;">
        <span><strong>${p.name}</strong> <span style="color:#8bb3c9;">(${p.heroClass})</span></span>
        <span style="font-size:11px;padding:2px 8px;border-radius:99px;background:#132a3a;color:#f5d58c;">
          ${p.isHost ? 'HOST' : 'READY'}
        </span>
      </div>
    `).join('') + (entries.length < 2
      ? '<div style="padding:6px 2px;color:#658599;font-size:12px;">Waiting for friends to join...</div>'
      : '');
  }

  function broadcastRoster() {
    renderRoster();
    if (!state.isHost) return;
    const payload = { type: 'roster', players: state.players };
    state.connections.forEach((c) => {
      if (c.open) c.send(payload);
    });
  }

  function showLobbyView(code) {
    document.getElementById('emp-setup').style.display = 'none';
    document.getElementById('emp-lobby').style.display = 'block';
    document.getElementById('emp-room-badge').textContent = code;
    renderRoster();
  }

  function leaveRoom() {
    try { state.peer && state.peer.destroy(); } catch (e) {}
    state.peer = null;
    state.connections = [];
    state.hostConn = null;
    state.players = {};
    state.isHost = false;
    document.getElementById('emp-lobby').style.display = 'none';
    document.getElementById('emp-setup').style.display = 'block';
    setStatus("Create a room or enter a friend's code");
  }

  const peerConfig = {
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    }
  };

  async function createRoom() {
    setStatus('Creating room...');
    try {
      const Peer = await loadPeerJS();
      const shortId = Math.random().toString(36).substring(2, 6).toUpperCase();
      const code = 'EMBER-' + shortId;

      if (state.peer) state.peer.destroy();
      const peer = new Peer(code, peerConfig);
      state.peer = peer;
      state.isHost = true;
      state.roomCode = code;

      peer.on('open', (id) => {
        const me = getLocalPlayer();
        state.players = { [id]: { ...me, id, isHost: true } };
        setStatus('Room live! Share code with friends.');
        showLobbyView(id);
      });

      peer.on('connection', (conn) => {
        state.connections.push(conn);
        conn.on('data', (data) => {
          if (data && data.type === 'hello') {
            state.players[conn.peer] = { ...data.player, id: conn.peer, isHost: false };
            setStatus(data.player.name + ' joined the party!');
            broadcastRoster();
          }
          if (data && data.type === 'state' && typeof window.RPG.onRemoteState === 'function') {
            window.RPG.onRemoteState(conn.peer, data);
          }
        });
        conn.on('close', () => {
          delete state.players[conn.peer];
          state.connections = state.connections.filter((c) => c !== conn);
          broadcastRoster();
        });
      });

      peer.on('error', (err) => {
        setStatus('Connection error: ' + err.type, true);
      });
    } catch (e) {
      setStatus(e.message, true);
    }
  }

  async function joinRoom() {
    const raw = (document.getElementById('emp-code-input').value || '').trim().toUpperCase();
    if (!raw) return setStatus('Enter a room code first!', true);
    const code = raw.startsWith('EMBER-') ? raw : 'EMBER-' + raw;

    setStatus('Connecting to ' + code + '...');
    try {
      const Peer = await loadPeerJS();
      if (state.peer) state.peer.destroy();
      const peer = new Peer(peerConfig);
      state.peer = peer;
      state.isHost = false;
      state.roomCode = code;

      peer.on('open', (myId) => {
        const conn = peer.connect(code, { reliable: true });
        state.hostConn = conn;

        conn.on('open', () => {
          const me = getLocalPlayer();
          state.players = { [myId]: { ...me, id: myId, isHost: false } };
          conn.send({ type: 'hello', player: me });
          setStatus('Connected to party!');
          showLobbyView(code);
        });

        conn.on('data', (data) => {
          if (data && data.type === 'roster') {
            state.players = data.players;
            renderRoster();
          }
          if (data && data.type === 'state' && typeof window.RPG.onRemoteState === 'function') {
            window.RPG.onRemoteState('host', data);
          }
        });

        conn.on('close', () => {
          setStatus('Host disconnected.', true);
        });
      });

      peer.on('error', (err) => {
        setStatus('Could not join room (' + err.type + ')', true);
      });
    } catch (e) {
      setStatus(e.message, true);
    }
  }

  function openMultiplayerModal() {
    const modal = ensureModal();
    modal.style.display = 'flex';
  }

  // Bind to #tile-mp or any element mentioning Multiplayer
  function bindTriggers() {
    const candidates = [
      document.getElementById('tile-mp'),
      ...Array.from(document.querySelectorAll('.bento-tile, .tile, button, a'))
    ].filter(Boolean);

    candidates.forEach((el) => {
      if (el.dataset.empBound) return;
      const text = (el.textContent || '').toLowerCase();
      if (el.id === 'tile-mp' || text.includes('multiplayer')) {
        el.dataset.empBound = '1';
        el.style.cursor = 'pointer';
        el.style.pointerEvents = 'auto';
        el.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          openMultiplayerModal();
        }, true);
      }
    });
  }

  window.RPG.openMultiplayer = openMultiplayerModal;
  bindTriggers();
  setInterval(bindTriggers, 800);
})();
