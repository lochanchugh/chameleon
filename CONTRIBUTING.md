# Contributing to MECCHA CHAMELEON: Web Edition

First off, thank you for checking out the project and considering contributing! People like you make open-source games fun and community-driven.

Here are the guidelines and instructions to help you get your contributions integrated smoothly.

---

## 🗺️ Feature Ideas for New Contributors

Looking for a place to start? Here are some features we are actively seeking:
* **Custom Maps & Obstacles:** Build new environments inside `src/components/Environment.jsx` (e.g., a shipping yard, an old warehouse, or moving platforms).
* **Cosmetics & Accessories:** Model simple hats, glasses, or backpacks in Three.js primitives and attach them to the player skeleton.
* **More Poses:** Define new rotation arrays inside `src/components/ChameleonPlayer.jsx` (e.g., Hanging, Crawling, Sitting).
* **Game Audio:** Integrate sound effects (brush strokes, jumping, getting caught) and ambient chiptune soundtracks.
* **Lobby Discovery List:** Hook up a free database (like Supabase or Firebase) to save open PeerJS lobby IDs so players can join public matches from a room list.

---

## 🛠️ How to Contribute

### 1. Reporting Bugs & Requesting Features
Before writing code, please open an Issue:
* Describe the bug or feature request clearly.
* For bugs, include steps to reproduce, browser version, and any WebGL/Javascript console log outputs.

### 2. Making Changes
1. **Fork the Repository:** Create your own copy of the repo.
2. **Create a Branch:** Create a branch for your feature or bug fix:
   ```bash
   git checkout -b feature/your-awesome-feature
   # or
   git checkout -b bugfix/fix-some-glitch
   ```
3. **Write Code:** Implement your changes. Make sure to:
   * Keep your changes minimal and surgical.
   * Add helpful comments when dealing with complex 3D math, canvas UV calculations, or peer networking.
   * Ensure the project builds cleanly:
     ```bash
     npm run build
     ```
4. **Commit Your Changes:** Keep your commit messages clear and concise:
   ```bash
   git commit -m "feat: add gecko crawl pose to skeleton"
   ```
5. **Push and Submit PR:** Push to your fork and submit a Pull Request to our main branch.

---

## 💡 Code Design Principles

To maintain compatibility and performance on all devices, please adhere to:
* **Performance first:** WebGL rendering can be intensive. Keep mesh polygon counts low, reuse geometries/materials where possible, and avoid expensive operations inside `useFrame` (use interpolation instead of re-instantiating vectors).
* **Mobile-friendly UI:** Make sure dashboard elements have adequate tap targets (minimum 44x44pt) and display correctly on mobile screens.
* **Client-Only Fallbacks:** When implementing multiplayer features, always ensure the game degrades gracefully to offline single-player mode if PeerJS connectivity fails.
* **CSS Guidelines:** Avoid adding heavy framework libraries. Use CSS variables and glassmorphism styling elements as defined in `src/index.css`.
