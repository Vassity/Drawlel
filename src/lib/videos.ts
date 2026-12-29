import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {
  DEFAULT_FRAME_GAP,
  DEFAULT_FRAME_HEIGHT,
  DEFAULT_FRAME_WIDTH,
  OBSIDIAN_THEME,
} from "./theme.ts";
import type {
  DrawlelBoardFile,
  DrawlelElement,
  LoadedVideo,
  VideoManifest,
  VideoSummary,
} from "./types.ts";
import {
  isBoardShape,
  isValidSlug,
  slugifyTitle,
  validateVideoData,
} from "./validation.ts";

export const BOARD_FILENAME = "board.drawlel.json";
export const SCENES_FILENAME = "scenes.json";

export class VideoError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "VideoError";
    this.status = status;
  }
}

export function getVideosRoot(customRoot?: string): string {
  if (customRoot) return customRoot;
  const envRoot = process.env.DRAWLEL_VIDEOS_DIR?.trim();
  return envRoot
    ? path.resolve(/*turbopackIgnore: true*/ envRoot)
    : path.join(process.cwd(), "videos");
}

export function resolveVideoDir(slug: string, rootDir?: string): string {
  if (!isValidSlug(slug)) {
    throw new VideoError(
      `Invalid video slug "${slug}". Use lowercase letters, numbers, and hyphens.`,
      400
    );
  }
  const root = path.resolve(/*turbopackIgnore: true*/ getVideosRoot(rootDir));
  const dir = path.resolve(/*turbopackIgnore: true*/ root, slug);
  if (path.dirname(dir) !== root) {
    throw new VideoError("Invalid video path.", 400);
  }
  return dir;
}

async function assertExistingVideoDir(dir: string, rootDir?: string): Promise<string> {
  const root = path.resolve(/*turbopackIgnore: true*/ getVideosRoot(rootDir));
  let realRoot: string;
  let realDir: string;
  try {
    [realRoot, realDir] = await Promise.all([
      fs.realpath(/*turbopackIgnore: true*/ root),
      fs.realpath(/*turbopackIgnore: true*/ dir),
    ]);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      throw new VideoError("Video does not exist.", 404);
    }
    throw err;
  }
  if (path.dirname(realDir) !== realRoot) {
    throw new VideoError("Invalid video path.", 400);
  }
  return realDir;
}

async function readJsonFile(filePath: string): Promise<unknown> {
  const raw = await fs.readFile(filePath, "utf8");
  return JSON.parse(raw);
}

async function atomicWriteJson(filePath: string, data: unknown): Promise<void> {
  const dir = path.dirname(filePath);
  const tmpPath = path.join(
    dir,
    `.${path.basename(filePath)}.${process.pid}.${crypto.randomUUID()}.tmp`
  );
  try {
    await fs.writeFile(tmpPath, JSON.stringify(data, null, 2) + "\n", "utf8");
    await fs.rename(tmpPath, filePath);
  } catch (err) {
    await fs.unlink(tmpPath).catch(() => {});
    throw err;
  }
}

export async function listVideos(rootDir?: string): Promise<VideoSummary[]> {
  const root = path.resolve(/*turbopackIgnore: true*/ getVideosRoot(rootDir));
  let realRoot: string;
  let entries;
  try {
    [realRoot, entries] = await Promise.all([
      fs.realpath(/*turbopackIgnore: true*/ root),
      fs.readdir(/*turbopackIgnore: true*/ root, {
        withFileTypes: true,
      }),
    ]);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }
    throw err;
  }

  const summaries: VideoSummary[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
    if (!isValidSlug(entry.name)) continue;

    const candidateDir = path.join(/*turbopackIgnore: true*/ root, entry.name);
    let dir: string;
    try {
      dir = await fs.realpath(/*turbopackIgnore: true*/ candidateDir);
      if (path.dirname(dir) !== realRoot) continue;
      const stat = await fs.stat(/*turbopackIgnore: true*/ dir);
      if (!stat.isDirectory()) continue;
    } catch {
      continue;
    }
    const scenesPath = path.join(dir, SCENES_FILENAME);
    const boardPath = path.join(dir, BOARD_FILENAME);

    try {
      const [manifestRaw, boardRaw] = await Promise.all([
        readJsonFile(scenesPath),
        readJsonFile(boardPath),
      ]);
      const validation = validateVideoData(manifestRaw, boardRaw);
      const manifest = manifestRaw as Partial<VideoManifest>;
      const scenes = Array.isArray(manifest.scenes) ? manifest.scenes : [];
      const totalDurationSec = scenes.reduce(
        (acc, scene) =>
          acc + (typeof scene?.durationSec === "number" ? scene.durationSec : 0),
        0
      );

      summaries.push({
        slug: entry.name,
        title:
          typeof manifest.title === "string" && manifest.title.trim()
            ? manifest.title
            : entry.name,
        subtitle:
          typeof manifest.subtitle === "string" ? manifest.subtitle : undefined,
        sceneCount: scenes.length,
        totalDurationSec,
        updatedAt:
          typeof manifest.updatedAt === "string"
            ? manifest.updatedAt
            : undefined,
        valid: validation.valid,
        errorCount: validation.errors.length,
        warningCount: validation.warnings.length,
      });
    } catch (err) {
      summaries.push({
        slug: entry.name,
        title: entry.name,
        sceneCount: 0,
        totalDurationSec: 0,
        valid: false,
        errorCount: 1,
        warningCount: 0,
        loadError:
          err instanceof Error ? err.message : "Failed to read video folder.",
      });
    }
  }

  summaries.sort((a, b) => a.title.localeCompare(b.title));
  return summaries;
}

