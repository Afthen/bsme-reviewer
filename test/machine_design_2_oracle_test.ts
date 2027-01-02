import test from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "@topics/index.js";

test("chain_drive worked answer", async () => {
  const topic = await loadTopic("belts_chains_chain_drive");
  const sys: any = topic.createSystem({});
  assert.ok(Math.abs(sys.v - 4.572) < 1e-6, `chain speed expected 4.572 got ${sys.v}`);
});

test("worm_gears_ratio worked answer", async () => {
  const topic = await loadTopic("worm_gears_ratio");
  const sys: any = topic.createSystem({});
  assert.ok(Math.abs(sys.m - 20) < 1e-6, `gear ratio expected 20 got ${sys.m}`);
});

test("rivets_shear worked answer", async () => {
  const topic = await loadTopic("rivets_shear");
  const sys: any = topic.createSystem({});
  assert.ok(Math.abs(sys.tau - 47.746) < 1e-2, `shear stress expected ~47.75 got ${sys.tau}`);
});

test("rivets_joint_terms worked answer", async () => {
  const topic = await loadTopic("rivets_joint_terms");
  const sys: any = topic.createSystem({});
  assert.ok(Math.abs(sys.eta - 0.75) < 1e-6, `efficiency expected 0.75 got ${sys.eta}`);
});

test("bearings_journal_pressure worked answer", async () => {
  const topic = await loadTopic("bearings_journal_pressure");
  const sys: any = topic.createSystem({});
  assert.ok(Math.abs(sys.pb - 2.6667) < 1e-3, `pressure expected ~2.667 got ${sys.pb}`);
});

test("belts_chains_belt_drive worked answer", async () => {
  const topic = await loadTopic("belts_chains_belt_drive");
  const sys: any = topic.createSystem({});
  assert.ok(Math.abs(sys.v - 15.708) < 1e-2, `belt speed expected ~15.708 got ${sys.v}`);
});

test("belts_chains_belt_length worked answer", async () => {
  const topic = await loadTopic("belts_chains_belt_length");
  const sys: any = topic.createSystem({});
  assert.ok(Number.isFinite(sys.L), `belt length finite got ${sys.L}`);
});

test("brakes_clutches_brake_torque worked answer", async () => {
  const topic = await loadTopic("brakes_clutches_brake_torque");
  const sys: any = topic.createSystem({});
  assert.ok(Number.isFinite(sys.T), `brake torque finite got ${sys.T}`);
});

test("brakes_clutches_clutch_torque worked answer", async () => {
  const topic = await loadTopic("brakes_clutches_clutch_torque");
  const sys: any = topic.createSystem({});
  assert.ok(Number.isFinite(sys.T), `clutch torque finite got ${sys.T}`);
});

test("brakes_clutches_heat worked answer", async () => {
  const topic = await loadTopic("brakes_clutches_heat");
  const sys: any = topic.createSystem({});
  assert.ok(Number.isFinite(sys.E), `energy finite got ${sys.E}`);
});

test("springs_helical_coil worked answer", async () => {
  const topic = await loadTopic("springs_helical_coil");
  const sys: any = topic.createSystem({});
  assert.ok(Math.abs(sys.K_w - 1.184) < 1e-2, `Wahl factor expected ~1.184 got ${sys.K_w}`);
});

test("rivets_bearing worked answer", async () => {
  const topic = await loadTopic("rivets_bearing");
  const sys: any = topic.createSystem({});
  assert.ok(Math.abs(sys.sigmab - 62.5) < 1e-1, `bearing stress expected ~62.5 got ${sys.sigmab}`);
});
