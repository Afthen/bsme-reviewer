import type {
  ControlEngineeringDiagramModel,
  ControlEngineeringDiagramView,
  ControlEngineeringDiagramSource
} from "../../src/mcq/control_engineering/spatial_diagram.js";

declare const model: ControlEngineeringDiagramModel;
declare const view: ControlEngineeringDiagramView;
declare const source: ControlEngineeringDiagramSource;

const schemaVersion: 1 = model.schemaVersion;
const pages: readonly number[] = source.pages;
const nodeLabels: Readonly<Record<string, string>> = view.nodeLabels;
const layoutRouteCount: number = view.layout.routes.length;
const projectedEdges: readonly string[] = view.projection.edges?.map(edge => edge.id) ?? [];

export type ControlEngineeringSpatialDiagramContract = {
  schemaVersion: typeof schemaVersion;
  pages: typeof pages;
  nodeLabels: typeof nodeLabels;
  layoutRouteCount: typeof layoutRouteCount;
  projectedEdges: typeof projectedEdges;
};
