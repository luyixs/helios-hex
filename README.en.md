<div align="center">

<img src="./docs/assets/hero-banner.jpg" alt="HeliosHex Hero Banner" width="100%" />

<br />
<br />

<img src="./docs/assets/logo.svg" alt="HeliosHex Logo" width="84" height="84" />

# HeliosHex · 星环工业

**Minimalist Hex-Grid Dyson Sphere Factory & Spatial Topology Web Game**

*Easy to pick up in 60 seconds. Deeply rewarding to optimize.*

<p>
  <a href="./README.md">简体中文</a> &nbsp;|&nbsp; <strong>English</strong> &nbsp;|&nbsp; <a href="https://luyixs.github.io/helios-hex/"><strong>🚀 Play Live Demo</strong></a>
</p>

> **Note**: The in-game UI and animated demo captions are currently in **Simplified Chinese (简体中文)**, with i18n planned in a future update.

<p>
  <a href="https://luyixs.github.io/helios-hex/"><img src="https://img.shields.io/badge/Live_Demo-GitHub_Pages-F59E0B?style=flat-square&logo=githubpages&logoColor=white" alt="Live Demo" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-38BDF8?style=flat-square&logo=open-source-initiative&logoColor=080D16" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/React-19-38BDF8?style=flat-square&logo=react&logoColor=080D16" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Canvas_2D-60_FPS-2DD4BF?style=flat-square" alt="Canvas 2D 60FPS" />
  <img src="https://img.shields.io/badge/Tests-Vitest_Passing-34D399?style=flat-square&logo=vitest&logoColor=080D16" alt="Vitest" />
</p>

<img src="./docs/assets/cute-dyson-drone-zh.gif" alt="Hexy — Autonomous Dyson Drone" width="600" />

</div>

---

## ✨ What is HeliosHex?

Inspired by **Dyson Sphere Program**, **Mini Motorways**, **Civilization VI**, and **Slipways**, **HeliosHex** strips away tedious belt-weaving and inserter micromanagement—and redirects all the fun into **deliberate spatial placement on compact hexagonal planets**.

> Place a miner on an iron vein, snap a smelter right next to it, and items flow automatically.
> Expand across canyon rifts with non-crossing Mag-Rails, balance resonance heat against cryo cooling, colonize specialized planets, and wrap your central star in a live 3D Dyson Sphere.

<div align="center">
  <img src="./docs/assets/gameplay-preview-v2.png" alt="HeliosHex Live Gameplay" width="92%" />
  <br />
  <sub>Real-time Canvas 2D gameplay — Terra starter factory running at 60 FPS with ore/recipe micro-labels, adjacency couplers & live telemetry.</sub>
</div>

---

## 🧩 Core Mechanics at a Glance

<div align="center">
  <img src="./docs/assets/demo-hex-flow-zh.gif" alt="Zero-Belt Adjacency & Mag-Rail Demo" width="720" />
</div>

<br />

<table>
  <tr>
    <td width="64" align="center"><img src="./docs/assets/icons/hex-grid.svg" width="44" alt="Hex Grid" /></td>
    <td>
      <strong>Zero-Belt Adjacency &amp; Smart Defaults</strong><br />
      Adjacent buildings transfer matching items automatically—zero conveyors or sorters to micromanage. Production buildings infer sensible default recipes from neighboring ores &amp; outputs on placement.
    </td>
  </tr>
  <tr>
    <td width="64" align="center"><img src="./docs/assets/icons/mag-rail.svg" width="44" alt="Mag-Rail" /></td>
    <td>
      <strong>Non-Crossing Mag-Rails &amp; Interchanges</strong><br />
      Long-distance logistics auto-route via BFS shortest paths around rifts and lakes. Rails <em>cannot cross</em> unless routed through a <strong>Mag-Rail Junction</strong> (supporting up to 3 independent crossing streams).
    </td>
  </tr>
  <tr>
    <td width="64" align="center"><img src="./docs/assets/icons/thermal-beacon.svg" width="44" alt="Thermal & Resonance" /></td>
    <td>
      <strong>Competing Spatial Synergies</strong><br />
      Every hex choice creates real trade-offs: Wind Turbines suffer <code>-25%</code> wake turbulence when stacked; Resonance Beacons grant <code>+50%</code> speed but emit <code>+1</code> heat; buildings overheat (<code>-30%</code>) at heat ≥ 3 unless cooled by Water (<code>-2</code>) or Cryo Radiators (<code>-2</code>, or <code>-3</code> beside water).
    </td>
  </tr>
  <tr>
    <td width="64" align="center"><img src="./docs/assets/icons/dyson-sphere.svg" width="44" alt="Dyson Sphere" /></td>
    <td>
      <strong>3 Specialized Planets &amp; Live 3D Dyson Sphere</strong><br />
      Progress across <strong>Terra</strong> (balanced homeworld), <strong>Ignis Forge</strong> (titanium/silicon powerhouse with zero water), and <strong>Helios Lock</strong> (tidally locked 2.0× solar launchpad). Launch Solar Sails and Carrier Rockets to watch your rotating 3D Dyson Shell enclose the star.
    </td>
  </tr>
  <tr>
    <td width="64" align="center"><img src="./docs/assets/icons/blueprint-puzzle.svg" width="44" alt="Blueprint Challenges" /></td>
    <td>
      <strong>4 Compact Blueprint Challenges</strong><br />
      Test your spatial mastery on isolated 19-hex and 37-hex puzzle worlds (<em>Compact Blue Lab</em>, <em>Thermal Maze</em>, <em>Rail Weave</em>, <em>Mini Dyson Array</em>) with S / A / B efficiency rankings—without touching your Campaign save.
    </td>
  </tr>
