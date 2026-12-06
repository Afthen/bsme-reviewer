/**
 * Legacy comparison oracle only. The topic manifest must select the recursive
 * spatial_composition.js adapter; this module is not a production render path.
 * Remove after Phase 6 final inventory acceptance replaces its comparison tests.
 */
/**
 * Conceptual gas-turbine plant flow schematic.
 * Component placement is topological, not a scaled thermodynamic state plot.
 */
import { createSpatialModel } from "../../../../core/spatial_model.js";

export function createBraytonPlantSpatialModel(system = {}) {
  const points = [
    {id:"compressor-a",type:"point",x:1,y:2},{id:"compressor-b",type:"point",x:3,y:2},
    {id:"combustor-a",type:"point",x:4,y:2},{id:"combustor-b",type:"point",x:6,y:2},
    {id:"turbine-a",type:"point",x:7,y:2},{id:"turbine-b",type:"point",x:9,y:2},
    {id:"air-in",type:"point",x:0,y:2},{id:"exhaust-out",type:"point",x:10,y:2},
    {id:"fuel-in",type:"point",x:5,y:4},{id:"fuel-join",type:"point",x:5,y:2.8},
    {id:"shaft-upper",type:"point",x:2,y:3.6},{id:"shaft-lower",type:"point",x:8,y:3.6},
    {id:"shaft-left",type:"point",x:2,y:3},{id:"shaft-right",type:"point",x:8,y:3},
    {id:"compressor-top-left",type:"point",x:1,y:3},{id:"compressor-top-right",type:"point",x:3,y:3},
    {id:"compressor-bottom-left",type:"point",x:1,y:1},{id:"compressor-bottom-right",type:"point",x:3,y:1},
    {id:"combustor-top-left",type:"point",x:4,y:3},{id:"combustor-top-right",type:"point",x:6,y:3},
    {id:"combustor-bottom-left",type:"point",x:4,y:1},{id:"combustor-bottom-right",type:"point",x:6,y:1},
    {id:"turbine-top-left",type:"point",x:7,y:3},{id:"turbine-top-right",type:"point",x:9,y:3},
    {id:"turbine-bottom-left",type:"point",x:7,y:1},{id:"turbine-bottom-right",type:"point",x:9,y:1},
    {id:"compressor-label",type:"point",x:2,y:0.2},{id:"combustor-label",type:"point",x:5,y:0.2},
    {id:"turbine-label",type:"point",x:8,y:0.2},{id:"power-label",type:"point",x:8,y:4}
  ];
  return createSpatialModel({
    id:"brayton-gas-turbine-process",
    title:"Gas-turbine plant process schematic",
    description:"Air is compressed, heated in the combustor, and expanded through the turbine. The turbine drives the compressor through a common shaft and delivers net shaft power.",
    coordinateSystem:{axis:"cartesian",unit:"process-layout",yDirection:"up"},
    entities:[
      ...points,
      {id:"compressor",type:"polygon",points:["compressor-top-left","compressor-top-right","compressor-bottom-right","compressor-bottom-left"],className:"spatial-equipment"},
      {id:"combustor",type:"polygon",points:["combustor-top-left","combustor-top-right","combustor-bottom-right","combustor-bottom-left"],className:"spatial-equipment"},
      {id:"turbine",type:"polygon",points:["turbine-top-left","turbine-top-right","turbine-bottom-right","turbine-bottom-left"],className:"spatial-equipment"},
      {id:"air-flow",type:"arrow",from:"air-in",to:"compressor-a",className:"spatial-flow-air"},
      {id:"compressed-air",type:"arrow",from:"compressor-b",to:"combustor-a",className:"spatial-flow-air"},
      {id:"fuel-flow",type:"arrow",from:"fuel-in",to:"fuel-join",className:"spatial-flow-fuel"},
      {id:"hot-gas",type:"arrow",from:"combustor-b",to:"turbine-a",className:"spatial-flow-gas"},
      {id:"exhaust",type:"arrow",from:"turbine-b",to:"exhaust-out",className:"spatial-flow-gas"},
      {id:"shaft",type:"segment",from:"shaft-upper",to:"shaft-lower",className:"spatial-shaft"},
      {id:"compressor-shaft-coupling",type:"segment",from:"shaft-left",to:"shaft-upper",className:"spatial-shaft"},
      {id:"turbine-shaft-coupling",type:"segment",from:"shaft-lower",to:"shaft-right",className:"spatial-shaft"},
      {id:"shaft-power",type:"arrow",from:"shaft-right",to:"power-label",className:"spatial-flow-power"},
      {id:"compressor-name",type:"label",at:"compressor-label",offset:[0,0],text:"Compressor",fontSize:11},
      {id:"combustor-name",type:"label",at:"combustor-label",offset:[0,0],text:"Combustor",fontSize:11},
      {id:"turbine-name",type:"label",at:"turbine-label",offset:[0,0],text:"Turbine",fontSize:11},
      {id:"air-name",type:"label",at:"air-in",offset:[-0.2,0.35],text:"Air",anchor:"start"},
      {id:"fuel-name",type:"label",at:"fuel-in",offset:[0,0.35],text:"Fuel",anchor:"middle"},
      {id:"exhaust-name",type:"label",at:"exhaust-out",offset:[0,0.35],text:"Exhaust",anchor:"end"},
      {id:"power-name",type:"label",at:"power-label",offset:[0,0.35],text:"Net power",anchor:"middle"}
    ],
    note:"Conceptual gas-turbine process schematic. Component geometry and stream routing are illustrative; this is not a T–s diagram, P&ID, or scale plant layout."
  });
}
