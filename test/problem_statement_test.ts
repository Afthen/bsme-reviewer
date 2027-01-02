import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildProblemStatement,
  buildProblemStatementDocument,
  composeProblemStatementBlocks,
  renderProblemStatementDocument,
  renderProblemStatementComposition,
  registerProblemStatementBlockRenderer,
  registerProblemStatementInlineRenderer
} from "@core/problem/problem_statement.js";
import { createSolarPvVarsDb } from "@topics/powerplant_design/renewable_power_plants/solar_photovoltaic/schema.js";
import { validateStatementLatex } from "./latex_oracle.js";
import { DIMENSIONS } from "@core/physics/dimensions.js";
import { AIR_PROPERTIES_VARS_DB } from "@topics/hvac/air_properties/schema.js";
import { generateProblem, projectSolutionPathForStatement } from "@core/problem/problem_gen.js";
import { withSeededRandom } from "./matrix_helpers.js";
import { loadTopic } from "@topics/index.js";

test("indexed topic collections compose into accessible tables without topic-specific markup", () => {
  const varsDb = createSolarPvVarsDb(2);
  const system = {
    G_1: 0.42,
    G_2: 0.81,
    P_dc_1: 20,
    P_dc_2: 40,
    A_array: 120,
    E_gen: 18.5,
    _u: { G_1: "kW/m^2", G_2: "kW/m^2", P_dc_1: "kW", P_dc_2: "kW", A_array: "m^2", E_gen: "kWh" }
  };
  const document = buildProblemStatementDocument(
    ["G_1", "P_dc_1", "A_array", "G_2", "P_dc_2"],
    ["E_gen"],
    system,
    varsDb,
    { noun: "grid-connected photovoltaic array" }
  );
  const table = document.find(block => block.type === "table");
  assert.ok(table, "collection givens should create a table block");
  assert.equal(table.caption, "Solar photovoltaic operating profile");
  assert.deepEqual(table.columns.map(column => column.label), [
    "Sample", "Plane-of-array irradiance", "PV DC power"
  ]);
  assert.deepEqual(table.rows.map(row => row.cells[0].text), ["1", "2"]);
  assert.equal(table.rows.length, 2);
  assert.equal(table.rows[0].cells.length, 3);
  assert.equal(table.columns[0].rowHeader, true);
  assert.ok(Object.isFrozen(document.statementIR));
  assert.ok(Object.isFrozen(document.statementComposition));
  assert.equal(document.statementIR.validation.valid, true);
  assert.equal(document.statementIR.facts.find(fact => fact.kind === "goal").payload.value, undefined);

  const html = renderProblemStatementDocument(document);
  assert.match(html, /<table>/);
  assert.match(html, /<caption>Solar photovoltaic operating profile<\/caption>/);
  assert.match(html, /<th scope="row">1<\/th>/);
  assert.match(html, /interactive-unit/);
  assert.match(html, /Array Collection Area/);
  assert.match(html, /Determine/);
});

test("the statement document renderer preserves arbitrary block order", () => {
  const html = renderProblemStatementDocument([
    { type: "paragraph", content: [{ type: "text", text: "Opening context" }] },
    {
      type: "table",
      columns: [{ label: "Item" }, { label: "Value" }],
      rows: [{ cells: [{ text: "A" }, { text: "12" }] }]
    },
    { type: "paragraph", content: [{ type: "text", text: "Closing instruction" }] }
  ]);
  assert.ok(html.indexOf("Opening context") < html.indexOf("<table>"));
  assert.ok(html.indexOf("<table>") < html.indexOf("Closing instruction"));
});

test("the composer can place data blocks at different valid positions", () => {
  const opening = { type: "paragraph", text: "Opening" };
  const facts = { type: "paragraph", text: "Scalar facts" };
  const table = {
    type: "table",
    columns: [{ label: "Index" }],
    rows: [{ cells: [{ text: "1" }] }]
  };
  const closing = { type: "paragraph", text: "Determine" };

  const beforeFacts = composeProblemStatementBlocks(opening, [facts, table], closing, () => 0);
  const afterFacts = composeProblemStatementBlocks(opening, [facts, table], closing, () => 0.999999);
  assert.deepEqual(beforeFacts, [opening, table, facts, closing]);
  assert.deepEqual(afterFacts, [opening, facts, table, closing]);
  assert.throws(
    () => composeProblemStatementBlocks(opening, [table], closing, () => 1),
    /interval \[0, 1\)/
  );
});

