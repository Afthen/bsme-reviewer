import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";
test("instrumentation topics load", async()=>{for(const id of ["instrumentation_transducers","instrumentation_control_loops"]){const t=await loadTopic(id);assert.ok(t.createSystem({sys:"SI"}), id);}});
