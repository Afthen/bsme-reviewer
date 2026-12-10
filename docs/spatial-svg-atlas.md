# SVG-native spatial evidence atlas — Phase 7

**Status:** Implemented as a terminal verification/evidence compositor. It is not a production diagram renderer, a domain model, or a source of engineering truth.

**Historical platform origin:** [#267](https://github.com/Afthen/bsme-reviewer/issues/267)  
**Phase workstream:** [#281 — Adversarial verification and spatial platform robustness](https://github.com/Afthen/bsme-reviewer/issues/281)  
**Implementation task:** [#287 — SVG-native multiscale evidence atlas](https://github.com/Afthen/bsme-reviewer/issues/287)  
**Implementation delivery:** PR [#314](https://github.com/Afthen/bsme-reviewer/pull/314) is complete and merged; it is historical provenance, not an active candidate. The current runtime contract is [Spatial Models](spatial-models.md) and [Spatial SVG Renderer](spatial-svg-renderer.md). Historical preflight [#288](https://github.com/Afthen/bsme-reviewer/pull/288) is superseded.

## 1. Purpose and boundary

The atlas composes already-rendered, independently meaningful SVG diagrams into deterministic vector pages. It replaces the need to flatten many diagram captures into one enormous raster contact sheet when the verification question is about spatial relationships across diagrams.

The pipeline remains one-way:

`validated domain state → semantic projection → layout → SVG renderer → evidence atlas`

The atlas is the final evidence arrangement only. It does not:
- author diagram geometry or infer engineering meaning from SVG paths;
- modify source viewBoxes, physical dimensions, topology, labels, or domain constraints;
- become input to layout, solvers, topic systems, or problem generation;
- replace browser screenshots or human visual inspection;
- guarantee that a single enormous vector document is cheap to render or inspect.

A page overview provides global context. Each source diagram remains a nested, addressable SVG with its own viewBox, title, description, IDs, and geometry. The manifest maps source identity to its atlas viewport so a reviewer can select a source region without rerendering or raster-cropping it.

## 2. API

`composeSpatialSvgAtlas({ atlasId, diagrams, document, layout, limits })` returns `{ manifest, pages }`.

Each diagram entry is:

- `id`: stable, unique source identity;
- `title`: plain-text atlas heading;
- `svg`: an existing SVG root element;
- `order` (optional): finite ordering key; ties are broken by stable ID;
- `metadata` (optional): finite, acyclic JSON data supplied by the validated projection/render plan.

The atlas never parses arbitrary SVG path data to reconstruct semantic metadata. Component paths, entity IDs, relation IDs, annotations, and diagnostics may be passed only when they are already present in a trusted upstream projection or render plan.

Example:

```js
const { manifest, pages } = composeSpatialSvgAtlas({
  atlasId: "spatial-review",
  diagrams: [
    {
      id: "spur-gear-pitch-mesh",
      title: "Physical — external spur-gear pitch mesh",
      order: 10,
      svg: gearSvg,
      metadata: {
        projectionId: "spur-gear-pitch-projection",
        semanticClass: "physical-geometry",
        nodeIds: ["pinion", "gear", "pitch-point"]
      }
    },
    {
      id: "open-feedwater-heater",
      title: "Schematic — direct-contact open feedwater heater",
      order: 20,
      svg: heaterSvg,
      metadata: {
        projectionId: "open-feedwater-heater-flow",
        semanticClass: "schematic-topology"
      }
    }
  ],
  layout: {
    columns: 2,
    cellWidth: 600,
    cellHeight: 380,
    titleHeight: 48,
    titleFontSize: 16,
    gap: 20,
    padding: 16
  },
  limits: {
    maxEntriesPerPage: 8,
    maxTotalEntries: 128,
    maxDimension: 2400,
    maxArea: 4000000,
    maxSourceElements: 20000,
    maxTotalSourceElements: 100000,
    maxSourceDepth: 256,
    maxMetadataChars: 50000,
    maxSourceTextChars: 200000
  }
});

for (const page of pages) document.body.append(page.svg);
```

The caller supplies explicit layout and resource budgets for page dimensions/area, entries per page and in total, source elements per diagram and in total, nesting depth, metadata, and text. The compositor partitions pages rather than silently truncating entries. An impossible one-cell budget is a stable error.

## 3. Source SVG contract

Each source must be a standalone, accessible SVG projection with:

- an explicit finite positive `viewBox`;
- `role="img"`;
- non-empty `title` and `desc` elements;
- `aria-labelledby` referencing both the title and description IDs;
- `data-spatial-style-contract="presentation-attributes"`.

The style-contract attribute is a producer declaration: visible styling must be carried by SVG presentation attributes or inline declarations, not by document-level stylesheets. The root `style` attribute may contain only viewport-layout declarations (`display`, `width`, `height`, `aspect-ratio`), because the atlas replaces those sizing declarations. Child inline styles and presentation attributes are preserved. Source producers must test that their exported SVG remains styled without the surrounding page stylesheet.

The atlas explicitly rejects:
- active content and animation (`script`, animation elements, event-handler attributes);
- `foreignObject`, embedded media, external image resources, and stylesheet elements;
- external `href`, `xlink:href`, or `url(...)` resources;
- `xml:base`, duplicate/empty IDs, unresolved local references, and malformed accessibility references;
- missing style-scope declarations and root visual styles that would be discarded.

Supported local fragment references (`href="#id"`, ARIA ID references, and `url(#id)`) are validated against the source diagram and rewritten into a page-unique namespace. This prevents collisions when multiple diagrams use the same local IDs.

## 4. Geometry, manifest, and selection

Every source is nested as an SVG viewport, not converted into a path image or raster. The original source `viewBox` is preserved and `preserveAspectRatio="xMidYMid meet"` prevents independent horizontal/vertical stretching. Atlas placement changes only the outer evidence viewport.

The version-1 manifest contains:
- atlas identity, total entry count, page count, layout, and limits;
- each page's index, dimensions, viewBox, and entries;
- each entry's stable identity, title/order, original source viewBox, atlas viewport, source element/ID/text counts, generated ID prefix, and declared metadata.

An entry can be selected directly from the page SVG by its `data-spatial-atlas-source` attribute. The manifest's `atlasViewport` gives its position in the outer page; `sourceViewBox` retains the source coordinate frame. A selected nested SVG can be cloned or serialized independently without regenerating its source projection.

This first version provides page overviews and per-diagram addressability. It does not yet generate arbitrary subregion tiles or supply a dedicated pan/zoom UI. Reviewers can inspect the nested source SVG at its own viewBox or use the browser's SVG zoom behavior.

## 5. Verification and evidence

- `test/spatial_svg_atlas_test.js` covers deterministic ordering, multi-page partitioning, source immutability, viewBox preservation, ID namespacing/reference rewriting, accessibility, external-resource rejection, unsupported active content, malformed input, metadata limits, source depth/element/text budgets, extreme aspect ratios, hostile title text, and impossible layout budgets.
- `test/spatial_svg_renderer_test.js` asserts that the upstream renderer emits portable presentation-attribute styling.
- `test/spatial_renderer_visual.html` composes five independently rendered sources: spur-gear physical geometry, open-feedwater schematic topology, open-belt extension proof, shared Brayton process schematic, and Wind energy-conversion schematic.
- `scripts/verify_spatial_visual.js` checks page IDs/references and manifest consistency, captures desktop/mobile/narrow-mobile raster derivatives, and writes an SVG page plus JSON manifest under `artifacts/`. The exact current candidate visual artifact was manually inspected at desktop/mobile/narrow-mobile; the five diagrams remain separately rendered in the real application visual matrix.

The current workflow upload allowlist retains `artifacts/*.png` only. The generated `.svg` and `.json` are produced in the runner but are not retained as downloadable workflow artifacts until the workflow allowlist is explicitly approved and updated. Do not describe those vector files as uploaded artifacts before that change is authorized and verified.

Raster screenshots remain useful for browser composition, responsive behavior, clipping, and typography. The SVG page and manifest preserve vector detail and source identity. Neither format bypasses model/context limits: large atlases must be partitioned under the declared budgets, and inspection should be risk-based rather than treating one enormous file as proof of every diagram.