export async function loadVideo(
  slug: string,
  rootDir?: string
): Promise<LoadedVideo> {
  const rawDir = resolveVideoDir(slug, rootDir);
  let dir: string;
  try {
    dir = await assertExistingVideoDir(rawDir, rootDir);
  } catch (err) {
    if (err instanceof VideoError && err.status === 404) {
      throw new VideoError(
        `Video "${slug}" is missing ${SCENES_FILENAME} or ${BOARD_FILENAME}.`,
        404
      );
    }
    throw err;
  }
  const scenesPath = path.join(dir, SCENES_FILENAME);
  const boardPath = path.join(dir, BOARD_FILENAME);

  let manifestRaw: unknown;
  let boardRaw: unknown;
  try {
    [manifestRaw, boardRaw] = await Promise.all([
      readJsonFile(scenesPath),
      readJsonFile(boardPath),
    ]);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT") {
      throw new VideoError(
        `Video "${slug}" is missing ${SCENES_FILENAME} or ${BOARD_FILENAME}.`,
        404
      );
    }
    if (err instanceof SyntaxError) {
      throw new VideoError(
        `Video "${slug}" contains malformed JSON: ${err.message}`,
        422
      );
    }
    throw err;
  }

  const validation = validateVideoData(manifestRaw, boardRaw);
  if (!isBoardShape(boardRaw)) {
    throw new VideoError(
      `${BOARD_FILENAME} in "${slug}" is not a valid Drawlel board file.`,
      422
    );
  }

  return {
    manifest: manifestRaw as VideoManifest,
    board: boardRaw,
    validation,
  };
}

export async function saveBoard(
  slug: string,
  boardInput: unknown,
  rootDir?: string
): Promise<{ savedAt: string; elementCount: number }> {
  const rawDir = resolveVideoDir(slug, rootDir);
  let dir: string;
  try {
    dir = await assertExistingVideoDir(rawDir, rootDir);
  } catch (err) {
    if (err instanceof VideoError && err.status === 404) {
      throw new VideoError(`Video "${slug}" does not exist.`, 404);
    }
    throw err;
  }

  if (
    !isBoardShape(boardInput) ||
    !boardInput.elements.every(
      (el) => el !== null && typeof el === "object" && !Array.isArray(el)
    )
  ) {
    throw new VideoError(
      'Invalid board payload: expected { format: "drawlel-board", elements: [object, ...] }.',
      400
    );
  }

  const boardPath = path.join(dir, BOARD_FILENAME);
  await atomicWriteJson(boardPath, boardInput);

  const scenesPath = path.join(dir, SCENES_FILENAME);
  const savedAt = new Date().toISOString();
  try {
    const manifestRaw = await readJsonFile(scenesPath);
    if (manifestRaw && typeof manifestRaw === "object") {
      await atomicWriteJson(scenesPath, {
        ...(manifestRaw as Record<string, unknown>),
        updatedAt: savedAt,
      });
    }
  } catch {
    // Non-fatal
  }

  return { savedAt, elementCount: boardInput.elements.length };
}

export async function saveManifest(
  slug: string,
  manifest: VideoManifest,
  rootDir?: string
): Promise<{ savedAt: string }> {
  const rawDir = resolveVideoDir(slug, rootDir);
  let dir: string;
  try {
    dir = await assertExistingVideoDir(rawDir, rootDir);
  } catch (err) {
    if (err instanceof VideoError && err.status === 404) {
      throw new VideoError(`Video "${slug}" does not exist.`, 404);
    }
    throw err;
  }
  const savedAt = new Date().toISOString();
  await atomicWriteJson(path.join(dir, SCENES_FILENAME), {
    ...manifest,
    updatedAt: savedAt,
  });
  return { savedAt };
}

