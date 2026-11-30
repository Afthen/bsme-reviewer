# Engineering Philosophy

The project is built around reusable mathematical and software invariants. These principles apply to generated problems, shared engines, curriculum data, mastery, and the user interface.

## Core principles

1. **Fix root causes, not symptoms.** Trace unexpected values to the underlying mathematical, data, or state contract. Avoid local exceptions and per-variable patches that hide a shared defect.
2. **Prefer general representations.** Physical equations describe physical laws. Unit conversion, dimensional analysis, and display formatting belong to shared registries and engines—not topic-specific conversion code.
3. **Keep one source of truth.** Topic folders define curriculum structure; equation inventories define canonical relations; unit metadata defines supported units; generated registries are projections of source data.
4. **Separate concerns.** Problem generation, numerical ground truth, derivation rendering, mastery, UI state, and MCQ banks have distinct responsibilities.
5. **Validate across boundaries.** Consider SI and US behavior, numerical results, solver reachability, rendered derivations, topic taxonomy, and mastery propagation where relevant.
6. **Do not optimize by assumption.** Measure performance and complexity before making claims about startup, loading, or scaling.

## Avoid

- Hardcoded conversion factors inside physical equations.
- Unit-string conditionals or topic-specific conversion logic.
- Topic-specific solvers for algebra problems that belong in shared engines.
- Regex checks where AST inspection or rendered-math validation is required.
- Changes that hide a defect instead of correcting the shared contract.

These rules are architectural constraints, not optional style preferences.
