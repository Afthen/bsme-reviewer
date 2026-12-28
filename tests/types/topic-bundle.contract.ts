import type { TopicDescriptorContract } from "../../types/topic.js";
import { bevelGearsTopic } from "../../src/topics/machine_design/bevel_gears/index.js";
import { cashFlowEquivalenceTopic } from "../../src/topics/engineering_economics/project_analysis/cash_flow_equivalence/index.js";
import { helicalGearsTopic } from "../../src/topics/machine_design/helical_gears/index.js";
import { airPropertiesTopic } from "../../src/topics/hvac/air_properties/index.js";
import { bypassAirTopic } from "../../src/topics/hvac/air_handling/outside_air_with_return_and_bypass/index.js";
import { coolingTowerTopic } from "../../src/topics/hvac/cooling_tower/index.js";
import { dryersTopic } from "../../src/topics/hvac/dryers/index.js";
import { mixedAirTopic } from "../../src/topics/hvac/air_handling/outside_air_with_return/index.js";
import { pureOutsideAirTopic } from "../../src/topics/hvac/air_handling/pure_outside_air/index.js";
import { shaftKeysTopic } from "../../src/topics/machine_design/keys/shaft_keys/index.js";
import { machiningParametersTopic } from "../../src/topics/manufacturing/machining/machining_parameters/index.js";
import { measurementUncertaintyTopic } from "../../src/topics/mathematics/engineering_data_analysis/measurement_uncertainty/index.js";
import { dieselCycleTopic } from "../../src/topics/powerplant_design/internal_combustion_engines/diesel_cycle/index.js";
import { dieselEngineTopic } from "../../src/topics/powerplant_design/internal_combustion_engines/diesel_engine/index.js";
import { dieselHeatBalanceTopic } from "../../src/topics/powerplant_design/internal_combustion_engines/diesel_heat_balance/index.js";
import { pipingHydraulicsTopic } from "../../src/topics/powerplant_design/piping/piping_hydraulics/index.js";
import { asmeShellsAndHeadsTopic } from "../../src/topics/machine_design/pressure_vessels/asme_shells_and_heads/index.js";
import { thickWalledCylindersTopic } from "../../src/topics/machine_design/pressure_vessels/thick_walled_cylinders/index.js";
import { thinWalledCylindersTopic } from "../../src/topics/machine_design/pressure_vessels/thin_walled_cylinders/index.js";
import { thinWalledSpheresTopic } from "../../src/topics/machine_design/pressure_vessels/thin_walled_spheres/index.js";
import { shaftPowerLoadsTopic } from "../../src/topics/machine_design/shafting/power_and_loads/index.js";
import { shaftRigidityTorsionTopic } from "../../src/topics/machine_design/shafting/rigidity_torsion/index.js";
import { cantileverLeafTopic } from "../../src/topics/machine_design/springs/cantilever_leaf/index.js";
import { helicalCoilTopic } from "../../src/topics/machine_design/springs/helical_coil/index.js";
import { springParallelTopic } from "../../src/topics/machine_design/springs/systems/parallel/index.js";
import { periodFrequencyTopic } from "../../src/topics/machine_design/springs/period_frequency/index.js";
import { springSeriesTopic } from "../../src/topics/machine_design/springs/systems/series/index.js";
import { spurGearsTopic } from "../../src/topics/machine_design/spur_gears/index.js";
import { torsionTopic } from "../../src/topics/machine_design/stress/torsion/index.js";

type AssertTopicDescriptor<T extends TopicDescriptorContract> = T;

/** Every typed entrypoint must satisfy the owned base contract; domain-specific extensions remain owned by their topic. */
type AllTypedTopicEntryPoints = [
  AssertTopicDescriptor<typeof bevelGearsTopic>,
  AssertTopicDescriptor<typeof cashFlowEquivalenceTopic>,
  AssertTopicDescriptor<typeof helicalGearsTopic>,
  AssertTopicDescriptor<typeof airPropertiesTopic>,
  AssertTopicDescriptor<typeof bypassAirTopic>,
  AssertTopicDescriptor<typeof coolingTowerTopic>,
  AssertTopicDescriptor<typeof dryersTopic>,
  AssertTopicDescriptor<typeof mixedAirTopic>,
  AssertTopicDescriptor<typeof pureOutsideAirTopic>,
  AssertTopicDescriptor<typeof shaftKeysTopic>,
  AssertTopicDescriptor<typeof machiningParametersTopic>,
  AssertTopicDescriptor<typeof measurementUncertaintyTopic>,
  AssertTopicDescriptor<typeof dieselCycleTopic>,
  AssertTopicDescriptor<typeof dieselEngineTopic>,
  AssertTopicDescriptor<typeof dieselHeatBalanceTopic>,
  AssertTopicDescriptor<typeof pipingHydraulicsTopic>,
  AssertTopicDescriptor<typeof asmeShellsAndHeadsTopic>,
  AssertTopicDescriptor<typeof thickWalledCylindersTopic>,
  AssertTopicDescriptor<typeof thinWalledCylindersTopic>,
  AssertTopicDescriptor<typeof thinWalledSpheresTopic>,
  AssertTopicDescriptor<typeof shaftPowerLoadsTopic>,
  AssertTopicDescriptor<typeof shaftRigidityTorsionTopic>,
  AssertTopicDescriptor<typeof cantileverLeafTopic>,
  AssertTopicDescriptor<typeof helicalCoilTopic>,
  AssertTopicDescriptor<typeof springParallelTopic>,
  AssertTopicDescriptor<typeof periodFrequencyTopic>,
  AssertTopicDescriptor<typeof springSeriesTopic>,
  AssertTopicDescriptor<typeof spurGearsTopic>,
  AssertTopicDescriptor<typeof torsionTopic>
];

export type TopicBundleContractCoverage = AllTypedTopicEntryPoints;
