---
name: visual-director
description: Creative visual direction skill for Drawlel. Given any video context, topic idea, outline, or script, invent compelling non-box visual metaphors, design futuristic 3-layer chalk scenes with animated effects/backdrops/SVG path art, select matching schematics, and pass the anti-box --rich + --minimal gate.
---

# Visual Director (Drawlel)

Use this skill whenever the creator gives you **video context** — a rough idea, topic pitch, talking-point outline, transcript, or finished script — and wants you to **come up with awesome, futuristic, engaging visuals and effects** instead of boring squares and arrows.

> **North Star:** Viewers stay because every frame looks like a custom-directed **motion schematic**, not a slide deck made of rectangles. Turn invisible mechanisms into **spatial metaphors with atmosphere, depth, silhouette, and calm motion**.

## Anti-Box Rule (Non-Negotiable)
- **Never** answer a creative brief with rows of plain rounded `rect`s + straight arrows.
- Keep plain unstyled `rect`s at **`<= 40%`** on every hero scene (hard validator cap: **`<= 55%`** in `--rich` mode).
- **Never** repeat the same layout fingerprint on two consecutive scenes.
- Every scene uses **all 3 depth layers**:
  1. **Atmosphere (`backdrop`)**: `radial-glow`, `dot-grid`, `blueprint-grid`, `iso-grid`, `orbit-rings`, `radar`, `horizon`, `waveform`, `circuit-mesh`, or `vignette`.
  2. **Structure & Silhouette (`path`, `schematic`, `ellipse`, `diamond`, `graph`, 3D `depth` / `chamfer` / `brackets`)**: actual domain shapes — silicon dies, rockets, isometric stacks, shields, neural lattices, terminals, cylinders, funnels, pyramids, magnifying lenses.
  3. **Foreground Focal Effects**: selective `glow: true`, `pulseGlow: true` (max 1 focal hero per frame), `accentBar`, `gradient`/`glass` fills, and multi-packet animated connectors (`pulseStyle: "beam" | "chevron" | "dot"`, `pulseCount: 2..3`).

## 5-Phase Creative Direction Workflow

### Phase 1: Extract the Mental Model & Emotional Beat
Read the user's video context (or script) and list for each beat:
- **What is invisible** right now that the viewer needs to *see*? (e.g. "bandwidth bottleneck", "parallelism", "isolation", "filtering noise", "verification gate", "trade-off").
- **What is the twist or contrast?** (Old Pain vs New Way, Fast vs Choked, Local vs Cloud, Before vs After).
- **What exact facts/numbers/hotkeys exist?** (Zero invented data — preserve 100% Script Fidelity!).

### Phase 2: Ideate Visual Metaphors (3 Options → Pick the Boldest Clear One)
For every hero scene, brainstorm **3 visual ways to show the idea** using [references/visual-metaphors.md](references/visual-metaphors.md), then pick the single clearest non-box metaphor:
- *Example — "Local-first architecture"*
  - Weak (rejected): 3 plain boxes saying `App -> Engine -> JSON`.
  - Strong (chosen): **`isometric-stack`** — 3D glowing extruded slabs over an `iso-grid` with a vertical `beam` energy bus and side `brackets` callouts.
- *Example — "AI agent catches bugs before shipping"*
  - Weak (rejected): Box `Agent` → Box `Review` → Box `Ship`.
  - Strong (chosen): **`radar-scan`** — rotating animated radar sweep over target blips (`LATENCY`, `SCHEMA`, `OVERFLOW`, `CONTRAST`) with dashed leader lines.
- *Example — "Why LLM decoding hits a memory wall"*
  - Weak (rejected): Card `GPU` → Card `HBM` with text.
  - Strong (chosen): **`gpu-memory-wall`** — custom SVG silicon die + 3D HBM stacks + choked coral chevron pipes vs wide mint beam output over a `circuit-mesh`.

When the user asks to **brainstorm ideas first**, present a compact **Scene Concept Deck** table:

| Scene | Core Idea | Visual Metaphor / Schematic | Atmosphere (`backdrop`) | Hero Effect |
| --- | --- | --- | --- | --- |
| 01 | Hook / Contrast | `vs-arena` (split duel) | Dual `radial-glow` | Jagged animated `beam` divider |
| 02 | System Layers | `isometric-stack` | `iso-grid` | 3D SVG slabs + vertical bus |
| 03 | Deep Dive | Custom `path` + `magnifying-lens` | `circuit-mesh` | Glass lens + pulsing glow |

