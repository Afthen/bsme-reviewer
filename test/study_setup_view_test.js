import test from "node:test";
import assert from "node:assert/strict";
import { renderStudySetupView } from "../src/ui/study_setup_view.js";
class FakeClassList {
  constructor(){this.values=new Set();}
  add(v){this.values.add(v);}
  remove(v){this.values.delete(v);}
  toggle(v,force){const on=force===undefined?!this.values.has(v):Boolean(force);on?this.values.add(v):this.values.delete(v);return on;}
}
class FakeElement {
  constructor(tag="div"){this.tagName=tag;this.children=[];this.dataset={};this.attributes={};this.listeners={};this.classList=new FakeClassList();this.value="";this.selected=false;this.textContent="";this.className="";}
  append(...xs){this.children.push(...xs);}
  appendChild(x){this.children.push(x);return x;}
  replaceChildren(...xs){this.children=[...xs];}
  setAttribute(k,v){this.attributes[k]=v;}
  addEventListener(k,fn){this.listeners[k]=fn;}
  click(){this.listeners.click?.();}
}
function setupDom(t){const prior=globalThis.document;globalThis.document={createElement:tag=>new FakeElement(tag)};t.after(()=>{if(prior===undefined)delete globalThis.document;else globalThis.document=prior;});}
test("Study setup starts a multi-activity session with the chosen round count",t=>{
 setupDom(t);const root=new FakeElement(),starts=[];
 const view=renderStudySetupView(root,{topicCount:4,mcqBankCount:2,selectedActivityTypes:["problem","mcq"],initialRounds:3,onStart:x=>starts.push(x)});
 const options=root.children.find(x=>x.className==="study-session-options"),select=options.children[1].children[0];
 assert.equal(select.selected,false);select.value="3";
 root.children.find(x=>x.className==="btn-generate-next study-start").click();
 assert.deepEqual(view.getSelection(),{activityTypes:["problem","mcq"],rounds:3});
 assert.deepEqual(starts,[{activityTypes:["problem","mcq"],rounds:3}]);
});
test("Study setup requires a selected activity before starting",t=>{
 setupDom(t);const root=new FakeElement();let started=false;
 renderStudySetupView(root,{topicCount:2,selectedActivityTypes:[],onStart:()=>{started=true;}});
 root.children.find(x=>x.className==="btn-generate-next study-start").click();
 assert.equal(started,false);
 assert.match(root.children.find(x=>x.className==="study-scope-summary").textContent,/Select at least one study activity/);
});
test("Study setup requires curriculum topics only for problem and equation activities",t=>{
 setupDom(t);const root=new FakeElement();let started=false;
 renderStudySetupView(root,{topicCount:0,selectedActivityTypes:["problem"],onStart:()=>{started=true;}});
 root.children.find(x=>x.className==="btn-generate-next study-start").click();
 assert.equal(started,false);
 assert.match(root.children.find(x=>x.className==="study-scope-summary").textContent,/curriculum topic/);
});
test("MCQ scope is required only when MCQ is selected",t=>{
 setupDom(t);const root=new FakeElement();let started=false;
 renderStudySetupView(root,{topicCount:0,mcqBankCount:0,selectedActivityTypes:["mcq"],onStart:()=>{started=true;}});
 root.children.find(x=>x.className==="btn-generate-next study-start").click();
 assert.equal(started,false);
 assert.match(root.children.find(x=>x.className==="study-scope-summary").textContent,/MCQ bank/);
});
test("unit conversion can run without topic or MCQ scope",t=>{
 setupDom(t);const root=new FakeElement(),starts=[];
 const view=renderStudySetupView(root,{selectedActivityTypes:["unit-conversion"],onStart:x=>starts.push(x)});
 root.children.find(x=>x.className==="btn-generate-next study-start").click();
 assert.deepEqual(view.getSelection(),{activityTypes:["unit-conversion"],rounds:1});
 assert.deepEqual(starts,[{activityTypes:["unit-conversion"],rounds:1}]);
});
test("Study setup exposes resume only when an interrupted session exists",t=>{
 setupDom(t);const root=new FakeElement();let resumed=false;
 renderStudySetupView(root,{resumeAvailable:true,onResume:()=>{resumed=true;}});
 root.children.find(x=>x.className==="study-resume-button").click();assert.equal(resumed,true);
});

test("Study setup publishes a numeric rounds change for preference persistence",t=>{
 setupDom(t);const root=new FakeElement(),changes=[];
 renderStudySetupView(root,{selectedActivityTypes:["problem"],initialRounds:1,onSelectionChange:x=>changes.push(x)});
 const options=root.children.find(x=>x.className==="study-session-options"),select=options.children[1].children[0];
 select.value="3";select.listeners.change();
 assert.deepEqual(changes,[{rounds:3}]);
});
