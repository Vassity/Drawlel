---
name: build-video-board
description: Generate a complete vertical multi-frame 16:9 Drawlel chalk whiteboard presentation (videos/<slug>/board.drawlel.json) and synced Presenter Notes (videos/<slug>/scenes.json) using Drawlel MCP tools or direct JSON generation.
---

# Build Video Board (Drawlel)

Use this skill whenever the user drops a YouTube script, outline, transcript, or Director Sheet and asks you to design a Drawlel chalk whiteboard presentation.

> **Two Golden Rules:**
> 1. **Back Up the Script Word-for-Fact:** Every frame must visually explain what the creator is *actually saying* in that section — exact concepts, numbers, hotkeys, and real relationships. Never invent facts, fake percentages, unrelated features, or decorative filler.
> 2. **Show, Don't Read:** Keep the canvas crisp, scannable, and visual — zero paragraph walls. Spoken sentences live in hidden **Presenter Notes (`scenes.json`)**, not on screen.

## Script-Fidelity Contract (Mandatory — Read Before Drawing)
Before placing a single element, enforce ALL five rules:
1. **1:1 Beat Grounding**: Read each section of the script sentence by sentence. Every element on the frame must trace directly to a spoken claim in *that* section.
2. **Zero Hallucinated Charts**: Only create a `graph` (`area` / `bars` / `line` / `donut`) when the script cites **real quantitative data sharing the same unit and scale** (e.g. latency over time, A vs B benchmarks, real time breakdown summing to 100%).
   - ❌ **NEVER** invent fake donut percentages (e.g. `Canvas2D 50% / Next.js 30% / JSON 20%`).
   - ❌ **NEVER** plot unrelated feature counts on one Y-axis (e.g. `Charts: 4, Themes: 5, Icons: 20`).
   - ✅ Instead, draw a clean **architecture diagram**, **stacked 16:9 mini-frames**, **theme swatch strip**, or **feature cards** matching what is spoken!