### Phase 3: Choose the Board `visualStyle`
Pick **one** coherent aesthetic matching the video's mood (set on `board.visualStyle` or via MCP `set_board_style`):
| `visualStyle` | Sketchiness | Glow | Best For |
| --- | --- | --- | --- |
| `cyber-chalk` *(default for new boards)* | `0.45` | Subtle ON | Tech explainers, AI workflows, developer channels (best blend of warmth + futuristic polish) |
| `neon-hud` | `0.06` | Crisp ON | Sci-fi systems, neural nets, radars, benchmarks, high-energy hooks |
| `blueprint` | `0.14` | Off / crisp | Architecture deep dives, hardware schematics, UI mockups, engineering specs |
| `chalk` | `1.0` | Off / warm | Classic hand-drawn whiteboard storytelling and cozy analog explainers |

Keep color roles disciplined across the whole video:
- **Mint `#4ade80`** — primary path, win, active output, local-safe
- **Royal Blue `#5b8cff`** / **Cyan `#56d4ff`** — systems, architecture, coordinators, infrastructure
- **Warm Gold `#facc15`** — bottlenecks, metrics, key callouts, active beacon (`HEAD`, `PEAK`)
- **Coral `#fb6f7c`** — failure paths, retries, threats, old pain, limits
- **Soft Violet `#c084fc`** — memory, cache, embeddings, abstractions
- **Chalk White `#f4f7f5`** — crisp titles & neutral labels (auto-remaps to `#18181b` in Warm Paper!)

### Phase 4: Compose With Schematics + Custom SVG `path` Art
1. **Start from a matching schematic** (`list_schematics` / `draw_schematic` — 18 curated multi-layer compositions):
   `hub-orbit`, `isometric-stack`, `neural-network`, `terminal-window`, `browser-frame`, `radar-scan`, `gpu-memory-wall`, `pipeline-foundry`, `waveform-scope`, `vault-shield`, `funnel-filter`, `pyramid-tiers`, `timeline-track`, `vs-arena`, `database-cluster`, `rocket-trajectory`, `git-branch-tree`, `magnifying-lens`.
2. **Layer bespoke custom SVG `path` art** (`draw_path_art` or `type: "path"` with `viewBox: [0, 0, 200, 200]`):
   - Use clean normalized `viewBox` coordinates (e.g. `[0, 0, 100, 100]` or `[0, 0, 200, 200]`) so artwork never drifts or clips off-frame!
   - Stack 2–5 sub-layers inside `paths[]` (outer glowing shell → inner hatched/gradient core → dashed blueprint accent → animated signal trace).
   - Never put full spoken sentences on screen (`<= 44` words/frame, `<= 8` words/element).
3. **Choreograph draw-on `order` & calm motion**:
   - `backdrop` at `order: 0–1` → structure/silhouettes `order: 2–8` → animated connectors `order: 9–14` → foreground callout badges/stats `order: 15–20`.
   - At most **1** `loopAnimation: true` graph/meter or **1** `pulseGlow: true` hero per frame.
   - Match pulse style to meaning: `beam` = high-speed throughput, `chevron` = directional pipeline/stage flow, `dot` = discrete events/packets/retries.

### Phase 5: Audit Fidelity + Run the Dual Strict Gate
1. **Script-Fidelity check**: confirm every label, stat, shortcut, chart, and arrow matches what is genuinely spoken (never invent donut splits or fake bar charts!).
2. **Run both strict checks**:
   ```bash
   npm run validate-video -- --minimal --rich <slug>
   ```
   Fix **every error and warning** (`RICH_BOX_SLOP`, `RICH_NO_DEPTH`, `RICH_REPEATED_LAYOUT`, `PATH_INVALID`, `MINIMAL_FRAME_WORDS`, bounds issues).
3. **Share URLs & presenter controls**:
   - Stage: `http://127.0.0.1:3777/present/<slug>`
   - Hidden Notes: `http://127.0.0.1:3777/presenter/<slug>`
   - Remind creator: **`P`** OBS Clean Mode, **`J`** signal pulses, **`K`** loops/orbits/radars, **`A`** replay draw-on, **`Ctrl/Cmd + Shift + E`** 1080p PNG export.

## Deep References
- Concept → Visual Metaphor encyclopedia & SVG `path` authoring recipes: [references/visual-metaphors.md](references/visual-metaphors.md)
- Complete 13-element JSON schema, 44 icons, 10 backdrops & 18 schematics: [../build-video-board/references/schema-and-examples.md](../build-video-board/references/schema-and-examples.md)
