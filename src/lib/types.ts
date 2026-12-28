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
  | "graph"
  | "path"
  | "backdrop";

export type DrawlelFontFamily = "chalk" | "sans" | "mono";

export type DrawlelFillStyle =
  | "hachure"
  | "cross-hatch"
  | "solid"
  | "gradient"
  | "glass"
  | "none";

export type BoardVisualStyle =
  | "chalk"
  | "cyber-chalk"
  | "blueprint"
  | "neon-hud";

export type CornerStyle = "rounded" | "chamfer" | "brackets" | "blueprint";

export type PulseStyle = "dot" | "beam" | "chevron";

export type IconPlacement = "left" | "top" | "center";

export type AccentBarPosition = "top" | "left" | "none";

export type BackdropKind =
  | "radial-glow"
  | "dot-grid"
  | "blueprint-grid"
  | "iso-grid"
  | "orbit-rings"
  | "radar"
  | "horizon"
  | "vignette"
  | "waveform"
  | "circuit-mesh";

export interface PathSubLayer {
  d: string;
  stroke?: string;
  fill?: string;
  fillStyle?: DrawlelFillStyle;
  gradientTo?: string;
  strokeWidth?: number;
  dashed?: boolean;
  opacity?: number;
  glow?: boolean;
  glowColor?: string;
  closed?: boolean;
  animated?: boolean;
  pulseCount?: number;
  pulseStyle?: PulseStyle;
}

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
  | "gauge"
  | "gpu"
  | "server"
  | "network"
  | "terminal"
  | "browser"
  | "cloud"
  | "container"
  | "git"
  | "pipeline"
  | "key"
  | "eye"
  | "target"
  | "wave"
  | "cube"
  | "radar"
  | "wand"
  | "api"
  | "bug"
  | "file"
  | "folder"
  | "nodes"
  | "timer"
  | "infinity"
  | "warning";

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
  glowColor?: string;
  glowIntensity?: number;
  pulseGlow?: boolean;
  underline?: boolean;
  // Futuristic shape & depth styling
  cornerStyle?: CornerStyle;
  sketchiness?: number;
  depth?: number;
  gradientTo?: string;
  accentBar?: AccentBarPosition;
  // Visual metaphor icon
  icon?: ChalkIconName;
  iconColor?: string;
  iconPlacement?: IconPlacement;
  iconScale?: number;
  // Lines, arrows, freehand strokes
  points?: Array<[number, number]>;
  curved?: boolean;
  edgeLabel?: string;
  animated?: boolean;
  pulseCount?: number;
  pulseStyle?: PulseStyle;
  pulseSpeedMs?: number;
  head?: "arrow" | "dot" | "none";
  highlighter?: boolean;
  // Custom SVG vector path art (`type: "path"`)
  d?: string;
  paths?: PathSubLayer[];
  viewBox?: [number, number, number, number];
  closed?: boolean;
  // Atmospheric HUD backdrop (`type: "backdrop"`)
  backdropKind?: BackdropKind;
  secondaryColor?: string;
  intensity?: number;
  gridSize?: number;
  rings?: number;
  fadeEdge?: boolean;
  speed?: number;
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
  visualStyle?: BoardVisualStyle;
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
