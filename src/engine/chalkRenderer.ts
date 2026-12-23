import type {
  CameraState,
  DrawlelBoardFile,
  DrawlelElement,
} from "../lib/types";
import { easeOutCubic } from "../lib/camera";
import {
  computeEphemeralAlpha,
  DEFAULT_ARROW_PULSE_PERIOD_MS,
  DEFAULT_LOOP_DURATION_MS,
  DEFAULT_LOOP_FADE_RESET_MS,
  DEFAULT_LOOP_HOLD_MS,
  shouldAnimateArrow,
  shouldLoopElement,
  type EphemeralInk,
} from "../lib/effects";
import { drawChalkIcon } from "./chalkIcons";

export interface LaserPoint {
  x: number;
  y: number;
  time: number;
}

export interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

export interface MarqueeRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type TrailStyle = "comet" | "chalk-dust" | "ribbon" | "pulse";

export interface TrailConfig {
  enabled: boolean;
  style: TrailStyle;
  color: string;
  thickness: number; // 0.5 .. 2.5
  glow: number; // 0 .. 1
  durationMs: number; // 350 .. 1600
}

export const DEFAULT_TRAIL_CONFIG: TrailConfig = {
  enabled: true,
  style: "comet",
  color: "#fb6f7c",
  thickness: 1,
  glow: 0.65,
  durationMs: 800,
};

