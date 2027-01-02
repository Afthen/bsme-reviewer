import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";
function close(a,e,l){const t=Math.max(1,Math.abs(e))*1e-6;assert.ok(Number.isFinite(a),l+" finite");assert.ok(Math.abs(a-e)<=t,l+": exp "+e+" got "+a);}
test("pollution_control_air_limits", async()=>{const t=await loadTopic("pollution_control_air_limits");const s=t.createSystem({sys:"SI"});close(s.C, 100*64/24.45, "C");close(s.E, (100*64/24.45)*1000/1e6, "E");});
test("pollution_control_water loads", async()=>{const t=await loadTopic("pollution_control_water");assert.ok(t.createSystem({sys:"SI"}));});
test("pollution_control_devices loads", async()=>{const t=await loadTopic("pollution_control_devices");assert.ok(t.createSystem({sys:"SI"}));});