</table>

<div align="center">
  <img src="./docs/assets/synergy-mechanics-zh.gif" alt="Competing Spatial Synergy Rules" width="760" />
</div>

---

## 📦 Content Scale & Features

| Domain | Included in v1.0 |
| :--- | :--- |
| **Industrial Chain** | **28 Items**, **21 Clean-Ratio Recipes**, **5 Color Science Matrices** (Blue / Red / Yellow / Green / White) + Solar Sails & Carrier Rockets |
| **Structures & Tools** | **18 Unique Buildings** + Mag-Rail Routing Tool + Rift Terraforming + 100% Free Demolish Refund |
| **Tech Progression** | **8 Core Technologies** (unlocking planets, logistics towers, Dyson Swarm/Shell & Singularity Victory) + **3 Infinite Repeatable Upgrades** |
| **Telemetry Overlays** | **4 Map Overlays**: Standard, Power Grid Coverage, Thermal Heat Map, and Bottleneck Highlighter |
| **Quality of Life** | Live hover-ghost synergy previews (`+50%`, `-25%`, `Overheat`), 1-click Starter Demo Layout, 60s Production/Consumption Rate Table, Local Autosave + JSON Backup, and up to **4-Hour Offline Simulation** |
| **Audio & Feel** | Procedural **WebAudio Pentatonic Synth** (building chimes, launches, tech chords) with instant mute toggle |

---

## 🎮 Controls & Shortcuts

| Input | Action |
| :--- | :--- |
| **Left Click** | Place selected building / Select existing building to inspect |
| **Right Click** | Cancel active tool, or **demolish** (100% resource refund) |
| **Drag / `WASD` / Arrows** | Pan planetary camera |
| **Mouse Wheel** | Zoom in / out |
| **`Alt` + Left Click** | Eyedropper (pick building type under cursor) |
| **`1` – `5`** | Switch Build Dock category (Extract / Power / Production / Logistics / Dyson) |
| **`L`** | Mag-Rail routing tool |
| **`X`** | Demolish mode |
| **`T`** | Open / close Tech Tree |
| **`Space`** | Pause / Resume simulation |
| **`Esc`** | Cancel tool / Close modal / Deselect |

---

## 🚀 Quick Start

Requires **Node.js 20+**.

```bash
# 1. Clone the repository
git clone https://github.com/luyixs/helios-hex.git
cd helios-hex

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`) in your browser.

### Scripts

```bash
npm run dev        # Start Vite dev server
npm run typecheck  # Strict TypeScript check (tsc --noEmit)
npm test           # Run Vitest simulation test suite
npm run build      # Typecheck + production bundle build
```

---

## 🏗️ Architecture

```text
helios-hex/
├── docs/assets/          # Hero artwork, SVG logo & icon pack, live screenshots & GIFs
├── public/               # Static favicon
└── src/
    ├── sim/              # Pure decoupled TypeScript simulation kernel (zero React/DOM deps)
    │   ├── types.ts      # Strict domain types
    │   ├── hex.ts        # Pointy-top axial geometry & non-crossing BFS rail pathfinder
    │   ├── catalog.ts    # 28 items, 21 recipes, 18 buildings, techs & smart recipe inference
    │   ├── fields.ts     # Power BFS coverage, heat map, synergies & hover ghost preview
    │   ├── planets.ts    # Terra / Ignis / Helios worlds + 4 compact Challenge maps
    │   ├── engine.ts     # 10 Hz fixed-step simulation & bounded offline fast-forward
    │   ├── actions.ts    # Pure state mutators with 100% demolish refund invariant
    │   ├── storage.ts    # localStorage persistence & JSON import/export
    │   └── __tests__/    # Vitest unit & end-to-end production loop tests
    ├── canvas/           # 60 FPS High-DPI HTML5 Canvas renderers
    │   ├── HexCanvas.tsx         # Interactive hex board, overlays, flow particles & launch arcs
    │   ├── drawBuilding.ts       # Procedural vector art for all 18 structures
    │   └── DysonOrbitalCanvas.tsx# 3D-projected star, solar sail swarm & geodesic Dyson shell
    ├── audio/synth.ts    # Procedural pentatonic WebAudio synthesizer
    ├── store/            # Zustand bridge & zero-overhead visual event bus
    ├── components/       # Aerospace telemetry HUD & modals
    └── styles/theme.css  # Matte Obsidian & Solar Gold Vanilla CSS design system
```

---

## 🗺️ Roadmap & Ideas

- [ ] Area blueprint copy / paste & shareable blueprint codes
- [ ] Additional exotic star systems (Ice Giant / Neutron Star)
- [ ] Touch-first pinch-zoom & mobile compact controls
- [ ] Custom challenge map editor

Contributions, issues, and feature ideas are warmly welcome! Feel free to open an issue or submit a pull request.

---

## 📄 License

Released under the [MIT License](./LICENSE). Copyright © 2026 [luyixs](https://github.com/luyixs).
