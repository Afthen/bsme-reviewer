# Spatial Models

Generated-problem topics have one active spatial path: recursive composition → domain projection → capability-selected layout → SVG renderer, described in [Spatial Composition](spatial-composition.md) and [Spatial Domain Semantics](spatial-domain-semantics.md). The current inventory covers all 66 registry-backed topic manifests: 14 expose spatial consumers, all 14 select `createSpatialView`, and none register `createSpatialModel`. New generated-problem adapters must use the recursive path; `problem_gen.js` rejects legacy flat-model registration. The flat `spatial_model.js` / `renderSpatialModel` path remains only to display previously saved version-2 sessions and to preserve migration-era comparison tests; it is not a second source for new generated problems. No silent fallback or parallel hand-authored SVG source is permitted.

## Purpose

Engineering diagrams must communicate the same relationships as the generated problem. A physical diagram is a projection of physical state; a schematic is a projection of domain topology and declared presentation geometry. Neither is an independent illustration.

Physical models use engineering world coordinates. Recursive schematic models use typed component composition and an explicit diagram frame. In both paths, SVG is generated only at the final presentation boundary. Editing SVG strings to repair geometry is an architectural error; repair the model, constraints, projection, layout strategy, or label placement instead.

## Recursive Control Engineering MCQ schematics

The Control Engineering MCQ banks use the recursive composition path. Their bank-local diagram JSON files are the sole diagram source of truth; each contains component definitions and body entities, typed input/output ports, root instances/transforms, semantic relationships, typed connections, and explicit presentation routes. The domain adapter derives a validated schematic projection from the resolved composition and selects `createDeclaredSchematicStrategy`, which preserves declared geometry/routes and explicitly supports cyclic topology. The terminal renderer generates accessible SVG for the shared MCQ Study, Exam, and Summary review surfaces.

These are schematic diagrams, not physical-scale models. Their component positions and routes are explicit presentation geometry; they do not assert equipment dimensions or physical coordinates. The 27 legacy SVG comparison assets were removed after exact-head browser visual acceptance; question data references only recursive models. Source PDF page attribution and question IDs remain in each model's provenance record.

## Physical model contract

A spatial model declares:

- A stable model ID and human-readable title/description.
- A Cartesian coordinate system with a named engineering unit and y-axis direction.
- Explicit point entities and referenced geometric entities.
- Constraints that encode the relationships the drawing must preserve.
- An optional caption explaining schematic conventions and omitted physical detail.

Supported entity types are points, segments, arrows, polygons, circles, dimensions, and labels. Entities refer to points by stable IDs; they do not duplicate coordinates as unrelated SVG attributes.

Supported constraints include horizontal and vertical alignment, coincidence, distance, x-ordering, explicit offsets, parallelism, and perpendicularity. The propagation solver handles directly determined coordinate relationships (coincidence/alignment, offsets, and directed distances). It deliberately does not guess free coordinates or pretend to solve arbitrary nonlinear constraint systems. Contradictory or underdetermined inputs fail.

Polygons must have nonzero area and cannot self-intersect. All visible references and dimensions must be finite and valid.

## Coordinate and unit rules

1. Topic adapters read the already-resolved generated problem state. The generator resolves the selected solution path; fields outside that path may retain their canonical source values or independently selected givens. A diagram adapter must validate only the state relationships it actually depends on and must not require unrelated equations to be globally re-solved. Keep full independent domain oracles as separate canonical-system tests rather than making ordinary rendering fail on unrelated partial-state differences.
2. Convert all geometry into one declared world unit at the adapter boundary.
3. Construct positions and dimensions from physical values and declared relationships.
4. Validate constraints before rendering.
5. Project world coordinates with a single uniform scale factor. Never stretch x and y independently to fill a viewport.
6. Keep annotation placement in presentation space where appropriate; annotation offsets must not alter the physical geometry.

Do not mix display-unit magnitudes in one geometric model. For example, a mixed-unit problem must first normalize its geometric dimensions to one canonical length unit.

## Current topic adapters

### Simply supported shaft span

The shaft rigidity/deflection topic creates a planar beam span with bearing points A and B and a transverse load at P. Its horizontal distances are derived from the resolved state:

- A to P = (a)
- P to B = (b)
- A to B = (L)
- Constraint: (L = a + b)

