/**
 * Shared board & scene validation core (zero dependencies, pure ESM).
 * Used identically by TypeScript app code, unit tests, and the Node CLI validator.
 */
import {
  analyzeBoardRichness,
  analyzeSceneRichness,
  VALID_BACKDROP_KINDS,
  VALID_CORNER_STYLES,
  VALID_FILL_STYLES,
  VALID_ICON_NAMES,
  VALID_PULSE_STYLES,
  VALID_VISUAL_STYLES,
} from "./richness.mjs";
import { getSvgPathBounds, validateSvgPath } from "./svgPath.mjs";

export const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
const TARGET_RATIO = 16 / 9;
const RATIO_TOLERANCE = 0.03;

const VALID_ELEMENT_TYPES = new Set([
  "frame",
  "rect",
  "ellipse",
  "diamond",
  "text",
  "arrow",
  "line",
  "stroke",
  "badge",
  "bar",
  "graph",
  "path",
  "backdrop",
]);
const VALID_ACCENT_BARS = new Set(["top", "left", "none"]);
const VALID_ICON_PLACEMENTS = new Set(["left", "top", "center"]);
const VALID_ICON_SET = new Set(VALID_ICON_NAMES);

const DEFAULT_MAX_FRAME_WORDS = 70;
const DEFAULT_MAX_ELEMENT_WORDS = 15;
const DEFAULT_MAX_SUBLABEL_LINES = 2;

const MINIMAL_MAX_FRAME_WORDS = 44;
const MINIMAL_MAX_ELEMENT_WORDS = 8;
const MINIMAL_MAX_SUBLABEL_LINES = 2;

export function isValidSlug(slug) {
  return typeof slug === "string" && SLUG_RE.test(slug);
}

