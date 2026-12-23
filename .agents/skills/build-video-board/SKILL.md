---
name: build-video-board
description: Generate a complete multi-frame 16:9 Drawlel chalk whiteboard presentation (videos/<slug>/board.drawlel.json) and synced Presenter Notes (videos/<slug>/scenes.json) using Drawlel MCP tools or direct JSON generation.
---

# Build Video Board (Drawlel Visual Studio)

Use this skill whenever the user drops a YouTube script, outline, transcript, or Director Sheet into Drawlel and asks you to design a chalk whiteboard presentation.

## Aesthetic Direction (Signature Drawlel Dark Blackboard)
Aim for **cinema-grade hand-sketched visuals**, never boring flat rectangles or walls of text:
- **Background**: Deep velvety matte blackboard `#050806` (zero washed-out haze).
- **Card Fills**: Use `fillStyle: "hachure"` (diagonal chalk hatching) or `"cross-hatch"` on dark cards, ellipses, and diamonds — crisp, tactile, unmistakable!
- **Color Palette**:
  - Mint Green (primary hero / flow / wins): `#4ade80`
  - Chalk White (headings / final outputs): `#f4f7f5`
  - Royal Cobalt Blue (systems / reviewers / tools): `#5b8cff`
  - Warm Gold (warnings / loops / metrics): `#facc15`
  - Coral Red (feedback / bottlenecks / errors): `#fb6f7c`
  - Soft Violet (memory / state / abstractions): `#c084fc`
- **Visual Metaphors First**: Pair every major node with one of Drawlel's built-in chalk vector icons:
  `cpu`, `memory`, `search`, `bolt`, `clock`, `layers`, `database`, `shield`, `rocket`, `flame`, `chart`, `check`, `loop`, `code`, `user`, `spark`, `globe`, `lock`, `brain`, `gauge`.
- **Signature Scene Header**:
  - Rounded colored step pill badge (`1`, `2`, `3`...) beside an **UPPERCASE** chalk title with `"underline": true`.
- **Curved Flowing Arrows**:
  - Use `curved: true` with 3+ `points` for organic hand-drawn branch & feedback arcs, `animated: true` for subtle glowing flow pulses, and `edgeLabel` for crisp cutout labels (`PASS 1`, `RETRY`, `WRITES`).
- **Real Hand-Drawn Chalk Graphs**:
  - Whenever numbers, growth, latency, or comparisons appear, add a `"type": "graph"` element (`graphType: "line" | "area" | "bars"`, `graphSeries`, `graphLabels`)!

## Preferred Method: Drawlel MCP Tools
When connected to `drawlel-mcp`, build live so the user watches chalk strokes draw themselves in the browser:
1. `create_board`
2. `add_scene`
3. `draw_diagram` / `draw_elements` (use `fillStyle: "hachure"`, `icon`, `curved: true`, `edgeLabel`, `underline: true`, and `graph`!)
4. `update_scene_notes`
5. `set_active_scene` / `replay_animation`

## 16:9 Vertical Frame Grid (Top → Bottom)
- **ALWAYS stack scenes vertically** (starting from the top and going down — never left-to-right horizontally) so the creator has generous breathing room for mouse edits and annotations around each frame.
- Frame size: `1920 × 1080`
- Vertical spacing: **`gap = 680`**, **`strideY = 1760`** (`frame i` starts at `x0 = 0, y0 = i * 1760`)
- Safe content area inside each frame: `x: 96 .. 1824`, `y: y0 + 78 .. y0 + 980`
- Every visual element sets `"frameId": "frame-XX"` matching its frame.
- Choreograph reveal order via `order: 1, 2, 3...`.
- Optional: set `"loopAnimation": true` (and `"animDurationMs": 950 | 1800`) on hero charts, bars, or diagrams you want continuously animating while recording!

## Validation Gate
Always verify before finishing:
```bash
npm run validate-video <slug>
```
Ensure `[PASS]` with `0` warnings.
