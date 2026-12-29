<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/logo-wordmark-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="public/logo-wordmark-light.svg" />
    <img alt="Drawlel — Chalk Whiteboard Studio" src="public/logo-wordmark-dark.svg" width="520" />
  </picture>

  <p><strong>An original, local-first chalk whiteboard studio for YouTube creators, engineers &amp; AI agents.</strong></p>

  <p>
    <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-4ade80?style=flat-square" /></a>
    <a href="https://github.com/Vassity/Drawlel/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/Vassity/Drawlel/ci.yml?branch=main&style=flat-square&label=CI" /></a>
    <img alt="Zero External Canvas Deps" src="https://img.shields.io/badge/canvas_engine-100%25_original-5b8cff?style=flat-square" />
    <img alt="MCP Ready" src="https://img.shields.io/badge/MCP-16_live_tools-facc15?style=flat-square" />
    <img alt="Icons" src="https://img.shields.io/badge/vectors-44_icons_%2B_18_schematics-4ade80?style=flat-square" />
    <img alt="Themes" src="https://img.shields.io/badge/themes-5_studio_palettes-c084fc?style=flat-square" />
  </p>

  <p>
    <a href="#showcase">Showcase</a> ·
    <a href="#quick-start">Quick Start</a> ·
    <a href="#live-mcp-agent-drawing">MCP Server</a> ·
    <a href="#agent-skills">Agent Skills</a> ·
    <a href="#hotkeys">Hotkeys</a> ·
    <a href="#obs-recording-setup">OBS Setup</a>
  </p>
</div>

<p align="center">
  <img src="docs/assets/showcase-swarm-obsidian.png" alt="Drawlel Multi-Agent Swarm Architecture rendered in Obsidian theme" width="100%" />
</p>

---

## Why Drawlel?

- **100% Original HiDPI Chalk & Futuristic Engine** — zero third-party whiteboard dependencies. Renders at full Retina / 4K `devicePixelRatio` with procedural slate grain, 4 `visualStyle` presets (`chalk`, `cyber-chalk`, `blueprint`, `neon-hud`), 13 element types (including multi-layer SVG `path` art & 10 animated `backdrop` layers), universal neon glow, 3D extruded depth slabs, chamfer/bracket/blueprint HUD corners, gradient & glass fills, multi-packet beam pulses, and **44 built-in vector icons**.
- **Built for Video & Live Improv** — vertical `1920×1080` scene stack (`680px` breathing room between frames for mouse edits), smooth arrow-key camera lock & zoom, zero-chrome OBS Clean Mode (**`P`**), customizable **Cursor Trail Studio**, per-element **Play / Loop** animations, and one-click **1080p PNG export**.
- **Hidden Presenter Notes Window** — separate `/presenter/<slug>` popup synced via `BroadcastChannel` + `localStorage` showing only your active scene's opening hook, concise bullet cues, must-hit numbers, timer, and next-scene teaser.
- **Live MCP Agent Drawing** — connect any Model Context Protocol agent to `drawlel-mcp` and watch chalk diagrams, graphs, and notes draw themselves live into your open browser over Server-Sent Events (`/api/events`).
- **Local-First & Private** — binds strictly to `127.0.0.1`. No accounts, no cloud database, no telemetry. Every board lives as plain git-friendly JSON under `videos/<slug>/` (or an external directory via `DRAWLEL_VIDEOS_DIR`).

---

## Showcase

Every image below was rendered directly by Drawlel's live Canvas2D engine (`npm run export-showcase`).

### 5 Studio Themes (Obsidian · Deep Slate · Classic Chalk · Warm Paper)

<p align="center">
  <img src="docs/assets/showcase-themes-grid.png" alt="Drawlel 2x2 theme comparison across Obsidian, Deep Slate, Classic Chalk, and Warm Paper" width="100%" />
</p>

### Complex Diagrams, Chalk Graphs & Visual Metaphors

