/**
 * src/ui/unit_click_view.js
 * Wires .interactive-unit spans (statement givens/goals and step headers) to the unit card.
 */

import { openUnitCard } from "./unit_card_view.js";
import { CONSTANTS_DB } from "../core/constants_registry.js";
import type { ConstantMetadata } from "../core/constants_registry.js";

export interface UnitClickSystem {
  _displayNames?: Record<string, string>;
  _u?: Record<string, string>;
}
export interface UnitClickVariable {
  unit?: string;
  dimension?: string | null;
  name?: string;
}
export interface UnitClickProblem {
  system?: UnitClickSystem;
  varsDb?: Record<string, UnitClickVariable>;
}
const constantRegistry = CONSTANTS_DB as Readonly<Record<string, ConstantMetadata>>;

export function attachUnitClicks(problem: UnitClickProblem | null | undefined): void {
  const S = problem?.system || {};
  const varsDb = problem?.varsDb || {};
  document.querySelectorAll<HTMLElement>(".interactive-unit").forEach(el => {
    const varKey = el.dataset?.var;
    if (!varKey) return;
    el.addEventListener("click", (e:MouseEvent) => {
      e.stopPropagation();
      const meta: UnitClickVariable = varsDb[varKey] || constantRegistry[varKey] || {};
      openUnitCard({
        varKey,
        title: S._displayNames?.[varKey] || meta.name || varKey,
        unit: S._u?.[varKey] || meta.unit || "",
        dimension: meta.dimension || null
      });
    });
  });
}
