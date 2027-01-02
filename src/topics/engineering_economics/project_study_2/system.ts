import { PROJECT_STUDY_2_VARS_DB } from "./schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export interface ProjectStudy2SystemOptions {readonly sys?:TopicSystem;readonly rng?:()=>number;}
function sample(rng:()=>number,min:number,max:number):number {const u=rng();if(!Number.isFinite(u)||u<0||u>=1)throw new RangeError("Economics random source must return values in [0, 1).");return min+u*(max-min);}
export function createProjectStudy2System({sys="SI",rng=Math.random}:ProjectStudy2SystemOptions={}):ProjectedTopicSystem {
 const D0=sample(rng,1000,10000),g=sample(rng,0.02,0.12),n=3+Math.floor(sample(rng,0,8)),Dn=D0*(1+g*n),Dn_geom=D0*((1+g)**n);
 const E=sample(rng,500000,5000000),I=sample(rng,50000,500000),C=sample(rng,25000,500000),L=sample(rng,50000,1000000),FCI=E+I+C+L,WCI=sample(rng,50000,1000000),TPC=FCI+WCI;
 const C1=sample(rng,100000,1000000),Q1=sample(rng,100,1000),Q2=sample(rng,100,1000),I1=sample(rng,100,300),I2=sample(rng,100,300),C2=C1*((Q2/Q1)**0.6),C2_index=C1*(I2/I1);
 const Inv=sample(rng,100000,2000000),A=sample(rng,20000,500000),Profit=sample(rng,10000,300000),PP=Inv/A,ROI=Profit/Inv;
 const i=sample(rng,0.05,0.15),d=1+Math.floor(sample(rng,0,5)),S=Inv*sample(rng,0.05,0.2),PW=-Inv+A*((1-(1+i)**(-n))/i)+S*((1+i)**(-n)),PW_deferred=A*((1-(1+i)**(-n))/i)*((1+i)**(-d));
 const F=sample(rng,10000,200000),price=sample(rng,10,100),v=sample(rng,1,price*0.8),BEP=F/(price-v);
 const CC=Inv+A/i,DD=(Inv-S)/n,AOC=sample(rng,5000,100000),EUAC=Inv*(i*(1+i)**n/((1+i)**n-1))-S*(i/((1+i)**n-1))+AOC;
 return projectTopicSystem(PROJECT_STUDY_2_VARS_DB,{D0,Dn,Dn_geom,g,n,E,I,C,L,FCI,WCI,TPC,C1,C2,C2_index,Q1,Q2,I1,I2,Inv,A,Profit,PP,ROI,i,S,PW,PW_deferred,F,price,v,BEP,CC,D:DD,AOC,EUAC,d,S2:S},sys);
}
