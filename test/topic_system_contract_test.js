import { test } from "node:test";
import assert from "node:assert/strict";

import { loadTopic } from "../src/topics/index.js";
import { convertUnitValue } from "../src/cas/units/index.js";
import { withSeededRandom } from "./matrix_helpers.js";

// Keep pressure-vessel SI/US equivalence covered alongside the existing system contract.
const TOPIC_IDS = [
  "hvac_air_properties",
  "hvac_pure_outside_air",
  "hvac_mixed_air",
  "hvac_bypass_air",
  "powerplant_design_diesel_cycle",
  "powerplant_design_diesel_engine",
  "powerplant_design_diesel_heat_balance",
  "pv_thin_walled_cylinders",
  "pv_thin_walled_spheres"
];

test("SI-first topic generators project the same ground truth into SI and US", async () => {
  for (const topicId of TOPIC_IDS) {
    const topic = await loadTopic(topicId);
    assert.ok(topic, `Missing topic ${topicId}`);

    const si = withSeededRandom(1847, () => topic.createSystem({ sys: "SI" }));
    const us = withSeededRandom(1847, () => topic.createSystem({ sys: "US" }));

    assert.equal(si.sys, "SI", `${topicId} must identify SI output`);
    assert.equal(us.sys, "US", `${topicId} must identify US output`);

    for (const [key, meta] of Object.entries(topic.varsDb)) {
      if (meta.isAbstract || typeof si[key] !== "number" || typeof us[key] !== "number") continue;

      const siUnit = si._u?.[key] || meta.unit;
      const usUnit = us._u?.[key] || meta.unit;
      assert.ok(siUnit && usUnit, `${topicId}.${key} must expose both system units`);

      const usConvertedToSi = usUnit === siUnit
        ? us[key]
        : convertUnitValue(us[key], usUnit, siUnit, meta.dimension);
      const tolerance = Math.max(1e-9, Math.abs(si[key]) * 1e-9);
      assert.ok(
        Math.abs(usConvertedToSi - si[key]) <= tolerance,
        `${topicId}.${key} differs across systems: SI=${si[key]} ${siUnit}, US=${us[key]} ${usUnit}`
      );
    }
  }
});
