/**
 * src/mastery/material.js
 * Intrinsic formula material, curriculum normalization, and conserved sharing.
 *
 * Complexity is a semantic token measure of canonical mathematical notation,
 * not a manually authored difficulty label. Grouping and TeX presentation
 * wrappers carry no mass. The same source is used by generated and lazy paths.
 */
import { parseMathAST } from "../cas/ast.js";

const SEP = "\u0000";
let configuredModel = null;
let activeMaterialPool = null;

function astMaterial(node) {
  if (!node) return 0;
  if (node.type === "group") return astMaterial(node.expr);
  if (node.type === "binary") {
    return 1 + astMaterial(node.left) + astMaterial(node.right);
  }
  if (node.type === "call") return 1 + astMaterial(node.arg);
  return 1;
}

function latexMaterial(source) {
  const textFree = String(source || "")
    .replace(/\\(?:text|textrm|textnormal|mbox)\s*\{(?:[^{}]|\{[^{}]*\})*\}/g, "")
    .replace(/\\(?:left|right|displaystyle|textstyle|scriptstyle|limits|nolimits|quad|qquad|,|;|!|:)/g, "")
    .replace(/\\(?:mathrm|mathit|mathbf|boldsymbol|operatorname|overline|underline|hat|bar|vec)\b/g, "");
  const tokens = textFree.match(
    /\\[A-Za-z]+(?:_\{[^{}]*\})?|[A-Za-z]+(?:_\{[^{}]*\}|_[A-Za-z0-9]+)?|\d+(?:\.\d+)?|[+\-*/=^]/g
  ) || [];
  return Math.max(1, tokens.length);
}

/**
 * Count semantic nodes in the canonical solver AST. Derivation-only formulas
 * without an AST use the same mathematical-token fallback in generated metadata
 * and in the lazy full-topic projection.
 */
export function formulaComplexity(equation) {
  if (Number.isFinite(equation?.complexity) && equation.complexity > 0) {
    return equation.complexity;
  }

  const source = typeof equation === "string"
    ? equation
    : (equation?.baseFormula || equation?.formula || "");
  if (source) {
    const sides = source.split("=").map(part => part.trim());
    const trees = sides.map(parseMathAST);
    if (trees.length > 0 && trees.every(Boolean)) {
      const equalityMass = Math.max(0, trees.length - 1);
      return Math.max(1, trees.reduce((sum, tree) => sum + astMaterial(tree), equalityMass));
    }
    return latexMaterial(source);
  }

  return latexMaterial(equation?.canonicalTex || "");
}

/**
 * Build a lightweight, taxonomy-aligned equation projection and the global
 * curriculum scale from canonical topic inventories.
 *
 * A mastery identity appearing in several topics is one material entity.
 * Its mass is divided equally among its owning topic contexts, so summing all
 * topic/category/subject material conserves the entity's full complexity.
 */
