# Mastery and Problem Selection

Mastery evidence belongs to canonical equation identities, not to category or subject labels.

## Evidence and aggregation

- Formula evidence belongs to canonical equation/mastery identities.
- The recursive topic taxonomy organizes formulas and aggregates their material-weighted mastery; it does not fabricate evidence for unassessed formulas.
- Shared formula identities have one global evidence posterior.
- Their material is apportioned across owning topic references so aggregation does not double-count them.

## Selection and scaffolding

- Problem selection uses mastery and formula complexity to prioritize weak material.
- Cognitive fading changes scaffolding as mastery grows.
- Prerequisite transfer follows explicit ancestors in the solution graph.

## What counts as practice

Mastery exposure advances through learner activity, not elapsed wall-clock time. Generating, refreshing, restoring, or skipping an untouched problem must not create practice evidence.

Equation identification is a separate evidence source for canonical formulas: successful and failed equation-path choices, plus work exposure, use the approved `phi(-2)` weight relative to direct numerical problem solving (weight 1). This lets recognition practice inform formula mastery without equating it to full numerical problem-solving evidence.

Unit-conversion practice has its own ledger keyed by physical dimension and quantity kind. It records idempotent, source-attributed success/failure events and derives a neutral-prior Beta estimate `(successes + 1) / (attempts + 2)`. It does not advance formula work exposure or alter formula evidence.

Learners can also flag a specific non-canonical conversion factor from a displayed derivation. A flag is scoped to its equation, target, target unit, system mode, and full unit frame. Flagging does not create a wrong answer, attempt, or mastery event. Explicit unflags are retained as mergeable tombstones. Flags are carried by the portable mastery payload independently of formula and unit-conversion mastery.

The portable mastery payload is version 7. Version-5 and version-6 payloads remain importable: version 5 has no unit-conversion ledger, version 6 adds that ledger, and both older versions import with an empty factor-flag set.

Keep MCQ question-bank mastery separate from formula mastery and unit-conversion mastery. The Study session summary must not average these unlike domains. See [Multiple-Choice Review](multiple-choice.md).

### MCQ evidence persistence

The MCQ replica event log is authoritative; the flat question-mastery store is a derived projection. Appending an answer may update only that question's projection when its stored replica-revision checkpoint still matches the authoritative replica set. Any replica import/write or flat-projection write invalidates that checkpoint, so the next MCQ append rebuilds the complete projection before establishing a new checkpoint.

Formula mastery saves persist formula evidence and work vectors only. They must not rewrite MCQ replicas or their flat projection: MCQ state changes through MCQ answer appends and explicit mastery imports, each of which owns its corresponding MCQ persistence operation.


## Mastery hierarchy display

The shared curriculum uses one student-facing mastery row for generated-topic and MCQ-bank leaves. Each leaf reads only its authoritative evidence source. A subtree containing only MCQ banks may show a question-count-weighted MCQ aggregate; a mixed subtree never averages MCQ question evidence with formula evidence. This is a view projection only and does not merge or mutate the independent ledgers.


The mastery sidebar uses a recursive, material-weighted descendant percentage for each subject, category, and topic. Each canonical formula identity contributes its material weight to the denominator; assessed identities contribute their current internal mastery to the numerator, while unassessed identities contribute zero. Evidence coverage is shown separately as assessed/total. This is a display projection only: it does not modify stored mastery, posterior evidence, learning, or forgetting calculations.


Partial-credit attempts remain in the ordinary attempt count and are tracked separately by a cumulative partial-attempt count. Their failure evidence is weighted at one half, while the normal practice-work exposure clock still advances. This classification survives mastery export/import.


When a correct answer opens its own solution step automatically, that current step remains open. Previously auto-opened steps close; manually opened steps remain open regardless of their solved state.
