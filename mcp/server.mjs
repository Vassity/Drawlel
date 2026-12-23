#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const VIDEOS_ROOT = process.env.DRAWLEL_VIDEOS_DIR
  ? path.resolve(process.env.DRAWLEL_VIDEOS_DIR)
  : path.join(PROJECT_ROOT, "videos");
const DRAWLEL_URL = (process.env.DRAWLEL_URL || "http://127.0.0.1:3777").replace(/\/+$/, "");

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
const FRAME_W = 1920;
const FRAME_H = 1080;
const FRAME_GAP = 680;
const STRIDE_Y = FRAME_H + FRAME_GAP;
const BG = "#050806";

const PALETTE = {
  chalk: { stroke: "#f4f7f5", fill: "rgba(244, 247, 245, 0.14)" },
  green: { stroke: "#4ade80", fill: "rgba(74, 222, 128, 0.16)" },
  cyan: { stroke: "#56d4ff", fill: "rgba(86, 212, 255, 0.16)" },
  blue: { stroke: "#5b8cff", fill: "rgba(91, 140, 255, 0.18)" },
  emerald: { stroke: "#34e89e", fill: "rgba(52, 232, 158, 0.16)" },
  amber: { stroke: "#facc15", fill: "rgba(250, 204, 21, 0.16)" },
  coral: { stroke: "#fb6f7c", fill: "rgba(251, 111, 124, 0.18)" },
  rose: { stroke: "#fb6f7c", fill: "rgba(251, 111, 124, 0.18)" },
  violet: { stroke: "#c084fc", fill: "rgba(192, 132, 252, 0.17)" },
};

function assertSlug(slug) {
  if (!SLUG_RE.test(slug)) {
    throw new Error(`Invalid slug "${slug}". Use lowercase letters, numbers, and hyphens.`);
  }
  const dir = path.resolve(VIDEOS_ROOT, slug);
  if (path.dirname(dir) !== path.resolve(VIDEOS_ROOT)) {
    throw new Error("Invalid path.");
  }
  return dir;
}

async function readJson(filePath) {
  return JSON.parse(await fs.readFile(filePath, "utf8"));
}

async function atomicWriteJson(filePath, data) {
  const dir = path.dirname(filePath);
  const tmp = path.join(dir, `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`);
  await fs.writeFile(tmp, JSON.stringify(data, null, 2) + "\n", "utf8");
  await fs.rename(tmp, filePath);
}

async function notifyBrowser(slug, payload) {
  try {
    await fetch(`${DRAWLEL_URL}/api/videos/${encodeURIComponent(slug)}/command`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(1200),
    });
  } catch {
    // Server may not be open right now — disk write still succeeded
  }
}

async function loadBoardPair(slug) {
  const dir = assertSlug(slug);
  const [manifest, board] = await Promise.all([
    readJson(path.join(dir, "scenes.json")),
    readJson(path.join(dir, "board.drawlel.json")),
  ]);
  return { dir, manifest, board };
}

function textResult(obj) {
  return {
    content: [{ type: "text", text: JSON.stringify(obj, null, 2) }],
  };
}

function randId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

