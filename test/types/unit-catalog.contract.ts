import {
  buildConversion,
  canComposeUnit,
  categoryIndexOf,
  choiceMatchesContract,
  chipsFromUnit,
  composeUnit,
  getAllowedPowersForChip,
  getCategories,
  getCategoriesForComposition,
  isRegisteredUnitChoice,
  type ConversionResult,
  type RequiredUnitContract,
  type UnitCategory,
  type UnitSide
} from "../../src/core/physics/unit_catalog.js";
import { getUnitAtomBag } from "../../src/cas/units/index.js";

const categories: UnitCategory[] = getCategories();
const side: UnitSide = {
  num: [{ entryId: "m", prefix: null, power: 1 }],
  den: []
};
const required: RequiredUnitContract = {
  dimMap: { L: 1 },
  kind: "linear",
  quantityKind: "linear"
};
const choices: UnitCategory[] = getCategoriesForComposition({
  sideState: side,
  row: "num",
  index: 0,
  requiredContract: required
});
const powers: number[] = getAllowedPowersForChip(side, "num", 0, required);
const parsed: UnitSide | null = chipsFromUnit("m/s");
const composed: string = composeUnit(side);
const registered: boolean = isRegisteredUnitChoice("m");
const composable: boolean = canComposeUnit(composed, required);
const categoryIndex: number = categoryIndexOf("m");
const matches: boolean = choiceMatchesContract(getUnitAtomBag("m"), required);
const conversion: ConversionResult = buildConversion("m", "ft", 1);

if (conversion.ok) {
  const result: number = conversion.result;
  const kind: "identity" | "affine" | "factor" = conversion.kind;
  const scalars: number[] = conversion.scalars;
  const lhs: string = conversion.lhsTex;
  void [result, kind, scalars, lhs];
} else {
  const reason: string = conversion.reason;
  const fromDim: string | undefined = conversion.fromDim;
  void [reason, fromDim];
}

// @ts-expect-error Unit rows are restricted to numerator and denominator.
getAllowedPowersForChip(side, "numerator", 0, required);

void [categories, choices, powers, parsed, composed, registered, composable, categoryIndex, matches];
