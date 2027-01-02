import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";
function close(a,e,l){const t=Math.max(1,Math.abs(e))*1e-6;assert.ok(Number.isFinite(a),l+" finite");assert.ok(Math.abs(a-e)<=t,l+": exp "+e+" got "+a);}
test("industrial_lubrication_viscosity", async()=>{const t=await loadTopic("industrial_lubrication_viscosity");const s=t.createSystem({sys:"SI"});close(s.mu, 32e-6*870, "mu");});
test("industrial_lubrication_bearing", async()=>{const t=await loadTopic("industrial_lubrication_bearing");const s=t.createSystem({sys:"SI"});close(s.p, 10000/(0.08*0.05), "p");});
test("industrial_lubrication_grades loads", async()=>{const t=await loadTopic("industrial_lubrication_grades");assert.ok(t.createSystem({sys:"SI"}));});
