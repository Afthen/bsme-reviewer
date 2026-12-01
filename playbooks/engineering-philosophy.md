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


## Learning and assessment invariants

- **Preserve the learner's decision.** An instructional interface must not perform the cognitive decision that the activity is intended to teach. Do not reveal an answer by hiding or disabling every alternative until only the correct action remains.
- **Separate candidate exposure, domain validity, and assessment.** A dependency graph describes mathematical reachability and executability; it does not dictate which learner choices may be inspected. Keep all relevant candidates available, assess an explicit learner proposal, and explain why an invalid choice fails.
- **Require reasoning-bearing actions.** Prefer responses that encode the learner's model of the problem (for example, an equation together with the quantity they intend to isolate) over bare confirmation taps. Feedback should diagnose missing prerequisites, redundant work, invalid isolation, and target irrelevance without silently choosing the next step.
- **Project learner activities by allow-list, never by redaction.** Build each learner-facing exercise from explicit schema-only fields (topic/system mode, givens, targets, relation definitions, and variable metadata). Never pass the generated numeric system, expected values, or solver solution steps into the activity and hope the UI hides them.
- **A Study bundle is one scenario instance.** Every activity sharing a `bundleId` must reuse the same persisted generated-problem snapshot. Refresh restores that snapshot; if it is missing after the bundle has begun, fail closed rather than silently generate a different problem. Clear bundle snapshots when the session ends or is replaced.
- **Do not encode correctness in control availability.** In equation-identification activities, keep every eligible relation inspectable and selectable. Assess only after the learner commits an equation/output proposal; disable an option only because the learner has already used it or the activity is complete, never because the solver knows it is not the next answer.
- **Do not reveal the answer through rejection.** A rejected equation/output proposal may diagnose the class of reasoning error, but must not name the correct output variable or the next valid equation. The assessment result contract itself must not carry the correct unknown as metadata; return only the learner's proposal and a non-revealing error category. Each distinct equation/output hypothesis is one evidence event; repeating the identical hypothesis is idempotent.
- **Scaffold without pre-solving.** Hints and constraints may reduce irrelevant cognitive load, but must not eliminate the very decision the learner is practicing. A single enabled control among disabled alternatives is an answer key disguised as a user interface.
- **Isolate learner knowledge from system ground truth.** The application may retain complete numeric solutions internally, but learner-facing tools and derivations may substitute only givens and quantities the learner has correctly demonstrated. Never preload an answer into a calculator/converter or disclose an unanswered prerequisite through a downstream substitution.
- **Preserve prerequisite implications without leaking them.** When a downstream step has an independent equation path from demonstrated quantities, use that path rather than infer prerequisites. Otherwise, a correct downstream answer may credit exactly one visible unanswered direct parent as inferred-correct, then apply the same rule recursively to form a unique prerequisite chain. If the current step has multiple unresolved parents, a missing/faded parent, or a cycle, stop inference; if an inferred parent has an independent route, credit that parent but do not infer its own parents. Never infer multiple unresolved parents from one result.

## Forward scaling and architectural evolution

7. **Design for unbounded forward expansion.** New topics, equations, unit systems, problem families, and learner workflows must fit general-purpose domain models. Do not optimize an abstraction only for the current inventory or add a special case for each new item.
8. **No backwards-compatibility constraint.** Do not retain obsolete interfaces, data shapes, or abstractions solely to preserve compatibility. Replace inadequate architecture at its source. Perform deliberate data migrations where persisted data needs transformation, but compatibility must never dictate the target architecture.
9. **Generalize at the correct boundary.** Shared behavior belongs in the shared domain engine or canonical registry, not duplicated in UI components or topic modules.
10. **Preserve physical semantics.** Dimensional equality is necessary but not sufficient for quantity equivalence. Force and mass, absolute temperature and temperature interval, and other semantically distinct quantities must remain distinct.
11. **Deterministic, reproducible generation.** Randomized problem construction must be seedable and testable. Numeric presentation must not silently change physical ground truth.
- **Engineering-wide unit completeness.** The canonical unit system must cover documented units used across engineering disciplines, not merely the current BSME topic inventory. Audit coverage against authoritative SI, conversion, and discipline-specific references; retain a traceable inventory of included forms and known exclusions. A new unit family is a registry extension, not a UI exception.
- **Model conversion semantics explicitly.** Linear scale, affine offset, logarithmic, contextual/reference-state, and lookup-based measurement scales are different conversion models. Never assign a fixed factor to a context-dependent unit or convert distinct quantity kinds merely because their dimensions coincide.

12. **Preserve complete equation invariants during presentation.** A set of individually valid givens can still violate a coupled equation. Domain bounds and pairwise inequalities do not replace equation-level invariants such as `L-a-b=0`. Neatification, unit sampling, and display rounding must preserve the full physical state, including relationships whose variables are not all selected as givens.
13. **Represent multi-variable physical laws explicitly.** Use reusable linear constraints with canonical-unit normalization, coefficients, residuals, and scale-aware tolerances where a relation must hold across multiple variables. Keep topic-level validation and equation-path validation tied to one canonical constraint definition.

## Adversarial robustness — actively try to break the system