The production adapter builds a recursive component composition and uses `createPhysicalSpatialView`; the topic exposes only `createSpatialView`, with no parallel flat-model fallback. The bearing and load glyphs are conventional symbols, not dimensionally scaled. The span and dimension locations are proportional to the supplied lengths. SI, US, and mixed-unit dimensions are normalized independently to millimetres before geometry is projected.

### External spur-gear pitch mesh

The spur-gear topic creates two external pitch circles from the randomized gear system:

- Pitch radii are (r_1 = D_{P1}/2) and (r_2 = D_{P2}/2).
- Center distance is (C = r_1 + r_2).
- The pitch point lies on the line of centers and is tangent to both pitch circles.

The diagram intentionally omits involute tooth profiles. It must be captioned as a pitch-circle schematic, not presented as a complete tooth-contact drawing.

### Straight bevel-gear pitch-cone axial section

The straight bevel-gear adapter represents a right-angle intersecting-shaft pair in a true 2D axial section:

- Both pitch cones share a common apex and rolling generator.
- The shaft axes are perpendicular, and the pinion/gear pitch-cone angles satisfy `δ₁ + δ₂ = 90°`.
- Outer cone distance is checked independently from both outer pitch diameters: `R = D₁/(2 sin δ₁) = D₂/(2 sin δ₂)`.
- Face width is shown along the common cone generator and constrained by the topic's generated `b ≤ R/3` and module-based limit.
- The production adapter builds a recursive component composition and uses `createPhysicalSpatialView`; the topic exposes only `createSpatialView`, with no parallel flat-model fallback. The drawing is an axial-section pitch-cone schematic, not a 3D solid or tooth-contact rendering; tooth profiles, bearings, shafts, and end geometry are explicitly omitted.

### Thick-walled cylinder radial section

The Lamé thick-walled cylinder topic creates a concentric radial cross-section from the resolved system:

- Inner radius is r_i and outer radius is r_o.
- Radial wall thickness is t = r_o - r_i.
- Both circles share one center point, so concentricity is structural rather than inferred from SVG.
- The inner bore, wall annulus, and radius/thickness dimensions are all projected at the same physical scale.

The model shows only the radial cross-section. Vessel length and end closures are explicitly excluded from the diagram.

### Powerplant process and cycle schematics

Migrated Powerplant process adapters (Boiler, Open Feedwater Heater, Closed Feedwater Heater, Combustion, Plant Energy Balance, Chimney, shared Ideal/Actual Brayton, and Wind) use recursive typed-port compositions and explicit routed projections. No topic-specific flat-model adapter remains in `diagram.js`; the dead legacy topic files and unused exports were removed after the full audit identified them. The generic `spatial_model.js` / `renderSpatialModel` path remains only for previously saved version-2 sessions, with a synthetic compatibility fixture in `test/spatial_visual.html`. New topic diagrams use the recursive `createSpatialView` contract. Schematic process coordinates remain explicitly `process-layout`; stream widths, equipment proportions, and component positions are not physical dimensions.

- **Boiler process flow:** fuel and combustion air enter the furnace; feedwater enters the heat-transfer section; steam and flue gas leave through distinct paths. The schematic does not claim to show internal boiler passes, pressure boundaries, or controls.
- **Ideal/Actual Brayton plant:** both topics share one recursive typed-port topology: air passes through compressor and combustor to the turbine, fuel enters the combustor, exhaust leaves the turbine, and a common undirected shaft couples turbine output to compressor input while a separate directed edge represents net shaft-power export. The topology is shared; ideal/actual efficiencies and burner pressure loss remain in the respective canonical thermodynamic systems. It is not a T–s plot.
- **Ideal Diesel cycle T–v plot:** state coordinates are generated from the ideal-cycle relations. All absolute temperatures are normalized to kelvin before applying isentropic temperature-volume relations; sampled °C/°F values must never be used directly in absolute-temperature ratios. The generated-problem adapter now uses recursive `state-plot` composition and the declared-coordinate-preservation strategy. Its compression/expansion curves, heat-addition/rejection legs, direction arrows, axes, four state markers, and cycle-continuity relationships are separate semantic components. Layout does not rescale the declared plot coordinates.
- **Open feedwater heater:** extraction steam and feedwater enter a direct-contact mixer and leave as one mixed stream. The two inlet mass rates and outlet rate are taken from the same generated system.
- **Closed feedwater heater:** extraction steam and feedwater follow separate paths across a heat-transfer surface. The schematic must not depict direct mixing.
- **Combustion:** the recursive `combustion-process-flow-projection` models fuel and actual air entering a C–H–O–S combustor and wet flue-gas products leaving by species. Its independent oracle checks oxygen demand, air supply, elemental product flows, total molar flows, mass closure, and wet-basis mole fractions. The four-node/three-edge drawing is schematic topology, not scale geometry; wet-basis composition must not be confused with dry-basis fractions.
- **Plant energy balance:** fuel energy input is balanced against gross generation and the stated heat exits at the chosen boundary. Auxiliary power is subtracted from gross generation to obtain net export; it is not counted a second time as an additional boundary loss.
- **Natural-draft chimney:** hot flue gas rises through the stack; ambient-air and flue-gas density difference drives draft, while flow resistance reduces available draft. The chimney dimensions are labeled from the generated system, but the stack glyph is not to scale.
- **Wind turbine:** the recursive composition preserves three distinct directional wind-stream ports entering separate points on the rotor's upstream circumference. The rotor disc is separate from the nacelle; a low-speed shaft connects the rotor hub to the drivetrain, a directed mechanical transfer connects drivetrain to generator, and electrical export leaves the generator for the grid. Drivetrain and generator labels sit above their equipment glyphs. Wind speed, rotor diameter, and electrical output in the caption come from the generated system; all equipment proportions are schematic. The model must not merge the three inlets at one blade/hub point or omit the rotor-to-drivetrain shaft.

