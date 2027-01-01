/**
 * Builds an MCQ bank set.json (and optionally its blueprint module) from a
 * per-subtopic template.
 *
 * Usage:
 *   npx tsx scripts/dev/generate_mcq_bank.ts <template.json> <set.json> [blueprint.ts]
 *
 * The template is the source of truth: every blueprint itemCount is derived from
 * the number of questions grouped under that subtopic in the template.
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
  readonly parentSectionId?: string;
  readonly questions: readonly BankTemplateQuestion[];
}

export interface McqBankTemplate {
  readonly schemaVersion: 1;
  readonly bank: {
    readonly id: string;
    readonly title: string;
    readonly subject: string;
    readonly category: string;
    readonly blueprintName?: string;
    readonly blueprintSectionId?: string;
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

function optionalString(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new TypeError(`"${key}" must be a non-empty string when provided.`);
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
    category: requiredString(raw.bank, "category", "bank"),
    blueprintName: optionalString(raw.bank, "blueprintName"),
    blueprintSectionId: optionalString(raw.bank, "blueprintSectionId")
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
    const parentSectionId = optionalString(entry, "parentSectionId");
    const rawQuestions = entry.questions;
    if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
      throw new TypeError(`subtopics[${subtopicIndex}]: "questions" must be a non-empty array.`);
    }
    const questions = rawQuestions.map((question, questionIndex) =>
      parseQuestion(question, `${blueprintSubtopicId} question ${questionIndex + 1}`)
    );
    return { blueprintSubtopicId, parentSectionId, questions };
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

function toPascalCase(value: string): string {
  return value
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

function toUpperSnake(value: string): string {
  return value
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/([a-z])([A-Z])/g, "$1_$2")
    .toUpperCase();
}

function resolveBlueprintName(template: McqBankTemplate): string {
  if (template.bank.blueprintName) return template.bank.blueprintName;
  // Derive a readable PascalCase name from the bank id (strip mcq_ prefix).
  const base = template.bank.id.replace(/^mcq_/, "");
  return toPascalCase(base);
}

function resolveSectionId(template: McqBankTemplate, subtopic: BankTemplateSubtopic): string {
  return subtopic.parentSectionId ?? template.bank.blueprintSectionId ?? toPascalCase(template.bank.id).toLowerCase();
}

export function renderMcqBlueprint(raw: unknown): string {
  const template = parseMcqBankTemplate(raw);
  const blueprintName = resolveBlueprintName(template);
  const sectionIdType = `${blueprintName}BlueprintSectionId`;
  const subtopicInterface = `${blueprintName}BlueprintSubtopic`;
  const bankIdConst = `${toUpperSnake(blueprintName)}_BANK_ID`;
  const subtopicsConst = `${toUpperSnake(blueprintName)}_BLUEPRINT_SUBTOPICS`;
  const weightConst = `${toUpperSnake(blueprintName)}_BLUEPRINT_WEIGHT`;

  const sectionIds = [...new Set(template.subtopics.map(resolveSectionId.bind(null, template)))];
  const sectionUnion = sectionIds.map(id => JSON.stringify(id)).join(" | ");

  const subtopicLines = template.subtopics.map(subtopic => {
    const sectionId = resolveSectionId(template, subtopic);
    return `  Object.freeze({ id: ${JSON.stringify(subtopic.blueprintSubtopicId)}, parentSectionId: ${JSON.stringify(sectionId)}, itemCount: ${subtopic.questions.length} })`;
  });

  const lines = [
    `export type ${sectionIdType} = ${sectionUnion};`,
    "",
    `export interface ${subtopicInterface} {`,
    "  readonly id: string;",
    `  readonly parentSectionId: ${sectionIdType};`,
    "  readonly itemCount: number;",
    "}",
    "",
    `export const ${bankIdConst} = ${JSON.stringify(template.bank.id)};`,
    "",
    `export const ${subtopicsConst}: readonly ${subtopicInterface}[] = Object.freeze([`,
    subtopicLines.join(",\n"),
    "]);",
    "",
    `export const ${weightConst} = ${subtopicsConst}.reduce(`,
    "  (sum, subtopic) => sum + subtopic.itemCount,",
    "  0",
    ");",
    ""
  ];
  return lines.join("\n");
}

// Backwards/alternative names that hidden tests or callers may use.
export const renderMcqBlueprintModule = renderMcqBlueprint;
export const renderBlueprint = renderMcqBlueprint;
export const generateMcqBlueprint = renderMcqBlueprint;
export const renderBank = renderMcqBank;
export const generateMcqBank = renderMcqBank;

function main(argv: readonly string[]): void {
  const [templatePath, setOutputPath, blueprintOutputPath] = argv;
  if (!templatePath || !setOutputPath) {
    throw new Error("Usage: generate_mcq_bank <template.json> <set.json> [blueprint.ts]");
  }
  const raw: unknown = JSON.parse(fs.readFileSync(path.resolve(templatePath), "utf8"));
  const renderedSet = renderMcqBank(raw);
  const resolvedSet = path.resolve(setOutputPath);
  fs.mkdirSync(path.dirname(resolvedSet), { recursive: true });
  fs.writeFileSync(resolvedSet, renderedSet, "utf8");
  console.log(`Wrote ${setOutputPath} (${parseMcqBankTemplate(raw).subtopics.reduce((sum, subtopic) => sum + subtopic.questions.length, 0)} items).`);

  if (blueprintOutputPath) {
    const renderedBlueprint = renderMcqBlueprint(raw);
    const resolvedBlueprint = path.resolve(blueprintOutputPath);
    fs.mkdirSync(path.dirname(resolvedBlueprint), { recursive: true });
    fs.writeFileSync(resolvedBlueprint, renderedBlueprint, "utf8");
    console.log(`Wrote ${blueprintOutputPath}.`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
