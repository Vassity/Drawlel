"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Circle,
  Copy,
  Diamond,
  Download,
  Eraser,
  EyeOff,
  Hand,
  Highlighter,
  Home,
  Keyboard,
  LayoutGrid,
  List,
  Maximize2,
  Minimize2,
  MousePointer2,
  NotebookPen,
  Palette,
  PenTool,
  Play,
  Redo2,
  Repeat,
  Save,
  Sparkle,
  Sparkles,
  Square,
  Timer,
  Trash2,
  Type,
  Undo2,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  computeFrameCamera,
  extractFrameRect,
  interpolateCamera,
  screenToWorld,
} from "@/lib/camera";
import {
  ARROW_EFFECTS_STORAGE_KEY,
  clampInkFadeConfig,
  DEFAULT_INK_FADE_CONFIG,
  DEFAULT_LOOP_DURATION_MS,
  formatSecondsCompact,
  INK_CONFIG_STORAGE_KEY,
  isEphemeralExpired,
  LOOPS_STORAGE_KEY,
  type EphemeralInk,
  type InkFadeConfig,
} from "@/lib/effects";
import { createClientId, createSyncBus, type SyncBus } from "@/lib/sync";
import {
  BOARD_THEMES,
  getBoardTheme,
  HIGHLIGHTER_COLOR,
  LIVE_PEN_COLOR,
  THEME_STORAGE_KEY,
  type BoardTheme,
  type BoardThemeId,
} from "@/lib/theme";
import type {
  CameraState,
  DrawlelBoardFile,
  DrawlelElement,
  FrameRect,
  ValidationResult,
  VideoManifest,
} from "@/lib/types";
import {
  createChalkGrainPattern,
  createDustMotes,
  DEFAULT_TRAIL_CONFIG,
  getElementBounds,
  renderDrawlelScene,
  type DustMote,
  type LaserPoint,
  type MarqueeRect,
  type TrailConfig,
  type TrailStyle,
} from "@/engine/chalkRenderer";

type ToolKey =
  | "select"
  | "hand"
  | "pen"
  | "rect"
  | "ellipse"
  | "diamond"
  | "arrow"
  | "text"
  | "laser"
  | "highlighter"
  | "eraser";

type ResizeHandle = "nw" | "ne" | "se" | "sw";

const CAMERA_TRANSITION_MS = 520;
const CHALK_SWATCHES = [
  { name: "Mint", color: "#4ade80" },
  { name: "Chalk", color: "#f4f7f5" },
  { name: "Blue", color: "#5b8cff" },
  { name: "Gold", color: "#facc15" },
  { name: "Coral", color: "#fb6f7c" },
  { name: "Violet", color: "#c084fc" },
];

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

function pointToSegmentDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-6) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function hitTestElement(el: DrawlelElement, wx: number, wy: number): boolean {
  if (el.isDeleted || el.type === "frame" || el.type === "backdrop") return false;
  const pad = Math.max(10, (el.strokeWidth ?? 3) * 2.5);

  if (
    (el.type === "stroke" || el.type === "line" || el.type === "arrow") &&
    el.points?.length
  ) {
    const tol = pad + 10;
    if (el.points.length === 1) {
      return Math.hypot(wx - (el.x + el.points[0][0]), wy - (el.y + el.points[0][1])) <= tol;
    }
    for (let i = 0; i < el.points.length - 1; i++) {
      const [ax, ay] = el.points[i];
      const [bx, by] = el.points[i + 1];
      if (pointToSegmentDist(wx, wy, el.x + ax, el.y + ay, el.x + bx, el.y + by) <= tol) {
        return true;
      }
    }
    return false;
  }

  const b = getElementBounds(el);
  return (
    wx >= b.x - pad &&
    wx <= b.x + b.width + pad &&
    wy >= b.y - pad &&
    wy <= b.y + b.height + pad
  );
}

