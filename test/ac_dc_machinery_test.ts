import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";
function close(a,e,l){const t=Math.max(1,Math.abs(e))*1e-6;assert.ok(Number.isFinite(a),l+" finite");assert.ok(Math.abs(a-e)<=t,l+": exp "+e+" got "+a);}
test("ac_dc_machinery_slip", async()=>{const t=await loadTopic("ac_dc_machinery_slip");const s=t.createSystem({sys:"SI"});close(s.ns, 120*60/4, "ns");close(s.s, (1800-1740)/1800, "s");});
test("ac_dc_machinery_dc_gen", async()=>{const t=await loadTopic("ac_dc_machinery_dc_gen");const s=t.createSystem({sys:"SI"});close(s.E, 220+50*0.2, "E");});
test("ac_dc_machinery_efficiency", async()=>{const t=await loadTopic("ac_dc_machinery_efficiency");const s=t.createSystem({sys:"SI"});close(s.eta, 10/11.2, "eta");});
