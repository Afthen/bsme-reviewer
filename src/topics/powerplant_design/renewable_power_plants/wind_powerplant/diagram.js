/**
 * Legacy comparison oracle only. The topic manifest must select the recursive
 * spatial_composition.js adapter; this module is not a production render path.
 * Remove after Phase 6 final inventory acceptance replaces its comparison tests.
 */
/**
 * Wind-turbine energy-conversion schematic.
 * Rotor, drivetrain, generator, and electrical export are topology glyphs,
 * not dimensionally scaled equipment drawings.
 */
import { createSpatialModel } from "../../../../core/spatial_model.js";

export function createWindPowerSpatialModel(system = {}) {
  const points = [
    // Three parallel wind streams terminate at distinct points on the rotor's
    // upstream circumference, rather than converging on a blade or the hub.
    { id: "wind-in-1", type: "point", x: 0, y: 5.5 },
    { id: "wind-in-2", type: "point", x: 0, y: 4.5 },
    { id: "wind-in-3", type: "point", x: 0, y: 3.5 },
    { id: "wind-front-1", type: "point", x: 1.109, y: 5.5 },
    { id: "wind-front-2", type: "point", x: 0.9, y: 4.5 },
    { id: "wind-front-3", type: "point", x: 1.109, y: 3.5 },

    { id: "rotor-center", type: "point", x: 3.4, y: 4.5 },
    { id: "blade-top", type: "point", x: 3.4, y: 7 },
    { id: "blade-left", type: "point", x: 1.235, y: 3.25 },
    { id: "blade-right", type: "point", x: 5.565, y: 3.25 },

    { id: "nacelle-left-top", type: "point", x: 6, y: 5 },
    { id: "nacelle-right-top", type: "point", x: 9.2, y: 5 },
    { id: "nacelle-right-bottom", type: "point", x: 9.2, y: 4 },
    { id: "nacelle-left-bottom", type: "point", x: 6, y: 4 },
    { id: "drivetrain-input", type: "point", x: 6, y: 4.5 },
    { id: "drivetrain-output", type: "point", x: 9.2, y: 4.5 },

    { id: "tower-top", type: "point", x: 7.6, y: 4 },
    { id: "tower-bottom", type: "point", x: 7.6, y: 0.5 },
    { id: "base-left", type: "point", x: 6.7, y: 0.5 },
    { id: "base-right", type: "point", x: 8.5, y: 0.5 },

    { id: "generator-left-top", type: "point", x: 10.5, y: 5 },
    { id: "generator-right-top", type: "point", x: 12.5, y: 5 },
    { id: "generator-right-bottom", type: "point", x: 12.5, y: 4 },
    { id: "generator-left-bottom", type: "point", x: 10.5, y: 4 },
    { id: "generator-shaft-input", type: "point", x: 10.5, y: 4.5 },
    { id: "generator-shaft-output", type: "point", x: 12.5, y: 4.5 },
    { id: "grid", type: "point", x: 16.5, y: 4.5 },

    { id: "rotor-label", type: "point", x: 3.4, y: 7.35 },
    { id: "nacelle-label", type: "point", x: 7.6, y: 5.65 },
    { id: "generator-label", type: "point", x: 11.5, y: 5.65 },
    { id: "grid-label", type: "point", x: 16.5, y: 3.7 },
    { id: "wind-label", type: "point", x: 0, y: 6.3 }
  ];

  return createSpatialModel({
    id: "wind-turbine-energy-conversion",
    title: "Wind turbine energy-conversion schematic",
    description: "Parallel wind streams enter the rotor swept area. The rotor stands clear of the nacelle; its hub connects across a short visible shaft to the drivetrain. A mechanical shaft transfers power to the separate generator, which exports electricity to the grid.",
    coordinateSystem: { axis: "cartesian", unit: "process-layout", yDirection: "up" },
    entities: [
      ...points,
      { id: "rotor-disc", type: "circle", center: "rotor-center", radius: 2.5, className: "spatial-cycle-axis" },
      // Render inflow over the rotor outline so every arrowhead remains visible
      // at its circumference entry point.
      { id: "wind-1", type: "arrow", from: "wind-in-1", to: "wind-front-1", className: "spatial-flow-wind" },
      { id: "wind-2", type: "arrow", from: "wind-in-2", to: "wind-front-2", className: "spatial-flow-wind" },
      { id: "wind-3", type: "arrow", from: "wind-in-3", to: "wind-front-3", className: "spatial-flow-wind" },

      { id: "blade-1", type: "segment", from: "rotor-center", to: "blade-top", className: "spatial-shaft" },
      { id: "blade-2", type: "segment", from: "rotor-center", to: "blade-left", className: "spatial-shaft" },
      { id: "blade-3", type: "segment", from: "rotor-center", to: "blade-right", className: "spatial-shaft" },

      { id: "nacelle", type: "polygon", points: ["nacelle-left-top", "nacelle-right-top", "nacelle-right-bottom", "nacelle-left-bottom"], className: "spatial-equipment" },
      { id: "tower", type: "segment", from: "tower-top", to: "tower-bottom", className: "spatial-stack" },
      { id: "tower-base", type: "segment", from: "base-left", to: "base-right", className: "spatial-stack" },
      { id: "generator", type: "polygon", points: ["generator-left-top", "generator-right-top", "generator-right-bottom", "generator-left-bottom"], className: "spatial-equipment" },

      { id: "rotor-low-speed-shaft", type: "segment", from: "rotor-center", to: "drivetrain-input", className: "spatial-shaft spatial-rotor-drive-shaft" },
      { id: "shaft-power", type: "arrow", from: "drivetrain-output", to: "generator-shaft-input", className: "spatial-flow-power spatial-mechanical-transfer" },
      { id: "electric-export", type: "arrow", from: "generator-shaft-output", to: "grid", className: "spatial-flow-power spatial-electrical-export" },

      { id: "wind-name", type: "label", at: "wind-label", offset: [-0.2, -0.3], text: "Wind", anchor: "start" },
      { id: "rotor-name", type: "label", at: "rotor-label", offset: [0, 0], text: "Rotor", anchor: "middle" },
      { id: "nacelle-name", type: "label", at: "nacelle-label", offset: [0, 0], text: "Drivetrain", anchor: "middle", fontSize: 12 },
      { id: "generator-name", type: "label", at: "generator-label", offset: [0, 0], text: "Generator", anchor: "middle", fontSize: 12 },
      { id: "grid-name", type: "label", at: "grid-label", offset: [0, -0.8], text: "Grid", anchor: "end" }
    ],
    note: "Conceptual wind-energy conversion topology. Three wind streams enter the rotor in parallel. The rotor plane is separated from the nacelle and connected to the drivetrain by a visible low-speed shaft; a centered mechanical transfer drives the separate generator, which exports electricity to the grid. Equipment glyph proportions are schematic and not to scale."
  });
}
