import test from "node:test";
import assert from "node:assert/strict";
import { machiningParametersTopic } from "../src/topics/manufacturing/machining/machining_parameters/index.js";
test("machining problems preserve independent time, volume and removal-rate oracles",()=>{
 const s=machiningParametersTopic.createSystem({sys:"SI",rng:()=>0.5});
 const time=s.L_cut/s.v_f,rate=s.v_f*s.d_cut*s.w_cut,volume=s.L_cut*s.d_cut*s.w_cut;
 assert.ok(Math.abs(s.t_m-time)<1e-10);
 assert.ok(Math.abs(s.MRR-rate)<1e-12);
 assert.ok(Math.abs(s.V_removed-volume)<1e-12);
 assert.ok(Math.abs(s.MRR*s.t_m-s.V_removed)<1e-12);
});
test("machining problems project all length and volume quantities consistently to US units",()=>{
 const s=machiningParametersTopic.createSystem({sys:"US",rng:()=>0.5});
 assert.equal(s._u.L_cut,"ft");assert.equal(s._u.v_f,"ft/s");assert.equal(s._u.MRR,"ft^3/s");
 assert.ok(s.t_m>0&&s.V_removed>0&&s.MRR>0);
});
