# MECCHA CHAMELEON: Web adaptation & Implementation Guide

This document outlines the technical architecture, stack selection, and implementation steps to build a web-based version of **MECCHA CHAMELEON**. It is optimized for **zero-cost hosting** and browser compatibility.

---

## 1. Technical Stack Selection (Free-Tier Optimized)

To build a multiplayer 3D game that can be hosted entirely for free, we must choose technologies that offload computation and bandwidth from servers to the clients.

```mermaid
flowchart TD
    subgraph Clients [Client Browsers]
        C1[Player 1: Host] <-->|WebRTC DataChannel P2P| C2[Player 2: Peer]
        C1 <-->|WebRTC DataChannel P2P| C3[Player 3: Peer]
    end
    subgraph FreeHosting [Free Hosting Services]
        Vercel[Vercel / GitHub Pages] -.->|Hosts Static Frontend Assets| Clients
        Signal[PeerJS Signaling Server] <-->|Handshake Only| Clients
    end
    style Vercel fill:#f9f,stroke:#333,stroke-width:2px
    style Signal fill:#bbf,stroke:#333,stroke-width:2px
```

### A. Frontend & 3D Graphics
* **Bundler & Build Tool:** **Vite** (fast build times, hot module replacement, easy configuration).
* **UI Library:** **React** (for easy state management of color pickers, lobbies, game states).
* **3D Graphics Engine:** **React Three Fiber (R3F)** (a React wrapper for **Three.js**). It makes handling 3D scenes, lighting, and models modular and component-driven.
* **Physics Engine:** **@react-three/rapier** (a React wrapper for the Rust-based **Rapier physics engine** compiled to WebAssembly). It is extremely fast and lightweight.

### B. Networking / Multiplayer (Zero Server Cost)
Traditional WebSocket servers (like Socket.io or Colyseus) hosted on free-tier Render or Fly.io will experience cold starts (spinning down after 15 minutes of inactivity) and strict bandwidth/concurrency limits.
* **Architecture:** **Peer-to-Peer (P2P) WebRTC**.
  * One player's browser acts as the **Host (Server)** running the game simulation (physics, timer, score).
  * Other players connect directly to the Host browser via WebRTC data channels for low-latency state synchronization.
* **Signaling Service:** **PeerJS** or **Simple-Peer**.
  * Use the free public PeerJS cloud server (`peerjs.com`) or host a tiny Node.js signaling server on **Vercel Serverless Functions** or **Render** (cold starts only affect the lobby matchmaking phase, not the actual gameplay).

### C. Free Hosting Platforms
* **Static Site hosting:** **Vercel**, **Netlify**, or **GitHub Pages** (100% free, fast CDN, SSL included).
* **Lobby / Discovery database (Optional):** **Supabase** or **Firebase Firestore** free tiers to store list of open lobby IDs for a public match list.

---

## 2. Core Mechanics: Implementation Details

### A. 3D Dynamic Painting on the Character Mesh
To allow players to paint their characters, we map a dynamic HTML `<canvas>` as a texture on the character's 3D material.

```mermaid
sequenceDiagram
    actor Player
    participant Camera
    participant Mesh as 3D Mesh (SkinnedMesh)
    participant Canvas as HTML Canvas (2D Texture)
    
    Player->>Camera: Click/Paint (Screen X, Y)
    Camera->>Mesh: Raycast from mouse position
    Mesh-->>Camera: Intersection Point & UV Coordinates (u, v)
    Camera->>Canvas: Translate UV to Pixel Coordinates (x = u*W, y = (1-v)*H)
    Camera->>Canvas: Draw brush stroke (2D ctx.arc)
    Canvas->>Mesh: Update Three.js Texture (texture.needsUpdate = true)
```

