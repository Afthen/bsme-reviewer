/**
 * src/ui/unit/unit_click_view.js
 * Wires .interactive-unit spans (statement givens/goals and step headers) to the unit card.
 */
import { openUnitCard } from "@ui/unit/unit_card_view.js";
import { CONSTANTS_DB } from "@core/physics/constants_registry.js";
const isConstantKey = (key) => Object.prototype.hasOwnProperty.call(CONSTANTS_DB, key);
export function attachUnitClicks(problem, root = document) {
    const S = problem?.system || {};
    const varsDb = problem?.varsDb || {};
    root.querySelectorAll(".interactive-unit").forEach(el => {
        const varKey = el.dataset?.var;
        if (!varKey)
            return;
        el.addEventListener("click", (e) => {
            e.stopPropagation();
            const registered = isConstantKey(varKey) ? CONSTANTS_DB[varKey] : undefined;
            const meta = varsDb[varKey] || registered || {};
            openUnitCard({
                varKey,
                title: S._displayNames?.[varKey] || meta.name || varKey,
                unit: S._u?.[varKey] || meta.unit || "",
                dimension: meta.dimension || null
            });
        });
    });
}
