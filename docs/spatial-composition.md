# Recursive spatial composition contract — Phase 1

**Status:** Executable schema/validator/resolver used by recursive production-view adapters on `main`. The contract remains renderer-independent; production adapters compose, project, lay out, and render through the shared downstream boundaries. The open-belt-drive example remains a historical extension proof.

**Domain semantics:** See [Spatial Domain Semantics](spatial-domain-semantics.md) for the next-layer ownership, representation, constraint, solver-capability, diagnostic, and independent-oracle contract.

## Scope and ownership

A composition is a graph of reusable component definitions and parameterized instances. A definition owns its local entities, ports, constraints, relationships, child instances, connections, and public-port exposures. An instance supplies parameter bindings and a transform into its immediate parent's frame.

The contract has three separate graph structures. Domain identifiers and representation identifiers are open strings, not a closed diagram-family catalogue. The example representation labels below are illustrative; adding a new domain or representation does not require changing the composition validator.

1. **Containment graph:** definition → child-instance → referenced definition. This graph must be acyclic. Reuse is allowed: the same definition may be instantiated many times in sibling or separate branches.
2. **Connection graph:** owned by a containing definition and connects ports on its direct child instances. Cycles are permitted when the domain permits them.
3. **Domain relationship graph:** owned by a definition and relates local entities. Cycles are permitted; this validator checks endpoint ownership, not domain-specific cycle policy.

A connection or relationship cycle is not recursive containment. No global diagram-type catalogue or topic-name dispatch is involved.

The validator/resolver lives in `src/core/spatial/spatial_composition.js`. It validates the contract, creates an immutable canonical snapshot, and resolves nested instance paths and affine transforms. `src/core/spatial/spatial_component_factory.js` constructs domain-owned reusable component compositions, while `src/core/spatial/spatial_component_view.js` resolves their renderer-neutral geometry. `src/core/spatial/spatial_physical_view.js` and `src/core/spatial/spatial_state_plot_view.js` select representation-specific preservation strategies for physical geometry and state plots. These adapters do not change the composition contract or introduce topic-name dispatch.

## Version 1 data shape

A composition has:

- `schemaVersion: 1`
- a stable composition `id`
- a collection of reusable `definitions`
- one `root` instance identifying the root definition and its literal parameter values

A definition has the following conceptual shape:

```js
{
  id: "module",
  domain: { id: "mechanical.shafting", representation: "physical-geometry" },
  frame: {
    dimension: 2,
    coordinateSystem: "cartesian",
    unit: "m",
    handedness: "right"
  },
  parameters: [
    { id: "diameter", type: "quantity", unit: "m", required: true }
  ],
  entities: [{ id: "shaft-axis", kind: "axis", data: {} }],
  ports: [{
    id: "drive-output",
    typeId: "mechanical.rotational-power",
    direction: "out",
    cardinality: { min: 0, max: 1 },
    attachment: { entityId: "shaft-axis", feature: "end" }
  }],
  constraints: [{
    id: "axis-alignment",
    kind: "mechanical.coaxial",
    references: [{ entityId: "shaft-axis" }]
  }],
  relationships: [{
    id: "power-path",
    kind: "mechanical.transmits",
    from: { entityId: "shaft-axis" },
    to: { entityId: "shaft-axis" }
  }],
  instances: [{
    id: "bearing-pair",
    definitionId: "bearing-support",
    parameters: { bore: { parameter: "diameter" } },
    transform: {
      translation: { x: 0.2, y: 0, unit: "m" },
      rotationRadians: 0,
      scale: 1,
      reflection: "none"
    }
  }],
  connections: [],
  exposes: []
}
```

The example is a shape illustration, not a claim that the prototype solves shaft/bearing mechanics. Domain-specific entity, constraint, and relationship kinds remain owned by their domain packages.

### Identity and ownership

- Definition IDs are unique within the composition.
- Entity, port, constraint, relationship, child-instance, connection, and exposure IDs are unique within their owning definition and collection namespace.
- A nested instance's durable identity is its path from the root, for example `root/gear-pair/pinion/shaft`. A definition ID identifies reusable structure; it does not identify an instance.
- A component owns its internal records. A parent may position a child and connect/expose its declared ports; it may not reference arbitrary child entities or grandchildren.
- Local entity references in constraints, relationships, and port attachments resolve only in the owning definition. Child port references resolve only through the named direct child instance.

