import type { DrawlelElement } from "./types.ts";

export interface InkFadeConfig {
  enabled: boolean;
  /** How long drawn ink stays at full opacity after lifting the pen (ms). */
  holdMs: number;
  /** Duration of the smooth fade-out transition after holdMs (ms). */
  fadeMs: number;
  /** When true, shapes & arrows drawn live also fade out automatically. */
  applyToShapes: boolean;
  /** Multiplier for live pen/highlighter stroke width (0.5 .. 2.5). */
  strokeScale: number;
}

export interface EphemeralInk {
  id: string;
  element: DrawlelElement;
  /** Null while actively drawing; stamped with performance.now() on pointer up. */
  completedAtMs: number | null;
  holdMs: number;
  fadeMs: number;
}

export const INK_CONFIG_STORAGE_KEY = "drawlel:ink-config";
export const LOOPS_STORAGE_KEY = "drawlel:loops-enabled";
export const ARROW_EFFECTS_STORAGE_KEY = "drawlel:arrow-effects-enabled";

/** Calm, camera-friendly default timing for looping charts & elements (ms). */
export const DEFAULT_LOOP_DURATION_MS = 2200;
export const DEFAULT_LOOP_HOLD_MS = 3600;
export const DEFAULT_LOOP_FADE_RESET_MS = 600;

/** Duration for a glowing signal pulse to travel along an arrow (ms). */
export const DEFAULT_ARROW_PULSE_PERIOD_MS = 3400;

export const DEFAULT_INK_FADE_CONFIG: InkFadeConfig = {
  enabled: true,
  holdMs: 3500,
  fadeMs: 900,
  applyToShapes: false,
  strokeScale: 1,
};

export function clampInkFadeConfig(
  input?: Partial<InkFadeConfig> | null
): InkFadeConfig {
  const holdRaw = Number(input?.holdMs);
  const fadeRaw = Number(input?.fadeMs);
  const scaleRaw = Number(input?.strokeScale);

  return {
    enabled:
      typeof input?.enabled === "boolean"
        ? input.enabled
        : DEFAULT_INK_FADE_CONFIG.enabled,
    holdMs: Number.isFinite(holdRaw)
      ? Math.max(500, Math.min(20000, Math.round(holdRaw)))
      : DEFAULT_INK_FADE_CONFIG.holdMs,
    fadeMs: Number.isFinite(fadeRaw)
      ? Math.max(250, Math.min(4000, Math.round(fadeRaw)))
      : DEFAULT_INK_FADE_CONFIG.fadeMs,
    applyToShapes:
      typeof input?.applyToShapes === "boolean"
        ? input.applyToShapes
        : DEFAULT_INK_FADE_CONFIG.applyToShapes,
    strokeScale: Number.isFinite(scaleRaw)
      ? Math.max(0.5, Math.min(2.5, Math.round(scaleRaw * 10) / 10))
      : DEFAULT_INK_FADE_CONFIG.strokeScale,
  };
}

/**
 * Returns the visual opacity (0..1) of a temporary drawing stroke at `nowMs`.
 * Keeps full opacity while drawing and during `holdMs`, then fades out smoothly.
 */
export function computeEphemeralAlpha(
  item: Pick<EphemeralInk, "completedAtMs" | "holdMs" | "fadeMs">,
  nowMs: number
): number {
  if (item.completedAtMs === null) return 1;
  const age = nowMs - item.completedAtMs;
  if (age <= item.holdMs) return 1;
  const fadeMs = Math.max(1, item.fadeMs);
  if (age >= item.holdMs + fadeMs) return 0;
  const t = (age - item.holdMs) / fadeMs;
  // Smooth quadratic ease-out dissolve
  return Math.max(0, (1 - t) * (1 - t));
}

export function isEphemeralExpired(
  item: Pick<EphemeralInk, "completedAtMs" | "holdMs" | "fadeMs">,
  nowMs: number
): boolean {
  if (item.completedAtMs === null) return false;
  return nowMs - item.completedAtMs >= item.holdMs + Math.max(1, item.fadeMs);
}

/** Whether an element should run its continuous loop cycle right now. */
export function shouldLoopElement(
  el: Pick<DrawlelElement, "loopAnimation">,
  loopsEnabled: boolean
): boolean {
  return loopsEnabled && Boolean(el.loopAnimation);
}

/** Whether an arrow should render its traveling signal pulse (independent of chart loops). */
export function shouldAnimateArrow(
  el: Pick<DrawlelElement, "type" | "animated">,
  arrowEffectsEnabled: boolean
): boolean {
  return arrowEffectsEnabled && el.type === "arrow" && el.animated !== false;
}

export function formatSecondsCompact(ms: number): string {
  const sec = ms / 1000;
  return Number.isInteger(sec) ? `${sec}s` : `${sec.toFixed(1)}s`;
}
