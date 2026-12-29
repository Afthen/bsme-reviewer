/**
 * Converter card: [value] [from] = [result] [to], with a factor-label train.
 * Fraction slots open the in-place unit dial.
 */
import { getUnitAtomBag } from "../../cas/units/index.js";
import { ENTRY_BY_ID, chipsFromUnit, composeUnit, buildConversion } from "../../core/physics/unit_catalog.js";
import { chipText } from "../../core/physics/unit_forms.js";
import { openUnitDial } from "./unit_dial_view.js";
import { createOcticon } from "../octicons.js";
import type { UnitChip, UnitRow, UnitSide, ConversionResult, RequiredUnitContract } from "../../core/physics/unit_catalog.js";
import type { UnitAtomBag } from "../../cas/units/definitions.js";
import type { UnitDialController } from "./unit_dial_view.js";

export interface UnitCardOptions { varKey?:string; title?:string; unit?:string; dimension?:string|null }
type UnitCardSide = "from" | "to";
declare global {
  interface Window {
    renderMathInElement?: (root:HTMLElement,options:{delimiters:Array<{left:string;right:string;display:boolean}>;throwOnError:boolean})=>void;
  }
}
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text?: string): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};
const cloneSide = (side: UnitSide): UnitSide => ({ num: side.num.map(c => ({ ...c })), den: side.den.map(c => ({ ...c })) });
const KEYS:ReadonlySet<string> = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", " "]);
function formatResult(value: number): string {
  if (!Number.isFinite(value)) return "#";
  if (value === 0) return "0";
  const abs = Math.abs(value);
  if (abs >= 1e6 || abs < 1e-3) return value.toExponential(5).replace(/\.?0+e/, "e").replace("e+", "e");
  return String(Number(value.toPrecision(6)));
}

export const UNIT_CONVERTER_DEFAULT_VALUE = 1;

