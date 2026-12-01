# AI-Assisted Repository Inspection

Use the repository's deterministic context tooling as a navigation and diagnostic aid, never as a substitute for reading the actual implementation.

## Startup and trust boundaries

- Read the root product README, canonical engineering principles, development setup, architecture, and affected subsystem documentation.
- Read source code and tests for the actual call path before proposing changes. Do not infer behavior from filenames, symbol names, generated skeletons, or partial excerpts.
- The generated skeleton is a navigation aid, not source code.
- The context cache is a delivery ledger, not a source archive. If documentation and implementation disagree, inspect the command handler and tests, then correct the documentation.

## Context commands

Run `npm run skeleton` to create the compact repository map. Run `npm run ctx` to process directives in `tmp/ctx_req.txt` and write results to `tmp/ctx_res.txt`. Use `npm run ctx -- --reset` to clear the context cache. Use `npm run apply` to apply a patch bundle from `tmp/patch.txt`.

| Directive | Use |
|---|---|
| `OUTLINE path` | List JavaScript symbols and source ranges. |
| `READ path#symbol` or `READ path:a-b` | Read exact symbols or source ranges. |
| `GREP term @ path` | Find call sites, contracts, and source lines; supports regex (`-E`) and fuzzy (`-f`) search. |
| `TOPIC topic` | Inspect a topic's schema, equations, derivations, and solver projection. |
| `REGISTRY [section]` | Inspect live unit, dimension, constant, palette, or coupled-variable registries. |
| `GRAPH topic [givens=A,B] [target=X]` | Inspect solver reachability and degrees of freedom. |
| `DERIVE topic relation target` | Inspect one derivation and its numerical check. |
| `UNIT expr` / `CONVERT unitA -> unitB` | Inspect unit parsing, dimensions, and conversion. |
| `SOLVE "formula" target` | Inspect symbolic isolation. |
| `HYGIENE [topic]` | Run focused schema and topic checks. |
| `FAILURES [topic]` / `TRACE ...` | Diagnose derivation-matrix failures and trace numeric artifacts. |
| `AUDIT-LATEX`, `AUDIT-STEP`, `RENDER-STEP`, `STEP-AST` | Inspect derivation structure and rendering. |
| `PROBLEM-STEPS topic` | Inspect a generated problem progression. |

The command handler in `scripts/fulfill_ctx.js` is authoritative for directive syntax and options.
