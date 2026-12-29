/**
 * Zero-dependency SVG path tokenizer, parser, adaptive curve/arc sampler,
 * bounding-box calculator, viewBox scaler, and validator.
 * Shared across Canvas2D renderer, TS validation, Node CLI validator, MCP server, and tests.
 */

const TOKEN_RE = /[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;
const VALID_COMMANDS = new Set([
  "M", "m", "L", "l", "H", "h", "V", "v",
  "C", "c", "S", "s", "Q", "q", "T", "t",
  "A", "a", "Z", "z",
]);

function isCmd(tok) {
  return tok.length === 1 && ((tok >= "A" && tok <= "Z") || (tok >= "a" && tok <= "z"));
}

function sampleCubic(p0, p1, p2, p3, out) {
  const chord =
    Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) +
    Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) +
    Math.hypot(p3[0] - p2[0], p3[1] - p2[1]);
  const steps = Math.max(4, Math.min(48, Math.ceil(chord / 10)));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const x =
      mt * mt * mt * p0[0] +
      3 * mt * mt * t * p1[0] +
      3 * mt * t * t * p2[0] +
      t * t * t * p3[0];
    const y =
      mt * mt * mt * p0[1] +
      3 * mt * mt * t * p1[1] +
      3 * mt * t * t * p2[1] +
      t * t * t * p3[1];
    out.push([x, y]);
  }
}

function sampleQuadratic(p0, p1, p2, out) {
  const chord =
    Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) +
    Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  const steps = Math.max(4, Math.min(40, Math.ceil(chord / 10)));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const x = mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0];
    const y = mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1];
    out.push([x, y]);
  }
}

function sampleArc(x1, y1, rxRaw, ryRaw, xAxisRotationDeg, largeArcFlag, sweepFlag, x2, y2, out) {
  let rx = Math.abs(rxRaw);
  let ry = Math.abs(ryRaw);
  if (Math.hypot(x2 - x1, y2 - y1) < 1e-6) return;
  if (rx < 1e-6 || ry < 1e-6) {
    out.push([x2, y2]);
    return;
  }

  const phi = (xAxisRotationDeg * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);

  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cosPhi * dx + sinPhi * dy;
  const y1p = -sinPhi * dx + cosPhi * dy;

  // Ensure radii are large enough
  const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lambda > 1) {
    const s = Math.sqrt(lambda);
    rx *= s;
    ry *= s;
  }

  const rx2 = rx * rx;
  const ry2 = ry * ry;
  const x1p2 = x1p * x1p;
  const y1p2 = y1p * y1p;
  const num = Math.max(0, rx2 * ry2 - rx2 * y1p2 - ry2 * x1p2);
  const den = Math.max(1e-9, rx2 * y1p2 + ry2 * x1p2);
  const factor = Math.sqrt(num / den) * (largeArcFlag === sweepFlag ? -1 : 1);

  const cxp = (factor * (rx * y1p)) / ry;
  const cyp = (factor * (-ry * x1p)) / rx;

  const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) / 2;
  const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) / 2;

  const vecAngle = (ux, uy, vx, vy) => {
    const dot = ux * vx + uy * vy;
    const det = ux * vy - uy * vx;
    return Math.atan2(det, dot);
  };

  const ux = (x1p - cxp) / rx;
  const uy = (y1p - cyp) / ry;
  const vx = (-x1p - cxp) / rx;
  const vy = (-y1p - cyp) / ry;

  const theta1 = vecAngle(1, 0, ux, uy);
  let deltaTheta = vecAngle(ux, uy, vx, vy);
  if (!sweepFlag && deltaTheta > 0) deltaTheta -= Math.PI * 2;
  if (sweepFlag && deltaTheta < 0) deltaTheta += Math.PI * 2;

  const approxLen = Math.abs(deltaTheta) * Math.max(rx, ry);
  const steps = Math.max(6, Math.min(72, Math.ceil(approxLen / 8)));
  for (let i = 1; i <= steps; i++) {
    const theta = theta1 + (deltaTheta * i) / steps;
    const px = rx * Math.cos(theta);
    const py = ry * Math.sin(theta);
    out.push([
      cosPhi * px - sinPhi * py + cx,
      sinPhi * px + cosPhi * py + cy,
    ]);
  }
}

