# Visual Metaphors & Effects Playbook

Use this reference to translate **abstract video ideas** into unforgettable, futuristic multi-layer Drawlel scenes.

## 1. Concept → Visual Metaphor Matrix

| Spoken Concept / Beat | Weak (Avoid!) | Strong Visual Metaphor | Schematic / `path` | Backdrop | Motion Effect |
| --- | --- | --- | --- | --- | --- |
| **Opening hook / Old vs New** | 2 plain cards + arrow | High-contrast split duel | `vs-arena` | Dual `radial-glow` | Jagged `beam` divider + `pulseGlow` winner |
| **AI coordinator / Agent hub** | Box grid with lines | Orbital command constellation | `hub-orbit` | `orbit-rings` + `radial-glow` | Rotating satellites + curved `beam` tethers |
| **System / Tech stack** | Vertical list of boxes | Extruded 3D layer stack | `isometric-stack` | `iso-grid` | Vertical energy bus + `chevron` leaders |
| **LLM / Neural / Routing** | Text nodes in columns | Glowing synapse lattice | `neural-network` | `dot-grid` + `radial-glow` | Multi-packet `beam` along hot paths |
| **Hardware / Memory wall** | Card saying "HBM slow" | Silicon die + choked pipes | `gpu-memory-wall` | `circuit-mesh` | Coral `chevron` inlet vs mint `beam` outlet |
| **CLI / Agent demo / Code** | Paragraph box of code | Futuristic terminal window | `terminal-window` | `circuit-mesh` | Accent bar + live output `beam` |
| **Web app / UI / Product tour** | Card describing screen | Wireframe browser viewport | `browser-frame` | `blueprint-grid` | Animated hero wave `path` |
| **Audit / QA / Security scan** | Checklist card | Live rotating diagnostic scope | `radar-scan` | `radar` + `radial-glow` | Sweeping wedge + pulsing target blips |
| **Local-first / Privacy / Auth** | Lock icon in square | Layered shield crest & vault | `vault-shield` | `orbit-rings` | `BLOCKED` coral vs `ALLOWED` mint gate |
| **CI/CD / Compiler / Pipeline** | 4 plain rounded boxes | 3D chamfered foundry + retry | `pipeline-foundry` | `blueprint-grid` | Energy rail + coral `RETRY` return arc |
| **Latency / Jitter / Audio** | Static label | Dual-harmonic oscilloscope | `waveform-scope` | `waveform` inside `brackets` | Live animated waves + chamfered stats |
| **Context pruning / Filtering** | Bullet list | Tapered trapezoid funnel | `funnel-filter` | `radial-glow` | Leader `dot` pulses + shrinking tiers |
| **Priorities / Mental model** | Numbered card | Drafting hierarchy pyramid | `pyramid-tiers` | `blueprint-grid` | Leader lines + drafting `blueprint` ticks |
| **Roadmap / Evolution / Story** | Horizontal boxes | Alternating beacon spine | `timeline-track` | `dot-grid` | Flowing `beam` spine + active `pulseGlow` |
| **Databases / Cache / Sync** | Cylinder icon card | 3D SVG vault cluster | `database-cluster` | `iso-grid` | Curved `SYNC` beams to replicas |
| **Growth / Launch / Conclusion** | Summary box | Horizon launch trajectory | `rocket-trajectory` | `horizon` | Custom SVG rocket + glowing plume arc |
| **Git / Parallel branches** | Text arrows | Commit DAG curve | `git-branch-tree` | `dot-grid` | Fork/merge `chevron` curve + `HEAD` beacon |
| **Hidden root cause / Deep dive** | Arrow to box | Optical zoom lens on circuit | `magnifying-lens` | `circuit-mesh` + `radial-glow` | Glass lens ring + glowing target card |
| **Real quantitative data** | Fake split donut! | Native `graph` (area/bars/line/donut) | `type: "graph"` | `radial-glow` or `dot-grid` | Single `loopAnimation: true` hero (`2200ms`) |

## 2. Custom SVG `path` Authoring Rules (Normalized `viewBox`)
Always author custom silhouettes inside a tiny clean **`viewBox`** (like `[0, 0, 100, 100]` or `[0, 0, 200, 200]`) and let Drawlel scale them cleanly to `(x, y, width, height)`.

### Layer Recipe (3–4 Sub-Layers = Instant Depth)
1. **Outer Silhouette**: `strokeWidth: 3.4`, `fillStyle: "gradient"` (or `"glass"`), `glow: true`, `closed: true`.
2. **Internal Detail / Hatch**: `strokeWidth: 1.8–2.2`, `fillStyle: "hachure"` or `"cross-hatch"`, `dashed: true` for inner blueprint geometry.
3. **Hero Accent / Core**: contrasting color (`#facc15` or `#56d4ff`), `fillStyle: "solid"`, `opacity: 0.9`.
4. **Live Energy Trace**: open curve (`closed: false`), `animated: true`, `pulseCount: 2`, `pulseStyle: "beam"`.

### Copy-Paste Normalized Motifs
- **Hexagon AI Core (`viewBox: [0,0,100,100]`)**:
  `M 50 6 L 89 28 L 89 72 L 50 94 L 11 72 L 11 28 Z`
- **Isometric Cube Face Trio (`viewBox: [0,0,100,100]`)**:
  - Top: `M 50 10 L 88 30 L 50 50 L 12 30 Z`
  - Left: `M 12 30 L 50 50 L 50 90 L 12 70 Z`
  - Right: `M 88 30 L 50 50 L 50 90 L 88 70 Z`
- **Lightning Bolt (`viewBox: [0,0,100,100]`)**:
  `M 58 6 L 18 54 L 48 54 L 40 94 L 82 42 L 52 42 Z`
- **Shield Crest (`viewBox: [0,0,100,110]`)**:
  `M 50 6 L 90 22 L 86 64 C 82 86 68 98 50 105 C 32 98 18 86 14 64 L 10 22 Z`
- **Curved Energy Conduit (`viewBox: [0,0,400,120]`)**:
  `M 10 100 C 120 100, 140 20, 260 20 C 320 20, 340 60, 390 60`
- **Prism / Light Split (`viewBox: [0,0,160,120]`)**:
  - Triangle: `M 80 12 L 138 106 L 22 106 Z`
  - Beam In: `M 0 64 L 56 64`
  - Split Out: `M 104 60 L 160 32`, `M 106 66 L 160 64`, `M 104 72 L 160 98`

## 3. Effect Restraint & Broadcast Polish
- **One spotlight, not five**: pair `1` subtle grid (`dot-grid` / `iso-grid` / `blueprint-grid` / `circuit-mesh`) with at most `1` `radial-glow` per frame.
- **One pulsing focal point**: put `pulseGlow: true` on the single concept the speaker points at.
- **Consistent pulse semantics**:
  - `beam` → high bandwidth, speed, primary energy flow
  - `chevron` → directional pipeline stages, step progression
  - `dot` → discrete packets, retries, pings, events
- **Warm Paper compatibility**: avoid hardcoded dark-only text colors on transparent regions; stick to Drawlel palette hexes (`#f4f7f5`, `#4ade80`, `#5b8cff`, `#56d4ff`, `#facc15`, `#fb6f7c`, `#c084fc`) so Warm Paper light mode auto-remaps cleanly!
- **Negative-delta arrows**: always set `width: 0, height: 0` when `points` travel left or up.
