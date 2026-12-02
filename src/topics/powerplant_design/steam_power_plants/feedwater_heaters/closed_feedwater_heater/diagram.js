/**
 * Surface-type closed feedwater-heater process schematic.
 * Feedwater and extraction steam exchange heat across a separating surface.
 */
import { createSpatialModel } from "../../../../../core/spatial_model.js";

export function createClosedFeedwaterSpatialModel(system = {}) {
  const label = (key, name) => Number.isFinite(system[key])
    ? `${name} · ${system[key].toFixed(2)} ${system._u?.[key] || ""}`.trim()
    : name;
  const points = [
    {id:"fw-in",type:"point",x:0,y:1},
    {id:"fw-out",type:"point",x:14,y:1},
    {id:"bleed-in",type:"point",x:14,y:4},
    {id:"drain-out",type:"point",x:0,y:4},
    {id:"heater-left-top",type:"point",x:4,y:4.8},
    {id:"heater-right-top",type:"point",x:10,y:4.8},
    {id:"heater-left-bottom",type:"point",x:4,y:0.2},
    {id:"heater-right-bottom",type:"point",x:10,y:0.2},
    {id:"fw-in-label",type:"point",x:0,y:1},
    {id:"fw-out-label",type:"point",x:14,y:1},
    {id:"bleed-label",type:"point",x:14,y:4},
    {id:"drain-label",type:"point",x:0,y:4},
    {id:"core-label",type:"point",x:7,y:2.5}
  ];
  return createSpatialModel({
    id:"closed-feedwater-heater-flow",
    title:"Closed feedwater-heater process schematic",
    description:"Feedwater flows through tubes while extraction steam condenses on the opposite side of a heat-transfer surface. The streams do not mix.",
    coordinateSystem:{axis:"cartesian",unit:"process-layout",yDirection:"up"},
    entities:[
      ...points,
      {id:"heater-shell",type:"polygon",points:["heater-left-top","heater-right-top","heater-right-bottom","heater-left-bottom"],className:"spatial-equipment"},
      {id:"feedwater-flow",type:"arrow",from:"fw-in",to:"fw-out",className:"spatial-flow-water"},
      {id:"bleed-flow",type:"arrow",from:"bleed-in",to:"heater-right-top",className:"spatial-flow-steam"},
      {id:"drain-flow",type:"arrow",from:"heater-left-top",to:"drain-out",className:"spatial-flow-water"},
      {id:"feedwater-in-name",type:"label",at:"fw-in-label",offset:[-8,-18],text:label("m_flow","Feedwater in"),anchor:"start"},
      {id:"feedwater-out-name",type:"label",at:"fw-out-label",offset:[0,-18],text:label("m_flow","Feedwater out"),anchor:"end"},
      {id:"bleed-name",type:"label",at:"bleed-label",offset:[0,-18],text:label("m_bleed","Extraction steam"),anchor:"end"},
      {id:"drain-name",type:"label",at:"drain-label",offset:[-8,30],text:label("m_drain","Condensate drain"),anchor:"start"},
      {id:"heater-name",type:"label",at:"core-label",offset:[0,0],text:"Heat-transfer surface",anchor:"middle",fontSize:14}
    ],
    note:"Conceptual closed-heater topology: the feedwater and extraction-steam streams remain physically separate; heat crosses the surface. The diagram is not a construction drawing."
  });
}
