/**
 * Parametric spur-gear pitch geometry. Pitch circles are exact circles whose
 * radii and center distance come from the randomized engineering system.
 */
import { convertUnitValue } from "../../../cas/units/index.js";
import { DIMENSIONS } from "../../../core/dimensions.js";
import { createSpatialModel } from "../../../core/spatial_model.js";

const mm=(value,unit)=>convertUnitValue(value,unit||"mm","mm",DIMENSIONS.LENGTH);

export function createSpurGearMeshSpatialModel(system={}){
  const d1=mm(system.D_P1,system._u?.D_P1),d2=mm(system.D_P2,system._u?.D_P2),C=mm(system.C,system._u?.C);
  const r1=d1/2,r2=d2/2,tolerance=Math.max(1e-6,Math.abs(C)*1e-8);
  if(![d1,d2,C].every(Number.isFinite)||r1<=0||r2<=0||Math.abs(C-r1-r2)>tolerance)
    throw new RangeError("Spur-gear pitch geometry requires positive pitch diameters and C = (D1 + D2)/2.");
  const dimensionOffset=-Math.max(r1,r2)*1.25;
  return createSpatialModel({
    id:"spur-gear-pitch-mesh",
    title:"External spur-gear pitch-circle mesh",
    description:"Two external spur gears are represented by their pitch circles. The pitch circles are externally tangent at the pitch point, and their center distance equals the sum of their pitch radii.",
    coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[
      {id:"center-1",type:"point",x:0,y:0},
      {id:"pitch-point",type:"point",x:r1,y:0},
      {id:"center-2",type:"point",x:C,y:0},
      {id:"pitch-label-anchor",type:"point",x:r1,y:r2+Math.max(20,r2*.18)},
      {id:"centers",type:"segment",from:"center-1",to:"center-2",className:"spatial-centerline"},
      {id:"pitch-label-leader",type:"segment",from:"pitch-point",to:"pitch-label-anchor",className:"spatial-leader"},
      {id:"pitch-circle-1",type:"circle",center:"center-1",radius:r1,className:"spatial-gear-pitch"},
      {id:"pitch-circle-2",type:"circle",center:"center-2",radius:r2,className:"spatial-gear-pitch"},
      {id:"center-mark-1",type:"circle",center:"center-1",radius:Math.max(1,r1*.025),className:"spatial-gear-center"},
      {id:"center-mark-2",type:"circle",center:"center-2",radius:Math.max(1,r2*.025),className:"spatial-gear-center"},
      {id:"center-distance",type:"dimension",from:"center-1",to:"center-2",offset:dimensionOffset,label:"C"},
      {id:"label-gear-1",type:"label",at:"center-1",offset:[0,r1*.45],text:"Gear 1"},
      {id:"label-gear-2",type:"label",at:"center-2",offset:[0,r2*.55],text:"Gear 2"},
      {id:"label-pitch-point",type:"label",at:"pitch-label-anchor",text:"Pitch point",anchor:"start"}
    ],
    constraints:[
      {type:"horizontal",a:"center-1",b:"center-2",tolerance},
      {type:"distance",a:"center-1",b:"pitch-point",value:r1,tolerance},
      {type:"distance",a:"pitch-point",b:"center-2",value:r2,tolerance},
      {type:"distance",a:"center-1",b:"center-2",value:C,tolerance},
      {type:"ordered-x",a:"center-1",b:"pitch-point",tolerance},
      {type:"ordered-x",a:"pitch-point",b:"center-2",tolerance}
    ],
    note:"Pitch-circle schematic: circle sizes and center spacing are proportional to the generated gear dimensions; involute tooth profiles are intentionally omitted."
  });
}
