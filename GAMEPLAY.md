# MECCHA CHAMELEON: Gameplay Guide & Analysis

[MECCHA CHAMELEON](https://store.steampowered.com/app/4704690/MECCHA_CHAMELEON/) is a viral multiplayer hide-and-seek party game developed by indie creators Lemorion_1224 and Haganeiro. Unlike traditional prop-hunt games where players transform into environment objects (like a barrel or a chair), **MECCHA CHAMELEON** tasks players with manually painting their character to blend seamlessly into the environment.

This guide provides a comprehensive breakdown of how the game works, its core mechanics, game modes, controls, and successful hiding/seeking strategies.

---

## 1. Game Concept & Core Loop

In MECCHA CHAMELEON, players are split into **Hiders** and **Seekers** (with variations depending on the game mode).

```mermaid
graph TD
    A[Round Starts] --> B[Preparation Phase: Hiders Disperse]
    B --> C[Hiders find a spot and lock their Pose]
    C --> D[Hiders paint their character to match the background]
    D --> E[Hunting Phase: Seekers are released]
    E --> F{Hiders found before timer runs out?}
    F -- Yes --> G[Hider is caught / tagged]
    F -- No --> H[Hiders win]
    G --> I{All Hiders caught?}
    I -- Yes --> J[Seekers win]
    I -- No --> E
```

### The Two Phases:
1. **Preparation Phase (Hiding Phase):**
   * **Duration:** Usually around 60–90 seconds.
   * **Hiders** run around the map to find a clever hiding spot.
   * Once a spot is chosen, they lock themselves into a **Pose** and open the **Paint Menu** to manually camouflage their bipedal white chameleon character.
   * **Seekers** are locked in a spawn room with their screens blocked or visibility restricted.

2. **Hunting Phase (Seeking Phase):**
   * **Duration:** Usually around 3–5 minutes.
   * **Seekers** are released to search the map.
   * They must inspect the environment carefully for any discrepancies (mismatched colors, incorrect textures/glossiness, weird shapes, or subtle breathing/idle movements).
   * Seekers interact/hit suspicious objects. If it's a hider, they are caught. If they hit the environment, some modes apply a penalty (e.g., losing health).

---

## 2. Key Gameplay Mechanics

### A. Bipedal Chameleon Character
* Every player starts as a generic, matte-white, featureless bipedal figure.
* The character has multiple paintable parts: Head, Torso, Left Arm, Right Arm, Left Leg, Right Leg.
* The character is capable of walking, running, crouching, jumping, and clinging/sticking to walls.

### B. Manual Painting & Camouflage System
Instead of pressing a button to instantly match the wall behind them, players must paint their body manually using:
* **The Paintbrush:** Draw strokes directly on the character.
* **The Eyedropper:** Sample exact colors from the environment (walls, barrels, grass, etc.).
* **The Color Wheel & Hex Input:** Fine-tune colors manually.
* **Material Sliders:**
  * **Roughness:** Matches matte surfaces (like stone/wood) vs. shiny surfaces (like polished metal or plastic).
  * **Metallic:** Matches metal structures and adjusts how light reflects off the character.

### C. The Pose System
Camouflage colors are useless if the character stands in a default T-pose or standard idle stance.
* Hiders can select from a variety of pre-set poses:
  * Lying flat on the floor.
  * Splatting flat against a wall.
  * Curling into a ball in a corner.
  * Hanging upside down.
  * Crouching or sitting.
* Players lock their pose before or during painting. This aligns their body parts to match the flat plane or specific geometry of the hiding spot.

### D. Environment Interaction
* **Wall-Sticking:** Hiders can climb up walls and cling to them. This allows hiding high up on ceilings, beams, or columns where Seekers rarely look.
* **Shadows & Lighting:** The game uses real-time lighting. Hiders must account for shadows falling across their bodies. Standing in a dark shadow can hide paint imperfections.

---

## 3. Game Modes

| Mode | Description |
| :--- | :--- |
| **Standard Hide-and-Seek** | Hiders hide and paint. Seekers seek. Caught players spectate. Seekers must find everyone to win. |
| **Infection** | Caught hiders turn into seekers, joining the search for the remaining survivors. |
| **Double** | Everyone starts as a hider during the prep phase. Once the search timer starts, everyone becomes a seeker. The goal is to find the most players or be the last one standing. |

---

## 4. Default PC Controls

| Action | Key / Control | Description |
| :--- | :--- | :--- |
| **Movement** | `W`, `A`, `S`, `D` | Move around the map. |
| **Look / Aim** | `Mouse` | Look around, steer movement, or direct paintbrush. |
| **Jump** | `Space` | Jump onto platforms or cling to walls. |
| **Crouch** | `Ctrl` | Lower stance. |
| **Stick/Release Wall** | `Shift` (hold/toggle) | Cling to vertical surfaces or release and drop down. |
| **Paint Mode** | `F` or `Tab` | Toggles the overlay menu to color your character. |
| **Pose Menu** | `R` | Opens the radial or list menu of poses. |
| **Sample Color** | `Middle Mouse Button` | Hover over environment textures and sample color under the crosshair. |
| **Interact / Tag** | `Left Mouse Button` | Swing/grab to catch hiders (as Seeker) or paint (as Hider). |

---

## 5. Pro Strategies & Tips

### For Hiders:
1. **Pose First, Paint Second:** Lock your position and pose before you start painting. If you paint yourself green and then move to a blue wall, you'll stick out.
2. **Match the Material Properties:** Never ignore the **Roughness** and **Metallic** sliders. If you hide on a glossy metal shipping container, make your metallic slider high and roughness low. If you hide on a concrete wall, make roughness high.
3. **Hide in Visual Noise:** Hiding on a perfectly flat, clean white wall is risky because any paint boundary line or shadow gap is obvious. Hiding among debris, shelves, wires, or colorful graffiti makes you incredibly hard to spot.
4. **Use Lighting and Shadows:** Shadows mask color differences. If you hide in a poorly lit corner, a rough color match will look perfect.
5. **Simulate Depth:** You can paint shadows or patterns on your character (e.g., painting a black line across your torso to continue a line in the wall paneling behind you) to create the illusion of background continuity.

### For Seekers:
1. **Look for 3D Depth (Parallax):** Move side-to-side. A painted hider is a 3D object. When you move, the hider will shift relative to the actual background behind them (parallax effect).
2. **Check for Gloss Mismatches:** Shine your flashlight on suspicious areas. If a section of a matte wall reflects light like plastic, it is likely a hider who forgot to adjust their roughness slider.
3. **Look for Shadows:** A hider’s body will cast its own shadow onto the wall or floor. If a wall has an unexplained shadow casting from nothing, inspect it.
4. **Check the Ceilings and High Beams:** Many hiders cling to overhead pipes, beams, and dark corners. Always look up!