<table>
  <tr>
    <td width="50%">
      <img src="docs/assets/showcase-swarm-graph-slate.png" alt="Cumulative task duration area graph in Deep Slate theme" />
      <p align="center"><sub><strong>Area Graph</strong> — Parallel Swarm vs Serial Agent (Deep Slate)</sub></p>
    </td>
    <td width="50%">
      <img src="docs/assets/showcase-swarm-bars-graphite.png" alt="First-pass merge quality bar chart in Warm Graphite theme" />
      <p align="center"><sub><strong>Bar Chart</strong> — First-Pass Merge Rate (Warm Graphite)</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/assets/showcase-llm-phases-obsidian.png" alt="LLM inference two-phase split diagram in Obsidian theme" />
      <p align="center"><sub><strong>Flow &amp; Feedback Loop</strong> — Prefill vs Decode (Obsidian)</sub></p>
    </td>
    <td width="50%">
      <img src="docs/assets/showcase-llm-kv-forest.png" alt="KV Cache quadratic vs linear area graph in Classic Chalk theme" />
      <p align="center"><sub><strong>Comparison Curve</strong> — KV Cache Trade-off (Classic Chalk)</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/assets/showcase-llm-levers-paper.png" alt="Three speed levers in Warm Paper light theme" />
      <p align="center"><sub><strong>Light Mode Sketchpad</strong> — Warm Paper Auto-Ink Theme</sub></p>
    </td>
    <td width="50%">
      <img src="docs/assets/showcase-swarm-donut-obsidian.png" alt="Swarm time breakdown radial donut chart in Obsidian theme" />
      <p align="center"><sub><strong>Radial Donut Chart</strong> — Time Allocation &amp; Legend Pills (Obsidian)</sub></p>
    </td>
  </tr>
</table>

Included sample boards:
- `videos/futuristic-visual-showcase/` — 8-scene `cyber-chalk` showcase demonstrating orbital hubs, 3D isometric stacks, SVG silicon die + HBM pipes, neural synapse lattices, rotating diagnostic radar, terminal mockup, launch rocket horizon, and local vault shield (passes `--minimal --rich`!)
- `videos/agent-swarm-architecture/` — 7-scene complex swarm diagram, curved feedback loops, area graph, bar chart & donut chart
- `videos/sample-llm-inference/` — 5-scene explainer covering Prefill vs Decode, memory wall, KV cache & 3 optimization levers

### Futuristic Visuals & Effects (`cyber-chalk` / `neon-hud` / `blueprint`)

<table>
  <tr>
    <td width="50%">
      <img src="docs/assets/showcase-future-orbit-obsidian.png" alt="Orbital AI Command Hub with rotating rings and glowing beams" />
      <p align="center"><sub><strong>Hub &amp; Orbit</strong> — Animated Rings &amp; Curved Beams (Obsidian)</sub></p>
    </td>
    <td width="50%">
      <img src="docs/assets/showcase-future-iso-slate.png" alt="3D Isometric Stack over iso-grid" />
      <p align="center"><sub><strong>Isometric Stack</strong> — 3D SVG Slabs &amp; Energy Bus (Deep Slate)</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/assets/showcase-future-gpu-graphite.png" alt="Custom SVG Silicon Die with 3D HBM memory stacks" />
      <p align="center"><sub><strong>Silicon Die</strong> — Custom SVG Chip &amp; Bandwidth Pipes (Warm Graphite)</sub></p>
    </td>
    <td width="50%">
      <img src="docs/assets/showcase-future-radar-obsidian.png" alt="Diagnostic radar sweep with pulsing target blips" />
      <p align="center"><sub><strong>Radar Scan</strong> — Live Rotating Sweep &amp; Bracket Callouts (Obsidian)</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/assets/showcase-future-rocket-slate.png" alt="Launch trajectory over perspective horizon grid" />
      <p align="center"><sub><strong>Rocket Horizon</strong> — Perspective Grid &amp; SVG Plume Arc (Deep Slate)</sub></p>
    </td>
    <td width="50%">
      <img src="docs/assets/showcase-future-vault-paper.png" alt="Zero-cloud local vault shield in Warm Paper theme" />
      <p align="center"><sub><strong>Vault Shield</strong> — Warm Paper Auto-Ink Light Mode</sub></p>
    </td>
  </tr>
