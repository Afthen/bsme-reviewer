import { VARS } from "./schema.js";
import { RELS } from "./relations.js";
import { createSystem } from "./system.js";

// ASHRAE Standard 34 safety groups: R-134a A1 (lower toxicity, no flame propagation), R-717 B2L (higher toxicity, lower flammability). GWP100 from IPCC AR4: R-134a 1,430; R-717 0; ODP both 0 (briefs/data-1312-refrigeration.md, checked 2027-01-02).
export const topic = Object.freeze({
  id: "refrigeration_refrigerants_safety",
  title: "Refrigerant Safety Groups",
  subject: "Powerplant Design",
  category: "Refrigeration Engineering",
  categoryPath: Object.freeze(["Refrigeration Engineering", "Refrigerants"]),
  noun: "refrigerant safety group and climate impact",
  modelClassification: "synthetic-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze(["GWP is a 100-year global warming potential on a mass basis relative to carbon dioxide.", "ASHRAE 34 groups cited in this topic are R-134a A1 and R-717 B2L."]),
  varsDb: VARS,
  equations: RELS,
  createSystem
});
