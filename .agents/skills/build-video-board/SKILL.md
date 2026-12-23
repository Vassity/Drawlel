---
name: build-video-board
description: Generate a complete multi-frame 16:9 Drawlel chalk whiteboard presentation (videos/<slug>/board.drawlel.json) and synced Presenter Notes (videos/<slug>/scenes.json) using Drawlel MCP tools or direct JSON generation.
---

# Build Video Board (Drawlel)

Use this skill whenever the user drops a YouTube script, outline, transcript, or Director Sheet into this Drawlel project and asks you to create an animated chalk whiteboard presentation.

## Preferred Method: Drawlel MCP Tools
When connected to `drawlel-mcp` (`node mcp/server.mjs`), build boards live so the user can watch chalk scenes draw themselves directly in their browser:
1. `create_board` — initialize `videos/<slug>/`
2. `add_scene` — create each `1920×1080` scene frame with Presenter Notes
3. `draw_diagram` — lay out crisp left-to-right animated flow diagrams automatically
4. `draw_elements` — add custom chalk elements (`rect`, `ellipse`, `diamond`, `text`, `arrow`, `line`, `badge`, `bar`, `stroke`)
5. `update_scene_notes` — refine `hookLine`, `talkingPoints`, `mustHitNumbers`, and `visualCue`
6. `set_active_scene` / `replay_animation` — preview any frame live in the browser

## Direct File Format (`videos/<slug>/`)
- `scenes.json` — ordered scene manifest + Presenter Notes
- `board.drawlel.json` — native Drawlel board JSON (`format: "drawlel-board"`, `version: 1`)

### 16:9 Frame Grid
- Frame size: `1920 × 1080`
- Horizontal spacing: `gap = 360`, `stride = 2280` (`frame i` at `x0 = i * 2280, y = 0`)
- Safe content zone inside each frame: `x0 + 96 .. x0 + 1824`, `y: 78 .. 992`
- Header zone: `y = 78 .. 226` | Diagram zone: `y = 285 .. 990`
- Every visual element belonging to scene `i` must set `"frameId": "frame-XX"`.

### Native Element Primitives
`frame`, `rect`, `ellipse`, `diamond`, `text`, `arrow` (supports `animated: true` glowing flow pulses), `line`, `stroke`, `badge`, `bar` (supports `ratio: 0..1` sweeping bars).

Use `order` (`1, 2, 3...`) to choreograph the progressive chalk draw-on reveal sequence!

### Obsidian Chalk Palette
- Background: `#0c1118` (matte slate grain + optional ambient `dustMotes: true`)
- Primary chalk: `#f2f5f9` | Muted: `#98a6b8`
- Accents & fills:
  - Cyan: `#5ad2ff` / `rgba(56, 189, 248, 0.11)`
  - Mint: `#5eead4` / `rgba(52, 211, 153, 0.11)`
  - Amber: `#fcd34d` / `rgba(251, 191, 36, 0.11)`
  - Rose: `#fda4af` / `rgba(251, 113, 133, 0.12)`
  - Violet: `#c4b5fd` / `rgba(167, 139, 250, 0.12)`

### Presenter Notes Brevity
- `hookLine`: 1 crisp bridge sentence (≤ 22 words)
- `talkingPoints`: 2–5 short cues (never paragraphs)
- `mustHitNumbers`: 1–4 `{ label, value }` chips
- `visualCue`: optional laser/chalk action note

### Validation Gate
Always verify before finishing:
```bash
npm run validate-video <slug>
```
Ensure `[PASS]` with `0` warnings.
