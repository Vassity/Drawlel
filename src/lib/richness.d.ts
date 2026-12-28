import type { DrawlelBoardFile, DrawlelElement, VideoManifest } from "./types.ts";

export const VALID_VISUAL_STYLES: readonly string[];
export const VALID_BACKDROP_KINDS: readonly string[];
export const VALID_CORNER_STYLES: readonly string[];
export const VALID_FILL_STYLES: readonly string[];
export const VALID_PULSE_STYLES: readonly string[];
export const VALID_ICON_NAMES: readonly string[];

export interface SceneRichnessReport {
  elementCount: number;
  distinctTypes: string[];
  plainRectCount: number;
  plainRectRatio: number;
  hasBackdrop: boolean;
  hasGlowOrDepth: boolean;
  hasPathOrGraph: boolean;
  hasNonBoxHero: boolean;
  hasAtmosphere: boolean;
  animatedCount: number;
  layoutFingerprint: string;
  score: number;
}

export interface BoardRichnessReport {
  averageScore: number;
  perScene: Array<SceneRichnessReport & { sceneId: string; frameId: string }>;
}

export function analyzeSceneRichness(frameEls: DrawlelElement[]): SceneRichnessReport;
export function analyzeBoardRichness(
  manifest: Partial<VideoManifest>,
  board: DrawlelBoardFile
): BoardRichnessReport;
