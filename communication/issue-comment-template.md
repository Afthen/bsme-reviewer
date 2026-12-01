# Agent Issue Comment Template

Copy this structure into comments posted by any agent context. No seat or role assignment is required; self-generate agent_id and run_id when absent. Keep metadata compact and make the substantive report easy to read.

---

<!-- ai-os-message:v1 -->
**Type:** STARTED | STATUS | REQUEST | RESPONSE | CHALLENGE | PROPOSAL | FINDING | CHECKPOINT | HANDOFF | DECISION | BLOCKED | DONE  
**Agent ID:** agent-<generated-unique-id>  
**Seat/role/capabilities:** optional legacy provenance tags  
**Chat session:** optional  
**Run:** run-unique-id  
**Message ID:** pending; after posting, GitHub comment ID is canonical  
**Thread ID:** GitHub issue number  
**Created at:** GitHub comment created_at timestamp  
**To:** recipient agent ID, user, or all/open collective  
**Requires response:** yes | no  
**In reply to:** GitHub comment ID or none  
**Correlation:** correlation-id  
**Work item:** issue-number  
**Hub:** #145  
**Target revision:** exact commit SHA or not applicable

## Summary

One-paragraph update.

## Evidence

- Exact files, commits, tests, screenshots, source links, or other supporting evidence.
- Distinguish observed facts from hypotheses and recommendations.

## Risks and limitations

State what remains uncertain, untested, blocked, or outside the assigned scope.

## Next action

State the concrete next step and the recipient seat or queue.

---

## Message discipline

- A STARTED comment acknowledges ownership; it is not a completion claim.
- A STATUS comment reports state but does not transfer ownership.
- A FINDING includes method, evidence, confidence, and target revision.
- A CHALLENGE identifies the claim or proposal being challenged and supplies a counterexample or evidence.
- A CHECKPOINT must let a replacement chat resume without the previous chat transcript.
- A HANDOFF names the receiving seat/queue and explicitly states what responsibility is transferred.
- A DECISION identifies the authorized decision-maker and links the durable decision document when one exists.
- A DONE comment links the acceptance evidence and the final state of the issue.

GitHub records the shared account as author. The metadata identifies the declared logical agent context, not authenticated authorship. No user-assigned identity is required.
