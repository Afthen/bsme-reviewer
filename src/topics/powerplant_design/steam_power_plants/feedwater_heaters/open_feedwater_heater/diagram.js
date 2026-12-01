/**
 * Direct-contact open feedwater-heater process schematic.
 * The two inlet streams mix in one control volume and leave as one stream.
 */
import { createSpatialModel } from "../../../../../core/spatial_model.js";

export function createOpenFeedwaterSpatialModel(system = {}) {
  const label = (key, name) => Number.isFinite(system[key])
    ? `${name} · ${system[key].toFixed(2)} ${system._u?.[key] || ""}`.trim()
    : name;
  const points = [
    {id:"fw-in",type:"point",x:0,y:1},
    {id:"bleed-in",type:"point",x:0,y:4},
    {id:"mixer-left-top",type:"point",x:5,y:4},
    {id:"mixer-right-top",type:"point",x:9,y:4},
    {id:"mixer-left-bottom",type:"point",x:5,y:1},
    {id:"mixer-right-bottom",type:"point",x:9,y:1},
    {id:"out",type:"point",x:14,y:2.5},
    {id:"fw-label-point",type:"point",x:0,y:1},
    {id:"bleed-label-point",type:"point",x:0,y:4},
    {id:"out-label-point",type:"point",x:14,y:2.5},
    {id:"mixer-label",type:"point",x:7,y:2.5}
  ];
  return createSpatialModel({
    id:"open-feedwater-heater-flow",
    title:"Open feedwater-heater process schematic",
    description:"Extraction steam and condensate feedwater enter a direct-contact mixer and leave as a single mixed feedwater stream.",
    coordinateSystem:{axis:"cartesian",unit:"process-layout",yDirection:"up"},
    entities:[
      ...points,
      {id:"mixer",type:"polygon",points:["mixer-left-top","mixer-right-top","mixer-right-bottom","mixer-left-bottom"],className:"spatial-equipment"},
      {id:"feedwater-flow",type:"arrow",from:"fw-in",to:"mixer-left-bottom",className:"spatial-flow-water"},
      {id:"bleed-flow",type:"arrow",from:"bleed-in",to:"mixer-left-top",className:"spatial-flow-steam"},
      {id:"mixed-flow",type:"arrow",from:"mixer-right-bottom",to:"out",className:"spatial-flow-water"},
      {id:"feedwater-label",type:"label",at:"fw-label-point",offset:[-8,-18],text:label("m_fw","Feedwater"),anchor:"start"},
      {id:"bleed-label-point",type:"label",at:"bleed-label-point",offset:[-8,-18],text:label("m_bleed","Extraction steam"),anchor:"start"},
      {id:"out-label-text",type:"label",at:"out-label-point",offset:[0,34],text:label("m_out","Mixed outlet"),anchor:"end"},
      {id:"mixer-name",type:"label",at:"mixer-label",offset:[0,0],text:"Direct-contact mixer",anchor:"middle",fontSize:14}
    ],
    note:"Conceptual open-heater topology: the steam and feedwater mix directly. No separate steam-side drain stream exists in this idealized model."
  });
}
