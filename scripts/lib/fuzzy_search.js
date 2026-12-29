/**
 * Pure lexical fuzzy matching for GREP -f.
 * This module knows about strings and similarity scores, not repository IO.
 */
function normalizeFuzzyWord(value) {
    const word = value.toLowerCase();
    if (word.length > 5 && word.endsWith("ies"))
        return `${word.slice(0, -3)}y`;
    if (word.length > 6 && word.endsWith("ing"))
        return word.slice(0, -3);
    if (word.length > 5 && word.endsWith("ed"))
        return word.slice(0, -2);
    return word;
}
function fuzzyWordsInLine(line) {
    const words = new Set();
    for (const token of line.match(/[A-Za-z0-9_$]+/g) || []) {
        words.add(token.toLowerCase());
        const expanded = token
            .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
            .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
            .replace(/[_$]+/g, " ");
        for (const part of expanded.split(/\s+/)) {
            if (part)
                words.add(part.toLowerCase());
        }
    }
    return [...words];
}
export function fuzzyQueryTerms(term) {
    return [...new Set((term.match(/[A-Za-z0-9_$]+/g) || []).map((word) => word.toLowerCase()))];
}
function maxFuzzyDistance(length) {
    if (length < 4)
        return 0;
    if (length <= 6)
        return 1;
    if (length <= 11)
        return 2;
    return 3;
}
function boundedEditDistance(a, b, limit) {
    if (Math.abs(a.length - b.length) > limit)
        return limit + 1;
    let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const current = new Array(b.length + 1).fill(limit + 1);
        current[0] = i;
        const start = Math.max(1, i - limit);
        const end = Math.min(b.length, i + limit);
        let rowMin = current[0];
        for (let j = start; j <= end; j++) {
            current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            rowMin = Math.min(rowMin, current[j]);
        }
        if (rowMin > limit)
            return limit + 1;
        previous = current;
    }
    return Math.min(previous[b.length], limit + 1);
}
function characterNgramDice(a, b) {
    const size = Math.min(a.length, b.length) >= 8 ? 3 : 2;
    const grams = (value) => {
        const out = new Set();
        for (let i = 0; i <= value.length - size; i++)
            out.add(value.slice(i, i + size));
        return out;
    };
    const left = grams(a);
    const right = grams(b);
    if (!left.size || !right.size)
        return 0;
    let shared = 0;
    for (const gram of left)
        if (right.has(gram))
            shared++;
    return (2 * shared) / (left.size + right.size);
}
function fuzzyTokenScore(query, candidate) {
    const q = normalizeFuzzyWord(query);
    const c = normalizeFuzzyWord(candidate);
    if (!q || !c)
        return 0;
    if (q === c)
        return 1;
    if (q.length >= 4 && c.includes(q))
        return 0.98;
    if (c.length >= 4 && q.includes(c) && c.length >= Math.max(4, q.length - 2))
        return 0.95;
    const limit = maxFuzzyDistance(q.length);
    if (limit > 0) {
        const distance = boundedEditDistance(q, c, limit);
        if (distance <= limit) {
            const score = 1 - distance / Math.max(q.length, c.length);
            if (score >= 0.72)
                return score;
        }
    }
    if (Math.min(q.length, c.length) >= 6) {
        const score = characterNgramDice(q, c);
        if (score >= 0.76)
            return score * 0.95;
    }
    return 0;
}
export function fuzzyLineScore(line, terms, originalTerm) {
    if (!terms.length)
        return line.toLowerCase().includes(originalTerm.toLowerCase()) ? 1 : 0;
    const words = fuzzyWordsInLine(line);
    let total = 0;
    for (const term of terms) {
        let best = 0;
        for (const word of words) {
            best = Math.max(best, fuzzyTokenScore(term, word));
            if (best === 1)
                break;
        }
        if (best === 0)
            return 0;
        total += best;
    }
    return total / terms.length;
}
export function mergeWindows(indices, ctx, total) {
    const windows = [];
    for (const i of indices) {
        const lo = Math.max(0, i - ctx);
        const hi = Math.min(total - 1, i + ctx);
        const last = windows[windows.length - 1];
        if (last && lo <= last[1] + 1)
            last[1] = Math.max(last[1], hi);
        else
            windows.push([lo, hi]);
    }
    return windows;
}
