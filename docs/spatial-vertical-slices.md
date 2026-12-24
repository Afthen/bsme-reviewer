# Recursive spatial vertical slices — Phase 4

**Status:** Historical record of the two original recursive vertical-slice examples (spur-gear pitch mesh and open-feedwater heater). Their adapters are now part of the production recursive spatial path; see [Spatial Models](spatial-models.md) for the canonical current inventory.

**Parent plan:** [Recursive, domain-neutral spatial diagram platform](https://github.com/Afthen/bsme-reviewer/issues/268)  
**Phase workstream:** [#277 — Physical and schematic recursive spatial vertical slices](https://github.com/Afthen/bsme-reviewer/issues/277)  
**Composition contract:** [Spatial Composition](spatial-composition.md)  
**Domain semantics:** [Spatial Domain Semantics](spatial-domain-semantics.md)  
**Layout strategies:** [Spatial Layout Strategies](spatial-layout-strategies.md)

## 1. Shared pipeline

Both slices follow the same one-way sequence:

`canonical topic system → domain-owned adapter/validator → recursive composition → resolved instance frames → semantic projection → capability-selected layout → validated layout result`

The topic system remains the source of engineering values. Composition carries reusable definitions, parameterized instances, frames, typed ports, connections, and exposures. Projection derives the view-specific semantics. Layout resolves presentation-only degrees of freedom. The two topic adapters do not call the legacy `createSpatialModel` path.

This section records the original Phase 4 renderer-neutral proof. Subsequent renderer and migration phases integrated the recursive adapters into generated-problem production views. The current consumer inventory and legacy compatibility boundary are maintained in [Spatial Models](spatial-models.md).

## 2. Physical vertical slice — spur-gear pitch mesh

**Adapter:** `src/topics/machine_design/spur_gears/spatial_composition.js`  
**Source system:** `src/topics/machine_design/spur_gears/system.js`

### Reusable component model

- One `gear` definition carries tooth count and pitch diameter parameters, a local mm Cartesian frame, shaft-axis and pitch-circle entities, and typed shaft/mesh ports.
- One `gear-pair` assembly instantiates that same gear definition twice with distinct parameters.
- The pinion and gear mesh ports connect explicitly through one external pitch-mesh connection.
- The gear center is translated by the independently derived center distance. Physical scale is exactly 1, reflection is forbidden, and the domain validator checks each instance's parameters and transform against the independent oracle.
- The resolved matrices determine the circle centers. Circle radii come from the tooth-count oracle. The pitch point is independently checked against both radii before projection acceptance.

### Independent tooth-count oracle

For SI, with module (m) and tooth counts (T_1,T_2):

[
D_{P1}=T_1m,quad D_{P2}=T_2m,quad C=m(T_1+T_2)/2
]

For US, with diametral pitch (P_d):

[
D_{P1}=T_1/P_d,quad D_{P2}=T_2/P_d,quad C=(T_1+T_2)/(2P_d)
]

All values are normalized to mm through the canonical unit converter. The oracle compares those independently computed values with the source system's displayed values; it does not use the legacy diagram adapter's generated coordinates or its derived `D_P1`, `D_P2`, or `C` fields as expected values.

The projection preserves the pitch circles and pitch point as domain geometry with separate bounds. The physical-preservation strategy copies both unchanged. The slice verifies (C=r_1+r_2), collinearity, external tangency, unit normalization, and physical scale preservation.

**Scope limit:** This is a pitch-circle mesh model, not an involute tooth profile, contact mechanics, backlash solver, bearing model, dynamic gear model, or 3D shaft assembly.

## 3. Schematic vertical slice — open feedwater heater

**Adapter:** `src/topics/powerplant_design/steam_power_plants/feedwater_heaters/open_feedwater_heater/spatial_composition.js`  
**Source system:** `src/topics/powerplant_design/steam_power_plants/feedwater_heaters/open_feedwater_heater/system.js`

### Nested stream/mixer composition

- Reusable `stream-source`, `stream-sink`, and `direct-contact-mixer` definitions have typed mass-flow ports.
- The `open-heater-subsystem` nests a feedwater source and mixer.
- The mixer's steam inlet and mixed outlet are exposed through the heater subsystem's public ports.
- At the root, the extraction-steam source connects to the exposed heater steam inlet, and the exposed mixed outlet connects to the product sink.
- The parent does not access mixer internals. All connections use the Phase 1 typed-port and cardinality rules.

The projected graph has exactly three directed edges: feedwater to mixer, extraction steam to mixer, and mixer to outlet. The hierarchical DAG strategy assigns deterministic presentation layers and routes. Coordinates, node sizes, and routes do not carry thermodynamic meaning.

### Independent steady adiabatic mixing oracle

The adapter normalizes source mass rates and enthalpies to kg/s and kJ/kg, then recomputes:

[
m_{out}=m_{fw}+m_{bleed}
]

[
h_{out}=rac{m_{fw}h_{fw,in}+m_{bleed}h_{bleed}}{m_{out}}
]

The system's derived `m_out` and `h_out` are checked against the independent recomputation; they are not used as expected values. The oracle records mass and energy residuals. Tests perturb layout spacing and verify that the edge set and balances remain unchanged.

**Assumptions and scope limit:** Steady, adiabatic direct-contact mixing; one outlet; negligible kinetic/potential-energy changes; no shaft work; no separate steam-side drain in this idealized model. This is not a complete P&ID, plant network, pressure-boundary model, or general steam-property solver.

## 4. Cross-slice proof

`test/spatial_vertical_slices_test.js` covers:
- SI and US spur-gear systems;
- mixed displayed gear length units normalized through the canonical converter;
- two instances of one gear definition with distinct parameters;
- rigid physical transforms, pitch-circle tangency, and exact geometry preservation;
- SI and US open-heater state normalization;
- nested heater/mixer composition, stream-source reuse, public-port exposure, and root boundary connections;
- independently recomputed mass/energy balances;
- rejection of invalid gear center distance, physical scale, displaced gear centers, inconsistent outlet enthalpy, missing exposures, and missing process connections;
- invariance of schematic topology and thermodynamic balances under layout-spacing changes.

**Historical Phase 4 evidence note:** the original visual workflow re-captured the then-existing production diagrams on desktop/mobile; those screenshots verified the legacy renderer at that stage and did not depict the new adapters. Subsequent Phase 5/6 work integrated the recursive adapters into production. Current consumers are listed only in [Spatial Models](spatial-models.md).

## 5. Current production boundary and compatibility

- The recursive composition/projection/layout/renderer path is the production path for all 14 current spatial consumers; see [Spatial Models](spatial-models.md) for the canonical inventory.
- The flat `spatial_model.js` path remains only for saved version-2 session compatibility and migration-era comparison tests.
- No silent fallback is permitted between the recursive and compatibility paths.
- No SVG output is treated as a semantic or physical oracle.
- The Phase 5 renderer boundary and Phase 6 production-adapter migration are complete; the chronology above is retained as historical evidence, not as pending work.

## 6. Rejected alternatives

- Reusing the old diagram adapter's output coordinates as the new domain projection.
- Reusing derived `C` or `h_out` as their own independent expected values.
- Encoding stream identity in visual positions instead of typed connections.
- Allowing physical gear scale to be optimized by layout.
- Allowing a parent component to connect directly to arbitrary descendants instead of exposing a public port.
- Silently reverting to `spatial_model.js` when a new projection is invalid or unsupported.
