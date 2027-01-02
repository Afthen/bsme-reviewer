import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";
test("plant_safety topics load", async()=>{for(const id of ["plant_safety_hazards","plant_safety_controls","plant_safety_law"]){const t=await loadTopic(id);assert.ok(t.createSystem({sys:"SI"}), id);}});