export interface RenderOptions {
  camera: CameraState;
  viewportW: number;
  viewportH: number;
  nowMs: number;
  sceneElapsedMs: number;
  elementAnimStarts: Map<string, number>;
  animateDrawOn: boolean;
  loopsEnabled?: boolean;
  arrowEffectsEnabled?: boolean;
  cleanMode: boolean;
  overviewMode: boolean;
  activeFrameId: string | null;
  selectedIds: Set<string>;
  marquee: MarqueeRect | null;
  ephemeralInk?: EphemeralInk[];
  laserTrail: LaserPoint[];
  trailConfig: TrailConfig;
  dustMotes: DustMote[];
  showDust: boolean;
  grainPattern: CanvasPattern | null;
  backgroundColor?: string;
  themeAccent?: string;
  isLight?: boolean;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Pure deep velvety dark blackboard tooth texture (#050806).
 * Subtle organic micro-grain only — zero washed-out bright haze.
 */
function adaptColorForTheme(color: string, isLight: boolean): string {
  if (!isLight) return color;
  const c = color.toLowerCase();
  if (c === "#f4f7f5" || c === "#f2f5f9" || c === "#f1f5f9" || c === "#eef2f7" || c === "#ffffff") return "#18181b";
  if (c === "#98a8a0" || c === "#94a3b8" || c === "#98a6b8") return "#57534e";
  if (c === "#4ade80" || c === "#34e89e" || c === "#5eead4" || c === "#86efac") return "#15803d";
  if (c === "#5b8cff" || c === "#56d4ff" || c === "#5ad2ff") return "#1d4ed8";
  if (c === "#facc15" || c === "#fbbf24" || c === "#fcd34d") return "#b45309";
  if (c === "#fb6f7c" || c === "#fda4af") return "#be123c";
  if (c === "#c084fc" || c === "#c4b5fd") return "#6d28d9";
  return color;
}

export function createChalkGrainPattern(
  ctx: CanvasRenderingContext2D,
  baseBg = "#050806",
  lightRgba = "215, 232, 222",
  darkRgba = "0, 0, 0"
): CanvasPattern | null {
  const size = 256;
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const g = off.getContext("2d");
  if (!g) return null;

  g.fillStyle = baseBg;
  g.fillRect(0, 0, size, size);

  const rand = mulberry32(73319);
  for (let i = 0; i < 1900; i++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    const light = rand() > 0.45;
    const a = light ? 0.012 + rand() * 0.02 : 0.018 + rand() * 0.028;
    g.fillStyle = light
      ? `rgba(${lightRgba}, ${a.toFixed(3)})`
      : `rgba(${darkRgba}, ${a.toFixed(3)})`;
    g.fillRect(x, y, 1, 1);
  }

  return ctx.createPattern(off, "repeat");
}

export function createDustMotes(count = 28): DustMote[] {
  const rand = mulberry32(99173);
  const motes: DustMote[] = [];
  for (let i = 0; i < count; i++) {
    motes.push({
      x: rand(),
      y: rand(),
      vx: (rand() - 0.5) * 0.006,
      vy: -0.002 - rand() * 0.005,
      size: 0.8 + rand() * 1.4,
      alpha: 0.03 + rand() * 0.075,
      phase: rand() * Math.PI * 2,
    });
  }
  return motes;
}

function getFontCss(
  family: DrawlelElement["fontFamily"],
  size: number,
  bold = false
): string {
  const weight = bold ? "700" : "500";
  if (family === "mono") {
    return `${weight} ${size}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
  }
  if (family === "sans") {
    return `${weight} ${size}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`;
  }
  return `${weight} ${size}px "Chalkboard SE", "Segoe Print", "Bradley Hand", "Comic Neue", ui-sans-serif, system-ui, sans-serif`;
}

/** Deterministic sketchy chalk wobble along polyline segments. */
function buildChalkPath(
  pts: Array<[number, number]>,
  seed: number,
  wobbleAmp: number,
  segmentLen = 22
): Array<[number, number]> {
  if (pts.length < 2) return pts;
  const rand = mulberry32(seed);
  const out: Array<[number, number]> = [pts[0]];

  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.01) continue;
    const steps = Math.max(1, Math.round(dist / segmentLen));
    const nx = -dy / dist;
    const ny = dx / dist;

    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const taper = Math.sin(t * Math.PI);
      const jitter =
        s === steps
          ? (rand() - 0.5) * wobbleAmp * 0.45
          : (rand() - 0.5) * 2 * wobbleAmp * (0.4 + 0.6 * taper);
      out.push([x1 + dx * t + nx * jitter, y1 + dy * t + ny * jitter]);
    }
  }
  return out;
}

/** Smooth Catmull-Rom curve interpolation for organic flowing chalk arrows. */
function smoothSplinePoints(
  controlPts: Array<[number, number]>,
  samplesPerSeg = 14
): Array<[number, number]> {
  if (controlPts.length < 3) return controlPts;
  const pts: Array<[number, number]> = [];
  const n = controlPts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = controlPts[Math.max(0, i - 1)];
    const p1 = controlPts[i];
    const p2 = controlPts[i + 1];
    const p3 = controlPts[Math.min(n - 1, i + 2)];
    for (let s = 0; s < samplesPerSeg; s++) {
      const t = s / samplesPerSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      pts.push([x, y]);
    }
  }
  pts.push(controlPts[n - 1]);
  return pts;
}

function slicePolylineByProgress(
  pts: Array<[number, number]>,
  progress: number
): { pts: Array<[number, number]>; endPoint: [number, number]; angle: number } {
  if (pts.length < 2 || progress >= 0.999) {
    const last = pts[pts.length - 1] ?? [0, 0];
    const prev = pts[pts.length - 2] ?? last;
    return {
      pts,
      endPoint: last,
      angle: Math.atan2(last[1] - prev[1], last[0] - prev[0]),
    };
  }
  if (progress <= 0.001) {
    return { pts: [pts[0]], endPoint: pts[0], angle: 0 };
  }

  let total = 0;
  const lens: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    lens.push(d);
    total += d;
  }

  const target = total * progress;
  let acc = 0;
  const out: Array<[number, number]> = [pts[0]];
  let angle = 0;

  for (let i = 0; i < lens.length; i++) {
    const seg = lens[i];
    if (acc + seg >= target) {
      const remain = seg > 0 ? (target - acc) / seg : 0;
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const ex = p1[0] + (p2[0] - p1[0]) * remain;
      const ey = p1[1] + (p2[1] - p1[1]) * remain;
      out.push([ex, ey]);
      angle = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
      return { pts: out, endPoint: [ex, ey], angle };
    }
    acc += seg;
    out.push(pts[i + 1]);
    angle = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
  }

  const last = pts[pts.length - 1];
  return { pts: out, endPoint: last, angle };
}

function pointAlongPolyline(
  pts: Array<[number, number]>,
  t: number
): [number, number] {
  if (pts.length === 0) return [0, 0];
  if (pts.length === 1) return pts[0];
  let total = 0;
  const lens: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    lens.push(d);
    total += d;
  }
  const target = total * (((t % 1) + 1) % 1);
  let acc = 0;
  for (let i = 0; i < lens.length; i++) {
    if (acc + lens[i] >= target) {
      const u = lens[i] > 0 ? (target - acc) / lens[i] : 0;
      return [
        pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u,
        pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u,
      ];
    }
    acc += lens[i];
  }
  return pts[pts.length - 1];
}

function roundedRectPoints(
  x: number,
  y: number,
  w: number,
  h: number,
  r = 14
): Array<[number, number]> {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  const pts: Array<[number, number]> = [];
  const corners: Array<[number, number, number, number]> = [
    [x + w - rad, y + rad, -Math.PI / 2, 0],
    [x + w - rad, y + h - rad, 0, Math.PI / 2],
    [x + rad, y + h - rad, Math.PI / 2, Math.PI],
    [x + rad, y + rad, Math.PI, Math.PI * 1.5],
  ];
  for (const [cx, cy, a0, a1] of corners) {
    for (let i = 0; i <= 3; i++) {
      const a = a0 + ((a1 - a0) * i) / 3;
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
  }
  pts.push(pts[0]);
  return pts;
}

function tracePolyline(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>
) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
}

/**
 * Crisp diagonal chalk hachure / cross-hatch fill inside the current clip region.
 * Gives Drawlel cards that unmistakable hand-drawn studio blackboard texture.
 */
function drawChalkHachureFill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  alpha: number,
  seed: number,
  cross = false,
  spacing = 15
) {
  const rand = mulberry32(seed ^ 0x3b71);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.globalAlpha = alpha;

  const span = w + h;
  ctx.beginPath();
  for (let d = -h; d < span; d += spacing) {
    const jitter = (rand() - 0.5) * 1.8;
    const x1 = x + d + jitter;
    const y1 = y + h + 4;
    const x2 = x + d + h * 0.92 + jitter;
    const y2 = y - 4;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  if (cross) {
    for (let d = -h; d < span; d += spacing * 1.15) {
      const jitter = (rand() - 0.5) * 1.8;
      ctx.moveTo(x + d + jitter, y - 4);
      ctx.lineTo(x + d + h * 0.92 + jitter, y + h + 4);
    }
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Authentic double-pass hand-sketched chalk stroke.
 * Looks organic, warm, tactile, and razor-sharp on deep #050806 blackboard.
 */
function strokeChalkPolyline(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  color: string,
  width: number,
  alpha: number,
  seed: number,
  dashed = false,
  highlighter = false
) {
  if (pts.length < 2 || alpha <= 0.01) return;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (highlighter) {
    ctx.globalAlpha = alpha * 0.36;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    tracePolyline(ctx, pts);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (dashed) {
    ctx.setLineDash([width * 3.4, width * 2.5]);
  }

  // Pass 1: subtle soft color halo for high-contrast studio pop on pure black
  ctx.globalAlpha = alpha * 0.16;
  ctx.strokeStyle = color;
  ctx.lineWidth = width * 2.25;
  tracePolyline(ctx, pts);
  ctx.stroke();

  // Pass 2: primary chalk stroke
  ctx.globalAlpha = alpha * 0.94;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  tracePolyline(ctx, pts);
  ctx.stroke();

  // Pass 3: subtle offset second hand-sketch pass (sells real hand-drawn character!)
  if (!dashed && pts.length >= 3) {
    const sketchOffset = buildChalkPath(pts, seed ^ 0x9931, 0.95, 28);
    ctx.globalAlpha = alpha * 0.42;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, width * 0.56);
    tracePolyline(ctx, sketchOffset);
    ctx.stroke();
  }

  ctx.restore();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  fontSize: number,
  align: "left" | "center" | "right" = "left"
): number {
  const lineHeight = fontSize * 1.28;
  const paragraphs = text.split("\n");
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para) {
      lines.push("");
      continue;
    }
    if (maxWidth <= 0) {
      lines.push(para);
      continue;
    }
    const words = para.split(" ");
    let current = words[0] ?? "";
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }

  ctx.textAlign = align;
  ctx.textBaseline = "top";
  const anchorX =
    align === "center"
      ? x + maxWidth / 2
      : align === "right"
        ? x + maxWidth
        : x;

  lines.forEach((line, idx) => {
    ctx.fillText(line, anchorX, y + idx * lineHeight);
  });

  return lines.length * lineHeight;
}

function elementDrawProgress(
  el: DrawlelElement,
  orderRank: number,
  totalInFrame: number,
  opts: RenderOptions
): number {
  if (el.type === "frame") return 1;

  const duration = Math.max(250, el.animDurationMs ?? DEFAULT_LOOP_DURATION_MS);

  // 1. Continuous per-element loop (works even in OBS Clean Mode when global loops are enabled)
  if (shouldLoopElement(el, opts.loopsEnabled !== false)) {
    const holdMs = DEFAULT_LOOP_HOLD_MS;
    const fadeResetMs = DEFAULT_LOOP_FADE_RESET_MS;
    const cycleMs = duration + holdMs + fadeResetMs;
    const startOffset = opts.elementAnimStarts.get(el.id) ?? 0;
    const t = (((opts.nowMs - startOffset) % cycleMs) + cycleMs) % cycleMs;
    if (t <= duration) {
      return easeOutCubic(Math.max(0.02, t / duration));
    }
    if (t <= duration + holdMs) {
      return 1;
    }
    const fadeOut = 1 - (t - duration - holdMs) / fadeResetMs;
    return Math.max(0.02, fadeOut);
  }

  // 2. Explicit one-shot replay on a clicked element
  const manualStart = opts.elementAnimStarts.get(el.id);
  if (manualStart !== undefined) {
    const elapsed = opts.nowMs - manualStart;
    if (elapsed >= 0 && elapsed < duration) {
      return easeOutCubic(Math.max(0.02, elapsed / duration));
    }
  }

  // 3. Scene entrance draw-on choreography
  if (!opts.animateDrawOn || opts.overviewMode || el.type === "stroke") {
    return 1;
  }
  const perItemDelay = Math.min(82, 860 / Math.max(1, totalInFrame));
  const sceneDur = 380;
  const start = orderRank * perItemDelay;
  const raw = (opts.sceneElapsedMs - start) / sceneDur;
  return easeOutCubic(Math.max(0, Math.min(1, raw)));
}

function formatChartNum(val: number, unit = ""): string {
  const rounded =
    Math.abs(val) >= 100
      ? Math.round(val).toString()
      : Math.abs(val) >= 10
        ? (Math.round(val * 10) / 10).toString()
        : (Math.round(val * 10) / 10).toString();
  return unit ? `${rounded}${unit}` : rounded;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length === 3) {
    const r = Number.parseInt(clean[0] + clean[0], 16);
    const g = Number.parseInt(clean[1] + clean[1], 16);
    const b = Number.parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(74, 222, 128, ${alpha})`;
}

function niceMaxValue(rawMax: number): number {
  if (rawMax <= 0) return 10;
  if (rawMax <= 10) return Math.ceil(rawMax);
  if (rawMax <= 50) return Math.ceil(rawMax / 10) * 10;
  if (rawMax <= 100) return Math.ceil(rawMax / 20) * 20;
  const mag = Math.pow(10, Math.floor(Math.log10(rawMax)));
  return Math.ceil(rawMax / (mag / 2)) * (mag / 2);
}

function drawGraph(
  ctx: CanvasRenderingContext2D,
  el: DrawlelElement,
  progress: number,
  seed: number,
  isLight = false
) {
  const accent = el.stroke ?? "#4ade80";
  const textPrimary = el.textColor ?? (isLight ? "#18181b" : "#f4f7f5");
  const textMuted = isLight ? "#57534e" : "#98a8a0";
  const cardBg = isLight ? "rgba(255, 255, 255, 0.96)" : "rgba(8, 12, 10, 0.94)";
  const axisColor = isLight ? "#78716c" : "#56685f";
  const unit = el.yUnit ?? "";
  const showValues = el.showValues !== false;

  // Outer card frame with subtle diagonal hachure & crisp border
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(el.x, el.y, el.width, el.height, el.radius ?? 20);
  ctx.fillStyle = cardBg;
  ctx.fill();
  ctx.clip();
  drawChalkHachureFill(
    ctx,
    el.x,
    el.y,
    el.width,
    el.height,
    accent,
    isLight ? 0.045 : 0.06,
    seed,
    false,
    22
  );
  // Subtle top accent hairline shimmer
  const topGrad = ctx.createLinearGradient(el.x, el.y, el.x + el.width, el.y);
  topGrad.addColorStop(0, hexToRgba(accent, 0));
  topGrad.addColorStop(0.5, hexToRgba(accent, isLight ? 0.35 : 0.55));
  topGrad.addColorStop(1, hexToRgba(accent, 0));
  ctx.fillStyle = topGrad;
  ctx.fillRect(el.x, el.y, el.width, 4);
  ctx.restore();

  const framePts = buildChalkPath(
    roundedRectPoints(el.x, el.y, el.width, el.height, el.radius ?? 20),
    seed,
    1.1,
    28
  );
  strokeChalkPolyline(
    ctx,
    slicePolylineByProgress(framePts, progress).pts,
    accent,
    2.6,
    0.92,
    seed
  );

  // Header: Title + optional subtitle
  const headerBottomY = el.sublabel ? el.y + 84 : el.y + 62;
  if (el.label) {
    ctx.save();
    ctx.globalAlpha = progress;
    ctx.fillStyle = textPrimary;
    ctx.font = getFontCss("chalk", 26, true);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(el.label, el.x + 32, el.y + 20);
    if (el.sublabel) {
      ctx.fillStyle = textMuted;
      ctx.font = getFontCss("sans", 16, false);
      ctx.fillText(el.sublabel, el.x + 32, el.y + 54);
    }
    ctx.restore();
  }

  // ── DONUT / RADIAL RING CHART ──────────────────────────────────────────
  if (el.graphType === "donut") {
    const segs = el.donutSegments ?? [];
    const total = Math.max(
      1,
      segs.reduce((acc, s) => acc + Math.max(0, s.value), 0)
    );
    const hasLegend = el.width >= 480;
    const availH = el.height - (headerBottomY - el.y) - 56;
    const maxRByH = availH * 0.42;
    const maxRByW = hasLegend ? el.width * 0.185 : el.width * 0.36;
    const radius = Math.max(36, Math.min(maxRByH, maxRByW));
    const cx = el.x + (hasLegend ? el.width * 0.255 : el.width * 0.5);
    const cy = headerBottomY + (el.height - (headerBottomY - el.y) - 24) * 0.5;
    const ringW = Math.max(22, radius * 0.3);

    // Background track ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = isLight ? "rgba(24, 24, 27, 0.08)" : "rgba(148, 168, 158, 0.14)";
    ctx.lineWidth = ringW;
    ctx.stroke();
    ctx.restore();

    let angle = -Math.PI / 2;
    const maxAngle = -Math.PI / 2 + Math.PI * 2 * progress;
    const gap = segs.length > 1 ? 0.055 : 0;

    segs.forEach((seg, i) => {
      const span = (Math.max(0, seg.value) / total) * Math.PI * 2;
      const start = angle + gap / 2;
      const end = Math.min(maxAngle, angle + span - gap / 2);
      if (end > start) {
        const segColor = isLight ? adaptColorForTheme(seg.color, true) : seg.color;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, start, end);
        ctx.strokeStyle = segColor;
        ctx.lineWidth = ringW;
        ctx.lineCap = "round";
        ctx.globalAlpha = 0.25;
        ctx.shadowColor = segColor;
        ctx.shadowBlur = isLight ? 0 : 18;
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.globalAlpha = 0.94;
        ctx.strokeStyle = segColor;
        ctx.lineWidth = ringW * 0.72;
        ctx.stroke();
        ctx.restore();
      }
      angle += span;
      void i;
    });

    // Center hero stat
    ctx.save();
    ctx.globalAlpha = progress;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (el.centerValue) {
      ctx.fillStyle = textPrimary;
      ctx.font = getFontCss("mono", Math.round(radius * 0.42), true);
      ctx.fillText(el.centerValue, cx, el.centerLabel ? cy - 10 : cy);
    }
    if (el.centerLabel) {
      ctx.fillStyle = textMuted;
      ctx.font = getFontCss("sans", Math.max(14, Math.round(radius * 0.14)), false);
      ctx.fillText(el.centerLabel, cx, cy + radius * 0.24);
    }
    ctx.restore();

    // Right legend rows with value pills (guaranteed clearance from outer ring glow)
    if (hasLegend && segs.length > 0) {
      const lx = el.x + Math.max(el.width * 0.54, cx - el.x + radius * 1.18 + 38);
      const rowH = Math.min(54, (el.height - (headerBottomY - el.y) - 48) / segs.length);
      const startY = cy - (segs.length * rowH) / 2;

      segs.forEach((seg, i) => {
        const segColor = isLight ? adaptColorForTheme(seg.color, true) : seg.color;
        const ry = startY + i * rowH + rowH / 2;
        const pct = Math.round((Math.max(0, seg.value) / total) * 100);
        ctx.save();
        ctx.globalAlpha = progress;
        ctx.fillStyle = segColor;
        ctx.beginPath();
        ctx.arc(lx, ry, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = textPrimary;
        ctx.font = getFontCss("sans", 20, true);
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(seg.label, lx + 20, ry);

        const pillText = `${pct}%`;
        ctx.font = getFontCss("mono", 17, true);
        const pw = ctx.measureText(pillText).width + 20;
        const px = el.x + el.width - 36 - pw;
        ctx.fillStyle = hexToRgba(segColor, isLight ? 0.12 : 0.14);
        ctx.strokeStyle = hexToRgba(segColor, 0.55);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(px, ry - 15, pw, 30, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = segColor;
        ctx.textAlign = "center";
        ctx.fillText(pillText, px + pw / 2, ry + 0.5);
        ctx.restore();
      });
    }
    return;
  }

  // ── CARTESIAN GRAPHS (LINE / AREA / BARS) ──────────────────────────────
  const padL = 86;
  const padR = 44;
  const padT = headerBottomY - el.y + 32;
  const padB = el.xLabel ? 78 : 60;
  const gx = el.x + padL;
  const gy = el.y + padT;
  const gw = Math.max(60, el.width - padL - padR);
  const gh = Math.max(60, el.height - padT - padB);

  const seriesList = el.graphSeries ?? [];
  const allVals = seriesList.flatMap((s) => s.values);
  const rawMax = Math.max(1, ...allVals);
  const maxVal = unit === "%" && rawMax <= 100 ? 100 : niceMaxValue(rawMax);

  // Auto-measured non-overlapping pill legend at top-right
  if (seriesList.some((s) => s.name)) {
    ctx.save();
    ctx.globalAlpha = progress;
    ctx.font = getFontCss("mono", 15, true);
    let cursorRight = el.x + el.width - 28;
    for (let sIdx = seriesList.length - 1; sIdx >= 0; sIdx--) {
      const s = seriesList[sIdx];
      if (!s.name) continue;
      const sc = isLight ? adaptColorForTheme(s.color, true) : s.color;
      const tw = ctx.measureText(s.name).width;
      const pillW = tw + 34;
      const px = cursorRight - pillW;
      const py = el.y + 20;
      ctx.fillStyle = hexToRgba(sc, isLight ? 0.1 : 0.13);
      ctx.strokeStyle = hexToRgba(sc, 0.55);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(px, py, pillW, 30, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = sc;
      ctx.beginPath();
      ctx.arc(px + 13, py + 15, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(s.name, px + 24, py + 15.5);
      cursorRight = px - 10;
    }
    ctx.restore();
  }

  // Horizontal dashed gridlines + numeric Y-axis scale ticks (0, 25%, 50%, 75%, 100%)
  const ticks = 4;
  ctx.save();
  for (let i = 0; i <= ticks; i++) {
    const frac = i / ticks;
    const yy = gy + gh - gh * frac;
    const val = maxVal * frac;

    if (i > 0) {
      ctx.strokeStyle = isLight
        ? "rgba(24, 24, 27, 0.09)"
        : "rgba(152, 168, 160, 0.14)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.moveTo(gx, yy);
      ctx.lineTo(gx + gw, yy);
      ctx.stroke();
    }

    ctx.setLineDash([]);
    ctx.fillStyle = textMuted;
    ctx.font = getFontCss("mono", 14, false);
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(formatChartNum(val, unit), gx - 14, yy);

    // tiny tick notch
    ctx.strokeStyle = axisColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gx - 6, yy);
    ctx.lineTo(gx, yy);
    ctx.stroke();
  }
  ctx.restore();

  // Axes
  const xAxis = buildChalkPath([[gx, gy + gh], [gx + gw, gy + gh]], seed + 3, 0.8);
  const yAxis = buildChalkPath([[gx, gy + gh], [gx, gy - 6]], seed + 5, 0.8);
  strokeChalkPolyline(ctx, xAxis, axisColor, 2.2, 0.9, seed + 3);
  strokeChalkPolyline(ctx, yAxis, axisColor, 2.2, 0.9, seed + 5);

  if (el.graphType === "bars" && seriesList.length > 0) {
    const count = Math.max(1, seriesList[0].values.length);
    const groupW = gw / count;
    const barW = Math.min(82, (groupW * 0.66) / seriesList.length);
    const peakIdx =
      el.highlightIndex ??
      seriesList[0].values.reduce(
        (best, v, idx, arr) => (v > arr[best] ? idx : best),
        0
      );

    seriesList.forEach((series, sIdx) => {
      const sc = isLight ? adaptColorForTheme(series.color, true) : series.color;
      series.values.forEach((val, i) => {
        const displayVal = val * progress;
        const bh = Math.max(3, (val / maxVal) * gh * progress);
        const bx =
          gx +
          i * groupW +
          (groupW - barW * seriesList.length) / 2 +
          sIdx * barW;
        const by = gy + gh - bh;
        const isPeak = sIdx === 0 && i === peakIdx && series.values.length >= 2;
        const radius = Math.min(10, barW * 0.2);

        // Dual fill: rich vertical gradient wash + crisp diagonal chalk hachure
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(bx + 2, by, Math.max(6, barW - 4), bh, [radius, radius, 2, 2]);
        ctx.fillStyle = isLight ? "#ffffff" : "#070b08";
        ctx.fill();
        ctx.clip();

        const barGrad = ctx.createLinearGradient(0, by, 0, gy + gh);
        barGrad.addColorStop(0, hexToRgba(sc, isPeak ? 0.36 : 0.22));
        barGrad.addColorStop(1, hexToRgba(sc, 0.04));
        ctx.fillStyle = barGrad;
        ctx.fillRect(bx, by, barW, bh);

        drawChalkHachureFill(
          ctx,
          bx,
          by,
          barW,
          bh,
          sc,
          isPeak ? 0.52 : 0.36,
          seed + i * 17 + sIdx,
          false,
          9
        );
        ctx.restore();

        // Glow outline on peak bar
        if (isPeak && !isLight) {
          ctx.save();
          ctx.shadowColor = sc;
          ctx.shadowBlur = 18;
          ctx.strokeStyle = hexToRgba(sc, 0.55);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(bx + 2, by, Math.max(6, barW - 4), bh, [radius, radius, 2, 2]);
          ctx.stroke();
          ctx.restore();
        }

        const bPts = buildChalkPath(
          roundedRectPoints(bx + 2, by, Math.max(6, barW - 4), bh, radius),
          seed + i * 11,
          0.65,
          20
        );
        strokeChalkPolyline(ctx, bPts, sc, isPeak ? 3 : 2.3, 0.96, seed + i * 11);

        // Live animated numeric value pill right above each bar
        if (showValues && progress > 0.08) {
          const vText = formatChartNum(displayVal, unit);
          ctx.save();
          ctx.globalAlpha = Math.min(1, progress * 1.4);
          ctx.font = getFontCss("mono", isPeak ? 20 : 17, true);
          const vcx = bx + barW / 2;
          const vy = by - 14;
          if (isPeak) {
            const pw = ctx.measureText(vText).width + 18;
            ctx.fillStyle = sc;
            ctx.beginPath();
            ctx.roundRect(vcx - pw / 2, vy - 20, pw, 28, 8);
            ctx.fill();
            ctx.fillStyle = isLight ? "#ffffff" : "#050806";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(vText, vcx, vy - 5.5);
          } else {
            ctx.fillStyle = textPrimary;
            ctx.textAlign = "center";
            ctx.textBaseline = "bottom";
            ctx.fillText(vText, vcx, vy);
          }
          ctx.restore();
        }
      });
    });
  } else {
    // ── LINE & AREA GRAPH ────────────────────────────────────────────────
    seriesList.forEach((series, sIdx) => {
      const vals = series.values;
      if (vals.length < 2) return;
      const sc = isLight ? adaptColorForTheme(series.color, true) : series.color;
      const pts: Array<[number, number]> = vals.map((v, i) => [
        gx + (gw * i) / (vals.length - 1),
        gy + gh - (v / maxVal) * gh,
      ]);
      const smooth = smoothSplinePoints(pts, 12);
      const sliced = slicePolylineByProgress(smooth, progress);

      if (el.graphType === "area" && sliced.pts.length >= 2) {
        const last = sliced.pts[sliced.pts.length - 1];
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(gx, gy + gh);
        for (const [px, py] of sliced.pts) ctx.lineTo(px, py);
        ctx.lineTo(last[0], gy + gh);
        ctx.closePath();
        ctx.clip();

        const areaGrad = ctx.createLinearGradient(0, gy, 0, gy + gh);
        areaGrad.addColorStop(0, hexToRgba(sc, isLight ? 0.22 : 0.28));
        areaGrad.addColorStop(1, hexToRgba(sc, 0.01));
        ctx.fillStyle = areaGrad;
        ctx.fillRect(gx, gy, gw, gh);

        drawChalkHachureFill(ctx, gx, gy, gw, gh, sc, isLight ? 0.12 : 0.16, seed + sIdx * 23, false, 14);
        ctx.restore();
      }

      const chalkLine = buildChalkPath(sliced.pts, seed + sIdx * 31, 0.7, 22);
      strokeChalkPolyline(ctx, chalkLine, sc, 3.8, 0.98, seed + sIdx * 31);

      // Data point glowing rings + end-point callout pill & dashed vertical drop line
      pts.forEach(([px, py], i) => {
        const nodeThreshold = i / (pts.length - 1);
        if (progress < nodeThreshold - 0.02) return;
        const isEnd = i === pts.length - 1;
        const nodeAlpha = Math.min(1, (progress - (nodeThreshold - 0.04)) * 8);

        if (isEnd && progress > 0.9) {
          ctx.save();
          ctx.strokeStyle = hexToRgba(sc, 0.35);
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          ctx.moveTo(px, py + 8);
          ctx.lineTo(px, gy + gh);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = nodeAlpha;
        ctx.fillStyle = isLight ? "#ffffff" : "#050806";
        ctx.strokeStyle = sc;
        ctx.lineWidth = isEnd ? 3.2 : 2.4;
        ctx.beginPath();
        ctx.arc(px, py, isEnd ? 7 : 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Crisp endpoint value pill
        if (showValues && isEnd) {
          const valText = formatChartNum(vals[i], unit);
          ctx.font = getFontCss("mono", 15, true);
          const pw = ctx.measureText(valText).width + 16;
          const pillX = Math.min(el.x + el.width - pw - 12, px - pw / 2);
          const pillY = Math.max(gy - 10, py - 38);
          ctx.fillStyle = sc;
          ctx.beginPath();
          ctx.roundRect(pillX, pillY, pw, 25, 7);
          ctx.fill();
          ctx.fillStyle = isLight ? "#ffffff" : "#050806";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(valText, pillX + pw / 2, pillY + 13);
        }
        ctx.restore();
      });

      // Glowing drawing stylus tip while curve animates in!
      if (progress > 0.03 && progress < 0.97) {
        const [tx, ty] = sliced.endPoint;
        const glow = ctx.createRadialGradient(tx, ty, 1, tx, ty, 18);
        glow.addColorStop(0, "#ffffff");
        glow.addColorStop(0.35, sc);
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.save();
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(tx, ty, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });
  }

  // Optional floating annotation highlight pill (e.g., "2.7× FASTER GAP")
  if (el.annotation && progress > 0.7) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (progress - 0.65) * 3);
    ctx.font = getFontCss("mono", 16, true);
    const aw = ctx.measureText(el.annotation).width + 26;
    const ax = gx + gw * 0.56 - aw / 2;
    const ay = gy + gh * 0.42;
    ctx.fillStyle = isLight ? "#18181b" : "#050806";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(ax, ay, aw, 34, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isLight ? "#f4f7f5" : accent;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(el.annotation, ax + aw / 2, ay + 17.5);
    ctx.restore();
  }

  // X Labels + tick notches
  if (el.graphLabels && el.graphLabels.length > 0) {
    ctx.save();
    ctx.globalAlpha = progress;
    ctx.fillStyle = textMuted;
    ctx.font = getFontCss("mono", 15, false);
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const n = el.graphLabels.length;
    el.graphLabels.forEach((lbl, i) => {
      const lx =
        el.graphType === "bars"
          ? gx + (gw * (i + 0.5)) / n
          : gx + (gw * i) / Math.max(1, n - 1);
      ctx.strokeStyle = axisColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(lx, gy + gh);
      ctx.lineTo(lx, gy + gh + 6);
      ctx.stroke();
      ctx.fillText(lbl, lx, gy + gh + 14);
    });
    ctx.restore();
  }
}

function drawElement(
  ctx: CanvasRenderingContext2D,
  el: DrawlelElement,
  progress: number,
  opts: RenderOptions
) {
  const isLight = Boolean(opts.isLight);
  const baseAlpha = (el.opacity ?? 1) * (el.type === "text" ? progress : 1);
  if (baseAlpha <= 0.005 || progress <= 0.001) return;

  const seed = el.seed ?? hashId(el.id);
  const strokeColor = el.stroke ?? "#f4f7f5";
  const sw = el.strokeWidth ?? 3;

  if (el.type === "frame") {
    if (opts.cleanMode) return;
    const isActive = el.id === opts.activeFrameId;
    ctx.save();
    ctx.strokeStyle = isActive
      ? "rgba(74, 222, 128, 0.35)"
      : el.stroke ?? "#1f2e26";
    ctx.lineWidth = (isActive ? 2.2 : 1.5) / Math.max(0.18, opts.camera.zoom);
    ctx.setLineDash([10 / opts.camera.zoom, 8 / opts.camera.zoom]);
    ctx.strokeRect(el.x, el.y, el.width, el.height);
    ctx.setLineDash([]);

    if (el.name) {
      const labelSize = Math.max(13, 14 / Math.max(0.24, opts.camera.zoom));
      ctx.font = getFontCss("mono", labelSize, isActive);
      ctx.fillStyle = isActive ? "#4ade80" : "#5f7067";
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(el.name, el.x, el.y - 10 / opts.camera.zoom);
    }
    ctx.restore();
    return;
  }

  if (el.type === "graph") {
    drawGraph(ctx, el, progress, seed, Boolean(opts.isLight));
    return;
  }

  if (el.type === "rect") {
    const r = el.radius ?? 14;
    const fillStyle = el.fillStyle ?? (el.fill ? "hachure" : "none");

    if (fillStyle !== "none") {
      ctx.save();
      ctx.globalAlpha = baseAlpha * Math.min(1, progress * 1.15);
      ctx.beginPath();
      ctx.roundRect(el.x, el.y, el.width, el.height, r);
      if (fillStyle === "solid") {
        ctx.fillStyle = opts.isLight
          ? "#ffffff"
          : (el.fill ?? "rgba(18, 28, 22, 0.88)");
        ctx.fill();
      } else {
        ctx.fillStyle = opts.isLight ? "#ffffff" : "#080c0a";
        ctx.fill();
        ctx.clip();
        drawChalkHachureFill(
          ctx,
          el.x,
          el.y,
          el.width,
          el.height,
          strokeColor,
          0.16,
          seed,
          fillStyle === "cross-hatch",
          14
        );
      }
      ctx.restore();
    }

    const outlinePts = roundedRectPoints(el.x, el.y, el.width, el.height, r);
    const chalkPts = buildChalkPath(outlinePts, seed, 1.2, 26);
    const sliced = slicePolylineByProgress(chalkPts, progress);
    strokeChalkPolyline(
      ctx,
      sliced.pts,
      strokeColor,
      sw,
      baseAlpha,
      seed,
      el.dashed
    );

    // Optional visual metaphor chalk icon inside left side of card!
    const hasIcon = Boolean(el.icon);
    const iconSize = Math.min(62, el.height * 0.44, el.width * 0.2);
    const iconPad = hasIcon ? iconSize + 30 : 0;

    let computedTextY = el.y + el.height * 0.5;
    let labelHeight = 0;

    if (el.label) {
      ctx.save();
      ctx.globalAlpha = baseAlpha * Math.min(1, progress * 1.25);
      ctx.fillStyle = el.textColor ?? (isLight ? "#18181b" : "#f4f7f5");
      const fSize = el.fontSize ?? 32;
      ctx.font = getFontCss(el.fontFamily ?? "chalk", fSize, el.bold ?? true);
      const padX = Math.min(32, el.width * 0.08);
      const textX = el.x + padX + (hasIcon ? iconPad * 0.92 : 0);
      const textW = Math.max(40, el.width - padX * 2 - (hasIcon ? iconPad * 0.92 : 0));

      // Pre-measure wrapped label line count so multi-line titles NEVER collide with sublabel!
      const rawLines = el.label.split("\n");
      let estLines = 0;
      for (const para of rawLines) {
        if (!para) {
          estLines += 1;
          continue;
        }
        const words = para.split(" ");
        let cur = words[0] ?? "";
        for (let i = 1; i < words.length; i++) {
          const cand = `${cur} ${words[i]}`;
          if (ctx.measureText(cand).width <= textW) cur = cand;
          else {
            estLines += 1;
            cur = words[i];
          }
        }
        estLines += 1;
      }
      const estLabelH = estLines * fSize * 1.28;
      const subSize = Math.max(16, Math.round(fSize * 0.6));
      const estSubH = el.sublabel
        ? el.sublabel.split("\n").length * subSize * 1.28 + 14
        : 0;
      const totalBlockH = estLabelH + estSubH;
      const hasBottomBadgeSpace = el.height >= 400;
      const verticalBias = hasBottomBadgeSpace ? 0.36 : 0.5;
      computedTextY = Math.max(
        el.y + 24,
        el.y + el.height * verticalBias - totalBlockH / 2
      );

      labelHeight = drawWrappedText(
        ctx,
        el.label,
        textX,
        computedTextY,
        textW,
        fSize,
        el.align ?? (hasIcon ? "left" : "center")
      );
      if (el.sublabel) {
        ctx.fillStyle = isLight ? "#57534e" : "#98a8a0";
        ctx.font = getFontCss("sans", subSize, false);
        drawWrappedText(
          ctx,
          el.sublabel,
          textX,
          computedTextY + labelHeight + 14,
          textW,
          subSize,
          el.align ?? (hasIcon ? "left" : "center")
        );
      }
      ctx.restore();
    }

    if (el.icon && progress > 0.2) {
      const iconX = el.label
        ? el.x + 32 + iconSize / 2
        : el.x + el.width / 2;
      const iconY = el.label
        ? computedTextY + Math.max(iconSize / 2, labelHeight * 0.55)
        : el.y + el.height / 2;
      drawChalkIcon(
        ctx,
        el.icon,
        iconX,
        iconY,
        iconSize,
        el.iconColor ?? strokeColor,
        baseAlpha * progress
      );
    }
    return;
  }

  if (el.type === "ellipse") {
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    const rx = el.width / 2;
    const ry = el.height / 2;
    const fillStyle = el.fillStyle ?? (el.fill ? "hachure" : "none");

    if (fillStyle !== "none") {
      ctx.save();
      ctx.globalAlpha = baseAlpha * progress;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      if (fillStyle === "solid") {
        ctx.fillStyle = opts.isLight
          ? "#ffffff"
          : (el.fill ?? "rgba(18, 28, 22, 0.85)");
        ctx.fill();
      } else {
        ctx.fillStyle = opts.isLight ? "#ffffff" : "#080c0a";
        ctx.fill();
        ctx.clip();
        drawChalkHachureFill(ctx, el.x, el.y, el.width, el.height, strokeColor, 0.16, seed, fillStyle === "cross-hatch", 14);
      }
      ctx.restore();
    }

    const rawPts: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const a = -Math.PI / 2 + (Math.PI * 2 * i) / 40;
      rawPts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    const chalkPts = buildChalkPath(rawPts, seed, 1.3, 18);
    strokeChalkPolyline(
      ctx,
      slicePolylineByProgress(chalkPts, progress).pts,
      strokeColor,
      sw,
      baseAlpha,
      seed,
      el.dashed
    );

    if (el.icon && progress > 0.2) {
      drawChalkIcon(ctx, el.icon, cx, el.label ? cy - 22 : cy, Math.min(54, el.width * 0.42), el.iconColor ?? strokeColor, baseAlpha * progress);
    }

    if (el.label) {
      ctx.save();
      ctx.globalAlpha = baseAlpha * progress;
      ctx.fillStyle = el.textColor ?? (isLight ? "#18181b" : "#f4f7f5");
      const fSize = el.fontSize ?? 28;
      ctx.font = getFontCss(el.fontFamily ?? "chalk", fSize, el.bold ?? true);
      const labelY = el.icon
        ? cy + 16
        : el.sublabel
          ? cy - fSize * 0.88
          : cy - fSize * 0.62;
      const labelH = drawWrappedText(
        ctx,
        el.label,
        el.x + 16,
        labelY,
        el.width - 32,
        fSize,
        "center"
      );
      if (el.sublabel) {
        const subSize = Math.max(16, Math.round(fSize * 0.48));
        ctx.fillStyle = isLight ? "#57534e" : "#98a8a0";
        ctx.font = getFontCss("sans", subSize, true);
        drawWrappedText(
          ctx,
          el.sublabel,
          el.x + 24,
          labelY + labelH + 6,
          el.width - 48,
          subSize,
          "center"
        );
      }
      ctx.restore();
    }
    return;
  }

  if (el.type === "diamond") {
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    const poly: Array<[number, number]> = [
      [cx, el.y],
      [el.x + el.width, cy],
      [cx, el.y + el.height],
      [el.x, cy],
      [cx, el.y],
    ];
    ctx.save();
    ctx.globalAlpha = baseAlpha * progress;
    ctx.beginPath();
    tracePolyline(ctx, poly);
    ctx.closePath();
    ctx.fillStyle = isLight ? "#ffffff" : "#080c0a";
    ctx.fill();
    ctx.clip();
    drawChalkHachureFill(ctx, el.x, el.y, el.width, el.height, strokeColor, 0.16, seed, false, 14);
    ctx.restore();

    const chalkPts = buildChalkPath(poly, seed, 1.2, 22);
    strokeChalkPolyline(
      ctx,
      slicePolylineByProgress(chalkPts, progress).pts,
      strokeColor,
      sw,
      baseAlpha,
      seed,
      el.dashed
    );

    if (el.icon && progress > 0.2) {
      drawChalkIcon(
        ctx,
        el.icon,
        cx,
        el.label ? cy - 42 : cy,
        Math.min(48, el.width * 0.18, el.height * 0.22),
        el.iconColor ?? strokeColor,
        baseAlpha * progress
      );
    }

    if (el.label) {
      ctx.save();
      ctx.globalAlpha = baseAlpha * progress;
      ctx.fillStyle = el.textColor ?? (isLight ? "#18181b" : "#f4f7f5");
      const fSize = el.fontSize ?? 24;
      ctx.font = getFontCss(el.fontFamily ?? "chalk", fSize, true);
      const labelY = el.icon
        ? cy + 4
        : el.sublabel
          ? cy - fSize * 0.85
          : cy - fSize * 0.6;
      const labelH = drawWrappedText(
        ctx,
        el.label,
        el.x + el.width * 0.16,
        labelY,
        el.width * 0.68,
        fSize,
        "center"
      );
      if (el.sublabel) {
        const subSize = Math.max(15, Math.round(fSize * 0.62));
        ctx.fillStyle = isLight ? "#57534e" : "#98a8a0";
        ctx.font = getFontCss("sans", subSize, true);
        drawWrappedText(
          ctx,
          el.sublabel,
          el.x + el.width * 0.18,
          labelY + labelH + 6,
          el.width * 0.64,
          subSize,
          "center"
        );
      }
      ctx.restore();
    }
    return;
  }

  if (el.type === "badge") {
    const r = el.radius ?? Math.min(12, el.height / 2);
    ctx.save();
    ctx.globalAlpha = baseAlpha * progress;
    ctx.fillStyle = el.fill ?? "#0b120e";
    ctx.beginPath();
    ctx.roundRect(el.x, el.y, el.width, el.height, r);
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = sw;
    ctx.stroke();

    if (el.text) {
      const fSize = el.fontSize ?? 19;
      ctx.fillStyle = el.textColor ?? strokeColor;
      ctx.font = getFontCss(el.fontFamily ?? "mono", fSize, true);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(el.text, el.x + el.width / 2, el.y + el.height / 2 + 0.5);
    }
    ctx.restore();
    return;
  }

  if (el.type === "bar") {
    const targetRatio = Math.max(0, Math.min(1, el.ratio ?? 1));
    const currentRatio = targetRatio * progress;
    const r = el.radius ?? 10;

    ctx.save();
    ctx.globalAlpha = baseAlpha;
    ctx.fillStyle = isLight
      ? "rgba(24, 24, 27, 0.05)"
      : (el.trackFill ?? "rgba(14, 22, 18, 0.85)");
    ctx.strokeStyle = isLight
      ? "rgba(24, 24, 27, 0.16)"
      : "rgba(100, 128, 114, 0.36)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(el.x, el.y, el.width, el.height, r);
    ctx.fill();
    ctx.stroke();

    // Subtle 25% / 50% / 75% scale ticks
    ctx.strokeStyle = isLight
      ? "rgba(24, 24, 27, 0.08)"
      : "rgba(152, 168, 160, 0.16)";
    ctx.lineWidth = 1.2;
    for (const frac of [0.25, 0.5, 0.75]) {
      const tx = el.x + el.width * frac;
      ctx.beginPath();
      ctx.moveTo(tx, el.y + 6);
      ctx.lineTo(tx, el.y + el.height - 6);
      ctx.stroke();
    }

    if (currentRatio > 0.005) {
      const bw = Math.max(12, el.width * currentRatio);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(el.x, el.y, bw, el.height, r);
      ctx.fillStyle = isLight ? "#ffffff" : "#070b08";
      ctx.fill();
      ctx.clip();
      const grad = ctx.createLinearGradient(el.x, 0, el.x + bw, 0);
      grad.addColorStop(0, hexToRgba(strokeColor, 0.08));
      grad.addColorStop(1, hexToRgba(strokeColor, 0.34));
      ctx.fillStyle = grad;
      ctx.fillRect(el.x, el.y, bw, el.height);
      drawChalkHachureFill(ctx, el.x, el.y, bw, el.height, strokeColor, 0.42, seed, false, 10);
      ctx.restore();

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = sw;
      ctx.beginPath();
      ctx.roundRect(el.x, el.y, bw, el.height, r);
      ctx.stroke();

      // Luminous leading tip while sweeping
      if (progress > 0.03 && progress < 0.97) {
        const edgeGlow = ctx.createRadialGradient(
          el.x + bw,
          el.y + el.height / 2,
          2,
          el.x + bw,
          el.y + el.height / 2,
          el.height * 0.7
        );
        edgeGlow.addColorStop(0, hexToRgba(strokeColor, 0.85));
        edgeGlow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = edgeGlow;
        ctx.fillRect(el.x + bw - el.height * 0.7, el.y - 6, el.height * 1.4, el.height + 12);
      }
    }

    if (el.label) {
      const fSize = el.fontSize ?? 22;
      ctx.fillStyle = el.textColor ?? (isLight ? "#18181b" : "#f4f7f5");
      ctx.font = getFontCss(el.fontFamily ?? "mono", fSize, true);
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(el.label, el.x + 22, el.y + el.height / 2 + 0.5);
    }

    // Crisp right-aligned live percentage pill
    if (!el.label?.includes("%")) {
      const pctText = `${Math.round(currentRatio * 100)}%`;
      ctx.fillStyle = strokeColor;
      ctx.font = getFontCss("mono", Math.max(16, (el.fontSize ?? 22) - 2), true);
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(pctText, el.x + el.width - 18, el.y + el.height / 2 + 0.5);
    }
    ctx.restore();
    return;
  }

  if (el.type === "text") {
    const driftY = (1 - progress) * 10;
    const fSize = el.fontSize ?? 32;
    ctx.save();
    ctx.globalAlpha = baseAlpha;
    ctx.fillStyle = el.textColor ?? strokeColor;
    ctx.font = getFontCss(el.fontFamily ?? "chalk", fSize, el.bold ?? false);
    if (el.glow) {
      ctx.shadowColor = el.textColor ?? strokeColor;
      ctx.shadowBlur = 8;
    }
    const textHeight = drawWrappedText(
      ctx,
      el.text ?? "",
      el.x,
      el.y + driftY,
      el.width,
      fSize,
      el.align ?? "left"
    );

    if (el.underline && progress > 0.2) {
      ctx.shadowBlur = 0;
      const metrics = ctx.measureText((el.text ?? "").split("\n")[0] ?? "");
      const uw = Math.min(el.width, metrics.width + 12);
      const uy = el.y + driftY + textHeight + 2;
      const ulPts = buildChalkPath(
        [
          [el.x - 4, uy],
          [el.x + uw, uy - 2],
        ],
        seed + 71,
        1.6,
        28
      );
      strokeChalkPolyline(
        ctx,
        slicePolylineByProgress(ulPts, progress).pts,
        el.textColor ?? strokeColor,
        Math.max(2.6, fSize * 0.06),
        baseAlpha * 0.85,
        seed + 71
      );
    }
    ctx.restore();
    return;
  }

  if (el.type === "line" || el.type === "arrow") {
    const controlPts: Array<[number, number]> =
      el.points && el.points.length >= 2
        ? el.points.map(([px, py]) => [el.x + px, el.y + py])
        : [
            [el.x, el.y],
            [el.x + el.width, el.y + el.height],
          ];
    const basePts =
      el.curved && controlPts.length >= 3
        ? smoothSplinePoints(controlPts, 14)
        : controlPts;
    const chalkPts = buildChalkPath(basePts, seed, 0.9, 20);
    const sliced = slicePolylineByProgress(chalkPts, progress);
    strokeChalkPolyline(
      ctx,
      sliced.pts,
      strokeColor,
      sw,
      baseAlpha,
      seed,
      el.dashed
    );

    if (el.type === "arrow" && el.head !== "none" && progress > 0.14) {
      const [ex, ey] = sliced.endPoint;
      const headLen = Math.max(15, sw * 4.6);
      ctx.save();
      ctx.globalAlpha = baseAlpha;
      if (el.head === "dot") {
        ctx.fillStyle = strokeColor;
        ctx.beginPath();
        ctx.arc(ex, ey, sw * 1.9, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const a1 = sliced.angle + Math.PI * 0.81;
        const a2 = sliced.angle - Math.PI * 0.81;
        const wing1: [number, number] = [
          ex + Math.cos(a1) * headLen,
          ey + Math.sin(a1) * headLen,
        ];
        const wing2: [number, number] = [
          ex + Math.cos(a2) * headLen,
          ey + Math.sin(a2) * headLen,
        ];
        strokeChalkPolyline(
          ctx,
          [wing1, [ex, ey], wing2],
          strokeColor,
          sw,
          baseAlpha,
          seed + 19
        );
      }
      ctx.restore();
    }

    // Centered cutout edge label on arrows
    if (el.edgeLabel && progress > 0.45) {
      const [mx, my] = pointAlongPolyline(basePts, 0.5);
      ctx.save();
      ctx.globalAlpha = baseAlpha * Math.min(1, (progress - 0.35) * 1.6);
      ctx.font = getFontCss("mono", 18, true);
      const tw = ctx.measureText(el.edgeLabel).width + 20;
      ctx.fillStyle = opts.backgroundColor ?? "#050806";
      ctx.fillRect(mx - tw / 2, my - 14, tw, 28);
      ctx.fillStyle = strokeColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(el.edgeLabel, mx, my);
      ctx.restore();
    }

    // Subtle living signal pulse moving along completed arrows (independent toggle from chart loops)
    if (
      shouldAnimateArrow(el, opts.arrowEffectsEnabled !== false) &&
      progress > 0.96
    ) {
      const cycle =
        (opts.nowMs / DEFAULT_ARROW_PULSE_PERIOD_MS + (seed % 100) / 100) % 1;
      const [px, py] = pointAlongPolyline(basePts, cycle);
      const glow = ctx.createRadialGradient(px, py, 1, px, py, sw * 4.2);
      glow.addColorStop(0, "#ffffff");
      glow.addColorStop(0.38, strokeColor);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.globalAlpha = 0.85 * baseAlpha;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, sw * 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }

  if (el.type === "stroke" && el.points && el.points.length >= 2) {
    const absPts: Array<[number, number]> = el.points.map(([px, py]) => [
      el.x + px,
      el.y + py,
    ]);
    const sliced = slicePolylineByProgress(absPts, progress);
    strokeChalkPolyline(
      ctx,
      sliced.pts,
      strokeColor,
      sw,
      baseAlpha,
      seed,
      false,
      Boolean(el.highlighter)
    );
  }
}

export function getElementBounds(el: DrawlelElement): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  if ((el.type === "stroke" || el.type === "arrow" || el.type === "line") && el.points?.length) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [px, py] of el.points) {
      minX = Math.min(minX, el.x + px);
      minY = Math.min(minY, el.y + py);
      maxX = Math.max(maxX, el.x + px);
      maxY = Math.max(maxY, el.y + py);
    }
    return {
      x: minX,
      y: minY,
      width: Math.max(18, maxX - minX),
      height: Math.max(18, maxY - minY),
    };
  }
  return {
    x: el.x,
    y: el.y,
    width: Math.max(24, el.width),
    height: Math.max(24, el.height),
  };
}

export function renderDrawlelScene(
  ctx: CanvasRenderingContext2D,
  board: DrawlelBoardFile,
  opts: RenderOptions
) {
  const { viewportW, viewportH, camera } = opts;

  // 1. Matte chalkboard / paper surface with subtle grain
  ctx.save();
  ctx.fillStyle = opts.grainPattern || opts.backgroundColor || board.background || "#050806";
  ctx.fillRect(0, 0, viewportW, viewportH);
  ctx.restore();

  // 2. Transform into infinite world coordinates
  ctx.save();
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(camera.scrollX, camera.scrollY);

  const liveElements = board.elements.filter((el) => !el.isDeleted);
  const frames = liveElements.filter((el) => el.type === "frame");
  const others = liveElements.filter((el) => el.type !== "frame");

  for (const frameEl of frames) {
    drawElement(ctx, frameEl, 1, opts);
  }

  const activeChildren = others
    .filter((el) => el.frameId === opts.activeFrameId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const rankById = new Map<string, number>();
  activeChildren.forEach((el, idx) => rankById.set(el.id, idx));

  // Apply light-mode ink remapping non-destructively when Warm Paper theme is active
  const activeIsLight = Boolean(opts.isLight);
  const loopsEnabled = opts.loopsEnabled !== false;
  for (const el of others) {
    let progress = 1;
    const hasCustomAnim =
      shouldLoopElement(el, loopsEnabled) || opts.elementAnimStarts.has(el.id);
    if (
      hasCustomAnim ||
      (opts.animateDrawOn && el.frameId === opts.activeFrameId)
    ) {
      progress = elementDrawProgress(
        el,
        rankById.get(el.id) ?? 0,
        activeChildren.length,
        opts
      );
    }
    const renderEl = activeIsLight
      ? {
          ...el,
          stroke: el.stroke ? adaptColorForTheme(el.stroke, true) : undefined,
          textColor: el.textColor
            ? adaptColorForTheme(el.textColor, true)
            : undefined,
          iconColor: el.iconColor
            ? adaptColorForTheme(el.iconColor, true)
            : undefined,
          fill:
            el.fill && (el.fill === "#050806" || el.fill === "#0c1118")
              ? "#f6f4ef"
              : el.fill,
          graphSeries: el.graphSeries?.map((s) => ({
            ...s,
            color: adaptColorForTheme(s.color, true),
          })),
        }
      : el;
    drawElement(ctx, renderEl, progress, opts);
  }

  // Temporary auto-fading live speaking ink (drawn crisp, fades out smoothly after holdMs)
  if (opts.ephemeralInk && opts.ephemeralInk.length > 0) {
    for (const item of opts.ephemeralInk) {
      const fadeAlpha = computeEphemeralAlpha(item, opts.nowMs);
      if (fadeAlpha <= 0.005) continue;
      const el = item.element;
      const renderEl: DrawlelElement = {
        ...el,
        opacity: (el.opacity ?? 1) * fadeAlpha,
        stroke:
          activeIsLight && el.stroke
            ? adaptColorForTheme(el.stroke, true)
            : el.stroke,
        textColor:
          activeIsLight && el.textColor
            ? adaptColorForTheme(el.textColor, true)
            : el.textColor,
      };
      drawElement(ctx, renderEl, 1, {
        ...opts,
        loopsEnabled: false,
        arrowEffectsEnabled: false,
      });
    }
  }

  // Selection bounding boxes + resize handles (never shown in clean OBS mode)
  if (!opts.cleanMode && opts.selectedIds.size > 0) {
    const selected = liveElements.filter((el) => opts.selectedIds.has(el.id));
    const z = Math.max(0.22, camera.zoom);
    const pad = 8;

    for (const sel of selected) {
      ctx.save();
      // Arrows & lines show subtle endpoint dots instead of an ugly rectangle box!
      if ((sel.type === "arrow" || sel.type === "line") && sel.points?.length) {
        const first = sel.points[0];
        const last = sel.points[sel.points.length - 1];
        const r = 6 / z;
        ctx.fillStyle = "#050806";
        ctx.strokeStyle = "#4ade80";
        ctx.lineWidth = 2 / z;
        for (const [px, py] of [first, last]) {
          ctx.beginPath();
          ctx.arc(sel.x + px, sel.y + py, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }

      const b = getElementBounds(sel);
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 1.8 / z;
      ctx.setLineDash([6 / z, 4 / z]);
      ctx.strokeRect(b.x - pad, b.y - pad, b.width + pad * 2, b.height + pad * 2);
      ctx.setLineDash([]);

      if (
        selected.length === 1 &&
        (sel.type === "rect" ||
          sel.type === "ellipse" ||
          sel.type === "diamond" ||
          sel.type === "badge" ||
          sel.type === "bar" ||
          sel.type === "graph")
      ) {
        const hs = 9 / z;
        const corners = [
          [b.x - pad, b.y - pad],
          [b.x + b.width + pad, b.y - pad],
          [b.x + b.width + pad, b.y + b.height + pad],
          [b.x - pad, b.y + b.height + pad],
        ];
        ctx.fillStyle = "#050806";
        ctx.strokeStyle = "#4ade80";
        ctx.lineWidth = 2 / z;
        for (const [hx, hy] of corners) {
          ctx.fillRect(hx - hs / 2, hy - hs / 2, hs, hs);
          ctx.strokeRect(hx - hs / 2, hy - hs / 2, hs, hs);
        }
      }
      ctx.restore();
    }
  }

  // Marquee multi-select box
  if (!opts.cleanMode && opts.marquee) {
    const m = opts.marquee;
    const z = Math.max(0.22, camera.zoom);
    ctx.save();
    ctx.fillStyle = "rgba(74, 222, 128, 0.10)";
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 1.6 / z;
    ctx.setLineDash([6 / z, 4 / z]);
    ctx.fillRect(m.x, m.y, m.width, m.height);
    ctx.strokeRect(m.x, m.y, m.width, m.height);
    ctx.restore();
  }

  // Customizable Cursor Trail Studio (comet / chalk-dust / ribbon / pulse)
  if (opts.laserTrail.length >= 1) {
    const tc = opts.trailConfig;
    const dur = Math.max(250, tc.durationMs);
    const cutoff = opts.nowMs - dur;
    const recent = opts.laserTrail.filter((p) => p.time >= cutoff);
    const invZ = 1 / Math.max(0.35, camera.zoom);
    const thick = Math.max(0.4, Math.min(3, tc.thickness));
    const glowAmt = Math.max(0, Math.min(1, tc.glow));

    if (tc.style === "chalk-dust") {
      // Scattering sparkling chalk dust particles drifting off the cursor
      for (let i = 0; i < recent.length; i++) {
        const p = recent[i];
        const age = (opts.nowMs - p.time) / dur;
        const life = Math.max(0, 1 - age);
        const seed = Math.floor(p.time) % 10000;
        const rand = mulberry32(seed + i * 31);
        for (let k = 0; k < 2; k++) {
          const driftX = (rand() - 0.5) * 34 * age * invZ;
          const driftY = (rand() - 0.5) * 34 * age * invZ;
          const sz = (1.5 + rand() * 3.4) * life * thick * invZ;
          ctx.save();
          ctx.globalAlpha = life * (0.45 + 0.45 * glowAmt);
          ctx.fillStyle = rand() > 0.35 ? tc.color : "#ffffff";
          if (glowAmt > 0.15) {
            ctx.shadowColor = tc.color;
            ctx.shadowBlur = 14 * glowAmt;
          }
          ctx.beginPath();
          ctx.arc(p.x + driftX, p.y + driftY, Math.max(0.6, sz), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    } else if (tc.style === "pulse") {
      // Minimal glowing dot + soft expanding sonar ripple rings
      const step = Math.max(1, Math.floor(recent.length / 5));
      for (let i = 0; i < recent.length; i += step) {
        const p = recent[i];
        const age = (opts.nowMs - p.time) / dur;
        const life = Math.max(0, 1 - age);
        const rad = (8 + age * 46 * thick) * invZ;
        ctx.save();
        ctx.strokeStyle = tc.color;
        ctx.lineWidth = (2.4 * life * thick) * invZ;
        ctx.globalAlpha = life * (0.4 + 0.45 * glowAmt);
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      // "comet" (sharp white core + glow) or "ribbon" (wide smooth neon wash)
      const isRibbon = tc.style === "ribbon";
      const outerW = (isRibbon ? 22 : 13) * thick;
      const coreW = (isRibbon ? 6 : 3.4) * thick;
      for (let i = 1; i < recent.length; i++) {
        const p0 = recent[i - 1];
        const p1 = recent[i];
        const life = Math.max(0, 1 - (opts.nowMs - p1.time) / dur);
        ctx.save();
        ctx.lineCap = "round";
        ctx.globalAlpha = life * (isRibbon ? 0.34 : 0.25 + 0.35 * glowAmt);
        ctx.strokeStyle = tc.color;
        ctx.lineWidth = outerW * life * invZ;
        if (glowAmt > 0.2) {
          ctx.shadowColor = tc.color;
          ctx.shadowBlur = (isRibbon ? 22 : 14) * glowAmt;
        }
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.globalAlpha = life * (isRibbon ? 0.72 : 0.94);
        ctx.strokeStyle = isRibbon ? tc.color : "#fffdfd";
        ctx.lineWidth = coreW * life * invZ;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Crisp glowing cursor head dot
    const tip = recent[recent.length - 1];
    if (tip) {
      const r = (9 + thick * 3.5) * invZ;
      const glow = ctx.createRadialGradient(
        tip.x,
        tip.y,
        0.5,
        tip.x,
        tip.y,
        r * (1.5 + glowAmt * 1.4)
      );
      glow.addColorStop(0, "#ffffff");
      glow.addColorStop(0.28, tc.color);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, r * (1.5 + glowAmt * 1.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();

  // 3. Subtle drifting chalk dust motes (very delicate on pure dark slate)
  if (opts.showDust) {
    const t = opts.nowMs / 1000;
    ctx.save();
    for (const m of opts.dustMotes) {
      const mx = ((m.x + m.vx * t + 10) % 1) * viewportW;
      const my = ((m.y + m.vy * t + 10) % 1) * viewportH;
      const twinkle = 0.65 + 0.35 * Math.sin(t * 1.4 + m.phase);
      ctx.globalAlpha = m.alpha * twinkle;
      ctx.fillStyle = "#e6f2eb";
      ctx.beginPath();
      ctx.arc(mx, my, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
