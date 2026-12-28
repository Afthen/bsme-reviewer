import test from "node:test";
import assert from "node:assert/strict";
import {
  getStructuredAssessmentStorageIssues,
  persistAssessmentAttempt,
  persistStructuredAssessmentDraft
} from "../src/ui/structured_assessment_view.js";

const EVIDENCE_KEY = "bsme.assessmentEvidence.v1";
const DRAFT_KEY = "bsme.assessmentDrafts.v1";

function installStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  const storage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    clear() { values.clear(); }
  };
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
  return {
    storage,
    values,
    restore() {
      if (previous) Object.defineProperty(globalThis, "localStorage", previous);
      else delete globalThis.localStorage;
    }
  };
}

const attempt = {
  version: 1,
  questionId: "question:power",
  submittedAt: 100,
  submission: { kind: "structured", fields: {} },
  evaluation: { status: "incorrect", score: 0, feedback: "Incorrect." }
};

const draft = { kind: "structured", fields: {} };

test("malformed persisted assessment evidence is preserved and blocks subsequent writes", () => {
  const fixture = installStorage({ [EVIDENCE_KEY]: "{malformed-json" });
  try {
    const original = fixture.values.get(EVIDENCE_KEY);
    const issues = getStructuredAssessmentStorageIssues();
    assert.ok(issues.some(issue => issue.includes("Saved assessment evidence")));
    assert.equal(persistAssessmentAttempt(attempt), false);
    assert.equal(fixture.values.get(EVIDENCE_KEY), original);
  } finally {
    fixture.restore();
  }
});

test("schema-invalid persisted assessment evidence is preserved rather than filtered on save", () => {
  const raw = JSON.stringify([{ version: 99, questionId: "question:future", submittedAt: 10, submission: { kind: "structured", fields: {} } }]);
  const fixture = installStorage({ [EVIDENCE_KEY]: raw });
  try {
    assert.ok(getStructuredAssessmentStorageIssues().some(issue => issue.includes("unsupported or malformed")));
    assert.equal(persistAssessmentAttempt(attempt), false);
    assert.equal(fixture.values.get(EVIDENCE_KEY), raw);
  } finally {
    fixture.restore();
  }
});

test("malformed persisted drafts are preserved and block subsequent draft writes", () => {
  const fixture = installStorage({ [DRAFT_KEY]: "not-json" });
  try {
    const original = fixture.values.get(DRAFT_KEY);
    assert.ok(getStructuredAssessmentStorageIssues().some(issue => issue.includes("Saved assessment drafts")));
    assert.equal(persistStructuredAssessmentDraft("question:power", "activity:1", draft), false);
    assert.equal(fixture.values.get(DRAFT_KEY), original);
  } finally {
    fixture.restore();
  }
});

test("valid assessment evidence appends without trusting or rewriting prior records", () => {
  const previous = [{ version: 1, questionId: "question:old", submittedAt: 50, submission: { kind: "structured", fields: {} } }];
  const fixture = installStorage({ [EVIDENCE_KEY]: JSON.stringify(previous) });
  try {
    assert.equal(persistAssessmentAttempt(attempt), true);
    const stored = JSON.parse(fixture.values.get(EVIDENCE_KEY));
    assert.equal(stored.length, 2);
    assert.equal(stored[0].questionId, "question:old");
    assert.equal(stored[1].questionId, "question:power");
  } finally {
    fixture.restore();
  }
});

test("missing persistent browser storage is reported and never reported as a successful save", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  try {
    delete globalThis.localStorage;
    assert.equal(persistAssessmentAttempt(attempt), false);
    assert.ok(getStructuredAssessmentStorageIssues().some(issue => issue.includes("persistent browser storage is unavailable")));
  } finally {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
  }
});
