# BSME Reviewer

A browser-based engineering study application with two independent modes:

- **Generated problems:** multi-step engineering problems built from topic equation inventories, a shared algebra/unit engine, and independently calculated ground truth.
- **Multiple-choice review:** repository question banks and user-imported banks, with separate quiz and exam workflows.

The generated-problem curriculum focuses on Mechanical Engineering subjects, including Machine Design, HVAC/Air Conditioning, and Powerplant Design. MCQ banks are independent of that topic catalog.

## 0. Quick start

- **Runtime:** Native browser ES modules; no bundler. KaTeX is loaded from a CDN.
- **Persistence:** Generated-problem progress and the active session use browser <code>localStorage</code>. Imported MCQ banks use <code>IndexedDB</code>. This is a local browser application, not a server-backed multi-user service.
- **Node:** Use Node.js 22 for development and verification.

Run locally from the repository root:

~~~bash
npm run gen:registry
python3 -m http.server
~~~

Open http://localhost:8000.

| Command | Purpose |
|---|---|
| <code>npm test</code> | Sanitize MCQ data, regenerate registries, and run the test suites. |
| <code>npm run audit</code> | Full verification: tests, duplicate-code scan, and dead-code scan. |
| <code>npm run gen:registry</code> | Regenerate topic and MCQ registries from source folders. |
| <code>npm run clean:mcqs</code> | Sanitize repository MCQ banks. |
| <code>npm run skeleton</code> | Generate a compact repository map for AI-assisted inspection. |
| <code>npm run ctx</code> | Run repository context requests from <code>tmp/ctx_req.txt</code>. |
| <code>npm run apply</code> | Apply a patch bundle from <code>tmp/patch.txt</code>. |

Generated registries are derived files. Edit topic leaves or MCQ sets, then regenerate; do not hand-maintain registry indexes.

---

## 1. Engineering philosophy

The project is built around reusable mathematical and software invariants.

1. **Fix root causes, not symptoms.** Trace unexpected values to the underlying mathematical, data, or state contract. Avoid local exceptions and per-variable patches that hide a shared defect.
2. **Prefer general representations.** Physical equations describe physical laws. Unit conversion, dimensional analysis, and display formatting belong to shared registries and engines—not topic-specific conversion code.
3. **Keep one source of truth.** Topic folders define curriculum structure; equation inventories define canonical relations; unit metadata defines supported units; generated registries are projections of source data.
4. **Separate concerns.** Problem generation, numerical ground truth, derivation rendering, mastery, UI state, and MCQ banks have distinct responsibilities.
5. **Validate across boundaries.** Consider SI and US behavior, numerical results, solver reachability, rendered derivations, topic taxonomy, and mastery propagation where relevant.
6. **Do not optimize by assumption.** Measure performance and complexity before making claims about startup, loading, or scaling.

Avoid hardcoded conversion factors in physical equations, unit-string conditionals, topic-specific solvers for shared algebra problems, and regex checks where AST or rendered-math validation is required.

## 2. Core architecture

### Generated problems

- Each topic is a **leaf module** containing its variable schema, canonical equation inventory, and independent ground-truth generator.
- The equation inventory includes solver-capable and derivation-only equations. The solver uses a derived projection; it does not replace or redefine the canonical inventory.
- The shared AST-based formula and algebra engine handles symbolic operations. Do not use <code>eval</code>, <code>new Function</code>, regex-based formula rewriting, or a runtime CAS dependency.
- The graph/problem engine selects reachable targets dynamically. Topics do not hardcode fixed givens, starting points, or goal lists.
- <code>system.js</code> computes physical ground truth independently of the solver. It may use the unit converter at representation boundaries, but must not call the solver to calculate the physical result.
- <code>createSystem({ sys })</code> accepts <code>"SI"</code> or <code>"US"</code> and returns the selected system, unit map (<code>_u</code>), display names (<code>_names</code>), and values for every non-abstract schema variable.

### Topics and taxonomy

