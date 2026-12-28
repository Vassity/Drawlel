import type { BoardVisualStyle, DrawlelElement } from "../src/lib/types.ts";

export interface SchematicInfo {
  id: string;
  name: string;
  category: string;
  bestFor: string;
  suggestedVisualStyle: BoardVisualStyle;
  optionalParams: string[];
}

export const SCHEMATIC_CATALOG: readonly SchematicInfo[];

export function buildSchematic(
  kind: string,
  options?: Record<string, unknown>
): {
  elements: DrawlelElement[];
  suggestedVisualStyle: BoardVisualStyle;
  notes: string;
};
