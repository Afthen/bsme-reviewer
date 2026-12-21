/**
 * src/cas/ast.ts
 * ============================================================================
 * ARCHITECTURAL PILLAR I: The AST-first math compiler.
 * Mathematical formulas are structured abstract syntax trees. Serialization
 * preserves operator precedence and grouping.
 */
// ========================================================
// 1. LEXICAL ANALYZER
// ========================================================
export function tokenizeExpr(source) {
    const tokens = [];
    let index = 0;
    while (index < source.length) {
        const character = source[index];
        if (character === undefined)
            break;
        if (character === " " || character === "\t" || character === "\n") {
            index += 1;
            continue;
        }
        if ("+-*/^()=,".includes(character)) {
            tokens.push({ type: "op", val: character });
            index += 1;
            continue;
        }
        if (/[0-9]/.test(character) || (character === "." && /[0-9]/.test(source[index + 1] ?? ""))) {
            let value = "";
            while (index < source.length) {
                const digit = source[index];
                if (digit === undefined || !/[0-9.]/.test(digit))
                    break;
                value += digit;
                index += 1;
            }
            tokens.push({ type: "num", val: value });
            continue;
        }
        if (/[a-zA-Z_]/.test(character)) {
            let value = "";
            while (index < source.length) {
                const next = source[index];
                if (next === undefined || !/[a-zA-Z0-9_]/.test(next))
                    break;
                value += next;
                index += 1;
            }
            tokens.push({ type: "id", val: value });
            continue;
        }
        index += 1;
    }
    return tokens;
}
// ========================================================
// 2. RECURSIVE DESCENT PARSER
// ========================================================
export function parseMathAST(expression) {
    if (!expression)
        return null;
    const tokens = tokenizeExpr(expression);
    let position = 0;
    function peek() {
        return tokens[position];
    }
    function consume(expectedValue) {
        const token = tokens[position];
        if (expectedValue && (!token || token.val !== expectedValue))
            return undefined;
        position += 1;
        return token;
    }
    function parsePrimary() {
        const token = peek();
        if (!token)
            return null;
        if (token.val === "(") {
            consume("(");
            const expressionNode = parseAddSub();
            consume(")");
            return { type: "group", expr: expressionNode };
        }
        if (token.type === "num") {
            consume();
            return { type: "num", val: token.val };
        }
        if (token.type === "id") {
            consume();
            if (peek()?.val === "(") {
                consume("(");
                const argument = parseAddSub();
                consume(")");
                return { type: "call", fn: token.val, arg: argument };
            }
            return { type: "id", name: token.val };
        }
        return null;
    }
    function parsePower() {
        const left = parsePrimary();
        if (peek()?.val === "^") {
            consume("^");
            const right = parseUnary();
            return { type: "binary", op: "^", left, right };
        }
        return left;
    }
    function parseUnary() {
        if (peek()?.val === "-") {
            consume("-");
            const right = parseUnary();
            if (!right)
                return null;
            return { type: "binary", op: "-", left: { type: "num", val: "0" }, right };
        }
        return parsePower();
    }
    function parseMulDiv() {
        let left = parseUnary();
        while (true) {
            const operator = peek()?.val;
            if (operator !== "*" && operator !== "/")
                break;
            consume(operator);
            const right = parseUnary();
            left = { type: "binary", op: operator, left, right };
        }
        return left;
    }
    function parseAddSub() {
        let left = parseMulDiv();
        while (true) {
            const operator = peek()?.val;
            if (operator !== "+" && operator !== "-")
                break;
            consume(operator);
            const right = parseMulDiv();
            left = { type: "binary", op: operator, left, right };
        }
        return left;
    }
    const tree = parseAddSub();
    return position < tokens.length ? null : tree;
}
/**
 * Re-serializes an AST into an infix expression while preserving precedence.
 */
