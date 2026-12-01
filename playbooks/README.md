# Repository Meta-Development Playbooks

These playbooks govern how AI agents build, test, extend, measure, integrate, and maintain the BSME Reviewer repository. Repository development is performed by agents, so these operating procedures belong on `ai/operating-system`, not in the product branch.

## Canonical ownership

- This directory owns repository meta-development procedures: development setup, architecture/engineering principles for contributors, topic-authoring workflow, performance measurement, CI verification, branching, integration, commits, and merged-branch cleanup.
- Product-domain reference documents remain on `main`: architecture/data contracts, unit and formula semantics, spatial models, derivation rendering, mastery behavior, constant classification, and MCQ behavior. Agents read those from the exact current `origin/main` product worktree.
- Executable product source, tests, package scripts, build tooling, and GitHub Actions workflows remain on `main`, because that is the product repository and the location from which GitHub executes them. These artifacts implement the playbooks; they are not the policy source.
- These documents are the canonical instructions for AI agents. Do not copy them back to `main`; link to them only from this AI control plane.
- The playbooks apply to every agent and tool participating in repository development. They are not learner-facing product documentation.

## Index

- [Development workflow](development.md)
- [Continuous improvement, branching, testing, and integration](continuous-improvement-protocol.md)
- [Engineering philosophy](engineering-philosophy.md)
- [Topic authoring](topic-authoring.md)
- [Performance benchmarking](performance-benchmarking.md)
- [Browser startup baseline](performance/browser-startup-baseline.md)

## Precedence

The user's latest instructions and verified repository invariants take precedence over stale playbook wording. When this directory and a live product implementation disagree, inspect the current `origin/main` implementation and tests, identify the root cause, and update the canonical document here as part of the same development task. Keep product-domain technical contracts on `main` when they describe product behavior rather than agent workflow.
