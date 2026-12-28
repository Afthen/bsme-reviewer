# Local data, portable progress, and privacy

**Storage source baseline:** revalidated against canonical `main` at `59f0acd9c2e839877b9b0cf153e73a5a19893614` (2026-12-28). The mastery-ledger, Study-session, structured-assessment, preference, and legacy custom-bank storage boundaries below were checked against the TypeScript sources at the recorded baseline. Since then, PR #976 has moved pinned KaTeX 0.19.1 CSS, JavaScript, auto-render, and fonts to same-origin assets on main; this does not establish full offline support.

This guide describes the application's current browser-storage and export behavior. It is an inventory and user guide, not a reset implementation or a promise that the application is fully offline.

## At a glance

- Learner progress, preferences, and active sessions are stored in the browser under the `https://afthen.github.io` origin.
- Previously imported MCQ banks are retained in a separate IndexedDB database. New bank uploads are not offered in the student interface.
- **Export data** creates a portable mastery-progress file. It is not a full application backup.
- The application does not currently provide one in-app action that deletes every BSME-owned local record and legacy bank.
- KaTeX 0.19.1 is a pinned npm dependency served from same-origin assets. The Pages assembler copies only the required CSS, JavaScript, auto-render, and font files into production and development-preview artifacts; runtime math rendering does not depend on a third-party CDN.

## Where data is stored

### Formula, MCQ, and unit-conversion evidence

The evidence domains remain separate. A derived flat projection is not the same thing as the authoritative mergeable record.

| Browser key | Domain and role | Notes |
|---|---|---|
| `me_mastery_replicas_v5` | Formula mastery; authoritative per-device replica records | Stores successes, failures, attempts, partial attempts, and per-device work coordinates. |
| `me_mastery_work_vector_v5` | Formula mastery; authoritative work vector | The cumulative per-device work coordinate used for recovery and decay. |
| `me_mastery_device_v5` | Formula mastery; local device identity | Identifies this browser's replica source. |
| `me_mastery_evidence_v4` | Formula mastery; compatibility/aggregate projection | Written from the current aggregate and used as a legacy bootstrap only when no replica records exist. |
| `me_mastery_work_v4` | Formula mastery; compatibility work clock | Written with the aggregate projection and used when bootstrapping legacy flat records. |
| `me_mastery_global` | Legacy pre-v4 formula evidence | Read as a migration source; retained as an archive rather than deleted during migration. |
| `me_mastery_legacy_v4_migrated` | Legacy migration marker | Records whether the pre-v4 migration has run. |
| `me_mcq_replicas_v5` | MCQ mastery; authoritative replica/event records | Separate from formula evidence and question-bank content; new events may carry optional mode, in-app assistance, retrieval-timing, assessment-integrity, and scoring-basis provenance. Historical events are not rewritten. |
| `me_mcq_mastery` | MCQ mastery; derived flat projection | Rebuilt from the MCQ replica records. |
| `me_mcq_projection_signature_v1` | MCQ mastery; projection checkpoint | Records the replica revision signature used to validate the flat projection. |
| `me_unit_conversion_replicas_v1` | Unit-conversion mastery; authoritative replica records | A separate evidence ledger with mergeable device records. |
| `me_unit_conversion_mastery_v1` | Unit-conversion mastery; derived flat projection | Rebuilt from the unit-conversion replicas. |
| `me_unit_conversion_flags_v1` | Unit-conversion preferences/evidence flags; authoritative mergeable flags | Context-scoped factor flags, including explicit unflag tombstones. |

Formula, MCQ, and unit-conversion mastery are not one combined score or one shared ledger. Formula mastery uses a per-device work vector; MCQ evidence and unit-conversion evidence have their own replica stores. The flat keys listed as projections or compatibility records should not be treated as the sole source of truth when their replica store exists.

### Active problem and Study/Test sessions

