/**
 * Parametric simply-supported shaft-span geometry.
 * Physical bearing/load positions are generated from L=a+b in canonical mm.
 */
import { convertUnitValue } from "../../../../cas/units/index.js";
import { DIMENSIONS } from "../../../../core/physics/dimensions.js";
import { createPhysicalSpatialView } from "../../../../core/spatial/spatial_physical_view.js";
import { createSpatialCompositionFromComponents } from "../../../../core/spatial/spatial_component_factory.js";
import type {
  SpatialAnnotationInput,
  SpatialComponentInput
} from "../../../../core/spatial/spatial_component_factory.js";

interface ShaftBearingSpanSystem {
  readonly L?: number;
  readonly a?: number;
  readonly b?: number;
  readonly F_v?: number;
  readonly F?: number;
  readonly P?: number;
  readonly _u?: Readonly<Partial<Record<"L" | "a" | "b", string>>>;
}

const mm = (value: number | undefined, unit: string | undefined): number => {
  if (value === undefined) return Number.NaN;
  return convertUnitValue(value, unit || "mm", "mm", DIMENSIONS.LENGTH);
};

export function createShaftBearingSpanSpatialView(system: ShaftBearingSpanSystem = {}) {
  const L = mm(system.L, system._u?.L);
  const a = mm(system.a, system._u?.a);
  const b = mm(system.b, system._u?.b);
  const tolerance = Math.max(1e-6, Math.abs(L) * 1e-8);
  const loadSymbol = (["F_v", "F", "P"] as const).find(key => Number.isFinite(system[key])) || "P";
  if (![L, a, b].every(Number.isFinite) || L <= 0 || a <= 0 || b <= 0 || Math.abs(a + b - L) > tolerance) {
    throw new RangeError("Shaft-span diagram requires positive dimensions satisfying L = a + b.");
  }

  const bearingA = { x: 0, y: 0 };
  const loadPoint = { x: a, y: 0 };
  const bearingB = { x: L, y: 0 };
  const components = [
    { id: "shaft", kind: "shaft-span", visualClass: "spatial-beam", geometry: { kind: "line", from: bearingA, to: bearingB }, showLabel: false },
    { id: "support-a", kind: "bearing-support", visualClass: "spatial-support", geometry: { kind: "polygon", points: [
      { x: -24, y: -12 }, { x: 24, y: -12 }, { x: 0, y: -48 }
    ] }, showLabel: false },
    { id: "support-b", kind: "bearing-support", visualClass: "spatial-support", geometry: { kind: "polygon", points: [
      { x: L - 24, y: -12 }, { x: L + 24, y: -12 }, { x: L, y: -48 }
    ] }, showLabel: false },
    { id: "roller-b", kind: "bearing-roller", visualClass: "spatial-roller", geometry: { kind: "circle", center: { x: L, y: -58 }, radius: 7 }, showLabel: false },
    { id: "load", kind: "applied-load", visualClass: "spatial-load", geometry: { kind: "arrow", from: { x: a, y: 82 }, to: { x: a, y: 8 } }, showLabel: false }
  ] satisfies SpatialComponentInput[];
  const annotations = [
    { id: "dimension-a", kind: "dimension", from: bearingA, to: loadPoint, offset: -88, label: "a" },
    { id: "dimension-b", kind: "dimension", from: loadPoint, to: bearingB, offset: -88, label: "b" },
    { id: "dimension-L", kind: "dimension", from: bearingA, to: bearingB, offset: -150, label: "L" },
    { id: "bearing-A", kind: "label", text: "A", position: bearingA, offset: { x: -12, y: -18 }, anchor: "end" },
    { id: "bearing-B", kind: "label", text: "B", position: bearingB, offset: { x: 12, y: -18 }, anchor: "start" },
    { id: "load-label", kind: "label", text: loadSymbol, position: { x: a + 12, y: 90 }, anchor: "start" }
  ] satisfies SpatialAnnotationInput[];
  const composition = createSpatialCompositionFromComponents({
    id: "shaft-bearing-span",
    domainId: "machine-design.shaft-bearing-span",
    frame: { dimension: 2, coordinateSystem: "cartesian", unit: "mm", handedness: "right" },
    components,
    annotations
  });
  return createPhysicalSpatialView({
    id: "shaft-bearing-span",
    representationId: "machine-design.shaft-bearing-span",
    title: "Simply supported shaft span with a transverse point load",
    description: "The point load lies between bearings A and B. The bearing span is L, with distances a and b from the load to each bearing.",
    caption: "Planar schematic: span positions are proportional to the supplied dimensions; conventional bearing and load symbols are not to scale.",
    composition
  });
}


/** Legacy comparison oracle; the topic manifest selects only the recursive createSpatialView adapter. */
