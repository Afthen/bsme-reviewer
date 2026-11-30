# BSME Reviewer

A browser-based engineering study application with two modes: **generated engineering problems** and **multiple-choice review/exams**. The problem engine builds multi-step questions from topic equation inventories and their solver projections, uses an in-repository AST-based algebra and unit engine, checks answers, and renders worked LaTeX derivations. The MCQ mode runs repository question banks and user-imported banks. A mastery system records learning activity and influences problem selection and cognitive fading.

The current topic catalog is focused on Mechanical Engineering subjects, including Machine Design, HVAC/Air Conditioning, and Powerplant Design. The MCQ system is a separate question-bank format and is not inherently limited to those topics.

- **Runtime:** Browser application using native ES modules; no bundler is required. KaTeX is loaded from a CDN.
- **Persistence:** Browser-local state and the active generated-problem session use `localStorage`; user-imported MCQ banks use `IndexedDB`. The current problem, answered/revealed steps, and in-progress numeric inputs are restored on refresh. This is not a server-backed multi-user service.
- **Run locally:** From the repository root, run `npm run gen:registry`, then `python3 -m http.server` and open `http://localhost:8000`.
- **Node version:** Use Node.js 22 for the test/tooling workflow.
- **Canonical verification:** `npm test` runs via the cross-platform runner (`scripts/run_tests.js`), regenerates registries, runs the test suites, and tees real-time streaming output to the terminal and `tmp/test_out.txt`.
- **AI context map:** `npm run skeleton` emits a compact repository map. It is an index, not the source code: use the context commands below to inspect implementations.
- **AI context loop:** `npm run ctx` processes directives in `tmp/ctx_req.txt`, writes results to `tmp/ctx_res.txt`, and maintains the delivery ledger in `tmp/ctx_cache.txt`.
- **Registry maintenance:** `npm run clean:mcqs` sanitizes repository MCQ data; `npm run gen:registry` regenerates the topic and MCQ manifests. `npm test` runs the configured pipeline.
- **Patch application:** `npm run apply` applies a patch bundle from `tmp/patch.txt` by default.

---

## 0. Working with an AI model: repository tools and workflow

This section is the quick-start manual for the repository's own AI-assisted workflow. It exists so a model can inspect the relevant implementation and diagnostics early, rather than spending turns asking what tools exist.

### 0.1 What context the model receives

The generated repository skeleton is intentionally slim: normally one line per file, with imports/exports and selected symbol names. It does **not** include full function bodies, complete signatures, or reliable line ranges. The skeleton also embeds a **dynamically trimmed README excerpt**; that excerpt is not this complete README. In the current slim mode it retains the overview, AI tools, engineering rules, architecture, testing, Definition of Done, and commit guidance, while omitting the detailed domain sections 4–9. Treat this file as the full project guide and request the relevant omitted section with `READ README.md:a-b` when needed.

The context loop is a deterministic repository interface for an external AI workflow, not an LLM or autonomous agent embedded in the application. The model supplies directives; the local workflow runs them against this checkout and returns the result. Do not infer implementation details from a filename, symbol name, skeleton summary, or README example. They are navigation hints. Read the real implementation before proposing a code change, and read the exact target before constructing a patch.

### 0.2 Sending context requests & Brainstorming Transparency

The `npm run ctx` inspection loop is an integral part of the **brainstorming and diagnostic phase**. 

**Radical Transparency Invariant:** Never emit isolated, uncommunicative directive codeblocks. Always explain your technical reasoning openly before requesting context:
1. State what hypothesis you are testing and what you learned from earlier deliveries.
2. Explain *why* specific files, symbols, or line ranges are being inspected.
3. Place the batch of inspection directives in **one fenced `text` block at the end of your response**, then stop.

The current request limits are **16 directives** and **1,024 output lines**. Directives beyond the limit are not run; output beyond the line budget is truncated or refused by the relevant handler. The response header reports the budget used.

Example:

```text
OUTLINE src/core/problem_gen.js
READ src/core/problem_gen.js#buildGraphPath,determineGraphDistance
TOPIC hvac_air_properties
GRAPH hvac_air_properties target=SHR sys=SI
```

