export interface SceneStat {
  label: string;
  value: string;
}

export interface SceneDef {
  id: string;
  frameId: string;
  title: string;
  durationSec?: number;
  hookLine: string;
  talkingPoints: string[];
  mustHitNumbers: SceneStat[];
  visualCue?: string;
}

export interface VideoManifest {
  version: 1;
  slug: string;
  title: string;
  subtitle?: string;
  aspectRatio: "16:9";
  canvasBackground?: string;
  frameWidth?: number;
  frameHeight?: number;
  createdAt?: string;
  updatedAt?: string;
  scenes: SceneDef[];
}

export type DrawlelElementType =
  | "frame"
  | "rect"
  | "ellipse"
  | "diamond"
  | "text"
  | "arrow"
  | "line"
  | "stroke"
  | "badge"
  | "bar"
  | "graph";

export type DrawlelFontFamily = "chalk" | "sans" | "mono";

export type DrawlelFillStyle = "hachure" | "cross-hatch" | "solid" | "none";

export type ChalkIconName =
  | "cpu"
  | "memory"
  | "search"
  | "bolt"
  | "clock"
  | "layers"
  | "database"
  | "shield"
  | "rocket"
  | "flame"
  | "chart"
  | "check"
  | "loop"
  | "code"
  | "user"
  | "spark"
  | "globe"
  | "lock"
  | "brain"
  | "gauge";

export interface DrawlelElement {
  id: string;
  type: DrawlelElementType;
  frameId: string | null;
  x: number;
  y: number;
  width: number;
  height: number;
  stroke?: string;
  fill?: string;
  fillStyle?: DrawlelFillStyle;
  strokeWidth?: number;
  dashed?: boolean;
  radius?: number;
  opacity?: number;
  seed?: number;
  order?: number;
  isDeleted?: boolean;
  // Per-element animation & live loop
  loopAnimation?: boolean;
  animDurationMs?: number;
  // Frame & metadata
  name?: string;
  // Text / labels
  text?: string;
  label?: string;
  sublabel?: string;
  textColor?: string;
  fontSize?: number;
  fontFamily?: DrawlelFontFamily;
  align?: "left" | "center" | "right";
  bold?: boolean;
  glow?: boolean;
  underline?: boolean;
  // Visual metaphor icon
  icon?: ChalkIconName;
  iconColor?: string;
  // Lines, arrows, freehand strokes
  points?: Array<[number, number]>;
  curved?: boolean;
  edgeLabel?: string;
  animated?: boolean;
  head?: "arrow" | "dot" | "none";
  highlighter?: boolean;
  // Bar / meter
  ratio?: number;
  trackFill?: string;
  // Chalk Graph / Chart
  graphType?: "line" | "area" | "bars" | "donut";
  graphSeries?: Array<{
    name?: string;
    color: string;
    values: number[];
  }>;
  graphLabels?: string[];
  yLabel?: string;
  xLabel?: string;
  yUnit?: string;
  showValues?: boolean;
  highlightIndex?: number;
  annotation?: string;
  centerValue?: string;
  centerLabel?: string;
  donutSegments?: Array<{
    label: string;
    value: number;
    color: string;
  }>;
}

export interface DrawlelBoardFile {
  format: "drawlel-board";
  version: 1;
  background: string;
  grainOpacity?: number;
  dustMotes?: boolean;
  elements: DrawlelElement[];
}

export interface ValidationIssue {
  level: "error" | "warning";
  code: string;
  message: string;
  sceneId?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

export interface VideoSummary {
  slug: string;
  title: string;
  subtitle?: string;
  sceneCount: number;
  totalDurationSec: number;
  updatedAt?: string;
  valid: boolean;
  errorCount: number;
  warningCount: number;
  loadError?: string;
}

export interface LoadedVideo {
  manifest: VideoManifest;
  board: DrawlelBoardFile;
  validation: ValidationResult;
}

export interface FrameRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CameraState {
  scrollX: number;
  scrollY: number;
  zoom: number;
}

export type SyncMessage =
  | {
      type: "STATE_UPDATE";
      slug: string;
      sceneIndex: number;
      totalScenes: number;
      cleanMode: boolean;
      timerElapsedSec: number;
      timerRunning: boolean;
      senderId: string;
      timestamp: number;
    }
  | {
      type: "NAVIGATE";
      slug: string;
      sceneIndex: number;
      senderId: string;
      timestamp: number;
    }
  | {
      type: "SYNC_REQUEST";
      slug: string;
      senderId: string;
      timestamp: number;
    }
  | {
      type: "HEARTBEAT";
      slug: string;
      role: "stage" | "presenter";
      senderId: string;
      timestamp: number;
    };

export type LiveServerEvent =
  | {
      type: "board_updated";
      slug: string;
      replay?: boolean;
      timestamp: number;
    }
  | {
      type: "scene_changed";
      slug: string;
      sceneIndex: number;
      timestamp: number;
    }
  | {
      type: "replay_animation";
      slug: string;
      sceneIndex?: number;
      timestamp: number;
    }
  | {
      type: "board_list_changed";
      slug?: string;
      timestamp: number;
    };
