import type { ChalkIconName } from "../lib/types";

export const CHALK_ICON_NAMES: readonly ChalkIconName[] = [
  "cpu",
  "memory",
  "search",
  "bolt",
  "clock",
  "layers",
  "database",
  "shield",
  "rocket",
  "flame",
  "chart",
  "check",
  "loop",
  "code",
  "user",
  "spark",
  "globe",
  "lock",
  "brain",
  "gauge",
  "gpu",
  "server",
  "network",
  "terminal",
  "browser",
  "cloud",
  "container",
  "git",
  "pipeline",
  "key",
  "eye",
  "target",
  "wave",
  "cube",
  "radar",
  "wand",
  "api",
  "bug",
  "file",
  "folder",
  "nodes",
  "timer",
  "infinity",
  "warning",
] as const;

export interface ChalkIconOptions {
  glow?: boolean;
  fillAccent?: boolean;
  lineWidthScale?: number;
}

/**
 * Draws crisp hand-sketched chalk vector icons centered at (cx, cy) within `size`.
 * Gives diagrams vivid visual metaphors without needing external image assets.
 */
export function drawChalkIcon(
  ctx: CanvasRenderingContext2D,
  icon: ChalkIconName,
  cx: number,
  cy: number,
  size: number,
  color: string,
  alpha = 1,
  options?: ChalkIconOptions
) {
  const s = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.068 * (options?.lineWidthScale ?? 1));
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalAlpha = alpha;

  if (options?.fillAccent) {
    ctx.save();
    ctx.globalAlpha = alpha * 0.14;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (options?.glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = Math.min(18, Math.max(6, size * 0.24));
  }

  const box = (x: number, y: number, w: number, h: number, r = 0.08 * size) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.stroke();
  };

  const line = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  switch (icon) {
    case "cpu": {
      const inner = s * 0.62;
      box(-inner, -inner, inner * 2, inner * 2, s * 0.14);
      box(-inner * 0.48, -inner * 0.48, inner * 0.96, inner * 0.96, s * 0.08);
      for (const p of [-0.36, 0, 0.36]) {
        line(p * s, -inner, p * s, -s * 0.92);
        line(p * s, inner, p * s, s * 0.92);
        line(-inner, p * s, -s * 0.92, p * s);
        line(inner, p * s, s * 0.92, p * s);
      }
      break;
    }
    case "memory": {
      box(-s * 0.85, -s * 0.42, s * 1.7, s * 0.84, s * 0.1);
      for (const p of [-0.5, -0.17, 0.17, 0.5]) {
        box(p * s - s * 0.11, -s * 0.22, s * 0.22, s * 0.44, 2);
        line(p * s, s * 0.42, p * s, s * 0.72);
      }
      break;
    }
    case "search": {
      ctx.beginPath();
      ctx.arc(-s * 0.12, -s * 0.12, s * 0.54, 0, Math.PI * 2);
      ctx.stroke();
      line(s * 0.28, s * 0.28, s * 0.82, s * 0.82);
      // subtle sparkle line inside lens
      ctx.beginPath();
      ctx.arc(-s * 0.12, -s * 0.12, s * 0.32, Math.PI * 1.05, Math.PI * 1.5);
      ctx.stroke();
      break;
    }
    case "bolt": {
      ctx.beginPath();
      ctx.moveTo(s * 0.14, -s * 0.88);
      ctx.lineTo(-s * 0.56, s * 0.08);
      ctx.lineTo(s * 0.02, s * 0.08);
      ctx.lineTo(-s * 0.16, s * 0.88);
      ctx.lineTo(s * 0.58, -s * 0.1);
      ctx.lineTo(-s * 0.02, -s * 0.1);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case "clock": {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      line(0, 0, 0, -s * 0.44);
      line(0, 0, s * 0.34, s * 0.22);
      break;
    }
    case "layers": {
      for (const dy of [-0.42, 0, 0.42]) {
        ctx.beginPath();
        ctx.moveTo(0, (dy - 0.24) * s);
        ctx.lineTo(s * 0.82, dy * s);
        ctx.lineTo(0, (dy + 0.24) * s);
        ctx.lineTo(-s * 0.82, dy * s);
        ctx.closePath();
        ctx.stroke();
      }
      break;
    }
    case "database": {
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.52, s * 0.72, s * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
      line(-s * 0.72, -s * 0.52, -s * 0.72, s * 0.52);
      line(s * 0.72, -s * 0.52, s * 0.72, s * 0.52);
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.72, s * 0.24, 0, 0, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, s * 0.52, s * 0.72, s * 0.24, 0, 0, Math.PI);
      ctx.stroke();
      break;
    }
    case "shield": {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.84);
      ctx.lineTo(s * 0.68, -s * 0.52);
      ctx.lineTo(s * 0.62, s * 0.14);
      ctx.quadraticCurveTo(s * 0.48, s * 0.64, 0, s * 0.88);
      ctx.quadraticCurveTo(-s * 0.48, s * 0.64, -s * 0.62, s * 0.14);
      ctx.lineTo(-s * 0.68, -s * 0.52);
      ctx.closePath();
      ctx.stroke();
      line(-s * 0.24, s * 0.02, -s * 0.04, s * 0.24);
      line(-s * 0.04, s * 0.24, s * 0.28, -s * 0.2);
      break;
    }
    case "rocket": {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.88);
      ctx.quadraticCurveTo(s * 0.5, -s * 0.24, s * 0.32, s * 0.44);
      ctx.lineTo(-s * 0.32, s * 0.44);
      ctx.quadraticCurveTo(-s * 0.5, -s * 0.24, 0, -s * 0.88);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -s * 0.16, s * 0.16, 0, Math.PI * 2);
      ctx.stroke();
      line(-s * 0.32, s * 0.22, -s * 0.62, s * 0.56);
      line(s * 0.32, s * 0.22, s * 0.62, s * 0.56);
      line(0, s * 0.46, 0, s * 0.84);
      break;
    }
    case "flame": {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.86);
      ctx.bezierCurveTo(s * 0.85, -s * 0.2, s * 0.72, s * 0.82, 0, s * 0.86);
      ctx.bezierCurveTo(-s * 0.72, s * 0.82, -s * 0.85, -s * 0.2, 0, -s * 0.86);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.12);
      ctx.bezierCurveTo(s * 0.34, s * 0.18, s * 0.28, s * 0.62, 0, s * 0.62);
      ctx.bezierCurveTo(-s * 0.28, s * 0.62, -s * 0.34, s * 0.18, 0, -s * 0.12);
      ctx.stroke();
      break;
    }
    case "chart": {
      line(-s * 0.78, -s * 0.72, -s * 0.78, s * 0.72);
      line(-s * 0.78, s * 0.72, s * 0.82, s * 0.72);
      ctx.beginPath();
      ctx.moveTo(-s * 0.56, s * 0.36);
      ctx.lineTo(-s * 0.12, -s * 0.04);
      ctx.lineTo(s * 0.22, s * 0.16);
      ctx.lineTo(s * 0.72, -s * 0.52);
      ctx.stroke();
      break;
    }
    case "check": {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.36, s * 0.02);
      ctx.lineTo(-s * 0.08, s * 0.32);
      ctx.lineTo(s * 0.42, -s * 0.28);
      ctx.stroke();
      break;
    }
    case "loop": {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.68, Math.PI * 0.18, Math.PI * 1.82);
      ctx.stroke();
      line(s * 0.58, -s * 0.38, s * 0.62, -s * 0.02);
      line(s * 0.58, -s * 0.38, s * 0.26, -s * 0.34);
      break;
    }
    case "code": {
      ctx.beginPath();
      ctx.moveTo(-s * 0.36, -s * 0.44);
      ctx.lineTo(-s * 0.82, 0);
      ctx.lineTo(-s * 0.36, s * 0.44);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.36, -s * 0.44);
      ctx.lineTo(s * 0.82, 0);
      ctx.lineTo(s * 0.36, s * 0.44);
      ctx.stroke();
      line(s * 0.16, -s * 0.56, -s * 0.16, s * 0.56);
      break;
    }
    case "user": {
      ctx.beginPath();
      ctx.arc(0, -s * 0.34, s * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, s * 0.82, s * 0.68, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      break;
    }
    case "spark": {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.86);
      ctx.quadraticCurveTo(s * 0.1, -s * 0.1, s * 0.86, 0);
      ctx.quadraticCurveTo(s * 0.1, s * 0.1, 0, s * 0.86);
      ctx.quadraticCurveTo(-s * 0.1, s * 0.1, -s * 0.86, 0);
      ctx.quadraticCurveTo(-s * 0.1, -s * 0.1, 0, -s * 0.86);
      ctx.stroke();
      break;
    }
    case "globe": {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.34, s * 0.78, 0, 0, Math.PI * 2);
      ctx.stroke();
      line(-s * 0.78, 0, s * 0.78, 0);
      break;
    }
    case "lock": {
      box(-s * 0.62, -s * 0.08, s * 1.24, s * 0.9, s * 0.12);
      ctx.beginPath();
      ctx.arc(0, -s * 0.12, s * 0.38, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, s * 0.36, s * 0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "brain": {
      ctx.beginPath();
      ctx.arc(-s * 0.28, -s * 0.26, s * 0.34, Math.PI * 0.7, Math.PI * 2);
      ctx.arc(s * 0.28, -s * 0.26, s * 0.34, Math.PI, Math.PI * 0.3);
      ctx.arc(s * 0.32, s * 0.22, s * 0.34, -Math.PI * 0.4, Math.PI * 0.8);
      ctx.arc(-s * 0.32, s * 0.22, s * 0.34, Math.PI * 0.2, Math.PI * 1.4);
      ctx.stroke();
      line(0, -s * 0.56, 0, s * 0.56);
      break;
    }
    case "gauge": {
      ctx.beginPath();
      ctx.arc(0, s * 0.26, s * 0.78, Math.PI, 0);
      ctx.stroke();
      line(0, s * 0.26, s * 0.48, -s * 0.24);
      ctx.beginPath();
      ctx.arc(0, s * 0.26, s * 0.1, 0, Math.PI * 2);
      ctx.fill();
      line(-s * 0.78, s * 0.26, s * 0.78, s * 0.26);
      break;
    }
    case "gpu": {
      box(-s * 0.86, -s * 0.54, s * 1.72, s * 0.98, s * 0.1);
      ctx.beginPath();
      ctx.arc(-s * 0.34, -s * 0.05, s * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s * 0.34, -s * 0.05, s * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      for (const cx2 of [-0.34, 0.34]) {
        line((cx2 - 0.18) * s, -s * 0.05, (cx2 + 0.18) * s, -s * 0.05);
        line(cx2 * s, -s * 0.23, cx2 * s, s * 0.13);
      }
      for (const px of [-0.54, -0.18, 0.18, 0.54]) {
        line(px * s, s * 0.44, px * s, s * 0.74);
      }
      break;
    }
    case "server": {
      for (const dy of [-0.66, -0.12, 0.42]) {
        box(-s * 0.78, dy * s, s * 1.56, s * 0.4, s * 0.08);
        ctx.beginPath();
        ctx.arc(-s * 0.5, (dy + 0.2) * s, s * 0.07, 0, Math.PI * 2);
        ctx.fill();
        line(-s * 0.22, (dy + 0.2) * s, s * 0.54, (dy + 0.2) * s);
      }
      break;
    }
    case "network": {
      const pts: Array<[number, number]> = [
        [0, -s * 0.7],
        [-s * 0.66, s * 0.42],
        [s * 0.66, s * 0.42],
      ];
      line(pts[0][0], pts[0][1], pts[1][0], pts[1][1]);
      line(pts[0][0], pts[0][1], pts[2][0], pts[2][1]);
      line(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
      for (const [nx, ny] of pts) {
        ctx.beginPath();
        ctx.arc(nx, ny, s * 0.22, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, s * 0.04, s * 0.12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "terminal": {
      box(-s * 0.84, -s * 0.64, s * 1.68, s * 1.28, s * 0.12);
      line(-s * 0.84, -s * 0.3, s * 0.84, -s * 0.3);
      ctx.beginPath();
      ctx.moveTo(-s * 0.5, s * 0.02);
      ctx.lineTo(-s * 0.22, s * 0.22);
      ctx.lineTo(-s * 0.5, s * 0.42);
      ctx.stroke();
      line(-s * 0.04, s * 0.42, s * 0.44, s * 0.42);
      break;
    }
    case "browser": {
      box(-s * 0.84, -s * 0.64, s * 1.68, s * 1.28, s * 0.12);
      line(-s * 0.84, -s * 0.26, s * 0.84, -s * 0.26);
      for (const dx of [-0.58, -0.36, -0.14]) {
        ctx.beginPath();
        ctx.arc(dx * s, -s * 0.45, s * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      box(-s * 0.6, -s * 0.02, s * 0.5, s * 0.44, s * 0.06);
      line(s * 0.06, s * 0.06, s * 0.58, s * 0.06);
      line(s * 0.06, s * 0.28, s * 0.44, s * 0.28);
      break;
    }
    case "cloud": {
      ctx.beginPath();
      ctx.moveTo(-s * 0.52, s * 0.44);
      ctx.arc(-s * 0.46, s * 0.12, s * 0.32, Math.PI * 0.5, Math.PI * 1.48);
      ctx.arc(-s * 0.06, -s * 0.22, s * 0.38, Math.PI * 1.05, Math.PI * 1.92);
      ctx.arc(s * 0.42, s * 0.1, s * 0.34, Math.PI * 1.38, Math.PI * 0.5);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case "container": {
      // Isometric cube container
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.78);
      ctx.lineTo(s * 0.72, -s * 0.38);
      ctx.lineTo(s * 0.72, s * 0.38);
      ctx.lineTo(0, s * 0.78);
      ctx.lineTo(-s * 0.72, s * 0.38);
      ctx.lineTo(-s * 0.72, -s * 0.38);
      ctx.closePath();
      ctx.stroke();
      line(-s * 0.72, -s * 0.38, 0, 0);
      line(s * 0.72, -s * 0.38, 0, 0);
      line(0, 0, 0, s * 0.78);
      break;
    }
    case "git": {
      line(-s * 0.42, -s * 0.48, -s * 0.42, s * 0.48);
      ctx.beginPath();
      ctx.moveTo(-s * 0.42, s * 0.18);
      ctx.bezierCurveTo(-s * 0.42, -s * 0.18, s * 0.42, s * 0.16, s * 0.42, -s * 0.28);
      ctx.stroke();
      for (const [gx, gy] of [
        [-s * 0.42, -s * 0.62],
        [-s * 0.42, s * 0.62],
        [s * 0.42, -s * 0.44],
      ]) {
        ctx.beginPath();
        ctx.arc(gx, gy, s * 0.16, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case "pipeline": {
      box(-s * 0.88, -s * 0.24, s * 0.46, s * 0.48, s * 0.08);
      box(-s * 0.23, -s * 0.38, s * 0.46, s * 0.76, s * 0.08);
      box(s * 0.42, -s * 0.24, s * 0.46, s * 0.48, s * 0.08);
      line(-s * 0.42, 0, -s * 0.23, 0);
      line(s * 0.23, 0, s * 0.42, 0);
      break;
    }
    case "key": {
      ctx.beginPath();
      ctx.arc(-s * 0.42, 0, s * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      line(-s * 0.08, 0, s * 0.82, 0);
      line(s * 0.44, 0, s * 0.44, s * 0.3);
      line(s * 0.72, 0, s * 0.72, s * 0.24);
      break;
    }
    case "eye": {
      ctx.beginPath();
      ctx.moveTo(-s * 0.86, 0);
      ctx.quadraticCurveTo(0, -s * 0.76, s * 0.86, 0);
      ctx.quadraticCurveTo(0, s * 0.76, -s * 0.86, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "target": {
      for (const r of [0.8, 0.5, 0.18]) {
        ctx.beginPath();
        ctx.arc(0, 0, s * r, 0, Math.PI * 2);
        ctx.stroke();
      }
      line(0, -s * 0.94, 0, -s * 0.62);
      line(0, s * 0.62, 0, s * 0.94);
      line(-s * 0.94, 0, -s * 0.62, 0);
      line(s * 0.62, 0, s * 0.94, 0);
      break;
    }
    case "wave": {
      ctx.beginPath();
      ctx.moveTo(-s * 0.86, 0);
      ctx.bezierCurveTo(-s * 0.54, -s * 0.82, -s * 0.26, -s * 0.82, 0, 0);
      ctx.bezierCurveTo(s * 0.26, s * 0.82, s * 0.54, s * 0.82, s * 0.86, 0);
      ctx.stroke();
      break;
    }
    case "cube": {
      box(-s * 0.74, -s * 0.42, s * 1.12, s * 1.12, s * 0.08);
      line(-s * 0.74, -s * 0.42, -s * 0.34, -s * 0.78);
      line(s * 0.38, -s * 0.42, s * 0.78, -s * 0.78);
      line(s * 0.38, s * 0.7, s * 0.78, s * 0.34);
      line(-s * 0.34, -s * 0.78, s * 0.78, -s * 0.78);
      line(s * 0.78, -s * 0.78, s * 0.78, s * 0.34);
      break;
    }
    case "radar": {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.44, 0, Math.PI * 2);
      ctx.stroke();
      line(0, 0, s * 0.58, -s * 0.52);
      ctx.beginPath();
      ctx.arc(s * 0.28, -s * 0.24, s * 0.09, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "wand": {
      line(-s * 0.72, s * 0.72, s * 0.24, -s * 0.24);
      line(s * 0.44, -s * 0.78, s * 0.44, -s * 0.36);
      line(s * 0.23, -s * 0.57, s * 0.65, -s * 0.57);
      line(s * 0.68, -s * 0.06, s * 0.88, -s * 0.06);
      line(s * 0.78, -s * 0.16, s * 0.78, s * 0.04);
      break;
    }
    case "api": {
      ctx.beginPath();
      ctx.moveTo(-s * 0.46, -s * 0.64);
      ctx.quadraticCurveTo(-s * 0.78, -s * 0.64, -s * 0.7, -s * 0.2);
      ctx.quadraticCurveTo(-s * 0.66, 0, -s * 0.9, 0);
      ctx.quadraticCurveTo(-s * 0.66, 0, -s * 0.7, s * 0.2);
      ctx.quadraticCurveTo(-s * 0.78, s * 0.64, -s * 0.46, s * 0.64);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.46, -s * 0.64);
      ctx.quadraticCurveTo(s * 0.78, -s * 0.64, s * 0.7, -s * 0.2);
      ctx.quadraticCurveTo(s * 0.66, 0, s * 0.9, 0);
      ctx.quadraticCurveTo(s * 0.66, 0, s * 0.7, s * 0.2);
      ctx.quadraticCurveTo(s * 0.78, s * 0.64, s * 0.46, s * 0.64);
      ctx.stroke();
      for (const dx of [-0.24, 0, 0.24]) {
        ctx.beginPath();
        ctx.arc(dx * s, 0, s * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "bug": {
      ctx.beginPath();
      ctx.ellipse(0, s * 0.1, s * 0.42, s * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -s * 0.52, s * 0.22, Math.PI, 0);
      ctx.stroke();
      line(0, -s * 0.42, 0, s * 0.64);
      for (const dy of [-0.14, 0.14, 0.42]) {
        line(-s * 0.42, dy * s, -s * 0.78, (dy - 0.1) * s);
        line(s * 0.42, dy * s, s * 0.78, (dy - 0.1) * s);
      }
      break;
    }
    case "file": {
      ctx.beginPath();
      ctx.moveTo(-s * 0.56, -s * 0.78);
      ctx.lineTo(s * 0.22, -s * 0.78);
      ctx.lineTo(s * 0.56, -s * 0.44);
      ctx.lineTo(s * 0.56, s * 0.78);
      ctx.lineTo(-s * 0.56, s * 0.78);
      ctx.closePath();
      ctx.stroke();
      line(s * 0.22, -s * 0.78, s * 0.22, -s * 0.44);
      line(s * 0.22, -s * 0.44, s * 0.56, -s * 0.44);
      line(-s * 0.28, -s * 0.08, s * 0.28, -s * 0.08);
      line(-s * 0.28, s * 0.24, s * 0.28, s * 0.24);
      line(-s * 0.28, s * 0.52, s * 0.12, s * 0.52);
      break;
    }
    case "folder": {
      ctx.beginPath();
      ctx.moveTo(-s * 0.8, -s * 0.58);
      ctx.lineTo(-s * 0.22, -s * 0.58);
      ctx.lineTo(-s * 0.02, -s * 0.32);
      ctx.lineTo(s * 0.8, -s * 0.32);
      ctx.lineTo(s * 0.8, s * 0.6);
      ctx.lineTo(-s * 0.8, s * 0.6);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case "nodes": {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2);
      ctx.stroke();
      const ringPts: Array<[number, number]> = [
        [0, -s * 0.72],
        [s * 0.68, -s * 0.22],
        [s * 0.42, s * 0.62],
        [-s * 0.42, s * 0.62],
        [-s * 0.68, -s * 0.22],
      ];
      for (const [rx, ry] of ringPts) {
        line(rx * 0.34, ry * 0.34, rx * 0.78, ry * 0.78);
        ctx.beginPath();
        ctx.arc(rx, ry, s * 0.14, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case "timer": {
      ctx.beginPath();
      ctx.arc(0, s * 0.12, s * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      line(-s * 0.26, -s * 0.8, s * 0.26, -s * 0.8);
      line(0, -s * 0.8, 0, -s * 0.56);
      line(0, s * 0.12, s * 0.34, -s * 0.2);
      break;
    }
    case "infinity": {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-s * 0.28, -s * 0.54, -s * 0.9, -s * 0.54, -s * 0.9, 0);
      ctx.bezierCurveTo(-s * 0.9, s * 0.54, -s * 0.28, s * 0.54, 0, 0);
      ctx.bezierCurveTo(s * 0.28, -s * 0.54, s * 0.9, -s * 0.54, s * 0.9, 0);
      ctx.bezierCurveTo(s * 0.9, s * 0.54, s * 0.28, s * 0.54, 0, 0);
      ctx.stroke();
      break;
    }
    case "warning": {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.78);
      ctx.lineTo(s * 0.84, s * 0.7);
      ctx.lineTo(-s * 0.84, s * 0.7);
      ctx.closePath();
      ctx.stroke();
      line(0, -s * 0.28, 0, s * 0.2);
      ctx.beginPath();
      ctx.arc(0, s * 0.44, s * 0.08, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}
