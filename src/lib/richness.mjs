/**
 * Shared visual richness & anti-box analyzer for Drawlel boards.
 * Works identically in Node CLI validator, TypeScript validation, MCP server, and tests.
 */

export const VALID_VISUAL_STYLES = [
  "chalk",
  "cyber-chalk",
  "blueprint",
  "neon-hud",
];

export const VALID_BACKDROP_KINDS = [
  "radial-glow",
  "dot-grid",
  "blueprint-grid",
  "iso-grid",
  "orbit-rings",
  "radar",
  "horizon",
  "vignette",
  "waveform",
  "circuit-mesh",
];

export const VALID_CORNER_STYLES = [
  "rounded",
  "chamfer",
  "brackets",
  "blueprint",
];

export const VALID_FILL_STYLES = [
  "hachure",
  "cross-hatch",
  "solid",
  "gradient",
  "glass",
  "none",
];

export const VALID_PULSE_STYLES = ["dot", "beam", "chevron"];

export const VALID_ICON_NAMES = [
  "cpu", "memory", "search", "bolt", "clock", "layers", "database", "shield",
  "rocket", "flame", "chart", "check", "loop", "code", "user", "spark",
  "globe", "lock", "brain", "gauge", "gpu", "server", "network", "terminal",
  "browser", "cloud", "container", "git", "pipeline", "key", "eye", "target",
  "wave", "cube", "radar", "wand", "api", "bug", "file", "folder", "nodes",
  "timer", "infinity", "warning",
];

function isStyledRect(el) {
  return (
    (el.cornerStyle && el.cornerStyle !== "rounded") ||
    (typeof el.depth === "number" && el.depth > 0) ||
    el.glow === true ||
    el.pulseGlow === true ||
    (el.accentBar && el.accentBar !== "none") ||
    el.fillStyle === "gradient" ||
    el.fillStyle === "glass"
  );
}

export function analyzeSceneRichness(frameEls) {
  const live = frameEls.filter((el) => el && !el.isDeleted && el.type !== "frame");
  // Exclude header chrome (step pill, title, subtitle) when measuring diagram richness
  const content = live.filter(
    (el) =>
      !(
        typeof el.id === "string" &&
        /-(pill|step|title|sub)$/.test(el.id) &&
        (el.type === "badge" || el.type === "text")
      )
  );

  const distinctTypes = [...new Set(content.map((e) => e.type))].sort();
  const rectEls = content.filter((e) => e.type === "rect");
  const plainRects = rectEls.filter((e) => !isStyledRect(e));
  const plainRectRatio = content.length > 0 ? plainRects.length / content.length : 0;

  const hasBackdrop = content.some((e) => e.type === "backdrop");
  const hasGlowOrDepth = content.some(
    (e) =>
      e.glow === true ||
      e.pulseGlow === true ||
      (typeof e.depth === "number" && e.depth > 0) ||
      e.fillStyle === "gradient" ||
      e.fillStyle === "glass" ||
      (e.cornerStyle && e.cornerStyle !== "rounded")
  );
  const hasPathOrGraph = content.some(
    (e) => e.type === "path" || e.type === "graph" || e.type === "bar"
  );
  const hasNonBoxHero =
    hasPathOrGraph ||
    content.some(
      (e) =>
        e.type === "ellipse" ||
        e.type === "diamond" ||
        e.type === "backdrop" ||
        (e.type === "rect" && isStyledRect(e))
    );
  const hasAtmosphere = hasBackdrop || hasGlowOrDepth;
  const animatedCount = content.filter(
    (e) =>
      e.loopAnimation === true ||
      e.pulseGlow === true ||
      (e.type === "arrow" && (e.animated !== false || e.curved === true)) ||
      (e.type === "path" && e.animated === true) ||
      (e.type === "backdrop" &&
        ["orbit-rings", "radar", "horizon", "waveform", "circuit-mesh"].includes(
          e.backdropKind
        ))
  ).length;

  // Deterministic structural signature to catch consecutive copy-paste layouts
  const counts = {};
  for (const el of content) {
    const key =
      el.type === "backdrop"
        ? `bg:${el.backdropKind || "glow"}`
        : el.type === "graph"
          ? `graph:${el.graphType || "line"}`
          : el.type === "rect"
            ? isStyledRect(el)
              ? `rect:${el.cornerStyle || "styled"}`
              : "rect:plain"
            : el.type;
    counts[key] = (counts[key] || 0) + 1;
  }
  const layoutFingerprint = Object.keys(counts)
    .sort()
    .map((k) => `${k}=${counts[k]}`)
    .join("|");

  // Compute balanced 0..100 richness score
  let score = 0;
  score += Math.min(28, distinctTypes.length * 6);
  if (hasBackdrop) score += 18;
  if (hasGlowOrDepth) score += 16;
  if (hasPathOrGraph) score += 16;
  score += Math.min(12, animatedCount * 4);
  if (content.length >= 4 && plainRectRatio <= 0.25) score += 10;
  else if (plainRectRatio <= 0.45) score += 6;
  else if (plainRectRatio > 0.65) score -= 18;
  score = Math.max(0, Math.min(100, Math.round(score)));

  return {
    elementCount: content.length,
    distinctTypes,
    plainRectCount: plainRects.length,
    plainRectRatio,
    hasBackdrop,
    hasGlowOrDepth,
    hasPathOrGraph,
    hasNonBoxHero,
    hasAtmosphere,
    animatedCount,
    layoutFingerprint,
    score,
  };
}

export function analyzeBoardRichness(manifest, board) {
  const scenes = Array.isArray(manifest?.scenes) ? manifest.scenes : [];
  const elements = Array.isArray(board?.elements) ? board.elements : [];
  const perScene = [];

  for (const scene of scenes) {
    const frameEls = elements.filter(
      (el) => el && !el.isDeleted && el.frameId === scene?.frameId && el.type !== "frame"
    );
    perScene.push({
      sceneId: scene?.id || scene?.frameId || "unknown",
      frameId: scene?.frameId || "",
      ...analyzeSceneRichness(frameEls),
    });
  }

  const averageScore =
    perScene.length > 0
      ? Math.round(perScene.reduce((acc, s) => acc + s.score, 0) / perScene.length)
      : 0;

  return { averageScore, perScene };
}
