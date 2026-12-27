function parseFiniteNumber(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
}
function parseNumericExpression(expression) {
    switch (expression.kind) {
        case "number":
            return parseFiniteNumber(expression.value);
        case "constant": {
            const name = expression.name.toLocaleLowerCase("en-US");
            if (name === "pi" || name === "π")
                return Math.PI;
            if (name === "e")
                return Math.E;
            return null;
        }
        case "group":
            return expression.expression ? parseNumericExpression(expression.expression) : null;
        case "call": {
            if (!expression.argument)
                return null;
            const value = parseNumericExpression(expression.argument);
            if (value === null)
                return null;
            if (expression.name === "sqrt" && value >= 0)
                return Math.sqrt(value);
            if (expression.name === "cbrt")
                return Math.cbrt(value);
            return null;
        }
        case "binary": {
            if (!expression.left || !expression.right)
                return null;
            const left = parseNumericExpression(expression.left);
            const right = parseNumericExpression(expression.right);
            if (left === null || right === null)
                return null;
            switch (expression.operator) {
                case "+": return left + right;
                case "-": return left - right;
                case "*": return left * right;
                case "/": return right === 0 ? null : left / right;
                default: return null;
            }
        }
        case "quantity":
            return null;
    }
}
function mergeExponents(left, right, sign) {
    const result = new Map(left);
    for (const [quantityId, exponent] of right) {
        const combined = (result.get(quantityId) ?? 0) + sign * exponent;
        if (Math.abs(combined) < 1e-12)
            result.delete(quantityId);
        else
            result.set(quantityId, combined);
    }
    return result;
}
function scaleMonomial(monomial, exponent) {
    const coefficient = Math.pow(monomial.coefficient, exponent);
    if (!Number.isFinite(coefficient) || coefficient <= 0)
        return null;
    const exponents = new Map();
    for (const [quantityId, value] of monomial.exponents) {
        const scaled = value * exponent;
        if (Math.abs(scaled) >= 1e-12)
            exponents.set(quantityId, scaled);
    }
    return Object.freeze({ coefficient, exponents });
}
function parseMonomial(expression) {
    switch (expression.kind) {
        case "number": {
            const coefficient = parseFiniteNumber(expression.value);
            return coefficient !== null && coefficient > 0
                ? Object.freeze({ coefficient, exponents: new Map() })
                : null;
        }
        case "constant": {
            const name = expression.name.toLocaleLowerCase("en-US");
            const coefficient = name === "pi" || name === "π" ? Math.PI : name === "e" ? Math.E : null;
            return coefficient === null ? null : Object.freeze({ coefficient, exponents: new Map() });
        }
        case "quantity":
            return Object.freeze({
                coefficient: 1,
                exponents: new Map([[expression.quantityId, 1]])
            });
        case "group":
            return expression.expression ? parseMonomial(expression.expression) : null;
        case "call": {
            if (!expression.argument)
                return null;
            const argument = parseMonomial(expression.argument);
            if (!argument)
                return null;
            if (expression.name === "sqrt")
                return scaleMonomial(argument, 0.5);
            if (expression.name === "cbrt")
                return scaleMonomial(argument, 1 / 3);
            return null;
        }
        case "binary": {
            if (!expression.left || !expression.right)
                return null;
            if (expression.operator === "^") {
                const base = parseMonomial(expression.left);
                const exponent = parseNumericExpression(expression.right);
                if (!base || exponent === null)
                    return null;
                return scaleMonomial(base, exponent);
            }
            if (expression.operator !== "*" && expression.operator !== "/")
                return null;
            const left = parseMonomial(expression.left);
            const right = parseMonomial(expression.right);
            if (!left || !right)
                return null;
            if (expression.operator === "/" && right.coefficient === 0)
                return null;
            const coefficient = expression.operator === "*"
                ? left.coefficient * right.coefficient
                : left.coefficient / right.coefficient;
            if (!Number.isFinite(coefficient) || coefficient <= 0)
                return null;
            return Object.freeze({
                coefficient,
                exponents: mergeExponents(left.exponents, right.exponents, expression.operator === "*" ? 1 : -1)
            });
        }
    }
}
function greatestCommonDivisor(left, right) {
    let a = Math.abs(left);
    let b = Math.abs(right);
    while (b !== 0) {
        const remainder = a % b;
        a = b;
        b = remainder;
    }
    return a || 1;
}
function rationalizeExponent(value) {
    if (!Number.isFinite(value) || Math.abs(value) < 1e-12)
        return null;
    for (let denominator = 1; denominator <= 24; denominator += 1) {
        const numerator = Math.round(value * denominator);
        if (!Number.isSafeInteger(numerator) || numerator === 0)
            continue;
        if (Math.abs(numerator / denominator - value) <= 1e-10) {
            const divisor = greatestCommonDivisor(numerator, denominator);
            return Object.freeze({
                numerator: numerator / divisor,
                denominator: denominator / divisor
            });
        }
    }
    return null;
}
function directQuantity(expression) {
    if (expression.kind === "quantity")
        return expression.quantityId;
    if (expression.kind === "group" && expression.expression)
        return directQuantity(expression.expression);
    return null;
}
function buildModel(relation, dependentQuantityId, monomial, exponentSign, segmentIndex) {
    const factors = [];
    for (const [quantityId, rawExponent] of [...monomial.exponents.entries()].sort(([a], [b]) => a.localeCompare(b))) {
        if (quantityId === dependentQuantityId || !relation.quantityIds.includes(quantityId))
            return null;
        const exponent = rationalizeExponent(rawExponent * exponentSign);
        if (!exponent)
            return null;
        factors.push(Object.freeze({
            quantityId,
            exponentNumerator: exponent.numerator,
            exponentDenominator: exponent.denominator
        }));
    }
    if (factors.length === 0 || !relation.quantityIds.includes(dependentQuantityId))
        return null;
    return Object.freeze({
        id: `${relation.id}:segment:${segmentIndex}`,
        dependentQuantityId,
        relationId: relation.id,
        factors: Object.freeze(factors),
        changes: Object.freeze([])
    });
}
/**
 * Discovers monomial proportionality laws from the normalized equation AST.
 * Sums, piecewise forms, unresolved symbols, and non-rational exponents fail closed.
 */
export function discoverProportionalityModels(relation) {
    if (!relation.solverCapable || relation.expression.status !== "parsed")
        return Object.freeze([]);
    const models = [];
    for (const equality of relation.expression.equalities) {
        const leftQuantityId = directQuantity(equality.left);
        const rightQuantityId = directQuantity(equality.right);
        if (leftQuantityId) {
            const monomial = parseMonomial(equality.right);
            if (!monomial || monomial.exponents.has(leftQuantityId))
                continue;
            const model = buildModel(relation, leftQuantityId, monomial, 1, equality.segmentIndex);
            if (model)
                models.push(model);
            continue;
        }
        if (rightQuantityId) {
            const monomial = parseMonomial(equality.left);
            if (!monomial || monomial.exponents.has(rightQuantityId))
                continue;
            const model = buildModel(relation, rightQuantityId, monomial, -1, equality.segmentIndex);
            if (model)
                models.push(model);
        }
    }
    return Object.freeze(models);
}
