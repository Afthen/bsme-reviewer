/**
 * Canonical topic ground-truth projection.
 *
 * Topic calculations stay in their schema's canonical SI units. This helper
 * converts the completed state only at the representation boundary, keeping
 * physical equations independent from the requested display system.
 */
import { convertUnitValue } from "../../cas/units/index.js";

export type TopicSystem = "SI" | "US";
export interface TopicVariableMetadata {
  readonly unit?:string; readonly dimension?:string|null; readonly name?:string;
  readonly nameAliases?:readonly string[]; readonly aliases?:readonly string[];
}
export interface ProjectedTopicSystem {
  readonly sys:TopicSystem; readonly _names:Readonly<Record<string,string|undefined>>;
  readonly _u:Readonly<Record<string,string>>; readonly [key:string]:unknown;
}
export type TopicVariableDatabase = Readonly<Record<string,TopicVariableMetadata>>;
export type TopicGroundTruth = Readonly<Record<string,number>>;

export function projectTopicSystem(
  varsDb:TopicVariableDatabase|null|undefined,
  values:TopicGroundTruth|null|undefined,
  sys:string = "SI",
  usUnits:Readonly<Record<string,string>> = {}
):ProjectedTopicSystem {
  if (sys !== "SI" && sys !== "US") {
    throw new RangeError(`Unsupported topic system "${sys}". Expected "SI" or "US".`);
  }

  const state:Record<string,unknown> & {sys:TopicSystem} = { sys };
  const _names:Record<string,string|undefined> = {};
  const _u:Record<string,string> = {};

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
    _names[key] = meta.nameAliases?.[0] || meta.aliases?.[0] || meta.name;
    _u[key] = targetUnit;
  }

  return { ...state, _names, _u };
}