</table>

---

## Architecture

```mermaid
flowchart LR
  Agent["AI Agent<br/>(Claude / Cursor / Codex / etc.)"] -- "stdio MCP" --> MCP["drawlel-mcp<br/>(mcp/server.mjs)"]
  MCP -- "atomic JSON write" --> Disk["videos/&lt;slug&gt;/<br/>scenes.json + board.drawlel.json"]
  MCP -- "POST /api/videos/:slug/command" --> Server["Local Next.js Server<br/>(127.0.0.1:3777)"]
  Disk <--> Server
  Server -- "SSE /api/events" --> Stage["Stage Window<br/>(/present/:slug)<br/>HiDPI Chalk Canvas2D"]
  Server -- "SSE /api/events" --> Notes["Hidden Notes Window<br/>(/presenter/:slug)"]
  Stage <-- "BroadcastChannel + localStorage" --> Notes
```

---

## Quick Start

Requires **Node.js 20+**.

```bash
git clone https://github.com/Vassity/Drawlel.git
cd Drawlel
npm install
npm run build
npm run start
```

Open **`http://127.0.0.1:3777`**. All 3 sample boards are ready immediately.

To store private boards outside this git checkout, set `DRAWLEL_VIDEOS_DIR` (honored by the web server, `mcp/server.mjs`, and `npm run validate-video`):

```bash
DRAWLEL_VIDEOS_DIR=/path/to/private-boards npm run start
```

### One-Click Desktop Launcher (Windows, macOS & Linux)

Install the `drawlel` launcher command and desktop/app-menu entry on any OS:

```bash
npm run install-launcher
```

- **Linux**: installs `~/.local/bin/drawlel` + desktop app entry + icon
- **macOS**: installs `~/.local/bin/drawlel` + `~/Applications/Drawlel.app`
- **Windows**: installs `%LOCALAPPDATA%\Drawlel\drawlel.cmd` + Start Menu shortcut

Or run directly anywhere with `npm run launch` (supports `--status`, `--stop`, `--restart`, `--mcp`):

| Command | Action |
| --- | --- |
| `drawlel` / `npm run launch` | Build (if stale), start server in background, and open browser |
| `drawlel --status` | Check if Drawlel is running |
| `drawlel --stop` | Stop the background server |
| `drawlel --mcp` | Launch the MCP stdio server |

---

## Live MCP Agent Drawing

Connect any MCP-compatible client to `mcp/server.mjs`:

```json
{
  "mcpServers": {
    "drawlel": {
      "command": "node",
      "args": ["/path/to/Drawlel/mcp/server.mjs"],
      "env": {
        "DRAWLEL_URL": "http://127.0.0.1:3777"
      }
    }
  }
}
```

### MCP Tools (16)

| Tool | Purpose |
| --- | --- |
| `list_boards` | List all boards in `videos/` with scene/element counts and URLs |
| `create_board` | Create a new board folder (`scenes.json` + `board.drawlel.json`, defaults to `cyber-chalk`) |
| `get_board` | Read a board's full manifest and elements |
| `set_board_style` | Switch `visualStyle` (`chalk`, `cyber-chalk`, `blueprint`, `neon-hud`), background, grain, or dust motes live |
| `add_scene` | Append a vertically stacked `1920×1080` scene (`680px` gap) with optional `backdrop` and Presenter Notes |
| `draw_backdrop` | Place one of 10 atmospheric/HUD backdrop layers behind a scene (`radial-glow`, `dot-grid`, `blueprint-grid`, `iso-grid`, `orbit-rings`, `radar`, `horizon`, `vignette`, `waveform`, `circuit-mesh`) |
| `draw_path_art` | Draw custom single/multi-layer SVG `path` vector illustrations with `viewBox` auto-scaling, fills, glow, and pulses |
| `list_schematics` | List all **18 built-in futuristic procedural schematics** with recommended use cases |
| `draw_schematic` | Instantiate any of the 18 multi-layer schematics as editable Drawlel elements live |
| `draw_elements` | Draw chalk/HUD primitives (`rect`, `ellipse`, `diamond`, `text`, `arrow`, `line`, `badge`, `bar`, `graph`, `path`, `backdrop`, `stroke`) in frame-local coords |
| `draw_diagram` | Auto-layout a polished left-to-right animated flow diagram (chamfered/glass + beam pulses in modern styles) |
| `update_scene_notes` | Update `hookLine`, `talkingPoints`, `mustHitNumbers`, and `visualCue` |
| `clear_scene` | Clear drawn items inside a scene frame (keeping the frame intact) |
| `delete_element` | Remove a single element by ID |
| `set_active_scene` | Glide the open browser Stage camera and Notes window to a scene live |
| `replay_animation` | Trigger the progressive chalk draw-on reveal live in the browser |

