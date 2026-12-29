/**
 * DERIVE and derivation inspection commands.
 * All verbs in this module operate on formula derivations, their ASTs,
 * rendering constraints, and equivalent engineering representations.
 */
import { parseMathAST, astToExprStr } from "../../src/cas/ast.js";
import { astToLatex } from "../../src/cas/latex.js";
import { solveUnitAlgebra, isCanonicalScaleFactor } from "../../src/cas/units/index.js";
import { buildAlignedDerivation } from "../../src/core/knowledge/derivation.js";
import { withSeededRandom, restate, collectSteps } from "../../test/matrix_helpers.js";
import { assertDerivationMatchesAnswer } from "../../test/latex_oracle.js";
import { findTopic, getTopics } from "./ctx_topics.js";
import { clip, formatResult } from "./ctx_output.js";
function countVisualFractionDepth(texStr) {
    let maxDepth = 0;
    let depth = 0;
    for (let i = 0; i < texStr.length; i++) {
        if (texStr.startsWith("\\cfrac", i) || texStr.startsWith("\\frac", i)) {
            depth++;
            if (depth > maxDepth)
                maxDepth = depth;
            i += 5;
        }
        else if (texStr[i] === "}") {
            if (depth > 0)
                depth--;
        }
    }
    return maxDepth;
}
function skipDirectiveWhitespace(source, start) {
    let index = start;
    while (isLatexWhitespace(source[index]))
        index++;
    return index;
}
function readDirectiveToken(source, start) {
    const cursor = skipDirectiveWhitespace(source, start);
    let end = cursor;
    while (end < source.length && !isLatexWhitespace(source[end]))
        end++;
    return { value: source.slice(cursor, end), next: end };
}
function readBraceGroup(source, start) {
    if (source[start] !== "{")
        return null;
    let depth = 1;
    const backslash = String.fromCharCode(92);
    for (let index = start + 1; index < source.length; index++) {
        const character = source[index];
        if (character === backslash) {
            index++;
            continue;
        }
        if (character === "{")
            depth++;
        else if (character === "}") {
            depth--;
            if (depth === 0)
                return { value: source.slice(start + 1, index), next: index + 1 };
        }
    }
    return null;
}
function splitTopLevelCommaList(source) {
    const parts = [];
    let start = 0;
    let braces = 0;
    let parentheses = 0;
    let quote = null;
    const backslash = String.fromCharCode(92);
    for (let index = 0; index < source.length; index++) {
        const character = source[index];
        if (quote !== null) {
            if (character === backslash)
                index++;
            else if (character === quote)
                quote = null;
            continue;
        }
        if (character === "'" || character === '"')
            quote = character;
        else if (character === backslash)
            index++;
        else if (character === "{")
            braces++;
        else if (character === "}" && braces > 0)
            braces--;
        else if (character === "(")
            parentheses++;
        else if (character === ")" && parentheses > 0)
            parentheses--;
        else if (character === "," && braces === 0 && parentheses === 0) {
            parts.push(source.slice(start, index).trim());
            start = index + 1;
        }
    }
    parts.push(source.slice(start).trim());
    return parts.filter(Boolean);
}
function parseUnitOverrides(source) {
    const units = {};
    for (const pair of splitTopLevelCommaList(source)) {
        const separator = pair.indexOf(":");
        if (separator <= 0)
            return null;
        const key = pair.slice(0, separator).trim();
        const value = pair.slice(separator + 1).trim();
        if (!key || !value)
            return null;
        units[key] = value;
    }
    return units;
}
function isAsciiDigits(value) {
    if (!value)
        return false;
    for (const character of value) {
        if (!isLatexDigit(character))
            return false;
    }
    return true;
}
function splitWhitespaceTokens(source) {
    const tokens = [];
    let cursor = 0;
    while (cursor < source.length) {
        cursor = skipDirectiveWhitespace(source, cursor);
        if (cursor >= source.length)
            break;
        const start = cursor;
        while (cursor < source.length && !isLatexWhitespace(source[cursor]))
            cursor++;
        tokens.push(source.slice(start, cursor));
    }
    return tokens;
}
function hasExplicitUnitOneFraction(source) {
    const backslash = String.fromCharCode(92);
    for (let index = 0; index < source.length; index++) {
        if (source[index] !== backslash)
            continue;
        let commandEnd = index + 1;
        while (isLatexLetter(source[commandEnd]))
            commandEnd++;
        const command = source.slice(index + 1, commandEnd);
        if (command !== "frac" && command !== "cfrac") {
            index = commandEnd - 1;
            continue;
        }
        let cursor = commandEnd;
        if (source[cursor] !== "{")
            continue;
        cursor++;
        if (source[cursor] !== "1")
            continue;
        cursor++;
        while (isLatexWhitespace(source[cursor]))
            cursor++;
        if (source.slice(cursor, cursor + 6) === backslash + "text{")
            return true;
    }
    return false;
}
function parseStepArg(arg) {
    let cursor = 0;
    const required = [];
    for (let index = 0; index < 3; index++) {
        const token = readDirectiveToken(arg, cursor);
        if (!token.value)
            return null;
        required.push(token.value);
        cursor = token.next;
    }
    cursor = skipDirectiveWhitespace(arg, cursor);
    let units = {};
    if (arg[cursor] === "{") {
        const group = readBraceGroup(arg, cursor);
        if (!group)
            return null;
        const parsedUnits = parseUnitOverrides(group.value);
        if (!parsedUnits)
            return null;
        units = parsedUnits;
        cursor = skipDirectiveWhitespace(arg, group.next);
    }
    let sys = "SI";
    let seed = 1;
    let sawSystem = false;
    let sawSeed = false;
    while (cursor < arg.length) {
        const token = readDirectiveToken(arg, cursor);
        if (!token.value)
            break;
        if (token.value.startsWith("sys=") && !sawSystem && !sawSeed) {
            const value = token.value.slice(4);
            if (value !== "SI" && value !== "US")
                return null;
            sys = value;
            sawSystem = true;
        }
        else if (token.value.startsWith("seed=") && !sawSeed) {
            const value = token.value.slice(5);
            if (!isAsciiDigits(value))
                return null;
            const parsed = Number(value);
            if (!Number.isSafeInteger(parsed))
                return null;
            seed = parsed;
            sawSeed = true;
        }
        else {
            return null;
        }
        cursor = skipDirectiveWhitespace(arg, token.next);
    }
    return {
        topicId: required[0],
        relId: required[1],
        target: required[2],
        units,
        sys,
        seed
    };
}
function formatAstTree(node, indent = "") {
    if (!node)
        return `${indent}(null)`;
    if (node.type === "num")
        return `${indent}Number: ${node.val}`;
    if (node.type === "id")
        return `${indent}Identifier: ${node.name}`;
    if (node.type === "group")
        return `${indent}Group:\n${formatAstTree(node.expr, indent + "  ")}`;
    if (node.type === "call")
        return `${indent}Call ${node.fn}():\n${formatAstTree(node.arg, indent + "  ")}`;
    if (node.type === "binary") {
        return `${indent}BinaryOp (${node.op}):\n${formatAstTree(node.left, indent + "  ")}\n${formatAstTree(node.right, indent + "  ")}`;
    }
    return `${indent}${JSON.stringify(node)}`;
}
// ============================================================================
function splitDerivRows(deriv) {
    const rows = [];
    const backslash = String.fromCharCode(92);
    let current = "";
    for (let index = 0; index < deriv.length;) {
        if (deriv[index] === backslash && deriv[index + 1] === backslash) {
            const row = current.trim();
            if (row)
                rows.push(row);
            current = "";
            index += 2;
            if (deriv[index] === "[") {
                let cursor = index + 1;
                while (isLatexDigit(deriv[cursor]))
                    cursor++;
                if (cursor > index + 1 && deriv.slice(cursor, cursor + 2) === "pt" && deriv[cursor + 2] === "]") {
                    index = cursor + 3;
                }
            }
            continue;
        }
        current += deriv[index];
        index++;
    }
    const finalRow = current.trim();
    if (finalRow)
        rows.push(finalRow);
    return rows;
}
async function resolveStepCase(arg, usage) {
    const c = parseStepArg(arg);
    if (!c)
        return { error: `[ERROR: ${usage}]\n` };
    const topics = await getTopics();
    const topic = findTopic(topics, c.topicId);
    if (!topic)
        return { error: `[ERROR: Unknown topic "${c.topicId}"]\n` };
    const S = withSeededRandom(c.seed, () => topic.createSystem({ sys: c.sys }));
    const allSteps = collectSteps(topic, c.sys, S);
    const step = allSteps.find((s) => s.id === c.relId && s.targetVar === c.target);
    if (!step) {
        const rel = topic.solverRelations.find(r => r.id === c.relId);
        if (!rel) {
            return {
                error: `[ERROR: Unknown relation "${c.relId}" in "${topic.id}". Available: ${topic.solverRelations.map(r => r.id).join(", ")}]\n`
            };
        }
        const validTargets = allSteps.filter(s => s.id === c.relId).map(s => s.targetVar);
        return {
            error: `[ERROR: Target "${c.target}" is not isolatable or missing in "${c.relId}". Valid targets: ${validTargets.join(", ") || "none"}]\n`
        };
    }
    const S2 = Object.keys(c.units).length ? restate(S, Object.keys(c.units), c.units, topic.varsDb, c.sys) : S;
    const curStep = { ...step, expectedVal: S2[c.target] };
    const tUnit = S2._u?.[c.target] || topic.varsDb[c.target]?.unit || "dimless";
    return { c, topic, S: S2, step: curStep, tUnit };
}
// ============================================================================
export async function handleDerive(arg, { remaining }) {
    const resolved = await resolveStepCase(arg, "DERIVE requires: topic rel_id target [{var:unit,...}] [sys=SI|US] [seed=N]");
    if (resolved.error)
        return { text: resolved.error, lines: 1 };
    const { c, topic, S, step, tUnit } = resolved;
    const lines = [];
    try {
        const derivation = buildAlignedDerivation(step, S, [step], topic.varsDb, topic.solverRelations);
        const fracDepth = countVisualFractionDepth(derivation);
        const towerVisualRows = fracDepth * 2;
        lines.push(`Topic: ${topic.id} | Step: ${c.relId} -> ${c.target} | Target Unit: ${tUnit}`);
        lines.push(`Formula RHS: ${step.rhsExpr}`);
        lines.push(`Visual Fraction Depth: ${fracDepth} (Tower visual rows: ${towerVisualRows} | Cap: 4 rows max)`);
        lines.push(`Tower Cap Compliance: ${towerVisualRows <= 4 ? "PASS (<= 4 rows)" : "FAIL (> 4 rows, step-down required)"}`);
        try {
            assertDerivationMatchesAnswer(derivation, step.expectedVal, `${topic.id}/${c.relId}->${c.target}`, topic.varsDb, tUnit);
            lines.push("Oracle Match: PASS (LaTeX derivation matches expected value)");
        }
        catch (e) {
            lines.push(`Oracle Match: FAIL (${e.message})`);
        }
        lines.push("\n--- Rendered KaTeX Derivation ---");
        for (const dl of splitDerivRows(derivation)) {
            lines.push(dl);
        }
    }
    catch (e) {
        lines.push(`[Derivation generation threw: ${e.message}]`);
    }
    return formatResult(`DERIVE: ${topic.id} ${c.relId} -> ${c.target}`, lines, remaining);
}
// ============================================================================
// 9. AUDIT-LATEX: KaTeX Formatting & Visual Invariant Linter
// ============================================================================
function isLatexDigit(character) {
    return character !== undefined && character >= "0" && character <= "9";
}
function isLatexLetter(character) {
    return character !== undefined &&
        ((character >= "A" && character <= "Z") || (character >= "a" && character <= "z"));
}
function isLatexWhitespace(character) {
    return character !== undefined && character.trim().length === 0;
}
function isLatexWordCharacter(character) {
    return isLatexLetter(character) || isLatexDigit(character) || character === "_";
}
function auditLatexString(source, label) {
    const violations = [];
    const backslash = String.fromCharCode(92);
    for (let index = 0; index < source.length;) {
        const character = source[index];
        if (character === backslash) {
            const next = source[index + 1];
            if (isLatexLetter(next)) {
                let commandEnd = index + 2;
                while (isLatexLetter(source[commandEnd]))
                    commandEnd++;
                const command = source.slice(index + 1, commandEnd);
                if (command === "circ") {
                    violations.push("[" + label + "] Forbidden " + backslash + "circ; use native '°'");
                }
                if (command === "text" && source[commandEnd] === "{" && isLatexWhitespace(source[commandEnd + 1])) {
                    violations.push("[" + label + "] Leading space inside " + backslash + "text{}");
                }
                index = commandEnd;
                continue;
            }
            // A backslash escapes the next TeX character, including percent.
            index += next === undefined ? 1 : 2;
            continue;
        }
        if (character === "%") {
            violations.push("[" + label + "] Raw '%' symbol; use " + backslash + "text{" + backslash + "%} or an escaped " + backslash + "%");
            index++;
            continue;
        }
        if (character === ",") {
            let next = index + 1;
            while (isLatexWhitespace(source[next]))
                next++;
            if (source.slice(next, next + 6) === backslash + "text{") {
                violations.push("[" + label + "] Forbidden literal comma preceding unit");
            }
            index++;
            continue;
        }
        if (isLatexDigit(character) && !isLatexWordCharacter(source[index - 1])) {
            const numberStart = index;
            while (isLatexDigit(source[index]))
                index++;
            const firstGroupLength = index - numberStart;
            if (firstGroupLength >= 1 && firstGroupLength <= 3 && source[index] === ",") {
                let cursor = index;
                let groups = 0;
                while (source[cursor] === ",") {
                    cursor++;
                    const groupStart = cursor;
                    while (isLatexDigit(source[cursor]))
                        cursor++;
                    if (cursor - groupStart !== 3)
                        break;
                    groups++;
                }
                if (groups > 0) {
                    violations.push("[" + label + "] Bare unbracketed comma in number (use '{,}')");
                    index = cursor;
                }
            }
            continue;
        }
        index++;
    }
    return violations;
}
export async function handleAuditLatex(arg, { remaining }) {
    const isRaw = arg.includes(String.fromCharCode(92)) || arg.includes("{");
    const lines = [];
    const violations = [];
    if (isRaw) {
        violations.push(...auditLatexString(arg, "Raw String"));
    }
    else {
        const topics = await getTopics();
        const topic = findTopic(topics, arg.trim());
        if (!topic)
            return { text: "[ERROR: Unknown topic \"" + arg.trim() + "\"]" + String.fromCharCode(10), lines: 1 };
        const S = topic.createSystem({ sys: "SI" });
        for (const step of collectSteps(topic, "SI", S)) {
            try {
                const d = buildAlignedDerivation(step, S, [step], topic.varsDb, topic.solverRelations);
                violations.push(...auditLatexString(d, step.id + "->" + step.targetVar));
            }
            catch (e) {
                violations.push("[" + step.id + "] Build threw: " + e.message);
            }
        }
    }
    lines.push(`Audit Target: ${isRaw ? "LaTeX String" : arg.trim()}`);
    if (violations.length === 0) {
        lines.push("Audit Status: PASSED (Native °, \\text{\\%}, spacing, and thousands bracketed)");
    }
    else {
        lines.push(`Audit Status: FAILED (${violations.length} violation(s)):`);
        for (const v of violations)
            lines.push(`  - ${v}`);
    }
    return formatResult(`AUDIT-LATEX: ${isRaw ? "raw" : arg.trim()}`, lines, remaining);
}
// ============================================================================
// 10. AUDIT-STEP: AST-Native Structural Derivation Linter
// ============================================================================
export async function handleAuditStep(arg, { remaining }) {
    const resolved = await resolveStepCase(arg, "AUDIT-STEP requires: topic rel_id target [{var:unit,...}] [sys=SI|US] [seed=N]");
    if (resolved.error)
        return { text: resolved.error, lines: 1 };
    const { c, topic, S: S2, step, tUnit } = resolved;
    const lines = [];
    const findings = [];
    try {
        const derivation = buildAlignedDerivation(step, S2, [step], topic.varsDb, topic.solverRelations);
        const fracDepth = countVisualFractionDepth(derivation);
        if (fracDepth * 2 > 4) {
            findings.push(`Fraction tower exceeds 4 rows (depth: ${fracDepth}, rows: ${fracDepth * 2})`);
        }
        for (const violation of auditLatexString(derivation, "Derivation")) {
            findings.push(violation.slice("[Derivation] ".length));
        }
        if (hasExplicitUnitOneFraction(derivation)) {
            findings.push("Violates 'Omit 1' rule: coefficient of 1 explicitly written before unit token");
        }
        const ua = solveUnitAlgebra(step.rhsExpr, S2, c.target, tUnit, topic.varsDb, step.requiredUnits);
        for (const s of ua.conversionScalars || []) {
            if (!isCanonicalScaleFactor(s)) {
                findings.push(`Non-canonical (alien) scale factor generated: ${s}`);
            }
        }
        lines.push(`Topic: ${topic.id} | Step: ${c.relId} -> ${c.target}`);
        lines.push(`Audit Checks Run: 7`);
        if (findings.length === 0) {
            lines.push("Audit Status: ALL INVARIANTS PASSED (4-row tower, native °, \\text{\\%}, spacing, canonical scalars)");
        }
        else {
            lines.push(`Audit Status: FAILED (${findings.length} invariant violations):`);
            for (const f of findings)
                lines.push(`  - ${f}`);
        }
    }
    catch (e) {
        lines.push(`[Audit failed with error: ${e.message}]`);
    }
    return formatResult(`AUDIT-STEP: ${topic.id} ${c.relId} -> ${c.target}`, lines, remaining);
}
// ============================================================================
// 11. RENDER-STEP: Visual Layout Wireframe & Progression Breakdown
// ============================================================================
export async function handleRenderStep(arg, { remaining }) {
    const resolved = await resolveStepCase(arg, "RENDER-STEP requires: topic rel_id target [{var:unit,...}] [sys=SI|US] [seed=N]");
    if (resolved.error)
        return { text: resolved.error, lines: 1 };
    const { c, topic, S, step } = resolved;
    const lines = [];
    try {
        const derivation = buildAlignedDerivation(step, S, [step], topic.varsDb, topic.solverRelations);
        const dLines = splitDerivRows(derivation);
        lines.push(`Visual Wireframe Layout: ${step.id} -> ${step.targetVar}`);
        lines.push(`Formula: ${step.rhsExpr}`);
        lines.push("\n--- Step-by-Step Visual Progression ---");
        dLines.forEach((dl, i) => {
            let phase = "Step";
            if (i === 0)
                phase = "Symbolic Formula";
            else if (i === 1)
                phase = "Numeric Substitution";
            else if (i === dLines.length - 1)
                phase = "Evaluated Result";
            else
                phase = `Intermediate Simplification #${i}`;
            lines.push(`[Phase ${i + 1}: ${phase}]`);
            lines.push(`  ${clip(dl)}`);
        });
    }
    catch (e) {
        lines.push(`[Render wireframe failed: ${e.message}]`);
    }
    return formatResult(`RENDER-STEP: ${topic.id} ${c.relId} -> ${c.target}`, lines, remaining);
}
// ============================================================================
// 12. PROBLEM-STEPS: End-to-End Problem Narrative & Fading
// ============================================================================
export async function handleStepAst(arg, { remaining }) {
    const c = parseStepArg(arg);
    if (!c) {
        return { text: "[ERROR: STEP-AST requires: topic rel_id target [{var:unit,...}] [sys=SI|US]]\n", lines: 1 };
    }
    const topics = await getTopics();
    const topic = findTopic(topics, c.topicId);
    if (!topic)
        return { text: `[ERROR: Unknown topic "${c.topicId}"]\n`, lines: 1 };
    const S = topic.createSystem({ sys: c.sys });
    const step = collectSteps(topic, c.sys, S).find((s) => s.id === c.relId && s.targetVar === c.target);
    if (!step)
        return { text: `[ERROR: Step not found: "${c.relId}" -> "${c.target}"]\n`, lines: 1 };
    const lines = [];
    lines.push(`Dual Representation for: ${c.relId} -> ${c.target}`);
    lines.push(`Formula RHS: ${step.rhsExpr}`);
    const ast = parseMathAST(step.rhsExpr);
    lines.push("\n--- Semantic AST Hierarchy ---");
    lines.push(formatAstTree(ast, "  "));
    lines.push("\n--- Serialized KaTeX Equivalent ---");
    lines.push(`  ${astToLatex(ast)}`);
    return formatResult(`STEP-AST: ${topic.id} ${c.relId} -> ${c.target}`, lines, remaining);
}
// ============================================================================
// 14. DIFF-STEP: AST Structural Tree Diff
// ============================================================================
export async function handleDiffStep(arg, { remaining }) {
    const parts = splitWhitespaceTokens(arg).filter(token => token !== "vs");
    if (parts.length < 2) {
        return { text: "[ERROR: DIFF-STEP requires 'topic rel target1 vs target2' or 'formula1 vs formula2']\n", lines: 1 };
    }
    const lines = [];
    if (parts.length === 2 && (parts[0].includes("=") || parts[1].includes("="))) {
        const ast1 = parseMathAST(parts[0]);
        const ast2 = parseMathAST(parts[1]);
        lines.push(`Diffing Formula ASTs:`);
        lines.push(`  Expr 1: ${astToExprStr(ast1)}`);
        lines.push(`  Expr 2: ${astToExprStr(ast2)}`);
        lines.push(`\n--- AST 1 ---`);
        lines.push(formatAstTree(ast1, "  "));
        lines.push(`\n--- AST 2 ---`);
        lines.push(formatAstTree(ast2, "  "));
        return formatResult(`DIFF-STEP: formulas`, lines, remaining);
    }
    const topicId = parts[0];
    const relId = parts[1];
    const t1 = parts[2];
    const t2 = parts[parts.length - 1];
    const topics = await getTopics();
    const topic = findTopic(topics, topicId);
    if (!topic)
        return { text: `[ERROR: Unknown topic "${topicId}"]\n`, lines: 1 };
    const S = topic.createSystem({ sys: "SI" });
    const step1 = collectSteps(topic, "SI", S).find((s) => s.id === relId && s.targetVar === t1);
    const step2 = collectSteps(topic, "SI", S).find((s) => s.id === relId && s.targetVar === t2);
    if (!step1 || !step2)
        return { text: `[ERROR: Could not find both steps for '${t1}' and '${t2}']\n`, lines: 1 };
    const ast1 = parseMathAST(step1.rhsExpr);
    const ast2 = parseMathAST(step2.rhsExpr);
    lines.push(`Diffing Inverted Steps for ${relId}: ${t1} vs ${t2}`);
    lines.push(`  ${t1} = ${step1.rhsExpr}`);
    lines.push(`  ${t2} = ${step2.rhsExpr}`);
    lines.push(`\n--- AST for ${t1} ---`);
    lines.push(formatAstTree(ast1, "  "));
    lines.push(`\n--- AST for ${t2} ---`);
    lines.push(formatAstTree(ast2, "  "));
    return formatResult(`DIFF-STEP: ${relId} ${t1} vs ${t2}`, lines, remaining);
}
// ============================================================================
// 15. DIFF-DERIVE: Line-by-Line LaTeX Derivation Diff
// ============================================================================
export async function handleDiffDerive(arg, { remaining }) {
    const parts = splitWhitespaceTokens(arg);
    const topicId = parts[0];
    const relId = parts[1];
    const target = parts[2];
    if (!topicId || !relId || !target) {
        return { text: "[ERROR: DIFF-DERIVE requires: topic rel_id target [sys1=SI vs sys2=US]]\n", lines: 1 };
    }
    const topics = await getTopics();
    const topic = findTopic(topics, topicId);
    if (!topic)
        return { text: `[ERROR: Unknown topic "${topicId}"]\n`, lines: 1 };
    const lines = [];
    try {
        const S_si = topic.createSystem({ sys: "SI" });
        const S_us = topic.createSystem({ sys: "US" });
        const step_si = collectSteps(topic, "SI", S_si).find((s) => s.id === relId && s.targetVar === target);
        const step_us = collectSteps(topic, "US", S_us).find((s) => s.id === relId && s.targetVar === target);
        if (!step_si || !step_us)
            return { text: `[ERROR: Step '${relId} -> ${target}' not found in both systems]\n`, lines: 1 };
        const d_si = splitDerivRows(buildAlignedDerivation(step_si, S_si, [step_si], topic.varsDb, topic.solverRelations));
        const d_us = splitDerivRows(buildAlignedDerivation(step_us, S_us, [step_us], topic.varsDb, topic.solverRelations));
        lines.push(`Derivation Diff (SI vs US) for: ${relId} -> ${target}`);
        lines.push("--- SI (Line-by-Line) ---");
        d_si.forEach((l, i) => lines.push(`  [SI ${i + 1}] ${clip(l)}`));
        lines.push("\n--- US (Line-by-Line) ---");
        d_us.forEach((l, i) => lines.push(`  [US ${i + 1}] ${clip(l)}`));
    }
    catch (e) {
        lines.push(`[DIFF-DERIVE threw: ${e.message}]`);
    }
    return formatResult(`DIFF-DERIVE: ${topic.id} ${relId} -> ${target}`, lines, remaining);
}
// ============================================================================
// 16. ROUNDTRIP-STEP: AST Physics vs LaTeX Oracle Identity
// ============================================================================
export async function handleRoundtripStep(arg, { remaining }) {
    const resolved = await resolveStepCase(arg, "ROUNDTRIP-STEP requires: topic rel_id target [{var:unit,...}] [sys=SI|US] [seed=N]");
    if (resolved.error)
        return { text: resolved.error, lines: 1 };
    const { c, topic, S: S2, step, tUnit } = resolved;
    const lines = [];
    try {
        const derivation = buildAlignedDerivation(step, S2, [step], topic.varsDb, topic.solverRelations);
        const expected = step.expectedVal;
        lines.push(`Roundtrip Identity Test: ${c.relId} -> ${c.target}`);
        lines.push(`  Target Unit:        ${tUnit}`);
        lines.push(`  Expected Physics:   ${expected}`);
        let oracleOk = false;
        let oracleError = "";
        try {
            assertDerivationMatchesAnswer(derivation, expected, `${topic.id}/${c.relId}->${c.target}`, topic.varsDb, tUnit);
            oracleOk = true;
        }
        catch (e) {
            oracleError = e.message;
        }
        lines.push(`  LaTeX Oracle Match: ${oracleOk ? "PASS (Exact Match)" : `FAIL (${oracleError})`}`);
        lines.push(`\nRoundtrip Status: ${oracleOk ? "PERFECT NUMERICAL IDENTITY" : "DISCREPANCY DETECTED"}`);
    }
    catch (e) {
        lines.push(`[Roundtrip evaluation threw: ${e.message}]`);
    }
    return formatResult(`ROUNDTRIP-STEP: ${topic.id} ${c.relId} -> ${c.target}`, lines, remaining);
}
