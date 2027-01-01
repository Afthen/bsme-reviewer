import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TOPIC_MANIFEST, loadAllTopics, loadTopic } from "@topics/index.js";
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

interface TopicOwner {
  readonly id: string;
  readonly owner: string;
}

const TYPED_TOPIC_SOURCES: readonly { readonly owner: string; readonly topics: readonly { readonly id: string }[] }[] = [
  { owner: "@curriculum/mesl/algebra", topics: MESL_ALGEBRA_TOPICS },
  { owner: "@curriculum/mesl/differential_calculus", topics: MESL_DIFFERENTIAL_CALCULUS_TOPICS },
  { owner: "@curriculum/mesl/integral_calculus", topics: MESL_INTEGRAL_CALCULUS_TOPICS },
  { owner: "@curriculum/mesl/differential_equations", topics: MESL_DIFFERENTIAL_EQUATIONS_TOPICS },
  { owner: "@curriculum/mesl/geometry", topics: MESL_GEOMETRY_TOPICS },
  { owner: "@curriculum/mesl/statistics", topics: MESL_STATISTICS_TOPICS },
  { owner: "@curriculum/mesl/trigonometry", topics: MESL_TRIGONOMETRY_TOPICS },
  { owner: "@curriculum/mesl/courses/linear_algebra", topics: MESL_ADVANCED_LINEAR_ALGEBRA_TOPICS },
  { owner: "@curriculum/mesl/courses/multivariable_calculus", topics: MESL_ADVANCED_ANALYSIS_TOPICS },
  { owner: "@curriculum/mesl/courses/statics", topics: MESL_STATICS_TOPICS },
  { owner: "@curriculum/mesl/courses/dynamics", topics: MESL_DYNAMICS_TOPICS },
  { owner: "@curriculum/mesl/courses/strength_of_materials", topics: MESL_STRENGTH_TOPICS },
  { owner: "@curriculum/mesl/courses/engineering_economics", topics: MESL_ENGINEERING_ECONOMICS_TOPICS }
];

