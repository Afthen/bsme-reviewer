# Earlier AI Control Plane Isolation Attempt

**Date:** 2026-12-01  
**Status:** Historical and superseded by [Operational Enforcement of AI Branch Separation](2026-12-01-operational-branch-separation.md).

## Context

AI-agent onboarding, coordination, and operating instructions were separated from product documentation. The `ai/operating-system` branch was established as the agent entry point, while product work was assigned to implementation branches created from the current `origin/main`.

## Historical decisions and reversals

- The user first chose absolute separation: no AI-agent onboarding or agent-only operating instructions on `main`; agents were to begin on `ai/operating-system`, then create product worktrees from `origin/main`.
- The user later temporarily authorized a narrow source-branch rejection workflow. PR #141 added `.github/workflows/reject-ai-control-plane-pr.yml` to `main` as commit `0111fbb189bf56db087091c125250070f0e1eb62`.
- The user then abandoned the GitHub ruleset/required-check approach and directed that the prohibition be an explicit rule in the AI operating system. PR #142 removed the temporary workflow as commit `32a6a766b341bfe5f976399bc5fdf32a2221e5dc`. No ruleset or GitHub-native source-branch lock is configured or relied upon.
- The user clarified that repository meta-development is performed solely by agents and therefore its playbooks belong on `ai/operating-system`. The current canonical procedures are under `playbooks/`; see the current decision for the authoritative ownership boundary and verification evidence.

## Current rule

This file is historical only. Follow `AGENTS.md`, `TASKS.md`, `directives/`, `playbooks/`, and the latest operational decision. Never merge `ai/operating-system` into `main`, and never open a product PR using it as head or base.
