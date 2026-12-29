# Contributing to Drawlel

Thanks for helping make Drawlel better! Drawlel is a local-first, zero-bloat YouTube chalk whiteboard studio built around a single clean Canvas2D engine and Model Context Protocol (MCP) server.

## Development Setup

```bash
git clone https://github.com/Vassity/Drawlel.git
cd Drawlel
npm install
npm run dev
```

Open `http://127.0.0.1:3777`.

## Before Opening a Pull Request

Run the full verification suite:

```bash
npm run typecheck
npm test
npm run validate-video
npm run build
```

All four commands must pass with zero errors and zero warnings.

## Good Areas to Contribute

- **Chalk icons** — add minimal vector line-art icons in `src/engine/chalkIcons.ts` and expose them in `src/lib/types.ts` + `mcp/server.mjs`.
- **Studio themes** — add cohesive palettes in `src/lib/theme.ts` (verify readable contrast for both cards and graphs).
- **Example boards** — contribute validated vertical 16:9 example boards under `videos/<slug>/` (`npm run validate-video -- --minimal --rich <slug>`).
- **MCP helpers** — improve live agent drawing ergonomics in `mcp/server.mjs`.
- **Cross-platform launchers** — refine Windows, macOS, or Linux launcher ergonomics in `scripts/launch-drawlel.mjs` and `scripts/install-launcher.mjs`.

## Privacy & Cleanliness Guidelines

- Never commit `.env` files, personal paths, API keys, or emails.
- Keep commits minimal, focused, and easy to review.
- Keep Drawlel's rendering engine dependency-free (no heavy external canvas libraries).

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