When your browser is open on `/present/<slug>`, every MCP write notifies `/api/events` and animates onto the canvas live.

---

## Agent Skills

Drawlel ships **three** reusable skills inside `.agents/skills/`:

- **[`.agents/skills/visual-director/SKILL.md`](.agents/skills/visual-director/SKILL.md)** — creative visual direction from raw video context, ideas, outlines, or scripts. Invents non-box visual metaphors, plans 3-layer scenes (atmosphere + silhouette + focal effects), chooses matching schematics and custom SVG `path` art, and verifies richness.
  - Metaphor playbook & normalized SVG recipes: [`.agents/skills/visual-director/references/visual-metaphors.md`](.agents/skills/visual-director/references/visual-metaphors.md)
- **[`.agents/skills/build-video-board/SKILL.md`](.agents/skills/build-video-board/SKILL.md)** — turns any script, outline, or Director Sheet into a validated multi-scene vertical presentation with strict Script Fidelity, minimal text budget, and futuristic styling.
  - Full 13-element schema, 44 icons, 10 backdrops, 18 schematics & recipes: [`.agents/skills/build-video-board/references/schema-and-examples.md`](.agents/skills/build-video-board/references/schema-and-examples.md)
- **[`.agents/skills/drawlel-mcp/SKILL.md`](.agents/skills/drawlel-mcp/SKILL.md)** — operational guide for controlling an already-open Drawlel session live using all **16 MCP tools**.

---

## Hotkeys

### Navigation & View
| Key | Action |
| --- | --- |
| `→` / `↓` / `PageDown` | Smoothly glide & zoom-lock into next scene |
| `←` / `↑` / `PageUp` | Smoothly glide & zoom-lock into previous scene |
| `1`–`9` / `Home` / `End` | Jump directly to a scene |
| `0` / `O` | Toggle **whole board** overview (click any frame to enter) |
| `Ctrl/Cmd + Scroll` | Smooth zoom toward cursor (browser zoom blocked) |
| `Ctrl/Cmd + +` / `-` / `0` | Zoom in / out / fit active scene |
| `Space + Drag` / Middle / Right Drag | Pan infinitely across the board |
| `S` | Toggle collapsible **Steps** drawer (themes + 1080p PNG export) |
| `P` | Toggle **OBS Clean Mode** (hides 100% of chrome) |
| `N` | Open hidden synced **Presenter Notes** popup |
| `F` | Toggle browser fullscreen |
| `R` | Re-fit camera to active frame |

