# Agent evaluation pilot

## Purpose

This is a small, repeatable evaluation set for repository-agent engineering work. It is derived from observed BSME Reviewer failures and governance boundaries, not generic prompt benchmarks.

## How to run it

1. Select the cases in `cases.json` relevant to the task.
2. Give the task prompt and repository instructions to the single authorized reasoning agent.
3. Capture exact source SHAs, changed paths, workflow run IDs, issue/PR state, failure logs, and artifacts.
4. Score each criterion from 0 to 2 using the declared evidence rule. A deterministic check or a human reviewer who did not implement the change may score; do not use a subagent to score or certify.
5. Record unscored criteria as `not-run` or `not-observable`; never convert missing evidence into a pass.
6. Compare repeated sessions using the same rubric. Change instructions/tools only when repeated evidence supports the change.

## Baseline

`baseline-2026-12-29.json` is the first one-session operational baseline. It records exact test runs, three test-fixture failures, zero scope violations, governance passes, a controlled two-reader historical replay, and a browser run that was still in progress at capture time.

## Interpretation limits

This baseline is not a statistically meaningful benchmark and is not an independent evaluation of reasoning quality. It measures observable repository execution, scope, test outcomes, and evidence calibration. Human judgment remains necessary for semantic correctness. It says nothing about learner competence or learning efficacy.

The initial evidence-backed decisions were to clarify M-08 (subagents for search and review only) and retain M-10, clarify verifier wording to human/deterministic methods, and avoid duplicating the existing stop/recovery protocol. The three test-fixture failures also motivate semantic assertions and compiler-based TypeScript fixture execution rather than literal prose matching or partial manual transpilation.
