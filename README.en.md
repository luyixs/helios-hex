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

## ✨ What is HeliosHex v2.0?

**HeliosHex v2.0** combines the Dyson Sphere industrial loop with a clean **Light-Mode Modern ERP / MES Workbench** (with optional Dark Mode), smooth **2D ↔ 2.5D isometric view switching**, and **multi-layer L0/L1 logistics**:

> Snap adjacent machines for zero-belt auto-transfer, or drag-paint hex conveyors and elevate them via **Vertical Lifts** onto **L1 Sky-Belts** that glide directly over lakes and factories.
> Fulfill **ERP Customer Orders** to earn Credits (`CR`) and unlock 6 specialized outer industrial sectors across a **331-hex Terra**, plan ratios with the built-in **Multi-Level BOM Calculator**, and enclose your star in a live 3D Dyson Sphere.

<div align="center">
  <img src="./docs/assets/gameplay-preview-v3.png" alt="HeliosHex v2.0 Light-Mode 2.5D ERP Gameplay" width="94%" />
  <br />
  <sub>HeliosHex v2.0 — Light-Mode ERP Workbench, 2.5D hex Terra, elevated L1 sky-belt overpass over water, expandable sector badges, and collapsible sidebars.</sub>
</div>

---

## 🧩 v2.0 Core Highlights

| Domain | Included in v2.0 |
| :--- | :--- |
| **2D ↔ 2.5D & Multi-Layer Belts** | Smooth animated **2D top-down ↔ 2.5D isometric** toggle (`V`), drag-to-paint **L0 Ground** & **L1 Sky-Belts** (`B`, `Q/E`), **Vertical Lifts**, **Splitters/Mergers**, and **in-place Mk.I → Mk.III upgrades (`U`)** |
| **Light-Mode ERP / MES UI** | Clean porcelain Light Mode (with Dark toggle), **100% collapsible drawers & build dock (`Tab`)**, **ERP Customer Orders** (business-strategy pace + emergency airlift), **WMS Safety Stock**, and **Recursive BOM Recipe Tree** |
| **Expanded 331-Hex Terra & 27 Buildings** | Radius-10 Terra (61-hex starter core + **6 purchasable specialized outer sectors**) and **27 buildings** (Flex Cell, QC Station, Maint Bay, Geothermal, Battery Bank, Substation, Dispatch Dock, and more) |
| **Seamless Storage (Plan A + B + C/D)** | **Plan A**: silent debounced **IndexedDB** + 3 manual slots + pre-import rollback snapshots + multi-tab write-lease guard + Gzip Save Codes; **Plan B**: optional **GitHub Gist private cloud sync**; **Plans C/D**: reserved `StorageProvider` adapters |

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
