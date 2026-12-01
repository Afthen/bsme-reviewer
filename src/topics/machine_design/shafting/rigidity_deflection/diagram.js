/**
 * Parametric simply-supported shaft-span schematic.
 * Physical bearing/load positions are generated from L=a+b in canonical mm.
 */
import { convertUnitValue } from "../../../../cas/units/index.js";
import { DIMENSIONS } from "../../../../core/dimensions.js";
import { createSpatialModel } from "../../../../core/spatial_model.js";

const mm=(value,unit)=>convertUnitValue(value,unit||"mm","mm",DIMENSIONS.LENGTH);

export function createShaftBearingSpanSpatialModel(system={}){
  const L=mm(system.L,system._u?.L),a=mm(system.a,system._u?.a),b=mm(system.b,system._u?.b);
  const tolerance=Math.max(1e-6,Math.abs(L)*1e-8);
  const loadSymbol=["F_v","F","P"].find(key=>Number.isFinite(system[key]))||"P";
  if(![L,a,b].every(Number.isFinite)||L<=0||a<=0||b<=0||Math.abs(a+b-L)>tolerance)
    throw new RangeError("Shaft-span diagram requires positive dimensions satisfying L = a + b.");
  const points=[
    {id:"bearing-a",type:"point",x:0,y:0},{id:"load-point",type:"point",x:a,y:0},{id:"bearing-b",type:"point",x:L,y:0},
    {id:"a-left",type:"point",x:-24,y:-12},{id:"a-right",type:"point",x:24,y:-12},{id:"a-base",type:"point",x:0,y:-48},
    {id:"b-left",type:"point",x:L-24,y:-12},{id:"b-right",type:"point",x:L+24,y:-12},{id:"b-base",type:"point",x:L,y:-48},
    {id:"roller-left",type:"point",x:L-12,y:-58},{id:"roller-right",type:"point",x:L+12,y:-58},
    {id:"load-tail",type:"point",x:a,y:82},{id:"load-head",type:"point",x:a,y:8}
  ];
  return createSpatialModel({
    id:"shaft-bearing-span",
    title:"Simply supported shaft span with a transverse point load",
    description:"The point load lies between bearings A and B. The bearing span is L, with distances a and b from the load to each bearing.",
    coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[
      ...points,
      {id:"shaft",type:"segment",from:"bearing-a",to:"bearing-b",className:"spatial-beam"},
      {id:"support-a",type:"polygon",points:["a-left","a-right","a-base"],className:"spatial-support"},
      {id:"support-b",type:"polygon",points:["b-left","b-right","b-base"],className:"spatial-support"},
      {id:"roller-b",type:"circle",center:"b-base",radius:7,className:"spatial-roller"},
      {id:"load",type:"arrow",from:"load-tail",to:"load-head",className:"spatial-load"},
      {id:"dim-a",type:"dimension",from:"bearing-a",to:"load-point",offset:-88,label:"a"},
      {id:"dim-b",type:"dimension",from:"load-point",to:"bearing-b",offset:-88,label:"b"},
      {id:"dim-L",type:"dimension",from:"bearing-a",to:"bearing-b",offset:-150,label:"L"},
      {id:"label-A",type:"label",at:"bearing-a",offset:[-12,-18],text:"A",anchor:"end"},
      {id:"label-B",type:"label",at:"bearing-b",offset:[12,-18],text:"B",anchor:"start"},
      {id:"label-P",type:"label",at:"load-tail",offset:[12,8],text:loadSymbol,anchor:"start"}
    ],
    constraints:[
      {type:"horizontal",a:"bearing-a",b:"load-point"},
      {type:"horizontal",a:"load-point",b:"bearing-b"},
      {type:"distance",a:"bearing-a",b:"load-point",value:a,tolerance},
      {type:"distance",a:"load-point",b:"bearing-b",value:b,tolerance},
      {type:"distance",a:"bearing-a",b:"bearing-b",value:L,tolerance},
      {type:"ordered-x",a:"bearing-a",b:"load-point",tolerance},
      {type:"ordered-x",a:"load-point",b:"bearing-b",tolerance}
    ],
    note:"Planar schematic: span positions are proportional to the supplied dimensions; conventional bearing and load symbols are not to scale."
  });
}