function assertUniqueTopicIds(entries: readonly TopicOwner[], label: string): Map<string, string> {
  const owners = new Map<string, string>();
  for (const entry of entries) {
    assert.ok(
      typeof entry.id === "string" && entry.id.length > 0,
      `${label}: found an empty or non-string topic id in ${entry.owner}`
    );
    const previousOwner = owners.get(entry.id);
    assert.equal(
      previousOwner,
      undefined,
      `${label}: duplicate topic id "${entry.id}" appears in ${previousOwner} and ${entry.owner}`
    );
    owners.set(entry.id, entry.owner);
  }
  return owners;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function expectRecord(value: unknown, label: string): Record<string, unknown> {
  if (!isRecord(value)) throw new Error(`${label} must be an object.`);
  return value;
}

function expectArray(value: unknown, label: string): readonly unknown[] {
  if (!Array.isArray(value)) throw new Error(`${label} must be an array.`);
  return value;
}

function expectStringArray(value: unknown, label: string): string[] {
  return expectArray(value, label).map((item, index) => {
    if (typeof item !== "string" || item.length === 0) {
      throw new Error(`${label}[${index}] must be a non-empty string.`);
    }
    return item;
  });
}

function readCatalogIds(): {
  readonly crosswalkTopicIds: string[];
  readonly candidateKnowledgeIds: string[];
  readonly candidateLegacyIds: string[];
  readonly knowledgeTopicIds: string[];
} {
  const raw: unknown = JSON.parse(
    readFileSync(new URL("../src/curriculum/catalog.json", import.meta.url), "utf8")
  );
  const catalog = expectRecord(raw, "catalog");
  const crosswalk = expectRecord(catalog.contentCrosswalk, "catalog.contentCrosswalk");
  const crosswalkEntries = expectArray(
    crosswalk.generatedProblemTopics,
    "catalog.contentCrosswalk.generatedProblemTopics"
  );
  const crosswalkTopicIds = crosswalkEntries.map((entry, index) => {
    const record = expectRecord(entry, `catalog.contentCrosswalk.generatedProblemTopics[${index}]`);
    if (typeof record.contentId !== "string" || record.contentId.length === 0) {
      throw new Error(`catalog.contentCrosswalk.generatedProblemTopics[${index}].contentId must be a non-empty string.`);
    }
    return record.contentId;
  });

  const curriculum = expectRecord(catalog.curriculum, "catalog.curriculum");
  const mesl = expectRecord(curriculum.meslCurriculum, "catalog.curriculum.meslCurriculum");
  const items = [
    ...expectArray(mesl.foundations, "catalog.curriculum.meslCurriculum.foundations"),
    ...expectArray(mesl.courses, "catalog.curriculum.meslCurriculum.courses"),
    ...expectArray(mesl.professionalPracticeTopics, "catalog.curriculum.meslCurriculum.professionalPracticeTopics")
  ];
  const modules = items.flatMap((item, index) => {
    const record = expectRecord(item, `catalog.curriculum.meslCurriculum item[${index}]`);
    return expectArray(record.modules, `catalog.curriculum.meslCurriculum item[${index}].modules`);
  });
  const candidateKnowledgeIds: string[] = [];
  const candidateLegacyIds: string[] = [];
  const knowledgeTopicIds: string[] = [];
  modules.forEach((moduleValue, index) => {
    const module = expectRecord(moduleValue, `catalog MESL module[${index}]`);
    candidateKnowledgeIds.push(...expectStringArray(
      module.candidateKnowledgeTopicIds,
      `catalog MESL module[${index}].candidateKnowledgeTopicIds`
    ));
    if (module.candidateLegacyTopicIds !== undefined) {
      candidateLegacyIds.push(...expectStringArray(
        module.candidateLegacyTopicIds,
        `catalog MESL module[${index}].candidateLegacyTopicIds`
      ));
    }
    if (module.knowledgeTopicIds !== undefined) {
      knowledgeTopicIds.push(...expectStringArray(
        module.knowledgeTopicIds,
        `catalog MESL module[${index}].knowledgeTopicIds`
      ));
    }
  });
  return { crosswalkTopicIds, candidateKnowledgeIds, candidateLegacyIds, knowledgeTopicIds };
}

test("typed curriculum registries map each topic id to exactly one topic", () => {
  const entries = TYPED_TOPIC_SOURCES.flatMap(source =>
    source.topics.map(topic => ({ id: topic.id, owner: source.owner }))
  );
  assertUniqueTopicIds(entries, "typed curriculum registry");
});

test("generated topic manifest maps each topic id to exactly one loadable topic", async () => {
  const manifestOwners = assertUniqueTopicIds(
    TOPIC_MANIFEST.map(topic => ({ id: topic.id, owner: "TOPIC_MANIFEST" })),
    "topic manifest"
  );
  const loaded = await loadAllTopics();
  assertUniqueTopicIds(
    loaded.map(topic => ({ id: topic.id, owner: "loadAllTopics()" })),
    "loaded topic registry"
  );
  assert.equal(loaded.length, TOPIC_MANIFEST.length, "every manifest id must load exactly one topic");
  for (const manifestEntry of TOPIC_MANIFEST) {
    const topic = await loadTopic(manifestEntry.id);
    assert.ok(topic, `manifest topic id "${manifestEntry.id}" did not load`);
    assert.equal(topic.id, manifestEntry.id, `loaded topic id must match manifest id "${manifestEntry.id}"`);
  }

  const typedOwners = assertUniqueTopicIds(
    TYPED_TOPIC_SOURCES.flatMap(source => source.topics.map(topic => ({ id: topic.id, owner: source.owner }))),
    "typed curriculum registry"
  );
  for (const [id, owner] of typedOwners) {
    const legacyOwner = manifestOwners.get(id);
    assert.equal(
      legacyOwner,
      undefined,
      `topic id "${id}" in ${owner} also appears in generated manifest from ${legacyOwner}`
    );
  }
});

test("curriculum catalog references each topic id from exactly one owning entry", () => {
  const catalogIds = readCatalogIds();
  const typedOwners = assertUniqueTopicIds(
    TYPED_TOPIC_SOURCES.flatMap(source => source.topics.map(topic => ({ id: topic.id, owner: source.owner }))),
    "typed curriculum registry"
  );
  const manifestOwners = assertUniqueTopicIds(
    TOPIC_MANIFEST.map(topic => ({ id: topic.id, owner: "TOPIC_MANIFEST" })),
    "topic manifest"
  );

  assertUniqueTopicIds(
    catalogIds.crosswalkTopicIds.map(id => ({ id, owner: "catalog.contentCrosswalk.generatedProblemTopics" })),
    "catalog topic crosswalk"
  );
  assertUniqueTopicIds(
    catalogIds.candidateKnowledgeIds.map(id => ({ id, owner: "catalog MESL module.candidateKnowledgeTopicIds" })),
    "catalog MESL candidate topic mapping"
  );
  assertUniqueTopicIds(
    catalogIds.candidateLegacyIds.map(id => ({ id, owner: "catalog MESL module.candidateLegacyTopicIds" })),
    "catalog MESL legacy candidate topic mapping"
  );
  assertUniqueTopicIds(
    catalogIds.knowledgeTopicIds.map(id => ({ id, owner: "catalog MESL module.knowledgeTopicIds" })),
    "catalog MESL knowledge topic mapping"
  );

  for (const id of catalogIds.crosswalkTopicIds) {
    assert.ok(manifestOwners.has(id), `catalog topic crosswalk references unknown topic id "${id}"`);
  }
  for (const id of catalogIds.candidateKnowledgeIds) {
    assert.ok(typedOwners.has(id), `catalog MESL mapping references unknown typed topic id "${id}"`);
  }
  for (const id of catalogIds.candidateLegacyIds) {
    assert.ok(manifestOwners.has(id), `catalog MESL mapping references unknown legacy topic id "${id}"`);
  }
});
