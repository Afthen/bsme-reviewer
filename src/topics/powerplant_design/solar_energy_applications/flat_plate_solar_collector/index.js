/**
 * Canonical leaf for flat-plate solar-thermal collection and surface radiation.
 * The quantitative system is an illustrative model with explicitly synthetic inputs;
 * it is not an authenticated lecture example or measured collector-performance dataset.
 */
import { FLAT_PLATE_SOLAR_VARS_DB } from "@topics/powerplant_design/solar_energy_applications/flat_plate_solar_collector/schema.js";
import { FLAT_PLATE_SOLAR_RELATIONS } from "@topics/powerplant_design/solar_energy_applications/flat_plate_solar_collector/relations.js";
import { createFlatPlateSolarSystem } from "@topics/powerplant_design/solar_energy_applications/flat_plate_solar_collector/system.js";
export const flatPlateSolarCollectorTopic = Object.freeze({
    id: "powerplant_design_flat_plate_solar_collector",
    title: "Flat-Plate Solar Collector",
    subject: "Powerplant Design",
    category: "Solar Energy Applications",
    categoryPath: Object.freeze(["Solar Energy Applications"]),
    noun: "synthetic illustrative model of a flat-plate solar-thermal collector and absorber surface",
    concepts: Object.freeze([
        "Heliochemical, heliothermal, and helioelectrical conversion",
        "Thermosyphon solar water heating by natural convection",
        "Active closed-loop solar water heating with pump, antifreeze, and heat exchanger",
        "Unglazed, single-glazed, and double-glazed collector construction and performance",
        "Trombe walls and passive building solar design",
        "Direct and diffuse solar heat gain through windows",
        "Concentrating collectors and heliostats as indirect solar-thermal electricity context"
    ]),
    varsDb: FLAT_PLATE_SOLAR_VARS_DB,
    equations: FLAT_PLATE_SOLAR_RELATIONS,
    createSystem: createFlatPlateSolarSystem
});