### Drawing, Editing & Animation
| Key | Action |
| --- | --- |
| `V` | Select / Shift+Click / marquee multi-select / drag group / resize |
| `H` | Hand pan tool |
| `D` | Live chalk pen (ephemeral until saved) |
| `B` / `C` / `W` / `T` | Hatched card / Circle / Curved arrow / Chalk text |
| `L` | Glowing laser pointer mode |
| `E` | Eraser |
| `Double-click` | Edit text or card **title + subtitle** inline |
| `Enter` (selected) | **Play** selected element animation once |
| `Shift + L` (selected) | Toggle **Loop** animation on selected element(s) |
| `K` | Toggle continuous **chart/element loops** independently of arrows |
| `J` | Toggle glowing **arrow flow pulses** independently of chart loops (ON by default) |
| `I` | Toggle auto-fade disappearing ink |
| `A` / `M` / `G` | Replay scene draw-on / Toggle auto draw-on / Toggle chalk dust |
| `Ctrl/Cmd + D` | Duplicate selected elements |
| `Ctrl/Cmd + A` | Select all items in active scene |
| `Delete` / `Backspace` | Delete selected elements |
| `Ctrl/Cmd + Z` / `Shift + Z` | Undo / Redo |
| `Ctrl/Cmd + S` | Save edits to `board.drawlel.json` |
| `Ctrl/Cmd + Shift + E` | Export active scene as spotless **`1920×1080` PNG** |

---

## OBS Recording Setup

1. Open a board with **`+ Notes`** on the homepage (opens the canvas plus the private Presenter Notes popup).
2. In OBS Studio, add a **Window Capture** source targeting **only** the main Drawlel board window.
3. Keep the Presenter Notes popup on a second monitor (or simply outside the captured window) — it stays completely invisible to OBS while syncing automatically.
4. Press **`P`** on the board window for zero UI chrome. Your **Cursor Trail Studio** effect and looping chart animations continue running cleanly on camera.

---

## Project Structure

```text
Drawlel/
├── .agents/skills/
│   ├── visual-director/         # Creative direction skill + metaphor playbook
│   ├── build-video-board/       # Board authoring skill + 13-element schema/recipes
│   └── drawlel-mcp/             # Live 16-tool MCP session control skill
├── .github/
│   ├── ISSUE_TEMPLATE/          # Bug & feature templates
│   └── workflows/ci.yml         # Typecheck, tests, board validator & Next.js build
├── docs/
│   ├── assets/                  # Real 1080p showcase renders & social preview
│   ├── plans/                   # Implementation notes
│   └── specs/                   # Design specification
├── mcp/
│   ├── schematics.d.ts          # Type definitions for procedural schematics
│   ├── schematics.mjs           # 18 procedural multi-layer futuristic schematics
│   └── server.mjs               # Stdio MCP server (16 live tools)
├── public/                      # Logo mark, dark/light wordmarks & launcher icon
├── scripts/
│   ├── export-showcase.mjs      # Headless Chromium real-engine PNG exporter
│   ├── install-launcher.mjs     # Cross-platform launcher installer (Win/macOS/Linux)
│   ├── install-launcher.sh      # POSIX shim to install-launcher.mjs
│   ├── launch-drawlel.mjs       # Cross-platform local server & browser launcher
│   ├── launch-drawlel.sh        # POSIX shim to launch-drawlel.mjs
│   └── validate-video.mjs       # CLI validator for videos/
├── src/
│   ├── app/                     # Next.js App Router pages & local API routes
│   ├── components/              # HomeClient, StageClient, PresenterNotesClient
│   ├── engine/                  # Original HiDPI Canvas2D chalk renderer & 44 icons
│   └── lib/                     # Types, 5 themes, camera, guards, shared validator, fs
├── tests/                       # Node native unit tests
└── videos/                      # Git-friendly local boards (3 sample boards included)
```

---

## Scripts

```bash
npm run dev              # Start local dev server (127.0.0.1:3777)
npm run build            # Production build
npm run start            # Serve production build
npm run mcp              # Run Drawlel MCP stdio server
npm run typecheck        # TypeScript check (tsc --noEmit)
npm test                 # Run unit tests (node --test)
npm run validate-video           # Validate all boards in videos/ (add -- --minimal --rich for strict visual-first + anti-box gates)
npm run launch           # Build if stale, start server in background & open browser
npm run export-showcase  # Regenerate docs/assets/*.png via headless Chromium
npm run install-launcher # Install cross-platform desktop/CLI launcher (Win/macOS/Linux)
```

---

## Contributing & Security

- Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
- For security reports, please review [SECURITY.md](SECURITY.md) and use GitHub Security Advisories.

## License

Released under the [MIT License](LICENSE) © 2026 **Vassity**.