export function astToExprStr(node) {
    if (!node)
        return "";
    if (node.type === "num")
        return node.val;
    if (node.type === "id")
        return node.name;
    if (node.type === "group")
        return `(${astToExprStr(node.expr)})`;
    if (node.type === "call")
        return `${node.fn}(${astToExprStr(node.arg)})`;
    let leftString = astToExprStr(node.left);
    let rightString = astToExprStr(node.right);
    if (node.op === "/" && node.right?.type === "binary") {
        rightString = `(${rightString})`;
    }
    if (node.op === "/" &&
        node.left?.type === "binary" &&
        (node.left.op === "+" || node.left.op === "-")) {
        leftString = `(${leftString})`;
    }
    if (node.op === "*") {
        if (node.left?.type === "binary" &&
            (node.left.op === "+" || node.left.op === "-")) {
            leftString = `(${leftString})`;
        }
        if (node.right?.type === "binary" &&
            (node.right.op === "+" || node.right.op === "-")) {
            rightString = `(${rightString})`;
        }
    }
    if (node.op === "-" && node.left?.type === "num" && node.left.val === "0") {
        const needsParentheses = node.right?.type === "binary" &&
            (node.right.op === "+" || node.right.op === "-");
        return needsParentheses ? `-(${rightString})` : `-${rightString}`;
    }
    if (node.op === "-" &&
        node.right?.type === "binary" &&
        (node.right.op === "+" || node.right.op === "-")) {
        rightString = `(${rightString})`;
    }
    if (node.op === "^") {
        if (node.left?.type === "binary")
            leftString = `(${leftString})`;
        if (node.right?.type === "binary")
            rightString = `(${rightString})`;
    }
    return `${leftString} ${node.op} ${rightString}`;
}
// ========================================================
// 3. TREE INSPECTION
// ========================================================
export function getAstIdentifiers(node) {
    const identifiers = [];
    function walk(current) {
        if (!current)
            return;
        switch (current.type) {
            case "id":
                identifiers.push(current.name);
                break;
            case "group":
                walk(current.expr);
                break;
            case "call":
                walk(current.arg);
                break;
            case "binary":
                walk(current.left);
                walk(current.right);
                break;
            case "num":
                break;
        }
    }
    walk(node ?? null);
    return identifiers;
}
export function astHasVariable(node, targetVariable) {
    if (!node)
        return false;
    function walk(current) {
        if (!current)
            return false;
        switch (current.type) {
            case "id":
                return current.name === targetVariable;
            case "group":
                return walk(current.expr);
            case "call":
                return walk(current.arg);
            case "binary":
                return walk(current.left) || walk(current.right);
            case "num":
                return false;
        }
    }
    return walk(node);
}
export function countVariableOccurrences(node, targetVariable) {
    let count = 0;
    function walk(current) {
        if (!current)
            return;
        switch (current.type) {
            case "id":
                if (current.name === targetVariable)
                    count += 1;
                break;
            case "group":
                walk(current.expr);
                break;
            case "call":
                walk(current.arg);
                break;
            case "binary":
                walk(current.left);
                walk(current.right);
                break;
            case "num":
                break;
        }
    }
    walk(node ?? null);
    return count;
}
export function unwrapGroup(node) {
    let current = node;
    while (current?.type === "group") {
        current = current.expr;
    }
    return current;
}
// ========================================================
// 4. NUMERICAL AST EVALUATOR
// ========================================================
export function evalAST(node, state = {}, unitResolver = null) {
    if (!node)
        return Number.NaN;
    if (node.type === "num")
        return Number.parseFloat(node.val);
    if (node.type === "id") {
        if (node.name === "pi")
            return Math.PI;
        if (node.name === "e")
            return Math.E;
        const value = state[node.name];
        return typeof value === "number" ? value : Number.NaN;
    }
    if (node.type === "group")
        return evalAST(node.expr, state, unitResolver);
    if (node.type === "call") {
        let argumentValue = evalAST(node.arg, state, unitResolver);
        if (Number.isNaN(argumentValue))
            return Number.NaN;
        if (["sin", "cos", "tan"].includes(node.fn) && unitResolver) {
            const resolved = unitResolver(node.arg, argumentValue);
            if (typeof resolved === "number")
                argumentValue = resolved;
        }
        switch (node.fn) {
            case "sin": return Math.sin(argumentValue);
            case "cos": return Math.cos(argumentValue);
            case "tan": return Math.tan(argumentValue);
            case "asin": return Math.asin(argumentValue);
            case "acos": return Math.acos(argumentValue);
            case "atan": return Math.atan(argumentValue);
            case "sqrt": return Math.sqrt(argumentValue);
            case "exp": return Math.exp(argumentValue);
            case "ln":
            case "log": return Math.log(argumentValue);
            case "abs": return Math.abs(argumentValue);
            default: return Number.NaN;
        }
    }
    const left = evalAST(node.left, state, unitResolver);
    const right = evalAST(node.right, state, unitResolver);
    if (Number.isNaN(left) || Number.isNaN(right))
        return Number.NaN;
    switch (node.op) {
        case "+": return left + right;
        case "-": return left - right;
        case "*": return left * right;
        case "/": return right !== 0 ? left / right : Number.NaN;
        case "^": return Math.pow(left, right);
        default: return Number.NaN;
    }
}
