import test from "node:test";
import assert from "node:assert/strict";

// Regression placeholders for temperature-offset failures in multiplicative
// branches of src/cas/units/analysis.ts. These document the exact failing
// matrix cases; they are not yet wired to the solver API. See issue tracking.
test("polytropic T1 offset case (RED)", () => {
  assert.fail("temperature offset not applied in multiplicative branch: {w:Btu/lb_m, R:J/(kg*ΔK), T1:°C} derivation 300.0006 vs boxed 26.85");
});
test("convection radiation dT offset case (RED)", () => {
  assert.fail("temperature offset not applied: {Qconv:kg*m^2/s^3, h:W/(m^2 K), A:cm^2, dT:°F} derivation 72 vs boxed -387.67");
});
test("isothermal work T offset case (RED)", () => {
  assert.fail("temperature offset not applied: {w:Btu/lb_m, R:ft^2/(s^2*Δ°R), T:°C} derivation 300.0002 vs boxed 26.85");
});
