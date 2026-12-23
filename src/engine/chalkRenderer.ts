import type {
  CameraState,
  DrawlelBoardFile,
  DrawlelElement,
} from "../lib/types";
import { easeOutCubic } from "../lib/camera";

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

export interface RenderOptions {
  camera: CameraState;
  viewportW: number;
  viewportH: number;
  nowMs: number;
  sceneElapsedMs: number;
  animateDrawOn: boolean;
  cleanMode: boolean;
  activeFrameId: string | null;
  selectedId: string | null;
  laserTrail: LaserPoint[];
  dustMotes: DustMote[];
  showDust: boolean;
  grainPattern: CanvasPattern | null;
}

/** Deterministic fast PRNG so chalk texture never flickers frame to frame. */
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

export function createChalkGrainPattern(
  ctx: CanvasRenderingContext2D,
  baseBg = "#0c1118"
): CanvasPattern | null {
  const size = 384;
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const g = off.getContext("2d");
  if (!g) return null;

  g.fillStyle = baseBg;
  g.fillRect(0, 0, size, size);

  const rand = mulberry32(42071);

  // Subtle wiped-chalkboard horizontal cloud smudges
  for (let i = 0; i < 18; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rx = 50 + rand() * 140;
    const ry = 18 + rand() * 44;
    const grad = g.createRadialGradient(cx, cy, 4, cx, cy, rx);
    grad.addColorStop(0, `rgba(210, 224, 242, ${(0.012 + rand() * 0.016).toFixed(4)})`);
    grad.addColorStop(1, "rgba(210, 224, 242, 0)");
    g.save();
    g.translate(cx, cy);
    g.scale(1, ry / rx);
    g.translate(-cx, -cy);
    g.fillStyle = grad;
    g.fillRect(cx - rx, cy - rx, rx * 2, rx * 2);
    g.restore();
  }

  // Fine matte mineral slate tooth / chalk micro-grain
  for (let i = 0; i < 4200; i++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    const bright = rand() > 0.35;
    const a = bright ? 0.015 + rand() * 0.032 : 0.02 + rand() * 0.03;
    g.fillStyle = bright
      ? `rgba(232, 240, 250, ${a.toFixed(3)})`
      : `rgba(0, 0, 0, ${a.toFixed(3)})`;
    const w = rand() > 0.85 ? 2 : 1;
    g.fillRect(x, y, w, 1);
  }

  return ctx.createPattern(off, "repeat");
}

export function createDustMotes(count = 36): DustMote[] {
  const rand = mulberry32(99173);
  const motes: DustMote[] = [];
  for (let i = 0; i < count; i++) {
    motes.push({
      x: rand(),
      y: rand(),
      vx: (rand() - 0.5) * 0.008,
      vy: -0.003 - rand() * 0.008,
      size: 0.9 + rand() * 1.9,
      alpha: 0.06 + rand() * 0.14,
      phase: rand() * Math.PI * 2,
    });
  }
  return motes;
}

