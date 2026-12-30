import test from "node:test";
import assert from "node:assert/strict";
import {
  FLOW_MASTERY_CRITERION
} from "@core/study/flow_state.js";
import { buildAtlasViewModel } from "@ui/atlas/atlas_view.js";

test("atlas view model groups topics by area and reports state from real mastery data", () => {
  const model = buildAtlasViewModel([
    { id: "shafts", title: "Shafts", subject: "Mechanics", mastery: 0.5, hasEvidence: true, attempts: 3 },
    { id: "gears", title: "Gears", subject: "Mechanics", mastery: 0.9, hasEvidence: true, attempts: 4 },
    { id: "fluids", title: "Fluids", subject: "Fluids", mastery: 0, hasEvidence: false, attempts: 0 }
  ]);
  assert.equal(model.groups.length, 2);
  assert.equal(model.groups[0]?.label, "Fluids");
  assert.equal(model.groups[1]?.topics.length, 2);
  assert.equal(model.topics.find(topic => topic.id === "shafts")?.state, "Developing");
  assert.equal(model.topics.find(topic => topic.id === "fluids")?.state, "Not assessed");
  assert.equal(model.isEmpty, false);
});

test("atlas view model current target and next action come from provided state", () => {
  const model = buildAtlasViewModel({
    topics: [{ id: "shafts", title: "Shafts", subject: "Mechanics", mastery: 0.5, hasEvidence: true, attempts: 3 }],
    currentTarget: "Study Shafts",
    currentTopic: "Shafts",
    nextAction: { kind: "start-short-session", label: "Start a short study session", detail: "detail", target: "start" }
  });
  assert.equal(model.currentTarget, "Study Shafts");
  assert.equal(model.currentTopic, "Shafts");
  assert.equal(model.nextAction.label, "Start a short study session");
});

test("atlas view model empty state is honest", () => {
  const model = buildAtlasViewModel([]);
  assert.equal(model.isEmpty, true);
  assert.equal(model.groups.length, 0);
  assert.equal(model.topics.length, 0);
  assert.match(model.summary, /No topics/);
});
