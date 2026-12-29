import type { ProjectedTopicSystem } from "../../../../core/knowledge/topic_system_projection.js";

export interface ThickCylinderOracle {
  readonly ri: number;
  readonly ro: number;
  readonly thickness: number;
  readonly unit: "mm";
}

export interface ThickCylinderSpatialView {
  readonly composition: unknown;
  readonly resolvedComposition: unknown;
  readonly projection: unknown;
  readonly layout: unknown;
  readonly oracle: ThickCylinderOracle;
}

export function deriveThickCylinderOracle(system: ProjectedTopicSystem): Readonly<ThickCylinderOracle>;
export function validateThickCylinderComposition(input: unknown, oracle: ThickCylinderOracle): true;
export function createThickWalledCylinderRecursiveSpatialView(
  system: ProjectedTopicSystem
): Readonly<ThickCylinderSpatialView>;