const elementSchema = z.object({
  id: z.string().optional(),
  type: z.enum([
    "rect",
    "ellipse",
    "diamond",
    "text",
    "arrow",
    "line",
    "stroke",
    "badge",
    "bar",
    "graph",
  ]),
  x: z.number().describe("X coordinate relative to the target frame's top-left corner (0..1920), unless absoluteCoords is true"),
  y: z.number().describe("Y coordinate relative to the target frame's top-left corner (0..1080), unless absoluteCoords is true"),
  width: z.number().default(240),
  height: z.number().default(80),
  stroke: z.string().optional(),
  fill: z.string().optional(),
  fillStyle: z.enum(["hachure", "cross-hatch", "solid", "none"]).optional(),
  strokeWidth: z.number().optional(),
  dashed: z.boolean().optional(),
  radius: z.number().optional(),
  opacity: z.number().optional(),
  order: z.number().optional(),
  text: z.string().optional(),
  label: z.string().optional(),
  sublabel: z.string().optional(),
  textColor: z.string().optional(),
  fontSize: z.number().optional(),
  fontFamily: z.enum(["chalk", "sans", "mono"]).optional(),
  align: z.enum(["left", "center", "right"]).optional(),
  bold: z.boolean().optional(),
  glow: z.boolean().optional(),
  underline: z.boolean().optional(),
  icon: z.enum([
    "cpu", "memory", "search", "bolt", "clock", "layers", "database",
    "shield", "rocket", "flame", "chart", "check", "loop", "code",
    "user", "spark", "globe", "lock", "brain", "gauge",
  ]).optional(),
  iconColor: z.string().optional(),
  points: z.array(z.tuple([z.number(), z.number()])).optional(),
  curved: z.boolean().optional(),
  edgeLabel: z.string().optional(),
  animated: z.boolean().optional(),
  head: z.enum(["arrow", "dot", "none"]).optional(),
  highlighter: z.boolean().optional(),
  ratio: z.number().optional(),
  trackFill: z.string().optional(),
  graphType: z.enum(["line", "area", "bars", "donut"]).optional(),
  graphSeries: z.array(z.object({
    name: z.string().optional(),
    color: z.string(),
    values: z.array(z.number()),
  })).optional(),
  graphLabels: z.array(z.string()).optional(),
  yUnit: z.string().optional(),
  showValues: z.boolean().optional(),
  highlightIndex: z.number().optional(),
  annotation: z.string().optional(),
  centerValue: z.string().optional(),
  centerLabel: z.string().optional(),
  donutSegments: z.array(z.object({
    label: z.string(),
    value: z.number(),
    color: z.string(),
  })).optional(),
  loopAnimation: z.boolean().optional(),
  animDurationMs: z.number().optional(),
});

const server = new McpServer({
  name: "drawlel-mcp",
  version: "1.0.0",
});

server.registerTool(
  "list_boards",
  {
    description: "List all Drawlel chalkboard presentations in videos/.",
    inputSchema: {},
  },
  async () => {
    let entries = [];
    try {
      entries = await fs.readdir(VIDEOS_ROOT, { withFileTypes: true });
    } catch {
      return textResult({ boards: [] });
    }
    const boards = [];
    for (const entry of entries) {
      if (!entry.isDirectory() || !SLUG_RE.test(entry.name)) continue;
      try {
        const { manifest, board } = await loadBoardPair(entry.name);
        boards.push({
          slug: entry.name,
          title: manifest.title,
          sceneCount: manifest.scenes?.length ?? 0,
          elementCount: board.elements?.length ?? 0,
          stageUrl: `${DRAWLEL_URL}/present/${entry.name}`,
          notesUrl: `${DRAWLEL_URL}/presenter/${entry.name}`,
        });
      } catch (err) {
        boards.push({ slug: entry.name, error: err.message });
      }
    }
    return textResult({ boards });
  }
);

server.registerTool(
  "create_board",
  {
    description: "Create a new Drawlel chalk presentation folder under videos/<slug>/.",
    inputSchema: {
      slug: z.string().describe("Lowercase hyphenated folder name"),
      title: z.string(),
      subtitle: z.string().optional(),
      dustMotes: z.boolean().optional(),
    },
  },
  async ({ slug, title, subtitle, dustMotes }) => {
    const dir = assertSlug(slug);
    await fs.mkdir(dir, { recursive: true });
    const now = new Date().toISOString();
    const manifest = {
      version: 1,
      slug,
      title,
      subtitle: subtitle ?? "",
      aspectRatio: "16:9",
      canvasBackground: BG,
      frameWidth: FRAME_W,
      frameHeight: FRAME_H,
      createdAt: now,
      updatedAt: now,
      scenes: [],
    };
    const board = {
      format: "drawlel-board",
      version: 1,
      background: BG,
      grainOpacity: 1,
      dustMotes: dustMotes ?? true,
      elements: [],
    };
    await Promise.all([
      atomicWriteJson(path.join(dir, "scenes.json"), manifest),
      atomicWriteJson(path.join(dir, "board.drawlel.json"), board),
    ]);
    await notifyBrowser(slug, { type: "board_updated", replay: false });
    return textResult({
      ok: true,
      slug,
      stageUrl: `${DRAWLEL_URL}/present/${slug}`,
      notesUrl: `${DRAWLEL_URL}/presenter/${slug}`,
    });
  }
);

server.registerTool(
  "get_board",
  {
    description: "Read a Drawlel board's scenes manifest and elements.",
    inputSchema: { slug: z.string() },
  },
  async ({ slug }) => {
    const { manifest, board } = await loadBoardPair(slug);
    return textResult({ manifest, board });
  }
);

