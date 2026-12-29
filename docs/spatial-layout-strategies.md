# Spatial layout strategies — Phase 3

**Status:** Production capability-selected strategy boundary for recursive spatial adapters. The module remains renderer-independent; domain projections select a compatible strategy, which resolves presentation-only layout while preserving declared physical/state-plot invariants.

**Parent plan:** [Recursive, domain-neutral spatial diagram platform](https://github.com/Afthen/bsme-reviewer/issues/268)  
**Phase workstream:** [#275 — Domain-aware layout strategy architecture](https://github.com/Afthen/bsme-reviewer/issues/275)  
**Composition:** [Spatial Composition](spatial-composition.md)  
**Domain semantics:** [Spatial Domain Semantics](spatial-domain-semantics.md)

## 1. Ownership and execution boundary

A layout strategy consumes a domain-validated projection and returns presentation placements/routes. It does not author or mutate the canonical domain state, recursive composition, or projection. The one-way flow remains:

`resolved problem state → domain model → recursive composition → domain projection → layout strategy → renderer`

The Phase 3 module is `src/core/spatial/spatial_layout.js`. It is deliberately independent from `spatial_scene_view.js`; neither current nor future renderers are imported by the strategy layer.

A projection carries:
- `schemaVersion` and stable `id`;
- `validation: { status: "valid", validatorId, version }`, identifying the domain validator that accepted it;
- `representation: { id, semanticClass }`, with open identifiers;
- an explicit 2D Cartesian frame and coordinate unit;
- stable nodes and optional edges;
- domain-owned geometry and bounds for physical projections, or presentation sizes for schematic nodes.

The `validation` record is a handoff assertion, not a cryptographic proof. The owning adapter must run its actual domain validator before constructing this projection. The generic layout boundary validates its JSON shape and identity/reference integrity; it does not claim to re-run the domain laws.

## 2. Capability protocol

A strategy declares:

`{ id, version, capabilities: { operations, representationClasses, dimensions, features }, resolve }`

- `id` and `version` identify the strategy contract.
- `operations` declares supported operations; this protocol requires the explicit `layout` operation.
- `representationClasses` declares the semantic classes it accepts.
- `dimensions` declares supported frame dimensions.
- `features` declares optional capabilities that callers may require.
- `resolve({ projection, configuration })` receives deeply frozen JSON-compatible input and returns a layout result.

Strategies are supplied by the caller to `resolveSpatialLayout`; there is no global strategy registry, closed diagram-family catalogue, topic-name switch, or implicit fallback. Selection uses representation class, dimension, and required feature declarations. If zero strategies match, the operation returns `unsupported-strategy`; if several match, it returns `ambiguous-strategy` unless the caller explicitly selects one by ID. A selected strategy must still satisfy the declared capabilities.

A successful layout result has:
- `schemaVersion`, matching `projectionId`;
- exactly one placement for each source node;
- domain/presentation geometry plus an axis-aligned presentation `bounds` rectangle per placement;
- optional routes referencing source edges only;
- overall bounds;
- a diagnostics array;
- strategy identity/version added by the boundary.

The boundary rejects missing/duplicate placements, unknown or incomplete routes, non-finite coordinates, invalid bounds, and result identity mismatches. It freezes the returned result. Strategy code is an extension point and must itself be deterministic, side-effect-free, and covered by domain-specific tests; the generic boundary cannot prove those properties for arbitrary third-party code.

The core exports `validateSpatialProjection` and `validateSpatialLayoutResult` for downstream consumers. The SVG renderer uses these public validators before building its render plan; see [Spatial SVG Renderer](spatial-svg-renderer.md).

## 3. First supported strategy families

### 3.1 Physical geometry preservation

`createPhysicalPreservationStrategy()` accepts the open semantic class `physical-geometry`. Every node must supply prevalidated domain geometry and presentation bounds. The strategy copies the geometry and bounds unchanged.

It does not:
- solve physical constraints;
- infer missing positions or dimensions;
- repair contradictory geometry;
- change scale, orientation, or placement;
- route schematic edges;
- interpret arbitrary geometry kinds.

The geometry payload is domain-owned JSON, so a circle, pitch-cone section, shaft axis, or another shape can pass through without forcing the generic strategy to own that shape's engineering semantics. Bounds are a separate presentation projection and must be independently derived/validated by the domain projection adapter.

This is a preservation strategy, not a general geometric constraint solver. Its capability features are `preserve-physical-coordinates` and `preserve-physical-dimensions`.

### 3.2 Schematic directed-DAG hierarchy

`createHierarchicalDagStrategy()` accepts the open semantic class `schematic-topology`. It requires directed edges and positive node presentation sizes. It:
- computes deterministic left-to-right layers using a stable topological traversal;
- sorts nodes within a layer by stable ID;
- places nodes with declared horizontal/vertical gaps;
- creates orthogonal routes for every edge;
- prevents node-box overlap by construction.

Cycles are explicitly unsupported by this strategy and return `unsupported-cycle`. This is a strategy limitation, not a claim that cyclic process/control topology is invalid. A domain that needs recirculation must select a strategy with an explicit cyclic-graph capability or provide a domain-appropriate projection. No automatic force-directed or arbitrary fallback is attempted.

This strategy does not optimize crossings, label placement, or visual balance. Those are separate capabilities and are not implied by hierarchical layering.

## 4. Nested components and local frames

Recursive composition remains authoritative for definition ownership, instance paths, parameters, ports, and frame transforms. A projection/layout for a nested component is resolved in that component's own declared frame. A parent strategy may use only the child's public interface and declared projection bounds to place the child as a unit; it must not address arbitrary descendant primitives.

Phase 3 intentionally keeps composition resolution and per-projection layout as separate operations. Phase 4 proves their integration with nested gear and feedwater-heater components, including transforms and exposed ports; see [Spatial Vertical Slices](spatial-vertical-slices.md). Local component layouts remain in their own declared frames and are not implicitly transformed into the root frame.

## 5. Constraint and preference semantics

The strategy boundary does not reinterpret Phase 2 constraint ownership:
- Domain/physical, structural/topological, and physical-geometric invariants are already validated upstream and are never layout variables.
- Hard presentation constraints must be satisfied by the selected strategy or reported infeasible.
- Soft preferences may be optimized only within the hard-feasible region.
- Unsupported constraint kinds are not silently ignored.

The Phase 3 DAG strategy currently supports its declared directed-acyclic topology, non-overlap, and orthogonal routing behavior. It does not claim a general constraint language. The physical-preservation strategy accepts only already validated geometry and has no geometry-solving capability.

## 6. Diagnostics and failure behavior

`SpatialLayoutError` carries a stable `code` and `path`. Current codes include:
- `unvalidated-projection`, `unsupported-frame`, `invalid-geometry`;
- `unsupported-strategy`, `ambiguous-strategy`, `invalid-capabilities`;
- `missing-physical-geometry`, `missing-physical-bounds`;
- `unsupported-edge`, `unsupported-cycle`, `unresolved-node`;
- `incomplete-layout`, `incomplete-routes`, `invalid-layout-result`;
- `non-finite-value`, `invalid-positive-value`, and duplicate/self-reference errors.

These are layout-boundary diagnostics. Domain, composition, and solver diagnostics retain their own ownership and stable codes; this module does not flatten or replace them.

## 7. Determinism and configuration

The supplied DAG strategy uses stable node/edge identity ordering and no randomness. Its only current configuration values are positive finite `gapX` and `gapY`; defaults are 96 and 48 layout units. Equal canonical projections and configuration therefore produce equal placements/routes regardless of input node order.

No seeded optimizer is implemented. A future strategy that uses randomized search must declare its seed, algorithm/version, convergence/tolerance policy, and reproducibility envelope. Unseeded random layout is not permitted.

## 8. Verification and limits

`test/spatial_layout_test.js` exercises:
- exact preservation of physical circle geometry and bounds;
- distinct strategy selection through one capability boundary;
- deterministic DAG layering and routing independent of source node order;
- non-overlap and complete edge routing;
- unsupported representation/capability, ambiguous strategy, directed-edge, and cycle paths;
- invalid/missing geometry, missing references, duplicate IDs, non-finite values, and invalid spacing;
- immutable strategy input, caller-data purity, and malformed strategy results.

The current proof is limited to 2D physical-geometry preservation and schematic directed-DAG arrangement. It does not yet prove nested component layout integration, spur-gear projection from the canonical gear system, open-feedwater-heater domain projection, label layout, cyclic graph arrangement, arbitrary geometric solving, 3D, or renderer integration. Those remain Phase 4 and later work.

## 9. Rejected alternatives

- One universal strategy with mode flags for physically scaled geometry and schematic topology.
- A global strategy registry or closed diagram-family enum.
- Topic-name or problem-family branches in strategy selection.
- Silent fallback to another strategy when capabilities do not match.
- Layout strategies reaching through public component interfaces into child internals.
- Moving physical geometry to satisfy aesthetic spacing.
- Treating a successful layout result as proof that domain constraints were solved.
- Adding force-directed, nonlinear, 3D, CAD, or alternate renderer implementations without a concrete independently testable requirement.


## Extension example

The open-belt-drive example in [Spatial Extension Guide](spatial-extension-guide.md) supplies the existing physical-preservation strategy explicitly after domain validation. This is an example of capability-based reuse, not a new built-in strategy or a central strategy registry.
