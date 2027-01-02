import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";
test("processes_unit_operations loads", async()=>{const t=await loadTopic("processes_unit_operations");assert.ok(t.createSystem({sys:"SI"}));});
