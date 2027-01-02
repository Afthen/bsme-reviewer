import { BELTS_CHAINS_CHAIN_DRIVE_VARS_DB } from "./schema.js";
import { BELTS_CHAINS_CHAIN_DRIVE_RELATIONS } from "./relations.js";
import { createBeltsChainsChainDriveSystem } from "./system.js";
export const beltsChainsChainDriveTopic = Object.freeze({
  id: "belts_chains_chain_drive",
  title: "Chain Drives and Lubrication",
  subject: "Machine Design",
  category: "Belts and Chains",
  categoryPath: Object.freeze(["Belts and Chains"]),
  noun: "roller chain drive",
  varsDb: BELTS_CHAINS_CHAIN_DRIVE_VARS_DB,
  equations: BELTS_CHAINS_CHAIN_DRIVE_RELATIONS,
  createSystem: createBeltsChainsChainDriveSystem
});
