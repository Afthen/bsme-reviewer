# Units and Formula Language

The unit system and formula language are shared infrastructure. Topic equations describe physical relationships; conversion and dimensional behavior belong to the shared registries and engines.

## Unit registry

Use the [Engineering Unit Inventory](engineering-unit-inventory.md) as the detailed, source-backed coverage matrix and implementation audit checklist.

Register dimensions, atomic units, scales, aliases, prefixes, quantity kinds, and selectable unit forms in `src/cas/units/definitions.js`.

- Absolute temperatures and temperature intervals are different quantity kinds.
- Specific volume (L³/M) is distinct from volume (L³) and density (M/L³); register it as its own quantity kind with SI `m^3/kg` and US `ft^3/lb_m` forms.
- Affine offsets belong in the unit registry.
- Unit conversions occur at representation boundaries, not inside physical equations.
- Strict unit contracts describe both the required evaluation frame and the required answer unit.
- Avoid hardcoded conversion factors in topic equations and unit-string conditionals.

- A derivation's calculation frame is inferred from the complete RHS after token-level conversions. If that compound result unit differs from the boxed target unit, render a final conversion row before boxing. Compound result-frame conversions must decompose through the canonical unit registry rather than introducing an opaque composite scalar.

### Result-frame conversion invariant

A derivation may evaluate its right-hand side in a calculation unit selected by `requiredUnits` while the boxed answer is displayed in the target variable's unit. Before boxing, it must emit an explicit conversion row whenever those frames differ in scale or offset. This applies to ordinary linear units (for example, klbf to lbf) as well as affine temperature units. Any conversion scalars introduced by that final row must participate in the same canonical-scalar audit as the earlier derivation steps.

## Engineering-wide unit coverage

The registry is an engineering-wide measurement system, not a list limited to the units currently used by BSME topic schemas. Its inventory must cover documented units used across mechanical/design, civil/structural, electrical/electronics, thermal/HVAC, fluid mechanics/hydraulics, power/energy, manufacturing/materials, chemical/process, instrumentation, and metrology engineering.

### Authoritative coverage baseline

1. **SI foundation:** cover all seven SI base quantities and units (length metre, mass kilogram, time second, electric current ampere, thermodynamic temperature kelvin, amount of substance mole, luminous intensity candela), all 22 SI derived units with special names and symbols, and the SI prefix rules. The current dimensional-vector model must be capable of representing all seven SI base dimensions; do not silently omit electric-current or luminous-intensity dimensions. Prefixes must be registered according to BIPM rules, not hardcoded one unit at a time.
2. **Non-SI and customary engineering units:** use NIST SP 811 Appendix B.8 (alphabetical inventory) and Appendix B.9 (inventory grouped by kind of quantity) as the baseline for customary, legacy, and discipline-specific conversion forms. Include the engineering-relevant entries, even when NIST warns that a listed form is obsolete or not recommended; mark its status instead of silently treating it as preferred practice.
3. **Discipline-specific additions:** include units used by the repository's topics and by engineering standards/handbooks for HVAC, fluids, thermal science, machine design, structures, electrical and magnetic engineering, optics/lighting, radiology, process engineering, and manufacturing. Each addition must carry a traceable source and a clear applicability boundary.

NIST SP 811 Appendix B.9 explicitly organizes engineering-relevant forms under acceleration; angle; area and second moment of area; electricity and magnetism; energy and energy per area-time; force and force per length; heat (including heat transfer, heat capacity, heat flow, specific heat, thermal conductivity/diffusivity, insulance, resistance and resistivity); length; light; mass and moment of inertia; mass per area/length/time/volume; torque; permeability; power; pressure/stress; radiology; temperature and temperature interval; time; velocity; dynamic and kinematic viscosity; volume; and volume flow. This is the minimum cross-discipline audit checklist, not a pressure-only list.

The SI named-unit baseline includes radian (rad), steradian (sr), hertz (Hz), newton (N), pascal (Pa), joule (J), watt (W), coulomb (C), volt (V), farad (F), ohm (Ω), siemens (S), weber (Wb), tesla (T), henry (H), degree Celsius (°C), lumen (lm), lux (lx), becquerel (Bq), gray (Gy), sievert (Sv), and katal (kat), in addition to the seven base units. Equal dimensional vectors do not imply interchangeable quantity kinds: examples include frequency versus radioactive activity, absorbed dose versus dose equivalent, plane angle versus cycle count, and absolute temperature versus temperature interval.

