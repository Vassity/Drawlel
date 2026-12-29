/**
 * 18 curated, futuristic, multi-layer procedural Drawlel schematics.
 * Every builder emits real editable Drawlel elements in frame-local coords (0..1920, 0..1080)
 * inside the safe zone (x: 96..1824, y: 205..995) below the scene header.
 * Zero external dependencies — pure ESM.
 */

const COLORS = {
  green: "#4ade80",
  blue: "#5b8cff",
  cyan: "#56d4ff",
  amber: "#facc15",
  coral: "#fb6f7c",
  violet: "#c084fc",
  chalk: "#f4f7f5",
  muted: "#98a8a0",
  dark: "#050806",
};

function resolveColor(c, fallback = COLORS.green) {
  if (!c) return fallback;
  if (typeof c === "string" && Object.hasOwn(COLORS, c)) return COLORS[c];
  return c;
}

function makeId(prefix, key, idx) {
  const clean = String(key).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 20);
  return `${prefix}-${clean}${idx !== undefined ? `-${idx}` : ""}`;
}

export const SCHEMATIC_CATALOG = [
  {
    id: "hub-orbit",
    name: "Hub & Orbit Constellation",
    category: "architecture",
    bestFor: "AI coordinators, central engines, platform ecosystems, MCP hubs",
    suggestedVisualStyle: "cyber-chalk",
    optionalParams: ["centerLabel", "centerSublabel", "centerIcon", "nodes", "accent", "secondary"],
  },
  {
    id: "isometric-stack",
    name: "3D Isometric Layer Stack",
    category: "architecture",
    bestFor: "Tech stacks, OSI layers, memory hierarchies, abstraction tiers",
    suggestedVisualStyle: "neon-hud",
    optionalParams: ["layers", "accent", "secondary"],
  },
  {
    id: "neural-network",
    name: "Neural Synapse Lattice",
    category: "ai",
    bestFor: "LLM internals, multi-agent routing, signal propagation, scoring pipelines",
    suggestedVisualStyle: "neon-hud",
    optionalParams: ["stageLabels", "accent", "secondary"],
  },
  {
    id: "terminal-window",
    name: "Futuristic CLI Terminal",
    category: "code",
    bestFor: "Commands, live agent workflows, developer demos, benchmarks",
    suggestedVisualStyle: "cyber-chalk",
    optionalParams: ["windowTitle", "lines", "outputLabel", "outputBadge", "accent"],
  },
  {
    id: "browser-frame",
    name: "App / Browser Viewport Mockup",
    category: "product",
    bestFor: "UI tours, SaaS architecture, local web apps, previewing product screens",
    suggestedVisualStyle: "blueprint",
    optionalParams: ["url", "heroLabel", "chips", "accent", "secondary"],
  },
  {
    id: "radar-scan",
    name: "Diagnostic Radar Scope",
    category: "security",
    bestFor: "Audits, code review, threat detection, anomaly scanning, quality gates",
    suggestedVisualStyle: "neon-hud",
    optionalParams: ["centerLabel", "targets", "accent", "secondary"],
  },
  {
    id: "gpu-memory-wall",
    name: "Silicon Die & Bandwidth Pipes",
    category: "hardware",
    bestFor: "GPU bottlenecks, memory walls, throughput limits, I/O vs compute",
    suggestedVisualStyle: "cyber-chalk",
    optionalParams: ["chipLabel", "chipSublabel", "leftLabel", "rightLabel", "statBadge", "accent", "secondary"],
  },
  {
    id: "pipeline-foundry",
    name: "Sculpted Multi-Stage Foundry",
    category: "workflow",
    bestFor: "Compilers, CI/CD pipelines, ETL flows, video/content production lines",
    suggestedVisualStyle: "cyber-chalk",
    optionalParams: ["stages", "gateLabel", "accent", "secondary"],
  },
  {
    id: "waveform-scope",
    name: "Oscilloscope Signal Frame",
    category: "metrics",
    bestFor: "Audio, latency jitter, frequency/throughput waves, live telemetry",
    suggestedVisualStyle: "neon-hud",
    optionalParams: ["scopeLabel", "stats", "accent", "secondary"],
  },
  {
    id: "vault-shield",
    name: "Security Shield Vault & Gate",
    category: "security",
    bestFor: "Local-first privacy, sandboxing, permissions, auth gates, zero-cloud guarantees",
    suggestedVisualStyle: "cyber-chalk",
    optionalParams: ["coreLabel", "passLabel", "blockLabel", "pills", "accent", "secondary"],
  },
  {
    id: "funnel-filter",
    name: "Tapered Filtering Funnel",
    category: "metrics",
    bestFor: "Context pruning, retrieval ranking, conversion funnels, progressive filtering",
    suggestedVisualStyle: "cyber-chalk",
    optionalParams: ["stages", "accent", "secondary"],
  },
  {
    id: "pyramid-tiers",
    name: "Layered Hierarchy Pyramid",
    category: "concept",
    bestFor: "Priority stacks, value hierarchies, reliability models, learning paths",
    suggestedVisualStyle: "blueprint",
    optionalParams: ["tiers", "accent", "secondary"],
  },
  {
    id: "timeline-track",
    name: "Glowing Milestone Track",
    category: "story",
    bestFor: "Roadmaps, historical evolution, release steps, step-by-step rollouts",
    suggestedVisualStyle: "cyber-chalk",
    optionalParams: ["milestones", "accent", "secondary"],
  },
  {
    id: "vs-arena",
    name: "Split Contrast Duel Arena",
    category: "comparison",
    bestFor: "Old vs New, Myth vs Reality, Tool A vs Tool B, dramatic opening hooks",
    suggestedVisualStyle: "neon-hud",
    optionalParams: ["leftTitle", "leftSub", "leftIcon", "rightTitle", "rightSub", "rightIcon", "deltaBadge", "accent", "secondary"],
  },
  {
    id: "database-cluster",
    name: "3D Replicated Vault Cluster",
    category: "architecture",
    bestFor: "Databases, state sync, replication, sharding, cache clusters",
    suggestedVisualStyle: "blueprint",
    optionalParams: ["primaryLabel", "replicas", "accent", "secondary"],
  },
  {
    id: "rocket-trajectory",
    name: "Launch Trajectory Horizon",
    category: "story",
    bestFor: "Scaling arcs, speedups, launches, exponential outcomes, big conclusions",
    suggestedVisualStyle: "neon-hud",
    optionalParams: ["milestones", "targetLabel", "accent", "secondary"],
  },
  {
    id: "git-branch-tree",
    name: "Branching Commit DAG",
    category: "code",
    bestFor: "Git workflows, parallel agent branches, experiment forks, version merges",
    suggestedVisualStyle: "cyber-chalk",
    optionalParams: ["mainLabel", "branchLabel", "mergeLabel", "accent", "secondary"],
  },
  {
    id: "magnifying-lens",
    name: "Optical Detail Zoom Lens",
    category: "concept",
    bestFor: "Zooming into one root cause, hidden bug, micro-optimization, deep dive",
    suggestedVisualStyle: "blueprint",
    optionalParams: ["lensLabel", "calloutTitle", "calloutSub", "accent", "secondary"],
  },
];

