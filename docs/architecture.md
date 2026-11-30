# Architecture

BSME Reviewer is a browser-based engineering study application with two independent systems:

- **Generated problems:** multi-step engineering problems built from topic equation inventories, a shared algebra/unit engine, and independently calculated ground truth.
- **Multiple-choice review:** repository question banks and user-imported banks, with separate quiz and exam workflows.

The generated-problem curriculum focuses on Mechanical Engineering subjects, including Machine Design, HVAC/Air Conditioning, and Powerplant Design. MCQ banks are independent of that topic catalog.

## Generated-problem pipeline

- Each topic is a **leaf module** containing its variable schema, canonical equation inventory, and independent ground-truth generator.
- The equation inventory includes solver-capable and derivation-only equations. The solver uses a derived projection; it does not replace or redefine the canonical inventory.
- The shared AST-based formula and algebra engine handles symbolic operations. Do not use `eval`, `new Function`, regex-based formula rewriting, or a runtime CAS dependency.
- The graph/problem engine selects reachable targets dynamically. Topics do not hardcode fixed givens, starting points, or goal lists.
- `system.js` computes physical ground truth independently of the solver. It may use the unit converter at representation boundaries, but must not call the solver to calculate the physical result.
- `createSystem({ sys })` accepts `"SI"` or `"US"` and returns the selected system, unit map (`_u`), display names (`_names`), and values for every non-abstract schema variable.
- Generation order is physical values first, display-unit selection second, and neatification last. Source draws use canonical schema units without rounding; the completed state is projected into SI/US or mixed display units using the actual sampled magnitudes. Only then are independent givens neatified in their selected units, after which dependent values are recomputed from those givens and all physical constraints are checked again.
- Physical-domain constraints are declared in variable schemas (`domain`), on equations (`constraints`), or at topic level for whole-model invariants. Bounds are expressed in canonical schema units and enforced after converting sampled/display values back to those units. Generated source states, givens after snapping, and solved outputs outside a declared domain are rejected and the problem draw is retried.

## Topics and taxonomy

- Topic source folders are the canonical curriculum structure. `scripts/gen_registry.js` generates runtime manifests.
- Topic leaves are the only places for topic `index.js` files. Do not add subject/category barrel files or edit generated indexes manually.
- When `categoryPath` is declared, it must match the actual directory hierarchy.
- Shared equations retain one canonical identity and remain topic-agnostic. Taxonomy metadata belongs to the generated topic manifest, not to equation objects.
- Keep incompatible physical assumptions or operating regimes in separate topic leaves. A topic's single generated system must satisfy all solver-capable equations in its connected state.

## Data flow and persistence

- The browser app uses native ES modules; there is no bundler.
- KaTeX is loaded from a CDN.
- Generated-problem progress and the active session use browser `localStorage`.
- Imported MCQ banks persist in `IndexedDB`.
- The application is a local browser application, not a server-backed multi-user service.

For the rationale behind these boundaries, see [Engineering Philosophy](engineering-philosophy.md). For authoring rules, see [Topic Authoring](topic-authoring.md).
