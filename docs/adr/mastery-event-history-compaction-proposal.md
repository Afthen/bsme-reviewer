# ADR proposal: replay-safe mastery event-history compaction

**Decision: no-go for bounded compaction under the current event schema.** This ADR is a completed design decision, not implementation authorization.  
**Current baseline:** `main` at 10fdd6f725d33633a6c053b3d45afc3a9f41c98c.  
**Constraint:** This document does not authorize changing storage schemas, deleting events, or migrating learner data.

## Current-main storage facts

The current source does not use one shared IndexedDB mastery authority. Formula mastery, MCQ mastery, and unit-conversion mastery replicas and projections are currently stored under separate localStorage keys in `src/mastery/storage.js`. The legacy custom MCQ content database is a different concern and is not the authority for these mastery event ledgers.

- Formula mastery stores per-device revision shards. Each formula record has aggregate counters, a per-device `lastWorkVector`, optional measurement counters, and a `processedEventIds` array used for exactly-once replay. The event-ID set can grow with attempts.
- MCQ mastery stores per-device revision shards with per-question `seenBase` and raw attempt events. The projection counts `seenBase + all deduplicated events` and retains only the most recent ten success booleans for the displayed attempt window. The raw events remain unbounded.
- Unit-conversion mastery stores per-device revision shards with per-skill events. Each event has a per-device revision, causal vector, globally unique `externalEventId`, outcome, and timestamp. The flattened projection counts all deduplicated events and derives the current Beta-style score.
- Current shard merge chooses the higher revision for a device and rejects unequal snapshots at the same revision. It does not merge two divergent histories for the same device by unioning individual events.

The existing synthetic benchmark measures serialization and projection growth for MCQ and unit-conversion histories. It does not model formula event-ID retention, real browser storage, IndexedDB transactions, multi-tab races, or a compacted representation.

## Required invariants before any implementation

1. **Exactly-once replay:** A pending event replayed after a crash must be applied once per target, even if the crash occurred between writing the replica and its derived projection.
2. **Cross-device convergence:** Two replicas with overlapping causal histories must converge without losing or double-counting attempts.
3. **No same-device revision ambiguity:** Concurrent tabs must not silently overwrite a newer shard or accept two different payloads at one revision.
4. **Projection equivalence:** Compacting then projecting must produce the same learner-visible counts, last-ten MCQ window, scoring semantics, diagnostics, and formula work-discount result as the uncompacted history.
5. **Portable compatibility:** Old exports remain importable during the approved compatibility window. A compacted replica must declare its schema/version and preserve sufficient provenance for old/new merge behavior.
6. **Interrupted compaction safety:** A compaction marker, new baseline, and retained tail must be committed as one recoverable transition. A reload at any intermediate point must select either the complete old representation or the complete new representation.
7. **Reset correctness:** Any eventual full reset must clear all app-owned replica, projection, pending-event, and migration/finalization state, reject stale writes from other tabs, and preserve unrelated origin storage.

## Rejected universal representation

A single universal compacted baseline-plus-tail representation is rejected for the current schema. Formula, MCQ, and unit-conversion events have different identity and replay semantics; treating them as one generic event stream would lose deduplication guarantees.

A future version may use a versioned per-device ledger only after the conditions in the decision section are met:

- `schemaVersion`: explicit representation version.
- `deviceId` and monotonic `revision`: shard identity and committed sequence.
- `baseline`: compacted sufficient statistics and a causal frontier.
- `tail`: events newer than the frontier, each retaining stable identity and causal metadata.
- `compactionId` / checkpoint: idempotent transition identity and proof of which source revision was folded.

This is only a candidate shape. A vector frontier alone is insufficient unless every domain defines exactly what it acknowledges and how late events below the frontier are rejected or reconciled.

## Domain-specific sufficient statistics to prove

### Formula mastery

The current record already stores aggregate successes/failures/attempts/partial attempts, work-vector coordinates, measurement counters, and a processed-event-ID list. The open design problem is how to replace an unbounded ID list with a bounded deduplication frontier without allowing delayed pending events or old imports to be credited twice. Work-vector recovery from replica records must remain intact.

### MCQ

A compacted baseline must preserve cumulative `seen`, plus enough ordered outcome state to reproduce the last ten attempts exactly. A simple success/failure count is not enough for the recent window. The baseline/tail boundary must retain event ordering and stable identities for late cross-device arrivals.

### Unit conversion

The current projection uses total attempts, successes, failures, mastery, and last-attempt time. The merge algebra must preserve the last-attempt ordering and the globally unique external-event identity across imports and devices. A compacted aggregate must not make duplicate external IDs appear new.

## Merge and compatibility questions still open

- Is the canonical merge unit a per-device shard, an event identity, or a versioned checkpoint plus tail?
- How are two same-device divergent tabs reconciled without assuming a single writer?
- What happens when an old uncompacted export arrives after the recipient has compacted?
- How long must old event identities remain recognizable to honor the legacy-import cutoff?
- Can formula, MCQ, and unit-conversion ledgers share one envelope while retaining domain-specific merge algebras?
- Which storage layer is authoritative after any future migration, and how will existing localStorage records be copied without a multi-key crash window?
- How will cross-tab writes, imports, pending-session recovery, and compaction serialize?

## Verification plan