export function slugifyTitle(title) {
  const slug = String(title || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  return slug || "untitled-video";
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function isBoardShape(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  return input.format === "drawlel-board" && Array.isArray(input.elements);
}

export function countCanvasWords(value) {
  const cleaned = String(value || "")
    .replace(/[•→←↑↓—–|/·+×=<>[\](){}]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return 0;
  return cleaned.split(" ").filter((tok) => tok.length > 0).length;
}

export function elementWorldBounds(el) {
  if (
    (el.type === "stroke" || el.type === "arrow" || el.type === "line") &&
    Array.isArray(el.points) &&
    el.points.length > 0
  ) {
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    for (const [px, py] of el.points) {
      minX = Math.min(minX, el.x + px);
      minY = Math.min(minY, el.y + py);
      maxX = Math.max(maxX, el.x + px);
      maxY = Math.max(maxY, el.y + py);
    }
    return { x1: minX, y1: minY, x2: maxX, y2: maxY };
  }
  if (el.type === "path" && (!el.width || !el.height)) {
    const rawD = el.d || (Array.isArray(el.paths) ? el.paths[0]?.d : undefined);
    const b = rawD ? getSvgPathBounds(rawD) : null;
    if (b) {
      const ox = el.viewBox ? 0 : b.minX;
      const oy = el.viewBox ? 0 : b.minY;
      return {
        x1: el.x + ox,
        y1: el.y + oy,
        x2: el.x + ox + (el.width || b.width),
        y2: el.y + oy + (el.height || b.height),
      };
    }
  }
  return {
    x1: el.x,
    y1: el.y,
    x2: el.x + (el.width || 0),
    y2: el.y + (el.height || 0),
  };
}

export function validateVideoDataDetailed(manifestInput, boardInput, options = {}) {
  const errors = [];
  const warnings = [];
  const minimal = Boolean(options?.minimal);
  const rich = Boolean(options?.rich);
  const modeSuffix = minimal ? " in minimal mode" : "";
  let maxFrameWordsSeen = 0;

  if (!manifestInput || typeof manifestInput !== "object" || Array.isArray(manifestInput)) {
    errors.push({
      level: "error",
      code: "MANIFEST_INVALID",
      message: "scenes.json must be a JSON object.",
    });
    return {
      valid: false,
      errors,
      warnings,
      maxFrameWords: 0,
      richness: { averageScore: 0, perScene: [] },
    };
  }

  if (!isBoardShape(boardInput)) {
    errors.push({
      level: "error",
      code: "BOARD_INVALID",
      message:
        'board.drawlel.json must be a Drawlel board object with format "drawlel-board" and an elements array.',
    });
    return {
      valid: false,
      errors,
      warnings,
      maxFrameWords: 0,
      richness: { averageScore: 0, perScene: [] },
    };
  }

  const manifest = manifestInput;
  const board = boardInput;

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
    return {
      valid: false,
      errors,
      warnings,
      maxFrameWords: 0,
      richness: analyzeBoardRichness(manifest, board),
    };
  }

  const framesById = new Map();
  const seenElementIds = new Set();
  for (const el of board.elements) {
    if (!el || typeof el !== "object" || el.isDeleted) continue;
    if (typeof el.id === "string" && el.id.length > 0) {
      if (seenElementIds.has(el.id)) {
        errors.push({
          level: "error",
          code: "ELEMENT_ID_DUPLICATE",
          message: `Duplicate element id "${el.id}" in board.drawlel.json.`,
        });
      } else {
        seenElementIds.add(el.id);
      }
    }
    if (el.type === "frame" && typeof el.id === "string") {
      framesById.set(el.id, {
        x: Number(el.x),
        y: Number(el.y),
        width: Number(el.width),
        height: Number(el.height),
      });
    }
  }

  const seenSceneIds = new Set();
  const seenFrameIds = new Set();
  const placedFrames = [];
  let prevFingerprint = null;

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

    const rect =
      typeof scene.frameId === "string" ? framesById.get(scene.frameId) : undefined;
    if (rect) {
      const frameEls = board.elements.filter(
        (el) => el && typeof el === "object" && !el.isDeleted && el.frameId === scene.frameId && el.type !== "frame"
      );

      if (rect.width > 0 && rect.height > 0) {
        const outside = frameEls.filter((el) => {
          const b = elementWorldBounds(el);
          return (
            b.x1 < rect.x - 4 ||
            b.y1 < rect.y - 4 ||
            b.x2 > rect.x + rect.width + 4 ||
            b.y2 > rect.y + rect.height + 4
          );
        });
        if (outside.length > 0) {
          warnings.push({
            level: "warning",
            code: "ELEMENT_OUTSIDE_FRAME",
            message: `Frame "${scene.frameId}" has ${outside.length} element(s) extending past frame edges.`,
            sceneId: label,
          });
        }
      }

      const maxFrameWords = minimal ? MINIMAL_MAX_FRAME_WORDS : DEFAULT_MAX_FRAME_WORDS;
      const maxElWords = minimal ? MINIMAL_MAX_ELEMENT_WORDS : DEFAULT_MAX_ELEMENT_WORDS;
      const maxSubLines = minimal ? MINIMAL_MAX_SUBLABEL_LINES : DEFAULT_MAX_SUBLABEL_LINES;
      const target = minimal ? errors : warnings;
      const level = minimal ? "error" : "warning";
      let frameWords = 0;

      for (const el of frameEls) {
        const fields = [el.text, el.label, el.sublabel, el.edgeLabel].filter(
          (v) => typeof v === "string" && v.trim().length > 0
        );
        for (const field of fields) {
          const w = countCanvasWords(field);
          frameWords += w;
          if (w > maxElWords) {
            target.push({
              level,
              code: minimal ? "MINIMAL_ELEMENT_WORDS" : "ELEMENT_PROSE_WALL",
              message: `Scene "${label}" element "${el.id}" has ${w} words (max ${maxElWords}${modeSuffix}). Keep canvas labels crisp; move sentences to Presenter Notes.`,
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
          message: `Scene "${label}" displays ${frameWords} words on canvas (max ${maxFrameWords}${modeSuffix}). Let the presenter talk; strip extra text.`,
          sceneId: label,
        });
      }
      if (frameWords > maxFrameWordsSeen) maxFrameWordsSeen = frameWords;

      // Validate element types, styling enums, icons, and SVG path layers
      for (const el of frameEls) {
        if (!VALID_ELEMENT_TYPES.has(el.type)) {
          errors.push({
            level: "error",
            code: "ELEMENT_TYPE_INVALID",
            message: `Scene "${label}" element "${el.id}" has invalid type "${el.type}".`,
            sceneId: label,
          });
        }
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
        if (el.accentBar && !VALID_ACCENT_BARS.has(el.accentBar)) {
          errors.push({
            level: "error",
            code: "ACCENT_BAR_INVALID",
            message: `Scene "${label}" element "${el.id}" has invalid accentBar "${el.accentBar}".`,
            sceneId: label,
          });
        }
        if (el.iconPlacement && !VALID_ICON_PLACEMENTS.has(el.iconPlacement)) {
          errors.push({
            level: "error",
            code: "ICON_PLACEMENT_INVALID",
            message: `Scene "${label}" element "${el.id}" has invalid iconPlacement "${el.iconPlacement}".`,
            sceneId: label,
          });
        }
        if (el.icon && !VALID_ICON_SET.has(el.icon)) {
          errors.push({
            level: "error",
            code: "ICON_INVALID",
            message: `Scene "${label}" element "${el.id}" has unknown icon "${el.icon}".`,
            sceneId: label,
          });
        }
        if (
          el.type === "backdrop" &&
          el.backdropKind &&
          !VALID_BACKDROP_KINDS.includes(el.backdropKind)
        ) {
          errors.push({
            level: "error",
            code: "BACKDROP_INVALID",
            message: `Scene "${label}" element "${el.id}" has invalid backdropKind "${el.backdropKind}".`,
            sceneId: label,
          });
        }
        if (el.type === "path") {
          const layers = Array.isArray(el.paths) && el.paths.length > 0 ? el.paths : null;
          if (layers) {
            for (const layer of layers) {
              if (!layer || typeof layer !== "object") {
                errors.push({
                  level: "error",
                  code: "PATH_INVALID",
                  message: `Scene "${label}" path element "${el.id}" contains an invalid sublayer.`,
                  sceneId: label,
                });
                continue;
              }
              if (layer.fillStyle && !VALID_FILL_STYLES.includes(layer.fillStyle)) {
                errors.push({
                  level: "error",
                  code: "FILL_STYLE_INVALID",
                  message: `Scene "${label}" path element "${el.id}" sublayer has invalid fillStyle "${layer.fillStyle}".`,
                  sceneId: label,
                });
              }
              if (layer.pulseStyle && !VALID_PULSE_STYLES.includes(layer.pulseStyle)) {
                errors.push({
                  level: "error",
                  code: "PULSE_STYLE_INVALID",
                  message: `Scene "${label}" path element "${el.id}" sublayer has invalid pulseStyle "${layer.pulseStyle}".`,
                  sceneId: label,
                });
              }
              if (typeof layer.d !== "string") {
                errors.push({
                  level: "error",
                  code: "PATH_INVALID",
                  message: `Scene "${label}" path element "${el.id}" contains non-string path data.`,
                  sceneId: label,
                });
                continue;
              }
              const res = validateSvgPath(layer.d);
              if (!res.valid) {
                errors.push({
                  level: "error",
                  code: "PATH_INVALID",
                  message: `Scene "${label}" path element "${el.id}" has invalid SVG path: ${res.errors[0] || "unknown error"}.`,
                  sceneId: label,
                });
              }
            }
          } else if (!el.d) {
            errors.push({
              level: "error",
              code: "PATH_INVALID",
              message: `Scene "${label}" path element "${el.id}" is missing SVG path data \`d\` or \`paths\`.`,
              sceneId: label,
            });
          } else if (typeof el.d !== "string") {
            errors.push({
              level: "error",
              code: "PATH_INVALID",
              message: `Scene "${label}" path element "${el.id}" contains non-string path data.`,
              sceneId: label,
            });
          } else {
            const res = validateSvgPath(el.d);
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
    maxFrameWords: maxFrameWordsSeen,
    richness: analyzeBoardRichness(manifest, board),
  };
}

export function validateVideoData(manifestInput, boardInput, options = {}) {
  const { valid, errors, warnings } = validateVideoDataDetailed(
    manifestInput,
    boardInput,
    options
  );
  return { valid, errors, warnings };
}
