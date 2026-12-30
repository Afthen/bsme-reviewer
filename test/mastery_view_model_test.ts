import test from "node:test";
import assert from "node:assert/strict";
import {
  FLOW_MASTERY_CRITERION,
  FLOW_REVIEW_LIMIT
} from "@core/study/flow_state.js";
import { buildMasteryViewModel } from "@ui/mastery/mastery_view.js";

test("mastery view model reports per-topic state and trend from real mastery data", () => {
  const model = buildMasteryViewModel([
    { id: "shafts", title: "Shafts", mastery: 0.5, previousMastery: 0.4, hasEvidence: true, attempts: 3 },
    { id: "gears", title: "Gears", mastery: 0.9, previousMastery: 0.9, hasEvidence: true, attempts: 4 }
  ]);
  assert.equal(model.entries.length, 2);
  assert.equal(model.entries[0]?.id, "shafts");
  assert.equal(model.entries[0]?.state, "developing");
  assert.equal(model.entries[0]?.trend, "improving");
  assert.equal(model.entries[1]?.state, "higher");
  assert.equal(model.entries[1]?.trend, "stable");
  assert.equal(model.assessedCount, 2);
  assert.equal(model.masteredCount, 1);
});

test("mastery view model meaning line uses the real mastery criterion constant", () => {
  const model = buildMasteryViewModel([]);
  assert.match(model.meaningLine, new RegExp(`${Math.round(FLOW_MASTERY_CRITERION * 100)}%`));
  assert.equal(model.criterion, FLOW_MASTERY_CRITERION);
});

test("mastery view model orders weak spots worst first and caps them", () => {
  const topics = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((mastery, index) => ({
    id: `topic-${index}`,
    title: `Topic ${index}`,
    mastery,
    hasEvidence: true,
    attempts: 2
  }));
  const model = buildMasteryViewModel(topics);
  assert.equal(model.weakSpots.length, FLOW_REVIEW_LIMIT);
  const masteries = model.weakSpots.map(spot => spot.mastery);
  assert.deepEqual(masteries, [...masteries].sort((a, b) => a - b));
  assert.equal(model.weakSpots[0]?.id, "topic-0");
  for (const spot of model.weakSpots) {
    assert.match(spot.reason, /below the .* mastery criterion/);
  }
});

test("mastery view model empty state is honest", () => {
  const model = buildMasteryViewModel([]);
  assert.equal(model.isEmpty, true);
  assert.equal(model.entries.length, 0);
  assert.equal(model.weakSpots.length, 0);
  assert.equal(model.assessedCount, 0);
  assert.match(model.summary, /no selected topics/i);
});
