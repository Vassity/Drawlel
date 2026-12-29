#!/usr/bin/env node
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  VALID_BACKDROP_KINDS,
  VALID_CORNER_STYLES,
  VALID_FILL_STYLES,
  VALID_ICON_NAMES,
  VALID_PULSE_STYLES,
  VALID_VISUAL_STYLES,
} from "../src/lib/richness.mjs";
import { validateSvgPath } from "../src/lib/svgPath.mjs";
import { isValidSlug } from "../src/lib/validateCore.mjs";
import { buildSchematic, SCHEMATIC_CATALOG } from "./schematics.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const VIDEOS_ROOT = process.env.DRAWLEL_VIDEOS_DIR
  ? path.resolve(process.env.DRAWLEL_VIDEOS_DIR)
  : path.join(PROJECT_ROOT, "videos");
const DRAWLEL_URL = (process.env.DRAWLEL_URL || "http://127.0.0.1:3777").replace(/\/+$/, "");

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
  if (!isValidSlug(slug)) {
    throw new Error(`Invalid slug "${slug}". Use lowercase letters, numbers, and hyphens.`);
  }
  const dir = path.resolve(VIDEOS_ROOT, slug);
  if (path.dirname(dir) !== path.resolve(VIDEOS_ROOT)) {
    throw new Error("Invalid path.");
  }
  return dir;
}

async function assertExistingBoardDir(slug) {
  const dir = assertSlug(slug);
  const [realRoot, realDir] = await Promise.all([
    fs.realpath(path.resolve(VIDEOS_ROOT)),
    fs.realpath(dir),
  ]);
  if (path.dirname(realDir) !== realRoot) {
    throw new Error("Invalid path: symlink escapes videos directory.");
  }
  return realDir;
}

async function readJson(filePath) {
  return JSON.parse(await fs.readFile(filePath, "utf8"));
}

