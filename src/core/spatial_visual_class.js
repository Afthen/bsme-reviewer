function isLowercaseAscii(code) { return code >= 97 && code <= 122; }
function isDigitAscii(code) { return code >= 48 && code <= 57; }
function isWhitespaceAscii(code) { return code === 32 || code === 9 || code === 10 || code === 13 || code === 12; }
/** Validate space-separated CSS class tokens without regex-based parsing. */
export function isValidSpatialVisualClass(value) {
    if (typeof value !== "string" || value.length === 0)
        return false;
    let index = 0;
    let tokenStart = true;
    while (index < value.length) {
        const code = value.charCodeAt(index);
        if (isWhitespaceAscii(code)) {
            if (tokenStart)
                return false;
            tokenStart = true;
            while (index < value.length && isWhitespaceAscii(value.charCodeAt(index)))
                index += 1;
            if (index === value.length)
                return false;
            continue;
        }
        if (tokenStart) {
            if (!isLowercaseAscii(code))
                return false;
            tokenStart = false;
            index += 1;
            continue;
        }
        if (!isLowercaseAscii(code) && !isDigitAscii(code) && code !== 45)
            return false;
        index += 1;
    }
    return !tokenStart;
}
