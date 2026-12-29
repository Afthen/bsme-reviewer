import { validateSpatialModel, projectSpatialModel, getSpatialBounds } from "../../core/spatial/spatial_model.js";
const NS = "http://www.w3.org/2000/svg";
let renderSequence = 0;
function safeId(value) { return String(value).replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 48) || "model"; }
function estimateTextWidth(text, size) {
    let units = 0;
    for (const ch of Array.from(String(text))) {
        if (/\p{Mark}/u.test(ch))
            continue;
        if (/[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\ufe10-\ufe6f\uff00-\uff60]/u.test(ch))
            units += 1;
        else if (/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/u.test(ch))
            units += .68;
        else
            units += .58;
    }
    return Math.max(size, units * size);
}
function el(tag, attrs = {}, text = null) { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs))
    if (v !== undefined && v !== null)
        n.setAttribute(k, String(v)); if (text !== null)
    n.textContent = String(text); return n; }
function line(svg, a, b, cls, attrs = {}) { svg.appendChild(el("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: cls, ...attrs })); }
function rect(text, x, y, size, anchor) { const w = estimateTextWidth(text, size), left = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2; return { left, right: left + w, top: y - size, bottom: y + size * .3 }; }
function overlaps(a, b) { return a.left < b.right + 4 && a.right + 4 > b.left && a.top < b.bottom + 4 && a.bottom + 4 > b.top; }
export function renderSpatialModel(model, options = {}) {
    validateSpatialModel(model);
    const availableWidth = typeof document !== "undefined" ? (document.documentElement?.clientWidth || 760) : 760;
    const padding = typeof options.padding === "number" && Number.isFinite(options.padding) ? options.padding : 28;
    const bounds = getSpatialBounds(model), aspect = bounds.width / bounds.height;
    const preferredHeight = typeof options.height === "number" && Number.isFinite(options.height) ? options.height : 340;
    const fittedWidth = aspect * (preferredHeight - 2 * padding) + 2 * padding;
    const width = typeof options.width === "number" && Number.isFinite(options.width) ? options.width : Math.max(1, Math.min(760, availableWidth - 48, fittedWidth));
    const height = typeof options.height === "number" && Number.isFinite(options.height) ? options.height : Math.max(120, Math.min(preferredHeight, (width - 2 * padding) / aspect + 2 * padding));
    const p = projectSpatialModel(model, { width, height, padding });
    const pts = new Map(model.entities.filter((entity) => entity.type === "point" && typeof entity.x === "number" && typeof entity.y === "number").map(entity => [entity.id, entity]));
    const point = (id) => { const resolved = pts.get(id); if (!resolved)
        throw new TypeError("Spatial scene references an unresolved point [" + id + "]."); return resolved; };
    const figure = document.createElement("figure");
    figure.className = "spatial-figure";
    figure.dataset.spatialModel = model.id;
    if (typeof options.width !== "number" || !Number.isFinite(options.width)) {
        figure.style.maxWidth = width + "px";
        figure.style.marginLeft = "auto";
        figure.style.marginRight = "auto";
    }
    const svg = el("svg", { class: "spatial-scene", viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": model.title || "Engineering spatial diagram", preserveAspectRatio: "xMidYMid meet" });
    svg.append(el("title", {}, model.title || "Engineering spatial diagram"));
    if (model.description)
        svg.append(el("desc", {}, model.description));
    const markerId = `spatial-arrow-${safeId(model.id)}-${++renderSequence}`;
    const defs = el("defs"), marker = el("marker", { id: markerId, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto-start-reverse" });
    marker.append(el("path", { d: "M 0 0 L 10 5 L 0 10 z", class: "spatial-arrowhead" }));
    defs.append(marker);
    svg.append(defs);
    const labels = [];
    for (const e of model.entities) {
        if (e.type === "point")
            continue;
        if (e.type === "label") {
            const pt = point(e.at);
            labels.push({ id: e.id, text: e.text, fontSize: e.fontSize ?? 13, anchor: e.anchor || "middle", base: p.toScreen(pt.x + (e.offset?.[0] ?? 0), pt.y + (e.offset?.[1] ?? 0)) });
            continue;
        }
        if (e.type === "segment" || e.type === "arrow") {
            const a = p.toScreen(point(e.from).x, point(e.from).y), b = p.toScreen(point(e.to).x, point(e.to).y);
            line(svg, a, b, e.className || (e.type === "arrow" ? "spatial-load" : "spatial-line"), e.type === "arrow" ? { "marker-end": `url(#${markerId})` } : {});
        }
        else if (e.type === "polygon") {
            const xy = e.points.map(id => { const q = point(id), s = p.toScreen(q.x, q.y); return `${s.x},${s.y}`; }).join(" ");
            svg.append(el("polygon", { points: xy, class: e.className || "spatial-polygon" }));
        }
        else if (e.type === "circle") {
            const q = point(e.center), s = p.toScreen(q.x, q.y);
            svg.append(el("circle", { cx: s.x, cy: s.y, r: e.radius * p.scale, class: e.className || "spatial-circle" }));
        }
        else if (e.type === "dimension") {
            const a = point(e.from), b = point(e.to), d = Math.hypot(b.x - a.x, b.y - a.y), ox = -(b.y - a.y) / d * (e.offset ?? 0), oy = (b.x - a.x) / d * (e.offset || 0);
            const sa = p.toScreen(a.x, a.y), sb = p.toScreen(b.x, b.y), da = p.toScreen(a.x + ox, a.y + oy), db = p.toScreen(b.x + ox, b.y + oy);
            line(svg, sa, da, "spatial-extension");
            line(svg, sb, db, "spatial-extension");
            line(svg, da, db, "spatial-dimension", { "marker-start": `url(#${markerId})`, "marker-end": `url(#${markerId})` });
            labels.push({ id: e.id + "-label", text: e.label, fontSize: 12, anchor: "middle", base: { x: (da.x + db.x) / 2, y: (da.y + db.y) / 2 - 5 } });
        }
    }
    const occupied = [];
    const offsets = [[0, 0], [0, -16], [0, 16], [18, 0], [-18, 0], [12, -12], [-12, -12], [12, 12], [-12, 12],
        [0, -32], [0, 32], [32, 0], [-32, 0], [24, -24], [-24, -24], [24, 24], [-24, 24],
        [0, -48], [0, 48], [48, 0], [-48, 0], [36, -36], [-36, -36], [36, 36], [-36, 36]];
    for (const label of labels) {
        let chosen = null;
        let box = null;
        for (const [dx, dy] of offsets) {
            const q = { x: label.base.x + dx, y: label.base.y + dy }, r = rect(label.text, q.x, q.y, label.fontSize, label.anchor);
            if (r.left >= 4 && r.right <= width - 4 && r.top >= 4 && r.bottom <= height - 4 && !occupied.some(x => overlaps(r, x))) {
                chosen = q;
                box = r;
                break;
            }
        }
        const warning = chosen === null;
        const position = chosen ?? label.base;
        const positionBox = box ?? rect(label.text, position.x, position.y, label.fontSize, label.anchor);
        occupied.push(positionBox);
        if (!warning && Math.hypot(position.x - label.base.x, position.y - label.base.y) > 2)
            line(svg, label.base, position, "spatial-label-leader", { "data-label-for": label.id });
        svg.append(el("text", { x: position.x, y: position.y, "text-anchor": label.anchor, class: "spatial-label", "font-size": label.fontSize, "data-spatial-label": label.id, "data-overlap-warning": warning ? "true" : null }, label.text));
    }
    figure.append(svg);
    if (model.note) {
        const caption = document.createElement("figcaption");
        caption.className = "spatial-caption";
        caption.textContent = model.note;
        figure.append(caption);
    }
    return figure;
}
