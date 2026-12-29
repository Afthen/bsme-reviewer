/**
 * src/ui/unit/unit_click_view.js
 * Wires .interactive-unit spans (statement givens/goals and step headers) to the unit card.
 */

import { openUnitCard } from "@ui/unit/unit_card_view.js";
import { CONSTANTS_DB } from "@core/physics/constants_registry.js";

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
const isConstantKey = (key:string):key is keyof typeof CONSTANTS_DB =>
  Object.prototype.hasOwnProperty.call(CONSTANTS_DB,key);

export function attachUnitClicks(problem: UnitClickProblem | null | undefined, root: ParentNode = document): void {
  const S = problem?.system || {};
  const varsDb = problem?.varsDb || {};
  root.querySelectorAll<HTMLElement>(".interactive-unit").forEach(el => {
    const varKey = el.dataset?.var;
    if (!varKey) return;
    el.addEventListener("click", (e:MouseEvent) => {
      e.stopPropagation();
      const registered = isConstantKey(varKey) ? CONSTANTS_DB[varKey] : undefined;
      const meta: UnitClickVariable = varsDb[varKey] || registered || {};
      openUnitCard({
        varKey,
        title: S._displayNames?.[varKey] || meta.name || varKey,
        unit: S._u?.[varKey] || meta.unit || "",
        dimension: meta.dimension || null
      });
    });
  });
}
