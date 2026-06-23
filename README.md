# 🦎 MECCHA CHAMELEON: Web Edition

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](CONTRIBUTING.md)

**MECCHA CHAMELEON: Web Edition** is an open-source, web-based adaptation of the popular multiplayer hide-and-seek party game. Instead of turning into static environment props, players control a bipedal chameleon and must **manually paint their body parts** and select **body poses** to blend seamlessly into a colorful 3D playground. 

This version features zero-cost serverless hosting, peer-to-peer multiplayer, and a challenging offline mode with a patrolling Seeker AI.

---

## 🎮 How to Play

1. **Find a Spot:** Explore the 3D playground to locate a suitable hiding spot (a concrete pillar, wooden crate, blue container, hazard stripes, etc.).
2. **Lock Your Pose:** Press `R` or use the HUD to select a pose (`Lie Flat`, `Curl Ball`, `Wall Splat`). This aligns your character's geometry flat against the environment.
3. **Blend In:**
   * Toggle **Paint Mode** with `F` or `Tab`.
   * Aim at the background, and press `Middle Mouse Button` (or `Space` in Paint Mode) to **eyedropper/sample** the exact background color.
   * Draw directly on your character's Head, Torso, and Limbs to hide. Match the **Roughness** and **Metalness** sliders to avoid reflections!
4. **Survive:** Hide before the prep timer runs out, and avoid detection by the Seekers!

---

## 🛠️ Tech Stack & Architecture

To support free hosting, the project offloads calculations and sync data directly to the client:
* **Frontend Core:** React + Vite (Fast building, ES Modules).
* **3D Graphics Engine:** Three.js via **React Three Fiber (R3F)** and **@react-three/drei** for modular canvas components.
* **Physics & Collisions:** **@react-three/rapier** (Rust-based physics compiled to WebAssembly) for player and wall boundaries.
* **Zero-Cost Networking:** **WebRTC P2P (PeerJS)**. One player's browser acts as the host/server, and peers connect directly via WebRTC data channels, keeping bandwidth costs at zero.
* **Hosting:** 100% free static deployment on Vercel, Netlify, or GitHub Pages.

---

## 🚀 Quick Start

### Prerequisites
* [Node.js](https://nodejs.org/) (v16.0.0 or higher)
* [npm](https://www.npmjs.com/) (v8.0.0 or higher)

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/YOUR_USERNAME/meccha-chameleon.git
   cd meccha-chameleon
   ```
2. Install dependencies (requires legacy peer deps due to React 18 & WebGL wrappers):
   ```bash
   npm install --legacy-peer-deps
   ```
3. Run the local development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to `http://localhost:5173/`.

### Production Build
To build and optimize the project for static hosting:
```bash
npm run build
npm run preview
```

---

## 📂 Project Structure

```
├── public/                 # Static assets (favicons, icons)
├── src/
│   ├── assets/             # Images and styles
│   ├── components/
│   │   ├── ChameleonPlayer.jsx  # Skeletal 3D model & canvas texturing
│   │   ├── Environment.jsx      # Cluttered environment geometries
│   │   ├── GameCanvas.jsx       # 3D R3F Viewport & controls & AI Seeker Bot
│   │   ├── HUD.jsx              # Game UI overlays & color selectors
│   │   └── MainMenu.jsx         # Nickname lobby & matchmaking screens
│   ├── utils/
│   │   └── multiplayer.js       # WebRTC PeerJS coordination
│   ├── App.jsx             # State router & timer loops
│   ├── index.css           # Global tokens & design variables
│   └── main.jsx            # React root mount
└── package.json            # Scripts & project dependencies
```

---

## 🤝 Contributing

We welcome contributions of all kinds! Whether you want to add new poses, build custom maps, refine the Seeker AI search logic, or implement a room list lobby, check out our **[Contribution Guidelines](CONTRIBUTING.md)** to get started.

---

## 📝 License

This project is licensed under the **MIT License**. Check out **[LICENSE](LICENSE)** for full details.
