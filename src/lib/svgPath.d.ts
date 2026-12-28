export interface ParsedSubpath {
  points: Array<[number, number]>;
  closed: boolean;
}

export interface ParsedSvgPath {
  subpaths: ParsedSubpath[];
  errors: string[];
  commandCount: number;
}

export interface PathBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export function parseSvgPath(d: string): ParsedSvgPath;
export function getSvgPathBounds(d: string): PathBounds | null;
export function mapPointsToRect(
  points: Array<[number, number]>,
  viewBox: [number, number, number, number],
  targetRect: { x: number; y: number; width: number; height: number }
): Array<[number, number]>;
export function validateSvgPath(d: string): {
  valid: boolean;
  errors: string[];
  commandCount: number;
};