export function buildSchematic(kind, options = {}) {
  const prefix = options.prefix || kind;
  const accent = resolveColor(options.accent, COLORS.green);
  const secondary = resolveColor(options.secondary, COLORS.blue);
  const elements = [];
  let order = options.startOrder ?? 4;
  const next = () => order++;

  switch (kind) {
    case "hub-orbit": {
      const centerLabel = options.centerLabel || "CORE HUB";
      const centerSub = options.centerSublabel || "Orchestrates all lanes";
      const centerIcon = options.centerIcon || "nodes";
      const nodes = Array.isArray(options.nodes) && options.nodes.length >= 2
        ? options.nodes.slice(0, 6)
        : [
            { label: "PLANNER", icon: "brain", color: COLORS.blue },
            { label: "BUILDERS", icon: "code", color: COLORS.cyan },
            { label: "TOOLS", icon: "api", color: COLORS.amber },
            { label: "TESTS", icon: "check", color: COLORS.green },
            { label: "MEMORY", icon: "database", color: COLORS.violet },
            { label: "REVIEW", icon: "shield", color: COLORS.coral },
          ];
      elements.push(
        {
          id: makeId(prefix, "bg", 0),
          type: "backdrop",
          backdropKind: "orbit-rings",
          x: 420,
          y: 190,
          width: 1080,
          height: 810,
          stroke: accent,
          secondaryColor: secondary,
          rings: 4,
          intensity: 0.95,
          animated: true,
          order: 1,
        },
        {
          id: makeId(prefix, "glow", 1),
          type: "backdrop",
          backdropKind: "radial-glow",
          x: 560,
          y: 290,
          width: 800,
          height: 610,
          stroke: accent,
          secondaryColor: secondary,
          intensity: 0.8,
          pulseGlow: true,
          order: 0,
        }
      );

      const cx = 960;
      const cy = 595;
      const rx = 560;
      const ry = 285;

      nodes.forEach((node, i) => {
        const ang = -Math.PI / 2 + (Math.PI * 2 * i) / nodes.length + (nodes.length === 4 ? Math.PI / 4 : 0);
        const nx = Math.round(cx + Math.cos(ang) * rx);
        const ny = Math.round(cy + Math.sin(ang) * ry);
        const nc = resolveColor(node.color, i % 2 === 0 ? secondary : accent);
        // Curved energy tether from hub to satellite
        const sx = Math.round(cx + Math.cos(ang) * 138);
        const sy = Math.round(cy + Math.sin(ang) * 138);
        const mx = Math.round((sx + nx) / 2 + Math.sin(ang) * 28);
        const my = Math.round((sy + ny) / 2 - Math.cos(ang) * 28);
        elements.push({
          id: makeId(prefix, "beam", i),
          type: "arrow",
          x: sx,
          y: sy,
          width: 0,
          height: 0,
          points: [[0, 0], [mx - sx, my - sy], [nx - sx, ny - sy]],
          curved: true,
          stroke: nc,
          strokeWidth: 3.2,
          animated: true,
          pulseCount: 2,
          pulseStyle: "beam",
          head: "dot",
          glow: true,
          order: next(),
        });
        elements.push({
          id: makeId(prefix, "node", i),
          type: "rect",
          x: Math.max(96, Math.min(1574, nx - 125)),
          y: Math.max(210, Math.min(895, ny - 54)),
          width: 250,
          height: 108,
          stroke: nc,
          fillStyle: "glass",
          cornerStyle: "chamfer",
          strokeWidth: 2.6,
          radius: 16,
          icon: node.icon || "spark",
          label: node.label,
          fontSize: 22,
          glow: true,
          order: next(),
        });
      });

      elements.push({
        id: makeId(prefix, "core"),
        type: "ellipse",
        x: cx - 140,
        y: cy - 140,
        width: 280,
        height: 280,
        stroke: accent,
        fillStyle: "gradient",
        gradientTo: secondary,
        strokeWidth: 4,
        icon: centerIcon,
        iconScale: 1.35,
        label: centerLabel,
        sublabel: centerSub,
        fontSize: 28,
        glow: true,
        pulseGlow: true,
        order: next(),
      });
      return { elements, suggestedVisualStyle: "cyber-chalk", notes: "Rotating orbital hub with glowing curved beams" };
    }

    case "isometric-stack": {
      const layers = Array.isArray(options.layers) && options.layers.length >= 2
        ? options.layers.slice(0, 5)
        : [
            { label: "UI STAGE", tag: "CANVAS2D", color: COLORS.green },
            { label: "MCP BRIDGE", tag: "16 TOOLS", color: COLORS.cyan },
            { label: "SCHEMATICS", tag: "SVG + FX", color: COLORS.blue },
            { label: "LOCAL JSON", tag: "GIT SAFE", color: COLORS.violet },
          ];
      elements.push(
        {
          id: makeId(prefix, "bg"),
          type: "backdrop",
          backdropKind: "iso-grid",
          x: 96,
          y: 205,
          width: 1728,
          height: 785,
          stroke: secondary,
          intensity: 0.9,
          fadeEdge: true,
          order: 1,
        },
        {
          id: makeId(prefix, "glow"),
          type: "backdrop",
          backdropKind: "radial-glow",
          x: 340,
          y: 240,
          width: 780,
          height: 700,
          stroke: accent,
          secondaryColor: secondary,
          intensity: 0.72,
          order: 0,
        }
      );

      const n = layers.length;
      const slabH = 128;
      const startY = 250 + Math.max(0, (4 - n) * 58);

      // Build bottom-to-top so upper slabs overlap lower cleanly
      for (let i = n - 1; i >= 0; i--) {
        const ly = layers[i];
        const lc = resolveColor(ly.color, i % 2 === 0 ? accent : secondary);
        const yTop = startY + i * slabH;
        const inset = (n - 1 - i) * 6;
        elements.push({
          id: makeId(prefix, "slab", i),
          type: "path",
          x: 240 + inset,
          y: yTop,
          width: 680 - inset * 2,
          height: 200,
          viewBox: [0, 0, 400, 120],
          stroke: lc,
          gradientTo: secondary,
          glow: true,
          sketchiness: 0.08,
          paths: [
            // Top isometric diamond face
            {
              d: "M 200 10 L 385 52 L 200 94 L 15 52 Z",
              stroke: lc,
              fillStyle: "gradient",
              gradientTo: secondary,
              strokeWidth: 3.2,
              glow: true,
              closed: true,
            },
            // Left extruded thickness face
            {
              d: "M 15 52 L 200 94 L 200 116 L 15 74 Z",
              stroke: lc,
              fill: lc,
              fillStyle: "hachure",
              strokeWidth: 2.2,
              opacity: 0.85,
              closed: true,
            },
            // Right extruded thickness face
            {
              d: "M 385 52 L 200 94 L 200 116 L 385 74 Z",
              stroke: lc,
              fill: lc,
              fillStyle: "cross-hatch",
              strokeWidth: 2.2,
              opacity: 0.9,
              closed: true,
            },
          ],
          order: next(),
        });

        // Glowing leader connector to right callout
        elements.push({
          id: makeId(prefix, "lead", i),
          type: "arrow",
          x: 910,
          y: yTop + 88,
          width: 0,
          height: 0,
          points: [[0, 0], [115, 0], [175, -16]],
          curved: true,
          stroke: lc,
          strokeWidth: 2.8,
          animated: true,
          pulseCount: 2,
          pulseStyle: "chevron",
          head: "dot",
          order: next(),
        });

        elements.push({
          id: makeId(prefix, "card", i),
          type: "rect",
          x: 1105,
          y: yTop + 26,
          width: 600,
          height: 92,
          stroke: lc,
          fillStyle: "glass",
          cornerStyle: "brackets",
          accentBar: "left",
          strokeWidth: 2.6,
          label: ly.label,
          align: "left",
          fontSize: 28,
          glow: true,
          order: next(),
        });

        if (ly.tag) {
          elements.push({
            id: makeId(prefix, "tag", i),
            type: "badge",
            x: 1500,
            y: yTop + 50,
            width: 175,
            height: 44,
            stroke: lc,
            fill: COLORS.dark,
            text: ly.tag,
            textColor: lc,
            fontSize: 17,
            fontFamily: "mono",
            order: next(),
          });
        }
      }

      // Vertical spine energy bus through left of stack
      elements.push({
        id: makeId(prefix, "bus"),
        type: "arrow",
        x: 185,
        y: startY + 84,
        width: 0,
        height: (n - 1) * slabH,
        points: [[0, 0], [0, (n - 1) * slabH]],
        stroke: accent,
        strokeWidth: 3.4,
        animated: true,
        pulseCount: 3,
        pulseStyle: "beam",
        head: "arrow",
        glow: true,
        order: next(),
      });

      return { elements, suggestedVisualStyle: "neon-hud", notes: "Stacked 3D isometric slabs with glowing callouts" };
    }

    case "neural-network": {
      const cols = [
        { x: 260, count: 3, color: COLORS.cyan, label: options.stageLabels?.[0] || "INPUT" },
        { x: 720, count: 4, color: COLORS.blue, label: options.stageLabels?.[1] || "ROUTE" },
        { x: 1180, count: 4, color: COLORS.violet, label: options.stageLabels?.[2] || "SCORE" },
        { x: 1620, count: 2, color: accent, label: options.stageLabels?.[3] || "OUTPUT" },
      ];
      elements.push(
        {
          id: makeId(prefix, "bg"),
          type: "backdrop",
          backdropKind: "dot-grid",
          x: 96,
          y: 205,
          width: 1728,
          height: 785,
          stroke: secondary,
          gridSize: 44,
          intensity: 0.9,
          fadeEdge: true,
          order: 1,
        },
        {
          id: makeId(prefix, "glow"),
          type: "backdrop",
          backdropKind: "radial-glow",
          x: 560,
          y: 250,
          width: 820,
          height: 680,
          stroke: secondary,
          secondaryColor: accent,
          intensity: 0.72,
          order: 0,
        }
      );

      const nodePositions = cols.map((col) => {
        const span = 520;
        const step = col.count > 1 ? span / (col.count - 1) : 0;
        const topY = col.count > 1 ? 305 : 565;
        return Array.from({ length: col.count }, (_, i) => [col.x, Math.round(topY + i * step)]);
      });

      // Curved glowing synapses between adjacent layers (sparse-clean, zero clutter)
      for (let c = 0; c < nodePositions.length - 1; c++) {
        const from = nodePositions[c];
        const to = nodePositions[c + 1];
        const color = cols[c].color;
        from.forEach(([fx, fy], fi) => {
          to.forEach(([tx, ty], ti) => {
            if ((fi + ti + c) % 2 !== 0 && c > 0 && c < 2) return;
            const hot = (fi === 0 && ti === 0) || (fi === 1 && ti === 1) || (c === 2 && ti === 0);
            const mx = Math.round((fx + tx) / 2);
            elements.push({
              id: makeId(prefix, `syn-${c}-${fi}`, ti),
              type: "path",
              x: Math.min(fx, tx) - 10,
              y: Math.min(fy, ty) - 10,
              width: Math.abs(tx - fx) + 20,
              height: Math.abs(ty - fy) + 20,
              viewBox: [
                Math.min(fx, tx) - 10,
                Math.min(fy, ty) - 10,
                Math.abs(tx - fx) + 20,
                Math.abs(ty - fy) + 20,
              ],
              d: `M ${fx} ${fy} C ${mx} ${fy}, ${mx} ${ty}, ${tx} ${ty}`,
              stroke: hot ? accent : color,
              strokeWidth: hot ? 3.2 : 1.7,
              opacity: hot ? 0.95 : 0.42,
              glow: hot,
              animated: hot,
              pulseCount: hot ? 2 : 1,
              pulseStyle: "beam",
              sketchiness: 0.04,
              order: next(),
            });
          });
        });
      }

      // Neurons
      cols.forEach((col, cIdx) => {
        nodePositions[cIdx].forEach(([nx, ny], i) => {
          elements.push({
            id: makeId(prefix, `n-${cIdx}`, i),
            type: "ellipse",
            x: nx - 38,
            y: ny - 38,
            width: 76,
            height: 76,
            stroke: col.color,
            fillStyle: "gradient",
            gradientTo: COLORS.dark,
            strokeWidth: 3,
            glow: true,
            pulseGlow: cIdx === cols.length - 1,
            order: next(),
          });
        });
        elements.push({
          id: makeId(prefix, "lbl", cIdx),
          type: "badge",
          x: col.x - 102,
          y: 902,
          width: 204,
          height: 46,
          stroke: col.color,
          fill: COLORS.dark,
          text: col.label,
          textColor: col.color,
          fontSize: 18,
          fontFamily: "mono",
          glow: cIdx === cols.length - 1,
          order: next(),
        });
      });
      return { elements, suggestedVisualStyle: "neon-hud", notes: "Multi-layer neural lattice with pulsing beam synapses" };
    }

    case "terminal-window": {
      const title = options.windowTitle || "agent@local — drawlel-mcp";
      const lines = Array.isArray(options.lines) && options.lines.length > 0
        ? options.lines.slice(0, 6)
        : [
            "$ drawlel-mcp --live",
            "> connect 127.0.0.1:3777",
            "> draw_schematic hub-orbit",
            "> attach backdrop radial-glow",
            "> validate --minimal --rich",
          ];
      const outputLabel = options.outputLabel || "LIVE SSE SYNC";
      const outputBadge = options.outputBadge || "PASS 94/100";

      elements.push(
        {
          id: makeId(prefix, "bg"),
          type: "backdrop",
          backdropKind: "circuit-mesh",
          x: 96,
          y: 205,
          width: 1728,
          height: 785,
          stroke: secondary,
          secondaryColor: accent,
          intensity: 0.72,
          animated: true,
          order: 1,
        },
        {
          id: makeId(prefix, "shell"),
          type: "rect",
          x: 150,
          y: 245,
          width: 1180,
          height: 675,
          stroke: accent,
          fillStyle: "glass",
          cornerStyle: "chamfer",
          depth: 18,
          accentBar: "top",
          strokeWidth: 3.2,
          glow: true,
          order: next(),
        },
        // Window titlebar divider + 3 glowing control dots
        {
          id: makeId(prefix, "bar"),
          type: "line",
          x: 156,
          y: 318,
          width: 1168,
          height: 0,
          points: [[0, 0], [1168, 0]],
          stroke: accent,
          strokeWidth: 1.8,
          opacity: 0.55,
          order: next(),
        },
        {
          id: makeId(prefix, "dot-r"),
          type: "ellipse",
          x: 188,
          y: 271,
          width: 22,
          height: 22,
          stroke: COLORS.coral,
          fill: COLORS.coral,
          fillStyle: "solid",
          order: next(),
        },
        {
          id: makeId(prefix, "dot-y"),
          type: "ellipse",
          x: 222,
          y: 271,
          width: 22,
          height: 22,
          stroke: COLORS.amber,
          fill: COLORS.amber,
          fillStyle: "solid",
          order: next(),
        },
        {
          id: makeId(prefix, "dot-g"),
          type: "ellipse",
          x: 256,
          y: 271,
          width: 22,
          height: 22,
          stroke: COLORS.green,
          fill: COLORS.green,
          fillStyle: "solid",
          order: next(),
        },
        {
          id: makeId(prefix, "wtitle"),
          type: "text",
          x: 310,
          y: 268,
          width: 780,
          height: 36,
          text: title,
          fontSize: 22,
          fontFamily: "mono",
          textColor: COLORS.muted,
          order: next(),
        }
      );

      lines.forEach((line, i) => {
        const isCmd = line.startsWith("$");
        elements.push({
          id: makeId(prefix, "ln", i),
          type: "text",
          x: 210,
          y: 368 + i * 86,
          width: 1060,
          height: 44,
          text: line,
          fontSize: 30,
          fontFamily: "mono",
          textColor: isCmd ? accent : i === lines.length - 1 ? COLORS.cyan : COLORS.chalk,
          bold: isCmd,
          glow: isCmd,
          order: next(),
        });
      });

      // Right live output beam & card
      elements.push(
        {
          id: makeId(prefix, "out-arr"),
          type: "arrow",
          x: 1352,
          y: 575,
          width: 104,
          height: 0,
          points: [[0, 0], [104, 0]],
          stroke: accent,
          strokeWidth: 3.6,
          animated: true,
          pulseCount: 2,
          pulseStyle: "beam",
          glow: true,
          order: next(),
        },
        {
          id: makeId(prefix, "out"),
          type: "rect",
          x: 1470,
          y: 410,
          width: 340,
          height: 330,
          stroke: secondary,
          fillStyle: "gradient",
          gradientTo: accent,
          cornerStyle: "brackets",
          strokeWidth: 3,
          icon: "terminal",
          iconPlacement: "top",
          iconScale: 1.15,
          label: outputLabel,
          fontSize: 28,
          glow: true,
          pulseGlow: true,
          order: next(),
        },
        {
          id: makeId(prefix, "obadge"),
          type: "badge",
          x: 1510,
          y: 662,
          width: 260,
          height: 48,
          stroke: accent,
          fill: COLORS.dark,
          text: outputBadge,
          textColor: accent,
          fontSize: 19,
          fontFamily: "mono",
          glow: true,
          order: next(),
        }
      );
      return { elements, suggestedVisualStyle: "cyber-chalk", notes: "Futuristic CLI terminal mockup with live output panel" };
    }

    case "browser-frame": {
      const url = options.url || "127.0.0.1:3777/present/demo";
      const heroLabel = options.heroLabel || "LIVE STAGE";
      const chips = Array.isArray(options.chips) && options.chips.length > 0
        ? options.chips.slice(0, 3)
        : ["16:9 HD", "OBS CLEAN", "SSE LIVE"];
      elements.push(
        {
          id: makeId(prefix, "bg"),
          type: "backdrop",
          backdropKind: "blueprint-grid",
          x: 96,
          y: 205,
          width: 1728,
          height: 785,
          stroke: secondary,
          intensity: 0.85,
          fadeEdge: true,
          order: 1,
        },
        {
          id: makeId(prefix, "win"),
          type: "rect",
          x: 210,
          y: 245,
          width: 1500,
          height: 690,
          stroke: secondary,
          fillStyle: "glass",
          cornerStyle: "blueprint",
          depth: 20,
          strokeWidth: 3,
          order: next(),
        },
        {
          id: makeId(prefix, "urlbar"),
          type: "badge",
          x: 360,
          y: 274,
          width: 720,
          height: 42,
          stroke: secondary,
          fill: COLORS.dark,
          text: url,
          textColor: COLORS.muted,
          fontSize: 18,
          fontFamily: "mono",
          order: next(),
        },
        {
          id: makeId(prefix, "topdiv"),
          type: "line",
          x: 212,
          y: 342,
          width: 1496,
          height: 0,
          points: [[0, 0], [1496, 0]],
          stroke: secondary,
          strokeWidth: 1.8,
          opacity: 0.55,
          order: next(),
        },
        // Wireframe sidebar + main hero preview
        {
          id: makeId(prefix, "side"),
          type: "rect",
          x: 250,
          y: 382,
          width: 260,
          height: 510,
          stroke: secondary,
          fillStyle: "hachure",
          cornerStyle: "chamfer",
          strokeWidth: 2,
          icon: "layers",
          iconPlacement: "top",
          label: "SCENES",
          fontSize: 22,
          order: next(),
        },
        {
          id: makeId(prefix, "hero"),
          type: "path",
          x: 560,
          y: 382,
          width: 1090,
          height: 350,
          viewBox: [0, 0, 540, 180],
          stroke: accent,
          glow: true,
          sketchiness: 0.12,
          paths: [
            {
              d: "M 14 14 L 526 14 L 526 166 L 14 166 Z",
              stroke: accent,
              fillStyle: "gradient",
              gradientTo: secondary,
              strokeWidth: 2.8,
              closed: true,
            },
            {
              d: "M 55 130 C 140 50, 240 155, 340 65 C 400 18, 450 95, 495 45",
              stroke: accent,
              strokeWidth: 4,
              animated: true,
              pulseCount: 2,
              pulseStyle: "beam",
              glow: true,
            },
          ],
          label: heroLabel,
          fontSize: 24,
          order: next(),
        }
      );

      chips.forEach((chip, i) => {
        elements.push({
          id: makeId(prefix, "chip", i),
          type: "badge",
          x: 560 + i * 375,
          y: 822,
          width: 340,
          height: 62,
          stroke: i === 0 ? accent : i === 1 ? secondary : COLORS.amber,
          fill: COLORS.dark,
          text: chip,
          textColor: i === 0 ? accent : i === 1 ? secondary : COLORS.amber,
          fontSize: 20,
          fontFamily: "mono",
          glow: i === 0,
          order: next(),
        });
      });
      return { elements, suggestedVisualStyle: "blueprint", notes: "Blueprint browser viewport mockup with animated wave" };
    }

    case "radar-scan": {
      const centerLabel = options.centerLabel || "SCAN";
      const targets = Array.isArray(options.targets) && options.targets.length > 0
        ? options.targets.slice(0, 4)
        : [
            { label: "LATENCY", color: COLORS.amber, angle: -2.35, radius: 0.72 },
            { label: "SCHEMA", color: accent, angle: -0.6, radius: 0.62 },
            { label: "OVERFLOW", color: COLORS.coral, angle: 0.55, radius: 0.8 },
            { label: "CONTRAST", color: COLORS.cyan, angle: 2.2, radius: 0.66 },
          ];
      elements.push(
        {
          id: makeId(prefix, "radar"),
          type: "backdrop",
          backdropKind: "radar",
          x: 560,
          y: 205,
          width: 800,
          height: 785,
          stroke: accent,
          rings: 4,
          intensity: 1.0,
          speed: 0.85,
          animated: true,
          order: 1,
        },
        {
          id: makeId(prefix, "glow"),
          type: "backdrop",
          backdropKind: "radial-glow",
          x: 460,
          y: 195,
          width: 1000,
          height: 800,
          stroke: accent,
          secondaryColor: secondary,
          intensity: 0.55,
          order: 0,
        },
        {
          id: makeId(prefix, "core"),
          type: "ellipse",
          x: 890,
          y: 527,
          width: 140,
          height: 140,
          stroke: accent,
          fillStyle: "gradient",
          gradientTo: COLORS.dark,
          strokeWidth: 3.4,
          icon: "radar",
          label: centerLabel,
          fontSize: 20,
          glow: true,
          pulseGlow: true,
          order: next(),
        }
      );

      targets.forEach((tgt, i) => {
        const ang = tgt.angle ?? (-Math.PI * 0.75 + i * 1.6);
        const rad = 360 * (tgt.radius ?? 0.68);
        const bx = Math.round(960 + Math.cos(ang) * rad);
        const by = Math.round(597 + Math.sin(ang) * rad);
        const tc = resolveColor(tgt.color, i === 2 ? COLORS.coral : accent);
        const onRight = Math.cos(ang) >= 0;
        const cxCard = onRight ? 1420 : 140;
        const cyCard = Math.max(255, Math.min(820, by - 46));
        elements.push(
          {
            id: makeId(prefix, "blip", i),
            type: "ellipse",
            x: bx - 14,
            y: by - 14,
            width: 28,
            height: 28,
            stroke: tc,
            fill: tc,
            fillStyle: "solid",
            glow: true,
            pulseGlow: true,
            order: next(),
          },
          {
            id: makeId(prefix, "lead", i),
            type: "arrow",
            x: bx,
            y: by,
            width: 0,
            height: 0,
            points: [[0, 0], [(onRight ? cxCard - 12 : cxCard + 372) - bx, cyCard + 44 - by]],
            stroke: tc,
            strokeWidth: 2.4,
            dashed: true,
            head: "dot",
            animated: true,
            pulseStyle: "dot",
            order: next(),
          },
          {
            id: makeId(prefix, "lbl", i),
            type: "rect",
            x: cxCard,
            y: cyCard,
            width: 360,
            height: 88,
            stroke: tc,
            fillStyle: "glass",
            cornerStyle: "brackets",
            accentBar: onRight ? "left" : "none",
            strokeWidth: 2.4,
            label: tgt.label,
            fontSize: 26,
            glow: true,
            order: next(),
          }
        );
      });
      return { elements, suggestedVisualStyle: "neon-hud", notes: "Animated radar sweep scope with pulsing target callouts" };
    }

    case "gpu-memory-wall": {
      const chipLabel = options.chipLabel || "GPU COMPUTE";
      const chipSub = options.chipSublabel || "Tensor cores wait";
      const leftLabel = options.leftLabel || "HBM STACK";
      const rightLabel = options.rightLabel || "OUTPUT";
      const statBadge = options.statBadge || "BANDWIDTH LIMIT";
      elements.push(
        {
          id: makeId(prefix, "bg"),
          type: "backdrop",
          backdropKind: "circuit-mesh",
          x: 96,
          y: 205,
          width: 1728,
          height: 785,
          stroke: secondary,
          secondaryColor: COLORS.amber,
          intensity: 0.72,
          animated: true,
          order: 1,
        },
        {
          id: makeId(prefix, "glow"),
          type: "backdrop",
          backdropKind: "radial-glow",
          x: 560,
          y: 245,
          width: 800,
          height: 680,
          stroke: accent,
          secondaryColor: COLORS.coral,
          intensity: 0.65,
          order: 0,
        },
        // HBM stacked memory blocks (3D depth)
        ...[0, 1, 2].map((i) => ({
          id: makeId(prefix, "hbm", i),
          type: "rect",
          x: 150,
          y: 335 + i * 165,
          width: 300,
          height: 118,
          stroke: COLORS.coral,
          fillStyle: "gradient",
          gradientTo: COLORS.dark,
          cornerStyle: "chamfer",
          depth: 18,
          icon: "memory",
          label: i === 1 ? leftLabel : `VRAM ${i + 1}`,
          fontSize: 24,
          glow: i === 1,
          order: next(),
        })),
        // Choked narrow bottleneck funnel pipes into die
        {
          id: makeId(prefix, "pipe-top"),
          type: "arrow",
          x: 472,
          y: 394,
          width: 0,
          height: 0,
          points: [[0, 0], [160, 0], [230, 130]],
          curved: true,
          stroke: COLORS.coral,
          strokeWidth: 4,
          animated: true,
          pulseCount: 2,
          pulseStyle: "chevron",
          glow: true,
          order: next(),
        },
        {
          id: makeId(prefix, "pipe-mid"),
          type: "arrow",
          x: 472,
          y: 558,
          width: 228,
          height: 0,
          points: [[0, 0], [228, 0]],
          stroke: COLORS.amber,
          strokeWidth: 5,
          animated: true,
          pulseCount: 3,
          pulseStyle: "beam",
          glow: true,
          order: next(),
        },
        {
          id: makeId(prefix, "pipe-bot"),
          type: "arrow",
          x: 472,
          y: 722,
          width: 0,
          height: 0,
          points: [[0, 0], [160, 0], [230, -130]],
          curved: true,
          stroke: COLORS.coral,
          strokeWidth: 4,
          animated: true,
          pulseCount: 2,
          pulseStyle: "chevron",
          glow: true,
          order: next(),
        },
        // Custom SVG Silicon Die artwork
        {
          id: makeId(prefix, "die"),
          type: "path",
          x: 710,
          y: 330,
          width: 470,
          height: 470,
          viewBox: [0, 0, 200, 200],
          stroke: accent,
          glow: true,
          pulseGlow: true,
          sketchiness: 0.1,
          paths: [
            // Outer substrate chamfer
            {
              d: "M 32 16 L 168 16 L 184 32 L 184 168 L 168 184 L 32 184 L 16 168 L 16 32 Z",
              stroke: accent,
              fillStyle: "glass",
              strokeWidth: 3.4,
              glow: true,
              closed: true,
            },
            // Inner core grid
            {
              d: "M 54 54 L 146 54 L 146 146 L 54 146 Z",
              stroke: secondary,
              fillStyle: "gradient",
              gradientTo: accent,
              strokeWidth: 2.8,
              closed: true,
            },
            {
              d: "M 100 54 L 100 146 M 54 100 L 146 100",
              stroke: accent,
              strokeWidth: 1.8,
              opacity: 0.7,
            },
            // Gold pins
            {
              d: "M 48 16 L 48 4 M 82 16 L 82 4 M 118 16 L 118 4 M 152 16 L 152 4 M 48 184 L 48 196 M 82 184 L 82 196 M 118 184 L 118 196 M 152 184 L 152 196 M 16 48 L 4 48 M 16 82 L 4 82 M 16 118 L 4 118 M 16 152 L 4 152 M 184 48 L 196 48 M 184 82 L 196 82 M 184 118 L 196 118 M 184 152 L 196 152",
              stroke: COLORS.amber,
              strokeWidth: 2.6,
            },
          ],
          label: `${chipLabel} — ${chipSub}`,
          fontSize: 22,
          order: next(),
        },
        // Wide output beam to throughput card
        {
          id: makeId(prefix, "out-arr"),
          type: "arrow",
          x: 1196,
          y: 565,
          width: 196,
          height: 0,
          points: [[0, 0], [196, 0]],
          stroke: accent,
          strokeWidth: 5,
          animated: true,
          pulseCount: 3,
          pulseStyle: "beam",
          glow: true,
          order: next(),
        },
        {
          id: makeId(prefix, "out"),
          type: "rect",
          x: 1412,
          y: 420,
          width: 380,
          height: 290,
          stroke: accent,
          fillStyle: "glass",
          cornerStyle: "brackets",
          icon: "gauge",
          iconPlacement: "top",
          iconScale: 1.2,
          label: rightLabel,
          fontSize: 30,
          glow: true,
          order: next(),
        },
        {
          id: makeId(prefix, "stat"),
          type: "badge",
          x: 755,
          y: 892,
          width: 380,
          height: 54,
          stroke: COLORS.amber,
          fill: COLORS.dark,
          text: statBadge,
          textColor: COLORS.amber,
          fontSize: 20,
          fontFamily: "mono",
          glow: true,
          order: next(),
        }
      );
      return { elements, suggestedVisualStyle: "cyber-chalk", notes: "Detailed SVG silicon die with 3D HBM stacks and animated pipes" };
    }

    case "pipeline-foundry": {
      const stages = Array.isArray(options.stages) && options.stages.length >= 2
        ? options.stages.slice(0, 4)
        : [
            { label: "INGEST", icon: "file", color: COLORS.cyan },
            { label: "TRANSFORM", icon: "cpu", color: COLORS.blue },
            { label: "VERIFY", icon: "shield", color: COLORS.amber },
            { label: "SHIP", icon: "rocket", color: accent },
          ];
      const gateLabel = options.gateLabel || "GATE";
      elements.push(
        {
          id: makeId(prefix, "bg"),
          type: "backdrop",
          backdropKind: "blueprint-grid",
          x: 96,
          y: 205,
          width: 1728,
          height: 785,
          stroke: secondary,
          intensity: 0.72,
          fadeEdge: true,
          order: 1,
        },
        {
          id: makeId(prefix, "rail"),
          type: "path",
          x: 130,
          y: 548,
          width: 1660,
          height: 16,
          viewBox: [0, 0, 1000, 10],
          d: "M 0 5 L 1000 5",
          stroke: secondary,
          strokeWidth: 4,
          dashed: true,
          animated: true,
          pulseCount: 4,
          pulseStyle: "beam",
          sketchiness: 0.05,
          order: next(),
        }
      );

      const n = stages.length;
      const gap = 82;
      const w = Math.floor((1640 - gap * (n - 1)) / n);
      stages.forEach((st, i) => {
        const sc = resolveColor(st.color, i === n - 1 ? accent : secondary);
        const sx = 140 + i * (w + gap);
        elements.push({
          id: makeId(prefix, "st", i),
          type: "rect",
          x: sx,
          y: 355,
          width: w,
          height: 360,
          stroke: sc,
          fillStyle: "gradient",
          gradientTo: COLORS.dark,
          cornerStyle: "chamfer",
          depth: 18,
          accentBar: "top",
          icon: st.icon || "pipeline",
          iconPlacement: "top",
          iconScale: 1.25,
          label: st.label,
          fontSize: 28,
          glow: i === n - 1,
          order: next(),
        });
        elements.push({
          id: makeId(prefix, "step", i),
          type: "badge",
          x: sx + Math.round(w / 2 - 44),
          y: 632,
          width: 88,
          height: 44,
          stroke: sc,
          fill: COLORS.dark,
          text: `0${i + 1}`,
          textColor: sc,
          fontSize: 20,
          fontFamily: "mono",
          order: next(),
        });
        if (i < n - 1) {
          elements.push({
            id: makeId(prefix, "arr", i),
            type: "arrow",
            x: sx + w + 24,
            y: 535,
            width: gap - 36,
            height: 0,
            points: [[0, 0], [gap - 36, 0]],
            stroke: sc,
            strokeWidth: 4,
            animated: true,
            pulseCount: 2,
            pulseStyle: "chevron",
            glow: true,
            order: next(),
          });
        }
      });

      // Return retry feedback loop beneath chambers
      elements.push(
        {
          id: makeId(prefix, "gate"),
          type: "diamond",
          x: 870,
          y: 785,
          width: 180,
          height: 140,
          stroke: COLORS.amber,
          fillStyle: "glass",
          label: gateLabel,
          fontSize: 22,
          glow: true,
          order: next(),
        },
        {
          id: makeId(prefix, "retry"),
          type: "arrow",
          x: 870,
          y: 855,
          width: 0,
          height: 0,
          points: [[0, 0], [-560, 0], [-560, -135]],
          curved: true,
          edgeLabel: "RETRY",
          stroke: COLORS.coral,
          strokeWidth: 3.2,
          animated: true,
          pulseCount: 2,
          pulseStyle: "dot",
          order: next(),
        }
      );
      return { elements, suggestedVisualStyle: "cyber-chalk", notes: "3D chamfered pipeline chambers with energy rail and retry arc" };
    }

    case "waveform-scope": {
      const scopeLabel = options.scopeLabel || "SIGNAL TRACE";
      const stats = Array.isArray(options.stats) && options.stats.length > 0
        ? options.stats.slice(0, 3)
        : [
            { label: "PEAK", value: "98%" },
            { label: "JITTER", value: "1.4 ms" },
            { label: "FRAME", value: "60 FPS" },
          ];
      elements.push(
        {
          id: makeId(prefix, "bezel"),
          type: "rect",
          x: 150,
          y: 250,
          width: 1620,
          height: 530,
          stroke: accent,
          fillStyle: "glass",
          cornerStyle: "brackets",
          strokeWidth: 3.2,
          glow: true,
          order: next(),
        },
        {
          id: makeId(prefix, "wave"),
          type: "backdrop",
          backdropKind: "waveform",
          x: 170,
          y: 280,
          width: 1580,
          height: 470,
          stroke: accent,
          secondaryColor: secondary,
          intensity: 1.0,
          animated: true,
          speed: 0.9,
          order: 1,
        },
        {
          id: makeId(prefix, "lbl"),
          type: "badge",
          x: 195,
          y: 286,
          width: 260,
          height: 44,
          stroke: accent,
          fill: COLORS.dark,
          text: scopeLabel,
          textColor: accent,
          fontSize: 18,
          fontFamily: "mono",
          glow: true,
          order: next(),
        },
        {
          id: makeId(prefix, "reticle"),
          type: "path",
          x: 840,
          y: 350,
          width: 240,
          height: 310,
          viewBox: [0, 0, 120, 160],
          stroke: COLORS.amber,
          glow: true,
          sketchiness: 0.06,
          paths: [
            {
              d: "M 60 8 L 60 152",
              stroke: COLORS.amber,
              strokeWidth: 2,
              dashed: true,
            },
            {
              d: "M 42 40 L 78 40 M 60 22 L 60 58",
              stroke: COLORS.amber,
              strokeWidth: 2.6,
            },
          ],
          order: next(),
        },
        {
          id: makeId(prefix, "peak"),
          type: "ellipse",
          x: 942,
          y: 410,
          width: 36,
          height: 36,
          stroke: COLORS.amber,
          fill: COLORS.amber,
          fillStyle: "solid",
          glow: true,
          pulseGlow: true,
          order: next(),
        }
      );
      stats.forEach((st, i) => {
        const sx = 240 + i * 505;
        const sc = i === 0 ? accent : i === 1 ? COLORS.amber : secondary;
        elements.push({
          id: makeId(prefix, "st", i),
          type: "rect",
          x: sx,
          y: 830,
          width: 430,
          height: 112,
          stroke: sc,
          fillStyle: "gradient",
          gradientTo: COLORS.dark,
          cornerStyle: "chamfer",
          depth: 12,
          accentBar: "left",
          label: `${st.label}: ${st.value}`,
          fontSize: 28,
          glow: i === 0,
          order: next(),
        });
      });
      return { elements, suggestedVisualStyle: "neon-hud", notes: "Live dual-wave oscilloscope bezel with HUD metric slabs" };
    }

    case "vault-shield": {
      const coreLabel = options.coreLabel || "LOCAL VAULT";
      const passLabel = options.passLabel || "ALLOWED";
      const blockLabel = options.blockLabel || "BLOCKED";
      const pills = Array.isArray(options.pills) && options.pills.length > 0
        ? options.pills.slice(0, 3)
        : ["ZERO CLOUD", "127.0.0.1", "PLAIN JSON"];
      elements.push(
        {
          id: makeId(prefix, "bg"),
          type: "backdrop",
          backdropKind: "orbit-rings",
          x: 520,
          y: 205,
          width: 880,
          height: 760,
          stroke: accent,
          secondaryColor: secondary,
          rings: 3,
          intensity: 0.72,
          animated: true,
          order: 1,
        },
        {
          id: makeId(prefix, "shield"),
          type: "path",
          x: 720,
          y: 255,
          width: 480,
          height: 510,
          viewBox: [0, 0, 200, 220],
          stroke: accent,
          glow: true,
          pulseGlow: true,
          sketchiness: 0.14,
          paths: [
            {
              d: "M 100 12 L 182 46 L 174 128 C 166 172 136 198 100 212 C 64 198 34 172 26 128 L 18 46 Z",
              stroke: accent,
              fillStyle: "gradient",
              gradientTo: secondary,
              strokeWidth: 4,
              glow: true,
              closed: true,
            },
            {
              d: "M 100 32 L 164 58 L 158 122 C 151 158 128 179 100 192 C 72 179 49 158 42 122 L 36 58 Z",
              stroke: secondary,
              strokeWidth: 2,
              dashed: true,
              closed: true,
            },
            // Lock shackle & body inside shield
            {
              d: "M 76 102 L 76 82 C 76 66 124 66 124 82 L 124 102",
              stroke: COLORS.chalk,
              strokeWidth: 5,
            },
            {
              d: "M 64 102 L 136 102 L 136 156 L 64 156 Z",
              stroke: accent,
              fill: COLORS.dark,
              fillStyle: "solid",
              strokeWidth: 3.4,
              closed: true,
            },
          ],
          label: coreLabel,
          fontSize: 28,
          order: next(),
        },
        {
          id: makeId(prefix, "a-block"),
          type: "arrow",
          x: 705,
          y: 505,
          width: 0,
          height: 0,
          points: [[0, 0], [-210, 0]],
          edgeLabel: "EXTERNAL",
          stroke: COLORS.coral,
          strokeWidth: 3.8,
          animated: true,
          pulseStyle: "chevron",
          order: next(),
        },
        {
          id: makeId(prefix, "block"),
          type: "rect",
          x: 135,
          y: 440,
          width: 340,
          height: 130,
          stroke: COLORS.coral,
          fillStyle: "glass",
          cornerStyle: "chamfer",
          icon: "warning",
          label: blockLabel,
          fontSize: 28,
          glow: true,
          order: next(),
        },
        {
          id: makeId(prefix, "a-pass"),
          type: "arrow",
          x: 1215,
          y: 505,
          width: 210,
          height: 0,
          points: [[0, 0], [210, 0]],
          edgeLabel: "LOCAL",
          stroke: accent,
          strokeWidth: 3.8,
          animated: true,
          pulseCount: 2,
          pulseStyle: "beam",
          glow: true,
          order: next(),
        },
        {
          id: makeId(prefix, "pass"),
          type: "rect",
          x: 1445,
          y: 440,
          width: 340,
          height: 130,
          stroke: accent,
          fillStyle: "glass",
          cornerStyle: "brackets",
          icon: "check",
          label: passLabel,
          fontSize: 28,
          glow: true,
          order: next(),
        }
      );
      pills.forEach((p, i) => {
        elements.push({
          id: makeId(prefix, "pill", i),
          type: "badge",
          x: 410 + i * 380,
          y: 882,
          width: 340,
          height: 54,
          stroke: i === 1 ? secondary : accent,
          fill: COLORS.dark,
          text: p,
          textColor: i === 1 ? secondary : accent,
          fontSize: 20,
          fontFamily: "mono",
          order: next(),
        });
      });
      return { elements, suggestedVisualStyle: "cyber-chalk", notes: "Layered SVG shield & padlock perimeter with pass/block gates" };
    }

    case "funnel-filter": {
      const stages = Array.isArray(options.stages) && options.stages.length >= 2
        ? options.stages.slice(0, 4)
        : [
            { label: "ALL SIGNALS", metric: "1,000", color: COLORS.blue },
            { label: "RELEVANT", metric: "240", color: COLORS.cyan },
            { label: "VERIFIED", metric: "42", color: COLORS.amber },
            { label: "SHIPPED", metric: "7", color: accent },
          ];
      elements.push({
        id: makeId(prefix, "glow"),
        type: "backdrop",
        backdropKind: "radial-glow",
        x: 340,
        y: 210,
        width: 960,
        height: 760,
        stroke: secondary,
        secondaryColor: accent,
        intensity: 0.72,
        order: 0,
      });
      const n = stages.length;
      const topW = 920;
      const botW = 280;
      const hEach = Math.floor(640 / n);
      stages.forEach((st, i) => {
        const sc = resolveColor(st.color, i === n - 1 ? accent : secondary);
        const w1 = topW - ((topW - botW) * i) / n;
        const w2 = topW - ((topW - botW) * (i + 1)) / n;
        const y1 = 265 + i * (hEach + 10);
        const xLeft1 = Math.round(700 - w1 / 2);
        const xRight1 = Math.round(700 + w1 / 2);
        const xLeft2 = Math.round(700 - w2 / 2);
        const xRight2 = Math.round(700 + w2 / 2);
        elements.push(
          {
            id: makeId(prefix, "band", i),
            type: "path",
            x: xLeft1,
            y: y1,
            width: w1,
            height: hEach,
            viewBox: [xLeft1, y1, w1, hEach],
            d: `M ${xLeft1} ${y1} L ${xRight1} ${y1} L ${xRight2} ${y1 + hEach} L ${xLeft2} ${y1 + hEach} Z`,
            stroke: sc,
            fillStyle: "gradient",
            gradientTo: COLORS.dark,
            strokeWidth: 3.2,
            closed: true,
            glow: i === n - 1,
            sketchiness: 0.14,
            order: next(),
          },
          {
            id: makeId(prefix, "lead", i),
            type: "arrow",
            x: xRight1 + 14,
            y: Math.round(y1 + hEach / 2),
            width: 0,
            height: 0,
            points: [[0, 0], [1235 - xRight1, 0]],
            stroke: sc,
            strokeWidth: 2.6,
            animated: true,
            pulseStyle: "dot",
            head: "dot",
            order: next(),
          },
          {
            id: makeId(prefix, "lbl", i),
            type: "text",
            x: 1270,
            y: Math.round(y1 + hEach / 2 - 22),
            width: 340,
            height: 44,
            text: st.label,
            fontSize: 28,
            fontFamily: "chalk",
            textColor: COLORS.chalk,
            bold: true,
            order: next(),
          },
          {
            id: makeId(prefix, "val", i),
            type: "badge",
            x: 1615,
            y: Math.round(y1 + hEach / 2 - 24),
            width: 155,
            height: 48,
            stroke: sc,
            fill: COLORS.dark,
            text: st.metric,
            textColor: sc,
            fontSize: 21,
            fontFamily: "mono",
            glow: i === n - 1,
            order: next(),
          }
        );
      });
      return { elements, suggestedVisualStyle: "cyber-chalk", notes: "Tapered SVG trapezoid funnel with leader callouts" };
    }

    case "pyramid-tiers": {
      const tiers = Array.isArray(options.tiers) && options.tiers.length >= 2
        ? options.tiers.slice(0, 4)
        : [
            { label: "DIRECTION", tag: "TOP", color: accent },
            { label: "SYSTEMS", tag: "CORE", color: COLORS.cyan },
            { label: "WORKFLOW", tag: "BUILD", color: secondary },
            { label: "FOUNDATION", tag: "BASE", color: COLORS.violet },
          ];
      elements.push({
        id: makeId(prefix, "bg"),
        type: "backdrop",
        backdropKind: "blueprint-grid",
        x: 96,
        y: 205,
        width: 1728,
        height: 785,
        stroke: secondary,
        intensity: 0.72,
        fadeEdge: true,
        order: 1,
      });
      const n = tiers.length;
      const apexX = 640;
      const topY = 250;
      const botY = 930;
      const maxHalf = 460;
      const bandH = (botY - topY) / n;

      tiers.forEach((tr, i) => {
        const tc = resolveColor(tr.color, i === 0 ? accent : secondary);
        const y0 = topY + i * bandH + 6;
        const y1 = topY + (i + 1) * bandH - 6;
        const hw0 = ((y0 - topY) / (botY - topY)) * maxHalf;
        const hw1 = ((y1 - topY) / (botY - topY)) * maxHalf;
        const midXRight = apexX + (hw0 + hw1) / 2;
        const midY = (y0 + y1) / 2;
        elements.push(
          {
            id: makeId(prefix, "tier", i),
            type: "path",
            x: Math.round(apexX - hw1),
            y: Math.round(y0),
            width: Math.max(40, Math.round(hw1 * 2)),
            height: Math.round(y1 - y0),
            viewBox: [apexX - hw1, y0, Math.max(1, hw1 * 2), y1 - y0],
            d: `M ${apexX - hw0} ${y0} L ${apexX + hw0} ${y0} L ${apexX + hw1} ${y1} L ${apexX - hw1} ${y1} Z`,
            stroke: tc,
            fillStyle: "gradient",
            gradientTo: COLORS.dark,
            strokeWidth: 3.2,
            closed: true,
            glow: i === 0,
            sketchiness: 0.1,
            order: next(),
          },
          {
            id: makeId(prefix, "lead", i),
            type: "line",
            x: Math.round(midXRight + 14),
            y: Math.round(midY),
            width: Math.round(1215 - midXRight),
            height: 0,
            points: [[0, 0], [Math.round(1215 - midXRight), 0]],
            stroke: tc,
            strokeWidth: 2.2,
            dashed: true,
            order: next(),
          },
          {
            id: makeId(prefix, "card", i),
            type: "rect",
            x: 1235,
            y: Math.round(midY - 40),
            width: 530,
            height: 80,
            stroke: tc,
            fillStyle: "glass",
            cornerStyle: "blueprint",
            accentBar: "left",
            label: tr.label,
            align: "left",
            fontSize: 26,
            order: next(),
          },
          {
            id: makeId(prefix, "tag", i),
            type: "badge",
            x: 1605,
            y: Math.round(midY - 21),
            width: 130,
            height: 42,
            stroke: tc,
            fill: COLORS.dark,
            text: tr.tag,
            textColor: tc,
            fontSize: 16,
            fontFamily: "mono",
            order: next(),
          }
        );
      });
      return { elements, suggestedVisualStyle: "blueprint", notes: "Sculpted SVG pyramid hierarchy with drafting callouts" };
    }

    case "timeline-track": {
      const milestones = Array.isArray(options.milestones) && options.milestones.length >= 2
        ? options.milestones.slice(0, 5)
        : [
            { tag: "STEP 1", label: "IDEATE", color: COLORS.cyan },
            { tag: "STEP 2", label: "PROTOTYPE", color: secondary },
            { tag: "STEP 3", label: "VALIDATE", color: COLORS.amber },
            { tag: "STEP 4", label: "SHIP", color: accent },
          ];
      elements.push(
        {
          id: makeId(prefix, "bg"),
          type: "backdrop",
          backdropKind: "dot-grid",
          x: 96,
          y: 205,
          width: 1728,
          height: 785,
          stroke: secondary,
          intensity: 0.72,
          fadeEdge: true,
          order: 1,
        },
        {
          id: makeId(prefix, "spine"),
          type: "arrow",
          x: 140,
          y: 590,
          width: 1640,
          height: 0,
          points: [[0, 0], [1640, 0]],
          stroke: accent,
          strokeWidth: 4.6,
          animated: true,
          pulseCount: 3,
          pulseStyle: "beam",
          glow: true,
          order: next(),
        }
      );
      const n = milestones.length;
      const startX = 280;
      const endX = 1640;
      milestones.forEach((m, i) => {
        const mx = n > 1 ? Math.round(startX + ((endX - startX) * i) / (n - 1)) : 960;
        const mc = resolveColor(m.color, i === n - 1 ? accent : secondary);
        const up = i % 2 === 0;
        const cardY = up ? 315 : 700;
        elements.push(
          {
            id: makeId(prefix, "stem", i),
            type: "line",
            x: mx,
            y: up ? 445 : 618,
            width: 0,
            height: up ? 116 : 82,
            points: [[0, 0], [0, up ? 116 : 82]],
            stroke: mc,
            strokeWidth: 2.6,
            dashed: true,
            order: next(),
          },
          {
            id: makeId(prefix, "beacon", i),
            type: "ellipse",
            x: mx - 26,
            y: 564,
            width: 52,
            height: 52,
            stroke: mc,
            fillStyle: "gradient",
            gradientTo: COLORS.dark,
            strokeWidth: 3.4,
            glow: true,
            pulseGlow: i === n - 1,
            order: next(),
          },
          {
            id: makeId(prefix, "card", i),
            type: "rect",
            x: Math.max(96, Math.min(1480, mx - 170)),
            y: cardY,
            width: 340,
            height: 130,
            stroke: mc,
            fillStyle: "glass",
            cornerStyle: "chamfer",
            accentBar: up ? "top" : "left",
            label: m.label,
            fontSize: 28,
            glow: i === n - 1,
            order: next(),
          },
          {
            id: makeId(prefix, "tag", i),
            type: "badge",
            x: Math.max(96, Math.min(1560, mx - 90)),
            y: up ? cardY - 56 : cardY + 148,
            width: 180,
            height: 40,
            stroke: mc,
            fill: COLORS.dark,
            text: m.tag,
            textColor: mc,
            fontSize: 17,
            fontFamily: "mono",
            order: next(),
          }
        );
      });
      return { elements, suggestedVisualStyle: "cyber-chalk", notes: "Alternating glowing milestone timeline track" };
    }

    case "vs-arena": {
      const leftTitle = options.leftTitle || "OLD WAY";
      const leftSub = options.leftSub || "Static boxes";
      const rightTitle = options.rightTitle || "NEW WAY";
      const rightSub = options.rightSub || "Layered FX";
      const deltaBadge = options.deltaBadge || "UPGRADE";
      elements.push(
        {
          id: makeId(prefix, "gl"),
          type: "backdrop",
          backdropKind: "radial-glow",
          x: 96,
          y: 230,
          width: 820,
          height: 640,
          stroke: COLORS.coral,
          secondaryColor: COLORS.dark,
          intensity: 0.72,
          order: 0,
        },
        {
          id: makeId(prefix, "gr"),
          type: "backdrop",
          backdropKind: "radial-glow",
          x: 1004,
          y: 230,
          width: 820,
          height: 640,
          stroke: accent,
          secondaryColor: secondary,
          intensity: 0.85,
          pulseGlow: true,
          order: 0,
        },
        {
          id: makeId(prefix, "split"),
          type: "path",
          x: 912,
          y: 235,
          width: 96,
          height: 600,
          viewBox: [0, 0, 80, 500],
          d: "M 54 0 L 26 225 L 54 275 L 26 500",
          stroke: COLORS.amber,
          strokeWidth: 4.5,
          glow: true,
          animated: true,
          pulseCount: 2,
          pulseStyle: "beam",
          sketchiness: 0.08,
          order: next(),
        },
        {
          id: makeId(prefix, "left"),
          type: "rect",
          x: 150,
          y: 300,
          width: 680,
          height: 440,
          stroke: COLORS.coral,
          fillStyle: "glass",
          cornerStyle: "chamfer",
          depth: 18,
          icon: options.leftIcon || "bug",
          iconPlacement: "top",
          iconScale: 1.4,
          label: leftTitle,
          sublabel: leftSub,
          fontSize: 40,
          glow: true,
          order: next(),
        },
        {
          id: makeId(prefix, "right"),
          type: "rect",
          x: 1090,
          y: 300,
          width: 680,
          height: 440,
          stroke: accent,
          fillStyle: "gradient",
          gradientTo: secondary,
          cornerStyle: "brackets",
          depth: 18,
          icon: options.rightIcon || "rocket",
          iconPlacement: "top",
          iconScale: 1.4,
          label: rightTitle,
          sublabel: rightSub,
          fontSize: 40,
          glow: true,
          pulseGlow: true,
          order: next(),
        },
        {
          id: makeId(prefix, "vs"),
          type: "ellipse",
          x: 904,
          y: 472,
          width: 112,
          height: 112,
          stroke: COLORS.amber,
          fill: COLORS.dark,
          fillStyle: "solid",
          strokeWidth: 3.6,
          label: "VS",
          textColor: COLORS.amber,
          fontSize: 32,
          glow: true,
          order: next(),
        },
        {
          id: makeId(prefix, "delta"),
          type: "badge",
          x: 750,
          y: 848,
          width: 420,
          height: 62,
          stroke: accent,
          fill: COLORS.dark,
          text: deltaBadge,
          textColor: accent,
          fontSize: 22,
          fontFamily: "mono",
          glow: true,
          order: next(),
        }
      );
      return { elements, suggestedVisualStyle: "neon-hud", notes: "High-contrast split duel arena with glowing jagged divider" };
    }

    case "database-cluster": {
      const primaryLabel = options.primaryLabel || "PRIMARY";
      const replicas = Array.isArray(options.replicas) && options.replicas.length >= 2
        ? options.replicas.slice(0, 3)
        : ["REPLICA A", "REPLICA B", "REPLICA C"];
      elements.push(
        {
          id: makeId(prefix, "bg"),
          type: "backdrop",
          backdropKind: "iso-grid",
          x: 96,
          y: 205,
          width: 1728,
          height: 785,
          stroke: secondary,
          intensity: 0.72,
          fadeEdge: true,
          order: 1,
        },
        {
          id: makeId(prefix, "prim"),
          type: "path",
          x: 790,
          y: 255,
          width: 340,
          height: 250,
          viewBox: [0, 0, 200, 150],
          stroke: accent,
          glow: true,
          pulseGlow: true,
          sketchiness: 0.08,
          paths: [
            {
              d: "M 20 34 A 80 22 0 1 0 180 34 A 80 22 0 1 0 20 34 Z",
              stroke: accent,
              fillStyle: "gradient",
              gradientTo: secondary,
              strokeWidth: 3.4,
              closed: true,
            },
            {
              d: "M 20 34 L 20 116 A 80 22 0 0 0 180 116 L 180 34",
              stroke: accent,
              fillStyle: "glass",
              strokeWidth: 3.2,
            },
            {
              d: "M 20 75 A 80 22 0 0 0 180 75",
              stroke: secondary,
              strokeWidth: 2,
              dashed: true,
            },
          ],
          label: primaryLabel,
          fontSize: 28,
          order: next(),
        }
      );

      replicas.forEach((lbl, i) => {
        const cx = 360 + i * 600;
        const rc = i === 1 ? COLORS.cyan : secondary;
        elements.push(
          {
            id: makeId(prefix, "sync", i),
            type: "arrow",
            x: 960,
            y: 525,
            width: 0,
            height: 0,
            points: [[0, 0], [Math.round((cx - 960) * 0.45), 70], [cx - 960, 130]],
            curved: true,
            edgeLabel: "SYNC",
            stroke: rc,
            strokeWidth: 3.2,
            animated: true,
            pulseCount: 2,
            pulseStyle: "beam",
            glow: true,
            order: next(),
          },
          {
            id: makeId(prefix, "rep", i),
            type: "path",
            x: cx - 125,
            y: 670,
            width: 250,
            height: 195,
            viewBox: [0, 0, 200, 150],
            stroke: rc,
            glow: true,
            sketchiness: 0.1,
            paths: [
              {
                d: "M 22 34 A 78 20 0 1 0 178 34 A 78 20 0 1 0 22 34 Z",
                stroke: rc,
                fillStyle: "gradient",
                gradientTo: COLORS.dark,
                strokeWidth: 3,
                closed: true,
              },
              {
                d: "M 22 34 L 22 116 A 78 20 0 0 0 178 116 L 178 34",
                stroke: rc,
                fillStyle: "glass",
                strokeWidth: 2.8,
              },
            ],
            label: lbl,
            fontSize: 22,
            order: next(),
          }
        );
      });
      return { elements, suggestedVisualStyle: "blueprint", notes: "3D SVG cylinder database cluster with animated sync arcs" };
    }

    case "rocket-trajectory": {
      const milestones = Array.isArray(options.milestones) && options.milestones.length >= 2
        ? options.milestones.slice(0, 3)
        : ["LOCAL", "SCALE", "LIVE"];
      const targetLabel = options.targetLabel || "LAUNCH";
      elements.push(
        {
          id: makeId(prefix, "bg"),
          type: "backdrop",
          backdropKind: "horizon",
          x: 96,
          y: 260,
          width: 1728,
          height: 730,
          stroke: secondary,
          secondaryColor: accent,
          intensity: 0.92,
          animated: true,
          order: 1,
        },
        {
          id: makeId(prefix, "arc"),
          type: "path",
          x: 160,
          y: 300,
          width: 1520,
          height: 580,
          viewBox: [0, 0, 1000, 380],
          d: "M 30 355 C 280 340, 620 220, 910 38",
          stroke: accent,
          strokeWidth: 5,
          glow: true,
          animated: true,
          pulseCount: 3,
          pulseStyle: "beam",
          sketchiness: 0.06,
          order: next(),
        },
        // Detailed SVG Rocket silhouette angled toward top-right target
        {
          id: makeId(prefix, "rocket"),
          type: "path",
          x: 1320,
          y: 245,
          width: 240,
          height: 240,
          viewBox: [0, 0, 140, 140],
          stroke: COLORS.chalk,
          glow: true,
          pulseGlow: true,
          sketchiness: 0.08,
          paths: [
            // Body
            {
              d: "M 118 22 C 92 24 66 44 48 70 L 70 92 C 96 74 116 48 118 22 Z",
              stroke: COLORS.chalk,
              fillStyle: "gradient",
              gradientTo: accent,
              strokeWidth: 3.4,
              closed: true,
            },
            // Fins
            {
              d: "M 54 64 L 26 68 L 44 84 Z",
              stroke: secondary,
              fill: secondary,
              fillStyle: "solid",
              closed: true,
            },
            {
              d: "M 76 86 L 72 114 L 56 96 Z",
              stroke: secondary,
              fill: secondary,
              fillStyle: "solid",
              closed: true,
            },
            // Porthole
            {
              d: "M 82 50 A 9 9 0 1 0 98 50 A 9 9 0 1 0 82 50 Z",
              stroke: COLORS.cyan,
              fill: COLORS.dark,
              fillStyle: "solid",
              strokeWidth: 2.6,
              closed: true,
            },
            // Glowing exhaust flame
            {
              d: "M 48 76 C 32 92 22 106 12 126 C 32 118 46 108 62 92 Z",
              stroke: COLORS.amber,
              fill: COLORS.coral,
              fillStyle: "gradient",
              gradientTo: COLORS.amber,
              strokeWidth: 2.4,
              glow: true,
              closed: true,
            },
          ],
          order: next(),
        },
        {
          id: makeId(prefix, "target"),
          type: "badge",
          x: 1525,
          y: 235,
          width: 240,
          height: 54,
          stroke: accent,
          fill: COLORS.dark,
          text: targetLabel,
          textColor: accent,
          fontSize: 22,
          fontFamily: "mono",
          glow: true,
          order: next(),
        }
      );
      const pts = [[310, 818], [760, 695], [1160, 495]];
      milestones.forEach((lbl, i) => {
        const [mx, my] = pts[i];
        const mc = i === 0 ? COLORS.cyan : i === 1 ? COLORS.amber : accent;
        elements.push(
          {
            id: makeId(prefix, "ring", i),
            type: "ellipse",
            x: mx - 24,
            y: my - 24,
            width: 48,
            height: 48,
            stroke: mc,
            fillStyle: "solid",
            fill: COLORS.dark,
            strokeWidth: 3.4,
            glow: true,
            order: next(),
          },
          {
            id: makeId(prefix, "mb", i),
            type: "badge",
            x: mx - 88,
            y: my + 44,
            width: 176,
            height: 44,
            stroke: mc,
            fill: COLORS.dark,
            text: lbl,
            textColor: mc,
            fontSize: 18,
            fontFamily: "mono",
            order: next(),
          }
        );
      });
      return { elements, suggestedVisualStyle: "neon-hud", notes: "Horizon perspective grid + SVG rocket + glowing launch trajectory" };
    }

    case "git-branch-tree": {
      const mainLabel = options.mainLabel || "MAIN";
      const branchLabel = options.branchLabel || "FEATURE";
      const mergeLabel = options.mergeLabel || "MERGE";
      elements.push(
        {
          id: makeId(prefix, "bg"),
          type: "backdrop",
          backdropKind: "dot-grid",
          x: 96,
          y: 205,
          width: 1728,
          height: 785,
          stroke: secondary,
          intensity: 0.72,
          fadeEdge: true,
          order: 1,
        },
        // Main line
        {
          id: makeId(prefix, "main"),
          type: "arrow",
          x: 240,
          y: 430,
          width: 1420,
          height: 0,
          points: [[0, 0], [1420, 0]],
          stroke: accent,
          strokeWidth: 4.6,
          animated: true,
          pulseCount: 2,
          pulseStyle: "beam",
          glow: true,
          order: next(),
        },
        // Fork curve down
        {
          id: makeId(prefix, "fork"),
          type: "path",
          x: 520,
          y: 420,
          width: 780,
          height: 290,
          viewBox: [0, 0, 780, 290],
          d: "M 10 10 C 110 10, 110 265, 220 265 L 540 265 C 650 265, 650 10, 770 10",
          stroke: secondary,
          strokeWidth: 4.2,
          glow: true,
          animated: true,
          pulseCount: 2,
          pulseStyle: "chevron",
          sketchiness: 0.06,
          order: next(),
        },
        // Main commit nodes
        ...[300, 530, 960, 1290, 1560].map((cx, i) => ({
          id: makeId(prefix, "mc", i),
          type: "ellipse",
          x: cx - 30,
          y: 400,
          width: 60,
          height: 60,
          stroke: i === 4 ? COLORS.amber : accent,
          fill: COLORS.dark,
          fillStyle: "solid",
          strokeWidth: 3.6,
          glow: true,
          pulseGlow: i === 4,
          order: next(),
        })),
        // Feature branch commit nodes
        ...[760, 1020].map((cx, i) => ({
          id: makeId(prefix, "fc", i),
          type: "ellipse",
          x: cx - 28,
          y: 657,
          width: 56,
          height: 56,
          stroke: secondary,
          fillStyle: "gradient",
          gradientTo: COLORS.dark,
          strokeWidth: 3.4,
          glow: true,
          order: next(),
        })),
        {
          id: makeId(prefix, "mlbl"),
          type: "badge",
          x: 150,
          y: 320,
          width: 210,
          height: 48,
          stroke: accent,
          fill: COLORS.dark,
          text: mainLabel,
          textColor: accent,
          fontSize: 20,
          fontFamily: "mono",
          order: next(),
        },
        {
          id: makeId(prefix, "blbl"),
          type: "badge",
          x: 780,
          y: 750,
          width: 230,
          height: 48,
          stroke: secondary,
          fill: COLORS.dark,
          text: branchLabel,
          textColor: secondary,
          fontSize: 20,
          fontFamily: "mono",
          order: next(),
        },
        {
          id: makeId(prefix, "head"),
          type: "badge",
          x: 1450,
          y: 300,
          width: 220,
          height: 52,
          stroke: COLORS.amber,
          fill: COLORS.dark,
          text: mergeLabel,
          textColor: COLORS.amber,
          fontSize: 21,
          fontFamily: "mono",
          glow: true,
          order: next(),
        }
      );
      return { elements, suggestedVisualStyle: "cyber-chalk", notes: "Branching commit DAG with smooth curved fork/merge path" };
    }

    case "magnifying-lens": {
      const lensLabel = options.lensLabel || "ROOT CAUSE";
      const calloutTitle = options.calloutTitle || "KEY INSIGHT";
      const calloutSub = options.calloutSub || "Zoomed mechanism";
      elements.push(
        {
          id: makeId(prefix, "bg"),
          type: "backdrop",
          backdropKind: "circuit-mesh",
          x: 96,
          y: 205,
          width: 1728,
          height: 785,
          stroke: secondary,
          secondaryColor: accent,
          intensity: 0.78,
          animated: true,
          order: 1,
        },
        {
          id: makeId(prefix, "glow"),
          type: "backdrop",
          backdropKind: "radial-glow",
          x: 240,
          y: 215,
          width: 780,
          height: 740,
          stroke: accent,
          secondaryColor: COLORS.cyan,
          intensity: 0.8,
          pulseGlow: true,
          order: 0,
        },
        {
          id: makeId(prefix, "lens"),
          type: "path",
          x: 280,
          y: 250,
          width: 620,
          height: 620,
          viewBox: [0, 0, 240, 240],
          stroke: accent,
          glow: true,
          sketchiness: 0.08,
          paths: [
            // Outer glass ring
            {
              d: "M 22 98 A 76 76 0 1 0 174 98 A 76 76 0 1 0 22 98 Z",
              stroke: accent,
              fillStyle: "glass",
              strokeWidth: 5,
              glow: true,
              closed: true,
            },
            // Inner crosshair highlight
            {
              d: "M 48 98 L 148 98 M 98 48 L 98 148",
              stroke: COLORS.cyan,
              strokeWidth: 1.6,
              dashed: true,
            },
            // Glass specular arc
            {
              d: "M 54 64 A 52 52 0 0 1 118 48",
              stroke: COLORS.chalk,
              strokeWidth: 3.4,
              opacity: 0.75,
            },
            // Handle
            {
              d: "M 152 152 L 216 216",
              stroke: COLORS.amber,
              strokeWidth: 10,
              glow: true,
            },
          ],
          order: next(),
        },
        {
          id: makeId(prefix, "inner"),
          type: "badge",
          x: 425,
          y: 472,
          width: 245,
          height: 54,
          stroke: COLORS.amber,
          fill: COLORS.dark,
          text: lensLabel,
          textColor: COLORS.amber,
          fontSize: 20,
          fontFamily: "mono",
          glow: true,
          order: next(),
        },
        {
          id: makeId(prefix, "lead"),
          type: "arrow",
          x: 780,
          y: 499,
          width: 280,
          height: 0,
          points: [[0, 0], [280, 0]],
          stroke: accent,
          strokeWidth: 3.8,
          animated: true,
          pulseCount: 2,
          pulseStyle: "beam",
          glow: true,
          order: next(),
        },
        {
          id: makeId(prefix, "card"),
          type: "rect",
          x: 1085,
          y: 350,
          width: 680,
          height: 300,
          stroke: accent,
          fillStyle: "gradient",
          gradientTo: COLORS.dark,
          cornerStyle: "brackets",
          depth: 18,
          icon: "target",
          iconPlacement: "top",
          iconScale: 1.25,
          label: calloutTitle,
          sublabel: calloutSub,
          fontSize: 34,
          glow: true,
          order: next(),
        }
      );
      return { elements, suggestedVisualStyle: "blueprint", notes: "Oversized SVG optical lens hovering over circuit mesh" };
    }

    default:
      throw new Error(
        `Unknown schematic "${kind}". Available: ${SCHEMATIC_CATALOG.map((s) => s.id).join(", ")}`
      );
  }
}
