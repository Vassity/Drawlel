# Drawlel Schema & Complex Archetype Recipes

## 1. `scenes.json` Schema
```json
{
  "version": 1,
  "slug": "topic-slug",
  "title": "Video Title",
  "subtitle": "Concise one-line overview",
  "aspectRatio": "16:9",
  "canvasBackground": "#050806",
  "frameWidth": 1920,
  "frameHeight": 1080,
  "scenes": [
    {
      "id": "scene-01-intro",
      "frameId": "frame-01",
      "title": "Opening Concept",
      "durationSec": 45,
      "hookLine": "One punchy opening sentence to bridge into this scene.",
      "talkingPoints": [
        "Short fragment cue — easy to glance while talking",
        "Keep 2–5 bullets per scene"
      ],
      "mustHitNumbers": [
        { "label": "Speedup", "value": "2.7×" }
      ],
      "visualCue": "Optional gesture or laser cue"
    }
  ]
}
```

## 2. `board.drawlel.json` Envelope
```json
{
  "format": "drawlel-board",
  "version": 1,
  "background": "#050806",
  "grainOpacity": 1,
  "dustMotes": true,
  "elements": []
}
```

## 3. Supported Element Types (11)
| Type | Key Fields |
| --- | --- |
| `frame` | `id`, `frameId: null`, `x`, `y`, `width: 1920`, `height: 1080`, `stroke`, `name` |
| `rect` | `stroke`, `fillStyle: "hachure" \| "cross-hatch" \| "solid" \| "none"`, `radius`, `icon?`, `label?`, `sublabel?`, `fontSize?` |
| `ellipse` | Same as `rect` — great for output nodes & focal callouts |
| `diamond` | Same as `rect` — great for decision gates |
| `badge` | `stroke`, `fill`, `radius`, `text`, `textColor`, `fontSize`, `fontFamily` |
| `text` | `text`, `fontSize`, `fontFamily: "chalk" \| "sans" \| "mono"`, `textColor`, `bold?`, `underline?`, `align?`, `glow?` |
| `arrow` | `points: [[x,y], ...]`, `curved?`, `animated?`, `edgeLabel?`, `head: "arrow" \| "dot" \| "none"`, `dashed?` |
| `line` | `points`, `dashed?`, `strokeWidth` |
| `bar` | `ratio: 0..1`, `stroke`, `label`, `textColor`, `fontSize` |
| `graph` | `graphType: "line" \| "area" \| "bars" \| "donut"`, `label`, `sublabel?`, `yUnit?`, `showValues?`, `highlightIndex?`, `annotation?`, `graphLabels`, `graphSeries`, `donutSegments?`, `centerValue?`, `centerLabel?` |
| `stroke` | Freehand chalk path (`points`, `stroke`, `strokeWidth`, `highlighter?`) |

All elements support: `order` (draw-on reveal order), `opacity`, `loopAnimation: true`, `animDurationMs` (`1200` fast, `2200` normal, `3800` slow). Arrows support `animated: true` (calm `3400ms` glowing pulse, controlled independently via `J` — separate from chart loop toggle `K`).

> **Arrow geometry tip:** For negative `points` deltas (arrows curving left/up), set `width: 0, height: 0` so `npm run validate-video` bounds checks stay clean with `0` warnings.

## 4. Archetype Recipes

### A. Coordinator Fan-Out + Reviewer Feedback Loop
```json
{
  "id": "frame-01-coord",
  "type": "rect",
  "frameId": "frame-01",
  "x": 688,
  "y": 266,
  "width": 544,
  "height": 176,
  "stroke": "#4ade80",
  "fillStyle": "hachure",
  "strokeWidth": 3.8,
  "radius": 18,
  "icon": "cpu",
  "label": "COORDINATOR",
  "sublabel": "Plans slices & merges results",
  "fontSize": 36,
  "order": 6
}
```
Curved coral feedback loop returning left & up:
```json
{
  "id": "frame-01-loop",
  "type": "arrow",
  "frameId": "frame-01",
  "x": 694,
  "y": 912,
  "width": 0,
  "height": 0,
  "points": [[0, 0], [-480, -10], [-610, -120], [-578, -264], [-530, -266]],
  "curved": true,
  "edgeLabel": "SEND BACK",
  "stroke": "#fb6f7c",
  "strokeWidth": 3.4,
  "animated": true,
  "order": 16
}
```

