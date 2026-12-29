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
  computePulseGlowFactor,
  clampInkFadeConfig,
  computeEphemeralAlpha,
  DEFAULT_ARROW_PULSE_PERIOD_MS,
  DEFAULT_INK_FADE_CONFIG,
  DEFAULT_LOOP_DURATION_MS,
  DEFAULT_LOOP_HOLD_MS,
  formatSecondsCompact,
  isEphemeralExpired,
  resolveVisualStyle,
  shouldAnimateArrow,
  shouldLoopElement,
} from "../src/lib/effects.ts";
import type { DrawlelBoardFile, DrawlelElement } from "../src/lib/types.ts";
import {
  analyzeBoardRichness,
  analyzeSceneRichness,
  VALID_ICON_NAMES,
} from "../src/lib/richness.mjs";
import {
  getSvgPathBounds,
  mapPointsToRect,
  parseSvgPath,
  validateSvgPath,
} from "../src/lib/svgPath.mjs";
import { buildSchematic, SCHEMATIC_CATALOG } from "../mcp/schematics.mjs";
import {
  isValidSlug,
  slugifyTitle,
  validateVideoData,
} from "../src/lib/validation.ts";
import { guardLocalRequest } from "../src/lib/requestGuard.ts";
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

  // Path pulses honor arrowEffectsEnabled independently too
  assert.equal(shouldAnimateArrow({ type: "path", animated: true }, true), true);
  assert.equal(shouldAnimateArrow({ type: "path", animated: true }, false), false);
  assert.equal(shouldAnimateArrow({ type: "path", animated: false }, true), false);

  // Visual style defaults & breathing glow bounds
  assert.equal(resolveVisualStyle(undefined).id, "chalk");
  assert.equal(resolveVisualStyle("unknown").id, "chalk");
  assert.equal(resolveVisualStyle("neon-hud").defaults.defaultGlow, true);
  assert.ok(resolveVisualStyle("neon-hud").defaults.sketchiness < resolveVisualStyle("chalk").defaults.sketchiness);

  assert.equal(computePulseGlowFactor(1000, 7, false), 1);
  for (let t = 0; t <= 5000; t += 250) {
    const f = computePulseGlowFactor(t, 13, true);
    assert.ok(f >= 0.54 && f <= 1.01, `pulse factor out of bounds: ${f}`);
  }
});

test("svgPath parses M/L/H/V/C/S/Q/T/A/Z, maps viewBox, and rejects malformed data safely", () => {
  const valid = parseSvgPath("M 10 10 L 90 10 H 100 V 50 C 100 80, 60 80, 50 50 S 10 20, 10 60 Q 30 90, 50 80 T 90 80 A 20 20 0 0 1 110 100 Z");
  assert.equal(valid.errors.length, 0);
  assert.ok(valid.subpaths.length === 1);
  assert.equal(valid.subpaths[0].closed, true);
  for (const [px, py] of valid.subpaths[0].points) {
    assert.ok(Number.isFinite(px) && Number.isFinite(py));
  }

  const bounds = getSvgPathBounds("M 10 20 L 60 20 L 60 70 L 10 70 Z");
  assert.ok(bounds !== null);
  assert.equal(bounds.minX, 10);
  assert.equal(bounds.minY, 20);
  assert.equal(bounds.width, 50);
  assert.equal(bounds.height, 50);

  const mapped = mapPointsToRect(
    [[0, 0], [50, 50], [100, 100]],
    [0, 0, 100, 100],
    { x: 200, y: 300, width: 400, height: 200 }
  );
  assert.deepEqual(mapped, [[200, 300], [400, 400], [600, 500]]);

  for (const bad of ["", "   ", "X 10 20", "10 20 30", "M 10", "M 0 0 <script>"]) {
    const res = validateSvgPath(bad);
    assert.equal(res.valid, false, `expected invalid for: ${bad}`);
  }
});

