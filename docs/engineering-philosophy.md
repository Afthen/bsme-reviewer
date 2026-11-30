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


## Forward scaling and architectural evolution

7. **Design for unbounded forward expansion.** New topics, equations, unit systems, problem families, and learner workflows must fit general-purpose domain models. Do not optimize an abstraction only for the current inventory or add a special case for each new item.
8. **No backwards-compatibility constraint.** Do not retain obsolete interfaces, data shapes, or abstractions solely to preserve compatibility. Replace inadequate architecture at its source. Perform deliberate data migrations where persisted data needs transformation, but compatibility must never dictate the target architecture.
9. **Generalize at the correct boundary.** Shared behavior belongs in the shared domain engine or canonical registry, not duplicated in UI components or topic modules.
10. **Preserve physical semantics.** Dimensional equality is necessary but not sufficient for quantity equivalence. Force and mass, absolute temperature and temperature interval, and other semantically distinct quantities must remain distinct.
11. **Deterministic, reproducible generation.** Randomized problem construction must be seedable and testable. Numeric presentation must not silently change physical ground truth.

## Visual truth and spatial coherence

12. **The domain model is the drawing's source of truth.** Engineering diagrams originate from high-level physical geometry, units, and constraints. SVG markup is only a rendering projection; never treat hand-authored SVG coordinates as the physical model.
13. **Preserve 2D geometry.** Use a single uniform world-to-screen scale so angles, circles, lengths, and relative positions are not distorted. Validate references, finite dimensions, topology, and declared geometric relationships before rendering.
14. **Fail visibly on ambiguity.** Contradictory or underdetermined constraints must be rejected. Never guess coordinates merely to make a diagram look plausible.
15. **Make schematic conventions explicit.** If bearings, supports, loads, tooth profiles, or other symbols are not drawn to physical scale, label them as schematic and identify which dimensions remain proportional.
16. **Verify the rendered visual.** Inspect actual browser-rendered diagrams at desktop and mobile sizes. Check spatial relationships, proportions, label collisions, clipping, readability, and overflow. Unit tests and SVG source inspection are necessary but insufficient.

## Mandatory documentation, testing, and commit workflow

- Before implementation, read the README and all documentation relevant to the affected systems.
- During iteration, run only targeted tests. Do not repeatedly run the full suite while actively debugging.
- Once implementation is believed complete, run the full test suite and required repository audits.
- If full verification fails, return to targeted tests, diagnose and fix the root cause, then rerun full verification. Repeat until all required checks are green.
- Immediately before every commit, re-read the README, Engineering Philosophy, Development Workflow, and all affected subsystem documentation. Verify the final diff against those rules.
- Never weaken, skip, rename, or delete a meaningful test merely to obtain a green result. Never claim a check passed unless its result was observed.


## User direction and institutional memory

Project direction is supplied by the user and must persist beyond the current chat turn. Every instruction that affects priorities, architecture, implementation, workflow, validation, or product behavior must be captured in the durable conversation log and reflected in the relevant canonical documentation. Repeated instructions indicate a failure of documentation or propagation and require fixing that failure. Update canonical documentation directly on `main`; documentation-only branches and PRs are not to be created. Active implementation branches must receive applicable requirements through explicit task briefs or handoffs. Do not rely on chat history or individual agent memory as the only enforcement mechanism. The [Continuous Improvement and Branch Protocol](continuous-improvement-protocol.md) defines the operational procedure.
