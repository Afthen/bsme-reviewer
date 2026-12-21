/**
 * Physically proportional axial-section geometry for a straight bevel-gear pair.
 * The recursive composition is derived from canonical topic-system values;
 * tooth profiles and 3D solids are intentionally not implied.
 */
import { convertUnitValue } from "../../../cas/units/index.js";
import { DIMENSIONS } from "../../../core/dimensions.js";
import { createPhysicalSpatialView } from "../../../core/spatial_physical_view.js";
import { createSpatialCompositionFromComponents } from "../../../core/spatial_component_factory.js";

const mm = (value, unit) => convertUnitValue(value, unit || "mm", "mm", DIMENSIONS.LENGTH);

export function createBevelGearSpatialView(system = {}) {
  const D1 = mm(system.D_P1, system._u?.D_P1);
  const D2 = mm(system.D_P2, system._u?.D_P2);
  const R = mm(system.R, system._u?.R);
  const b = mm(system.b, system._u?.b);
  const d1 = convertUnitValue(system.delta1, system._u?.delta1 || "deg", "rad");
  const d2 = convertUnitValue(system.delta2, system._u?.delta2 || "deg", "rad");
  const expectedR1 = D1 / (2 * Math.sin(d1));
  const expectedR2 = D2 / (2 * Math.sin(d2));
  const tolerance = Math.max(1e-7, Math.abs(R) * 1e-8);
  if (![D1, D2, R, b, d1, d2].every(Number.isFinite) ||
      D1 <= 0 || D2 <= 0 || R <= 0 || b <= 0 ||
      d1 <= 0 || d2 <= 0 || d1 >= Math.PI / 2 || d2 >= Math.PI / 2) {
    throw new RangeError("Bevel-gear pitch geometry requires finite positive diameters, cone distance, face width, and acute pitch-cone angles.");
  }
  if (b > R / 3 + tolerance) {
    throw new RangeError("Bevel-gear face width must satisfy b <= R/3.");
  }
  if (Math.abs(d1 + d2 - Math.PI / 2) > 1e-8) {
    throw new RangeError("Bevel-gear pitch-cone angles must sum to a right-angle shaft pair.");
  }
  if (Math.abs(R - expectedR1) > tolerance || Math.abs(R - expectedR2) > tolerance) {
    throw new RangeError("Bevel-gear cone distance must be consistent with both pitch diameters and pitch-cone angles.");
  }

  const inner = R - b;
  const outerPinion = { x: R * Math.cos(d1), y: R * Math.sin(d1) };
  const innerPinion = { x: inner * Math.cos(d1), y: inner * Math.sin(d1) };
  const outerGear = { x: R * Math.sin(d2), y: R * Math.cos(d2) };
  const innerGear = { x: inner * Math.sin(d2), y: inner * Math.cos(d2) };
  const apex = { x: 0, y: 0 };
  const pinionAxisEnd = { x: outerPinion.x, y: 0 };
  const gearAxisEnd = { x: 0, y: outerGear.y };
  const scale = Math.max(R, 1);

  const components = [
    { id: "pinion-axis", kind: "shaft-axis", visualClass: "spatial-centerline", geometry: { kind: "line", from: apex, to: pinionAxisEnd }, showLabel: false },
    { id: "gear-axis", kind: "shaft-axis", visualClass: "spatial-centerline", geometry: { kind: "line", from: apex, to: gearAxisEnd }, showLabel: false },
    { id: "outer-pinion-generator", kind: "pitch-generator", visualClass: "spatial-gear-pitch", geometry: { kind: "line", from: apex, to: outerPinion }, showLabel: false },
    { id: "inner-pinion-generator", kind: "pitch-generator", visualClass: "spatial-gear-pitch", geometry: { kind: "line", from: apex, to: innerPinion }, showLabel: false },
    { id: "face-width", kind: "face-width", visualClass: "spatial-dimension", geometry: { kind: "line", from: innerPinion, to: outerPinion }, showLabel: false },
    {
      id: "pinion-cone", kind: "pitch-cone", visualClass: "spatial-bevel-cone", label: "Pinion pitch cone",
      geometry: { kind: "polygon", points: [apex, pinionAxisEnd, outerPinion, innerPinion] }
    },
    {
      id: "gear-cone", kind: "pitch-cone", visualClass: "spatial-bevel-cone-secondary", label: "Gear pitch cone",
      geometry: { kind: "polygon", points: [apex, gearAxisEnd, outerGear, innerGear] }
    }
  ];
  const annotations = [
    { id: "pinion-angle", kind: "label", text: "δ₁", position: { x: scale * 0.3, y: scale * 0.06 } },
    { id: "gear-angle", kind: "label", text: "δ₂", position: { x: scale * 0.06, y: scale * 0.3 } },
    { id: "cone-apex", kind: "label", text: "O (apex)", position: { x: scale * 0.02, y: scale * 0.12 }, anchor: "start" },
    { id: "face-width", kind: "dimension", from: innerPinion, to: outerPinion, offset: scale * 0.04, label: "b" }
  ];
  const composition = createSpatialCompositionFromComponents({
    id: "straight-bevel-gear-pitch-cones",
    domainId: "machine-design.bevel-gear-pitch-cones",
    frame: { dimension: 2, coordinateSystem: "cartesian", unit: "mm", handedness: "right" },
    components,
    annotations
  });
  return createPhysicalSpatialView({
    id: "straight-bevel-gear-pitch-cones",
    representationId: "machine-design.bevel-gear-pitch-cones",
    title: "Straight bevel-gear pitch-cone axial section",
    description: "Two pitch cones share one apex and one rolling generator. The shaft axes intersect at 90 degrees; the pitch-cone angles sum to the shaft angle.",
    caption: "Axial-section pitch-cone schematic only: pitch geometry and face width are proportional to the generated dimensions; tooth profiles, bearings, shafts, and 3D solids are not shown.",
    composition
  });
}


/** Legacy comparison oracle; the topic manifest selects only the recursive createSpatialView adapter. */
