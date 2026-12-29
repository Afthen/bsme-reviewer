export interface StatePlotSpatialViewOptions {
  readonly id: string;
  readonly representationId: string;
  readonly title: string;
  readonly description: string;
  readonly caption?: string;
  readonly composition: Readonly<Record<string, unknown>>;
  readonly [key: string]: unknown;
}
export interface StatePlotSpatialView {
  readonly [key: string]: unknown;
}
export function createStatePlotSpatialView(options: StatePlotSpatialViewOptions): StatePlotSpatialView;
