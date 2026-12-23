#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
const TARGET_RATIO = 16 / 9;
const RATIO_TOLERANCE = 0.03;

const DEFAULT_MAX_FRAME_WORDS = 70;
const DEFAULT_MAX_ELEMENT_WORDS = 15;
const DEFAULT_MAX_SUBLABEL_LINES = 2;

const MINIMAL_MAX_FRAME_WORDS = 44;
const MINIMAL_MAX_ELEMENT_WORDS = 8;
const MINIMAL_MAX_SUBLABEL_LINES = 2;

function countCanvasWords(value) {
  const cleaned = String(value || "")
    .replace(/[•→←↑↓—–|/·+×=<>[\](){}]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return 0;
  return cleaned.split(" ").filter((tok) => tok.length > 0).length;
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function validate(manifest, board, { minimal = false } = {}) {
  const errors = [];
  const warnings = [];
  let maxFrameWordsCount = 0;

  if (!manifest || typeof manifest !== "object") {
    return { errors: ["scenes.json must be a JSON object."], warnings };
  }
  if (!board || board.format !== "drawlel-board" || !Array.isArray(board.elements)) {
    return {
      errors: ['board.drawlel.json must have format "drawlel-board" and an elements array.'],
      warnings,
    };
  }
  if (typeof manifest.slug !== "string" || !SLUG_RE.test(manifest.slug)) {
    errors.push(`Invalid slug "${manifest.slug}".`);
  }
  if (typeof manifest.title !== "string" || !manifest.title.trim()) {
    errors.push("Missing manifest.title.");
  }
  if (!Array.isArray(manifest.scenes) || manifest.scenes.length === 0) {
    errors.push("manifest.scenes must be a non-empty array.");
    return { errors, warnings };
  }

  const frames = new Map();
  for (const el of board.elements) {
    if (el && el.type === "frame" && !el.isDeleted && typeof el.id === "string") {
      frames.set(el.id, {
        x: Number(el.x),
        y: Number(el.y),
        width: Number(el.width),
        height: Number(el.height),
      });
    }
  }

  const seenScenes = new Set();
  const placed = [];

  for (let i = 0; i < manifest.scenes.length; i++) {
    const s = manifest.scenes[i];
    const id = s?.id || `scene-${i + 1}`;
    if (!s?.id) errors.push(`Scene #${i + 1} missing id.`);
    else if (seenScenes.has(s.id)) errors.push(`Duplicate scene id "${s.id}".`);
    else seenScenes.add(s.id);

    if (!s?.title?.trim()) errors.push(`Scene "${id}" missing title.`);
    if (!s?.frameId) {
      errors.push(`Scene "${id}" missing frameId.`);
      continue;
    }

    const rect = frames.get(s.frameId);
    if (!rect) {
      errors.push(`Scene "${id}" references missing frame "${s.frameId}".`);
    } else if (rect.width <= 0 || rect.height <= 0) {
      errors.push(`Frame "${s.frameId}" has invalid size ${rect.width}x${rect.height}.`);
    } else {
      const ratio = rect.width / rect.height;
      if (Math.abs(ratio - TARGET_RATIO) / TARGET_RATIO > RATIO_TOLERANCE) {
        warnings.push(
          `Frame "${s.frameId}" ratio is ${ratio.toFixed(2)} (expected ~1.78 for 16:9).`
        );
      }
      for (const prev of placed) {
        if (rectsOverlap(prev.rect, rect)) {
          warnings.push(`Frame "${s.frameId}" overlaps "${prev.frameId}".`);
        }
      }
      placed.push({ frameId: s.frameId, rect });
    }

    if (rect) {
      const outside = board.elements.filter(
        (el) =>
          el &&
          !el.isDeleted &&
          el.frameId === s.frameId &&
          el.type !== "frame" &&
          (el.x < rect.x - 4 ||
            el.y < rect.y - 4 ||
            el.x + (el.width || 0) > rect.x + rect.width + 4 ||
            el.y + (el.height || 0) > rect.y + rect.height + 4)
      );
      if (outside.length > 0) {
        warnings.push(
          `Frame "${s.frameId}" has ${outside.length} element(s) extending past frame edges.`
        );
      }
    }

    if (!s?.hookLine?.trim()) warnings.push(`Scene "${id}" missing hookLine.`);
    if (!Array.isArray(s?.talkingPoints) || s.talkingPoints.length === 0) {
      warnings.push(`Scene "${id}" has no talkingPoints.`);
    } else if (s.talkingPoints.length > 6) {
      warnings.push(
        `Scene "${id}" has ${s.talkingPoints.length} talkingPoints (prefer <= 5).`
      );
    }
    if (!Array.isArray(s?.mustHitNumbers)) {
      warnings.push(`Scene "${id}" missing mustHitNumbers array.`);
    }

    if (rect) {
      const frameEls = board.elements.filter(
        (el) => el && !el.isDeleted && el.frameId === s.frameId && el.type !== "frame"
      );
      const maxFrameWords = minimal ? MINIMAL_MAX_FRAME_WORDS : DEFAULT_MAX_FRAME_WORDS;
      const maxElWords = minimal ? MINIMAL_MAX_ELEMENT_WORDS : DEFAULT_MAX_ELEMENT_WORDS;
      const maxSubLines = minimal ? MINIMAL_MAX_SUBLABEL_LINES : DEFAULT_MAX_SUBLABEL_LINES;
      const bucket = minimal ? errors : warnings;
      let frameWords = 0;

      for (const el of frameEls) {
        const fields = [el.text, el.label, el.sublabel, el.edgeLabel].filter(
          (v) => typeof v === "string" && v.trim().length > 0
        );
        for (const field of fields) {
          const w = countCanvasWords(field);
          frameWords += w;
          if (w > maxElWords) {
            bucket.push(
              `Scene "${id}" element "${el.id}" has ${w} words (max ${maxElWords}${minimal ? " in --minimal mode" : ""}). Move sentences to Presenter Notes.`
            );
          }
        }
        if (typeof el.sublabel === "string" && el.sublabel.trim().length > 0) {
          const lines = el.sublabel.split(/\r?\n/).filter((l) => l.trim().length > 0).length;
          if (lines > maxSubLines) {
            bucket.push(
              `Scene "${id}" element "${el.id}" has a ${lines}-line sublabel (max ${maxSubLines}). Avoid bullet lists inside cards.`
            );
          }
        }
      }

      if (frameWords > maxFrameWords) {
        bucket.push(
          `Scene "${id}" displays ${frameWords} words on canvas (max ${maxFrameWords}${minimal ? " in --minimal mode" : ""}). Let the presenter talk; trim extra text.`
        );
      }
      if (frameWords > maxFrameWordsCount) maxFrameWordsCount = frameWords;
    }
  }

  return { errors, warnings, maxFrameWords: maxFrameWordsCount };
}

async function main() {
  const rawArgs = process.argv.slice(2);
  const minimal = rawArgs.includes("--minimal");
  const args = rawArgs.filter((a) => a !== "--minimal");
  const videosRoot = process.env.DRAWLEL_VIDEOS_DIR?.trim()
    ? path.resolve(process.env.DRAWLEL_VIDEOS_DIR.trim())
    : path.join(process.cwd(), "videos");
  let slugs = args;

  if (slugs.length === 0) {
    try {
      const entries = await fs.readdir(videosRoot, { withFileTypes: true });
      slugs = entries
        .filter((e) => e.isDirectory() && SLUG_RE.test(e.name))
        .map((e) => e.name)
        .sort();
    } catch {
      console.error("No videos/ directory found.");
      process.exit(1);
    }
  }

  if (slugs.length === 0) {
    console.log("No video folders found under videos/.");
    return;
  }

  let hasErrors = false;
  for (const slug of slugs) {
    const dir = path.join(videosRoot, slug);
    try {
      const [manifestRaw, boardRaw] = await Promise.all([
        fs.readFile(path.join(dir, "scenes.json"), "utf8"),
        fs.readFile(path.join(dir, "board.drawlel.json"), "utf8"),
      ]);
      const manifest = JSON.parse(manifestRaw);
      const board = JSON.parse(boardRaw);
      const { errors, warnings, maxFrameWords } = validate(manifest, board, { minimal });
      const modeTag = minimal ? " [minimal]" : "";

      if (errors.length === 0) {
        console.log(
          `[PASS] ${slug}${modeTag} (${manifest.scenes.length} scenes, ${board.elements.length} elements, max ${maxFrameWords} words/frame, ${warnings.length} warning${warnings.length === 1 ? "" : "s"})`
        );
      } else {
        hasErrors = true;
        console.error(`[FAIL] ${slug}${modeTag}`);
        for (const e of errors) console.error(`  ERROR: ${e}`);
      }
      for (const w of warnings) console.warn(`  WARN:  ${w}`);
    } catch (err) {
      hasErrors = true;
      console.error(`[FAIL] ${slug}: ${err.message}`);
    }
  }

  if (hasErrors) process.exit(1);
}

main();
