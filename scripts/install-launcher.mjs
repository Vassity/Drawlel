#!/usr/bin/env node
/**
 * Cross-platform Drawlel desktop & CLI launcher installer (Windows, macOS, Linux).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = path.resolve(__dirname, "..");
const LAUNCH_SCRIPT = path.join(PROJECT_DIR, "scripts", "launch-drawlel.mjs");
const MCP_SCRIPT = path.join(PROJECT_DIR, "mcp", "server.mjs");
const ICON_SRC = path.join(PROJECT_DIR, "public", "drawlel-icon.svg");

function shQuote(value) {
  return `'${String(value).replace(/'/g, "'\\''")}'`;
}

function installLinux() {
  const binDir = path.join(os.homedir(), ".local", "bin");
  const appDir = path.join(os.homedir(), ".local", "share", "applications");
  const iconDir = path.join(os.homedir(), ".local", "share", "icons");
  fs.mkdirSync(binDir, { recursive: true });
  fs.mkdirSync(appDir, { recursive: true });
  fs.mkdirSync(iconDir, { recursive: true });

  const binPath = path.join(binDir, "drawlel");
  const iconPath = path.join(iconDir, "drawlel.svg");
  const desktopPath = path.join(appDir, "drawlel.desktop");

  fs.writeFileSync(
    binPath,
    `#!/usr/bin/env sh\nexec node ${shQuote(LAUNCH_SCRIPT)} "$@"\n`,
    { encoding: "utf8", mode: 0o755 }
  );
  fs.chmodSync(binPath, 0o755);
  fs.chmodSync(LAUNCH_SCRIPT, 0o755);
  fs.chmodSync(MCP_SCRIPT, 0o755);
  if (fs.existsSync(ICON_SRC)) {
    fs.copyFileSync(ICON_SRC, iconPath);
  }

  const desktop = `[Desktop Entry]
Version=1.0
Type=Application
Name=Drawlel
GenericName=Chalk Whiteboard Presenter
Comment=Launch Drawlel chalk whiteboard studio in your browser
Exec=${binPath}
Icon=${iconPath}
Terminal=false
Categories=AudioVideo;Graphics;Presentation;
Keywords=drawlel;chalk;whiteboard;youtube;present;mcp;
StartupNotify=false
`;
  fs.writeFileSync(desktopPath, desktop, { encoding: "utf8", mode: 0o644 });

  try {
    execFileSync("update-desktop-database", [appDir], { stdio: "ignore" });
  } catch {
    // Optional utility
  }

  console.log("Installed Drawlel desktop launcher (Linux)!");
  console.log(`  Command:  ${binPath}`);
  console.log(`  Desktop:  ${desktopPath}`);
  console.log(`  Icon:     ${iconPath}`);
  console.log(`  MCP bin:  node "${MCP_SCRIPT}"`);
}

function installMac() {
  const binDir = path.join(os.homedir(), ".local", "bin");
  const appsDir = path.join(os.homedir(), "Applications");
  const appBundle = path.join(appsDir, "Drawlel.app");
  const macOsDir = path.join(appBundle, "Contents", "MacOS");
  fs.mkdirSync(binDir, { recursive: true });
  fs.mkdirSync(macOsDir, { recursive: true });

  const binPath = path.join(binDir, "drawlel");
  fs.writeFileSync(
    binPath,
    `#!/usr/bin/env sh\nexec ${shQuote(process.execPath)} ${shQuote(LAUNCH_SCRIPT)} "$@"\n`,
    { encoding: "utf8", mode: 0o755 }
  );
  fs.chmodSync(binPath, 0o755);

  const launcherExec = path.join(macOsDir, "Drawlel");
  fs.writeFileSync(
    launcherExec,
    `#!/usr/bin/env sh\nexec ${shQuote(process.execPath)} ${shQuote(LAUNCH_SCRIPT)}\n`,
    { encoding: "utf8", mode: 0o755 }
  );
  fs.chmodSync(launcherExec, 0o755);

  const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>Drawlel</string>
  <key>CFBundleDisplayName</key><string>Drawlel</string>
  <key>CFBundleIdentifier</key><string>dev.vassity.drawlel</string>
  <key>CFBundleVersion</key><string>1.0.0</string>
  <key>CFBundleExecutable</key><string>Drawlel</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>LSUIElement</key><true/>
</dict>
</plist>
`;
  fs.writeFileSync(path.join(appBundle, "Contents", "Info.plist"), plist, "utf8");

  console.log("Installed Drawlel launcher (macOS)!");
  console.log(`  App:      ${appBundle}`);
  console.log(`  Command:  ${binPath}`);
  console.log(`  MCP bin:  node "${MCP_SCRIPT}"`);
}

function installWindows() {
  const localDir = path.join(
    process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"),
    "Drawlel"
  );
  fs.mkdirSync(localDir, { recursive: true });
  const cmdPath = path.join(localDir, "drawlel.cmd");
  fs.writeFileSync(
    cmdPath,
    `@echo off\r\n"${process.execPath}" "${LAUNCH_SCRIPT}" %*\r\n`,
    "utf8"
  );

  const startMenuDir = path.join(
    process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"),
    "Microsoft",
    "Windows",
    "Start Menu",
    "Programs"
  );
  const lnkPath = path.join(startMenuDir, "Drawlel.lnk");
  try {
    const ps = [
      `$s=(New-Object -COM WScript.Shell).CreateShortcut('${lnkPath.replace(/'/g, "''")}')`,
      `$s.TargetPath='${process.execPath.replace(/'/g, "''")}'`,
      `$s.Arguments='"${LAUNCH_SCRIPT.replace(/'/g, "''")}"'`,
      `$s.WorkingDirectory='${PROJECT_DIR.replace(/'/g, "''")}'`,
      `$s.Description='Launch Drawlel chalk whiteboard studio'`,
      `$s.Save()`,
    ].join(";");
    execFileSync("powershell", ["-NoProfile", "-Command", ps], { stdio: "ignore" });
  } catch {
    console.warn("Note: Could not create Start Menu shortcut automatically.");
  }

  console.log("Installed Drawlel launcher (Windows)!");
  console.log(`  Command:  ${cmdPath}`);
  console.log(`  Shortcut: ${lnkPath}`);
  console.log(`  MCP bin:  node "${MCP_SCRIPT}"`);
}

if (process.platform === "win32") {
  installWindows();
} else if (process.platform === "darwin") {
  installMac();
} else {
  installLinux();
}
