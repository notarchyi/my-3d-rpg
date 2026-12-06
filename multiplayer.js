// multiplayer.js — PeerJS WebRTC Co-op Lobby & Party Sync
(function () {
  const PEER_CONFIG = {
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    }
  };

  let peer = null;
  let connections = {};
  let partyRoster = {};

  function getEl(id) {
    return document.getElementById(id);
  }

  function setStatus(msg, isError = false) {
    const statusEl = getEl('mp-status');
    if (statusEl) {
      statusEl.textContent = msg;
      statusEl.style.color = isError ? '#f87171' : '#fde68a';
    }
  }

  function renderRoster() {
    const listEl = getEl('lobby-players') || getEl('player-list');
    if (!listEl) return;

    const entries = Object.values(partyRoster);
    if (entries.length === 0) {
      listEl.innerHTML = '<div style="color:#94a3b8;font-size:0.9rem;">No party connected yet.</div>';
      return;
    }

    listEl.innerHTML = entries.map(p => `
      <div class="player-row" style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid rgba(212,175,55,0.2);">
        <span><strong>${escapeHtml(p.name)}</strong> <span style="color:#94a3b8;">(${escapeHtml(p.heroClass)})</span></span>
        <span style="font-size:0.75rem;padding:2px 8px;border-radius:99px;background:rgba(212,175,55,0.18);color:#fde68a;">${p.isHost ? 'HOST' : 'READY'}</span>
      </div>
    `).join('');
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, s => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[s]));
  }

  function broadcast(payload) {
    Object.values(connections).forEach(conn => {
      if (conn && conn.open) {
        conn.send(payload);
      }
    });
  }

  window.RPG.network.broadcast = broadcast;

  function setupConnection(conn) {
    conn.on('open', () => {
      connections[conn.peer] = conn;
      window.RPG.network.peers = connections;

      conn.send({
        type: 'hello',
        player: {
          id: peer.id,
          name: window.RPG.player.name,
          heroClass: window.RPG.player.heroClass,
          isHost: window.RPG.network.isHost
        }
      });
    });

    conn.on('data', (data) => {
      if (!data || typeof data !== 'object') return;

      if (data.type === 'hello' && data.player) {
        partyRoster[data.player.id] = data.player;
        renderRoster();
        setStatus(`Connected! (${Object.keys(partyRoster).length} in party)`);

        if (window.RPG.network.isHost) {
          broadcast({ type: 'roster', roster: partyRoster });
        }
      } else if (data.type === 'roster' && data.roster) {
        partyRoster = data.roster;
        renderRoster();
      } else if (typeof window.RPG.hooks.onNetworkData === 'function') {
        window.RPG.hooks.onNetworkData(conn.peer, data);
      }
    });

    conn.on('close', () => {
      delete connections[conn.peer];
      delete partyRoster[conn.peer];
      renderRoster();
      if (window.RPG.network.isHost) {
        broadcast({ type: 'roster', roster: partyRoster });
      }
    });
  }

  function ensurePeerScript(cb) {
    if (window.Peer) return cb();
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/peerjs@1.5.2/dist/peerjs.min.js';
    s.onload = cb;
    s.onerror = () => setStatus('Failed to load PeerJS library.', true);
    document.head.appendChild(s);
  }

  function createRoom() {
    ensurePeerScript(() => {
      if (peer) peer.destroy();
      const shortCode = 'EMBER-' + Math.random().toString(36).substring(2, 6).toUpperCase();
      setStatus('Creating room ' + shortCode + '...');

      peer = new window.Peer(shortCode, PEER_CONFIG);

      peer.on('open', (id) => {
        window.RPG.network.isHost = true;
        window.RPG.network.roomCode = id;

        partyRoster = {
          [id]: {
            id,
            name: window.RPG.player.name,
            heroClass: window.RPG.player.heroClass,
            isHost: true
          }
        };

        const codeBox = getEl('room-code-display') || getEl('display-room-code');
        if (codeBox) {
          codeBox.textContent = id;
          codeBox.classList.remove('hidden');
          codeBox.onclick = () => {
            navigator.clipboard?.writeText(id);
            setStatus('Copied room code: ' + id);
          };
        }

        const lobbySection = getEl('lobby-section');
        if (lobbySection) lobbySection.classList.remove('hidden');

        setStatus('Room live! Share code: ' + id);
        renderRoster();
      });

      peer.on('connection', setupConnection);
      peer.on('error', (err) => setStatus('Room error: ' + err.type, true));
    });
  }

  function joinRoom() {
    const input = getEl('join-code-input') || getEl('room-code-input');
    const rawCode = (input ? input.value : '').trim().toUpperCase();
    if (!rawCode) {
      setStatus('Enter a room code first!', true);
      return;
    }

    const targetId = rawCode.startsWith('EMBER-') ? rawCode : 'EMBER-' + rawCode;

    ensurePeerScript(() => {
      if (peer) peer.destroy();
      setStatus('Connecting to ' + targetId + '...');

      peer = new window.Peer(PEER_CONFIG);

      peer.on('open', (id) => {
        window.RPG.network.isHost = false;
        window.RPG.network.roomCode = targetId;

        partyRoster = {
          [id]: {
            id,
            name: window.RPG.player.name,
            heroClass: window.RPG.player.heroClass,
            isHost: false
          }
        };

        const conn = peer.connect(targetId, { reliable: true });
        setupConnection(conn);

        const lobbySection = getEl('lobby-section');
        if (lobbySection) lobbySection.classList.remove('hidden');
        renderRoster();
      });

      peer.on('error', (err) => setStatus('Could not join: ' + err.type, true));
    });
  }

  function bindMultiplayerUI() {
    const createBtn = getEl('create-room-btn') || getEl('host-btn');
    const joinBtn = getEl('join-room-btn') || getEl('join-btn');

    if (createBtn) createBtn.onclick = createRoom;
    if (joinBtn) joinBtn.onclick = joinRoom;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindMultiplayerUI);
  } else {
    bindMultiplayerUI();
  }
})();
