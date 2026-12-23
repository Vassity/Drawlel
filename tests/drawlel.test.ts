import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import {
  computeFrameCamera,
  extractFrameRect,
  interpolateCamera,
  screenToWorld,
} from "../src/lib/camera.ts";
import {
  clampInkFadeConfig,
  computeEphemeralAlpha,
  DEFAULT_ARROW_PULSE_PERIOD_MS,
  DEFAULT_INK_FADE_CONFIG,
  DEFAULT_LOOP_DURATION_MS,
  DEFAULT_LOOP_HOLD_MS,
  formatSecondsCompact,
  isEphemeralExpired,
  shouldAnimateArrow,
  shouldLoopElement,
} from "../src/lib/effects.ts";
import {
  isValidSlug,
  slugifyTitle,
  validateVideoData,
} from "../src/lib/validation.ts";
import {
  createStarterVideo,
  getVideosRoot,
  listVideos,
  loadVideo,
  saveBoard,
  VideoError,
} from "../src/lib/videos.ts";

test("computeFrameCamera centers and fits 16:9 frame across aspect ratios", () => {
  const frame = { x: 2280, y: 0, width: 1920, height: 1080 };
  const cam = computeFrameCamera(frame, { width: 1920, height: 1080 }, 0);
  assert.equal(cam.zoom, 1);

  const world = screenToWorld(960, 540, cam);
  assert.ok(Math.abs(world.x - (frame.x + 960)) < 0.001);
  assert.ok(Math.abs(world.y - (frame.y + 540)) < 0.001);

  const narrow = computeFrameCamera(frame, { width: 960, height: 1080 }, 0);
  assert.equal(narrow.zoom, 0.5);

  const tiny = computeFrameCamera(frame, { width: 0, height: 0 }, 0.05);
  assert.ok(Number.isFinite(tiny.zoom));
});

test("interpolateCamera transitions smoothly between frames", () => {
  const viewport = { width: 1280, height: 720 };
  const from = computeFrameCamera({ x: 0, y: 0, width: 1920, height: 1080 }, viewport, 0.02);
  const to = computeFrameCamera({ x: 2280, y: 0, width: 1920, height: 1080 }, viewport, 0.02);

  const start = interpolateCamera(from, to, viewport, 0);
  const mid = interpolateCamera(from, to, viewport, 0.5);
  const end = interpolateCamera(from, to, viewport, 1);

  assert.ok(Math.abs(start.scrollX - from.scrollX) < 0.001);
  assert.ok(Math.abs(end.scrollX - to.scrollX) < 0.001);
  assert.ok(mid.scrollX < from.scrollX && mid.scrollX > to.scrollX);
});

test("extractFrameRect finds frame element or falls back to children bounds", () => {
  const board = {
    format: "drawlel-board" as const,
    version: 1 as const,
    background: "#0c1118",
    elements: [
      { id: "f1", type: "frame" as const, frameId: null, x: 100, y: 50, width: 1920, height: 1080 },
      { id: "c1", type: "rect" as const, frameId: "f2", x: 10, y: 20, width: 100, height: 50 },
      { id: "c2", type: "rect" as const, frameId: "f2", x: 80, y: 40, width: 120, height: 90 },
    ],
  };

  assert.deepEqual(extractFrameRect(board, "f1"), { x: 100, y: 50, width: 1920, height: 1080 });
  assert.deepEqual(extractFrameRect(board, "f2"), { x: 10, y: 20, width: 190, height: 110 });
  assert.equal(extractFrameRect(board, "missing"), null);
});

test("validation rejects invalid slugs and flags missing frames or overlaps", () => {
  assert.equal(isValidSlug("sample-llm-inference"), true);
  assert.equal(isValidSlug("../etc"), false);
  assert.equal(slugifyTitle("How Drawlel Renders Chalk!"), "how-drawlel-renders-chalk");

  const manifest = {
    version: 1,
    slug: "test-video",
    title: "Test",
    aspectRatio: "16:9",
    scenes: [
      { id: "s1", frameId: "f1", title: "One", hookLine: "Hi", talkingPoints: ["a"], mustHitNumbers: [] },
      { id: "s2", frameId: "f2", title: "Two", hookLine: "Yo", talkingPoints: ["b"], mustHitNumbers: [] },
      { id: "s3", frameId: "missing", title: "Three", hookLine: "", talkingPoints: [], mustHitNumbers: [] },
    ],
  };
  const board = {
    format: "drawlel-board",
    version: 1,
    background: "#0c1118",
    elements: [
      { id: "f1", type: "frame", frameId: null, x: 0, y: 0, width: 1920, height: 1080 },
      { id: "f2", type: "frame", frameId: null, x: 1000, y: 0, width: 1000, height: 1000 },
    ],
  };

  const res = validateVideoData(manifest, board);
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.code === "FRAME_NOT_FOUND"));
  assert.ok(res.warnings.some((w) => w.code === "FRAME_OVERLAP"));
  assert.ok(res.warnings.some((w) => w.code === "FRAME_NOT_16_9"));
});