test("topic-specific composition remains authoritative and receives the immutable statement context", () => {
  let received = null;
  const topicConfig = {
    statementComposer: (_givens, _goals, _system, _varsDb, compose, context, ir, composition, chooser) => {
      received = { context, ir, composition, chooser };
      return compose(
        { type: "paragraph", content: [{ type: "text", text: "Context" }] },
        [{
          type: "table",
          columns: [{ label: "Sample" }],
          rows: [{ cells: [{ text: "1" }] }]
        }],
        { type: "paragraph", content: [{ type: "text", text: "Task" }] },
        () => 0
      );
    }
  };
  const context = Object.freeze({ selectedPath: Object.freeze([]), seed: 7 });
  const document = buildProblemStatementDocument([], [], {}, {}, topicConfig, context);
  assert.deepEqual(document.map(block => block.type), ["paragraph", "table", "paragraph"]);
  assert.ok(received);
  assert.strictEqual(received.context, context);
  assert.ok(Object.isFrozen(received.ir));
  assert.ok(Object.isFrozen(received.composition));
  assert.equal(typeof received.chooser, "function");
  assert.strictEqual(document.statementIR, received.ir);
  assert.throws(
    () => buildProblemStatementDocument([], [], {}, {}, { statementComposer: () => "<p>raw HTML</p>" }),
    /ordered semantic block array/
  );
});

test("plain inline text is escaped before it reaches the generated statement", () => {
  const html = renderProblemStatementDocument([{
    type: "paragraph",
    content: [{ type: "text", text: "<script>alert(1)</script>" }]
  }]);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>/);
});

test("HTML escaping encodes every reserved character through explicit character mapping", () => {
  const html = renderProblemStatementDocument([{
    type: "paragraph",
    content: [{ type: "text", text: "& < > \" '" }]
  }]);
  assert.equal(html, '<p class="statement-paragraph">&amp; &lt; &gt; &quot; &#39;</p>');
});


test("collection metadata is consistent across indexed PV profile series", () => {
  const varsDb = createSolarPvVarsDb(3);
  const series = ["G_", "P_dc_", "P_ac_unclipped_", "f_clip_", "P_ac_"];
  for (let index = 1; index <= 4; index++) {
    const entries = series.map(prefix => varsDb[prefix + index]);
    assert.ok(entries.every(entry =>
      entry.statementCollection?.id === "solar-pv-operating-profile" &&
      entry.statementCollection.index === index
    ));
    assert.equal(new Set(entries.map(entry => entry.statementCollection.columnId)).size, series.length);
  }
});

test("statement renderer extensions are registered by semantic block type", () => {
  const unregister = registerProblemStatementBlockRenderer(
    "test-note",
    block => "<aside>" + String(block.text) + "</aside>"
  );
  try {
    assert.equal(renderProblemStatementDocument([{ type: "test-note", text: "Extra context" }]),
      "<aside>Extra context</aside>");
  } finally {
    unregister();
  }
  assert.throws(
    () => renderProblemStatementDocument([{ type: "unregistered" }]),
    /No problem statement renderer/
  );
});

test("table blocks reject incomplete structures instead of silently rendering broken markup", () => {
  assert.throws(
    () => renderProblemStatementDocument([{ type: "table", columns: [], rows: [] }]),
    /requires at least one column and one row/
  );
});

test("buildProblemStatement remains the single rendered entry point for ordinary callers", () => {
  const varsDb = {
    x: { name: "Length", symbol: "L", dimension: "Length", unit: "m" },
    y: { name: "Area", symbol: "A", dimension: "Area", unit: "m^2" },
    z: { name: "Volume", symbol: "V", dimension: "Volume", unit: "m^3" }
  };
  const html = buildProblemStatement(
    ["x"],
    ["y", "z"],
    { x: 3, y: 9, z: 27, _u: { x: "m", y: "m^2", z: "m^3" } },
    varsDb,
    { noun: "test system" }
  );
  assert.match(html, /test system/);
  assert.match(html, /Determine/);
  assert.match(html, / and /);
  assert.doesNotMatch(html, /<table>/);
});

test("inline statement renderer extensions are registered by semantic segment type", () => {
  const unregister = registerProblemStatementInlineRenderer(
    "test-inline",
    segment => "<mark>" + String(segment.text) + "</mark>"
  );
  try {
    const html = renderProblemStatementDocument([{
      type: "paragraph",
      content: [{ type: "test-inline", text: "Inline extension" }]
    }]);
    assert.match(html, /<mark>Inline extension<\/mark>/);
  } finally {
    unregister();
  }
});

test("collection rows are ordered numerically rather than lexicographically", () => {
  const varsDb = createSolarPvVarsDb(10);
  const indexes = [1, 10, 11, 2, 3, 4, 5, 6, 7, 8, 9];
  const givens = indexes.map(index => "G_" + index);
  const system = { _u: {} };
  givens.forEach((variable, index) => {
    system[variable] = 0.1 + index;
    system._u[variable] = "kW/m^2";
  });
  const document = buildProblemStatementDocument(givens, [], system, varsDb);
  const collectionRows = document.filter(block => block.role === "collection");
  assert.equal(collectionRows.length, 11, "a single-column collection is rendered as one prose row per index");
  assert.deepEqual(
    collectionRows.map(block => block.content[0].text.match(/Sample (\d+):/)?.[1]),
    Array.from({ length: 11 }, (_, index) => String(index + 1))
  );
});