3. **Exact Hotkeys & Facts Only**: Copy numbers, tool names, and shortcuts verbatim from the script. Never substitute or invent features not mentioned in that script (e.g. don't show hotkey `I` / `Fade Ink` if the script talks about double-click editing, `Enter`, `Shift+L`, and `P`).
4. **Honest Arrows Only**: Arrows mean **real** sequence, data flow, cause → effect, or feedback loops described in the script.
   - ❌ **NEVER** chain unrelated shortcuts with arrows (`Pen -> Laser -> PNG Export`).
   - ❌ **NEVER** drop a disconnected orphan shape (like a floating `SOLO` diamond) with no visual relationship.
5. **No Cryptic Placeholders**: Never leave vague labels (`CARD 1`, `STEP A`, `BOX 2`). Use the real concept names the viewer hears at that moment.

## Visual-First Text Budget (Enforced by `--minimal`)
| Surface | Target | Hard Cap (`--minimal`) |
| --- | --- | --- |
| **Scene Title** | `2–5` words | `8` words |
| **Subtitle** | Optional `2–5` word tag | Max 1 crisp line |
| **Card `label`** | `1–4` words (`NODE 20 + NEXT.JS`, `HIDDEN NOTES`) | `8` words |
| **Card `sublabel`** | Crisp 1–2 line fact from script (`Zero accounts • Zero cloud`) | **Max 2 lines**, never bullet paragraphs |
| **Edge / Badge Pill** | `1–3` words or hotkey (`PRESS N`, `OBS ONLY`) | `8` words |
| **Total Canvas Words / Frame** | **`18–38` words** | **`<= 44` words** |

- **DO**: Keep labels concrete and grounded in the script so viewers immediately recognize what the speaker means.
- **DON'T**: Dump full spoken paragraphs, multi-sentence explanations, or bullet lists onto the canvas. Put full phrasing in **Presenter Notes (`scenes.json`)**.

## End-to-End Workflow
1. **Choose a valid slug**: lowercase letters, numbers, hyphens only (`^[a-z0-9][a-z0-9-]{0,79}$`).
2. **Parse the script cleanly**:
   - Supports structured voiceover scripts (`### 01 | scene_id`, markdown sections) and on-camera scripts with filming cues.
   - Strip non-spoken metadata before authoring: `[pause Nms]` markers, camera/filming tags (e.g. `[FULL FACE CAM]`), raw reference URLs, and quote formatting.
   - When a timestamp report is available, use exact per-scene `durationSec`; otherwise estimate `Math.round(spokenWords / 2.5)`.
3. **Write a Beat-by-Beat Visual Plan (BEFORE generating JSON)**:
   For each script section, list:
   - **Spoken beats**: the 2–4 core ideas actually spoken in that section
   - **Exact script facts/shortcuts**: every number, license, tool, and hotkey mentioned
   - **Visual layout**: choose the diagram that *genuinely mirrors* those beats (never copy-paste a canned chart!)
   - **Arrow meanings**: confirm every arrow represents a real flow/relationship from the script
4. **Vary layouts across consecutive frames** — never repeat the same card grid twice in a row.
5. **Stack vertically top → bottom**:
   - Frame size: `1920 × 1080`
   - **`gap = 680`**, **`strideY = 1760`** (`frame i` starts at **`x = 0, y = i * 1760`**)
   - Safe inner canvas box: `x: 96 .. 1824`, `y: y0 + 78 .. y0 + 980`
6. **Choose your authoring path**:
   - **Live via MCP** (preferred when Drawlel is open): use `create_board` → `add_scene` → `draw_diagram` / `draw_elements` → `update_scene_notes` → `set_active_scene` / `replay_animation`.
   - **Direct JSON via generator script**: write a deterministic Node script (in scratch/temp, never polluting `src/`) that emits both `<videosDir>/<slug>/scenes.json` and `<videosDir>/<slug>/board.drawlel.json`.
7. **Run the Script-Fidelity Audit & validator gate**:
   - Check every single label, number, shortcut, arrow, and chart against the source script section.
   - Run:
     ```bash
     npm run validate-video -- --minimal <slug>
     ```
     (Set `DRAWLEL_VIDEOS_DIR=/path/to/boards` if storing private boards outside the repo.) Fix **every error and warning** before finishing.
8. **Report back** with:
   - Scene count, element count, max words/frame, validation result
   - Brief beat-by-beat summary showing how each scene maps to its script section
   - Local URLs: `http://127.0.0.1:3777/present/<slug>` and `http://127.0.0.1:3777/presenter/<slug>`
   - Controls tip: **`P`** for OBS Clean Mode, **`K`** to toggle chart loops independently, **`J`** to toggle glowing arrow pulses independently (both ON by default), and **`Ctrl/Cmd + Shift + E`** for a `1920×1080` PNG export.

## Beat Archetype → Visual Layout Matrix
Match each spoken beat to the visual structure that genuinely illustrates it:

| Beat Archetype | Best Layout |
| --- | --- |
| **Opening Hook / Problem → Solution** | Split contrast (Old Pain vs New Approach) + single curved bridge arrow |
| **Local-First / System Architecture** | Connected stack diagram (Repo → Runtime → Engine → Disk JSON) with accurate edge labels |
| **Layout / UI / Theme Walkthrough** | Miniature visual mockup (e.g. stacked 16:9 frames, live theme swatch strip, visual layer chips) |
| **Real Quantitative Data / Benchmarks** | Native `graph` (`area`, `bars`, `line`, or `donut`) **ONLY** when script cites real same-unit data |
| **Recording Workflow / Feature Tour** | Unlinked grouped feature tiles (zero fake arrows between unrelated hotkeys!) |
| **Split Window / Agent + Caveat** | Actual data-flow diagram (Agent → MCP → Browser/Notes; OBS sees Stage only) + integrated caveat bar |
| **Decision Rule / Wrap-Up CTA** | 2-choice fork (`A` `OR` `B`) matching the exact viewer question + repo/handle pill |

## 1080p Legibility & Motion Restraint
- **Font floors**: Scene title `>= 52px` (`chalk`, bold, underlined), card title `>= 26px`, badge/keycap `>= 18px` (`mono`).
- **Calm Motion Timing**:
  - Chart / element loops default to a calm **`2200ms` draw**, **`3600ms` hold**, **`600ms` reset** (presets: `1200ms` Fast, `2200ms` Normal, `3800ms` Slow).
  - Use at most `1` `loopAnimation: true` element per frame so the board feels alive without distracting viewers.
  - Arrow signal pulses (`animated: true`) travel calmly at `3400ms` and are controlled independently via **`J`** (always ON by default), completely separate from chart loops (**`K`**).
- **Arrow bounds**: For negative-delta `points` (curving left or up), set `width: 0, height: 0` so edge bounds checks stay clean.

## Keeping Private Boards Outside Git
To keep personal video boards separate from an open-source checkout, set `DRAWLEL_VIDEOS_DIR` to an external folder (supported by the Next.js server, `mcp/server.mjs`, `scripts/launch-drawlel.mjs`, and `scripts/validate-video.mjs`):
```bash
export DRAWLEL_VIDEOS_DIR="/path/to/private-drawlel-boards"
npm run validate-video my-video-slug
```
On Windows PowerShell:
```powershell
$env:DRAWLEL_VIDEOS_DIR="C:\path\to\private-drawlel-boards"
npm run validate-video my-video-slug
```

## Signature Drawlel Visual System
- **Background**: Deep velvety `#050806` (automatically adapts across Obsidian, Deep Slate, Warm Graphite, Classic Chalk, and **Warm Paper** light mode!).
- **Card Fills**: Default to `fillStyle: "hachure"` (diagonal chalk hatching) or `"cross-hatch"` — never muddy flat rectangles.
- **Palette Tokens**:
  - Mint Green `#4ade80` — primary flow, wins, active highlights
  - Chalk White `#f4f7f5` — headings, neutral workers, outputs (auto-remaps to `#18181b` ink in Warm Paper!)
  - Royal Cobalt `#5b8cff` — systems, coordinators, reviewers, skills
  - Warm Gold `#facc15` — metrics, formulas, guardrails, trade-offs
  - Coral Red `#fb6f7c` — bottlenecks, feedback/retry loops, warnings
  - Soft Violet `#c084fc` — memory, cache, state, abstractions
- **Signature Scene Header**:
  - Rounded colored step pill badge (`1`, `2`, `3`...) at `(96, y0 + 78, 64×64)` + UPPERCASE chalk title at `(184, y0 + 80)` with **`underline: true`**.
- **Built-In Chalk Vector Icons (`icon`)**:
  `cpu`, `memory`, `search`, `bolt`, `clock`, `layers`, `database`, `shield`, `rocket`, `flame`, `chart`, `check`, `loop`, `code`, `user`, `spark`, `globe`, `lock`, `brain`, `gauge`.
- **Curved Flowing Arrows**:
  Use `curved: true` with 3+ `points` for organic branches & feedback arcs, `animated: true` for calm glowing pulses, and `edgeLabel` for crisp cutout labels (`SYNCED`, `RETRY`, `JSON`).
- **Real Chalk Graphs (`type: "graph"`)**:
  Use `graphType: "area" | "bars" | "line" | "donut"` **only** when real, same-unit quantitative script data backs it up.

## Presenter Notes Rules (`scenes.json`)
- **`hookLine`**: 1 punchy spoken bridge line (≤ 22 words), pulled directly from the script's opening sentence for that section.
- **`talkingPoints`**: 2–5 short scannable fragments covering every point spoken in that section in order.
- **`mustHitNumbers`**: 1–4 `{ label, value }` exact stats/shortcuts from that section.
- **`visualCue`**: optional brief gesture cue referencing the exact drawn elements on screen.

## Reference Recipes
See [references/schema-and-examples.md](references/schema-and-examples.md) for the exact JSON schema of all 11 element types and copy-pasteable archetype recipes. Also inspect live showcase boards under `videos/agent-swarm-architecture/` and `videos/sample-llm-inference/`.
