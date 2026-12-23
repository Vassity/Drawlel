# Drawlel — Design Spec

Date: 2026-12-23
Status: Implemented

## Intent
An original, local-first, open-source YouTube chalk whiteboard studio owned end-to-end by Drawlel. Combines a custom HiDPI Canvas2D chalk engine with living motion effects, a 16:9 scene-by-scene presentation stage, a hidden synced Presenter Notes window, a live MCP server so AI agents can draw directly onto the board, and a one-click desktop app launcher.

## Goals
1. **Original HiDPI chalk engine** (`src/engine/chalkRenderer.ts`): zero external whiteboard dependencies, procedural obsidian slate grain, deterministic multi-pass chalk strokes, progressive draw-on animation, animated glowing flow arrows, subtle chalk dust motes, glowing laser comet trail, and interactive drawing/editing tools.
2. **Scene-by-Scene 16:9 Presentation Mode**:
   - Boards live in `videos/<slug>/` (`scenes.json` + `board.drawlel.json`).
   - Smooth ease-out camera pan & zoom between `1920×1080` frames.
   - `P` toggles zero-chrome OBS Clean Mode.
3. **Hidden Dual-Window Presenter Notes**:
   - `/presenter/<slug>` synced via `BroadcastChannel` (+ `localStorage` fallback) and live SSE updates.
   - Shows only active scene title, opening hook line, concise bullet cues, must-hit numbers, timer, and next-scene teaser.
4. **Live MCP Server (`mcp/server.mjs`)**:
   - Official `@modelcontextprotocol/sdk` stdio server exposing 11 tools for creating boards, adding scenes, drawing diagrams/elements, editing notes, switching scenes, and replaying animations — streamed live to the open browser via `/api/events` (SSE).
5. **One-Click Local Desktop Launcher**:
   - `scripts/launch-drawlel.sh` + `scripts/install-launcher.sh` install the `drawlel` CLI command, SVG icon, and Linux `.desktop` launcher so typing **Drawlel** starts the local server (`http://127.0.0.1:3777`) and opens the browser.
