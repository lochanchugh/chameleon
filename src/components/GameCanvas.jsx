import React, { useRef, useEffect, useState, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import Environment from './Environment';
import ChameleonPlayer from './ChameleonPlayer';
import multiplayer from '../utils/multiplayer';

// Predefined environment color lookup table for Eyedropper sampling
const ENV_COLORS = {
  'floor': '#22252a',
  'back-wall': '#0c3c5d',
  'left-wall': '#b64b33',
  'right-wall': '#4e5a65',
  'front-wall': '#1a1c23',
  'hazard-barrier-top': '#ffcc00',
  'checker-crate': '#333344',
  'blue-container': '#0066cc',
  'orange-container': '#ff5500',
  'concrete-column-1': '#7f8c8d',
  'concrete-column-2': '#7f8c8d',
  'ceiling-vent-pipe': '#b2bec3',
  'wooden-crate-large': '#cd853f',
  'wooden-crate-small': '#d2b48c',
  'foliage-1': '#27ae60',
  'foliage-2': '#2ecec1',
  'foliage-3': '#1e824c'
};

// AI Seeker Bot Component
function AISeekerBot({ playerPos, onScanResult }) {
  const meshRef = useRef();
  const eyeLRef = useRef();
  const eyeRRef = useRef();
  const lightRef = useRef();

  // Patrol waypoints
  const waypoints = useMemo(() => [
    new THREE.Vector3(-10, 0.5, -10),
    new THREE.Vector3(10, 0.5, -5),
    new THREE.Vector3(5, 0.5, 5),
    new THREE.Vector3(-8, 0.5, 8),
    new THREE.Vector3(0, 0.5, -15),
  ], []);

  const [currentWaypoint, setCurrentWaypoint] = useState(0);
  const [actionState, setActionState] = useState('patrol'); // 'patrol' or 'scanning'
  const stateTime = useRef(0);
  const speed = 2.5;

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    const bot = meshRef.current;
    stateTime.current += delta;

    if (actionState === 'patrol') {
      const target = waypoints[currentWaypoint];
      const dir = new THREE.Vector3().subVectors(target, bot.position);
      dir.y = 0; // lock Y axis

      if (dir.length() < 0.5) {
        // Arrived, switch to scanning
        setActionState('scanning');
        stateTime.current = 0;
      } else {
        // Move towards waypoint
        dir.normalize();
        bot.position.addScaledVector(dir, speed * delta);
        
        // Rotate towards movement direction
        const angle = Math.atan2(dir.x, dir.z);
        bot.rotation.y = THREE.MathUtils.lerp(bot.rotation.y, angle, 5 * delta);

        // Animate robot scan lights
        if (eyeLRef.current) eyeLRef.current.rotation.y = Math.sin(stateTime.current * 4) * 0.3;
        if (eyeRRef.current) eyeRRef.current.rotation.y = Math.cos(stateTime.current * 4) * 0.3;
      }
    } else if (actionState === 'scanning') {
      // Look around searching
      if (eyeLRef.current) eyeLRef.current.rotation.y = Math.sin(stateTime.current * 8) * 0.6;
      if (eyeRRef.current) eyeRRef.current.rotation.y = Math.cos(stateTime.current * 8) * 0.6;

      // Pulse scanning light intensity
      if (lightRef.current) {
        lightRef.current.intensity = 5 + Math.sin(stateTime.current * 10) * 3;
      }

      // Point slightly at player as if checking them
      if (playerPos) {
        const playerVec = new THREE.Vector3(...playerPos);
        const lookDir = new THREE.Vector3().subVectors(playerVec, bot.position);
        const angle = Math.atan2(lookDir.x, lookDir.z);
        bot.rotation.y = THREE.MathUtils.lerp(bot.rotation.y, angle, 2 * delta);
      }

      // Finish scanning after 3.5 seconds
      if (stateTime.current > 3.5) {
        // Run AI Camouflage match logic
        onScanResult(bot.position);
        setActionState('patrol');
        setCurrentWaypoint((prev) => (prev + 1) % waypoints.length);
        stateTime.current = 0;
        if (lightRef.current) lightRef.current.intensity = 2;
      }
    }
  });

  return (
    <group ref={meshRef} position={[0, 0.5, -15]}>
      {/* Bot Body */}
      <mesh castShadow>
        <boxGeometry args={[0.6, 0.8, 0.8]} />
        <meshStandardMaterial color="#8b0000" roughness={0.3} metalness={0.7} />
      </mesh>

      {/* Seeker Eye (Spotlight) */}
      <group position={[0, 0.25, 0.4]}>
        <mesh ref={eyeLRef} position={[-0.15, 0, 0]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshBasicMaterial color="#ff0000" />
        </mesh>
        <mesh ref={eyeRRef} position={[0.15, 0, 0]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshBasicMaterial color="#ff0000" />
        </mesh>
        
        {/* Spotlight Visual Cone */}
        <spotLight
          ref={lightRef}
          position={[0, 0, 0]}
          angle={Math.PI / 4}
          penumbra={0.3}
          intensity={2}
          color="#ff0000"
          castShadow
        />
      </group>
    </group>
  );
}

// Player Controller (captures keyboard and handles physics + collisions)
function PlayerController({ 
  players, 
  myId, 
  pose, 
  isPainting, 
  setNotification, 
  canvasTextures,
  brushColor,
  brushSize,
  roughness,
  metalness,
  onPickColor
}) {
  const { camera } = useThree();
  const playerGroupRef = useRef();
  
  // Movement keys state
  const keys = useRef({ w: false, a: false, s: false, d: false, Shift: false });
  const [myPos, setMyPos] = useState([0, 0, 0]);
  const isWallStuck = useRef(false);
  const velocityY = useRef(0);
  const gravity = 9.8;
  const isGrounded = useRef(true);

  // Bind key listeners
  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      if (['w', 'a', 's', 'd'].includes(key)) {
        keys.current[key] = true;
      }
      if (e.key === 'Shift') {
        keys.current.Shift = !keys.current.Shift; // toggle wall stick
      }
      if (e.key === ' ' && isGrounded.current && !isPainting) {
        // JUMP!
        velocityY.current = 5;
        isGrounded.current = false;
        isWallStuck.current = false;
      }
    };

    const handleKeyUp = (e) => {
      const key = e.key.toLowerCase();
      if (['w', 'a', 's', 'd'].includes(key)) {
        keys.current[key] = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isPainting]);

  // Raycaster for Eyedropper sampling
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const mouse = useMemo(() => new THREE.Vector2(), []);

  // Handle Eyedropper key triggers (Space or middle mouse click)
  useEffect(() => {
    const handleMouseClick = (e) => {
      // Middle click (button 1) or Left click when eyedropper tool is selected
      if (e.button === 1 || (e.button === 0 && e.altKey)) {
        e.preventDefault();
        
        // Raycast from camera center through mouse coords
        mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
        
        raycaster.setFromCamera(mouse, camera);
        
        // Find environment meshes
        const meshes = [];
        camera.parent.traverse((child) => {
          if (child.isMesh && child.name && child.name !== 'chameleon') {
            meshes.push(child);
          }
        });

        const intersects = raycaster.intersectObjects(meshes);
        if (intersects.length > 0) {
          const hitObject = intersects[0].object;
          const hitName = hitObject.name || '';
          
          // Check color dictionary
          let sampledColor = '#ffffff';
          if (ENV_COLORS[hitName]) {
            sampledColor = ENV_COLORS[hitName];
          } else {
            // fallback to material color
            if (hitObject.material && hitObject.material.color) {
              sampledColor = '#' + hitObject.material.color.getHexString();
            }
          }
          
          onPickColor(sampledColor);
          setNotification(`Eyedropped Color: ${sampledColor} from ${hitName || 'Environment'}`);
        }
      }
    };

    window.addEventListener('mousedown', handleMouseClick);
    return () => window.removeEventListener('mousedown', handleMouseClick);
  }, [camera, raycaster, mouse, onPickColor, setNotification]);

  // Main Player physics and motion calculation loop
  useFrame((state, delta) => {
    if (!playerGroupRef.current) return;
    const player = playerGroupRef.current;

    // Skip controls if painting or caught
    const me = players[myId];
    if (isPainting || (me && me.isCaught)) return;

    const moveSpeed = pose === 'curlBall' ? 1.5 : 4.0;
    const dirX = (keys.current.d ? 1 : 0) - (keys.current.a ? 1 : 0);
    const dirZ = (keys.current.s ? 1 : 0) - (keys.current.w ? 1 : 0);

    // Get camera directional vectors for relative movement
    const camDirection = new THREE.Vector3();
    camera.getWorldDirection(camDirection);
    camDirection.y = 0;
    camDirection.normalize();

    const camRight = new THREE.Vector3();
    camRight.crossVectors(camDirection, camera.up).normalize();

    const moveVec = new THREE.Vector3()
      .addScaledVector(camDirection, -dirZ)
      .addScaledVector(camRight, -dirX);

    if (moveVec.length() > 0) {
      moveVec.normalize();
    }

    // Apply movement physics
    let nextX = player.position.x + moveVec.x * moveSpeed * delta;
    let nextZ = player.position.z + moveVec.z * moveSpeed * delta;
    let nextY = player.position.y;

    // Simple bounding box checks (walls)
    const wallBound = 19.2;
    if (nextX > wallBound) { nextX = wallBound; if (keys.current.Shift) isWallStuck.current = true; }
    if (nextX < -wallBound) { nextX = -wallBound; if (keys.current.Shift) isWallStuck.current = true; }
    if (nextZ > wallBound) { nextZ = wallBound; if (keys.current.Shift) isWallStuck.current = true; }
    if (nextZ < -wallBound) { nextZ = -wallBound; if (keys.current.Shift) isWallStuck.current = true; }

    // If Wall Stuck, negate gravity
    if (keys.current.Shift && isWallStuck.current) {
      velocityY.current = 0;
      isGrounded.current = false;
      
      // Allow climbing up/down stuck to wall
      if (keys.current.w) nextY += 2 * delta;
      if (keys.current.s) nextY -= 2 * delta;
      
      if (nextY > 9) nextY = 9;
      if (nextY < 0.2) {
        nextY = 0.2;
        isWallStuck.current = false;
        isGrounded.current = true;
      }
    } else {
      isWallStuck.current = false;
      // Apply gravity
      velocityY.current -= gravity * delta;
      nextY += velocityY.current * delta;

      // Floor check
      if (nextY <= 0.1) {
        nextY = 0.1;
        velocityY.current = 0;
        isGrounded.current = true;
      }
    }

    // Update positions
    player.position.x = nextX;
    player.position.y = nextY;
    player.position.z = nextZ;

    // Rotate player mesh towards movement direction
    if (moveVec.length() > 0 && !isWallStuck.current) {
      const targetAngle = Math.atan2(moveVec.x, moveVec.z);
      player.rotation.y = THREE.MathUtils.lerp(player.rotation.y, targetAngle, 8 * delta);
    }

    // Broadcast state updates to peers at throttled intervals
    const posArray = [player.position.x, player.position.y, player.position.z];
    const rotArray = [player.rotation.x, player.rotation.y, player.rotation.z];
    
    // Throttle state update
    if (state.clock.getElapsedTime() % 0.05 < 0.02) {
      multiplayer.updateMyState({
        pos: posArray,
        rot: rotArray,
        pose: pose
      });
    }

    setMyPos(posArray);
  });

  return (
    <group ref={playerGroupRef} position={[0, 0.1, 0]}>
      {/* Player Model */}
      <ChameleonPlayer 
        pose={pose} 
        brushColor={brushColor}
        brushSize={brushSize}
        isPainting={isPainting}
        canvasTextures={canvasTextures}
        roughness={roughness}
        metalness={metalness}
        onPaint={(part, u, v, col, sz, r, m) => {
          multiplayer.sendPaintStroke(part, u, v, col, sz, r, m);
        }}
      />
    </group>
  );
}

