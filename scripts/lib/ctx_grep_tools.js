/**
 * GREP command: literal, regular-expression, and ranked fuzzy repository search.
 */
import fs from "node:fs";
import path from "node:path";
import { extractSymbols, findEnclosing } from "@scripts/lib/symbols.js";
import { fuzzyQueryTerms, fuzzyLineScore, mergeWindows } from "@scripts/lib/fuzzy_search.js";
import { collectFiles, resolveInRoot } from "@scripts/lib/ctx_file_tools.js";
import { LIMITS, SEARCH_ROOTS } from "@scripts/lib/ctx_limits.js";
import { clip, fenced } from "@scripts/lib/ctx_text.js";
export function parseGrepArgs(arg) {
    let rest = arg;
    let ctx = 0;
    let ci = false;
    let re = false;
    let fuzzy = false;
    for (;;) {
        let m = rest.match(/^-C\s*(\d+)\s+(.*)$/);
        if (m) {
            ctx = Math.min(Number(m[1]), LIMITS.MAX_GREP_CONTEXT);
            rest = m[2];
            continue;
        }
        m = rest.match(/^-i\s+(.*)$/);
        if (m) {
            ci = true;
            rest = m[1];
            continue;
        }
        m = rest.match(/^-E\s+(.*)$/);
        if (m) {
            re = true;
            rest = m[1];
            continue;
        }
        m = rest.match(/^-f\s+(.*)$/);
        if (m) {
            fuzzy = true;
            rest = m[1];
            continue;
        }
        break;
    }
    let scope = null;
    const at = rest.lastIndexOf(" @ ");
    if (at >= 0) {
        scope = rest.slice(at + 3).trim();
        rest = rest.slice(0, at);
    }
    return {
        ctx,
        ci,
        re,
        fuzzy,
        scope,
        term: rest.trim().replace(/^["']|["']$/g, "")
    };
}
export function handleGrep(arg, { root, remaining }) {
    const { ctx, ci, re, fuzzy, scope, term } = parseGrepArgs(arg);
    if (!term)
        return { text: "[ERROR: GREP needs a search term]\n", lines: 1, cacheable: false };
    if (fuzzy && re) {
        return { text: "[ERROR: GREP -f (fuzzy) and -E (regex) are mutually exclusive]\n", lines: 1, cacheable: false };
    }
    // file -> optional [a, b] line range; when scopes overlap, the first one wins
    const targets = new Map();
    if (scope) {
        for (const part of scope.split(",").map((p) => p.trim()).filter(Boolean)) {
            const sm = part.match(/^(.+?)(?::(\d+)-(\d+))?$/);
            const abs = resolveInRoot(root, sm[1]);
            if (!abs)
                return {
                    text: `[ERROR: scope ${sm[1]} escapes repository root]\n`,
                    lines: 1,
                    cacheable: false
                };
            if (!fs.existsSync(abs))
                return {
                    text: `[ERROR: scope ${sm[1]} not found]\n`,
                    lines: 1,
                    cacheable: false
                };
            const scopeRange = sm[2] ? [Number(sm[2]), Number(sm[3])] : null;
            for (const file of collectFiles(abs))
                if (!targets.has(file))
                    targets.set(file, scopeRange);
        }
    }
    else {
        for (const file of SEARCH_ROOTS.flatMap((r) => collectFiles(path.resolve(root, r))))
            targets.set(file, null);
    }
    const files = [...targets.keys()].sort();
    const byFile = new Map();
    let fuzzyHits = [];
    let total = 0;
    let shown = 0;
    if (fuzzy) {
        const terms = fuzzyQueryTerms(term);
        const ranked = [];
        for (const abs of files) {
            const range = targets.get(abs);
            const rel = path.relative(root, abs).replace(/\\/g, "/");
            const lines = fs.readFileSync(abs, "utf8").replace(/\r\n/g, "\n").split("\n");
            const lo = range ? Math.max(0, range[0] - 1) : 0;
            const hi = range ? Math.min(lines.length, range[1]) : lines.length;
            for (let i = lo; i < hi; i++) {
                const score = fuzzyLineScore(lines[i], terms, term);
                if (score > 0)
                    ranked.push({ rel, lines, index: i, score });
            }
        }
        ranked.sort((a, b) => {
            if (a.score !== b.score)
                return b.score - a.score;
            if (a.rel !== b.rel)
                return a.rel < b.rel ? -1 : 1;
            return a.index - b.index;
        });
        total = ranked.length;
        fuzzyHits = ranked.slice(0, LIMITS.MAX_GREP_HITS);
        shown = fuzzyHits.length;
    }
    else {
        let matches;
        if (re) {
            let rx;
            try {
                rx = new RegExp(term, ci ? "i" : "");
            }
            catch (e) {
                return { text: `[ERROR: invalid regex /${term}/: ${e.message}]\n`, lines: 1, cacheable: false };
            }
            matches = (line) => rx.test(line);
        }
        else {
            const needle = ci ? term.toLowerCase() : term;
            matches = (line) => (ci ? line.toLowerCase() : line).includes(needle);
        }
        for (const abs of files) {
            const range = targets.get(abs);
            const rel = path.relative(root, abs).replace(/\\/g, "/");
            const lines = fs.readFileSync(abs, "utf8").replace(/\r\n/g, "\n").split("\n");
            const lo = range ? Math.max(0, range[0] - 1) : 0;
            const hi = range ? Math.min(lines.length, range[1]) : lines.length;
            for (let i = lo; i < hi; i++) {
                if (!matches(lines[i]))
                    continue;
                total++;
                if (shown >= LIMITS.MAX_GREP_HITS)
                    continue;
                shown++;
                if (!byFile.has(rel))
                    byFile.set(rel, { lines, hits: [] });
                byFile.get(rel).hits.push(i);
            }
        }
    }
    const out = [];
    const sourceRefs = [];
    let truncated = false;
    if (fuzzy) {
        // Fuzzy hits are emitted in global score order. Context is local to each hit,
        // so source order in a file cannot accidentally override the ranking.
        for (let rankIndex = 0; rankIndex < fuzzyHits.length && !truncated; rankIndex++) {
            const hit = fuzzyHits[rankIndex];
            const syms = hit.rel.endsWith(".js") ? extractSymbols(hit.lines.join("\n")) : [];
            const lo = Math.max(0, hit.index - ctx);
            const hi = Math.min(hit.lines.length - 1, hit.index + ctx);
            if (ctx > 0 && out.length)
                out.push("--");
            for (let k = lo; k <= hi; k++) {
                if (out.length >= remaining) {
                    truncated = true;
                    break;
                }
                const isHit = k === hit.index;
                const sym = isHit ? findEnclosing(syms, k + 1) : null;
                const display = isHit
                    ? `${hit.rel}:${k + 1}${sym ? ` [${sym.name}]` : ""} [fuzzy #${rankIndex + 1} ${Math.round(hit.score * 100)}%]: ${clip(hit.lines[k].trim())}`
                    : `${hit.rel}-${k + 1}- ${clip(hit.lines[k].trim())}`;
                const outputIndex = out.length + 2;
                out.push(display);
                // Only hit lines enter the delivery ledger. A context line repeated before
                // its own ranked hit must not cause that later hit annotation to be removed.
                if (isHit)
                    sourceRefs.push({
                        rel: hit.rel,
                        line: k + 1,
                        raw: hit.lines[k],
                        complete: false,
                        display,
                        outputIndex,
                        group: rankIndex
                    });
            }
        }
    }
    else {
        for (const [rel, { lines, hits }] of byFile) {
            const syms = rel.endsWith(".js") ? extractSymbols(lines.join("\n")) : [];
            const hitSet = new Set(hits);
            const windows = mergeWindows(hits, ctx, lines.length);
            for (let w = 0; w < windows.length && !truncated; w++) {
                if (ctx > 0 && out.length)
                    out.push("--");
                for (let k = windows[w][0]; k <= windows[w][1]; k++) {
                    if (out.length >= remaining) {
                        truncated = true;
                        break;
                    }
                    const isHit = hitSet.has(k);
                    const sym = isHit ? findEnclosing(syms, k + 1) : null;
                    const display = isHit
                        ? `${rel}:${k + 1}${sym ? ` [${sym.name}]` : ""}: ${clip(lines[k].trim())}`
                        : `${rel}-${k + 1}- ${clip(lines[k].trim())}`;
                    const outputIndex = out.length + 2;
                    out.push(display);
                    sourceRefs.push({
                        rel,
                        line: k + 1,
                        raw: lines[k],
                        complete: false,
                        display,
                        outputIndex,
                        group: 0
                    });
                }
            }
            if (truncated)
                break;
        }
    }
    const where = scope ? `, scope ${scope}` : "";
    const cap = total > shown
        ? `, ${fuzzy ? "showing top" : "showing first"} ${shown}`
        : "";
    const mode = fuzzy ? " -f" : re ? " -E" : "";
    const trunc = truncated ? "\n[output truncated by line budget; narrow with @ path]" : "";
    return {
        text: fenced(`GREP${mode}: "${term}" (${total} matches${cap}${where})`, (out.join("\n") || "(no matches)") + trunc),
        lines: Math.max(1, out.length),
        sourceRefs
    };
}
