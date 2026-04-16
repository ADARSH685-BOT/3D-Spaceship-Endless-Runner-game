# 🚀 Spaceship Runner

```
        /\
       /  \
      / /\ \
     / /  \ \
    /_/ __ \_\
      |_||_|
  ══════════════
  S P A C E S H I P   R U N N E R
```

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-r128-black?style=flat&logo=three.js)
![License](https://img.shields.io/badge/License-MIT-green?style=flat)

A fully browser-playable 3D endless runner built with vanilla JavaScript and Three.js. No build step, no npm, no frameworks — just open `index.html` and fly.

---

## 🎮 Screenshots

```
┌─────────────────────────────────────────┐
│  [Screenshot 1 — Start Screen]          │
│  Animated title, pulsing launch prompt  │
│  ASCII ship floating in starfield       │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  [Screenshot 2 — Gameplay]              │
│  Ship flying through warp tunnel        │
│  Asteroids, HUD overlay, engine trail   │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  [Screenshot 3 — Game Over]             │
│  Explosion particles, score breakdown   │
│  High score saved to localStorage       │
└─────────────────────────────────────────┘
```

---

## ✅ Features

- [x] 3D perspective flight through procedural space
- [x] Custom BufferGeometry spaceship with emissive engine glow
- [x] Cylindrical warp tunnel that pulses with speed
- [x] 3000-star parallax starfield
- [x] Rotating asteroids, debris fields, enemy drones
- [x] Object pooling — zero garbage collection spikes
- [x] Power-ups: shield bubble, speed boost, score ×2 multiplier
- [x] Engine particle trail with additive blending
- [x] Explosion burst + collectible sparkle particles
- [x] Screen shake on collision
- [x] Nebula planes (purple/teal semi-transparent)
- [x] Web Audio API — engine hum, SFX, procedural ambient music
- [x] Animated HUD: score roll, speed gauge, lives, multiplier badge
- [x] Start / Pause / Game Over screens
- [x] High score saved to localStorage
- [x] Slow-motion effect on death
- [x] Mobile touch controls (D-pad + swipe)
- [x] FPS counter (press F3)
- [x] Master mute toggle
- [x] Fully responsive canvas

---

## 🕹️ Controls

| Action       | Keyboard          | Mouse / Touch              |
|--------------|-------------------|----------------------------|
| Move ship    | Arrow keys / WASD | Swipe on screen / D-pad    |
| Launch       | Space             | Tap start screen           |
| Pause        | Space / Escape    | —                          |
| Resume       | Space / Escape    | Resume button              |
| Debug FPS    | F3                | —                          |
| Mute audio   | —                 | 🔊 button (top-right)      |

---

## 🚀 Installation

```bash
# No installation required — just open the file
open spaceship-runner/index.html
```

Or serve with any static file server:

```bash
npx serve spaceship-runner
# then visit http://localhost:3000
```

---

## 🛠️ Tech Stack

| Technology | Why |
|------------|-----|
| **Three.js r128** | Battle-tested 3D WebGL library, CDN-loaded, no build needed |
| **Vanilla JS ES6 modules** | Zero dependencies, native browser support, clean separation |
| **Web Audio API** | Procedural sound without any audio files — pure synthesis |
| **CSS custom properties** | Consistent neon theme, easy to tweak |
| **localStorage** | Persistent high score, no backend required |

---

## 🏗️ Architecture

```
index.html
  └── css/style.css          Dark space UI, HUD, screen overlays
  └── js/
       ├── main.js            Scene setup, game loop, state machine
       │     ├── world.js     Starfield, WarpTunnel, Nebula
       │     ├── spaceship.js Player mesh, input, tilt, shield
       │     ├── obstacles.js Object pool: asteroids/drones/powerups
       │     ├── particles.js EngineTrail, Explosion, Sparkle
       │     ├── audio.js     Web Audio engine hum + SFX + ambient
       │     └── ui.js        HUD elements, screen transitions
       └── Three.js (CDN)
```

**Game Loop (requestAnimationFrame):**
```
animate(now)
  ├── delta time clamped to 50ms
  ├── slow-motion multiplier (death effect)
  ├── updateGame(dt)
  │     ├── speed ramp (+0.05 every 10s)
  │     ├── score = distance × speed × multiplier
  │     ├── world.update() — stars, tunnel, nebula scroll
  │     ├── ship.update()  — physics, tilt, invincibility
  │     ├── trail.emit() + trail.update()
  │     ├── obstacles.update() → collision result
  │     └── audio.updateEngineSpeed()
  └── renderer.render(scene, camera)
```

---

## ⚡ Performance Notes

- Target: **60 FPS** on mid-range hardware
- **Object pooling**: asteroids/drones are recycled, never GC'd during play
- **Chunk recycling**: stars and nebula planes wrap around instead of respawning
- `depthWrite: false` + `AdditiveBlending` on all particle systems avoids overdraw sorting
- `devicePixelRatio` capped at 2× to prevent GPU overload on high-DPI screens
- Delta-time clamped to 50ms to prevent spiral-of-death on tab switch
- Fog (`FogExp2`) culls distant geometry cheaply

---

## 🤝 Contributing

1. Fork the repo
2. Make your changes in a feature branch
3. Open a pull request — no build step needed, just edit and test in browser

---

## 📄 License

MIT © 2024 — free to use, modify, and distribute.