async function atomicWriteJson(filePath, data) {
  const dir = path.dirname(filePath);
  const tmp = path.join(
    dir,
    `.${path.basename(filePath)}.${process.pid}.${crypto.randomUUID()}.tmp`
  );
  try {
    await fs.writeFile(tmp, JSON.stringify(data, null, 2) + "\n", "utf8");
    await fs.rename(tmp, filePath);
  } catch (err) {
    await fs.unlink(tmp).catch(() => {});
    throw err;
  }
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
  const dir = await assertExistingBoardDir(slug);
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
    "path",
    "backdrop",
  ]),
  x: z.number().describe("X coordinate relative to the target frame's top-left corner (0..1920), unless absoluteCoords is true"),
  y: z.number().describe("Y coordinate relative to the target frame's top-left corner (0..1080), unless absoluteCoords is true"),
  width: z.number().default(240),
  height: z.number().default(80),
  stroke: z.string().optional(),
  fill: z.string().optional(),
  fillStyle: z.enum(VALID_FILL_STYLES).optional(),
  gradientTo: z.string().optional(),
  cornerStyle: z.enum(VALID_CORNER_STYLES).optional(),
  sketchiness: z.number().min(0).max(1.5).optional(),
  depth: z.number().min(0).max(48).optional(),
  accentBar: z.enum(["top", "left", "none"]).optional(),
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
  glowColor: z.string().optional(),
  glowIntensity: z.number().min(0.2).max(2).optional(),
  pulseGlow: z.boolean().optional(),
  underline: z.boolean().optional(),
  icon: z.enum(VALID_ICON_NAMES).optional(),
  iconColor: z.string().optional(),
  iconPlacement: z.enum(["left", "top", "center"]).optional(),
  iconScale: z.number().min(0.4).max(2.5).optional(),
  points: z.array(z.tuple([z.number(), z.number()])).optional(),
  curved: z.boolean().optional(),
  edgeLabel: z.string().optional(),
  animated: z.boolean().optional(),
  pulseCount: z.number().int().min(1).max(5).optional(),
  pulseStyle: z.enum(VALID_PULSE_STYLES).optional(),
  pulseSpeedMs: z.number().min(900).max(12000).optional(),
  head: z.enum(["arrow", "dot", "none"]).optional(),
  highlighter: z.boolean().optional(),
  d: z.string().optional(),
  paths: z.array(z.object({
    d: z.string(),
    stroke: z.string().optional(),
    fill: z.string().optional(),
    fillStyle: z.enum(VALID_FILL_STYLES).optional(),
    gradientTo: z.string().optional(),
    strokeWidth: z.number().optional(),
    dashed: z.boolean().optional(),
    opacity: z.number().optional(),
    glow: z.boolean().optional(),
    glowColor: z.string().optional(),
    closed: z.boolean().optional(),
    animated: z.boolean().optional(),
    pulseCount: z.number().int().min(1).max(5).optional(),
    pulseStyle: z.enum(VALID_PULSE_STYLES).optional(),
  })).optional(),
  viewBox: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
  closed: z.boolean().optional(),
  backdropKind: z.enum(VALID_BACKDROP_KINDS).optional(),
  secondaryColor: z.string().optional(),
  intensity: z.number().min(0.08).max(1.5).optional(),
  gridSize: z.number().min(20).max(120).optional(),
  rings: z.number().int().min(2).max(7).optional(),
  fadeEdge: z.boolean().optional(),
  speed: z.number().min(0.1).max(3).optional(),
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
      if ((!entry.isDirectory() && !entry.isSymbolicLink()) || !isValidSlug(entry.name)) {
        continue;
      }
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
    description: "Create a new Drawlel chalk presentation folder under videos/<slug>/. Defaults to futuristic cyber-chalk visualStyle.",
    inputSchema: {
      slug: z.string().describe("Lowercase hyphenated folder name"),
      title: z.string(),
      subtitle: z.string().optional(),
      visualStyle: z.enum(VALID_VISUAL_STYLES).optional(),
      dustMotes: z.boolean().optional(),
    },
  },
  async ({ slug, title, subtitle, visualStyle, dustMotes }) => {
    const dir = assertSlug(slug);
    await fs.mkdir(VIDEOS_ROOT, { recursive: true });
    try {
      await fs.mkdir(dir, { recursive: false });
    } catch (err) {
      if (err?.code === "EEXIST") {
        throw new Error(`Board "${slug}" already exists.`);
      }
      throw err;
    }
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
      visualStyle: visualStyle ?? "cyber-chalk",
      grainOpacity: 1,
      dustMotes: dustMotes ?? true,
      elements: [],
    };
    try {
      await Promise.all([
        atomicWriteJson(path.join(dir, "scenes.json"), manifest),
        atomicWriteJson(path.join(dir, "board.drawlel.json"), board),
      ]);
    } catch (err) {
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
      throw err;
    }
    await notifyBrowser(slug, { type: "board_updated", replay: false });
    return textResult({
      ok: true,
      slug,
      visualStyle: board.visualStyle,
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
      backdrop: z.enum(VALID_BACKDROP_KINDS).optional(),
      durationSec: z.number().optional(),
      hookLine: z.string(),
      talkingPoints: z.array(z.string()),
      mustHitNumbers: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
      visualCue: z.string().optional(),
    },
  },
  async ({ slug, title, subtitle, accent, backdrop, durationSec, hookLine, talkingPoints, mustHitNumbers, visualCue }) => {
    const { dir, manifest, board } = await loadBoardPair(slug);
    const idx = manifest.scenes.length;
    let maxFrameNum = 0;
    for (const el of board.elements) {
      const m = el?.type === "frame" && typeof el.id === "string"
        ? el.id.match(/^frame-(\d+)$/)
        : null;
      if (m) maxFrameNum = Math.max(maxFrameNum, Number.parseInt(m[1], 10));
    }
    const nextNum = Math.max(idx + 1, maxFrameNum + 1);
    const frameId = `frame-${String(nextNum).padStart(2, "0")}`;
    const titleSlug =
      title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) ||
      "scene";
    const sceneId = `scene-${String(nextNum).padStart(2, "0")}-${titleSlug}`;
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

    if (backdrop) {
      board.elements.push({
        id: `${frameId}-bg`,
        type: "backdrop",
        frameId,
        x: x0 + 48,
        y: y0 + 180,
        width: FRAME_W - 96,
        height: FRAME_H - 220,
        backdropKind: backdrop,
        stroke: themeColor,
        secondaryColor: PALETTE.blue.stroke,
        intensity: 0.72,
        animated: true,
        order: 0,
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
      if (raw.type === "path") {
        const list =
          Array.isArray(raw.paths) && raw.paths.length > 0
            ? raw.paths.map((p) => p.d)
            : raw.d
              ? [raw.d]
              : [];
        if (list.length === 0) {
          throw new Error(`Path element at index ${idx} requires non-empty \`d\` or \`paths\`.`);
        }
        for (const dStr of list) {
          const res = validateSvgPath(dStr);
          if (!res.valid) {
            throw new Error(`Invalid SVG path at index ${idx}: ${res.errors.join("; ")}`);
          }
        }
      }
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
    const isModern = board.visualStyle && board.visualStyle !== "chalk";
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
        fillStyle: isModern ? "glass" : "hachure",
        ...(isModern
          ? {
              cornerStyle: "chamfer",
              depth: 16,
              accentBar: "top",
              glow: true,
            }
          : {}),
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
          ...(isModern ? { pulseCount: 2, pulseStyle: "beam", glow: true } : {}),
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
  "set_board_style",
  {
    description: "Switch a board's visualStyle (chalk, cyber-chalk, blueprint, neon-hud), background, grainOpacity, or dustMotes live.",
    inputSchema: {
      slug: z.string(),
      visualStyle: z.enum(VALID_VISUAL_STYLES).optional(),
      background: z.string().optional(),
      grainOpacity: z.number().min(0).max(1).optional(),
      dustMotes: z.boolean().optional(),
    },
  },
  async ({ slug, visualStyle, background, grainOpacity, dustMotes }) => {
    const { dir, board } = await loadBoardPair(slug);
    if (visualStyle !== undefined) board.visualStyle = visualStyle;
    if (background !== undefined) board.background = background;
    if (grainOpacity !== undefined) board.grainOpacity = grainOpacity;
    if (dustMotes !== undefined) board.dustMotes = dustMotes;
    await atomicWriteJson(path.join(dir, "board.drawlel.json"), board);
    await notifyBrowser(slug, { type: "board_updated", replay: false });
    return textResult({
      ok: true,
      slug,
      visualStyle: board.visualStyle ?? "chalk",
      background: board.background,
      dustMotes: board.dustMotes,
    });
  }
);

server.registerTool(
  "draw_backdrop",
  {
    description: "Place an atmospheric/HUD backdrop layer (radial-glow, dot-grid, blueprint-grid, iso-grid, orbit-rings, radar, horizon, vignette, waveform, circuit-mesh) behind a scene frame.",
    inputSchema: {
      slug: z.string(),
      frameId: z.string(),
      backdropKind: z.enum(VALID_BACKDROP_KINDS),
      x: z.number().default(96),
      y: z.number().default(205),
      width: z.number().default(1728),
      height: z.number().default(785),
      stroke: z.string().optional(),
      secondaryColor: z.string().optional(),
      intensity: z.number().min(0.08).max(1.5).optional(),
      gridSize: z.number().min(20).max(120).optional(),
      rings: z.number().int().min(2).max(7).optional(),
      fadeEdge: z.boolean().optional(),
      animated: z.boolean().optional(),
      pulseGlow: z.boolean().optional(),
      speed: z.number().min(0.1).max(3).optional(),
    },
  },
  async ({ slug, frameId, backdropKind, x, y, width, height, stroke, secondaryColor, intensity, gridSize, rings, fadeEdge, animated, pulseGlow, speed }) => {
    const { dir, board } = await loadBoardPair(slug);
    const frameEl = board.elements.find((e) => e.id === frameId && e.type === "frame" && !e.isDeleted);
    if (!frameEl) throw new Error(`Frame "${frameId}" not found in "${slug}".`);
    const id = randId("bg");
    board.elements.push({
      id,
      type: "backdrop",
      frameId,
      x: frameEl.x + x,
      y: frameEl.y + y,
      width,
      height,
      backdropKind,
      stroke: stroke ?? PALETTE.green.stroke,
      secondaryColor: secondaryColor ?? PALETTE.blue.stroke,
      intensity: intensity ?? 0.78,
      gridSize,
      rings,
      fadeEdge: fadeEdge ?? true,
      animated: animated ?? true,
      pulseGlow,
      speed,
      order: 0,
    });
    await atomicWriteJson(path.join(dir, "board.drawlel.json"), board);
    await notifyBrowser(slug, { type: "board_updated", replay: false });
    return textResult({ ok: true, id, frameId, backdropKind });
  }
);

server.registerTool(
  "draw_path_art",
  {
    description: "Draw custom single- or multi-layer SVG vector artwork (`d` or `paths[]`) onto a scene frame with normalized viewBox scaling, fills (hachure/gradient/glass/solid), neon glow, and animated signal pulses.",
    inputSchema: {
      slug: z.string(),
      frameId: z.string(),
      id: z.string().optional(),
      x: z.number(),
      y: z.number(),
      width: z.number(),
      height: z.number(),
      viewBox: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
      d: z.string().optional(),
      paths: z.array(z.object({
        d: z.string(),
        stroke: z.string().optional(),
        fill: z.string().optional(),
        fillStyle: z.enum(VALID_FILL_STYLES).optional(),
        gradientTo: z.string().optional(),
        strokeWidth: z.number().optional(),
        dashed: z.boolean().optional(),
        opacity: z.number().optional(),
        glow: z.boolean().optional(),
        glowColor: z.string().optional(),
        closed: z.boolean().optional(),
        animated: z.boolean().optional(),
        pulseCount: z.number().int().min(1).max(5).optional(),
        pulseStyle: z.enum(VALID_PULSE_STYLES).optional(),
      })).optional(),
      stroke: z.string().optional(),
      fill: z.string().optional(),
      fillStyle: z.enum(VALID_FILL_STYLES).optional(),
      gradientTo: z.string().optional(),
      strokeWidth: z.number().optional(),
      glow: z.boolean().optional(),
      pulseGlow: z.boolean().optional(),
      sketchiness: z.number().min(0).max(1.5).optional(),
      animated: z.boolean().optional(),
      pulseCount: z.number().int().min(1).max(5).optional(),
      pulseStyle: z.enum(VALID_PULSE_STYLES).optional(),
      label: z.string().optional(),
      fontSize: z.number().optional(),
      replay: z.boolean().optional(),
    },
  },
  async ({ slug, frameId, id, x, y, width, height, viewBox, d, paths, stroke, fill, fillStyle, gradientTo, strokeWidth, glow, pulseGlow, sketchiness, animated, pulseCount, pulseStyle, label, fontSize, replay }) => {
    const checkList = paths && paths.length > 0 ? paths.map((p) => p.d) : d ? [d] : [];
    if (checkList.length === 0) throw new Error("Provide either `d` or non-empty `paths`.");
    for (const dStr of checkList) {
      const res = validateSvgPath(dStr);
      if (!res.valid) throw new Error(`Invalid SVG path: ${res.errors.join("; ")}`);
    }
    const { dir, board } = await loadBoardPair(slug);
    const frameEl = board.elements.find((e) => e.id === frameId && e.type === "frame" && !e.isDeleted);
    if (!frameEl) throw new Error(`Frame "${frameId}" not found in "${slug}".`);
    const baseOrder = board.elements.filter((e) => e.frameId === frameId && !e.isDeleted).length;
    const elId = id || randId("art");
    board.elements.push({
      id: elId,
      type: "path",
      frameId,
      x: frameEl.x + x,
      y: frameEl.y + y,
      width,
      height,
      viewBox,
      d,
      paths,
      stroke: stroke ?? PALETTE.green.stroke,
      fill,
      fillStyle,
      gradientTo,
      strokeWidth: strokeWidth ?? 3.2,
      glow: glow ?? true,
      pulseGlow,
      sketchiness,
      animated,
      pulseCount,
      pulseStyle,
      label,
      fontSize,
      order: baseOrder + 1,
    });
    await atomicWriteJson(path.join(dir, "board.drawlel.json"), board);
    await notifyBrowser(slug, { type: "board_updated", replay: replay ?? true });
    return textResult({ ok: true, id: elId, frameId, layers: checkList.length });
  }
);

server.registerTool(
  "list_schematics",
  {
    description: "List all 18 built-in futuristic multi-layer procedural schematics with recommended use cases and optional parameters.",
    inputSchema: {},
  },
  async () => textResult({ count: SCHEMATIC_CATALOG.length, schematics: SCHEMATIC_CATALOG })
);

server.registerTool(
  "draw_schematic",
  {
    description: "Instantiate one of the 18 detailed multi-layer futuristic schematics (hub-orbit, isometric-stack, neural-network, terminal-window, browser-frame, radar-scan, gpu-memory-wall, pipeline-foundry, waveform-scope, vault-shield, funnel-filter, pyramid-tiers, timeline-track, vs-arena, database-cluster, rocket-trajectory, git-branch-tree, magnifying-lens) as editable Drawlel elements inside a frame.",
    inputSchema: {
      slug: z.string(),
      frameId: z.string(),
      kind: z.string().describe("Schematic ID from list_schematics"),
      options: z.record(z.string(), z.unknown()).optional(),
      applySuggestedStyle: z.boolean().optional(),
      replay: z.boolean().optional(),
    },
  },
  async ({ slug, frameId, kind, options, applySuggestedStyle, replay }) => {
    const { dir, board } = await loadBoardPair(slug);
    const frameEl = board.elements.find((e) => e.id === frameId && e.type === "frame" && !e.isDeleted);
    if (!frameEl) throw new Error(`Frame "${frameId}" not found in "${slug}".`);
    const built = buildSchematic(kind, { ...(options ?? {}), prefix: `${frameId}-${kind}` });
    const placed = built.elements.map((el) => ({
      ...el,
      frameId,
      x: el.x + frameEl.x,
      y: el.y + frameEl.y,
    }));
    board.elements.push(...placed);
    if (applySuggestedStyle && !board.visualStyle) {
      board.visualStyle = built.suggestedVisualStyle;
    }
    await atomicWriteJson(path.join(dir, "board.drawlel.json"), board);
    await notifyBrowser(slug, { type: "board_updated", replay: replay ?? true });
    return textResult({
      ok: true,
      frameId,
      kind,
      addedCount: placed.length,
      suggestedVisualStyle: built.suggestedVisualStyle,
      notes: built.notes,
    });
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
