#!/usr/bin/env node
/**
 * Cross-platform Drawlel launcher (Windows, macOS, Linux).
 * Pure Node.js built-ins only — zero bash/setsid/readlink/ss dependencies.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = path.resolve(__dirname, "..");

function getConfigDir() {
  if (process.platform === "win32") {
    return path.join(process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"), "drawlel");
  }
  if (process.platform === "darwin") {
    const appSupport = path.join(os.homedir(), "Library", "Application Support", "drawlel");
    const xdg = path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config"), "drawlel");
    return fs.existsSync(path.join(xdg, "env")) ? xdg : appSupport;
  }
  return path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config"), "drawlel");
}

function getCacheDir() {
  if (process.platform === "win32") {
    return path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"), "drawlel");
  }
  if (process.platform === "darwin") {
    return path.join(os.homedir(), "Library", "Caches", "drawlel");
  }
  return path.join(process.env.XDG_CACHE_HOME || path.join(os.homedir(), ".cache"), "drawlel");
}

function loadEnvFile(envFile) {
  if (!fs.existsSync(envFile)) return;
  const lines = fs.readFileSync(envFile, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).replace(/^export\s+/, "").trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(getConfigDir(), "env"));

const RAW_PORT = String(process.env.DRAWLEL_PORT || "3777").trim();
const PORT_NUM = Number(RAW_PORT);
if (!Number.isInteger(PORT_NUM) || PORT_NUM < 1 || PORT_NUM > 65535) {
  throw new Error(`Invalid DRAWLEL_PORT "${RAW_PORT}". Expected an integer between 1 and 65535.`);
}
const PORT = String(PORT_NUM);
const HOST = "127.0.0.1";
const URL = `http://${HOST}:${PORT}`;
const CACHE_DIR = getCacheDir();
const PID_FILE = path.join(CACHE_DIR, "server.pid");
const BUILD_STAMP_FILE = path.join(CACHE_DIR, "server.build_id");
const LOG_FILE = path.join(CACHE_DIR, "server.log");

fs.mkdirSync(CACHE_DIR, { recursive: true });

function isRunning() {
  return new Promise((resolve) => {
    const req = http.get(`${URL}/api/videos`, { timeout: 1000 }, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.on("error", () => resolve(false));
    req.on("timeout", () => {
      req.destroy();
      resolve(false);
    });
  });
}

function openBrowser(targetUrl) {
  try {
    if (process.platform === "win32") {
      spawn("cmd", ["/c", "start", "", targetUrl], {
        detached: true,
        stdio: "ignore",
        windowsHide: true,
      }).unref();
    } else if (process.platform === "darwin") {
      spawn("open", [targetUrl], { detached: true, stdio: "ignore" }).unref();
    } else {
      const child = spawn("xdg-open", [targetUrl], { detached: true, stdio: "ignore" });
      child.on("error", () => console.log(`Open Drawlel at: ${targetUrl}`));
      child.unref();
    }
  } catch {
    console.log(`Open Drawlel at: ${targetUrl}`);
  }
}

function readTrimmed(filePath) {
  try {
    return fs.readFileSync(filePath, "utf8").trim();
  } catch {
    return "";
  }
}

function isPidAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function stopServer() {
  let stopped = false;
  const pid = Number.parseInt(readTrimmed(PID_FILE), 10);
  if (Number.isInteger(pid) && pid > 0 && isPidAlive(pid)) {
    try {
      process.kill(pid, "SIGTERM");
      stopped = true;
    } catch {
      try {
        process.kill(pid);
        stopped = true;
      } catch {
        // ignore
      }
    }
  }
  try {
    fs.unlinkSync(PID_FILE);
  } catch {
    // ignore
  }
  try {
    fs.unlinkSync(BUILD_STAMP_FILE);
  } catch {
    // ignore
  }
  if (stopped) {
    for (let i = 0; i < 30; i++) {
      if (!Number.isInteger(pid) || pid <= 0 || !isPidAlive(pid)) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    console.log(`Stopped Drawlel server on port ${PORT}.`);
  }
}

function getLatestMtimeMs(targetPath) {
  let latest = 0;
  if (!fs.existsSync(targetPath)) return 0;
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) return stat.mtimeMs;
  if (stat.isDirectory()) {
    for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === ".next" || entry.name === ".git") {
        continue;
      }
      const sub = getLatestMtimeMs(path.join(targetPath, entry.name));
      if (sub > latest) latest = sub;
    }
  }
  return latest;
}

function needsBuild() {
  const buildIdPath = path.join(PROJECT_DIR, ".next", "BUILD_ID");
  if (!fs.existsSync(buildIdPath)) return true;
  const buildTime = fs.statSync(buildIdPath).mtimeMs;
  const sources = [
    path.join(PROJECT_DIR, "src"),
    path.join(PROJECT_DIR, "package.json"),
    path.join(PROJECT_DIR, "next.config.ts"),
  ];
  return sources.some((p) => getLatestMtimeMs(p) > buildTime);
}

function runBuild() {
  return new Promise((resolve, reject) => {
    const logFd = fs.openSync(LOG_FILE, "a");
    fs.writeSync(logFd, `[${new Date().toISOString()}] Building Drawlel...\n`);
    let nextBin;
    try {
      nextBin = resolveNextBin();
    } catch (err) {
      fs.closeSync(logFd);
      reject(err);
      return;
    }
    const child = spawn(process.execPath, [nextBin, "build"], {
      cwd: PROJECT_DIR,
      stdio: ["ignore", logFd, logFd],
      windowsHide: true,
    });
    child.on("error", (err) => {
      fs.closeSync(logFd);
      reject(err);
    });
    child.on("close", (code) => {
      fs.closeSync(logFd);
      if (code === 0) resolve();
      else reject(new Error(`Build failed (exit ${code}). Check logs at ${LOG_FILE}`));
    });
  });
}

function resolveNextBin() {
  const jsEntry = path.join(PROJECT_DIR, "node_modules", "next", "dist", "bin", "next");
  if (fs.existsSync(jsEntry)) return jsEntry;
  throw new Error(`Could not find Next.js binary at ${jsEntry}. Run "npm install" first.`);
}

async function main() {
  const arg = process.argv[2] || "";
  if (arg === "--mcp") {
    const child = spawn(process.execPath, [path.join(PROJECT_DIR, "mcp", "server.mjs")], {
      cwd: PROJECT_DIR,
      stdio: "inherit",
    });
    child.on("close", (code) => process.exit(code ?? 0));
    return;
  }

  if (arg === "--status") {
    if (await isRunning()) {
      console.log(`Drawlel is running at ${URL}`);
      process.exit(0);
    }
    console.log("Drawlel is not running.");
    process.exit(1);
  }

  if (arg === "--stop") {
    await stopServer();
    process.exit(0);
  }

  const forceRestart = arg === "--restart" || arg === "--restart-no-open";
  const openAfter = arg !== "--restart-no-open";

  let rebuilt = false;
  if (needsBuild()) {
    await runBuild();
    rebuilt = true;
  }

  const diskBuildId = readTrimmed(path.join(PROJECT_DIR, ".next", "BUILD_ID"));
  const runningBuildId = readTrimmed(BUILD_STAMP_FILE);

  if (await isRunning()) {
    if (forceRestart || rebuilt || (runningBuildId && diskBuildId !== runningBuildId)) {
      await stopServer();
    } else {
      if (openAfter) openBrowser(URL);
      return;
    }
  }

  const nextBin = resolveNextBin();
  const logFd = fs.openSync(LOG_FILE, "a");
  const child = spawn(process.execPath, [nextBin, "start", "-p", PORT, "-H", HOST], {
    cwd: PROJECT_DIR,
    detached: true,
    stdio: ["ignore", logFd, logFd],
    windowsHide: true,
  });
  child.unref();
  fs.closeSync(logFd);

  if (child.pid) {
    fs.writeFileSync(PID_FILE, String(child.pid), "utf8");
  }
  fs.writeFileSync(BUILD_STAMP_FILE, diskBuildId, "utf8");

  for (let i = 0; i < 75; i++) {
    if (await isRunning()) {
      if (openAfter) openBrowser(URL);
      return;
    }
    if (child.pid && !isPidAlive(child.pid)) {
      console.error(`Drawlel failed to start. Check logs at ${LOG_FILE}`);
      process.exit(1);
    }
    await new Promise((r) => setTimeout(r, 200));
  }

  console.error(`Timed out waiting for Drawlel at ${URL}. Check logs at ${LOG_FILE}`);
  process.exit(1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