### Inventory and registration contract

Every supported form must be auditable by at least these fields: canonical name and symbol; accepted aliases; dimensional vector; quantity kind; conversion model; scale and offset or required context; valid prefix policy; picker/sampler/factor-label roles; source and reference condition; and status (preferred, accepted, legacy, obsolete, contextual, or lookup-only).

Use the simplest correct representation:
- Compose a unit from registered atoms when its scale and semantics are exactly determined by the unit algebra.
- Register a dedicated atom when a distinct convention, scale, affine transform, quantity kind, or reference condition requires one.
- Keep preferred/selectable forms explicit in the unit-form registry; algebraic convertibility alone does not make every compound expression a picker choice.
- Every unit used by a topic schema, generated problem, answer contract, or engineering diagram must parse and resolve to the intended dimension and quantity kind, or be explicitly classified as a non-unit designation.

### Conversion models and non-unit designations

Do not force every engineering measurement into a constant multiplier. Support and distinguish:
- linear scale conversions;
- affine point conversions and separate interval conversions;
- logarithmic conversions with an explicit reference quantity (for example, sound-pressure level);
- contextual conversions requiring stated reference conditions (for example, standard/normal gas volumes, manometer columns, and material/fluid-dependent scales);
- lookup-based engineering designations and empirical scales (for example, nominal pipe sizes, wire gauges, and material hardness scales).

Gauge, absolute, and differential pressure are reference modes, not unit atoms. pH, decibel levels, specific-gravity indices, API gravity, hardness numbers, nominal sizes, and similar designations must not be treated as ordinary linear units. Where the application cannot yet execute a conversion model safely, retain the designation and metadata in its appropriate registry and reject unsupported generic conversion rather than inventing a factor.

The inventory is considered complete only against the declared authoritative source set and the topic/discipline audit matrix. Do not claim to enumerate every undocumented local convention or every historical unit ever used; record exclusions and add new sourced families when an engineering use case reveals a gap.

