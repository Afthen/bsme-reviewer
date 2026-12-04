# BSME Reviewer — Repository Instructions

## Inherited contract

This repository inherits [`CORE_RULES.md`](CORE_RULES.md), a derived, read-only snapshot of the canonical universal rules. Read it before acting. Never edit the snapshot locally; synchronize it only through the canonical core-rules process.

This file contains **repository operating rules only**: where work belongs, how product changes are verified and delivered, and which repository records own current operating state. It is not a second product specification and does not restate universal agent rules. Product behavior and engineering invariants belong in the README and the owning files under `docs/`.

## Canonical information homes

| Information | Authoritative home |
|---|---|
| Universal invariants and agent execution/approval contract | [`CORE_RULES.md`](CORE_RULES.md) |
| Repository-specific development, verification, and delivery workflow | This file |
| Product overview and product-wide invariants | [`README.md`](README.md) |
| Stable product and subsystem contracts | The relevant file under [`docs/`](docs/) |
| Live repository operating policy and issue index | [Issue #145 — AI Work Hub](https://github.com/Afthen/bsme-reviewer/issues/145) |
| Structural product roadmap | [Issue #292 — Unified Master Plan](https://github.com/Afthen/bsme-reviewer/issues/292) |
| Open PR inventory and exact-head review evidence | [Issue #149 — Product PR Portfolio](https://github.com/Afthen/bsme-reviewer/issues/149) |
| Requirements, decisions, progress, blockers, and task-specific evidence | The relevant task/workstream issue and PR |

Do not create competing project-context files, duplicate issue indexes, or copy volatile operating state into this file. Issue #145 owns the current operating procedures and live index; consult it rather than relying on a stale copy here.

## Product documentation map

Read the owning product contract before changing the corresponding subsystem.

| Concern | Required reference |
|---|---|
| System boundaries, generated-problem pipeline, topics, Study, persistence | [Architecture](docs/architecture.md) |
| Physical 2D models and visual acceptance | [Spatial Models](docs/spatial-models.md) |
| Recursive composition and reusable component semantics | [Spatial Composition](docs/spatial-composition.md) |
| Domain semantics, constraints, and solver boundaries | [Spatial Domain Semantics](docs/spatial-domain-semantics.md) |
| Capability-based layout and physical-preservation rules | [Spatial Layout Strategies](docs/spatial-layout-strategies.md) |
| Spatial vertical-slice contracts | [Spatial Vertical Slices](docs/spatial-vertical-slices.md) |
| Projection-only SVG rendering | [Spatial SVG Renderer](docs/spatial-svg-renderer.md) |
| Unit semantics, catalog, formulas, and source traceability | [Units and Formulas](docs/units-and-formulas.md) |
| First-principles derivation graphs and mathematical rendering | [Derivations and Display](docs/derivations-and-display.md) |
| Formula evidence, aggregation, selection, and practice exposure | [Mastery](docs/mastery.md) |
| Scientific parameter classes and goal eligibility | [Constant Classification](docs/constant-classification.md) |
| MCQ banks, imports, persistence, and mastery isolation | [Multiple-Choice Review](docs/multiple-choice.md) |
| Product development diagnostics and workflows | [Development Workflow](docs/development.md) |

If a product rule is missing from its owning specification, update that specification as part of the product change. Do not add the missing domain rule to this repository workflow file.

## Repository boundaries

- Product source, tests, product documentation, executable CI, and production deployment are maintained on `main`.
- `ai/operating-system` is a separate control-plane branch containing only its designated entry-point/dashboard material. Never integrate it into product `main`.
- Product changes start from the exact inspected `main` commit and use a focused feature or maintenance branch.
- Preserve unrelated branch work. Reconcile concurrent movement using the current refs and expected-SHA protections; do not overwrite or force-push unreviewed work.
- Deliver product changes through a pull request targeting `main`. Verify the exact final PR head; any later commit invalidates evidence gathered against an earlier head.
- Do not merge, push to `main`, modify protected governance/workflow files, or deploy except under the explicit approval requirements in `CORE_RULES.md` and the current operating contract in issue #145.

## Runtime and verification

- Supported development/CI baseline: Node.js 22.16.0, pinned by `.nvmrc`; package engine requirements are `>=22.16.0`.
- `npm test` runs the canonical test pipeline.
- `npm run audit` is the full repository verification gate required on each product PR's exact head before integration.
- Use focused tests while iterating; use the full audit and all applicable required CI checks at the phase/PR boundary. Do not weaken checks or substitute a partial suite for the required gate.
- `npm run gen:registry` regenerates the topic registry from its source inputs.
- `npm run clean:mcqs` runs the repository MCQ-bank sanitation step; the canonical test pipeline also performs its required preparation.
- For browser-facing changes, use the real application with Playwright/Chromium. Exercise actual controls and state transitions, including relevant persistence/recovery paths.
- For visual changes, inspect rendered application output at desktop and mobile viewports, including narrow mobile where affected. Check geometry, text, clipping, overflow, and interaction states; fixture-only DOM tests or source inspection are not visual acceptance.
- Use the domain-specific independent oracles, adversarial cases, and visual acceptance criteria in the owning product documentation. A generic passing test suite is not evidence of physical validity or safety.

## Documentation maintenance

- Keep the README concise: product purpose, architecture-level orientation, product-wide invariants, and links to detailed contracts.
- Keep detailed, stable product behavior in its owning `docs/` specification. Avoid duplicate rules across documents; link to the owning contract instead.
- Keep this file limited to repository workflow and local verification/delivery conventions.
- Keep current plans, task chronology, operating decisions, and verification evidence in the canonical GitHub issues and PRs.
- When a product contract changes, update its owning documentation with the implementation and tests. Re-read the changed documentation and inspect the final diff before opening the PR.

## Repository-specific tooling

The context helper in `scripts/fulfill_ctx.js` is a navigation aid, not an authority. Its command handler defines the supported syntax. Check the current handler before using directives such as `OUTLINE`, `READ`, `GREP`, `TOPIC`, `REGISTRY`, `GRAPH`, `DERIVE`, `UNIT`, `CONVERT`, `SOLVE`, or `HYGIENE`. Source code, tests, and product documentation remain authoritative.

## Standing Approvals (Owner-Edited Only)

No standing approvals are currently recorded. The agent must not add or modify entries in this section.
