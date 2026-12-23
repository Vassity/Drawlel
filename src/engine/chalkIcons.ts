import type { ChalkIconName } from "../lib/types";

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
  alpha = 1
) {
  const s = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.068);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalAlpha = alpha;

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
  }

  ctx.restore();
}
