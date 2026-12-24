import type { TopicVariableDefinition } from "../../../../types/engineering.js";

export interface PowerplantBaseVariableMap extends Readonly<Record<string, TopicVariableDefinition>> {
  readonly Q_f: TopicVariableDefinition;
}

export const POWERPLANT_BASE_VARS: PowerplantBaseVariableMap;
