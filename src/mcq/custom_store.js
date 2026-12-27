const DB_NAME = "bsme_mcq_custom_v1";
const STORE_NAME = "sets";
const MAX_SET_QUESTIONS = 5000;
const MAX_QUESTION_TEXT = 20000;
const MAX_OPTION_TEXT = 8000;
const MAX_EXPLANATION_TEXT = 20000;
const MAX_SET_TEXT = 5_000_000;
function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
function boundedText(value, maxLength) {
    return typeof value === "string" && value.length <= maxLength;
}
function validQuestionId(value) {
    return (typeof value === "string" && value.trim().length > 0 && value.length <= 128) ||
        (typeof value === "number" && Number.isSafeInteger(value));
}
function normalizeAnswer(value) {
    return value.trim().toLowerCase().replace(/\s+/g, " ");
}
function isResolvableAnswer(value, options) {
    if (typeof value === "number") {
        return Number.isSafeInteger(value) && value >= 0 && value <= options.length;
    }
    if (typeof value !== "string" || !value.trim() || value.length > MAX_OPTION_TEXT)
        return false;
    const normalized = normalizeAnswer(value);
    if (options.some(option => normalizeAnswer(option) === normalized))
        return true;
    const letterMatch = value.match(/\b([A-F])\b/i);
    if (letterMatch?.[1]) {
        const index = letterMatch[1].toUpperCase().charCodeAt(0) - 65;
        if (index >= 0 && index < options.length)
            return true;
    }
    const numberMatch = value.match(/\b(\d+)\b/);
    if (numberMatch?.[1]) {
        const number = Number.parseInt(numberMatch[1], 10);
        if ((number >= 0 && number < options.length) || (number >= 1 && number <= options.length))
            return true;
    }
    return false;
}
function safeBaseUrl(value) {
    if (typeof value !== "string" || value.length > 2048 || typeof location === "undefined")
        return null;
    try {
        const url = new URL(value);
        return url.origin === location.origin &&
            (url.protocol === "https:" || url.protocol === "http:") ? value : null;
    }
    catch {
        return null;
    }
}
function safeImageSource(value) {
    if (typeof value !== "string" || value.length === 0 || value.length > 1_000_000)
        return false;
    if (/^data:image\/(?:png|jpeg|gif|webp|avif);base64,/i.test(value))
        return true;
    if (/^(?:https?:|blob:)/i.test(value)) {
        if (typeof location === "undefined")
            return false;
        try {
            const url = new URL(value);
            return url.origin === location.origin &&
                (url.protocol === "https:" || url.protocol === "http:" || url.protocol === "blob:");
        }
        catch {
            return false;
        }
    }
    const backslash = String.fromCharCode(92);
    if (value.startsWith("/") || value.includes(backslash) || value.includes(":"))
        return false;
    const path = value.startsWith("./") ? value.slice(2) : value;
    return path.length > 0 && path.split("/").every(part => part.length > 0 && part !== "." && part !== "..");
}
function safeQuestion(value, ids) {
    if (!isRecord(value) || !validQuestionId(value.id) ||
        typeof value.id === "number" && !Number.isSafeInteger(value.id) ||
        !boundedText(value.q, MAX_QUESTION_TEXT) || !value.q.trim() ||
        !Array.isArray(value.options) || value.options.length < 2 || value.options.length > 6 ||
        !value.options.every(option => boundedText(option, MAX_OPTION_TEXT) && option.trim().length > 0)) {
        return null;
    }
    const questionKey = String(value.id);
    if (ids.has(questionKey))
        return null;
    ids.add(questionKey);
    const options = value.options.filter((option) => boundedText(option, MAX_OPTION_TEXT) && option.trim().length > 0);
    if (options.length !== value.options.length)
        return null;
    if (new Set(options.map(normalizeAnswer)).size !== options.length)
        return null;
    const answer = value.answer || value.correctAnswer || (value.answer === 0 ? 0 : undefined);
    if (!isResolvableAnswer(answer, options))
        return null;
    const question = {
        id: value.id,
        q: value.q,
        options: [...options],
        answer
    };
    if (value.explanation === null || boundedText(value.explanation, MAX_EXPLANATION_TEXT)) {
        if (value.explanation !== undefined)
            question.explanation = value.explanation;
    }
    if (boundedText(value.imageAlt, 1000))
        question.imageAlt = value.imageAlt;
    if (boundedText(value.diagramId, 128))
        question.diagramId = value.diagramId;
    if (boundedText(value.diagramAlt, 2000))
        question.diagramAlt = value.diagramAlt;
    if (safeImageSource(value.image)) {
        question.image = value.image;
    }
    else if (isRecord(value.image) && safeImageSource(value.image.src)) {
        question.image = {
            src: value.image.src,
            ...(boundedText(value.image.alt, 1000) ? { alt: value.image.alt } : {})
        };
    }
    if (Array.isArray(value.sourcePage) && value.sourcePage.length <= 100) {
        const stringPages = value.sourcePage.filter((page) => typeof page === "string" && page.length <= 100);
        const numberPages = value.sourcePage.filter((page) => typeof page === "number" && Number.isSafeInteger(page) && page >= 0);
        if (stringPages.length === value.sourcePage.length)
            question.sourcePage = stringPages;
        else if (numberPages.length === value.sourcePage.length)
            question.sourcePage = numberPages;
    }
    if (Array.isArray(value.shuffle) && value.shuffle.length <= 6 &&
        value.shuffle.every(group => Array.isArray(group) &&
            group.length <= options.length &&
            group.every(index => typeof index === "number" && Number.isSafeInteger(index) && index >= 0 && index < options.length))) {
        question.shuffle = value.shuffle;
    }
    // Legacy custom sets do not own canonical assessment or spatial models.
    // Those fields are intentionally not copied from persisted records.
    return question;
}
function validateCustomSet(value, expectedId) {
    if (!isRecord(value) || value.id !== expectedId ||
        !boundedText(value.title, 240) || !value.title.trim() ||
        !Array.isArray(value.questions) || value.questions.length === 0 ||
        value.questions.length > MAX_SET_QUESTIONS)
        return null;
    const ids = new Set();
    const questions = [];
    let totalText = 0;
    for (const candidate of value.questions) {
        const question = safeQuestion(candidate, ids);
        if (!question)
            return null;
        totalText += question.q.length + question.options.reduce((sum, option) => sum + option.length, 0) +
            (question.explanation?.length ?? 0);
        if (totalText > MAX_SET_TEXT)
            return null;
        questions.push(question);
    }
    const set = {
        id: expectedId,
        title: value.title,
        count: questions.length,
        questions,
        isCustom: true
    };
    if (boundedText(value.subject, 160))
        set.subject = value.subject;
    if (boundedText(value.category, 160))
        set.category = value.category;
    const baseUrl = safeBaseUrl(value.baseUrl);
    if (baseUrl)
        set.baseUrl = baseUrl;
    return set;
}
function openDb() {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: "id" });
            }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error("Failed to open the custom MCQ database."));
    });
}
export async function listCustomManifests() {
    if (typeof indexedDB === "undefined")
        return [];
    const db = await openDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => {
            const rows = req.result || [];
            const manifests = [];
            if (Array.isArray(rows)) {
                for (const candidate of rows) {
                    if (!isRecord(candidate) || typeof candidate.id !== "string" ||
                        !candidate.id.trim() || candidate.id.length > 128)
                        continue;
                    const manifest = {
                        id: candidate.id,
                        title: boundedText(candidate.title, 240) && candidate.title.trim()
                            ? candidate.title : "Unavailable legacy question bank",
                        count: Array.isArray(candidate.questions) && candidate.questions.length <= MAX_SET_QUESTIONS
                            ? candidate.questions.length : 0,
                        isCustom: true
                    };
                    if (boundedText(candidate.subject, 160))
                        manifest.subject = candidate.subject;
                    if (boundedText(candidate.category, 160))
                        manifest.category = candidate.category;
                    manifests.push(manifest);
                }
            }
            resolve(manifests);
        };
        req.onerror = () => reject(req.error ?? new Error("Failed to list custom MCQ sets."));
    });
}
export async function loadCustomSet(id) {
    if (typeof indexedDB === "undefined" || typeof id !== "string" || !id.trim() || id.length > 128)
        return null;
    const db = await openDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => resolve(validateCustomSet(req.result, id));
        req.onerror = () => reject(req.error ?? new Error("Failed to load custom MCQ set."));
    });
}
export async function deleteCustomSet(id) {
    if (typeof indexedDB === "undefined")
        return;
    const db = await openDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error("Failed to delete custom MCQ set."));
    });
}
