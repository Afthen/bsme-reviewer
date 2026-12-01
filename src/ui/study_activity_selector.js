const ACTIVITY_OPTIONS = Object.freeze([
  { id: "problem", label: "Problem generation" },
  { id: "mcq", label: "MCQ" },
  { id: "equation-selection", label: "Equation identification" },
  { id: "unit-conversion", label: "Unit conversion test" }
]);
function make(tag, cls, value) { const node=document.createElement(tag); if(cls)node.className=cls; if(value!==undefined)node.textContent=value; return node; }
export function renderStudyActivitySelector(root,{selectedActivityTypes=[],onSelectionChange=()=>{}}={}) {
  if(!root)return;
  const selected=new Set(selectedActivityTypes);
  root.replaceChildren();
  const heading=make("div","study-topic-tags-heading");
  const title=make("h3","","Study activities"), count=make("span","study-topic-tags-count");
  heading.append(title,count); root.appendChild(heading);
  root.appendChild(make("p","study-topic-tags-description","Choose one or more activities for your next Study session."));
  const tags=make("div","study-topic-tags"), buttons=new Map();
  const publish=()=>{count.textContent=selected.size+" selected"; for(const [id,b] of buttons){const active=selected.has(id);b.setAttribute("aria-pressed",String(active));b.classList.toggle("is-selected",active);} onSelectionChange(ACTIVITY_OPTIONS.filter(x=>selected.has(x.id)).map(x=>x.id));};
  for(const item of ACTIVITY_OPTIONS){
    const b=make("button","study-topic-tag",item.label); b.type="button"; b.dataset.activityType=item.id;
    b.setAttribute("aria-pressed",String(selected.has(item.id))); b.classList.toggle("is-selected",selected.has(item.id));
    b.addEventListener("click",()=>{selected.has(item.id)?selected.delete(item.id):selected.add(item.id);publish();});
    buttons.set(item.id,b); tags.appendChild(b);
  }
  root.appendChild(tags);
  const actions=make("div","study-topic-tag-actions");
  for(const [label,all] of [["All",true],["Clear",false]]){const b=make("button","study-topic-tag-action",label);b.type="button";b.addEventListener("click",()=>{selected.clear();if(all)for(const x of ACTIVITY_OPTIONS)selected.add(x.id);publish();});actions.appendChild(b);}
  root.appendChild(actions); count.textContent=selected.size+" selected";
}
