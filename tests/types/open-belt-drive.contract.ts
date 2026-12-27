import type {
  OpenBeltOracle,
  OpenBeltOracleInput,
  OpenBeltSpatialView
} from "../../src/spatial_extensions/open_belt_drive.js";

const input: OpenBeltOracleInput = {
  driverPitchDiameter: 120,
  drivenPitchDiameter: 240,
  centerDistance: 500
};
declare const oracle: OpenBeltOracle;
declare const view: OpenBeltSpatialView;

const ratio: number = oracle.speedRatio;
const pitchLength: number = view.oracle.approximatePitchLength;
const projectionId: string = view.projection.id;
const routeCount: number = view.layout.routes.length;

export type OpenBeltSpatialContract = {
  input: typeof input;
  ratio: typeof ratio;
  pitchLength: typeof pitchLength;
  projectionId: typeof projectionId;
  routeCount: typeof routeCount;
};
