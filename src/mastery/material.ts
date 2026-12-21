/**
 * src/mastery/material.ts
 * Intrinsic formula material, curriculum normalization, and conserved sharing.
 */
import { parseMathAST } from "../cas/ast.js";
import type { MathAst } from "../cas/ast.js";

const SEP = "\u0000";

export interface MaterialEquation {
  readonly id?: string | undefined;
  readonly masteryId?: string | undefined;
  readonly eqId?: string;
  readonly mastery?: boolean;
  readonly complexity?: number;
  readonly baseFormula?: string;
  readonly formula?: string;
  readonly canonicalTex?: string;
  readonly name?: string;
  readonly kind?: string;
  readonly solverCapable?: boolean;
  readonly nodes?: readonly string[];
  readonly materialWeight?: number;
}
export interface EquationAdmission {
  readonly solverAdmission?: { readonly admitted?: boolean };
}
export interface MaterialTopic {
  readonly id?: string;
  readonly equations?: readonly MaterialEquation[];
  readonly equationAdmissions?: Readonly<Record<string, EquationAdmission>>;
}
interface MaterialFamily {
  complexity: number;
  readonly contexts: Set<string>;
}
export interface MaterialScale {
  readonly materialMass: number;
  readonly materialCount: number;
  readonly meanComplexity: number;
}
export interface ProjectedEquation extends MaterialEquation {
  readonly masteryId?: string;
  readonly name: string;
  readonly canonicalTex: string;
  readonly kind: string;
  readonly mastery: boolean;
  readonly assessable: boolean;
  readonly solverCapable: boolean;
  readonly complexity: number;
  readonly materialWeight: number;
}
export interface ProjectedTopic {
  readonly id: string;
  readonly equations: readonly ProjectedEquation[];
}
interface ConfiguredMaterialModel {
  materialMass: number;
  materialCount: number;
  meanComplexity: number;
  readonly complexityByKey: Map<string, number>;
  readonly masteryKeyById: Map<string, string>;
  readonly knownMasteryKeys: Set<string>;
  readonly eligibleMasteryKeys: Set<string>;
  readonly materialWeightByContext: Map<string, number>;
}
let configuredModel: ConfiguredMaterialModel | null = null;
let activeMaterialPool: MaterialScale | null = null;

function astMaterial(node: MathAst | null): number {
  if (!node) return 0;
  if (node.type === "group") return astMaterial(node.expr);
  if (node.type === "binary") return 1 + astMaterial(node.left) + astMaterial(node.right);
  if (node.type === "call") return 1 + astMaterial(node.arg);
  return 1;
}

function latexMaterial(source: string): number {
  const textFree = String(source || "")
    .replace(/\\(?:text|textrm|textnormal|mbox)\s*\{(?:[^{}]|\{[^{}]*\})*\}/g, "")
    .replace(/\\(?:left|right|displaystyle|textstyle|scriptstyle|limits|nolimits|quad|qquad|,|;|!|:)/g, "")
    .replace(/\\(?:mathrm|mathit|mathbf|boldsymbol|operatorname|overline|underline|hat|bar|vec)\b/g, "");
  const tokens = textFree.match(
    /\\[A-Za-z]+(?:_\{[^{}]*\})?|[A-Za-z]+(?:_\{[^{}]*\}|_[A-Za-z0-9]+)?|\d+(?:\.\d+)?|[+\-*/=^]/g
  ) || [];
  return Math.max(1, tokens.length);
}

