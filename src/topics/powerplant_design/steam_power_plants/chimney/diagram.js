/**
 * Natural-draft chimney process schematic.
 * The stack is shown as a vertical flue-gas column; its height and diameter
 * labels come from the generated state, while the drawing is not to scale.
 */
import { createSpatialModel } from "../../../../core/spatial_model.js";

export function createChimneySpatialModel(system = {}) {
  const value=(key,name)=>Number.isFinite(system[key])
    ? `${name} · ${system[key].toFixed(2)} ${system._u?.[key]||""}`.trim()
    : name;
  const points=[
    {id:"boiler-left-top",type:"point",x:0,y:3},
    {id:"boiler-right-top",type:"point",x:3,y:3},
    {id:"boiler-right-bottom",type:"point",x:3,y:0},
    {id:"boiler-left-bottom",type:"point",x:0,y:0},
    {id:"duct-in",type:"point",x:3,y:1.5},
    {id:"stack-left-bottom",type:"point",x:6,y:1.5},
    {id:"stack-right-bottom",type:"point",x:8,y:1.5},
    {id:"stack-left-top",type:"point",x:6,y:10},
    {id:"stack-right-top",type:"point",x:8,y:10},
    {id:"stack-out",type:"point",x:7,y:10.5},
    {id:"gas-entry",type:"point",x:7,y:1.5},
    {id:"flue-exit",type:"point",x:7,y:11.5},
    {id:"ambient",type:"point",x:12,y:1.5},
    {id:"boiler-label",type:"point",x:1.5,y:1.5},
    {id:"stack-label",type:"point",x:7,y:5.5},
    {id:"height-label",type:"point",x:8.8,y:5.8},
    {id:"out-label",type:"point",x:7,y:11.5},
    {id:"ambient-label",type:"point",x:12,y:1.5},
    {id:"draft-label",type:"point",x:10.5,y:7}
  ];
  return createSpatialModel({
    id:"chimney-natural-draft-flow",
    title:"Natural-draft chimney and flue-gas column",
    description:"Hot flue gas enters the chimney from the boiler, rises through the stack, and exits at the top. Cooler ambient air outside the stack creates a density difference that contributes to natural draft.",
    coordinateSystem:{axis:"cartesian",unit:"process-layout",yDirection:"up"},
    entities:[
      ...points,
      {id:"boiler",type:"polygon",points:["boiler-left-top","boiler-right-top","boiler-right-bottom","boiler-left-bottom"],className:"spatial-equipment"},
      {id:"chimney-stack",type:"polygon",points:["stack-left-bottom","stack-right-bottom","stack-right-top","stack-left-top"],className:"spatial-equipment"},
      {id:"flue-duct",type:"arrow",from:"duct-in",to:"gas-entry",className:"spatial-flow-gas"},
      {id:"rising-gas",type:"arrow",from:"gas-entry",to:"stack-out",className:"spatial-flow-gas"},
      {id:"stack-exit",type:"arrow",from:"stack-out",to:"flue-exit",className:"spatial-flow-gas"},
      {id:"boiler-name",type:"label",at:"boiler-label",offset:[0,0],text:"Boiler / furnace",anchor:"middle"},
      {id:"stack-name",type:"label",at:"stack-label",offset:[0,0],text:"Hot flue-gas column",anchor:"middle"},
      {id:"height-name",type:"label",at:"height-label",offset:[0,0],text:value("h_chimney","Stack height"),anchor:"start"},
      {id:"out-name",type:"label",at:"out-label",offset:[0.3,0],text:"Flue-gas discharge",anchor:"start"},
      {id:"ambient-name",type:"label",at:"ambient-label",offset:[0,-0.35],text:value("T_air","Ambient air"),anchor:"middle"},
      {id:"draft-name",type:"label",at:"draft-label",offset:[0,0],text:value("P_available","Available draft"),anchor:"middle"}
    ],
    note:"Conceptual natural-draft schematic. Draft is driven by the hot-gas/ambient-air density difference and reduced by flow resistance. The stack is not drawn to scale."
  });
}
