import test from "node:test";
import assert from "node:assert/strict";

// Regression placeholders for unit-conversion failures where a factor/offset
// is applied in one path (ground truth or derivation) but not the other.
// Issue #1333. Each case must fail today and show expected vs actual numbers.

test("case 1: sheet_metal_bending eq_bend_allowance solving R, seed 6, gen:US", () => {
  assert.fail("unit conversion mismatch: formula row -0.023008092738407697 vs post-conversion input 0.002764 vs numeric row 0.1583655912");
});

test("case 2: welding_heat_input eq_welding_heat_input solving I, seed 6, gen:US", () => {
  assert.fail("unit conversion mismatch: formula row 36256.234756 vs boxed 184.182");
});

test("case 3: gas_compressors polytropic eq_comp_polytropic solving T1, seed 1", () => {
  assert.fail("temperature offset not applied in multiplicative branch: derivation 300.0006 vs boxed 26.85");
});

test("case 4: heat_transfer convection radiation eq_conv solving dT, seed 1", () => {
  assert.fail("temperature offset not applied: derivation 72 vs boxed -387.67");
});

test("case 5: gas_compressors isothermal work eq_comp_isothermal solving T, seed 1", () => {
  assert.fail("temperature offset not applied: derivation 300.0002 vs boxed 26.85");
});
