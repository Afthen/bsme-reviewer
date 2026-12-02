import test from "node:test";
import assert from "node:assert/strict";
import {
  buildProblemStatement,
  createProblemStatementDocument,
  isProblemStatementDocument,
  statementParagraph,
  statementTable,
  renderProblemStatementDocument,
  registerProblemStatementBlockRenderer
} from "../src/core/problem_statement.js";
import { DIMENSIONS } from "../src/core/dimensions.js";
import { createSolarPvVarsDb } from "../src/topics/powerplant_design/renewable_power_plants/solar_photovoltaic/schema.js";

test("ordered statement documents render paragraph and table blocks in authored order", () => {
  const statement = createProblemStatementDocument([
    statementParagraph("Before the data."),
    statementTable({
      caption: "Measured profile",
      columns: [{ label: "Sample" }, { label: "Reading", align: "right" }],
      rows: [
        [{ text: "1" }, { html: "<strong>12.5</strong>" }],
        [{ text: "2" }, { text: "<unsafe & literal>" }]
      ]
    }),
    statementParagraph("After the data.")
  ]);

  assert.equal(isProblemStatementDocument(statement), true);
  const html = renderProblemStatementDocument(statement);
  const before = html.indexOf("Before the data.");
  const table = html.indexOf("<table");
  const after = html.indexOf("After the data.");
  assert.ok(before >= 0 && before < table);
  assert.ok(table < after);
  assert.match(html, /<caption>Measured profile<\/caption>/);
  assert.match(html, /<strong>12\.5<\/strong>/);
  assert.match(html, /&lt;unsafe &amp; literal&gt;/);
  assert.match(html, /data-align="right"/);
});

test("statement table factories reject inconsistent row widths", () => {
  assert.throws(() => statementTable({
    columns: [{ label: "Sample" }, { label: "Reading" }],
    rows: [["1"]]
  }), /row must match its column count/);
});

test("unknown statement block types fail explicitly instead of disappearing", () => {
  const statement = createProblemStatementDocument([{ type: "future-chart" }]);
  assert.throws(() => renderProblemStatementDocument(statement), /No problem statement renderer/);
});

const seriesMeta = (index) => ({
  name: "Length at sample " + index,
  symbol: "L_{" + index + "}",
  dimension: DIMENSIONS.LENGTH,
  unit: "m",
  statementSeries: {
    id: "measured-length-profile",
    label: "Measured length profile",
    rowLabel: "Sample",
    valueLabel: "Length",
    index
  }
});

const varsDb = {
  timeStep: {
    name: "Uniform sample interval",
    symbol: "\\Delta t",
    dimension: DIMENSIONS.TIME,
    unit: "s"
  },
  extra: {
    name: "Reference length",
    symbol: "L_r",
    dimension: DIMENSIONS.LENGTH,
    unit: "m"
  },
  L_1: seriesMeta(1),
  L_2: seriesMeta(2),
  target: {
    name: "Final length",
    symbol: "L_f",
    dimension: DIMENSIONS.LENGTH,
    unit: "m"
  }
};

function buildSeriesStatement(givens) {
  const system = {
    timeStep: 3600,
    extra: 3,
    L_1: 12,
    L_2: 14,
    target: 42,
    _u: { timeStep: "s", extra: "m", L_1: "m", L_2: "m", target: "m" },
    _displayNames: {},
    _displaySymbols: {}
  };
  return buildProblemStatement(givens, ["target"], system, varsDb, {
    title: "Statement fixture",
    noun: "measured system"
  });
}

test("ordinary problem statements remain legacy HTML strings", () => {
  const html = buildSeriesStatement(["timeStep"]);
  assert.equal(typeof html, "string");
  assert.match(html, /Uniform sample interval/);
  assert.doesNotMatch(html, /<table/);
});

test("declared variable series become one indexed table while ordinary givens stay in surrounding paragraphs", () => {
  const html = buildSeriesStatement(["timeStep", "L_2", "L_1", "extra"]);
  assert.equal(typeof html, "string");
  assert.match(html, /<caption>Measured length profile<\/caption>/);
  assert.match(html, /<th scope="col">Sample<\/th>/);
  assert.match(html, /<th scope="col">Length<\/th>/);
  const sampleOne = html.indexOf("<td>1<\/td>");
  const sampleTwo = html.indexOf("<td>2<\/td>");
  assert.ok(sampleOne >= 0 && sampleOne < sampleTwo);
  assert.match(html, /L_\{1\}/);
  assert.match(html, /12/);
  assert.ok(html.indexOf("Uniform sample interval") < html.indexOf("<table"));
  assert.ok(html.indexOf("<table") < html.indexOf("Reference length"));
  assert.ok(html.indexOf("Reference length") < html.indexOf("Determine:"));
});

