import { PIPING_HYDRAULICS_VARS_DB } from "@topics/powerplant_design/piping/piping_hydraulics/schema.js";
import { projectTopicSystem } from "@core/knowledge/topic_system_projection.js";
import type { ProjectedTopicSystem, TopicSystem } from "@core/knowledge/topic_system_projection.js";
export interface PipingHydraulicsSystemOptions { readonly sys?: TopicSystem; readonly rng?: () => number; }
function sample(rng:()=>number,min:number,max:number):number {
 const value=rng();
 if(!Number.isFinite(value)||value<0||value>=1) throw new RangeError("Piping topic random source must return values in [0, 1).");
 return min+value*(max-min);
}
export function createPipingHydraulicsSystem({sys="SI",rng=Math.random}:PipingHydraulicsSystemOptions={}):ProjectedTopicSystem {
 const D=sample(rng,0.15,0.25), L=sample(rng,150,500), Q=sample(rng,0.03,0.07);
 const K_total=sample(rng,2,10), eta_p=sample(rng,0.65,0.85);
 const rho=998.2, mu=0.001002, roughness=0.000045, g=9.80665;
 const A=Math.PI*D**2/4, V=Q/A, Re=rho*V*D/mu;
 if(Re<=4000) throw new RangeError("The sampled piping case must remain in the turbulent regime.");
 // Swamee-Jain explicit approximation for turbulent Darcy friction factor.
 const f_D=0.25/Math.log10(roughness/(3.7*D)+5.74/(Re**0.9))**2;
 const h_f=f_D*(L/D)*(V**2/(2*g)), h_m=K_total*(V**2/(2*g));
 const H_total=h_f+h_m, P_pump=rho*g*Q*H_total/eta_p;
 return projectTopicSystem(PIPING_HYDRAULICS_VARS_DB,{D,L,Q,A,V,rho,mu,Re,roughness,f_D,K_total,g,h_f,h_m,H_total,eta_p,P_pump},sys,{
  D:"ft",L:"ft",Q:"ft^3/s",A:"ft^2",V:"ft/s",rho:"lb_m/ft^3",mu:"lb_m/(ft*s)",roughness:"ft",g:"ft/s^2",
  h_f:"ft",h_m:"ft",H_total:"ft",P_pump:"hp"
 });
}
