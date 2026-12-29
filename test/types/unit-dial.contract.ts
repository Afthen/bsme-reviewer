import { createXmbModel, type XmbModel } from "../../src/ui/xmb_model.js";
import {
  createDialModel,
  type UnitDialFocus,
  type UnitDialModel,
  type UnitDialModelOptions
} from "../../src/ui/unit/unit_dial_model.js";
import {
  openUnitDial,
  type UnitDialController,
  type UnitDialOptions
} from "../../src/ui/unit/unit_dial_view.js";
import { openUnitCard, type UnitCardOptions } from "../../src/ui/unit/unit_card_view.js";
import { attachUnitClicks, type UnitClickProblem } from "../../src/ui/unit/unit_click_view.js";
import type { UnitSide } from "../../src/core/physics/unit_catalog.js";

const side: UnitSide = { num: [], den: [] };
const focus: UnitDialFocus = { row: "num", index: 0 };
const modelOptions: UnitDialModelOptions = { side, focus };
const model: UnitDialModel = createDialModel(modelOptions);
const xmb: XmbModel = createXmbModel({ columns: [2, 3] });
const dialOptions: UnitDialOptions = { anchor: document.createElement("div"), side, focus };
function openDial(options: UnitDialOptions): UnitDialController { return openUnitDial(options); }
function openCard(options: UnitCardOptions): void { openUnitCard(options); }
function bindClicks(problem: UnitClickProblem): void { attachUnitClicks(problem); }

void [model, xmb, openDial, openCard, bindClicks];