| Browser key | Purpose |
|---|---|
| `bsme.currentProblemSession` | Active standalone generated-problem snapshot. |
| `bsme.studyProblemSession` | Base key for a Study problem snapshot. |
| `bsme.studyProblemSession:<bundleId>` | Bundle-scoped problem snapshot when a problem is part of a shared scenario. |
| `bsme.studyProblemSession:<activityId>` | Activity-scoped problem snapshot for an independent Study activity. |
| `bsme.studySession.v1` | Unified Study/Test session plan, queue, progress, and lifecycle state. |

The suffixed `bsme.studyProblemSession:*` entries are dynamic keys, not a single literal key. A complete reset must enumerate the base key and every key with that prefix.

### Structured assessment evidence and drafts

| Browser key | Purpose | Retention |
|---|---|---|
| `bsme.assessmentEvidence.v1` | Submitted structured multi-step assessment attempts, including response fields and submission time. | Retained locally without a fixed attempt-count cap; not included in the portable mastery export. A browser storage-quota failure is reported rather than intentionally discarding older attempts. |
| `bsme.assessmentDraft.v1` | In-progress structured assessment responses, scoped by question and activity. | Ephemeral drafts only; the latest 200 valid draft records are retained. Drafts are not mastery evidence and are cleared after successful submission when possible. |

### Preferences and selections

| Browser key | Purpose |
|---|---|
| `bsme.appMode` | Current application mode. |
| `bsme.studyActivityTypes.v1` | Selected Study activity types. |
| `bsme.studyLaunchMode.v1` | Study versus Test launch preference. |
| `bsme.studySessionSettings.v1` | Shared session question quota and optional Test time limit. |
| `bsme.studyMcqSettings.v1` | Legacy MCQ settings migration input; values may be migrated into shared session settings. |
| `bsme.themeMode` | System/light/dark appearance preference. |
| `bsme.selectedTopicIds` | Selected generated-problem topics. |
| `bsme.selectedMcqIds` | Selected MCQ banks. |

These are preferences or active selections, not portable mastery evidence. Clearing them can change the launch experience without deleting a mastery ledger; deleting a mastery ledger does not necessarily clear these preferences or active sessions.

### Legacy imported MCQ banks

Previously imported question banks are stored separately from repository-authored banks:

- IndexedDB database: `bsme_mcq_custom_v1`
- Object store: `sets`
- Object-store key path: `id`

The student interface no longer offers a bank-upload action. Existing imported banks remain available to users and can be removed individually. The global **Import data** control imports mastery progress; it does not import question-bank content.

## What the portable progress file contains

The **Export data** control creates a JSON mastery payload. The current exporter writes **version 7**. The payload includes:

- Export timestamp and device identity.
- Formula mastery aggregate plus mergeable formula replicas and the formula work vector.
- MCQ mastery replicas plus a flattened MCQ projection. New answer events may include optional attempt provenance; older events without it remain unknown, not independent.
- Unit-conversion mastery replicas plus a flattened projection.
- Context-scoped unit-conversion factor flags.
- The cumulative formula mastery-work value.

The flattened values are convenience/compatibility projections. The replica records and work vector carry the mergeable evidence used by the current import path.

### What the file does not contain

The portable mastery file is **not a full application backup**. It does not include:

- Active standalone problems or active Study/Test session queues and snapshots.
- Submitted structured assessment attempts and in-progress structured assessment drafts.
- Selected topics, selected MCQ banks, selected Study activities, app mode, launch mode, session settings, or theme preference.
- The content of previously imported custom MCQ banks in IndexedDB.
- Repository-authored topic or MCQ source content.
- Browser history, browser extensions, or other origin data not owned by this application.

To move question-bank content or active session state, the current mastery export is not sufficient.

### Import and compatibility

Import merges supported progress into the current local evidence; it is not a full-profile replacement operation.