test("collection metadata rejects inconsistent definitions and duplicate cells", () => {
  const varsDb = createSolarPvVarsDb(1);
  const system = {
    G_1: 0.4,
    P_dc_1: 20,
    _u: { G_1: "kW/m^2", P_dc_1: "kW" }
  };
  const inconsistent = {
    ...varsDb,
    P_dc_1: {
      ...varsDb.P_dc_1,
      statementCollection: {
        ...varsDb.P_dc_1.statementCollection,
        title: "Different collection"
      }
    }
  };
  const incomplete = {
    ...varsDb,
    G_1: {
      ...varsDb.G_1,
      statementCollection: {
        ...varsDb.G_1.statementCollection,
        index: -1
      }
    }
  };

  for (const invalidVarsDb of [inconsistent, incomplete, varsDb]) {
    const givens = invalidVarsDb === varsDb ? ["G_1", "G_1"] : ["G_1", "P_dc_1"];
    const document = buildProblemStatementDocument(givens, [], system, invalidVarsDb);
    assert.equal(document.some(block => block.type === "table"), false,
      "unsupported collection metadata must not be guessed into a table");
    assert.equal(document.statementIR.validation.collectionsSupported, false);
    assert.equal(document.statementIR.scalarGivenFactIds.length, givens.length,
      "fallback preserves every explicit given as a scalar fact");
  }
});

test("table renderer rejects rows whose cell count differs from the column count", () => {
  assert.throws(
    () => renderProblemStatementDocument([{
      type: "table",
      columns: [{ label: "Sample" }, { label: "Value" }],
      rows: [{ cells: [{ text: "1" }] }]
    }]),
    /one cell per column/
  );
});

test("collection metadata rejects duplicate column ordering", () => {
  const varsDb = createSolarPvVarsDb(1);
  const system = {
    G_1: 0.4,
    P_dc_1: 20,
    _u: { G_1: "kW/m^2", P_dc_1: "kW" }
  };
  const duplicateOrder = {
    ...varsDb,
    P_dc_1: {
      ...varsDb.P_dc_1,
      statementCollection: {
        ...varsDb.P_dc_1.statementCollection,
        columnOrder: varsDb.G_1.statementCollection.columnOrder
      }
    }
  };
  const document = buildProblemStatementDocument(["G_1", "P_dc_1"], [], system, duplicateOrder);
  assert.equal(document.some(block => block.type === "table"), false);
  assert.equal(document.statementIR.validation.collectionsSupported, false);
  assert.equal(document.statementIR.scalarGivenFactIds.length, 2);
});


