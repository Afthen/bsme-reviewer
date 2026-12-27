# ADR: mastery persistence integrity and cross-tab transaction boundary

**Status:** design recommendation; implementation not authorized.  
**Audited source snapshot:** canonical `main` at `8cdd0553b241656878cf23732e79257486ea8574` (2026-12-27).  
**Owning design issue:** [#939](https://github.com/Afthen/bsme-reviewer/issues/939).  
**Superseding boundary:** this ADR does not override [#422](https://github.com/Afthen/bsme-reviewer/issues/422) or authorize compaction, reset, deletion, storage migration, or learner-data rewriting.

## 1. Decision summary

The current localStorage writer model has two distinct integrity gaps:

1. **Cross-tab lost updates / revision ambiguity.** Several writers read a complete snapshot, modify it in memory, and replace a localStorage key. Concurrent tabs do not serialize those read-modify-write sequences. Two tabs can derive the same device revision from the same prior snapshot; the later `setItem` can replace the earlier snapshot.
2. **Multi-ledger partial commits.** A mastery import and several ordinary writes update related authoritative records, derived projections, clocks, flags, and pending-session state across multiple keys. localStorage has no transaction spanning those keys. A crash or quota exception can leave a mixed generation.

**Provisional target recommendation:** use IndexedDB as the future mastery persistence authority, retaining separate domain stores and merge algebras. Include one shared metadata object store in every readwrite transaction so all writers share a serialized commit boundary; a full import spans every affected store in one transaction. Keep formula, MCQ, and unit-conversion event identities and merge rules distinct. Use a readonly transaction spanning all stores for a consistent export snapshot.

This is a target architecture recommendation, **not a selected migration or permission to implement it**. The unresolved old-tab cutover problem is material: tabs running the current application do not participate in a new IndexedDB writer epoch or Web Lock. A future migration must explicitly decide how pre-migration tabs are fenced, reloaded, or supported. Until the owner accepts that compatibility/cutover policy, current localStorage remains authoritative and no runtime persistence change is permitted.

## 2. Current-main authority and writer map

### 2.1 Formula mastery and work exposure

Authoritative keys:
- `me_mastery_replicas_v5`: per-device formula shards, aggregate sufficient statistics, per-record `lastWorkVector`, measurement counters, and exact `processedEventIds`.
- `me_mastery_work_vector_v5`: aggregate per-device work vector, reconciled upward from replica records on load.
- `me_mastery_evidence_v4` and `me_mastery_work_v4`: compatibility/display projections and work clock.

`recordAttempt`, equation-selection attempts, ancestor evidence, and legacy migration mutate module-local state. `saveMastery()` refreshes projections and writes four separate keys in sequence: formula projection, work clock, formula replicas, then work vector. The per-record `lastWorkVector` repairs the known crash window after a replica write but before the work-vector write; it does not make the four writes atomic.

A generated problem measurement is first appended to `_pendingMeasurementEvents` in the persisted problem snapshot. The event identity is stable across restore/replay and is deduplicated per canonical formula target. Multi-target replay calls `recordAttempt` for each target, and each target may invoke `saveMastery()` separately. The pending event is cleared only after its target writes have been attempted. This protocol must remain idempotent if the storage backend changes.

### 2.2 MCQ mastery

- `me_mcq_replicas_v5` is the authoritative per-device revision/event store.
- `me_mcq_mastery` is a flattened display projection.
- `me_mcq_projection_signature_v1` records the replica revision signature for incremental projection.

`appendMcqMasteryAttempt()` reads the replica snapshot, allocates `deviceId:revision`, appends an event, writes the full replica key, updates/rebuilds the projection, then writes the projection signature. `writeMcqMasterySnapshot()` similarly writes replicas, projection, and signature separately. Formula saves intentionally do not rewrite MCQ history.

The MCQ projection can be rebuilt from replica events. Its displayed attempt window retains the latest ten outcomes, while the replica event log remains authoritative. Do not replace event identities with aggregate counters or conflate MCQ evidence with formula/unit evidence.

### 2.3 Unit-conversion mastery and factor flags

- `me_unit_conversion_replicas_v1` is the authoritative per-device, per-skill event ledger.
- `me_unit_conversion_mastery_v1` is a flattened projection.
- `me_unit_conversion_flags_v1` stores context-scoped flag/unflag state.

`appendUnitConversionMasteryAttempt()` reads the full replica map, checks the exact `externalEventId`, allocates `deviceId:revision` and a causal vector, updates the shard, then writes the replica and projection keys separately. The external ID may outlive a device revision and remains an exact deduplication identity. Factor flags use a read-modify-write of the flags key with last-update/device tie-breaking; explicit unflags are retained.

### 2.4 Device identity, import/export, and adjacent stores

`getMasteryDeviceId()` reads `me_mastery_device_v5` and, when absent/invalid, creates and writes a random ID without a cross-tab lock or transaction. Two first-open tabs can therefore allocate different IDs before either sees the other's write.

The portable mastery export is version 7; the parser accepts versions 4, 5, 6, and 7. Version 4 is a legacy flat format; version 5 adds formula/MCQ replicas and the work vector; version 6 adds unit-conversion replicas; version 7 adds unit-conversion flags. Imports merge rather than replace. Same-device unequal snapshots at the same revision are rejected rather than silently unioned.

For v5-v7 imports, `importMasteryJSON()` computes merges, assigns formula/MCQ/work-vector results to module-local state, then writes unit-conversion replicas, unit-conversion projection, flags, MCQ replicas/projection/signature, formula projection, work clock, formula replicas, and work vector in sequence. A thrown write or interrupted process can leave a mixed persisted generation after in-memory state has already changed. Version-4 imports follow a separate conservative legacy merge path but still finish through multiple writes.

The active problem snapshot (including pending formula measurement events) and per-activity Study snapshots are stored under localStorage keys/prefixes. They are not part of the mastery export. The storage adapter's `readObject()` converts malformed JSON/non-record values to an empty object, and validated replica readers convert invalid stored schemas to empty replica maps; this is a permissive fallback, not corruption recovery, and a later save can replace the unreadable prior value. A future transaction design must preserve/quarantine invalid bytes and fail closed rather than silently treating corrupted learner evidence as an empty history. The custom question-bank database `bsme_mcq_custom_v1` is a separate IndexedDB store for imported bank content; it is not the authority for mastery ledgers and must not be confused with a mastery migration already having occurred.

### 2.5 Current test boundary

Existing tests cover MCQ projection equivalence, projection-signature invalidation, explicit MCQ import persistence, schema validation, and ordinary Study persistence/reload journeys. The inspected browser persistence harness does not exercise two simultaneously active tabs, same-device revision allocation races, import-vs-append interleavings, interrupted multi-key import, or a stale pre-migration tab. Synthetic unit tests are not evidence that those real-browser races are absent.

## 3. Failure matrix

| Scenario | Current boundary | Required invariant |
|---|---|---|
| Two tabs append formula evidence from the same prior shard | Both can mutate stale module-local snapshots and write the same replica key; later write can replace earlier state. | No attempt loss; unique committed origin sequence; duplicate replay remains idempotent. |
| Two tabs first-open without a device ID | Both can generate and persist different IDs. | One stable origin/device identity per browser profile, allocated atomically. |
| MCQ append races MCQ import or another append | Replica snapshot, projection, and signature are separate writes. | Append/import serialize; projection corresponds to committed replica generation. |
| Unit-conversion append races import | Full replica snapshot is read and replaced; projection is written separately. | No lost event; external IDs remain globally deduplicated across imports. |
| Factor flag races another flag/unflag | Whole flags object is read-modify-written. | Later committed state is deterministic; unflag tombstones are not lost. |
| Multi-ledger import interrupted or quota fails | Several keys are written sequentially after module-local state changes. | All imported ledgers commit together or none do; memory changes only after commit. |
| Formula event crashes between target writes | Pending problem event remains for replay; per-target IDs deduplicate. | Replaying completes missing targets exactly once without double-credit. |
| Export races an append/import | Export combines in-memory formula state with independently re-read MCQ/unit data. | Export is one consistent readonly snapshot across all domains. |
| New app version opens while an old tab remains active | Old code continues writing legacy localStorage keys and does not know a new lock/epoch. | Cutover fences stale writers or preserves/reconciles their writes; never silently ignore late learner data. |
| Corrupt/invalid persisted mastery key | `readObject()` and replica readers normalize parse/schema failures to empty records; a later save can overwrite the prior bytes. | Quarantine and preserve the original bytes; surface recoverable corruption and never silently replace learner history with empty state. |
| Browser quota/eviction or user clears site data | localStorage writes can throw; browser-managed data may be evicted/cleared. | Fail closed, retain the last committed generation, explain recovery limits, and never truncate history silently. |

These are source-derived failure boundaries, not claims that a production data-loss incident has been reproduced.

## 4. Design options

| Option | Cross-tab serialization | Multi-key atomicity | Old-tab/cutover behavior | Assessment |
|---|---|---|---|---|
| localStorage + Web Locks | Only for tabs/workers that use the same origin lock and follow the protocol. | None across separate `setItem` calls. | Existing tabs do not request the lock and can still overwrite stale snapshots. | Useful as a cooperative mutex, not a complete persistence transaction. |
| Single-key localStorage state envelope | A lock can serialize cooperating writers; one key replacement gives a single commit point. | One key can be replaced as a unit; a multi-key journal/manifest still needs recovery logic. | Existing code writes the old keys and does not participate in the new envelope/lock. | Plausible constrained alternative, but full-state serialization, quota, payload growth, and migration/cutover remain material. |
| IndexedDB transaction across domain stores | Overlapping readwrite transactions serialize at the database/object-store transaction boundary. | One readwrite transaction can commit or abort changes across its scoped object stores atomically. | Old tabs remain unaware and can still write localStorage until a cutover/fencing policy is adopted. | Best target for multi-ledger atomicity; requires a separately authorized migration and compatibility plan. |
| BroadcastChannel or `storage` events alone | Notification only; no exclusive ownership or compare-and-swap. | None. | Does not fence a stale writer. | Useful for invalidation/reload UX, never a correctness primitive by itself. |

Web Locks are origin-scoped cooperative locks; scripts must request and hold the same lock. They are available in secure contexts and widely supported, but they do not create a transaction across localStorage keys. IndexedDB readwrite transactions provide an atomic set of operations; overlapping write scopes serialize, and abort rolls back the transaction's changes. Transactions are short-lived and must not be kept open across unrelated asynchronous work.

References:
- [MDN: Web Locks API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API)
- [MDN: IndexedDB transaction terminology](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Basic_Terminology)
- [MDN: IDBTransaction.abort()](https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction/abort)
- [W3C: Indexed Database API 3.0](https://www.w3.org/TR/IndexedDB/)

## 5. Provisional target transaction model

If the owner accepts an IndexedDB migration and its cutover policy, the target design should be:

1. **One local-first database, domain-separated stores.** Suggested stores: `meta` (origin device ID, schema version, committed generation, migration state), `formulaShards`, `mcqShards`, `unitConversionShards`, `unitConversionFlags`, and any explicitly approved pending/recovery metadata. Do not move custom MCQ bank content into this database merely because it already uses IndexedDB.
2. **One shared write boundary.** Every readwrite operation that mutates mastery includes `meta` plus its domain store(s) in its transaction scope. This makes same-origin writer transactions overlap and serialize while retaining domain-specific records. Imports span `meta` and every affected store in one transaction.
3. **Allocate identity/revision inside the transaction.** Read/create the origin device ID and allocate the next revision only after the transaction owns the shared write scope. Never allocate a device revision from a stale in-memory snapshot.
4. **Commit domain events and projections together.** Formula evidence/work-vector changes for one logical event commit together; MCQ replica/projection/signature changes commit together; unit-conversion replica/projection changes commit together; flag changes commit in their own transaction. A full import commits all affected ledgers/flags/projections together.
5. **Keep event semantics unchanged.** Preserve formula problem-step IDs and `processedEventIds`, MCQ `deviceId:revision` IDs and recent ordered outcome window, unit-conversion `externalEventId` exact deduplication, flag tombstones, and the existing domain-specific merge/rejection rules. This ADR does not permit event compaction.
6. **Consistent export.** Read all authoritative stores in one readonly transaction, then serialize the versioned portable payload after the transaction returns its snapshot.
7. **Pending formula event recovery.** Preserve the existing order: persist the pending problem event before mastery mutation; commit all target writes atomically in the mastery transaction; clear the pending event only after transaction completion. If the page crashes after commit but before clearing the pending snapshot, exact event IDs make replay a no-op.
8. **Update memory only after commit.** Parse/validate imported data before opening the transaction; merge against the latest records read inside the transaction; update module-local projections only after the transaction's `complete` event. On abort/error, keep the prior in-memory and persisted generation.
9. **Quota and eviction.** Treat quota/transaction abort as a failed commit; retain the previous generation and surface a recoverable error. Do not compact or drop event IDs to fit quota. Browser site-data clearing/eviction remains an external data-loss boundary that must be explained honestly.

A shared `meta` store intentionally serializes all mastery writes. A later performance design may narrow transaction scopes only if it proves that device revision allocation, cross-domain import, work-vector coordinates, and export snapshots remain consistent. Correctness takes precedence over write parallelism.

## 6. Migration, stale tabs, and rollback — unresolved owner decision

No transparent safe cutover has been established for the current code. A tab running the pre-migration application does not know about IndexedDB, Web Locks, or a new writer epoch. It can continue writing stale localStorage snapshots after a newer tab has migrated. A new application cannot assume BroadcastChannel or storage events will make that old writer cooperate.

A future migration must choose and verify one explicit policy before code changes:

- **Coordinated all-tabs-closed cutover:** provide a clear user-facing migration gate and require all app tabs to close before migration/reopen. The design must explain how this is operationally enforced or verified; a UI message alone is not proof that old tabs have closed.
- **Compatibility/dual-write window:** keep the legacy keys readable and define a deterministic way to detect, reconcile, and preserve late old-version writes while the new authority is active. The protocol must handle same-device equal-revision conflicts and must not silently choose the last localStorage writer.
- **Version-aware forced reload:** add a supported client-update mechanism that can identify and reload old app clients before cutover. This is a separate architecture/security/performance decision and is not present in the current product.

Rollback also needs an explicit decision. Once new writes exist only in IndexedDB, reverting to an old localStorage-only application would hide those writes. Either retain a verified compatibility mirror during the rollback window or declare a forward-only migration with an owner-approved recovery/export procedure. Do not claim rollback safety until tested.

The migration itself must be non-destructive and idempotent: preserve original localStorage keys, copy into a versioned target, validate schema and event identities, compare domain projections and counts, write a migration-complete marker only after verification, and retain a recoverable backup. Deleting old keys, changing event identity, changing supported import versions, reset behavior, or compaction requires separate authorization.

## 7. Required verification before any future implementation

- Reference-model tests for each domain's merge algebra and exact event-ID behavior.
- Two real browser tabs concurrently appending to the same device shard, including simultaneous first-open device-ID creation.
- MCQ append vs MCQ import; unit-conversion append vs import; formula append vs import; factor flag vs unflag races.
- Multi-ledger import with failure injection before each write/request and during transaction commit; assert all-or-none persisted state and unchanged in-memory state on abort.
- Crash/reload after formula pending-event persistence, after ledger transaction commit, and before pending-event clear; replay must be exactly once per target.
- Consistent export during concurrent append/import; parse/reimport exported versions 4, 5, 6, and 7.
- Old-tab writes before, during, and after cutover; prove no stale write is ignored or allowed to overwrite newer state.
- Malformed JSON and schema-invalid persisted keys; preserve/quarantine original bytes and prove no later save silently overwrites them.
- Quota errors, transaction abort, database blocked/versionchange events, browser eviction/site-data clearing, and recovery messaging.
- Desktop/mobile browser performance and memory measurements using representative long histories; synthetic benchmarks remain labelled synthetic.
- No learner data deletion, reset, compaction, or compatibility cutoff without a separately authorized issue and acceptance suite.

## 8. Authorization boundary and next action

This ADR closes only the architecture-comparison/design outcome in issue #939. It does not implement a fix and does not resolve the live race/partial-commit risks. The next action is an owner decision on the old-tab cutover and rollback policy. After that decision, create a separate implementation issue with explicit scope, versioned migration contract, failure-injection tests, and authorization. Until then, current localStorage authority and all exact event histories remain unchanged.
