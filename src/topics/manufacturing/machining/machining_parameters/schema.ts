import { DIMENSIONS } from "../../../../core/physics/dimensions.js";
import type { TopicVariableDefinition } from "../../../../../types/engineering.js";
export const MACHINING_PARAMETERS_VARS_DB = Object.freeze({
 L_cut:{name:"Effective Cutting Length",symbol:"L_c",dimension:DIMENSIONS.LENGTH,unit:"m",typical:[0.5,2],domain:{min:0.1,max:5}},
 v_f:{name:"Linear Feed Rate",symbol:"v_f",dimension:DIMENSIONS.VELOCITY,unit:"m/s",typical:[0.004,0.012],domain:{min:0.0005,max:0.05}},
 d_cut:{name:"Depth of Cut",symbol:"d",dimension:DIMENSIONS.LENGTH,unit:"m",typical:[0.001,0.005],domain:{min:0.0002,max:0.02}},
 w_cut:{name:"Effective Cutting Width",symbol:"w",dimension:DIMENSIONS.LENGTH,unit:"m",typical:[0.005,0.02],domain:{min:0.001,max:0.1}},
 t_m:{name:"Ideal Cutting Time",symbol:"t_m",dimension:DIMENSIONS.TIME,unit:"s"},
 MRR:{name:"Material Removal Rate",symbol:"MRR",dimension:DIMENSIONS.VOLUME_FLOW,unit:"m^3/s"},
 V_removed:{name:"Material Volume Removed",symbol:"V_{removed}",dimension:DIMENSIONS.VOLUME,unit:"m^3"}
} satisfies Readonly<Record<string,TopicVariableDefinition>>);