test("statement LaTeX oracle decodes HTML-escaped apostrophes before KaTeX validation", () => {
  const varsDb = {
    sigma: { name: "Maximum normal stress", symbol: "\\sigma'_{max}", dimension: "Pressure / Stress", unit: "MPa" }
  };
  const statement = buildProblemStatement(
    ["sigma"],
    [],
    { sigma: 125, _u: { sigma: "MPa" } },
    varsDb,
    { noun: "stress state" }
  );
  assert.match(statement, /\\sigma&#39;_{max}/);
  assert.doesNotThrow(() => validateStatementLatex(statement, "apostrophe-bearing symbol"));
});

test("statement LaTeX oracle decodes HTML ampersands only inside math spans", () => {
  assert.doesNotThrow(() => validateStatementLatex("<p>$\\text{A \\&amp; B}$</p>"));
});

test("statement collections use semantic row labels when supplied", () => {
  const varsDb = {
    peak: {
      name: "Feeder peak",
      symbol: "P",
      dimension: DIMENSIONS.POWER,
      unit: "kW",
      statementCollection: {
        id: "demand", index: 1, rowName: "Feeder A-1",
        title: "Demand", rowLabel: "Demand node",
        columnId: "peak", columnLabel: "Peak", columnOrder: 1
      }
    },
    sum: {
      name: "Feeder sum",
      symbol: "P_{sum}",
      dimension: DIMENSIONS.POWER,
      unit: "kW",
      statementCollection: {
        id: "demand", index: 1, rowName: "Feeder A-1",
        title: "Demand", rowLabel: "Demand node",
        columnId: "sum", columnLabel: "Sum", columnOrder: 2
      }
    }
  };
  const document = buildProblemStatementDocument(
    ["peak", "sum"], [],
    { peak: 90, sum: 110, _u: { peak: "kW", sum: "kW" } },
    varsDb
  );
  const row = document.find(block => block.role === "collection");
  assert.ok(row, "a one-row collection should use a compact prose representation");
  assert.match(row.content[0].text, /Demand — Demand node Feeder A-1:/);
  const serialized = JSON.stringify(row.content);
  assert.ok(serialized.indexOf('"variable":"peak"') < serialized.indexOf('"variable":"sum"'),
    "declared column order must be preserved in prose");
});

test("statement collections fall back to scalar facts when semantic row labels conflict", () => {
  const varsDb = {
    peak: {
      unit: "kW",
      statementCollection: {
        id: "demand", index: 1, rowName: "Feeder A-1",
        title: "Demand", rowLabel: "Demand node",
        columnId: "peak", columnLabel: "Peak", columnOrder: 1
      }
    },
    sum: {
      unit: "kW",
      statementCollection: {
        id: "demand", index: 1, rowName: "Feeder A-2",
        title: "Demand", rowLabel: "Demand node",
        columnId: "sum", columnLabel: "Sum", columnOrder: 2
      }
    }
  };
  const document = buildProblemStatementDocument(
    ["peak", "sum"], [],
    { peak: 90, sum: 110, _u: { peak: "kW", sum: "kW" } },
    varsDb
  );
  assert.equal(document.some(block => block.type === "table"), false);
  assert.equal(document.statementIR.validation.collectionsSupported, false);
  assert.equal(document.statementIR.scalarGivenFactIds.length, 2);
});

test("repeated canonical variables retain one seeded display alias and symbol", () => {
  const varsDb = {
    x: {
      name: "Temperature",
      symbol: "T",
      nameAliases: ["Dry-bulb temperature", "Air temperature"],
      symbolAliases: ["T_{db}", "T_a"],
      unit: "°C",
      dimension: "Temperature"
    }
  };
  const document = buildProblemStatementDocument(
    ["x", "x"],
    [],
    { x: 30, _u: { x: "°C" } },
    varsDb,
    {},
    { seed: "repeated-alias-contract" }
  );
  const facts = document.statementIR.facts.filter(fact => fact.kind === "given");
  assert.equal(facts.length, 2);
  assert.equal(facts[0].payload.name, facts[1].payload.name);
  assert.equal(facts[0].payload.symbol, facts[1].payload.symbol);
});

test("composition selection is independent of display-alias cache state", () => {
  const varsDb = {
    x: {
      name: "Temperature",
      symbol: "T",
      nameAliases: ["Dry-bulb temperature", "Air temperature"],
      symbolAliases: ["T_{db}", "T_a"],
      unit: "°C",
      dimension: "Temperature"
    },
    y: { name: "Pressure", symbol: "P", unit: "kPa", dimension: "Pressure" }
  };
  const systemA = { x: 30, y: 100, _u: { x: "°C", y: "kPa" } };
  const systemB = {
    x: 30, y: 100, _u: { x: "°C", y: "kPa" },
    _displayNames: { x: "pre-cached label" },
    _displaySymbols: { x: "T_{cached}" }
  };
  const context = { seed: "composition-stream-isolation" };
  const first = buildProblemStatementDocument(["x"], ["y"], systemA, varsDb, {}, context);
  const second = buildProblemStatementDocument(["x"], ["y"], systemB, varsDb, {}, context);
  assert.deepEqual(first.statementComposition.selected, second.statementComposition.selected);
});


test("selected semantic layouts render distinct expositions with identical fact projections", () => {
  const varsDb = {
    t_db: { name: "Dry-bulb temperature", symbol: "T_{db}", unit: "°C", dimension: "Temperature" },
    p: { name: "Air pressure", symbol: "P", unit: "kPa", dimension: "Pressure" },
    h: { name: "Specific enthalpy", symbol: "h", unit: "kJ/kg", dimension: "SpecificEnergy" }
  };
  const document = buildProblemStatementDocument(
    ["t_db", "p"],
    ["h"],
    { t_db: 30, p: 101.3, h: 55, _u: { t_db: "°C", p: "kPa", h: "kJ/kg" } },
    varsDb,
    { noun: "air system" },
    {
      seed: "semantic-layout-projection",
      selectedPath: [{
        stepIndex: 0,
        relationId: "eq_hidden_enthalpy",
        target: "h",
        nodes: ["h", "t_db", "p"],
        visible: true
      }]
    }
  );

  const candidates = document.statementComposition.candidates;
  assert.deepEqual(candidates.map(candidate => candidate.layout), [
    "narrative", "specification", "question-first"
  ]);
  const expectedFactIds = document.statementIR.visibleFactIds.filter(id =>
    document.statementIR.facts.find(fact => fact.id === id)?.kind !== "selectedRelation"
  ).sort();
  const htmlByLayout = new Map();

  for (const candidate of candidates) {
    const blocks = renderProblemStatementComposition(document.statementIR, candidate);
    const actualFactIds = blocks.flatMap(block => block.sourceFactIds || []).sort();
    assert.deepEqual(actualFactIds, expectedFactIds);
    const html = renderProblemStatementDocument(blocks);
    assert.doesNotMatch(html, /eq_hidden_enthalpy/);
    assert.doesNotMatch(html, /55(?:\.0+)?/);
    htmlByLayout.set(candidate.layout, html);
  }

  assert.notEqual(htmlByLayout.get("narrative"), htmlByLayout.get("specification"));
  assert.notEqual(htmlByLayout.get("narrative"), htmlByLayout.get("question-first"));
  assert.match(htmlByLayout.get("narrative"), /The supplied specifications for an air system are:/);
  assert.match(htmlByLayout.get("specification"), /The supplied quantities for an air system are:/);
  assert.match(htmlByLayout.get("question-first"), /Determine/);
  assert.match(htmlByLayout.get("question-first"), /for an air system\./);
});

test("single-row collections render as ordered prose instead of an oversized table", () => {
  const varsDb = createSolarPvVarsDb(1);
  const document = buildProblemStatementDocument(
    ["G_1", "P_dc_1"],
    ["E_gen"],
    {
      G_1: 0.42,
      P_dc_1: 20,
      E_gen: 18.5,
      _u: { G_1: "kW/m^2", P_dc_1: "kW", E_gen: "kWh" }
    },
    varsDb,
    { noun: "photovoltaic array" },
    { seed: "single-row-collection-prose" }
  );
  assert.equal(document.some(block => block.type === "table"), false);
  const collectionBlocks = document.filter(block => block.role === "collection");
  assert.equal(collectionBlocks.length, 1);
  const html = renderProblemStatementDocument(document);
  assert.match(html, /Solar photovoltaic operating profile/);
  assert.match(html, /Plane-of-array irradiance/);
  assert.match(html, /PV DC power/);
  assert.match(html, /0\.42/);
  assert.match(html, /20/);
});

test("semantic renderer escapes hostile system, variable, and collection labels", () => {
  const varsDb = {
    x: {
      name: "<img src=x onerror=alert(1)>",
      symbol: "x</span><script>alert(2)</script>",
      unit: "m",
      dimension: "Length"
    },
    y: {
      name: "<svg onload=alert(3)>",
      symbol: "Y<script>alert(4)</script>",
      unit: "m^2",
      dimension: "Area"
    }
  };
  const html = buildProblemStatement(
    ["x"],
    ["y"],
    { x: 2, y: 4, _u: { x: "m", y: "m^2" } },
    varsDb,
    { noun: "<script>alert(5)</script>" },
    { seed: "hostile-semantic-labels" }
  );
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /&lt;img/);
  assert.match(html, /&lt;svg/);
  assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html, /<img src=x/);
  assert.doesNotMatch(html, /<svg onload=/);
});

