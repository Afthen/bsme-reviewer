import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { buildTopicBundleInventory } from "../scripts/topic_bundle_inventory.mjs";

const ROOT = process.cwd();
const inventory = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/topic-bundle-inventory.json"), "utf8"));
const bundleById = new Map(inventory.bundles.map(bundle => [bundle.id, bundle]));

test("full topic-bundle inventory matches the generated registry and current directory contents", () => {
  assert.deepEqual(inventory, buildTopicBundleInventory(ROOT));
});

test("all registry-backed topic bundles are classified into the five complete file shapes", () => {
  assert.equal(inventory.summary.totalBundles, 66);
  assert.equal(inventory.summary.distinctBundleShapes, 5);
  assert.equal(inventory.summary.unpairedJavaScriptEntryPoints, 37);
  assert.equal(inventory.summary.pairedTypeScriptEntryPoints, 29);
  assert.equal(inventory.summary.supportDirectories, 9);
  assert.deepEqual(inventory.shapeCounts, [
    { shapeId: "assumptions+index+relations+schema+system", count: 1 },
    { shapeId: "curriculum+index+relations+schema+spatial_composition+system", count: 1 },
    { shapeId: "diagram+index+relations+schema+system", count: 3 },
    { shapeId: "index+relations+schema+spatial_composition+system", count: 9 },
    { shapeId: "index+relations+schema+system", count: 52 }
  ]);
});

test("registry loader identifiers and import bindings are read from the generated AST", () => {
  const bushedPin = bundleById.get("couplings_flexible_bushed_pin");
  assert.equal(bushedPin.importSpecifier, "./machine_design/couplings/flexible/bushed_pin_coupling/index.js");
  assert.equal(bushedPin.exportName, "bushedPinCouplingTopic");

  const wind = bundleById.get("powerplant_design_wind_powerplant");
  assert.equal(wind.importSpecifier, "./powerplant_design/renewable_power_plants/wind_powerplant/index.js");
  assert.equal(wind.exportName, "windPowerTopic");
});


test("diagram, assumption, and curriculum bundle shapes retain distinct source ownership", () => {
  const diagrams = inventory.bundles.filter(bundle => bundle.capabilities.hasDiagram);
  assert.deepEqual(diagrams.map(bundle => [bundle.id, bundle.entrypointStatus]).sort((a, b) => a[0].localeCompare(b[0])), [
    ["bevel_gears", "typescript-source-with-javascript-output"],
    ["powerplant_design_diesel_cycle", "typescript-source-with-javascript-output"],
    ["shafting_rigidity_deflection", "unpaired-javascript-source"]
  ]);

  const coolingTower = bundleById.get("hvac_cooling_tower");
  assert.equal(coolingTower.entrypointStatus, "typescript-source-with-javascript-output");
  assert.ok(coolingTower.moduleStatuses.some(module =>
    module.name === "assumptions" && module.status === "typescript-source-with-javascript-output"
  ));

  const wind = bundleById.get("powerplant_design_wind_powerplant");
  assert.equal(wind.entrypointStatus, "unpaired-javascript-source");
  assert.ok(wind.moduleStatuses.some(module =>
    module.name === "curriculum" && module.status === "unpaired-javascript-source"
  ));
});

test("the inventory distinguishes paired sources, declarations, and non-entrypoint support", () => {
  const bushedPin = bundleById.get("couplings_flexible_bushed_pin");
  assert.ok(bushedPin.moduleStatuses.some(module =>
    module.name === "schema" && module.status === "typescript-source-with-javascript-output"
  ));

  const thickCylinder = bundleById.get("pv_thick_walled_cylinders");
  assert.ok(thickCylinder.moduleStatuses.some(module =>
    module.name === "spatial_composition" && module.status === "javascript-with-declaration"
  ));

  const wind = bundleById.get("powerplant_design_wind_powerplant");
  assert.equal(wind.capabilities.hasCurriculum, true);
  assert.equal(wind.capabilities.hasSpatialComposition, true);

  const coolingTower = bundleById.get("hvac_cooling_tower");
  assert.equal(coolingTower.capabilities.hasAssumptions, true);

  const bevelGears = bundleById.get("bevel_gears");
  assert.equal(bevelGears.capabilities.hasDiagram, true);

  const demandHierarchy = inventory.supportModules.find(module =>
    module.path === "src/topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy"
  );
  assert.ok(demandHierarchy);
  assert.ok(demandHierarchy.moduleStatuses.some(module => module.name === "model"));
});


test("all 29 TypeScript entrypoints expose an explicit and classified descriptor contract state", () => {
  assert.deepEqual(inventory.summary.typedEntryPointContractCounts, { sharedTopicDescriptor: 6, domainSpecific: 14, no-explicit-descriptor-contract: 9 });
  assert.equal(inventory.bundles.filter(bundle => bundle.entrypointContract.status !== "javascript-only").length, 29);
  assert.equal(inventory.bundles.filter(bundle => bundle.entrypointContract.status === "javascript-only").length, 37);
  assert.equal(bundleById.get("bevel_gears").entrypointContract.status, "shared-topic-descriptor");
  assert.equal(bundleById.get("hvac_cooling_tower").entrypointContract.typeName, "CoolingTowerTopicDefinition");
  assert.equal(bundleById.get("helical_gears").entrypointContract.status, "no-explicit-descriptor-contract");
  assert.equal(bundleById.get("couplings_flexible_bushed_pin").entrypointContract.status, "javascript-only");
});