export function buildEquationMaterialProjection(topics = []) {
  const source = Array.isArray(topics) ? topics.filter(Boolean) : [];
  const families = new Map();

  for (let index = 0; index < source.length; index++) {
    const topic = source[index];
    const topicId = typeof topic.id === "string" ? topic.id : `topic:${index}`;
    const seen = new Set();

    for (const equation of Array.isArray(topic.equations) ? topic.equations : []) {
      if (!equation || equation.mastery === false) continue;
      const key = equation.masteryId || equation.id;
      if (typeof key !== "string" || !key || seen.has(key)) continue;
      seen.add(key);

      // A registered identity's intrinsic difficulty is global across its
      // variants and topic contexts. Use the known family value when projecting
      // a smaller active review pool so selection and decay share one c.
      const complexity = Math.max(
        formulaComplexity(equation),
        configuredModel?.complexityByKey.get(key) || 0
      );
      let family = families.get(key);
      if (!family) {
        family = { complexity, contexts: new Set() };
        families.set(key, family);
      } else {
        family.complexity = Math.max(family.complexity, complexity);
      }
      family.contexts.add(topicId);
    }
  }

  let materialMass = 0;
  for (const family of families.values()) materialMass += family.complexity;
  const materialCount = families.size;
  const meanComplexity = materialCount > 0 ? materialMass / materialCount : 0;

  const projectedTopics = source.map((topic, index) => {
    const topicId = typeof topic.id === "string" ? topic.id : `topic:${index}`;
    const seenMaterial = new Set();
    return Object.freeze({
      id: topicId,
      equations: Object.freeze((Array.isArray(topic.equations) ? topic.equations : [])
        .filter(equation => equation && typeof equation === "object")
        .map(equation => {
          const key = equation.masteryId || equation.id;
          const family = families.get(key);
          const complexity = family?.complexity ?? formulaComplexity(equation);
          const duplicateInTopic = seenMaterial.has(key);
          if (equation.mastery !== false && key) seenMaterial.add(key);
          const materialWeight = equation.mastery === false || !family || duplicateInTopic
            ? 0
            : family.complexity / family.contexts.size;
          const admission = topic.equationAdmissions?.[equation.id] || null;
          return Object.freeze({
            id: equation.id,
            masteryId: key,
            name: equation.name || equation.id || "Unnamed formula",
            canonicalTex: equation.canonicalTex || "",
            kind: equation.kind || "governing",
            mastery: equation.mastery !== false,
            assessable: Boolean(family),
            solverCapable: (admission
              ? admission.solverAdmission?.admitted === true
              : equation.solverCapable !== false) &&
              typeof equation.baseFormula === "string" &&
              Array.isArray(equation.nodes),
            complexity,
            materialWeight
          });
        }))
    });
  });

  return {
    topics: Object.freeze(projectedTopics),
    materialMass,
    materialCount,
    meanComplexity
  };
}

export function configureMasteryMaterialModel(manifest = []) {
  const built = buildEquationMaterialProjection(manifest);
  const complexityByKey = new Map();
  const masteryKeyById = new Map();
  const knownMasteryKeys = new Set();
  const eligibleMasteryKeys = new Set();
  const materialWeightByContext = new Map();

  for (const topic of built.topics) {
    for (const equation of topic.equations) {
      const key = equation.masteryId || equation.id;
      if (!key) continue;
      knownMasteryKeys.add(key);
      if (equation.id) masteryKeyById.set(equation.id, key);
      if (equation.assessable) eligibleMasteryKeys.add(key);
      if (!equation.assessable) continue;
      complexityByKey.set(
        key,
        Math.max(complexityByKey.get(key) || 0, equation.complexity)
      );
      if (equation.materialWeight > 0) {
        materialWeightByContext.set(
          `${topic.id}${SEP}${key}`,
          equation.materialWeight
        );
      }
    }
  }

  // Model configuration is cumulative: loading a new lazy topic adds
  // identities and aliases without invalidating previously learned formula c.
  if (!configuredModel) {
    configuredModel = {
      materialMass: 0,
      materialCount: 0,
      meanComplexity: 0,
      complexityByKey: new Map(),
      masteryKeyById: new Map(),
      knownMasteryKeys: new Set(),
      eligibleMasteryKeys: new Set(),
      materialWeightByContext: new Map()
    };
  }

  for (const key of knownMasteryKeys) configuredModel.knownMasteryKeys.add(key);
  for (const key of eligibleMasteryKeys) configuredModel.eligibleMasteryKeys.add(key);
  for (const [key, complexity] of complexityByKey) {
    configuredModel.complexityByKey.set(
      key,
      Math.max(configuredModel.complexityByKey.get(key) || 0, complexity)
    );
  }
  for (const [id, key] of masteryKeyById) {
    configuredModel.masteryKeyById.set(id, key);
  }
  for (const [context, weight] of materialWeightByContext) {
    configuredModel.materialWeightByContext.set(context, weight);
  }

  const allComplexities = [...configuredModel.complexityByKey.values()];
  configuredModel.materialMass = allComplexities.reduce((sum, value) => sum + value, 0);
  configuredModel.materialCount = allComplexities.length;
  configuredModel.meanComplexity = configuredModel.materialCount > 0
    ? configuredModel.materialMass / configuredModel.materialCount
    : 0;

  return {
    materialMass: configuredModel.materialMass,
    materialCount: configuredModel.materialCount,
    meanComplexity: configuredModel.meanComplexity
  };
}