These adapters must read the generated topic system rather than invent independent illustrative flow values. A schematic may omit construction detail, but its caption must identify that omission and the physical boundary it represents.

## Independent extensibility proof — open-belt drive

The Phase 8 proof in `src/spatial_extensions/open_belt_drive.js` adds a new `mechanical.open-belt-drive` domain without changing shared composition, projection, layout, or renderer dispatch. It reuses one pulley definition for two parameterized instances, connects their public flexible-belt ports, validates rigid poses and center distance, and computes an independent approximate pitch length from primary diameters and center distance. The renderer receives a physical-geometry projection through the existing physical-preservation strategy.

The proof intentionally shows pitch circles and their center-distance relationship only. It does not draw belt wrap geometry or claim contact-angle, belt elasticity, slip, tension, or dynamic behavior. The approximation is not a substitute for a belt-path/contact solution. Positive, infeasible, malformed, and altered-transform cases are tested in `test/spatial_extension_proof_test.js`; responsive output is included in the renderer visual fixture.

## Rendering contract

The renderer:
- Uses the spatial model and projection API; it does not infer physical constraints from SVG.
- Preserves aspect ratio and uses accessible SVG title/description text.
- Uses responsive viewport dimensions so labels remain readable on narrow screens.
- Places labels with collision avoidance and exposes unresolved overlap warnings for tests.
- Uses semantic styles for beams, supports, loads, dimensions, centerlines, and pitch circles.
- Keeps notes/captions visible so symbolic conventions are not mistaken for true dimensions.

## Adversarial geometry verification

Do not test only the curated shaft, gear, and cylinder examples. Deliberately attack the spatial contract with:

- Zero, negative, near-zero, extremely large, and non-finite dimensions/coordinates.
- Missing, duplicated, dangling, or cyclic references; invalid entity types; empty and degenerate scenes.
- Contradictory, redundant, reordered, and underdetermined constraints, including constraints that become contradictory only after propagation.
- Reversed point order, mirrored layouts, near-tangent circles, coincident circles, tiny/huge radius ratios, and nearly degenerate polygons.
- SI/US conversion boundaries, mixed-unit source values, floating-point precision limits, and scale extremes.
- Dense labels, long localized text, narrow/tall/wide viewports, high device-pixel ratios, and content near every viewport edge.
- Deterministic repeatability across seeds and invariance under translation, rotation, reflection, and uniform scaling where the model contract says those transformations should preserve relationships.

Use independent geometric calculations and metamorphic tests rather than only asserting values returned by the same propagation/projection implementation. Preserve every discovered counterexample as a regression fixture. Record tested attack classes and remaining blind spots; passing the normal fixture set alone is not sufficient evidence of robustness.

## Visual acceptance checklist

A spatial feature is not complete until both its isolated fixture and the real application workflow have been rendered and visually inspected at desktop and mobile sizes. The app-level check must generate/load the diagram through the normal problem-generation and rendering path; do not substitute a fixture mounted outside the app.

