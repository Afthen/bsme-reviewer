import {
  createPlantEconomicsRelations,
  type PlantEconomicsRelation,
  type PlantEconomicsRelationOptions
} from "../../src/topics/powerplant_design/common/plant_economics_relations.js";

const options: PlantEconomicsRelationOptions = {
  quadratureRelationId: "eq_energy",
  periodDurationRelationId: "eq_period",
  demandSumRelationId: "eq_demand_sum"
};
const relations: readonly PlantEconomicsRelation[] = createPlantEconomicsRelations(options);
void relations;

// @ts-expect-error Relation identifiers are strings or null, not numeric IDs.
createPlantEconomicsRelations({ quadratureRelationId: 42 });