server.registerTool(
  "add_scene",
  {
    description: "Add a new 16:9 (1920x1080) chalk scene frame and Presenter Notes to a Drawlel board. Keep title concise (1-4 words) and omit long subtitles so viewers watch the presenter.",
    inputSchema: {
      slug: z.string(),
      title: z.string(),
      subtitle: z.string().optional(),
      accent: z.enum(["chalk", "green", "cyan", "blue", "emerald", "amber", "coral", "rose", "violet"]).optional(),
      durationSec: z.number().optional(),
      hookLine: z.string(),
      talkingPoints: z.array(z.string()),
      mustHitNumbers: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
      visualCue: z.string().optional(),
    },
  },
  async ({ slug, title, subtitle, accent, durationSec, hookLine, talkingPoints, mustHitNumbers, visualCue }) => {
    const { dir, manifest, board } = await loadBoardPair(slug);
    const idx = manifest.scenes.length;
    const frameId = `frame-${String(idx + 1).padStart(2, "0")}`;
    const sceneId = `scene-${String(idx + 1).padStart(2, "0")}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32)}`;
    const x0 = 0;
    const y0 = idx * STRIDE_Y;
    const themeColor = PALETTE[accent ?? "green"].stroke;

    manifest.scenes.push({
      id: sceneId,
      frameId,
      title,
      durationSec: durationSec ?? 45,
      hookLine,
      talkingPoints,
      mustHitNumbers: mustHitNumbers ?? [],
      ...(visualCue ? { visualCue } : {}),
    });
    manifest.updatedAt = new Date().toISOString();

    board.elements.push(
      {
        id: frameId,
        type: "frame",
        frameId: null,
        x: x0,
        y: y0,
        width: FRAME_W,
        height: FRAME_H,
        stroke: "#1f2e26",
        name: `${String(idx + 1).padStart(2, "0")} — ${title}`,
      },
      {
        id: `${frameId}-pill`,
        type: "badge",
        frameId,
        x: x0 + 96,
        y: y0 + 78,
        width: 64,
        height: 64,
        stroke: themeColor,
        fill: themeColor,
        strokeWidth: 2,
        radius: 16,
        text: String(idx + 1),
        textColor: BG,
        fontSize: 32,
        fontFamily: "mono",
        order: 1,
      },
      {
        id: `${frameId}-title`,
        type: "text",
        frameId,
        x: x0 + 184,
        y: y0 + 80,
        width: 1560,
        height: 76,
        text: title.toUpperCase(),
        fontSize: 52,
        fontFamily: "chalk",
        textColor: "#f4f7f5",
        bold: true,
        underline: true,
        order: 2,
      }
    );

    if (subtitle) {
      board.elements.push({
        id: `${frameId}-sub`,
        type: "text",
        frameId,
        x: x0 + 184,
        y: y0 + 168,
        width: 1560,
        height: 44,
        text: subtitle,
        fontSize: 25,
        fontFamily: "sans",
        textColor: "#98a8a0",
        glow: false,
        order: 3,
      });
    }

    await Promise.all([
      atomicWriteJson(path.join(dir, "scenes.json"), manifest),
      atomicWriteJson(path.join(dir, "board.drawlel.json"), board),
    ]);
    await notifyBrowser(slug, { type: "board_updated", replay: true });
    return textResult({ ok: true, sceneIndex: idx, sceneId, frameId, frameOriginX: x0, frameOriginY: y0 });
  }
);

server.registerTool(
  "draw_elements",
  {
    description:
      "Draw chalk elements (rect, ellipse, diamond, text, arrow, line, badge, bar, stroke) onto a scene frame. Coordinates default to frame-local (0..1920, 0..1080) and immediately animate live in the browser! Keep canvas labels ultra-minimal (1-3 words, no sentences or bullet lists inside cards) and put spoken explanation in Presenter Notes.",
    inputSchema: {
      slug: z.string(),
      frameId: z.string(),
      elements: z.array(elementSchema),
      absoluteCoords: z.boolean().optional(),
      replay: z.boolean().optional(),
    },
  },
  async ({ slug, frameId, elements, absoluteCoords, replay }) => {
    const { dir, board } = await loadBoardPair(slug);
    const frameEl = board.elements.find((e) => e.id === frameId && e.type === "frame" && !e.isDeleted);
    if (!frameEl) {
      throw new Error(`Frame "${frameId}" not found in "${slug}".`);
    }
    const ox = absoluteCoords ? 0 : frameEl.x;
    const oy = absoluteCoords ? 0 : frameEl.y;
    const baseOrder = board.elements.filter((e) => e.frameId === frameId && !e.isDeleted).length;

    const addedIds = [];
    elements.forEach((raw, idx) => {
      const id = raw.id || randId(raw.type);
      const el = {
        ...raw,
        id,
        frameId,
        x: raw.x + ox,
        y: raw.y + oy,
        order: raw.order ?? baseOrder + idx + 1,
      };
      board.elements.push(el);
      addedIds.push(id);
    });

    await atomicWriteJson(path.join(dir, "board.drawlel.json"), board);
    await notifyBrowser(slug, { type: "board_updated", replay: replay ?? true });
    return textResult({ ok: true, frameId, addedCount: addedIds.length, addedIds });
  }
);