### Parameters

Built-in parameter value types are `number`, `string`, `boolean`, and `quantity`. A quantity declares one exact unit token; its value is `{ value, unit }` and must use that declared unit. Parameter type identifiers are open: a domain may declare its own type ID and supply JSON-compatible values, with the owning domain validator responsible for its structure and invariants. The composition layer compares type IDs for references/bindings but does not maintain a global parameter-type registry.

- The root supplies literal values.
- Built-in scalar/quantity types receive generic shape checks; open domain-defined types remain JSON data for their domain-specific validator.
- A child instance binds each required child parameter using exactly one of `{ literal: value }` or `{ parameter: "parentParameterId" }`.
- A parameter reference is lexical and may refer only to a parameter declared by the immediate parent definition.
- The source and target parameter types and quantity units must match exactly.
- Version 1 does not evaluate expressions, access global state, execute callbacks, or infer missing values. Optional parameters may be omitted; required parameters may not.

This keeps parameter binding deterministic and inspectable. Derived expressions and cross-unit conversions are deferred until their dimensional and evaluation contracts can be designed against the canonical quantity/unit system.

### Local coordinate frames and transforms

Version 1 models 2D Cartesian component frames. A frame explicitly declares its coordinate unit and handedness.

A child instance's transform maps child-local coordinates into its immediate parent frame:

```text
M(child→parent) = T(translation) · R(rotationRadians) · F(reflection) · S(uniformScale)
M(child→root)   = M(parent→root) · M(child→parent)
```

- Translation is expressed in the parent's declared frame unit.
- Nested frames must use the same coordinate unit in version 1. No implicit unit conversion is performed.
- Rotation is finite radians measured in the parent's positive angular direction.
- Scale is one positive finite uniform scalar. Non-uniform scaling is not admitted as a generic transform because it can distort physical geometry.
- Reflection is explicit: `none`, `x` (reflect across the local x-axis), or `y` (reflect across the local y-axis). If parent and child frame handedness differ, an explicit reflection is mandatory.
- Composition order is fixed as parent-world multiplied by child-local. Angles are normalized to `[-π, π)` before trigonometric evaluation. Non-finite composed matrices are rejected.

A renderer or layout strategy consumes the resolved transforms; it does not reinterpret them. Version 1 does not claim 3D transforms, arbitrary affine transforms, or unit-aware dimensional scaling.

### Typed ports and connections

A port is a semantic interface, not merely a coordinate. It declares:

- `typeId`: an opaque, stable semantic type identifier;
- `direction`: `in`, `out`, or `inout`;
- `cardinality`: integer `min` and integer `max`, with `null` representing an unbounded maximum;
- `attachment`: a reference to an entity owned by the same definition, with an optional feature name.

A connection belongs to the parent definition and connects two direct child-instance ports. Both endpoints must resolve. Port types must match exactly; the source must be `out` or `inout`, and the target must be `in` or `inout`. Each endpoint use contributes to its port's connection count, which is checked against cardinality. No implicit adapter, coercion, or type compatibility inference occurs.

A definition exposes a child port through an `exposes` record that maps one of its own public ports to one direct child's port. Exposure preserves type, direction, and cardinality exactly. A child port exposed upward defers its minimum-connection requirement to the containing parent that consumes that public interface; its local maximum still applies to connections made inside the component. Each public port and child port may participate in only one exposure in a definition.

This boundary allows a grandparent to connect to a nested component through the intermediate component's public interface without reaching through its internals.

### Constraints and domain relationships

Constraints and relationships are typed by domain-owned `kind` identifiers. The generic composition validator verifies that their entity references resolve within the owner; it does not interpret or solve their semantics.

The connection and domain-relationship graphs may contain cycles. Whether a particular cycle is meaningful or invalid belongs to the relevant domain contract and later solver/validation strategy. By contrast, a definition that contains an instance of itself, directly or through other definitions, creates an infinite containment expansion and is rejected with a path-bearing `containment-cycle` diagnostic.

## Validation and deterministic resolution

`validateSpatialComposition(input)` returns `true` or throws `SpatialCompositionError` with a stable `code` and an instance/definition `path`. It checks:

