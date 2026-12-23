#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BIN_DIR="${HOME}/.local/bin"
APP_DIR="${HOME}/.local/share/applications"
ICON_DIR="${HOME}/.local/share/icons"

mkdir -p "$BIN_DIR" "$APP_DIR" "$ICON_DIR"

chmod +x "${PROJECT_DIR}/scripts/launch-drawlel.sh"
chmod +x "${PROJECT_DIR}/mcp/server.mjs"

ln -sf "${PROJECT_DIR}/scripts/launch-drawlel.sh" "${BIN_DIR}/drawlel"
cp "${PROJECT_DIR}/public/drawlel-icon.svg" "${ICON_DIR}/drawlel.svg"

cat >"${APP_DIR}/drawlel.desktop" <<EOF
[Desktop Entry]
Version=1.0
Type=Application
Name=Drawlel
GenericName=Chalk Whiteboard Presenter
Comment=Launch Drawlel chalk whiteboard studio in your browser
Exec=${BIN_DIR}/drawlel
Icon=${ICON_DIR}/drawlel.svg
Terminal=false
Categories=AudioVideo;Graphics;Presentation;
Keywords=drawlel;chalk;whiteboard;youtube;present;mcp;
StartupNotify=false
EOF

chmod 644 "${APP_DIR}/drawlel.desktop"

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$APP_DIR" >/dev/null 2>&1 || true
fi

echo "Installed Drawlel desktop launcher!"
echo "  Command:  ${BIN_DIR}/drawlel"
echo "  Desktop:  ${APP_DIR}/drawlel.desktop"
echo "  Icon:     ${ICON_DIR}/drawlel.svg"
echo "  MCP bin:  node ${PROJECT_DIR}/mcp/server.mjs"