test("all 44 icons exist uniquely and preserve the original 20 names", () => {
  const original20 = [
    "cpu", "memory", "search", "bolt", "clock", "layers", "database", "shield",
    "rocket", "flame", "chart", "check", "loop", "code", "user", "spark",
    "globe", "lock", "brain", "gauge",
  ];
  assert.equal(VALID_ICON_NAMES.length, 44);
  assert.equal(new Set(VALID_ICON_NAMES).size, 44);
  for (const name of original20) {
    assert.ok(VALID_ICON_NAMES.includes(name), `missing legacy icon ${name}`);
  }
});

test("all 18 procedural schematics generate valid, minimal, rich, bounded elements", () => {
  assert.equal(SCHEMATIC_CATALOG.length, 18);
  const seenKinds = new Set();
  for (const item of SCHEMATIC_CATALOG) {
    assert.ok(!seenKinds.has(item.id), `duplicate schematic ${item.id}`);
    seenKinds.add(item.id);

    const built = buildSchematic(item.id, { prefix: `t-${item.id}` });
    const builtEls = built.elements as DrawlelElement[];
    assert.ok(builtEls.length >= 4, `${item.id} emitted too few elements`);
    const ids = new Set<string>();
    for (const el of builtEls) {
      assert.ok(!ids.has(el.id), `${item.id} duplicate id ${el.id}`);
      ids.add(el.id);
      assert.ok(Number.isFinite(el.x) && Number.isFinite(el.y), `${item.id} NaN coords in ${el.id}`);
      assert.ok(Number.isFinite(el.width) && Number.isFinite(el.height), `${item.id} NaN size in ${el.id}`);
      if (el.type === "path") {
        const list = el.paths?.length ? el.paths.map((p) => p.d) : [el.d ?? ""];
        for (const dStr of list) {
          assert.equal(validateSvgPath(dStr).valid, true, `${item.id} invalid path in ${el.id}`);
        }
      }
      // Keep foreground elements cleanly inside 1920x1080
      if (el.type !== "arrow" && el.type !== "line") {
        assert.ok(el.x >= 0 && el.x + el.width <= 1924, `${item.id} ${el.id} X overflow: ${el.x}..${el.x + el.width}`);
        assert.ok(el.y >= 0 && el.y + el.height <= 1084, `${item.id} ${el.id} Y overflow: ${el.y}..${el.y + el.height}`);
      }
    }

    const manifest = {
      version: 1 as const,
      slug: "schem-check",
      title: item.name,
      aspectRatio: "16:9" as const,
      scenes: [
        {
          id: "s1",
          frameId: "f1",
          title: item.name,
          hookLine: "Spoken hook.",
          talkingPoints: ["Point one"],
          mustHitNumbers: [],
        },
      ],
    };
    const board: DrawlelBoardFile = {
      format: "drawlel-board",
      version: 1,
      background: "#050806",
      visualStyle: built.suggestedVisualStyle as DrawlelBoardFile["visualStyle"],
      elements: [
        { id: "f1", type: "frame", frameId: null, x: 0, y: 0, width: 1920, height: 1080 },
        ...builtEls.map((el) => ({ ...el, frameId: "f1" })),
      ],
    };
    const res = validateVideoData(manifest, board, { minimal: true, rich: true });
    assert.equal(
      res.valid,
      true,
      `${item.id} failed minimal+rich validation: ${res.errors.map((e) => e.message).join(" | ")}`
    );
    const rich = analyzeSceneRichness(board.elements);
    assert.ok(rich.score >= 70, `${item.id} richness too low: ${rich.score}`);
  }
});

