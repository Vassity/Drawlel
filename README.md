# Drawlel

**Drawlel** is an original, local-first YouTube chalk whiteboard studio built with **Next.js**, a custom **HiDPI Canvas2D chalk engine**, a **Model Context Protocol (MCP)** server for live AI agent drawing, and a one-click desktop app launcher.

Every scene sits inside a **16:9 frame** on a matte obsidian slate chalkboard (`#0c1118`) with organic multi-pass chalk strokes, progressive draw-on animations, flowing glowing arrow pulses, subtle floating chalk dust motes, smooth arrow-key camera motion, and a separate synced **Presenter Notes** window invisible to OBS Window Capture.

## Features

- **100% Original Chalk Engine** — zero third-party whiteboard dependencies. Renders at full Retina / 4K `devicePixelRatio` with procedural slate grain, multi-pass chalk fibers, animated flow arrows, sweeping metric bars, and progressive draw-on replay (`A`).
- **Live MCP Agent Drawing** — connect any MCP-compatible AI agent to `drawlel-mcp` (`node mcp/server.mjs`) and watch chalk diagrams draw themselves live in your open browser via Server-Sent Events (`/api/events`).
- **Scene-by-Scene Camera & OBS Clean Mode** — glide smoothly across 16:9 scenes with `←`/`→`, press `P` to hide 100% of chrome for OBS Window Capture, and use the glowing laser comet (`L`), chalk pen (`D`), and highlighter (`H`).
- **Hidden Presenter Notes Window** — separate `/presenter/<slug>` popup synced via `BroadcastChannel` + `localStorage` showing only the active scene's opening hook, short bullet cues, must-hit numbers, timer, and next-scene teaser.
- **One-Click Local Desktop Launcher** — type **Drawlel** in your app launcher to automatically start the local server (`http://127.0.0.1:3777`) and open your browser.
- **5 Curated Studio Themes** — switch live between **Obsidian**, **Deep Slate**, **Warm Graphite**, **Classic Chalk**, and **Warm Paper** (saved locally across Home and Stage).
- **1080p Scene PNG Export** — grab a spotless chrome-free `1920×1080` PNG still of any frame (`Ctrl/Cmd + Shift + E` or inside the **Steps** drawer) for thumbnails or B-roll.
- **Customizable Cursor Trail Studio** — pick between **Shooting Star**, **Chalk Dust**, **Neon Ribbon**, and **Sonar Pulse** with live color, thickness, glow, and fade sliders.
- **Per-Element Play & Looping Animations** — click any chart, bar graph, card, or arrow to **Play** once (`Enter`) or **Loop** continuously (`Shift+L`) even while recording cleanly (`P`).

## Quick Start

```bash
npm install
npm run build
npm run start
```

Open `http://127.0.0.1:3777` — a 5-scene animated sample board (`sample-llm-inference`) is included out of the box.

## Install the Local Desktop Launcher (Linux)

```bash
npm run install-launcher
```

This installs the `drawlel` command (`~/.local/bin/drawlel`), icon, and `.desktop` entry (`~/.local/share/applications/drawlel.desktop`) so typing **Drawlel** in your launcher starts the server in the background and opens your browser automatically.

- `drawlel` — start server (if needed) and open browser
- `drawlel --status` — check if Drawlel is running
- `drawlel --stop` — stop the background server
- `drawlel --mcp` — run the Drawlel MCP server on stdio

## Connect an AI Agent via MCP

Add this server config to any MCP-compatible client:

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

Available MCP tools: `list_boards`, `create_board`, `get_board`, `add_scene`, `draw_elements`, `draw_diagram`, `update_scene_notes`, `clear_scene`, `delete_element`, `set_active_scene`, `replay_animation`.

## Presenter Hotkeys (Stage)

| Key | Action |
| --- | --- |
| `→` / `Space` / `PageDown` | Smoothly glide to next scene (triggers draw-on reveal) |
| `←` / `PageUp` | Smoothly glide to previous scene |
| `1`–`9` / `Home` / `End` | Jump directly to a scene |
| `A` | Replay chalk draw-on animation for active scene |
| `M` | Toggle draw-on animation on scene switch |
| `G` | Toggle floating ambient chalk dust motes |
| `P` | Toggle zero-chrome OBS Clean Mode |
| `L` | Glowing laser pointer trail |
| `D` / `H` | Live chalk pen / highlighter (ephemeral by default) |
| `B` / `O` / `W` / `T` | Box / Ellipse / Animated Arrow / Chalk Text |
| `V` / `E` | Select & move / Eraser |
| `C` | Clear ephemeral live ink (restores saved board) |
| `R` | Re-fit camera to active 16:9 frame |
| `Ctrl/Cmd + Z` / `Shift+Z` | Undo / Redo |
| `Ctrl/Cmd + S` | Save board to `board.drawlel.json` |
| `N` | Open synced Presenter Notes window |
| `F` | Toggle fullscreen |

## OBS Setup

1. Click **Dual-Window Present** on any board.
2. In OBS Studio, add a **Window Capture** source targeting **only** the Stage window (`/present/<slug>`).
3. Press **`P`** on the Stage window for a spotless recording canvas.

## Board Format & Validation

Each board lives in `videos/<slug>/` with `scenes.json` and `board.drawlel.json`.

```bash
npm run validate-video
```

See [.agents/skills/build-video-board/SKILL.md](.agents/skills/build-video-board/SKILL.md) for the reusable board-building skill specification.

## License

MIT