test("Air Properties statement identifies wet-bulb input as a ventilated-psychrometer reading", () => {
  const html = buildProblemStatement(
    ["t_db", "t_wb", "P_t"],
    ["P_v"],
    {
      t_db: 30, t_wb: 20, P_t: 101.325,
      _u: { t_db: "°C", t_wb: "°C", P_t: "kPa" }
    },
    AIR_PROPERTIES_VARS_DB,
    { noun: "moist-air sample" }
  );
  assert.match(html, /Ventilated-Psychrometer Wet-Bulb Reading \(2–10 m\/s airflow\)/);
  assert.match(html, /Barometric Pressure|Total Atmospheric Pressure|Atmospheric Pressure/);
  assert.match(html, /Dry-Bulb Temperature|Dry Bulb Temp/);
});


test("seeded cross-domain statement corpus preserves valid semantic composition and deterministic rendering", async () => {
  const topicIds = [
    "shafting_rigidity_deflection",
    "hvac_air_properties",
    "powerplant_design_diesel_cycle",
    "powerplant_design_solar_photovoltaic",
    "powerplant_design_actual_brayton"
  ];
  for (const topicId of topicIds) {
    const topic = await loadTopic(topicId);
    assert.ok(topic, `missing corpus topic ${topicId}`);
    for (const seed of [1, 2, 3]) {
      const build = () => {
        const problem = withSeededRandom(seed, () => generateProblem(
          topic,
          () => 0,
          {
            mode: "SI",
            statementSeed: seed,
            generationProfile: { disableFading: true }
          }
        ));
        const visibleGoals = problem.solution
          .filter(step => step.isFaded !== true)
          .map(step => step.targetVar);
        const context = Object.freeze({
          selectedPath: projectSolutionPathForStatement(problem.solution),
          seed
        });
        const document = buildProblemStatementDocument(
          problem.givens,
          visibleGoals,
          problem.system,
          problem.varsDb,
          topic,
          context
        );
        return {
          document,
          html: renderProblemStatementDocument(document),
          generatedHtml: problem.statement
        };
      };

      const first = build();
      const second = build();
      assert.equal(first.document.statementIR.validation.valid, true,
        `${topicId} seed ${seed}: semantic IR must validate`);
      assert.ok(Object.isFrozen(first.document.statementIR));
      assert.ok(Object.isFrozen(first.document.statementComposition));
      assert.ok(first.document.length > 0,
        `${topicId} seed ${seed}: statement composition must not be empty`);
      assert.equal(first.html, second.html,
        `${topicId} seed ${seed}: same seed must produce identical semantic rendering`);
      assert.equal(first.generatedHtml, second.generatedHtml,
        `${topicId} seed ${seed}: same generation/statement seed must reproduce HTML`);
      assert.doesNotMatch(first.html, /<script(?:\\s|>)/i,
        `${topicId} seed ${seed}: generated text must not inject executable markup`);
      validateStatementLatex(first.html, `${topicId}:seed-${seed}`);
    }
  }
});


