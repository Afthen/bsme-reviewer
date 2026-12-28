import type { EquationEntityLike } from "../../src/core/equation.js";
import type { CompiledRelation, RelationSpec } from "../../src/core/relation_builder.js";
import type { TopicDescriptor, TopicEquationEntry } from "../../types/topic.js";
import type { KnowledgeTopicInput } from "../../src/core/engineering_theory.js";
import { normalizeCrossSubjectTopic, type CrossSubjectTopic } from "../../src/core/topic_connections.js";
import { bevelGearsTopic } from "../../src/topics/machine_design/bevel_gears/index.js";
import { loadTopic } from "../../src/topics/index.js";
import type { LoadedTopic, TypedTopicId } from "../../src/topics/index.js";
import type { SolverAdmissionResult } from "../../src/core/equation.js";

declare const relation: RelationSpec;
declare const compiled: CompiledRelation;
declare const equationEntity: EquationEntityLike;

const validEntries: readonly TopicEquationEntry[] = [
  relation,
  compiled,
  equationEntity,
  [relation, [compiled, equationEntity]]
];
void validEntries;

// @ts-expect-error A topic equation entry must retain canonical equation identity.
const invalidEntry: TopicEquationEntry = { notAnEquation: true };
void invalidEntry;

// @ts-expect-error Topic descriptors must not accept arbitrary untyped relation records.
type InvalidTopicDescriptor = TopicDescriptor<unknown, unknown, readonly [{ notAnEquation: true }]>;

declare const authoredTopicDescriptor: TopicDescriptor<unknown, never>;
const ingestibleKnowledgeTopic: KnowledgeTopicInput = authoredTopicDescriptor;
void ingestibleKnowledgeTopic;

const normalizedCrossSubjectBevelTopic = normalizeCrossSubjectTopic(bevelGearsTopic);
if (normalizedCrossSubjectBevelTopic) {
  const crossSubjectBevelTopic: CrossSubjectTopic = normalizedCrossSubjectBevelTopic;
  void crossSubjectBevelTopic;
}


declare const loadedRegistryTopic: LoadedTopic;
const loadedSystem = loadedRegistryTopic.createSystem({ sys: "SI" });
const loadedAdmissions: Readonly<Record<string, SolverAdmissionResult>> = loadedRegistryTopic.equationAdmissions;
void [loadedSystem, loadedAdmissions, loadTopic("bevel_gears")];

// @ts-expect-error The registry system factory only accepts supported system options.
loadedRegistryTopic.createSystem({ sys: "metric" });

const typedTopicIds = ["bevel_gears","engineering_economics_cash_flow_equivalence","helical_gears","hvac_air_properties","hvac_bypass_air","hvac_cooling_tower","hvac_dryers","hvac_mixed_air","hvac_pure_outside_air","keys_shaft_keys","manufacturing_machining_parameters","mathematics_measurement_uncertainty","powerplant_design_diesel_cycle","powerplant_design_diesel_engine","powerplant_design_diesel_heat_balance","powerplant_design_piping_hydraulics","pv_asme_shells_and_heads","pv_thick_walled_cylinders","pv_thin_walled_cylinders","pv_thin_walled_spheres","shafting_power_and_loads","shafting_rigidity_torsion","springs_cantilever_leaf","springs_helical_coil","springs_parallel","springs_period_frequency","springs_series","spur_gears","stress_torsion"] as const satisfies readonly TypedTopicId[];
type TypeEqual<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2) ? true : false;
type AssertType<Value extends true> = Value;
type RegistryTopicIdsMatchInventory = AssertType<TypeEqual<typeof typedTopicIds[number], TypedTopicId>>;
void typedTopicIds;

const typedSpringPromise = loadTopic("springs_parallel");
void typedSpringPromise.then(topic => {
  if (!topic) return;
  const authoredRange: readonly [number, number] = topic.countRange;
  const instantiated = topic.instantiate(3);
  void [authoredRange, instantiated];
});