Before implementation is proposed, add executable reference-model tests for:
- compacted vs uncompacted projection equivalence over long histories and many identities;
- duplicate replay before, during, and after compaction;
- late and out-of-order cross-device events;
- divergent same-device snapshots and multi-tab writes;
- interrupted checkpoint creation and recovery at every write boundary;
- old-export import before and after the compatibility cutoff;
- full-reset/reload behavior with two live tabs and stale in-memory state.

Synthetic Node benchmarks remain labeled synthetic. Real browser storage size, transaction latency, and two-tab behavior must be measured separately.

## Authorization boundary

This issue explicitly records that no compaction implementation or data migration is authorized yet. The current PR delivers this design proposal and preserves the existing benchmark as characterization only. Do not delete, truncate, rewrite, or migrate learner history until the data model, compatibility policy, reset behavior, and implementation authorization are settled.


## Event-identity audit and design conclusion

The current event IDs do not support one uniform bounded tombstone policy:

- **Formula mastery:** `createProblemMeasurementEventId` derives an ID as `problemId:step:stepIndex:identity`, where identity is a fingerprint of source and evidence. It is stable for replay of the same problem-step measurement, but it is not a monotonic device sequence. A restored old problem session can replay that same ID after an arbitrary delay. Dropping its `processedEventIds` tombstone can credit the attempt twice. Exact IDs therefore cannot be pruned safely under the current contract.
- **MCQ mastery:** local events use `id = deviceId + ":" + revision`; the revision is monotonic within a device shard. This is the only current ledger with a plausible bounded-prefix checkpoint: a checkpoint could fold a contiguous per-device revision prefix into `seenBase` while preserving the exact ordered last-ten outcome window and a `compactedThroughRevision` watermark. Incoming events at or below that watermark must be rejected as already represented. This is safe only if same-device revision allocation is serialized and imports cannot replace a checkpoint with a divergent same-revision snapshot.
- **Unit-conversion mastery:** local event IDs are `deviceId:revision`, but the separate `externalEventId` may be supplied by the UI as `activityId:attempt:n` and is also used for duplicate rejection across imported snapshots. That external identity is not a device revision. Dropping exact external-ID tombstones can replay an old activity event. It must remain exact until the event envelope carries a durable origin sequence or a formally bounded import/replay window is adopted.

**Decision for the current schema:** do not implement a global compacted event ledger and do not prune formula or unit-conversion deduplication IDs. A future MCQ-only checkpoint may be evaluated independently, but it must not be generalized to the other domains. A common storage envelope is acceptable only if each domain retains its own merge algebra and event-identity policy.

## Minimum schema change before safe bounded deduplication

Any future proposal that promises bounded storage for all domains must first version event identity with:
- an origin device ID and monotonic origin sequence (not just an arbitrary external string);
- a session/attempt generation so restored old sessions can be recognized as belonging to an expired replay epoch;
- an explicit import compatibility cutoff and rejection behavior for snapshots/events older than the acknowledged frontier;
- a durable checkpoint proof and a rule for concurrent tabs allocating the same device sequence.

Until those semantics exist, bounded exact deduplication is mathematically incompatible with accepting arbitrary old exports and arbitrary delayed replay. Retaining exact tombstones is the safe behavior, even if storage remains unbounded.


## Final design decision

The following decisions resolve the current issue's scope:

1. **No compaction of formula mastery under the current event ID contract.** Problem-step measurement IDs are deterministic across restored sessions and are not ordered by a monotonic device sequence. Retain exact `processedEventIds` indefinitely until an explicit replay-expiry policy and versioned origin sequence are adopted.
2. **No compaction of unit-conversion mastery under the current external-ID contract.** The UI supplies activity/attempt IDs that can be replayed after arbitrary delay or import. Retain exact external-ID deduplication until those IDs carry a durable origin sequence or a documented compatibility cutoff is adopted.
3. **No MCQ compaction yet.** Its per-device `deviceId:revision` IDs and `seenBase` make a checkpoint technically plausible, but arbitrary offline exports, cross-device late arrival, and same-device concurrent writes mean a local revision watermark is not a global acknowledgement. A future MCQ-only checkpoint must preserve a per-device frontier, exact recent outcome ordering, and a bounded old-export policy.
4. **No shared IndexedDB migration is selected.** Current mastery authority remains the three localStorage-backed replica ledgers. Storage migration is a separate decision and must include atomic copy/verification/rollback semantics.
5. **No data deletion or reset implementation is authorized here.** Full reset must be specified separately, including cross-tab stale-writer rejection and preserving unrelated application data.

### Answers to the merge questions

- Merge unit: per-device revision shard plus domain-specific event identity; never a generic aggregate detached from its source frontier.
- Divergent same-device snapshots: continue rejecting unequal snapshots at the same revision. Do not choose one silently or union them without a writer/sequence protocol.
- Old export after compaction: current compatibility is unbounded, so compaction is not safe. A future version must explicitly reject or quarantine snapshots older than a published retention frontier.
- Event identity retention: indefinite under the current replay contract.
- Shared envelope: only metadata may be shared; formula, MCQ, and unit-conversion merge algebras remain domain-specific.
- Storage authority: localStorage replica keys on current main; no IndexedDB authority is present.
- Concurrent tabs/imports: no proven serialization or global acknowledgement protocol exists; compaction is blocked until one is specified and tested.

**Acceptance outcome:** the safe behavior today is to retain exact event history and deduplication identities. Any future bounded-storage implementation must begin with a separately authorized schema/compatibility issue and an executable reference model. This is not a performance optimization to apply opportunistically.
