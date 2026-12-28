import type { VariableDatabase } from "../cas/algebra.js";
import type { EquationEntityLike, SolverAdmissionResult, SolverAuditSurface } from "../core/equation.js";
import type { TopicDescriptorCore, TopicEquationEntry, TopicSystemOptions } from "../../types/topic.js";

export interface TopicManifestEntry {
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly category: string | null;
  readonly categoryPath: readonly string[];
  readonly modelClassification?: import("../../types/topic.js").TopicModelClassification;
  readonly empiricalValidation?: boolean;
  readonly modelAssumptions?: readonly string[];
  readonly sources?: readonly string[];
}

export interface TopicEquationManifestEntry {
  readonly id: string;
  readonly equations: readonly Readonly<Record<string, unknown>>[];
}

/** Exact authored types for every TypeScript-backed registry entrypoint. */
export interface TypedTopicRegistry {
  "bevel_gears": typeof import("./machine_design/bevel_gears/index.js").bevelGearsTopic;
  "engineering_economics_cash_flow_equivalence": typeof import("./engineering_economics/project_analysis/cash_flow_equivalence/index.js").cashFlowEquivalenceTopic;
  "helical_gears": typeof import("./machine_design/helical_gears/index.js").helicalGearsTopic;
  "hvac_air_properties": typeof import("./hvac/air_properties/index.js").airPropertiesTopic;
  "hvac_bypass_air": typeof import("./hvac/air_handling/outside_air_with_return_and_bypass/index.js").bypassAirTopic;
  "hvac_cooling_tower": typeof import("./hvac/cooling_tower/index.js").coolingTowerTopic;
  "hvac_dryers": typeof import("./hvac/dryers/index.js").dryersTopic;
  "hvac_mixed_air": typeof import("./hvac/air_handling/outside_air_with_return/index.js").mixedAirTopic;
  "hvac_pure_outside_air": typeof import("./hvac/air_handling/pure_outside_air/index.js").pureOutsideAirTopic;
  "keys_shaft_keys": typeof import("./machine_design/keys/shaft_keys/index.js").shaftKeysTopic;
  "manufacturing_machining_parameters": typeof import("./manufacturing/machining/machining_parameters/index.js").machiningParametersTopic;
  "mathematics_measurement_uncertainty": typeof import("./mathematics/engineering_data_analysis/measurement_uncertainty/index.js").measurementUncertaintyTopic;
  "powerplant_design_diesel_cycle": typeof import("./powerplant_design/internal_combustion_engines/diesel_cycle/index.js").dieselCycleTopic;
  "powerplant_design_diesel_engine": typeof import("./powerplant_design/internal_combustion_engines/diesel_engine/index.js").dieselEngineTopic;
  "powerplant_design_diesel_heat_balance": typeof import("./powerplant_design/internal_combustion_engines/diesel_heat_balance/index.js").dieselHeatBalanceTopic;
  "powerplant_design_piping_hydraulics": typeof import("./powerplant_design/piping/piping_hydraulics/index.js").pipingHydraulicsTopic;
  "pv_asme_shells_and_heads": typeof import("./machine_design/pressure_vessels/asme_shells_and_heads/index.js").asmeShellsAndHeadsTopic;
  "pv_thick_walled_cylinders": typeof import("./machine_design/pressure_vessels/thick_walled_cylinders/index.js").thickWalledCylindersTopic;
  "pv_thin_walled_cylinders": typeof import("./machine_design/pressure_vessels/thin_walled_cylinders/index.js").thinWalledCylindersTopic;
  "pv_thin_walled_spheres": typeof import("./machine_design/pressure_vessels/thin_walled_spheres/index.js").thinWalledSpheresTopic;
  "shafting_power_and_loads": typeof import("./machine_design/shafting/power_and_loads/index.js").shaftPowerLoadsTopic;
  "shafting_rigidity_torsion": typeof import("./machine_design/shafting/rigidity_torsion/index.js").shaftRigidityTorsionTopic;
  "springs_cantilever_leaf": typeof import("./machine_design/springs/cantilever_leaf/index.js").cantileverLeafTopic;
  "springs_helical_coil": typeof import("./machine_design/springs/helical_coil/index.js").helicalCoilTopic;
  "springs_parallel": typeof import("./machine_design/springs/systems/parallel/index.js").springParallelTopic;
  "springs_period_frequency": typeof import("./machine_design/springs/period_frequency/index.js").periodFrequencyTopic;
  "springs_series": typeof import("./machine_design/springs/systems/series/index.js").springSeriesTopic;
  "spur_gears": typeof import("./machine_design/spur_gears/index.js").spurGearsTopic;
  "stress_torsion": typeof import("./machine_design/stress/torsion/index.js").torsionTopic;
}

export type TypedTopicId = keyof TypedTopicRegistry;

/** Narrow runtime projection shared by all loaded bundles, including legacy JavaScript entrypoints. */
export type LegacyTopicDescriptor = TopicDescriptorCore<
  unknown,
  TopicSystemOptions,
  readonly TopicEquationEntry[],
  VariableDatabase
>;

/** Derived fields added by the canonical registry after authored-bundle validation. */
export interface TopicRegistryProjection {
  readonly equationAdmissions: Readonly<Record<string, SolverAdmissionResult>>;
  readonly solverRelations: readonly EquationEntityLike[];
  readonly solverExclusions: readonly {
    readonly equationId: string;
    readonly reason: string | null;
    readonly failures: readonly SolverAuditSurface[];
  }[];
}

export type LoadedTopicById<T extends TypedTopicId> = TypedTopicRegistry[T] & TopicRegistryProjection;
export type LoadedTopic = (TypedTopicRegistry[TypedTopicId] | LegacyTopicDescriptor) & TopicRegistryProjection;

export const TOPIC_MANIFEST: readonly TopicManifestEntry[];
export const TOPIC_EQUATION_MANIFEST: readonly TopicEquationManifestEntry[];
export function loadEquationManifest(): Promise<readonly TopicEquationManifestEntry[]>;
export function hasTopic(id: string): boolean;
export function loadTopic<T extends TypedTopicId>(id: T): Promise<LoadedTopicById<T> | null>;
export function loadTopic(id: string): Promise<LoadedTopic | null>;
export function loadTopics(ids?: readonly string[]): Promise<LoadedTopic[]>;
export function loadAllTopics(): Promise<LoadedTopic[]>;
