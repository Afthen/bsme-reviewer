import test from "node:test";
import assert from "node:assert/strict";
import { pipingHydraulicsTopic } from "../src/topics/powerplant_design/piping/piping_hydraulics/index.js";
test("power-plant piping problems preserve independent hydraulic ground truth",()=>{
 const s=pipingHydraulicsTopic.createSystem({sys:"SI",rng:()=>0.5});
 const A=Math.PI*s.D**2/4,V=s.Q/A,Re=s.rho*V*s.D/s.mu;
 const f=0.25/Math.log10(s.roughness/(3.7*s.D)+5.74/Re**0.9)**2;
 const major=f*(s.L/s.D)*V**2/(2*s.g),minor=s.K_total*V**2/(2*s.g);
 const H=major+minor,P=s.rho*s.g*s.Q*H/s.eta_p;
 assert.ok(Math.abs(s.A-A)<1e-12);assert.ok(Math.abs(s.V-V)<1e-12);
 assert.ok(Math.abs(s.Re-Re)<1e-8);assert.ok(Math.abs(s.f_D-f)<1e-12);
 assert.ok(Math.abs(s.h_f-major)<1e-10);assert.ok(Math.abs(s.h_m-minor)<1e-10);
 assert.ok(Math.abs(s.H_total-H)<1e-10);assert.ok(Math.abs(s.P_pump-P)<1e-8);
 assert.ok(s.Re>4000);assert.equal(s._u.P_pump,"W");
});
test("power-plant piping problems project the same physical case into customary units",()=>{
 const si=pipingHydraulicsTopic.createSystem({sys:"SI",rng:()=>0.5});
 const us=pipingHydraulicsTopic.createSystem({sys:"US",rng:()=>0.5});
 assert.equal(us._u.D,"ft");assert.equal(us._u.Q,"ft^3/s");assert.equal(us._u.P_pump,"hp");
 assert.ok(Math.abs(us.H_total/si.H_total-3.280839895013123)<1e-8);
});