test("validation enforces --rich anti-box rules, catches invalid paths/styles, and validates futuristic-visual-showcase", async () => {
  const manifest = {
    version: 1,
    slug: "slop-check",
    title: "Slop Check",
    aspectRatio: "16:9",
    scenes: [
      { id: "s1", frameId: "f1", title: "Boxes", hookLine: "Hook", talkingPoints: ["a"], mustHitNumbers: [] },
      { id: "s2", frameId: "f2", title: "Plain", hookLine: "Hook", talkingPoints: ["b"], mustHitNumbers: [] },
      { id: "s3", frameId: "f3", title: "Same", hookLine: "Hook", talkingPoints: ["c"], mustHitNumbers: [] },
    ],
  };
  const plainBoxes = (frameId: string, y: number) =>
    [0, 1, 2, 3].map((i) => ({
      id: `${frameId}-r${i}`,
      type: "rect",
      frameId,
      x: 100 + i * 420,
      y: y + 320,
      width: 360,
      height: 240,
      label: `NODE ${i}`,
    }));
  const badBoard = {
    format: "drawlel-board",
    version: 1,
    background: "#050806",
    visualStyle: "invalid-style",
    elements: [
      { id: "f1", type: "frame", frameId: null, x: 0, y: 0, width: 1920, height: 1080 },
      { id: "f2", type: "frame", frameId: null, x: 0, y: 1760, width: 1920, height: 1080 },
      { id: "f3", type: "frame", frameId: null, x: 0, y: 3520, width: 1920, height: 1080 },
      ...plainBoxes("f1", 0),
      ...plainBoxes("f2", 1760),
      ...plainBoxes("f3", 3520),
      { id: "f1-badpath", type: "path", frameId: "f1", x: 100, y: 100, width: 100, height: 100, d: "Z ???" },
      { id: "f1-badbg", type: "backdrop", frameId: "f1", x: 0, y: 0, width: 100, height: 100, backdropKind: "disco" },
    ],
  };

  const res = validateVideoData(manifest, badBoard, { rich: true });
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.code === "VISUAL_STYLE_INVALID"));
  assert.ok(res.errors.some((e) => e.code === "PATH_INVALID"));
  assert.ok(res.errors.some((e) => e.code === "BACKDROP_INVALID"));
  assert.ok(res.errors.some((e) => e.code === "RICH_BOX_SLOP"));
  assert.ok(res.warnings.some((w) => w.code === "RICH_REPEATED_LAYOUT"));

  const showcase = await loadVideo("futuristic-visual-showcase");
  const strict = validateVideoData(showcase.manifest, showcase.board, {
    minimal: true,
    rich: true,
  });
  assert.equal(
    strict.valid,
    true,
    `showcase errors: ${strict.errors.map((e) => e.message).join(" | ")}`
  );
  assert.equal(strict.warnings.length, 0);
  const report = analyzeBoardRichness(showcase.manifest, showcase.board);
  assert.ok(report.averageScore >= 85, `expected richness >= 85, got ${report.averageScore}`);
});

test("svgPath handles compact SVG arc flags and rejects non-binary flags", () => {
  const compactAbs = parseSvgPath("M 0 0 A10 10 0 0120 20");
  assert.equal(compactAbs.errors.length, 0);
  assert.equal(compactAbs.subpaths.length, 1);
  const lastAbs = compactAbs.subpaths[0].points.at(-1);
  assert.ok(lastAbs && Math.abs(lastAbs[0] - 20) < 0.01 && Math.abs(lastAbs[1] - 20) < 0.01);

  const compactRel = parseSvgPath("M 10 10 a5 5 0 10-3 4");
  assert.equal(compactRel.errors.length, 0);
  assert.equal(compactRel.subpaths.length, 1);
  const lastRel = compactRel.subpaths[0].points.at(-1);
  assert.ok(lastRel && Math.abs(lastRel[0] - 7) < 0.01 && Math.abs(lastRel[1] - 14) < 0.01);

  const badFlag = validateSvgPath("M 0 0 A 10 10 0 2 1 20 20");
  assert.equal(badFlag.valid, false);
});