Sources:
- BIPM, [The International System of Units, 9th edition, version 4.01 (June 2026)](https://www.bipm.org/en/si-brochure-9), for SI base units, derived units, and prefix rules.
- NIST, [Guide to the SI, Appendix B.8 — Factors for Units Listed Alphabetically](https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8).
- NIST, [Guide to the SI, Appendix B.9 — Factors by Kind of Quantity or Field of Science](https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9).

## Pressure and stress unit coverage

Pressure and stress share the force-per-area dimension in the unit engine. The registered catalog covers the SI pressure forms, the complete set of SI decimal prefixes, the US customary engineering forms already used by the topics, and every distinct pressure/stress unit listed in NIST SP 811 Appendix B.9. This is a finite, traceable engineering catalog; it is not a claim to include every historical or local manometer convention ever used.

### SI forms and prefixes

- The coherent SI unit is the pascal (Pa = N/m^2). The picker also exposes kPa, MPa, N/m^2, kN/m^2, and N/mm^2.
- All 24 BIPM SI prefixes are supported on pascals, from quetta (QPa, 10^30 Pa) through quecto (qPa, 10^-30 Pa). This includes deca (daPa) and hecto (hPa), which were absent from the previous prefix registry. The ASCII u spelling is accepted for micro; µ and μ are accepted as input/display spellings.
- bar is non-SI; mbar is the milli-bar form. millibar is accepted as a spelled-out alias.

### Source-defined pressure forms

The following values are pascals per unit. Manometer factors are the published NIST reference values and are not exact physical constants.

| Registered form | Pa per unit | Definition / reference condition |
|---|---:|---|
| **atm** | 101325 | Standard atmosphere, exact |
| **at** | 98066.5 | Technical atmosphere = kgf/cm² |
| **bar** | 100000 | Bar, exact |
| **mbar** | 100 | Millibar |
| **Torr** | 101325/760 | Torr, exact by definition |
| **mmHg** | 133.3224 | Conventional millimetre of mercury; NIST Handbook 133 also tabulates the 0 °C form to this precision |
| **cmHg_0C** | 1333.22 | Centimetre of mercury at 0 °C |
| **cmHg** | 1333.224 | Conventional centimetre of mercury |
| **ftHg** | 40636.66 | Conventional foot of mercury |
| **inHg_32F** | 3386.38 | Inch of mercury at 32 °F |
| **inHg_60F** | 3376.85 | Inch of mercury at 60 °F |
| **inHg** | 3386.389 | Conventional inch of mercury |
| **mmH2O_4C** | 9.80638 | Millimetre of water at 4 °C |
| **mmH2O** | 9.80665 | Conventional millimetre of water |
| **cmH2O_4C** | 98.0638 | Centimetre of water at 4 °C |
| **cmH2O** | 98.0665 | Conventional centimetre of water |
| **inH2O_39_2F** | 249.082 | Inch of water at 39.2 °F (4 °C) |
| **inH2O_60F** | 248.84 | Inch of water at 60 °F |
| **inH2O** | 249.0889 | Conventional inch of water |
| **ftH2O_39_2F** | 2988.98 | Foot of water at 39.2 °F |
| **ftH2O** | 2989.067 | Conventional foot of water |
| **mH2O** | 9806.65 | Conventional metre of water, derived as 100 cmH2O |

### Force-per-area forms

| Registered form | Pa per unit | Definition |
|---|---:|---|
| **dyn/cm^2** | 0.1 | Dyne per square centimetre |
| **gf/cm^2** | 98.0665 | Gram-force per square centimetre |
| **kg_f/cm^2** | 98066.5 | Kilogram-force per square centimetre |
| **kg_f/m^2** | 9.80665 | Kilogram-force per square metre |
| **kg_f/mm^2** | 9806650 | Kilogram-force per square millimetre |
| **pdl/ft^2** | 1.488164 | Poundal per square foot (NIST factor rounded to six significant digits) |
| **psi / lb_f/in^2** | 6894.757 | Pound-force per square inch |
| **psf / lb_f/ft^2** | 47.88026 | Pound-force per square foot |
| **ksi / kip/in^2** | 6894757 | Kip per square inch |
| **ksf / kip/ft^2** | 47880.26 | Kip per square foot |

Aliases include kp for kilogram-force; kp/cm^2 and kp/mm^2 therefore resolve to the corresponding kgf forms. Water-column aliases include mmWC/mmWG/mmWS/mmAq, cmWC/cmWG/cmWS/cmAq, inWC/inWG/inWS/inAq, ftWC/ftWG/ftWS, and mWC/mWG/mWS/mAq. Mercury-column spellings include mm_Hg and the corresponding cmHg, inHg, and ftHg symbols.

**Do not collapse distinct reference conditions.** atm (standard atmosphere) and at (technical atmosphere) are different units. Torr is exact 101325/760 Pa; mmHg is a conventional/manometer unit. Water and mercury column values depend on the stated reference temperature and convention. NIST notes that the manometer conversion factors do not justify additional digits because fluid compressibility and density changes are not included. Gauge, absolute, and differential pressure are measurement reference modes, not separate units, and must not be encoded as unit aliases.

Sources:
- NIST, [Guide to the SI, Appendix B.9 — Pressure or Stress](https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9), including the manometer reference-condition footnote in the [NIST SI Guide footnotes](https://www.nist.gov/pml/special-publication-811/nist-guide-si-footnotes).
- NIST, [Handbook 133 (2023), Appendix E — Units of Pressure](https://www.nist.gov/document/2023-nist-handbook-133-appendix-e-pdf).
- NIST, [Pressure and Gas Flow Unit Conversions](https://www.nist.gov/pml/owm/metric-si/unit-conversion/pressure-and-gas-flow-unit-conversions).
- BIPM, [The International System of Units, 9th edition, version 4.01 (June 2026), Table 7 — SI prefixes](https://www.bipm.org/documents/20126/41483022/SI-Brochure-9-EN.pdf/2d2b50bf-f2b4-9661-f402-5f9d66e4b507).
- WIKA, [Pressure unit converter and common industrial pressure forms](https://www.wika.com/en-us/unit_converter.WIKA).

## Formula conventions

- Use explicit multiplication.
- Use parenthesized exponents.
- Variable keys are case-sensitive.
- Formula strings contain exactly one equality.
- Trigonometric functions take a bare angle variable.
- Symbolic operations are handled by the shared AST-based formula/algebra engine.

Do not use `eval`, `new Function`, regex-based formula rewriting, or a runtime CAS dependency.

### Dimensional inference and evaluation admission

The shared AST dimensional audit is an executable validity boundary, not advisory metadata.

- Infer dimensions compositionally through addition/subtraction, multiplication/division, literal powers, square roots, and supported mathematical functions. Resolve identifiers and aliases against the active topic schema and unit frame.
- Unary negation preserves the operand's dimension. The parser represents it as `0 - x`; that parser sentinel must not be interpreted as subtracting a dimensionless physical quantity.
- Literal zero is the additive identity and may combine with a dimensional expression. This exception applies only to the literal numeric zero (including a parenthesized zero), not to arbitrary dimensionless constants.
- Trigonometric functions accept angle or dimensionless arguments and return dimensionless results. `exp`, `log`, and `ln` require dimensionless arguments and return dimensionless results. Dimensional exponents must be dimensionless and statically evaluable.
- Every nonzero numeric literal is dimensionless. If an empirical coefficient carries units, represent it as an explicitly declared variable/parameter with a registered unit and include it in the required-unit contract; do not silently assign units to a bare number.
- A required-unit map is the authoritative evaluation frame for its listed variables, including schema variables whose canonical metadata intentionally omits a default display unit. Every selected/declared unit must still resolve to a registered unit compatible with the variable's declared dimension.
- A known dimensional mismatch must not expose a numeric result to a solver or learner. Unknown/incomplete strict contracts fail closed; legacy non-strict equations may remain explicitly classified as unknown, but never as dimensionally verified.
- Solver admission is a projection of the canonical equation inventory. Excluded equations remain inspectable with their audit/exclusion metadata, while the active solver relation list must reference the exact admitted equation objects in that inventory.

Absolute-temperature and temperature-interval conversion/quantity-kind semantics remain owned by the unit registry and evaluator's unit-frame boundary. The dimensional audit verifies physical dimension compatibility; it does not replace affine temperature conversion rules or infer a physical range from a unit.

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

### Learner answer-frame contract

The required answer unit is part of the grading frame for dimensioned quantities, not merely a display preference. A submitted dimensioned value must explicitly use the requested registered unit frame; a physically convertible alternate frame (including affine temperature units such as °C for a K target) is incorrect. Unitless input is not assigned a guessed unit from numeric coincidence or alternate-unit search. Incompatible dimensions remain incorrect independently of representation.

The sole intentional alternate-frame warning is the dimensionless ratio/percentage bridge: an equivalent explicit ratio for a percentage target, or percentage for a ratio target, receives the existing partial/warning classification (`equivalent-unit`), never full correctness. Exact requested-frame answers remain correct. This policy governs answer classification and must remain aligned with learner feedback and mastery evidence.


## HVAC psychrometric saturation properties

The production Air Properties model uses the shared phase-aware saturation-pressure service backed by the ASHRAE Hyland–Wexler ice/liquid formulation. Temperatures are passed as absolute kelvin and pressures are returned in pascals; the service validity domain is −100°C to 0°C over ice and 0°C to 200°C over liquid water. The 0°C branch convention is explicit: automatic forward evaluation selects liquid water at exactly 0°C, while inverse pressures in the narrow ice/liquid boundary gap return the shared 0°C phase boundary.

Dry-bulb and wet-bulb saturation pressures, plus the inverse dew/frost point from actual vapor pressure, use this service. A below-zero inverse is labeled **Frost Point Temperature**; the 0°C shared boundary is labeled **Dew/Frost Point Temperature**. The Liley 0–38°C equations remain only as separately named historical references and are excluded from the production solver graph.

Downstream humidity ratio, relative humidity, and moist-air enthalpy continue to use the Air Properties definitions and constants registry. The Carrier wet-bulb relation consumes the generated wet-bulb saturation pressure; it must not embed a second saturation-pressure correlation. The fixed Air Properties teaching fixture uses total pressure 101.325 kPa.

### Parser, picker, and sampler eligibility

Standards-based parser/conversion prefix permission is independent of UI picker eligibility and problem-generation sampler eligibility. Base-unit metadata may optionally declare `pickerPrefixes`; when omitted, the picker inherits the parser-valid prefix set. A contextual override narrows only the picker projection and must not alter parsing or conversion. Sampler eligibility remains governed by the existing unit-form profiles and dimension token palettes. For time, `ks` remains valid and convertible under the SI prefix registry, is excluded from picker choices by the seconds `pickerPrefixes` metadata, and remains absent from the practical time sampler profile (`s`, `ms`, `min`). Do not implement contextual exclusions as UI-specific token checks.
