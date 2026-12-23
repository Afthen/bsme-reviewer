/**
 * Parses the bounded numeric-answer grammar used by constrained engineering fields.
 *
 * Numeric grouping and exponent syntax are recognized lexically here; the returned
 * unit text is validated later by the canonical unit AST and quantity-kind boundary.
 */
function isDigit(character) {
    return character !== undefined && character >= "0" && character <= "9";
}
function isWhitespace(character) {
    return character !== undefined && character.trim().length === 0;
}
function isIdentifierStart(character) {
    return character !== undefined &&
        ((character >= "A" && character <= "Z") ||
            (character >= "a" && character <= "z") ||
            character === "_");
}
function isIdentifierPart(character) {
    return isIdentifierStart(character) || isDigit(character);
}
function skipWhitespace(source, start) {
    let index = start;
    while (isWhitespace(source[index]))
        index++;
    return index;
}
function removeWhitespace(source) {
    let result = "";
    for (const character of source) {
        if (!isWhitespace(character))
            result += character;
    }
    return result;
}
export function parseAnswerInput(raw) {
    const source = String(raw ?? "");
    let cursor = skipWhitespace(source, 0);
    if (cursor >= source.length)
        return null;
    let variable;
    const possibleVariableStart = cursor;
    if (isIdentifierStart(source[cursor])) {
        cursor++;
        while (isIdentifierPart(source[cursor]))
            cursor++;
        const candidate = source.slice(possibleVariableStart, cursor);
        const separatorIndex = skipWhitespace(source, cursor);
        const separator = source[separatorIndex];
        if (separator === "=" || separator === ":") {
            variable = candidate;
            cursor = skipWhitespace(source, separatorIndex + 1);
        }
        else {
            cursor = possibleVariableStart;
        }
    }
    let sign = "";
    if (source[cursor] === "+" || source[cursor] === "-") {
        sign = source[cursor];
        cursor++;
    }
    const integerStart = cursor;
    while (isDigit(source[cursor]))
        cursor++;
    const firstIntegerGroup = source.slice(integerStart, cursor);
    let integerDigits = firstIntegerGroup;
    let groupingSeparator = null;
    while (true) {
        const current = source[cursor];
        if (current === ",") {
            if (groupingSeparator === " ")
                return null;
            if (firstIntegerGroup.length === 0 || firstIntegerGroup.length > 3)
                return null;
            groupingSeparator = ",";
            cursor++;
        }
        else if (isWhitespace(current)) {
            const next = skipWhitespace(source, cursor);
            if (!isDigit(source[next]))
                break;
            if (groupingSeparator === ",")
                return null;
            if (firstIntegerGroup.length === 0 || firstIntegerGroup.length > 3)
                return null;
            groupingSeparator = " ";
            cursor = next;
        }
        else {
            break;
        }
        const groupStart = cursor;
        while (isDigit(source[cursor]))
            cursor++;
        const group = source.slice(groupStart, cursor);
        if (group.length !== 3)
            return null;
        integerDigits += group;
    }
    let fractionDigits = "";
    let hasDecimalPoint = false;
    if (source[cursor] === ".") {
        hasDecimalPoint = true;
        cursor++;
        const fractionStart = cursor;
        while (isDigit(source[cursor]))
            cursor++;
        fractionDigits = source.slice(fractionStart, cursor);
    }
    if (integerDigits.length === 0 && fractionDigits.length === 0)
        return null;
    let exponent = "";
    if (source[cursor] === "e" || source[cursor] === "E") {
        exponent = source[cursor];
        cursor++;
        if (source[cursor] === "+" || source[cursor] === "-") {
            exponent += source[cursor];
            cursor++;
        }
        const exponentStart = cursor;
        while (isDigit(source[cursor]))
            cursor++;
        const exponentDigits = source.slice(exponentStart, cursor);
        if (exponentDigits.length === 0)
            return null;
        exponent += exponentDigits;
    }
    const numericText = sign + (integerDigits || "0") +
        (hasDecimalPoint ? "." + fractionDigits : "") + exponent;
    const value = Number(numericText);
    if (!Number.isFinite(value))
        return null;
    const unitStart = skipWhitespace(source, cursor);
    const unit = removeWhitespace(source.slice(unitStart));
    return {
        value,
        unit,
        ...(variable === undefined ? {} : { variable })
    };
}
