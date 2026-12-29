import type {
  SteamPhase,
  SteamStateResult
} from "../../src/core/physics/steam_properties/index.js";
import {
  IF97_REGIONS,
  SteamPropertyError,
  querySteamState
} from "../../src/core/physics/steam_properties/index.js";

const state: SteamStateResult = querySteamState({ mode: "PT", p: 3, T: 300 });
const phase: SteamPhase = state.phase;
const region: number = IF97_REGIONS.REGION_1;
const error: SteamPropertyError | undefined = undefined;
void [phase, region, error];
