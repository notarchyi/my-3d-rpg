// multiplayer.js — Real-Time PeerJS Co-op Lobby Module

const statusEl = document.getElementById('mp-status');
const setupView = document.getElementById('mp-setup');
const lobbyView = document.getElementById('mp-lobby');
const codeDisplay = document.getElementById('room-code-display');
const rosterList = document.getElementById('roster-list');
const createBtn = document.getElementById('create-room-btn');
const joinBtn = document.getElementById('join-room-btn');
const joinInput = document.getElementById('join-code-input');
const leaveBtn = document.getElementById('leave-room-btn');
const launchBtn = document.getElementById('launch-world-btn');

let peer = null;
let isHost = false;
let connections = [];
let hostConn = null;
let partyMembers = [];

function getLocalPlayer() {
  const pillText = document.getElementById('pill-label')?.textContent || 'Adventurer • Knight';
  const parts = pillText.split('•').map(s => s.trim());
  return {
    name: parts[0] || 'Adventurer',
    heroClass: parts[1] || 'Knight'
  };
}

function makeRoomId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return 'EMBER-' + code;
}

function renderRoster() {
  rosterList.innerHTML = partyMembers.map(m => `
    <div class="roster-row">
      <span><strong>${m.name}</strong> (${m.heroClass})</span>
      <span class="gold-tag">${m.role}</span>
    </div>
  `).join('');
}

function broadcastRoster() {
  if (!isHost) return;
  const payload = { type: 'ROSTER_SYNC', members: partyMembers };
  connections.forEach(conn => {
    if (conn.open) conn.send(payload);
  });
}

function resetNetwork() {
  if (peer) {
    peer.destroy();
    peer = null;
  }
  connections = [];
  hostConn = null;
  partyMembers = [];
  isHost = false;
  setupView.classList.remove('hidden');
  lobbyView.classList.add('hidden');
  statusEl.textContent = 'Connect with friends in real time via PeerJS';
  createBtn.disabled = false;
  joinBtn.disabled = false;
}

// HOST A ROOM
createBtn.addEventListener('click', () => {
  const roomId = makeRoomId();
  const me = getLocalPlayer();
  createBtn.disabled = true;
  statusEl.textContent = 'Creating co-op room...';

  peer = new Peer(roomId);

  peer.on('open', (id) => {
    isHost = true;
    partyMembers = [{ id, name: me.name, heroClass: me.heroClass, role: 'HOST' }];
    codeDisplay.textContent = id;
    statusEl.textContent = 'Room live! Waiting for party members...';
    setupView.classList.add('hidden');
    lobbyView.classList.remove('hidden');
    renderRoster();
  });

  peer.on('connection', (conn) => {
    connections.push(conn);

    conn.on('data', (data) => {
      if (data.type === 'JOIN_INFO') {
        partyMembers.push({
          id: conn.peer,
          name: data.name,
          heroClass: data.heroClass,
          role: 'READY'
        });
        renderRoster();
        broadcastRoster();
        statusEl.textContent = `${data.name} joined the party!`;
      }
    });

    conn.on('close', () => {
      partyMembers = partyMembers.filter(m => m.id !== conn.peer);
      connections = connections.filter(c => c.peer !== conn.peer);
      renderRoster();
      broadcastRoster();
    });
  });

  peer.on('error', (err) => {
    statusEl.textContent = 'Network error: ' + err.type;
    createBtn.disabled = false;
  });
});

// JOIN A FRIEND'S ROOM
joinBtn.addEventListener('click', () => {
  let targetCode = joinInput.value.trim().toUpperCase();
  if (!targetCode) {
    statusEl.textContent = 'Please enter a valid room code!';
    return;
  }
  if (!targetCode.startsWith('EMBER-')) {
    targetCode = 'EMBER-' + targetCode;
  }

  const me = getLocalPlayer();
  joinBtn.disabled = true;
  statusEl.textContent = 'Connecting to ' + targetCode + '...';

  peer = new Peer();

  peer.on('open', () => {
    hostConn = peer.connect(targetCode);

    hostConn.on('open', () => {
      isHost = false;
      codeDisplay.textContent = targetCode;
      statusEl.textContent = 'Connected to party!';
      setupView.classList.add('hidden');
      lobbyView.classList.remove('hidden');

      hostConn.send({
        type: 'JOIN_INFO',
        name: me.name,
        heroClass: me.heroClass
      });
    });

    hostConn.on('data', (data) => {
      if (data.type === 'ROSTER_SYNC') {
        partyMembers = data.members;
        renderRoster();
      }
    });

    hostConn.on('close', () => {
      alert('Host disconnected from the room.');
      resetNetwork();
    });
  });

  peer.on('error', (err) => {
    statusEl.textContent = 'Could not find room "' + targetCode + '" (' + err.type + ')';
    joinBtn.disabled = false;
  });
});

codeDisplay.addEventListener('click', () => {
  navigator.clipboard?.writeText(codeDisplay.textContent);
  statusEl.textContent = 'Copied room code: ' + codeDisplay.textContent;
});

leaveBtn.addEventListener('click', resetNetwork);

launchBtn.addEventListener('click', () => {
  alert('Party ready (' + partyMembers.length + ' player(s))! Next step: Module 3 (world.js) 3D Arena.');
});

window.CoopSession = {
  getParty: () => partyMembers,
  isHost: () => isHost,
  getConnections: () => connections,
  getHostConn: () => hostConn
};
