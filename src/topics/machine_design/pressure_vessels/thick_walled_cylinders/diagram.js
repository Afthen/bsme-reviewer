/**
 * True-scale radial section of a Lamé thick-walled cylinder.
 * The cross-section is derived from r_i, r_o, and t in the solved system.
 */
import { convertUnitValue } from "../../../../cas/units/index.js";
import { DIMENSIONS } from "../../../../core/dimensions.js";
import { createSpatialModel } from "../../../../core/spatial_model.js";

const mm=(value,unit)=>convertUnitValue(value,unit||"mm","mm",DIMENSIONS.LENGTH);

export function createThickWalledCylinderSpatialModel(system={}){
  const ri=mm(system.r_i,system._u?.r_i),ro=mm(system.r_o,system._u?.r_o),t=mm(system.t,system._u?.t);
  const tolerance=Math.max(1e-6,Math.abs(ro)*1e-8);
  if(![ri,ro,t].every(Number.isFinite)||ri<=0||ro<=ri||Math.abs(ro-ri-t)>tolerance)
    throw new RangeError("Thick-cylinder section requires positive radii satisfying t = r_o - r_i.");
  const dimensionOffset=Math.max(8,t*.12);
  return createSpatialModel({
    id:"thick-walled-cylinder-section",
    title:"Thick-walled cylinder radial cross-section",
    description:"A concentric inner bore and outer wall. The radial dimensions satisfy r_o = r_i + t.",
    coordinateSystem:{axis:"cartesian",unit:"mm",yDirection:"up"},
    entities:[
      {id:"center",type:"point",x:0,y:0},
      {id:"inner-radius-end",type:"point",x:ri,y:0},
      {id:"outer-radius-end",type:"point",x:ro,y:0},
      {id:"outer-circle",type:"circle",center:"center",radius:ro,className:"spatial-vessel-outer"},
      {id:"inner-circle",type:"circle",center:"center",radius:ri,className:"spatial-vessel-inner"},
      {id:"center-mark",type:"circle",center:"center",radius:Math.max(1,ri*.025),className:"spatial-vessel-center"},
      {id:"radius-inner",type:"dimension",from:"center",to:"inner-radius-end",offset:dimensionOffset,label:"r_i"},
      {id:"radius-outer",type:"dimension",from:"center",to:"outer-radius-end",offset:dimensionOffset*2.5,label:"r_o"},
      {id:"wall-thickness",type:"dimension",from:"inner-radius-end",to:"outer-radius-end",offset:-dimensionOffset*1.5,label:"t"},
      {id:"label-bore",type:"label",at:"center",offset:[0,ri*.48],text:"Bore"},
      {id:"label-wall",type:"label",at:"center",offset:[0,(ri+ro)*.5],text:"Wall"}
    ],
    constraints:[
      {type:"distance",a:"center",b:"inner-radius-end",value:ri,tolerance},
      {type:"distance",a:"center",b:"outer-radius-end",value:ro,tolerance},
      {type:"distance",a:"inner-radius-end",b:"outer-radius-end",value:t,tolerance},
      {type:"ordered-x",a:"center",b:"inner-radius-end",tolerance},
      {type:"ordered-x",a:"inner-radius-end",b:"outer-radius-end",tolerance}
    ],
    note:"Radial cross-section is to scale: r_o = r_i + t. Vessel length and end closures are not represented."
  });
}
