import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MAP_PATH = path.join(ROOT, "docs/pedagogy-screen-map.md");
const EVIDENCE_PATH = path.join(ROOT, "docs/learning-ux-evidence.md");
const REPO_ROOTS = ["src/", "test/", "docs/", "scripts/", "styles/", "types/", ".github/"];
const EVIDENCE_ROOTS = ["test/", "docs/", "scripts/"];
const CODE_TOKEN = /`([^`]+)`/g;
const JOURNEY_ENTRY = /^`([^`]+)`:\s*`([^`]+)`$/;
const EVIDENCE_ID = /^E\d+$/;

function walkEntries(directory = ""): string[] {
  const absolute = path.join(ROOT, directory);
  if (!fs.existsSync(absolute)) return [];
  const entries: string[] = [];
  for (const entry of fs.readdirSync(absolute, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git") continue;
    const relative = path.posix.join(directory, entry.name);
    entries.push(relative);
    if (entry.isDirectory()) entries.push(...walkEntries(relative));
  }
  return entries;
}

const REPO_ENTRIES = walkEntries();
const NEWLINE = /\r?\n/;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function repositoryPathExists(reference: string): boolean {
  if (reference.includes("*")) {
    const pattern = reference
      .split("**")
      .map(part => part.split("*").map(escapeRegex).join("[^/]*"))
      .join(".*");
    const regex = new RegExp(`^${pattern}$`);
    return REPO_ENTRIES.some(entry => regex.test(entry));
  }
  return fs.existsSync(path.join(ROOT, reference));
}

function extractPathTokens(markdown: string): string[] {
  const tokens = new Set<string>();
  for (const match of markdown.matchAll(CODE_TOKEN)) {
    const token = match[1]?.trim() ?? "";
    if (REPO_ROOTS.some(prefix => token.startsWith(prefix))) tokens.add(token);
  }
  return [...tokens].sort();
}

interface TableRow {
  readonly cells: readonly string[];
}

function parseTableRows(sectionBody: string): TableRow[] {
  const rows: TableRow[] = [];
  for (const line of sectionBody.split(NEWLINE)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|") || !trimmed.endsWith("|")) continue;
    const cells = trimmed.slice(1, -1).split("|").map(cell => cell.trim());
    if (cells.length === 0) continue;
    if (cells.every(cell => /^:?-{3,}:?$/.test(cell))) continue;
    if (cells[0] === "Screen") continue;
    rows.push({ cells });
  }
  return rows;
}

function parseSections(markdown: string): Map<string, string> {
  const sections = new Map<string, string>();
  const lines = markdown.split(NEWLINE);
  let current: string | null = null;
  let body: string[] = [];
  const save = (): void => {
    if (current !== null) sections.set(current, body.join("\n"));
  };
  for (const line of lines) {
    if (line.startsWith("## ")) {
      save();
      current = line.slice(3).trim();
      body = [];
    } else if (current !== null) {
      body.push(line);
    }
  }
  save();
  return sections;
}

function parseGap(sectionBody: string): { gap: string; nextStep: string } {
  const gapMatch = /### Gap\s*\n([\s\S]*?)(?=\n### |\n## |$)/.exec(sectionBody);
  const nextStepMatch = /### Next step\s*\n([\s\S]*?)(?=\n### |\n## |$)/.exec(sectionBody);
  return {
    gap: (gapMatch?.[1] ?? "").trim(),
    nextStep: (nextStepMatch?.[1] ?? "").trim()
  };
}

function evidenceIds(text: string): string[] {
  const ids = new Set<string>();
  for (const match of text.matchAll(/\bE\d+\b/g)) ids.add(match[0]);
  return [...ids].sort();
}

test("pedagogy screen map references resolve and closed gaps keep concrete evidence", () => {
  assert.ok(fs.existsSync(MAP_PATH), "docs/pedagogy-screen-map.md must exist");
  const map = fs.readFileSync(MAP_PATH, "utf8");
  const evidenceDoc = fs.readFileSync(EVIDENCE_PATH, "utf8");
  const sections = parseSections(map);
  const problems: string[] = [];

  for (const reference of extractPathTokens(map)) {
    if (!repositoryPathExists(reference)) {
      problems.push(`missing referenced path: ${reference}`);
    }
  }

  const screenListBody = sections.get("Screen list");
  if (!screenListBody) problems.push("missing Screen list section");
  const screenRows = parseTableRows(screenListBody ?? "");
  if (screenRows.length === 0) problems.push("Screen list has no rows");

  const screens: string[] = [];
  for (const row of screenRows) {
    const screen = row.cells[0] ?? "";
    if (!screen) {
      problems.push("Screen list row has no screen name");
      continue;
    }
    if (screens.includes(screen)) problems.push(`duplicate screen row: ${screen}`);
    screens.push(screen);
    if (!sections.has(screen)) problems.push(`screen has no section: ${screen}`);
    const drivingEvidence = row.cells[2] ?? "";
    for (const id of evidenceIds(drivingEvidence)) {
      if (!new RegExp(`^\\| ${id} \\|`, "m").test(evidenceDoc)) {
        problems.push(`${screen} cites unknown evidence id: ${id}`);
      }
    }
  }

  const coverageBody = sections.get("Learner journey and evidence coverage");
  if (!coverageBody) problems.push("missing Learner journey and evidence coverage section");
  const coverageRows = parseTableRows(coverageBody ?? "");
  const coverage = new Map<string, { journey: string; evidence: string }>();
  for (const row of coverageRows) {
    const screen = row.cells[0] ?? "";
    if (!screen) {
      problems.push("coverage row has no screen name");
      continue;
    }
    if (coverage.has(screen)) problems.push(`duplicate coverage row: ${screen}`);
    coverage.set(screen, {
      journey: row.cells[1] ?? "",
      evidence: row.cells[2] ?? ""
    });
    if (!screens.includes(screen)) problems.push(`coverage row has no screen in Screen list: ${screen}`);
  }

  for (const screen of screens) {
    const coverageRow = coverage.get(screen);
    if (!coverageRow) {
      problems.push(`screen has no learner journey coverage row: ${screen}`);
      continue;
    }
    const journeyMatch = JOURNEY_ENTRY.exec(coverageRow.journey);
    if (!journeyMatch) {
      problems.push(`${screen} has an invalid learner journey entry: ${coverageRow.journey}`);
    } else {
      const journeyDocPath = journeyMatch[1] ?? "";
      const journeyText = journeyMatch[2] ?? "";
      const absolute = path.join(ROOT, journeyDocPath);
      if (!fs.existsSync(absolute)) {
        problems.push(`${screen} journey doc is missing: ${journeyDocPath}`);
      } else if (!fs.readFileSync(absolute, "utf8").includes(journeyText)) {
        problems.push(`${screen} journey entry is not in ${journeyDocPath}: ${journeyText}`);
      }
    }

    const evidenceTokens = (coverageRow.evidence.match(CODE_TOKEN) ?? [])
      .map(covered => covered.slice(1, -1));
    if (evidenceTokens.length === 0) {
      problems.push(`${screen} coverage row names no evidence files`);
    }
    const concreteEvidence = evidenceTokens.filter(token =>
      EVIDENCE_ROOTS.some(prefix => token.startsWith(prefix)) && repositoryPathExists(token)
    );
    if (concreteEvidence.length === 0) {
      problems.push(`${screen} coverage row has no existing test, doc, or script evidence`);
    }

    const sectionBody = sections.get(screen) ?? "";
    const { gap, nextStep } = parseGap(sectionBody);
    if (!gap) problems.push(`${screen} has no Gap section`);
    if (!nextStep) problems.push(`${screen} has no Next step section`);
    const claimsClosed = /^None\b/i.test(gap);
    if (claimsClosed) {
      if (concreteEvidence.length === 0) {
        problems.push(`${screen} claims a closed gap without existing test, doc, or script evidence`);
      }
    } else if (/^None\b/i.test(nextStep)) {
      problems.push(`${screen} has an open gap but no next step`);
    }

    for (const id of evidenceIds(sectionBody)) {
      if (!EVIDENCE_ID.test(id)) continue;
      if (!new RegExp(`^\\| ${id} \\|`, "m").test(evidenceDoc)) {
        problems.push(`${screen} section cites unknown evidence id: ${id}`);
      }
    }
  }

  assert.deepEqual(problems, [], "pedagogy screen map problems:\n" + problems.join("\n"));
});