test("empty givens and goals produce a valid context-only statement without invented requirements", () => {
  const document = buildProblemStatementDocument(
    [], [], {}, {}, { noun: "test apparatus" }, { seed: "empty-statement-contract" }
  );
  assert.equal(document.statementIR.validation.valid, true);
  assert.equal(document.statementIR.validation.supported, true);
  assert.deepEqual(document.statementIR.goalFactIds, []);
  assert.deepEqual(document.statementIR.scalarGivenFactIds, []);
  assert.equal(document.statementComposition.candidates.length, 1);
  const html = renderProblemStatementDocument(document);
  assert.match(html, /test apparatus/);
  assert.doesNotMatch(html, /Determine|following supplied quantities|specifications/);
});

test("unknown variables fail closed on metadata while preserving explicit values and hiding goal answers", () => {
  const document = buildProblemStatementDocument(
    ["unmapped_input"],
    ["unmapped_goal"],
    { unmapped_input: 12, unmapped_goal: 9876 },
    {},
    { noun: "unmapped test system" },
    { seed: "unknown-variable-contract" }
  );
  assert.equal(document.statementIR.validation.valid, true);
  assert.equal(document.statementIR.validation.metadataSupported, false);
  assert.ok(document.statementIR.validation.reasons.includes("missing-variable-metadata:unmapped_input"));
  assert.ok(document.statementIR.validation.reasons.includes("missing-variable-metadata:unmapped_goal"));
  const given = document.statementIR.facts.find(fact => fact.kind === "given");
  const goal = document.statementIR.facts.find(fact => fact.kind === "goal");
  assert.equal(given.payload.value, 12);
  assert.equal(Object.hasOwn(goal.payload, "value"), false);
  const html = renderProblemStatementDocument(document);
  assert.match(html, /unmapped_input/);
  assert.match(html, /unmapped_goal/);
  assert.match(html, /12/);
  assert.doesNotMatch(html, /9876/);
});

test("malformed selected-path metadata is omitted rather than inferred from topic relations", () => {
  const varsDb = {
    x: { name: "Length", symbol: "L", unit: "m", dimension: "Length" },
    y: { name: "Area", symbol: "A", unit: "m^2", dimension: "Area" }
  };
  const document = buildProblemStatementDocument(
    ["x"], ["y"],
    { x: 2, y: 4, _u: { x: "m", y: "m^2" } },
    varsDb,
    {
      noun: "test assembly",
      relations: [{ id: "must_not_be_narrated", target: "y", nodes: ["x", "y"] }]
    },
    {
      seed: "invalid-selected-path-contract",
      selectedPath: [{
        stepIndex: 0,
        relationId: "unsupported_relation",
        target: "y",
        nodes: ["x", "not_in_schema"],
        visible: true
      }]
    }
  );
  assert.equal(document.statementIR.validation.selectedPathSupported, false);
  assert.ok(document.statementIR.validation.reasons.includes("invalid-selected-path-step:0"));
  assert.deepEqual(document.statementIR.selectedRelationFactIds, []);
  const html = renderProblemStatementDocument(document);
  assert.doesNotMatch(html, /unsupported_relation|must_not_be_narrated|not_in_schema/);
  assert.match(html, /Length/);
  assert.match(html, /Area/);
});

test("mixed-unit givens preserve each variable's own unit identity through semantic rendering", () => {
  const varsDb = {
    length: { name: "Length", symbol: "L", unit: "m", dimension: "Length" },
    pressure: { name: "Pressure", symbol: "P", unit: "kPa", dimension: "Pressure" }
  };
  const document = buildProblemStatementDocument(
    ["length", "pressure"], [],
    { length: 2.5, pressure: 101.3, _u: { length: "m", pressure: "kPa" } },
    varsDb,
    { noun: "combined test system" },
    { seed: "mixed-unit-statement-contract" }
  );
  assert.equal(document.statementIR.validation.valid, true);
  const html = renderProblemStatementDocument(document);
  assert.match(html, /Length/);
  assert.match(html, /Pressure/);
  assert.match(html, /m/);
  assert.match(html, /kPa/);
  assert.match(html, /2\.5/);
  assert.match(html, /101\.3/);
});