test("filesystem helpers create, list, load, save, and block path traversal", async () => {
  const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), "drawlel-test-"));
  try {
    await assert.rejects(() => loadVideo("../secret", tmpRoot), (err: unknown) => {
      return err instanceof VideoError && err.status === 400;
    });

    const created = await createStarterVideo("My Chalk Explainer", "chalk-explainer", tmpRoot);
    assert.equal(created.validation.valid, true);
    assert.equal(created.manifest.scenes.length, 3);

    const listed = await listVideos(tmpRoot);
    assert.equal(listed.length, 1);
    assert.equal(listed[0].slug, "chalk-explainer");

    const updatedBoard = {
      ...created.board,
      elements: [
        ...created.board.elements,
        { id: "stroke-1", type: "stroke" as const, frameId: "frame-01", x: 20, y: 20, width: 40, height: 10, points: [[0, 0] as [number, number], [40, 10] as [number, number]] },
      ],
    };
    await saveBoard("chalk-explainer", updatedBoard, tmpRoot);
    const reloaded = await loadVideo("chalk-explainer", tmpRoot);
    assert.equal(reloaded.board.elements.length, updatedBoard.elements.length);
  } finally {
    await fs.rm(tmpRoot, { recursive: true, force: true });
  }
});

test("sample-llm-inference passes full validation with zero errors and warnings", async () => {
  const sample = await loadVideo("sample-llm-inference");
  assert.equal(sample.validation.valid, true);
  assert.equal(sample.validation.errors.length, 0);
  assert.equal(sample.validation.warnings.length, 0);
  assert.equal(sample.manifest.scenes.length, 5);
  assert.equal(sample.board.format, "drawlel-board");
});

test("getVideosRoot respects DRAWLEL_VIDEOS_DIR when no custom root is provided", () => {
  const prev = process.env.DRAWLEL_VIDEOS_DIR;
  try {
    delete process.env.DRAWLEL_VIDEOS_DIR;
    assert.equal(getVideosRoot(), path.join(process.cwd(), "videos"));
    process.env.DRAWLEL_VIDEOS_DIR = "./custom-boards";
    assert.equal(getVideosRoot(), path.resolve("./custom-boards"));
    assert.equal(getVideosRoot("/explicit/root"), "/explicit/root");
  } finally {
    if (prev === undefined) delete process.env.DRAWLEL_VIDEOS_DIR;
    else process.env.DRAWLEL_VIDEOS_DIR = prev;
  }
});

test("validation flags prose-heavy canvases and enforces --minimal word budget", () => {
  const manifest = {
    version: 1,
    slug: "dense-check",
    title: "Dense Check",
    aspectRatio: "16:9",
    scenes: [
      {
        id: "s1",
        frameId: "f1",
        title: "One",
        hookLine: "Spoken hook lives here.",
        talkingPoints: ["Bullet one"],
        mustHitNumbers: [],
      },
    ],
  };
  const denseBoard = {
    format: "drawlel-board",
    version: 1,
    background: "#050806",
    elements: [
      { id: "f1", type: "frame", frameId: null, x: 0, y: 0, width: 1920, height: 1080 },
      {
        id: "c1",
        type: "rect",
        frameId: "f1",
        x: 100,
        y: 200,
        width: 500,
        height: 300,
        label: "TOO MANY WORDS",
        sublabel: "Line one explains way too much\nLine two adds another bullet\nLine three is a wall",
      },
    ],
  };

  const warnRes = validateVideoData(manifest, denseBoard);
  assert.ok(warnRes.warnings.some((w) => w.code === "SUBLABEL_MULTILINE"));
  assert.ok(warnRes.warnings.some((w) => w.code === "ELEMENT_PROSE_WALL"));

  const minFail = validateVideoData(manifest, denseBoard, { minimal: true });
  assert.equal(minFail.valid, false);
  assert.ok(minFail.errors.some((e) => e.code === "MINIMAL_SUBLABEL_LINES"));
  assert.ok(minFail.errors.some((e) => e.code === "MINIMAL_ELEMENT_WORDS"));

  const cleanBoard = {
    format: "drawlel-board",
    version: 1,
    background: "#050806",
    elements: [
      { id: "f1", type: "frame", frameId: null, x: 0, y: 0, width: 1920, height: 1080 },
      { id: "t1", type: "text", frameId: "f1", x: 184, y: 80, width: 800, height: 76, text: "LOCAL STACK" },
      { id: "c1", type: "rect", frameId: "f1", x: 184, y: 300, width: 400, height: 280, icon: "lock", label: "NODE 20" },
    ],
  };
  const minPass = validateVideoData(manifest, cleanBoard, { minimal: true });
  assert.equal(minPass.valid, true);
  assert.equal(minPass.errors.length, 0);
  assert.equal(minPass.warnings.length, 0);
});

