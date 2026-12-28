# Drawlel Schema, Effects & Futuristic Recipes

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
      "talkingPoints": ["Short scannable fragment (2–5 bullets)"],
      "mustHitNumbers": [{ "label": "Speedup", "value": "2.7×" }],
      "visualCue": "Trace the glowing beam with the comet trail"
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
  "visualStyle": "cyber-chalk",
  "grainOpacity": 1,
  "dustMotes": true,
  "elements": []
}
```
`visualStyle`: `"chalk"` (default if omitted, warm 1.0 sketchiness) | `"cyber-chalk"` (0.45 sketchiness + subtle glow) | `"blueprint"` (0.14 crisp drafting) | `"neon-hud"` (0.06 ultra-crisp + vivid glow).

## 3. Supported Element Types (13)
| Type | Key Fields |
| --- | --- |
| `frame` | `id`, `frameId: null`, `x`, `y`, `width: 1920`, `height: 1080`, `stroke`, `name` |
| `backdrop` | `backdropKind` (10 presets), `stroke`, `secondaryColor?`, `intensity?`, `gridSize?`, `rings?`, `fadeEdge?`, `animated?`, `pulseGlow?`, `speed?` |
| `path` | `d` or `paths[]`, `viewBox?: [vx,vy,vw,vh]`, `stroke`, `fill?`, `fillStyle?`, `gradientTo?`, `closed?`, `glow?`, `pulseGlow?`, `sketchiness?`, `animated?`, `pulseCount?`, `pulseStyle?`, `label?` |
| `rect` | `stroke`, `fillStyle`, `gradientTo?`, `cornerStyle?`, `depth?`, `accentBar?`, `glow?`, `pulseGlow?`, `sketchiness?`, `radius`, `icon?`, `iconPlacement?`, `iconScale?`, `label?`, `sublabel?`, `fontSize?` |
| `ellipse` | Same styling/fill/glow/icon fields as `rect` — great for hubs, beacons, output cores |
| `diamond` | Same styling/fill/glow/icon fields — great for decision gates & routing checks |
| `badge` | `stroke`, `fill`, `radius`, `text`, `textColor`, `fontSize`, `fontFamily`, `glow?` |
| `text` | `text`, `fontSize`, `fontFamily: "chalk" \| "sans" \| "mono"`, `textColor`, `bold?`, `underline?`, `align?`, `glow?` |
| `arrow` | `points: [[x,y], ...]`, `curved?`, `animated?`, `pulseCount? (1..5)`, `pulseStyle?: "dot" \| "beam" \| "chevron"`, `pulseSpeedMs?`, `glow?`, `edgeLabel?`, `head: "arrow" \| "dot" \| "none"`, `dashed?` |
| `line` | `points`, `dashed?`, `strokeWidth`, `glow?`, `sketchiness?` |
| `bar` | `ratio: 0..1`, `stroke`, `label`, `textColor`, `fontSize` |
| `graph` | `graphType: "line" \| "area" \| "bars" \| "donut"`, `label`, `sublabel?`, `yUnit?`, `showValues?`, `highlightIndex?`, `annotation?`, `graphLabels`, `graphSeries`, `donutSegments?`, `centerValue?`, `centerLabel?` |
| `stroke` | Freehand chalk path (`points`, `stroke`, `strokeWidth`, `highlighter?`) |

### Styling & Effect Enums
- **`fillStyle`**: `"hachure" | "cross-hatch" | "solid" | "gradient" | "glass" | "none"`
- **`cornerStyle`**: `"rounded" | "chamfer" | "brackets" | "blueprint"`
- **`accentBar`**: `"top" | "left" | "none"`
- **`iconPlacement`**: `"left" | "top" | "center"`
- **`pulseStyle`**: `"dot" | "beam" | "chevron"`
- **`backdropKind` (10)**: `"radial-glow" | "dot-grid" | "blueprint-grid" | "iso-grid" | "orbit-rings" | "radar" | "horizon" | "vignette" | "waveform" | "circuit-mesh"`

### Built-In Vector Icons (44)
- **Original 20:** `cpu`, `memory`, `search`, `bolt`, `clock`, `layers`, `database`, `shield`, `rocket`, `flame`, `chart`, `check`, `loop`, `code`, `user`, `spark`, `globe`, `lock`, `brain`, `gauge`
- **Futuristic / Engineering 24:** `gpu`, `server`, `network`, `terminal`, `browser`, `cloud`, `container`, `git`, `pipeline`, `key`, `eye`, `target`, `wave`, `cube`, `radar`, `wand`, `api`, `bug`, `file`, `folder`, `nodes`, `timer`, `infinity`, `warning`

### Procedural Schematics (18 — via `draw_schematic` or `mcp/schematics.mjs`)
`hub-orbit` · `isometric-stack` · `neural-network` · `terminal-window` · `browser-frame` · `radar-scan` · `gpu-memory-wall` · `pipeline-foundry` · `waveform-scope` · `vault-shield` · `funnel-filter` · `pyramid-tiers` · `timeline-track` · `vs-arena` · `database-cluster` · `rocket-trajectory` · `git-branch-tree` · `magnifying-lens`

> **Arrow geometry tip:** For negative `points` deltas (curving left or up), set `width: 0, height: 0` so bounds checks stay clean with `0` warnings.

## 4. Non-Box Futuristic Recipes

### A. Animated Atmospheric Backdrop (`orbit-rings`)
```json
{
  "id": "frame-01-orbit",
  "type": "backdrop",
  "frameId": "frame-01",
  "x": 420,
  "y": 190,
  "width": 1080,
  "height": 810,
  "backdropKind": "orbit-rings",
  "stroke": "#4ade80",
  "secondaryColor": "#5b8cff",
  "rings": 4,
  "intensity": 0.9,
  "animated": true,
  "order": 1
}
```

### B. Multi-Layer Custom SVG `path` Silicon Chip
```json
{
  "id": "frame-03-die",
  "type": "path",
  "frameId": "frame-03",
  "x": 710,
  "y": 3850,
  "width": 470,
  "height": 470,
  "viewBox": [0, 0, 200, 200],
  "stroke": "#4ade80",
  "glow": true,
  "pulseGlow": true,
  "sketchiness": 0.1,
  "paths": [
    {
      "d": "M 32 16 L 168 16 L 184 32 L 184 168 L 168 184 L 32 184 L 16 168 L 16 32 Z",
      "stroke": "#4ade80",
      "fillStyle": "glass",
      "strokeWidth": 3.4,
      "glow": true,
      "closed": true
    },
    {
      "d": "M 54 54 L 146 54 L 146 146 L 54 146 Z",
      "stroke": "#5b8cff",
      "fillStyle": "gradient",
      "gradientTo": "#4ade80",
      "strokeWidth": 2.8,
      "closed": true
    }
  ],
  "label": "GPU COMPUTE",
  "fontSize": 26,
  "order": 6
}
```

### C. Futuristic 3D Chamfered Card + Top Hero Icon + Multi-Packet Beam
```json
{
  "id": "frame-02-engine",
  "type": "rect",
  "frameId": "frame-02",
  "x": 1120,
  "y": 2120,
  "width": 520,
  "height": 340,
  "stroke": "#56d4ff",
  "fillStyle": "gradient",
  "gradientTo": "#050806",
  "cornerStyle": "brackets",
  "depth": 18,
  "accentBar": "top",
  "icon": "gpu",
  "iconPlacement": "top",
  "iconScale": 1.25,
  "label": "CANVAS2D ENGINE",
  "sublabel": "Zero deps • 4K Retina",
  "fontSize": 30,
  "glow": true,
  "order": 7
}
```
```json
{
  "id": "frame-02-beam",
  "type": "arrow",
  "frameId": "frame-02",
  "x": 620,
  "y": 2290,
  "width": 480,
  "height": 0,
  "points": [[0, 0], [480, 0]],
  "stroke": "#4ade80",
  "strokeWidth": 4.2,
  "animated": true,
  "pulseCount": 3,
  "pulseStyle": "beam",
  "glow": true,
  "edgeLabel": "60 FPS",
  "order": 8
}
```

### D. Real Quantitative Graph (ONLY when script cites real same-unit data)
```json
{
  "id": "frame-04-graph",
  "type": "graph",
  "frameId": "frame-04",
  "x": 160,
  "y": 5560,
  "width": 1160,
  "height": 540,
  "stroke": "#5b8cff",
  "graphType": "area",
  "label": "Task Duration (Minutes)",
  "graphLabels": ["Spec", "API", "UI", "Tests", "Review"],
  "graphSeries": [
    { "name": "Serial", "color": "#fb6f7c", "values": [10, 28, 49, 71, 100] },
    { "name": "Parallel", "color": "#4ade80", "values": [10, 17, 22, 26, 37] }
  ],
  "loopAnimation": true,
  "animDurationMs": 2200,
  "order": 4
}
```

## 5. Script-Faithful vs Anti-Pattern Examples
- **Anti-pattern:** plain rounded rectangles everywhere, fake donut splits, unrelated bar-chart axes, arrows chaining independent shortcuts, or orphan shapes.
- **Futuristic & script-faithful:** match every spoken concept to a real layered metaphor (from `visual-director`), keep every word/stat verbatim from the script, and verify with `npm run validate-video -- --minimal --rich <slug>`.
