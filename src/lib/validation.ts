import {
  analyzeSceneRichness,
  VALID_BACKDROP_KINDS,
  VALID_CORNER_STYLES,
  VALID_FILL_STYLES,
  VALID_PULSE_STYLES,
  VALID_VISUAL_STYLES,
} from "./richness.mjs";
import { validateSvgPath } from "./svgPath.mjs";
import type {
  DrawlelBoardFile,
  FrameRect,
  ValidationIssue,
  ValidationResult,
  VideoManifest,
} from "./types.ts";

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
const TARGET_RATIO = 16 / 9;
const RATIO_TOLERANCE = 0.03;

export function isValidSlug(slug: string): boolean {
  return SLUG_RE.test(slug);
}

export function slugifyTitle(title: string): string {
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  return slug || "untitled-video";
}

function rectsOverlap(a: FrameRect, b: FrameRect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function isBoardShape(input: unknown): input is DrawlelBoardFile {
  if (!input || typeof input !== "object") return false;
  const obj = input as Record<string, unknown>;
  return obj.format === "drawlel-board" && Array.isArray(obj.elements);
}

export interface ValidationOptions {
  /** Strict visual-first YouTube mode: enforces ultra-minimal canvas copy. */
  minimal?: boolean;
  /** Strict futuristic visual-richness mode: rejects plain-box slop and missing depth/atmosphere. */
  rich?: boolean;
}

const DEFAULT_MAX_FRAME_WORDS = 70;
const DEFAULT_MAX_ELEMENT_WORDS = 15;
const DEFAULT_MAX_SUBLABEL_LINES = 2;

const MINIMAL_MAX_FRAME_WORDS = 44;
const MINIMAL_MAX_ELEMENT_WORDS = 8;
const MINIMAL_MAX_SUBLABEL_LINES = 2;

export function countCanvasWords(value: string): number {
  const cleaned = value
    .replace(/[•→←↑↓—–|/·+×=<>[\](){}]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return 0;
  return cleaned.split(" ").filter((tok) => tok.length > 0).length;
}

export function validateVideoData(
  manifestInput: unknown,
  boardInput: unknown,
  options: ValidationOptions = {}
): ValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const minimal = Boolean(options.minimal);
  const rich = Boolean(options.rich);

  if (!manifestInput || typeof manifestInput !== "object") {
    errors.push({
      level: "error",
      code: "MANIFEST_INVALID",
      message: "scenes.json must be a JSON object.",
    });
    return { valid: false, errors, warnings };
  }

  if (!isBoardShape(boardInput)) {
    errors.push({
      level: "error",
      code: "BOARD_INVALID",
      message:
        'board.drawlel.json must be a Drawlel board object with format "drawlel-board" and an elements array.',
    });
    return { valid: false, errors, warnings };
  }

  const manifest = manifestInput as Partial<VideoManifest>;
  const board = boardInput as DrawlelBoardFile;

  if (
    board.visualStyle !== undefined &&
    !VALID_VISUAL_STYLES.includes(board.visualStyle)
  ) {
    errors.push({
      level: "error",
      code: "VISUAL_STYLE_INVALID",
      message: `Invalid board.visualStyle "${board.visualStyle}". Expected one of: ${VALID_VISUAL_STYLES.join(", ")}.`,
    });
  }

  if (typeof manifest.slug !== "string" || !isValidSlug(manifest.slug)) {
    errors.push({
      level: "error",
      code: "SLUG_INVALID",
      message:
        "manifest.slug must be lowercase alphanumeric with hyphens (^[a-z0-9][a-z0-9-]*$).",
    });
  }

  if (typeof manifest.title !== "string" || manifest.title.trim().length === 0) {
    errors.push({
      level: "error",
      code: "TITLE_MISSING",
      message: "manifest.title must be a non-empty string.",
    });
  }

  if (!Array.isArray(manifest.scenes) || manifest.scenes.length === 0) {
    errors.push({
      level: "error",
      code: "SCENES_EMPTY",
      message: "manifest.scenes must be a non-empty array.",
    });
    return { valid: false, errors, warnings };
  }

  const framesById = new Map<string, FrameRect>();
  for (const el of board.elements) {
    if (el && el.type === "frame" && !el.isDeleted && typeof el.id === "string") {
      framesById.set(el.id, {
        x: Number(el.x),
        y: Number(el.y),
        width: Number(el.width),
        height: Number(el.height),
      });
    }
  }

  const seenSceneIds = new Set<string>();
  const seenFrameIds = new Set<string>();
  const placedFrames: Array<{ sceneId: string; rect: FrameRect }> = [];
  let prevFingerprint: string | null = null;

  for (let i = 0; i < manifest.scenes.length; i++) {
    const scene = manifest.scenes[i];
    const label = scene?.id || `scene-${i + 1}`;

    if (!scene || typeof scene !== "object") {
      errors.push({
        level: "error",
        code: "SCENE_INVALID",
        message: `Scene at index ${i} must be an object.`,
        sceneId: label,
      });
      continue;
    }

    if (typeof scene.id !== "string" || scene.id.trim().length === 0) {
      errors.push({
        level: "error",
        code: "SCENE_ID_MISSING",
        message: `Scene at index ${i} is missing a non-empty id.`,
        sceneId: label,
      });
    } else if (seenSceneIds.has(scene.id)) {
      errors.push({
        level: "error",
        code: "SCENE_ID_DUPLICATE",
        message: `Duplicate scene id "${scene.id}".`,
        sceneId: scene.id,
      });
    } else {
      seenSceneIds.add(scene.id);
    }

    if (typeof scene.title !== "string" || scene.title.trim().length === 0) {
      errors.push({
        level: "error",
        code: "SCENE_TITLE_MISSING",
        message: `Scene "${label}" is missing a title.`,
        sceneId: label,
      });
    }

    if (typeof scene.frameId !== "string" || scene.frameId.trim().length === 0) {
      errors.push({
        level: "error",
        code: "FRAME_ID_MISSING",
        message: `Scene "${label}" is missing a frameId.`,
        sceneId: label,
      });
    } else {
      if (seenFrameIds.has(scene.frameId)) {
        warnings.push({
          level: "warning",
          code: "FRAME_ID_REUSED",
          message: `Frame "${scene.frameId}" is reused by multiple scenes.`,
          sceneId: label,
        });
      }
      seenFrameIds.add(scene.frameId);

      const rect = framesById.get(scene.frameId);
      if (!rect) {
        errors.push({
          level: "error",
          code: "FRAME_NOT_FOUND",
          message: `Scene "${label}" references frame "${scene.frameId}" which does not exist in board.drawlel.json.`,
          sceneId: label,
        });
      } else if (rect.width <= 0 || rect.height <= 0) {
        errors.push({
          level: "error",
          code: "FRAME_INVALID_SIZE",
          message: `Frame "${scene.frameId}" has non-positive dimensions (${rect.width}x${rect.height}).`,
          sceneId: label,
        });
      } else {
        const ratio = rect.width / rect.height;
        if (Math.abs(ratio - TARGET_RATIO) / TARGET_RATIO > RATIO_TOLERANCE) {
          warnings.push({
            level: "warning",
            code: "FRAME_NOT_16_9",
            message: `Frame "${scene.frameId}" aspect ratio is ${ratio.toFixed(2)} (expected ~1.78 for 16:9).`,
            sceneId: label,
          });
        }
        for (const prev of placedFrames) {
          if (rectsOverlap(prev.rect, rect)) {
            warnings.push({
              level: "warning",
              code: "FRAME_OVERLAP",
              message: `Frame for "${label}" overlaps frame for "${prev.sceneId}".`,
              sceneId: label,
            });
          }
        }
        placedFrames.push({ sceneId: label, rect });
      }
    }

    if (typeof scene.hookLine !== "string" || scene.hookLine.trim().length === 0) {
      warnings.push({
        level: "warning",
        code: "HOOK_MISSING",
        message: `Scene "${label}" has no opening hookLine.`,
        sceneId: label,
      });
    }

    if (!Array.isArray(scene.talkingPoints) || scene.talkingPoints.length === 0) {
      warnings.push({
        level: "warning",
        code: "POINTS_EMPTY",
        message: `Scene "${label}" has no talkingPoints bullets.`,
        sceneId: label,
      });
    } else if (scene.talkingPoints.length > 6) {
      warnings.push({
        level: "warning",
        code: "POINTS_DENSE",
        message: `Scene "${label}" has ${scene.talkingPoints.length} talkingPoints (keep <= 5 for natural improv).`,
        sceneId: label,
      });
    }

    if (!Array.isArray(scene.mustHitNumbers)) {
      warnings.push({
        level: "warning",
        code: "NUMBERS_INVALID",
        message: `Scene "${label}" should define mustHitNumbers as an array.`,
        sceneId: label,
      });
    }

    if (typeof scene.frameId === "string" && framesById.has(scene.frameId)) {
      const frameEls = board.elements.filter(
        (el) => el && !el.isDeleted && el.frameId === scene.frameId && el.type !== "frame"
      );
      const maxFrameWords = minimal ? MINIMAL_MAX_FRAME_WORDS : DEFAULT_MAX_FRAME_WORDS;
      const maxElWords = minimal ? MINIMAL_MAX_ELEMENT_WORDS : DEFAULT_MAX_ELEMENT_WORDS;
      const maxSubLines = minimal ? MINIMAL_MAX_SUBLABEL_LINES : DEFAULT_MAX_SUBLABEL_LINES;
      const target = minimal ? errors : warnings;
      const level = minimal ? "error" : "warning";
      let frameWords = 0;

      for (const el of frameEls) {
        const fields = [el.text, el.label, el.sublabel, el.edgeLabel].filter(
          (v): v is string => typeof v === "string" && v.trim().length > 0
        );
        for (const field of fields) {
          const w = countCanvasWords(field);
          frameWords += w;
          if (w > maxElWords) {
            target.push({
              level,
              code: minimal ? "MINIMAL_ELEMENT_WORDS" : "ELEMENT_PROSE_WALL",
              message: `Scene "${label}" element "${el.id}" has ${w} words (max ${maxElWords}${minimal ? " in minimal mode" : ""}). Keep canvas labels crisp; move sentences to Presenter Notes.`,
              sceneId: label,
            });
          }
        }
        if (typeof el.sublabel === "string" && el.sublabel.trim().length > 0) {
          const lines = el.sublabel.split(/\r?\n/).filter((l) => l.trim().length > 0).length;
          if (lines > maxSubLines) {
            target.push({
              level,
              code: minimal ? "MINIMAL_SUBLABEL_LINES" : "SUBLABEL_MULTILINE",
              message: `Scene "${label}" element "${el.id}" has a ${lines}-line sublabel (max ${maxSubLines}). Avoid bullet lists inside cards.`,
              sceneId: label,
            });
          }
        }
      }

      if (frameWords > maxFrameWords) {
        target.push({
          level,
          code: minimal ? "MINIMAL_FRAME_WORDS" : "FRAME_WORD_WALL",
          message: `Scene "${label}" displays ${frameWords} words on canvas (max ${maxFrameWords}${minimal ? " in minimal mode" : ""}). Let the presenter talk; strip extra text.`,
          sceneId: label,
        });
      }

      // Validate advanced visual element schemas (path, backdrop, styling enums)
      for (const el of frameEls) {
        if (el.fillStyle && !VALID_FILL_STYLES.includes(el.fillStyle)) {
          errors.push({
            level: "error",
            code: "FILL_STYLE_INVALID",
            message: `Scene "${label}" element "${el.id}" has invalid fillStyle "${el.fillStyle}".`,
            sceneId: label,
          });
        }
        if (el.cornerStyle && !VALID_CORNER_STYLES.includes(el.cornerStyle)) {
          errors.push({
            level: "error",
            code: "CORNER_STYLE_INVALID",
            message: `Scene "${label}" element "${el.id}" has invalid cornerStyle "${el.cornerStyle}".`,
            sceneId: label,
          });
        }
        if (el.pulseStyle && !VALID_PULSE_STYLES.includes(el.pulseStyle)) {
          errors.push({
            level: "error",
            code: "PULSE_STYLE_INVALID",
            message: `Scene "${label}" element "${el.id}" has invalid pulseStyle "${el.pulseStyle}".`,
            sceneId: label,
          });
        }
        if (el.type === "backdrop") {
          if (el.backdropKind && !VALID_BACKDROP_KINDS.includes(el.backdropKind)) {
            errors.push({
              level: "error",
              code: "BACKDROP_INVALID",
              message: `Scene "${label}" element "${el.id}" has invalid backdropKind "${el.backdropKind}".`,
              sceneId: label,
            });
          }
        }
        if (el.type === "path") {
          const pathList =
            Array.isArray(el.paths) && el.paths.length > 0
              ? el.paths.map((p) => p?.d)
              : [el.d];
          if (pathList.length === 0 || pathList.every((p) => !p)) {
            errors.push({
              level: "error",
              code: "PATH_INVALID",
              message: `Scene "${label}" path element "${el.id}" is missing SVG path data \`d\` or \`paths\`.`,
              sceneId: label,
            });
          } else {
            for (const dStr of pathList) {
              if (typeof dStr !== "string") {
                errors.push({
                  level: "error",
                  code: "PATH_INVALID",
                  message: `Scene "${label}" path element "${el.id}" contains non-string path data.`,
                  sceneId: label,
                });
                continue;
              }
              const res = validateSvgPath(dStr);
              if (!res.valid) {
                errors.push({
                  level: "error",
                  code: "PATH_INVALID",
                  message: `Scene "${label}" path element "${el.id}" has invalid SVG path: ${res.errors[0] || "unknown error"}.`,
                  sceneId: label,
                });
              }
            }
          }
        }
      }

      if (rich) {
        const rep = analyzeSceneRichness(frameEls);
        if (rep.elementCount >= 4 && rep.plainRectRatio > 0.55) {
          errors.push({
            level: "error",
            code: "RICH_BOX_SLOP",
            message: `Scene "${label}" is ${Math.round(rep.plainRectRatio * 100)}% plain unstyled rectangles (max 55% in --rich mode). Use backdrops, SVG path art, depth/chamfer/brackets, schematics, or graphs.`,
            sceneId: label,
          });
        }
        if (!rep.hasAtmosphere && !rep.hasPathOrGraph) {
          errors.push({
            level: "error",
            code: "RICH_NO_DEPTH",
            message: `Scene "${label}" lacks visual depth/effects (add a backdrop, glow, 3D depth, gradient/glass fill, path art, or graph).`,
            sceneId: label,
          });
        }
        if (
          prevFingerprint &&
          rep.layoutFingerprint &&
          rep.layoutFingerprint === prevFingerprint
        ) {
          warnings.push({
            level: "warning",
            code: "RICH_REPEATED_LAYOUT",
            message: `Scene "${label}" repeats the exact layout fingerprint of the previous scene. Vary visual metaphors across consecutive frames.`,
            sceneId: label,
          });
        }
        prevFingerprint = rep.layoutFingerprint;
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
