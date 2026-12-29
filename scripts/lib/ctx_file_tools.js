/**
 * READ and OUTLINE commands.
 * Owns safe path resolution, symbol lookup, source ranges, and source references.
 */
import fs from "node:fs";
import path from "node:path";
import { extractSymbols } from "@scripts/lib/symbols.js";
import { LIMITS, SEARCH_ROOTS, TEXT_EXT } from "@scripts/lib/ctx_limits.js";
import { fenced } from "@scripts/lib/ctx_text.js";
function sourceBlock(rel, header, lines, a, b, { complete = true, group = 0, notes = [] } = {}) {
    const noteLines = notes.length ? [`[${notes.join("; ")}]`] : [];
    const codeLines = lines.slice(a - 1, b).map((l, i) => `${a + i}: ${l}`);
    const body = [...noteLines, ...codeLines].join("\n");
    const text = fenced(header, body);
    const prefixOffset = 1 + noteLines.length;
    const sourceRefs = lines.slice(a - 1, b).map((raw, i) => ({
        rel,
        line: a + i,
        raw,
        complete,
        display: `${a + i}: ${raw}`,
        outputIndex: prefixOffset + i,
        group
    }));
    return { text, lines: b - a + 1 + noteLines.length, sourceRefs };
}
function resolveInRoot(root, rel) {
    const abs = path.resolve(root, rel);
    const r = path.relative(root, abs);
    return r.startsWith("..") || path.isAbsolute(r) ? null : abs;
}
function loadFile(root, rel) {
    const abs = resolveInRoot(root, rel);
    if (!abs)
        return { error: "path escapes repository root" };
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile())
        return { error: "file not found" };
    const text = fs.readFileSync(abs, "utf8").replace(/\r\n/g, "\n");
    const lines = text.split("\n");
    if (lines[lines.length - 1] === "")
        lines.pop();
    return { abs, text, lines };
}
function collectFiles(target, acc = []) {
    if (!fs.existsSync(target))
        return acc;
    const st = fs.statSync(target);
    if (st.isFile()) {
        if (TEXT_EXT.test(target))
            acc.push(target);
    }
    else if (st.isDirectory()) {
        for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
            if (entry.name === "node_modules" || entry.name.startsWith("."))
                continue;
            collectFiles(path.join(target, entry.name), acc);
        }
    }
    return acc;
}
const symbolsOf = (rel, text) => (rel.endsWith(".js") ? extractSymbols(text) : []);
function outlineRows(syms) {
    const shown = syms.slice(0, LIMITS.MAX_OUTLINE_ENTRIES);
    const rows = shown.map((s) => `${s.start}-${s.end}  ${s.exported ? "export" : "local"} ${s.kind} ${s.name}`);
    if (syms.length > shown.length)
        rows.push(`(+${syms.length - shown.length} more symbols; use GREP to locate them)`);
    return rows.length ? rows.join("\n") : "(no top-level symbols; use a line range)";
}
const errorBlock = (rel, msg) => ({
    text: fenced(`READ: ${rel} [ERROR]`, `[ERROR: ${msg}]`),
    lines: 1,
    cacheable: false
});
export function handleOutline(arg, { root }) {
    const f = loadFile(root, arg);
    if (f.error)
        return errorBlock(arg, f.error);
    const body = outlineRows(symbolsOf(arg, f.text));
    return { text: fenced(`OUTLINE: ${arg} (${f.lines.length} lines)`, body), lines: body.split("\n").length };
}
function refuse(rel, f, needed, remaining) {
    const body = outlineRows(symbolsOf(rel, f.text));
    return {
        text: fenced(`OUTLINE: ${rel} (${f.lines.length} lines) [SKIPPED]`, `[SKIPPED: would return ${needed} lines but only ${remaining} remain in this request's budget. ` +
            `Use READ ${rel}#symbol or a narrower range from the outline below.]\n\n` +
            body),
        lines: body.split("\n").length + 2,
        cacheable: false
    };
}
/** rel -> Set of top-level symbol names; built lazily so a miss costs one repo scan. */
const symbolHomeCache = new Map();
/** Repo-relative files that declare `name` at top level, excluding `excludeRel`. */
function findSymbolHomes(root, name, excludeRel) {
    const homes = [];
    for (const entry of SEARCH_ROOTS) {
        for (const abs of collectFiles(path.resolve(root, entry))) {
            if (!abs.endsWith(".js"))
                continue;
            const rel = path.relative(root, abs).split(path.sep).join("/");
            if (rel === excludeRel)
                continue;
            let names = symbolHomeCache.get(rel);
            if (!names) {
                const f = loadFile(root, rel);
                names = new Set((f.error ? [] : symbolsOf(rel, f.text)).map((s) => s.name));
                symbolHomeCache.set(rel, names);
            }
            if (names.has(name))
                homes.push(rel);
        }
    }
    return homes;
}
function readSymbols(rel, f, names, remaining, root = null) {
    const syms = symbolsOf(rel, f.text);
    const blocks = [];
    const picked = [];
    for (const name of names) {
        const hits = syms.filter((s) => s.name === name);
        if (hits.length > 0) {
            for (const s of hits)
                picked.push({ rel, f, s });
            continue;
        }
        // Imports and re-exports make the declaring file easy to guess wrong. When exactly one
        // other file declares the symbol, deliver it from there instead of costing a round trip.
        const homes = root ? findSymbolHomes(root, name, rel) : [];
        if (homes.length === 1) {
            const hf = loadFile(root, homes[0]);
            const homeHits = hf.error ? [] : symbolsOf(homes[0], hf.text).filter((s) => s.name === name);
            if (!hf.error && homeHits.length > 0) {
                blocks.push(fenced(`READ: ${rel}#${name} [REDIRECT]`, `[REDIRECT: not declared here; delivered from ${homes[0]}]`));
                for (const s of homeHits)
                    picked.push({ rel: homes[0], f: hf, s });
                continue;
            }
        }
        const near = syms.filter((s) => s.name.toLowerCase().includes(name.toLowerCase())).map((s) => s.name);
        const pool = near.length ? near : syms.slice(0, 30).map((s) => s.name);
        const homeHint = homes.length > 1 ? ` Declared in: ${homes.map((h) => `${h}#${name}`).join(", ")}.` : "";
        blocks.push(fenced(`READ: ${rel}#${name} [ERROR]`, `[ERROR: symbol not found.${homeHint} ${near.length ? "Similar" : "Available"}: ${pool.join(", ") || "(none)"}]`));
    }
    const invalidCount = blocks.length;
    const uniquePicked = [...new Map(picked.map((p) => [`${p.rel}:${p.s.name}:${p.s.start}:${p.s.end}`, p])).values()];
    const needed = uniquePicked.reduce((n, p) => n + (p.s.end - p.s.start + 1), 0);
    if (needed > remaining)
        return refuse(uniquePicked[0]?.rel || rel, uniquePicked[0]?.f || f, needed, remaining);
    const refs = [];
    let offset = blocks.reduce((n, block) => n + block.split("\n").length, 0);
    for (let i = 0; i < uniquePicked.length; i++) {
        const { rel: symRel, f: symFile, s } = uniquePicked[i];
        const block = sourceBlock(symRel, `READ: ${symRel}#${s.name} (lines ${s.start}-${s.end} of ${symFile.lines.length})`, symFile.lines, s.start, s.end, { group: i });
        refs.push(...block.sourceRefs.map((ref) => ({
            ...ref,
            outputIndex: ref.outputIndex + offset
        })));
        blocks.push(block.text);
        offset += block.text.split("\n").length;
    }
    return {
        text: blocks.join("\n"),
        lines: needed + invalidCount,
        sourceRefs: refs
    };
}
function snapRange(syms, a0, b0) {
    let a = a0;
    let b = b0;
    let growth = 0;
    const notes = [];
    for (const s of syms) {
        const size = s.end - s.start + 1;
        const cutsStart = a > s.start && a <= s.end;
        const cutsEnd = b >= s.start && b < s.end;
        if (!cutsStart && !cutsEnd)
            continue;
        if (size > LIMITS.SNAP_MAX) {
            notes.push(`range cuts through ${s.name} (${s.start}-${s.end}, ${size} lines; too large to snap, use READ #${s.name} for all of it)`);
            continue;
        }
        const added = (cutsStart ? a - s.start : 0) + (cutsEnd ? s.end - b : 0);
        if (growth + added > LIMITS.SNAP_GROWTH_MAX) {
            notes.push(`range cuts through ${s.name} (${s.start}-${s.end}, ${size} lines; snapping would add ${added} lines, over the ${LIMITS.SNAP_GROWTH_MAX}-line growth cap, so the exact range is kept; use READ #${s.name} for all of it)`);
            continue;
        }
        growth += added;
        if (cutsStart)
            a = s.start;
        if (cutsEnd)
            b = s.end;
        notes.push(`snapped to ${s.name} (${s.start}-${s.end})`);
    }
    return { a, b, notes };
}
export function handleRead(arg, { root, remaining }) {
    const m = arg.match(/^(.+?)(?:#([\w$]+(?:,[\w$]+)*)|:(-)?(\d+)(?:(-)(\d*))?)?$/);
    const rel = m[1].trim();
    const f = loadFile(root, rel);
    if (f.error)
        return errorBlock(rel, f.error);
    const N = f.lines.length;
    if (m[2])
        return readSymbols(rel, f, m[2].split(","), remaining, root);
    if (!m[4]) {
        if (N > LIMITS.FULL_READ_MAX) {
            const body = outlineRows(symbolsOf(rel, f.text));
            return {
                text: fenced(`OUTLINE: ${rel} (${N} lines) [SKIPPED]`, `[Bare READ skipped: file has ${N} lines, which exceeds ${LIMITS.FULL_READ_MAX}. ` +
                    `Request READ ${rel}#symbol or READ ${rel}:a-b using the outline below.]\n\n` +
                    body),
                lines: body.split("\n").length + 2,
                cacheable: false
            };
        }
        if (N > remaining)
            return refuse(rel, f, N, remaining);
        return sourceBlock(rel, `READ: ${rel} (${N} lines)`, f.lines, 1, N);
    }
    const notes = [];
    let a;
    let b;
    if (m[3]) {
        a = Math.max(1, N - Number(m[4]) + 1);
        b = N;
    }
    else {
        a = Math.max(1, Number(m[4]));
        b = m[5] ? (m[6] ? Number(m[6]) : N) : N;
    }
    if (a > N)
        return errorBlock(rel, `file has ${N} lines; requested start ${a}`);
    if (a > b)
        return errorBlock(rel, `invalid range ${a}-${b}`);
    if (b > N) {
        notes.push(`requested end ${b}, file has ${N} lines`);
        b = N;
    }
    const snapped = snapRange(symbolsOf(rel, f.text), a, b);
    if (snapped.a !== a || snapped.b !== b)
        notes.unshift(`requested ${a}-${b}`);
    notes.push(...snapped.notes);
    a = snapped.a;
    b = snapped.b;
    const needed = b - a + 1;
    if (needed > remaining)
        return refuse(rel, f, needed, remaining);
    return sourceBlock(rel, `READ: ${rel} (lines ${a}-${b} of ${N})`, f.lines, a, b, { notes });
}
export { collectFiles, resolveInRoot, loadFile };
