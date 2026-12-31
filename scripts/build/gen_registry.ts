/**
 * scripts/build/gen_registry.js
 * Auto-discovers all leaf topic manifests under src/topics/ and emits
 * the flat lazy registry at src/topics/index.js.
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildEquationMaterialProjection } from "@mastery/material.js";
import { applyDimensionalSolverAdmission } from "@core/knowledge/equation.js";
import { writeOrCheckGeneratedOutput } from "./generated_output.js";
import { resolveTopicCategoryPath } from "./topic_taxonomy.js";
import { MESL_ALGEBRA_TOPICS } from "@curriculum/mesl/algebra.js";
import { MESL_DIFFERENTIAL_CALCULUS_TOPICS } from "@curriculum/mesl/differential_calculus.js";
import { MESL_INTEGRAL_CALCULUS_TOPICS } from "@curriculum/mesl/integral_calculus.js";
import { MESL_DIFFERENTIAL_EQUATIONS_TOPICS } from "@curriculum/mesl/differential_equations.js";
import { MESL_GEOMETRY_TOPICS } from "@curriculum/mesl/geometry.js";
import { MESL_STATISTICS_TOPICS } from "@curriculum/mesl/statistics.js";
import { MESL_TRIGONOMETRY_TOPICS } from "@curriculum/mesl/trigonometry.js";
import { MESL_ADVANCED_LINEAR_ALGEBRA_TOPICS } from "@curriculum/mesl/courses/linear_algebra.js";
import { MESL_ADVANCED_ANALYSIS_TOPICS } from "@curriculum/mesl/courses/multivariable_calculus.js";
import { MESL_STATICS_TOPICS } from "@curriculum/mesl/courses/statics.js";
import { MESL_DYNAMICS_TOPICS } from "@curriculum/mesl/courses/dynamics.js";
import { MESL_STRENGTH_TOPICS } from "@curriculum/mesl/courses/strength_of_materials.js";
import { MESL_ENGINEERING_ECONOMICS_TOPICS } from "@curriculum/mesl/courses/engineering_economics.js";

const TOPICS_ROOT = path.resolve("src/topics");
const OUT_FILE = path.join(TOPICS_ROOT, "index.js");
const MCQ_ROOT = path.resolve("src/mcq");
const MCQ_OUT_FILE = path.join(MCQ_ROOT, "index.js");
const CHECK_ONLY = process.argv.includes("--check");
const staleGeneratedFiles = [];

function emitGeneratedOutput(file, content) {
  const stalePath = writeOrCheckGeneratedOutput(file, content, { checkOnly: CHECK_ONLY });
  if (stalePath) staleGeneratedFiles.push(stalePath);
}

function findLeafIndexes(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "common" || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findLeafIndexes(full, acc);
    } else if (entry.name === "index.js" && dir !== TOPICS_ROOT) {
      acc.push(full);
    }
  }
  return acc;
}

function isTopicManifest(val) {
  return Boolean(
    val &&
    typeof val === "object" &&
    typeof val.id === "string" &&
    typeof val.title === "string" &&
    typeof val.subject === "string" &&
    val.varsDb &&
    Array.isArray(val.equations) &&
    typeof val.createSystem === "function"
  );
}


const TOPIC_MODEL_CLASSIFICATIONS = new Set([
  "idealized-teaching-model", "synthetic-teaching-model", "theoretical-model",
  "empirical-correlation-model", "validated-empirical-model"
]);

function validateTopicMetadata(topic, file) {
  if (topic.modelClassification !== undefined && !TOPIC_MODEL_CLASSIFICATIONS.has(topic.modelClassification)) {
    throw new Error("Topic \"" + topic.id + "\" in " + file + " has an unsupported modelClassification.");
  }
  if (topic.empiricalValidation !== undefined && typeof topic.empiricalValidation !== "boolean") {
    throw new Error("Topic \"" + topic.id + "\" empiricalValidation must be boolean.");
  }
  for (const key of ["modelAssumptions", "sources"]) {
    const value = topic[key];
    if (value !== undefined && (!Array.isArray(value) || value.some(item => typeof item !== "string" || !item.trim()))) {
      throw new Error("Topic \"" + topic.id + "\" " + key + " must be an array of non-empty strings.");
    }
  }
}

const entries = [];
const seenIds = new Set();
const equationDefinitions = new Map();

const TYPED_CURRICULUM_TOPIC_SOURCES: ReadonlyArray<readonly [string, readonly { readonly id: string }[]]> = [
  ["@curriculum/mesl/algebra", MESL_ALGEBRA_TOPICS],
  ["@curriculum/mesl/differential_calculus", MESL_DIFFERENTIAL_CALCULUS_TOPICS],
  ["@curriculum/mesl/integral_calculus", MESL_INTEGRAL_CALCULUS_TOPICS],
  ["@curriculum/mesl/differential_equations", MESL_DIFFERENTIAL_EQUATIONS_TOPICS],
  ["@curriculum/mesl/geometry", MESL_GEOMETRY_TOPICS],
  ["@curriculum/mesl/statistics", MESL_STATISTICS_TOPICS],
  ["@curriculum/mesl/trigonometry", MESL_TRIGONOMETRY_TOPICS],
  ["@curriculum/mesl/courses/linear_algebra", MESL_ADVANCED_LINEAR_ALGEBRA_TOPICS],
  ["@curriculum/mesl/courses/multivariable_calculus", MESL_ADVANCED_ANALYSIS_TOPICS],
  ["@curriculum/mesl/courses/statics", MESL_STATICS_TOPICS],
  ["@curriculum/mesl/courses/dynamics", MESL_DYNAMICS_TOPICS],
  ["@curriculum/mesl/courses/strength_of_materials", MESL_STRENGTH_TOPICS],
  ["@curriculum/mesl/courses/engineering_economics", MESL_ENGINEERING_ECONOMICS_TOPICS]
];

const typedTopicOwners = new Map<string, string>();
for (const [source, topics] of TYPED_CURRICULUM_TOPIC_SOURCES) {
  for (const topic of topics) {
    if (typeof topic.id !== "string" || topic.id.length === 0) {
      throw new Error(`Typed curriculum topic in ${source} is missing a string id.`);
    }
    const existingSource = typedTopicOwners.get(topic.id);
    if (existingSource) {
      throw new Error(
        `Duplicate typed topic id "${topic.id}" found in ${source} and ${existingSource}.`
      );
    }
    typedTopicOwners.set(topic.id, source);
  }
}

for (const file of findLeafIndexes(TOPICS_ROOT).sort()) {
  const mod = await import(pathToFileURL(file).href);
  const found = Object.entries(mod).find(([, v]) => isTopicManifest(v));
  if (!found) {
    throw new Error(`Leaf index does not export a valid topic object: ${file}`);
  }

  const [exportName, topic] = found;
  validateTopicMetadata(topic, file);
  if (seenIds.has(topic.id)) {
    throw new Error(`Duplicate topic id "${topic.id}" found in ${file}`);
  }
  seenIds.add(topic.id);

  const topicEquations = topic.equations;
  const equationAdmissions = {};
  for (const equation of topicEquations.flat(Infinity)) {
    if (equation && typeof equation.id === "string" && Array.isArray(equation.nodes)) {
      equationAdmissions[equation.id] = applyDimensionalSolverAdmission(equation, topic.varsDb || {});
    }
  }
  for (const equation of topicEquations) {
    if (!equation || typeof equation.id !== "string") continue;
    const existing = equationDefinitions.get(equation.id);
    if (existing && existing !== equation) {
      throw new Error(
        `Equation id "${equation.id}" is defined by multiple objects. Import a shared equation entity instead of redefining it.`
      );
    }
    equationDefinitions.set(equation.id, equation);
  }
  const relImport = "./" + path.relative(TOPICS_ROOT, file).replace(/\\/g, "/");
  entries.push({
    id: topic.id,
    title: topic.title,
    subject: topic.subject,
    category: topic.category ?? topic.categoryPath?.[0] ?? null,
    categoryPath: resolveTopicCategoryPath(topic),
    modelClassification: topic.modelClassification,
    empiricalValidation: topic.empiricalValidation,
    modelAssumptions: topic.modelAssumptions,
    sources: topic.sources,
    exportName,
    relImport,
    equations: topicEquations
      .filter(equation => equation && typeof equation === "object" && typeof equation.id === "string")
      .map(equation => ({
        id: equation.id,
        masteryId: equation.masteryId || equation.id,
        name: equation.name || equation.id,
        canonicalTex: equation.canonicalTex || "",
        kind: equation.kind || "governing",
        mastery: equation.mastery !== false,
        solverCapable: (equationAdmissions[equation.id]?.solverAdmission?.admitted ?? equation.solverCapable !== false) &&
          typeof equation.baseFormula === "string" && Array.isArray(equation.nodes)
      })),
    sourceEquations: topicEquations,
    equationAdmissions
  });
}

for (const entry of entries) {
  const typedOwner = typedTopicOwners.get(entry.id);
  if (typedOwner) {
    throw new Error(
      `Topic id "${entry.id}" in ${entry.relImport} duplicates typed curriculum topic in ${typedOwner}.`
    );
  }
}

entries.sort((a, b) => a.id.localeCompare(b.id));

const materialProjection = buildEquationMaterialProjection(entries.map(entry => ({
  id: entry.id,
  equations: entry.sourceEquations,
  equationAdmissions: entry.equationAdmissions
})));
const materialByTopic = new Map(
  materialProjection.topics.map(topic => [topic.id, topic])
);

const manifestLines = entries
  .map(e => {
    const manifest = { id: e.id, title: e.title, subject: e.subject, category: e.category, categoryPath: e.categoryPath };
    if (e.modelClassification !== undefined) manifest.modelClassification = e.modelClassification;
    if (e.empiricalValidation !== undefined) manifest.empiricalValidation = e.empiricalValidation;
    if (e.modelAssumptions !== undefined) manifest.modelAssumptions = e.modelAssumptions;
    if (e.sources !== undefined) manifest.sources = e.sources;
    return `  Object.freeze(${JSON.stringify(manifest)})`;
  })
  .join(",\n");

const loaderLines = entries
  .map(e => `  ${JSON.stringify(e.id)}: () => import(${JSON.stringify(e.relImport)}).then(m => m.${e.exportName})`)
  .join(",\n");
const equationManifestLines = entries
  .map(e => {
    const projection = materialByTopic.get(e.id);
    const equations = (projection?.equations || [])
      .map(equation => `Object.freeze(${JSON.stringify(equation)})`)
      .join(", ");
    return `  Object.freeze({ id: ${JSON.stringify(e.id)}, equations: Object.freeze([${equations}]) })`;
  })
  .join(",\n");

const output = `/**
 * src/topics/index.js
 * AUTO-GENERATED by scripts/build/gen_registry.js — do not edit by hand.
 */