- Topic source folders are the canonical curriculum structure. <code>scripts/gen_registry.js</code> generates the runtime manifests.
- Topic leaves are the only places for topic <code>index.js</code> files. Do not add subject/category barrel files or edit generated indexes manually.
- When <code>categoryPath</code> is declared, it must match the actual directory hierarchy.
- Shared equations retain one canonical identity and remain topic-agnostic. Taxonomy metadata belongs to the generated topic manifest, not to equation objects.
- Keep incompatible physical assumptions or operating regimes in separate topic leaves. A topic's single generated system must satisfy all solver-capable equations in its connected state.

### Units and formulas

- Register dimensions, atomic units, scales, aliases, prefixes, quantity kinds, and selectable unit forms in <code>src/cas/units/definitions.js</code>.
- Absolute temperatures and temperature intervals are different quantity kinds. Affine offsets belong in the unit registry.
- Unit conversions occur at representation boundaries, not inside physical equations. Strict unit contracts describe both the required evaluation frame and the required answer unit.
- Formula strings use explicit multiplication, parenthesized exponents, case-sensitive variable keys, and exactly one equality. Trigonometric functions take a bare angle variable.
- Empirical correlations must be explicitly classified. A strict unit requirement alone does not make a relation empirical; dimensional consistency alone does not prove a relation universal.
- Every engineering constant, table value, and coefficient needs a traceable source comment. Do not invent references or course data.

### Derivations and display

- First-principles development is authored as a graph of references to canonical equations; it is distinct from isolating an equation for a requested variable.
- Derivation graphs must be acyclic, and every equation reference must resolve within the topic inventory.
- Preserve textbook-style unit layout: thin spacing between values and units, native degree symbols, explicit percent text, in-situ conversion, no coefficient of one, and no fused conversion scalars.
- Compound fraction towers are limited to four visual rows. Keep scalar multipliers outside unit fractions and cancel the highest valid AST node.

### Mastery and selection

- Formula evidence belongs to canonical equation/mastery identities, not to category or subject labels.
- The recursive topic taxonomy organizes formulas and aggregates their material-weighted mastery; it does not fabricate evidence for unassessed formulas.
- Shared formula identities have one global evidence posterior. Their material is apportioned across owning topic references so aggregation does not double-count them.
- Problem selection uses mastery and formula complexity to prioritize weak material. Cognitive fading changes scaffolding as mastery grows; prerequisite transfer follows explicit ancestors in the solution graph.
- Mastery exposure advances through learner activity, not elapsed wall-clock time. Generating, refreshing, restoring, or skipping an untouched problem must not create practice evidence.

### Multiple-choice review

MCQ is a separate question-bank system, not a generated-problem topic. Repository banks live under <code>src/mcq/&lt;subject&gt;/&lt;set&gt;/set.json</code>, with optional local assets. Users may also import JSON or ZIP banks in the browser; imported banks persist in <code>IndexedDB</code>.

Do not merge MCQ question-bank mastery or architecture into generated-problem formula mastery.

---

## 3. Working with the repository

### AI-assisted inspection

The repository includes a deterministic context tool for inspecting source and diagnostics. The generated skeleton is a navigation aid, not source code. Read the actual implementation before proposing or changing it; do not infer behavior from filenames, symbol names, or partial excerpts.

Run <code>npm run skeleton</code> to create the compact map. Run <code>npm run ctx</code> to process directives in <code>tmp/ctx_req.txt</code> and write results to <code>tmp/ctx_res.txt</code>. The context cache is a delivery ledger, not a source archive; use <code>npm run ctx -- --reset</code> to clear it.

