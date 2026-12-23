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
    <img alt="MCP Ready" src="https://img.shields.io/badge/MCP-11_live_tools-facc15?style=flat-square" />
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

- **100% Original HiDPI Chalk Engine** — zero third-party whiteboard dependencies. Renders at full Retina / 4K `devicePixelRatio` with procedural slate tooth grain, organic double-pass chalk outlines, diagonal `hachure` fills, curved spline arrows, glowing signal pulses, and 20 built-in vector chalk icons.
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
- `videos/agent-swarm-architecture/` — 6-scene complex swarm diagram, curved feedback loops, area graph & bar chart
- `videos/sample-llm-inference/` — 5-scene explainer covering Prefill vs Decode, memory wall, KV cache & 3 optimization levers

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

Open **`http://127.0.0.1:3777`**. Both showcase boards are ready immediately.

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

### MCP Tools (11)

| Tool | Purpose |
| --- | --- |
| `list_boards` | List all boards in `videos/` with scene/element counts and URLs |
| `create_board` | Create a new board folder (`scenes.json` + `board.drawlel.json`) |
| `get_board` | Read a board's full manifest and elements |
| `add_scene` | Append a vertically stacked `1920×1080` scene (`680px` gap) with Presenter Notes |
| `draw_elements` | Draw chalk primitives (`rect`, `ellipse`, `diamond`, `text`, `arrow`, `line`, `badge`, `bar`, `graph`, `stroke`) in frame-local coords |
| `draw_diagram` | Auto-layout a polished left-to-right animated flow diagram with takeaway strip |
| `update_scene_notes` | Update `hookLine`, `talkingPoints`, `mustHitNumbers`, and `visualCue` |
| `clear_scene` | Clear drawn items inside a scene frame (keeping the frame intact) |
| `delete_element` | Remove a single element by ID |
| `set_active_scene` | Glide the open browser Stage camera and Notes window to a scene live |
| `replay_animation` | Trigger the progressive chalk draw-on reveal live in the browser |

When your browser is open on `/present/<slug>`, every MCP write notifies `/api/events` and animates onto the canvas live.

---

## Agent Skills

Drawlel ships two reusable skills inside `.agents/skills/`:

- **[`.agents/skills/build-video-board/SKILL.md`](.agents/skills/build-video-board/SKILL.md)** — turns any script, outline, or Director Sheet into a validated multi-scene vertical chalkboard presentation with hachure cards, icons, curved arrows, graphs, and synced Presenter Notes.
  - Reference recipes & schemas: [`.agents/skills/build-video-board/references/schema-and-examples.md`](.agents/skills/build-video-board/references/schema-and-examples.md)
- **[`.agents/skills/drawlel-mcp/SKILL.md`](.agents/skills/drawlel-mcp/SKILL.md)** — concise operational guide for controlling an already-open Drawlel session live during planning, rehearsal, or recording.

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
│   ├── build-video-board/       # Board authoring skill + schema/archetype reference
│   └── drawlel-mcp/             # Live MCP session control skill
├── .github/
│   ├── ISSUE_TEMPLATE/          # Bug & feature templates
│   └── workflows/ci.yml         # Typecheck, tests, board validator & Next.js build
├── docs/
│   ├── assets/                  # Real 1080p showcase renders & social preview
│   ├── plans/                   # Implementation notes
│   └── specs/                   # Design specification
├── mcp/server.mjs               # Stdio MCP server (11 tools)
├── public/                      # Logo mark, dark/light wordmarks & launcher icon
├── scripts/
│   ├── export-showcase.mjs      # Headless Chromium real-engine PNG exporter
│   ├── install-launcher.sh      # Linux desktop entry installer
│   ├── launch-drawlel.sh        # One-click local launcher
│   └── validate-video.mjs       # CLI validator for videos/
├── src/
│   ├── app/                     # Next.js App Router pages & local API routes
│   ├── components/              # HomeClient, StageClient, PresenterNotesClient
│   ├── engine/                  # Original HiDPI Canvas2D chalk renderer & 20 icons
│   └── lib/                     # Types, 5 studio themes, camera math, sync, SSE, fs
├── tests/                       # Node native unit tests
└── videos/                      # Git-friendly local boards (2 showcase boards included)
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
npm run validate-video           # Validate all boards in videos/ (add -- --minimal for strict low-text check)
npm run export-showcase  # Regenerate docs/assets/*.png via headless Chromium
npm run install-launcher # Install local Linux app launcher
```

---

## Contributing & Security

- Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
- For security reports, please review [SECURITY.md](SECURITY.md) and use GitHub Security Advisories.

## License

Released under the [MIT License](LICENSE) © 2026 **Vassity**.