test("cross-domain statement facts remain explicit and independent without a selected relation", async () => {
  const airTopic = await loadTopic("hvac_air_properties");
  const dieselTopic = await loadTopic("powerplant_design_diesel_cycle");
  const airState = airTopic.createSystem({ sys: "SI" });
  const dieselState = dieselTopic.createSystem({ sys: "SI" });
  const varsDb = { ...airTopic.varsDb, ...dieselTopic.varsDb };
  const system = {
    t_db: airState.t_db,
    r_k: dieselState.r_k,
    W_net: dieselState.W_net,
    _u: {
      t_db: airState._u.t_db,
      r_k: dieselState._u.r_k,
      W_net: dieselState._u.W_net
    }
  };
  const document = buildProblemStatementDocument(
    ["t_db", "r_k"],
    ["W_net"],
    system,
    varsDb,
    { noun: "combined thermal-plant and air-handling scenario" },
    { seed: "cross-domain-independent-facts" }
  );
  assert.equal(document.statementIR.validation.valid, true);
  assert.equal(document.statementIR.validation.supported, true);
  assert.deepEqual(document.statementIR.selectedRelationFactIds, []);
  const givens = document.statementIR.facts.filter(fact => fact.kind === "given");
  const goal = document.statementIR.facts.find(fact => fact.kind === "goal");
  assert.deepEqual(givens.map(fact => fact.payload.variable).sort(), ["r_k", "t_db"]);
  assert.equal(givens.find(fact => fact.payload.variable === "t_db").payload.value, airState.t_db);
  assert.equal(givens.find(fact => fact.payload.variable === "r_k").payload.value, dieselState.r_k);
  assert.equal(Object.hasOwn(goal.payload, "value"), false);
  const html = renderProblemStatementDocument(document);
  assert.match(html, /Dry-Bulb Temperature/i);
  assert.match(html, /Compression Ratio/i);
  assert.match(html, /Net Work/i);
  assert.doesNotMatch(html, /selectedRelation|eq_diesel|eq_psychrometric/);
});


test("duplicate explicit givens retain distinct occurrence identities without mutating source values", () => {
  const varsDb = {
    length: { name: "Length", symbol: "L", unit: "m", dimension: "Length" }
  };
  const system = { length: 2.5, _u: { length: "m" } };
  const document = buildProblemStatementDocument(
    ["length", "length"], [], system, varsDb,
    { noun: "duplicate-input test assembly" },
    { seed: "duplicate-explicit-givens" }
  );
  const facts = document.statementIR.facts.filter(fact => fact.kind === "given");
  assert.deepEqual(facts.map(fact => fact.id), ["given:length:0", "given:length:1"]);
  assert.deepEqual(facts.map(fact => fact.payload.value), [2.5, 2.5]);
  assert.equal(new Set(facts.map(fact => fact.id)).size, 2);
  assert.equal(system.length, 2.5);
});

test("hostile topic prose is escaped at the semantic rendering boundary", () => {
  const hostileNoun = '<img src=x onerror="alert(1)">';
  const document = buildProblemStatementDocument(
    [], [], {}, {}, { noun: hostileNoun },
    { seed: "hostile-topic-prose" }
  );
  const html = renderProblemStatementDocument(document);
  assert.doesNotMatch(html, /<img\s/i);
  assert.match(html, /&lt;img/);
  assert.match(html, /&quot;alert\(1\)&quot;/);
});

test("unselected topic relations are not narrated as if they were selected solution steps", () => {
  const varsDb = {
    force: { name: "Force", symbol: "F", unit: "N", dimension: "Force" },
    area: { name: "Area", symbol: "A", unit: "m^2", dimension: "Area" }
  };
  const document = buildProblemStatementDocument(
    ["force"], ["area"],
    { force: 20, area: 2, _u: { force: "N", area: "m^2" } },
    varsDb,
    {
      noun: "test assembly",
      relations: [{
        id: "inventory_only_relation",
        name: "Inventory-only relation",
        target: "area",
        nodes: ["force", "area"],
        baseFormula: "area = force / 10"
      }]
    },
    { seed: "unselected-topic-relation" }
  );
  assert.deepEqual(document.statementIR.selectedRelationFactIds, []);
  const html = renderProblemStatementDocument(document);
  assert.doesNotMatch(html, /inventory_only_relation|Inventory-only relation|force \/ 10/);
});


test("unselected system variables are not promoted into narrated givens", () => {
  const varsDb = {
    length: { name: "Length", symbol: "L", unit: "m", dimension: "Length" },
    mass: { name: "Mass", symbol: "m", unit: "kg", dimension: "Mass" },
    temperature: { name: "Temperature", symbol: "T", unit: "K", dimension: "Temperature" }
  };
  const system = {
    length: 2.5, mass: 4, temperature: 350,
    _u: { length: "m", mass: "kg", temperature: "K" }
  };
  const document = buildProblemStatementDocument(
    ["length"], ["mass"], system, varsDb,
    { noun: "selected-input test assembly" },
    { seed: "selected-input-boundary" }
  );
  const givenVariables = document.statementIR.facts
    .filter(fact => fact.kind === "given")
    .map(fact => fact.payload.variable);
  assert.deepEqual(givenVariables, ["length"]);
  assert.ok(document.statementIR.facts.some(fact =>
    fact.kind === "goal" && fact.payload.variable === "mass"));
  const html = renderProblemStatementDocument(document);
  assert.match(html, /2\.5/);
  assert.doesNotMatch(html, /350/);
});

