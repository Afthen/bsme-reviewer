import test from "node:test";
import assert from "node:assert/strict";
import { renderStudyActivitySelector } from "../src/ui/study_activity_selector.js";
class FakeClassList { constructor(){this.s=new Set();} toggle(x,v){if(v)this.s.add(x);else this.s.delete(x);} }
class FakeElement {
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attrs={};this.listeners={};this.classList=new FakeClassList();this.className="";this.textContent="";}
 append(...x){this.children.push(...x);} appendChild(x){this.children.push(x);return x;} replaceChildren(...x){this.children=[...x];}
 setAttribute(k,v){this.attrs[k]=v;} addEventListener(k,fn){this.listeners[k]=fn;} click(){this.listeners.click?.();}
}
function dom(t){const old=globalThis.document;globalThis.document={createElement:tag=>new FakeElement(tag)};t.after(()=>{if(old===undefined)delete globalThis.document;else globalThis.document=old;});}
test("activity selector exposes four independently selectable study engines",t=>{
 dom(t);const root=new FakeElement(),changes=[];
 renderStudyActivitySelector(root,{selectedActivityTypes:["problem"],onSelectionChange:x=>changes.push(x)});
 const buttons=root.children.find(x=>x.className==="study-topic-tags").children;
 assert.equal(buttons.length,4);assert.equal(buttons[0].attrs["aria-pressed"],"true");
 buttons[1].click();assert.deepEqual(changes.at(-1),["problem","mcq"]);
 buttons[0].click();assert.deepEqual(changes.at(-1),["mcq"]);
});
test("activity selector All and Clear actions are deterministic and idempotent",t=>{
 dom(t);const root=new FakeElement(),changes=[];
 renderStudyActivitySelector(root,{selectedActivityTypes:["problem"],onSelectionChange:x=>changes.push(x)});
 const actions=root.children.find(x=>x.className==="study-topic-tag-actions").children;
 actions.find(x=>x.textContent==="All").click();
 assert.deepEqual(changes.at(-1),["problem","mcq","equation-selection","unit-conversion"]);
 actions.find(x=>x.textContent==="Clear").click();assert.deepEqual(changes.at(-1),[]);
 actions.find(x=>x.textContent==="Clear").click();assert.deepEqual(changes.at(-1),[]);
});