### B. Looping Chalk Area Graph
```json
{
  "id": "frame-02-graph",
  "type": "graph",
  "frameId": "frame-02",
  "x": 96,
  "y": 2036,
  "width": 1120,
  "height": 580,
  "stroke": "#5b8cff",
  "graphType": "area",
  "label": "Cumulative Task Duration (Minutes)",
  "graphLabels": ["Spec", "API", "UI", "Tests", "Review", "Ship"],
  "graphSeries": [
    { "name": "1 Serial Agent", "color": "#fb6f7c", "values": [10, 28, 49, 71, 88, 100] },
    { "name": "3-Agent Swarm", "color": "#4ade80", "values": [10, 17, 22, 26, 33, 37] }
  ],
  "loopAnimation": true,
  "animDurationMs": 2400,
  "order": 4
}
```

### C. Side-by-Side Comparison Bars
Use two `hachure` cards (`width: 820, height: 560`) containing stacked `type: "bar"` meters (`ratio: 0..1`) contrasting `"BEFORE"` (coral `#fb6f7c`) vs `"AFTER"` (mint `#4ade80`).

### D. 3-Pillar Guardrails / Levers
Three equal cards (`x = 96, 690, 1284`, `width: 540, height: 478`) with distinct icons (`lock`, `shield`, `gauge`), crisp stat pill badges centered near the bottom of each card, and one wide takeaway card at `y = y0 + 848`.

### E. Side-by-Side Decision / Audience Split (`Choose A vs Choose B`)
Two tall `hachure` cards (`x = 96` and `x = 1004`, `width: 820, height: 520`) framed with contrasting strokes (Royal Cobalt `#5b8cff` vs Mint `#4ade80`), a center `VS` or arrow badge at `(916, y0 + 490)`, and one wide bottom CTA or viewer-question strip at `y = y0 + 840`.

### F. Grouped Metric Bar Chart with Peak Highlight
```json
{
  "id": "frame-03-bars",
  "type": "graph",
  "frameId": "frame-03",
  "x": 96,
  "y": 3800,
  "width": 1180,
  "height": 540,
  "stroke": "#4ade80",
  "graphType": "bars",
  "label": "First-Pass Quality Score (%)",
  "yUnit": "%",
  "showValues": true,
  "highlightIndex": 2,
  "annotation": "Peak result",
  "graphLabels": ["Baseline", "Fast Pass", "Reviewed"],
  "graphSeries": [
    { "name": "Score", "color": "#4ade80", "values": [44, 68, 94] }
  ],
  "loopAnimation": true,
  "animDurationMs": 2200,
  "order": 5
}
```

## 5. Script-Faithful vs Anti-Pattern Examples
Every drawn element must directly back up what the speaker is saying in that section:

- **Anti-pattern (breaks viewer trust):**
  - Drawing a donut chart with invented splits (`Canvas2D 50% / Next.js 30% / JSON 20%`) when the script never gave percentages.
  - Plotting unrelated feature counts (`Charts: 4, Themes: 5, Icons: 20`) on one bar chart Y-axis just to include a graph.
  - Chaining independent hotkeys with arrows (`Pen -> Laser -> PNG Export`) as if one causes the next.
  - Showing features or wrong hotkeys not mentioned in the script, or leaving an orphan diamond (`SOLO`) floating alone.
- **Script-faithful pattern (backs up the speaker):**
  - Architecture section -> connected stack nodes matching the actual spoken flow (`Vassity/Drawlel` -> `Node 20 + Next.js` -> `Canvas2D Engine` -> `Plain JSON on disk`).
  - Layout & themes section -> miniature vertical 16:9 frame stack + 5 real theme swatches + real chart/icon chips.
  - Feature tour section -> unlinked grouped tiles matching the exact spoken hotkeys (`Double-Click`, `Enter / Shift+L`, `Cursor Trail`, `P — OBS Clean`, `1080p PNG`).
  - Presenter Notes + MCP section -> real two-path data flow (`Stage` -> OBS vs `Notes (N)` -> Hidden; `AI Agent` -> `MCP 11 tools` -> `Live SSE`) plus a grounded bottom caveat bar.
