"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Circle,
  Eraser,
  EyeOff,
  Hand,
  Highlighter,
  Home,
  Maximize2,
  MousePointer2,
  NotebookPen,
  PenTool,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  Trash2,
  Type,
  Wind,
} from "lucide-react";
import {
  computeFrameCamera,
  extractFrameRect,
  interpolateCamera,
  screenToWorld,
} from "@/lib/camera";
import { createClientId, createSyncBus, type SyncBus } from "@/lib/sync";
import { HIGHLIGHTER_COLOR, LIVE_PEN_COLOR, OBSIDIAN_THEME } from "@/lib/theme";
import type {
  CameraState,
  DrawlelBoardFile,
  DrawlelElement,
  ValidationResult,
  VideoManifest,
} from "@/lib/types";
import {
  createChalkGrainPattern,
  createDustMotes,
  renderDrawlelScene,
  type DustMote,
  type LaserPoint,
} from "@/engine/chalkRenderer";

type ToolKey =
  | "hand"
  | "laser"
  | "pen"
  | "highlighter"
  | "select"
  | "rect"
  | "ellipse"
  | "arrow"
  | "text"
  | "eraser";

const CAMERA_TRANSITION_MS = 560;
const CHALK_SWATCHES = [
  { name: "Chalk", color: "#f1f5f9" },
  { name: "Cyan", color: "#5ad2ff" },
  { name: "Mint", color: "#5eead4" },
  { name: "Amber", color: "#fcd34d" },
  { name: "Rose", color: "#fda4af" },
  { name: "Violet", color: "#c4b5fd" },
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

function hitTestElement(
  el: DrawlelElement,
  wx: number,
  wy: number
): boolean {
  if (el.isDeleted || el.type === "frame") return false;
  const pad = Math.max(12, (el.strokeWidth ?? 3) * 2.5);

  if ((el.type === "stroke" || el.type === "line" || el.type === "arrow") && el.points?.length) {
    for (let i = 0; i < el.points.length; i++) {
      const px = el.x + el.points[i][0];
      const py = el.y + el.points[i][1];
      if (Math.hypot(wx - px, wy - py) <= pad + 10) return true;
    }
    return false;
  }

  return (
    wx >= el.x - pad &&
    wx <= el.x + Math.max(20, el.width) + pad &&
    wy >= el.y - pad &&
    wy <= el.y + Math.max(20, el.height) + pad
  );
}

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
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

  // Live board mutable ref for zero-jank 60fps Canvas2D rendering
  const boardRef = useRef<DrawlelBoardFile>(structuredClone(initialBoard));
  const savedSnapshotRef = useRef<DrawlelElement[]>(
    structuredClone(initialBoard.elements)
  );
  const undoStackRef = useRef<DrawlelElement[][]>([]);
  const redoStackRef = useRef<DrawlelElement[][]>([]);

  const cameraRef = useRef<CameraState>({ scrollX: 0, scrollY: 0, zoom: 1 });
  const viewportRef = useRef({ width: 1280, height: 720 });
  const camAnimRef = useRef<{
    from: CameraState;
    to: CameraState;
    startMs: number;
    durationMs: number;
  } | null>(null);
  const sceneEnteredMsRef = useRef<number>(0);

  // Sync refs
  const syncBusRef = useRef<SyncBus | null>(null);
  const clientIdRef = useRef<string>("");
  const lastPresenterSeenRef = useRef<number>(0);

  // Interaction drag ref
  const dragRef = useRef<{
    mode: "pan" | "draw" | "shape" | "move" | "erase";
    startScreenX: number;
    startScreenY: number;
    startWorldX: number;
    startWorldY: number;
    startCam?: CameraState;
    activeElementId?: string;
    moveOrigX?: number;
    moveOrigY?: number;
  } | null>(null);

  const [sceneIndex, setSceneIndex] = useState(clampedInitial);
  const [cleanMode, setCleanMode] = useState(false);
  const [activeTool, setActiveTool] = useState<ToolKey>("laser");
  const [inkColor, setInkColor] = useState<string>(LIVE_PEN_COLOR);
  const [animateDrawOn, setAnimateDrawOn] = useState(true);
  const [showDust, setShowDust] = useState(initialBoard.dustMotes !== false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [presenterConnected, setPresenterConnected] = useState(false);
  const [mcpLiveBadge, setMcpLiveBadge] = useState(false);

  // Inline text prompt modal
  const [textDraft, setTextDraft] = useState<{
    x: number;
    y: number;
    value: string;
  } | null>(null);

  const sceneIndexRef = useRef(sceneIndex);
  const cleanModeRef = useRef(cleanMode);
  const animateDrawOnRef = useRef(animateDrawOn);
  const showDustRef = useRef(showDust);
  const selectedIdRef = useRef(selectedId);
  const manifestRef = useRef(manifest);
  sceneIndexRef.current = sceneIndex;
  cleanModeRef.current = cleanMode;
  animateDrawOnRef.current = animateDrawOn;
  showDustRef.current = showDust;
  selectedIdRef.current = selectedId;
  manifestRef.current = manifest;

  const flashNotice = useCallback((msg: string, ms = 1800) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, ms);
  }, []);

  const pushUndo = useCallback(() => {
    undoStackRef.current.push(structuredClone(boardRef.current.elements));
    if (undoStackRef.current.length > 40) undoStackRef.current.shift();
    redoStackRef.current = [];
  }, []);

  const moveCameraToScene = useCallback(
    (targetIdx: number, durationMs = CAMERA_TRANSITION_MS, padding?: number) => {
      const targetScene = manifestRef.current.scenes[targetIdx];
      if (!targetScene) return;
      const frame = extractFrameRect(boardRef.current, targetScene.frameId);
      if (!frame) return;

      const pad = padding ?? (cleanModeRef.current ? 0.012 : 0.032);
      const targetCam = computeFrameCamera(frame, viewportRef.current, pad);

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
    (nextIndex: number, opts?: { instant?: boolean; broadcast?: boolean; replay?: boolean }) => {
      const total = manifestRef.current.scenes.length;
      const clamped = Math.max(0, Math.min(total - 1, nextIndex));
      setSceneIndex(clamped);
      setSelectedId(null);
      if (opts?.replay !== false) {
        sceneEnteredMsRef.current = performance.now();
      }
      moveCameraToScene(clamped, opts?.instant ? 0 : CAMERA_TRANSITION_MS);
      if (opts?.broadcast !== false) {
        publishState(clamped, cleanModeRef.current);
      }
    },
    [moveCameraToScene, publishState]
  );

  const replaySceneAnimation = useCallback(() => {
    sceneEnteredMsRef.current = performance.now();
  }, []);

  const toggleCleanMode = useCallback(() => {
    setCleanMode((prev) => {
      const next = !prev;
      cleanModeRef.current = next;
      if (next) setSelectedId(null);
      moveCameraToScene(sceneIndexRef.current, 260, next ? 0.012 : 0.032);
      publishState(sceneIndexRef.current, next);
      return next;
    });
  }, [moveCameraToScene, publishState]);

  const resetEphemeralInk = useCallback(() => {
    pushUndo();
    boardRef.current = {
      ...boardRef.current,
      elements: structuredClone(savedSnapshotRef.current),
    };
    setSelectedId(null);
    setIsDirty(false);
    flashNotice("Ink cleared");
  }, [flashNotice, pushUndo]);

  const undo = useCallback(() => {
    const prev = undoStackRef.current.pop();
    if (!prev) return;
    redoStackRef.current.push(structuredClone(boardRef.current.elements));
    boardRef.current = { ...boardRef.current, elements: prev };
    setSelectedId(null);
    setIsDirty(true);
    flashNotice("Undone", 1000);
  }, [flashNotice]);

  const redo = useCallback(() => {
    const next = redoStackRef.current.pop();
    if (!next) return;
    undoStackRef.current.push(structuredClone(boardRef.current.elements));
    boardRef.current = { ...boardRef.current, elements: next };
    setSelectedId(null);
    setIsDirty(true);
    flashNotice("Redone", 1000);
  }, [flashNotice]);

  const handleSaveBoard = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    try {
      const payload: DrawlelBoardFile = {
        ...boardRef.current,
        format: "drawlel-board",
        version: 1,
      };
      const res = await fetch(`/api/videos/${manifestRef.current.slug}/board`, {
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
      flashNotice("Saved to board.drawlel.json");
    } catch {
      flashNotice("Save failed");
    } finally {
      setSaving(false);
    }
  }, [flashNotice, saving]);

  const reloadFromServer = useCallback(
    async (replay = false) => {
      try {
        const res = await fetch(`/api/videos/${manifestRef.current.slug}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.manifest && data.board) {
          setManifest(data.manifest);
          manifestRef.current = data.manifest;
          if (data.validation) setValidation(data.validation);
          boardRef.current = structuredClone(data.board);
          savedSnapshotRef.current = structuredClone(data.board.elements);
          setIsDirty(false);
          const safeIdx = Math.min(
            sceneIndexRef.current,
            Math.max(0, data.manifest.scenes.length - 1)
          );
          setSceneIndex(safeIdx);
          moveCameraToScene(safeIdx, 280);
          if (replay) {
            sceneEnteredMsRef.current = performance.now();
          }
          setMcpLiveBadge(true);
          window.setTimeout(() => setMcpLiveBadge(false), 2600);
        }
      } catch {
        // Ignore transient network errors
      }
    },
    [moveCameraToScene]
  );

  const openPresenterWindow = useCallback(() => {
    window.open(
      `/presenter/${manifestRef.current.slug}`,
      `drawlel-presenter-${manifestRef.current.slug}`,
      "popup=yes,width=640,height=780"
    );
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  // Main HiDPI Canvas2D render loop (silky 60fps living chalk effects)
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    dustMotesRef.current = createDustMotes(42);
    grainPatternRef.current = createChalkGrainPattern(
      ctx,
      boardRef.current.background || OBSIDIAN_THEME.canvas
    );
    sceneEnteredMsRef.current = performance.now();

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(2.5, window.devicePixelRatio || 1);
      viewportRef.current = { width: Math.max(1, rect.width), height: Math.max(1, rect.height) };
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      moveCameraToScene(sceneIndexRef.current, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    const loop = (nowMs: number) => {
      // Advance smooth camera animation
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

      // Prune expired laser trail points
      if (laserTrailRef.current.length > 0) {
        const cutoff = nowMs - 850;
        if (laserTrailRef.current[0].time < cutoff) {
          laserTrailRef.current = laserTrailRef.current.filter((p) => p.time >= cutoff);
        }
      }

      const activeScene = manifestRef.current.scenes[sceneIndexRef.current];
      renderDrawlelScene(ctx, boardRef.current, {
        camera: cameraRef.current,
        viewportW: viewportRef.current.width,
        viewportH: viewportRef.current.height,
        nowMs,
        sceneElapsedMs: nowMs - sceneEnteredMsRef.current,
        animateDrawOn: animateDrawOnRef.current,
        cleanMode: cleanModeRef.current,
        activeFrameId: activeScene?.frameId ?? null,
        selectedId: selectedIdRef.current,
        laserTrail: laserTrailRef.current,
        dustMotes: dustMotesRef.current,
        showDust: showDustRef.current,
        grainPattern: grainPatternRef.current,
      });

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [moveCameraToScene]);

  // Dual-window Presenter Notes sync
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

  // Live SSE listener for MCP Agent drawing commands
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
            replaySceneAnimation();
          }
        }
      } catch {
        // Ignore malformed event
      }
    };
    return () => source.close();
  }, [goToScene, manifest.slug, reloadFromServer, replaySceneAnimation]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target) || textDraft) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSaveBoard();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        goToScene(sceneIndexRef.current + 1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        goToScene(sceneIndexRef.current - 1);
      } else if (e.key === "Home") {
        e.preventDefault();
        goToScene(0);
      } else if (e.key === "End") {
        e.preventDefault();
        goToScene(manifestRef.current.scenes.length - 1);
      } else if (key === "p") {
        e.preventDefault();
        toggleCleanMode();
      } else if (key === "a") {
        e.preventDefault();
        replaySceneAnimation();
      } else if (key === "m") {
        e.preventDefault();
        setAnimateDrawOn((v) => {
          flashNotice(!v ? "Draw-on animation ON" : "Draw-on animation OFF");
          return !v;
        });
      } else if (key === "g") {
        e.preventDefault();
        setShowDust((v) => !v);
      } else if (key === "l") {
        e.preventDefault();
        setActiveTool((t) => (t === "laser" ? "hand" : "laser"));
      } else if (key === "d") {
        e.preventDefault();
        setActiveTool((t) => (t === "pen" ? "hand" : "pen"));
      } else if (key === "h") {
        e.preventDefault();
        setActiveTool((t) => (t === "highlighter" ? "hand" : "highlighter"));
      } else if (key === "b") {
        e.preventDefault();
        setActiveTool("rect");
      } else if (key === "o") {
        e.preventDefault();
        setActiveTool("ellipse");
      } else if (key === "w") {
        e.preventDefault();
        setActiveTool("arrow");
      } else if (key === "t") {
        e.preventDefault();
        setActiveTool("text");
      } else if (key === "v") {
        e.preventDefault();
        setActiveTool("select");
      } else if (key === "e") {
        e.preventDefault();
        setActiveTool("eraser");
      } else if (key === "c") {
        e.preventDefault();
        resetEphemeralInk();
      } else if (key === "r") {
        e.preventDefault();
        moveCameraToScene(sceneIndexRef.current, 320);
      } else if (key === "n") {
        e.preventDefault();
        openPresenterWindow();
      } else if (key === "f") {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedIdRef.current) {
          pushUndo();
          boardRef.current = {
            ...boardRef.current,
            elements: boardRef.current.elements.map((el) =>
              el.id === selectedIdRef.current ? { ...el, isDeleted: true } : el
            ),
          };
          setSelectedId(null);
          setIsDirty(true);
        }
      } else if (/^[1-9]$/.test(key)) {
        const idx = Number(key) - 1;
        if (idx < manifestRef.current.scenes.length) {
          e.preventDefault();
          goToScene(idx);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    flashNotice,
    goToScene,
    handleSaveBoard,
    moveCameraToScene,
    openPresenterWindow,
    pushUndo,
    redo,
    replaySceneAnimation,
    resetEphemeralInk,
    textDraft,
    toggleCleanMode,
    toggleFullscreen,
    undo,
  ]);

  // Pointer interactions on the Drawlel canvas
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

    if (e.button === 1 || activeTool === "hand") {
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
      const hit = [...boardRef.current.elements]
        .reverse()
        .find((el) => hitTestElement(el, wx, wy));
      if (hit) {
        pushUndo();
        setSelectedId(hit.id);
        dragRef.current = {
          mode: "move",
          startScreenX: sx,
          startScreenY: sy,
          startWorldX: wx,
          startWorldY: wy,
          activeElementId: hit.id,
          moveOrigX: hit.x,
          moveOrigY: hit.y,
        };
      } else {
        setSelectedId(null);
      }
      return;
    }

    if (activeTool === "eraser") {
      pushUndo();
      dragRef.current = {
        mode: "erase",
        startScreenX: sx,
        startScreenY: sy,
        startWorldX: wx,
        startWorldY: wy,
      };
      const hit = [...boardRef.current.elements]
        .reverse()
        .find((el) => hitTestElement(el, wx, wy));
      if (hit) {
        hit.isDeleted = true;
        setIsDirty(true);
      }
      return;
    }

    if (activeTool === "pen" || activeTool === "highlighter") {
      pushUndo();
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
        strokeWidth: activeTool === "highlighter" ? 26 : 5.5,
        highlighter: activeTool === "highlighter",
        opacity: activeTool === "highlighter" ? 0.9 : 1,
        points: [[0, 0]],
      };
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
      };
      return;
    }

    if (activeTool === "rect" || activeTool === "ellipse" || activeTool === "arrow") {
      pushUndo();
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
        fill: activeTool === "arrow" ? undefined : "rgba(90, 210, 255, 0.08)",
        strokeWidth: activeTool === "arrow" ? 4.5 : 3,
        radius: 18,
        animated: activeTool === "arrow",
        head: activeTool === "arrow" ? "arrow" : undefined,
        points: activeTool === "arrow" ? [[0, 0], [1, 0]] : undefined,
      };
      boardRef.current = {
        ...boardRef.current,
        elements: [...boardRef.current.elements, shapeEl],
      };
      setIsDirty(true);
      dragRef.current = {
        mode: "shape",
        startScreenX: sx,
        startScreenY: sy,
        startWorldX: wx,
        startWorldY: wy,
        activeElementId: id,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { sx, sy, wx, wy } = getPointerCoords(e);

    if (activeTool === "laser") {
      laserTrailRef.current.push({ x: wx, y: wy, time: performance.now() });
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

    if (drag.mode === "move" && drag.activeElementId) {
      const el = boardRef.current.elements.find((item) => item.id === drag.activeElementId);
      if (el) {
        el.x = (drag.moveOrigX ?? el.x) + (wx - drag.startWorldX);
        el.y = (drag.moveOrigY ?? el.y) + (wy - drag.startWorldY);
        setIsDirty(true);
      }
      return;
    }

    if (drag.mode === "erase") {
      const hit = [...boardRef.current.elements]
        .reverse()
        .find((item) => hitTestElement(item, wx, wy));
      if (hit) {
        hit.isDeleted = true;
        setIsDirty(true);
      }
      return;
    }

    if (drag.mode === "draw" && drag.activeElementId) {
      const el = boardRef.current.elements.find((item) => item.id === drag.activeElementId);
      if (el && el.points) {
        const last = el.points[el.points.length - 1];
        const rx = wx - el.x;
        const ry = wy - el.y;
        if (Math.hypot(rx - last[0], ry - last[1]) >= 2.5) {
          el.points.push([rx, ry]);
        }
      }
      return;
    }

    if (drag.mode === "shape" && drag.activeElementId) {
      const el = boardRef.current.elements.find((item) => item.id === drag.activeElementId);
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
        el.width = Math.max(8, Math.abs(wx - drag.startWorldX));
        el.height = Math.max(8, Math.abs(wy - drag.startWorldY));
      }
    }
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    camAnimRef.current = null;
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const cam = cameraRef.current;

    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 0) {
      const factor = e.deltaY < 0 ? 1.09 : 0.92;
      const nextZoom = Math.max(0.12, Math.min(4.5, cam.zoom * factor));
      const worldX = sx / cam.zoom - cam.scrollX;
      const worldY = sy / cam.zoom - cam.scrollY;
      cameraRef.current = {
        zoom: nextZoom,
        scrollX: sx / nextZoom - worldX,
        scrollY: sy / nextZoom - worldY,
      };
    }
  };

  const commitTextDraft = () => {
    if (!textDraft) return;
    const trimmed = textDraft.value.trim();
    if (trimmed) {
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
        text: trimmed,
        fontSize: 38,
        fontFamily: "chalk",
        textColor: inkColor,
        bold: true,
        glow: true,
      };
      boardRef.current = {
        ...boardRef.current,
        elements: [...boardRef.current.elements, el],
      };
      setIsDirty(true);
    }
    setTextDraft(null);
    setActiveTool("select");
  };

  const cursorClass =
    activeTool === "hand"
      ? "cursor-grab active:cursor-grabbing"
      : activeTool === "laser"
        ? "cursor-crosshair"
        : activeTool === "text"
          ? "cursor-text"
          : activeTool === "select"
            ? "cursor-default"
            : "cursor-crosshair";

  const activeScene = scenes[sceneIndex];

  return (
    <div
      ref={containerRef}
      className="relative h-screen w-screen overflow-hidden bg-[#0c1118] select-none"
    >
      <canvas
        ref={canvasRef}
        className={`block h-full w-full touch-none ${cursorClass}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
      />

      {/* Validation banner (hidden in OBS clean mode) */}
      {!cleanMode && validation.errors.length > 0 && (
        <div className="fixed left-4 top-4 z-40 max-w-md rounded-lg border border-rose-400/40 bg-rose-950/90 px-3.5 py-2 text-xs text-rose-100 backdrop-blur">
          <strong className="font-semibold">Validation error:</strong>{" "}
          {validation.errors[0].message}
        </div>
      )}

      {/* Live MCP indicator (never shown in clean mode) */}
      {!cleanMode && mcpLiveBadge && (
        <div className="fixed right-4 top-4 z-40 inline-flex items-center gap-2 rounded-full border border-sky-400/40 bg-[#121923]/95 px-3 py-1.5 text-xs font-medium text-sky-200 backdrop-blur">
          <span className="h-2 w-2 animate-pulse rounded-full bg-sky-400" />
          MCP agent updated board
        </div>
      )}

      {/* Inline chalk text entry modal */}
      {textDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-[#263245] bg-[#121923] p-4">
            <p className="mb-2 text-xs font-medium text-slate-300">
              Add chalk label
            </p>
            <textarea
              value={textDraft.value}
              onChange={(e) =>
                setTextDraft({ ...textDraft, value: e.target.value })
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  commitTextDraft();
                } else if (e.key === "Escape") {
                  setTextDraft(null);
                }
              }}
              rows={2}
              autoFocus
              placeholder="Type your note..."
              className="w-full rounded-lg border border-[#263245] bg-[#0c1118] px-3 py-2 text-sm text-[#f2f5f9] focus:border-sky-400 focus:outline-none"
            />
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTextDraft(null)}
                className="rounded-lg border border-[#263245] px-3 py-1.5 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={commitTextDraft}
                className="rounded-lg bg-sky-400 px-3.5 py-1.5 text-xs font-semibold text-[#0c1118]"
              >
                Place
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Zero-chrome OBS Clean Mode hides 100% of this HUD */}
      {!cleanMode && (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-3">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-2xl border border-[#263245] bg-[#121923]/95 px-2.5 py-2 shadow-2xl backdrop-blur">
            <Link
              href="/"
              title="Back to boards"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-[#182230] hover:text-slate-100"
            >
              <Home className="h-4 w-4" />
            </Link>

            <div className="mx-0.5 h-5 w-px bg-[#263245]" />

            {/* Scene Navigation */}
            <button
              type="button"
              onClick={() => goToScene(sceneIndex - 1)}
              disabled={sceneIndex === 0}
              title="Previous scene (←)"
              className="rounded-lg p-1.5 text-slate-300 hover:bg-[#182230] disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <select
              aria-label="Select scene"
              value={sceneIndex}
              onChange={(e) => goToScene(Number(e.target.value))}
              className="max-w-[190px] rounded-lg border border-[#263245] bg-[#0c1118] px-2.5 py-1 text-xs font-medium text-slate-200 focus:border-sky-400 focus:outline-none"
            >
              {scenes.map((scene, idx) => (
                <option key={scene.id} value={idx}>
                  {String(idx + 1).padStart(2, "0")} · {scene.title}
                </option>
              ))}
            </select>

            <span className="px-1 font-mono text-[11px] text-slate-400">
              {sceneIndex + 1}/{scenes.length}
            </span>

            <button
              type="button"
              onClick={() => goToScene(sceneIndex + 1)}
              disabled={sceneIndex >= scenes.length - 1}
              title="Next scene (→)"
              className="rounded-lg p-1.5 text-slate-300 hover:bg-[#182230] disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={replaySceneAnimation}
              title="Replay chalk draw-on animation (A)"
              className="rounded-lg p-1.5 text-sky-300 hover:bg-sky-500/15"
            >
              <Play className="h-3.5 w-3.5" />
            </button>

            <div className="mx-0.5 h-5 w-px bg-[#263245]" />

            {/* Native Chalk Tools */}
            {[
              { id: "laser", label: "Laser (L)", icon: Sparkles, activeClass: "bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/50" },
              { id: "pen", label: "Chalk Pen (D)", icon: PenTool, activeClass: "bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/50" },
              { id: "highlighter", label: "Highlighter (H)", icon: Highlighter, activeClass: "bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/50" },
              { id: "rect", label: "Box (B)", icon: Square, activeClass: "bg-slate-600/40 text-slate-100" },
              { id: "ellipse", label: "Ellipse (O)", icon: Circle, activeClass: "bg-slate-600/40 text-slate-100" },
              { id: "arrow", label: "Animated Arrow (W)", icon: ArrowRight, activeClass: "bg-slate-600/40 text-slate-100" },
              { id: "text", label: "Chalk Text (T)", icon: Type, activeClass: "bg-slate-600/40 text-slate-100" },
              { id: "select", label: "Select & Move (V)", icon: MousePointer2, activeClass: "bg-slate-600/40 text-slate-100" },
              { id: "eraser", label: "Eraser (E)", icon: Eraser, activeClass: "bg-slate-600/40 text-slate-100" },
              { id: "hand", label: "Pan Hand", icon: Hand, activeClass: "bg-slate-600/40 text-slate-100" },
            ].map((tool) => {
              const Icon = tool.icon;
              const isActive = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setActiveTool(tool.id as ToolKey)}
                  title={tool.label}
                  className={`rounded-lg p-1.5 transition ${
                    isActive
                      ? tool.activeClass
                      : "text-slate-400 hover:bg-[#182230] hover:text-slate-100"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}

            {/* Compact Chalk Color Swatches */}
            <div className="mx-1 flex items-center gap-1">
              {CHALK_SWATCHES.map((s) => (
                <button
                  key={s.color}
                  type="button"
                  title={`${s.name} chalk`}
                  onClick={() => setInkColor(s.color)}
                  className={`h-3.5 w-3.5 rounded-full transition ${
                    inkColor === s.color
                      ? "ring-2 ring-white ring-offset-1 ring-offset-[#121923]"
                      : "opacity-70 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: s.color }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowDust((v) => !v)}
              title="Toggle ambient chalk dust (G)"
              className={`rounded-lg p-1.5 transition ${
                showDust
                  ? "text-sky-300 hover:bg-[#182230]"
                  : "text-slate-500 hover:bg-[#182230]"
              }`}
            >
              <Wind className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => moveCameraToScene(sceneIndex, 320)}
              title="Re-fit frame (R)"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-[#182230] hover:text-slate-100"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            {isDirty && (
              <>
                <button
                  type="button"
                  onClick={resetEphemeralInk}
                  title="Clear ephemeral live ink (C)"
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-400/10 px-2 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-400/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
                <button
                  type="button"
                  onClick={handleSaveBoard}
                  disabled={saving}
                  title="Save to board.drawlel.json (Ctrl/Cmd+S)"
                  className="inline-flex items-center gap-1 rounded-lg border border-teal-400/40 bg-teal-400/15 px-2.5 py-1 text-[11px] font-medium text-teal-200 hover:bg-teal-400/25 disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Saving..." : "Save"}
                </button>
              </>
            )}

            {notice && (
              <span className="px-1.5 text-[11px] font-medium text-teal-300">
                {notice}
              </span>
            )}

            <div className="mx-0.5 h-5 w-px bg-[#263245]" />

            <button
              type="button"
              onClick={openPresenterWindow}
              title="Open synced Presenter Notes (N)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#263245] bg-[#182230] px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-slate-500"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  presenterConnected ? "bg-teal-400" : "bg-slate-500"
                }`}
              />
              <NotebookPen className="h-3.5 w-3.5" />
              Notes
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title="Fullscreen (F)"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-[#182230] hover:text-slate-100"
            >
              <Maximize2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleCleanMode}
              title={`Hide all UI for OBS recording (P) — ${activeScene?.title ?? ""}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3 py-1 text-xs font-semibold text-[#0c1118] transition hover:bg-sky-300"
            >
              <EyeOff className="h-3.5 w-3.5" />
              Clean (P)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
