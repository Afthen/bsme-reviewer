import {
  projectTopicSystem,
  type ProjectedTopicSystem,
  type TopicGroundTruth,
  type TopicVariableDatabase
} from "../../src/core/topic_system_projection.js";

const variables: TopicVariableDatabase = {
  length: { name: "Length", nameAliases: ["L"], unit: "m", dimension: "length" }
};
const values: TopicGroundTruth = { length: 2 };
const projected: ProjectedTopicSystem = projectTopicSystem(variables, values, "US", { length: "ft" });
const system: "SI" | "US" = projected.sys;
const displayUnit: string | undefined = projected._u.length;
const displayName: string | undefined = projected._names.length;
const displayedValue: unknown = projected.length;
void [system, displayUnit, displayName, displayedValue];