test("validation catches duplicate IDs, invalid icons, sublayer styles, and out-of-frame elements", () => {
  const manifest = {
    version: 1,
    slug: "extra-checks",
    title: "Extra Checks",
    aspectRatio: "16:9",
    scenes: [
      { id: "s1", frameId: "f1", title: "One", hookLine: "Hook", talkingPoints: ["a"], mustHitNumbers: [] },
    ],
  };
  const board = {
    format: "drawlel-board",
    version: 1,
    background: "#050806",
    elements: [
      { id: "f1", type: "frame", frameId: null, x: 0, y: 0, width: 1920, height: 1080 },
      { id: "dup", type: "rect", frameId: "f1", x: 100, y: 100, width: 200, height: 120, icon: "not-an-icon", accentBar: "bottom", iconPlacement: "diagonal" },
      { id: "dup", type: "rect", frameId: "f1", x: 1900, y: 100, width: 200, height: 120 },
      { id: "p1", type: "path", frameId: "f1", x: 100, y: 300, width: 200, height: 200, paths: [{ d: "M 0 0 L 10 10", fillStyle: "sparkle", pulseStyle: "zigzag" }] },
    ],
  };

  const res = validateVideoData(manifest, board);
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.code === "ELEMENT_ID_DUPLICATE"));
  assert.ok(res.errors.some((e) => e.code === "ICON_INVALID"));
  assert.ok(res.errors.some((e) => e.code === "ACCENT_BAR_INVALID"));
  assert.ok(res.errors.some((e) => e.code === "ICON_PLACEMENT_INVALID"));
  assert.ok(res.errors.some((e) => e.code === "FILL_STYLE_INVALID"));
  assert.ok(res.errors.some((e) => e.code === "PULSE_STYLE_INVALID"));
  assert.ok(res.warnings.some((w) => w.code === "ELEMENT_OUTSIDE_FRAME"));
});

test("guardLocalRequest permits loopback and blocks DNS rebinding or cross-origin CSRF", () => {
  const req = (headers: Record<string, string>) =>
    new Request("http://127.0.0.1:3777/api/videos", { method: "POST", headers });

  assert.equal(guardLocalRequest(req({ host: "127.0.0.1:3777" }), { requireSameOrigin: true }), null);
  assert.equal(
    guardLocalRequest(req({ host: "127.0.0.1:3777", origin: "http://127.0.0.1:3777" }), { requireSameOrigin: true }),
    null
  );
  assert.equal(
    guardLocalRequest(req({ host: "localhost:3777", origin: "http://localhost:3777" }), { requireSameOrigin: true }),
    null
  );
  assert.equal(
    guardLocalRequest(req({ host: "[::1]:3777", origin: "http://[::1]:3777" }), { requireSameOrigin: true }),
    null
  );

  assert.equal(guardLocalRequest(req({ host: "evil.example:3777" }))?.status, 403);
  assert.equal(guardLocalRequest(req({ host: "127.0.0.1@evil.example" }))?.status, 403);
  assert.equal(
    guardLocalRequest(req({ host: "127.0.0.1:3777", origin: "https://evil.example" }), { requireSameOrigin: true })?.status,
    403
  );
  assert.equal(
    guardLocalRequest(req({ host: "127.0.0.1:3777", origin: "null" }), { requireSameOrigin: true })?.status,
    403
  );
  assert.equal(
    guardLocalRequest(req({ host: "127.0.0.1:3777", origin: "http://127.0.0.1:9999" }), { requireSameOrigin: true })?.status,
    403
  );
});

test("filesystem helpers block symlink escapes, duplicate creates, and non-object elements", async () => {
  const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), "drawlel-sec-"));
  const outside = await fs.mkdtemp(path.join(os.tmpdir(), "drawlel-out-"));
  try {
    await createStarterVideo("Alpha", "alpha", tmpRoot);
    await assert.rejects(
      () => createStarterVideo("Alpha Two", "alpha", tmpRoot),
      (err: unknown) => err instanceof VideoError && err.status === 409
    );

    await assert.rejects(
      () => saveBoard("alpha", { format: "drawlel-board", elements: [null] }, tmpRoot),
      (err: unknown) => err instanceof VideoError && err.status === 400
    );

    await fs.symlink(outside, path.join(tmpRoot, "escaped-link"));
    await assert.rejects(
      () => loadVideo("escaped-link", tmpRoot),
      (err: unknown) => err instanceof VideoError && err.status === 400
    );
    const listed = await listVideos(tmpRoot);
    assert.deepEqual(listed.map((v) => v.slug), ["alpha"]);

    // Prototype property names must not resolve to JS functions in schematics
    const built = buildSchematic("hub-orbit", { accent: "constructor", prefix: "proto" });
    for (const el of built.elements) {
      assert.notEqual(typeof el.stroke, "function");
    }
  } finally {
    await fs.rm(tmpRoot, { recursive: true, force: true });
    await fs.rm(outside, { recursive: true, force: true });
  }
});
