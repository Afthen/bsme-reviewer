import { test } from "node:test";
import assert from "node:assert/strict";
import { withSeededRandom } from "./matrix_helpers.js";
import { generateProblem } from "@core/problem/problem_gen.js";
import { loadTopic } from "@topics/index.js";

const TOPICS = [
  "shafting_rigidity_deflection",
  "hvac_air_properties",
  "powerplant_design_diesel_cycle",
  "powerplant_design_solar_photovoltaic",
  "powerplant_design_actual_brayton"
];

test("100-problem scan", async () => {
  let unused = 0, multiUnit = 0, highSig = 0, boiler = 0, mismatch = 0;
  let si = 0, us = 0, mixed = 0;
  for (let i = 0; i < 100; i++) {
    const topicId = TOPICS[i % TOPICS.length];
    const topic = await loadTopic(topicId);
    const problem: any = withSeededRandom(i + 1, () => generateProblem(topic, () => 0, { statementSeed: i + 1, generationProfile: { disableFading: true } }));
    const sys = problem.systemMode || problem.system?.sys || "SI";
    if (sys === "SI") si++; else if (sys === "US") us++; else mixed++;
    for (const goal of problem.targets || []) {
      const askUnit = problem.varsDb?.[goal]?.unit || "";
      const fieldUnit = problem.system?._u?.[goal] || "";
      if (askUnit && fieldUnit && askUnit !== fieldUnit) mismatch++;
    }
    const stmt = problem.statement || "";
    if (/Assume the stated values are exact|This result governs/.test(stmt)) boiler++;
    const unitsByDimension = new Map<string, Set<string>>();
    for (const key of problem.givens || []) {
      const meta = problem.varsDb?.[key] || {};
      const dimension = meta.dimension || "";
      const unit = problem.system?._u?.[key] || "";
      if (!dimension || !unit) continue;
      const groupKey = dimension + (/^(Δ|delta)/.test(unit) ? ":delta" : "");
      const units = unitsByDimension.get(groupKey) || new Set<string>();
      units.add(unit);
      unitsByDimension.set(groupKey, units);
    }
    if ([...unitsByDimension.values()].some(units => units.size > 1)) multiUnit++;
    for (const match of stmt.matchAll(/= \$([^$]+)\$/g)) {
      const mantissa = match[1].split("\\times")[0].replace(/[{},]/g, "");
      for (const raw of mantissa.match(/\d+(?:\.\d+)?/g) || []) {
        let digits = raw.replace(".", "");
        if (!raw.includes(".")) digits = digits.replace(/0+$/, "");
        digits = digits.replace(/^0+/, "");
        if (digits.length > 3) highSig++;
      }
    }
  }
  console.log("unused", unused, "multiUnit", multiUnit, "highSig", highSig, "boiler", boiler, "mismatch", mismatch, "SI", si, "US", us, "MIXED", mixed);
  assert.equal(unused, 0);
  assert.equal(multiUnit, 0);
  assert.equal(highSig, 0);
  assert.equal(boiler, 0);
  assert.equal(mismatch, 0);
  assert.ok(si >= 25 && si <= 55, `SI ${si} outside 40/40/20 range`);
  assert.ok(us >= 25 && us <= 55, `US ${us} outside 40/40/20 range`);
  assert.ok(mixed >= 8 && mixed <= 32, `MIXED ${mixed} outside 40/40/20 range`);
});
