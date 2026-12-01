# Units and Formula Language

The unit system and formula language are shared infrastructure. Topic equations describe physical relationships; conversion and dimensional behavior belong to the shared registries and engines.

## Unit registry

Register dimensions, atomic units, scales, aliases, prefixes, quantity kinds, and selectable unit forms in `src/cas/units/definitions.js`.

- Absolute temperatures and temperature intervals are different quantity kinds.
- Affine offsets belong in the unit registry.
- Unit conversions occur at representation boundaries, not inside physical equations.
- Strict unit contracts describe both the required evaluation frame and the required answer unit.
- Avoid hardcoded conversion factors in topic equations and unit-string conditionals.
- A derivation's calculation frame is inferred from the complete RHS after token-level conversions. If that compound result unit differs from the boxed target unit, render a final conversion row before boxing. Compound result-frame conversions must decompose through the canonical unit registry rather than introducing an opaque composite scalar.

### Result-frame conversion invariant

A derivation may evaluate its right-hand side in a calculation unit selected by `requiredUnits` while the boxed answer is displayed in the target variable's unit. Before boxing, it must emit an explicit conversion row whenever those frames differ in scale or offset. This applies to ordinary linear units (for example, klbf to lbf) as well as affine temperature units. Any conversion scalars introduced by that final row must participate in the same canonical-scalar audit as the earlier derivation steps.

## Formula conventions

- Use explicit multiplication.
- Use parenthesized exponents.
- Variable keys are case-sensitive.
- Formula strings contain exactly one equality.
- Trigonometric functions take a bare angle variable.
- Symbolic operations are handled by the shared AST-based formula/algebra engine.

Do not use `eval`, `new Function`, regex-based formula rewriting, or a runtime CAS dependency.

## Empirical relations and sources

Empirical correlations must be explicitly classified. A strict unit requirement alone does not make a relation empirical; dimensional consistency alone does not prove a relation universal.

Every engineering constant, table value, and coefficient needs a traceable source comment. Do not invent references or course data.

See [Topic Authoring](topic-authoring.md) for how equations and variables are organized in topic leaves.


## US liquid volume

- `gal` is the US liquid gallon. `qt` is the US liquid quart, defined here as exactly one quarter of that gallon: (1\,\mathrm{qt}=0.25\,\mathrm{gal}=0.946352946\,\mathrm{L}).
- The registry intentionally does not treat US dry quarts or Imperial quarts as aliases for `qt`; those are distinct volume units and require separate definitions if added.

## US customary mass and force semantics

- (1\,\mathrm{lbm}=7000\,\mathrm{gr}); grain is registered as a mass unit.
- (\mathrm{klbm}) denotes 1,000 pounds-mass, while (\mathrm{kip}) denotes 1,000 pounds-force. They are not aliases for one another: mass and force are different physical quantities. A conversion between them requires an explicitly defined force/mass relationship such as local gravitational acceleration.
- (\mathrm{ksi}=\mathrm{kip}/\mathrm{in}^2) and (\mathrm{ksf}=\mathrm{kip}/\mathrm{ft}^2). The registry resolves these through compound-unit expressions.
- Compound ratios are unit expressions, not fixed string pairs. For example, a mass ratio may be represented as (\mathrm{kg}/\mathrm{kg}) or (\mathrm{gr}/\mathrm{lbm}); conversion acts independently on the numerator and denominator while preserving the quantity's semantics.


Student numeric answers may include an optional unit expression (for example, `1 kN` or `7000 gr/lbm`). Explicit units are converted through the canonical unit algebra. Unitless input retains the numeric workflow and is also checked against registered equivalent units, including alternate numerator/denominator pairs for simple ratios. The classification never discloses which alternate unit matched.

## In-place unit dial

The converter UI is a projection of the unit registry, not a second unit catalog.

- The vertical form ladder follows `SUBSTITUTION_GRAPH` decomposition edges. Each step must preserve the exact physical scale, satisfy the current quantity-kind contract, and remain a legal catalog composition.
- The horizontal slot strip is generated from registered base units, permitted prefixes, and registered whole-side presets. Candidates must preserve the focused chip's dimension and pass the full side-composition contract.
- The dial may not invent prefixes, suffixes, compound expressions, or dimensionally coincident substitutes. Register a selectable form in `UNIT_FORM_REGISTRY` before exposing it as a converter choice.
- The existing spring/gesture model supplies motion; the dial model owns selection and commits a new side only after the motion settles.
- UI labels and ordering are derived from registry metadata. Do not add unit-name switch statements to the dial.