server.registerTool(
  "draw_diagram",
  {
    description:
      "Automatically draw a polished left-to-right animated chalk flow diagram (nodes + flowing glowing arrows + optional short takeaway label) inside a 16:9 scene frame. Use 1-3 word node titles and avoid sentences.",
    inputSchema: {
      slug: z.string(),
      frameId: z.string(),
      nodes: z.array(
        z.object({
          title: z.string(),
          sublabel: z.string().optional(),
          accent: z.enum(["chalk", "green", "cyan", "blue", "emerald", "amber", "coral", "rose", "violet"]).optional(),
          badge: z.string().optional(),
        })
      ).min(2).max(5),
      edgeLabels: z.array(z.string()).optional(),
      takeaway: z.string().optional(),
    },
  },
  async ({ slug, frameId, nodes, edgeLabels, takeaway }) => {
    const { dir, board } = await loadBoardPair(slug);
    const frameEl = board.elements.find((e) => e.id === frameId && e.type === "frame" && !e.isDeleted);
    if (!frameEl) {
      throw new Error(`Frame "${frameId}" not found in "${slug}".`);
    }

    const x0 = frameEl.x;
    const y0 = frameEl.y;
    const n = nodes.length;
    const marginX = 110;
    const usableW = FRAME_W - marginX * 2;
    const arrowGap = n >= 4 ? 74 : 110;
    const cardW = (usableW - arrowGap * (n - 1)) / n;
    const cardH = 360;
    const cardY = y0 + 360;

    let order = 10;
    nodes.forEach((node, i) => {
      const cx = x0 + marginX + i * (cardW + arrowGap);
      const pal = PALETTE[node.accent ?? (i === 0 ? "cyan" : i === n - 1 ? "emerald" : "amber")];
      board.elements.push({
        id: randId("diag-node"),
        type: "rect",
        frameId,
        x: cx,
        y: cardY,
        width: cardW,
        height: cardH,
        stroke: pal.stroke,
        fill: pal.fill,
        strokeWidth: 3.2,
        radius: 22,
        label: node.title,
        sublabel: node.sublabel,
        fontSize: n >= 4 ? 30 : 38,
        fontFamily: "chalk",
        textColor: "#f2f5f9",
        order: order++,
      });

      if (node.badge) {
        board.elements.push({
          id: randId("diag-badge"),
          type: "badge",
          frameId,
          x: cx + 28,
          y: cardY + cardH - 64,
          width: Math.max(150, cardW - 56),
          height: 40,
          stroke: pal.stroke,
          fill: "#0c1118",
          strokeWidth: 2,
          text: node.badge,
          textColor: pal.stroke,
          fontSize: 17,
          fontFamily: "mono",
          order: order++,
        });
      }

      if (i < n - 1) {
        const ax1 = cx + cardW + 14;
        const ax2 = cx + cardW + arrowGap - 14;
        const ay = cardY + cardH / 2;
        board.elements.push({
          id: randId("diag-arrow"),
          type: "arrow",
          frameId,
          x: ax1,
          y: ay,
          width: ax2 - ax1,
          height: 0,
          points: [[0, 0], [ax2 - ax1, 0]],
          stroke: pal.stroke,
          strokeWidth: 4.5,
          animated: true,
          head: "arrow",
          order: order++,
        });

        const eLabel = edgeLabels?.[i];
        if (eLabel) {
          board.elements.push({
            id: randId("diag-elbl"),
            type: "text",
            frameId,
            x: ax1 - 24,
            y: ay - 46,
            width: arrowGap + 20,
            height: 30,
            text: eLabel,
            fontSize: 18,
            fontFamily: "mono",
            textColor: "#98a6b8",
            align: "center",
            order: order++,
          });
        }
      }
    });

    if (takeaway) {
      board.elements.push({
        id: randId("diag-takeaway"),
        type: "rect",
        frameId,
        x: x0 + marginX,
        y: y0 + 830,
        width: usableW,
        height: 112,
        stroke: PALETTE.green.stroke,
        fillStyle: "hachure",
        strokeWidth: 2.5,
        radius: 18,
        label: takeaway,
        fontSize: 28,
        fontFamily: "mono",
        textColor: "#f4f7f5",
        align: "center",
        order: order++,
      });
    }

    await atomicWriteJson(path.join(dir, "board.drawlel.json"), board);
    await notifyBrowser(slug, { type: "board_updated", replay: true });
    return textResult({ ok: true, frameId, nodesDrawn: n });
  }
);

