#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import { isValidSlug, validateVideoDataDetailed } from "../src/lib/validateCore.mjs";

async function main() {
  const rawArgs = process.argv.slice(2);
  const minimal = rawArgs.includes("--minimal");
  const rich = rawArgs.includes("--rich");
  const args = rawArgs.filter((a) => a !== "--minimal" && a !== "--rich");
  const videosRoot = process.env.DRAWLEL_VIDEOS_DIR?.trim()
    ? path.resolve(process.env.DRAWLEL_VIDEOS_DIR.trim())
    : path.join(process.cwd(), "videos");
  let slugs = args;

  if (slugs.length === 0) {
    try {
      const entries = await fs.readdir(videosRoot, { withFileTypes: true });
      slugs = entries
        .filter((e) => e.isDirectory() && isValidSlug(e.name))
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
  const resolvedRoot = path.resolve(videosRoot);

  for (const slug of slugs) {
    if (!isValidSlug(slug)) {
      hasErrors = true;
      console.error(`[FAIL] ${slug}: Invalid video slug.`);
      continue;
    }
    const dir = path.resolve(resolvedRoot, slug);
    if (path.dirname(dir) !== resolvedRoot) {
      hasErrors = true;
      console.error(`[FAIL] ${slug}: Path escapes videos directory.`);
      continue;
    }
    try {
      const [realRoot, realDir] = await Promise.all([
        fs.realpath(resolvedRoot),
        fs.realpath(dir),
      ]);
      if (path.dirname(realDir) !== realRoot) {
        hasErrors = true;
        console.error(`[FAIL] ${slug}: Symlink escapes videos directory.`);
        continue;
      }
      const [manifestRaw, boardRaw] = await Promise.all([
        fs.readFile(path.join(realDir, "scenes.json"), "utf8"),
        fs.readFile(path.join(realDir, "board.drawlel.json"), "utf8"),
      ]);
      const manifest = JSON.parse(manifestRaw);
      const board = JSON.parse(boardRaw);
      const { errors, warnings, maxFrameWords, richness } = validateVideoDataDetailed(
        manifest,
        board,
        { minimal, rich }
      );
      const tags = [minimal ? "minimal" : null, rich ? "rich" : null].filter(Boolean);
      const modeTag = tags.length > 0 ? ` [${tags.join("+")}]` : "";

      if (errors.length === 0) {
        console.log(
          `[PASS] ${slug}${modeTag} (${manifest.scenes.length} scenes, ${board.elements.length} elements, max ${maxFrameWords} words/frame, richness ${richness.averageScore}/100, ${warnings.length} warning${warnings.length === 1 ? "" : "s"})`
        );
      } else {
        hasErrors = true;
        console.error(`[FAIL] ${slug}${modeTag}`);
        for (const e of errors) console.error(`  ERROR: ${e.message}`);
      }
      for (const w of warnings) console.warn(`  WARN:  ${w.message}`);
    } catch (err) {
      hasErrors = true;
      console.error(`[FAIL] ${slug}: ${err.message}`);
    }
  }

  if (hasErrors) process.exit(1);
}

main();