export async function createStarterVideo(
  title: string,
  requestedSlug?: string,
  rootDir?: string
): Promise<LoadedVideo> {
  const cleanTitle = title.trim();
  if (!cleanTitle) {
    throw new VideoError("Video title is required.", 400);
  }
  const slug = requestedSlug?.trim()
    ? requestedSlug.trim()
    : slugifyTitle(cleanTitle);
  const root = path.resolve(/*turbopackIgnore: true*/ getVideosRoot(rootDir));
  const dir = resolveVideoDir(slug, rootDir);

  await fs.mkdir(/*turbopackIgnore: true*/ root, { recursive: true });
  try {
    await fs.mkdir(/*turbopackIgnore: true*/ dir, { recursive: false });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "EEXIST") {
      throw new VideoError(`Video "${slug}" already exists.`, 409);
    }
    throw err;
  }
  const now = new Date().toISOString();
  const strideY = DEFAULT_FRAME_HEIGHT + DEFAULT_FRAME_GAP;

  const starterScenes = [
    {
      id: "scene-01-hook",
      frameId: "frame-01",
      title: "Opening Hook",
      durationSec: 30,
      hookLine: `Let's break down ${cleanTitle} on the chalkboard.`,
      talkingPoints: [
        "State the core misconception or tension in one sentence",
        "Preview the mental model viewers leave with",
      ],
      mustHitNumbers: [{ label: "Scenes", value: "3" }],
    },
    {
      id: "scene-02-core",
      frameId: "frame-02",
      title: "Core Mechanism",
      durationSec: 60,
      hookLine: "Here is what actually happens under the hood.",
      talkingPoints: [
        "Walk left-to-right across the animated diagram",
        "Use the laser pointer (L) on the key bottleneck",
      ],
      mustHitNumbers: [{ label: "Canvas", value: "16:9 HD" }],
    },
    {
      id: "scene-03-takeaway",
      frameId: "frame-03",
      title: "Key Takeaway",
      durationSec: 30,
      hookLine: "If you remember one thing from this video, make it this.",
      talkingPoints: [
        "Circle the decisive metric with live chalk (D)",
        "Press A to replay the draw-on animation for B-roll",
      ],
      mustHitNumbers: [{ label: "Rule", value: "1 frame = 1 idea" }],
    },
  ];

  const manifest: VideoManifest = {
    version: 1,
    slug,
    title: cleanTitle,
    subtitle: "Starter 16:9 Drawlel chalk whiteboard deck",
    aspectRatio: "16:9",
    canvasBackground: OBSIDIAN_THEME.canvas,
    frameWidth: DEFAULT_FRAME_WIDTH,
    frameHeight: DEFAULT_FRAME_HEIGHT,
    createdAt: now,
    updatedAt: now,
    scenes: starterScenes,
  };

  const elements: DrawlelElement[] = starterScenes.flatMap((scene, idx) => {
    const y = idx * strideY;
    return [
      {
        id: scene.frameId,
        type: "frame",
        frameId: null,
        x: 0,
        y,
        width: DEFAULT_FRAME_WIDTH,
        height: DEFAULT_FRAME_HEIGHT,
        stroke: OBSIDIAN_THEME.frameStroke,
        name: `${String(idx + 1).padStart(2, "0")} — ${scene.title}`,
      },
      {
        id: `${scene.frameId}-kicker`,
        type: "text",
        frameId: scene.frameId,
        x: 120,
        y: y + 110,
        width: 400,
        height: 40,
        text: `SCENE ${String(idx + 1).padStart(2, "0")}`,
        fontSize: 24,
        fontFamily: "mono",
        textColor: OBSIDIAN_THEME.accents.green,
        bold: true,
        order: 1,
      },
      {
        id: `${scene.frameId}-title`,
        type: "text",
        frameId: scene.frameId,
        x: 120,
        y: y + 162,
        width: 1560,
        height: 92,
        text: scene.title,
        fontSize: 66,
        fontFamily: "chalk",
        textColor: OBSIDIAN_THEME.textPrimary,
        bold: true,
        order: 2,
      },
      {
        id: `${scene.frameId}-card`,
        type: "rect",
        frameId: scene.frameId,
        x: 120,
        y: y + 340,
        width: 1680,
        height: 440,
        stroke: OBSIDIAN_THEME.accents.green,
        fillStyle: "hachure",
        strokeWidth: 3,
        radius: 22,
        icon: "spark",
        label: "Connect an agent via Drawlel MCP\nor press B / D / T to sketch directly in chalk",
        fontSize: 38,
        fontFamily: "chalk",
        textColor: OBSIDIAN_THEME.textMuted,
        order: 3,
      },
    ];
  });

  const board: DrawlelBoardFile = {
    format: "drawlel-board",
    version: 1,
    background: OBSIDIAN_THEME.canvas,
    grainOpacity: 1,
    dustMotes: true,
    elements,
  };

  try {
    await Promise.all([
      atomicWriteJson(path.join(dir, SCENES_FILENAME), manifest),
      atomicWriteJson(path.join(dir, BOARD_FILENAME), board),
    ]);
  } catch (err) {
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
    throw err;
  }

  return {
    manifest,
    board,
    validation: validateVideoData(manifest, board),
  };
}