- Version 4 is the legacy flat format. Its formula records are migrated conservatively into a legacy source identity; optional flat MCQ mastery is migrated separately.
- Version 5 introduced the mergeable formula and MCQ replica/work-vector format.
- Version 6 added unit-conversion replicas.
- Version 7 added context-scoped unit-conversion factor flags. Optional MCQ attempt provenance is an additive field inside the existing version-7 event records; it does not bump the payload version or rewrite historical events.
- The current parser accepts versions 4, 5, 6, and 7. Older supported payloads are imported with the newer domains they do not contain left empty; they are not silently treated as full application backups.

Keep an untouched copy of an exported JSON file if it is being used as a migration or recovery source. Import is a merge, so importing the same or overlapping device exports is governed by replica identity and merge semantics, not by a promise to replace all local data.

## Retention and deletion

The application currently has no single in-app **delete all local data** control.

- Mastery evidence remains in the browser's local storage until the owning application flow changes it or the site's stored data is cleared. Mastery decay changes the calculated evidence/selection state; it is not a promise that the underlying history is erased.
- Preferences and selections remain until changed by the user or removed with the site's browser data.
- Active problem and Study/Test session snapshots remain subject to their owning session lifecycle and browser storage.
- Structured assessment attempts remain in local storage without a fixed count cap; when browser quota prevents a new write, the interface reports that the attempt was not saved instead of truncating older attempts. In-progress structured drafts are separate, non-evidence state and retain only the latest 200 valid records.
- Previously imported MCQ banks remain in IndexedDB until removed individually or the site's browser data is cleared.

For a complete manual removal today, use the browser's site-data controls for `afthen.github.io` and remove the site's stored data. This removes the application's localStorage and IndexedDB data, including preferences and active sessions, not just mastery. The exact menu names vary by browser. Export any progress you want to keep before clearing site data.

Do not use `localStorage.clear()` as an application reset strategy. An application reset must delete only the explicitly registered BSME-owned keys and database, and must account for dynamic session-key prefixes, active tabs, interrupted deletion, and IndexedDB connections. Historical reset, cross-tab, and import requirements in [#413](https://github.com/Afthen/bsme-reviewer/issues/413), [#414](https://github.com/Afthen/bsme-reviewer/issues/414), and [#419](https://github.com/Afthen/bsme-reviewer/issues/419) were consolidated into [#422](https://github.com/Afthen/bsme-reviewer/issues/422). The completed #422 decision is design-only: it rejects bounded event-history compaction under the current schema and defers reset/storage migration pending a separate schema and compatibility decision. It does not authorize an implementation or establish a shipped reset capability. The current source still uses separate localStorage-backed mastery ledgers; cross-tab lost-update and partial-import concerns are mapped in the design-only [mastery persistence integrity ADR](adr/mastery-persistence-integrity.md). The ADR recommends a future transaction boundary but does not authorize a new storage authority, schema migration, reset, compaction, deletion, or learner-data rewrite. This document does not implement or claim that reset capability.

## Privacy and network boundary

Learner progress, active sessions, preferences, and legacy custom-bank content are stored in browser-managed localStorage and IndexedDB. The inspected application code does not send those records to an application backend.

KaTeX 0.19.1 is pinned in `package.json` and `package-lock.json` and is served from same-origin `node_modules/katex/dist` paths. Local development uses the installed package; Pages assembly copies only the required CSS, core JavaScript, auto-render script, and fonts into both production and development-preview artifacts. The preview intentionally reuses the production-pinned runtime assets. The SRI values in `index.html` are checked against the installed package bytes. Runtime math rendering therefore makes no third-party CDN request and does not disclose learner-session request metadata to jsDelivr. If the local assets are unavailable or blocked, math-dependent views retain the accessible literal-TeX fallback. The earlier missing-SRI finding in [#421](https://github.com/Afthen/bsme-reviewer/issues/421) was mitigated by [PR #464](https://github.com/Afthen/bsme-reviewer/pull/464); this change closes the separate runtime CDN-availability dependency.

This is a source-based description of the current application, not a claim about browser extensions, the user's device, network intermediaries, or future application versions. Recheck this guide whenever a new persistence key, store, export field, or external runtime asset is introduced.
