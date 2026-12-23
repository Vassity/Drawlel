---
name: build-video-board
description: Generate a complete vertical multi-frame 16:9 Drawlel chalk whiteboard presentation (videos/<slug>/board.drawlel.json) and synced Presenter Notes (videos/<slug>/scenes.json) using Drawlel MCP tools or direct JSON generation.
---

# Build Video Board (Drawlel)

Use this skill whenever the user drops a YouTube script, outline, transcript, or Director Sheet and asks you to design a Drawlel chalk whiteboard presentation.

> **Golden Rule — Show, Don't Read:** The creator does the talking; Drawlel stops the scroll with **breathtaking, ultra-minimal chalk drawings**. If a viewer has to *read* a frame instead of *listening* to the presenter, the frame has failed.

## Core Design Philosophy: 3 Hero Drawings + Clean Follow-Up Scenes
Build every video around **2–3 signature centerpiece drawings** (the scenes viewers screenshot and remember) supported by crisp, airy follow-up frames:
- **Hero Scenes**: Dramatic custom visual compositions — split transformations, vertical/fan-out architecture maps, live looping chalk graphs, or curved feedback loops with strong glow and contrast.
- **Follow-Up Scenes**: Clean icon-forward pipelines, floating stat ellipses, keycap trios, or simple 2-choice forks that keep visual momentum without competing with the creator's voice.

## Hard Minimal-Text Budget (Enforced by `--minimal`)
| Surface | Target | Hard Cap (`--minimal`) |
| --- | --- | --- |
| **Scene Title** | `1–4` words | `6` words |
| **Subtitle** | **Omit** (let the presenter speak it) | Optional `2–4` word tag only |
| **Card `label`** | `1–3` words (`LOCAL STACK`, `AI AGENT`) | `6` words |
| **Card `sublabel`** | **Omit** (or 1 crisp metric like `11 TOOLS`) | **Max 1 line**, never bullet lists |
| **Edge / Badge Pill** | `1–2` words or hotkey (`LIVE SSE`, `PRESS P`) | `4` words |
| **Total Canvas Words / Frame** | **`10–24` words** | **`<= 28` words** |

- **DO**: Put hooks, sentences, analogies, and explanations in **Presenter Notes (`scenes.json`)** — hidden off-camera!
- **DON'T**: Write full sentences, explanatory subtitles, multi-line bullet lists inside cards, or bottom summary strips on the canvas.

## End-to-End Workflow
1. **Choose a valid slug**: lowercase letters, numbers, hyphens only (`^[a-z0-9][a-z0-9-]{0,79}$`).
2. **Parse the script cleanly**:
   - Supports both structured voiceover scripts (`### 01 | scene_id`, markdown sections) and on-camera scripts with filming cues.
   - Strip non-spoken metadata before authoring: `[pause Nms]` markers, camera/filming tags (e.g. `[FULL FACE CAM]`), raw reference URLs, and quote formatting.
   - When a timestamp report is available, use exact per-scene `durationSec`; otherwise estimate `Math.round(spokenWords / 2.5)`.
3. **Distill the script into visual beats**:
   - Pick your **3 hero visual moments** first, then surround them with airy follow-up scenes (**1 idea per 16:9 frame**).
   - Replace every sentence with a **visual metaphor**: icon + label, curved glowing arrow, comparison bar/area/donut chart, floating `ellipse` stat callout, or `diamond` gate.
   - Keep **3–5 focal elements** per frame with generous breathing room.
   - **Vary layouts across consecutive frames** — never repeat the same card grid twice in a row.
4. **Prefer vertical top → bottom stacking**:
   - Frame size: `1920 × 1080`
   - **`gap = 680`**, **`strideY = 1760`** (`frame i` starts at **`x = 0, y = i * 1760`**)
   - Safe inner canvas box: `x: 96 .. 1824`, `y: y0 + 78 .. y0 + 980`
   - Gives the presenter ample space around each frame for live mouse corrections and ink!
5. **Choose your authoring path**:
   - **Live via MCP** (preferred when Drawlel is open): use `create_board` → `add_scene` → `draw_diagram` / `draw_elements` → `update_scene_notes` → `set_active_scene` / `replay_animation`.
   - **Direct JSON via generator script**: write a deterministic Node script (in scratch/temp, never polluting `src/`) that emits both `<videosDir>/<slug>/scenes.json` and `<videosDir>/<slug>/board.drawlel.json`.
