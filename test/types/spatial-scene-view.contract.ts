import type {
  SpatialSceneRenderOptions
} from "../../src/ui/spatial/spatial_scene_view.js";

const options: SpatialSceneRenderOptions = { width: 640, height: 360, padding: 28 };
export type SpatialSceneViewContract = {
  width: typeof options.width;
  height: typeof options.height;
  padding: typeof options.padding;
};
