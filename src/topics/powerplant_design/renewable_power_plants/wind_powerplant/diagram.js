/**
 * Wind-turbine energy-conversion schematic.
 * Rotor, drivetrain, generator, and electrical export are topology glyphs,
 * not dimensionally scaled equipment drawings.
 */
import { createSpatialModel } from "../../../../core/spatial_model.js";

export function createWindPowerSpatialModel(system = {}) {
  const value = (key, name) => Number.isFinite(system[key])
    ? `${name} · ${system[key].toFixed(2)} ${system._u?.[key] || ""}`.trim()
    : name;
  const points=[
    {id:"wind-in-1",type:"point",x:0,y:5.5},
    {id:"wind-in-2",type:"point",x:0,y:4.5},
    {id:"wind-in-3",type:"point",x:0,y:3.5},
    {id:"rotor-center",type:"point",x:4,y:4.5},
    {id:"blade-top",type:"point",x:4,y:7},
    {id:"blade-left",type:"point",x:1.8,y:3.2},
    {id:"blade-right",type:"point",x:6.2,y:3.2},
    {id:"nacelle-left-top",type:"point",x:4.2,y:5},
    {id:"nacelle-right-top",type:"point",x:7,y:5},
    {id:"nacelle-right-bottom",type:"point",x:7,y:4},
    {id:"nacelle-left-bottom",type:"point",x:4.2,y:4},
    {id:"tower-top",type:"point",x:5.6,y:4},
    {id:"tower-bottom",type:"point",x:5.6,y:0.5},
    {id:"base-left",type:"point",x:4.7,y:0.5},
    {id:"base-right",type:"point",x:6.5,y:0.5},
    {id:"generator-left-top",type:"point",x:8.5,y:5},
    {id:"generator-right-top",type:"point",x:10.5,y:5},
    {id:"generator-right-bottom",type:"point",x:10.5,y:4},
    {id:"generator-left-bottom",type:"point",x:8.5,y:4},
    {id:"grid",type:"point",x:15,y:4.5},
    {id:"rotor-label",type:"point",x:4,y:7},
    {id:"nacelle-label",type:"point",x:5.6,y:4.5},
    {id:"generator-label",type:"point",x:9.5,y:4.5},
    {id:"grid-label",type:"point",x:15,y:4.5},
    {id:"wind-label",type:"point",x:0,y:6.3}
  ];
  return createSpatialModel({
    id:"wind-turbine-energy-conversion",
    title:"Wind turbine energy-conversion schematic",
    description:"Wind crosses the rotor, drives a low-speed shaft and drivetrain in the nacelle, and transfers mechanical power to a generator. Electrical output is delivered to the grid.",
    coordinateSystem:{axis:"cartesian",unit:"process-layout",yDirection:"up"},
    entities:[
      ...points,
      {id:"rotor-disc",type:"circle",center:"rotor-center",radius:2.5,className:"spatial-cycle-axis"},
      {id:"blade-1",type:"segment",from:"rotor-center",to:"blade-top",className:"spatial-shaft"},
      {id:"blade-2",type:"segment",from:"rotor-center",to:"blade-left",className:"spatial-shaft"},
      {id:"blade-3",type:"segment",from:"rotor-center",to:"blade-right",className:"spatial-shaft"},
      {id:"nacelle",type:"polygon",points:["nacelle-left-top","nacelle-right-top","nacelle-right-bottom","nacelle-left-bottom"],className:"spatial-equipment"},
      {id:"tower",type:"segment",from:"tower-top",to:"tower-bottom",className:"spatial-stack"},
      {id:"tower-base",type:"segment",from:"base-left",to:"base-right",className:"spatial-stack"},
      {id:"generator",type:"polygon",points:["generator-left-top","generator-right-top","generator-right-bottom","generator-left-bottom"],className:"spatial-equipment"},
      {id:"wind-1",type:"arrow",from:"wind-in-1",to:"blade-left",className:"spatial-flow-air"},
      {id:"wind-2",type:"arrow",from:"wind-in-2",to:"rotor-center",className:"spatial-flow-air"},
      {id:"wind-3",type:"arrow",from:"wind-in-3",to:"blade-left",className:"spatial-flow-air"},
      {id:"shaft-power",type:"arrow",from:"nacelle-right-bottom",to:"generator-left-bottom",className:"spatial-flow-power"},
      {id:"electric-export",type:"arrow",from:"generator-right-bottom",to:"grid",className:"spatial-flow-power"},
      {id:"wind-name",type:"label",at:"wind-label",offset:[-8,-10],text:value("V_wind","Wind speed"),anchor:"start"},
      {id:"rotor-name",type:"label",at:"rotor-label",offset:[0,-18],text:value("D_rotor","Rotor diameter"),anchor:"middle"},
      {id:"nacelle-name",type:"label",at:"nacelle-label",offset:[0,0],text:"Drivetrain",anchor:"middle"},
      {id:"generator-name",type:"label",at:"generator-label",offset:[0,0],text:"Generator",anchor:"middle"},
      {id:"grid-name",type:"label",at:"grid-label",offset:[0,-18],text:value("P_output","Electrical output"),anchor:"end"}
    ],
    note:"Conceptual wind-energy conversion topology. Rotor diameter is a generated physical dimension; the rotor, nacelle, tower, and generator glyph proportions are schematic and not to scale."
  });
}
