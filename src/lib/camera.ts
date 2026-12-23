import type {
  CameraState,
  DrawlelBoardFile,
  FrameRect,
} from "./types.ts";

export interface ViewportSize {
  width: number;
  height: number;
}

const MIN_ZOOM = 0.08;
const MAX_ZOOM = 5;

export function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

/**
 * Computes the camera (scrollX, scrollY, zoom) that centers and fits
 * `frame` inside `viewport` with proportional breathing room.
 *
 * World -> screen mapping:
 *   screenX = (worldX + scrollX) * zoom
 *   screenY = (worldY + scrollY) * zoom
 */
export function computeFrameCamera(
  frame: FrameRect,
  viewport: ViewportSize,
  paddingRatio = 0.02
): CameraState {
  const safeFrameW = Math.max(1, frame.width);
  const safeFrameH = Math.max(1, frame.height);
  const safeViewW = Math.max(1, viewport.width);
  const safeViewH = Math.max(1, viewport.height);
  const clampedPad = Math.max(0, Math.min(0.4, paddingRatio));

  const usableW = Math.max(1, safeViewW * (1 - clampedPad * 2));
  const usableH = Math.max(1, safeViewH * (1 - clampedPad * 2));

  const rawZoom = Math.min(usableW / safeFrameW, usableH / safeFrameH);
  const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, rawZoom));

  const centerX = frame.x + safeFrameW / 2;
  const centerY = frame.y + safeFrameH / 2;

  return {
    scrollX: safeViewW / (2 * zoom) - centerX,
    scrollY: safeViewH / (2 * zoom) - centerY,
    zoom,
  };
}

/**
 * Interpolates smoothly between two cameras in world-center + log-zoom space.
 */
export function interpolateCamera(
  from: CameraState,
  to: CameraState,
  viewport: ViewportSize,
  rawT: number
): CameraState {
  const t = easeOutCubic(rawT);
  const safeViewW = Math.max(1, viewport.width);
  const safeViewH = Math.max(1, viewport.height);
  const fromZoom = Math.max(MIN_ZOOM, from.zoom);
  const toZoom = Math.max(MIN_ZOOM, to.zoom);

  const fromCenterX = safeViewW / (2 * fromZoom) - from.scrollX;
  const fromCenterY = safeViewH / (2 * fromZoom) - from.scrollY;
  const toCenterX = safeViewW / (2 * toZoom) - to.scrollX;
  const toCenterY = safeViewH / (2 * toZoom) - to.scrollY;

  const centerX = fromCenterX + (toCenterX - fromCenterX) * t;
  const centerY = fromCenterY + (toCenterY - fromCenterY) * t;
  const zoom = Math.exp(
    Math.log(fromZoom) + (Math.log(toZoom) - Math.log(fromZoom)) * t
  );

  return {
    scrollX: safeViewW / (2 * zoom) - centerX,
    scrollY: safeViewH / (2 * zoom) - centerY,
    zoom,
  };
}

export function extractFrameRect(
  board: DrawlelBoardFile,
  frameId: string
): FrameRect | null {
  const frameEl = board.elements.find(
    (el) => el.id === frameId && el.type === "frame" && !el.isDeleted
  );

  if (frameEl && frameEl.width > 0 && frameEl.height > 0) {
    return {
      x: frameEl.x,
      y: frameEl.y,
      width: frameEl.width,
      height: frameEl.height,
    };
  }

  const children = board.elements.filter(
    (el) => el.frameId === frameId && !el.isDeleted
  );
  if (children.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const el of children) {
    minX = Math.min(minX, el.x);
    minY = Math.min(minY, el.y);
    maxX = Math.max(maxX, el.x + Math.max(0, el.width));
    maxY = Math.max(maxY, el.y + Math.max(0, el.height));
  }

  if (!Number.isFinite(minX) || maxX <= minX || maxY <= minY) return null;
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export function screenToWorld(
  screenX: number,
  screenY: number,
  cam: CameraState
): { x: number; y: number } {
  return {
    x: screenX / cam.zoom - cam.scrollX,
    y: screenY / cam.zoom - cam.scrollY,
  };
}
