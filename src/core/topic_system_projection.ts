/**
 * Canonical topic ground-truth projection.
 *
 * Topic calculations stay in their schema's canonical SI units. This helper
 * converts the completed state only at the representation boundary, keeping
 * physical equations independent from the requested display system.
 */
import { convertUnitValue } from "../cas/units/index.js";

export type TopicSystem = "SI" | "US";

export interface TopicVariableMetadata {
  readonly name?: string;
  readonly nameAliases?: readonly string[];
  readonly aliases?: readonly string[];
  readonly unit?: string;
  readonly dimension?: string | null;
}

export interface TopicSystemProjection {
  readonly [key: string]: unknown;
  readonly sys: TopicSystem | number;
  readonly _names: Readonly<Record<string, string | undefined>>;
  readonly _u: Readonly<Record<string, string>>;
}

export function projectTopicSystem(
  varsDb: Readonly<Record<string, TopicVariableMetadata>> | null | undefined,
  values: Readonly<Record<string, number>> | null | undefined,
  sys: TopicSystem = "SI",
  usUnits: Readonly<Record<string, string>> = {}
): TopicSystemProjection {
  if (sys !== "SI" && sys !== "US") {
    throw new RangeError(`Unsupported topic system "${sys}". Expected "SI" or "US".`);
  }
  const state: Record<string, unknown> = { sys };
  const names: Record<string, string | undefined> = {};
  const units: Record<string, string> = {};
  for (const [key, meta] of Object.entries(varsDb ?? {})) {
    if (!Object.prototype.hasOwnProperty.call(values ?? {}, key) || typeof values?.[key] !== "number") {
      throw new Error(`Topic ground truth is missing variable [${key}].`);
    }
    const value = values[key];
    const sourceUnit = meta.unit || "dimless";
    const targetUnit = sys === "US" ? (usUnits[key] || sourceUnit) : sourceUnit;
    state[key] = targetUnit === sourceUnit
      ? value
      : convertUnitValue(value, sourceUnit, targetUnit, meta.dimension ?? null);
    names[key] = meta.nameAliases?.[0] || meta.aliases?.[0] || meta.name;
    units[key] = targetUnit;
  }
  return { ...state, _names: names, _u: units } as TopicSystemProjection;
}
