import { parseMathAST } from "@cas/ast.js";
import { resolveCanonicalKey } from "@cas/algebra.js";
export function toLatexSymbol(name, varsDb = {}) {
    const canonicalSymbol = varsDb[resolveCanonicalKey(name, varsDb)]?.symbol;
    if (canonicalSymbol)
        return canonicalSymbol;
    const directSymbol = varsDb[name]?.symbol;
    if (directSymbol)
        return directSymbol;
    if (name === "pi")
        return "\\pi";
    if (name === "phi")
        return "\\phi";
    if (name === "phin" || name === "phi_n")
        return "\\phi_n";
    if (name === "psi")
        return "\\psi";
    return name;
}
export function stripOuterParens(texStr) {
    let s = (texStr || "").trim();
    let changed = true;
    while (changed) {
        changed = false;
        s = s.trim();
        if (s.startsWith("\\left(") && s.endsWith("\\right)")) {
            let d = 0, wraps = true;
            for (let i = 0; i < s.length - 7; i++) {
                if (s.startsWith("\\left(", i))
                    d++;
                else if (s.startsWith("\\right)", i))
                    d--;
                if (d === 0 && i < s.length - 7) {
                    wraps = false;
                    break;
                }
            }
            if (wraps) {
                s = s.slice(6, -7).trim();
                changed = true;
                continue;
            }
        }
        if (s.startsWith("(") && s.endsWith(")")) {
            let d = 0, wraps = true;
            for (let i = 0; i < s.length - 1; i++) {
                if (s[i] === "(")
                    d++;
                else if (s[i] === ")")
                    d--;
                if (d === 0) {
                    wraps = false;
                    break;
                }
            }
            if (wraps) {
                s = s.slice(1, -1).trim();
                changed = true;
                continue;
            }
        }
    }
    return s;
}
function collectProductFactors(node, factors = []) {
    const current = unwrapGroup(node);
    if (current?.type === "binary" && current.op === "*") {
        collectProductFactors(current.left, factors);
        collectProductFactors(current.right, factors);
    }
    else {
        factors.push(node ?? null);
    }
    return factors;
}
function formatProductFactor(node, substituteMap, varsDb, index, previousNode = null) {
    const inner = unwrapGroup(node);
    const tex = astToLatex(node, substituteMap, varsDb);
    if (index === 0) {
        if (inner?.type === "binary" && (inner.op === "+" || inner.op === "-")) {
            return `(${stripOuterParens(tex)})`;
        }
        return tex;
    }
    if (inner?.type === "num" && unwrapGroup(previousNode)?.type === "num") {
        return tex;
    }
    const baseType = inner?.type === "binary" && inner.op === "^" ? unwrapGroup(inner.left)?.type : undefined;
    if (inner?.type === "binary" && inner.op === "^" && (baseType === "id" || baseType === "num")) {
        const base = stripOuterParens(astToLatex(inner.left, substituteMap, varsDb));
        const exponent = stripOuterParens(astToLatex(inner.right, substituteMap, varsDb));
        return `(${base})^{${exponent}}`;
    }
    return `(${stripOuterParens(tex)})`;
}
export function astToLatex(node, substituteMap = null, varsDb = {}) {
    if (!node)
        return "";
    if (node.type === "num")
        return node.val;
    if (node.type === "id") {
        const substituted = substituteMap?.[node.name];
        return substituted !== undefined ? substituted : toLatexSymbol(node.name, varsDb);
    }
    if (node.type === "group") {
        let innerNode = node.expr;
        while (innerNode && innerNode.type === "group")
            innerNode = innerNode.expr;
        if (!innerNode)
            return "";
        // Smart Parens: numbers, variables, function calls, and power expressions do not need outer parens
        if (innerNode.type === "num" ||
            innerNode.type === "id" ||
            innerNode.type === "call" ||
            (innerNode.type === "binary" && innerNode.op === "^")) {
            return astToLatex(innerNode, substituteMap, varsDb);
        }
        return `(${stripOuterParens(astToLatex(innerNode, substituteMap, varsDb))})`;
    }
    if (node.type === "call") {
        const argInner = unwrapGroup(node.arg);
        if (!argInner)
            return "";
        const isSubstitutedNum = substituteMap !== null && ((argInner.type === "id" && substituteMap[argInner.name] !== undefined) ||
            argInner.type === "num");
        const innerTex = stripOuterParens(astToLatex(argInner, substituteMap, varsDb));
        // Parens only added when substituted with numeric values e.g. \cos(30 \, °)
        // Symbolic forms omit parens for standard Greek/variable names e.g. \cos\psi
        const needsParens = isSubstitutedNum || argInner.type === "binary";
        const wrappedArg = needsParens ? `(${innerTex})` : ` ${innerTex}`;
        switch (node.fn) {
            case "sqrt": return `\\sqrt{${innerTex}}`;
            case "cos": return `\\cos${wrappedArg}`;
            case "sin": return `\\sin${wrappedArg}`;
            case "tan": return `\\tan${wrappedArg}`;
            case "atan": return `\\tan^{-1}\\left(${innerTex}\\right)`;
            case "acos": return `\\cos^{-1}\\left(${innerTex}\\right)`;
            case "asin": return `\\sin^{-1}\\left(${innerTex}\\right)`;
            case "exp": return `e^{${innerTex}}`;
            case "ln": return `\\ln\\left(${innerTex}\\right)`;
            default: return `\\text{${node.fn}}\\left(${innerTex}\\right)`;
        }
    }
    if (node.type === "binary") {
        if (node.op === "/") {
            return `\\cfrac{${stripOuterParens(astToLatex(node.left, substituteMap, varsDb))}}{${stripOuterParens(astToLatex(node.right, substituteMap, varsDb))}}`;
        }
        if (node.op === "*") {
            const factors = collectProductFactors(node);
            const rendered = factors.map((factor, index) => ({
                factor,
                tex: formatProductFactor(factor, substituteMap, varsDb, index, factors[index - 1] || null)
            }));
            return rendered.reduce((output, current, index) => {
                if (index === 0)
                    return current.tex;
                const previous = rendered[index - 1];
                if (!previous)
                    return current.tex;
                const previousNode = unwrapGroup(previous.factor);
                const currentNode = unwrapGroup(current.factor);
                const previousCarriesUnit = previous.tex.includes("\\text{");
                const currentCarriesUnit = current.tex.includes("\\text{");
                const explicitProduct = ((previousNode?.type === "num" || previousCarriesUnit) &&
                    (currentNode?.type === "num" || currentCarriesUnit));
                return output + (explicitProduct ? " \\cdot " : "") + current.tex;
            }, "");
        }
        if (node.op === "+") {
            return `${astToLatex(node.left, substituteMap, varsDb)} + ${astToLatex(node.right, substituteMap, varsDb)}`;
        }
        if (node.op === "-") {
            if (node.left?.type === "num" && node.left.val === "0") {
                const uR = unwrapGroup(node.right);
                const rightTex = astToLatex(node.right, substituteMap, varsDb);
                const needParens = uR?.type === "binary" && (uR.op === "+" || uR.op === "-");
                return needParens ? `-(${stripOuterParens(rightTex)})` : `-${rightTex}`;
            }
            return `${astToLatex(node.left, substituteMap, varsDb)} - ${astToLatex(node.right, substituteMap, varsDb)}`;
        }
        if (node.op === "^") {
            // Clean trig power formatting e.g. \cos^2\psi or \cos^2(25^\circ)
            const uL = unwrapGroup(node.left);
            if (uL?.type === "call" && ["cos", "sin", "tan"].includes(uL.fn)) {
                const expTex = stripOuterParens(astToLatex(node.right, substituteMap, varsDb));
                const argInner = unwrapGroup(uL.arg);
                if (!argInner)
                    return "";
                const isSubstitutedNum = substituteMap !== null && ((argInner.type === "id" && substituteMap[argInner.name] !== undefined) ||
                    argInner.type === "num");
                const innerTex = stripOuterParens(astToLatex(argInner, substituteMap, varsDb));
                const wrappedArg = (isSubstitutedNum || argInner.type === "binary") ? `(${innerTex})` : ` ${innerTex}`;
                return `${uL.fn === "cos" ? "\\cos" : uL.fn === "sin" ? "\\sin" : "\\tan"}^{${expTex}}${wrappedArg}`;
            }
            let leftTex = astToLatex(node.left, substituteMap, varsDb);
            if ((uL?.type === "binary" && uL.op === "^") || leftTex.includes("\\times")) {
                leftTex = `(${stripOuterParens(leftTex)})`;
            }
            const expTex = stripOuterParens(astToLatex(node.right, substituteMap, varsDb));
            return `{${leftTex}}^{${expTex}}`;
        }
    }
    return "";
}
function unwrapGroup(node) {
    let n = node;
    while (n && n.type === "group")
        n = n.expr;
    return n;
}
export function casToTex(exprStr, varsDb = {}) {
    if (!exprStr)
        return "";
    if (exprStr.includes("=")) {
        return exprStr
            .split("=")
            .map(part => {
            const ast = parseMathAST(part.trim());
            return ast ? astToLatex(ast, null, varsDb) : part.trim();
        })
            .join(" = ");
    }
    const ast = parseMathAST(exprStr);
    return ast ? astToLatex(ast, null, varsDb) : exprStr;
}