export function resolveMasteryKey(value) {
  const raw = String(value || "");
  return configuredModel?.masteryKeyById.get(raw) || raw || null;
}

export function isMasteryEligible(value) {
  const raw = typeof value === "string"
    ? value
    : (value?.masteryId || value?.eqId || value?.id || null);
  if (!raw) return false;
  const key = resolveMasteryKey(raw);
  if (value && typeof value === "object" && value.mastery === false &&
      !configuredModel?.eligibleMasteryKeys.has(key)) {
    return false;
  }
  return !configuredModel?.knownMasteryKeys.has(key) ||
    configuredModel.eligibleMasteryKeys.has(key);
}

function masteryKeyOf(value) {
  return typeof value === "string"
    ? value
    : (value?.masteryId || value?.eqId || value?.id || null);
}

export function getFormulaComplexity(equation, key = masteryKeyOf(equation)) {
  const registered = key && configuredModel?.complexityByKey.get(key);
  return registered || formulaComplexity(equation);
}

/**
 * Material share is local to a topic leaf. The generated projection carries
 * the share; this lookup also supports raw topic entities in the selector.
 */
export function getMaterialWeight(equation, topic = null) {
  const direct = Number(equation?.materialWeight);
  if (Number.isFinite(direct) && direct >= 0) return direct;

  const key = masteryKeyOf(equation);
  const topicId = typeof topic === "string" ? topic : topic?.id;
  if (key && topicId && configuredModel) {
    const contextWeight = configuredModel.materialWeightByContext.get(
      `${topicId}${SEP}${key}`
    );
    if (Number.isFinite(contextWeight)) return contextWeight;
  }

  return getFormulaComplexity(equation, key);
}

/**
 * The fallback describes a one-formula curriculum, so its only formula defines
 * its own mean scale. Production configures the complete generated inventory.
 */
/**
 * Set the currently practiced material pool without changing the global
 * identity/complexity registry. The clock integrates these pool scales when
 * each practice event occurs, so later selection changes cannot rescale history.
 */
export function configureMasteryMaterialPool(topics = []) {
  const families = new Map();
  for (const topic of Array.isArray(topics) ? topics : []) {
    const seen = new Set();
    for (const equation of Array.isArray(topic?.equations) ? topic.equations : []) {
      if (!equation || equation.mastery === false) continue;
      const key = equation.masteryId || equation.id;
      if (typeof key !== "string" || !key || seen.has(key)) continue;
      seen.add(key);
      const complexity = getFormulaComplexity(equation, key);
      families.set(key, Math.max(families.get(key) || 0, complexity));
    }
  }

  const values = [...families.values()];
  const materialMass = values.reduce((sum, value) => sum + value, 0);
  const materialCount = values.length;
  activeMaterialPool = materialCount > 0
    ? {
        materialMass,
        materialCount,
        meanComplexity: materialMass / materialCount
      }
    : null;

  return activeMaterialPool
    ? { ...activeMaterialPool }
    : getMasteryMaterialScale();
}

/**
 * The active review set is the clock's normalization pool. Before a set is
 * chosen, the complete registered inventory is the default pool.
 */
export function getMasteryMaterialScale(fallbackComplexity = 1) {
  if (activeMaterialPool?.materialCount > 0) {
    return { ...activeMaterialPool };
  }
  if (configuredModel?.materialCount > 0) {
    return {
      materialMass: configuredModel.materialMass,
      materialCount: configuredModel.materialCount,
      meanComplexity: configuredModel.meanComplexity
    };
  }
  const complexity = Number.isFinite(fallbackComplexity) && fallbackComplexity > 0
    ? fallbackComplexity
    : 1;
  return {
    materialMass: complexity,
    materialCount: 1,
    meanComplexity: complexity
  };
}
