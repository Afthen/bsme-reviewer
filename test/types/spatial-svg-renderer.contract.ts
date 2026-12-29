import {
  createSpatialSvgRenderPlan,
  renderSpatialSvg,
  type SpatialSvgRenderInput,
  type SpatialSvgRenderPlan
} from "../../src/ui/spatial/spatial_svg_renderer.js";

declare const input: SpatialSvgRenderInput;
const plan: SpatialSvgRenderPlan = createSpatialSvgRenderPlan(input);
const projectionId: string = plan.projectionId;
const render = (document: Document): HTMLElement => renderSpatialSvg(input, { document });

export type SpatialSvgRendererContract = {
  plan: typeof plan;
  projectionId: typeof projectionId;
  render: typeof render;
};
