import { Peer } from 'peerjs';

class MultiplayerManager {
  constructor() {
    this.peer = null;
    this.connections = {};
    this.isHost = false;
    this.peerId = '';
    this.hostConnection = null; // for clients
    this.onStateChangeCallback = () => {};
    this.onEventCallback = () => {};
    this.players = {}; // stores all player states: { id: { name, isHost, pos, rot, pose, canvasData, role, ... } }
    this.myId = '';
    this.myName = '';
  }

  init(name, onStateChange, onEvent) {
    this.myName = name || `Chameleon_${Math.floor(Math.random() * 1000)}`;
    this.onStateChangeCallback = onStateChange;
    this.onEventCallback = onEvent;
    this.myId = `chameleon_${Math.floor(Math.random() * 999999)}`;
    this.players = {
      [this.myId]: {
        id: this.myId,
        name: this.myName,
        isHost: false,
        pos: [0, 1, 0],
        rot: [0, 0, 0],
        pose: 'stand',
        roughness: 0.8,
        metalness: 0.1,
        color: '#ffffff',
        role: 'hider',
        isCaught: false
      }
    };
    this.onStateChangeCallback(this.players);
  }

  // HOST a game
  hostLobby() {
    return new Promise((resolve, reject) => {
      this.isHost = true;
      this.players[this.myId].isHost = true;
      this.players[this.myId].role = 'hider';

      // Generate a short 5-character alphanumeric lobby code
      const shortId = Math.random().toString(36).substring(2, 7).toUpperCase();
      const peerId = `MC-${shortId}`;

      try {
        this.peer = new Peer(peerId, {
          debug: 1,
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:stun1.l.google.com:19302' }
            ]
          }
        });
      } catch (err) {
        console.error('Peer creation failed', err);
        this.fallbackToLocal();
        resolve(this.peerId);
        return;
      }

      this.peer.on('open', (id) => {
        this.peerId = id;
        this.myId = id;
        // Update players object to use the correct peer ID
        const myData = { ...this.players[Object.keys(this.players)[0]], id: id };
        this.players = { [id]: myData };
        this.onStateChangeCallback(this.players);
        resolve(id);
      });

      this.peer.on('error', (err) => {
        console.error('PeerJS error:', err);
        // If the ID is taken, try dynamic ID hosting
        if (err.type === 'unavailable-id') {
          console.warn('Lobby ID taken, creating random ID...');
          this.hostLobbyWithRandomId(resolve);
        } else {
          this.fallbackToLocal();
          resolve('LOCAL_HOST');
        }
      });

      this.peer.on('connection', (conn) => {
        this.handleHostConnection(conn);
      });
    });
  }

  hostLobbyWithRandomId(resolve) {
    this.peer = new Peer({
      debug: 1
    });
    this.peer.on('open', (id) => {
      this.peerId = id;
      this.myId = id;
      const myData = { ...this.players[Object.keys(this.players)[0]], id: id };
      this.players = { [id]: myData };
      this.onStateChangeCallback(this.players);
      resolve(id);
    });
    this.peer.on('connection', (conn) => {
      this.handleHostConnection(conn);
    });
  }

  handleHostConnection(conn) {
    const peerId = conn.peer;
    this.connections[peerId] = conn;

    conn.on('open', () => {
      // Send current player list to the newly connected peer
      conn.send({
        type: 'lobby_sync',
        players: this.players
      });
      
      this.broadcast('chat_message', {
        sender: 'SYSTEM',
        text: `${conn.metadata?.name || 'Someone'} joined the lobby.`
      });
    });

    conn.on('data', (data) => {
      if (!data || !data.type) return;

      if (data.type === 'join_request') {
        this.players[peerId] = {
          id: peerId,
          name: data.name,
          isHost: false,
          pos: [0, 1, 0],
          rot: [0, 0, 0],
          pose: 'stand',
          roughness: 0.8,
          metalness: 0.1,
          color: '#ffffff',
          role: 'hider',
          isCaught: false
        };
        this.onStateChangeCallback(this.players);
        // Broadcast updated players object to everyone
        this.broadcast('lobby_sync', { players: this.players });
      }

      if (data.type === 'client_update') {
        if (this.players[peerId]) {
          this.players[peerId] = { ...this.players[peerId], ...data.state };
          // Broadcast position update to other players
          this.broadcast('player_sync', { id: peerId, state: data.state }, [peerId]);
          this.onStateChangeCallback(this.players);
        }
      }

      if (data.type === 'paint_stroke') {
        // Forward paint event to everyone except the painter
        this.broadcast('paint_stroke', data, [peerId]);
        this.onEventCallback('paint_stroke', data);
      }

      if (data.type === 'event') {
        this.onEventCallback(data.eventName, data.eventData);
        this.broadcast('event', data, [peerId]);
      }
    });

    conn.on('close', () => {
      delete this.connections[peerId];
      if (this.players[peerId]) {
        const name = this.players[peerId].name;
        delete this.players[peerId];
        this.onStateChangeCallback(this.players);
        this.broadcast('lobby_sync', { players: this.players });
        this.broadcast('chat_message', {
          sender: 'SYSTEM',
          text: `${name} disconnected.`
        });
      }
    });
  }

  // JOIN a game
  joinLobby(lobbyCode) {
    return new Promise((resolve, reject) => {
      this.isHost = false;
      const formattedCode = lobbyCode.trim().toUpperCase();
      const targetPeerId = formattedCode.startsWith('MC-') ? formattedCode : `MC-${formattedCode}`;

      this.peer = new Peer({
        debug: 1,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' }
          ]
        }
      });

      this.peer.on('open', (id) => {
        this.myId = id;
        
        // Connect to host
        const conn = this.peer.connect(targetPeerId, {
          metadata: { name: this.myName }
        });

        this.hostConnection = conn;

        conn.on('open', () => {
          // Request to join the player listing
          conn.send({
            type: 'join_request',
            name: this.myName
          });
          resolve(true);
        });

        conn.on('data', (data) => {
          if (!data || !data.type) return;

          if (data.type === 'lobby_sync') {
            this.players = data.players;
            this.onStateChangeCallback(this.players);
          }

          if (data.type === 'player_sync') {
            if (this.players[data.id]) {
              this.players[data.id] = { ...this.players[data.id], ...data.state };
              this.onStateChangeCallback(this.players);
            }
          }

          if (data.type === 'paint_stroke') {
            this.onEventCallback('paint_stroke', data);
          }

          if (data.type === 'chat_message') {
            this.onEventCallback('chat_message', data);
          }

          if (data.type === 'event') {
            this.onEventCallback(data.eventName, data.eventData);
          }
        });

        conn.on('close', () => {
          this.onEventCallback('host_disconnected');
          this.fallbackToLocal();
        });
      });

      this.peer.on('error', (err) => {
        console.error('Peer connection error:', err);
        reject(err);
      });
    });
  }

  // Update my local state and broadcast it to other players
  updateMyState(state) {
    if (!this.myId || !this.players[this.myId]) return;

    this.players[this.myId] = { ...this.players[this.myId], ...state };
    this.onStateChangeCallback(this.players);

    if (this.isHost) {
      this.broadcast('player_sync', { id: this.myId, state });
    } else if (this.hostConnection && this.hostConnection.open) {
      this.hostConnection.send({
        type: 'client_update',
        state
      });
    }
  }

  // Send a painting stroke to others
  sendPaintStroke(part, u, v, brushColor, brushSize, roughness, metalness) {
    const strokeData = {
      type: 'paint_stroke',
      playerId: this.myId,
      part,
      u,
      v,
      color: brushColor,
      size: brushSize,
      roughness,
      metalness
    };

    if (this.isHost) {
      this.broadcast('paint_stroke', strokeData);
    } else if (this.hostConnection && this.hostConnection.open) {
      this.hostConnection.send(strokeData);
    }
  }

  // Send a custom game event (e.g. tag hider, trigger game start)
  sendGameEvent(eventName, eventData) {
    const event = {
      type: 'event',
      eventName,
      eventData
    };

    if (this.isHost) {
      this.onEventCallback(eventName, eventData);
      this.broadcast('event', event);
    } else if (this.hostConnection && this.hostConnection.open) {
      this.hostConnection.send(event);
    }
  }

  // Broadcast data helper
  broadcast(type, payload, excludeIds = []) {
    const dataToSend = { type, ...payload };
    Object.keys(this.connections).forEach((peerId) => {
      if (excludeIds.includes(peerId)) return;
      const conn = this.connections[peerId];
      if (conn && conn.open) {
        conn.send(dataToSend);
      }
    });
  }

  fallbackToLocal() {
    this.isHost = false;
    this.hostConnection = null;
    this.peer = null;
    this.myId = 'local_player';
    this.players = {
      'local_player': {
        id: 'local_player',
        name: this.myName,
        isHost: true,
        pos: [0, 1, 0],
        rot: [0, 0, 0],
        pose: 'stand',
        roughness: 0.8,
        metalness: 0.1,
        color: '#ffffff',
        role: 'hider',
        isCaught: false
      }
    };
    this.onStateChangeCallback(this.players);
  }

  disconnect() {
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
    this.connections = {};
    this.hostConnection = null;
  }
}

export default new MultiplayerManager();
