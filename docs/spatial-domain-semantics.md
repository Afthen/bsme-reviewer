# Spatial domain semantics and solver boundaries — Phase 2

**Status:** Governing contract for the recursive composition/projection/layout/renderer path used by all 14 current spatial consumers in generated-problem views. The flat `spatial_model.js` path remains only for saved version-2 session compatibility and migration-era comparison tests. See [Spatial Models](spatial-models.md) for the live consumer/runtime inventory.

**Historical platform origin:** [#268 — Recursive, domain-neutral spatial diagram platform](https://github.com/Afthen/bsme-reviewer/issues/268)  
**Phase workstream:** [#273 — Define domain semantics, constraint classes, and solver boundaries](https://github.com/Afthen/bsme-reviewer/issues/273)  
**Composition contract:** [Spatial Composition](spatial-composition.md)

## 1. Scope and governing decision

The platform is a sequence of semantic transformations, not a universal diagram object that mixes engineering truth, coordinates, layout, and SVG.

The authoritative input is a domain model built from the generated problem's resolved physical/engineering state. Recursive composition expresses ownership, reuse, and typed interfaces. Domain projections expose only the geometry or graph required by a view. A domain-appropriate strategy resolves any still-free presentation variables. A renderer turns the resolved projection into pixels or vectors.

No downstream layer may revise upstream truth. In particular:

- SVG is never parsed back into engineering meaning.
- Layout may choose presentation coordinates only where the representation permits it.
- A schematic layout may not imply physical scale.
- A physical projection may not stretch, rotate, mirror, or relocate components in ways that contradict its declared physical frame or relationships.
- A solver may not silently drop constraints, convert hard constraints to preferences, invent unknown values, or report an unsupported state as solved.

The `spatial_composition.js` layer validates recursive ownership, typed ports, relationships/connections, constraints, and transforms, then resolves instance paths and composed 2D transforms. Its opaque domain records are deliberately not a substitute for domain validation. It does not solve domain geometry, select a layout, or render a diagram; production views pair it with a domain projection, a capability-selected layout strategy, and the terminal renderer.

## 2. Layer ownership and one-way data flow

| Layer | Owns | Must not own |
|---|---|---|
| Domain semantics | Engineering entities, quantities, units, quantity kinds, domain relationships, physical laws, assumptions, validity ranges, domain-specific diagnostics | SVG attributes, label positions, generic layout coordinates |
| Recursive composition | Reusable definitions, instance identity/path, parameter binding, local frames, public ports, child ownership, typed connections | Domain equations, inferred physical compatibility, arbitrary descendant access |
| Domain projection | A view-specific semantic projection; mapping from domain facts to geometric/graph entities and hard invariants | New engineering truth, hidden changes to the domain state |
| Layout resolution | Presentation-only degrees of freedom, routing, grouping, ordering, spacing, non-overlap, optimization outcomes | Physical dimensions, topology, units, quantity values, domain constraints |
| Renderer | Accessible visual output, typography, styling, responsive sizing, annotations, collision presentation | Solving, constraint repair, physical inference, semantic reinterpretation |

Canonical flow:

`resolved problem state → domain model → recursive composition → domain projection → layout result → renderer`

A stage may validate data owned upstream and return path-bearing diagnostics. It may not silently mutate that upstream data. If a transformation needs to derive a new engineering quantity, it belongs in the domain model/system and must use the canonical equation/unit infrastructure—not a diagram adapter or layout engine.

A single domain model may expose several projections (for example, a physical assembly view and a process/energy-flow view). These are sibling projections of one semantic source, not competing sources of truth. Each projection declares what it preserves and what it omits.

### Identity and provenance

- Domain entity IDs are owned by their domain model and stable within its declared scope.
- Composition definition IDs identify reusable structure; instance paths identify occurrences.
- Projection entity IDs refer to their source domain entity or to a declared derived projection entity with provenance.
- Layout IDs identify placements/routes in one projection and must not be mistaken for physical entities.
- Renderer DOM/SVG IDs are presentation-local and never become semantic references.
- A diagnostic carries its stage, stable code, severity, owner/path, and relevant source references. It does not replace the underlying invalid record.

## 3. Representation semantics

Representation identifiers remain open domain-owned identifiers. The platform must not create a central closed list of diagram families. Each representation declares a semantic class/capability contract; the following classes define required invariants, not an exhaustive catalogue.

### 3.1 Physical geometry

Coordinates and dimensions represent a declared physical frame and unit. Preserve:

- Metric dimensions and dimensional relationships.
- Incidence, connectivity, contact, concentricity, orientation, and topology where declared.
- Uniform proportions under view projection.
- Declared handedness and frame relationships.
- Physical exclusion/overlap rules where they are part of the domain.

Viewport scaling is a presentation transform and must be uniform; it does not change the geometry's stored dimensions. A renderer may translate the whole view into a viewport but may not independently scale axes or change relative placement. For physical components, instance transforms are rigid-body pose changes only when the domain model explicitly permits those degrees of freedom. Generic composition scale must be 1 for physical geometry; dimensions change through typed domain parameters and recomputed geometry, not by scaling a component after the fact. Reflection is permitted only when the domain explicitly declares the mirrored configuration physically valid. A layout preference cannot choose a different physical pose.

The first physical vertical slice is the external spur-gear pitch mesh. Its semantic truth is the generated gear system; the view preserves pitch radii, common tangent pitch point, and center distance. The gear system's SI/US dimensions are normalized to one declared length unit at the domain projection boundary using the canonical unit converter, with the length dimension verified before composition. This is an explicit domain boundary conversion, not a generic composition transform. Independent checks use (r_1=D_{P1}/2), (r_2=D_{P2}/2), and (C=r_1+r_2), with the source system's declared length units normalized at the domain boundary. The tooth profile is intentionally outside this slice.

### 3.2 State/process plots

Coordinates are mapped from domain quantities through explicit axis definitions and projection functions. Axis units, quantity kinds, scales, ranges, and reference conditions are part of the projection contract. Plot coordinates are not automatically physical locations.

A T–v or h–s plot may use numeric coordinates with units and still not be a physical assembly drawing. Axis transforms, logarithmic scales, normalized variables, and domain-specific curves must be explicit. A plot renderer may not infer thermodynamic states from pixel positions. The `state-plot` semantic class uses a declared-coordinate-preservation strategy: it preserves every supplied geometry record and the cyclic process path without selecting new axis coordinates. Axis normalization belongs to the domain projection and must be derived from canonical state quantities. The Diesel T–v adapter independently checks the four generated state temperatures, isentropic path samples, and exact process endpoint continuity before rendering.

### 3.3 Schematic/process topology

The semantic truth is the graph of components, streams, directionality, and process relationships. Node positions, route shapes, glyph sizes, and visual spacing are not physical dimensions unless separately declared as such.

The first schematic vertical slice is the direct-contact open feedwater heater. The semantic topology is two incoming streams (feedwater and extraction steam) entering one mixing control volume and one mixed outlet. The graph oracle is independent of coordinates: exactly two inlet relationships, one outlet relationship, correct flow direction, and the source model's mass/energy balance. The layout may arrange these nodes and route edges but cannot invent or remove streams to improve appearance.

### 3.4 Abstract graphs and relationship views

Nodes and edges represent domain-declared relationships. Edge direction, multiplicity, labels, grouping, and cycle semantics are owned by the graph's domain contract. A cycle is neither universally valid nor universally invalid: the domain validator decides. Containment recursion remains a separate graph and must remain acyclic as required by Phase 1.

### 3.5 Multiple views and mixed representations

A domain may produce multiple views if each view declares its representation and projection contract. A view may combine physical and schematic subviews only when they remain explicitly separated or are connected through a documented shared semantic relationship. Do not put physical geometry and arbitrary schematic coordinates into one untyped coordinate plane.

A projection must declare:
- source domain identity/version;
- representation identifier and semantic class;
- source entity/relationship references;
- coordinate/axis semantics, if any;
- invariants preserved;
- intentional omissions and conventions;
- supported downstream layout/renderer capabilities.

## 4. Constraint taxonomy and precedence

Every constraint declares its owner, semantic class, references, units/quantity kinds where applicable, and whether it is mandatory or a preference. A domain package owns the interpretation of its constraint kinds; a generic engine must not guess semantics from names.

| Class | Meaning | Relaxable? | Example |
|---|---|---:|---|
| Domain/physical | A law, defining relation, physical bound, or required physical state | No | Gear pitch radii and center-distance relation |
| Structural/topological | Identity, incidence, containment, connection direction, required connectivity | No | Two heater inlet streams connect to the mixing volume |
| Physical geometric | Metric geometry and physical pose relationships | No | Concentric radii, perpendicular axes, exact span |
| Hard presentation/layout | Required arrangement within a schematic view | No within that view; infeasibility is reported | A process stage must appear downstream of its predecessor |
| Soft preference/objective | Desirable but nonessential presentation quality | Yes, with explicit outcome | Compactness, balanced spacing, preferred edge routing |

Precedence is semantic, not a numerical weight:

1. Domain and physical constraints are immutable inputs to downstream work.
2. Structural/topological constraints preserve the model's declared entities and relationships.
3. Physical geometric constraints preserve metric geometry and physical pose.
4. Hard presentation constraints may constrain only presentation variables and cannot alter the first three classes.
5. Soft preferences are optimized only within the feasible region left by all hard constraints.

A conflict between hard constraints is an infeasible model/layout, not permission to downgrade one constraint. A conflict between a soft preference and any hard constraint means the preference loses. A set of mutually incompatible hard presentation constraints produces an infeasible-layout diagnostic; it does not produce a partially fabricated drawing.

### Port compatibility and explicit adapters

The Phase 1 generic composition contract requires exact `typeId` equality and compatible direction/cardinality. That remains the generic default: the composition layer does not infer that two different identifiers are interchangeable merely because their payloads look similar.

A domain-owned port contract may add qualifiers such as quantity kind, dimension, unit, medium/material, phase/state range, reference frame, or physical attachment feature. A domain validator may define a compatibility relation for those qualifiers, but that relation remains in the owning domain package; there is no global port-type catalogue or generic coercion table. Compatibility must be directional and must state which properties are preserved.

Any conversion or mediation between incompatible interfaces must be explicit in the semantic model as a domain-owned adapter/component with declared input/output ports, conversion law, assumptions, and independent validation. Unit conversion must use the canonical unit system with dimension and quantity-kind checks at a declared boundary. A generic transform resolver must not silently convert translation units or treat a dimensional length as a dimensionless scale. Until a dimension-aware frame conversion is implemented and tested, Phase 1 nested frames continue to require exactly matching coordinate-unit tokens.

### Constraint ownership

- Domain constraints are authored and validated by the domain package.
- Composition constraints enforce ownership, binding, frame, port, and containment contracts.
- Projection constraints state how domain facts map to a representation.
- Layout constraints apply only to declared layout variables.
- Renderer checks concern output validity/accessibility and must not feed back into engineering truth.

A constraint can be validated without being solved. The model must state the operation/capability used; merely storing a constraint record is not evidence that its equation was enforced.

## 5. Operation and solver capability contract

The following operations are distinct and must have distinct results:

| Operation | Meaning | Success means | Must not claim |
|---|---|---|---|
| Validate | Check structure, references, types, domains, and already supplied values | Input satisfies the checks actually executed | Unknown coordinates were derived |
| Propagate | Apply explicitly supported implications to determined values | Values forced by supported rules were derived consistently | A general solution was found |
| Exact solve | Solve a declared class with a proven exact/closed-form method | A solution exists and uniqueness/ambiguity status is known under that method | All possible constraints are supported |
| Numerical solve | Find a solution using a declared numerical method | Convergence and residual/tolerance evidence meet the declared contract | Exactness or global optimum without proof |
| Project | Derive a view-specific representation from semantic truth | Projection preserves its declared invariants | A layout has been selected |
| Layout | Assign presentation-only degrees of freedom and routes | Hard layout constraints are satisfied; preference outcomes are reported | Physical geometry was solved or changed |
| Render | Produce visual output from a validated layout/projection | Output is structurally accessible and visually testable | Engineering correctness beyond upstream evidence |

A strategy advertises a capability descriptor rather than being selected by topic name. The descriptor must identify:

- operation kind(s);
- supported variable and constraint classes;
- representation classes and frame dimensions;
- unit/quantity-kind assumptions;
- required inputs and preconditions;
- whether a unique solution is required, accepted, or reported as ambiguous;
- numerical method, tolerances, residual definition, and convergence policy when numerical;
- determinism guarantees and tie-breaking;
- explicit resource limits, if justified;
- failure/unsupported diagnostics.

A caller selects a strategy from the declared representation and required operation. The strategy must reject unsupported inputs before claiming a result. There is no generic fallback that silently substitutes a different solver or layout family.

### 5.1 Validation and propagation

Validation is pure and non-mutating. Propagation is deterministic and may assign only values logically determined by the supported rules. If propagation reaches a fixed point with unresolved required variables, the result is underdetermined—not solved. If two supported rules force incompatible values, it is contradictory.

The retained `spatial_model.js` compatibility solver is a limited propagation solver used for saved version-2 sessions and migration-era tests: it propagates coincident/horizontal/vertical coordinates, explicit offsets, and directed distances when enough coordinates are known. Other recognized constraints are validated but are not a general solver language. The Phase 1 composition resolver only composes transforms and parameters. Neither should be described as a general geometric solver.

### 5.2 Numerical tolerances

There is no universal absolute epsilon for every engineering quantity. Tolerances are declared by the domain/operation and must account for:
- dimensional unit and magnitude scale;
- the conditioning and numerical method of the operation;
- exact versus approximate relationships;
- input precision/uncertainty where known;
- a separately stated residual metric.

Use exact comparisons for identifiers, declared unit tokens, enum-like contract values, and topology. Use numeric tolerances only for numeric calculations. Report the applied tolerance and residual when they affect acceptance. Never widen tolerances automatically until a failure disappears.

### 5.3 Determinism

For equal canonical inputs, strategy version, configuration, and explicit seed (if any), output must be reproducible within its declared numerical tolerance. Use stable identity ordering and deterministic tie-breaking. Unseeded randomness and nondeterministic layout drift are not permitted in production output. A seeded optimizer may be introduced only with a documented seed contract and reproducibility tests.

## 6. Failure and diagnostic model

All stages return a successful result or structured diagnostics. Exceptions may still be used internally, but the public boundary must preserve stable codes and paths.

Minimum diagnostic envelope:

`{ code, outcome, severity, stage, path, owner, message, details }`

`outcome` distinguishes `invalid`, `unsupported`, `underdetermined`, `infeasible`, and `warning` results; `severity` remains one of `error`, `warning`, or `info`. This avoids overloading severity to describe the mathematical state.

- `code`: stable machine-readable identifier; never derive it from prose.
- `severity`: `error`, `warning`, or `info`.
- `stage`: `domain`, `composition`, `projection`, `solver`, `layout`, or `render`.
- `path`: stable domain entity, definition, instance path, constraint, or projection reference.
- `owner`: domain/strategy identifier responsible for interpretation.
- `message`: concise human-readable explanation.
- `details`: structured values such as conflicting references, residual, tolerance, unsupported capability, or rejected preference.

Minimum code families (domain packages may add namespaced codes without central registration):

| Code | Severity | Meaning |
|---|---|---|
| `domain.invalid-input` | error | Malformed or out-of-domain semantic data |
| `domain.unresolved-reference` | error | Semantic reference does not resolve |
| `domain.unit-mismatch` | error | Incompatible declared units/dimensions |
| `domain.quantity-kind-mismatch` | error | Same dimension but semantically incompatible quantity kinds |
| `constraint.contradiction` | error | A directly conflicting pair of assertions forces incompatible values |
| `constraint.overconstrained` | error | The aggregate hard constraint system has no feasible solution |
| `constraint.underdetermined` | error | Required degrees of freedom remain undetermined; outcome is `underdetermined` |

| `constraint.redundant` | info | A consistent constraint is redundant; report only when the strategy can prove it |
| `constraint.unsupported` | error | Requested constraint is outside strategy capability |
| `solver.non-finite` | error | Operation produces NaN or infinity |
| `solver.non-convergent` | error | Declared numerical method does not converge within its contract |
| `solver.resource-limit` | error | Explicit resource budget was reached |
| `layout.infeasible-hard` | error | Hard presentation constraints cannot all be satisfied |
| `layout.preference-unsatisfied` | warning | A soft preference was not achieved |
| `render.invalid-output` | error | Renderer output violates its structural contract |

An unresolved/underdetermined result is not a warning that can be ignored when the view requires those values. A soft-preference warning may still produce a valid result. Diagnostics must identify the smallest responsible path practical; a generic "diagram failed" is insufficient.

The composition validator's existing stable codes remain valid for its structural scope. Phase 2 does not rename them or pretend they cover domain/solver failures. A future shared diagnostic adapter may normalize them into this envelope while preserving their original code and path.

## 7. Independent vertical-slice oracles

The following candidates are selected because they exercise different semantics already present in the topic systems without forcing speculative solver scope.

### 7.1 Physical: external spur-gear pitch mesh

**Source:** Machine Design / Spur Gears canonical generated system and its SI/US unit metadata.

**Composition target:** One reusable gear definition instantiated twice with different pitch diameters/teeth counts and declared shaft/mesh interfaces. The assembly connects the two gears through an explicit external-mesh relationship. Reuse and nested ownership are demonstrated without duplicating gear internals.

**Projection invariants:**
- `r1 = D_P1/2` and `r2 = D_P2/2`;
- `C = (D_P1 + D_P2)/2 = r1 + r2`;
- centers and pitch point are collinear;
- pitch circles are externally tangent at the pitch point;
- all geometry uses one explicitly normalized length unit;
- proportions are preserved by uniform viewport scaling;
- tooth profiles are explicitly omitted.

**Independent oracle:** Recompute expected pitch diameters and center distance from the independent tooth-count relation: for SI, `D_P1 = T1·m`, `D_P2 = T2·m`, and `C_expected = m·(T1+T2)/2`; for US, `D_P1 = T1/P_d`, `D_P2 = T2/P_d`, and `C_expected = (T1+T2)/(2·P_d)`. Derive `r1` and `r2` from those independently recomputed diameters, normalize SI/US length values through the canonical unit converter, and compare against adapter output—not the adapter's own coordinates or precomputed center-distance field. Verify seeded SI and US inputs. Add counterexamples for a mismatched center distance, nonpositive diameter, wrong tangency point, unit mismatch, and nonuniform projection scaling.

**Capability limit:** The vertical slice does not model involute tooth contact, elastic deformation, backlash, dynamic gear forces, bearing stress, or 3D shafts. It proves physical geometry and compositional ownership only.

### 7.2 Schematic: direct-contact open feedwater heater

**Source:** Powerplant Design / Open Feedwater Heater canonical process system.

**Composition target:** Two stream components (feedwater and extraction steam) connect to a reusable direct-contact mixing-volume definition; the mixer exposes one mixed-outlet port. The composition is nested so the parent connects only through the mixer's public interface.

**Projection invariants:**
- exactly two incoming stream relationships and one outgoing mixed stream;
- both incoming relationships terminate at the same mixing control volume;
- outlet direction is outward from that control volume;
- no separate steam-side drain is invented for this idealized topic model;
- node coordinates, equipment glyph dimensions, and route lengths are schematic only.

**Independent oracle:** Compare the semantic connection set against the source topic's process balance and explicit adapter contract, independently of any layout coordinates. Under the source model's steady, adiabatic, direct-contact mixing assumptions (one outlet; negligible kinetic/potential-energy changes and no shaft work), check mass conservation `m_out = m_fw + m_bleed` and `h_out = (m_fw·h_fw_in + m_bleed·h_bleed)/m_out` using the source state values. Verify that changing node positions cannot change the stream graph or computed balance.

**Capability limit:** This is an idealized direct-contact heater topology, not a complete P&ID, plant network, pressure-boundary model, or general steam-table property solver.

These slices are deliberately not a universal solver benchmark. They demonstrate that the same composition contract can carry physical and schematic meaning while using different projection/layout strategies and independent domain oracles.

## 8. Migration boundary and compatibility

**Historical migration snapshot (2026-12-05; superseded by the current runtime contract):** all topic adapters were still on the legacy `spatial_model.js` path when this note was written. Phase 5 subsequently established the projection/layout SVG renderer; PR #284 migrated four production consumers, and candidate #292 then carried the next migration increments. These statements describe the migration sequence at that date, not current runtime status. The current consumer inventory and compatibility boundary are in [Spatial Models](spatial-models.md).

Migration is one-way:
1. The canonical topic system remains the source of engineering values.
2. A new domain adapter derives a semantic model from that system.
3. Composition organizes reusable domain components and interfaces.
4. Projection/layout derive view data without mutating the topic system.
5. The renderer consumes the resolved view.

Do not run old and new adapters as competing sources of truth. During a migration comparison, the legacy adapter may be retained only as a test oracle/temporary comparison fixture, with an explicit removal condition. It must not become a runtime fallback selected silently.

A migrated adapter is accepted only when:
- its semantic source and ownership are documented;
- domain invariants have independent tests;
- old/new outputs are compared for the properties they both claim to preserve;
- physical versus schematic meaning is unchanged or explicitly corrected with owner-visible rationale;
- desktop/mobile visual evidence passes;
- the production consumer has one authoritative path.

**Historical owner decision (2026-12-05):** the 27 static Control Engineering MCQ SVG assets were brought into the recursive spatial-model migration under [#299](https://github.com/Afthen/bsme-reviewer/issues/299) and [#292](https://github.com/Afthen/bsme-reviewer/issues/292). That migration is complete; preserve MCQ bank identity, question semantics, source-page provenance, and the independent MCQ registry. See [Control Engineering MCQ coverage](control-engineering-mcq.md) for the shipped runtime boundary.

## 9. Rejected alternatives and dead ends

- One universal model that mixes domain quantities, geometric coordinates, layout variables, and renderer attributes.
- A closed central registry of all diagram families, domain types, parameter types, or constraint kinds.
- Treating every coordinate plane as a physical world frame.
- Treating every recognized constraint as solved.
- One universal nonlinear solver or layout engine for all domains.
- Silently relaxing hard physical/structural constraints or widening tolerances to force success.
- Using SVG output as an independent physical oracle.
- Migrating production adapters before the vertical slices and renderer boundary were proven was rejected as premature sequencing. That gate was later satisfied, and the recursive production migration is now complete for all 14 spatial consumers; see [Spatial Models](spatial-models.md).
- Building 3D/CAD or alternate renderer backends without a validated product requirement.

## 10. Phase history and current work

The original phase sequence is complete: Phase 2 established semantics/ownership/constraints and independent oracles; Phase 3 established capability-selected physical-preservation and DAG schematic strategies; Phase 4's spur-gear and open-feedwater-heater vertical slices are recorded in [Spatial Vertical Slices](spatial-vertical-slices.md); Phase 5 moved SVG behind the validated projection/layout boundary; Phase 6 completed production-adapter migration; Phase 7 delivered the evidence atlas.

**Historical migration snapshot (2026-12-05):** at that point, the recursive process/combustion views and four PR #284 consumers were production, while #280, #289, #299, and #292 tracked subsequent increments. Those issue/branch references are historical provenance, not current queue state. The later migration completed; all 14 current spatial consumers use `createSpatialView`, and the flat `spatial_model.js` path remains only for saved v2-session compatibility and migration-era tests. See [Spatial Models](spatial-models.md) for the live inventory.

**Explicit unsupported capabilities:** general nonlinear solving, 3D composition/transforms, automatic dimensional unit conversion inside generic composition, arbitrary derived parameter expressions, global port-type coercion, automatic constraint relaxation, universal graph/process layout, and physical CAD/B-rep generation. New layout strategies must declare their capabilities; unsupported cases fail explicitly.


## Additional domain proof and bounded claim

[Spatial Extension Guide](spatial-extension-guide.md) records an open-belt-drive extension with an independent pitch-length/speed-ratio oracle and explicit omission of belt wrap/contact geometry. It demonstrates one additional domain using existing contracts; it does not establish a belt-contact solver or universal domain semantics.
