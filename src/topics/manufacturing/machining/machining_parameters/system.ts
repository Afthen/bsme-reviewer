import { MACHINING_PARAMETERS_VARS_DB } from "@topics/manufacturing/machining/machining_parameters/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export interface MachiningParametersSystemOptions {readonly sys?:TopicSystem;readonly rng?:()=>number;}
function sample(rng:()=>number,min:number,max:number):number {
 const value=rng();if(!Number.isFinite(value)||value<0||value>=1)throw new RangeError("Machining topic random source must return values in [0, 1).");
 return min+value*(max-min);
}
export function createMachiningParametersSystem({sys="SI",rng=Math.random}:MachiningParametersSystemOptions={}):ProjectedTopicSystem {
 const L_cut=sample(rng,0.5,2),v_f=sample(rng,0.004,0.012),d_cut=sample(rng,0.001,0.005),w_cut=sample(rng,0.005,0.02);
 const t_m=L_cut/v_f,MRR=v_f*d_cut*w_cut,V_removed=L_cut*d_cut*w_cut;
 return projectTopicSystem(MACHINING_PARAMETERS_VARS_DB,{L_cut,v_f,d_cut,w_cut,t_m,MRR,V_removed},sys,{
  L_cut:"ft",v_f:"ft/s",d_cut:"ft",w_cut:"ft",t_m:"s",MRR:"ft^3/s",V_removed:"ft^3"
 });
}