6. **Run the strict minimal-text validation gate**:
   ```bash
   npm run validate-video -- --minimal <slug>
   ```
   (Set `DRAWLEL_VIDEOS_DIR=/path/to/boards` if storing private boards outside the repo.) Fix **every error and warning** before finishing.
7. **Report back** with:
   - Scene count, element count, max words/frame, validation result
   - Local URLs: `http://127.0.0.1:3777/present/<slug>` and `http://127.0.0.1:3777/presenter/<slug>`
   - Tip: press **`P`** for OBS Clean Mode and **`Ctrl/Cmd + Shift + E`** to export any frame as a `1920×1080` PNG.

## Beat Archetype → Visual Layout Matrix
Match each spoken beat to the clearest visual structure and avoid consecutive repeats:

| Beat Archetype | Best Layout |
| --- | --- |
| **Opening Hook / Paradox** | Split hero contrast (Left problem vs Right breakthrough) + single curved arrow |
| **Physical Analogy** | Icon-forward pair connected by `curved: true` glowing arrow (`1–2` word label) |
| **Process / Architecture / Flow** | Fan-out hub, vertical mini-frame stack, or left-to-right pipeline + coral retry arc |
| **Numbers / Benchmarks / Growth** | Native `graph` (`area`, `bars`, `line`, or `donut`) with `showValues: true` and `loopAnimation: true` |
| **Caveats / Features / Tools** | 3 clean icon cards + bold keycap pills (zero body paragraphs) |
| **Decision Rule / Wrap-Up CTA** | 2-choice fork (`A` `OR` `B`) + compact repo/handle pill |

## 1080p Legibility & Anti-Clutter Rules
- **Font floors**: Scene title `>= 52px` (`chalk`, bold, underlined), card title `>= 28px`, badge/keycap `>= 18px` (`mono`).
- **Motion restraint**: At most `1` `loopAnimation: true` element per frame so the board feels alive without distracting.
- **Arrow bounds**: For negative-delta `points` (curving left or up), set `width: 0, height: 0` so edge bounds checks stay clean.
- **No text bloat**: Never duplicate spoken paragraphs or multi-line bullets on screen — viewers are listening to the creator, not reading slides.

## Keeping Private Boards Outside Git
To keep personal video boards separate from an open-source checkout, set `DRAWLEL_VIDEOS_DIR` to an external folder (supported by the Next.js server, `mcp/server.mjs`, and `scripts/validate-video.mjs`):
```bash
export DRAWLEL_VIDEOS_DIR="/path/to/private-drawlel-boards"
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
  - Rounded colored step pill badge (`1`, `2`, `3`...) at `(96, y0 + 78, 64×64)` + UPPERCASE chalk title at `(184, y0 + 80)` with **`underline: true`** + concise subtitle at `(184, y0 + 168)`.
- **Built-In Chalk Vector Icons (`icon`)**:
  `cpu`, `memory`, `search`, `bolt`, `clock`, `layers`, `database`, `shield`, `rocket`, `flame`, `chart`, `check`, `loop`, `code`, `user`, `spark`, `globe`, `lock`, `brain`, `gauge`.
- **Curved Flowing Arrows**:
  Use `curved: true` with 3+ `points` for organic branches & feedback arcs, `animated: true` for subtle glowing pulses, and `edgeLabel` for crisp cutout labels (`PASS`, `RETRY`, `WRITES`).
- **Real Chalk Graphs (`type: "graph"`)**:
  Use `graphType: "area" | "bars" | "line"` whenever numbers, growth, latency, or comparisons tell the story better than bullets.
- **Choreography & Looping**:
  Use `order: 1, 2, 3...` for progressive chalk draw-on reveal. Set **`loopAnimation: true`** (and optional `animDurationMs: 1200`) on hero charts or progress bars you want continuously animating while recording!

## Presenter Notes Rules (`scenes.json`)
- **`hookLine`**: 1 punchy spoken bridge line (≤ 22 words).
- **`talkingPoints`**: 2–5 short scannable fragments (never scripted paragraphs).
- **`mustHitNumbers`**: 1–4 `{ label, value }` stat chips.
- **`visualCue`**: optional brief gesture cue (e.g. `"Trace the coral retry arc"`).

## Reference Recipes
See [references/schema-and-examples.md](references/schema-and-examples.md) for the exact JSON schema of all 11 element types and copy-pasteable archetype recipes. Also inspect live showcase boards under `videos/agent-swarm-architecture/` and `videos/sample-llm-inference/`.
