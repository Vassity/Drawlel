---
name: drawlel-mcp
description: Operate a live Drawlel chalk whiteboard session via the drawlel-mcp server — list boards, add scenes, draw live animated diagrams or graphs, edit Presenter Notes, glide the camera, and trigger draw-on replays while the user watches.
---

# Drawlel MCP Live Control

Use this skill when connected to `drawlel-mcp` (`node mcp/server.mjs`) and the user asks you to draw, annotate, inspect, rearrange, or present live on Drawlel.

## Connection Check
- Expected local URL: `DRAWLEL_URL` (default `http://127.0.0.1:3777`).
- Start by calling `list_boards` to see existing slugs and URLs.
- If the user asks to draw live while recording, remind them the Stage updates instantly via SSE at `http://127.0.0.1:3777/present/<slug>`.

## Typical Live Session Flow
1. **Create or pick board**: `list_boards` → `create_board` (if new) or `get_board` (if existing).
2. **Add a vertical scene**: `add_scene` (places a `1920×1080` frame stacked vertically with `680px` gap + numbered pill + underlined chalk title + Presenter Notes).
3. **Populate visuals**:
   - Quick flow diagrams: `draw_diagram` (2–5 nodes with auto-spacing, icons/badges, glowing arrows, takeaway strip).
   - Rich custom compositions: `draw_elements` (frame-local coordinates `0..1920`, `0..1080`; supports `rect`, `ellipse`, `diamond`, `text`, `arrow`, `line`, `badge`, `bar`, `graph`, `stroke`, `loopAnimation`, `animDurationMs`).
4. **Update speaking notes**: `update_scene_notes` (keep `hookLine` concise, 2–5 short bullets, exact `mustHitNumbers`).
5. **Drive the camera live**: `set_active_scene` glides the Stage & Presenter Notes smoothly; `replay_animation` re-triggers the chalk draw-on reveal for that frame.
6. **Refine cleanly**: `delete_element` removes one item; `clear_scene` wipes drawn elements inside a frame while preserving the frame itself.

## Quality Habits
- **Show, don't read**: keep canvas text ultra-minimal (`1–3` words/label, omit subtitles, never put sentences or bullet lists inside cards) so viewers listen to the presenter. Target **`<= 28` words/frame** and put all spoken detail inside `update_scene_notes`.
- **3 Hero Drawings + Follow-Ups**: anchor the board with 2–3 dramatic custom visuals (hub fan-out, curved feedback loop, looping chalk graph) and keep connecting scenes light and icon-forward.
- Use **visual metaphors** (`icon` on cards, `curved: true` + `edgeLabel` on arrows, `graph` for numbers/comparisons).
- Prefer `fillStyle: "hachure"` on cards for Drawlel's signature chalkboard texture.
- Use `loopAnimation: true` sparingly (1 hero chart or meter per scene) so the frame feels alive without distracting.
- After bulk changes, run `npm run validate-video -- --minimal <slug>` when shell access is available.
