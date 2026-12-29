import {
  DIMENSIONS,
  type DimensionKey,
  type DimensionLabel,
  type NumberFormatOptions,
  type ConstantDisplayMetadata,
  addSeparators,
  displayFloorOk,
  fmtSigFig,
  formatGivenValue,
  formatScientific,
  targetLabel
} from "../../src/core/physics/dimensions.js";

const key: DimensionKey = "LENGTH";
const label: DimensionLabel = DIMENSIONS[key];
const options: NumberFormatOptions = { scientific: true };
const constant: ConstantDisplayMetadata = { isConstant: true, unit: "m", display: "1.000" };
const formatted: string = fmtSigFig(1.2345, 4, true, options);
const scientific: string = formatScientific("1e-9", 6, true);
const given: string = formatGivenValue(1, constant, true, "m");
const labelText: string = targetLabel("Length", "L", "m", "\\mathrm{m}", "L");
const separated: string = addSeparators(1234567);
const floor: boolean = displayFloorOk(1);
void [label, formatted, scientific, given, labelText, separated, floor];

// @ts-expect-error Dimension keys are closed and case-sensitive.
const invalidKey: DimensionKey = "length";
// @ts-expect-error Scientific formatting is a boolean option.
const invalidOptions: NumberFormatOptions = { scientific: "yes" };
// @ts-expect-error Constant metadata must use a supported display value.
const invalidConstant: ConstantDisplayMetadata = { display: {} };
// @ts-expect-error Labels require a textual name and token.
targetLabel(42, "L", "m");
void [invalidKey, invalidOptions, invalidConstant];
