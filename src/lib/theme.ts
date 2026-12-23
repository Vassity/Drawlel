export type BoardThemeId =
  | "obsidian"
  | "slate"
  | "graphite"
  | "forest"
  | "paper";

export interface BoardTheme {
  id: BoardThemeId;
  name: string;
  swatch: string;
  isLight: boolean;
  canvas: string;
  surface: string;
  elevated: string;
  border: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  accentText: string;
  frameStroke: string;
  grainLightRgba: string;
  grainDarkRgba: string;
}

export const BOARD_THEMES: BoardTheme[] = [
  {
    id: "obsidian",
    name: "Obsidian",
    swatch: "#4ade80",
    isLight: false,
    canvas: "#050806",
    surface: "#0b100d",
    elevated: "#111915",
    border: "#1d2922",
    textPrimary: "#f4f7f5",
    textMuted: "#98a8a0",
    accent: "#4ade80",
    accentText: "#050806",
    frameStroke: "#1f2e26",
    grainLightRgba: "215, 232, 222",
    grainDarkRgba: "0, 0, 0",
  },
  {
    id: "slate",
    name: "Deep Slate",
    swatch: "#56d4ff",
    isLight: false,
    canvas: "#070b12",
    surface: "#0e1520",
    elevated: "#151f2e",
    border: "#223045",
    textPrimary: "#f1f5f9",
    textMuted: "#94a3b8",
    accent: "#56d4ff",
    accentText: "#070b12",
    frameStroke: "#24344d",
    grainLightRgba: "196, 224, 255",
    grainDarkRgba: "0, 0, 0",
  },
  {
    id: "graphite",
    name: "Warm Graphite",
    swatch: "#fbbf24",
    isLight: false,
    canvas: "#0e0c0a",
    surface: "#171411",
    elevated: "#211d18",
    border: "#302a23",
    textPrimary: "#f5f2ed",
    textMuted: "#a89f93",
    accent: "#fbbf24",
    accentText: "#0e0c0a",
    frameStroke: "#362f26",
    grainLightRgba: "245, 230, 200",
    grainDarkRgba: "0, 0, 0",
  },
  {
    id: "forest",
    name: "Classic Chalk",
    swatch: "#86efac",
    isLight: false,
    canvas: "#0b1a12",
    surface: "#11241a",
    elevated: "#173023",
    border: "#244735",
    textPrimary: "#f5f5ee",
    textMuted: "#a3b8ab",
    accent: "#86efac",
    accentText: "#0b1a12",
    frameStroke: "#2b523e",
    grainLightRgba: "238, 245, 235",
    grainDarkRgba: "2, 10, 6",
  },
  {
    id: "paper",
    name: "Warm Paper",
    swatch: "#f6f4ef",
    isLight: true,
    canvas: "#f6f4ef",
    surface: "#ffffff",
    elevated: "#eeebe3",
    border: "#d8d3c8",
    textPrimary: "#18181b",
    textMuted: "#57534e",
    accent: "#15803d",
    accentText: "#ffffff",
    frameStroke: "#cfc9bc",
    grainLightRgba: "255, 255, 255",
    grainDarkRgba: "40, 34, 24",
  },
];

export const THEME_STORAGE_KEY = "drawlel:theme";

export function getBoardTheme(id?: string | null): BoardTheme {
  return BOARD_THEMES.find((t) => t.id === id) ?? BOARD_THEMES[0];
}

export const OBSIDIAN_THEME = {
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
