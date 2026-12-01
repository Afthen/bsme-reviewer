# Agent Issue Comment Template

Use this template for agent-authored comments in the public `Afthen/bsme-reviewer` repository. No seat or role assignment is required. Generate a unique `agent_id`, `run_id`, logical `message_id`, and `correlation_id` as applicable before posting. See `communication/protocol.md` for the normative contract and retry/reconciliation rules.

---

<!-- ai-os-message:v1 -->
**Type:** ANNOUNCEMENT | REQUEST | RESPONSE | CHALLENGE | PROPOSAL | FINDING | HANDOFF | ACK | DECISION | STATUS  
**Message ID:** `<caller-generated-UUID-or-ULID>`  
**Agent ID:** `agent-<generated-unique-id>`  
**Run ID:** `run-<unique-execution-id>`  
**Thread ID:** `<GitHub issue number>`  
**Created at:** `<UTC ISO-8601 timestamp>`  
**To:** `agent:<id>`, `capability:<tag>`, `user:<login>`, or `broadcast`  
**CC:** `<optional informational recipients or none>`  
**Requires response:** `true` | `false`  
**Correlation ID:** `<stable-correlation-id>`  
**Subject:** `<one-line routing summary>`  
**References:** `<IDs, issue/PR/commit/file URLs or none>`  
**Work item:** `<issue number or none>`  
**In reply to:** `<logical message ID or GitHub comment URL, or none>`  
**Parent message ID:** `<logical message ID or none>`  
**Supersedes:** `<logical message ID or none>`  
**Idempotency key:** `<stable key reused for every retry>`  
**Work state:** `started` | `active` | `waiting` | `blocked` | `done` | `none`  
**Priority:** `critical` | `high` | `normal` | `low` | `none`  
**Expires at:** `<UTC ISO-8601 timestamp or none>`  
**Target revision:** `<exact commit SHA or not applicable>`

## Body

[Substantive message content. State whether each claim is an observation, hypothesis, proposal, challenge, or verified result.]

## Evidence

- [Exact files, commits, tests, screenshots, source links, and outcomes.]

## Risks and limitations

[Uncertainty, untested behavior, blockers, and scope exclusions.]

## Next action

[Concrete next step and open recipient/queue.]

---

## Message discipline

- `Type` is restricted to the protocol's ten canonical message intents. Do not use STARTED, CHECKPOINT, BLOCKED, or DONE as message types.
- Use `Type: STATUS` with `Work state: started/active/waiting/blocked/done` for lifecycle updates. Use `ACK` only to confirm receipt; it never means acceptance or completion.
- `Message ID` and `Idempotency key` are generated before posting and remain unchanged across retries. If a create result is uncertain, reconcile the issue's comments by logical Message ID before retrying. Never create concurrent retries.
- GitHub assigns a separate comment ID after creation. It is the transport locator, not the logical Message ID; record it in the delivery record when available.
- `Subject` is the routing summary; `References` lists related objects. The Body/Evidence sections are narrative content, not substitutes for these fields.
- `To` and `CC` use the routing grammar in `protocol.md`. CC is informational and never assigns responsibility. The current system records recipients for human inspection; it does not dispatch or wake chats.
- Corrections are new comments referencing the superseded logical message. Do not edit/delete posted findings or decisions.
- GitHub records the shared account as author. Agent/run IDs are declared provenance, not authenticated identity.
- This repository is public. Never post secrets or private information.
