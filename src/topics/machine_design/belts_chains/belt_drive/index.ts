import { BELTS_CHAINS_BELT_DRIVE_VARS_DB } from "./schema.js";
import { BELTS_CHAINS_BELT_DRIVE_RELATIONS } from "./relations.js";
import { createBeltsChainsBeltDriveSystem } from "./system.js";
export const beltsChainsBeltDriveTopic = Object.freeze({
  id: "belts_chains_belt_drive",
  title: "Flat and V-Belt Drive Power",
  subject: "Machine Design",
  category: "Belts and Chains",
  categoryPath: Object.freeze(["Belts and Chains"]),
  noun: "belt drive transmitting power",
  varsDb: BELTS_CHAINS_BELT_DRIVE_VARS_DB,
  equations: BELTS_CHAINS_BELT_DRIVE_RELATIONS,
  createSystem: createBeltsChainsBeltDriveSystem
});
