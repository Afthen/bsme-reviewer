import { createProcessFlowSpatialView } from "../../src/core/spatial/spatial_process_view.js";
import type {
  CreateProcessFlowSpatialViewInput,
  ProcessFlowSpatialView
} from "../../src/core/spatial/spatial_process_view.js";

const validInput: CreateProcessFlowSpatialViewInput = {
  id: "feedwater-process",
  representationId: "powerplant.feedwater",
  validation: { status: "valid", validatorId: "powerplant.feedwater", version: "1" },
  title: "Feedwater process",
  description: "Typed process-flow view",
  nodes: [{
    id: "pump",
    label: "Feed pump",
    size: { width: 90, height: 44 },
    ports: [{ id: "out", typeId: "water", direction: "out" }]
  }],
  edges: []
};
const createView: (input: CreateProcessFlowSpatialViewInput) => ProcessFlowSpatialView = createProcessFlowSpatialView;
void validInput;
void createView;

// @ts-expect-error Process nodes must declare explicit semantic ports.
createProcessFlowSpatialView({ ...validInput, nodes: [{ id: "pump", label: "Pump", size: { width: 90, height: 44 } }] });

// @ts-expect-error Domain validation must be an explicit successful record.
createProcessFlowSpatialView({ ...validInput, validation: { status: "unresolved", validatorId: "x", version: "1" } });
