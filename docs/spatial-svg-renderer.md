# Spatial SVG renderer — Phase 5

**Status:** Production renderer for the recursive generated-problem spatial path on `main`. It consumes validated semantic projections and layout results; see [Spatial Models](spatial-models.md) for the canonical current consumer inventory.

**Parent plan:** [Recursive, domain-neutral spatial diagram platform](https://github.com/Afthen/bsme-reviewer/issues/268)  
**Phase workstream:** [#279 — SVG renderer boundary](https://github.com/Afthen/bsme-reviewer/issues/279)  
**Composition:** [Spatial Composition](spatial-composition.md)  
**Domain semantics:** [Spatial Domain Semantics](spatial-domain-semantics.md)  
**Layout:** [Spatial Layout Strategies](spatial-layout-strategies.md)  
**Vertical slices:** [Spatial Vertical Slices](spatial-vertical-slices.md)

## 1. One-way renderer boundary

The renderer consumes only:

- a domain-validated semantic projection;
- the corresponding validated layout result;
- accessible title and description text;
- optional presentation labels and a caption.

It does not import topic systems, domain adapters, composition, unit conversion, constraint solvers, or the legacy `spatial_model.js` contract. It does not infer missing geometry, repair constraints, alter topology, rescale physical dimensions independently, or fall back to the legacy renderer.

The public core validators `validateSpatialProjection` and `validateSpatialLayoutResult` validate the handoff shape, identity, placement completeness, topology preservation, finite route coordinates, and declared route completeness. They do not replace the domain adapter's independent engineering validation.

The pure `createSpatialSvgRenderPlan(input)` operation creates a deterministic, DOM-independent rendering plan. `renderSpatialSvg(input, { document })` turns that plan into an accessible `figure` and SVG DOM tree. The DOM boundary writes untrusted labels through `textContent`; it does not parse or inject markup.

## 2. Supported projection geometry

The first renderer boundary is intentionally bounded to the Phase 4 vertical slices:

| Geometry | Meaning | Rendering |
|---|---|---|
| `circle` | Domain-owned physical circle with finite center/radius | SVG circle with unchanged radius |
| `point` | Domain-owned point in its declared representation | Presentation marker whose radius is relative to the view extent |
| `rectangle` | Layout-owned schematic node bounds | SVG rounded rectangle |
| `polyline` | Ordered domain-declared path, including a state/process curve | SVG polyline preserving the declared point order |
| `line` | Explicit state/process segment | SVG line preserving its endpoints |
| `arrow` | Explicit directed process or axis primitive | SVG line with an arrowhead |
| Routed edge | Layout-owned ordered route points | SVG polyline; directed schematic routes receive arrowheads |

Physical relation edges are drawn between the supplied circle centers; no center distance, radius, or contact relationship is solved by the renderer. Unknown geometry and unsupported physical edge endpoint kinds fail explicitly.

The renderer requires an explicit `projection.frame.yDirection`:
- `up` for physical Cartesian geometry; SVG coordinates are reflected vertically as a coordinate-system conversion only.
- `down` for top-down schematic layouts; routed coordinates are passed through.

The SVG viewBox uses one uniform world-coordinate transform and `preserveAspectRatio="xMidYMid meet"`. It never applies independent horizontal and vertical scale factors. The physical circle radius remains unchanged in the render plan.

### Stroke and marker scaling

Geometry coordinates are representation-owned and may span very different magnitudes: a physical assembly can use hundreds of millimetres, while a normalized state plot can use coordinates near 0–1. Stroke thickness is presentation, not domain geometry, so every stroked SVG primitive and text halo uses `vector-effect="non-scaling-stroke"`; its visible width remains in screen pixels rather than expanding with the coordinate transform. Arrow markers use `markerUnits="userSpaceOnUse"` and a size derived from the render viewBox, keeping arrowheads proportional to the rendered figure instead of multiplying their size by a world-coordinate stroke width. This prevents normalized state plots from having axes, curves, points, labels, or markers obscure one another while preserving the declared geometry and uniform viewBox transform.

## 3. Presentation labels and annotations

Node labels may be supplied in `nodeLabels`, keyed by projection node ID; a projection node's optional `label` is the fallback, then its stable ID. Edge labels may be supplied in `edgeLabels`. All label values are plain text.

Optional projection annotations are presentation records:
- `{ id, kind: "label", text, position, anchor?, offset?, fontSize?, leaderFrom? }`
- `{ id, kind: "dimension", from, to, offset?, label }`

Annotations do not alter domain entities, physical geometry, layout placements, or topology. Dimension endpoints must be distinct finite points. Leaders and dimension extension lines are presentation-only.

The renderer estimates label boxes deterministically and returns warnings such as `label-overlap` and `label-outside-view`. It does not silently suppress a label to make the diagram appear clean. The caller may present diagnostics or improve its declared annotation placement; it may not mutate the source engineering model.

## 4. Accessibility, identity, and responsive behavior

Each result is a semantic `figure` containing an SVG with `role="img"`, a title, description, and an `aria-labelledby` relationship. An optional caption is emitted as `figcaption`. Text uses text nodes, and only finite numeric geometry reaches SVG attributes.

SVG IDs combine the projection identity, local semantic IDs, and a per-render instance sequence. Repeated renders of the same projection in one document therefore remain collision-free without requiring callers to invent semantic projection IDs. The sequence is deterministic for a fixed render order. The SVG viewBox and preserve-aspect-ratio contract keep physical proportions intact at different viewport widths.

## 5. Verification and migration boundary

- `test/spatial_svg_renderer_test.js` covers public validation, physical circle/point geometry, schematic nodes/routes, identity/topology mismatch rejection, unsupported geometry, axis semantics, annotation collisions, leader/dimension annotations, DOM text safety, accessible metadata, stable IDs, and immutability.
- `test/spatial_renderer_visual.html` and `scripts/browser/verify_spatial_visual.js` exercise both Phase 4 slices at desktop, mobile, and narrow-mobile widths.
- `Spatial Diagram Visual Verification` captures and uploads rendered artifacts. The existing legacy fixture and generated-problem app-path checks remain in place.
- `Browser Performance Baseline` remains required because the new renderer and core validation boundary are browser-facing.
- The recursive renderer is used by the current generated-problem spatial consumers listed in [Spatial Models](spatial-models.md). The list is maintained only in that canonical inventory; this renderer guide does not duplicate a second consumer registry. The flat legacy renderer remains only for saved version-2 session compatibility and migration-era comparison tests.

## 6. Explicit limitations

This renderer does not claim arbitrary primitive support, text shaping/line wrapping, automatic annotation placement optimization, cyclic graph layout, general dimension solving, 3D, or alternative output backends. Unsupported geometry and malformed projections fail explicitly. SVG is a terminal presentation output, never an engineering source of truth.


## 7. SVG-native evidence atlas

The [SVG-native spatial evidence atlas](spatial-svg-atlas.md) is a separate terminal evidence compositor. It accepts existing accessible SVG roots and arranges them as nested SVG viewports; it does not author geometry or feed back into projection/layout. Source viewBoxes and physical proportions remain intact, local IDs and references are namespaced, and each entry remains addressable through the manifest.

The renderer declares `data-spatial-style-contract="presentation-attributes"` and emits visible styling as SVG presentation attributes so a serialized source remains styled without the browser fixture's page stylesheet. Atlas inputs with document-level stylesheet dependencies are outside the contract. The atlas replaces only root viewport-sizing declarations; source visual styles must not be hidden in root style rules.

The atlas has explicit page and source complexity budgets and rejects active content, external resources, invalid references, and inaccessible sources. Its current evidence workflow generates SVG and JSON files, but the existing Actions upload allowlist retains PNGs only; vector artifact retention remains approval-gated and must not be claimed until verified.


## Domain extension example

The open-belt-drive example in [Spatial Extension Guide](spatial-extension-guide.md) passes a new domain projection and its physical-preservation layout to the existing generic render-plan API. The renderer remains domain-agnostic; the example intentionally does not render belt wrap geometry or contact angles.
