import React, { useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import confetti from 'canvas-confetti';
import MainMenu from './components/MainMenu';
import GameCanvas from './components/GameCanvas';
import HUD from './components/HUD';
import multiplayer from './utils/multiplayer';
import './App.css';

export default function App() {
  // Game Routing & Status state
  const [gameStarted, setGameStarted] = useState(false);
  const [isSingleplayer, setIsSingleplayer] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [lobbyCode, setLobbyCode] = useState('');
  
  // Players roster synchronized from Networking
  const [players, setPlayers] = useState({});
  const [myId, setMyId] = useState('local_player');

  // Local Player customization parameters
  const [pose, setPose] = useState('stand');
  const [brushColor, setBrushColor] = useState('#ff0000');
  const [brushSize, setBrushSize] = useState(10);
  const [roughness, setRoughness] = useState(0.8);
  const [metalness, setMetalness] = useState(0.1);
  const [isPainting, setIsPainting] = useState(false);
  
  // Game states & loops
  const [timer, setTimer] = useState(120);
  const [role, setRole] = useState('hider');
  const [notification, setNotification] = useState('');

  // Create persistent WebGL canvases for painting
  const canvasTextures = useMemo(() => {
    const makeCanvas = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 256, 256);
      
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      return { canvas: c, ctx, texture: tex };
    };

    return {
      head: makeCanvas(),
      torso: makeCanvas(),
      limbs: makeCanvas()
    };
  }, []);

  // Set up local listener functions for the multiplayer coordinator
  useEffect(() => {
    const onPlayersChange = (newPlayers) => {
      setPlayers({ ...newPlayers });
      if (multiplayer.myId && myId !== multiplayer.myId) {
        setMyId(multiplayer.myId);
      }
    };

    const onNetworkEvent = (eventName, data) => {
      if (eventName === 'paint_stroke') {
        // Find the canvas element of the remote player and paint on it
        // Note: For simplicity in the demo, remote players display their base colors.
        // If syncing canvas textures in detail, we would maintain canvases per player,
        // but for high performance we draw remote player paint strokes dynamically.
      }

      if (eventName === 'chat_message') {
        triggerToast(`${data.sender}: ${data.text}`);
      }

      if (eventName === 'start_game') {
        startGameSession(data.isSingle);
      }

      if (eventName === 'sync_timer') {
        setTimer(data.timer);
      }

      if (eventName === 'game_over') {
        endGameSession(data.winner);
      }

      if (eventName === 'host_disconnected') {
        triggerToast('Host disconnected. Returning to main menu.');
        setGameStarted(false);
      }
    };

    multiplayer.init('Chameleon', onPlayersChange, onNetworkEvent);

    // Keyboard listener for hotkeys: 'F' or 'Tab' to toggle paint mode
    const handleKeyDown = (e) => {
      if (e.key.toLowerCase() === 'f' || e.key === 'Tab') {
        e.preventDefault();
        setIsPainting((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [myId]);

  // Sync color changes back to the networking layer
  useEffect(() => {
    if (players[myId]) {
      multiplayer.updateMyState({
        color: brushColor,
        roughness,
        metalness
      });
    }
  }, [brushColor, roughness, metalness, myId]);

  // Simple toast trigger
  const triggerToast = (text) => {
    setNotification(text);
    setTimeout(() => {
      setNotification('');
    }, 4000);
  };

  // Reset canvases back to white for a new game
  const resetCanvases = () => {
    Object.values(canvasTextures).forEach(({ canvas, ctx, texture }) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      texture.needsUpdate = true;
    });
    setBrushColor('#ff0000');
    setRoughness(0.8);
    setMetalness(0.1);
  };

  // --- GAME SESSION INITIATION ---

  const handlePlaySingleplayer = (name) => {
    multiplayer.myName = name;
    multiplayer.fallbackToLocal();
    setIsSingleplayer(true);
    startGameSession(true);
  };

  const handleHostLobby = async (name) => {
    setIsConnecting(true);
    multiplayer.myName = name;
    try {
      const code = await multiplayer.hostLobby();
      setLobbyCode(code);
      setIsSingleplayer(false);
      setIsConnecting(false);
      return code;
    } catch (e) {
      console.error(e);
      setIsConnecting(false);
      return null;
    }
  };

  const handleJoinLobby = async (name, code) => {
    setIsConnecting(true);
    multiplayer.myName = name;
    try {
      const success = await multiplayer.joinLobby(code);
      setLobbyCode(code);
      setIsSingleplayer(false);
      setIsConnecting(false);
      return success;
    } catch (e) {
      console.error(e);
      setIsConnecting(false);
      triggerToast('Lobby code not found. Please try again.');
      return false;
    }
  };

  const handleStartMatchEvent = () => {
    // Send standard trigger signal to all clients
    multiplayer.sendGameEvent('start_game', { isSingle: false });
  };

  const startGameSession = (isSingle) => {
    resetCanvases();
    setGameStarted(true);
    setTimer(120);
    setIsPainting(false);
    setPose('stand');

    // Host or singleplayer configures roles
    if (multiplayer.isHost || isSingle) {
      setRole('hider');
      // Update role state
      multiplayer.updateMyState({ role: 'hider', isCaught: false });
    } else {
      // Clients role synced
      const myData = players[multiplayer.myId];
      setRole(myData?.role || 'hider');
    }
  };

  // Seeker catch player (Singleplayer and Host logic)
  const handlePlayerCaught = () => {
    multiplayer.updateMyState({ isCaught: true });
    triggerToast('You got CAUGHT by the Seeker bot!');
    
    // Check if game over
    setTimeout(() => {
      endGameSession('seekers');
    }, 2000);
  };

  const endGameSession = (winner) => {
    if (winner === 'hiders') {
      confetti({ particleCount: 150, spread: 80, origin: { y: 0.5 } });
      triggerToast('🎉 HIDERS WIN! The Seeker failed to find you.');
    } else {
      triggerToast('💀 GAME OVER! Seekers have caught you.');
    }

    setTimeout(() => {
      setGameStarted(false);
      multiplayer.disconnect();
    }, 5000);
  };

  // Game timer loop (Runs on Host / Singleplayer and syncs to clients)
  useEffect(() => {
    if (!gameStarted) return;

    const interval = setInterval(() => {
      if (multiplayer.isHost || isSingleplayer) {
        setTimer((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            // Hiders survive timer: Hiders Win!
            if (!players[myId]?.isCaught) {
              multiplayer.sendGameEvent('game_over', { winner: 'hiders' });
            }
            return 0;
          }
          const nextVal = prev - 1;
          // Periodically sync client timers
          if (nextVal % 5 === 0) {
            multiplayer.sendGameEvent('sync_timer', { timer: nextVal });
          }
          return nextVal;
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [gameStarted, isSingleplayer, players, myId]);

  const handleLeaveLobby = () => {
    setGameStarted(false);
    multiplayer.disconnect();
  };

  return (
    <div className="game-container">
      {/* Start screen / Matchmaking lobby */}
      {!gameStarted && (
        <MainMenu
          players={players}
          isConnecting={isConnecting}
          lobbyCode={lobbyCode}
          onPlaySingleplayer={handlePlaySingleplayer}
          onHostLobby={handleHostLobby}
          onJoinLobby={handleJoinLobby}
          onStartMatch={handleStartMatchEvent}
          onLeaveLobby={handleLeaveLobby}
          isHost={multiplayer.isHost}
        />
      )}

      {/* Main 3D Viewport */}
      {gameStarted && (
        <>
          <GameCanvas
            players={players}
            myId={myId}
            pose={pose}
            isPainting={isPainting}
            setNotification={triggerToast}
            canvasTextures={canvasTextures}
            brushColor={brushColor}
            brushSize={brushSize}
            roughness={roughness}
            metalness={metalness}
            onPickColor={(col) => setBrushColor(col)}
            isSingleplayer={isSingleplayer}
            onAICaughtPlayer={handlePlayerCaught}
          />

          <HUD
            players={players}
            myId={myId}
            pose={pose}
            brushColor={brushColor}
            brushSize={brushSize}
            roughness={roughness}
            metalness={metalness}
            isPainting={isPainting}
            timer={timer}
            role={role}
            lobbyCode={lobbyCode}
            isSingleplayer={isSingleplayer}
            notification={notification}
            
            onPoseChange={(p) => setPose(p)}
            onColorChange={(c) => setBrushColor(c)}
            onBrushSizeChange={(s) => setBrushSize(s)}
            onRoughnessChange={(r) => setRoughness(r)}
            onMetalnessChange={(m) => setMetalness(m)}
            onTogglePaintMode={() => setIsPainting(!isPainting)}
            onLeaveLobby={handleLeaveLobby}
          />
        </>
      )}
    </div>
  );
}
