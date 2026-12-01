# Adversarial Verification Directive

## Core rule

Always try to make the changed system fail. Verification is an active search for counterexamples, not a ceremony for confirming the happy path.

## Test from invariants

For each change:
1. State the invariant the system must preserve.
2. Identify assumptions and boundaries implied by that invariant.
3. Design independent oracles, metamorphic properties, and adversarial inputs before relying on implementation-shaped tests.
4. Attack both the intended user path and misuse, recovery, and state-transition paths.
5. Convert every discovered failure into a root-cause correction and regression test.

## Attack dimensions

Select applicable cases from:
- Empty, missing, malformed, duplicate, reordered, stale, and contradictory data.
- Zero, near-zero, negative, sign-changing, extreme, and boundary values.
- Precision, rounding, overflow, underflow, and mixed unit systems.
- Multiple valid routes, cycles, disconnected graphs, underdetermined and overdetermined constraints.
- Refresh, reload, interrupted writes, resume, retries, duplicate events, and partial persistence.
- Concurrent work, stale branch heads, dependency order, and conflicting file ownership.
- Keyboard-only, mobile viewport, narrow layout, focus movement, and accessibility semantics.
- Learner knowledge isolation, answer leakage, and controls that reveal the answer by removing alternatives.

## Verification honesty

- Run narrow targeted checks during iteration; reserve the full suite and expensive browser/visual matrix for the prescribed phase gate.
- Verify CI against the exact final head SHA and wait for terminal completion.
- Inspect real rendered behavior for learner-facing interaction changes; fixture-only tests are not visual acceptance.
- Never weaken meaningful tests to make a suite green.
- Record attack coverage and residual blind spots. Passing tests increase confidence; they do not prove absolute robustness.