function rectsIntersect(a: FrameRect, b: FrameRect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function hitResizeHandle(
  el: DrawlelElement,
  wx: number,
  wy: number,
  zoom: number
): ResizeHandle | null {
  if (
    el.type !== "rect" &&
    el.type !== "ellipse" &&
    el.type !== "diamond" &&
    el.type !== "badge" &&
    el.type !== "bar" &&
    el.type !== "graph" &&
    el.type !== "path"
  ) {
    return null;
  }
  const pad = 8;
  const b = getElementBounds(el);
  const tol = 14 / Math.max(0.22, zoom);
  const handles: Array<[ResizeHandle, number, number]> = [
    ["nw", b.x - pad, b.y - pad],
    ["ne", b.x + b.width + pad, b.y - pad],
    ["se", b.x + b.width + pad, b.y + b.height + pad],
    ["sw", b.x - pad, b.y + b.height + pad],
  ];
  for (const [key, hx, hy] of handles) {
    if (Math.abs(wx - hx) <= tol && Math.abs(wy - hy) <= tol) return key;
  }
  return null;
}

export function StageClient({
  manifest: initialManifest,
  initialBoard,
  validation: initialValidation,
  initialSceneIndex = 0,
}: {
  manifest: VideoManifest;
  initialBoard: DrawlelBoardFile;
  validation: ValidationResult;
  initialSceneIndex?: number;
}) {
  const [manifest, setManifest] = useState<VideoManifest>(initialManifest);
  const [validation, setValidation] = useState<ValidationResult>(initialValidation);
  const scenes = manifest.scenes;
  const clampedInitial = Math.max(
    0,
    Math.min(Math.max(0, scenes.length - 1), initialSceneIndex)
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const grainPatternRef = useRef<CanvasPattern | null>(null);
  const dustMotesRef = useRef<DustMote[]>([]);
  const laserTrailRef = useRef<LaserPoint[]>([]);
  const ephemeralInkRef = useRef<EphemeralInk[]>([]);

  const boardRef = useRef<DrawlelBoardFile>(structuredClone(initialBoard));
  const savedSnapshotRef = useRef<DrawlelElement[]>(
    structuredClone(initialBoard.elements)
  );
  const undoStackRef = useRef<DrawlelElement[][]>([]);
  const redoStackRef = useRef<DrawlelElement[][]>([]);
  const selectedIdsRef = useRef<Set<string>>(new Set());
  const marqueeRef = useRef<MarqueeRect | null>(null);
  const spaceHeldRef = useRef(false);

  const cameraRef = useRef<CameraState>({ scrollX: 0, scrollY: 0, zoom: 1 });
  const viewportRef = useRef({ width: 1280, height: 720 });
  const camAnimRef = useRef<{
    from: CameraState;
    to: CameraState;
    startMs: number;
    durationMs: number;
  } | null>(null);
  const sceneEnteredMsRef = useRef<number>(0);
  const elementAnimStartsRef = useRef<Map<string, number>>(new Map());

  const syncBusRef = useRef<SyncBus | null>(null);
  const clientIdRef = useRef<string>("");
  const lastPresenterSeenRef = useRef<number>(0);

  const dragRef = useRef<{
    mode: "pan" | "marquee" | "move" | "resize" | "draw" | "shape" | "erase";
    startScreenX: number;
    startScreenY: number;
    startWorldX: number;
    startWorldY: number;
    startCam?: CameraState;
    activeElementId?: string;
    resizeHandle?: ResizeHandle;
    origRect?: FrameRect;
    moveOrigins?: Array<{ id: string; x: number; y: number }>;
    didMutate?: boolean;
    isEphemeral?: boolean;
  } | null>(null);

  const [sceneIndex, setSceneIndex] = useState(clampedInitial);
  const [cleanMode, setCleanMode] = useState(false);
  const [overviewMode, setOverviewMode] = useState(false);
  const [showStepsDrawer, setShowStepsDrawer] = useState(false);
  const [activeTool, setActiveTool] = useState<ToolKey>("select");
  const [inkColor, setInkColor] = useState<string>(LIVE_PEN_COLOR);
  const [animateDrawOn, setAnimateDrawOn] = useState(true);
  const [loopsEnabled, setLoopsEnabled] = useState(true);
  const [arrowEffectsEnabled, setArrowEffectsEnabled] = useState(true);
  const [inkConfig, setInkConfig] = useState<InkFadeConfig>(DEFAULT_INK_FADE_CONFIG);
  const [ephemeralCount, setEphemeralCount] = useState(0);
  const [themeId, setThemeId] = useState<BoardThemeId>("obsidian");
  const [trailConfig, setTrailConfig] = useState<TrailConfig>(DEFAULT_TRAIL_CONFIG);
  const [showTrailStudio, setShowTrailStudio] = useState(false);
  const [inkStudioAnchor, setInkStudioAnchor] = useState<"left" | "bottom" | null>(null);
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [showDust, setShowDust] = useState(initialBoard.dustMotes !== false);
  const [selectionCount, setSelectionCount] = useState(0);
  const [selectedLooping, setSelectedLooping] = useState(false);
  const [selectedSpeedMs, setSelectedSpeedMs] = useState(DEFAULT_LOOP_DURATION_MS);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [presenterConnected, setPresenterConnected] = useState(false);
  const [mcpLiveBadge, setMcpLiveBadge] = useState(false);
  const [isSpacePanning, setIsSpacePanning] = useState(false);

  const [textDraft, setTextDraft] = useState<{
    editId?: string;
    isCard?: boolean;
    x: number;
    y: number;
    value: string;
    subvalue?: string;
  } | null>(null);

  const sceneIndexRef = useRef(sceneIndex);
  const cleanModeRef = useRef(cleanMode);
  const overviewModeRef = useRef(overviewMode);
  const animateDrawOnRef = useRef(animateDrawOn);
  const loopsEnabledRef = useRef(loopsEnabled);
  const arrowEffectsEnabledRef = useRef(arrowEffectsEnabled);
  const inkConfigRef = useRef<InkFadeConfig>(inkConfig);
  const trailConfigRef = useRef<TrailConfig>(trailConfig);
  const camLockUntilRef = useRef(0);
  const showDustRef = useRef(showDust);
  const manifestRef = useRef(manifest);
  sceneIndexRef.current = sceneIndex;
  cleanModeRef.current = cleanMode;
  overviewModeRef.current = overviewMode;
  animateDrawOnRef.current = animateDrawOn;
  loopsEnabledRef.current = loopsEnabled;
  arrowEffectsEnabledRef.current = arrowEffectsEnabled;
  inkConfigRef.current = inkConfig;
  trailConfigRef.current = trailConfig;
  showDustRef.current = showDust;
  manifestRef.current = manifest;

  const theme = getBoardTheme(themeId);
  const themeRef = useRef<BoardTheme>(theme);
  themeRef.current = theme;

  const selectTheme = useCallback((nextId: BoardThemeId) => {
    const nextTheme = getBoardTheme(nextId);
    setThemeId(nextId);
    themeRef.current = nextTheme;
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) {
      grainPatternRef.current = createChalkGrainPattern(
        ctx,
        nextTheme.canvas,
        nextTheme.grainLightRgba,
        nextTheme.grainDarkRgba
      );
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextId);
    } catch {
      // ignore
    }
  }, []);

  const flashNotice = useCallback((msg: string, ms = 1600) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, ms);
  }, []);

  const exportScenePng = useCallback(() => {
    const activeScene = manifestRef.current.scenes[sceneIndexRef.current];
    if (!activeScene) return;
    const frame = extractFrameRect(boardRef.current, activeScene.frameId);
    if (!frame) return;

    const out = document.createElement("canvas");
    out.width = 1920;
    out.height = 1080;
    const ctx = out.getContext("2d");
    if (!ctx) return;

    const t = themeRef.current;
    const grain = createChalkGrainPattern(
      ctx,
      t.canvas,
      t.grainLightRgba,
      t.grainDarkRgba
    );
    const cam = computeFrameCamera(frame, { width: 1920, height: 1080 }, 0);
    renderDrawlelScene(ctx, boardRef.current, {
      camera: cam,
      viewportW: 1920,
      viewportH: 1080,
      nowMs: performance.now(),
      sceneElapsedMs: 99999,
      elementAnimStarts: new Map(),
      animateDrawOn: false,
      loopsEnabled: false,
      arrowEffectsEnabled: false,
      cleanMode: true,
      overviewMode: false,
      activeFrameId: activeScene.frameId,
      selectedIds: new Set(),
      marquee: null,
      ephemeralInk: [],
      laserTrail: [],
      trailConfig: { ...DEFAULT_TRAIL_CONFIG, enabled: false },
      dustMotes: [],
      showDust: false,
      grainPattern: grain,
      backgroundColor: t.canvas,
      themeAccent: t.accent,
      isLight: t.isLight,
    });

    const link = document.createElement("a");
    const num = String(sceneIndexRef.current + 1).padStart(2, "0");
    link.download = `${manifestRef.current.slug}-scene-${num}.png`;
    link.href = out.toDataURL("image/png");
    link.click();
    flashNotice(`Exported scene ${num} (1080p PNG)`);
  }, [flashNotice]);

  // Load saved Trail Studio, Ink Fade, Loops + Theme preferences
  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY) as BoardThemeId | null;
      if (savedTheme && BOARD_THEMES.some((t) => t.id === savedTheme)) {
        selectTheme(savedTheme);
      }
      const raw = window.localStorage.getItem("drawlel:trail-config");
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<TrailConfig>;
        setTrailConfig({ ...DEFAULT_TRAIL_CONFIG, ...parsed });
      }
      const rawInk = window.localStorage.getItem(INK_CONFIG_STORAGE_KEY);
      if (rawInk) {
        const parsedInk = JSON.parse(rawInk) as Partial<InkFadeConfig>;
        setInkConfig(clampInkFadeConfig(parsedInk));
      }
      const rawLoops = window.localStorage.getItem(LOOPS_STORAGE_KEY);
      if (rawLoops === "false" || rawLoops === "true") {
        setLoopsEnabled(rawLoops === "true");
      }
      const rawArrows = window.localStorage.getItem(ARROW_EFFECTS_STORAGE_KEY);
      if (rawArrows === "false" || rawArrows === "true") {
        setArrowEffectsEnabled(rawArrows === "true");
      }
    } catch {
      // ignore
    }
  }, [selectTheme]);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    syncFs();
    document.addEventListener("fullscreenchange", syncFs);
    return () => document.removeEventListener("fullscreenchange", syncFs);
  }, []);

  const closeAllPopovers = useCallback(() => {
    setShowTrailStudio(false);
    setInkStudioAnchor(null);
    setShowThemeMenu(false);
    setShowShortcuts(false);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const toggleLoopsEnabled = useCallback(() => {
    setLoopsEnabled((prev) => {
      const next = !prev;
      loopsEnabledRef.current = next;
      if (!next) {
        elementAnimStartsRef.current.clear();
      }
      try {
        window.localStorage.setItem(LOOPS_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      flashNotice(next ? "Chart loops ON" : "Chart loops paused", 1600);
      return next;
    });
  }, [flashNotice]);

  const toggleArrowEffects = useCallback(() => {
    setArrowEffectsEnabled((prev) => {
      const next = !prev;
      arrowEffectsEnabledRef.current = next;
      try {
        window.localStorage.setItem(ARROW_EFFECTS_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      flashNotice(next ? "Arrow pulses ON" : "Arrow pulses OFF", 1600);
      return next;
    });
  }, [flashNotice]);

  const updateInkConfig = useCallback((patch: Partial<InkFadeConfig>) => {
    setInkConfig((prev) => {
      const next = clampInkFadeConfig({ ...prev, ...patch });
      inkConfigRef.current = next;
      try {
        window.localStorage.setItem(INK_CONFIG_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearEphemeralInk = useCallback(() => {
    const count = ephemeralInkRef.current.length;
    ephemeralInkRef.current = [];
    setEphemeralCount(0);
    if (count > 0) {
      flashNotice(`Cleared ${count} temp stroke${count === 1 ? "" : "s"}`, 1200);
    }
  }, [flashNotice]);

  const updateTrailConfig = useCallback((patch: Partial<TrailConfig>) => {
    setTrailConfig((prev) => {
      const next = { ...prev, ...patch };
      if (!next.enabled) laserTrailRef.current = [];
      try {
        window.localStorage.setItem("drawlel:trail-config", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const setSelection = useCallback((ids: Iterable<string>) => {
    const next = new Set(ids);
    selectedIdsRef.current = next;
    setSelectionCount(next.size);
    if (next.size > 0) {
      const selectedEls = boardRef.current.elements.filter(
        (el) => !el.isDeleted && next.has(el.id)
      );
      setSelectedLooping(
        selectedEls.length > 0 && selectedEls.every((el) => Boolean(el.loopAnimation))
      );
      setSelectedSpeedMs(selectedEls[0]?.animDurationMs ?? DEFAULT_LOOP_DURATION_MS);
    } else {
      setSelectedLooping(false);
    }
  }, []);

  const syncHistoryState = useCallback(() => {
    setCanUndo(undoStackRef.current.length > 0);
    setCanRedo(redoStackRef.current.length > 0);
  }, []);

  const pushUndo = useCallback(() => {
    undoStackRef.current.push(structuredClone(boardRef.current.elements));
    if (undoStackRef.current.length > 50) undoStackRef.current.shift();
    redoStackRef.current = [];
    syncHistoryState();
  }, [syncHistoryState]);

  const playSelectedAnimation = useCallback(() => {
    if (selectedIdsRef.current.size === 0) return;
    const now = performance.now();
    for (const id of selectedIdsRef.current) {
      elementAnimStartsRef.current.set(id, now);
    }
  }, []);

  const toggleLoopSelected = useCallback(() => {
    if (selectedIdsRef.current.size === 0) return;
    pushUndo();
    const nextLoop = !selectedLooping;
    const now = performance.now();
    for (const el of boardRef.current.elements) {
      if (!el.isDeleted && selectedIdsRef.current.has(el.id)) {
        el.loopAnimation = nextLoop;
        if (nextLoop) {
          el.animDurationMs = el.animDurationMs ?? selectedSpeedMs;
          elementAnimStartsRef.current.set(el.id, now);
        } else {
          elementAnimStartsRef.current.delete(el.id);
        }
      }
    }
    if (nextLoop && !loopsEnabledRef.current) {
      loopsEnabledRef.current = true;
      setLoopsEnabled(true);
      try {
        window.localStorage.setItem(LOOPS_STORAGE_KEY, "true");
      } catch {
        // ignore
      }
    }
    setSelectedLooping(nextLoop);
    setIsDirty(true);
    flashNotice(nextLoop ? "Loop ON (persists when saved)" : "Loop stopped", 1800);
  }, [flashNotice, pushUndo, selectedLooping, selectedSpeedMs]);

  const setSelectedSpeed = useCallback(
    (ms: number) => {
      if (selectedIdsRef.current.size === 0) return;
      pushUndo();
      const now = performance.now();
      for (const el of boardRef.current.elements) {
        if (!el.isDeleted && selectedIdsRef.current.has(el.id)) {
          el.animDurationMs = ms;
          elementAnimStartsRef.current.set(el.id, now);
        }
      }
      setSelectedSpeedMs(ms);
      setIsDirty(true);
    },
    [pushUndo]
  );

  const zoomBy = useCallback((factor: number) => {
    camAnimRef.current = null;
    const cam = cameraRef.current;
    const sx = viewportRef.current.width / 2;
    const sy = viewportRef.current.height / 2;
    const nextZoom = Math.max(0.08, Math.min(4.5, cam.zoom * factor));
    const wx = sx / cam.zoom - cam.scrollX;
    const wy = sy / cam.zoom - cam.scrollY;
    cameraRef.current = {
      zoom: nextZoom,
      scrollX: sx / nextZoom - wx,
      scrollY: sy / nextZoom - wy,
    };
    setZoomPercent(Math.round(nextZoom * 100));
  }, []);

  const moveCameraToRect = useCallback(
    (rect: FrameRect, durationMs = CAMERA_TRANSITION_MS, padding = 0.03) => {
      const targetCam = computeFrameCamera(rect, viewportRef.current, padding);
      if (durationMs <= 0) {
        camAnimRef.current = null;
        cameraRef.current = targetCam;
      } else {
        camAnimRef.current = {
          from: { ...cameraRef.current },
          to: targetCam,
          startMs: performance.now(),
          durationMs,
        };
      }
    },
    []
  );

  const moveCameraToScene = useCallback(
    (targetIdx: number, durationMs = CAMERA_TRANSITION_MS, padding?: number) => {
      const targetScene = manifestRef.current.scenes[targetIdx];
      if (!targetScene) return;
      const frame = extractFrameRect(boardRef.current, targetScene.frameId);
      if (!frame) return;
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect && rect.width > 0 && rect.height > 0) {
        viewportRef.current = { width: rect.width, height: rect.height };
      }
      const pad = padding ?? (cleanModeRef.current ? 0.015 : 0.045);
      // Protect transition from trailing wheel momentum so arrow keys always lock & zoom in
      if (durationMs > 0) {
        camLockUntilRef.current = performance.now() + durationMs + 140;
      }
      moveCameraToRect(frame, durationMs, pad);
    },
    [moveCameraToRect]
  );

  const fitWholeBoard = useCallback(
    (durationMs = CAMERA_TRANSITION_MS) => {
      const frames = boardRef.current.elements.filter(
        (el) => el.type === "frame" && !el.isDeleted
      );
      if (frames.length === 0) return;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const f of frames) {
        minX = Math.min(minX, f.x);
        minY = Math.min(minY, f.y);
        maxX = Math.max(maxX, f.x + f.width);
        maxY = Math.max(maxY, f.y + f.height);
      }
      setOverviewMode(true);
      overviewModeRef.current = true;
      moveCameraToRect(
        { x: minX, y: minY, width: maxX - minX, height: maxY - minY },
        durationMs,
        0.06
      );
    },
    [moveCameraToRect]
  );

  const publishState = useCallback((idx: number, isClean: boolean) => {
    syncBusRef.current?.publish({
      type: "STATE_UPDATE",
      slug: manifestRef.current.slug,
      sceneIndex: idx,
      totalScenes: manifestRef.current.scenes.length,
      cleanMode: isClean,
      timerElapsedSec: 0,
      timerRunning: false,
      senderId: clientIdRef.current,
      timestamp: Date.now(),
    });
  }, []);

  const goToScene = useCallback(
    (
      nextIndex: number,
      opts?: { instant?: boolean; broadcast?: boolean; replay?: boolean }
    ) => {
      const total = manifestRef.current.scenes.length;
      const clamped = Math.max(0, Math.min(total - 1, nextIndex));
      setOverviewMode(false);
      overviewModeRef.current = false;
      setSceneIndex(clamped);
      setSelection([]);
      if (opts?.replay !== false) {
        sceneEnteredMsRef.current = performance.now();
      }
      moveCameraToScene(clamped, opts?.instant ? 0 : CAMERA_TRANSITION_MS);
      if (opts?.broadcast !== false) {
        publishState(clamped, cleanModeRef.current);
      }
    },
    [moveCameraToScene, publishState, setSelection]
  );

  const toggleOverview = useCallback(() => {
    if (overviewModeRef.current) {
      goToScene(sceneIndexRef.current, { replay: false });
    } else {
      fitWholeBoard();
    }
  }, [fitWholeBoard, goToScene]);

  const toggleCleanMode = useCallback(() => {
    setCleanMode((prev) => {
      const next = !prev;
      cleanModeRef.current = next;
      if (next) {
        setSelection([]);
        setShowStepsDrawer(false);
        closeAllPopovers();
      }
      if (!overviewModeRef.current) {
        moveCameraToScene(sceneIndexRef.current, 260, next ? 0.015 : 0.045);
      }
      publishState(sceneIndexRef.current, next);
      return next;
    });
  }, [closeAllPopovers, moveCameraToScene, publishState, setSelection]);

  const deleteSelected = useCallback(() => {
    if (selectedIdsRef.current.size === 0) return;
    pushUndo();
    const count = selectedIdsRef.current.size;
    boardRef.current = {
      ...boardRef.current,
      elements: boardRef.current.elements.map((el) =>
        selectedIdsRef.current.has(el.id) ? { ...el, isDeleted: true } : el
      ),
    };
    setSelection([]);
    setIsDirty(true);
    flashNotice(`Deleted ${count} item${count === 1 ? "" : "s"}`, 1200);
  }, [flashNotice, pushUndo, setSelection]);

  const duplicateSelected = useCallback(() => {
    if (selectedIdsRef.current.size === 0) return;
    pushUndo();
    const newIds: string[] = [];
    const copies: DrawlelElement[] = [];
    for (const el of boardRef.current.elements) {
      if (!el.isDeleted && selectedIdsRef.current.has(el.id)) {
        const clone = structuredClone(el);
        clone.id = makeId(el.type);
        clone.x += 40;
        clone.y += 40;
        clone.seed = Math.floor(Math.random() * 100000);
        copies.push(clone);
        newIds.push(clone.id);
      }
    }
    boardRef.current = {
      ...boardRef.current,
      elements: [...boardRef.current.elements, ...copies],
    };
    setSelection(newIds);
    setIsDirty(true);
    flashNotice(`Duplicated ${copies.length} item${copies.length === 1 ? "" : "s"}`, 1200);
  }, [flashNotice, pushUndo, setSelection]);

  const selectAllInActiveScene = useCallback(() => {
    const activeFrameId = manifestRef.current.scenes[sceneIndexRef.current]?.frameId;
    const ids = boardRef.current.elements
      .filter(
        (el) =>
          !el.isDeleted &&
          el.type !== "frame" &&
          (overviewModeRef.current || el.frameId === activeFrameId)
      )
      .map((el) => el.id);
    setSelection(ids);
  }, [setSelection]);

  const resetEphemeralInk = useCallback(() => {
    pushUndo();
    boardRef.current = {
      ...boardRef.current,
      elements: structuredClone(savedSnapshotRef.current),
    };
    setSelection([]);
    setIsDirty(false);
    flashNotice("Board restored");
  }, [flashNotice, pushUndo, setSelection]);

  const undo = useCallback(() => {
    const prev = undoStackRef.current.pop();
    if (!prev) return;
    redoStackRef.current.push(structuredClone(boardRef.current.elements));
    boardRef.current = { ...boardRef.current, elements: prev };
    syncHistoryState();
    setSelection([]);
    setIsDirty(true);
    flashNotice("Undone", 900);
  }, [flashNotice, setSelection, syncHistoryState]);

  const redo = useCallback(() => {
    const next = redoStackRef.current.pop();
    if (!next) return;
    undoStackRef.current.push(structuredClone(boardRef.current.elements));
    boardRef.current = { ...boardRef.current, elements: next };
    syncHistoryState();
    setSelection([]);
    setIsDirty(true);
    flashNotice("Redone", 900);
  }, [flashNotice, setSelection, syncHistoryState]);

  const handleSaveBoard = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    try {
      const payload: DrawlelBoardFile = {
        ...boardRef.current,
        format: "drawlel-board",
        version: 1,
      };
      const res = await fetch(
        `/api/videos/${encodeURIComponent(manifestRef.current.slug)}/board`,
        {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        flashNotice(err?.error || "Save failed");
        return;
      }
      savedSnapshotRef.current = structuredClone(payload.elements);
      setIsDirty(false);
      flashNotice("Saved");
    } catch {
      flashNotice("Save failed");
    } finally {
      setSaving(false);
    }
  }, [flashNotice, saving]);

  const reloadFromServer = useCallback(
    async (replay = false) => {
      try {
        const res = await fetch(
          `/api/videos/${encodeURIComponent(manifestRef.current.slug)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (data.manifest && data.board) {
          setManifest(data.manifest);
          manifestRef.current = data.manifest;
          if (data.validation) setValidation(data.validation);
          boardRef.current = structuredClone(data.board);
          savedSnapshotRef.current = structuredClone(data.board.elements);
          setSelection([]);
          setIsDirty(false);
          const safeIdx = Math.min(
            sceneIndexRef.current,
            Math.max(0, data.manifest.scenes.length - 1)
          );
          setSceneIndex(safeIdx);
          if (!overviewModeRef.current) moveCameraToScene(safeIdx, 280);
          if (replay) sceneEnteredMsRef.current = performance.now();
          setMcpLiveBadge(true);
          window.setTimeout(() => setMcpLiveBadge(false), 2600);
        }
      } catch {
        // ignore transient network failure
      }
    },
    [moveCameraToScene, setSelection]
  );

  const openPresenterWindow = useCallback(() => {
    window.open(
      `/presenter/${manifestRef.current.slug}`,
      `drawlel-presenter-${manifestRef.current.slug}`,
      "popup=yes,width=640,height=780"
    );
  }, []);

  // Main HiDPI 60fps render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    dustMotesRef.current = createDustMotes(28);
    grainPatternRef.current = createChalkGrainPattern(
      ctx,
      themeRef.current.canvas,
      themeRef.current.grainLightRgba,
      themeRef.current.grainDarkRgba
    );
    sceneEnteredMsRef.current = performance.now();

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(2.5, window.devicePixelRatio || 1);
      viewportRef.current = {
        width: Math.max(1, rect.width),
        height: Math.max(1, rect.height),
      };
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (overviewModeRef.current) fitWholeBoard(0);
      else moveCameraToScene(sceneIndexRef.current, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastZoomReport = 0;
    const loop = (nowMs: number) => {
      if (camAnimRef.current) {
        const anim = camAnimRef.current;
        const t = Math.min(1, (nowMs - anim.startMs) / anim.durationMs);
        cameraRef.current = interpolateCamera(
          anim.from,
          anim.to,
          viewportRef.current,
          t
        );
        if (t >= 1) camAnimRef.current = null;
      }

      if (nowMs - lastZoomReport > 140) {
        const pct = Math.round(cameraRef.current.zoom * 100);
        setZoomPercent((prev) => (prev === pct ? prev : pct));
        lastZoomReport = nowMs;
      }

      if (laserTrailRef.current.length > 0) {
        const cutoff = nowMs - Math.max(250, trailConfigRef.current.durationMs);
        if (laserTrailRef.current[0].time < cutoff) {
          laserTrailRef.current = laserTrailRef.current.filter(
            (p) => p.time >= cutoff
          );
        }
      }

      if (ephemeralInkRef.current.length > 0) {
        const before = ephemeralInkRef.current.length;
        const alive = ephemeralInkRef.current.filter(
          (item) => !isEphemeralExpired(item, nowMs)
        );
        if (alive.length !== before) {
          ephemeralInkRef.current = alive;
          setEphemeralCount(alive.length);
        }
      }

      const activeScene = manifestRef.current.scenes[sceneIndexRef.current];
      renderDrawlelScene(ctx, boardRef.current, {
        camera: cameraRef.current,
        viewportW: viewportRef.current.width,
        viewportH: viewportRef.current.height,
        nowMs,
        sceneElapsedMs: nowMs - sceneEnteredMsRef.current,
        elementAnimStarts: elementAnimStartsRef.current,
        animateDrawOn: animateDrawOnRef.current,
        loopsEnabled: loopsEnabledRef.current,
        arrowEffectsEnabled: arrowEffectsEnabledRef.current,
        cleanMode: cleanModeRef.current,
        overviewMode: overviewModeRef.current,
        activeFrameId: activeScene?.frameId ?? null,
        selectedIds: selectedIdsRef.current,
        marquee: marqueeRef.current,
        ephemeralInk: ephemeralInkRef.current,
        laserTrail: laserTrailRef.current,
        trailConfig: trailConfigRef.current,
        dustMotes: dustMotesRef.current,
        showDust: showDustRef.current,
        grainPattern: grainPatternRef.current,
        backgroundColor: themeRef.current.canvas,
        themeAccent: themeRef.current.accent,
        isLight: themeRef.current.isLight,
        visualStyle: boardRef.current.visualStyle,
      });

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    // Non-passive native wheel handler GUARANTEES Ctrl/Cmd+Scroll zooms the
    // Drawlel canvas instead of triggering browser page zoom!
    const handleNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      // Ignore tiny trailing scroll/momentum events while arrow-key zoom-in transition is locking
      if (
        performance.now() < camLockUntilRef.current &&
        Math.abs(e.deltaY) < 28 &&
        Math.abs(e.deltaX) < 28
      ) {
        return;
      }
      camLockUntilRef.current = 0;
      camAnimRef.current = null;
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const cam = cameraRef.current;

      if (e.ctrlKey || e.metaKey) {
        const delta = Math.max(-60, Math.min(60, e.deltaY));
        const factor = Math.exp(-delta * 0.0045);
        const nextZoom = Math.max(0.08, Math.min(4.5, cam.zoom * factor));
        const worldX = sx / cam.zoom - cam.scrollX;
        const worldY = sy / cam.zoom - cam.scrollY;
        cameraRef.current = {
          zoom: nextZoom,
          scrollX: sx / nextZoom - worldX,
          scrollY: sy / nextZoom - worldY,
        };
        setZoomPercent(Math.round(nextZoom * 100));
      } else {
        cameraRef.current = {
          ...cam,
          scrollX: cam.scrollX - e.deltaX / cam.zoom,
          scrollY: cam.scrollY - e.deltaY / cam.zoom,
        };
      }
    };
    canvas.addEventListener("wheel", handleNativeWheel, { passive: false });

    return () => {
      canvas.removeEventListener("wheel", handleNativeWheel);
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [fitWholeBoard, moveCameraToScene]);

  // Dual-window sync
  useEffect(() => {
    const clientId = createClientId();
    clientIdRef.current = clientId;
    const bus = createSyncBus(manifest.slug, clientId, (msg) => {
      if (msg.type === "NAVIGATE") {
        goToScene(msg.sceneIndex, { broadcast: true });
      } else if (msg.type === "SYNC_REQUEST") {
        lastPresenterSeenRef.current = Date.now();
        setPresenterConnected(true);
        publishState(sceneIndexRef.current, cleanModeRef.current);
      } else if (msg.type === "HEARTBEAT" && msg.role === "presenter") {
        lastPresenterSeenRef.current = Date.now();
        setPresenterConnected(true);
      }
    });
    syncBusRef.current = bus;
    publishState(clampedInitial, false);

    const hb = window.setInterval(() => {
      bus.publish({
        type: "HEARTBEAT",
        slug: manifest.slug,
        role: "stage",
        senderId: clientId,
        timestamp: Date.now(),
      });
      setPresenterConnected(Date.now() - lastPresenterSeenRef.current < 5000);
    }, 2000);

    return () => {
      window.clearInterval(hb);
      bus.close();
      syncBusRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manifest.slug]);

  // Live SSE listener for MCP Agent drawing
  useEffect(() => {
    const source = new EventSource(
      `/api/events?slug=${encodeURIComponent(manifest.slug)}`
    );
    source.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as {
          type?: string;
          replay?: boolean;
          sceneIndex?: number;
        };
        if (msg.type === "board_updated") {
          reloadFromServer(Boolean(msg.replay));
        } else if (
          msg.type === "scene_changed" &&
          typeof msg.sceneIndex === "number"
        ) {
          goToScene(msg.sceneIndex, { broadcast: true });
        } else if (msg.type === "replay_animation") {
          if (typeof msg.sceneIndex === "number") {
            goToScene(msg.sceneIndex, { replay: true, broadcast: true });
          } else {
            sceneEnteredMsRef.current = performance.now();
          }
        }
      } catch {
        // ignore
      }
    };
    return () => source.close();
  }, [goToScene, manifest.slug, reloadFromServer]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target) || textDraft) return;

      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        spaceHeldRef.current = true;
        setIsSpacePanning(true);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && (e.key === "=" || e.key === "+")) {
        e.preventDefault();
        zoomBy(1.15);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "-") {
        e.preventDefault();
        zoomBy(0.87);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "0") {
        e.preventDefault();
        moveCameraToScene(sceneIndexRef.current, 280);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "e") {
        e.preventDefault();
        exportScenePng();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSaveBoard();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        duplicateSelected();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") {
        e.preventDefault();
        selectAllInActiveScene();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (
        e.key === "ArrowRight" ||
        e.key === "ArrowDown" ||
        e.key === "PageDown"
      ) {
        e.preventDefault();
        goToScene(sceneIndexRef.current + 1);
      } else if (
        e.key === "ArrowLeft" ||
        e.key === "ArrowUp" ||
        e.key === "PageUp"
      ) {
        e.preventDefault();
        goToScene(sceneIndexRef.current - 1);
      } else if (e.key === "Home") {
        e.preventDefault();
        goToScene(0);
      } else if (e.key === "End") {
        e.preventDefault();
        goToScene(manifestRef.current.scenes.length - 1);
      } else if (key === "escape") {
        if (showTrailStudio || inkStudioAnchor || showThemeMenu || showShortcuts) {
          closeAllPopovers();
        } else {
          setSelection([]);
          setActiveTool("select");
        }
      } else if (key === "?") {
        e.preventDefault();
        setShowShortcuts((v) => {
          const next = !v;
          if (next) {
            setShowTrailStudio(false);
            setInkStudioAnchor(null);
            setShowThemeMenu(false);
          }
          return next;
        });
      } else if (key === "p") {
        e.preventDefault();
        toggleCleanMode();
      } else if (key === "0" || key === "o") {
        e.preventDefault();
        toggleOverview();
      } else if (key === "s") {
        e.preventDefault();
        setShowStepsDrawer((v) => !v);
      } else if (key === "a") {
        e.preventDefault();
        sceneEnteredMsRef.current = performance.now();
      } else if (key === "k") {
        e.preventDefault();
        toggleLoopsEnabled();
      } else if (key === "j") {
        e.preventDefault();
        toggleArrowEffects();
      } else if (key === "i") {
        e.preventDefault();
        const nextEnabled = !inkConfigRef.current.enabled;
        updateInkConfig({ enabled: nextEnabled });
        flashNotice(
          nextEnabled
            ? `Auto-fade ink ON (${formatSecondsCompact(inkConfigRef.current.holdMs)})`
            : "Permanent ink ON",
          1600
        );
      } else if (key === "x") {
        if (ephemeralInkRef.current.length > 0) {
          e.preventDefault();
          clearEphemeralInk();
        }
      } else if (key === "m") {
        e.preventDefault();
        setAnimateDrawOn((v) => {
          flashNotice(!v ? "Draw-on animation ON" : "Draw-on animation OFF");
          return !v;
        });
      } else if (key === "g") {
        e.preventDefault();
        setShowDust((v) => !v);
      } else if (key === "v") {
        setActiveTool("select");
      } else if (key === "h") {
        setActiveTool("hand");
      } else if (key === "d") {
        setActiveTool("pen");
      } else if (key === "b") {
        setActiveTool("rect");
      } else if (key === "c" && !e.shiftKey) {
        setActiveTool("ellipse");
      } else if (key === "w") {
        setActiveTool("arrow");
      } else if (key === "t") {
        setActiveTool("text");
      } else if (e.key === "Enter" && selectedIdsRef.current.size > 0) {
        e.preventDefault();
        playSelectedAnimation();
      } else if (key === "l" && e.shiftKey && selectedIdsRef.current.size > 0) {
        e.preventDefault();
        toggleLoopSelected();
      } else if (key === "l") {
        setActiveTool((t) => (t === "laser" ? "select" : "laser"));
      } else if (key === "e") {
        setActiveTool("eraser");
      } else if (key === "r") {
        if (overviewModeRef.current) fitWholeBoard(320);
        else moveCameraToScene(sceneIndexRef.current, 320);
      } else if (key === "n") {
        openPresenterWindow();
      } else if (key === "f") {
        toggleFullscreen();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedIdsRef.current.size > 0) {
          e.preventDefault();
          deleteSelected();
        }
      } else if (/^[1-9]$/.test(key)) {
        const idx = Number(key) - 1;
        if (idx < manifestRef.current.scenes.length) {
          e.preventDefault();
          goToScene(idx);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        spaceHeldRef.current = false;
        setIsSpacePanning(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [
    clearEphemeralInk,
    closeAllPopovers,
    deleteSelected,
    duplicateSelected,
    exportScenePng,
    fitWholeBoard,
    flashNotice,
    goToScene,
    handleSaveBoard,
    inkStudioAnchor,
    moveCameraToScene,
    openPresenterWindow,
    playSelectedAnimation,
    redo,
    selectAllInActiveScene,
    setSelection,
    showShortcuts,
    showThemeMenu,
    showTrailStudio,
    textDraft,
    toggleCleanMode,
    toggleFullscreen,
    toggleLoopSelected,
    toggleArrowEffects,
    toggleLoopsEnabled,
    toggleOverview,
    undo,
    updateInkConfig,
    zoomBy,
  ]);

  const getPointerCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const world = screenToWorld(sx, sy, cameraRef.current);
    return { sx, sy, wx: world.x, wy: world.y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const { sx, sy, wx, wy } = getPointerCoords(e);
    const activeFrameId = scenes[sceneIndex]?.frameId ?? null;

    // Pan with Hand tool, Space+Drag, Middle-click, or Right-click!
    if (
      e.button === 1 ||
      e.button === 2 ||
      spaceHeldRef.current ||
      activeTool === "hand"
    ) {
      camAnimRef.current = null;
      dragRef.current = {
        mode: "pan",
        startScreenX: sx,
        startScreenY: sy,
        startWorldX: wx,
        startWorldY: wy,
        startCam: { ...cameraRef.current },
      };
      return;
    }

    if (activeTool === "laser") {
      laserTrailRef.current.push({ x: wx, y: wy, time: performance.now() });
      return;
    }

    if (activeTool === "text") {
      setTextDraft({ x: wx, y: wy, value: "" });
      return;
    }

    if (activeTool === "select") {
      // Check overview-mode frame click to jump straight into that scene
      if (overviewModeRef.current && !e.shiftKey) {
        const hitFrame = boardRef.current.elements.find(
          (el) =>
            !el.isDeleted &&
            el.type === "frame" &&
            wx >= el.x &&
            wx <= el.x + el.width &&
            wy >= el.y &&
            wy <= el.y + el.height
        );
        const hitEl = [...boardRef.current.elements]
          .reverse()
          .find((el) => hitTestElement(el, wx, wy));
        if (!hitEl && hitFrame) {
          const idx = manifestRef.current.scenes.findIndex(
            (s) => s.frameId === hitFrame.id
          );
          if (idx >= 0) {
            goToScene(idx);
            return;
          }
        }
      }

      // Check resize handle when a single element is selected
      if (selectedIdsRef.current.size === 1) {
        const singleId = [...selectedIdsRef.current][0];
        const singleEl = boardRef.current.elements.find(
          (el) => el.id === singleId && !el.isDeleted
        );
        if (singleEl) {
          const handle = hitResizeHandle(
            singleEl,
            wx,
            wy,
            cameraRef.current.zoom
          );
          if (handle) {
            pushUndo();
            dragRef.current = {
              mode: "resize",
              startScreenX: sx,
              startScreenY: sy,
              startWorldX: wx,
              startWorldY: wy,
              activeElementId: singleEl.id,
              resizeHandle: handle,
              origRect: {
                x: singleEl.x,
                y: singleEl.y,
                width: singleEl.width,
                height: singleEl.height,
              },
            };
            return;
          }
        }
      }

      const hit = [...boardRef.current.elements]
        .reverse()
        .find((el) => hitTestElement(el, wx, wy));

      if (hit) {
        if (e.shiftKey) {
          const next = new Set(selectedIdsRef.current);
          if (next.has(hit.id)) next.delete(hit.id);
          else next.add(hit.id);
          setSelection(next);
          return;
        }

        if (!selectedIdsRef.current.has(hit.id)) {
          setSelection([hit.id]);
        }

        // Start group move for all selected elements
        const moveOrigins = boardRef.current.elements
          .filter((el) => !el.isDeleted && selectedIdsRef.current.has(el.id))
          .map((el) => ({ id: el.id, x: el.x, y: el.y }));

        pushUndo();
        dragRef.current = {
          mode: "move",
          startScreenX: sx,
          startScreenY: sy,
          startWorldX: wx,
          startWorldY: wy,
          moveOrigins,
          didMutate: false,
        };
      } else {
        // Start marquee multi-select drag on empty canvas!
        if (!e.shiftKey) setSelection([]);
        marqueeRef.current = { x: wx, y: wy, width: 0, height: 0 };
        dragRef.current = {
          mode: "marquee",
          startScreenX: sx,
          startScreenY: sy,
          startWorldX: wx,
          startWorldY: wy,
        };
      }
      return;
    }

    if (activeTool === "eraser") {
      // Also allow erasing temporary auto-fade ink strokes directly
      if (ephemeralInkRef.current.length > 0) {
        const before = ephemeralInkRef.current.length;
        const kept = ephemeralInkRef.current.filter(
          (item) => !hitTestElement(item.element, wx, wy)
        );
        if (kept.length !== before) {
          ephemeralInkRef.current = kept;
          setEphemeralCount(kept.length);
        }
      }
      pushUndo();
      const hit = [...boardRef.current.elements]
        .reverse()
        .find((el) => hitTestElement(el, wx, wy));
      dragRef.current = {
        mode: "erase",
        startScreenX: sx,
        startScreenY: sy,
        startWorldX: wx,
        startWorldY: wy,
        didMutate: Boolean(hit),
      };
      if (hit) {
        hit.isDeleted = true;
        setIsDirty(true);
      }
      return;
    }

    if (activeTool === "pen" || activeTool === "highlighter") {
      const cfg = inkConfigRef.current;
      const id = makeId("stroke");
      const strokeEl: DrawlelElement = {
        id,
        type: "stroke",
        frameId: activeFrameId,
        x: wx,
        y: wy,
        width: 1,
        height: 1,
        stroke: activeTool === "highlighter" ? HIGHLIGHTER_COLOR : inkColor,
        strokeWidth:
          (activeTool === "highlighter" ? 28 : 4.5) * cfg.strokeScale,
        highlighter: activeTool === "highlighter",
        opacity: activeTool === "highlighter" ? 0.9 : 1,
        points: [[0, 0]],
      };
      if (cfg.enabled) {
        ephemeralInkRef.current = [
          ...ephemeralInkRef.current,
          {
            id,
            element: strokeEl,
            completedAtMs: null,
            holdMs: cfg.holdMs,
            fadeMs: cfg.fadeMs,
          },
        ];
        setEphemeralCount(ephemeralInkRef.current.length);
        dragRef.current = {
          mode: "draw",
          startScreenX: sx,
          startScreenY: sy,
          startWorldX: wx,
          startWorldY: wy,
          activeElementId: id,
          isEphemeral: true,
        };
      } else {
        pushUndo();
        boardRef.current = {
          ...boardRef.current,
          elements: [...boardRef.current.elements, strokeEl],
        };
        setIsDirty(true);
        dragRef.current = {
          mode: "draw",
          startScreenX: sx,
          startScreenY: sy,
          startWorldX: wx,
          startWorldY: wy,
          activeElementId: id,
          isEphemeral: false,
        };
      }
      return;
    }

    if (
      activeTool === "rect" ||
      activeTool === "ellipse" ||
      activeTool === "diamond" ||
      activeTool === "arrow"
    ) {
      const cfg = inkConfigRef.current;
      const isEphemeralShape = cfg.enabled && cfg.applyToShapes;
      const id = makeId(activeTool);
      const shapeEl: DrawlelElement = {
        id,
        type: activeTool,
        frameId: activeFrameId,
        x: wx,
        y: wy,
        width: 1,
        height: 1,
        stroke: inkColor,
        fillStyle: activeTool === "arrow" ? "none" : "hachure",
        strokeWidth:
          (activeTool === "arrow" ? 4 : 3) * (isEphemeralShape ? cfg.strokeScale : 1),
        radius: 14,
        animated: activeTool === "arrow" && !isEphemeralShape,
        head: activeTool === "arrow" ? "arrow" : undefined,
        points: activeTool === "arrow" ? [[0, 0], [1, 0]] : undefined,
      };
      // Keep newly drawn arrows/shapes clean with NO selection square overlay!
      setSelection([]);
      if (isEphemeralShape) {
        ephemeralInkRef.current = [
          ...ephemeralInkRef.current,
          {
            id,
            element: shapeEl,
            completedAtMs: null,
            holdMs: cfg.holdMs,
            fadeMs: cfg.fadeMs,
          },
        ];
        setEphemeralCount(ephemeralInkRef.current.length);
      } else {
        pushUndo();
        boardRef.current = {
          ...boardRef.current,
          elements: [...boardRef.current.elements, shapeEl],
        };
        setIsDirty(true);
      }
      dragRef.current = {
        mode: "shape",
        startScreenX: sx,
        startScreenY: sy,
        startWorldX: wx,
        startWorldY: wy,
        activeElementId: id,
        isEphemeral: isEphemeralShape,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { sx, sy, wx, wy } = getPointerCoords(e);

    // Customizable mouse trail follows smoothly whenever moving freely
    if (!dragRef.current && (trailConfigRef.current.enabled || activeTool === "laser")) {
      laserTrailRef.current.push({ x: wx, y: wy, time: performance.now() });
    }

    if (activeTool === "laser" && !dragRef.current) {
      return;
    }

    const drag = dragRef.current;
    if (!drag) return;

    if (drag.mode === "pan" && drag.startCam) {
      const dx = (sx - drag.startScreenX) / drag.startCam.zoom;
      const dy = (sy - drag.startScreenY) / drag.startCam.zoom;
      cameraRef.current = {
        ...drag.startCam,
        scrollX: drag.startCam.scrollX + dx,
        scrollY: drag.startCam.scrollY + dy,
      };
      return;
    }

    if (drag.mode === "marquee") {
      const m: MarqueeRect = {
        x: Math.min(drag.startWorldX, wx),
        y: Math.min(drag.startWorldY, wy),
        width: Math.abs(wx - drag.startWorldX),
        height: Math.abs(wy - drag.startWorldY),
      };
      marqueeRef.current = m;
      const hits = boardRef.current.elements
        .filter(
          (el) =>
            !el.isDeleted &&
            el.type !== "frame" &&
            rectsIntersect(m, getElementBounds(el))
        )
        .map((el) => el.id);
      setSelection(hits);
      return;
    }

    if (drag.mode === "move" && drag.moveOrigins) {
      const dx = wx - drag.startWorldX;
      const dy = wy - drag.startWorldY;
      if (Math.hypot(dx, dy) > 1.5) drag.didMutate = true;
      for (const orig of drag.moveOrigins) {
        const el = boardRef.current.elements.find((item) => item.id === orig.id);
        if (el) {
          el.x = orig.x + dx;
          el.y = orig.y + dy;
        }
      }
      if (drag.didMutate) setIsDirty(true);
      return;
    }

    if (drag.mode === "resize" && drag.activeElementId && drag.origRect && drag.resizeHandle) {
      const el = boardRef.current.elements.find((item) => item.id === drag.activeElementId);
      if (!el) return;
      const o = drag.origRect;
      const dx = wx - drag.startWorldX;
      const dy = wy - drag.startWorldY;
      if (drag.resizeHandle.includes("e")) el.width = Math.max(40, o.width + dx);
      if (drag.resizeHandle.includes("s")) el.height = Math.max(32, o.height + dy);
      if (drag.resizeHandle.includes("w")) {
        const nextW = Math.max(40, o.width - dx);
        el.x = o.x + (o.width - nextW);
        el.width = nextW;
      }
      if (drag.resizeHandle.includes("n")) {
        const nextH = Math.max(32, o.height - dy);
        el.y = o.y + (o.height - nextH);
        el.height = nextH;
      }
      setIsDirty(true);
      return;
    }

    if (drag.mode === "erase") {
      if (ephemeralInkRef.current.length > 0) {
        const before = ephemeralInkRef.current.length;
        const kept = ephemeralInkRef.current.filter(
          (item) => !hitTestElement(item.element, wx, wy)
        );
        if (kept.length !== before) {
          ephemeralInkRef.current = kept;
          setEphemeralCount(kept.length);
        }
      }
      const hit = [...boardRef.current.elements]
        .reverse()
        .find((item) => hitTestElement(item, wx, wy));
      if (hit) {
        hit.isDeleted = true;
        drag.didMutate = true;
        setIsDirty(true);
      }
      return;
    }

    if (drag.mode === "draw" && drag.activeElementId) {
      const el = drag.isEphemeral
        ? ephemeralInkRef.current.find((item) => item.id === drag.activeElementId)?.element
        : boardRef.current.elements.find((item) => item.id === drag.activeElementId);
      if (el && el.points) {
        const last = el.points[el.points.length - 1];
        const rx = wx - el.x;
        const ry = wy - el.y;
        if (Math.hypot(rx - last[0], ry - last[1]) >= 2.2) {
          el.points.push([rx, ry]);
        }
      }
      return;
    }

    if (drag.mode === "shape" && drag.activeElementId) {
      const el = drag.isEphemeral
        ? ephemeralInkRef.current.find((item) => item.id === drag.activeElementId)?.element
        : boardRef.current.elements.find((item) => item.id === drag.activeElementId);
      if (!el) return;
      if (el.type === "arrow") {
        el.points = [
          [0, 0],
          [wx - drag.startWorldX, wy - drag.startWorldY],
        ];
        el.width = Math.abs(wx - drag.startWorldX);
        el.height = Math.abs(wy - drag.startWorldY);
      } else {
        el.x = Math.min(drag.startWorldX, wx);
        el.y = Math.min(drag.startWorldY, wy);
        el.width = Math.max(12, Math.abs(wx - drag.startWorldX));
        el.height = Math.max(12, Math.abs(wy - drag.startWorldY));
      }
    }
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    // Discard no-op undo snapshot on plain click or empty erase
    if ((drag?.mode === "move" || drag?.mode === "erase") && !drag.didMutate) {
      undoStackRef.current.pop();
      syncHistoryState();
    }
    // Start the disappear fade-out timer only after lifting the pen!
    if (drag?.isEphemeral && drag.activeElementId) {
      const item = ephemeralInkRef.current.find(
        (entry) => entry.id === drag.activeElementId
      );
      if (item) {
        item.completedAtMs = performance.now();
      }
    }
    marqueeRef.current = null;
    dragRef.current = null;
    if (drag?.mode === "shape" && !drag.isEphemeral) {
      setActiveTool("select");
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const { x: wx, y: wy } = screenToWorld(
      e.clientX - rect.left,
      e.clientY - rect.top,
      cameraRef.current
    );
    const hit = [...boardRef.current.elements]
      .reverse()
      .find((el) => hitTestElement(el, wx, wy));

    if (hit && (hit.type === "text" || hit.type === "rect" || hit.type === "ellipse" || hit.type === "diamond" || hit.type === "badge")) {
      const isCard = hit.type === "rect" || hit.type === "ellipse" || hit.type === "diamond";
      setTextDraft({
        editId: hit.id,
        isCard,
        x: hit.x,
        y: hit.y,
        value: hit.type === "text" || hit.type === "badge" ? (hit.text ?? "") : (hit.label ?? ""),
        subvalue: isCard ? (hit.sublabel ?? "") : undefined,
      });
    } else if (!hit) {
      setTextDraft({ x: wx, y: wy, value: "" });
    }
  };

  const commitTextDraft = () => {
    if (!textDraft) return;
    const val = textDraft.value.trim();
    if (textDraft.editId) {
      pushUndo();
      const target = boardRef.current.elements.find((el) => el.id === textDraft.editId);
      if (target) {
        if (target.type === "text" || target.type === "badge") {
          target.text = val;
        } else {
          target.label = val;
          if (textDraft.isCard && textDraft.subvalue !== undefined) {
            target.sublabel = textDraft.subvalue.trim() || undefined;
          }
        }
        setIsDirty(true);
      }
    } else if (val) {
      pushUndo();
      const activeFrameId = scenes[sceneIndex]?.frameId ?? null;
      const el: DrawlelElement = {
        id: makeId("text"),
        type: "text",
        frameId: activeFrameId,
        x: textDraft.x,
        y: textDraft.y,
        width: 900,
        height: 60,
        text: val,
        fontSize: 38,
        fontFamily: "chalk",
        textColor: inkColor,
        bold: true,
        glow: false,
      };
      boardRef.current = {
        ...boardRef.current,
        elements: [...boardRef.current.elements, el],
      };
      setSelection([el.id]);
      setIsDirty(true);
    }
    setTextDraft(null);
    setActiveTool("select");
  };

  const renderInkStudioPanel = () => (
    <div className="w-64 rounded-xl border border-[#1d2922] bg-[#0b100d]/98 p-3.5 shadow-2xl backdrop-blur">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <span className="block text-xs font-semibold text-[#f4f7f5]">
            Disappearing Ink
          </span>
          <span className="text-[10px] text-slate-500">
            Fades out after you finish drawing
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            const next = !inkConfig.enabled;
            updateInkConfig({ enabled: next });
            flashNotice(
              next
                ? `Auto-fade ink ON (${formatSecondsCompact(inkConfig.holdMs)})`
                : "Permanent ink ON",
              1500
            );
          }}
          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase transition ${
            inkConfig.enabled
              ? "bg-[#4ade80] text-[#050806]"
              : "bg-[#141e18] text-slate-400 hover:text-slate-200"
          }`}
        >
          {inkConfig.enabled ? "Auto" : "Perm"}
        </button>
      </div>

      {/* Quick Hold Duration Presets */}
      <div className="mb-3 grid grid-cols-4 gap-1">
        {[2000, 3500, 6000, 10000].map((ms) => {
          const active = inkConfig.holdMs === ms;
          return (
            <button
              key={ms}
              type="button"
              onClick={() => updateInkConfig({ holdMs: ms, enabled: true })}
              className={`rounded-lg py-1 font-mono text-[11px] font-medium transition ${
                active && inkConfig.enabled
                  ? "bg-[#4ade80]/15 text-[#4ade80] ring-1 ring-[#4ade80]/45"
                  : "border border-[#1d2922] bg-[#050806] text-slate-400 hover:text-slate-200"
              }`}
            >
              {formatSecondsCompact(ms)}
            </button>
          );
        })}
      </div>

      {/* Sliders */}
      <div className="space-y-2.5 text-[11px]">
        <label className="block">
          <div className="mb-1 flex justify-between text-slate-400">
            <span>Stay visible</span>
            <span className="font-mono text-slate-200">
              {formatSecondsCompact(inkConfig.holdMs)}
            </span>
          </div>
          <input
            type="range"
            min="500"
            max="15000"
            step="500"
            value={Math.min(15000, inkConfig.holdMs)}
            onChange={(e) =>
              updateInkConfig({ holdMs: Number(e.target.value), enabled: true })
            }
            className="h-1.5 w-full cursor-pointer accent-[#4ade80]"
          />
        </label>

        <label className="block">
          <div className="mb-1 flex justify-between text-slate-400">
            <span>Fade-out time</span>
            <span className="font-mono text-slate-200">
              {formatSecondsCompact(inkConfig.fadeMs)}
            </span>
          </div>
          <input
            type="range"
            min="300"
            max="3000"
            step="100"
            value={Math.min(3000, inkConfig.fadeMs)}
            onChange={(e) =>
              updateInkConfig({ fadeMs: Number(e.target.value), enabled: true })
            }
            className="h-1.5 w-full cursor-pointer accent-[#4ade80]"
          />
        </label>

        <label className="block">
          <div className="mb-1 flex justify-between text-slate-400">
            <span>Pen thickness</span>
            <span className="font-mono text-slate-200">
              {inkConfig.strokeScale.toFixed(1)}×
            </span>
          </div>
          <input
            type="range"
            min="0.5"
            max="2.5"
            step="0.1"
            value={inkConfig.strokeScale}
            onChange={(e) =>
              updateInkConfig({ strokeScale: Number(e.target.value) })
            }
            className="h-1.5 w-full cursor-pointer accent-[#4ade80]"
          />
        </label>
      </div>

      {/* Apply to shapes toggle */}
      <button
        type="button"
        onClick={() => updateInkConfig({ applyToShapes: !inkConfig.applyToShapes })}
        className="mt-3 flex w-full items-center justify-between rounded-lg border border-[#1d2922] bg-[#050806] px-2.5 py-1.5 text-[11px] text-slate-300 transition hover:border-[#2e4438]"
      >
        <span>Fade shapes &amp; arrows</span>
        <span
          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
            inkConfig.applyToShapes
              ? "bg-[#4ade80]/20 text-[#4ade80]"
              : "text-slate-500"
          }`}
        >
          {inkConfig.applyToShapes ? "On" : "Off"}
        </span>
      </button>

      {ephemeralCount > 0 && (
        <button
          type="button"
          onClick={clearEphemeralInk}
          className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-400/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-medium text-rose-200 transition hover:bg-rose-500/20"
        >
          <Trash2 className="h-3 w-3" />
          Clear {ephemeralCount} temp stroke{ephemeralCount === 1 ? "" : "s"} (X)
        </button>
      )}
    </div>
  );

  const selectedFirstEl =
    selectionCount > 0
      ? boardRef.current.elements.find(
          (el) => !el.isDeleted && selectedIdsRef.current.has(el.id)
        )
      : undefined;
  const canEditSelectedText = Boolean(
    selectedFirstEl &&
      (selectedFirstEl.type === "text" ||
        selectedFirstEl.type === "rect" ||
        selectedFirstEl.type === "ellipse" ||
        selectedFirstEl.type === "diamond" ||
        selectedFirstEl.type === "badge")
  );
  const activeSceneMeta = scenes[sceneIndex];

  const cursorClass =
    isSpacePanning || activeTool === "hand"
      ? "cursor-grab active:cursor-grabbing"
      : activeTool === "select"
        ? "cursor-default"
        : activeTool === "text"
          ? "cursor-text"
          : "cursor-crosshair";

  return (
    <div
      ref={containerRef}
      onContextMenu={(e) => e.preventDefault()}
      className="relative h-screen w-screen overflow-hidden bg-[#050806] select-none"
    >
      <canvas
        ref={canvasRef}
        className={`block h-full w-full touch-none overscroll-none ${cursorClass}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
      />

      {/* Per-Element Animation Inspector Bar (appears when selecting ANY chart, bar, card, arrow, etc.) */}
      {!cleanMode && selectionCount > 0 && (
        <div className="fixed left-1/2 top-4 z-40 flex -translate-x-1/2 items-center gap-1.5 rounded-xl border border-[#1d2922] bg-[#0b100d]/95 px-2.5 py-1.5 backdrop-blur">
          <span className="px-1 font-mono text-[11px] text-slate-400">
            {selectionCount} selected
          </span>
          <div className="h-4 w-px bg-[#1d2922]" />
          <button
            type="button"
            onClick={playSelectedAnimation}
            title="Play draw animation once (Enter)"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4ade80]/15 px-2.5 py-1 text-xs font-semibold text-[#4ade80] transition hover:bg-[#4ade80]/25"
          >
            <Play className="h-3.5 w-3.5" />
            Play
          </button>
          <button
            type="button"
            onClick={toggleLoopSelected}
            title={
              selectedLooping
                ? loopsEnabled
                  ? "Stop looping this element (Shift+L)"
                  : "Element loop is paused globally — click to stop or enable Loops on bottom bar"
                : "Keep looping this animation while recording (Shift+L)"
            }
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              selectedLooping && loopsEnabled
                ? "bg-[#4ade80] text-[#050806]"
                : selectedLooping && !loopsEnabled
                  ? "border border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
                  : "border border-[#1d2922] bg-[#111915] text-slate-300 hover:border-[#2e4438]"
            }`}
          >
            <Repeat className="h-3.5 w-3.5" />
            {selectedLooping
              ? loopsEnabled
                ? "Stop Loop"
                : "Loop (Paused)"
              : "Loop"}
          </button>
          <div className="flex items-center rounded-lg border border-[#1d2922] bg-[#050806] p-0.5 text-[11px]">
            {[
              { label: "Fast", ms: 1200 },
              { label: "Normal", ms: 2200 },
              { label: "Slow", ms: 3800 },
            ].map((sp) => (
              <button
                key={sp.ms}
                type="button"
                onClick={() => setSelectedSpeed(sp.ms)}
                className={`rounded-md px-2 py-0.5 transition ${
                  selectedSpeedMs === sp.ms
                    ? "bg-[#18261e] font-semibold text-[#4ade80]"
                    : "text-slate-500 hover:text-slate-200"
                }`}
              >
                {sp.label}
              </button>
            ))}
          </div>
          <div className="h-4 w-px bg-[#1d2922]" />
          {canEditSelectedText && (
            <button
              type="button"
              onClick={() => {
                if (!selectedFirstEl) return;
                const hit = selectedFirstEl;
                const isCard =
                  hit.type === "rect" ||
                  hit.type === "ellipse" ||
                  hit.type === "diamond";
                setTextDraft({
                  editId: hit.id,
                  isCard,
                  x: hit.x,
                  y: hit.y,
                  value:
                    hit.type === "text" || hit.type === "badge"
                      ? (hit.text ?? "")
                      : (hit.label ?? ""),
                  subvalue: isCard ? (hit.sublabel ?? "") : undefined,
                });
              }}
              title="Edit selected text / card"
              className="rounded-md px-2 py-1 text-xs font-medium text-slate-300 hover:bg-[#141e18] hover:text-[#4ade80]"
            >
              Edit
            </button>
          )}
          <button
            type="button"
            onClick={duplicateSelected}
            title="Duplicate (Ctrl/Cmd+D)"
            className="rounded-md p-1.5 text-slate-300 hover:bg-[#141e18] hover:text-[#4ade80]"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={deleteSelected}
            title="Delete (Del)"
            className="rounded-md p-1.5 text-rose-300 hover:bg-rose-500/15"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Bottom-Right Zoom, Fullscreen & Shortcuts Pill */}
      {!cleanMode && (
        <div className="fixed bottom-4 right-4 z-40 flex items-center gap-0.5 rounded-xl border border-[#1d2922] bg-[#0b100d]/92 px-1.5 py-1.5 backdrop-blur">
          <button
            type="button"
            onClick={() => zoomBy(0.84)}
            title="Zoom out (Ctrl+-)"
            className="rounded-md p-1 text-slate-300 hover:bg-[#141e18]"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => moveCameraToScene(sceneIndexRef.current, 260)}
            title="Reset zoom to fit scene (Ctrl+0)"
            className="min-w-[44px] rounded-md px-1 py-0.5 font-mono text-[11px] font-medium text-slate-300 hover:bg-[#141e18]"
          >
            {zoomPercent}%
          </button>
          <button
            type="button"
            onClick={() => zoomBy(1.19)}
            title="Zoom in (Ctrl++)"
            className="rounded-md p-1 text-slate-300 hover:bg-[#141e18]"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <div className="mx-0.5 h-3.5 w-px bg-[#1d2922]" />
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit fullscreen (F)" : "Fullscreen (F)"}
            className="rounded-md p-1 text-slate-400 hover:bg-[#141e18] hover:text-slate-100"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setShowShortcuts((v) => {
                  const next = !v;
                  if (next) {
                    setShowTrailStudio(false);
                    setInkStudioAnchor(null);
                    setShowThemeMenu(false);
                  }
                  return next;
                })
              }
              title="Keyboard shortcuts (?)"
              className={`rounded-md p-1 transition ${
                showShortcuts
                  ? "bg-[#4ade80]/15 text-[#4ade80]"
                  : "text-slate-400 hover:bg-[#141e18] hover:text-slate-100"
              }`}
            >
              <Keyboard className="h-3.5 w-3.5" />
            </button>
            {showShortcuts && (
              <div className="absolute bottom-11 right-0 z-50 w-72 rounded-xl border border-[#1d2922] bg-[#0b100d]/98 p-3.5 shadow-2xl backdrop-blur">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#f4f7f5]">
                    Shortcuts
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowShortcuts(false)}
                    className="rounded p-0.5 text-slate-500 hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                  {[
                    ["← / →", "Prev / Next scene"],
                    ["0 / O", "Whole board"],
                    ["K", "Chart loops"],
                    ["J", "Arrow pulses"],
                    ["I", "Auto-fade ink"],
                    ["X", "Clear temp ink"],
                    ["A", "Replay draw-on"],
                    ["M", "Draw-on on/off"],
                    ["G", "Dust motes"],
                    ["D / H / V", "Pen / Hand / Select"],
                    ["L", "Laser pointer"],
                    ["Shift+L", "Loop selected"],
                    ["P", "OBS Clean Mode"],
                    ["N", "Presenter notes"],
                    ["F", "Fullscreen"],
                    ["Ctrl+Z / Y", "Undo / Redo"],
                    ["Ctrl+S", "Save board"],
                  ].map(([k, desc]) => (
                    <div key={k} className="flex items-center justify-between gap-1.5">
                      <span className="truncate text-slate-400">{desc}</span>
                      <kbd className="shrink-0 rounded border border-[#24342b] bg-[#050806] px-1.5 py-0.5 font-mono text-[10px] text-[#4ade80]">
                        {k}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Validation error strip */}
      {!cleanMode && validation.errors.length > 0 && (
        <div
          className={`fixed left-1/2 z-40 max-w-md -translate-x-1/2 rounded-lg border border-rose-400/40 bg-[#1a0b0d]/95 px-3.5 py-2 text-xs text-rose-100 backdrop-blur ${
            selectionCount > 0 ? "top-16" : "top-4"
          }`}
        >
          <strong>Validation:</strong> {validation.errors[0].message}
        </div>
      )}

      {/* Top-Left Minimal Pill (Home + Steps + Active Scene) */}
      {!cleanMode && (
        <div className="fixed left-4 top-4 z-40 flex items-center gap-2">
          <Link
            href="/"
            title="All boards"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#1d2922] bg-[#0b100d]/90 text-slate-400 transition hover:border-[#2e4438] hover:text-[#f4f7f5]"
          >
            <Home className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => setShowStepsDrawer((v) => !v)}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#1d2922] bg-[#0b100d]/90 px-3 text-xs font-medium text-slate-200 transition hover:border-[#2e4438]"
          >
            <List className="h-3.5 w-3.5 text-[#4ade80]" />
            Steps
          </button>
          {activeSceneMeta && (
            <div className="hidden h-9 max-w-[260px] items-center gap-2 rounded-lg border border-[#1d2922] bg-[#0b100d]/85 px-3 text-xs backdrop-blur sm:inline-flex">
              <span className="font-mono text-[11px] font-semibold text-[#4ade80]">
                {String(sceneIndex + 1).padStart(2, "0")}/{String(scenes.length).padStart(2, "0")}
              </span>
              <span className="truncate text-slate-300">
                {overviewMode ? "Whole Board" : activeSceneMeta.title}
              </span>
            </div>
          )}
          {mcpLiveBadge && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#4ade80]/30 bg-[#0b1710]/95 px-2.5 py-1.5 text-[11px] font-medium text-[#4ade80]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#4ade80]" />
              MCP Live
            </span>
          )}
        </div>
      )}

      {/* Left Vertical Tool Rail */}
      {!cleanMode && (
        <div className="fixed left-4 top-1/2 z-40 flex max-h-[calc(100vh-112px)] -translate-y-1/2 flex-col items-center gap-0.5 rounded-xl border border-[#1d2922] bg-[#0b100d]/92 p-1.5 backdrop-blur">
          {[
            { id: "select", label: "Select & Multi-select (V)", icon: MousePointer2 },
            { id: "hand", label: "Pan Canvas (H / Space+Drag)", icon: Hand },
            { id: "pen", label: "Chalk Pen (D)", icon: PenTool },
            { id: "rect", label: "Hatched Card (B)", icon: Square },
            { id: "ellipse", label: "Chalk Circle (C)", icon: Circle },
            { id: "diamond", label: "Decision Diamond", icon: Diamond },
            { id: "arrow", label: "Flow Arrow (W)", icon: ArrowRight },
            { id: "text", label: "Chalk Text (T)", icon: Type },
            { id: "laser", label: "Laser Pointer (L)", icon: Sparkles },
            { id: "highlighter", label: "Highlighter", icon: Highlighter },
            { id: "eraser", label: "Eraser (E)", icon: Eraser },
          ].map((tool) => {
            const Icon = tool.icon;
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveTool(tool.id as ToolKey)}
                title={tool.label}
                className={`flex h-7 w-7 items-center justify-center rounded-lg transition ${
                  active
                    ? "bg-[#4ade80]/15 text-[#4ade80] ring-1 ring-[#4ade80]/45"
                    : "text-slate-400 hover:bg-[#141e18] hover:text-slate-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            );
          })}

          <div className="my-1 h-px w-5 bg-[#1d2922]" />

          {/* Undo / Redo */}
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              title="Undo (Ctrl/Cmd+Z)"
              className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#141e18] hover:text-slate-100 disabled:opacity-25"
            >
              <Undo2 className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!canRedo}
              title="Redo (Ctrl/Cmd+Shift+Z)"
              className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#141e18] hover:text-slate-100 disabled:opacity-25"
            >
              <Redo2 className="h-3 w-3" />
            </button>
          </div>

          {/* Disappearing Ink Studio Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setInkStudioAnchor((prev) => {
                  const next = prev === "left" ? null : "left";
                  if (next) {
                    setShowTrailStudio(false);
                    setShowThemeMenu(false);
                    setShowShortcuts(false);
                  }
                  return next;
                })
              }
              title={
                inkConfig.enabled
                  ? `Disappearing ink ON (${formatSecondsCompact(inkConfig.holdMs)}) — click to adjust (I)`
                  : "Disappearing ink OFF (permanent drawing) — click to configure (I)"
              }
              className={`relative flex h-7 w-7 items-center justify-center rounded-lg transition ${
                inkConfig.enabled
                  ? "bg-[#4ade80]/15 text-[#4ade80] ring-1 ring-[#4ade80]/35"
                  : "text-slate-400 hover:bg-[#141e18] hover:text-slate-100"
              }`}
            >
              <Timer className="h-3.5 w-3.5" />
              {inkConfig.enabled && (
                <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#4ade80] ring-2 ring-[#0b100d]" />
              )}
            </button>
            {inkStudioAnchor === "left" && (
              <div className="absolute left-11 top-1/2 z-50 -translate-y-1/2">
                {renderInkStudioPanel()}
              </div>
            )}
          </div>

          {ephemeralCount > 0 && (
            <button
              type="button"
              onClick={clearEphemeralInk}
              title={`Clear ${ephemeralCount} temporary stroke${ephemeralCount === 1 ? "" : "s"} (X)`}
              className="relative flex h-7 w-7 items-center justify-center rounded-lg text-rose-300 transition hover:bg-rose-500/15"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="absolute -right-1 -top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[9px] font-bold text-white">
                {ephemeralCount}
              </span>
            </button>
          )}

          <div className="my-1 h-px w-5 bg-[#1d2922]" />

          {/* Vertical Chalk Color Dots */}
          <div className="flex flex-col items-center gap-1.5 py-0.5">
            {CHALK_SWATCHES.map((s) => (
              <button
                key={s.color}
                type="button"
                title={`${s.name} chalk`}
                onClick={() => {
                  setInkColor(s.color);
                  if (selectedIdsRef.current.size > 0) {
                    pushUndo();
                    for (const el of boardRef.current.elements) {
                      if (!el.isDeleted && selectedIdsRef.current.has(el.id)) {
                        el.stroke = s.color;
                        if (el.type === "text" || el.type === "badge") {
                          el.textColor = s.color;
                        }
                      }
                    }
                    setIsDirty(true);
                  }
                }}
                className={`h-3.5 w-3.5 rounded-full transition ${
                  inkColor === s.color
                    ? "scale-110 ring-2 ring-white ring-offset-1 ring-offset-[#0b100d]"
                    : "opacity-75 hover:opacity-100"
                }`}
                style={{ backgroundColor: s.color }}
              />
            ))}
          </div>

          {selectionCount > 0 && (
            <>
              <div className="my-1 h-px w-5 bg-[#1d2922]" />
              <button
                type="button"
                onClick={duplicateSelected}
                title="Duplicate selected (Ctrl/Cmd+D)"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 hover:bg-[#141e18] hover:text-[#4ade80]"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={deleteSelected}
                title="Delete selected (Del)"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-rose-300 hover:bg-rose-500/15"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      )}

      {/* Right Vertical Quick Rail (mirrors Left Rail when Steps Drawer is closed) */}
      {!cleanMode && !showStepsDrawer && (
        <div className="fixed right-4 top-1/2 z-40 flex -translate-y-1/2 flex-col items-center gap-1 rounded-xl border border-[#1d2922] bg-[#0b100d]/92 p-1.5 backdrop-blur">
          <button
            type="button"
            onClick={() => {
              closeAllPopovers();
              setShowStepsDrawer(true);
            }}
            title="Scenes & Studio Controls (S)"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-[#141e18] hover:text-[#4ade80]"
          >
            <List className="h-4 w-4" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setShowThemeMenu((v) => {
                  const next = !v;
                  if (next) {
                    setShowTrailStudio(false);
                    setInkStudioAnchor(null);
                    setShowShortcuts(false);
                  }
                  return next;
                })
              }
              title={`Theme: ${theme.name}`}
              className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                showThemeMenu
                  ? "bg-[#4ade80]/15 text-[#4ade80]"
                  : "text-slate-400 hover:bg-[#141e18] hover:text-slate-100"
              }`}
            >
              <Palette className="h-4 w-4" />
            </button>
            {showThemeMenu && (
              <div className="absolute right-11 top-1/2 z-50 w-44 -translate-y-1/2 rounded-xl border border-[#1d2922] bg-[#0b100d]/98 p-2.5 shadow-2xl backdrop-blur">
                <p className="mb-2 px-1 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  Board Theme
                </p>
                <div className="space-y-1">
                  {BOARD_THEMES.map((t) => {
                    const active = themeId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          selectTheme(t.id);
                          setShowThemeMenu(false);
                        }}
                        className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition ${
                          active
                            ? "bg-[#4ade80]/15 font-semibold text-[#4ade80]"
                            : "text-slate-300 hover:bg-[#141e18]"
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/20"
                          style={{
                            backgroundColor: t.id === "paper" ? "#f6f4ef" : t.swatch,
                          }}
                        />
                        {t.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setAnimateDrawOn((v) => {
                flashNotice(!v ? "Draw-on animation ON" : "Draw-on animation OFF", 1400);
                return !v;
              });
            }}
            title={
              animateDrawOn
                ? "Scene draw-on animation ON (M)"
                : "Scene draw-on animation OFF (M)"
            }
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
              animateDrawOn
                ? "bg-[#4ade80]/15 text-[#4ade80]"
                : "text-slate-500 hover:bg-[#141e18] hover:text-slate-200"
            }`}
          >
            <Wand2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setShowDust((v) => {
                flashNotice(!v ? "Chalk dust ON" : "Chalk dust OFF", 1200);
                return !v;
              });
            }}
            title={showDust ? "Floating chalk dust ON (G)" : "Floating chalk dust OFF (G)"}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
              showDust
                ? "bg-[#4ade80]/15 text-[#4ade80]"
                : "text-slate-500 hover:bg-[#141e18] hover:text-slate-200"
            }`}
          >
            <Sparkle className="h-4 w-4" />
          </button>

          <div className="my-1 h-px w-5 bg-[#1d2922]" />

          <button
            type="button"
            onClick={exportScenePng}
            title="Export active scene as 1080p PNG (Ctrl/Cmd+Shift+E)"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-[#141e18] hover:text-[#4ade80]"
          >
            <Download className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={openPresenterWindow}
            title="Open hidden Presenter Notes (N)"
            className="relative flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-[#141e18] hover:text-slate-100"
          >
            <NotebookPen className="h-4 w-4" />
            <span
              className={`absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full ${
                presenterConnected ? "bg-[#4ade80]" : "bg-slate-600"
              }`}
            />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit fullscreen (F)" : "Fullscreen (F)"}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-[#141e18] hover:text-slate-100"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
        </div>
      )}

      {/* Optional Right Collapsible Steps Drawer */}
      {!cleanMode && showStepsDrawer && (
        <aside className="fixed bottom-16 right-4 top-4 z-40 flex w-64 flex-col rounded-xl border border-[#1d2922] bg-[#0b100d]/95 p-3.5 backdrop-blur">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
              Scenes
            </span>
            <button
              type="button"
              onClick={() => setShowStepsDrawer(false)}
              className="rounded p-1 text-slate-400 hover:bg-[#141e18] hover:text-slate-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex-1 space-y-1 overflow-y-auto pr-1">
            {scenes.map((scene, idx) => {
              const active = !overviewMode && idx === sceneIndex;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => goToScene(idx)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                    active
                      ? "bg-[#4ade80]/12 font-semibold text-[#4ade80]"
                      : "text-slate-400 hover:bg-[#141e18] hover:text-slate-100"
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] ${
                      active ? "text-[#4ade80]" : "text-slate-600"
                    }`}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="truncate">{scene.title}</span>
                </button>
              );
            })}
          </div>
          {/* Quick Stage Controls */}
          <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-[#1d2922] pt-3">
            <button
              type="button"
              onClick={toggleLoopsEnabled}
              title="Toggle continuous chart/element loops independently of arrows (K)"
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                loopsEnabled
                  ? "bg-[#4ade80]/15 text-[#4ade80] ring-1 ring-[#4ade80]/35"
                  : "border border-[#1d2922] bg-[#050806] text-slate-400 hover:text-slate-200"
              }`}
            >
              <Repeat className="h-3 w-3" />
              Charts {loopsEnabled ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              onClick={toggleArrowEffects}
              title="Toggle glowing arrow signal pulses independently of chart loops (J)"
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                arrowEffectsEnabled
                  ? "bg-[#4ade80]/15 text-[#4ade80] ring-1 ring-[#4ade80]/35"
                  : "border border-[#1d2922] bg-[#050806] text-slate-400 hover:text-slate-200"
              }`}
            >
              <ArrowRight className="h-3 w-3" />
              Arrows {arrowEffectsEnabled ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              onClick={() => updateInkConfig({ enabled: !inkConfig.enabled })}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                inkConfig.enabled
                  ? "bg-[#4ade80]/15 text-[#4ade80] ring-1 ring-[#4ade80]/35"
                  : "border border-[#1d2922] bg-[#050806] text-slate-400 hover:text-slate-200"
              }`}
            >
              <Timer className="h-3 w-3" />
              {inkConfig.enabled ? formatSecondsCompact(inkConfig.holdMs) : "Perm"}
            </button>
            <button
              type="button"
              onClick={() => setAnimateDrawOn((v) => !v)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                animateDrawOn
                  ? "bg-[#4ade80]/15 text-[#4ade80] ring-1 ring-[#4ade80]/35"
                  : "border border-[#1d2922] bg-[#050806] text-slate-400 hover:text-slate-200"
              }`}
            >
              <Wand2 className="h-3 w-3" />
              Draw-On
            </button>
            <button
              type="button"
              onClick={() => setShowDust((v) => !v)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                showDust
                  ? "bg-[#4ade80]/15 text-[#4ade80] ring-1 ring-[#4ade80]/35"
                  : "border border-[#1d2922] bg-[#050806] text-slate-400 hover:text-slate-200"
              }`}
            >
              <Sparkle className="h-3 w-3" />
              Dust
            </button>
          </div>

          {/* Theme Swatches inside Steps Drawer */}
          <div className="mt-3 border-t border-[#1d2922] pt-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Theme
              </span>
              <span className="text-[11px] text-slate-300">{theme.name}</span>
            </div>
            <div className="flex items-center gap-2">
              {BOARD_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  title={t.name}
                  onClick={() => selectTheme(t.id)}
                  className={`h-5 w-5 rounded-full border border-white/15 transition hover:scale-110 ${
                    themeId === t.id
                      ? "ring-2 ring-white ring-offset-2 ring-offset-[#0b100d]"
                      : ""
                  }`}
                  style={{ backgroundColor: t.id === "paper" ? "#f6f4ef" : t.swatch }}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={exportScenePng}
            title="Export active 16:9 frame as crisp 1080p PNG (Ctrl/Cmd+Shift+E)"
            className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg border border-[#1d2922] bg-[#111915] px-3 py-2 text-xs font-medium text-slate-200 hover:border-[#2e4438]"
          >
            <Download className="h-3.5 w-3.5 text-[#4ade80]" />
            Export 1080p PNG
          </button>

          <button
            type="button"
            onClick={openPresenterWindow}
            className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg border border-[#1d2922] bg-[#111915] px-3 py-2 text-xs font-medium text-slate-200 hover:border-[#2e4438]"
          >
            <NotebookPen className="h-3.5 w-3.5 text-[#4ade80]" />
            Open Hidden Notes
          </button>
        </aside>
      )}

      {/* Text Edit / Create Modal */}
      {textDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-[#1d2922] bg-[#0b100d] p-4">
            <p className="mb-2 text-xs font-medium text-slate-300">
              {textDraft.editId ? "Edit chalk text" : "Add chalk text"}
            </p>
            <textarea
              value={textDraft.value}
              onChange={(e) =>
                setTextDraft({ ...textDraft, value: e.target.value })
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !textDraft.isCard) {
                  e.preventDefault();
                  commitTextDraft();
                } else if (e.key === "Escape") {
                  setTextDraft(null);
                }
              }}
              rows={2}
              autoFocus
              placeholder="Title or label..."
              className="w-full rounded-lg border border-[#1d2922] bg-[#050806] px-3 py-2 text-sm text-[#f4f7f5] focus:border-[#4ade80] focus:outline-none"
            />
            {textDraft.isCard && (
              <div className="mt-3">
                <p className="mb-1.5 text-[11px] font-medium text-slate-400">
                  Subtitle / body text
                </p>
                <textarea
                  value={textDraft.subvalue ?? ""}
                  onChange={(e) =>
                    setTextDraft({ ...textDraft, subvalue: e.target.value })
                  }
                  rows={2}
                  placeholder="Optional description..."
                  className="w-full rounded-lg border border-[#1d2922] bg-[#050806] px-3 py-2 text-sm text-[#f4f7f5] focus:border-[#4ade80] focus:outline-none"
                />
              </div>
            )}
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTextDraft(null)}
                className="rounded-lg border border-[#1d2922] px-3 py-1.5 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={commitTextDraft}
                className="rounded-lg bg-[#4ade80] px-3.5 py-1.5 text-xs font-semibold text-[#050806]"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Minimal Stepper Bar — 100% hidden in OBS Clean Mode (P) */}
      {!cleanMode && (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
          <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-[#1d2922] bg-[#0b100d]/92 px-3 py-2 backdrop-blur">
            <button
              type="button"
              onClick={() => goToScene(sceneIndex - 1)}
              disabled={sceneIndex === 0 && !overviewMode}
              title="Previous scene (←)"
              className="rounded-md p-1 text-slate-300 hover:bg-[#141e18] disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {/* Clean Scene Dot Stepper */}
            <div className="flex items-center gap-1.5 px-1">
              {scenes.map((scene, idx) => {
                const active = !overviewMode && idx === sceneIndex;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => goToScene(idx)}
                    title={`${idx + 1}. ${scene.title}`}
                    className={`h-2 rounded-full transition-all ${
                      active
                        ? "w-5 bg-[#4ade80]"
                        : "w-2 bg-[#25332b] hover:bg-[#3f594b]"
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => goToScene(sceneIndex + 1)}
              disabled={sceneIndex >= scenes.length - 1 && !overviewMode}
              title="Next scene (→)"
              className="rounded-md p-1 text-slate-300 hover:bg-[#141e18] disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <div className="mx-0.5 h-4 w-px bg-[#1d2922]" />

            <button
              type="button"
              onClick={toggleOverview}
              title="Whole board overview (0 / O)"
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                overviewMode
                  ? "bg-[#4ade80] text-[#050806]"
                  : "bg-[#4ade80]/15 text-[#4ade80] hover:bg-[#4ade80]/25"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              whole board
            </button>

            <div className="mx-0.5 h-4 w-px bg-[#1d2922]" />

            {/* Independent Chart Loops Toggle (charts, graphs, bars, donuts) */}
            <button
              type="button"
              onClick={toggleLoopsEnabled}
              title={
                loopsEnabled
                  ? "Pause chart & element looping (arrows keep flowing) (K)"
                  : "Enable chart & element looping (K)"
              }
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                loopsEnabled
                  ? "bg-[#4ade80]/15 text-[#4ade80] ring-1 ring-[#4ade80]/35 hover:bg-[#4ade80]/25"
                  : "border border-[#1d2922] bg-[#111915] text-slate-400 hover:border-[#2e4438] hover:text-slate-200"
              }`}
            >
              <Repeat className="h-3 w-3" />
              {loopsEnabled ? "Loops" : "Static"}
            </button>

            {/* Independent Arrow Flow Effects Toggle (always ON by default) */}
            <button
              type="button"
              onClick={toggleArrowEffects}
              title={
                arrowEffectsEnabled
                  ? "Turn off glowing arrow flow pulses (chart loops unaffected) (J)"
                  : "Turn on glowing arrow flow pulses (chart loops unaffected) (J)"
              }
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                arrowEffectsEnabled
                  ? "bg-[#4ade80]/15 text-[#4ade80] ring-1 ring-[#4ade80]/35 hover:bg-[#4ade80]/25"
                  : "border border-[#1d2922] bg-[#111915] text-slate-400 hover:border-[#2e4438] hover:text-slate-200"
              }`}
            >
              <ArrowRight className="h-3 w-3" />
              Arrows
            </button>

            {/* Disappearing Ink Studio (auto fade-out drawing) */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setInkStudioAnchor((prev) => {
                    const next = prev === "bottom" ? null : "bottom";
                    if (next) {
                      setShowTrailStudio(false);
                      setShowThemeMenu(false);
                      setShowShortcuts(false);
                    }
                    return next;
                  })
                }
                title="Disappearing ink timer & fade-out settings (I)"
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                  inkConfig.enabled
                    ? "bg-[#4ade80]/15 text-[#4ade80] ring-1 ring-[#4ade80]/35 hover:bg-[#4ade80]/25"
                    : "border border-[#1d2922] bg-[#111915] text-slate-400 hover:border-[#2e4438] hover:text-slate-200"
                }`}
              >
                <Timer className="h-3 w-3" />
                {inkConfig.enabled ? formatSecondsCompact(inkConfig.holdMs) : "Fade"}
              </button>
              {inkStudioAnchor === "bottom" && (
                <div className="absolute bottom-11 left-1/2 z-50 -translate-x-1/2">
                  {renderInkStudioPanel()}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setShowTrailStudio((v) => {
                    const next = !v;
                    if (next) {
                      setInkStudioAnchor(null);
                      setShowThemeMenu(false);
                      setShowShortcuts(false);
                    }
                    return next;
                  })
                }
                title="Customize cursor trail effect, glow, color & thickness"
                className={`rounded-md p-1.5 transition ${
                  trailConfig.enabled
                    ? "hover:bg-white/10"
                    : "text-slate-500 hover:bg-[#141e18]"
                }`}
                style={trailConfig.enabled ? { color: trailConfig.color } : undefined}
              >
                <Sparkles className="h-3.5 w-3.5" />
              </button>

              {showTrailStudio && (
                <div className="absolute bottom-11 left-1/2 z-50 w-64 -translate-x-1/2 rounded-xl border border-[#1d2922] bg-[#0b100d]/98 p-3.5 shadow-2xl backdrop-blur">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#f4f7f5]">
                      Cursor Trail Studio
                    </span>
                    <button
                      type="button"
                      onClick={() => updateTrailConfig({ enabled: !trailConfig.enabled })}
                      className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase transition ${
                        trailConfig.enabled
                          ? "bg-[#4ade80] text-[#050806]"
                          : "bg-[#141e18] text-slate-400"
                      }`}
                    >
                      {trailConfig.enabled ? "On" : "Off"}
                    </button>
                  </div>

                  {/* Style Picker */}
                  <div className="mb-3 grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: "comet", label: "Shooting Star" },
                        { id: "chalk-dust", label: "Chalk Dust" },
                        { id: "ribbon", label: "Neon Ribbon" },
                        { id: "pulse", label: "Sonar Pulse" },
                      ] as Array<{ id: TrailStyle; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateTrailConfig({ style: opt.id, enabled: true })}
                        className={`rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                          trailConfig.style === opt.id
                            ? "bg-[#4ade80]/15 text-[#4ade80] ring-1 ring-[#4ade80]/45"
                            : "border border-[#1d2922] bg-[#050806] text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {/* Color Swatches */}
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">Color</span>
                    <div className="flex items-center gap-1.5">
                      {[
                        "#fb6f7c",
                        "#4ade80",
                        "#facc15",
                        "#5b8cff",
                        "#c084fc",
                        "#f4f7f5",
                      ].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => updateTrailConfig({ color: hex, enabled: true })}
                          className={`h-4 w-4 rounded-full transition ${
                            trailConfig.color === hex
                              ? "scale-110 ring-2 ring-white ring-offset-1 ring-offset-[#0b100d]"
                              : "opacity-75 hover:opacity-100"
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Sliders */}
                  <div className="space-y-2 text-[11px]">
                    <label className="block">
                      <div className="mb-1 flex justify-between text-slate-400">
                        <span>Thickness</span>
                        <span className="font-mono text-slate-200">
                          {trailConfig.thickness.toFixed(1)}×
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="2.5"
                        step="0.1"
                        value={trailConfig.thickness}
                        onChange={(e) =>
                          updateTrailConfig({ thickness: Number(e.target.value) })
                        }
                        className="h-1.5 w-full cursor-pointer accent-[#4ade80]"
                      />
                    </label>

                    <label className="block">
                      <div className="mb-1 flex justify-between text-slate-400">
                        <span>Glow</span>
                        <span className="font-mono text-slate-200">
                          {Math.round(trailConfig.glow * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={trailConfig.glow}
                        onChange={(e) =>
                          updateTrailConfig({ glow: Number(e.target.value) })
                        }
                        className="h-1.5 w-full cursor-pointer accent-[#4ade80]"
                      />
                    </label>

                    <label className="block">
                      <div className="mb-1 flex justify-between text-slate-400">
                        <span>Length</span>
                        <span className="font-mono text-slate-200">
                          {(trailConfig.durationMs / 1000).toFixed(2)}s
                        </span>
                      </div>
                      <input
                        type="range"
                        min="350"
                        max="1600"
                        step="50"
                        value={trailConfig.durationMs}
                        onChange={(e) =>
                          updateTrailConfig({ durationMs: Number(e.target.value) })
                        }
                        className="h-1.5 w-full cursor-pointer accent-[#4ade80]"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                sceneEnteredMsRef.current = performance.now();
              }}
              title="Replay chalk draw-on (A)"
              className="rounded-md p-1.5 text-slate-400 hover:bg-[#141e18] hover:text-[#4ade80]"
            >
              <Play className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={openPresenterWindow}
              title="Open hidden Presenter Notes (N)"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-300 hover:bg-[#141e18]"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  presenterConnected ? "bg-[#4ade80]" : "bg-slate-600"
                }`}
              />
              <NotebookPen className="h-3.5 w-3.5" />
            </button>

            {isDirty && (
              <>
                <button
                  type="button"
                  onClick={resetEphemeralInk}
                  title="Discard unsaved edits"
                  className="rounded-md px-2 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-400/10"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={handleSaveBoard}
                  disabled={saving}
                  title="Save to board.drawlel.json (Ctrl/Cmd+S)"
                  className="inline-flex items-center gap-1 rounded-md bg-[#4ade80]/20 px-2.5 py-1 text-[11px] font-semibold text-[#4ade80] hover:bg-[#4ade80]/30"
                >
                  <Save className="h-3 w-3" />
                  {saving ? "..." : "Save"}
                </button>
              </>
            )}

            {notice && (
              <span className="px-1 text-[11px] font-medium text-[#4ade80]">
                {notice}
              </span>
            )}

            <button
              type="button"
              onClick={toggleCleanMode}
              title="Zero-chrome OBS clean mode (P)"
              className="inline-flex items-center gap-1 rounded-md border border-[#1d2922] bg-[#111915] px-2 py-1 text-[11px] font-medium text-slate-300 hover:border-[#2e4438] hover:text-white"
            >
              <EyeOff className="h-3 w-3" />
              P
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
