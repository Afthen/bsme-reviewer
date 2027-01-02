import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";
function close(a,e,l){const t=Math.max(1,Math.abs(e))*1e-6;assert.ok(Number.isFinite(a),l+" finite");assert.ok(Math.abs(a-e)<=t,l+": exp "+e+" got "+a);}
test("foundations_bearing_pressure", async()=>{const t=await loadTopic("foundations_bearing_pressure");const s=t.createSystem({sys:"SI"});close(s.p, 150000/2.5, "p");});
test("foundations_static loads", async()=>{const t=await loadTopic("foundations_static");assert.ok(t.createSystem({sys:"SI"}));});
