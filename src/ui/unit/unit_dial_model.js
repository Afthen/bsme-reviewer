/**
 * Pure selection model for the in-place unit dial.
 * Vertical motion selects an equivalent registered decomposition; horizontal
 * motion selects a same-dimension registered variant for one fraction slot.
 */
import { createXmbModel } from "../xmb_model.js";
import { getFormLadder, getSlotVariants } from "../../core/physics/unit_forms.js";
const cloneSide = (side) => ({ num: side.num.map(c => ({ ...c })), den: side.den.map(c => ({ ...c })) });
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export function slotCounts(form) {
    if (!form.num.length && !form.den.length)
        return { num: 1, den: 0 };
    return { num: form.num.length, den: form.den.length };
}
export function createDialModel({ side, requiredContract = null, focus = { row: "num", index: 0 }, reducedMotion = false }) {
    let working = cloneSide(side);
    let ladder = getFormLadder({ side: working, requiredContract });
    let vertical = createXmbModel({ columns: [ladder.forms.length], col: 0, row: ladder.current, reducedMotion });
    let focusRow = focus.row === "den" ? "den" : "num";
    const focused = { num: 0, den: 0 };
    focused[focusRow] = Math.max(0, focus.index || 0);
    const strips = new Map();
    function rebuild(next) {
        working = cloneSide(next);
        ladder = getFormLadder({ side: working, requiredContract });
        vertical = createXmbModel({ columns: [ladder.forms.length], col: 0, row: ladder.current, reducedMotion });
        strips.clear();
        const counts = slotCounts(working), virtual = !working.num.length && !working.den.length;
        for (const row of ["num", "den"]) {
            for (let index = 0; index < counts[row]; index++) {
                const { options, current } = getSlotVariants({
                    side: working, row, index: virtual ? null : index, requiredContract
                });
                strips.set(`${row}:${index}`, {
                    row, index, options, current,
                    model: createXmbModel({ columns: options.map(() => 1), col: current, reducedMotion })
                });
            }
            focused[row] = clamp(focused[row], 0, Math.max(0, counts[row] - 1));
        }
        if (!counts[focusRow])
            focusRow = counts.num ? "num" : "den";
    }
    rebuild(working);
    const everyModel = () => [vertical, ...[...strips.values()].map(s => s.model)];
    const settled = () => everyModel().every(m => m.settled);
    function finish() {
        const v = vertical.selected();
        vertical.setCell(v.col, v.row);
        for (const s of strips.values()) {
            const selected = s.model.selected();
            s.model.setCell(selected.col, 0);
        }
    }
    function commit() {
        if (!settled())
            return null;
        const formIndex = vertical.selected().row;
        if (formIndex !== ladder.current) {
            const selectedForm = ladder.forms[formIndex];
            if (!selectedForm)
                return null;
            const next = cloneSide(selectedForm);
            rebuild(next);
            return cloneSide(working);
        }
        for (const s of strips.values()) {
            const col = s.model.selected().col;
            if (col !== s.current) {
                const selectedOption = s.options[col];
                if (!selectedOption)
                    continue;
                const next = cloneSide(selectedOption.side);
                rebuild(next);
                return cloneSide(working);
            }
        }
        return null;
    }
    return {
        get side() { return cloneSide(working); },
        get forms() { return ladder.forms; },
        get current() { return ladder.current; },
        get vertical() { return vertical; },
        get formPosition() { return vertical.ys[0] ?? 0; },
        get settled() { return settled(); },
        strips: () => [...strips.values()],
        strip: (row, index) => strips.get(`${row}:${index}`) || null,
        focus: () => ({ row: focusRow, index: focused[focusRow] }),
        setFocus(row, index) {
            const counts = slotCounts(working);
            if (!counts[row])
                return;
            focusRow = row;
            focused[row] = clamp(index, 0, counts[row] - 1);
        },
        cycleFocus(step) {
            const counts = slotCounts(working), order = [];
            for (const row of ["num", "den"])
                for (let i = 0; i < counts[row]; i++)
                    order.push({ row, index: i });
            if (!order.length)
                return;
            const at = Math.max(0, order.findIndex(s => s.row === focusRow && s.index === focused[focusRow]));
            const next = order[(at + step + order.length) % order.length];
            if (!next)
                return;
            focusRow = next.row;
            focused[next.row] = next.index;
        },
        tick: (dt) => everyModel().forEach(m => m.tick(dt)),
        finish,
        commit
    };
}