12. **Assume every system can fail until it survives deliberate attempts to break it.** Do not limit verification to expected inputs, happy paths, or tests derived from the implementation. Actively search for counterexamples that violate assumptions, expose hidden coupling, corrupt state, or produce physically or mathematically impossible output.
13. **Attack invariants at their boundaries.** Exercise minimum/maximum values, zero and near-zero values, sign changes, extreme magnitudes, precision loss, mixed units, malformed and missing data, contradictory constraints, underdetermined systems, invalid references, repeated operations, reordered events, interrupted workflows, concurrency, and recovery after partial failure—as applicable to the subsystem.
14. **Use independent adversarial oracles.** Derive expected behavior from domain laws, independent calculations, metamorphic properties, or separately implemented checks. Avoid tests that merely repeat the implementation's own assumptions or mirror its algorithm.
15. **Turn every discovered failure into a root-cause correction and regression test.** Fix the violated invariant or architectural boundary, not only the triggering example. Preserve the failing input/sequence as a regression case. Never weaken a test or relax a constraint merely to make the suite green.
16. **Treat surviving attacks as evidence, not proof.** A system that withstands a broad, documented set of deliberate failure attempts earns increased confidence; no finite test set proves absolute robustness. Record attack surfaces, attempted cases, results, remaining blind spots, and any untested risk. If an attack succeeds, the system is not robust at that boundary.

The operating rule is simple: always try to make the system fall. If it does not, expand the attack surface and try again. Normal tests establish expected behavior; adversarial testing probes whether the system deserves to be trusted.

## Visual truth and spatial coherence

17. **The domain model is the drawing's source of truth.** Engineering diagrams originate from high-level physical geometry, units, and constraints. SVG markup is only a rendering projection; never treat hand-authored SVG coordinates as the physical model.
18. **Preserve 2D geometry.** Use a single uniform world-to-screen scale so angles, circles, lengths, and relative positions are not distorted. Validate references, finite dimensions, topology, and declared geometric relationships before rendering.
19. **Fail visibly on ambiguity.** Contradictory or underdetermined constraints must be rejected. Never guess coordinates merely to make a diagram look plausible.
20. **Make schematic conventions explicit.** If bearings, supports, loads, tooth profiles, or other symbols are not drawn to physical scale, label them as schematic and identify which dimensions remain proportional.
21. **Verify the rendered visual.** Inspect actual browser-rendered diagrams at desktop and mobile sizes. Check spatial relationships, proportions, label collisions, clipping, readability, and overflow. Unit tests and SVG source inspection are necessary but insufficient.

## Mandatory documentation, testing, and commit workflow

- Before implementation, read the README and all documentation relevant to the affected systems.
- During iteration, run targeted tests. Add adversarial cases early, not only after implementation is complete.
- Once implementation is believed complete, run the full test suite and required repository audits.
- If full verification fails, return to targeted tests, diagnose and fix the root cause, then rerun full verification. Repeat until all required checks are green.
- Immediately before every commit, re-read the current product README from the product worktree, this philosophy, `playbooks/development.md`, and all affected product-domain reference documentation from the same exact `origin/main` base. Verify the final diff against those rules.
- Never weaken, skip, rename, or delete a meaningful test merely to obtain a green result. Never claim a check passed unless its result was observed.


## User direction and institutional memory

Project direction is supplied by the user and must persist beyond the current chat turn. Every instruction that affects priorities, architecture, implementation, workflow, validation, or product behavior must be captured in the durable conversation log and reflected in the relevant canonical documentation. Repeated instructions indicate a failure of documentation or propagation and require fixing that failure. Repository meta-development policy and procedures belong in the canonical playbooks on `ai/operating-system`; product-domain technical contracts belong in the product documentation on `main`. Do not copy meta-development playbooks back to `main` or move product-domain reference contracts into the AI control plane. Product-documentation changes should follow the branching and integration process in `playbooks/continuous-improvement-protocol.md`; implementation branches must receive applicable requirements through explicit task briefs or handoffs. Do not rely on chat history or individual agent memory as the only enforcement mechanism.


## Knowledge-state isolation — ground truth is not learner knowledge

The system may know every generated value; the learner-facing activity must not reveal a value the learner has not established.

- Treat generated ground truth, solver-derived values, and demonstrated learner knowledge as separate states. A value enters the learner-known set only when it is a problem given or the learner has correctly answered the corresponding step.
- Every learner-facing derivation must be rendered from a projection of that known set. Unknown derived variables remain symbols; never substitute their hidden numeric ground-truth values into a later step.
- Search the equation graph for an independent derivation that uses only demonstrated inputs. If one exists, use it. Otherwise retain the unresolved prerequisite symbol rather than silently solving the step for the learner.
- A correct downstream answer may credit the unique, visible prerequisite chain implied by the generated DAG, following exactly one unanswered direct parent at a time and only when no independent equation route exists. Stop at branching, missing, faded, or cyclic dependencies, or when an ancestor has an independent route. Never infer several independent parents from one downstream result; validate the downstream answer and each inferred prerequisite against generated ground truth.
- Calculation aids must begin from a neutral input, never the generated answer. The unit converter starts at 1 and owns its initial value; callers cannot inject the problem's hidden answer.
- These are domain invariants, not UI conventions. Enforce them in the core knowledge projection and assessment path, and test the initial render, restored state, alternate equation paths, multi-step dependencies, and adversarial input sequences.
