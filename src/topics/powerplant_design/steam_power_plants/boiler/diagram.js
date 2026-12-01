/**
 * Boiler process-flow schematic.
 * This is a process topology, not a scale drawing or P&ID.
 */
import { createSpatialModel } from "../../../../core/spatial_model.js";

export function createBoilerProcessSpatialModel(system = {}) {
  const fuelRate = Number.isFinite(system.m_f) ? system.m_f : null;
  const steamRate = Number.isFinite(system.m_flow) ? system.m_flow : null;
  const fuelUnit = system._u?.m_f || "kg/s";
  const steamUnit = system._u?.m_flow || "kg/s";
  const fuelLabel = fuelRate === null ? "Fuel" : `Fuel · ${fuelRate.toFixed(2)} ${fuelUnit}`;
  const steamLabel = steamRate === null ? "Steam" : `Steam · ${steamRate.toFixed(2)} ${steamUnit}`;

  const points = [
    {id:"fuel-in",type:"point",x:0,y:3},
    {id:"air-in",type:"point",x:0,y:1},
    {id:"feedwater-in",type:"point",x:4,y:0},
    {id:"furnace-left-top",type:"point",x:3,y:4},
    {id:"furnace-right-top",type:"point",x:6,y:4},
    {id:"furnace-left-bottom",type:"point",x:3,y:1},
    {id:"furnace-right-bottom",type:"point",x:6,y:1},
    {id:"steam-out",type:"point",x:9,y:3.3},
    {id:"flue-out",type:"point",x:4.5,y:6},
    {id:"stack-top",type:"point",x:4.5,y:8},
    {id:"fuel-label",type:"point",x:0,y:3},
    {id:"air-label",type:"point",x:0,y:1},
    {id:"feedwater-label",type:"point",x:4,y:0},
    {id:"steam-label",type:"point",x:9,y:3.3},
    {id:"flue-label",type:"point",x:4.5,y:8},\n    {id:"equipment-center",type:"point",x:4.5,y:2.5}
  ];
  return createSpatialModel({
    id:"boiler-process-flow",
    title:"Boiler process-flow schematic",
    description:"Fuel and combustion air enter the furnace. Feedwater enters the boiler heat-transfer section, steam leaves the boiler, and flue gas exits through the stack.",
    coordinateSystem:{axis:"cartesian",unit:"process-layout",yDirection:"up"},
    entities:[
      ...points,
      {id:"boiler-body",type:"polygon",points:["furnace-left-top","furnace-right-top","furnace-right-bottom","furnace-left-bottom"],className:"spatial-equipment"},
      {id:"fuel-flow",type:"arrow",from:"fuel-in",to:"furnace-left-bottom",className:"spatial-flow-fuel"},
      {id:"air-flow",type:"arrow",from:"air-in",to:"furnace-left-bottom",className:"spatial-flow-air"},
      {id:"feedwater-flow",type:"arrow",from:"feedwater-in",to:"furnace-right-bottom",className:"spatial-flow-water"},
      {id:"steam-flow",type:"arrow",from:"furnace-right-top",to:"steam-out",className:"spatial-flow-steam"},
      {id:"flue-flow",type:"arrow",from:"furnace-left-top",to:"flue-out",className:"spatial-flow-gas"},
      {id:"stack",type:"segment",from:"flue-out",to:"stack-top",className:"spatial-stack"},
      {id:"boiler-name",type:"label",at:"fuel-label",offset:[0,0],text:""},
      {id:"fuel-name",type:"label",at:"fuel-label",offset:[-12,18],text:fuelLabel,anchor:"start"},
      {id:"air-name",type:"label",at:"air-label",offset:[-12,-18],text:"Combustion air",anchor:"start"},
      {id:"water-name",type:"label",at:"feedwater-label",offset:[0,-20],text:"Feedwater",anchor:"middle"},
      {id:"steam-name",type:"label",at:"steam-label",offset:[8,8],text:steamLabel,anchor:"start"},
      {id:"flue-name",type:"label",at:"flue-label",offset:[10,0],text:"Flue gas",anchor:"start"},
      {id:"equipment-name",type:"label",at:"equipment-center",offset:[0,0],text:"Furnace / boiler",anchor:"middle",fontSize:15}
    ],
    note:"Conceptual process-flow schematic only; it does not represent internal boiler passes, pressure boundaries, control devices, or construction details."
  });
}