// Connected Remote Client Players
function RemotePlayers({ players, myId }) {
  return (
    <group>
      {Object.values(players).map((p) => {
        if (p.id === myId) return null;
        if (p.isCaught) return null; // caught players vanish or turn into red spheres

        return (
          <group key={p.id} position={p.pos || [0, 0.1, 0]} rotation={p.rot || [0,0,0]}>
            <ChameleonPlayer 
              pose={p.pose || 'stand'} 
              color={p.color || '#ffffff'}
              roughness={p.roughness || 0.8}
              metalness={p.metalness || 0.1}
              isPainting={false}
            />
          </group>
        );
      })}
    </group>
  );
}

// Scene Light controls
function Lighting() {
  return (
    <group>
      <ambientLight intensity={0.4} />
      
      {/* Main sun directional light */}
      <directionalLight
        castShadow
        position={[10, 15, 5]}
        intensity={1.2}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={50}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />
      
      {/* Secondary colored mood fill light (creates blue shadows) */}
      <pointLight position={[-15, 8, -15]} intensity={0.6} color="#0055ff" />
      <pointLight position={[15, 6, 15]} intensity={0.6} color="#ff007f" />
    </group>
  );
}

export default function GameCanvas({ 
  players, 
  myId, 
  pose, 
  isPainting, 
  setNotification, 
  canvasTextures,
  brushColor,
  brushSize,
  roughness,
  metalness,
  onPickColor,
  isSingleplayer = false,
  onAICaughtPlayer = () => {}
}) {
  const [playerPos, setPlayerPos] = useState([0, 0.1, 0]);

  // Keep track of our local player's position to feed the Seeker AI bot
  useEffect(() => {
    if (players[myId]) {
      setPlayerPos(players[myId].pos);
    }
  }, [players, myId]);

  // Seeker AI Scan assessment
  const handleAIScanResult = (botPos) => {
    if (players[myId]?.isCaught) return;

    const myData = players[myId];
    if (!myData) return;

    // Seeker distance check
    const botVec = new THREE.Vector3(botPos.x, botPos.y, botPos.z);
    const myVec = new THREE.Vector3(...myData.pos);
    const dist = botVec.distanceTo(myVec);

    // If within search range (10 meters)
    if (dist < 10.0) {
      // 1. Check pose camouflage bonus
      let score = 0;
      if (pose === 'lieFlat') score += 35;
      else if (pose === 'curlBall') score += 25;
      else if (pose === 'wallSplat') score += 40; // Wall splat is high rating
      else score += 5; // standing has minimal score

      // 2. Check color matching
      // Find the wall/floor closest to player to determine "background"
      let backgroundMeshName = 'floor';
      let minDist = 999;

      // Simple positional approximation of backgrounds
      if (myData.pos[2] < -18) backgroundMeshName = 'back-wall';
      else if (myData.pos[0] < -18) backgroundMeshName = 'left-wall';
      else if (myData.pos[0] > 18) backgroundMeshName = 'right-wall';
      else if (myData.pos[2] > 18) backgroundMeshName = 'front-wall';
      else if (Math.abs(myData.pos[0] - 8) < 3 && Math.abs(myData.pos[2] - (-8)) < 3) backgroundMeshName = 'hazard-barrier-top';
      else if (Math.abs(myData.pos[0] - (-6)) < 3 && Math.abs(myData.pos[2] - (-12)) < 3) backgroundMeshName = 'checker-crate';
      else if (Math.abs(myData.pos[0] - 12) < 4 && Math.abs(myData.pos[2] - 2) < 6) backgroundMeshName = 'blue-container';
      else if (Math.abs(myData.pos[0] - (-14)) < 3 && Math.abs(myData.pos[2] - 8) < 5) backgroundMeshName = 'orange-container';
      else if (Math.abs(myData.pos[0] - (-2)) < 2 && Math.abs(myData.pos[2] - (-4)) < 2) backgroundMeshName = 'wooden-crate-large';

      const bgHex = ENV_COLORS[backgroundMeshName] || '#22252a';
      
      // Calculate color proximity
      const cPlayer = new THREE.Color(myData.color || '#ffffff');
      const cBg = new THREE.Color(bgHex);
      
      // Color diff formula (RGB Euclidean distance)
      const diff = Math.sqrt(
        Math.pow(cPlayer.r - cBg.r, 2) +
        Math.pow(cPlayer.g - cBg.g, 2) +
        Math.pow(cPlayer.b - cBg.b, 2)
      );

      // Max diff is sqrt(3) ~= 1.73
      const colorSimilarity = (1 - (diff / 1.73)) * 60; // maps to max 60 points
      score += Math.round(colorSimilarity);

      // 3. Roughness match bonus
      if (backgroundMeshName.includes('wall') || backgroundMeshName.includes('crate')) {
        // Matte background
        if (roughness > 0.6) score += 10;
      } else if (backgroundMeshName.includes('container') || backgroundMeshName.includes('pipe')) {
        // Glossy metal
        if (roughness < 0.4 && metalness > 0.5) score += 10;
      }

      setNotification(`Seeker scanning area... Camouflage rating: ${score}%`);

      // If score is under 55%, player is caught!
      if (score < 55) {
        setTimeout(() => {
          onAICaughtPlayer();
        }, 1000);
      }
    }
  };

  return (
    <div className="canvas-viewport">
      <Canvas shadows gl={{ preserveDrawingBuffer: true }}>
        <PerspectiveCamera makeDefault position={[0, 4, 8]} fov={60} />
        
        <Lighting />
        <Environment />

        {/* Local controlling player */}
        <PlayerController 
          players={players} 
          myId={myId}
          pose={pose}
          isPainting={isPainting}
          setNotification={setNotification}
          canvasTextures={canvasTextures}
          brushColor={brushColor}
          brushSize={brushSize}
          roughness={roughness}
          metalness={metalness}
          onPickColor={onPickColor}
        />

        {/* Other connected remote players */}
        <RemotePlayers players={players} myId={myId} />

        {/* AI Seeker bot in Practice Mode */}
        {isSingleplayer && (
          <AISeekerBot playerPos={playerPos} onScanResult={handleAIScanResult} />
        )}

        {/* Third person navigation controls (disabled when painting to prevent conflicts) */}
        <OrbitControls 
          enableDamping 
          dampingFactor={0.05}
          maxPolarAngle={Math.PI / 2 - 0.05} // prevent going under floor
          minDistance={3}
          maxDistance={15}
          target={[playerPos[0], playerPos[1] + 0.5, playerPos[2]]}
        />
      </Canvas>
    </div>
  );
}