test("recursive statement composition is deterministic for a fixed semantic input and seed", () => {
  const varsDb = {
    force: { name: "Force", symbol: "F", unit: "N", dimension: "Force" },
    area: { name: "Area", symbol: "A", unit: "m^2", dimension: "Area" }
  };
  const system = Object.freeze({ force: 20, area: 2, _u: Object.freeze({ force: "N", area: "m^2" }) });
  const topicConfig = { noun: "test assembly", context: { location: "laboratory", stage: "static loading" } };
  const options = { seed: "recursive-statement-determinism" };
  const first = buildProblemStatementDocument(["force"], ["area"], system, varsDb, topicConfig, options);
  const second = buildProblemStatementDocument(["force"], ["area"], system, varsDb, topicConfig, options);
  assert.deepEqual(second.statementIR, first.statementIR);
  assert.equal(renderProblemStatementDocument(second), renderProblemStatementDocument(first));
  assert.deepEqual(system, { force: 20, area: 2, _u: { force: "N", area: "m^2" } });
});


test("one and many givens/goals preserve exact fact counts and keep goal answers isolated", () => {
  const varsDb = {
    x: { name: "Distance", symbol: "x", unit: "m", dimension: "Length" },
    y: { name: "Time", symbol: "y", unit: "s", dimension: "Time" },
    z: { name: "Speed", symbol: "z", unit: "m/s", dimension: "Velocity" }
  };
  const system = { x: 12, y: 4, z: 3, _u: { x: "m", y: "s", z: "m/s" } };
  const one = buildProblemStatementDocument(
    ["x"], ["y"], system, varsDb, { noun: "single-fact test" },
    { seed: "one-given-one-goal" }
  );
  assert.deepEqual(one.statementIR.facts.filter(fact => fact.kind === "given")
    .map(fact => fact.payload.variable), ["x"]);
  assert.deepEqual(one.statementIR.facts.filter(fact => fact.kind === "goal")
    .map(fact => fact.payload.variable), ["y"]);
  assert.doesNotMatch(renderProblemStatementDocument(one), /\b4\s*s\b/);

  const many = buildProblemStatementDocument(
    ["x", "y"], ["z"], system, varsDb, { noun: "multi-fact test" },
    { seed: "many-givens-one-goal" }
  );
  assert.deepEqual(many.statementIR.facts.filter(fact => fact.kind === "given")
    .map(fact => fact.payload.variable), ["x", "y"]);
  assert.deepEqual(many.statementIR.facts.filter(fact => fact.kind === "goal")
    .map(fact => fact.payload.variable), ["z"]);
  assert.equal(many.statementIR.facts.filter(fact => fact.kind === "given").length, 2);
  assert.equal(many.statementIR.facts.filter(fact => fact.kind === "goal").length, 1);
});


test("problem statement reads as a prose engineering situation", () => {
  const varsDb = {
    x: { name: "Length", symbol: "L", unit: "m", dimension: "Length" },
    y: { name: "Area", symbol: "A", unit: "m^2", dimension: "Area" }
  };
  const html = buildProblemStatement(
    ["x"],
    ["y"],
    { x: 3, y: 9, _u: { x: "m", y: "m^2" } },
    varsDb,
    { noun: "test system" },
    { seed: "prose-shape" }
  );
  assert.match(html, /test system is the system under study/);
  assert.doesNotMatch(html, /Assume the stated values are exact/);
  assert.match(html, /Length.*=.*3/);
  assert.match(html, /m/);
  assert.match(html, /Determine/);
  assert.doesNotMatch(html, /This result governs/);
});

test("problem statement rendering is deterministic for identical input", () => {
  const varsDb = {
    x: { name: "Length", symbol: "L", unit: "m", dimension: "Length" },
    y: { name: "Area", symbol: "A", unit: "m^2", dimension: "Area" }
  };
  const system = { x: 3, y: 9, _u: { x: "m", y: "m^2" } };
  const first = buildProblemStatement(["x"], ["y"], system, varsDb, { noun: "test system" }, { seed: "determinism" });
  const second = buildProblemStatement(["x"], ["y"], system, varsDb, { noun: "test system" }, { seed: "determinism" });
  assert.equal(first, second);
});

test("system introductions avoid repeating process verbs and prepositions from topic nouns", () => {
  const varsDb = {
    p_ac: { name: "Delivered AC Power", symbol: "P_{AC}", unit: "kW", dimension: "Power" }
  };
  const noun = "grid-connected solar photovoltaic array operating under a time-varying plane-of-array irradiance profile";
  const outputs = [1, 2, 3, 4, 5, 6, 7, 8].map(seed => renderProblemStatementDocument(
    buildProblemStatementDocument(
      ["p_ac"], ["p_ac"],
      { p_ac: 11.5, _u: { p_ac: "kW" } },
      varsDb,
      { noun },
      { seed }
    )
  ));
  for (const html of outputs) {
    assert.doesNotMatch(html, /operating under[^.]*operates with the following specifications/);
    assert.doesNotMatch(html, /operating under[^.]*under the following supplied conditions/);
  }
  assert.ok(outputs.some(html =>
    /The supplied (?:quantities|specifications) for a grid-connected solar photovoltaic array operating under a time-varying plane-of-array irradiance profile are:/.test(html)
  ));
});
