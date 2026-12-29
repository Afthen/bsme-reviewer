/**
 * test/ctx_test.js
 * Regression tests for scripts/dev/fulfill_ctx.js and scripts/lib/symbols.js:
 * symbol extraction, symbol-addressed READ, range snapping, out-of-range
 * feedback, budget enforcement, large-file outlining, and GREP context.
 */
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { extractSymbols } from "../scripts/lib/symbols.js";
import { fulfill, LIMITS, parseDirectives } from "../scripts/dev/fulfill_ctx.js";
import { BASE_UNITS } from "../src/cas/units/index.js";
import { COUPLED_VARIABLE_GROUPS } from "../src/core/physics/unit_sampler.js";
import { summarizeMatrixFailures } from "../scripts/lib/ctx_tools.js";
const SAMPLE = [
    "/** header */",
    "import x from 'y';",
    "",
    "// adds",
    "export function add(a, b) {",
    "  const s = \"}\";",
    "  const r = /[\"'}]/g;",
    "  return `${a}{` + b;",
    "}",
    "",
    "export const K = [",
    "  1,",
    "  2",
    "];",
    "",
    "async function later() {",
    "  return 1;",
    "}"
].join("\n");
function bigSource() {
    const out = [];
    for (let k = 0; k < 3; k++) {
        out.push(`export function f${k}() {`);
        for (let i = 0; i < 260; i++)
            out.push("  // pad");
        out.push("}");
    }
    return out.join("\n");
}
// One 100-line symbol (below SNAP_MAX) followed by a one-line symbol.
function midSource() {
    const out = ["export function mid() {"];
    for (let i = 0; i < 98; i++)
        out.push(`  // pad ${i}`);
    out.push("}", "export const tail = 1;");
    return out.join("\n");
}
describe("symbols.extractSymbols", () => {
    test("exact ranges despite braces in strings, regex, and templates", () => {
        const syms = Object.fromEntries(extractSymbols(SAMPLE).map((s) => [s.name, s]));
        assert.deepEqual([syms.add.start, syms.add.end], [4, 9]);
        assert.deepEqual([syms.K.start, syms.K.end], [11, 14]);
        assert.deepEqual([syms.later.start, syms.later.end], [16, 18]);
        assert.equal(syms.add.exported, true);
        assert.equal(syms.later.exported, false);
    });
    test("every symbol in the real repo has a sane range", () => {
        const roots = ["app.js", "src", "scripts", "test"];
        const walk = (p, acc = []) => {
            if (!fs.existsSync(p))
                return acc;
            const st = fs.statSync(p);
            if (st.isFile() && p.endsWith(".js"))
                acc.push(p);
            else if (st.isDirectory())
                for (const e of fs.readdirSync(p))
                    if (e !== "node_modules" && !e.startsWith("."))
                        walk(path.join(p, e), acc);
            return acc;
        };
        for (const file of roots.flatMap((r) => walk(r))) {
            const text = fs.readFileSync(file, "utf8");
            const total = text.replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n").length;
            for (const s of extractSymbols(text)) {
                assert.ok(s.start >= 1 && s.start <= s.declLine && s.declLine <= s.end && s.end <= total, `${file}: bad range for ${s.name} ${s.start}-${s.end}`);
            }
        }
        const names = extractSymbols(fs.readFileSync("src/mastery/constants.js", "utf8")).map((s) => s.name);
        assert.ok(names.includes("phi") && names.includes("fib"));
    });
});
describe("fulfill_ctx", () => {
    let root;
    before(() => {
        root = fs.mkdtempSync(path.join(os.tmpdir(), "ctx-"));
        fs.writeFileSync(path.join(root, "lib.js"), SAMPLE);
        fs.writeFileSync(path.join(root, "big.js"), bigSource());
        fs.writeFileSync(path.join(root, "mid.js"), midSource());
        fs.mkdirSync(path.join(root, "pkg"), { recursive: true });
        fs.writeFileSync(path.join(root, "pkg", "a.js"), "export const alpha = 1;\nexport const beta2 = 22;\n");
        fs.writeFileSync(path.join(root, "pkg", "b.js"), "export const gamma = 3;\n");
        fs.writeFileSync(path.join(root, "fuzzy.js"), [
            "export function buildGraphPatch() { return 2; }",
            "export function buildGraphPath() { return 1; }",
            "export const requiredUnits = {};",
            "export function getDecayedMastery() { return 0; }"
        ].join("\n"));
    });
    after(() => fs.rmSync(root, { recursive: true, force: true }));
    const run = (req) => fulfill(req, { root });
    test("READ path#symbol returns the exact body", async () => {
        const out = await run("READ lib.js#K");
        assert.match(out, /lines 11-14 of 18/);
        assert.match(out, /11: export const K = \[/);
        assert.doesNotMatch(out, /later/);
    });
    test("unknown symbol suggests alternatives", async () => {
        assert.match(await run("READ lib.js#ad"), /Similar: add/);
        assert.match(await run("READ lib.js#zzz"), /Available: add, K, later/);
    });
    test("range cutting a small symbol snaps to its boundaries and says so", async () => {
        const out = await run("READ lib.js:6-7");
        assert.match(out, /lines 4-9 of 18/);
        assert.match(out, /requested 6-7/);
        assert.match(out, /snapped to add/);
    });
    test("range cutting a huge symbol is not snapped but is reported", async () => {
        const out = await run("READ big.js:50-60");
        assert.match(out, /lines 50-60 of 786/);
        assert.match(out, /too large to snap/);
    });
    test("out-of-range requests give feedback instead of silent clamping", async () => {
        assert.match(await run("READ lib.js:500-600"), /file has 18 lines/);
        assert.match(await run("READ lib.js:10-99"), /requested end 99, file has 18 lines/);
    });
    test("bare READ of a large file returns an outline, not the dump", async () => {
        const out = await run("READ big.js");
        assert.match(out, /exceeds 512/);
        assert.match(out, /export fn f1/);
        assert.doesNotMatch(out, /\/\/ pad/);
    });
    test("small range inside a mid-size symbol snaps while growth stays within the cap", async () => {
        const out = await run("READ mid.js:2-99");
        assert.match(out, /lines 1-100 of 101/);
        assert.match(out, /snapped to mid/);
    });
    test("snapping may grow a request by at most SNAP_GROWTH_MAX lines", async () => {
        const half = LIMITS.SNAP_GROWTH_MAX / 2;
        const atCap = await run(`READ mid.js:${1 + half}-${100 - half}`);
        assert.match(atCap, /lines 1-100 of 101/);
        assert.match(atCap, /snapped to mid/);
        const end = 100 - half - 1;
        const over = await run(`READ mid.js:${1 + half}-${end}`);
        assert.match(over, new RegExp(`lines ${1 + half}-${end} of 101`));
        assert.match(over, /growth cap/);
        assert.match(over, /READ #mid/);
        assert.doesNotMatch(over, /snapped to mid/);
    });
    test("GREP -E searches by regular expression", async () => {
        const out = await run("GREP -E export (function|const) @ lib.js");
        assert.match(out, /GREP -E: "export \(function\|const\)" \(2 matches/);
        assert.match(out, /lib\.js:5 \[add\]/);
    });
    test("GREP -E reports an invalid pattern instead of a silent miss", async () => {
        const out = await run("GREP -E ( @ lib.js");
        assert.match(out, /invalid regex/);
        assert.doesNotMatch(out, /no matches/);
    });
    test("GREP stays literal without -E", async () => {
        assert.match(await run("GREP add|K @ lib.js"), /\(0 matches/);
    });
    test("GREP accepts comma-separated scopes with per-scope ranges", async () => {
        const both = await run("GREP -E alpha|gamma @ pkg/a.js,pkg/b.js");
        assert.match(both, /\(2 matches/);
        assert.match(both, /pkg\/a\.js:1/);
        assert.match(both, /pkg\/b\.js:1/);
        assert.match(await run("GREP -E alpha|gamma @ pkg/a.js:1-1,pkg/b.js:1-1"), /\(2 matches/);
        assert.match(await run("GREP -E alpha|gamma @ pkg/a.js:2-2,pkg/b.js:1-1"), /\(1 matches/);
        assert.match(await run("GREP -i ALPHA @ pkg/a.js:2-2,pkg/b.js:1-1"), /\(0 matches/);
        assert.match(await run("GREP gamma @ pkg/"), /\(1 matches/);
    });
    test("GREP -f finds misspelled identifiers and ranks close matches", async () => {
        const typo = await run("GREP -f buildGraphPth @ fuzzy.js");
        assert.match(typo, /GREP -f: "buildGraphPth" \(2 matches/);
        assert.match(typo, /fuzzy\.js:2 \[buildGraphPath\] \[fuzzy #1 \d+%\]/);
        const ranked = await run("GREP -f buildGraphPath @ fuzzy.js");
        const exactIndex = ranked.indexOf("fuzzy.js:2 [buildGraphPath] [fuzzy #1 100%]");
        const nearIndex = ranked.indexOf("fuzzy.js:1 [buildGraphPatch] [fuzzy #2");
        assert.ok(exactIndex >= 0, "exact lexical match should be ranked first");
        assert.ok(nearIndex > exactIndex, "near match should follow the exact match");
    });
    test("GREP -f matches case-insensitively and tolerates inflection and multiple terms", async () => {
        assert.match(await run("GREP -f REQUIREDUNIT @ fuzzy.js"), /fuzzy\.js:3 \[requiredUnits\]/);
        assert.match(await run('GREP -f "mastery decay" @ fuzzy.js'), /fuzzy\.js:4 \[getDecayedMastery\]/);
        assert.match(await run('GREP -f "mastery shaft" @ fuzzy.js'), /\(0 matches/);
    });
    test("GREP -f respects scope ranges and does not alter ordinary literal GREP", async () => {
        assert.match(await run("GREP -f requiredUnit @ fuzzy.js:1-2"), /\(0 matches/);
        assert.match(await run("GREP -f requiredUnit @ fuzzy.js:3-3"), /\(1 matches/);
        assert.match(await run("GREP buildGraphPth @ fuzzy.js"), /\(0 matches/);
    });
    test("GREP -f cannot be combined with regex mode", async () => {
        assert.match(await run("GREP -E -f buildGraphPath @ fuzzy.js"), /mutually exclusive/);
    });
    test("GREP names a missing scope and stays usable afterwards", async () => {
        assert.match(await run("GREP alpha @ nope/"), /scope nope\/ not found/);
        assert.match(await run("GREP alpha @ pkg/a.js"), /\(1 matches/);
        assert.match(await run("GREP alpha @ pkg/a.js,nope/"), /scope nope\/ not found/);
    });
    test("directive parsing handles CRLF, tabs, and exact verb boundaries without regex", async () => {
        assert.deepEqual(parseDirectives("READ\tlib.js\r\nOUTLINE pkg/a.js\n"), ["READ\tlib.js", "OUTLINE pkg/a.js"]);
        assert.match(await run("READ\tlib.js#K"), /11: export const K/);
        assert.match(await run("READING lib.js"), /UNRECOGNIZED/);
    });
    test("unrecognized-directive usage is derived from the handler table", async () => {
        const out = await run("FETCH lib.js");
        assert.match(out, /UNRECOGNIZED/);
        assert.match(out, /Valid: READ, OUTLINE, GREP/);
        assert.match(out, /Valid: .*REGISTRY/);
    });
    test("directive cap lists what was not run", async () => {
        const out = await run(Array(LIMITS.MAX_DIRECTIVES + 1).fill("OUTLINE lib.js").join("\n"));
        assert.match(out, /NOT RUN/);
    });
    test("line budget refuses oversize reads and supplies the outline", async () => {
        const out = await run(["READ big.js#f0", "READ big.js#f1", "READ big.js#f2", "READ big.js#f0", "READ big.js#f1"].join("\n"));
        assert.match(out, /SKIPPED/);
        assert.match(out, /OUTLINE: big\.js/);
        assert.match(out, /BUDGET: /);
    });
    test("GREP gives context lines and enclosing symbol tags", async () => {
        const out = await run("GREP -C 1 return @ lib.js");
        assert.match(out, /2 matches/);
        assert.match(out, /lib\.js:8 \[add\]:/);
        assert.match(out, /lib\.js-7-/);
        assert.match(await run("GREP -i RETURN @ ."), /lib\.js:17 \[later\]/);
    });
    test("paths escaping the root and unknown directives are rejected", async () => {
        assert.match(await run("READ ../secret.txt"), /escapes repository root/);
        assert.match(await run("FETCH lib.js"), /UNRECOGNIZED/);
    });
});
describe("fulfill new context tools", () => {
    test("UNIT inspects 7D dimensional vector and base scale", async () => {
        const out = await fulfill("UNIT Btu/h");
        assert.match(out, /7D Dimension Vector/);
        assert.match(out, /Base Scale Factor/);
    });
    test("REGISTRY index lists every section with live row counts", async () => {
        const out = await fulfill("REGISTRY");
        for (const s of ["units", "prefixes", "dims", "constants", "palettes", "coupled"]) {
            assert.match(out, new RegExp(`${s}:\\s+\\d+ rows`));
        }
    });
    test("REGISTRY units lists every registered base unit from the live registry", async () => {
        const out = await fulfill("REGISTRY units");
        for (const name of Object.keys(BASE_UNITS))
            assert.ok(out.includes(name), `missing ${name}`);
        assert.doesNotMatch(out, /truncated|remaining lines/i, "REGISTRY units must not silently truncate the live unit inventory");
        assert.match(out, /offset=273\.15/);
    });
    test("REGISTRY dims shows alias keys, coupled shows groups, unknown section is rejected", async () => {
        assert.match(await fulfill("REGISTRY dims"), /PRESSURE = STRESS/);
        const coupled = await fulfill("REGISTRY coupled");
        assert.match(coupled, new RegExp(`${COUPLED_VARIABLE_GROUPS.length} rows`));
        assert.match(coupled, /T_1,T_2,T_3,T_4/);
        assert.match(await fulfill("REGISTRY bogus"), /Unknown REGISTRY section "bogus"\. Valid: units/);
    });
    test("REGISTRY constants, prefixes and palettes read live data", async () => {
        assert.match(await fulfill("REGISTRY constants"), /c_pw/);
        assert.match(await fulfill("REGISTRY prefixes"), /kilo/);
        assert.match(await fulfill("REGISTRY palettes"), /Length/);
    });
    test("CONVERT decomposes conversion and verifies canonical scale factor", async () => {
        const out = await fulfill("CONVERT Btu/h -> W");
        assert.match(out, /Dimensional Match: YES/);
        assert.match(out, /CANONICAL/);
        assert.doesNotMatch(out, /\[object Object\]/);
    });
    test("SOLVE isolates target variable algebraically via CAS AST", async () => {
        const out = await fulfill('SOLVE "P * V = m * R * T" T');
        assert.match(out, /Status: SUCCESS/);
        assert.match(out, /T =/);
    });
    test("TOPIC prints schema and contract overview", async () => {
        const out = await fulfill("TOPIC diesel_cycle");
        assert.match(out, /powerplant_design_diesel_cycle/);
        assert.match(out, /varsDb/);
        assert.match(out, /Equation Inventory/);
    });
    test("GRAPH unrolls bipartite reachability and solution path", async () => {
        const out = await fulfill("GRAPH diesel_cycle givens=T_1,r_k,r_c,k,c_p,c_v target=W_net");
        assert.match(out, /Unrolled Solution Path/);
        assert.match(out, /Reachable: YES/);
    });
    test("DERIVE renders single-step derivation with 4-row tower metrics and honors unit restates", async () => {
        const out = await fulfill("DERIVE diesel_cycle eq_diesel_t2 T_2");
        assert.match(out, /Visual Fraction Depth/);
        assert.match(out, /Tower Cap Compliance: PASS/);
        const restated = await fulfill("DERIVE bypass_air eq_mixed_temp_bal t_r {m_m:kg/min, m_o:kg/min, m_r:kg/h}");
        assert.match(restated, /Oracle Match: PASS/);
        assert.doesNotMatch(restated, /\[6pt\]/);
        const badTarget = await fulfill("DERIVE bypass_air eq_bf_temp nope");
        assert.match(badTarget, /Valid targets:/);
    });
    test("AUDIT-STEP checks visual and structural invariants without regex surgery", async () => {
        const out = await fulfill("AUDIT-STEP diesel_cycle eq_diesel_t2 T_2");
        assert.match(out, /Audit Checks Run/);
        assert.match(out, /Audit Status:/);
    });
    test("PROBLEM-STEPS outputs full multi-step sequence with cognitive fading", async () => {
        const out = await fulfill("PROBLEM-STEPS diesel_cycle sys=SI seed=1");
        assert.match(out, /Problem Deliverable: (?!undefined)/);
        assert.doesNotMatch(out, /Givens: 0 =/);
        assert.match(out, /Steps Sequence \([1-9]\d* total\)/);
    });
    test("FAILURES summarizes derivation matrix clean status or clusters", async () => {
        const out = await fulfill("FAILURES diesel_cycle");
        assert.match(out, /derivation matrix/);
        assert.match(out, /Matrix Status:/);
    });
    test("summarizeMatrixFailures clusters by relation and target, keeps the smallest restate, and reports the unit-frame ratio", () => {
        const rec = (changed, units, seed) => ({
            layer: "derivation-numeric",
            where: `topic[SI] eq_x -> L {${units}} seed=${seed}`,
            msg: "Derivation evaluates to 23.62204724409449, boxed is 600",
            changed
        });
        const out = summarizeMatrixFailures([
            rec(3, "a:mm, I:in^4", 1),
            rec(2, "a:m, I:in^4", 2),
            { layer: "generateProblem", where: "topic[gen:SI] seed=5", msg: "boom" }
        ], 100, 1).join("\n");
        assert.match(out, /3 failures found across 2 cluster\(s\)/);
        assert.match(out, /\[2 cases\] derivation-numeric \| topic\[SI\] eq_x -> L/);
        assert.match(out, /e\.g\. topic\[SI\] eq_x -> L \{a:m, I:in\^4\} seed=2/);
        assert.match(out, /boxed\/derivation = 25\.4(\s|$)/);
        assert.match(out, /By layer: derivation-numeric 2, generateProblem 1/);
    });
    test("summarizeMatrixFailures reports a clean matrix", () => {
        const out = summarizeMatrixFailures([], 42, 1).join("\n");
        assert.match(out, /42 matrix cases checked across 1 topic/);
        assert.match(out, /ALL CLEAN/);
    });
    test("FAILURES rejects an unknown topic instead of scanning everything", async () => {
        assert.match(await fulfill("FAILURES no_such_topic_xyz"), /Unknown topic "no_such_topic_xyz"/);
    });
    test("HYGIENE checks canonical equation nodes without false orphan reports", async () => {
        const out = await fulfill("HYGIENE diesel_cycle");
        assert.match(out, /Auditing hygiene/);
        assert.match(out, /Hygiene Status:/);
        assert.doesNotMatch(out, /Orphan variable declared/);
    });
    test("AUDIT-LATEX lexes TeX commands, escaped percent, and grouped numbers", async () => {
        const slash = String.fromCharCode(92);
        const circ = await fulfill("AUDIT-LATEX 90^" + slash + "circ");
        const longerCommand = await fulfill("AUDIT-LATEX 90^" + slash + "circumflex");
        const escapedPercent = await fulfill("AUDIT-LATEX " + slash + "text{" + slash + "%}");
        assert.ok(circ.includes("Forbidden " + slash + "circ"));
        assert.ok(!longerCommand.includes("Forbidden " + slash + "circ"));
        assert.ok((await fulfill("AUDIT-LATEX " + slash + "text{50%}")).includes("Raw '%' symbol"));
        assert.ok(escapedPercent.includes("Audit Status: PASSED"));
        assert.ok((await fulfill("AUDIT-LATEX " + slash + "text{1,000 N}")).includes("Bare unbracketed comma"));
        assert.ok((await fulfill("AUDIT-LATEX , " + slash + "text{kg}")).includes("Forbidden literal comma preceding unit"));
    });
    test("AUDIT-LATEX flags formatting inconsistencies in raw string or topic", async () => {
        const slash = String.fromCharCode(92);
        const out = await fulfill("AUDIT-LATEX " + slash + "text{ 1000 kW}");
        assert.match(out, /Leading space inside/);
    });
    test("RENDER-STEP simulates wireframe progression breakdown", async () => {
        const out = await fulfill("RENDER-STEP diesel_cycle eq_diesel_t2 T_2");
        assert.match(out, /Visual Wireframe Layout/);
        assert.match(out, /Symbolic Formula/);
    });
    test("STEP-AST outputs dual AST node hierarchy and serialized KaTeX", async () => {
        const out = await fulfill("STEP-AST diesel_cycle eq_diesel_t2 T_2");
        assert.match(out, /Semantic AST Hierarchy/);
        assert.match(out, /BinaryOp/);
    });
    test("DIFF-STEP structurally diffs two isolated formulas or targets", async () => {
        const out = await fulfill("DIFF-STEP diesel_cycle eq_diesel_t2 T_2 vs T_1");
        assert.match(out, /Diffing Inverted Steps/);
        assert.match(out, /AST for T_2/);
    });
    test("DIFF-DERIVE shows line-by-line LaTeX derivation comparison across systems", async () => {
        const out = await fulfill("DIFF-DERIVE diesel_cycle eq_diesel_t2 T_2");
        assert.match(out, /Derivation Diff/);
        assert.match(out, /SI \(Line-by-Line\)/);
    });
    test("ROUNDTRIP-STEP verifies exact identity between AST physics and LaTeX derivation", async () => {
        const out = await fulfill("ROUNDTRIP-STEP diesel_cycle eq_diesel_t2 T_2");
        assert.match(out, /Roundtrip Identity Test/);
        assert.match(out, /Roundtrip Status:/);
    });
});
describe("context delivery cache", () => {
    let root;
    before(() => {
        root = fs.mkdtempSync(path.join(os.tmpdir(), "ctx-cache-"));
        fs.mkdirSync(path.join(root, "tmp"), { recursive: true });
        fs.writeFileSync(path.join(root, "lib.js"), SAMPLE);
        fs.writeFileSync(path.join(root, "plain.txt"), Array.from({ length: 10 }, (_, i) => `line ${i + 1}`).join("\n"));
    });
    after(() => fs.rmSync(root, { recursive: true, force: true }));
    const runCached = (request) => fulfill(request, { root, cache: true });
    const cachePath = () => path.join(root, "tmp", "ctx_cache.txt");
    test("exact duplicate READ is replaced by a marker and ledger contains no source text", async () => {
        const first = await runCached("READ lib.js#K");
        assert.match(first, /11: export const K/);
        const second = await runCached("READ lib.js#K");
        assert.match(second, /CACHED: 4 source line/);
        assert.doesNotMatch(second, /11: export const K/);
        const ledger = fs.readFileSync(cachePath(), "utf8");
        assert.doesNotMatch(ledger, /export const K/);
        assert.match(ledger, /^# ctx-cache-v1/m);
    });
    test("partial overlap sends only unseen source lines", async () => {
        await runCached("READ plain.txt:1-5");
        const second = await runCached("READ plain.txt:4-8");
        assert.match(second, /CACHED: 2 source line/);
        assert.doesNotMatch(second, /4: line 4/);
        assert.doesNotMatch(second, /5: line 5/);
        assert.match(second, /6: line 6/);
        assert.match(second, /8: line 8/);
    });
    test("changed source line is delivered again", async () => {
        await runCached("READ plain.txt:1-3");
        fs.writeFileSync(path.join(root, "plain.txt"), ["line 1", "line 2 changed", "line 3", ...Array.from({ length: 7 }, (_, i) => `line ${i + 4}`)].join("\n"));
        const second = await runCached("READ plain.txt:1-3");
        assert.match(second, /2: line 2 changed/);
    });
    test("symbol movement to a new line range is delivered again", async () => {
        await runCached("READ lib.js#K");
        try {
            fs.writeFileSync(path.join(root, "lib.js"), `// inserted line\n${SAMPLE}`);
            const second = await runCached("READ lib.js#K");
            assert.match(second, /lines 12-15 of 19/);
            assert.match(second, /12: export const K/);
        }
        finally {
            fs.writeFileSync(path.join(root, "lib.js"), SAMPLE);
        }
    });
    test("a GREP excerpt does not suppress a later full READ", async () => {
        await runCached("GREP export function @ lib.js");
        const second = await runCached("READ lib.js:5-9");
        assert.match(second, /5: export function add/);
        assert.match(second, /8:   return/);
    });
    test("computed directives rerun and deduplicate by exact output", async () => {
        const first = await runCached("OUTLINE lib.js");
        assert.match(first, /OUTLINE: lib.js/);
        const second = await runCached("OUTLINE lib.js");
        assert.match(second, /CACHED: identical OUTLINE result/);
        assert.doesNotMatch(second, /export fn add/);
    });
    test("marker says 'delivery' for one earlier delivery and 'deliveries' for several", async () => {
        fs.writeFileSync(path.join(root, "pl.txt"), Array.from({ length: 6 }, (_, i) => `pl ${i + 1}`).join("\n"));
        await runCached("READ pl.txt:1-2");
        const single = await runCached("READ pl.txt:1-2");
        assert.match(single, /earlier delivery: \d+\)/);
        assert.doesNotMatch(single, /deliver(y)?ies/);
        await runCached("READ pl.txt:3-4");
        const multi = await runCached("READ pl.txt:1-4");
        assert.match(multi, /earlier deliveries: \d+, \d+\)/);
    });
    test("--reset clears the ledger even when no request file exists", async () => {
        await runCached("READ plain.txt:1-2");
        assert.equal(fs.existsSync(cachePath()), true);
        const script = path.resolve("scripts/dev/fulfill_ctx.js");
        execFileSync(process.execPath, [script, "--reset"], { cwd: root });
        assert.equal(fs.existsSync(cachePath()), false);
    });
    test("generating a new skeleton clears the previous context ledger", async () => {
        await runCached("READ plain.txt:1-2");
        assert.equal(fs.existsSync(cachePath()), true);
        const script = path.resolve("scripts/dev/repo_skeleton.js");
        execFileSync(process.execPath, [script], { cwd: root });
        assert.equal(fs.existsSync(cachePath()), false);
        assert.equal(fs.existsSync(path.join(root, "tmp", "skeleton.txt")), true);
    });
    test("shows delivery sequence number at the start of output when cached", async () => {
        const out = await runCached("READ plain.txt:1-2");
        assert.match(out, /^DELIVERY: \d+ \| BUDGET: /);
    });
});