export function formulaComplexity(equation: string | MaterialEquation | null | undefined): number {
  if (equation && typeof equation === "object" &&
      Number.isFinite(equation.complexity) && (equation.complexity ?? 0) > 0) {
    return equation.complexity ?? 1;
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
  return latexMaterial(typeof equation === "object" && equation ? equation.canonicalTex || "" : "");
}

export function buildEquationMaterialProjection(topics: readonly MaterialTopic[] = []): {
  readonly topics: readonly ProjectedTopic[];
  readonly materialMass: number;
  readonly materialCount: number;
  readonly meanComplexity: number;
} {
  const source = Array.isArray(topics) ? topics.filter(Boolean) : [];
  const families = new Map<string, MaterialFamily>();

  for (let index = 0; index < source.length; index++) {
    const topic = source[index];
    if (!topic) continue;
    const topicId = typeof topic.id === "string" ? topic.id : `topic:${index}`;
    const seen = new Set<string>();
    for (const equation of Array.isArray(topic.equations) ? topic.equations : []) {
      if (!equation || equation.mastery === false) continue;
      const key = equation.masteryId || equation.id;
      if (typeof key !== "string" || !key || seen.has(key)) continue;
      seen.add(key);
      const complexity = Math.max(
        formulaComplexity(equation),
        configuredModel?.complexityByKey.get(key) || 0
      );
      let family = families.get(key);
      if (!family) {
        family = { complexity, contexts: new Set<string>() };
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

  const projectedTopics = source.map((topic, index): ProjectedTopic => {
    const topicId = typeof topic.id === "string" ? topic.id : `topic:${index}`;
    const seenMaterial = new Set<string>();
    const topicEquations: readonly MaterialEquation[] = Array.isArray(topic.equations) ? topic.equations : [];
    const equations = topicEquations
      .filter((equation: MaterialEquation) => Boolean(equation && typeof equation === "object"))
      .map((equation: MaterialEquation): ProjectedEquation => {
        const key = equation.masteryId || equation.id || "";
        const family = families.get(key);
        const complexity = family?.complexity ?? formulaComplexity(equation);
        const duplicateInTopic = seenMaterial.has(key);
        if (equation.mastery !== false && key) seenMaterial.add(key);
        const materialWeight = equation.mastery === false || !family || duplicateInTopic
          ? 0
          : family.complexity / family.contexts.size;
        const admission = equation.id ? topic.equationAdmissions?.[equation.id] || null : null;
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
      });
    return Object.freeze({ id: topicId, equations: Object.freeze(equations) });
  });

  return { topics: Object.freeze(projectedTopics), materialMass, materialCount, meanComplexity };
}

export function configureMasteryMaterialModel(manifest: readonly MaterialTopic[] = []): MaterialScale {
  const built = buildEquationMaterialProjection(manifest);
  const complexityByKey = new Map<string, number>();
  const masteryKeyById = new Map<string, string>();
  const knownMasteryKeys = new Set<string>();
  const eligibleMasteryKeys = new Set<string>();
  const materialWeightByContext = new Map<string, number>();

  for (const topic of built.topics) {
    for (const equation of topic.equations) {
      const key = equation.masteryId || equation.id;
      if (!key) continue;
      knownMasteryKeys.add(key);
      if (equation.id) masteryKeyById.set(equation.id, key);
      if (equation.assessable) eligibleMasteryKeys.add(key);
      if (!equation.assessable) continue;
      complexityByKey.set(key, Math.max(complexityByKey.get(key) || 0, equation.complexity));
      if (equation.materialWeight > 0) {
        materialWeightByContext.set(`${topic.id}${SEP}${key}`, equation.materialWeight);
      }
    }
  }

  if (!configuredModel) {
    configuredModel = {
      materialMass: 0,
      materialCount: 0,
      meanComplexity: 0,
      complexityByKey: new Map<string, number>(),
      masteryKeyById: new Map<string, string>(),
      knownMasteryKeys: new Set<string>(),
      eligibleMasteryKeys: new Set<string>(),
      materialWeightByContext: new Map<string, number>()
    };
  }

  for (const key of knownMasteryKeys) configuredModel.knownMasteryKeys.add(key);
  for (const key of eligibleMasteryKeys) configuredModel.eligibleMasteryKeys.add(key);
  for (const [key, complexity] of complexityByKey) {
    configuredModel.complexityByKey.set(key, Math.max(configuredModel.complexityByKey.get(key) || 0, complexity));
  }
  for (const [id, key] of masteryKeyById) configuredModel.masteryKeyById.set(id, key);
  for (const [context, weight] of materialWeightByContext) configuredModel.materialWeightByContext.set(context, weight);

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

export function resolveMasteryKey(value: string | null | undefined): string | null {
  const raw = String(value || "");
  return configuredModel?.masteryKeyById.get(raw) || raw || null;
}

export function isMasteryEligible(value: string | MaterialEquation | null | undefined): boolean {
  const raw = typeof value === "string"
    ? value
    : (value?.masteryId || value?.eqId || value?.id || null);
  if (!raw) return false;
  const key = resolveMasteryKey(raw);
  if (value && typeof value === "object" && value.mastery === false &&
      !configuredModel?.eligibleMasteryKeys.has(key ?? "")) {
    return false;
  }
  return !configuredModel?.knownMasteryKeys.has(key ?? "") ||
    configuredModel.eligibleMasteryKeys.has(key ?? "");
}

function masteryKeyOf(value: string | MaterialEquation | null | undefined): string | null {
  return typeof value === "string"
    ? value
    : (value?.masteryId || value?.id || null);
}

export function getFormulaComplexity(
  equation: string | MaterialEquation,
  key: string | null = masteryKeyOf(equation)
): number {
  const registered = key && configuredModel?.complexityByKey.get(key);
  return registered || formulaComplexity(equation);
}

export function getMaterialWeight(
  equation: MaterialEquation,
  topic: string | { readonly id?: string } | null = null
): number {
  const direct = Number(equation?.materialWeight);
  if (Number.isFinite(direct) && direct >= 0) return direct;
  const key = masteryKeyOf(equation);
  const topicId = typeof topic === "string" ? topic : topic?.id;
  if (key && topicId && configuredModel) {
    const contextWeight = configuredModel.materialWeightByContext.get(`${topicId}${SEP}${key}`);
    if (Number.isFinite(contextWeight)) return contextWeight ?? 0;
  }
  return getFormulaComplexity(equation, key);
}

export function configureMasteryMaterialPool(topics: readonly MaterialTopic[] = []): MaterialScale {
  const families = new Map<string, number>();
  for (const topic of Array.isArray(topics) ? topics : []) {
    const seen = new Set<string>();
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
    ? { materialMass, materialCount, meanComplexity: materialMass / materialCount }
    : null;

  return activeMaterialPool ? { ...activeMaterialPool } : getMasteryMaterialScale();
}

export function getMasteryMaterialScale(fallbackComplexity: number = 1): MaterialScale {
  if (activeMaterialPool && activeMaterialPool.materialCount > 0) return { ...activeMaterialPool };
  if (configuredModel && configuredModel.materialCount > 0) {
    return {
      materialMass: configuredModel.materialMass,
      materialCount: configuredModel.materialCount,
      meanComplexity: configuredModel.meanComplexity
    };
  }
  const complexity = Number.isFinite(fallbackComplexity) && fallbackComplexity > 0
    ? fallbackComplexity
    : 1;
  return { materialMass: complexity, materialCount: 1, meanComplexity: complexity };
}
