import {
  chipText,
  getFormLadder,
  getSlotVariants,
  type UnitFormLadder,
  type UnitSlotVariants
} from "../../src/core/physics/unit_forms.js";
import type { RequiredUnitContract, UnitSide } from "../../src/core/physics/unit_catalog.js";

const side: UnitSide = { num: [], den: [] };
const contract: RequiredUnitContract | null = null;
const ladder: UnitFormLadder = getFormLadder({ side, requiredContract: contract });
const slots: UnitSlotVariants = getSlotVariants({ side, row: "num", index: null, requiredContract: contract });
const chipLabel: string = chipText({ entryId: "kg", prefix: null, power: 1 });

void [ladder, slots, chipLabel];
