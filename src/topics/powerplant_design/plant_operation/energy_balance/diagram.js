/**
 * Plant-boundary first-law schematic for the fuel-fired energy-balance model.
 * Gross generation is shown as a boundary exit; auxiliary use is a downstream
 * allocation from gross generation, not an additional heat-loss term.
 */
import { createSpatialModel } from "../../../../core/spatial_model.js";

export function createPowerplantEnergyBalanceSpatialModel(system = {}) {
  const value = (key, name) => Number.isFinite(system[key])
    ? `${name} · ${system[key].toFixed(2)} ${system._u?.[key] || ""}`.trim()
    : name;
  const points = [
    {id:"fuel-in",type:"point",x:0,y:3.5},
    {id:"plant-left-top",type:"point",x:5,y:6},
    {id:"plant-right-top",type:"point",x:10,y:6},
    {id:"plant-left-bottom",type:"point",x:5,y:1},
    {id:"plant-right-bottom",type:"point",x:10,y:1},
    {id:"gross-out",type:"point",x:15,y:5.5},
    {id:"condenser-out",type:"point",x:15,y:3.8},
    {id:"stack-out",type:"point",x:15,y:2.2},
    {id:"other-out",type:"point",x:15,y:0.5},
    {id:"fuel-label",type:"point",x:0,y:3.5},
    {id:"gross-label",type:"point",x:15,y:5.5},
    {id:"cond-label",type:"point",x:15,y:3.8},
    {id:"stack-label",type:"point",x:15,y:2.2},
    {id:"other-label",type:"point",x:15,y:0.5},
    {id:"plant-center",type:"point",x:7.5,y:3.5},
    {id:"aux-note",type:"point",x:7.5,y:0}
  ];
  return createSpatialModel({
    id:"powerplant-energy-balance-boundary",
    title:"Powerplant first-law energy-rate balance",
    description:"Fuel energy enters the defined plant boundary. Gross generator output, condenser rejection, stack loss, and other losses leave the boundary. Auxiliary consumption is accounted for after gross generation to determine net export.",
    coordinateSystem:{axis:"cartesian",unit:"process-layout",yDirection:"up"},
    entities:[
      ...points,
      {id:"plant-boundary",type:"polygon",points:["plant-left-top","plant-right-top","plant-right-bottom","plant-left-bottom"],className:"spatial-equipment"},
      {id:"fuel-flow",type:"arrow",from:"fuel-in",to:"plant-left-bottom",className:"spatial-flow-fuel"},
      {id:"gross-flow",type:"arrow",from:"plant-right-top",to:"gross-out",className:"spatial-flow-power"},
      {id:"condenser-flow",type:"arrow",from:"plant-right-bottom",to:"condenser-out",className:"spatial-flow-water"},
      {id:"stack-flow",type:"arrow",from:"plant-right-bottom",to:"stack-out",className:"spatial-flow-gas"},
      {id:"other-flow",type:"arrow",from:"plant-right-bottom",to:"other-out",className:"spatial-flow-gas"},
      {id:"fuel-name",type:"label",at:"fuel-label",offset:[-8,-20],text:value("Q_f","Fuel energy input"),anchor:"start"},
      {id:"gross-name",type:"label",at:"gross-label",offset:[0,-18],text:value("P_gross","Gross generation"),anchor:"end"},
      {id:"condenser-name",type:"label",at:"cond-label",offset:[0,-18],text:value("Q_cond","Condenser rejection"),anchor:"end"},
      {id:"stack-name",type:"label",at:"stack-label",offset:[0,-18],text:value("Q_stack","Stack loss"),anchor:"end"},
      {id:"other-name",type:"label",at:"other-label",offset:[0,-18],text:value("Q_other","Other losses"),anchor:"end"},
      {id:"plant-name",type:"label",at:"plant-center",offset:[0,0],text:"Plant control volume",anchor:"middle",fontSize:15},
      {id:"auxiliary-note",type:"label",at:"aux-note",offset:[0,0],text:value("P_aux","Auxiliary use") + "  →  " + value("P_net","Net export = gross − auxiliary"),anchor:"middle",fontSize:12}
    ],
    note:"Boundary invariant: Q_f = P_gross + Q_cond + Q_stack + Q_other. Auxiliary power is not added again as a boundary loss; P_net = P_gross − P_aux."
  });
}