| Directive | Use |
|---|---|
| <code>OUTLINE path</code> | List JavaScript symbols and source ranges. |
| <code>READ path#symbol</code> or <code>READ path:a-b</code> | Read exact symbols or source ranges. |
| <code>GREP term @ path</code> | Find call sites, contracts, and source lines. Supports regex (<code>-E</code>) and fuzzy (<code>-f</code>) search. |
| <code>TOPIC topic</code> | Inspect a topic's schema, equations, derivations, and solver projection. |
| <code>REGISTRY [section]</code> | Inspect live unit, dimension, constant, palette, or coupled-variable registries. |
| <code>GRAPH topic [givens=A,B] [target=X]</code> | Inspect solver reachability and degrees of freedom. |
| <code>DERIVE topic relation target</code> | Inspect one derivation and its numerical check. |
| <code>UNIT expr</code> / <code>CONVERT unitA -&gt; unitB</code> | Inspect unit parsing, dimensions, and conversion. |
| <code>SOLVE "formula" target</code> | Inspect symbolic isolation. |
| <code>HYGIENE [topic]</code> | Run focused schema and topic checks. |
| <code>FAILURES [topic]</code> / <code>TRACE ...</code> | Diagnose derivation-matrix failures and trace numeric artifacts. |
| <code>AUDIT-LATEX</code>, <code>AUDIT-STEP</code>, <code>RENDER-STEP</code>, <code>STEP-AST</code> | Inspect derivation structure and rendering. |
| <code>PROBLEM-STEPS topic</code> | Inspect a generated problem progression. |

The command handler in <code>scripts/fulfill_ctx.js</code> is authoritative for directive syntax and options. If documentation and implementation disagree, inspect the handler and tests, then correct the documentation.

### Investigation and change workflow

1. **Locate and read:** Use the skeleton, <code>OUTLINE</code>, or <code>GREP</code> to find the relevant implementation, then read the actual source.
2. **Understand the contract:** Inspect related topic data, shared registries, call sites, and tests. Use specialized diagnostics only when they help distinguish likely causes.
3. **Design before coding:** Establish the root cause, invariant, affected modules, and regression test. Stay in planning mode until implementation is explicitly authorized.
4. **Patch the actual source:** Read the exact target before constructing a patch. The context tool inspects; it does not modify files.
5. **Test proportionally:** Run targeted tests during iteration, then the full test suite and relevant audits before declaring completion.
6. **Report accurately:** State what changed, which tests and audits ran, their results, and anything not verified.

Partial edits use <code>DIFF path/to/file</code> fences with <code>&lt;&lt;&lt;&lt;</code>, <code>====</code>, and <code>&gt;&gt;&gt;&gt;</code> hunks. Full replacements use a <code>FILE:</code> header; deletions use <code>DELETE:</code>. The patch parser and applier in <code>scripts/lib/</code> define the exact format. Do not claim a patch was applied unless it was actually run and verified.

## 10. Testing and audits

Use Node.js 22.

~~~bash
# Focused regression
node --test test/<relevant_test>.js

# Full tests
npm test

# Full repository verification
npm run audit
~~~

Use the narrowest relevant test while iterating. Before completion, run <code>npm test</code>; run <code>npm run audit</code> when a full repository audit is required. Never hide a failing test by renaming, skipping, weakening, or deleting it. Bug fixes should include regression coverage.

The test suite covers topic/schema hygiene, algebra and solver behavior, unit conversion, numerical ground truth, derivation rendering, mastery, MCQ behavior, repository context tools, and UI models. The test files and current runner are the authoritative inventory.

## 11. Definition of done

Before submitting a change:

- [ ] The root cause is addressed without violating the architecture or data contracts.
- [ ] New or changed equations, units, schemas, and topic metadata follow the rules above.
- [ ] Ground truth remains independent of the solver.
- [ ] Relevant regression tests are added or updated.
- [ ] Targeted tests pass; the full test suite passes before completion.
- [ ] No tests are skipped, weakened, or removed to obtain a green run.
- [ ] No dead code or avoidable duplication is introduced.
- [ ] README guidance is kept aligned with the implementation.
- [ ] The commit uses Conventional Commits.

## 12. Commit convention

Use <code>type(scope): short description</code>.

Common types: <code>feat</code>, <code>fix</code>, <code>docs</code>, <code>refactor</code>, <code>test</code>, <code>chore</code>.

Common scopes: <code>core</code>, <code>ui</code>, <code>topic:&lt;name&gt;</code>, <code>mcq</code>, <code>mastery</code>.
