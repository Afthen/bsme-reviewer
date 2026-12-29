import { CASH_FLOW_VARS_DB } from "@topics/engineering_economics/project_analysis/cash_flow_equivalence/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export interface CashFlowSystemOptions {readonly sys?:TopicSystem;readonly rng?:()=>number;}
function sample(rng:()=>number,min:number,max:number):number {const u=rng();if(!Number.isFinite(u)||u<0||u>=1)throw new RangeError("Economics random source must return values in [0, 1).");return min+u*(max-min);}
export function createCashFlowSystem({sys="SI",rng=Math.random}:CashFlowSystemOptions={}):ProjectedTopicSystem {
 const P=sample(rng,250000,2000000),S=P*sample(rng,0.05,0.2),n=5+Math.floor(sample(rng,0,11)),i=sample(rng,0.05,0.15);
 const factor=(1+i)**n,F=P*factor,A_annual=P*i*factor/(factor-1),D_annual=(P-S)/n,BV=P-D_annual*n;
 const PV_benefits=P*sample(rng,0.7,1.9),NPV=PV_benefits-P;
 return projectTopicSystem(CASH_FLOW_VARS_DB,{P,F,A_annual,S,D_annual,BV,PV_benefits,NPV,i,n},sys);
}
