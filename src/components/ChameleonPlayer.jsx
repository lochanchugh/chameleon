import React, { useRef, useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

// Keyframe rotations for each pose (in radians)
const POSES = {
  stand: {
    bodyPos: [0, 0.4, 0],
    bodyRot: [0, 0, 0],
    headRot: [0, 0, 0],
    leftArmRot: [0, 0, 0.2],
    rightArmRot: [0, 0, -0.2],
    leftLegRot: [0, 0, 0.1],
    rightLegRot: [0, 0, -0.1],
    tailRot: [0.2, 0, 0]
  },
  lieFlat: {
    bodyPos: [0, -0.25, 0],
    bodyRot: [Math.PI / 2, 0, 0],
    headRot: [-Math.PI / 6, 0, 0],
    leftArmRot: [0, -Math.PI / 3, Math.PI / 3],
    rightArmRot: [0, Math.PI / 3, -Math.PI / 3],
    leftLegRot: [0, -Math.PI / 3, Math.PI / 4],
    rightLegRot: [0, Math.PI / 3, -Math.PI / 4],
    tailRot: [0.1, 0, 0.4]
  },
  curlBall: {
    bodyPos: [0, -0.1, 0],
    bodyRot: [0.3, 0, 0],
    headRot: [Math.PI / 3, 0, 0],
    leftArmRot: [Math.PI / 3, 0.2, Math.PI / 4],
    rightArmRot: [Math.PI / 3, -0.2, -Math.PI / 4],
    leftLegRot: [-Math.PI / 3, 0.2, Math.PI / 4],
    rightLegRot: [-Math.PI / 3, -0.2, -Math.PI / 4],
    tailRot: [1.2, 0, 0]
  },
  wallSplat: {
    bodyPos: [0, 0.1, 0.35],
    bodyRot: [0, 0, 0],
    headRot: [0, Math.PI / 4, 0],
    leftArmRot: [-Math.PI / 6, 0.3, Math.PI / 3],
    rightArmRot: [-Math.PI / 6, -0.3, -Math.PI / 3],
    leftLegRot: [Math.PI / 6, 0.3, Math.PI / 3],
    rightLegRot: [Math.PI / 6, -0.3, -Math.PI / 3],
    tailRot: [0.1, 0, -0.6]
  }
};

export default function ChameleonPlayer({ 
  pose = 'stand', 
  color = '#ffffff', 
  roughness = 0.8, 
  metalness = 0.1,
  brushColor = '#ff0000',
  brushSize = 10,
  isPainting = false,
  canvasTextures = null,
  onPaint = () => {}
}) {
  const { gl } = useThree();

  // References to limbs for smooth interpolation
  const bodyRef = useRef();
  const headRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const leftLegRef = useRef();
  const rightLegRef = useRef();
  const tailRef = useRef();

  // Create canvas contexts for drawing
  const canvases = useMemo(() => {
    if (canvasTextures) return canvasTextures;
    
    // If not passed (like other players), create local canvases
    const makeCanvas = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = color;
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
  }, [canvasTextures]);

  // Keep canvases filled with color on startup
  useEffect(() => {
    if (!canvasTextures) {
      Object.values(canvases).forEach(({ canvas, ctx, texture }) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        texture.needsUpdate = true;
      });
    }
  }, [color, canvases, canvasTextures]);

  // Handle Raycast Paint Interaction
  const handlePointerDownOrMove = (e) => {
    if (!isPainting) return;
    e.stopPropagation();

    // Check which mesh part was hit
    const partName = e.intersection?.object?.name;
    const uv = e.uv;
    if (!partName || !uv) return;

    let targetCanvasKey = 'limbs';
    if (partName === 'head' || partName === 'eyeLeft' || partName === 'eyeRight') {
      targetCanvasKey = 'head';
    } else if (partName === 'torso' || partName === 'tail') {
      targetCanvasKey = 'torso';
    }

    const { canvas, ctx, texture } = canvases[targetCanvasKey];
    const x = uv.x * canvas.width;
    const y = (1 - uv.y) * canvas.height;

    // Draw brush stroke
    ctx.fillStyle = brushColor;
    ctx.beginPath();
    ctx.arc(x, y, brushSize, 0, Math.PI * 2);
    ctx.fill();
    texture.needsUpdate = true;

    // Trigger parent hook (to broadcast network packets)
    onPaint(targetCanvasKey, uv.x, uv.y, brushColor, brushSize, roughness, metalness);
  };

  // Interpolate bone positions and rotations dynamically in the render loop
  useFrame((state, delta) => {
    const targetPose = POSES[pose] || POSES.stand;
    const lerpSpeed = 10 * delta; // smooth transitions

    // Interpolate body position offset relative to group root
    if (bodyRef.current) {
      bodyRef.current.position.x = THREE.MathUtils.lerp(bodyRef.current.position.x, targetPose.bodyPos[0], lerpSpeed);
      bodyRef.current.position.y = THREE.MathUtils.lerp(bodyRef.current.position.y, targetPose.bodyPos[1], lerpSpeed);
      bodyRef.current.position.z = THREE.MathUtils.lerp(bodyRef.current.position.z, targetPose.bodyPos[2], lerpSpeed);

      bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, targetPose.bodyRot[0], lerpSpeed);
      bodyRef.current.rotation.y = THREE.MathUtils.lerp(bodyRef.current.rotation.y, targetPose.bodyRot[1], lerpSpeed);
      bodyRef.current.rotation.z = THREE.MathUtils.lerp(bodyRef.current.rotation.z, targetPose.bodyRot[2], lerpSpeed);
    }

    // Interpolate head
    if (headRef.current) {
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, targetPose.headRot[0], lerpSpeed);
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, targetPose.headRot[1], lerpSpeed);
      headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, targetPose.headRot[2], lerpSpeed);
    }

    // Interpolate limbs
    const lerpRotation = (ref, target) => {
      if (!ref.current) return;
      ref.current.rotation.x = THREE.MathUtils.lerp(ref.current.rotation.x, target[0], lerpSpeed);
      ref.current.rotation.y = THREE.MathUtils.lerp(ref.current.rotation.y, target[1], lerpSpeed);
      ref.current.rotation.z = THREE.MathUtils.lerp(ref.current.rotation.z, target[2], lerpSpeed);
    };

    lerpRotation(leftArmRef, targetPose.leftArmRot);
    lerpRotation(rightArmRef, targetPose.rightArmRot);
    lerpRotation(leftLegRef, targetPose.leftLegRot);
    lerpRotation(rightLegRef, targetPose.rightLegRot);
    lerpRotation(tailRef, targetPose.tailRot);

    // Rotate chameleon eyes slowly in idle standby mode
    const time = state.clock.getElapsedTime();
    if (bodyRef.current && pose === 'stand') {
      const eyeL = headRef.current?.getObjectByName('eyeLeft');
      const eyeR = headRef.current?.getObjectByName('eyeRight');
      if (eyeL) {
        eyeL.rotation.y = Math.sin(time * 2) * 0.4;
        eyeL.rotation.x = Math.cos(time * 1.5) * 0.2;
      }
      if (eyeR) {
        eyeR.rotation.y = Math.cos(time * 1.8) * 0.4;
        eyeR.rotation.x = Math.sin(time * 1.3) * 0.2;
      }
    }
  });

  // Materials config shared across all components
  const makeMaterial = (texKey) => (
    <meshStandardMaterial 
      map={canvases[texKey].texture}
      roughness={roughness}
      metalness={metalness}
    />
  );

  return (
    <group 
      onPointerDown={handlePointerDownOrMove}
      onPointerMove={(e) => { if (e.buttons === 1) handlePointerDownOrMove(e); }}
    >
      {/* Root offset group representing body position shifts */}
      <group ref={bodyRef}>
        
        {/* TORSO */}
        <mesh name="torso" castShadow receiveShadow position={[0, 0.4, 0]}>
          <capsuleGeometry args={[0.2, 0.4, 8, 16]} />
          {makeMaterial('torso')}
        </mesh>

        {/* HEAD */}
        <group ref={headRef} position={[0, 0.8, 0.05]}>
          <mesh name="head" castShadow receiveShadow>
            <sphereGeometry args={[0.22, 16, 16]} />
            {makeMaterial('head')}
          </mesh>

          {/* LEFT EYE */}
          <group name="eyeLeft" position={[-0.14, 0.06, 0.1]}>
            <mesh castShadow>
              <sphereGeometry args={[0.07, 8, 8]} />
              {makeMaterial('head')}
            </mesh>
            {/* Pupil */}
            <mesh position={[0, 0, 0.05]}>
              <sphereGeometry args={[0.025, 8, 8]} />
              <meshBasicMaterial color="#000000" />
            </mesh>
          </group>

          {/* RIGHT EYE */}
          <group name="eyeRight" position={[0.14, 0.06, 0.1]}>
            <mesh castShadow>
              <sphereGeometry args={[0.07, 8, 8]} />
              {makeMaterial('head')}
            </mesh>
            {/* Pupil */}
            <mesh position={[0, 0, 0.05]}>
              <sphereGeometry args={[0.025, 8, 8]} />
              <meshBasicMaterial color="#000000" />
            </mesh>
          </group>
        </group>

        {/* LEFT ARM */}
        <group ref={leftArmRef} position={[-0.22, 0.5, 0]}>
          <mesh name="leftArm" castShadow position={[-0.1, -0.2, 0]}>
            <boxGeometry args={[0.08, 0.35, 0.08]} />
            {makeMaterial('limbs')}
          </mesh>
        </group>

        {/* RIGHT ARM */}
        <group ref={rightArmRef} position={[0.22, 0.5, 0]}>
          <mesh name="rightArm" castShadow position={[0.1, -0.2, 0]}>
            <boxGeometry args={[0.08, 0.35, 0.08]} />
            {makeMaterial('limbs')}
          </mesh>
        </group>

        {/* LEFT LEG */}
        <group ref={leftLegRef} position={[-0.15, 0.2, 0]}>
          <mesh name="leftLeg" castShadow position={[-0.05, -0.2, 0]}>
            <boxGeometry args={[0.1, 0.4, 0.1]} />
            {makeMaterial('limbs')}
          </mesh>
        </group>

        {/* RIGHT LEG */}
        <group ref={rightLegRef} position={[0.15, 0.2, 0]}>
          <mesh name="rightLeg" castShadow position={[0.05, -0.2, 0]}>
            <boxGeometry args={[0.1, 0.4, 0.1]} />
            {makeMaterial('limbs')}
          </mesh>
        </group>

        {/* TAIL */}
        <group ref={tailRef} position={[0, 0.15, -0.18]}>
          <mesh name="tail" castShadow position={[0, 0.05, -0.15]}>
            <capsuleGeometry args={[0.06, 0.2, 4, 8]} />
            {makeMaterial('torso')}
          </mesh>
        </group>

      </group>
    </group>
  );
}
