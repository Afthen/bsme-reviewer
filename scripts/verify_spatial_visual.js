import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { generateProblem } from "../src/core/problem_gen.js";
import { STUDY_PROBLEM_SESSION_STORAGE_KEY, saveProblemSession } from "../src/core/problem_session.js";
import { DEFAULT_QUADRATURE_METHOD } from "../src/core/numerical_quadrature.js";

// Generate both registries before importing their generated modules.
await import("../scripts/gen_registry.js");
const [{ loadTopic }, { loadMcqSet }] = await Promise.all([
  import("../src/topics/index.js"),
  import("../src/mcq/index.js")
]);

const port=4178,base=`http://127.0.0.1:${port}`;

// The Wind Powerplant topic has a stochastic interval-count sampler. Keep the
// real-app visual test deterministic and bounded by materializing one standard
// 12-interval problem before the desktop/mobile browser contexts are created.
const windSourceTopic=await loadTopic("powerplant_design_wind_powerplant");
if(typeof windSourceTopic.instantiate!=="function")throw new Error("Wind Powerplant topic must expose its canonical indexed instantiation.");
const windTopic={...windSourceTopic,...windSourceTopic.instantiate(12,DEFAULT_QUADRATURE_METHOD)};
const windProblem=generateProblem(windTopic,()=>0,{mode:"SI",generationProfile:{disableFading:true}});
if(windProblem?.spatialView?.kind!=="legacy-model"||windProblem.spatialView.model.id!=="wind-turbine-energy-conversion") {
  throw new Error("Could not create the deterministic Wind Powerplant legacy-view problem session: kind=" + String(windProblem?.spatialView?.kind) + ", modelId=" + String(windProblem?.spatialView?.model?.id) + ".");
}
const windSessionStorage={value:null,setItem(_key,value){this.value=value;}};
if(!saveProblemSession(windTopic.id,windProblem,windSessionStorage,STUDY_PROBLEM_SESSION_STORAGE_KEY)||typeof windSessionStorage.value!=="string") {
  throw new Error("Could not serialize the deterministic Wind Powerplant visual problem session.");
}
const windProblemSession=windSessionStorage.value;

const controlEngineeringBankEntries = [
  { id: "mcq_control_engineering_block_diagrams_01", bank: "block_diagrams" },
  { id: "mcq_control_engineering_foundations_01", bank: "foundations" },
  { id: "mcq_control_engineering_plc_01", bank: "plc" }
];
const controlEngineeringDiagramMap = new Map();
const controlEngineeringMathSamples = [];
for (const entry of controlEngineeringBankEntries) {
  const set = await loadMcqSet(entry.id);
  if (!set) throw new Error("Missing Control Engineering MCQ bank " + entry.id);
  for (const question of set.questions) {
    if (question.diagramId && !controlEngineeringDiagramMap.has(question.diagramId)) {
      if (!question.diagram) throw new Error("Question diagram model did not hydrate: " + question.diagramId);
      controlEngineeringDiagramMap.set(question.diagramId, {
        bank: entry.bank,
        model: question.diagram,
        alt: question.diagramAlt,
        question,
        setId: set.id
      });
    }
    for (const value of [question.q, question.answer, question.explanation, ...(question.options || [])]) {
      if (typeof value === "string" &&
          (value.includes("$") || value.includes("\\(") || value.includes("\\["))) {
        controlEngineeringMathSamples.push(value);
      }
    }
  }
}
if (controlEngineeringDiagramMap.size !== 27) {
  throw new Error("Expected 27 unique Control Engineering recursive diagram models, got " + controlEngineeringDiagramMap.size);
}
const controlEngineeringVisualEntries = [...controlEngineeringDiagramMap.entries()]
  .sort(([left], [right]) => left.localeCompare(right))
  .map(([id, entry]) => ({
    id,
    bank: entry.bank,
    model: entry.model,
    alt: entry.alt,
    question: entry.question,
    setId: entry.setId,
  }));

