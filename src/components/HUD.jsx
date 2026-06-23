import React from 'react';
import { 
  Palette, 
  User, 
  Wind, 
  HelpCircle, 
  Eye, 
  Grid, 
  RotateCcw, 
  Maximize2, 
  Square,
  Volume2
} from 'lucide-react';

const PRESET_PALETTE = [
  '#ffffff', '#22252a', '#0c3c5d', '#b64b33', '#4e5a65', '#ffcc00', 
  '#0066cc', '#ff5500', '#7f8c8d', '#b2bec3', '#cd853f', '#27ae60'
];

export default function HUD({
  players = {},
  myId = '',
  pose = 'stand',
  brushColor = '#ff0000',
  brushSize = 10,
  roughness = 0.8,
  metalness = 0.1,
  isPainting = false,
  timer = 120,
  role = 'hider',
  lobbyCode = '',
  isSingleplayer = false,
  notification = '',
  
  onPoseChange = () => {},
  onColorChange = () => {},
  onBrushSizeChange = () => {},
  onRoughnessChange = () => {},
  onMetalnessChange = () => {},
  onTogglePaintMode = () => {},
  onLeaveLobby = () => {}
}) {
  const me = players[myId] || {};

  // Formatter for timer minutes:seconds
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="hud-layer">
      {/* 1. HUD HEADER */}
      <div className="hud-header">
        {/* Game Stats & Role */}
        <div className="hud-panel glass-panel hud-interactive" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div>
            <span className={`status-badge ${role === 'seeker' ? 'status-seeker' : 'status-hider'}`}>
              {role === 'seeker' ? 'SEEKER' : 'HIDER'}
            </span>
            <div className="game-timer">
              {formatTime(timer)}
            </div>
            {isSingleplayer ? (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>PRACTICE VS AI</div>
            ) : (
              <div style={{ fontSize: '12px', color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)', letterSpacing: '1px' }}>
                LOBBY: {lobbyCode}
              </div>
            )}
          </div>
        </div>

        {/* Players list badge */}
        <div className="hud-panel glass-panel hud-interactive" style={{ width: '220px' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', textTransform: 'uppercase', marginBottom: '8px', color: 'var(--accent-cyan)' }}>
            Players ({Object.keys(players).length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '80px', overflowY: 'auto' }}>
            {Object.values(players).map((p) => (
              <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', alignItems: 'center' }}>
                <span style={{ color: p.id === myId ? 'var(--accent-neon)' : '#fff', fontWeight: p.id === myId ? 'bold' : 'normal' }}>
                  {p.name}
                </span>
                <span style={{ fontSize: '11px', padding: '2px 6px', borderRadius: '4px', background: p.isCaught ? 'rgba(255,0,0,0.2)' : 'rgba(0,255,0,0.1)' }}>
                  {p.isCaught ? 'CAUGHT' : 'SAFE'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. MID-SCREEN FLOATING NOTIFICATION */}
      {notification && (
        <div className="notification-banner">
          {notification}
        </div>
      )}

      {/* 3. LOWER UI REGION */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', width: '100%' }}>
        
        {/* Help Controls card (Bottom Left) */}
        <div className="hud-panel glass-panel help-overlay hud-interactive">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-muted)', paddingBottom: '6px' }}>
            <HelpCircle size={16} color="var(--accent-cyan)" />
            <span style={{ fontSize: '12px', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>CONTROLS GUIDE</span>
          </div>
          <ul className="help-list">
            <li><span className="help-key">W A S D</span> Walk / Turn</li>
            <li><span className="help-key">SPACE</span> Jump</li>
            <li><span className="help-key">SHIFT</span> Toggle Wall Cling</li>
            <li><span className="help-key">F / TAB</span> Toggle Paint Mode</li>
            <li><span className="help-key">SPACE (Paint)</span> Color Picker Eyedropper</li>
            <li><span className="help-key">DRAG MOUSE</span> Rotate Orbit Cam</li>
          </ul>
        </div>

        {/* Center Canvas Painting Action button */}
        <div className="hud-bottom-actions hud-interactive" style={{ width: 'auto' }}>
          <button 
            onClick={onTogglePaintMode}
            className={`btn btn-primary action-pill ${isPainting ? 'action-pill-active' : ''}`}
            style={{ width: '220px', fontSize: '15px' }}
          >
            <Palette size={20} />
            {isPainting ? 'LOCK PAINT MODE (F)' : 'OPEN PAINT MODE (F)'}
          </button>
          <button 
            onClick={onLeaveLobby}
            className="btn btn-secondary action-pill"
            style={{ width: '140px', fontSize: '14px' }}
          >
            EXIT GAME
          </button>
        </div>

        {/* Right side options panel (Brush & Sliders) */}
        <div className="hud-sidebar-right hud-interactive">
          {/* A. Paint Palette config */}
          <div className="hud-panel glass-panel">
            <h3 style={{ fontSize: '14px', fontFamily: 'var(--font-mono)', borderBottom: '1px solid var(--border-muted)', paddingBottom: '6px', marginBottom: '12px', color: 'var(--accent-cyan)' }}>
              PAINT & CANVAS
            </h3>
            
            <div className="paint-control-group">
              {/* Color Preset Palette */}
              <div className="color-palette-grid">
                {PRESET_PALETTE.map((col, idx) => (
                  <div 
                    key={idx}
                    className={`color-swatch ${brushColor === col ? 'active' : ''}`}
                    style={{ backgroundColor: col }}
                    onClick={() => onColorChange(col)}
                  />
                ))}
              </div>

              {/* Custom Color Selector */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="control-label-value">CUSTOM:</span>
                <input 
                  type="color" 
                  value={brushColor} 
                  onChange={(e) => onColorChange(e.target.value)}
                  style={{ width: '40px', height: '30px', border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
                <span style={{ fontSize: '13px', fontFamily: 'var(--font-mono)' }}>{brushColor.toUpperCase()}</span>
              </div>

              {/* Brush size */}
              <div>
                <div className="control-label-value">
                  <span>Brush Size:</span>
                  <span>{brushSize}px</span>
                </div>
                <input 
                  type="range" 
                  min="2" 
                  max="30" 
                  value={brushSize} 
                  onChange={(e) => onBrushSizeChange(parseInt(e.target.value))} 
                />
              </div>

              {/* Roughness */}
              <div>
                <div className="control-label-value">
                  <span>Roughness:</span>
                  <span>{Math.round(roughness * 100)}%</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  step="5"
                  value={roughness * 100} 
                  onChange={(e) => onRoughnessChange(parseFloat(e.target.value) / 100)} 
                />
              </div>

              {/* Metalness */}
              <div>
                <div className="control-label-value">
                  <span>Metallic:</span>
                  <span>{Math.round(metalness * 100)}%</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  step="5"
                  value={metalness * 100} 
                  onChange={(e) => onMetalnessChange(parseFloat(e.target.value) / 100)} 
                />
              </div>
            </div>
          </div>

          {/* B. Pose keys selection */}
          <div className="hud-panel glass-panel">
            <h3 style={{ fontSize: '14px', fontFamily: 'var(--font-mono)', borderBottom: '1px solid var(--border-muted)', paddingBottom: '6px', marginBottom: '12px', color: 'var(--accent-pink)' }}>
              POSE SELECTOR
            </h3>
            <div className="pose-grid">
              <button 
                onClick={() => onPoseChange('stand')}
                className={`pose-btn ${pose === 'stand' ? 'active' : ''}`}
              >
                <User size={18} />
                Stand
              </button>
              <button 
                onClick={() => onPoseChange('lieFlat')}
                className={`pose-btn ${pose === 'lieFlat' ? 'active' : ''}`}
              >
                <Maximize2 size={18} />
                Lie Flat
              </button>
              <button 
                onClick={() => onPoseChange('curlBall')}
                className={`pose-btn ${pose === 'curlBall' ? 'active' : ''}`}
              >
                <Square size={18} />
                Curl Ball
              </button>
              <button 
                onClick={() => onPoseChange('wallSplat')}
                className={`pose-btn ${pose === 'wallSplat' ? 'active' : ''}`}
              >
                <Grid size={18} />
                Wall Splat
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
