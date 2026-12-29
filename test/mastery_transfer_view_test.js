import test from "node:test";
import assert from "node:assert/strict";
import { initMasteryTransfer } from "../src/ui/mastery/mastery_transfer_view.js";
class FakeElement {
    constructor() {
        this.listeners = new Map();
        this.children = [];
        this.dataset = {};
        this.textContent = "";
        this.value = "";
        this.files = [];
        this.disabled = false;
        this.open = false;
        this.removed = false;
    }
    addEventListener(type, callback) {
        const listeners = this.listeners.get(type) ?? [];
        listeners.push(callback);
        this.listeners.set(type, listeners);
    }
    dispatch(type, event = {}) {
        for (const callback of this.listeners.get(type) ?? [])
            callback({ target: this, currentTarget: this, ...event });
    }
    click() { this.dispatch("click"); }
    appendChild(child) { this.children.push(child); return child; }
    remove() { this.removed = true; }
    showModal() { this.open = true; }
    close() { this.open = false; this.dispatch("close"); }
    focus() { this.focused = true; }
}
class FakeFileReader {
    readAsText(file) {
        this.result = file.content;
        this.onload?.();
    }
}
function withMasteryTransferDom(run) {
    const previous = {
        document: globalThis.document,
        window: globalThis.window,
        FileReader: globalThis.FileReader,
        createObjectURL: URL.createObjectURL,
        revokeObjectURL: URL.revokeObjectURL
    };
    const ids = [
        "btn-export", "btn-import", "mastery-file-input", "mastery-import-dialog",
        "mastery-import-summary", "btn-confirm-mastery-merge", "btn-cancel-mastery-merge",
        "mastery-transfer-status"
    ];
    const tagNames = new Map([
        ["btn-export", "BUTTON"], ["btn-import", "BUTTON"], ["mastery-file-input", "INPUT"],
        ["mastery-import-dialog", "DIALOG"], ["btn-confirm-mastery-merge", "BUTTON"],
        ["btn-cancel-mastery-merge", "BUTTON"]
    ]);
    const elements = new Map(ids.map(id => {
        const element = new FakeElement();
        element.tagName = tagNames.get(id) ?? "DIV";
        return [id, element];
    }));
    const anchors = [];
    const body = new FakeElement();
    globalThis.document = {
        getElementById: id => elements.get(id) ?? null,
        createElement: tag => {
            assert.equal(tag, "a");
            const anchor = new FakeElement();
            anchors.push(anchor);
            return anchor;
        },
        body
    };
    globalThis.window = { setTimeout: callback => callback() };
    globalThis.FileReader = FakeFileReader;
    URL.createObjectURL = () => "blob:mastery-test";
    URL.revokeObjectURL = () => { };
    try {
        return run({ elements, anchors, body });
    }
    finally {
        if (previous.document === undefined)
            delete globalThis.document;
        else
            globalThis.document = previous.document;
        if (previous.window === undefined)
            delete globalThis.window;
        else
            globalThis.window = previous.window;
        if (previous.FileReader === undefined)
            delete globalThis.FileReader;
        else
            globalThis.FileReader = previous.FileReader;
        URL.createObjectURL = previous.createObjectURL;
        URL.revokeObjectURL = previous.revokeObjectURL;
    }
}
const validPayload = {
    success: true,
    version: 5,
    masteryReplicas: { device: { records: { statics: {}, dynamics: {} } } },
    masteryWorkVector: {},
    mcqReplicas: { device: { questions: { questionA: {} } } },
    unitConversionReplicas: {},
    unitConversionFlags: { flags: { factorA: { active: true }, factorB: { active: false } } }
};
test("mastery export creates a dated JSON download and announces success", () => {
    withMasteryTransferDom(({ elements, anchors }) => {
        initMasteryTransfer({
            exportMasteryJSON: () => '{"version":7}',
            parseMasteryPayload: () => validPayload,
            importMasteryJSON: () => ({ success: true }),
            onImported: async () => { }
        });
        elements.get("btn-export").click();
        assert.equal(anchors.length, 1);
        assert.match(anchors[0].download, /^bsme-mastery-\d{4}-\d{2}-\d{2}\.json$/);
        assert.equal(anchors[0].href, "blob:mastery-test");
        assert.equal(anchors[0].removed, true);
        assert.equal(elements.get("mastery-transfer-status").textContent, "Mastery data exported. Keep the JSON file somewhere safe to transfer it to another device.");
    });
});
test("mastery import previews validated counts and merges only after explicit confirmation", async () => {
    await withMasteryTransferDom(async ({ elements }) => {
        let imported = 0;
        let refreshed = 0;
        initMasteryTransfer({
            exportMasteryJSON: () => "{}",
            parseMasteryPayload: () => validPayload,
            importMasteryJSON: json => {
                assert.equal(json, '{"backup":true}');
                imported += 1;
                return { success: true };
            },
            onImported: async () => { refreshed += 1; }
        });
        elements.get("btn-import").click();
        const fileInput = elements.get("mastery-file-input");
        fileInput.files = [{ size: 20, name: "backup.json", content: '{"backup":true}' }];
        fileInput.dispatch("change");
        const dialog = elements.get("mastery-import-dialog");
        assert.equal(dialog.open, true);
        assert.match(elements.get("mastery-import-summary").textContent, /backup\.json · 2 formula mastery records · 1 MCQ records · 1 flagged conversion factors/);
        assert.equal(imported, 0, "reading and previewing a backup must not mutate learner evidence");
        elements.get("btn-confirm-mastery-merge").click();
        await Promise.resolve();
        assert.equal(imported, 1);
        assert.equal(refreshed, 1);
        assert.equal(dialog.open, false);
        assert.match(elements.get("mastery-transfer-status").textContent, /^Progress merged/);
    });
});
test("malformed and oversized mastery backups fail closed without opening the merge dialog", () => {
    withMasteryTransferDom(({ elements }) => {
        initMasteryTransfer({
            exportMasteryJSON: () => "{}",
            parseMasteryPayload: () => ({ success: false, reason: "Unsupported schema" }),
            importMasteryJSON: () => ({ success: true }),
            onImported: async () => { }
        });
        const input = elements.get("mastery-file-input");
        input.files = [{ size: 12 * 1024 * 1024, name: "large.json", content: "{}" }];
        input.dispatch("change");
        assert.match(elements.get("mastery-transfer-status").textContent, /10 MB import limit/);
        assert.equal(elements.get("mastery-import-dialog").open, false);
        input.files = [{ size: 12, name: "bad.json", content: "{}" }];
        input.dispatch("change");
        assert.match(elements.get("mastery-transfer-status").textContent, /Unsupported schema/);
        assert.equal(elements.get("mastery-import-dialog").open, false);
    });
});