const server=spawn("python3",["-m","http.server",String(port)],{stdio:"ignore"});
let browser;
try{
  await mkdir("artifacts",{recursive:true});
  let ready=false;
  for(let i=0;i<80;i++){try{const r=await fetch(base+"/test/spatial_visual.html");if(r.ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}
  if(!ready)throw new Error("Spatial visual test server did not start.");
  browser=await chromium.launch({headless:true});
  for(const viewport of [
    {name:"desktop",width:1440,height:1000,dpr:1},
    {name:"mobile",width:390,height:844,dpr:2},
    {name:"narrow-mobile",width:320,height:720,dpr:2},
    {name:"portrait-tablet",width:768,height:1024,dpr:1},
    {name:"wide-desktop",width:2560,height:1440,dpr:1},
    {name:"short-landscape",width:900,height:500,dpr:1}
  ]){
    const page=await browser.newPage({viewport:{width:viewport.width,height:viewport.height},deviceScaleFactor:viewport.dpr});
    const errors=[];
    let rejectPageError;
    const pageError=new Promise((_,reject)=>{rejectPageError=reject;});
    page.on("pageerror",e=>{errors.push(e.message);rejectPageError(new Error("Spatial visual fixture failed before readiness: "+e.message));});
    await page.goto(base+"/test/spatial_visual.html",{waitUntil:"networkidle"});
    await Promise.race([page.waitForFunction(()=>document.documentElement.dataset.spatialReady==="true"),pageError]);
    const report=await page.evaluate(()=>{
      const figures=[...document.querySelectorAll(".spatial-figure, .spatial-svg-figure")],svgs=figures.map(f=>f.querySelector("svg"));
      const warnings=[...document.querySelectorAll("[data-overlap-warning='true']")].map(n=>(n.closest(".spatial-figure, .spatial-svg-figure")?.dataset.spatialModel||"unknown")+":"+n.dataset.spatialLabel).concat(figures.filter(f=>Number(f.dataset.spatialDiagnostics||0)>0).map(f=>(f.dataset.spatialProjection||f.dataset.spatialModel||"unknown")+":renderer-diagnostics"));
      const clipped=[...document.querySelectorAll(".spatial-label, .spatial-svg-label")].filter(n=>{const r=n.getBoundingClientRect(),s=n.closest("svg").getBoundingClientRect();return r.left<s.left-1||r.right>s.right+1||r.top<s.top-1||r.bottom>s.bottom+1;}).map(n=>n.textContent);
      const overlappingLabels=[];
      for(const figure of figures){
        const labels=[...figure.querySelectorAll(".spatial-label, .spatial-svg-label")].map(n=>({id:n.dataset.spatialLabel,r:n.getBoundingClientRect()}));
        for(let i=0;i<labels.length;i++)for(let j=i+1;j<labels.length;j++){
          const a=labels[i].r,b=labels[j].r;
          if(a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1)overlappingLabels.push(labels[i].id+"/"+labels[j].id);
        }
      }
      const denseFigure=figures.find(f=>f.dataset.spatialModel==="label-collision-stress");
      const denseLeaderCount=denseFigure?.querySelectorAll(".spatial-label-leader").length||0;
      const markerIds=[...document.querySelectorAll("svg marker")].map(m=>m.id);
      const duplicateMarkerIds=markerIds.filter((id,i)=>markerIds.indexOf(id)!==i);
      const defaultPolygons=[...document.querySelectorAll("polygon.spatial-polygon, polygon.spatial-svg-polygon")];
      const opaqueDefaultPolygons=defaultPolygons.filter(p=>getComputedStyle(p).fill==="rgb(0, 0, 0)").length;
      return {figures:figures.length,warnings,clipped,overlappingLabels,duplicateMarkerIds,defaultPolygonCount:defaultPolygons.length,opaqueDefaultPolygons,denseLeaderCount,svgWidths:svgs.map(s=>s.getBoundingClientRect().width),horizontalOverflow:document.documentElement.scrollWidth>innerWidth,devicePixelRatio:devicePixelRatio};
    });
    if(report.figures!==21)throw new Error(viewport.name+": expected 21 rendered diagrams, got "+report.figures);
    if(report.warnings.length)throw new Error(viewport.name+": overlapping labels "+report.warnings.join(", "));
    if(report.clipped.length)throw new Error(viewport.name+": clipped labels "+report.clipped.join(", "));
    if(report.overlappingLabels.length)throw new Error(viewport.name+": actual text boxes overlap "+report.overlappingLabels.join(", "));
    if(report.duplicateMarkerIds.length)throw new Error(viewport.name+": duplicate SVG marker IDs "+report.duplicateMarkerIds.join(", "));
    if(report.defaultPolygonCount===0)throw new Error(viewport.name+": generic polygon style was not exercised.");
    if(report.opaqueDefaultPolygons)throw new Error(viewport.name+": generic polygons have opaque black fill.");
    if(viewport.name==="narrow-mobile"&&report.denseLeaderCount===0)throw new Error("Dense multilingual labels were displaced without leader lines.");
    if(report.horizontalOverflow)throw new Error(viewport.name+": page has horizontal overflow.");
    if(report.svgWidths.some(width=>width<(viewport.name==="narrow-mobile"?170:viewport.name==="mobile"?260:300)))throw new Error(viewport.name+": a diagram rendered below the minimum readable width.");
    if(errors.length)throw new Error(viewport.name+": browser errors "+errors.join("; "));
    await page.screenshot({path:`artifacts/spatial-${viewport.name}.png`,fullPage:true});
    console.log(JSON.stringify({viewport:viewport.name,...report}));
    await page.close();
  }
  // Verify the new projection-only renderer independently from the legacy scene renderer.
  for(const viewport of [
    {name:"desktop",width:1440,height:1000,dpr:1},
    {name:"mobile",width:390,height:844,dpr:2},
    {name:"narrow-mobile",width:320,height:720,dpr:2}
  ]){
    const page=await browser.newPage({
      viewport:{width:viewport.width,height:viewport.height},
      deviceScaleFactor:viewport.dpr
    });
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.goto(base+"/test/spatial_renderer_visual.html",{waitUntil:"networkidle"});
    await page.waitForFunction(()=>document.documentElement.dataset.spatialReady==="true");
    const atlasEvidence=await page.evaluate(()=>{
      const svg=document.querySelector("#spatial-atlas > svg");
      if(!svg)throw new Error("SVG-native atlas was not mounted.");
      const ids=[...svg.querySelectorAll("[id]")].map(node=>node.id);
      const duplicateIds=ids.filter((id,index)=>ids.indexOf(id)!==index);
      const diagrams=[...svg.querySelectorAll("svg[data-spatial-atlas-source]")];
      const refs=[...svg.querySelectorAll("[aria-labelledby], [aria-describedby]")].flatMap(node=>
        ["aria-labelledby","aria-describedby"].flatMap(name=>(node.getAttribute(name)||"").split(/\s+/).filter(Boolean))
      );
      const unresolvedReferences=refs.filter(id=>!svg.querySelector("#"+CSS.escape(id)));
      return {
        svg:new XMLSerializer().serializeToString(svg),
        manifest:window.spatialAtlasManifest,
        diagramCount:diagrams.length,
        duplicateIds,
        unresolvedReferences,
        sourceViewBoxes:diagrams.map(node=>node.getAttribute("viewBox"))
      };
    });
    if(atlasEvidence.diagramCount!==3)throw new Error("Atlas must preserve both independent SVG diagrams.");
    if(atlasEvidence.duplicateIds.length)throw new Error("Atlas contains duplicate SVG IDs: "+atlasEvidence.duplicateIds.join(", "));
    if(atlasEvidence.unresolvedReferences.length)throw new Error("Atlas has unresolved accessibility references: "+atlasEvidence.unresolvedReferences.join(", "));
    if(atlasEvidence.manifest.totalEntries!==3||atlasEvidence.manifest.pageCount!==1)throw new Error("Atlas manifest does not match rendered diagrams.");
    if(viewport.name==="desktop") {
      await writeFile("artifacts/spatial-svg-atlas.svg",atlasEvidence.svg,"utf8");
      await writeFile("artifacts/spatial-svg-atlas-manifest.json",JSON.stringify(atlasEvidence.manifest,null,2),"utf8");
    }
    const report=await page.evaluate(()=>{
      const figures=[...document.querySelectorAll(".spatial-svg-figure")];
      const svgs=figures.map(figure=>figure.querySelector("svg"));
      const physical=figures.find(figure=>figure.dataset.spatialProjection==="spur-gear-pitch-projection");
      const schematic=figures.find(figure=>figure.dataset.spatialProjection==="open-feedwater-heater-flow");
      const belt=figures.find(figure=>figure.dataset.spatialProjection==="open-belt-drive-pitch-projection");
      const labels=[...document.querySelectorAll(".spatial-svg-label")];
      const overlapping=[];
      for(let i=0;i<labels.length;i++)for(let j=i+1;j<labels.length;j++){
        const a=labels[i].getBoundingClientRect(),b=labels[j].getBoundingClientRect();
        if(a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1)overlapping.push(labels[i].textContent+"/"+labels[j].textContent);
      }
      const accessible=svgs.every(svg=>{
        const ids=(svg.getAttribute("aria-labelledby")||"").split(/\s+/);
        return ids.length===2&&ids.every(id=>document.getElementById(id));
      });
      return {
        figureCount:figures.length,
        beltPulleyCircles:belt?.querySelectorAll("circle.spatial-svg-physical-circle").length||0,
        physicalCircles:physical?.querySelectorAll("circle.spatial-svg-physical-circle").length||0,
        physicalPoint:physical?.querySelectorAll("circle.spatial-svg-point").length||0,
        schematicNodes:schematic?.querySelectorAll("rect.spatial-svg-node").length||0,
        schematicEdges:schematic?.querySelectorAll("polyline.spatial-svg-edge").length||0,
        routedArrowheads:schematic?[...schematic.querySelectorAll("polyline.spatial-svg-edge")].filter(edge=>edge.hasAttribute("marker-end")).length:0,
        diagnostics:figures.map(figure=>Number(figure.dataset.spatialDiagnostics)),
        diagnosticDetails:window.spatialRenderDiagnostics,
        accessible,
        overlapping,
        horizontalOverflow:document.documentElement.scrollWidth>innerWidth,
        widths:figures.map(figure=>figure.getBoundingClientRect().width),
        viewBoxes:svgs.map(svg=>svg.getAttribute("viewBox"))
      };
    });
    if(report.figureCount!==3)throw new Error(viewport.name+": expected two recursive SVG figures "+JSON.stringify(report));
    if(report.beltPulleyCircles!==2)throw new Error(viewport.name+": open-belt extension did not render two pulley circles "+JSON.stringify(report));
    if(report.physicalCircles!==2||report.physicalPoint!==1)throw new Error(viewport.name+": physical pitch geometry is incomplete "+JSON.stringify(report));
    if(report.schematicNodes!==4||report.schematicEdges!==3||report.routedArrowheads!==3)throw new Error(viewport.name+": schematic topology/routing is incomplete "+JSON.stringify(report));
    if(report.diagnostics.some(count=>count!==0))throw new Error(viewport.name+": renderer reported label/layout warnings "+JSON.stringify(report));
    if(!report.accessible)throw new Error(viewport.name+": SVG title/description references are invalid.");
    if(report.overlapping.length)throw new Error(viewport.name+": SVG text boxes overlap "+report.overlapping.join(", "));
    if(report.horizontalOverflow)throw new Error(viewport.name+": renderer fixture has horizontal overflow.");
    if(report.widths.some(width=>width<(viewport.name==="narrow-mobile"?220:240)))throw new Error(viewport.name+": recursive SVG is below its readable width "+JSON.stringify(report));
    if(errors.length)throw new Error(viewport.name+": renderer browser errors "+errors.join("; "));
    await page.screenshot({path:`artifacts/recursive-svg-${viewport.name}.png`,fullPage:true});
    console.log(JSON.stringify({recursiveSvgViewport:viewport.name,...report}));
    await page.close();
  }

  // Every Control Engineering bank diagram is rendered from its recursive model.
  // Legacy SVG oracles were removed after the exact-head visual comparison passed.
  for (const viewport of [
    { name: "desktop", width: 1440, height: 1000, dpr: 1 },
    { name: "mobile", width: 390, height: 844, dpr: 2 },
    { name: "narrow-mobile", width: 320, height: 720, dpr: 2 }
  ]) {
    const page = await browser.newPage({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: viewport.dpr
    });
    const errors = [];
    page.on("pageerror", error => errors.push(error.stack || error.message));
    await page.goto(base + "/index.html", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () => performance.getEntriesByName("bsme:app-ready").length > 0 &&
        typeof window.renderMathInElement === "function",
      null,
      { timeout: 60000 }
    );
    const report = await page.evaluate(async ({ entries, mathSamples }) => {
      const [
        { createControlEngineeringDiagramView },
        { renderSpatialSvg },
        { typesetMath },
        { renderMcqQuestionMedia },
        { renderMcqStudyView },
        { renderMcqExamView },
        { renderMcqSummaryView }
      ] = await Promise.all([
        import("/src/mcq/control_engineering/spatial_diagram.js"),
        import("/src/ui/spatial_svg_renderer.js"),
        import("/src/ui/math_typesetting.js"),
        import("/src/ui/mcq_question_media.js"),
        import("/src/ui/mcq_study_view.js"),
        import("/src/ui/mcq_exam_view.js"),
        import("/src/ui/mcq_summary_view.js")
      ]);
      document.body.replaceChildren();
      const main = document.createElement("main");
      main.id = "control-engineering-mcq-visual";
      main.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;padding:16px;width:100%;";
      document.body.append(main);
      for (const entry of entries) {
        const card = document.createElement("article");
        card.className = "visual-card";
        card.dataset.diagramId = entry.id;
        const heading = document.createElement("h2");
        heading.textContent = entry.model.title;
        const view = createControlEngineeringDiagramView(entry.model, { description: entry.alt });
        const figure = renderSpatialSvg(view, { document, className: "spatial-svg-figure" });
        figure.dataset.diagramId = entry.id;
        card.dataset.expectedNodes = String(view.projection.nodes.length);
        card.dataset.expectedEdges = String(view.projection.edges.length);
        card.dataset.strategy = view.layout.strategy.id;
        card.append(heading, figure);
        main.append(card);
      }
      // Exercise the exact shared media callback through each student-facing
      // MCQ view component, not just the terminal SVG renderer.
      const sampleEntry = entries[0];
      const question = sampleEntry.question;
      const sessionItem = {
        ...question,
        item: question,
        setId: sampleEntry.setId,
        setTitle: "Control Engineering",
        seen: 0,
        imageSrc: null,
        imageAlt: "",
        diagram: sampleEntry.model,
        diagramId: sampleEntry.id,
        diagramAlt: sampleEntry.alt,
        gridClass: "cols-2"
      };
      const renderQuestionMedia = item => renderMcqQuestionMedia(item, document);
      const letters = ["A", "B", "C", "D"];
      const stages = {};
      for (const name of ["study", "exam", "summary"]) {
        const section = document.createElement("section");
        section.className = "visual-card";
        const heading = document.createElement("h2");
        heading.textContent = "MCQ " + name + " media surface";
        const stage = document.createElement("div");
        stage.id = "mcq-" + name + "-surface";
        section.append(heading, stage);
        main.append(section);
        stages[name] = stage;
      }
      renderMcqStudyView(stages.study, {
        sessionItems: [sessionItem], currentIndex: 0, answers: {}, timedOutItems: new Set(),
        isPaused: false, letters, getQuestionMastery: () => 0, renderQuestionMedia,
        onSelectOption() {}, onPrevious() {}, onNext() {}, onTypeset() {}
      });
      const examContext = {
        sessionItems: [sessionItem], letters, isLocked: false, isPaused: () => false,
        unansweredPromptOpen: false, getAnswer: () => undefined, getAnsweredCount: () => 0,
        getIsUnansweredPromptOpen: () => false, renderQuestionMedia,
        onToggleAnswer() {}, onClearUnansweredPrompt() {}, onTypeset() {},
        onCheck() {}, onSubmit() {}
      };
      renderMcqExamView(stages.exam, examContext);
      renderMcqSummaryView(stages.summary, {
        mode: "exam", correct: 1, total: 1, percent: 100, answered: 1, unanswered: 0,
        elapsedTime: "00:00", selectedQuestionCount: 1, getSelectedQuestionCount: () => 1,
        batchCountContext: {
          mode: "exam", sets: [{ id: sampleEntry.setId, title: "Control Engineering" }],
          totalAvailable: 1, studyBatchSize: 1, getSetMax: () => 1, getSetCount: () => 1,
          getBatchSteps: () => [1], setStudyBatchSize() {}, setSetCount() {}
        },
        onBatchCountChange() {}, missedCount: 0, onRetryMissed() {}, onBackToSetup() {},
        onNewBatch() {}, onContinueStudy: null,
        examListContext: {
          ...examContext, isLocked: true, getAnswer: () => sessionItem.answer,
          getAnsweredCount: () => 1
        },
        onTypeset() {}
      });
      for (const stage of Object.values(stages)) typesetMath(stage);

      const mathRoot = document.createElement("div");
      mathRoot.id = "control-engineering-math-audit";
      mathRoot.style.cssText = "position:absolute;left:-10000px;top:0;width:800px;";
      for (const sample of mathSamples) {
        const paragraph = document.createElement("p");
        paragraph.textContent = sample;
        mathRoot.append(paragraph);
      }
      document.body.append(mathRoot);
      if (!typesetMath(mathRoot)) throw new Error("Shared KaTeX auto-renderer was unavailable.");
      await document.fonts.ready;
      return {
        diagramCount: main.querySelectorAll(".visual-card[data-diagram-id] figure.spatial-svg-figure").length,
        diagrams: [...main.querySelectorAll(".visual-card[data-diagram-id]")].map(card => {
          const figure = card.querySelector("figure.spatial-svg-figure");
          const svg = figure?.querySelector("svg");
          const labels = [...(figure?.querySelectorAll(".spatial-svg-label") || [])];
          const clipped = labels.filter(label => {
            const r = label.getBoundingClientRect(), box = svg?.getBoundingClientRect();
            return !box || r.left < box.left - 1 || r.right > box.right + 1 ||
              r.top < box.top - 1 || r.bottom > box.bottom + 1;
          }).map(label => label.textContent);
          const overlaps = [];
          for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
            const a = labels[i].getBoundingClientRect(), b = labels[j].getBoundingClientRect();
            if (a.left < b.right - 1 && a.right > b.left + 1 &&
                a.top < b.bottom - 1 && a.bottom > b.top + 1) {
              overlaps.push(labels[i].textContent + "/" + labels[j].textContent);
            }
          }
          const ids = (svg?.getAttribute("aria-labelledby") || "").split(/\s+/).filter(Boolean);
          return {
            id: card.dataset.diagramId,
            strategy: card.dataset.strategy,
            nodes: figure?.querySelectorAll('[data-spatial-node]').length || 0,
            expectedNodes: Number(card.dataset.expectedNodes),
            edges: figure?.querySelectorAll("polyline.spatial-svg-edge").length || 0,
            expectedEdges: Number(card.dataset.expectedEdges),
            arrowheads: [...(figure?.querySelectorAll("polyline.spatial-svg-edge") || [])]
              .filter(edge => edge.hasAttribute("marker-end")).length,
            diagnostics: Number(figure?.dataset.spatialDiagnostics || 0),
            accessible: Boolean(svg && ids.length === 2 && ids.every(id => document.getElementById(id))),
            clipped,
            overlaps
          };
        }),
        mathSampleCount: mathSamples.length,
        katexCount: mathRoot.querySelectorAll(".katex").length,
        katexErrors: [...document.querySelectorAll("#control-engineering-math-audit .katex-error, #mcq-study-surface .katex-error, #mcq-exam-surface .katex-error, #mcq-summary-surface .katex-error")].map(node => node.textContent),
        surfaces: ["study", "exam", "summary"].map(name => {
          const figure = stages[name].querySelector(".mcq-spatial-diagram");
          return {
            surface: name,
            diagramId: figure?.dataset.diagramId || null,
            questionId: figure?.dataset.questionId || null,
            hasSvg: Boolean(figure?.querySelector("svg")),
            accessible: Boolean(figure?.querySelector("svg[aria-labelledby]"))
          };
        }),
        horizontalOverflow: document.documentElement.scrollWidth > innerWidth
      };
    }, { entries: controlEngineeringVisualEntries, mathSamples: controlEngineeringMathSamples });
    if (report.diagramCount !== 27) throw new Error(viewport.name + ": expected 27 rendered Control Engineering diagrams: " + JSON.stringify(report));
    if (report.diagrams.some(item => item.strategy !== "spatial.schematic.preserve-declared-geometry" ||
        item.nodes !== item.expectedNodes || item.edges !== item.expectedEdges ||
        item.arrowheads !== item.expectedEdges || item.diagnostics !== 0 ||
        !item.accessible || item.clipped.length || item.overlaps.length)) {
      throw new Error(viewport.name + ": Control Engineering diagram rendering/provenance failed: " + JSON.stringify(report.diagrams.filter(item =>
        item.strategy !== "spatial.schematic.preserve-declared-geometry" || item.nodes !== item.expectedNodes ||
        item.edges !== item.expectedEdges || item.arrowheads !== item.expectedEdges || item.diagnostics !== 0 ||
        !item.accessible || item.clipped.length || item.overlaps.length)));
    }
    if (report.mathSampleCount === 0 || report.katexCount === 0 || report.katexErrors.length) {
      throw new Error(viewport.name + ": Control Engineering TeX rendering failed: " + JSON.stringify({
        mathSampleCount: report.mathSampleCount, katexCount: report.katexCount, katexErrors: report.katexErrors
      }));
    }
    if (report.surfaces.length !== 3 || report.surfaces.some(surface =>
      surface.diagramId !== controlEngineeringVisualEntries[0].id ||
      surface.questionId !== String(controlEngineeringVisualEntries[0].question.id) ||
      !surface.hasSvg || !surface.accessible)) {
      throw new Error(viewport.name + ": shared MCQ media callback did not render on Study, Exam, and Summary: " + JSON.stringify(report.surfaces));
    }
    if (report.horizontalOverflow || errors.length) {
      throw new Error(viewport.name + ": Control Engineering visual page overflow/browser errors: " + JSON.stringify({ overflow: report.horizontalOverflow, errors }));
    }
    await page.screenshot({ path: "artifacts/control-engineering-mcq-" + viewport.name + ".png", fullPage: true });
    console.log(JSON.stringify({ controlEngineeringMcqViewport: viewport.name, ...report }));
    await page.close();
  }

  // Verify the actual application path as well as the isolated renderer fixture.
  for(const viewport of [{name:"desktop",width:1440,height:1000,dpr:1},{name:"mobile",width:390,height:844,dpr:2}]){
    for(const scenario of [
      {name:"shaft",topicId:"shafting_rigidity_deflection",viewKind:"projection-layout",viewId:"shaft-bearing-span-projection"},
      {name:"spur-gears",topicId:"spur_gears",viewKind:"projection-layout",viewId:"spur-gear-pitch-projection"},
      {name:"bevel-gears",topicId:"bevel_gears",viewKind:"projection-layout",viewId:"straight-bevel-gear-pitch-cones-projection"},
      {name:"thick-cylinder",topicId:"pv_thick_walled_cylinders",viewKind:"projection-layout",viewId:"thick-cylinder-radial-section"},
      {name:"boiler",topicId:"powerplant_design_boiler",viewKind:"projection-layout",viewId:"boiler-process-flow-projection"},
      {name:"brayton",topicId:"powerplant_design_brayton_ideal",viewKind:"legacy-model",viewId:"brayton-gas-turbine-process"},
      {name:"actual-brayton",topicId:"powerplant_design_actual_brayton",viewKind:"legacy-model",viewId:"brayton-gas-turbine-process"},
      {name:"diesel-cycle",topicId:"powerplant_design_diesel_cycle",viewKind:"projection-layout",viewId:"diesel-cycle-tv-diagram-projection"},
      {name:"open-feedwater",topicId:"powerplant_design_open_feedwater_heater",viewKind:"projection-layout",viewId:"open-feedwater-heater-flow"},
      {name:"closed-feedwater",topicId:"powerplant_design_closed_feedwater_heater",viewKind:"legacy-model",viewId:"closed-feedwater-heater-flow"},
      {name:"plant-energy",topicId:"powerplant_design_energy_balance",viewKind:"legacy-model",viewId:"powerplant-energy-balance-boundary"},
      {name:"combustion",topicId:"powerplant_design_combustion",viewKind:"projection-layout",viewId:"combustion-process-flow-projection"},
      {name:"wind",topicId:"powerplant_design_wind_powerplant",viewKind:"legacy-model",viewId:"wind-turbine-energy-conversion"},
      {name:"chimney",topicId:"powerplant_design_chimney",viewKind:"legacy-model",viewId:"chimney-natural-draft-flow"}
    ]){
      const context=await browser.newContext({viewport:{width:viewport.width,height:viewport.height},deviceScaleFactor:viewport.dpr});
      await context.addInitScript(({topicId,windSession,problemSessionKey})=>{
        localStorage.setItem("bsme.selectedTopicIds",JSON.stringify([topicId]));
        localStorage.setItem("bsme.studyActivityTypes.v1",JSON.stringify(["problem"]));
        if(topicId==="powerplant_design_wind_powerplant"&&windSession) {
          localStorage.setItem(problemSessionKey,windSession);
        }
      },{
        topicId:scenario.topicId,
        windSession:scenario.name==="wind"?windProblemSession:null,
        problemSessionKey:STUDY_PROBLEM_SESSION_STORAGE_KEY
      });
      const page=await context.newPage(),errors=[];
      page.on("pageerror",e=>errors.push(e.message));
      await page.goto(base+"/index.html",{waitUntil:"domcontentloaded"});
      // Start the selected mode directly from the activity launcher.
      await page.evaluate(() => {
        const drawer = document.getElementById("sidebar-drawer");
        if (window.matchMedia("(min-width: 769px)").matches) drawer?.classList.remove("collapsed");
        else drawer?.classList.add("open");
      });
      await page.locator("#study-activity-selector").waitFor({ state: "visible", timeout: 10000 });
      await page.evaluate(() => {
        const drawer = document.getElementById("sidebar-drawer");
        const overlay = document.getElementById("sidebar-overlay");
        if (!drawer) return;
        if (window.matchMedia("(min-width: 769px)").matches) {
          drawer.classList.add("collapsed");
          drawer.classList.remove("open");
        } else {
          drawer.classList.remove("open");
          drawer.classList.add("collapsed");
        }
        overlay?.classList.remove("active");
      });
      await page.locator('#view-study .study-launcher-item[data-activity-type="problem"] .study-launcher-start')
        .waitFor({ state: "visible", timeout: 30000 });
      await page.locator('#view-study .study-launcher-item[data-activity-type="problem"] .study-launcher-start').click();
      await page.waitForFunction(() => {
        const drawer = document.getElementById("sidebar-drawer");
        return drawer?.classList.contains("collapsed") && !drawer.classList.contains("open");
      }, null, { timeout: 5000 });
      // Wait for the CSS width/flex transition to settle before measuring SVGs.
      await page.waitForTimeout(250);
      try {
        await page.waitForSelector("#p-spatial-diagram .spatial-figure, #p-spatial-diagram .spatial-svg-figure",{timeout:60000});
      } catch (error) {
        const debug = await page.evaluate(() => ({
          activeView: document.querySelector(".view.active")?.id || null,
          studyDisplay: document.getElementById("view-study") ? getComputedStyle(document.getElementById("view-study")).display : null,
          problemDisplay: document.getElementById("view-problem") ? getComputedStyle(document.getElementById("view-problem")).display : null,
          problemClass: document.getElementById("view-problem")?.className || null,
          diagramClass: document.getElementById("p-spatial-diagram")?.className || null,
          diagramStyle: document.getElementById("p-spatial-diagram") ? { display: getComputedStyle(document.getElementById("p-spatial-diagram")).display, visibility: getComputedStyle(document.getElementById("p-spatial-diagram")).visibility, rect: (() => { const r = document.getElementById("p-spatial-diagram").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })() } : null,
          figureStyle: (() => { const el = document.querySelector("#p-spatial-diagram .spatial-figure, #p-spatial-diagram .spatial-svg-figure"); if (!el) return null; const s = getComputedStyle(el), r = el.getBoundingClientRect(); return { display: s.display, visibility: s.visibility, opacity: s.opacity, rect: { x: r.x, y: r.y, width: r.width, height: r.height } }; })(),
          drawerClass: document.getElementById("sidebar-drawer")?.className || null,
          selectorVisible: Boolean(document.querySelector("#study-activity-selector")?.getBoundingClientRect().width),
          title: document.querySelector("#p-title")?.textContent?.trim() || null,
          statement: document.querySelector("#p-statement")?.textContent?.trim() || null,
          diagramMarkup: document.getElementById("p-spatial-diagram")?.innerHTML?.slice(0, 1200) || null,
          selectedTopicIds: localStorage.getItem("bsme.selectedTopicIds"),
          studySession: localStorage.getItem("bsme.studySession")
        }));
        throw new Error(viewport.name + "/" + scenario.name + ": diagram did not mount; pageErrors=" + errors.join("; ") + "; state=" + JSON.stringify(debug) + "; cause=" + error.message);
      }
      await page.evaluate(()=>document.fonts?.ready);
      const report=await page.evaluate(viewKind=>{
        const figure=document.querySelector("#p-spatial-diagram .spatial-figure, #p-spatial-diagram .spatial-svg-figure"),svg=figure?.querySelector("svg");
        const projection=figure?.dataset.spatialProjection;
        const model=figure?.dataset.spatialModel;
        const isProjection=viewKind==="projection-layout";
        const labelSelector=isProjection?".spatial-svg-label":".spatial-label";
        const warnings=[...figure.querySelectorAll("[data-overlap-warning='true']")].map(n=>n.dataset.spatialLabel);
        const labels=[...figure.querySelectorAll(labelSelector)].map(n=>n.textContent);
        const textNodes=[...figure.querySelectorAll(labelSelector)],overlappingLabels=[];
        for(let i=0;i<textNodes.length;i++)for(let j=i+1;j<textNodes.length;j++){
          const a=textNodes[i].getBoundingClientRect(),b=textNodes[j].getBoundingClientRect();
          if(a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1)overlappingLabels.push(textNodes[i].textContent+"/"+textNodes[j].textContent);
        }
        const markerIds=[...svg.querySelectorAll("marker")].map(m=>m.id),duplicateMarkerIds=markerIds.filter((id,i)=>markerIds.indexOf(id)!==i);
        const bevelPolygons=[...figure.querySelectorAll("polygon.spatial-svg-polygon")].map(p=>({className:p.getAttribute("class"),fill:getComputedStyle(p).fill,stroke:getComputedStyle(p).stroke}));
        const equipment=[...figure.querySelectorAll("polygon.spatial-equipment")];
        const componentLabelAbove=(label,shape)=>Boolean(label&&shape&&label.getBoundingClientRect().bottom<=shape.getBoundingClientRect().top+1);
        const windEquipmentLabelsClear=componentLabelAbove(figure.querySelector('[data-spatial-label="nacelle-name"]'),equipment[0])&&componentLabelAbove(figure.querySelector('[data-spatial-label="generator-name"]'),equipment[1]);
        const gridLabel=figure.querySelector('[data-spatial-label="grid-name"]');
        const windExportLine=figure.querySelector("line.spatial-electrical-export");
        const gridLabelRect=gridLabel?.getBoundingClientRect(),exportRect=windExportLine?.getBoundingClientRect();
        const gridLabelClear=Boolean(gridLabelRect&&exportRect&&(gridLabelRect.bottom<=exportRect.top-1||gridLabelRect.top>=exportRect.bottom+1));
        const windFlows=[...figure.querySelectorAll("line.spatial-flow-wind")];
        const rotorDrive=figure.querySelector("line.spatial-rotor-drive-shaft");
        const mechanicalTransfer=figure.querySelector("line.spatial-mechanical-transfer");
        const electricalExport=figure.querySelector("line.spatial-electrical-export");
        const isHorizontal=line=>Boolean(line)&&Math.abs(Number(line.getAttribute("y1"))-Number(line.getAttribute("y2")))<1;
        const physicalCircles=[...figure.querySelectorAll("circle.spatial-svg-physical-circle")];
        const circleData=physicalCircles.map(circle=>({x:Number(circle.getAttribute("cx")),y:Number(circle.getAttribute("cy")),r:Number(circle.getAttribute("r"))}));
        const pitchTangent=circleData.length===2&&Math.abs(Math.hypot(circleData[1].x-circleData[0].x,circleData[1].y-circleData[0].y)-(circleData[0].r+circleData[1].r))<1e-6;
        const concentricCircles=circleData.length===2&&Math.abs(circleData[1].x-circleData[0].x)<1e-6&&Math.abs(circleData[1].y-circleData[0].y)<1e-6&&circleData[0].r<circleData[1].r;
        const cycleCurves=[...figure.querySelectorAll("polyline.spatial-svg-polyline.spatial-cycle-compression, polyline.spatial-svg-polyline.spatial-cycle-expansion")];
        const cycleArrows=[...figure.querySelectorAll("line.spatial-svg-arrow")];
        const cycleAxes=[...figure.querySelectorAll("line.spatial-svg-arrow.spatial-cycle-axis")];
        const cycleCurveStyles=cycleCurves.map(curve=>{const style=getComputedStyle(curve),box=curve.getBoundingClientRect(),bounds=curve.getBBox();return {stroke:style.stroke,strokeWidth:style.strokeWidth,strokeOpacity:style.strokeOpacity,opacity:style.opacity,visibility:style.visibility,display:style.display,fill:style.fill,vectorEffect:style.vectorEffect,points:curve.getAttribute("points"),bounds:{x:bounds.x,y:bounds.y,width:bounds.width,height:bounds.height},rect:{x:box.x,y:box.y,width:box.width,height:box.height}};});
        const figureBackground=getComputedStyle(figure).backgroundColor;
        const cycleElements=[...cycleCurves,...figure.querySelectorAll("line.spatial-svg-line.spatial-cycle-heat, line.spatial-svg-line.spatial-cycle-rejection, line.spatial-svg-arrow.spatial-cycle-direction, line.spatial-svg-arrow.spatial-cycle-axis")];
        const describeCycleElement=element=>{
          const total=element.getTotalLength(),point=element.getPointAtLength(total/2),matrix=element.getScreenCTM();
          const client=matrix?{x:matrix.a*point.x+matrix.c*point.y+matrix.e,y:matrix.b*point.x+matrix.d*point.y+matrix.f}:null;
          const box=element.getBoundingClientRect(),bounds=element.getBBox(),style=getComputedStyle(element);
          const stack=client?document.elementsFromPoint(client.x,client.y).slice(0,8).map(node=>{
            const computed=getComputedStyle(node),rect=node.getBoundingClientRect();
            return {tag:node.tagName,className:node.getAttribute("class"),id:node.id,zIndex:computed.zIndex,position:computed.position,pointerEvents:computed.pointerEvents,background:computed.backgroundColor,opacity:computed.opacity,visibility:computed.visibility,display:computed.display,rect:{x:rect.x,y:rect.y,width:rect.width,height:rect.height}};
          }):[];
          return {outerHTML:element.outerHTML,className:element.getAttribute("class"),stroke:style.stroke,strokeWidth:style.strokeWidth,strokeOpacity:style.strokeOpacity,strokeDasharray:style.strokeDasharray,strokeDashoffset:style.strokeDashoffset,strokeLinecap:style.strokeLinecap,strokeLinejoin:style.strokeLinejoin,strokeMiterlimit:style.strokeMiterlimit,opacity:style.opacity,visibility:style.visibility,display:style.display,fill:style.fill,fillOpacity:style.fillOpacity,color:style.color,paintOrder:style.paintOrder,shapeRendering:style.shapeRendering,mixBlendMode:style.mixBlendMode,clipPath:style.clipPath,mask:style.mask,filter:style.filter,vectorEffect:style.vectorEffect,markerStart:style.markerStart,markerMid:style.markerMid,markerEnd:style.markerEnd,client,bounds:{x:bounds.x,y:bounds.y,width:bounds.width,height:bounds.height},rect:{x:box.x,y:box.y,width:box.width,height:box.height},stack,screenMatrix:matrix?{a:matrix.a,b:matrix.b,c:matrix.c,d:matrix.d,e:matrix.e,f:matrix.f}:null};
        };
        const cycleCurveDebug=cycleElements.map(describeCycleElement);
        const svgChildSummary=[...svg.children].map(child=>({tag:child.tagName,className:child.getAttribute("class"),id:child.id,fill:child.getAttribute("fill"),stroke:child.getAttribute("stroke"),opacity:getComputedStyle(child).opacity}));
        const describeLayer=node=>{
          const style=getComputedStyle(node),rect=node.getBoundingClientRect();
          const pseudo=selector=>{const computed=getComputedStyle(node,selector);return {content:computed.content,display:computed.display,position:computed.position,zIndex:computed.zIndex,pointerEvents:computed.pointerEvents,background:computed.backgroundColor,opacity:computed.opacity,clipPath:computed.clipPath,transform:computed.transform};};
          return {tag:node.tagName,id:node.id,className:node.getAttribute("class"),position:style.position,zIndex:style.zIndex,pointerEvents:style.pointerEvents,background:style.backgroundColor,opacity:style.opacity,visibility:style.visibility,display:style.display,overflow:style.overflow,clipPath:style.clipPath,mask:style.mask,filter:style.filter,transform:style.transform,rect:{x:rect.x,y:rect.y,width:rect.width,height:rect.height},before:pseudo("::before"),after:pseudo("::after")};
        };
        const ancestorLayers=[];
        for(let node=svg;node&&ancestorLayers.length<10;node=node.parentElement)ancestorLayers.push(describeLayer(node));
        const figureRect=figure.getBoundingClientRect(),svgRect=svg.getBoundingClientRect();
        const cycleGeometryVisible=cycleCurves.length===2&&cycleCurves.every(curve=>{const b=curve.getBBox(),style=getComputedStyle(curve);return b.width>0&&b.height>0&&style.stroke!=="none"&&style.stroke!=="rgba(0, 0, 0, 0)"&&parseFloat(style.strokeWidth)>0&&Number(style.strokeOpacity)>0.1&&Number(style.opacity)>0.1&&style.visibility!=="hidden"&&style.display!=="none"&&curve.getAttribute("vector-effect")==="non-scaling-stroke";});
        const schematicNodes=figure.querySelectorAll("rect.spatial-svg-node").length;
        const schematicEdges=[...figure.querySelectorAll("polyline.spatial-svg-edge")];
        const accessible=svg?(()=>{const ids=(svg.getAttribute("aria-labelledby")||"").split(/\s+/);return ids.length===2&&ids.every(id=>document.getElementById(id));})():false;
        const clipped=[...figure.querySelectorAll(labelSelector)].filter(n=>{const r=n.getBoundingClientRect(),box=n.closest("svg").getBoundingClientRect();return r.left<box.left-1||r.right>box.right+1||r.top<box.top-1||r.bottom>box.bottom+1;}).map(n=>n.textContent);
        return {
          renderer:isProjection?"projection-layout":"legacy-model",model,projection,diagnostics:Number(figure?.dataset.spatialDiagnostics||0),accessible,pitchTangent,physicalCircleCount:circleData.length,concentricCircles,
          schematicNodes,schematicEdges:schematicEdges.length,routedArrowheads:schematicEdges.filter(edge=>edge.hasAttribute("marker-end")).length,bevelPolygons,windFlowCount:windFlows.length,
          cycleCurveCount:cycleCurves.length,cycleArrowCount:cycleArrows.length,cycleAxisCount:cycleAxes.length,cycleGeometryVisible,cycleCurveStyles,figureBackground,cycleCurveDebug,svgChildSummary,ancestorLayers,svgAttributes:{viewBox:svg.getAttribute("viewBox"),preserveAspectRatio:svg.getAttribute("preserveAspectRatio"),style:svg.getAttribute("style"),width:svg.getAttribute("width"),height:svg.getAttribute("height")},figureRect:{x:figureRect.x,y:figureRect.y,width:figureRect.width,height:figureRect.height},svgRect:{x:svgRect.x,y:svgRect.y,width:svgRect.width,height:svgRect.height},scroll:{x:scrollX,y:scrollY},
          windFlowsHaveArrowheads:windFlows.length===3&&windFlows.every(line=>line.getAttribute("marker-end")?.startsWith("url(#")),
          windEquipmentLabelsClear,gridLabelClear,rotorDriveConnected:Boolean(rotorDrive),rotorDriveHorizontal:isHorizontal(rotorDrive),
          mechanicalTransferHorizontal:isHorizontal(mechanicalTransfer),electricalExportHorizontal:isHorizontal(electricalExport),
          title:document.querySelector("#p-title")?.textContent?.trim(),statement:document.querySelector("#p-statement")?.textContent?.trim(),
          width:svg?.getBoundingClientRect().width||0,warnings,labels,overlappingLabels,duplicateMarkerIds,clipped,
          horizontalOverflow:document.documentElement.scrollWidth>innerWidth,devicePixelRatio,viewBox:svg?.getAttribute("viewBox")
        };
      },scenario.viewKind);
      if(report.renderer!==scenario.viewKind)throw new Error(viewport.name+"/"+scenario.name+": unexpected spatial renderer "+report.renderer);
if(scenario.viewKind==="projection-layout"&&report.projection!==scenario.viewId)throw new Error(viewport.name+"/"+scenario.name+": unexpected spatial projection "+report.projection);
if(scenario.viewKind==="legacy-model"&&report.model!==scenario.viewId)throw new Error(viewport.name+"/"+scenario.name+": unexpected legacy spatial model "+report.model);
if(scenario.name==="diesel-cycle"&&(!report.cycleGeometryVisible||report.cycleArrowCount<6||report.cycleAxisCount!==2))throw new Error(viewport.name+"/diesel-cycle: T-v curves, process arrows, or axes are not visibly rendered "+JSON.stringify(report));
if(scenario.name==="spur-gears"&&(report.physicalCircleCount!==2||!report.pitchTangent))throw new Error(viewport.name+"/spur-gears: physical pitch circles are not tangent "+JSON.stringify(report));
if(scenario.name==="thick-cylinder"&&(report.physicalCircleCount!==2||!report.concentricCircles))throw new Error(viewport.name+"/thick-cylinder: radial boundaries are not concentric "+JSON.stringify(report));
if((scenario.name==="open-feedwater"||scenario.name==="boiler"||scenario.name==="combustion")&&(report.schematicNodes!==4||report.schematicEdges!==3||report.routedArrowheads!==3))throw new Error(viewport.name+"/"+scenario.name+": process topology/routes are incomplete "+JSON.stringify(report));
if(scenario.name==="combustion"&&["Fuel feed","Combustion air","Combustor","Wet flue gas: CO₂, H₂O, SO₂, N₂, O₂"].some(label=>!report.labels.includes(label)))throw new Error(viewport.name+"/combustion: process labels are incomplete or inaccessible "+JSON.stringify(report));
if(scenario.viewKind==="projection-layout"&&(!report.accessible||report.diagnostics!==0))throw new Error(viewport.name+"/"+scenario.name+": recursive SVG accessibility/diagnostics failed "+JSON.stringify(report));
      if(scenario.name==="bevel-gears"&&(
        report.bevelPolygons.length!==2||
        report.bevelPolygons.some(p=>p.fill==="rgba(0, 0, 0, 0)"||p.stroke==="none"||p.fill==="rgb(0, 0, 0)")
      ))throw new Error(viewport.name+"/bevel-gears: pitch-cone polygons are not visibly styled "+JSON.stringify(report.bevelPolygons));
      if(scenario.name==="wind"&&(
        report.windFlowCount!==3||!report.windFlowsHaveArrowheads||!report.windEquipmentLabelsClear||!report.gridLabelClear||!report.rotorDriveConnected||
        !report.rotorDriveHorizontal||!report.mechanicalTransferHorizontal||!report.electricalExportHorizontal
      ))throw new Error(viewport.name+"/wind: generated diagram has incomplete flow/shaft topology "+JSON.stringify(report));
      if(!report.title||!report.statement)throw new Error(viewport.name+"/"+scenario.name+": generated problem content is missing.");
      if(report.width<260)throw new Error(viewport.name+"/"+scenario.name+": diagram is below the 260px layout minimum ("+report.width+"px).");
      if(report.warnings.length)throw new Error(viewport.name+"/"+scenario.name+": overlapping labels "+report.warnings.join(", "));
      if(report.clipped.length)throw new Error(viewport.name+"/"+scenario.name+": clipped labels "+report.clipped.join(", "));
      if(report.overlappingLabels.length)throw new Error(viewport.name+"/"+scenario.name+": actual text boxes overlap "+report.overlappingLabels.join(", "));
      if(report.duplicateMarkerIds.length)throw new Error(viewport.name+"/"+scenario.name+": duplicate SVG marker IDs "+report.duplicateMarkerIds.join(", "));
      if(report.horizontalOverflow)throw new Error(viewport.name+"/"+scenario.name+": app has horizontal overflow.");
      if(errors.length)throw new Error(viewport.name+"/"+scenario.name+": browser errors "+errors.join("; "));
      const diagram=page.locator("#p-spatial-diagram .spatial-figure, #p-spatial-diagram .spatial-svg-figure");
      await diagram.scrollIntoViewIfNeeded();
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const postScroll=await page.evaluate(()=>{
        const figure=document.querySelector("#p-spatial-diagram .spatial-figure, #p-spatial-diagram .spatial-svg-figure"),svg=figure?.querySelector("svg");
        if(!figure||!svg)return null;
        const rect=node=>{const r=node.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};};
        const styleSummary=node=>{const s=getComputedStyle(node),r=rect(node);return {tag:node.tagName,className:node.getAttribute("class"),id:node.id,zIndex:s.zIndex,position:s.position,pointerEvents:s.pointerEvents,background:s.backgroundColor,opacity:s.opacity,visibility:s.visibility,display:s.display,overflow:s.overflow,rect:r};};
        const paths=[...figure.querySelectorAll("polyline.spatial-cycle-compression, polyline.spatial-cycle-expansion, line.spatial-cycle-heat, line.spatial-cycle-rejection, line.spatial-cycle-direction, line.spatial-cycle-axis")];
        const elements=paths.map(element=>{
          const length=element.getTotalLength(),point=element.getPointAtLength(length/2),matrix=element.getScreenCTM();
          const x=matrix?matrix.a*point.x+matrix.c*point.y+matrix.e:NaN,y=matrix?matrix.b*point.x+matrix.d*point.y+matrix.f:NaN;
          return {className:element.getAttribute("class"),rect:rect(element),clientPoint:{x,y},stack:Number.isFinite(x)&&Number.isFinite(y)?document.elementsFromPoint(x,y).slice(0,8).map(styleSummary):[]};
        });
        const layers=[];for(let node=svg;node&&layers.length<10;node=node.parentElement)layers.push(styleSummary(node));
        return {scroll:{x:scrollX,y:scrollY},viewport:{width:innerWidth,height:innerHeight},figure:rect(figure),svg:rect(svg),elements,layers};
      });
      console.log(JSON.stringify({appScenario:scenario.name,viewport:viewport.name,postScroll}));
      if(scenario.name==="diesel-cycle"){
        const svgLocator=page.locator("#p-spatial-diagram svg");
        const svgBox=await svgLocator.boundingBox();
        const initialSvgPng=await svgLocator.screenshot({path:`artifacts/app-diesel-cycle-${viewport.name}-svg.png`});
        if(svgBox&&svgBox.width>0&&svgBox.height>0)await page.screenshot({path:`artifacts/app-diesel-cycle-${viewport.name}-svg-viewport.png`,clip:svgBox});
        const rasterReport=await page.evaluate(async pngBase64=>{
          const svg=document.querySelector("#p-spatial-diagram .spatial-svg-figure svg");
          if(!svg)return {available:false,passed:false,reason:"Diesel SVG missing"};
          const rect=svg.getBoundingClientRect();
          const image=new Image();
          image.src="data:image/png;base64,"+pngBase64;
          await image.decode();
          const canvas=document.createElement("canvas");
          canvas.width=image.naturalWidth;
          canvas.height=image.naturalHeight;
          const context=canvas.getContext("2d",{willReadFrequently:true});
          if(!context||!canvas.width||!canvas.height)return {available:false,passed:false,reason:"Screenshot raster could not be decoded"};
          context.drawImage(image,0,0);
          const scaleX=canvas.width/rect.width,scaleY=canvas.height/rect.height;
          const hasInkNear=(clientX,clientY)=>{
            const px=Math.round((clientX-rect.left)*scaleX);
            const py=Math.round((clientY-rect.top)*scaleY);
            const radiusX=Math.max(2,Math.ceil(scaleX*2));
            const radiusY=Math.max(2,Math.ceil(scaleY*2));
            const left=Math.max(0,px-radiusX),top=Math.max(0,py-radiusY);
            const right=Math.min(canvas.width,px+radiusX+1),bottom=Math.min(canvas.height,py+radiusY+1);
            if(right<=left||bottom<=top)return false;
            const pixels=context.getImageData(left,top,right-left,bottom-top).data;
            for(let index=0;index<pixels.length;index+=4){
              if(pixels[index+3]>16&&Math.min(pixels[index],pixels[index+1],pixels[index+2])<230)return true;
            }
            return false;
          };
          const sampleElement=element=>{
            const length=element.getTotalLength(),matrix=element.getScreenCTM();
            if(!matrix||!Number.isFinite(length)||length<=0)return {samples:0,painted:0,ratio:0};
            const count=element.matches("polyline.spatial-cycle-compression, polyline.spatial-cycle-expansion")?9:5;
            let painted=0;
            for(let index=0;index<count;index++){
              const fraction=(index+1)/(count+1);
              const point=element.getPointAtLength(length*fraction);
              const x=matrix.a*point.x+matrix.c*point.y+matrix.e;
              const y=matrix.b*point.x+matrix.d*point.y+matrix.f;
              if(hasInkNear(x,y))painted++;
            }
            return {samples:count,painted,ratio:painted/count};
          };
          const curves=[...svg.querySelectorAll("polyline.spatial-cycle-compression, polyline.spatial-cycle-expansion")];
          const straightSegments=[...svg.querySelectorAll("line.spatial-cycle-heat, line.spatial-cycle-rejection")];
          const directions=[...svg.querySelectorAll("line.spatial-cycle-direction")];
          const axes=[...svg.querySelectorAll("line.spatial-cycle-axis")];
          const entries=[
            ...curves.map((element,index)=>({id:index===0?"compression-curve":"expansion-curve",element,kind:"curve"})),
            ...straightSegments.map((element,index)=>({id:index===0?"heat-addition":"heat-rejection",element,kind:"segment"})),
            ...directions.map((element,index)=>({id:"process-direction-"+(index+1),element,kind:"direction"})),
            ...axes.map((element,index)=>({id:index===0?"x-axis":"y-axis",element,kind:"axis"}))
          ];
          const geometry=entries.map(({id,element,kind})=>({
            id,kind,...sampleElement(element),markerEnd:element.getAttribute("marker-end")
          }));
          const threshold=entry=>entry.kind==="curve"?entry.painted>=7:entry.kind==="direction"?entry.painted>=3:entry.painted>=4;
          const passed=curves.length===2&&straightSegments.length===2&&directions.length===4&&axes.length===2&&geometry.length===10&&geometry.every(threshold);
          return {
            available:true,passed,canvas:{width:canvas.width,height:canvas.height},
            svg:{width:rect.width,height:rect.height},scale:{x:scaleX,y:scaleY},
            counts:{curves:curves.length,straightSegments:straightSegments.length,directions:directions.length,axes:axes.length},
            geometry
          };
        },initialSvgPng.toString("base64"));
        console.log(JSON.stringify({appScenario:scenario.name,viewport:viewport.name,rasterReport}));
        const panelAnimationBeforeWait=await page.evaluate(()=>{
          const panel=document.getElementById("view-problem");
          return {
            className:panel?.className||null,
            opacity:panel?getComputedStyle(panel).opacity:null,
            transform:panel?getComputedStyle(panel).transform:null,
            animations:(panel?.getAnimations({subtree:true})||[]).map(animation=>({
              playState:animation.playState,
              currentTime:animation.currentTime,
              effect:animation.effect?.getTiming?.()||null
            }))
          };
        });
        await page.waitForTimeout(250);
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const panelAnimationAfterWait=await page.evaluate(()=>{
          const panel=document.getElementById("view-problem");
          return {
            opacity:panel?getComputedStyle(panel).opacity:null,
            transform:panel?getComputedStyle(panel).transform:null,
            animations:(panel?.getAnimations({subtree:true})||[]).map(animation=>({
              playState:animation.playState,
              currentTime:animation.currentTime
            }))
          };
        });
        await svgLocator.screenshot({path:`artifacts/app-diesel-cycle-${viewport.name}-svg-after-panel-animation.png`});
        const mountedRootProbe=await page.evaluate(()=>{
          const original=document.querySelector("#p-spatial-diagram .spatial-svg-figure svg");
          if(!original)return {available:false};
          const children=[...original.childNodes];
          const replacement=original.cloneNode(false);
          original.replaceWith(replacement);
          children.forEach(child=>replacement.appendChild(child));
          return {
            available:true,
            rootConnected:replacement.isConnected,
            childCount:replacement.childNodes.length,
            sameChildNodes:children.every((child,index)=>replacement.childNodes[index]===child),
            viewBox:replacement.getAttribute("viewBox")
          };
        });
        await svgLocator.screenshot({path:`artifacts/app-diesel-cycle-${viewport.name}-svg-after-mounted-root-rebuild.png`});
        console.log(JSON.stringify({appScenario:scenario.name,viewport:viewport.name,panelAnimationBeforeWait,panelAnimationAfterWait,mountedRootProbe}));
        const exactCloneProbe=await page.evaluate(()=>{
          const svg=document.querySelector("#p-spatial-diagram .spatial-svg-figure svg");
          if(!svg)return {available:false};
          const targets=[...svg.querySelectorAll(".spatial-cycle-compression, .spatial-cycle-expansion, .spatial-cycle-heat, .spatial-cycle-rejection, .spatial-cycle-direction, .spatial-cycle-axis")];
          const exactClones=targets.map((element,index)=>{
            const clone=element.cloneNode(true);
            clone.setAttribute("data-diagnostic-exact-clone",String(index));
            return clone;
          });
          svg.append(...exactClones);
          const attributesPreserved=exactClones.every((clone,index)=>{
            const diagnosticId=clone.getAttribute("data-diagnostic-exact-clone");
            clone.removeAttribute("data-diagnostic-exact-clone");
            const matches=clone.outerHTML===targets[index].outerHTML;
            clone.setAttribute("data-diagnostic-exact-clone",diagnosticId);
            return matches;
          });
          return {available:true,targetCount:targets.length,exactCloneCount:exactClones.length,attributesPreserved};
        });
        console.log(JSON.stringify({appScenario:scenario.name,viewport:viewport.name,exactCloneProbe}));
        await svgLocator.screenshot({path:`artifacts/app-diesel-cycle-${viewport.name}-svg-exact-clone-probe.png`});
        await diagram.screenshot({path:`artifacts/app-diesel-cycle-${viewport.name}-diagram-exact-clone-probe.png`});
        const probe=await page.evaluate(()=>{
          const svg=document.querySelector("#p-spatial-diagram .spatial-svg-figure svg");
          const figure=svg?.closest("figure");
          if(!svg||!figure)return {available:false};
          svg.querySelectorAll("[data-diagnostic-exact-clone]").forEach(element=>element.remove());
          const targets=[...svg.querySelectorAll(".spatial-cycle-compression, .spatial-cycle-expansion, .spatial-cycle-heat, .spatial-cycle-rejection, .spatial-cycle-direction, .spatial-cycle-axis")];
          const originalClones=targets.map(element=>element.cloneNode(true));
          const originalCompression=targets.find(element=>element.getAttribute("data-spatial-node")==="compression-curve");
          const originalXaxis=targets.find(element=>element.getAttribute("data-spatial-node")==="x-axis");
          const applyDiagnosticPaint=element=>{
            element.removeAttribute("class");
            element.removeAttribute("vector-effect");
            element.removeAttribute("marker-start");
            element.removeAttribute("marker-mid");
            element.removeAttribute("marker-end");
            element.style.setProperty("stroke","#d000ff","important");
            element.style.setProperty("stroke-width","0.025","important");
            element.style.setProperty("stroke-dasharray","none","important");
            element.style.setProperty("stroke-opacity","1","important");
            element.style.setProperty("opacity","1","important");
            element.style.setProperty("visibility","visible","important");
            element.style.setProperty("display","inline","important");
            element.style.setProperty("fill","none","important");
            return element;
          };
          const ns="http://www.w3.org/2000/svg";
          const probePath=document.createElementNS(ns,"path");
          probePath.setAttribute("d","M 0 -0.2 L 0.55 -0.9 L 1.15 -0.3");
          probePath.setAttribute("fill","none");
          probePath.setAttribute("stroke","#ff00ff");
          probePath.setAttribute("stroke-width","0.025");
          probePath.setAttribute("stroke-linecap","round");
          probePath.setAttribute("stroke-linejoin","round");
          probePath.setAttribute("data-diagnostic-probe","path");
          const probeRect=document.createElementNS(ns,"rect");
          probeRect.setAttribute("x","0.2");probeRect.setAttribute("y","-0.65");
          probeRect.setAttribute("width","0.25");probeRect.setAttribute("height","0.12");
          probeRect.setAttribute("fill","#00d4ff");
          probeRect.setAttribute("data-diagnostic-probe","rect");
          svg.append(probePath,probeRect);

          const clones=originalClones.map((clone,index)=>{
            applyDiagnosticPaint(clone);
            clone.setAttribute("data-diagnostic-clone",String(index));
            return clone;
          });
          const points=(originalCompression?.getAttribute("points")||"").trim();
          const pairs=points.split(" ").filter(Boolean).map(pair=>pair.split(",").map(Number));
          if(!pairs.length||pairs.some(pair=>pair.length!==2||pair.some(value=>!Number.isFinite(value))))throw new Error("Fresh Diesel path probe received non-finite or malformed point coordinates.");
          const freshPolyline=document.createElementNS(ns,"polyline");
          freshPolyline.setAttribute("points",points);
          freshPolyline.setAttribute("data-diagnostic-probe","fresh-polyline");
          applyDiagnosticPaint(freshPolyline);
          const freshPath=document.createElementNS(ns,"path");
          freshPath.setAttribute("d",pairs.map((pair,index)=>`${index?"L":"M"} ${pair[0]} ${pair[1]}`).join(" "));
          freshPath.setAttribute("data-diagnostic-probe","fresh-path-from-compression");
          applyDiagnosticPaint(freshPath);
          const freshLine=document.createElementNS(ns,"line");
          for(const name of ["x1","y1","x2","y2"])freshLine.setAttribute(name,originalXaxis?.getAttribute(name)||"0");
          freshLine.setAttribute("data-diagnostic-probe","fresh-axis-line");
          applyDiagnosticPaint(freshLine);
          svg.append(...clones,freshPolyline,freshPath,freshLine);
          return {
            available:true,targetCount:targets.length,exactClonesRemovedBeforeNormalization:!svg.querySelector("[data-diagnostic-exact-clone]"),cloneCount:clones.length,
            path:probePath.outerHTML,rect:probeRect.outerHTML,
            freshPolyline:freshPolyline.outerHTML,freshPath:freshPath.outerHTML,freshLine:freshLine.outerHTML,
            viewBox:svg.getAttribute("viewBox"),
            computedPathStroke:getComputedStyle(probePath).stroke,
            computedOriginalStrokes:targets.slice(0,2).map(element=>getComputedStyle(element).stroke),
            computedCloneStrokes:clones.slice(0,2).map(element=>getComputedStyle(element).stroke)
          };
        });
        console.log(JSON.stringify({appScenario:scenario.name,viewport:viewport.name,paintProbe:probe}));
        await svgLocator.screenshot({path:`artifacts/app-diesel-cycle-${viewport.name}-svg-paint-probe.png`});
        await diagram.screenshot({path:`artifacts/app-diesel-cycle-${viewport.name}-diagram-paint-probe.png`});
        await svgLocator.screenshot({path:`artifacts/app-diesel-cycle-${viewport.name}-svg-clone-probe.png`});
        await diagram.screenshot({path:`artifacts/app-diesel-cycle-${viewport.name}-diagram-clone-probe.png`});
        await page.evaluate(()=>{
          document.querySelectorAll("#p-spatial-diagram [data-diagnostic-clone], #p-spatial-diagram [data-diagnostic-probe]").forEach(element=>element.remove());
        });
        if(!rasterReport.passed){
          throw new Error(viewport.name+"/diesel-cycle: SVG geometry exists but the pre-probe screenshot contains insufficient painted pixels "+JSON.stringify(rasterReport));
        }
      }
      await diagram.screenshot({path:`artifacts/app-${scenario.name}-${viewport.name}-diagram.png`});
      await page.screenshot({path:`artifacts/app-${scenario.name}-${viewport.name}.png`,fullPage:true});
      console.log(JSON.stringify({appScenario:scenario.name,viewport:viewport.name,...report}));
      await context.close();
    }
  }
}finally{if(browser)await browser.close();server.kill("SIGTERM");}
