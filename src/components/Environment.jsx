import React from 'react';
import * as THREE from 'three';

// Procedurally generate simple canvas textures for environment variety
const createPatternTexture = (type) => {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  if (type === 'brick') {
    ctx.fillStyle = '#b64b33';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    // draw grid
    for (let y = 0; y <= 128; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
    for (let x = 0; x <= 128; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 128);
      ctx.stroke();
    }
  } else if (type === 'stripes') {
    ctx.fillStyle = '#ffcc00';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#111111';
    for (let i = -128; i < 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 16, 0);
      ctx.lineTo(i + 16 + 32, 128);
      ctx.lineTo(i + 32, 128);
      ctx.fill();
    }
  } else if (type === 'checker') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#333344';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if ((r + c) % 2 === 0) {
          ctx.fillRect(c * 32, r * 32, 32, 32);
        }
      }
    }
  } else if (type === 'rust') {
    // Metal panel with rivets
    ctx.fillStyle = '#4e5a65';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#2d353c';
    ctx.strokeRect(4, 4, 120, 120);
    // rivets
    ctx.fillStyle = '#7a8a99';
    const rivets = [8, 120];
    rivets.forEach(x => {
      rivets.forEach(y => {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 1);
  return texture;
};

export default function Environment() {
  // Memoize textures so they don't regenerate on every render
  const textures = React.useMemo(() => {
    return {
      brick: createPatternTexture('brick'),
      stripes: createPatternTexture('stripes'),
      checker: createPatternTexture('checker'),
      rust: createPatternTexture('rust')
    };
  }, []);

  return (
    <group>
      {/* 1. FLOOR */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow name="floor">
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#22252a" roughness={0.9} metalness={0.1} />
      </mesh>

      {/* Grid lines on floor for geometric guide */}
      <gridHelper args={[40, 40, '#39ff14', '#2a2d33']} position={[0, -0.49, 0]} />

      {/* 2. BOUNDARY WALLS */}
      {/* Back Wall (North) - Blue Panel */}
      <mesh position={[0, 4.5, -20]} receiveShadow name="back-wall">
        <boxGeometry args={[40, 10, 1]} />
        <meshStandardMaterial color="#0c3c5d" roughness={0.7} metalness={0.2} />
      </mesh>
      
      {/* Left Wall (West) - Brick Wall */}
      <mesh position={[-20, 4.5, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow name="left-wall">
        <boxGeometry args={[40, 10, 1]} />
        <meshStandardMaterial map={textures.brick} roughness={0.8} metalness={0.0} />
      </mesh>

      {/* Right Wall (East) - Rust Metal Panel */}
      <mesh position={[20, 4.5, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow name="right-wall">
        <boxGeometry args={[40, 10, 1]} />
        <meshStandardMaterial map={textures.rust} roughness={0.4} metalness={0.8} />
      </mesh>

      {/* Front Wall (South) */}
      <mesh position={[0, 4.5, 20]} rotation={[0, Math.PI, 0]} receiveShadow name="front-wall">
        <boxGeometry args={[40, 10, 1]} />
        <meshStandardMaterial color="#1a1c23" roughness={0.9} metalness={0.1} />
      </mesh>

      {/* 3. PROP SHAPES (Visual Noise Hiding Spots) */}

      {/* A. Yellow/Black Stripe Hazards (High visual noise) */}
      <group position={[8, 1, -8]}>
        <mesh castShadow receiveShadow name="hazard-barrier-top">
          <boxGeometry args={[4, 1.5, 1]} />
          <meshStandardMaterial map={textures.stripes} roughness={0.6} metalness={0.1} />
        </mesh>
        <mesh castShadow receiveShadow position={[-1.5, -1, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 1, 8]} />
          <meshStandardMaterial color="#333333" roughness={0.3} metalness={0.9} />
        </mesh>
        <mesh castShadow receiveShadow position={[1.5, -1, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 1, 8]} />
          <meshStandardMaterial color="#333333" roughness={0.3} metalness={0.9} />
        </mesh>
      </group>

      {/* B. Checker Box (High pattern camouflage) */}
      <mesh position={[-6, 1, -12]} castShadow receiveShadow name="checker-crate">
        <boxGeometry args={[3, 3, 3]} />
        <meshStandardMaterial map={textures.checker} roughness={0.9} metalness={0.0} />
      </mesh>

      {/* C. Shipping Container (Blue and glossy) */}
      <mesh position={[12, 2.5, 2]} castShadow receiveShadow name="blue-container">
        <boxGeometry args={[5, 6, 12]} />
        <meshStandardMaterial color="#0066cc" roughness={0.3} metalness={0.7} />
      </mesh>

      {/* D. Orange Metal Container */}
      <mesh position={[-14, 2, 8]} castShadow receiveShadow name="orange-container">
        <boxGeometry args={[4, 5, 8]} />
        <meshStandardMaterial color="#ff5500" roughness={0.4} metalness={0.6} />
      </mesh>

      {/* E. Concrete Columns (North-West) */}
      <group position={[-10, 4.5, -5]}>
        <mesh castShadow receiveShadow name="concrete-column-1">
          <cylinderGeometry args={[0.8, 0.8, 10, 16]} />
          <meshStandardMaterial color="#7f8c8d" roughness={0.95} metalness={0.0} />
        </mesh>
      </group>
      <group position={[10, 4.5, -15]}>
        <mesh castShadow receiveShadow name="concrete-column-2">
          <cylinderGeometry args={[0.8, 0.8, 10, 16]} />
          <meshStandardMaterial color="#7f8c8d" roughness={0.95} metalness={0.0} />
        </mesh>
      </group>

      {/* F. Hanging Ventilation Pipe (Ceiling Wall-stick targets) */}
      <group position={[0, 7.5, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow name="ceiling-vent-pipe">
          <cylinderGeometry args={[0.5, 0.5, 30, 12]} />
          <meshStandardMaterial color="#b2bec3" roughness={0.2} metalness={0.95} />
        </mesh>
        {/* Support rings */}
        {[ -10, -5, 0, 5, 10 ].map((z, idx) => (
          <mesh key={idx} position={[0, 0, z]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.55, 0.05, 8, 24]} />
            <meshStandardMaterial color="#2d3436" roughness={0.5} metalness={0.8} />
          </mesh>
        ))}
      </group>

      {/* G. Wood crates (clutter hiding zones) */}
      <group position={[-2, 0.5, -4]}>
        <mesh castShadow receiveShadow position={[0, 0, 0]} name="wooden-crate-large">
          <boxGeometry args={[2, 2, 2]} />
          <meshStandardMaterial color="#cd853f" roughness={0.9} metalness={0.0} />
        </mesh>
        <mesh castShadow receiveShadow position={[1.2, -0.4, 0.5]} rotation={[0, Math.PI / 6, 0]} name="wooden-crate-small">
          <boxGeometry args={[1.2, 1.2, 1.2]} />
          <meshStandardMaterial color="#d2b48c" roughness={0.9} metalness={0.0} />
        </mesh>
      </group>

      {/* H. Green Bushes (Organic noise) */}
      <group position={[-12, 0.5, -15]}>
        <mesh castShadow position={[0, 0.3, 0]} name="foliage-1">
          <sphereGeometry args={[1.2, 8, 8]} />
          <meshStandardMaterial color="#27ae60" roughness={1.0} metalness={0.0} />
        </mesh>
        <mesh castShadow position={[0.8, 0, 0.6]} name="foliage-2">
          <sphereGeometry args={[0.9, 8, 8]} />
          <meshStandardMaterial color="#2ecc71" roughness={1.0} metalness={0.0} />
        </mesh>
      </group>
      <group position={[15, 0.5, -8]}>
        <mesh castShadow position={[0, 0.4, 0]} name="foliage-3">
          <sphereGeometry args={[1.3, 8, 8]} />
          <meshStandardMaterial color="#1e824c" roughness={1.0} metalness={0.0} />
        </mesh>
      </group>

      {/* 4. SEEKER CATCH ZONE / SPAWN ROOM GATE */}
      {/* A dramatic glowing portal gates representing seeker spawn area */}
      <mesh position={[0, 2, -19.4]} name="seeker-spawn-gate">
        <boxGeometry args={[6, 4.8, 0.1]} />
        <meshStandardMaterial 
          color="#ff007f" 
          emissive="#ff007f" 
          emissiveIntensity={1.5}
          transparent 
          opacity={0.3} 
        />
      </mesh>
      <mesh position={[0, 2.4, -19.5]} rotation={[0, 0, 0]}>
        <boxGeometry args={[6.2, 5.2, 0.05]} />
        <meshStandardMaterial color="#121225" roughness={0.5} metalness={0.8} />
      </mesh>
    </group>
  );
}
