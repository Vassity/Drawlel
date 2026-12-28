---
name: build-video-board
description: Generate a complete vertical multi-frame 16:9 Drawlel chalk whiteboard presentation (videos/<slug>/board.drawlel.json) and synced Presenter Notes (videos/<slug>/scenes.json) using Drawlel MCP tools or direct JSON generation.
---

# Build Video Board (Drawlel)

Use this skill whenever the user drops a YouTube script, outline, transcript, video context, or Director Sheet and asks you to design a Drawlel chalk whiteboard presentation.

> **Pair with [`visual-director`](../visual-director/SKILL.md):** Before placing elements, use `visual-director` to invent strong non-box metaphors, pick the right `visualStyle` (`cyber-chalk`, `neon-hud`, `blueprint`, or `chalk`), and layer **atmosphere + silhouette + focal effects**.

> **Three Golden Rules:**
> 1. **Back Up the Script Word-for-Fact:** Every frame must visually explain what the creator is *actually saying* in that section — exact concepts, numbers, hotkeys, and real relationships. Never invent facts, fake percentages, unrelated features, or decorative filler.
> 2. **Show, Don't Read:** Keep the canvas crisp, scannable, and visual — zero paragraph walls. Spoken sentences live in hidden **Presenter Notes (`scenes.json`)**, not on screen.
> 3. **No Plain-Box Slop:** Never build an entire video out of plain rectangles and straight arrows. Use atmospheric `backdrop` layers, custom SVG `path` silhouettes, 18 procedural schematics, 3D `depth` slabs, `chamfer`/`brackets` HUD frames, `gradient`/`glass` fills, and multi-packet animated beams.

## Script-Fidelity Contract (Mandatory — Read Before Drawing)
Before placing a single element, enforce ALL five rules:
1. **1:1 Beat Grounding**: Read each section of the script sentence by sentence. Every element on the frame must trace directly to a spoken claim in *that* section.
2. **Zero Hallucinated Charts**: Only create a `graph` (`area` / `bars` / `line` / `donut`) when the script cites **real quantitative data sharing the same unit and scale**.
   - ❌ **NEVER** invent fake donut percentages or plot unrelated feature counts on one Y-axis.
   - ✅ Instead, use `isometric-stack`, `browser-frame`, `terminal-window`, `hub-orbit`, `pipeline-foundry`, or custom `path` art matching what is spoken!
3. **Exact Hotkeys & Facts Only**: Copy numbers, tool names, and shortcuts verbatim from the script.
4. **Honest Arrows Only**: Arrows mean **real** sequence, data flow, cause → effect, or feedback loops described in the script. Never chain unrelated items or leave orphan shapes.
5. **No Cryptic Placeholders**: Never leave vague labels (`CARD 1`, `STEP A`, `BOX 2`). Use the real concept names the viewer hears at that moment.

## Visual-First Text Budget (Enforced by `--minimal`)
| Surface | Target | Hard Cap (`--minimal`) |
| --- | --- | --- |
| **Scene Title** | `2–5` words | `8` words |
| **Subtitle** | Optional `2–5` word tag | Max 1 crisp line |
| **Card `label`** | `1–4` words | `8` words |
| **Card `sublabel`** | Crisp 1–2 line fact from script | **Max 2 lines**, never bullet paragraphs |
| **Edge / Badge Pill** | `1–3` words or hotkey | `8` words |
| **Total Canvas Words / Frame** | **`18–38` words** | **`<= 44` words** |

## Anti-Box & 3-Layer Visual System (Enforced by `--rich`)
Every hero scene uses three layers:
1. **Layer 1 — Atmosphere (`type: "backdrop"`, `order: 0–1`)**: `radial-glow`, `dot-grid`, `blueprint-grid`, `iso-grid`, `orbit-rings`, `radar`, `horizon`, `vignette`, `waveform`, or `circuit-mesh`.
2. **Layer 2 — Silhouette & Structure**:
   - Prefer **18 procedural schematics** (`mcp/schematics.mjs` / `draw_schematic`), custom SVG **`path`** art with normalized `viewBox`, `ellipse`, `diamond`, `graph`, or styled 3D `rect` (`depth: 12..24`, `cornerStyle: "chamfer" | "brackets" | "blueprint"`, `fillStyle: "gradient" | "glass"`, `accentBar: "top" | "left"`).
   - Hard cap in `--rich` mode: plain unstyled `rect`s **`<= 55%`** of diagram content elements (aim for **`<= 30%`**!).