import { applyDimensionalSolverAdmission, getSolverRelations, validateEquationDerivations } from "@core/knowledge/equation.js";
import { buildEquationMaterialProjection } from "@mastery/material.js";

export const TOPIC_MANIFEST = Object.freeze([
${manifestLines}
]);

export const TOPIC_EQUATION_MANIFEST = Object.freeze([\n${equationManifestLines}\n]);

export async function loadEquationManifest() {
  if (TOPIC_EQUATION_MANIFEST.length > 0) return TOPIC_EQUATION_MANIFEST;
  return buildEquationMaterialProjection(await loadAllTopics()).topics;
}

const MANIFEST_IDS = new Set(TOPIC_MANIFEST.map(m => m.id));

const LOADERS = Object.freeze({
${loaderLines}
});

const CACHE = new Map();

export function hasTopic(id) {
  return MANIFEST_IDS.has(id);
}

export async function loadTopic(id) {
  if (CACHE.has(id)) return CACHE.get(id);
  const loader = LOADERS[id];
  if (!loader) return null;
  const pending = (async () => {
    const loadedTopic = await loader();
    const equations = loadedTopic.equations;
    if (!Array.isArray(equations)) {
      throw new Error("Topic [" + id + "] must expose its canonical equations array.");
    }
    const varsDb = loadedTopic.varsDb || {};
    const equationAdmissions = {};
    const collectAdmissions = items => {
      for (const equation of Array.isArray(items) ? items : []) {
        if (Array.isArray(equation)) {
          collectAdmissions(equation);
          continue;
        }
        if (!equation || typeof equation !== "object" || !Array.isArray(equation.nodes)) continue;
        equationAdmissions[equation.id] = applyDimensionalSolverAdmission(equation, varsDb);
      }
    };
    collectAdmissions(equations);

    // Keep the canonical topic inventory and its shared relation objects intact.
    // Admission decisions are schema-specific sidecar metadata, never replacements.
    const canonicalEquations = Object.isFrozen(equations)
      ? equations
      : Object.freeze([...equations]);
    validateEquationDerivations(canonicalEquations);
    const solverRelations = getSolverRelations(canonicalEquations, varsDb);
    const admissionEntries = Object.entries(equationAdmissions);
    const solverExclusions = Object.freeze(admissionEntries
      .filter(([, admission]) => admission?.solverAdmission?.admitted === false)
      .map(([equationId, admission]) => Object.freeze({
        equationId,
        reason: admission.solverAdmission.reason,
        failures: admission.solverAdmission.audits.filter(audit => audit.status !== "consistent")
      })));
    return Object.freeze({
      ...loadedTopic,
      equations: canonicalEquations,
      equationAdmissions: Object.freeze(equationAdmissions),
      solverRelations,
      solverExclusions
    });
  })();
  CACHE.set(id, pending);
  try {
    const topic = await pending;
    CACHE.set(id, topic);
    return topic;
  } catch (error) {
    if (CACHE.get(id) === pending) CACHE.delete(id);
    throw error;
  }
}