- [ ] Physical point locations and dimensions match the generated system.
- [ ] Declared geometric constraints hold within explicit tolerances.
- [ ] Circles, angles, parallel/perpendicular relationships, and relative proportions are not distorted.
- [ ] Polygons are topologically valid; no unintended intersections or impossible shapes appear.
- [ ] Labels do not overlap each other or obscure critical geometry.
- [ ] No label or geometry is clipped by the viewport.
- [ ] Text and dimension markers remain legible on mobile.
- [ ] No horizontal page overflow occurs.
- [ ] Any non-scale symbol or omitted geometry is explicitly identified in the caption.
- [ ] Desktop and mobile screenshots from the isolated fixture have been reviewed.
- [ ] Desktop and mobile screenshots from the actual app workflow have been reviewed after generating/loading representative and adversarial problems through the normal application path.
- [ ] App screenshots show the intended live state—not stale, fallback, or fixture-only content—and the visible output has been inspected directly; automated screenshot assertions alone do not replace visual inspection.
- [ ] Adversarial geometry cases have been attempted, failures fixed at the invariant boundary, and regression fixtures added.
- [ ] Remaining untested geometry/renderer risks are documented.

The browser visual regression workflow is `.github/workflows/spatial-visual.yml`; its screenshot artifacts are the review evidence. Tests live in `test/spatial_model_test.js` and `test/spatial_visual.html`.


## CI-014 adversarial verification record

The current adversarial regression set attacks these failure classes:

- **Input structure:** empty scenes, duplicate identifiers, dangling point references, cyclic object graphs, malformed constraint containers, invalid entity types, non-finite coordinates, invalid tolerances, zero-length primitives, and negative circle radii.
- **Constraint integrity:** underdetermined systems, contradictions exposed only after propagation, redundant and reordered constraints, directed-distance angle mismatch, zero-length parallel/perpendicular directions, and axis-specific tolerances at very large unrelated coordinate spans.
- **Numeric scale:** tiny geometry (down to 1e-12 model units), large finite geometry (through 1e150), finite-input/derived-bound overflow rejection (including 1e308-scale circle, rectangle, polyline, and transformed-radius cases), mixed-unit shaft dimensions, SI/US gear and vessel dimensions, near-tangent and coincident circles, and a 1e24 circle-radius ratio.
- **Topology:** reversed polygon winding, non-adjacent edge touches, collinear overlaps, self-intersections, near-degenerate polygons, thin large-span polygons, and translated polygons.
- **Metamorphic invariants:** translation, rotation, reflection, and uniform scaling preserve independently calculated distances/areas and normalized projections. Seeded spur-gear generation repeats exactly for seeds 1, 2, 7, 42, and 2026.
- **Rendered output:** nine fixture scenes include multilingual CJK/Arabic/Latin labels at frame edges and forced label collisions with visible leaders. Browser checks cover 320×720 and 390×844 at DPR 2, 768×1024, 900×500, 1440×1000, and 2560×1440. Real generated-problem views are checked at desktop/mobile for shaft span, spur gears, straight bevel gears, and thick-walled cylinders. Assertions inspect actual browser text boxes, clipping, SVG marker-ID uniqueness, opaque default polygon fills, and horizontal overflow—not just SVG source strings.

### Remaining blind spots

- The engine is intentionally 2D and supports deterministic propagation of explicit constraints, not a general nonlinear/geometric solver. Underdetermined systems fail instead of being guessed.
- Generic intersection/collision detection is not implemented for every primitive pair. Topic adapters must state and validate relationships such as gear pitch-circle tangency; polygon self-intersection is checked separately.
- Text-width estimation is an approximation. Browser-level overlap and clipping checks cover selected CJK, Arabic, and Latin samples, not every script, font fallback, or shaping engine.
- The viewport suite is representative rather than exhaustive. It does not cover every browser, device-pixel ratio, zoom level, or operating-system font configuration.
- Arithmetic beyond the finite floating-point envelope is rejected explicitly; arbitrary-precision geometry is not supported.


## SVG-native evidence and extension boundary

The [SVG evidence atlas](spatial-svg-atlas.md) composes completed renderer outputs only; it preserves source viewBoxes and identities and does not become an engineering model. The [Spatial Extension Guide](spatial-extension-guide.md) records the minimal extension workflow and the executable open-belt-drive example. The example's belt length is an approximate pitch-length relation and its drawing intentionally omits belt wrap/contact geometry; it does not establish a general belt-contact solver.
