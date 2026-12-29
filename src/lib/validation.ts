import type { BoardRichnessReport } from "./richness.d.ts";
import type { DrawlelBoardFile, DrawlelElement, ValidationResult } from "./types.ts";
import {
  countCanvasWords as _countCanvasWords,
  elementWorldBounds as _elementWorldBounds,
  isBoardShape as _isBoardShape,
  isValidSlug as _isValidSlug,
  slugifyTitle as _slugifyTitle,
  validateVideoData as _validateVideoData,
  validateVideoDataDetailed as _validateVideoDataDetailed,
} from "./validateCore.mjs";

export interface ValidationOptions {
  /** Strict visual-first YouTube mode: enforces ultra-minimal canvas copy. */
  minimal?: boolean;
  /** Strict futuristic visual-richness mode: rejects plain-box slop and missing depth/atmosphere. */
  rich?: boolean;
}

export interface DetailedValidationResult extends ValidationResult {
  maxFrameWords: number;
  richness: BoardRichnessReport;
}

export function isValidSlug(slug: string): boolean {
  return _isValidSlug(slug);
}

export function slugifyTitle(title: string): string {
  return _slugifyTitle(title);
}

export function isBoardShape(input: unknown): input is DrawlelBoardFile {
  return _isBoardShape(input);
}

export function countCanvasWords(value: string): number {
  return _countCanvasWords(value);
}

export function elementWorldBounds(el: DrawlelElement): {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
} {
  return _elementWorldBounds(el);
}

export function validateVideoDataDetailed(
  manifestInput: unknown,
  boardInput: unknown,
  options: ValidationOptions = {}
): DetailedValidationResult {
  return _validateVideoDataDetailed(
    manifestInput,
    boardInput,
    options
  ) as DetailedValidationResult;
}

export function validateVideoData(
  manifestInput: unknown,
  boardInput: unknown,
  options: ValidationOptions = {}
): ValidationResult {
  return _validateVideoData(manifestInput, boardInput, options) as ValidationResult;
}
