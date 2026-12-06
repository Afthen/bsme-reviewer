# Spatial extension guide

## Ownership

Add a domain family as an independent domain-owned module. Do not add a central family enum, topic-name switch, renderer branch, global domain registry, or whole-diagram template. The domain module owns its engineering entities, units, relationships, assumptions, independent oracle, and diagnostics. Shared infrastructure owns only structural composition, capability validation, layout contracts, and rendering primitives.

## Minimal extension sequence

1. **Define the domain contract.** Choose an open domain and representation identifier. State what the view preserves and omits. Define the valid physical/structural domain and stable diagnostic codes.
2. **Define reusable components.** Give each component a definition ID, local frame, typed parameters, entities, and public ports. Compose parameterized instances; connect only declared public ports. Containment must remain acyclic; valid domain connections may be cyclic when the domain permits them.
3. **Build an independent oracle.** Recompute the domain relationships from primary input quantities. Do not reuse adapter-derived values as expected values. Include positive, negative, boundary, and metamorphic tests.
4. **Validate the composition.** Call the shared composition validator and then the domain-specific validator. Check instance transforms and component parameters against the independent oracle.
5. **Project semantic facts.** Build a renderer-independent projection with open representation identity, explicit frame/unit/axis direction, stable node/edge IDs, domain geometry, and explicit omissions/captions. Do not encode meaning in visual positions.
6. **Select a compatible strategy.** Supply a strategy explicitly to the shared capability boundary. Physical geometry uses preservation only after domain validation; schematic topology requires a strategy whose declared graph capabilities match. Unsupported combinations must fail explicitly.
7. **Render terminal output.** Pass the validated projection and layout to the generic SVG renderer. Renderer primitives are presentation only; do not derive domain values from SVG.
8. **Verify extension isolation.** Prove no central dispatch, closed catalogue, or bespoke renderer branch was added. Test malformed/unsupported input and inspect desktop/mobile browser output when the extension is integrated into a UI.
9. **Record scope.** Document assumptions, unsupported solver classes, and whether the extension is a test proof or a production consumer.

## Executable proof: open-belt drive

`src/spatial_extensions/open_belt_drive.js` adds a new `mechanical.open-belt-drive` domain without modifying composition, layout, or renderer dispatch. It reuses one pulley definition twice with different pitch diameters, connects the two public flexible-belt ports, independently calculates the speed ratio and approximate open-belt pitch length, validates the center distance and rigid component poses, and passes a physical-geometry projection through the existing physical-preservation strategy and SVG render-plan API.

The projection shows two pitch circles and their centerline/dimension relationship. It explicitly omits belt wrap geometry and contact angles; the centerline is not a belt path. The length formula is an approximation and does not solve pulley contact geometry, belt elasticity, slip, or tension.

Tests: `test/spatial_extension_proof_test.js`. This proves an additional domain can reuse the open contracts; it does not claim all mechanical domains or geometry kinds are supported.