export async function loadTopics(ids = []) {
  const loaded = await Promise.all(ids.map(loadTopic));
  return loaded.filter(Boolean);
}

export async function loadAllTopics() {
  return loadTopics(TOPIC_MANIFEST.map(m => m.id));
}
`;

emitGeneratedOutput(OUT_FILE, output);
if (!CHECK_ONLY) console.log(`Generated src/topics/index.js (${entries.length} topics).`);

// --- Auto-discover MCQ sets under src/mcq/ ---
function findMcqJsonFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "assets" || entry.name === "diagrams" || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findMcqJsonFiles(full, acc);
    } else if (entry.name.endsWith(".json") && dir !== MCQ_ROOT) {
      acc.push(full);
    }
  }
  return acc;
}

function titleFromSlug(slug) {
  return slug
    .replace(/\.json$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, c => c.toUpperCase());
}

const mcqEntries = [];
const seenMcqIds = new Set();

for (const file of findMcqJsonFiles(MCQ_ROOT).sort()) {
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  const relDir = path.relative(MCQ_ROOT, path.dirname(file)).replace(/\\/g, "/");
  const parts = relDir.split("/").filter(Boolean);
  const subject = raw.subject || titleFromSlug(parts[0] || "General");
  const category = raw.category ?? (parts.length >= 3 ? titleFromSlug(parts[1]) : null);
  const id = raw.id || `mcq_${relDir.replace(/\//g, "_")}`;
  const title = raw.title || raw.setName || titleFromSlug(parts[parts.length - 1] || path.basename(file));

  if (seenMcqIds.has(id)) {
    throw new Error(`Duplicate MCQ set id "${id}" found in ${file}`);
  }
  seenMcqIds.add(id);

  const relPath = "./" + path.relative(MCQ_ROOT, file).replace(/\\/g, "/");
  const baseDir = "./" + (relDir ? `${relDir}/` : "");
  mcqEntries.push({
    id,
    title,
    subject,
    category,
    count: Array.isArray(raw.questions) ? raw.questions.length : 0,
    relPath,
    baseDir
  });
}

const authoredMcqEntries = [{
  id: "authored_algebra_functions_domains_composition_inverses",
  title: "Algebra and Advanced Algebra — Functions, Domains, Composition, and Inverses",
  subject: "Mathematical Foundations",
  category: "Functions, Domains, Composition, and Inverses",
  count: 1
}, {
  id: "authored_algebra_linear_equations_inequalities_and_absolute_value",
  title: "Algebra and Advanced Algebra — Linear equations, inequalities, and absolute value",
  subject: "Mathematical Foundations",
  category: "Linear equations, inequalities, and absolute value",
  count: 1
}, {
  id: "authored_algebra_quadratic_equations_and_functions",
  title: "Algebra and Advanced Algebra — Quadratic equations and functions",
  subject: "Mathematical Foundations",
  category: "Quadratic equations and functions",
  count: 1
}, {
  id: "authored_algebra_ratios_proportions_and_percentages",
  title: "Algebra and Advanced Algebra — Ratios, proportions, and percentages",
  subject: "Mathematical Foundations",
  category: "Ratios, proportions, and percentages",
  count: 3
}, {
  id: "authored_algebra_real_numbers_and_operations",
  title: "Algebra and Advanced Algebra — Real numbers and operations",
  subject: "Mathematical Foundations",
  category: "Real numbers and operations",
  count: 3
}, {
  id: "authored_algebra_scientific_notation",
  title: "Algebra and Advanced Algebra — Scientific notation",
  subject: "Mathematical Foundations",
  category: "Scientific notation",
  count: 2
}, {
  id: "authored_algebra_exponents_radicals_and_logarithms",
  title: "Algebra and Advanced Algebra — Exponents, radicals, and logarithms",
  subject: "Mathematical Foundations",
  category: "Exponents, radicals, and logarithms",
  count: 1
}, {
  id: "authored_algebra_polynomial_operations",
  title: "Algebra and Advanced Algebra — Polynomial operations",
  subject: "Mathematical Foundations",
  category: "Polynomial operations",
  count: 1
}];
for (const entry of authoredMcqEntries) {
  if (seenMcqIds.has(entry.id)) throw new Error(`Duplicate authored MCQ set id "${entry.id}".`);
  seenMcqIds.add(entry.id);
}

mcqEntries.sort((a, b) => a.id.localeCompare(b.id));
const allMcqEntries = [...mcqEntries, ...authoredMcqEntries].sort((a, b) => a.id.localeCompare(b.id));
const mcqManifestLines = allMcqEntries
  .map(e => `  Object.freeze(${JSON.stringify({ id: e.id, title: e.title, subject: e.subject, category: e.category, count: e.count })})`)
  .join(",\n");
const mcqPathLines = mcqEntries
  .map(e => `  ${JSON.stringify(e.id)}: Object.freeze({ relPath: ${JSON.stringify(e.relPath)}, baseDir: ${JSON.stringify(e.baseDir)} })`)
  .join(",\n");
const authoredLoaderLines = authoredMcqEntries.map(entry => `  ${JSON.stringify(entry.id)}: async () => {
    const [
      { buildAuthoredAlgebraQuestions },
      { toAuthoredMcqSets },
      { createEngineeringKnowledgeTheory },
      { MESL_ALGEBRA_TOPICS }
    ] = await Promise.all([
      import("@core/assessment/assessment_authored_algebra.js"),
      import("@mcq/assessment_adapter.js"),
      import("@core/knowledge/engineering_theory.js"),
      import("@curriculum/mesl/algebra.js")
    ]);
    const knowledge = createEngineeringKnowledgeTheory(MESL_ALGEBRA_TOPICS);
    return toAuthoredMcqSets(buildAuthoredAlgebraQuestions(knowledge)).find(set => set.id === ${JSON.stringify(entry.id)}) ?? null;
  }`).join(",\n");

const mcqOutput = `/**
 * src/mcq/index.js
 * AUTO-GENERATED by scripts/build/gen_registry.js — do not edit by hand.
 */

export const MCQ_MANIFEST = Object.freeze([
${mcqManifestLines}
]);

const MANIFEST_BY_ID = new Map(MCQ_MANIFEST.map(m => [m.id, m]));
const PATHS = Object.freeze({
${mcqPathLines}
});
const AUTHORED_LOADERS = Object.freeze({
${authoredLoaderLines}
});
const CACHE = new Map();

async function readJson(url, label) {
  if (typeof process !== "undefined" && process.versions?.node) {
    const { readFileSync } = await import("node:fs");
    return JSON.parse(readFileSync(url, "utf8"));
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to load " + label + ": " + response.status);
  return response.json();
}

export function hasMcqSet(id) {
  return MANIFEST_BY_ID.has(id);
}

export async function loadMcqSet(id) {
  if (CACHE.has(id)) return CACHE.get(id);
  const entry = PATHS[id];
  const authoredLoader = AUTHORED_LOADERS[id];
  const meta = MANIFEST_BY_ID.get(id);
  if ((!entry && !authoredLoader) || !meta) return null;

  const pending = (async () => {
    if (authoredLoader) {
      const authoredSet = await authoredLoader();
      return authoredSet ? Object.freeze({ ...meta, ...authoredSet }) : null;
    }
    const fileUrl = new URL(entry.relPath, import.meta.url);
    const data = await readJson(fileUrl, "MCQ set " + id);
    const baseUrl = new URL(entry.baseDir, import.meta.url);
    const sourceQuestions = Array.isArray(data.questions) ? data.questions : [];
    const diagramIds = [...new Set(sourceQuestions.map(question => question.diagramId).filter(Boolean))];
    const diagramEntries = await Promise.all(diagramIds.map(async diagramId => {
      const diagramUrl = new URL("diagrams/" + encodeURIComponent(diagramId) + ".json", baseUrl);
      return [diagramId, await readJson(diagramUrl, "diagram " + diagramId + " in " + id)];
    }));
    const diagrams = new Map(diagramEntries);
    const questions = sourceQuestions.map(question => {
      if (!question.diagramId) return question;
      const diagram = diagrams.get(question.diagramId);
      if (!diagram) throw new Error("Missing diagram model " + question.diagramId + " in MCQ set " + id);
      return { ...question, diagram };
    });
    return Object.freeze({
      ...meta,
      baseUrl: baseUrl.href,
      questions
    });
  })();
  CACHE.set(id, pending);
  try {
    const setObj = await pending;
    CACHE.set(id, setObj);
    return setObj;
  } catch (error) {
    if (CACHE.get(id) === pending) CACHE.delete(id);
    throw error;
  }
}

export async function loadMcqSets(ids = []) {
  const loaded = await Promise.all(ids.map(loadMcqSet));
  return loaded.filter(Boolean);
}
`;

if (!CHECK_ONLY) fs.mkdirSync(MCQ_ROOT, { recursive: true });
emitGeneratedOutput(MCQ_OUT_FILE, mcqOutput);
if (!CHECK_ONLY) console.log(`Generated src/mcq/index.js (${allMcqEntries.length} MCQ sets).`);
if (CHECK_ONLY && staleGeneratedFiles.length > 0) {
  console.error(`Stale generated registry output:\n${staleGeneratedFiles.sort().map(file => `- ${file}`).join("\n")}`);
  process.exitCode = 1;
}
