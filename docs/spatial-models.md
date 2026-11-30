# Spatial Models

## Purpose

Engineering diagrams must communicate the same physical relationships as the generated problem. The diagram is a projection of the physical state, not an independent illustration.

The source of truth is a high-level spatial model in engineering world coordinates. SVG is generated only at the final presentation boundary. Editing SVG strings to repair geometry is an architectural error; repair the model, constraints, projection, or label layout instead.

## Model contract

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

1. Topic adapters read the already-resolved generated physical state.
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

The bearing and load glyphs are conventional symbols, not dimensionally scaled. The span and dimension locations are proportional to the supplied lengths.

### External spur-gear pitch mesh

The spur-gear topic creates two external pitch circles from the randomized gear system:

- Pitch radii are (r_1 = D_{P1}/2) and (r_2 = D_{P2}/2).
- Center distance is (C = r_1 + r_2).
- The pitch point lies on the line of centers and is tangent to both pitch circles.

The diagram intentionally omits involute tooth profiles. It must be captioned as a pitch-circle schematic, not presented as a complete tooth-contact drawing.

### Thick-walled cylinder radial section

The Lamé thick-walled cylinder topic creates a concentric radial cross-section from the resolved system:

- Inner radius is r_i and outer radius is r_o.
- Radial wall thickness is t = r_o - r_i.
- Both circles share one center point, so concentricity is structural rather than inferred from SVG.
- The inner bore, wall annulus, and radius/thickness dimensions are all projected at the same physical scale.

The model shows only the radial cross-section. Vessel length and end closures are explicitly excluded from the diagram.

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

A spatial feature is not complete until the actual browser-rendered result has been inspected at desktop and mobile sizes.

- [ ] Physical point locations and dimensions match the generated system.
- [ ] Declared geometric constraints hold within explicit tolerances.
- [ ] Circles, angles, parallel/perpendicular relationships, and relative proportions are not distorted.
- [ ] Polygons are topologically valid; no unintended intersections or impossible shapes appear.
- [ ] Labels do not overlap each other or obscure critical geometry.
- [ ] No label or geometry is clipped by the viewport.
- [ ] Text and dimension markers remain legible on mobile.
- [ ] No horizontal page overflow occurs.
- [ ] Any non-scale symbol or omitted geometry is explicitly identified in the caption.
- [ ] Desktop and mobile screenshots have been reviewed; automated screenshot assertions alone do not replace visual inspection.
- [ ] Adversarial geometry cases have been attempted, failures fixed at the invariant boundary, and regression fixtures added.
- [ ] Remaining untested geometry/renderer risks are documented.

The browser visual regression workflow is `.github/workflows/spatial-visual.yml`; its screenshot artifacts are the review evidence. Tests live in `test/spatial_model_test.js` and `test/spatial_visual.html`.