#### Code Snippet: Raycast to Canvas Paint
```javascript
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

function PaintableChameleon() {
  const canvasRef = useRef(document.createElement('canvas'));
  const textureRef = useRef();

  // Initialize canvas
  const canvas = canvasRef.current;
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 512); // start white

  const handlePointerDown = (event) => {
    event.stopPropagation();
    
    // 1. Get UV coordinates from raycast intersection
    const uv = event.uv;
    if (!uv) return;

    // 2. Map UV (0 to 1) to Canvas pixel space
    const x = uv.x * canvas.width;
    const y = (1 - uv.y) * canvas.height;

    // 3. Paint on canvas
    ctx.fillStyle = event.shiftKey ? '#ff0000' : '#0000ff'; // Example brush color
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();

    // 4. Tell WebGL that texture has changed
    textureRef.current.needsUpdate = true;
  };

  return (
    <mesh onPointerDown={handlePointerDown}>
      <boxGeometry args={[1, 1, 1]} /> {/* Replace with SkinnedMesh character */}
      <meshStandardMaterial>
        <canvasTexture ref={textureRef} attach="map" image={canvas} />
      </meshStandardMaterial>
    </mesh>
  );
}
```

### B. Eyedropper: Environmental Color Sampling
To sample environment colors under the crosshair:
1. **Screen-space Sampling (Recommended):**
   Read the pixels directly from the WebGL framebuffer.
   ```javascript
   const gl = useThree((state) => state.gl);
   
   const sampleColorFromScreen = (clientX, clientY) => {
     const pixel = new Uint8Array(4);
     // WebGL coordinate Y-axis is inverted relative to standard DOM Y-axis
     const webglY = gl.drawingBufferHeight - clientY;
     gl.readPixels(clientX, webglY, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
     
     const r = pixel[0];
     const g = pixel[1];
     const b = pixel[2];
     return `rgb(${r}, ${g}, ${b})`;
   };
   ```
   *Note: This captures lighting, shadows, and post-processing exactly as they look on screen.*

2. **Material-space Sampling (Backup):**
   Raycast from the center of the camera to find the intersected static environment mesh, read its material color, and sample the pixel from its source texture if applicable.

### C. Skeletal Pose System
1. Load a rigged low-poly character GLTF model.
2. Store keyframe bone rotations for each pose (e.g. `LieFlat`, `CurlBall`, `WallSplat`) in a JSON configuration.
3. When the player chooses a pose, animate the bones to those target rotations using **Three.js AnimationMixer** or manually interpolating the bone quaternions (`THREE.Quaternion.slerp`).

---

## 3. Step-by-Step Development Roadmap

```
├── Phase 1: Foundations (Scene, lighting, physics, basic movement)
├── Phase 2: Painting & Eyedropper (Canvas mapping, pixel sampling)
├── Phase 3: Posing (Rigged GLTF chameleon, keyframe rotations)
├── Phase 4: Networking (WebRTC PeerJS integration, room lobby)
└── Phase 5: Polish & Hosting (UI menus, static deployment to Vercel)
```

### Phase 1: Scene & Movement
* Set up a React + Vite + Three.js project.
* Import a basic environment (a room with blocky furniture, pipes, columns, and textures).
* Add a simple player model with physics (using `@react-three/rapier` capsule collider).
* Implement third-person mouse look and keyboard movement controls.

### Phase 2: Canvas Texturing & Painting
* Create a canvas manager that generates a texture map for each player.
* Hook up raycasting pointer events to paint strokes onto the canvas.
* Add material sliders (roughness and metallic values bound to React state and updating the `MeshStandardMaterial` properties).
* Implement the screen-space WebGL eyedropper tool.

### Phase 3: Skinned Character & Posing
* Replace the basic capsule with a rigged character model.
* Bind player control keys (e.g., `R`) to open a UI pose selection overlay.
* Implement bone rotation transitions and lock/unlock player movement during posing.
* Adjust collider height and orientation when crouching, lying down, or curling into a ball.

### Phase 4: Multiplayer Sync
* Integrate `peerjs` for P2P connection.
* **Host duties:** Run physics, track positions of all peers, host game timers, broadcast state updates (60fps or lower with interpolation).
* **Client duties:** Send keyboard/mouse input vectors, paint strokes (X, Y coordinates and brush color/width), pose updates to the Host.
* Synced actions: painting actions, pose changes, hit/tag tags, player coordinates.

### Phase 5: Match UI & Hosting
* Build standard HTML/CSS menus overlaying the canvas (Lobby Creator, Join Code, Color Wheel, Brush Size, Game HUD).
* Deploy frontend code to Vercel/GitHub Pages.
* Configure a shared PeerJS server address in code.
