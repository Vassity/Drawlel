---
name: drawlel-mcp
description: Operate a live Drawlel chalk whiteboard session via the drawlel-mcp server (16 tools) — switch visual styles, layer atmospheric backdrops, draw custom SVG path art and 18 procedural futuristic schematics, edit Presenter Notes, glide the camera, and replay draw-on animations live.
---

# Drawlel MCP Live Control (16 Tools)

Use this skill when connected to `drawlel-mcp` (`node mcp/server.mjs`) and the user asks you to brainstorm, draw, animate, restyle, or present live on Drawlel.

> **Creative Direction:** Read [`visual-director`](../visual-director/SKILL.md) first when turning raw video context or ideas into scenes — avoid plain box grids!

## Connection Check
- Expected local URL: `DRAWLEL_URL` (default `http://127.0.0.1:3777`).
- Start with `list_boards` and `list_schematics`.
- Live Stage updates instantly via SSE at `http://127.0.0.1:3777/present/<slug>`.

## Layered Live Directing Flow
1. **Create or style the board**:
   - `create_board` (defaults to `visualStyle: "cyber-chalk"`; also supports `"neon-hud"`, `"blueprint"`, `"chalk"`).
   - `set_board_style` switches `visualStyle`, `background`, `grainOpacity`, or `dustMotes` live on any existing board.
2. **Add a vertical scene**:
   - `add_scene` (stacks a `1920×1080` frame with `680px` gap + numbered pill + underlined chalk title + optional `backdrop` preset + Presenter Notes).
3. **Build in 3 depth layers** (frame-local coordinates `0..1920`, `0..1080`; safe area `x: 96..1824`, `y: 205..990`):
   - **Atmosphere**: `draw_backdrop` (`radial-glow`, `dot-grid`, `blueprint-grid`, `iso-grid`, `orbit-rings`, `radar`, `horizon`, `vignette`, `waveform`, `circuit-mesh`).
   - **Hero Visuals**: `draw_schematic` (18 multi-layer editable compositions — call `list_schematics` first!) **or** `draw_path_art` (custom single/multi-layer SVG paths with `viewBox`, fills, glow, and animated pulses).
   - **Custom Accents / Quick Flows**: `draw_elements` (all 12 drawable types + 44 icons + `cornerStyle`, `depth`, `gradient`/`glass`, `pulseCount`/`pulseStyle`, `glow`, `pulseGlow`) or `draw_diagram` (auto-styled chamfered/glass nodes with `beam` pulses when `visualStyle !== "chalk"`).
4. **Update speaking notes**: `update_scene_notes` (keep canvas ultra-minimal; move full talking detail here).
5. **Drive the camera & replay live**: `set_active_scene` glides Stage & Presenter Notes; `replay_animation` triggers the progressive draw-on reveal.
6. **Refine cleanly**: `delete_element` removes one item; `clear_scene` wipes drawn items inside a frame while preserving the frame.

## Quality Habits
- **Anti-box rule**: anchor scenes with `draw_schematic`, `draw_path_art`, `draw_backdrop`, and `graph` (only when script cites real same-unit numbers!). Never repeat consecutive layouts.
- **Minimal canvas copy**: `1–3` words per label, `<= 44` words/frame.
- **Calm effects**: max `1` `loopAnimation: true` or `pulseGlow: true` focal hero per frame.
- **Verify** with shell access:
  ```bash
  npm run validate-video -- --minimal --rich <slug>
  ```
