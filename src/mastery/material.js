/**
 * src/mastery/material.js
 * Intrinsic formula material, curriculum normalization, and conserved sharing.
 *
 * Complexity is a structural measure of the canonical mathematical expression,
 * not a manually authored difficulty label. Grouping syntax carries no mass.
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
 * Count semantic expression nodes from the solver AST when available.
 * Derivation-only equations fall back to a mathematical-token count of TeX.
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
    return Object.freeze({
      id: topicId,
      equations: Object.freeze((Array.isArray(topic.equations) ? topic.equations : [])
        .filter(equation => equation && typeof equation === "object")
        .map(equation => {
          const key = equation.masteryId || equation.id;
          const family = families.get(key);
          const complexity = family?.complexity ?? formulaComplexity(equation);
          const materialWeight = equation.mastery === false || !family
            ? 0
            : family.complexity / family.contexts.size;
          return Object.freeze({
            id: equation.id,
            masteryId: key,
            name: equation.name || equation.id || "Unnamed formula",
            canonicalTex: equation.canonicalTex || "",
            kind: equation.kind || "governing",
            mastery: equation.mastery !== false,
            solverCapable: equation.solverCapable !== false &&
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
  const materialWeightByContext = new Map();

  for (const topic of built.topics) {
    for (const equation of topic.equations) {
      const key = equation.masteryId || equation.id;
      if (!key) continue;
      complexityByKey.set(
        key,
        Math.max(complexityByKey.get(key) || 0, equation.complexity)
      );
      if (equation.id) masteryKeyById.set(equation.id, key);
      materialWeightByContext.set(
        `${topic.id}${SEP}${key}`,
        equation.materialWeight
      );
    }
  }

  configuredModel = {
    materialMass: built.materialMass,
    materialCount: built.materialCount,
    meanComplexity: built.meanComplexity,
    complexityByKey,
    masteryKeyById,
    materialWeightByContext
  };

  return {
    materialMass: built.materialMass,
    materialCount: built.materialCount,
    meanComplexity: built.meanComplexity
  };
}

export function resolveMasteryKey(value) {
  const raw = String(value || "");
  return configuredModel?.masteryKeyById.get(raw) || raw || null;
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
