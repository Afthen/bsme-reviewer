import test from "node:test";
import assert from "node:assert/strict";
import { cashFlowEquivalenceTopic } from "@topics/engineering_economics/project_analysis/cash_flow_equivalence/index.js";
test("engineering-economics problems preserve independent cash-flow oracles",()=>{
 const s=cashFlowEquivalenceTopic.createSystem({rng:()=>0.5}),factor=(1+s.i)**s.n;
 assert.ok(Math.abs(s.F-s.P*factor)<1e-7);
 assert.ok(Math.abs(s.A_annual-s.P*s.i*factor/(factor-1))<1e-7);
 assert.ok(Math.abs(s.D_annual-(s.P-s.S)/s.n)<1e-8);
 assert.ok(Math.abs(s.BV-(s.P-s.D_annual*s.n))<1e-7);
 assert.ok(Math.abs(s.NPV-(s.PV_benefits-s.P))<1e-7);
 assert.equal(s._u.P,"PHP");assert.equal(s._u.NPV,"PHP");
});


test("cash-flow feasibility samples both negative and positive NPV outcomes", () => {
 const rejected = cashFlowEquivalenceTopic.createSystem({ rng: () => 0 });
 const accepted = cashFlowEquivalenceTopic.createSystem({ rng: () => 1 - Number.EPSILON });
 assert.ok(rejected.NPV < 0);
 assert.ok(accepted.NPV > 0);
 assert.ok(Math.abs(rejected.NPV - (rejected.PV_benefits - rejected.P)) < 1e-7);
 assert.ok(Math.abs(accepted.NPV - (accepted.PV_benefits - accepted.P)) < 1e-7);
});

import { projectStudy2Topic } from "@topics/engineering_economics/project_study_2/index.js";
test("project-study-2 problems preserve independent oracles", () => {
 const s=projectStudy2Topic.createSystem({rng:()=>0.5});
 assert.ok(Math.abs(s.Dn - s.D0*(1+s.g*s.n)) < 1e-7);
 assert.ok(Math.abs(s.TPC - (s.FCI+s.WCI)) < 1e-7);
 assert.ok(Math.abs(s.C2 - s.C1*((s.Q2/s.Q1)**0.6)) < 1e-7);
 assert.ok(Math.abs(s.PP - s.Inv/s.A) < 1e-7);
 assert.ok(Math.abs(s.BEP - s.F/(s.price-s.v)) < 1e-7);
});
