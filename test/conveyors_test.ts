import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";
function close(a,e,l){const t=Math.max(1,Math.abs(e))*1e-6;assert.ok(Number.isFinite(a),l+" finite");assert.ok(Math.abs(a-e)<=t,l+": exp "+e+" got "+a);}
test("conveyors_belt_capacity", async()=>{const t=await loadTopic("conveyors_belt_capacity");const s=t.createSystem({sys:"SI"});close(s.Q, 3600*0.05*1.5*1.2, "Q");});
test("conveyors topics load", async()=>{for(const id of ["conveyors_types","conveyors_screw"]){const t=await loadTopic(id);assert.ok(t.createSystem({sys:"SI"}), id);}});