server.registerTool(
  "update_scene_notes",
  {
    description: "Update Presenter Notes (hookLine, talkingPoints, mustHitNumbers, visualCue) for a scene.",
    inputSchema: {
      slug: z.string(),
      sceneIndex: z.number().int().min(0),
      hookLine: z.string().optional(),
      talkingPoints: z.array(z.string()).optional(),
      mustHitNumbers: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
      visualCue: z.string().optional(),
    },
  },
  async ({ slug, sceneIndex, hookLine, talkingPoints, mustHitNumbers, visualCue }) => {
    const { dir, manifest } = await loadBoardPair(slug);
    const scene = manifest.scenes[sceneIndex];
    if (!scene) throw new Error(`Scene index ${sceneIndex} out of bounds.`);
    if (hookLine !== undefined) scene.hookLine = hookLine;
    if (talkingPoints !== undefined) scene.talkingPoints = talkingPoints;
    if (mustHitNumbers !== undefined) scene.mustHitNumbers = mustHitNumbers;
    if (visualCue !== undefined) scene.visualCue = visualCue;
    manifest.updatedAt = new Date().toISOString();
    await atomicWriteJson(path.join(dir, "scenes.json"), manifest);
    await notifyBrowser(slug, { type: "board_updated", replay: false });
    return textResult({ ok: true, scene });
  }
);

server.registerTool(
  "clear_scene",
  {
    description: "Clear drawn elements inside a scene frame (keeping the frame itself).",
    inputSchema: { slug: z.string(), frameId: z.string() },
  },
  async ({ slug, frameId }) => {
    const { dir, board } = await loadBoardPair(slug);
    const before = board.elements.length;
    board.elements = board.elements.filter((el) => el.frameId !== frameId);
    await atomicWriteJson(path.join(dir, "board.drawlel.json"), board);
    await notifyBrowser(slug, { type: "board_updated", replay: false });
    return textResult({ ok: true, removedCount: before - board.elements.length });
  }
);

server.registerTool(
  "delete_element",
  {
    description: "Delete a single element by id from a Drawlel board.",
    inputSchema: { slug: z.string(), elementId: z.string() },
  },
  async ({ slug, elementId }) => {
    const { dir, board } = await loadBoardPair(slug);
    const before = board.elements.length;
    board.elements = board.elements.filter((el) => el.id !== elementId);
    await atomicWriteJson(path.join(dir, "board.drawlel.json"), board);
    await notifyBrowser(slug, { type: "board_updated", replay: false });
    return textResult({ ok: true, deleted: before !== board.elements.length });
  }
);

server.registerTool(
  "set_active_scene",
  {
    description: "Smoothly glide the open browser Stage camera and Presenter Notes to a specific scene index.",
    inputSchema: { slug: z.string(), sceneIndex: z.number().int().min(0) },
  },
  async ({ slug, sceneIndex }) => {
    await notifyBrowser(slug, { type: "scene_changed", sceneIndex });
    return textResult({ ok: true, slug, sceneIndex });
  }
);

server.registerTool(
  "replay_animation",
  {
    description: "Trigger the progressive chalk draw-on replay animation live in the open browser.",
    inputSchema: { slug: z.string(), sceneIndex: z.number().int().min(0).optional() },
  },
  async ({ slug, sceneIndex }) => {
    await notifyBrowser(slug, { type: "replay_animation", sceneIndex });
    return textResult({ ok: true, slug, sceneIndex });
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
