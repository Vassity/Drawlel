# Security Policy

## Local-First Security Model

Drawlel is designed strictly for local creator workstations:
- The Next.js server binds to **`127.0.0.1`** only (not exposed publicly on your LAN or internet by default).
- All video board slugs are strictly validated (`^[a-z0-9][a-z0-9-]{0,79}$`) and resolved inside `videos/` to prevent path traversal.
- Drawlel includes **no telemetry, no cloud sync, no external databases, and no third-party tracking**.
- The MCP server (`mcp/server.mjs`) communicates over local `stdio` and posts live refresh pings only to `DRAWLEL_URL` (default `http://127.0.0.1:3777`).

## Reporting a Vulnerability

If you discover a security issue (such as path traversal, unsafe input handling, or command injection in launcher scripts), please do **not** open a public issue.

Instead, report it privately via **GitHub Security Advisories**:
https://github.com/Vassity/Drawlel/security/advisories/new

Include reproduction steps, affected version/commit, and any suggested fix. We aim to acknowledge reports promptly and ship a patch on `main`.
