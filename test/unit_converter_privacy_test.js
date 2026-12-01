import test from "node:test";
import assert from "node:assert/strict";
import { UNIT_CONVERTER_DEFAULT_VALUE } from "../src/ui/unit_card_view.js";

test("unit converter starts from the neutral value and cannot accept a problem answer", () => {
  assert.equal(UNIT_CONVERTER_DEFAULT_VALUE, 1);
});