Fulfillments in `tmp/ctx_res.txt` format each delivered block with its directive verb in the fence info string (e.g. ```` ``` READ: path/to/file (lines a-b of N) ````), mirroring `ctx_req.txt` and `patch.txt`.

### 0.3 Source-navigation commands

| Directive | What it returns | When to use it |
|---|---|---|
| `READ path#symbol[,symbol2]` | Exact extracted JavaScript symbol bodies (functions/constants); multiple symbol names are allowed. | Preferred way to inspect a known implementation unit. |
| `READ path:a-b` | Requested source-line range; it may snap outward to an enclosing JavaScript symbol when the expansion is no more than 48 lines. | Read a known region or a non-JavaScript file. |
| `READ path:-N` | Last `N` lines of a file. | Inspect endings, exports, or configuration tails. |
| `READ path` | Full file when it is within the 512-line full-read limit; larger files return an outline instead. | Small files only. |
| `OUTLINE path` | JavaScript symbol names and their line ranges for one file. | Find the exact function/constant to read in a large file. |
| `GREP [-C n] [-i] [-E|-f] term [@ scope[,scope2...]]` | Matching lines with optional context. `-i` is case-insensitive; `-E` enables JavaScript regex; `-f` enables ranked fuzzy matching; `-C n` adds context lines. | Find call sites, contracts, error strings, and approximate identifier spellings. |

`GREP` accepts **multiple comma-separated scopes**, including optional line ranges, for example:

```text
GREP -i -C 2 requiredUnits @ src/topics,src/core
GREP -E "build(Graph|SingleGraph)Path" @ src/core/problem_gen.js:1-300
GREP -f buildGraphPth @ src/core
GREP -f "mastery decay" @ src/mastery
```

A scope must resolve inside the repository and must exist. When no scope is supplied, `GREP` searches the script's configured search roots. If the output is truncated, narrow the scope or reduce context. The old note that multiple scopes fail or lock out `GREP` is obsolete; multi-scope search is supported and covered by `test/ctx_test.js`.

`-f` performs case-insensitive lexical fuzzy matching. Query words are ANDed and can match complete identifiers, camelCase parts, or underscore-separated parts. It ranks candidate lines using inflection normalization, bounded edit distance, and character n-gram similarity; each result shows its rank and similarity percentage. `-f` is a discovery aid, not semantic search: it does not infer synonyms or concepts. It is mutually exclusive with `-E`. Ordinary `GREP` remains literal and never silently falls back to fuzzy matching.

### 0.4 Domain and engine-inspection commands

| Directive | What it inspects | Best use |
|---|---|---|
| `TOPIC topic` | One-page summary of a topic's `varsDb`, complete equation inventory, derivations, solver projection, and contracts. | Understand a topic before editing its schema or equations. |
| `REGISTRY [units\|prefixes\|dims\|constants\|palettes\|coupled ...]` | Live engine registries; bare `REGISTRY` reports section row counts. | Check whether a unit, prefix, dimension, constant, palette, or coupled-variable group already exists. |
| `GRAPH topic [givens=A,B] [target=X] [sys=SI\|US]` | Solver-projection reachability, degrees of freedom, and an unrolled solution graph. | Check whether a topic can solve a target from candidate givens. |
| `DERIVE topic rel target [{u}] [sys=SI\|US]` | One relation/target derivation, including the four-row layout constraint and numerical oracle check. | Inspect a single equation's solve direction and rendered conversion steps. |
| `UNIT expr` | Unit parse, 7D dimensional vector, base scale, affine offset, and companion information. | Diagnose an unknown, malformed, or dimensionally unexpected unit. |
| `CONVERT unitA -> unitB` | Conversion factor-label decomposition and canonical-scale verification. | Diagnose scale ratios and how a conversion should be represented. |
| `SOLVE "formula" target` | CAS variable isolation and the isolated expression/LaTeX. | Test whether the formula grammar and algebra isolator can solve for a variable. |
| `HYGIENE [topic\|all]` | Static topic/schema checks, including orphans, collisions, and native degree-symbol rules. | Check schema and authoring invariants without running the full matrix. |

### 0.5 Failure and derivation diagnostics

| Directive | What it does | Best use |
|---|---|---|
| `FAILURES [topic]` | Runs the derivation matrix and groups failures by relation/target; includes a minimal `TRACE`-ready case and boxed-answer/derivation information. The all-topic run can be slow. | Start here when a matrix or generation test fails without an obvious cause. |
| `TRACE topic[SI\|US] relation -> target {tok:unit, ...} [seed=N]` | Re-runs a supplied matrix case through unit solving and reports non-canonical scalars with the stack frames that created them. Without `seed=`, it tries both matrix seeds. Output is capped at 128 lines. | Use the exact case line from `FAILURES` or test output; do not invent a case. |
| `AUDIT-LATEX [topic\|"tex"]` | Checks KaTeX/LaTeX formatting conventions such as spacing, commas, percent signs, and degree symbols. | Inspect statement or derivation markup. |
| `AUDIT-STEP topic rel target [{u}] [sys=SI\|US]` | AST-native structural audit of a single derivation. | Find structural issues that are hard to see in rendered output. |
| `RENDER-STEP topic rel target` | Shows a visual wireframe and phase-by-phase layout progression for a step. | Diagnose conversion placement and fraction-tower layout. |
| `PROBLEM-STEPS topic [sys=SI\|US] [seed=N]` | Shows a complete generated problem progression, including cognitive fading. | Inspect how a relation path becomes a learner-facing problem. |
| `STEP-AST topic rel target` | Shows the expression AST alongside rendered KaTeX. | Compare mathematical structure with its displayed form. |
| `DIFF-STEP topic rel target1 vs target2` | Structurally compares isolated formulas/targets. | Check whether two solve directions produce consistent structures. |
| `DIFF-DERIVE topic rel target` | Compares SI and US derivations. | Investigate system-specific behavior. |
| `ROUNDTRIP-STEP topic rel target [{u}]` | Compares numerical AST physics evaluation with the rendered derivation's numerical result. | Investigate a mismatch between calculation and displayed math. |

The command names and accepted grammar are registered in `scripts/fulfill_ctx.js`; that handler table is the authoritative list. If this README and the handler disagree, inspect the handler and tests, then correct this README.

### 0.6 Recommended investigation sequence

1. **Locate:** Run `OUTLINE` on the likely file, or `GREP` when the implementation location is unknown.
2. **Understand:** Read the exact symbol with `READ path#symbol`. For topic-level questions, use `TOPIC`, `GRAPH`, and `REGISTRY` as appropriate.
3. **Reproduce/measure:** Use the narrowest relevant test. For matrix failures, use `FAILURES` and then pass a real failing case to `TRACE`. For derivation layout, use `DERIVE`, `AUDIT-STEP`, `RENDER-STEP`, or `STEP-AST`.
4. **Design first:** Explain the root cause, general invariant, affected files, and regression test. Stay in brainstorm mode until the user explicitly authorizes code.
5. **Patch safely:** Read the exact target code before emitting a diff or full-file replacement. Never reconstruct unseen code from the skeleton or from a partial excerpt.
6. **Verify:** Run the narrow test while iterating, then `npm test` before calling the change complete. Report what was actually run and any failures.

Do not request context already present in the conversation. Prefer symbol reads over hand-calculated line ranges. Use specialized diagnostics only when their output answers the suspected failure; do not run every diagnostic by default.

### 0.7 Context cache behavior

`npm run ctx` maintains a delivery ledger in `tmp/ctx_cache.txt`. It stores hashes and delivery metadata, not source text. Repeated source requests can return a cache marker; overlapping `READ`/`GREP` requests return only source lines not previously delivered. Identical computed diagnostic outputs can also be marked as already delivered. Changed lines and lines at new positions are sent again.

A full `READ` can satisfy a later excerpt request, but a `GREP` excerpt does not satisfy a later full `READ`. Reset the ledger with `npm run ctx -- --reset`. Running `npm run skeleton` starts a new context boundary and clears the ledger.

### 0.8 Applying code changes through the repository patch tool

When the model is not editing the working tree directly, it should emit the repository's patch format; the user can apply it with `npm run apply` (default input: `tmp/patch.txt`). The context directives are for inspection/diagnostics; they do not edit source files. The parser accepts `DIFF` (the canonical partial-edit label; lowercase `diff` remains accepted for backward compatibility), `subst`, and full-file drop-in blocks.

- Use a fence labelled `DIFF path/to/file.ext` for partial edits. A block can contain multiple hunks. Each hunk uses `<<<<` / `====` / `>>>>`; `<<<< expect=N` asserts the exact number of matches (default `1`). A directory path applies a hunk across that scope. A hunk whose replacement is already present is a no-op.
- Use a fence labelled `subst scope=<file|dir> expect=N` for one literal replacement applied to exactly `N` matches across a scope. It is atomic. `DIFF` (including the legacy lowercase `diff` alias) and `subst` fences parse hunk markers.
- Use a `FILE: path/to/file.ext` header followed by a language-fenced full-file block for a complete replacement. `FILE:` declares the target file; a full-file replacement consumes that header. A `subst` block clears a sticky `FILE:` header.
- Use `DELETE: path/to/file.ext` or a fenced ````delete path/to/file.ext```` block to delete a file. `scripts/apply_patch.js` strictly honors dry-run mode: deletions and file writes are verified and staged in preview, and executed via `fs.unlinkSync` only upon confirmation.
- Prefer the path in the fence info string. The `FILE:` form remains accepted for full-file replacements and compatibility.
- Use three-backtick fences for patch blocks. If a block contains a line beginning with a run of `N` backticks where `N >= 3`, fence the outer block with `N+1` backticks.
- Use four-character hunk markers unless the block itself contains literal four-character markers; then use at least five matching marker characters.

Partial-edit example:

```DIFF path/to/file.js
<<<<
exact existing lines
====
replacement lines
>>>>
```

Full-file replacement example:

````markdown
```FILE path/to/new_file.js
// complete replacement file
```
````

The patch parser/applier lives in `scripts/lib/patch_parse.js` and `scripts/lib/patch_apply.js`; `scripts/apply_patch.js` is the CLI entry point. Do not claim a patch was applied unless the tool was actually run and its result checked.

---

## 1. Engineering Philosophy: General Invariants & Root Causes

The repository is designed around reusable mathematical and software invariants. Treat the following as engineering principles, not as a blanket performance guarantee:

1. **Use generated registries instead of hand-maintained indexes.** Topic leaves and MCQ sets are discovered by `scripts/gen_registry.js`, which generates `src/topics/index.js` and `src/mcq/index.js`. Add content in the supported leaf/set layout, regenerate the registries, and let tests verify discovery. Do not claim constant-time startup or zero central-code changes without measuring the actual loading path.
2. **Fix root causes, not symptoms.** When a value is unexpected, trace the mathematical or data-contract breakdown at the foundational layer. Avoid per-variable scalar patches, hardcoded string branches, and local exceptions that conceal a general defect. Use `TRACE` when the source of a numeric artifact is unclear.
3. **Prefer general mathematical representations.** Units are represented through dimensional data and scale/offset semantics. Scale parity, affine temperature companions, and factor-label decompositions should arise from shared unit definitions and algorithms, not duplicated per-topic conversion code.
4. **Avoid tunnel vision.** Evaluate changes across the canonical equation inventory and solver projection, SI/US/MIXED behavior, numerical evaluation, rendered derivations, and mastery propagation where relevant.
5. **Anti-patterns to avoid:**
   - Do not branch on unit strings (for example, special-case `°F`) to determine physical scale; use registered unit semantics.
   - Do not duplicate hardcoded conversion constants or private scale tables. `definitions.js` and `scales.js` are the relevant shared sources of unit/conversion data.
   - Do not add per-variable conversion logic; route conversions through the unit parser, dimensions, and registry.
   - Do not use broad regex assertions as substitutes for AST and rendered-math validation.
   - Keep coupled thermodynamic state outputs in a coherent unit frame where the topic contract requires it.
   - Do not add topic-specific solvers for equations that should be handled by the shared formula parser, algebra isolator, and graph/problem engine.
   - Keep unit-string producers compatible with the grammar consumed by the unit parser and derivation builder (see section 6.2).

---

## 2. Hard Rules (Non-Negotiable)

These are the repository's authoring and maintenance contracts. Some are checked directly by tests; others are design constraints that reviewers must enforce. Do not assume a rule is tested merely because it appears here. When a rule appears inconsistent with the implementation, inspect the relevant source and tests and update the documentation rather than preserving a stale claim.

### Math and Formulas
- **R1. Equations are canonical entities.** Every topic owns one `equations` inventory, including equations that the numerical CAS cannot solve. The solver consumes only the solver-capable projection; never create bespoke per-topic solvers or hardcoded solution orders.
- **R2. AST only.** All symbolic operations pass through `src/cas/ast.js` and `src/cas/algebra.js`. No regex rewriting of formulas, no `eval` / `new Function`, no runtime CAS dependencies.
- **R3. Obey formula language rules (section 5).** Explicit `*`, parenthesised exponents, exactly one `=`, trig arguments must be a bare angle variable.
- **R4. Case-sensitive canonical keys.** Variable keys match `[A-Za-z][A-Za-z0-9_]*` (`P_d`, `D_P1`, `m_cw`). Never lowercase or normalize keys. LaTeX formatting belongs in `symbol`, never in the canonical key.
- **R4a. First-principles derivations are equation graphs.** A canonical equation's physical/theoretical development is distinct from solving it for a requested variable. Store authored `derivation` metadata on the equation entity. Derivation nodes reference canonical equations by `equationId`; directed edges express dependencies or transformations. Graphs must be acyclic and all references must resolve within the topic inventory. Render equations from their canonical entities; never duplicate equation TeX in derivation nodes or invent derivations/references at runtime.

### Physical Units & Dimensions
- **R5. Equations contain no representation-conversion factors.** Physical relations express the mathematical/physical law, not unit-system arithmetic. Never embed conversion constants such as `25.4`, `1000`, `60`, `3600`, `12`, `550`, or `2*pi` to move between units. Use the unit registry and conversion engine at representation boundaries. Genuine mathematical/geometric constants (for example, `pi` in a circle's area) remain part of the law.
- **R6. Unit contracts and empirical classification are separate.**
  - `requiredUnits` declares the exact unit frame in which a relation must be evaluated and, when the target is requested, the unit in which the answer is required. It does not by itself make an equation empirical.
  - An equation with a strict unit contract is classified as empirical when its output unit is absent/unknown or recursive dimensional analysis finds that the RHS does not match the declared output dimension. Such relations must retain their empirical contract rather than being treated as universal physical laws.
  - Dimensionally consistent empirical correlations must still declare `classification: "empirical"` explicitly; dimensional consistency alone does not prove universality.
  - Differing mathematical formulations between SI and US: declare `variants.SI` and `variants.US`. Use variants for genuine model differences, not to encode unit conversions.
- **R7. Register units and selectable forms.** Atomic units, dimensions, scales, quantity kinds, affine/companion relationships, aliases, and prefix permissions belong to `BASE_UNITS` metadata in `src/cas/units/definitions.js`. Complete selectable expressions belong to the derived `UNIT_FORM_REGISTRY` declared there: each form carries its SI/US membership, consumer roles (`picker`, `sampler`, `scale`, `factor`), sampler complexity, and any registered expression expansion. The `factor` role marks compound forms eligible to act as canonical conversion peers; it is derived from form metadata rather than inferred from a dimensional coincidence. Unknown atoms fail validation. Prefix acceptance is exactly the base unit’s `prefixes` metadata; suffix and compact spellings are explicit aliases, never a parser-wide suffix rule. The unit-expression parser may still evaluate general products and quotients for physical algebra, but the XMB only offers registered forms or partial compositions that are subsets of a registered form. A converter target must normalize to a registered choice, regardless of whether an arbitrary expression happens to be dimensionally equivalent.
- **R8. Absolute Temperature Is a Quantity Kind.**
  - Absolute temperature points (`K`, `°C`, `°F`, `°R`) are distinct from temperature intervals (`ΔK`, `Δ°C`, `Δ°F`, `Δ°R`). Point/interval arithmetic and conversions must preserve that distinction; affine offsets belong only to the unit registry.
  - Relations that require absolute temperature declare their strict frame. Liley saturation-pressure correlations, for example, require `t_db`, `t_wb`, or `t_dp` in `K`; the unit engine converts Celsius/Fahrenheit givens into that frame.
  - A strict target unit is also the student's answer unit. If the target is required in `K`, the displayed answer label is `K` and a Celsius-valued answer is numerically incorrect even when physically equivalent. The same rule applies to angular versus cyclic speed (for example, `rad/s` versus `rpm`).

### Topics and Data Contracts
- **R9. Ground truth is independent of the solver.** `system.js` independently computes physical values and never calls the formula evaluator, graph solver, or problem solver. It may call the unit converter only at representation boundaries (for example, converting a generated input or independently computed result between registered units). Do not use the equation solver or unit engine to calculate the underlying physical relationship. Keep conversion-boundary arithmetic covered by independent regression tests.
- **R10. `createSystem` contract.** `createSystem({ sys })` accepts `"SI"` or `"US"`, returns `sys`, `_u` (unit map), and `_names`, and provides values for every non-abstract variable in `varsDb`. SI-only topics ignore `sys` but still return `sys: "SI"`.
- **R11. Globally unique equation IDs** (`eq_<topic>_<name>`); shared equations are imported as the same canonical entity, never redefined locally.
- **R12. Shared equations stay topic-agnostic.** Equations used by multiple topics may be the same object in several topic inventories. Never mutate or decorate them with subject/category/topic fields. The generated topic manifest owns taxonomy; equation entities own mathematical identity and optional solver/derivation capabilities.
- **R13. Clean schemas.** Zero orphan variables, zero duplicate formulas within a topic, and zero alias collisions across `varsDb`.
- **R14. Honest engineering data.** Every constant, table value, and coefficient must carry a source comment (textbook, equation/table, page).

### Mastery, Direction-Agnostic Graphs & Cognitive Fading
- **R15. Complexity-derived fractal mastery.** Every mastery-eligible formula has intrinsic complexity $c$, computed from the canonical solver AST's semantic node count; grouping nodes carry no mass. Derivation-only equations without solver ASTs use a mathematical-token count of canonical TeX. The registry generator writes this same $c$ into lightweight metadata, and lazy topic loading recomputes it through the same function. The same $c$ is formula material mass and Beta-prior strength $\operatorname{Beta}(c/2,c/2)$, so one observation moves an easy formula's estimate more than a hard formula's. Evidence is stored as discounted success/failure sufficient statistics, not a bounded attempt list. Let the active review pool have unique material mass $M=\sum c_i$, formula count $N$, and mean complexity $\bar c=M/N$. Each answer to a formula of complexity $c_a$ advances one global exposure coordinate by $\Delta h=c_a/(M\bar c)$. Formula $i$ retains prior evidence by $\exp(-c_i\Delta h)$; hard formulas therefore forget faster and easy formulas more slowly. The target's answer is recorded at the end of its own work interval, so that event reinforces its own formula but ages every other formula. A pool pass therefore ages a formula through the other formulas' work, not through its own answer; a one-formula pool has no cross-formula forgetting until the learner practices other material. Pool changes affect only future exposure increments; past work is never rescaled. This is accumulated practice exposure, not wall-clock time: the app does not age mastery while unused. Generating, restoring, refreshing, rerendering, or skipping a problem adds no exposure.
- **R16. Variant-aware planning.** Graph reachability calls must receive the active system context: `canSolveTarget(givens, goal, solverRelations, S)`.
- **R17. Separate taxonomy from evidence identity.** `categoryPath` mirrors the actual parent-directory chain and `getTopicAncestors` resolves that path from the topic's nearest parent back toward its subject. The taxonomy determines organization, material aggregation, and hierarchical selection; it does not synthesize learner evidence or create mastery priors. Formula evidence is keyed by canonical `masteryId` across the curriculum. Prerequisite transfer occurs only through explicit solution-graph reinforcement/penalty events. Never flatten a nested path to the legacy `category` field in a UI, registry, or taxonomy consumer.
- **R17a. One taxonomy, one conserved mastery projection.** In generated-problem mode, the topic selector and mastery visualization use the same recursive ontology. `TOPIC_MANIFEST` owns `Subject → category folders at arbitrary depth → Topic`; each topic's complete `equations` inventory contributes Formula references, including derivation-only equations. Solver capability does not determine taxonomy membership. Formula material is weighted by intrinsic complexity. A shared mastery identity divides its material among owning topic references, so the shares sum to one canonical formula mass; it nevertheless has one global evidence posterior and one latent draw. A subtree summary carries an identity-indexed contribution map, not just a scalar average: combining children adds material shares for matching identities before calculating mean, coverage, and variance. That preserves covariance for shared formulas and makes the result invariant to arbitrary regrouping, reparenting, or added taxonomy depth. Parent means are ratios of conserved extensive sums; posterior variance is $\sum_k w_k^2\operatorname{Var}(p_k)/(\sum_k w_k)^2$ after identity shares have been recombined. Unassessed formulas use the neutral posterior internally and remain visibly unassessed (`—`) until evidence exists; effective evidence coverage fades back to unassessed as all observations are forgotten. The selector's active-pool projection reallocates shared mass only among currently selected topics, while the all-topic mastery tree uses the complete generated projection. The header checklist remains reserved for MCQ quiz-bank selection.
- **R17b. Recursive posterior weak-point sampling.** Generated-problem selection follows the `TOPIC_MANIFEST` filesystem ontology (`Subject → category folders at arbitrary depth → Topic`) and considers only selected topics. Draw one mastery sample from each formula identity's Beta posterior, reusing that same draw wherever a shared identity appears. At every sibling set, pool descendant draws by conserved material mass and descend into the child with the lowest sampled mastery. Repeating the draw yields the selection probabilities as the probability of being the weakest branch. This is Bayesian/Thompson exploration: well-supported mastery gaps sharpen selection, while uncertain formulas remain eligible without a probability floor, manually tuned softmax temperature, or a CV-matching patch. Never flatten the taxonomy into one global draw.
- **R18. Direction-Agnostic Problem Solving.** Topics define only the physical network (`varsDb`, `equations`, `createSystem`). There are zero hardcoded starting points, fixed givens, or static goal lists. An engineer must be able to solve problems forwards, backwards, or diagonally.
- **R19. Dynamic Per-Problem Deliverables & Cognitive Fading.** Problem goals are determined dynamically at runtime based on topological distance and mastery level. Mastered intermediate steps ($\text{mastery} \ge \text{FADING THRESHOLD}$) are omitted from statement prompts and **literally hidden** from the interactive solution flow, while the active problem's final deliverable always remains active.

### Derivations & Unit Layout (The Visual Invariants)
- **R20. Textbook derivations.**
  - **Native Degree Symbol:** Native `°` only, never `\circ`, `^\circ`, or `^{\circ}`.
  - **Zero Leading Space in `\text{}`:** Use `\text{kW}`, never `\text{ kW}`.
  - **Strict `\,` Spacing:** Numbers and variables are separated from units by LaTeX thin spacing (`5{,}186{,}450 \, \cfrac{\cancel{\text{Btu}}}{\cancel{\text{h}}}`), including inside compound fraction bars. Zero commas before physical units.
  - **Universal Percent Mirroring:** Percentages render strictly as `\text{\%}` (and `\cancel{\text{\%}}` when cancelled), mirroring all other text units. Never write raw `%`.
  - **Additive Factoring:** Like-unit sums and differences factor outside parentheses: $(a \pm b) \, \text{unit}$ (e.g. $(10 + 20) \, \text{kW}$). Mismatched terms convert in-situ to the target unit before evaluation.
  - **In-Situ Conversion Default:** Unit conversions are placed immediately adjacent to the token being converted by default.
  - **The Hard 4-Row Fraction Tower Cap:** A compound fraction tower may not exceed 4 vertical visual rows (2 in numerator, 2 in denominator). Stepping down to the main line ($A/B \cdot E/F$) occurs *only* if in-situ placement would exceed 4 rows, or for single-dimension Option B scaling that preserves an intact compound target unit.
  - **The "Omit 1" Rule:** Never write a coefficient of $1$ before a unit token ($\cfrac{\text{kg}}{2.20462 \, \cancel{\text{lb}}}$, $\cfrac{\text{kW}}{1{,}000 \, \cancel{\text{W}}}$, $\cfrac{\cancel{\text{h}}}{60 \, \cancel{\text{min}}}$).
  - **Scalar Multiplier Placement:** Scalar multipliers sit outside the unit fraction: $60 \, \cfrac{\cancel{\text{h}}}{\cancel{\text{min}}}$, never $\cfrac{60 \, \cancel{\text{h}}}{\cancel{\text{min}}}$.
  - **Cancellation Hierarchy:** Wrap the highest possible AST node with `\cancel{}`. Whole-unit cancellation ($\cancel{\cfrac{\text{kJ}}{\text{s}}}$) is canonical; component-level cancellation ($\cfrac{\cancel{\text{Btu}}}{\cancel{\text{h}}}$) is used only as fallback when components cancel in separate places.
  - **No Fused Scalars:** Every displayed conversion scalar is a decade or a single registered same-dimension atom ratio (optionally raised to an integer power as `(root)^p`). A product of different ratios (e.g. $737.562 \times 0.453592 = 334.553$, or $1000 \times 3600^3$) is never emitted as one number; it is factored per atom pair.
- **R21. Specific Energy Notation.** Quantities per unit mass ($\text{kJ/kg}$, $\text{Btu/lb}$) strictly use lowercase symbols ($q_A, q_R, w_{net}, h$), reserving uppercase ($Q, W, P$) for total energy or power.
- **R22. Number formatting & hierarchical display floor.** Displayed values pass through `fmtSigFig` (positional up to 6 significant figures, max 6 decimal places by default); `fmtScale` delegates to it. Computation is never capped: scalars stay at 6 significant figures with no decimal cap. The sampler prefers `MIN_DISPLAY_MAGNITUDE` (0.0995) when choosing units, and non-constant displayed values target `displayFloorOk` (`|v| >= MIN_DISPLAY_FLOOR = 0.001`). When a generated problem value fails the display test, the problem-generation path resolves it hierarchically and recursively: (1) switch to a smaller (or larger) registered unit scale, (2) backsolve through the DAG (`isolateVariable`) and retry step 1 across all variables, then (3) collect any remaining failing numbers into `sciVars` and render them in scientific notation ($m \times 10^{k}$).

### AI Collaboration, Testing & Process
- **R23. Never make a red test invisible.** No renaming, skipping, narrowing globs, loosening tolerances, or deleting tests. Fix the root cause.
- **R24. Bug fixes ship with regression tests.** Tests that touch mastery use real mastery functions (`recordAttempt`, `getDecayedMastery`), not constant stubs.
- **R25. Report honestly.** State files changed, test output, and anything that could not be verified.
- **R26. Brainstorm mode by default & Radical Transparency throughout.** Always operate in brainstorm mode first to analyze root causes, establish mathematical invariants, and verify alignment. Maintain complete, unreserved transparency in your reasoning during all diagnostic steps, discussions, and context requests; explain hypotheses and findings before issuing inspection directives. Never write code or emit diffs until given explicit permission to proceed.
- **R27. Canonical diff syntax & fence nesting.** When authorized to write code, put the target path in each fence info string (```DIFF path/to/file.ext, or ```javascript path/to/new_file.js for a full file; many hunks per block, `expect=N` on a hunk opener) and wrap in 3-backtick fences (```DIFF using `<<<< ==== >>>>`, or >= 5 matching marker chars if the body has literal 4-char markers, when shorter than a full-file replacement). Only `diff` and `subst` fences parse hunk markers; `subst scope=<file|dir> expect=N` carries its own scope and requires an exact match count. Full-file drop-in blocks consume `FILE:`; sticky `FILE:` applies only to consecutive `diff` blocks and is cleared by `subst`. Let N be the longest backtick run that starts a line inside a block (inline mentions do not count); when N >= 3, wrap the block in N+1 backticks so that nothing inside can close it early. 

---

## 3. Architecture

This is a small native-ES-module browser application with a Node-based generation, diagnostics, patching, and test toolchain. The following map names the main implementation areas; use `npm run skeleton`, `OUTLINE`, and `READ` for the current exact dependency/symbol details.

```text
app.js                       Browser application shell; Problems/MCQ mode, selectors, and event wiring
index.html                   DOM structure and KaTeX CDN loader
styles/                      Base, component, problem, MCQ, and modal styles
src/
  cas/
    ast.js                   Formula lexer/parser, AST walkers, identifier and evaluation helpers
    algebra.js               Symbolic manipulation and variable isolation
    latex.js                 AST-to-LaTeX serialization
    units/
      ast.js                 Unit-expression tokenizer/parser and unit AST
      definitions.js         Unit registry, dimensions, scales, affine units, and conversion primitives
      scales.js              Conversion-scale computation and factor-label decomposition
      analysis.js             Unit-algebra analysis and derivation conversion planning
      evaluator.js            Physical AST evaluation in coherent units
  core/
    constants_registry.js    Registered physical constants and their units
    dimensions.js             Dimension definitions and numeric/display tolerances
    relation_builder.js       Solver-capable equation compilation and indexed-variable expansion
    graph_solver.js           Target reachability for solver-capable equation projections
    problem_gen.js            Problem path construction, generated values, and statement building
    derivation.js              Worked derivation construction
    unit_sampler.js            Unit-system inference, candidate selection, and problem-unit planning
    unit_catalog.js            Unit catalog, unit chips, and conversion-card data
    topic_mix.js               Multi-topic equation-share logic
  mastery/
    constants.js              Phi/Fibonacci schedules and learning thresholds
    engine.js                 Mastery updates, decay, and ancestor reinforcement/penalties
    storage.js                Browser-local mastery and topic-tick persistence
    index.js                  Mastery exports
  mcq/
    index.js                  Generated MCQ manifest and set loaders
    engine.js                 Batch selection, distractors, and study/exam session data
    zip_reader.js              Zero-dependency ZIP archive reader
    custom_store.js             IndexedDB persistence for imported question banks
  topics/
    index.js                  Generated topic manifest and topic loaders
    <subject>/<category>/<topic>/  Topic leaf data and implementation (see section 4)
    <subject>/common/          Shared schemas and canonical equation entities used by related topics
  ui/
    problem_view.js            Generated-problem display and step checking
    mcq_view.js                MCQ setup, study, exam, timer, and results views
    sidebar_view.js            MCQ mastery display and sidebar drawer controls
    topic_mastery_tree.js       Unified recursive topic selector + formula mastery tree
    carousel_view.js           Formula/reference carousel and variable isolation UI
    tooltip_view.js            Variable tooltips
    unit_card_view.js          Unit detail cards
    unit_click_view.js         Interactive unit-click wiring
    xmb_model.js                XMB picker interaction model
    xmb_picker_view.js          XMB unit picker UI
scripts/
  clean_mcqs.js                Sanitizes repository MCQ sets before registry generation
  gen_registry.js              Discovers topic leaves and MCQ sets; generates both registries
  repo_skeleton.js             Emits the compact repository map and trimmed README excerpt
  fulfill_ctx.js               Parses and fulfills the repository context directives
  trace_case.js                Runs one derivation-matrix trace case
  apply_patch.js               CLI for applying patch bundles
  quiet_reporter.js             Compact node:test reporter
  lib/
    ctx_cache.js               Context-delivery fingerprint ledger
    ctx_tools.js               Topic/registry/graph/unit/derivation diagnostic handlers
    patch_parse.js              Patch-bundle parser
    patch_apply.js              Patch-bundle applier
    symbols.js                  JavaScript symbol extraction for READ/OUTLINE
    trace_parse.js               Matrix-case parser
    trace_hooks.js               Numeric push/fill tracing hooks

test/
  run_test.js                   Main application, solver, derivation, and integration regression suite
  run_hygiene_test.js            Topic/schema and repository hygiene checks
  derivation_matrix_test.js      Relation/target/system/unit derivation matrix
  matrix_worker.js               Worker used by matrix tests and diagnostics
  matrix_helpers.js              Seeded matrix generation and derivation assertions
  latex_oracle.js                Numerical checks of rendered derivation LaTeX
  validator.js                   Topic schema, equation inversion, and numerical checks
  mcq_test.js                    MCQ registry, image, grid, and ZIP-reader test helper
  ctx_test.js                    Context command and symbol-extraction regressions
  trace_test.js                  TRACE parsing and hook-restoration regressions
  Other focused tests             Unit catalog, unit-frame coherence, topic mixing, cache equivalence,
                                 prefix/rate parsing, patch format/application, reporter, and XMB model
```

The generated registries are outputs: **do not hand-edit** `src/topics/index.js` or `src/mcq/index.js`. Edit the leaf topic or MCQ data, then run the registry-generation/test workflow.

---

## 4. Data Contracts

### 4.1 Topic Object (`<topic>/index.js`)

| Field | Required | Type | Meaning |
|---|---|---|---|
| `id` | Yes | `string` | Globally unique topic identifier used by the generated `TOPIC_MANIFEST` and selectors. |
| `title` | Yes | `string` | Dropdown label. |
| `subject` | Yes | `string` | Dropdown level 1 (e.g. `"Powerplant Design"`). |
| `category` | No | `string|null` | Legacy top-level category (must equal `categoryPath[0]` when a path is declared); `null` for standalone topics. |
| `categoryPath` | No | `string[]` | Ordered category folders from shallowest to deepest, between the subject directory and topic-leaf directory. Omit on legacy topics; `category` is normalized to a one-element path. |
| `noun` | No | `string` | Reads: "A/An {noun} operates with the following specifications...". |
| `varsDb` | Yes | `object` | Variable schema dictionary (section 4.2). |
| `equations` | Yes | `Array` | Complete canonical equation inventory, including solver-capable and derivation-only equations (section 4.3). |
| `createSystem` | Yes | `Function` | Ground truth generator: `({ sys }) => SystemState` (section 4.4). |

Export the topic frozen: `export const myTopic = Object.freeze({...});`.

#### Topic Partitioning & Registry Rules:
- **Single-state graph consistency:** One `createSystem({ sys })` state `S` must satisfy **all solver-capable equations** in a topic simultaneously in a connected graph. Split conflicting geometries, operating assumptions, or empirical-code vs. analytical-theory regimes into separate leaf topics under the appropriate `categoryPath`.
- **Leaf-only barrels:** Never create `index.js` files in `common/` or category folders (`test/run_hygiene_test.js` rejects non-leaf `index.js` and `export *`).
- **No orphan spreads:** When reusing a shared base schema (`common/*_base_schema.js`), spread **only** the subset of keys actually referenced by the topic's `equations` or `system.js`.
- **Filesystem and taxonomy must agree:** When `categoryPath` is explicit, it must mirror the category directories between the subject folder and the topic-leaf folder. The last directory containing the leaf `index.js` is the topic, not a category. `scripts/gen_registry.js` validates this contract; do not add a display-only category level that has no matching directory.
- **Never mutate shared equation entities with topic metadata:** An equation imported from `common/` can be reused by multiple topic leaves. Do not assign `subject`, `category`, `categoryPath`, `topicId`, or `topicTitle` onto the equation. The generated topic manifest owns that organizational metadata; the equation identity remains shared and topic-agnostic.

### 4.2 `varsDb` Entry

```javascript
"T_2": {
  name: "Temperature after Compression",
  symbol: "T_2",
  dimension: DIMENSIONS.TEMPERATURE,
  unit: "K",
  nameAliases: ["Temperature after Compression", "State 2 Temperature", "Discharge Temp"],
  symbolAliases: ["T_2", "T_c"],
  aliases: ["Temperature after Compression", "Discharge Temperature", "T_2"]
}
```

- `dimension`: One of `DIMENSIONS.*` (`LENGTH`, `FORCE`, `PRESSURE`, `POWER`, `TEMPERATURE`, etc.).
- `unit`: Registered unit string from `definitions.js`.
- `nameAliases` / `symbolAliases`: Pools sampled at runtime for statement variety while derivations maintain canonical notation.
- `isConstant`: Tags fundamental physical constants (e.g. $c_{pa}$, $c_{pw}$, $g$) for recall-mode omission at high mastery.
- `isInteger`: Answer checking uses $\pm 0.5$ tolerance and the neatness pass rounds to integer.
- `isAbstract`: Tags category parents (e.g. `D_P`, `T`); exempt from orphan audits.
- `typical: [lo, hi]`: Optional canonical-unit range used by `planProblemUnits` and `makeDraw` (`src/core/unit_sampler.js`) to sample clean givens directly in their planned display unit before `createSystem` runs.
- **Reserved tokens & uniqueness:** Never use reserved math tokens (`e`, `pi`, `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `sqrt`, `exp`, `ln`, `log`, `abs`) as `varsDb` keys. Every `meta.name` and every entry in `meta.aliases` (length $> 2$, not starting with `\`) must be unique within a topic's `varsDb`.
- **Coupled deliverable groups:** `COUPLED_VARIABLE_GROUPS` (`src/core/unit_sampler.js`) matches globally by variable key name across all topics and forces shared deliverables (never givens) onto one unit. Register new state-point groups there, and avoid reusing an already-coupled key name unless coupling is intended.
- **Shared base-relation naming:** Verify exact variable key contracts before importing shared `common/` equations so `varsDb` and `system.js` stay aligned.

### 4.3 Equation Entity

An equation is a canonical mathematical entity. Solver support and derivation participation are optional capabilities, not identity criteria.

Solver-capable equation (normally authored through `defineRelation(...)`):

```javascript
{
  id: "eq_diesel_t2",
  name: "Isentropic Compression Temperature",
  canonicalTex: "T_2 = T_1 r_k^{k-1}",
  kind: "constitutive",
  mastery: true,
  baseFormula: "T_2 = T_1 * (r_k^(k - 1))",
  nodes: ["T_2", "T_1", "r_k", "k"],
  solverCapable: true,
  requiredUnits: null
}
```

Derivation-only equation (authored through `defineEquation(...)`):

```javascript
{
  id: "eq_area_second_moment_definition",
  name: "Second Moment of Area Definition",
  canonicalTex: "I = \\int_A y^2\\,dA",
  kind: "definition",
  mastery: false,
  solverCapable: false
}
```

Both kinds may carry a `derivation` graph. A derivation references equations by ID and never owns a second copy of their TeX. System variants may carry variant-specific derivations and solver formulas. `topic.solverRelations` is derived from the canonical inventory by `getSolverRelations(equations)`; authors never maintain that projection separately.

**Shared-equation identity rule:** common equations may be referenced by multiple topics as the same object. Topic metadata belongs to `TOPIC_MANIFEST`, never on the equation entity. The loader derives the solver projection without mutating or cloning the canonical equation. Add multi-topic regressions whenever shared equation identity or loading changes.

### 4.4 `createSystem({ sys })` Contract

```javascript
export function createMySystem({ sys = "SI" } = {}) {
  // 1. Generate independent ground truth using textbook-friendly inputs
  // 2. Compute independent ground truth with explicit arithmetic; do not call the solver or unit engine
  // 3. Return sys, _names, _u, and numerical values for all non-abstract varsDb keys
  return {
    sys: "SI",
    T_1: 300,
    T_2: 1027,
    _names: { T_1: "Intake Temperature", ... },
    _u: { T_1: "K", T_2: "K", ... }
  };
}
```

---

## 5. Formula Language (`baseFormula`)

The parser grammar enforces standard infix mathematical notation:
- Numbers, canonical variable keys, operators `+ - * / ^`, parentheses, unary minus.
- Functions: `sin cos tan asin acos atan sqrt exp ln log abs`, plus constants `pi` and `e`.
- Exactly one `=` separating LHS and RHS.

| Allowed | Forbidden | Failure Mode | Rule |
|---|---|---|---|
| `2 * a` | `2a` | **Silent Drop** (`2a` parses as `2`) | Always include explicit multiplication `*`. |
| `P_sat` | `P_{sat}` | **Silent Truncation** (truncates to `P_`) | No LaTeX braces in variable keys or formulas. |
| `x^(k - 1)` | `x^k-1` | Evaluates as $(x^k) - 1$ | Always parenthesise complex exponents. |
| `a / (b * c)` | `a / b / c` | Left-associative: $(a/b)/c$ | Always parenthesise compound denominators. |
| `sin(phi)` | `sin(2 * phi)` | **Silent Radian Corruption** | Trig arguments must be a bare angle variable. |
| `ln(x)` | `log(x)` | **Oracle Base Mismatch** | `ast.js` treats `log()` as $\ln$, while `latex_oracle.js` treats `\text{log}()` as $\log_{10}$; always use `ln(...)`. |

### 5.1 CAS Isolation (`isolateVariable`) & Trigonometry Rules
- **Single-occurrence & linear-rational isolation:** `isolateVariable` inverts any single-occurrence variable through `+ - * / ^ sqrt sin cos tan asin acos atan ln exp` (except inside exponents or `abs(...)`), and solves multi-occurrence variables when linear or linear-rational. Even powers invert to positive roots (`y^(1/n)`), so keep physical sizes and magnitudes positive.
- **Factoring for full invertibility:** Decompose repeated subexpressions into intermediate nodes (e.g., `X_eq = ...` before using `X_eq` alongside inputs; `L_tot = L + a` before products using both `a` and `L + a`; `1 / X_eq = 1 / X_1 + 1 / X_2` instead of `(X_1 * X_2) / (X_1 + X_2)`) so every graph edge remains bidirectional. Never store `0` in `createSystem` for a variable that becomes a divisor when inverted.
- **Trigonometry & angle units:** `evaluatePhysicalAST` converts inputs to coherent SI (`rad`) before `evalAST`, while `test/latex_oracle.js` converts `°` by $\pi/180$ only inside `\sin/\cos/\tan`, treats `°` as `1` outside trig, and returns inverse trig (`asin`/`acos`/`atan`) in degrees. Use `unit: "°"` for trig angles, `unit: "rad"` (`DIMENSIONS.ANGLE`) for geometric/rotational angles, and avoid adding/subtracting bare constants (`45`, `pi/4`) to degree variables.

---

## 6. Physical Units & Dimensional Architecture

### 6.1 The AffineScale Invariant Model
All physical evaluation rests on branchless affine transformations and complete physical dimensional vectors:
$$\phi_u(x) = s_u \cdot (x + o_u)$$
$$\phi_u^{-1}(y) = \frac{y}{s_u} - o_u$$

- **Coherent Base Magnitudes:** Every physical state has an invariant representation in coherent SI units ($\text{m}, \text{s}, \text{kg}, \text{N}, \text{K}, \text{W}, \text{J}$).
- **Linear Units ($o_u = 0$):** Multiplicative scale only ($y = s_u \cdot x$).
- **Affine Units ($o_u \neq 0$):** Exact offsets ($\pm 273.15$, $\pm 459.67$). The absolute companion unit is resolved mathematically by matching scale $s$ in thermal dimension $\Theta$ where $o = 0$:
  - $^\circ\text{F}$ ($s = 5/9, o = 459.67$) $\implies ^\circ\text{R}$ ($s = 5/9, o = 0$)
  - $^\circ\text{C}$ ($s = 1.0, o = 273.15$) $\implies \text{K}$ ($s = 1.0, o = 0$)
- **Scale Parity ($|\Delta| < 10^{-6}$):** If two units in a ratio share 7D dimensions and $|s_A - s_B| < 10^{-6}$ (e.g. $\text{kW}$ vs $\text{kJ/s}$), they are physically equal. No conversion factor is emitted; both cancel directly.
- **Empirical Target Scaling:** When a relation specifies `requiredUnits`, the formula evaluates in those required units; the result then scales to `targetUnit` via `numericConversionFactor = scale(reqTargetU) / scale(targetUnit)`.

### 6.2 `scales.js`: Single Source of Truth & 6-Sig-Fig Precision
`src/cas/units/scales.js` derives conversion scalars from registered physical scales in `BASE_UNITS` and `PREFIXES`; `UNIT_FORM_REGISTRY` supplies admissible compound forms, while `SUBSTITUTION_GRAPH` is projected from each base unit’s declared `decompositions`. `fmtScale` applies 6-significant-figure display precision (6-decimal cap; the internal scalars are uncapped):
- **Registry closure and projections:** `BASE_UNITS` is the atomic physical registry. `UNIT_FORM_REGISTRY` is the authoritative inventory of complete SI/US forms; the grouped profile is source data used to construct the flat, collision-safe registry. Roles distinguish picker forms, sampler forms, scale-only forms, and explicit factor-capable forms. Factor capability is not inferred from token count or dimensional coincidence: only forms tagged `factor` participate as compound canonical peers, and affine absolute-temperature points are excluded from the atomic factor projection. The exported `DIMENSION_TOKEN_PALETTES` is derived from sampler-tagged forms, retaining each form’s registered complexity weight. `unit_catalog.js` derives picker entries, semantic choice signatures, legal partial compositions, prefix options, and exponent choices from those definitions. The parser remains general for physical equation algebra, but parser acceptance or dimensional equality alone never grants permission to offer a converter choice.
- **Registry-driven TeX symbols:** `BASE_UNITS[*].texRender` owns symbol presentation metadata, including raw symbols, escaped text, subscripts, generated delta symbols, and cancellation/exponent placement. `semanticASTToTex` interprets those modes uniformly; adding a unit with a new display convention does not require another base-name branch in the renderer.
- **Alias and prefix policy:** aliases (including context-sensitive `lb`) and permitted prefixes are resolved from base-unit metadata. `PREFIX_SYMBOLS` is a direct reverse projection of `PREFIXES`, shared by physical-scale evaluation, conversion formatting, equation analysis, and rendered units; no consumer keeps its own prefix-name table. A suffix such as `_m` or `_f` is not a grammar that applies to arbitrary tokens; it works only when the corresponding spelling is explicitly registered. The scale chooser and XMB therefore cannot independently invent prefixes, suffixes, or complete expressions.
- **Graph-derived decomposition:** `SUBSTITUTION_GRAPH` is generated from `BASE_UNITS[*].decompositions`. One edge resolver applies the registered source-prefix constraint, peer-unit predicates, edge rank, and fallback policy for every derived unit; there is no unit-name switch in the resolver. Pairwise rate formatting preserves the scalar ratio between a base unit and its selected expanded form, while compound factor-label conversion emits that same edge scale in its own expansion step. Reciprocal links such as cyclic-frequency to time are declared through each base unit’s `reciprocalBridge.partnerDimension` and consumed by the matcher without unit-symbol branches. Gravitational force/mass equivalence is represented through `massCompanion` and `forceBridge` metadata. Canonical scalar validation derives peer ratios and force-bridge factors from registered unit references and physical scales rather than a parallel scalar whitelist.
- **Closed-family normalization:** `buildCompoundTokenConversions` aligns source-only dimensional families whose net exponent is zero before graph expansion. Family membership is derived from the registered base-unit dimension vectors, so a cancellation that is already closed is not needlessly unpacked through a derived-unit edge.
- **Single-Dimension Scaling (Option B):**
  $$BP = \cfrac{EP}{\eta_g} = \cfrac{1{,}850.61 \, \cancel{\text{hp}}}{0.92} \cdot 550 \, \cfrac{\cfrac{\text{ft}\cdot\text{lb}}{\text{s}}}{\cancel{\text{hp}}} = \boxed{1{,}106{,}340 \, \cfrac{\text{ft}\cdot\text{lb}}{\text{s}}}$$
- **Compound Ratio Decomposition:** Compound unit conversions (e.g. $\frac{\text{lb/min}}{\text{Btu/h}} \to \frac{\text{kg}}{\text{kWh}}$) are never lumped into unfamiliar decimals (like $92{,}863.4$). `scales.js` decomposes them into atomic dimension pairs (`60`, `2.20462`, `3,412.14`) applied in-situ.
- **AST-Driven Mismatches:** Ratios with differing unit scales (e.g. $\text{Btu/h}$ vs $\text{Btu/min}$) extract the exact differing atomic pair from the unit AST.
- **Rate Grammar (`n/(d)`):** `splitRateParts` splits a unit at its single top-level `/` and strips one pair of wrapping parentheses per side, so `kJ/kg`, `ft-lb_f/(lb_m)` and `Btu/(h)` all decompose into a numerator ratio and a denominator ratio. `unitForSubExpr` in `analysis.js` emits sibling-term target units in this form; producer and consumer must stay in agreement. Strings with no top-level `/`, several, unbalanced parentheses, or a unit-less `1/(...)` numerator are not split.
- **Pairwise Shortcut Gate:** Section D of `solveUnitAlgebra` uses `formatPairConversion` only when every resulting scalar passes `isCanonicalScaleFactor`. Registered rate edges can supply a compound numerator/denominator representation for a single unit, and the pairwise formatter preserves the edge’s own scale ratio as a separate factor. More complex atom-soup expressions (for example `kg*m*m/(h*h^2)`, where kW needs $1000 \times 3600^3$) route to `buildCompoundTokenConversions`, which expands registered edges against the entire peer expression and factors each atom in context.
- **Registered forms, aliases & percentage contract:** `psi`, `psf`, and `ksi` expand through expression metadata in `UNIT_FORM_REGISTRY`; `rpm`, `cfm`, and `gpm` have registry-defined decompositions. `%`, `°`, and `deg` resolve through registered symbols/aliases. Prefixes only attach when listed in the base unit’s `prefixes` metadata (so `um` and `uin` exist while `mrad` and `Mpsi` do not). The context-sensitive `lb` alias resolves to `lb_m` for Mass/MassFlow/Density/SpecificEnergy and `lb_f` otherwise; compact suffix spellings are explicit aliases. Compound thermal units must use `Δ` atoms (`Δ°C`, `ΔK`, `Δ°F`, `Δ°R`). Percentage variables (`unit: "%"` , scale `0.01`) use pure ratios in `baseFormula` (no `* 100`) while `system.js` stores the percentage number (`14` for `14%`).
- **Fractional Root & Dimensional Vector Traps:**
  - **No compound force/stress/modulus units inside fractional roots (`^(1/3)`, `^(1/4)`):** The sampler projection `DIMENSION_TOKEN_PALETTES` includes `bar` ($10^5$) and US force-based pressure units (`psi`, `ksi`); placing derived/compound units inside fractional roots can make `buildCompoundTokenConversions` emit non-canonical fractional-power scalars (`alien-scalar`). Decouple sizing through pure geometric intermediates (e.g., `Z = M / sigma` then `Z = pi * d^3 / 32`) so only pure length powers (`L^3`, `L^4`) appear under roots.
  - **Angular and cyclic quantity kinds:** `rad`/`°` are angular displacement; `rev` is cyclic displacement; `rad/s` is angular frequency; and `rpm`/`Hz` are cyclic frequency. The registry tracks these semantic kinds separately even where their SI dimensional vectors coincide. A revolution/cycle-to-radian or cyclic-to-angular-frequency bridge is performed by the unit engine, never by a physical equation. `teeth` remains a separate count kind and is not convertible to `rev`. Keep angular-speed squares out of force/energy formulas unless the physical quantity genuinely requires them; plane angle is dimensionless in those products.
  - **Absolute temperature vs. interval:** The unit engine distinguishes affine point units from linear delta units. Do not use absolute temperature points as temperature differences or apply affine offsets to intervals.
  - **Recursive dimensional audit:** `src/cas/units/dimensional_analysis.js` infers RHS dimensions from the formula AST and compares them with the declared output unit. A strict contract with an absent/unknown or mismatched result is treated as empirical by the canonical equation loader.
  - **Volume vs. length-cubed:** `DIMENSIONS.VOLUME` (`L`, `gal`) and `SECTION_MODULUS` (`mm^3`, `cm^3`) share the physical vector `{ L: 3 }`. Keep section-modulus forms tagged `scale`-only: do not expose them as picker or sampler forms, where their semantic category would collapse into volume. Do not compute volume directly from a `LENGTH` product (`pi * r^2 * L` with `mm`/`in`; `in^3 -> gal` emits `231`).
  - **Empirical `requiredUnits`:** Relations whose `variants.SI`/`US` specify `requiredUnits` must also declare top-level `requiredUnits` matching the top-level formula for `MIXED` mode.

### 6.3 Factor-Label Derivations & The 4-Row Cap
Derivations default to **in-situ conversions** placed directly beside the converted token.

A compound fraction has 4 vertical visual row slots:
$$\cfrac{\text{Row 1}}{\text{Row 2}} \Bigg/ \cfrac{\text{Row 3}}{\text{Row 4}}$$

Because conversion factors multiply horizontally beside variables in the numerator (Rows 1 & 2) and denominator (Rows 3 & 4), they preserve the 4-row limit:
$$\%_{ip} = \cfrac{Q_{ip}}{Q_f} = \cfrac{5{,}186{,}450 \, \cfrac{\cancel{\text{Btu}}}{\cancel{\text{h}}} \cdot 60 \, \cfrac{\cancel{\text{h}}}{\cancel{\text{min}}}}{227{,}476 \, \cfrac{\cancel{\text{Btu}}}{\cancel{\text{min}}}} = \boxed{38 \, \text{\%}}$$

- **Stepping Down:** Stepping down to the main line ($A/B \cdot E/F$) is an overflow valve used *only* if an expression itself already contains nested fractions that would push visual height $\ge 5$ rows, or under Option B single-dimension scaling.

### 6.4 Multi-System Sampling & Coupled State Coherence
- **Problem Distribution:** 40% Pure SI / 40% Pure US / 20% MIXED.
- **Coupled Variable Coherence:** State deliverables of the same fluid or cycle share an identical unit when requested as outputs; boundary givens roll freely to test multi-unit fluency.
- **Significant Figure Retention:** Conversions to alternative units must retain $\ge 3$ significant figures under the 6-decimal display cap ($|v| \ge 0.0995$, `MIN_DISPLAY_MAGNITUDE`).
- **Compound Decomposition:** Decomposed unit options (e.g. $\text{W} \to \text{J/s} \to \text{N}\cdot\text{m/s} \to \text{kg}\cdot\text{m}^2/\text{s}^3$) are sampled with probability inversely proportional to token count: $w_i = 1/t_i$.
- **Cross-Unit Subtractive Amplification Trap:** In `derivation_matrix_test.js` pairwise unit coverage, a small quantity converted across palette units (e.g., a sub-millimeter displacement converted to `ft` at 6 decimals) inside a subtractive expression divided by a small factor can amplify 6-decimal rounding error past `ORACLE_REL_TOLERANCE = 1e-3`. Ensure canonical `createSystem` values remain well-conditioned across all palette units when subtractive inversion occurs.

---

## 7. Direction-Agnostic Synthesis & Natural Cognitive Fading

### 7.1 Solver-graph problem construction

Topics provide a variable schema, a canonical equation inventory, and a `createSystem` ground-truth generator. The shared problem engine projects solver-capable equations into the active unit-system context to construct solvable paths and choose problem deliverables; topics should not encode a fixed sequence of givens and goals.

- `canSolveTarget` in `src/core/graph_solver.js` checks whether a target is reachable from candidate givens for the active system/state.
- `determineGraphDistance` in `src/core/problem_gen.js` uses mastery to influence the intended problem-chain depth. The progression is Fibonacci-based rather than a fixed topic-specific hop count.
- Problem-path construction and statement building live in `src/core/problem_gen.js`. Use `PROBLEM-STEPS` to inspect the actual sequence for a topic/seed; do not infer generated behavior from the README alone.

### 7.2 Cognitive fading and mastery propagation

- **Lower mastery:** Problems generally expose more intermediate prompts and use shorter paths, providing more scaffolding.
- **Higher mastery:** The engine can use longer relation chains and hide mastered intermediate steps from the learner-facing prompt/solution flow, leaving the active deliverable to be solved.
- **Evidence isolation:** Topic, category, and subject labels organize progress summaries; they do not create attempt records or transfer scores to every equation in that branch. Equation variants share evidence only through an explicit common `masteryId`.
- **Prerequisite transfer:** Correct synthesis can reinforce, and failures can penalize, only the explicit prerequisite equation IDs in the solution graph. Each prerequisite receives at most one such transfer update per generated problem.
- **Calibrated score:** Recent observed attempts are weighted by recency without padding missing slots as failures. The estimate is shrunk toward a neutral 50% prior according to evidence confidence (six pseudo-observations); unseen records remain unassessed in the UI and contribute no fabricated score to mastery summaries.
- **Decay clock:** Topic/common ticks advance once on the first submitted or revealed solution step in a generated problem. Generating, refreshing, restoring, or skipping an untouched problem never advances the clock; all later answer fields in that problem share the same tick. The v2→v3 migration resets legacy tick ages once while preserving all attempt histories, because old ticks included refreshes and skips.

The exact threshold and hop schedule are defined in `src/mastery/constants.js`; inspect that source before changing thresholds or describing a precise percentage. Use `PROBLEM-STEPS` and the mastery tests to verify user-visible behavior.



---

## 8. Derivations & UI Typesetting

- **Canonical Cancellation Hierarchy:**
  - **Whole-Unit (Canonical):** Wrap the entire unit block when cancelling identical scales or whole terms:
    $$\cfrac{1{,}440 \, \cancel{\text{kW}}}{4{,}000 \, \cancel{\cfrac{\text{kJ}}{\text{s}}}} = \boxed{36 \, \text{\%}}$$
  - **Component-Level (Fallback):** Cancel individual sub-tokens *only* when components cancel against separate factors ($\cfrac{\cancel{\text{Btu}}}{\cancel{\text{h}}} \cdot 60 \, \cfrac{\cancel{\text{h}}}{\cancel{\text{min}}}$).
- **Omit 1:** Write $\cfrac{\text{kg}}{2.20462 \, \cancel{\text{lb}}}$, never $\cfrac{1 \, \text{kg}}{\dots}$.
- **Scalars Outside:** Write $60 \, \cfrac{\cancel{\text{h}}}{\cancel{\text{min}}}$, never $\cfrac{60 \, \cancel{\text{h}}}{\cancel{\text{min}}}$.
- **Percent Symbol:** Always `\text{\%}` (and `\cancel{\text{\%}}`), mirrored across all unit pipelines.
- **Zero-Comma Spacing:** Units are separated from numbers by LaTeX thin spacing (`\,`), never literal commas.
- **Additive Unit Grouping:** Like-unit sums and differences factor outside parentheses: $(a \pm b) \, \text{unit}$. Mismatched additive terms convert in-situ to the target unit.
- **Perceptual Mastery Gradient:** Formula mastery bars interpolate continuously in Oklab color space from danger red (`oklab(0.63 0.22 0.12)`) through warm amber (`oklab(0.75 0.06 0.16)`) to emerald green (`oklab(0.72 -0.17 0.14)`), sorted ascending.

---

## 9. Authoring Guide & Blueprint for New Topics & Subjects

### 9.0 Preflight for AI-authored topic changes

Before creating or changing a leaf, inspect sibling leaves, relevant `common/` schemas and equation entities, `scripts/gen_registry.js`, the equation/relation compiler, and consumers of topic metadata (selector, mastery/sidebar, and ancestry). Do not infer a contract from the generated skeleton, one sibling, or a manifest example alone.

For shared equations, trace object identity through `compileRelations` and `loadTopic`: an already-compiled common relation may be reused by reference. Attach topic metadata only to topic-local copies, and test at least two leaves that share the same common equation.

For recursive categorization, create the real category directories first, put the four-file topic leaf below them, and declare the same ordered path in `categoryPath`. Keep `category` equal to the first path segment for legacy consumers. The registry generator validates explicit paths against the filesystem.

The derivation matrix tests graph reachability, inversion, and unit restatement; it does not independently prove a new `system.js` calculation. Add a separate numeric ground-truth regression from hand arithmetic for each new physical model, plus hierarchy/metadata tests when the change affects taxonomy or shared equation entities. Finish with `npm test`.

New topic leaves should follow the repository's **4-file Domain Architecture** under `src/topics/<subject>/<category_path...>/<topic_name>/` (category folders may be nested to any depth). New material must be mathematically closed, unit-coherent, and independently verifiable against textbook ground truth. The optional `categoryPath` array carries that hierarchy into selectors and the recursive mastery tree; legacy `category` remains the top-level category for compatibility.

\`\`\`text
src/topics/<subject>/<category_path...>/<topic_name>/
├── index.js       # Topic manifest and engine wiring
├── schema.js      # Scoped variable dictionary (dimensions, units, aliases)
├── relations.js   # Canonical equation inventory (solver-capable and derivation-only)
└── system.js      # Independent ground truth generator ({ sys } => SystemState)
\`\`\`

### 9.1 Topic Manifest Blueprint (`index.js`)

```javascript
/**
 * src/topics/<subject>/<category_path...>/<topic>/index.js
 * (omit <category> for standalone topics)
 */
import { MY_TOPIC_VARS_DB } from "./schema.js";
import { MY_TOPIC_EQUATIONS } from "./relations.js";
import { createMyTopicSystem } from "./system.js";

export const myTopic = Object.freeze({
  id: "<subject>_<topic_name>",             // Globally unique ID used by the generated registry
  title: "Topic Display Title",             // Level 3 dropdown label
  subject: "Subject Name",                  // Level 1 dropdown category (e.g. "Powerplant Design")
  category: "Top-level category",           // Legacy/top-level category label
  categoryPath: ["Top-level category", "Nested category"], // Optional arbitrary-depth path
  noun: "specific mechanical equipment",    // Reads: "A/An {noun} operates with the following..."
  varsDb: MY_TOPIC_VARS_DB,                 // Schema dictionary
  equations: MY_TOPIC_EQUATIONS,           // Complete canonical equation inventory
  createSystem: createMyTopicSystem         // Independent ground truth generator
  // Note: Zero hardcoded givens or goal lists. All paths are resolved dynamically at runtime.
});
```

`categoryPath` is an ordered array from the first category below the subject to the deepest category immediately above the topic leaf. For example, a leaf at `machine_design/couplings/flexible/kinematic_joints/single_cardan_joint/index.js` declares `["Couplings", "Flexible", "Kinematic Joints"]`. Each category segment must correspond to a real directory; the registry generator rejects a mismatch for both explicit paths and legacy one-level `category` declarations. The leaf directory itself is the topic and is not included in the path. Omit `categoryPath` only when the legacy `category` field exactly describes the single category folder (or the topic is directly beneath its subject folder). The generated manifest always exposes the normalized full path.

### 9.2 Variable Schema Blueprint (`schema.js`)

```javascript
/**
 * src/topics/<subject>/<category_path...>/<topic>/schema.js
 * (omit <category> for standalone topics)
 */
import { DIMENSIONS } from "../../../../core/dimensions.js"; // nested category topic; standalone topics climb one fewer level

export const MY_TOPIC_VARS_DB = Object.freeze({
  "P_out": {
    name: "Output Power",
    symbol: "P_{out}",
    dimension: DIMENSIONS.POWER,
    unit: "kW",                             // Registered unit from definitions.js
    nameAliases: ["Output Power", "Delivered Brake Power", "Power Capacity"],
    symbolAliases: ["P_{out}", "P_b", "\\text{BHP}"],
    aliases: ["Output Power", "Delivered Brake Power", "Power Capacity", "P_out", "P_b"]
  },
  "N_teeth": {
    name: "Tooth Count",
    symbol: "T",
    dimension: DIMENSIONS.COUNT,
    unit: "teeth",
    isInteger: true,                        // Enforces ±0.5 integer tolerance checks
    aliases: ["Tooth Count", "Number of Teeth"]
  },
  "c_p": {
    name: "Specific Heat",
    symbol: "c_p",
    dimension: DIMENSIONS.SPECIFIC_ENERGY,
    unit: "kJ/kg-ΔK",
    isConstant: true,                       // Tags physical constants for high-mastery recall mode
    display: 1.0062,                        // Tabulated textbook academic display
    aliases: ["Specific Heat at Constant Pressure", "c_p"]
  }
});
```

#### Schema Invariants:
1. **Registered Units:** The `unit` string must exist in `src/cas/units/definitions.js`.
2. **Native Degree:** Use native `°` in all symbols and units (`°C`, `°F`, `°R`, `°`). Never use `\circ`.
3. **No Collision Rule:** No alias may be claimed by two different variables across the subject schema.
4. **Specific Energy:** Always use lowercase symbols for specific energy ($q_A, q_R, w_{net}, h$). Reserve uppercase ($Q, W, P$) for total power/energy.

### 9.3 Canonical Equation Inventory & Derivation Graph Blueprint

A topic owns one canonical `equations` inventory. Every equation belongs here whether or not the numerical solver can consume it.

The existing four-file leaf layout keeps the source module filename `relations.js` for historical continuity; this is not a second relation inventory. Export the complete canonical equation array from that module (for example, `MY_TOPIC_EQUATIONS`) and expose it through the topic manifest's `equations` property. Runtime consumers should use `topic.equations` or its derived `topic.solverRelations` projection, never a `topic.relations` alias.

- Solver-capable equations participate in problem generation through the derived solver projection.
- Derivation-only equations remain first-class entities; they can be referenced by derivations and displayed in the topic taxonomy without entering the solver graph.
- An equation may be both solver-capable and derivation-bearing. Solver capability never determines whether the equation exists.
- Every equation has a globally unique `id`, a `name`, and a canonical display representation `canonicalTex`. Optional `kind` metadata describes its physical role (definition, kinematics, constitutive law, equilibrium, geometric identity, and so on).
- Solver-capable equations are mastery material by default. Derivation-only equations default to `mastery: false`, since appearing as a premise does not automatically make them a separately assessed learner objective. Set `mastery: true` when the equation itself is an assessable learning unit.

`defineRelation(...)` is the solver-capable equation specialization used by the existing AST/CAS. Use `defineEquation(...)` for equations that do not have a supported solver representation, or for a unified declaration that supplies an optional `solver: { formula }` capability. The compiled solver subset is exposed as `topic.solverRelations`; it is a derived projection, not another authoring inventory. Do not maintain a parallel `formulaCatalog`.

```javascript
import { defineEquation } from "../../../../core/equation.js";
import { defineRelation, compileRelations } from "../../../../core/relation_builder.js";

const solverEquations = compileRelations([
  defineRelation({
    id: "eq_<topic>_result",
    name: "Result from governing variables",
    canonicalTex: "y = kx",
    formula: "y = k * x"
  })
]);

const foundationalEquations = [
  defineEquation({
    id: "eq_<topic>_integral_definition",
    name: "Integral definition",
    kind: "definition",
    mastery: false,
    canonicalTex: "Q = \\int_A q(x)\\,dA"
  })
];

export const MY_TOPIC_EQUATIONS = Object.freeze([
  ...solverEquations,
  ...foundationalEquations
]);
```

Attach first-principles development to the equation being derived. Derivation nodes point to equation identities in the same topic inventory; directed edges express dependencies and transformations. A node may have multiple outgoing or incoming edges, so independent principles can branch and converge.

```javascript
derivation: {
  title: "Deriving the governing result",
  assumptions: ["The material is linearly elastic."],
  nodes: [
    { id: "kinematics", equationId: "eq_<topic>_kinematics", label: "Kinematics" },
    { id: "constitutive", equationId: "eq_<topic>_constitutive", label: "Constitutive law" },
    { id: "equilibrium", equationId: "eq_<topic>_equilibrium", label: "Equilibrium" },
    { id: "result", equationId: "eq_<topic>_result", label: "Governing result" }
  ],
  edges: [
    { from: "kinematics", to: "constitutive", operation: "substitution" },
    { from: "constitutive", to: "result", operation: "combine" },
    { from: "equilibrium", to: "result", operation: "substitute and integrate" }
  ]
}
```

`validateEquationDerivations(equations)` checks identity uniqueness within the topic, equation references, graph-edge endpoints, and acyclicity. Topic loading applies this validation. `TOPIC_EQUATION_MANIFEST` is generated from leaf inventories and feeds the existing recursive taxonomy: `Subject → Categories → Topic → Formula`. The taxonomy and topic selector share one material-weighted mastery projection. Only equations marked as mastery material contribute to mastery aggregation. The solver receives only `solverRelations`, so an integral identity cannot become an attempted CAS solve path.

For simple linear development, `steps` is accepted as shorthand for a chain of derivation nodes; use explicit `nodes` and `edges` for branching or convergent derivations. Optional references may contain only sources actually verified for that equation—never invent an equation number or page.

### 9.4 Ground Truth Generator Blueprint (`system.js`)

```javascript
/**
 * src/topics/<subject>/<category_path...>/<topic>/system.js
 * (omit <category> for standalone topics)
 */
import { MY_TOPIC_VARS_DB } from "./schema.js";

export function createMyTopicSystem({ sys = "SI" } = {}) {
  const isUS = sys === "US";

  const m_flow = isUS ? 50.0 : 25.0;        // lb/s vs kg/s
  const w_net = isUS ? 120.0 : 280.0;       // Btu/lb vs kJ/kg
  const P = m_flow * w_net;                 // Pure hand arithmetic

  const _names = {};
  for (const [k, meta] of Object.entries(MY_TOPIC_VARS_DB)) {
    _names[k] = meta.nameAliases?.[0] || meta.name;
  }

  const _u = isUS
    ? { m_flow: "lb/s", w_net: "Btu/lb", P: "Btu/s" }
    : { m_flow: "kg/s", w_net: "kJ/kg", P: "kW" };

  return { sys, m_flow, w_net, P, _names, _u };
}
```

### 9.5 Automatic Discovery & Verification

1. Do **not** create subject/category barrel `index.js` files or edit `src/topics/index.js` or `src/mcq/index.js` manually.
2. Run `npm test` — the configured workflow cleans MCQ sets, regenerates the topic and MCQ registries, and runs the test suites. The tests cover schema hygiene, equation inversion, numerical fidelity, derivation rendering, and pairwise unit/system cases; consult the actual test output rather than assuming a blanket guarantee from the README.
3. If the matrix reports failures, each line ends in `seed=N`; paste it into a `TRACE` directive (section 0) to see where the offending scalar is created.

#### Current Machine Design coverage added with the recursive taxonomy

- **Keys:** `machine_design/keys/shaft_keys` covers sunk-key tangential load, direct shear, bearing/crushing stress, allowable stresses, torque capacities, required lengths, and resulting factors of safety.
- **Threaded Members:** `machine_design/threaded_members/power_screws/square_thread_design` covers square-thread geometry, lead angle, raising/lowering torque, efficiency, and self-locking. `machine_design/threaded_members/bolted_joints/preloaded_joint` covers bolt/member stiffness sharing, preload, external tension, clamp retention, joint separation, and proof-load checks. Collar friction and thread-standard selection are not included in these initial topic models.
- **Springs:** Helical coils retain geometry, Wahl/Bergsträsser/direct-shear correction factors, stress, deflection, free/solid lengths, and multi-load rate relations. Cantilever leaf springs now expose the moment/section-property/stress path and reuse shared Hooke/energy relations. Series and parallel systems remain variadic (2–4 instantiated elements) and are nested under the physical `Systems` folder. This is core coverage, not a claim that spring fatigue, buckling, surge, or every spring construction is modeled.
- **Regression suites:** `test/mechanical_topics_test.js` checks dual-system ground truth, independent component calculations, spring variadic behavior, and the folder ontology. `test/topic_mastery_tree_test.js` checks that checkbox and mastery rendering are projections of the same manifest-owned tree.

### 9.6 Authoring MCQ Sets (`src/mcq/`)

MCQ sets can be committed directly to the repository under `src/mcq/` or uploaded at runtime in the browser.

#### Directory Layout (Repository Sets)
```text
src/mcq/<subject>/<set_name>/
├── set.json       # Required question bank
└── assets/        # Optional local images referenced by questions (e.g. "./assets/fig1.png")
```

- Folder depth determines grouping if `subject` / `category` are omitted from `set.json`, though declaring them explicitly is recommended.
- Never edit `src/mcq/index.js` by hand.

#### `set.json` Schema

```json
{
  "id": "mcq_cse_math_01",
  "title": "Quantitative Reasoning & Word Problems",
  "subject": "Civil Service Exam",
  "category": "Numerical Ability",
  "questions": [
    {
      "id": 126,
      "q": "Which fraction has the largest value?",
      "options": ["$\\frac{4}{5}$", "$\\frac{41}{50}$", "$\\frac{17}{20}$", "$75\\%$", "None, they are all equal"],
      "answer": "$\\frac{17}{20}$",
      "shuffle": [[0, 1, 2, 3]]
    },
    {
      "id": 127,
      "q": "Identify the component shown in the diagram.",
      "image": { "src": "./assets/fig1.png", "alt": "Pump cross-section" },
      "options": ["Impeller", "Volute", "Shaft sleeve", "Wear ring"],
      "answer": "Impeller"
    }
  ]
}
```

| Field | Required | Notes |
|---|---|---|
| `id` | Recommended | Globally unique string. Defaults to `mcq_<relDir>` if omitted. |
| `title` | Recommended | Display name in the quiz selector (falls back to `setName` or folder name). |
| `subject` | Recommended | Top-level group in the selector (falls back to `<subject>` folder name). |
| `category` | No | Sub-group under `subject`, or `null` for standalone sets. |
| `questions` | Yes | Array of question objects. |
| `questions[].q` | Yes | Prompt text. Supports KaTeX (`$...$` / `$$...$$`). |
| `questions[].options` | Yes | At least 2 choices. Pools $> 4$ sample the correct answer + 3 distractors at runtime. |
| `questions[].answer` | Yes | Exact option text (recommended), option letter (`"A"`–`"F"`), or index. |
| `questions[].shuffle` | No | Omit for full shuffle; `[]` locks option order; index groups (e.g. `[[0, 1, 2]]`) shuffle only those indices while pinning trailing choices like `"All of the above"` / `"NO ERROR"`. |
| `questions[].image` | No | Path string (`"./assets/fig1.png"`, `https://...`, `data:image/...`) or `{ "src": "...", "alt": "..." }`. |

#### Publishing & Local Uploads
- **Repository sets (important):** When adding new questions, you may simply append them to the `questions` array in `set.json`. You do not need to worry about ID conflicts or duplicates. Running `npm test` (or `npm run clean:mcqs`) will automatically deduplicate questions, merge their option pools, and re-index IDs to a strict $1 \dots N$ sequence before updating the registry. Once sanitized, **commit + push the regenerated `src/mcq/index.js`** alongside your `set.json`.
- **Local browser uploads:** Users can also import personal `.json` or `.zip` (containing a `.json` file plus an `assets/` folder) directly via **+ Add Quiz (.json / .zip)** in the quiz dropdown; these persist locally in `IndexedDB`.

---

## 10. Testing & Invariant Verification Suite

Run **`npm test`** as the canonical full verification command. It performs the repository's MCQ cleaning/registry-generation steps and then runs the configured Node test suites with the quiet reporter. Use Node.js 22.

For a focused regression while iterating, run an individual test file directly, for example:

```bash
node --test test/ctx_test.js
node --test test/unit_catalog_test.js
node --test test/derivation_matrix_test.js
```

`test/derivation_matrix_test.js` supports the `MATRIX_TOPIC` environment variable for a single-topic matrix run. Use the command documented in the current package scripts or inspect the test file before relying on a platform-specific shell example. `npm test` remains the final verification command.

| Suite or helper | Primary responsibility |
|---|---|
| `test/run_test.js` | Main integration/property suite: topic generation, algebra, unit behavior, derivation output, UI integration, mastery, and MCQ helper tests. |
| `test/run_hygiene_test.js` | Topic/schema hygiene, orphan and duplicate checks, alias collisions, shared-relation rules, and notation constraints. |
| `test/derivation_matrix_test.js` | Relation/target/system coverage under pairwise unit combinations and seeded generated-problem trials; failures include a `TRACE`-ready case. |
| `test/couplings_test.js` | Coupling SI/US ground-truth arithmetic, registry/category-path wiring, and per-topic isolation of shared common equation entities. |
| `test/matrix_worker.js`, `test/matrix_helpers.js` | Worker and shared helpers used by matrix coverage; not standalone user-facing features. |
| `test/latex_oracle.js`, `test/validator.js` | Numerical LaTeX oracle and topic/equation validation helpers. |
| `test/ctx_test.js` | Context directive parsing, READ/OUTLINE/GREP behavior, exact and regex search, fuzzy typo matching/ranking, scope ranges, budgets, caching, and registry sections. |
| `test/trace_test.js` | TRACE case parsing, numeric hooks, hook restoration, and malformed-request handling. |
| `test/mcq_test.js` | MCQ registry, image asset, grid classifier, and ZIP reader helper coverage, invoked by the main test suite. |
| `test/unit_catalog_test.js`, `test/unit_frame_coherence_test.js` | Unit catalog behavior and coherent unit frames for coupled variables. |
| `test/topic_mix_test.js` | Multi-topic mixing/relation-share behavior. |
| `test/memo_equivalence_test.js` | Cached versus uncached algebra/unit lookup equivalence. |
| `test/prefix_policy_test.js`, `test/rate_parts_test.js`, `test/section_d_test.js`, `test/shared_token_sum_test.js`, `test/sibling_markup_test.js` | Focused unit grammar, scale decomposition, sibling-term conversion, and derivation markup regressions. |
| `test/patch_test.js`, `test/patch_format_test.js` | Patch parsing/application, supported fence formats, exact-match counts, and atomicity. |
| `test/reporter_test.js` | Quiet reporter behavior. |
| `test/xmb_model_test.js` | XMB picker motion/interaction model. |
| `test/skeleton_test.js` | Repository skeleton generation/shape. |

When a test fails, do not immediately edit the first line that appears suspicious. Read the failing assertion, inspect the implementation, and select the diagnostic that can distinguish competing root causes. For numerical derivation-matrix failures, start with `FAILURES` and follow with `TRACE` using the exact failing line.

---

## 11. Definition of Done (Checklist before submitting code)

- [ ] Stayed in brainstorm mode until explicit permission to code was granted.
- [ ] Addressed the root cause rather than patching a symptom (measured with `TRACE` when the cause was not obvious).
- [ ] No Hard Rules in Section 2 are violated.
- [ ] Any new unit is registered in `definitions.js` with consistent atomic base scales and 7D dimensional vectors.
- [ ] New formulas are pure physics; empirical exceptions declare `requiredUnits`.
- [ ] `system.js` is independent of the solver and honors `{ sys }`.
- [ ] Unit conversions default to in-situ, respect the 4-row fraction tower cap, omit coefficients of 1, keep scalars outside unit ratios, emit no fused scalars, and use canonical encompassing `\cancel`.
- [ ] Percentages render as `\text{\%}` and degree symbols use native `°`.
- [ ] Code changes use ```DIFF path/to/file.ext blocks (`<<<< ==== >>>>`, optional `expect=N`) unless shorter as a drop-in replacement.
- [ ] `npm test` (or `node --test` over every suite listed in section 10) was run and passed with 0 failures.
- [ ] Derivation output passes KaTeX rendering and contains no literal commas before units.
- [ ] No tests were renamed, skipped, loosened, or deleted.
- [ ] LF line endings, header comment on every new file, no dead code, no new duplication.
- [ ] Commit changes using the Conventional Commits pattern (Section 12).

---

## 12. Commit Guidelines

Once the Definition of Done is met and all tests pass, commit your changes using the Conventional Commits pattern to maintain a clean, searchable history:

```text
git commit -m "type(scope): short description"
```

### Types
- `feat`: New topics, MCQ sets, or core capabilities.
- `fix`: Corrections to math, unit scaling, or UI bugs.
- `docs`: Documentation, comments, or README updates.
- `refactor`: Code reorganization that preserves behavior.
- `test`: Adding or updating the test suite.
- `chore`: Routine tasks (registry generation, build scripts, dependencies).

### Common Scopes
- `core`: Mathematical engine, solver, or unit system.
- `ui`: All view components.
- `topic:<name>`: Changes specific to a subject or topic.
- `mcq`: MCQ engine or manifest updates.
- `mastery`: Spaced-repetition and decay logic.


### God-file review decisions in this refactor

The review was based on responsibility, state ownership, and dependency direction—not line length:

- **`src/ui/mcq_view.js` was a God file:** it combined the setup lobby, countdown state machine, study question DOM, exam-sheet DOM, unanswered flow, and summary UI. Those are separate interaction surfaces and lifecycle concerns. They now live in dedicated setup, timer, study, exam, and summary modules; the remaining file coordinates one MCQ session state machine.
- **`scripts/lib/ctx_tools.js` was a God file:** it implemented unrelated GRAPH/TOPIC, unit registry/conversion, schema hygiene, matrix failure, derivation inspection, and problem narrative commands. It is now a compatibility façade over command groups aligned with those domains.
- **`scripts/fulfill_ctx.js` was a God file:** repository traversal, symbol navigation, fuzzy matching, subprocess tracing, directive parsing, caching, and delivery budgeting had accumulated in one place. Source navigation, GREP, TRACE, search mechanics, and shared limits/text utilities are now isolated; the entrypoint coordinates protocol and cache delivery.
- **`src/core/unit_sampler.js` mixed data with policy:** unit-form definitions now live in `UNIT_FORM_REGISTRY` in `src/cas/units/definitions.js`. The sampler projects its candidate palette from forms tagged `sampler` and owns only sampling/inference policy; it no longer maintains a parallel unit catalog.
- **`src/core/problem_gen.js` mixed narrative composition with generation policy:** student-facing prose and interactive unit markup are now in `problem_statement.js`. The remaining graph-path selection and numeric/display-floor repair form one cohesive problem-generation pipeline, so they were not split into arbitrary fragments.
- **Intentionally retained cohesive engines:** `src/core/derivation.js` owns AST-driven aligned derivation; `src/cas/units/scales.js` owns canonical scale/pairwise/compound conversion representation; and `src/cas/units/analysis.js` owns AST-based dimensional and temperature-aware unit analysis. Their operations share the same invariants and data model, so length alone is not a reason to subdivide them.
- **Intentionally retained composition root:** `app.js` owns app-level selection and persistence and coordinates UI/domain modules. It should know that these features exist, but their internal rendering and domain algorithms live in the respective modules.

This list is a human architectural review snapshot, not a permanent whitelist. Revisit it when responsibilities or dependency directions change. CI protects observable invariants and contracts; it does not try to algorithmically classify God files. Shared equation identities remain separate topic-tree leaves for taxonomy display but use one global evidence posterior. Their allocated material shares sum to one formula complexity across owning topics; aggregation deduplicates within each topic context and conserves the total across the complete taxonomy.

## Architecture invariants and responsibility boundaries

- **One taxonomy:** topic folders are canonical; `TOPIC_MANIFEST` is their generated runtime projection. Relations do not create, repair, or carry topic categories.
- **One selection owner:** application state owns selected topic IDs and persistence. UI components emit proposed changes and render the supplied state.
- **One mastery aggregation:** each equation leaf is evaluated once per tree refresh in its owning topic context; shared identities have one global posterior and one identity-keyed aggregate contribution. Parent summaries merge those contributions recursively, recombining shared weights before calculating uncertainty; they are never separately stored mastery records.
- **One conserved selection measure:** each formula contributes material mass `w_i` and expected unmastered mass `w_i × (1 - M_i)`. Every subtree sums identity-deduplicated contributions; a child receives probability equal to its weakness mass divided by its parent's. These conditional probabilities telescope down the taxonomy, so final topic probabilities are invariant to arbitrary category regrouping and depth. Normalization makes probabilities sum to one without adding a temperature or probability floor. If every formula is fully mastered, selection falls back to material-proportional maintenance review because zero probabilities cannot form a distribution summing to one.
- **Difficulty and forgetting share one invariant:** intrinsic formula complexity sets Beta prior strength and multiplies the exposure-based forgetting hazard. Equal evidence therefore moves an easy formula's mastery farther, while equal practice exposure erodes a hard formula's retained evidence faster.
- **Prerequisite transfer is graph-local:** a response updates the exercised formula and only faded prerequisites that are actual ancestors in the solution DAG. A prerequisite `d` graph edges away receives `phi^(-d)`-weighted evidence. The direct response advances practice exposure once; prerequisite transfer is recorded at that same exposure coordinate and never creates another clock increment.
- **Lightweight mastery metadata:** `TOPIC_EQUATION_MANIFEST` contains equation identity, display name, canonical display representation, mastery eligibility, solver capability, AST-derived complexity, and conserved material share. It is generated from source topic modules so the mastery tree and global material model do not need full schemas or system factories.
- **Lazy problem modules:** complete topic modules are loaded only for selected topics needed by problem generation/restoration. Exhaustive validation tools may still load all topics.
- **Generated artifacts:** generated registries are derived outputs; topic source leaves and the registry generator are authoritative.
- **UI ownership:** the topic selector/mastery tree owns topic hierarchy; the MCQ mastery sidebar owns flat quiz-set mastery; the sidebar shell owns drawer lifecycle.
- **God files are an architectural judgment, not a numeric category:** judge a module by what it does and what it knows. It becomes a God file when it accumulates unrelated responsibilities, owns multiple unrelated state machines, reaches across domains it should not understand, or forces unrelated changes to travel together. Do not split a cohesive algorithm, data catalog, or domain registry merely because it is long. Extract along stable ownership boundaries when doing so reduces coupling. There is no line-count CI guard or blanket size threshold.


### Powerplant Design generated-problem coverage

Powerplant Design generated-problem topics are grouped by physical system and operating
regime. "PPD Finals" is a curriculum/review scope, not a generated-problem topic.

Current generated leaves cover complete C-H-O-S combustion and dry flue-gas analysis,
piecewise load curves and plant operating factors, boiler performance, ideal and actual
air-standard Brayton cycles, chimney natural draft, open and closed feedwater heaters,
a bounded fuel-fired plant energy balance, flat-plate solar-thermal collection and absorber radiation, time-varying photovoltaic generation, and wind-turbine power.
The flat-plate solar-thermal leaf keeps collector-level heat balance separate from
absorber-surface radiative/convective flux balance. It models glazing transmissivity,
absorber absorptivity, overall heat loss, water-side heat gain, collector efficiency,
blackbody emissive power, emissivity, reflectivity, and opaque-surface absorptivity.
Its independent SI ground truth includes the lecture's 70 °C absorber-flux example
(converted to absolute Kelvin before fourth-power radiation) and the 700 K opaque-plate
emissivity/absorptivity example. Thermosyphon and active closed-loop water heating,
glazing levels, Trombe walls, window gains, and heliothermal/helioelectrical context are
documented as concepts rather than fabricated calculation models.
The photovoltaic leaf uses plane-of-array irradiance samples as a time-varying resource
profile. It keeps irradiance (power per area) distinct from irradiation (integrated
energy per area), calculates DC array output and unclipped AC output, applies inverter
efficiency and balance-of-system derating, and enforces the inverter's rated AC power
limit at each sample. AC generation and incident solar irradiation are integrated with
the shared composite quadrature rules. Average AC power, rated-energy reference,
capacity factor, and array-to-AC energy yield follow from those profiles. Sample counts
are composable and unbounded; the profile grid must satisfy the selected quadrature
rule's panel constraints. The default synthetic profile is illustrative ground truth,
not measured weather data or an empirical plant-performance claim. Detailed incidence
geometry, temperature-dependent module behavior, and empirical power curves are not
assumed without supporting course inputs.
Variable Loads represents a sampled time-varying demand curve with equally spaced
load measurements. Its actual energy is evaluated through reusable composite
Trapezoidal, Simpson's 1/3, Simpson's 3/8, or Boole quadrature. Grid admissibility is
derived from each method's mathematical panel constraints; generated interval counts
are not capped and are selected so all four methods are available. Average load is
integrated energy divided by elapsed period. Load factor compares average and peak load;
capacity factor compares actual energy with rated-capacity energy over the same period.
Reserve over peak (ROP), as used in the course board example, is a power difference:
plant capacity minus coincident peak load. A reserve-to-peak ratio is represented
separately and is never substituted for ROP.

Diversity is represented as a recursive electrical-demand tree. Each internal node
compares the sum of its children's individual maximum demands with that node's
coincident maximum demand. Feeder, substation, station, and deeper aggregate levels
therefore use the same equation and identity; hierarchy depth and branching are data,
not a fixed schema. Generated demand samples are illustrative synthetic ground truth,
while supplied node peaks can be retained exactly for worked-example regressions.

The fuel-fired plant boundary reconciles gross generation with condenser, stack, and
other energy exits; auxiliary consumption is subtracted only when calculating net
export, not counted again as a plant energy loss. Its independent ground truth accepts
measured SI rates, solves exactly one unspecified boundary term from the first law, and
rejects over-specified data that do not close. The default generated case uses explicitly
synthetic exercise ranges; these are not course data or empirical plant-performance
claims. The reusable control-volume energy-rate helper also supports accumulation and
arbitrary named input/output terms, without normalizing the known flows to force closure.
Open and closed feedwater heaters remain separate leaves because their mass-flow
topologies and control-volume balances are different.

The powerplant common layer owns only genuinely shared physical identities, including
fuel energy input rate, steady-flow enthalpy-rate change, and generic energy-rate
closure. Topic schemas include only the variables used by their canonical equation
inventories and ground-truth generators. Ground truth is computed independently in SI;
the unit registry is used at the output representation boundary.

Combustion introduces amount-of-substance, molar-flow, and molar-mass dimensions with
registered mol, kmol, lbmol, kg/kmol, and lb_m/lbmol units. Specific heat capacity and
specific gas constant are classified separately from specific energy, even though their
dimensional vectors use the same physical unit algebra.


### Wind Powerplant lecture coverage and model boundaries

The Wind Powerplant leaf follows Engr. John Yesua S. Hermo's six-video lecture sequence:
introduction/history and turbine classifications; cut-in, rated, and cut-out performance
regions; wind power potential; wind power density and site comparison; component/overall
efficiency, shaft power, turbine kinetic-energy balance and exit velocity; and the Betz
limit. The topic's `curriculum` metadata retains the HAWT/VAWT, lift/drag, special-design,
site-rating, and worked-example classifications without turning conceptual categories
into artificial solver equations.

The canonical equation inventory includes the ideal-gas density relation, swept rotor
area, volume and mass flow, mechanical energy rate of flowing air, both mass-flow and
area forms of available wind kinetic power, wind power density, the lecture's
mean-wind-speed WPD method, the two-site average-speed/power-potential comparison,
rotor and gearbox/generator efficiencies, overall efficiency, the turbine energy
balance and its simplified exit-velocity result, the Betz limit, and profile energy,
average power, and capacity factor. The lecture's two numerical problems are preserved
as independent ground-truth regressions: the 90 ft / 20 ft/s / 75 °F / 14.5 psia
wind-potential example and the 250/500 W/m² two-site comparison with 40/20 m rotors.

Wind-resource profiles accept an arbitrary number of equally spaced speed samples.
Each sample is converted independently through available wind power, shaft capture,
electrical conversion, and an operating factor; delivered energy is integrated by the
shared composite Trapezoidal, Simpson's 1/3, Simpson's 3/8, or Boole quadrature engine.
The equation string builder for profile integration uses those same registered
quadrature coefficients, so the authored equation and independent numerical ground
truth cannot drift into separate rule definitions.

Wind power density has its own `POWER_DENSITY` semantic quantity kind. Its SI
(`W/m^2`, `kW/m^2`) and US (`Btu/(h*ft^2)`) forms share the physical power-per-area
vector with irradiance but are not classified as solar irradiance. The lecture's
`WPD_avg = 0.5 rho V_bar^3` method is retained as written: it evaluates power density
at arithmetic mean wind speed. It is not silently redefined as the time average of
instantaneous `0.5 rho V(t)^3`.

The WPD-to-speed inversion factors through a canonical velocity-cubed quantity
(`V3 = 2 WPD / rho`) before taking the cube root. The registered SI and US forms
(`m^3/s^3` and `ft^3/s^3`) keep fractional-root unit conversion on pure geometric
and time atoms rather than embedding force-based energy units inside a fractional
power.

The cut-in/rated/cut-out behavior is represented by an explicitly idealized operating
factor. The between-cut-in-and-rated portion uses a constant power coefficient and
constant drivetrain/generator efficiency; the rated region is capped at rated power,
and the cut-out region produces zero power. The cut-in/cut-out defaults and rated
capacity are illustrative exercise assumptions, not lecture givens, measured turbine
data, or an empirical performance curve. The 30–40% typical rotor-efficiency range and
16/27 Betz maximum are retained as lecture-referenced constraints. The ideal-gas
Problem 1 default follows the lecture's approximation $T_R=T_F+460$, so 75°F is
treated as 535°R for that worked example. It converts the lecture's
$R=53.34\,\text{ft}\cdot\text{lbf}/(\text{lbm}\cdot\text{°R})$ to SI at the input
boundary. Its U.S. answer frame retains the lecture's
$\text{lbm}/\text{ft}^3$ density and $\text{lbm}/\text{s}$ mass-flow units;
all ground-truth calculations remain SI-first and U.S. units are projected only at
the output boundary.