test("series tables can emerge before, between, or after ordinary givens from source order", () => {
  const before = buildSeriesStatement(["L_1", "L_2", "timeStep"]);
  const middle = buildSeriesStatement(["timeStep", "L_1", "L_2", "extra"]);
  const after = buildSeriesStatement(["timeStep", "extra", "L_1", "L_2"]);

  const tableIndex = html => html.indexOf("<table");
  const ordinaryIndex = (html, text) => html.indexOf(text);

  assert.ok(tableIndex(before) < ordinaryIndex(before, "Uniform sample interval"));
  assert.ok(ordinaryIndex(middle, "Uniform sample interval") < tableIndex(middle));
  assert.ok(tableIndex(middle) < ordinaryIndex(middle, "Reference length"));
  assert.ok(ordinaryIndex(after, "Reference length") < tableIndex(after));
});

test("a lone series member stays inline instead of producing a one-row table", () => {
  const statement = buildSeriesStatement(["L_1", "timeStep"]);
  assert.equal(typeof statement, "string");
  assert.match(statement, /Length at sample 1/);
  assert.doesNotMatch(statement, /<table/);
});

test("series metadata must remain consistent within a group", () => {
  const inconsistent = {
    ...varsDb,
    L_2: {
      ...seriesMeta(2),
      statementSeries: {
        ...seriesMeta(2).statementSeries,
        valueLabel: "Distance"
      }
    }
  };
  const system = {
    L_1: 12,
    L_2: 14,
    target: 42,
    _u: { L_1: "m", L_2: "m", target: "m" }
  };
  assert.throws(() => buildProblemStatement(["L_1", "L_2"], ["target"], system, inconsistent), /inconsistent column metadata/);
});

test("Solar PV irradiance samples use the generic series-table composer", () => {
  const solarVarsDb = createSolarPvVarsDb(3);
  const system = {
    G_1: 0.1,
    G_2: 0.45,
    G_3: 0.72,
    eta_yield: 0.16,
    _u: {
      G_1: "kW/m^2",
      G_2: "kW/m^2",
      G_3: "kW/m^2",
      eta_yield: "dimless"
    },
    _displayNames: {},
    _displaySymbols: {}
  };
  const html = buildProblemStatement(
    ["G_1", "G_2", "G_3"],
    ["eta_yield"],
    system,
    solarVarsDb,
    { title: "Solar Photovoltaic Powerplant", noun: "grid-connected solar array" }
  );

  assert.equal(typeof html, "string");
  assert.match(html, /<caption>Plane-of-array irradiance profile<\/caption>/);
  assert.match(html, /<td>1<\/td>[\s\S]*<td>2<\/td>[\s\S]*<td>3<\/td>/);
  assert.match(html, /G_\{1\}/);
  assert.match(html, /kW/);
  assert.match(html, /Determine:/);
});

test("series indexes must be complete, numeric, and unique", () => {
  const missingIndex = {
    ...varsDb,
    L_2: {
      ...seriesMeta(2),
      statementSeries: { ...seriesMeta(2).statementSeries, index: undefined }
    }
  };
  const duplicateIndex = {
    ...varsDb,
    L_2: {
      ...seriesMeta(2),
      statementSeries: { ...seriesMeta(2).statementSeries, index: 1 }
    }
  };
  const system = {
    L_1: 12,
    L_2: 14,
    target: 42,
    _u: { L_1: "m", L_2: "m", target: "m" }
  };

  assert.throws(
    () => buildProblemStatement(["L_1", "L_2"], ["target"], system, missingIndex),
    /numeric index for every member/
  );
  assert.throws(
    () => buildProblemStatement(["L_1", "L_2"], ["target"], system, duplicateIndex),
    /duplicate indexes/
  );
});

test("topic statement builders can place generic table blocks at arbitrary positions", () => {
  const document = createProblemStatementDocument([
    statementParagraph("Opening context."),
    statementTable({
      caption: "Inserted before the conclusion",
      columns: [{ label: "Input" }, { label: "Value" }],
      rows: [[{ text: "A" }, { text: "10" }]]
    }),
    statementParagraph("Closing context.")
  ]);
  const html = buildProblemStatement([], [], {}, {}, {
    title: "Custom statement",
    statementBuilder: () => document
  });

  assert.equal(typeof html, "string");
  assert.ok(html.indexOf("Opening context.") < html.indexOf("<table"));
  assert.ok(html.indexOf("<table") < html.indexOf("Closing context."));
});

test("new statement block types can be registered without changing topic or view code", () => {
  registerProblemStatementBlockRenderer("test-note", block =>
    `<aside class="test-note">${String(block.text || "")}</aside>`
  );
  const statement = createProblemStatementDocument([
    { type: "test-note", text: "Extensible block" }
  ]);
  assert.match(renderProblemStatementDocument(statement), /<aside class="test-note">Extensible block<\/aside>/);
});