export function parseSvgPath(d) {
  const subpaths = [];
  const errors = [];
  if (typeof d !== "string" || d.trim().length === 0) {
    return { subpaths, errors: ["Path data `d` must be a non-empty string."], commandCount: 0 };
  }

  // Detect obviously illegal characters outside SVG path syntax
  if (/[^a-zA-Z0-9+\-.,\s]/.test(d)) {
    return {
      subpaths,
      errors: ["Path data `d` contains unexpected characters."],
      commandCount: 0,
    };
  }

  const tokens = d.match(TOKEN_RE) ?? [];
  if (tokens.length === 0) {
    return { subpaths, errors: ["Path data `d` contains no commands."], commandCount: 0 };
  }

  let idx = 0;
  let cmd = "";
  let prevCmd = "";
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let lastCtrlX = 0;
  let lastCtrlY = 0;
  let current = null;
  let commandCount = 0;

  const readNum = () => {
    if (idx >= tokens.length || isCmd(tokens[idx])) return null;
    const val = Number(tokens[idx++]);
    if (!Number.isFinite(val)) return null;
    return val;
  };

  const readFlag = () => {
    if (idx >= tokens.length || isCmd(tokens[idx])) return null;
    const tok = tokens[idx];
    const ch = tok[0];
    if (ch !== "0" && ch !== "1") return null;
    if (tok.length > 1) {
      tokens[idx] = tok.slice(1);
    } else {
      idx++;
    }
    return ch === "1" ? 1 : 0;
  };

  const startSubpath = (x, y) => {
    current = { points: [[x, y]], closed: false };
    subpaths.push(current);
    sx = x;
    sy = y;
    cx = x;
    cy = y;
  };

  const ensureSubpath = () => {
    if (!current) startSubpath(cx, cy);
  };

  // Guard against runaway input
  const maxIter = Math.min(20000, tokens.length * 2 + 16);
  let iter = 0;

  while (idx < tokens.length && iter++ < maxIter) {
    const tok = tokens[idx];
    if (isCmd(tok)) {
      if (!VALID_COMMANDS.has(tok)) {
        errors.push(`Unsupported SVG path command "${tok}".`);
        idx++;
        continue;
      }
      cmd = tok;
      idx++;
    } else if (!cmd) {
      errors.push("Path data `d` must start with a command letter (e.g. M).");
      break;
    }

    const rel = cmd === cmd.toLowerCase();
    const upper = cmd.toUpperCase();
    commandCount++;

    if (upper === "M") {
      const x = readNum();
      const y = readNum();
      if (x === null || y === null) {
        errors.push(`Command "${cmd}" expects 2 numeric coordinates.`);
        break;
      }
      const nx = rel ? cx + x : x;
      const ny = rel ? cy + y : y;
      startSubpath(nx, ny);
      prevCmd = upper;
      // Implicit subsequent coordinate pairs after M/m are treated as L/l
      cmd = rel ? "l" : "L";
      continue;
    }

    if (upper === "L") {
      const x = readNum();
      const y = readNum();
      if (x === null || y === null) {
        errors.push(`Command "${cmd}" expects 2 numeric coordinates.`);
        break;
      }
      ensureSubpath();
      cx = rel ? cx + x : x;
      cy = rel ? cy + y : y;
      current.points.push([cx, cy]);
      prevCmd = upper;
      continue;
    }

    if (upper === "H") {
      const x = readNum();
      if (x === null) {
        errors.push(`Command "${cmd}" expects 1 numeric coordinate.`);
        break;
      }
      ensureSubpath();
      cx = rel ? cx + x : x;
      current.points.push([cx, cy]);
      prevCmd = upper;
      continue;
    }

    if (upper === "V") {
      const y = readNum();
      if (y === null) {
        errors.push(`Command "${cmd}" expects 1 numeric coordinate.`);
        break;
      }
      ensureSubpath();
      cy = rel ? cy + y : y;
      current.points.push([cx, cy]);
      prevCmd = upper;
      continue;
    }

    if (upper === "C") {
      const x1 = readNum(), y1 = readNum();
      const x2 = readNum(), y2 = readNum();
      const x = readNum(), y = readNum();
      if ([x1, y1, x2, y2, x, y].some((v) => v === null)) {
        errors.push(`Command "${cmd}" expects 6 numeric values.`);
        break;
      }
      ensureSubpath();
      const p1 = [rel ? cx + x1 : x1, rel ? cy + y1 : y1];
      const p2 = [rel ? cx + x2 : x2, rel ? cy + y2 : y2];
      const p3 = [rel ? cx + x : x, rel ? cy + y : y];
      sampleCubic([cx, cy], p1, p2, p3, current.points);
      lastCtrlX = p2[0];
      lastCtrlY = p2[1];
      cx = p3[0];
      cy = p3[1];
      prevCmd = upper;
      continue;
    }

    if (upper === "S") {
      const x2 = readNum(), y2 = readNum();
      const x = readNum(), y = readNum();
      if ([x2, y2, x, y].some((v) => v === null)) {
        errors.push(`Command "${cmd}" expects 4 numeric values.`);
        break;
      }
      ensureSubpath();
      const rx1 = prevCmd === "C" || prevCmd === "S" ? 2 * cx - lastCtrlX : cx;
      const ry1 = prevCmd === "C" || prevCmd === "S" ? 2 * cy - lastCtrlY : cy;
      const p2 = [rel ? cx + x2 : x2, rel ? cy + y2 : y2];
      const p3 = [rel ? cx + x : x, rel ? cy + y : y];
      sampleCubic([cx, cy], [rx1, ry1], p2, p3, current.points);
      lastCtrlX = p2[0];
      lastCtrlY = p2[1];
      cx = p3[0];
      cy = p3[1];
      prevCmd = upper;
      continue;
    }

    if (upper === "Q") {
      const x1 = readNum(), y1 = readNum();
      const x = readNum(), y = readNum();
      if ([x1, y1, x, y].some((v) => v === null)) {
        errors.push(`Command "${cmd}" expects 4 numeric values.`);
        break;
      }
      ensureSubpath();
      const p1 = [rel ? cx + x1 : x1, rel ? cy + y1 : y1];
      const p2 = [rel ? cx + x : x, rel ? cy + y : y];
      sampleQuadratic([cx, cy], p1, p2, current.points);
      lastCtrlX = p1[0];
      lastCtrlY = p1[1];
      cx = p2[0];
      cy = p2[1];
      prevCmd = upper;
      continue;
    }

    if (upper === "T") {
      const x = readNum(), y = readNum();
      if (x === null || y === null) {
        errors.push(`Command "${cmd}" expects 2 numeric values.`);
        break;
      }
      ensureSubpath();
      const rx1 = prevCmd === "Q" || prevCmd === "T" ? 2 * cx - lastCtrlX : cx;
      const ry1 = prevCmd === "Q" || prevCmd === "T" ? 2 * cy - lastCtrlY : cy;
      const p2 = [rel ? cx + x : x, rel ? cy + y : y];
      sampleQuadratic([cx, cy], [rx1, ry1], p2, current.points);
      lastCtrlX = rx1;
      lastCtrlY = ry1;
      cx = p2[0];
      cy = p2[1];
      prevCmd = upper;
      continue;
    }

    if (upper === "A") {
      const rx = readNum(), ry = readNum();
      const rot = readNum();
      const large = readFlag(), sweep = readFlag();
      const x = readNum(), y = readNum();
      if ([rx, ry, rot, large, sweep, x, y].some((v) => v === null)) {
        errors.push(`Command "${cmd}" expects 7 numeric values.`);
        break;
      }
      ensureSubpath();
      const nx = rel ? cx + x : x;
      const ny = rel ? cy + y : y;
      sampleArc(cx, cy, rx, ry, rot, large, sweep, nx, ny, current.points);
      cx = nx;
      cy = ny;
      prevCmd = upper;
      continue;
    }

    if (upper === "Z") {
      if (current && current.points.length > 0) {
        const first = current.points[0];
        const last = current.points[current.points.length - 1];
        if (Math.hypot(last[0] - first[0], last[1] - first[1]) > 0.05) {
          current.points.push([first[0], first[1]]);
        }
        current.closed = true;
        cx = sx;
        cy = sy;
      }
      current = null;
      prevCmd = upper;
      cmd = "";
      continue;
    }
  }

  // Filter degenerate single-point errors while keeping valid geometry
  const validSubpaths = subpaths.filter((sp) => sp.points.length >= 2);
  if (validSubpaths.length === 0 && errors.length === 0) {
    errors.push("Path data `d` produced no drawable segments.");
  }

  return { subpaths: validSubpaths, errors, commandCount };
}