3. **Layer 3 — Focal Effects & Motion**:
   - `glow: true` (selective), `pulseGlow: true` (max 1 focal hero per frame), multi-packet connectors (`pulseCount: 2..3`, `pulseStyle: "beam" | "chevron" | "dot"`), and `iconPlacement: "top" | "center"` with the expanded **44 icons**.

## Board `visualStyle` Presets (`board.visualStyle`)
- **`"cyber-chalk"`** *(recommended default for new tech/AI videos)* — balanced `0.45` sketchiness + subtle neon glow
- **`"neon-hud"`** — razor-crisp `0.06` vector linework + rich glow halos (neural nets, radars, benchmarks, duels)
- **`"blueprint"`** — clean `0.14` drafting precision (architecture stacks, UI mockups, pyramids, zoom lenses)
- **`"chalk"`** — classic warm `1.0` hand-sketched double-pass chalk (legacy default when omitted)

## End-to-End Workflow
1. **Choose a valid slug**: `^[a-z0-9][a-z0-9-]{0,79}$`.
2. **Parse the input cleanly**: strip `[pause Nms]` markers, camera tags, and raw reference URLs; use exact `durationSec` if available, else `Math.round(spokenWords / 2.5)`.
3. **Write a Beat-by-Beat Visual Plan (BEFORE generating JSON)**:
   For each section, decide:
   - Spoken beats & exact script facts/numbers/hotkeys
   - Non-box visual metaphor (check `visual-director/references/visual-metaphors.md`)
   - Schematic or custom SVG `path` + `backdrop` + `pulseStyle`
   - Honest arrow meanings (and verify NO two consecutive scenes share the same layout!)
4. **Stack vertically top → bottom**:
   - Frame size: `1920 × 1080`, **`gap = 680`**, **`strideY = 1760`** (`frame i` at **`x = 0, y = i * 1760`**)
   - Safe diagram canvas below header: `x: 96 .. 1824`, `y: y0 + 205 .. y0 + 990`
5. **Authoring path**:
   - **Live via MCP** (preferred when Drawlel is open): `create_board` (`visualStyle`) → `add_scene` → `draw_schematic` / `draw_backdrop` / `draw_path_art` / `draw_elements` → `update_scene_notes` → `set_active_scene` / `replay_animation`.
   - **Direct JSON via generator script**: emit `<videosDir>/<slug>/scenes.json` and `board.drawlel.json` (can import `buildSchematic` from `mcp/schematics.mjs`!).
6. **Run Script-Fidelity Audit + Dual Strict Gate**:
   ```bash
   npm run validate-video -- --minimal --rich <slug>
   ```
   (Set `DRAWLEL_VIDEOS_DIR=/path/to/boards` for private external boards.) Fix **every error and warning** before finishing.
7. **Report back** with:
   - Scene count, element count, max words/frame, **richness score (`/100`)**, validation result
   - Beat-by-beat summary showing metaphor, backdrop, and script mapping
   - Local URLs: `http://127.0.0.1:3777/present/<slug>` and `http://127.0.0.1:3777/presenter/<slug>`
   - Controls: **`P`** OBS Clean Mode, **`K`** loops/orbits/radars, **`J`** arrow/path beam pulses, **`A`** replay draw-on, **`Ctrl/Cmd + Shift + E`** 1080p PNG export.

## Reference Recipes
See [references/schema-and-examples.md](references/schema-and-examples.md) for all **13 element types**, **44 icons**, **10 backdrops**, **18 schematics**, styling fields, and copy-paste futuristic JSON recipes. Inspect `videos/futuristic-visual-showcase/` for a live 8-scene reference board.
