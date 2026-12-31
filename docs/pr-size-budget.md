# PR size budget

Small PRs merge faster and conflict less. This doc records the size budget enforced by CI and how to override it.

## Budget

- Files changed: 30 or fewer.
- Lines changed (additions + deletions): 2500 or fewer.

A PR that stays within both limits passes the size check. A PR that exceeds either limit fails unless it carries a valid override.

## Data behind the budget

Measured over the last 40 merged pull requests on `main` (PRs #1000 through #1075), using `changedFiles` and `additions + deletions` from the GitHub pull request API:

- Changed lines: median 181, 90th percentile 2064 (max 124216).
- Changed files: median 8.5, 90th percentile 23.3 (max 1156).

The limits sit a little above the 90th percentile so ordinary work passes and only unusually large changes need a reason.

## Override

A PR that must be larger can pass by adding exactly one line to the PR body:

```
Size-Override: <one sentence reason>
```

The check prints the override line it found. Without that line the check fails and tells you how to add it.

## PR outcome

Every PR body must state the single outcome of the change on one line:

```
Outcome: <one sentence>
```

The PR template includes both lines.

## Enforcement

`scripts/ci/check_pr_size.ts` computes the changed file and line counts from `git diff --numstat <base>...<head>`, parses the PR body for the override and outcome lines, and exits non-zero on failure. It is wired into CI on pull requests. Unit tests live in `test/pr_size_check_test.ts`.
