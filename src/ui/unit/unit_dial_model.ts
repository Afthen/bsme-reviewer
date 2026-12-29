/**
 * Pure selection model for the in-place unit dial.
 * Vertical motion selects an equivalent registered decomposition; horizontal
 * motion selects a same-dimension registered variant for one fraction slot.
 */
import { createXmbModel } from "../xmb_model.js";
import { getFormLadder, getSlotVariants } from "../../core/physics/unit_forms.js";
import type { UnitFormLadder, UnitSlotVariant } from "../../core/physics/unit_forms.js";
import type { RequiredUnitContract, UnitRow, UnitSide } from "../../core/physics/unit_catalog.js";
import type { XmbModel } from "../xmb_model.js";

const cloneSide = (side: UnitSide): UnitSide => ({ num: side.num.map(c => ({ ...c })), den: side.den.map(c => ({ ...c })) });
export interface UnitDialFocus { row: UnitRow; index: number; }
export interface UnitDialModelOptions { side: UnitSide; requiredContract?: RequiredUnitContract | null; focus?: Partial<UnitDialFocus>; reducedMotion?: boolean; }
export interface UnitDialStrip { row: UnitRow; index: number; options: UnitSlotVariant[]; current: number; model: XmbModel; }
export interface UnitDialModel {
  readonly side: UnitSide;
  readonly forms: UnitSide[];
  readonly current: number;
  readonly vertical: XmbModel;
  readonly formPosition: number;
  readonly settled: boolean;
  strips(): UnitDialStrip[];
  strip(row: UnitRow, index: number): UnitDialStrip | null;
  focus(): UnitDialFocus;
  setFocus(row: UnitRow, index: number): void;
  cycleFocus(step: number): void;
  tick(dt: number): void;
  finish(): void;
  commit(): UnitSide | null;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function slotCounts(form: UnitSide): { num: number; den: number } {
  if (!form.num.length && !form.den.length) return { num: 1, den: 0 };
  return { num: form.num.length, den: form.den.length };
}

export function createDialModel({ side, requiredContract = null, focus = { row: "num", index: 0 }, reducedMotion = false }: UnitDialModelOptions): UnitDialModel {
  let working = cloneSide(side);
  let ladder: UnitFormLadder = getFormLadder({ side: working, requiredContract });
  let vertical: XmbModel = createXmbModel({ columns: [ladder.forms.length], col: 0, row: ladder.current, reducedMotion });
  let focusRow: UnitRow = focus.row === "den" ? "den" : "num";
  const focused: Record<UnitRow, number> = { num: 0, den: 0 };
  focused[focusRow] = Math.max(0, focus.index || 0);
  const strips = new Map<string, UnitDialStrip>();

  function rebuild(next: UnitSide): void {
    working = cloneSide(next);
    ladder = getFormLadder({ side: working, requiredContract });
    vertical = createXmbModel({ columns: [ladder.forms.length], col: 0, row: ladder.current, reducedMotion });
    strips.clear();
    const counts = slotCounts(working), virtual = !working.num.length && !working.den.length;
    for (const row of ["num", "den"] as const) {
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
    if (!counts[focusRow]) focusRow = counts.num ? "num" : "den";
  }
  rebuild(working);

  const everyModel = (): XmbModel[] => [vertical, ...[...strips.values()].map(s => s.model)];
  const settled = (): boolean => everyModel().every(m => m.settled);
  function finish(): void {
    const v = vertical.selected();
    vertical.setCell(v.col, v.row);
    for (const s of strips.values()) {
      const selected = s.model.selected();
      s.model.setCell(selected.col, 0);
    }
  }
  function commit(): UnitSide | null {
    if (!settled()) return null;
    const formIndex = vertical.selected().row;
    if (formIndex !== ladder.current) {
      const selectedForm = ladder.forms[formIndex];
      if (!selectedForm) return null;
      const next = cloneSide(selectedForm);
      rebuild(next);
      return cloneSide(working);
    }
    for (const s of strips.values()) {
      const col = s.model.selected().col;
      if (col !== s.current) {
        const selectedOption = s.options[col];
        if (!selectedOption) continue;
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
    strips: (): UnitDialStrip[] => [...strips.values()],
    strip: (row: UnitRow, index: number): UnitDialStrip | null => strips.get(`${row}:${index}`) || null,
    focus: (): UnitDialFocus => ({ row: focusRow, index: focused[focusRow] }),
    setFocus(row: UnitRow, index: number) {
      const counts = slotCounts(working);
      if (!counts[row]) return;
      focusRow = row;
      focused[row] = clamp(index, 0, counts[row] - 1);
    },
    cycleFocus(step: number) {
      const counts = slotCounts(working), order: UnitDialFocus[] = [];
      for (const row of ["num", "den"] as const) for (let i = 0; i < counts[row]; i++) order.push({ row, index: i });
      if (!order.length) return;
      const at = Math.max(0, order.findIndex(s => s.row === focusRow && s.index === focused[focusRow]));
      const next = order[(at + step + order.length) % order.length];
      if (!next) return;
      focusRow = next.row;
      focused[next.row] = next.index;
    },
    tick: (dt: number) => everyModel().forEach(m => m.tick(dt)),
    finish,
    commit
  };
}
