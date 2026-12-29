#!/usr/bin/env node
/**
 * Exports real 1920x1080 showcase PNGs directly from Drawlel's live Canvas2D
 * engine using Playwright + headless Chromium, plus a 2x2 theme comparison grid.
 */
import { spawn, execFileSync } from "node:child_process";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";

const PORT = 3791;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const OUT_DIR = path.join(process.cwd(), "docs", "assets");

const SHOTS = [
  {
    slug: "agent-swarm-architecture",
    scene: 1,
    theme: "obsidian",
    file: "showcase-swarm-obsidian.png",
  },
  {
    slug: "agent-swarm-architecture",
    scene: 2,
    theme: "slate",
    file: "showcase-swarm-graph-slate.png",
  },
  {
    slug: "agent-swarm-architecture",
    scene: 5,
    theme: "graphite",
    file: "showcase-swarm-bars-graphite.png",
  },
  {
    slug: "agent-swarm-architecture",
    scene: 7,
    theme: "obsidian",
    file: "showcase-swarm-donut-obsidian.png",
  },
  {
    slug: "sample-llm-inference",
    scene: 1,
    theme: "obsidian",
    file: "showcase-llm-phases-obsidian.png",
  },
  {
    slug: "sample-llm-inference",
    scene: 4,
    theme: "forest",
    file: "showcase-llm-kv-forest.png",
  },
  {
    slug: "sample-llm-inference",
    scene: 5,
    theme: "paper",
    file: "showcase-llm-levers-paper.png",
  },
  {
    slug: "futuristic-visual-showcase",
    scene: 1,
    theme: "obsidian",
    file: "showcase-future-orbit-obsidian.png",
  },
  {
    slug: "futuristic-visual-showcase",
    scene: 2,
    theme: "slate",
    file: "showcase-future-iso-slate.png",
  },
  {
    slug: "futuristic-visual-showcase",
    scene: 3,
    theme: "graphite",
    file: "showcase-future-gpu-graphite.png",
  },
  {
    slug: "futuristic-visual-showcase",
    scene: 5,
    theme: "obsidian",
    file: "showcase-future-radar-obsidian.png",
  },
  {
    slug: "futuristic-visual-showcase",
    scene: 7,
    theme: "slate",
    file: "showcase-future-rocket-slate.png",
  },
  {
    slug: "futuristic-visual-showcase",
    scene: 8,
    theme: "paper",
    file: "showcase-future-vault-paper.png",
  },
];

async function waitForServer(timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/api/videos`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("Timed out waiting for Drawlel server.");
}

async function resolvePlaywright() {
  try {
    return await import("playwright");
  } catch {
    if (process.env.PLAYWRIGHT_PATH) {
      return await import(process.env.PLAYWRIGHT_PATH);
    }
    throw new Error(
      "Playwright is required to export showcase PNGs. Install it (npm install -D playwright) or set PLAYWRIGHT_PATH to its index.mjs entrypoint."
    );
  }
}

function findChromeExecutable() {
  if (process.env.CHROME_PATH && fsSync.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates =
    process.platform === "win32"
      ? [
          "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
        ]
      : process.platform === "darwin"
        ? [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Chromium.app/Contents/MacOS/Chromium",
          ]
        : ["/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome"];
  return candidates.find((p) => fsSync.existsSync(p));
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const { chromium } = await resolvePlaywright();

  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const server = spawn(
    process.execPath,
    [nextBin, "start", "-p", String(PORT), "-H", "127.0.0.1"],
    { stdio: "ignore", windowsHide: true }
  );

  try {
    await waitForServer();
    const executablePath = findChromeExecutable();
    const browser = await chromium.launch({
      headless: true,
      ...(executablePath ? { executablePath } : {}),
    });
    try {
      for (const shot of SHOTS) {
        const context = await browser.newContext({
          viewport: { width: 1920, height: 1080 },
          deviceScaleFactor: 1,
        });
        const page = await context.newPage();
        await page.addInitScript((themeId) => {
          window.localStorage.setItem("drawlel:theme", themeId);
          window.localStorage.setItem(
            "drawlel:trail-config",
            JSON.stringify({ enabled: false, style: "comet", color: "#fb6f7c", thickness: 1, glow: 0.65, durationMs: 800 })
          );
        }, shot.theme);

        await page.goto(`${BASE_URL}/present/${shot.slug}?scene=${shot.scene}`, {
          waitUntil: "networkidle",
        });

        // Switch to spotless OBS Clean Mode (P) and disable draw-on animation (M) so everything is 100% settled
        await page.waitForSelector("canvas");
        await page.waitForTimeout(160);
        await page.keyboard.press("p");
        await page.waitForTimeout(420);
        // Ensure every element has completed its progressive draw-on entrance
        await page.waitForTimeout(1450);

        const outPath = path.join(OUT_DIR, shot.file);
        const canvas = page.locator("canvas").first();
        await canvas.screenshot({ path: outPath });
        await context.close();
        console.log(`[EXPORTED] ${shot.file} (${shot.theme})`);
      }
    } finally {
      await browser.close();
    }

    // Build crisp 2x2 theme comparison composite via ImageMagick
    const gridOut = path.join(OUT_DIR, "showcase-themes-grid.png");
    execFileSync("magick", [
      "(",
      path.join(OUT_DIR, "showcase-swarm-obsidian.png"),
      "-resize", "960x540",
      path.join(OUT_DIR, "showcase-swarm-graph-slate.png"),
      "-resize", "960x540",
      "+append",
      ")",
      "(",
      path.join(OUT_DIR, "showcase-llm-kv-forest.png"),
      "-resize", "960x540",
      path.join(OUT_DIR, "showcase-llm-levers-paper.png"),
      "-resize", "960x540",
      "+append",
      ")",
      "-append",
      gridOut,
    ]);
    console.log(`[EXPORTED] showcase-themes-grid.png (1920x1080 2x2 composite)`);
  } finally {
    server.kill("SIGTERM");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