- schema version, JSON-compatible data, IDs, and local references;
- parameter declarations, required values, literal bindings, and direct-parent parameter references;
- frame shape, units, handedness, and finite transforms;
- port attachment, semantic type, direction, exposure, connection endpoints, and cardinality;
- containment acyclicity, independently of cyclic domain relationships.

`createSpatialComposition(input)` returns a deep-frozen snapshot with definitions and owned collections ordered by stable ID. It does not mutate the caller's object.

`resolveSpatialComposition(input)` returns the root-to-instance paths, resolved parameter values, and composed 2D affine matrices. Children are traversed by stable instance ID and the returned instance list is sorted by path. The resolver performs composition only: it does not solve geometry, infer missing coordinates, arrange a process diagram, route graph edges, or render SVG.

## Decisions and rejected alternatives

| Decision | Reason | Rejected alternative |
|---|---|---|
| Definitions are separate from instances | Reuse does not duplicate component internals; instance identity remains path-scoped | Copying a definition's internals into each parent |
| Parents connect only direct child ports | Enforces ownership and makes each nesting boundary explicit | Grandparent references to arbitrary descendant primitives |
| Public ports use explicit exposure mappings | Supports nested interfaces without leaking child internals | Implicit port forwarding or name-based lookup |
| Parameter binding is literal or immediate-parent reference | Deterministic, typed, serializable, and auditable | String expressions, callbacks, eval, or implicit defaults |
| Containment, connections, and domain relationships are separate graphs | A process/control feedback loop can be valid without recursive component expansion | One global cycle detector for every edge type |
| Port types match exactly in version 1 | Avoids invented compatibility and silent coercion | Global untyped ports or inferred adapters |
| Domain representations and parameter type IDs are open | New diagram semantics and typed values do not require a central catalogue change | Closed representation/parameter registries |
| Transforms are explicit 2D similarity transforms | Preserves physical proportions and defines composition order | Generic affine matrices or non-uniform scaling with unclear physical meaning |
| The validator is renderer-independent | Semantic validity must precede layout and SVG | Renderer-specific model schema or SVG as source data |
| Domain kinds are open identifiers | New domains can define semantics without editing a central catalogue | Closed list of diagram families or topic-name switch |

## Deliberate limits and next boundaries

- **2D only:** current consumers and the Phase 1 proof are 2D. A 3D frame requires a separately specified orientation representation and transform contract.
- **Same coordinate unit across nested frames:** cross-unit conversion needs an explicit, dimension-aware quantity boundary. Version 1 rejects mismatches rather than guessing a factor.
- **No derived parameter expressions:** only literals and immediate-parent references are accepted.
- **No generic constraint solver:** domain constraints are preserved as typed records and reference-checked; solving, propagation, validation-only status, tolerances, and underdetermination belong to Phase 2.
- **No layout algorithm:** composition determines ownership and transforms, not the placement of unconstrained components.
- **No resource cap is silently imposed:** containment cycles are rejected. Practical memory/time budgets belong to the execution environment and must be reported if introduced.
- **Historical migration record:** #280 and its successor workstreams migrated recursive consumers in bounded families. The current generated-problem runtime uses the recursive composition/projection/layout/renderer path for all 14 spatial consumers; see [Spatial Models](spatial-models.md) for the single canonical inventory. The flat `spatial_model.js` path remains only for saved version-2 session compatibility and migration-era comparison tests. Because problem generation resolves a selected solution path rather than recomputing every topic equation, a view adapter must not demand unrelated global equation closure from the partially resolved state. Independent full-domain oracles belong in canonical-system tests.

Phase 2 domain semantics and solver boundaries are specified in [Spatial Domain Semantics](spatial-domain-semantics.md). Phase 3 strategy interfaces and physical-preservation/schematic-DAG strategies are specified in [Spatial Layout Strategies](spatial-layout-strategies.md). The composition validator remains structural; domain adapters own independent engineering checks, and selected consumers use the validated projection/layout pipeline.


## Extension proof

The executable open-belt-drive extension in [Spatial Extension Guide](spatial-extension-guide.md) uses an independently owned `mechanical.open-belt-drive` domain, one reusable pulley definition instantiated twice, typed flexible-belt contact ports, and a domain-owned validator. It adds no central diagram-family catalogue or topic-name dispatch.
