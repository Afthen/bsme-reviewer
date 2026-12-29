/**
 * Full-screen XMB-style unit constellation. The pure dial model owns selection;
 * this view owns the centered presentation and input surface.
 */
import { createDialModel } from "@ui/unit/unit_dial_model.js";
import { chipText } from "@core/physics/unit_forms.js";
const TAP_PX = 6, CLOSE_DELAY = 360;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const el = (tag, cls = "", text) => {
    const node = document.createElement(tag);
    if (cls)
        node.className = cls;
    if (text !== undefined)
        node.textContent = text;
    return node;
};
function addChipText(parent, text, power = 1) {
    parent.appendChild(document.createTextNode(text));
    if (power > 1) {
        const sup = el("sup");
        sup.textContent = String(power);
        parent.appendChild(sup);
    }
}
let activeDialClose = null;
let activeDialDestroy = null;
const refFromTarget = (target) => {
    const slot = target instanceof Element ? target.closest("[data-row][data-index]") : null;
    if (!slot)
        return null;
    const row = slot.dataset.row;
    if (row !== "num" && row !== "den")
        return null;
    return { row, index: slot.dataset.index === "add" ? 0 : Number(slot.dataset.index) };
};
export function openUnitDial({ anchor, side, requiredContract = null, focus = { row: "num", index: 0 }, sticky = false, onChange, onClose }) {
    activeDialClose?.();
    activeDialDestroy?.();
    const reduced = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const model = createDialModel({ side, requiredContract, focus, reducedMotion: reduced });
    const formGap = Math.min(92, Math.max(64, window.innerHeight * 0.11));
    const optionGap = Math.min(58, Math.max(34, window.innerWidth * 0.13));
    const root = el("div", "ud-root");
    root.id = "view-unit-dial";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "Choose a unit form");
    root.tabIndex = -1;
    const scrim = el("div", "ud-scrim");
    const stage = el("div", "ud-stage");
    const hint = el("div", "ud-hint");
    hint.setAttribute("aria-label", "Keyboard shortcuts");
    const shortcuts = [
        { keys: ["↑", "↓"], label: "Forms" },
        { keys: ["←", "→"], label: "Unit variants" },
        { keys: ["Enter"], label: "Apply" },
        { keys: ["Esc"], label: "Close" }
    ];
    for (const shortcut of shortcuts) {
        const group = el("span", "ud-shortcut");
        for (const key of shortcut.keys)
            group.appendChild(el("kbd", "", key));
        group.appendChild(el("span", "", shortcut.label));
        hint.appendChild(group);
    }
    root.append(scrim, stage, hint);
    const previousFocus = typeof HTMLElement !== "undefined" && document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousBodyOverflow = document.body.style.overflow;
    const anchorVisibility = anchor.style.visibility;
    stage.style.transform = `translate(${window.innerWidth / 2}px, ${window.innerHeight / 2}px)`;
    anchor.style.visibility = "hidden";
    document.body.style.overflow = "hidden";
    document.body.appendChild(root);
    root.focus({ preventScroll: true });
    let formEls = [], optionEls = new Map(), slotEls = new Map();
    let reveal = 0, revealTarget = 1, raf = 0, lastFrame = 0;
    let lastInput = performance.now(), holdOpen = sticky, closing = false, destroyed = false;
    let pointer = null, wheelAxis = null, wheelAxisUntil = 0;
    function buildForms() {
        stage.replaceChildren();
        optionEls.clear();
        slotEls.clear();
        formEls = model.forms.map((form, i) => {
            const current = i === model.current;
            const fraction = el("div", `uc-frac ud-form${current ? " ud-current" : ""}`);
            const empty = !form.num.length && !form.den.length;
            const makeSlot = (row, index, chip) => {
                const slot = el("div", `uc-slot ud-slot${empty ? " uc-empty" : ""}`);
                slot.dataset.row = row;
                slot.dataset.index = empty ? "add" : String(index);
                slot.setAttribute("aria-hidden", "true");
                const sizer = el("span", "ud-sizer");
                const strip = current ? model.strip(row, index) : null;
                if (strip) {
                    const selectedOption = strip.options[strip.current];
                    if (selectedOption)
                        addChipText(sizer, selectedOption.text, selectedOption.power);
                    const options = strip.options.map(option => {
                        const item = el("span", "ud-opt");
                        addChipText(item, option.text, option.power);
                        slot.appendChild(item);
                        return item;
                    });
                    optionEls.set(`${row}:${index}`, options);
                    slotEls.set(`${row}:${index}`, slot);
                }
                else
                    addChipText(sizer, chip ? chipText(chip) : "+", chip ? chip.power : 1);
                slot.appendChild(sizer);
                return slot;
            };
            const num = el("div", "uc-row");
            num.dataset.row = "num";
            if (empty)
                num.appendChild(makeSlot("num", 0, null));
            else if (!form.num.length)
                num.appendChild(el("div", "uc-slot uc-static", "1"));
            else
                form.num.forEach((chip, index) => num.appendChild(makeSlot("num", index, chip)));
            fraction.appendChild(num);
            if (form.den.length) {
                fraction.appendChild(el("div", "uc-bar"));
                const den = el("div", "uc-row");
                den.dataset.row = "den";
                form.den.forEach((chip, index) => den.appendChild(makeSlot("den", index, chip)));
                fraction.appendChild(den);
            }
            stage.appendChild(fraction);
            return fraction;
        });
    }
    buildForms();
    function render() {
        const y = model.formPosition;
        formEls.forEach((fraction, index) => {
            const d = index - y, distance = Math.abs(d);
            fraction.style.display = distance > 1.25 ? "none" : "";
            if (distance <= 1.25) {
                fraction.style.transform = `translate(-50%, -50%) translateY(${d * formGap}px) scale(${1 - .12 * Math.min(distance, 1)})`;
                fraction.style.opacity = String(lerp(reveal, 1, clamp(1 - distance, 0, 1)) * clamp(1 - .78 * distance, 0, 1));
            }
        });
        const active = model.focus();
        for (const strip of model.strips()) {
            const key = `${strip.row}:${strip.index}`, options = optionEls.get(key);
            if (!options)
                continue;
            slotEls.get(key)?.classList.toggle("ud-focus", strip.row === active.row && strip.index === active.index);
            options.forEach((option, index) => {
                const offset = index - strip.model.x, near = clamp(1 - Math.abs(offset), 0, 1);
                option.style.display = Math.abs(offset) > 1.75 ? "none" : "";
                if (Math.abs(offset) <= 1.75) {
                    option.style.transform = `translate(-50%, -50%) translateX(${offset * optionGap}px) scale(${.82 + .18 * near})`;
                    option.style.opacity = String(lerp(reveal, 1, near) * clamp(1 - .78 * Math.abs(offset), 0, 1));
                }
            });
        }
        scrim.style.opacity = String(reveal * .98);
        hint.style.opacity = String(reveal * .9);
    }
    function destroy() {
        if (destroyed)
            return;
        destroyed = true;
        if (raf)
            cancelAnimationFrame(raf);
        document.removeEventListener("keydown", onKey, true);
        window.removeEventListener("resize", close);
        root.remove();
        anchor.style.visibility = anchorVisibility;
        document.body.style.overflow = previousBodyOverflow;
        if (activeDialDestroy === destroy)
            activeDialDestroy = null;
        if (previousFocus?.isConnected)
            previousFocus.focus({ preventScroll: true });
    }
    function close() {
        if (closing)
            return;
        closing = true;
        revealTarget = 0;
        root.style.pointerEvents = "none";
        model.finish();
        const next = model.commit();
        if (next)
            onChange?.(next);
        document.removeEventListener("keydown", onKey, true);
        window.removeEventListener("resize", close);
        onClose?.();
        if (activeDialClose === close)
            activeDialClose = null;
        ensureLoop();
    }
    function frame(now) {
        raf = 0;
        if (destroyed)
            return;
        const dt = Math.min((now - lastFrame) / 1000, .05);
        lastFrame = now;
        model.tick(dt);
        reveal = reduced ? revealTarget : clamp(reveal + clamp(revealTarget - reveal, -dt / .18, dt / .18), 0, 1);
        if (closing && reveal <= 0) {
            destroy();
            return;
        }
        if (!closing && !pointer && model.settled) {
            const next = model.commit();
            if (next) {
                onChange?.(next);
                buildForms();
            }
            else if (!holdOpen && now - lastInput > CLOSE_DELAY) {
                close();
                return;
            }
        }
        render();
        if (!model.settled || reveal !== revealTarget || pointer || closing || !holdOpen)
            ensureLoop();
    }
    function ensureLoop() {
        if (raf || destroyed)
            return;
        lastFrame = performance.now();
        raf = requestAnimationFrame(frame);
    }
    function touch() { lastInput = performance.now(); ensureLoop(); }
    function focusFrom(ref, y) {
        if (ref && model.strip(ref.row, ref.index)) {
            model.setFocus(ref.row, ref.index);
            return;
        }
        const currentForm = formEls[model.current];
        const rows = currentForm ? [...currentForm.querySelectorAll(".uc-row[data-row]")] : [];
        let nearest = null, distance = Infinity;
        for (const row of rows) {
            const box = row.getBoundingClientRect();
            const d = Math.abs((box.top + box.bottom) / 2 - y);
            if (d < distance) {
                distance = d;
                const value = row.dataset.row;
                nearest = value === "num" || value === "den" ? value : null;
            }
        }
        if (nearest)
            model.setFocus(nearest, model.focus().row === nearest ? model.focus().index : 0);
    }
    function pointerDown(event, ref = null) {
        if (closing || pointer)
            return;
        focusFrom(ref || refFromTarget(event.target), event.clientY);
        pointer = { id: event.pointerId, sx: event.clientX, sy: event.clientY, x: event.clientX, y: event.clientY, axis: null, strip: null };
        try {
            root.setPointerCapture(event.pointerId);
        }
        catch { /* capture may already be owned elsewhere */ }
        touch();
    }
    root.addEventListener("pointerdown", (event) => {
        if (!pointer && !closing)
            pointerDown(event);
    });
    root.addEventListener("pointermove", (event) => {
        if (!pointer || event.pointerId !== pointer.id)
            return;
        const events = event.getCoalescedEvents?.() || [event];
        for (const item of events) {
            if (!pointer.axis) {
                const dx = item.clientX - pointer.sx, dy = item.clientY - pointer.sy;
                if (Math.hypot(dx, dy) <= TAP_PX)
                    continue;
                pointer.axis = Math.abs(dx) > Math.abs(dy) ? "h" : "v";
                pointer.strip = pointer.axis === "h" ? model.strip(model.focus().row, model.focus().index) : null;
                pointer.x = pointer.sx;
                pointer.y = pointer.sy;
                holdOpen = false;
            }
            if (pointer.axis === "v")
                model.vertical.move(0, -(item.clientY - pointer.y) / formGap, item.timeStamp);
            else if (pointer.strip)
                pointer.strip.model.move(-(item.clientX - pointer.x) / optionGap, 0, item.timeStamp);
            pointer.x = item.clientX;
            pointer.y = item.clientY;
        }
        touch();
    });
    function release(event) {
        if (!pointer || event.pointerId !== pointer.id)
            return;
        const state = pointer;
        pointer = null;
        if (state.axis === "v")
            model.vertical.up(event.timeStamp);
        else if (state.strip)
            state.strip.model.up(event.timeStamp);
        else if (event.type === "pointerup") {
            const target = document.elementFromPoint(event.clientX, event.clientY);
            const form = target instanceof Element ? target.closest(".ud-form") : null;
            if (!form && holdOpen) {
                close();
                return;
            }
            const index = form ? formEls.indexOf(form) : -1;
            if (index >= 0 && index !== model.current)
                model.vertical.goTo(0, index);
            holdOpen = true;
        }
        touch();
    }
    root.addEventListener("pointerup", release);
    root.addEventListener("pointercancel", release);
    function wheel(event, ref = null) {
        event.preventDefault();
        if (closing)
            return;
        if (ref || refFromTarget(event.target))
            focusFrom(ref || refFromTarget(event.target), event.clientY);
        const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
        let dx = event.deltaX * multiplier, dy = event.deltaY * multiplier;
        if (event.shiftKey && !dx) {
            dx = dy;
            dy = 0;
        }
        const now = performance.now();
        if (!wheelAxis || now > wheelAxisUntil)
            wheelAxis = Math.abs(dx) > Math.abs(dy) ? "h" : "v";
        wheelAxisUntil = now + 220;
        if (wheelAxis === "h")
            model.strip(model.focus().row, model.focus().index)?.model.wheel(dx / optionGap, 0);
        else
            model.vertical.wheel(0, dy / formGap);
        holdOpen = false;
        touch();
    }
    root.addEventListener("wheel", (event) => wheel(event), { passive: false });
    function onKey(event) {
        const active = model.focus();
        if (event.key === "ArrowUp")
            model.vertical.key(0, -1);
        else if (event.key === "ArrowDown")
            model.vertical.key(0, 1);
        else if (event.key === "ArrowLeft")
            model.strip(active.row, active.index)?.model.key(-1, 0);
        else if (event.key === "ArrowRight")
            model.strip(active.row, active.index)?.model.key(1, 0);
        else if (event.key === "Tab")
            model.cycleFocus(event.shiftKey ? -1 : 1);
        else if (event.key === "Enter" || event.key === "Escape" || event.key === " ") {
            event.preventDefault();
            event.stopPropagation();
            close();
            return;
        }
        else
            return;
        event.preventDefault();
        event.stopPropagation();
        holdOpen = true;
        touch();
    }
    activeDialClose = close;
    activeDialDestroy = destroy;
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", close);
    root.addEventListener("click", (event) => { if (event.target === scrim)
        close(); });
    ensureLoop();
    render();
    return { close, pointerDown, wheel, key: onKey };
}