function getFontCss(family: DrawlelElement["fontFamily"], size: number, bold = false): string {
  const weight = bold ? "700" : "500";
  if (family === "mono") {
    return `${weight} ${size}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
  }
  if (family === "sans") {
    return `${weight} ${size}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`;
  }
  // Organic chalk-style crisp display stack (offline-safe)
  return `${weight} ${size}px "Chalkboard SE", "Segoe Print", "Bradley Hand", "Comic Neue", ui-sans-serif, system-ui, sans-serif`;
}

/** Subdivides a polyline and adds subtle deterministic chalk wobble. */
function buildChalkPath(
  pts: Array<[number, number]>,
  seed: number,
  wobbleAmp: number,
  segmentLen = 18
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
      const jitter = s === steps ? 0 : (rand() - 0.5) * 2 * wobbleAmp * (0.45 + 0.55 * taper);
      out.push([x1 + dx * t + nx * jitter, y1 + dy * t + ny * jitter]);
    }
  }
  return out;
}

/** Slices a polyline up to `progress` (0..1) by arc length for draw-on animation. */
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
  const target = total * ((t % 1) + 1) % total;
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
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps;
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
  }
  pts.push(pts[0]);
  return pts;
}

function tracePolyline(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
}

/** Authentic multi-pass chalk stroke renderer. */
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
  if (dashed) {
    ctx.setLineDash([width * 3.8, width * 2.8]);
  }

  if (highlighter) {
    ctx.globalAlpha = alpha * 0.42;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    tracePolyline(ctx, pts);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Pass 1: subtle soft chalk halo / board dust glow
  ctx.globalAlpha = alpha * 0.22;
  ctx.strokeStyle = color;
  ctx.lineWidth = width * 2.1;
  tracePolyline(ctx, pts);
  ctx.stroke();

  // Pass 2: textured chalk stick primary body
  ctx.globalAlpha = alpha * 0.88;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  tracePolyline(ctx, pts);
  ctx.stroke();

  // Pass 3: crisp chalk highlight filament slightly offset
  ctx.globalAlpha = alpha * 0.45;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(0.8, width * 0.34);
  tracePolyline(ctx, pts);
  ctx.stroke();

  // Sparse seeded chalk dust flecks along edge
  if (!dashed) {
    const rand = mulberry32(seed ^ 0x51a7);
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    const step = Math.max(2, Math.floor(pts.length / 26));
    for (let i = 0; i < pts.length; i += step) {
      if (rand() > 0.55) continue;
      const [px, py] = pts[i];
      const ox = (rand() - 0.5) * width * 1.9;
      const oy = (rand() - 0.5) * width * 1.9;
      ctx.globalAlpha = alpha * (0.14 + rand() * 0.24);
      ctx.beginPath();
      ctx.arc(px + ox, py + oy, 0.55 + rand() * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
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
) {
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
    align === "center" ? x + maxWidth / 2 : align === "right" ? x + maxWidth : x;

  lines.forEach((line, idx) => {
    ctx.fillText(line, anchorX, y + idx * lineHeight);
  });
}

function elementDrawProgress(
  el: DrawlelElement,
  orderRank: number,
  totalInFrame: number,
  opts: RenderOptions
): number {
  if (!opts.animateDrawOn || el.type === "frame" || el.type === "stroke") {
    return 1;
  }
  const perItemDelay = Math.min(95, 920 / Math.max(1, totalInFrame));
  const duration = 420;
  const start = orderRank * perItemDelay;
  const raw = (opts.sceneElapsedMs - start) / duration;
  return easeOutCubic(Math.max(0, Math.min(1, raw)));
}

function drawElement(
  ctx: CanvasRenderingContext2D,
  el: DrawlelElement,
  progress: number,
  opts: RenderOptions
) {
  const baseAlpha = (el.opacity ?? 1) * (el.type === "text" ? progress : 1);
  if (baseAlpha <= 0.005 || progress <= 0.001) return;

  const seed = el.seed ?? hashId(el.id);
  const strokeColor = el.stroke ?? "#f1f5f9";
  const sw = el.strokeWidth ?? 2.8;

  if (el.type === "frame") {
    if (opts.cleanMode) return;
    ctx.save();
    ctx.strokeStyle = el.stroke ?? "#2c394e";
    ctx.lineWidth = 2 / Math.max(0.25, opts.camera.zoom);
    ctx.setLineDash([10 / opts.camera.zoom, 7 / opts.camera.zoom]);
    ctx.strokeRect(el.x, el.y, el.width, el.height);
    ctx.setLineDash([]);

    if (el.name) {
      const labelSize = Math.max(12, 13 / Math.max(0.3, opts.camera.zoom));
      ctx.font = getFontCss("mono", labelSize, false);
      ctx.fillStyle = "#64748b";
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(el.name, el.x, el.y - 8 / opts.camera.zoom);
    }
    ctx.restore();
    return;
  }

  if (el.type === "rect") {
    const r = el.radius ?? 16;
    const outlinePts = roundedRectPoints(el.x, el.y, el.width, el.height, r);

    // Subtle dark fill blooms in smoothly as outline completes
    if (el.fill && el.fill !== "transparent") {
      const fillAlpha = baseAlpha * Math.min(1, progress * 1.15);
      ctx.save();
      ctx.globalAlpha = fillAlpha;
      ctx.fillStyle = el.fill;
      ctx.beginPath();
      ctx.roundRect(el.x, el.y, el.width, el.height, r);
      ctx.fill();
      ctx.restore();
    }

    const chalkPts = buildChalkPath(outlinePts, seed, 0.85, 24);
    const sliced = slicePolylineByProgress(chalkPts, progress);
    strokeChalkPolyline(ctx, sliced.pts, strokeColor, sw, baseAlpha, seed, el.dashed);

    if (el.label) {
      ctx.save();
      ctx.globalAlpha = baseAlpha * Math.min(1, progress * 1.3);
      ctx.fillStyle = el.textColor ?? "#f2f5f9";
      const fSize = el.fontSize ?? 32;
      ctx.font = getFontCss(el.fontFamily ?? "chalk", fSize, el.bold ?? true);
      const pad = Math.min(28, el.width * 0.08);
      drawWrappedText(
        ctx,
        el.label,
        el.x + pad,
        el.y + (el.sublabel ? el.height * 0.24 : el.height * 0.5 - fSize * 0.62),
        el.width - pad * 2,
        fSize,
        el.align ?? "center"
      );
      if (el.sublabel) {
        ctx.fillStyle = "#98a6b8";
        ctx.font = getFontCss("sans", Math.round(fSize * 0.62), false);
        drawWrappedText(
          ctx,
          el.sublabel,
          el.x + pad,
          el.y + el.height * 0.56,
          el.width - pad * 2,
          Math.round(fSize * 0.62),
          el.align ?? "center"
        );
      }
      ctx.restore();
    }
    return;
  }

  if (el.type === "ellipse") {
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    const rx = el.width / 2;
    const ry = el.height / 2;

    if (el.fill && el.fill !== "transparent") {
      ctx.save();
      ctx.globalAlpha = baseAlpha * progress;
      ctx.fillStyle = el.fill;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const rawPts: Array<[number, number]> = [];
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const a = -Math.PI / 2 + (Math.PI * 2 * i) / steps;
      rawPts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    const chalkPts = buildChalkPath(rawPts, seed, 0.9, 16);
    const sliced = slicePolylineByProgress(chalkPts, progress);
    strokeChalkPolyline(ctx, sliced.pts, strokeColor, sw, baseAlpha, seed, el.dashed);

    if (el.label) {
      ctx.save();
      ctx.globalAlpha = baseAlpha * progress;
      ctx.fillStyle = el.textColor ?? "#f2f5f9";
      const fSize = el.fontSize ?? 28;
      ctx.font = getFontCss(el.fontFamily ?? "chalk", fSize, el.bold ?? true);
      drawWrappedText(ctx, el.label, el.x + 12, cy - fSize * 0.62, el.width - 24, fSize, "center");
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
    if (el.fill && el.fill !== "transparent") {
      ctx.save();
      ctx.globalAlpha = baseAlpha * progress;
      ctx.fillStyle = el.fill;
      ctx.beginPath();
      tracePolyline(ctx, poly);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    const chalkPts = buildChalkPath(poly, seed, 0.9, 20);
    const sliced = slicePolylineByProgress(chalkPts, progress);
    strokeChalkPolyline(ctx, sliced.pts, strokeColor, sw, baseAlpha, seed, el.dashed);

    if (el.label) {
      ctx.save();
      ctx.globalAlpha = baseAlpha * progress;
      ctx.fillStyle = el.textColor ?? "#f2f5f9";
      const fSize = el.fontSize ?? 24;
      ctx.font = getFontCss(el.fontFamily ?? "chalk", fSize, true);
      drawWrappedText(ctx, el.label, el.x + el.width * 0.16, cy - fSize * 0.6, el.width * 0.68, fSize, "center");
      ctx.restore();
    }
    return;
  }

  if (el.type === "badge") {
    const r = el.height / 2;
    ctx.save();
    ctx.globalAlpha = baseAlpha * progress;
    ctx.fillStyle = el.fill ?? "#0c1118";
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
    ctx.fillStyle = el.trackFill ?? "rgba(30, 41, 59, 0.7)";
    ctx.strokeStyle = "rgba(100, 116, 139, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(el.x, el.y, el.width, el.height, r);
    ctx.fill();
    ctx.stroke();

    if (currentRatio > 0.005) {
      ctx.fillStyle = el.fill ?? "rgba(90, 210, 255, 0.25)";
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = sw;
      ctx.beginPath();
      ctx.roundRect(el.x, el.y, Math.max(12, el.width * currentRatio), el.height, r);
      ctx.fill();
      ctx.stroke();
    }

    if (el.label) {
      const fSize = el.fontSize ?? 22;
      ctx.fillStyle = el.textColor ?? "#f2f5f9";
      ctx.font = getFontCss(el.fontFamily ?? "mono", fSize, true);
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(el.label, el.x + 22, el.y + el.height / 2 + 0.5);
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
    if (el.glow !== false) {
      ctx.shadowColor = el.textColor ?? strokeColor;
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
    }
    drawWrappedText(
      ctx,
      el.text ?? "",
      el.x,
      el.y + driftY,
      el.width,
      fSize,
      el.align ?? "left"
    );
    ctx.restore();
    return;
  }

  if (el.type === "line" || el.type === "arrow") {
    const rawPts: Array<[number, number]> =
      el.points && el.points.length >= 2
        ? el.points.map(([px, py]) => [el.x + px, el.y + py])
        : [
            [el.x, el.y],
            [el.x + el.width, el.y + el.height],
          ];
    const chalkPts = buildChalkPath(rawPts, seed, 0.75, 18);
    const sliced = slicePolylineByProgress(chalkPts, progress);
    strokeChalkPolyline(ctx, sliced.pts, strokeColor, sw, baseAlpha, seed, el.dashed);

    // Arrowhead
    if (el.type === "arrow" && el.head !== "none" && progress > 0.12) {
      const [ex, ey] = sliced.endPoint;
      const headLen = Math.max(14, sw * 4.4);
      ctx.save();
      ctx.globalAlpha = baseAlpha;
      if (el.head === "dot") {
        ctx.fillStyle = strokeColor;
        ctx.beginPath();
        ctx.arc(ex, ey, sw * 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const a1 = sliced.angle + Math.PI * 0.82;
        const a2 = sliced.angle - Math.PI * 0.82;
        const wing1: [number, number] = [ex + Math.cos(a1) * headLen, ey + Math.sin(a1) * headLen];
        const wing2: [number, number] = [ex + Math.cos(a2) * headLen, ey + Math.sin(a2) * headLen];
        strokeChalkPolyline(ctx, [wing1, [ex, ey], wing2], strokeColor, sw, baseAlpha, seed + 19);
      }
      ctx.restore();
    }

    // Living moving flow pulse along completed arrows
    if (el.type === "arrow" && el.animated !== false && progress > 0.96) {
      const cycle = (opts.nowMs / 1600 + (seed % 100) / 100) % 1;
      const [px, py] = pointAlongPolyline(rawPts, cycle);
      const glow = ctx.createRadialGradient(px, py, 1, px, py, sw * 4.5);
      glow.addColorStop(0, "#ffffff");
      glow.addColorStop(0.35, strokeColor);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.globalAlpha = 0.9 * baseAlpha;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, sw * 4.5, 0, Math.PI * 2);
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
    strokeChalkPolyline(
      ctx,
      absPts,
      strokeColor,
      sw,
      baseAlpha,
      seed,
      false,
      Boolean(el.highlighter)
    );
  }
}

export function renderDrawlelScene(
  ctx: CanvasRenderingContext2D,
  board: DrawlelBoardFile,
  opts: RenderOptions
) {
  const { viewportW, viewportH, camera } = opts;

  // 1. Matte obsidian chalkboard base + procedural grain tooth
  ctx.save();
  if (opts.grainPattern) {
    ctx.fillStyle = opts.grainPattern;
  } else {
    ctx.fillStyle = board.background || "#0c1118";
  }
  ctx.fillRect(0, 0, viewportW, viewportH);

  // Subtle top-center studio softbox vignette for depth
  const vig = ctx.createRadialGradient(
    viewportW * 0.5,
    viewportH * 0.42,
    Math.min(viewportW, viewportH) * 0.12,
    viewportW * 0.5,
    viewportH * 0.5,
    Math.max(viewportW, viewportH) * 0.78
  );
  vig.addColorStop(0, "rgba(90, 140, 195, 0.045)");
  vig.addColorStop(0.65, "rgba(0, 0, 0, 0)");
  vig.addColorStop(1, "rgba(0, 0, 0, 0.42)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, viewportW, viewportH);
  ctx.restore();

  // 2. Transform into world coordinates
  ctx.save();
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(camera.scrollX, camera.scrollY);

  const liveElements = board.elements.filter((el) => !el.isDeleted);

  // Separate frames so they always render beneath content
  const frames = liveElements.filter((el) => el.type === "frame");
  const others = liveElements.filter((el) => el.type !== "frame");

  for (const frameEl of frames) {
    drawElement(ctx, frameEl, 1, opts);
  }

  // Build draw-on order per active frame
  const activeChildren = others
    .filter((el) => el.frameId === opts.activeFrameId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const rankById = new Map<string, number>();
  activeChildren.forEach((el, idx) => rankById.set(el.id, idx));

  for (const el of others) {
    let progress = 1;
    if (opts.animateDrawOn && el.frameId === opts.activeFrameId) {
      progress = elementDrawProgress(
        el,
        rankById.get(el.id) ?? 0,
        activeChildren.length,
        opts
      );
    }
    drawElement(ctx, el, progress, opts);
  }

  // Selection highlight box (never shown in OBS clean mode)
  if (!opts.cleanMode && opts.selectedId) {
    const sel = liveElements.find((el) => el.id === opts.selectedId);
    if (sel) {
      ctx.save();
      ctx.strokeStyle = "#5ad2ff";
      ctx.lineWidth = 2 / Math.max(0.25, camera.zoom);
      ctx.setLineDash([6 / camera.zoom, 4 / camera.zoom]);
      const pad = 8;
      ctx.strokeRect(
        sel.x - pad,
        sel.y - pad,
        sel.width + pad * 2,
        sel.height + pad * 2
      );
      ctx.restore();
    }
  }

  // Live glowing laser pointer comet trail (in world space)
  if (opts.laserTrail.length >= 2) {
    const cutoff = opts.nowMs - 850;
    const recent = opts.laserTrail.filter((p) => p.time >= cutoff);
    for (let i = 1; i < recent.length; i++) {
      const p0 = recent[i - 1];
      const p1 = recent[i];
      const life = Math.max(0, 1 - (opts.nowMs - p1.time) / 850);
      ctx.save();
      ctx.lineCap = "round";
      ctx.globalAlpha = life * 0.45;
      ctx.strokeStyle = "#fb7185";
      ctx.lineWidth = (14 * life) / Math.max(0.35, camera.zoom);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      ctx.globalAlpha = life * 0.95;
      ctx.strokeStyle = "#fff1f2";
      ctx.lineWidth = (4 * life) / Math.max(0.35, camera.zoom);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      ctx.restore();
    }
    const tip = recent[recent.length - 1];
    if (tip) {
      const r = 12 / Math.max(0.35, camera.zoom);
      const tipGlow = ctx.createRadialGradient(tip.x, tip.y, 0.5, tip.x, tip.y, r * 2.2);
      tipGlow.addColorStop(0, "#ffffff");
      tipGlow.addColorStop(0.28, "#fb7185");
      tipGlow.addColorStop(1, "rgba(251, 113, 133, 0)");
      ctx.save();
      ctx.fillStyle = tipGlow;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, r * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();

  // 3. Ambient floating chalk dust motes (screen-space, ultra-subtle)
  if (opts.showDust) {
    const t = opts.nowMs / 1000;
    ctx.save();
    for (const m of opts.dustMotes) {
      const mx = ((m.x + m.vx * t + 10) % 1) * viewportW;
      const my = ((m.y + m.vy * t + 10) % 1) * viewportH;
      const twinkle = 0.65 + 0.35 * Math.sin(t * 1.4 + m.phase);
      ctx.globalAlpha = m.alpha * twinkle;
      ctx.fillStyle = "#e2ecf8";
      ctx.beginPath();
      ctx.arc(mx, my, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
