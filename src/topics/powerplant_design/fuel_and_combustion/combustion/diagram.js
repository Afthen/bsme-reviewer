/**
 * C-H-O-S fuel combustion process schematic.
 * The product stream is shown as a wet mixture; composition values remain
 * tied to the canonical combustion balance rather than illustrative shares.
 */
import { createSpatialModel } from "../../../../core/spatial_model.js";

export function createCombustionSpatialModel(system = {}) {
  const flow = key => Number.isFinite(system[key])
    ? `${system[key].toFixed(4)} ${system._u?.[key] || ""}`.trim()
    : null;
  const productRows = [
    ["n_CO2","CO₂"],["n_H2O","H₂O"],["n_SO2","SO₂"],["n_N2_act","N₂"],["n_O2_ex","Excess O₂"]
  ];
  const points=[
    {id:"fuel-in",type:"point",x:0,y:3.5},
    {id:"air-in",type:"point",x:0,y:0.8},
    {id:"chamber-left-top",type:"point",x:5,y:5},
    {id:"chamber-right-top",type:"point",x:9,y:5},
    {id:"chamber-left-bottom",type:"point",x:5,y:1},
    {id:"chamber-right-bottom",type:"point",x:9,y:1},
    {id:"products-out",type:"point",x:15,y:3},
    {id:"fuel-label",type:"point",x:0,y:3.5},
    {id:"air-label",type:"point",x:0,y:0.8},
    {id:"products-label",type:"point",x:15,y:3},
    {id:"product-co2-label",type:"point",x:18,y:5.2},
    {id:"product-h2o-label",type:"point",x:18,y:4.2},
    {id:"product-so2-label",type:"point",x:18,y:3.2},
    {id:"product-n2-label",type:"point",x:18,y:2.2},
    {id:"product-o2-label",type:"point",x:18,y:1.2},
    {id:"chamber-center",type:"point",x:7,y:2}
  ];
  return createSpatialModel({
    id:"fuel-combustion-flow",
    title:"Fuel combustion and flue-gas process",
    description:"A C-H-O-S fuel and excess-air supply enter a combustion chamber. Complete-combustion products leave as a wet flue-gas mixture containing carbon dioxide, water vapor, sulfur dioxide, nitrogen, and excess oxygen.",
    coordinateSystem:{axis:"cartesian",unit:"process-layout",yDirection:"up"},
    entities:[
      ...points,
      {id:"combustor",type:"polygon",points:["chamber-left-top","chamber-right-top","chamber-right-bottom","chamber-left-bottom"],className:"spatial-equipment"},
      {id:"fuel-flow",type:"arrow",from:"fuel-in",to:"chamber-left-bottom",className:"spatial-flow-fuel"},
      {id:"air-flow",type:"arrow",from:"air-in",to:"chamber-left-top",className:"spatial-flow-air"},
      {id:"products-flow",type:"arrow",from:"chamber-right-top",to:"products-out",className:"spatial-flow-gas"},
      {id:"fuel-name",type:"label",at:"fuel-label",offset:[-0.2,0.35],text:flow("m_f")?"Fuel · "+flow("m_f"):"Fuel",anchor:"start"},
      {id:"air-name",type:"label",at:"air-label",offset:[-0.2,-0.35],text:flow("m_air")?"Actual air · "+flow("m_air"):"Actual combustion air",anchor:"start"},
      {id:"products-name",type:"label",at:"products-label",offset:[0,-0.35],text:"Wet flue gas",anchor:"end"},
      ...productRows.map(([key,name],index)=>({
        id:"product-"+["co2","h2o","so2","n2","o2"][index]+"-name",
        type:"label",
        at:["product-co2-label","product-h2o-label","product-so2-label","product-n2-label","product-o2-label"][index],
        offset:[0,0],
        text:flow(key)?name+" · "+flow(key):name,
        anchor:"end",
        fontSize:11
      })),
      {id:"combustor-name",type:"label",at:"chamber-center",offset:[0,0],text:"Combustor",anchor:"middle",fontSize:10}
    ],
    note:"Complete-combustion schematic for the modeled C-H-O-S fuel. The outlet composition is a wet-basis mixture; dry-basis mole fractions are separate quantities and must not be mixed with wet-basis values."
  });
}
