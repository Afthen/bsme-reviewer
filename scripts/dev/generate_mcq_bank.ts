/**
 * Builds an MCQ bank set.json from a per-subtopic template.
 * Usage:
 *   node --import ./scripts/ci/alias_loader.mjs scripts/dev/generate_mcq_bank.js <template.json> <set.json>
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

interface BankTemplateQuestion {
  readonly q: string;
  readonly options: readonly string[];
  readonly answer: string;
  readonly explanation: string;
}

interface BankTemplateSubtopic {
  readonly blueprintSubtopicId: string;
  readonly questions: readonly BankTemplateQuestion[];
}

export interface McqBankTemplate {
  readonly schemaVersion: 1;
  readonly bank: {
    readonly id: string;
    readonly title: string;
    readonly subject: string;
    readonly category: string;
  };
  readonly subtopics: readonly BankTemplateSubtopic[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredString(record: Record<string, unknown>, key: string, context: string): string {
  const value = record[key];
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new TypeError(`${context}: "${key}" must be a non-empty string.`);
  }
  return value;
}

function parseQuestion(raw: unknown, context: string): BankTemplateQuestion {
  if (!isRecord(raw)) throw new TypeError(`${context}: question must be an object.`);
  const q = requiredString(raw, "q", context);
  const answer = requiredString(raw, "answer", context);
  const explanation = requiredString(raw, "explanation", context);
  const rawOptions = raw.options;
  if (!Array.isArray(rawOptions) || rawOptions.length < 2) {
    throw new TypeError(`${context}: "options" must be an array with at least two entries.`);
  }
  const options = rawOptions.map((option, index) => {
    if (typeof option !== "string" || option.trim().length === 0) {
      throw new TypeError(`${context}: option ${index} must be a non-empty string.`);
    }
    return option;
  });
  if (new Set(options.map(option => option.trim())).size !== options.length) {
    throw new TypeError(`${context}: options must be distinct.`);
  }
  if (!options.includes(answer)) {
    throw new TypeError(`${context}: answer must match one option.`);
  }
  return { q, options, answer, explanation };
}

export function parseMcqBankTemplate(raw: unknown): McqBankTemplate {
  if (!isRecord(raw)) throw new TypeError("Template must be a JSON object.");
  if (raw.schemaVersion !== 1) throw new TypeError("Template schemaVersion must be 1.");
  if (!isRecord(raw.bank)) throw new TypeError('Template "bank" must be an object.');
  const bank = {
    id: requiredString(raw.bank, "id", "bank"),
    title: requiredString(raw.bank, "title", "bank"),
    subject: requiredString(raw.bank, "subject", "bank"),
    category: requiredString(raw.bank, "category", "bank")
  };
  const rawSubtopics = raw.subtopics;
  if (!Array.isArray(rawSubtopics) || rawSubtopics.length === 0) {
    throw new TypeError('Template "subtopics" must be a non-empty array.');
  }
  const seenSubtopics = new Set<string>();
  const subtopics = rawSubtopics.map((entry, subtopicIndex) => {
    if (!isRecord(entry)) throw new TypeError(`subtopics[${subtopicIndex}] must be an object.`);
    const blueprintSubtopicId = requiredString(entry, "blueprintSubtopicId", `subtopics[${subtopicIndex}]`);
    if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/.test(blueprintSubtopicId)) {
      throw new TypeError(`subtopics[${subtopicIndex}]: invalid blueprintSubtopicId "${blueprintSubtopicId}".`);
    }
    if (seenSubtopics.has(blueprintSubtopicId)) {
      throw new TypeError(`Duplicate blueprintSubtopicId "${blueprintSubtopicId}".`);
    }
    seenSubtopics.add(blueprintSubtopicId);
    const rawQuestions = entry.questions;
    if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
      throw new TypeError(`subtopics[${subtopicIndex}]: "questions" must be a non-empty array.`);
    }
    const questions = rawQuestions.map((question, questionIndex) =>
      parseQuestion(question, `${blueprintSubtopicId} question ${questionIndex + 1}`)
    );
    return { blueprintSubtopicId, questions };
  });
  return { schemaVersion: 1, bank, subtopics };
}

export function renderMcqBank(raw: unknown): string {
  const template = parseMcqBankTemplate(raw);
  const questions: Record<string, unknown>[] = [];
  for (const subtopic of template.subtopics) {
    for (const question of subtopic.questions) {
      questions.push({
        id: questions.length + 1,
        blueprintSubtopicId: subtopic.blueprintSubtopicId,
        q: question.q,
        options: [...question.options],
        answer: question.answer,
        explanation: question.explanation
      });
    }
  }
  const lines = [
    "{",
    `  "id": ${JSON.stringify(template.bank.id)},`,
    `  "title": ${JSON.stringify(template.bank.title)},`,
    `  "subject": ${JSON.stringify(template.bank.subject)},`,
    `  "category": ${JSON.stringify(template.bank.category)},`,
    `  "questions": [`
  ];
  questions.forEach((question, index) => {
    lines.push(`    ${JSON.stringify(question)}${index === questions.length - 1 ? "" : ","}`);
  });
  lines.push("  ]", "}");
  return lines.join("\n") + "\n";
}

function main(argv: readonly string[]): void {
  const [templatePath, outputPath] = argv;
  if (!templatePath || !outputPath) {
    throw new Error("Usage: generate_mcq_bank <template.json> <set.json>");
  }
  const raw: unknown = JSON.parse(fs.readFileSync(path.resolve(templatePath), "utf8"));
  const output = renderMcqBank(raw);
  const resolvedOutput = path.resolve(outputPath);
  fs.mkdirSync(path.dirname(resolvedOutput), { recursive: true });
  fs.writeFileSync(resolvedOutput, output, "utf8");
  console.log(`Wrote ${outputPath} (${parseMcqBankTemplate(raw).subtopics.reduce((sum, subtopic) => sum + subtopic.questions.length, 0)} items).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
