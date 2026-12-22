import { projectTopicSystem, type TopicSystemProjection } from "../../src/core/topic_system_projection.js";

const projected: TopicSystemProjection = projectTopicSystem(
  { length: { name: "Length", nameAliases: ["L"], unit: "m", dimension: "length" } },
  { length: 2 },
  "US",
  { length: "ft" }
);
const system: "SI" | "US" | number = projected.sys;
const displayUnit: string | undefined = projected._u.length;
const displayName: string | undefined = projected._names.length;
const displayedValue: unknown = projected.length;
void [system, displayUnit, displayName, displayedValue];
