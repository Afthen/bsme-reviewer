import { MEASUREMENT_UNCERTAINTY_VARS_DB } from "@topics/mathematics/engineering_data_analysis/measurement_uncertainty/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export interface MeasurementUncertaintySystemOptions {readonly sys?:TopicSystem;readonly rng?:()=>number;}
function sample(rng:()=>number,min:number,max:number):number {const u=rng();if(!Number.isFinite(u)||u<0||u>=1)throw new RangeError("Measurement random source must return values in [0, 1).");return min+u*(max-min);}
export function createMeasurementUncertaintySystem({sys="SI",rng=Math.random}:MeasurementUncertaintySystemOptions={}):ProjectedTopicSystem {
 const x_ref=sample(rng,25,100),centerBias=sample(rng,-0.05,0.05),spread=sample(rng,0.01,0.06);
 const x1=x_ref+centerBias-spread,x2=x_ref+centerBias,x3=x_ref+centerBias+spread;
 const x_mean=(x1+x2+x3)/3,s=Math.sqrt(((x1-x_mean)**2+(x2-x_mean)**2+(x3-x_mean)**2)/2);
 const k=2,U=k*s,x_lower=x_mean-U,x_upper=x_mean+U,bias=x_mean-x_ref;
 const relative_bias=bias/x_ref,pct_bias=100*relative_bias,CV=s/x_mean;
 return projectTopicSystem(MEASUREMENT_UNCERTAINTY_VARS_DB,{x1,x2,x3,x_ref,x_mean,s,k,U,x_lower,x_upper,bias,relative_bias,pct_bias,CV},sys,{
  x1:"in",x2:"in",x3:"in",x_ref:"in",x_mean:"in",s:"in",U:"in",x_lower:"in",x_upper:"in",bias:"in"
 });
}
