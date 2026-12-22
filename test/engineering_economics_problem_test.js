import test from "node:test";
import assert from "node:assert/strict";
import { cashFlowEquivalenceTopic } from "../src/topics/engineering_economics/project_analysis/cash_flow_equivalence/index.js";
test("engineering-economics problems preserve independent cash-flow oracles",()=>{
 const s=cashFlowEquivalenceTopic.createSystem({rng:()=>0.5}),factor=(1+s.i)**s.n;
 assert.ok(Math.abs(s.F-s.P*factor)<1e-7);
 assert.ok(Math.abs(s.A_annual-s.P*s.i*factor/(factor-1))<1e-7);
 assert.ok(Math.abs(s.D_annual-(s.P-s.S)/s.n)<1e-8);
 assert.ok(Math.abs(s.BV-(s.P-s.D_annual*s.n))<1e-7);
 assert.ok(Math.abs(s.NPV-(s.PV_benefits-s.P))<1e-7);
 assert.equal(s._u.P,"PHP");assert.equal(s._u.NPV,"PHP");
});