test("computeEphemeralAlpha holds full opacity while drawing and fades out smoothly after holdMs", () => {
  const drawing = { completedAtMs: null, holdMs: 3000, fadeMs: 1000 };
  assert.equal(computeEphemeralAlpha(drawing, 99999), 1);
  assert.equal(isEphemeralExpired(drawing, 99999), false);

  const done = { completedAtMs: 1000, holdMs: 3000, fadeMs: 1000 };
  // During hold window (1000..4000ms)
  assert.equal(computeEphemeralAlpha(done, 1000), 1);
  assert.equal(computeEphemeralAlpha(done, 4000), 1);
  assert.equal(isEphemeralExpired(done, 4000), false);

  // Mid fade-out (4500ms -> t=0.5 -> smooth quadratic (0.5)^2 = 0.25)
  const mid = computeEphemeralAlpha(done, 4500);
  assert.ok(mid > 0 && mid < 1);
  assert.ok(Math.abs(mid - 0.25) < 0.001);
  assert.equal(isEphemeralExpired(done, 4500), false);

  // Expired at or past 5000ms
  assert.equal(computeEphemeralAlpha(done, 5000), 0);
  assert.equal(computeEphemeralAlpha(done, 9000), 0);
  assert.equal(isEphemeralExpired(done, 5000), true);
});

test("clampInkFadeConfig bounds values and shouldLoopElement honors global toggle", () => {
  const clamped = clampInkFadeConfig({
    enabled: false,
    holdMs: 999999,
    fadeMs: 10,
    strokeScale: 99,
    applyToShapes: true,
  });
  assert.equal(clamped.enabled, false);
  assert.equal(clamped.holdMs, 20000);
  assert.equal(clamped.fadeMs, 250);
  assert.equal(clamped.strokeScale, 2.5);
  assert.equal(clamped.applyToShapes, true);

  const fallback = clampInkFadeConfig({ holdMs: Number.NaN });
  assert.equal(fallback.holdMs, DEFAULT_INK_FADE_CONFIG.holdMs);
  assert.equal(fallback.enabled, DEFAULT_INK_FADE_CONFIG.enabled);

  assert.equal(formatSecondsCompact(2000), "2s");
  assert.equal(formatSecondsCompact(3500), "3.5s");

  assert.equal(shouldLoopElement({ loopAnimation: true }, true), true);
  assert.equal(shouldLoopElement({ loopAnimation: true }, false), false);
  assert.equal(shouldLoopElement({ loopAnimation: false }, true), false);
  assert.equal(shouldLoopElement({}, true), false);

  // Arrow pulse toggle is completely independent from chart/element loops
  assert.equal(shouldAnimateArrow({ type: "arrow", animated: true }, true), true);
  assert.equal(shouldAnimateArrow({ type: "arrow" }, true), true);
  assert.equal(shouldAnimateArrow({ type: "arrow", animated: false }, true), false);
  assert.equal(shouldAnimateArrow({ type: "arrow", animated: true }, false), false);
  assert.equal(shouldAnimateArrow({ type: "rect", animated: true }, true), false);

  // Calm camera-friendly default loop & pulse timings
  assert.ok(DEFAULT_LOOP_DURATION_MS >= 2000);
  assert.ok(DEFAULT_LOOP_HOLD_MS >= 3000);
  assert.ok(DEFAULT_ARROW_PULSE_PERIOD_MS >= 3000);
});