export function openUnitCard({ varKey = "", title = "", unit = "", dimension = null }: UnitCardOptions = {}): void {
  document.getElementById("view-unit-card")?.remove?.();
  const initial = chipsFromUnit(unit, dimension) || { num: [], den: [] };
  const state: { from: UnitSide; to: UnitSide; value: number } = { from: cloneSide(initial), to: cloneSide(initial), value: UNIT_CONVERTER_DEFAULT_VALUE };
  const bagOf = (side: UnitSide):UnitAtomBag|null => {
    const composed = composeUnit(side);
    return composed === "dimless" ? null : getUnitAtomBag(composed);
  };
  const referenceBag = bagOf(initial);
  const contractFor = (side: UnitCardSide): RequiredUnitContract | null => side === "from"
    ? referenceBag
    : (bagOf(state.from)?.isUnknown ? null : bagOf(state.from));

  const overlay = el("div");
  overlay.id = "view-unit-card";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Unit converter");
  const wrap = el("div", "uc-wrap"), top = el("div", "uc-top");
  const back = el("button", "btn uc-back");
  back.type = "button";
  back.appendChild(createOcticon("arrow-left"));
  back.appendChild(el("span", "", "Back to Problem"));
  const heading = el("div", "uc-heading");
  heading.append(el("span", "uc-title", title || "Unit converter"));
  if (varKey) heading.append(el("span", "uc-var", varKey));
  top.append(back, heading);

  const card = el("div", "uc-card"), chain = el("div", "uc-chain");
  const valueInput = el("input", "uc-box uc-value");
  valueInput.type = "number"; valueInput.step = "any"; valueInput.value = String(state.value);
  valueInput.setAttribute("aria-label", "Value to convert");
  const fromEl = el("div", "uc-frac"), equals = el("span", "uc-eq", "=");
  const resultEl = el("output", "uc-box uc-result", "#");
  resultEl.setAttribute("aria-live", "polite");
  const toEl = el("div", "uc-frac"), swap = el("button", "btn uc-swap");
  swap.type = "button";
  swap.appendChild(createOcticon("arrow-switch"));
  swap.title = "Swap units";
  swap.setAttribute("aria-label", "Swap source and target units");
  chain.append(valueInput, fromEl, equals, resultEl, toEl, swap);
  const train = el("div", "uc-train-wrap");
  const tip = el("div", "uc-tip", "Scroll a unit for equivalent forms · Shift+scroll or swipe sideways for variants");
  card.append(chain, train, tip); wrap.append(top, card); overlay.appendChild(wrap);
  document.body.appendChild(overlay);

  let dial: UnitDialController | null = null;
  let closed = false;
  const previousFocus = typeof HTMLElement !== "undefined" && document.activeElement instanceof HTMLElement ? document.activeElement : null;
  function close(): void {
    if (closed) return;
    closed = true; dial?.close();
    document.removeEventListener("keydown", onKey);
    overlay.remove();
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  }
  function onKey(event: KeyboardEvent): void {
    if (event.key === "Escape" && !document.getElementById("view-unit-dial")) close();
  }
  document.addEventListener("keydown", onKey);
  overlay.addEventListener("click", (event: MouseEvent) => { if (event.target === overlay) close(); });
  back.addEventListener("click", close);

  function conversion(): ConversionResult {
    const from = composeUnit(state.from), to = composeUnit(state.to);
    if (from === "dimless" || to === "dimless") return { ok: false, reason: "Choose a unit in both boxes." };
    return buildConversion(from, to, state.value);
  }
  function renderResult(): void {
    const result = conversion();
    resultEl.textContent = result.ok ? formatResult(result.result) : "#";
    resultEl.classList.toggle("uc-invalid", !result.ok);
    train.replaceChildren();
    if (!result.ok) { train.appendChild(el("div", "uc-warn", result.reason)); return; }
    const math = el("div", "uc-train");
    math.innerHTML = `$$${result.lhsTex} = ${result.resultTex} \\, ${result.toTex}$$`;
    train.appendChild(math);
    if (!result.canonical) train.appendChild(el("div", "uc-warn", "This conversion uses a non-standard factor."));
    if (typeof window !== "undefined") {
      window.renderMathInElement?.(train, {
      delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }],
      throwOnError: false
      });
    }
  }
  function openDial(side: UnitCardSide, row: UnitRow, index: number | null, sticky = false): UnitDialController | null {
    if (dial || closed) return dial;
    const anchor = side === "from" ? fromEl : toEl;
    dial = openUnitDial({
      anchor, side: state[side], requiredContract: contractFor(side),
      focus: { row, index: index ?? 0 }, sticky,
      onChange: (next:UnitSide) => { state[side] = next; renderSide(side); renderResult(); },
      onClose: () => { dial = null; }
    });
    return dial;
  }
  function renderSide(side: UnitCardSide): void {
    const host = side === "from" ? fromEl : toEl;
    host.replaceChildren();
    const form = state[side], empty = !form.num.length && !form.den.length;
    const makeSlot = (row: UnitRow, index: number, chip: UnitChip | null): HTMLButtonElement => {
      const slot = el("button", `uc-slot${empty ? " uc-empty" : ""}`, empty || !chip ? "+" : chipText(chip));
      slot.type = "button"; slot.dataset.row = row; slot.dataset.index = empty ? "add" : String(index);
      slot.setAttribute("aria-label", empty || !chip ? "Choose a unit" : `Change ${ENTRY_BY_ID.get(chip.entryId)?.subtitle || chipText(chip)}`);
      if (chip && chip.power > 1) slot.appendChild(el("sup", "", String(chip.power)));
      slot.addEventListener("pointerdown", (event: PointerEvent) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        event.preventDefault();
        openDial(side, row, index)?.pointerDown(event, { row, index });
      });
      slot.addEventListener("wheel", (event: WheelEvent) => openDial(side, row, index)?.wheel(event, { row, index }), { passive: false });
      slot.addEventListener("keydown", (event: KeyboardEvent) => {
        if (!KEYS.has(event.key)) return;
        event.preventDefault(); event.stopPropagation();
        const active = openDial(side, row, index, true);
        if (event.key !== "Enter" && event.key !== " ") active?.key(event);
      });
      return slot;
    };
    const num = el("div", "uc-row"); num.dataset.row = "num";
    if (empty) num.appendChild(makeSlot("num", 0, null));
    else if (!form.num.length) num.appendChild(el("div", "uc-slot uc-static", "1"));
    else form.num.forEach((chip, index) => num.appendChild(makeSlot("num", index, chip)));
    host.appendChild(num);
    if (form.den.length) {
      host.appendChild(el("div", "uc-bar"));
      const den = el("div", "uc-row"); den.dataset.row = "den";
      form.den.forEach((chip, index) => den.appendChild(makeSlot("den", index, chip)));
      host.appendChild(den);
    }
  }
  function update(): void { renderSide("from"); renderSide("to"); renderResult(); }
  valueInput.addEventListener("input", ():void => {
    const number = Number(valueInput.value);
    if (valueInput.value.trim() !== "" && Number.isFinite(number)) { state.value = number; renderResult(); }
  });
  swap.addEventListener("click", ():void => { [state.from, state.to] = [state.to, state.from]; update(); });
  update();
}
