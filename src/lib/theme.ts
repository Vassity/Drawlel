export const OBSIDIAN_THEME = {
  // Deep velvety matte dark blackboard — crisp, zero washed-out haze
  canvas: "#050806",
  surface: "#0b100d",
  elevated: "#111915",
  border: "#1d2922",
  textPrimary: "#f4f7f5",
  textMuted: "#98a8a0",
  textSubtle: "#5f7067",
  frameStroke: "#1f2e26",
  accents: {
    chalk: "#f4f7f5",
    green: "#4ade80",
    mint: "#34e89e",
    blue: "#5b8cff",
    cyan: "#56d4ff",
    amber: "#facc15",
    coral: "#fb6f7c",
    violet: "#c084fc",
    slate: "#cbd5d0",
  },
  hatches: {
    chalk: "rgba(244, 247, 245, 0.14)",
    green: "rgba(74, 222, 128, 0.16)",
    blue: "rgba(91, 140, 255, 0.18)",
    cyan: "rgba(86, 212, 255, 0.16)",
    amber: "rgba(250, 204, 21, 0.16)",
    coral: "rgba(251, 111, 124, 0.18)",
    violet: "rgba(192, 132, 252, 0.17)",
  },
} as const;

export const HIGHLIGHTER_COLOR = "#facc15";
export const LIVE_PEN_COLOR = "#4ade80";
export const LASER_COLOR = "#fb6f7c";

export const DEFAULT_FRAME_WIDTH = 1920;
export const DEFAULT_FRAME_HEIGHT = 1080;
// Generous vertical breathing room between stacked 16:9 scenes for mouse edits & annotations
export const DEFAULT_FRAME_GAP = 680;
