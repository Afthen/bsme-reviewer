import { BEARINGS_JOURNAL_PRESSURE_VARS_DB } from "./schema.js";
import { BEARINGS_JOURNAL_PRESSURE_RELATIONS } from "./relations.js";
import { createBearingsJournalPressureSystem } from "./system.js";
export const bearingsJournalPressureTopic = Object.freeze({
  id: "bearings_journal_pressure",
  title: "Journal Bearing Pressure",
  subject: "Machine Design",
  category: "Bearings",
  categoryPath: Object.freeze(["Bearings"]),
  noun: "journal bearing under a steady load",
  varsDb: BEARINGS_JOURNAL_PRESSURE_VARS_DB,
  equations: BEARINGS_JOURNAL_PRESSURE_RELATIONS,
  createSystem: createBearingsJournalPressureSystem
});
