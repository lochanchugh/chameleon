import React, { useState } from 'react';
import { Play, Users, Wifi, User, ArrowLeft, Loader2 } from 'lucide-react';

export default function MainMenu({
  players = {},
  isConnecting = false,
  lobbyCode = '',
  onPlaySingleplayer = () => {},
  onHostLobby = () => {},
  onJoinLobby = () => {},
  onStartMatch = () => {},
  onLeaveLobby = () => {},
  isHost = false
}) {
  const [name, setName] = useState(`Player_${Math.floor(Math.random() * 1000)}`);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [screen, setScreen] = useState('main'); // 'main', 'join', 'lobby'

  const handleHostClick = async () => {
    if (isConnecting) return;
    const hostedCode = await onHostLobby(name);
    if (hostedCode) {
      setScreen('lobby');
    }
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    if (!joinCodeInput.trim() || isConnecting) return;
    const success = await onJoinLobby(name, joinCodeInput);
    if (success) {
      setScreen('lobby');
    }
  };

  return (
    <div className="menu-overlay">
      {/* 1. MAIN SCREEN */}
      {screen === 'main' && (
        <div className="menu-card glass-panel">
          <div>
            <div className="game-title">MECCHA CHAMELEON</div>
            <div className="game-subtitle">Web Edition</div>
          </div>

          <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
            Find a spot. Blend in. Fool the Seeker.
          </p>

          {/* Name input */}
          <div className="input-group">
            <label className="input-label" htmlFor="player-name">Your Name</label>
            <div style={{ position: 'relative' }}>
              <User size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                id="player-name"
                className="text-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value.substring(0, 15))}
                style={{ paddingLeft: '36px' }}
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="menu-buttons">
            <button 
              className="btn btn-primary"
              onClick={() => onPlaySingleplayer(name)}
              disabled={isConnecting}
            >
              <Play size={18} />
              PLAY VS AI (PRACTICE)
            </button>

            <button 
              className="btn btn-secondary"
              onClick={handleHostClick}
              disabled={isConnecting}
            >
              {isConnecting ? <Loader2 size={18} className="loader" style={{ width: '18px', height: '18px', borderWidth: '2px' }} /> : <Wifi size={18} />}
              HOST ONLINE MULTIPLAYER
            </button>

            <button 
              className="btn btn-accent"
              onClick={() => setScreen('join')}
              disabled={isConnecting}
            >
              <Users size={18} />
              JOIN LOBBY CODE
            </button>
          </div>
        </div>
      )}

      {/* 2. JOIN CODE INPUT SCREEN */}
      {screen === 'join' && (
        <div className="menu-card glass-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--border-muted)', paddingBottom: '12px' }}>
            <button 
              className="btn btn-secondary"
              onClick={() => setScreen('main')}
              style={{ width: '40px', height: '40px', padding: 0, borderRadius: '50%' }}
            >
              <ArrowLeft size={16} />
            </button>
            <h2 style={{ margin: 0, fontSize: '20px', fontFamily: 'var(--font-mono)' }}>JOIN ONLINE LOBBY</h2>
          </div>

          <form onSubmit={handleJoinSubmit} className="menu-buttons" style={{ gap: '16px' }}>
            <div className="input-group">
              <label className="input-label" htmlFor="lobby-code">Enter 5-character Lobby Code</label>
              <input
                id="lobby-code"
                className="text-input"
                type="text"
                placeholder="e.g. MC-XXXXX"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                style={{ textTransform: 'uppercase', textAlign: 'center', fontSize: '20px', letterSpacing: '2px' }}
                disabled={isConnecting}
                required
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={isConnecting}
            >
              {isConnecting ? (
                <>
                  <Loader2 size={18} className="loader" style={{ width: '18px', height: '18px', borderWidth: '2px' }} />
                  CONNECTING PEER...
                </>
              ) : (
                'CONNECT TO MATCH'
              )}
            </button>
          </form>
        </div>
      )}

      {/* 3. LOBBY WAITING SCREEN */}
      {screen === 'lobby' && (
        <div className="menu-card glass-panel">
          <div>
            <div className="game-title" style={{ fontSize: '32px' }}>WAITING ROOM</div>
            <div className="game-subtitle" style={{ color: 'var(--accent-cyan)' }}>LOBBY CODE: {lobbyCode}</div>
          </div>

          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Share the code with friends to join the peer connection.
          </p>

          <div style={{ textAlign: 'left' }}>
            <div className="input-label" style={{ marginBottom: '8px' }}>Connected Chameleons</div>
            <div className="lobby-players-list">
              {Object.values(players).map((p) => (
                <div 
                  key={p.id} 
                  className={`lobby-player-row ${p.isHost ? 'host' : ''} ${p.name === name ? 'you' : ''}`}
                >
                  <span>{p.name} {p.isHost ? '👑' : ''}</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {p.isHost ? 'HOST' : 'CLIENT'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="menu-buttons">
            {isHost ? (
              <button 
                className="btn btn-primary"
                onClick={onStartMatch}
              >
                START GAME ROUND
              </button>
            ) : (
              <div style={{ fontSize: '13px', color: 'var(--accent-neon)', fontStyle: 'italic', padding: '10px' }}>
                Waiting for host to start match...
              </div>
            )}

            <button 
              className="btn btn-secondary"
              onClick={() => {
                onLeaveLobby();
                setScreen('main');
              }}
            >
              LEAVE LOBBY
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