export function getSvgPathBounds(d) {
  const { subpaths } = parseSvgPath(d);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const sp of subpaths) {
    for (const [px, py] of sp.points) {
      if (!Number.isFinite(px) || !Number.isFinite(py)) continue;
      if (px < minX) minX = px;
      if (py < minY) minY = py;
      if (px > maxX) maxX = px;
      if (py > maxY) maxY = py;
    }
  }

  if (!Number.isFinite(minX)) return null;
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(0, maxX - minX),
    height: Math.max(0, maxY - minY),
  };
}

export function mapPointsToRect(points, viewBox, targetRect) {
  const [vx, vy, vw, vh] = viewBox;
  const safeVw = Math.abs(vw) > 1e-6 ? vw : 1;
  const safeVh = Math.abs(vh) > 1e-6 ? vh : 1;
  const scaleX = targetRect.width / safeVw;
  const scaleY = targetRect.height / safeVh;
  return points.map(([px, py]) => [
    targetRect.x + (px - vx) * scaleX,
    targetRect.y + (py - vy) * scaleY,
  ]);
}

export function validateSvgPath(d) {
  const res = parseSvgPath(d);
  return {
    valid: res.errors.length === 0 && res.subpaths.length > 0,
    errors: res.errors,
    commandCount: res.commandCount,
  };
}
