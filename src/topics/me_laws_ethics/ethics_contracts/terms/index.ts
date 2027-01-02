import { ETHICSCONTRACTSTERMS_VARS_DB } from "./schema.js";
import { ETHICSCONTRACTSTERMS_RELATIONS } from "./relations.js";
import { createEthicsContractsTermsSystem } from "./system.js";
export const ethics_contracts_termsTopic = Object.freeze({
  id: "ethics_contracts_terms",
  title: "Contracts and Obligations Terms",
  subject: "ME Laws",
  category: null,
  categoryPath: Object.freeze([]),
  varsDb: ETHICSCONTRACTSTERMS_VARS_DB,
  equations: ETHICSCONTRACTSTERMS_RELATIONS,
  createSystem: createEthicsContractsTermsSystem
});
