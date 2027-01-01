import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import { CIRCLE_GENERAL_VARS_DB } from "./schema.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export interface CircleGeneralSystemOptions {readonly sys?:TopicSystem;readonly rng?:()=>number;}
function sample(rng:()=>number,min:number,max:number):number {const u=rng();if(!Number.isFinite(u)||u<0||u>=1)throw new RangeError("Circle random source must return values in [0, 1).");return min+u*(max-min);}
export function createCircleGeneralSystem({sys="SI",rng=Math.random}:CircleGeneralSystemOptions={}):ProjectedTopicSystem {
 const c_x=sample(rng,-5,-1),c_y=sample(rng,-5,-1),r=sample(rng,1,5);
 const A=-2*c_x,C=-2*c_y,F=c_x**2+c_y**2-r**2;
 const theta=sample(rng,0,Math.PI*2);
 const x=c_x+r*Math.cos(theta),y=c_y+r*Math.sin(theta);
 return projectTopicSystem(CIRCLE_GENERAL_VARS_DB,{A,C,F,r,c_x,c_y,x,y},sys,{
  A:"dimless",C:"dimless",F:"dimless",r:"dimless",c_x:"dimless",c_y:"dimless",x:"dimless",y:"dimless"
 });
}
