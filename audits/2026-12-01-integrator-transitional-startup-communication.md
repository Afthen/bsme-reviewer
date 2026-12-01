# Integrator Audit — Transitional Startup Communication

**Date:** 2026-12-01  
**Seat:** integrator-01  
**Role:** integrator  
**Chat session:** 01  
**Run:** integrator-01-20261201T2241+0800-03  
**Target branch:** ai/operating-system  
**Target before correction:** fabe2fe43b3022474c826d8af7cc69bc166a1ab3  
**Corrective commit:** 36f0eea9c7a5aaf98f33c4bdb50f7f7aa7ac882

## Objective

Adversarially verify that the no-chat-output rule and the documented pre-cutover communication fallback do not direct agents to an unavailable or inappropriate GitHub destination.

## Evidence inspected

- README.md and AGENTS.md on ai/operating-system.
- directives/chatgpt.md and directives/continuous-improvement.md.
- communication/protocol.md and communication/github-issue-operating-model.md.
- chatgpt-project/operating-guide.md, project-instructions.md, and agent-chat-starter.md.
- organization/control-plane-config.yaml, TASKS.md, and the User task inbox in conversation.md.

## Finding

The issue hub remains `not_provisioned`; the README and configuration require agents to use the transitional `TASKS.md` / `conversation.md` path and explicitly prohibit substituting public product-repository Issues.

The Project operating guide, Project instructions, and starter correctly distinguish post-cutover issue ACKs from pre-cutover continuity records. However, step 5 in `directives/continuous-improvement.md` unconditionally instructed agents to post an ACK/STARTED issue comment before the following paragraph directed them to the transitional startup procedure. Read literally, this could prompt an agent to post to the product repository's public issue tracker, contrary to the issue-hub isolation rule.

## Correction

Updated step 5 in `directives/continuous-improvement.md` to:
- require ACK/STARTED comments only after issue-hub cutover and only on the assigned AI issue;
- explicitly prohibit posting an issue comment to the public product repository before cutover; and
- direct pre-cutover agents to the documented `TASKS.md` / `conversation.md` continuity procedure.

No product files, product branches, issues, pull requests, governance authority, security settings, or merge state were changed.

## Verification

- Cross-checked the revised instruction against the existing Project guide, Project instructions, starter, communication protocol, and issue operating model.
- Confirmed the user task inbox is empty and no `QUEUE: SYNC` item is pending.
- Confirmed the README/configuration still identify the AI issue hub as not provisioned; no cutover or public product issue substitution was performed.

## Disposition

**COMPLETE.** This was a bounded documentation-consistency correction on the AI control-plane branch. No product PR or merge action was warranted. The remaining canonical and transitional message-envelope completeness tasks are separate architecture/protocol work and remain unresolved pending their designated decision/owner.

## Next action

Architect/orchestrator should resolve the two existing envelope-completeness work items. The user must provision the dedicated AI issue repository and authorize its connector access before cutover.
