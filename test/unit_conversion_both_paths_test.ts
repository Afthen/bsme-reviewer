import test from "node:test";
import assert from "node:assert/strict";
import { valueToCoherentBase, convertUnitValue } from "@cas/units/definitions.js";

test("case 1: 2 degC in a product becomes 275.15 K, times 3", () => {
  const base = valueToCoherentBase(2, "°C", null);
  assert.ok(Math.abs(base - 275.15) < 1e-9);
  assert.ok(Math.abs(base * 3 - 825.45) < 1e-9);
});

test("case 2: 32 degF becomes 273.15 K", () => {
  assert.ok(Math.abs(valueToCoherentBase(32, "°F", null) - 273.15) < 1e-9);
});

test("case 3: 273.15 K to degF target applies the offset", () => {
  assert.ok(Math.abs(convertUnitValue(273.15, "K", "°F", null) - 32) < 1e-9);
});

test("case 4: 10 delta K converts as 10 K with no offset", () => {
  assert.equal(valueToCoherentBase(10, "ΔK", null), 10);
});

test("case 5: 180 deg becomes pi rad", () => {
  assert.ok(Math.abs(valueToCoherentBase(180, "deg", null) - Math.PI) < 1e-9);
});
