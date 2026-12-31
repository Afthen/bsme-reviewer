# Learning UX flows

This document describes the learner flows for the UI/UX overhaul. It follows `docs/learning-ux-evidence.md`, `docs/learning-design.md`, and WCAG 2.2 AA.

## First view

The learner sees the current study target, mastery state, and one clear next action. Secondary panels are collapsed.

- Show the current study target as a visible heading, the mastery state as summary plus per-topic state and trend, and one next action from the deterministic flow state (E1, E11).
- Keep session flow policy details and recent sessions in collapsed `<details>` panels so one primary task stays on screen (E9).
- The next action is the single primary control when the learner must choose an activity or scope; otherwise the session start control is the single primary action (E10, E11).

## Session start

A session starts with a stated goal and expected length. The learner can change topic scope before starting.

- State the session goal from the flow-state next action and the expected length from the configured question count; the default is 10 questions, which is a plain default with no direct citation (E10, E11).
- Show the current topic scope and a labeled **Change topic scope** control before the start control (E1, E11).
- Keep one primary **Start Study session** or **Start Test session** control at the end of the session-start area (E9).

## During a problem

One problem is on screen. The answer field is the primary control. Hints and worked examples are available but do not obscure the problem.

## Wrong answer

Feedback names the principle or assumption the answer got wrong and says in plain words why it is wrong. The learner can retry, see a worked example, or move on. The next action is explicit.

- Wrong-answer feedback names the governing principle or assumption and the selected choice, and explains in plain words why it does not match the stated conditions or required result (E7, E8).
- The feedback offers three labeled controls: retry the same problem, show a worked example, and move on to the next problem. Exactly one is the primary control, chosen from the deterministic flow state: retry on the first wrong answer, worked example on a repeated wrong answer, and move on after a worked example was shown (E5, E7, E10).
- The primary-action order is a plain default. The cited evidence supports a repeat loop with feedback and worked examples after a failed attempt, not this exact order (E5, E10).
- Showing the worked example reveals the assumptions and solution steps and opens the self-explanation prompt; the learner can retry or move on afterward (E5, E6).
- Focus moves to the wrong-answer feedback after submit, and the live region announces it (E12).

## Skip

Skip is always available. Skip records no mastery credit and moves to the next item.

- A labeled Skip problem control stays on the problem screen on desktop and phone layouts, never behind a menu, with a 44px touch target and one-hand reach at the bottom of the narrow phone screen (E10, E12).
- The Skip problem control has the keyboard shortcut Alt+S, shown in a short on-screen hint, and buttons and the shortcut both skip from anywhere on the problem (E12).
- Skipping records a skip event with no credit and changes no mastery, success count, or streak state, then moves to the next item from the existing queue or selection logic without repeating the skipped item immediately (E10, E11).
- One calm live-region line names what happened and what is next: Skipped. No credit was given. Next problem is ready. It uses no penalty or shaming words (E7, E11).
- Repeated consecutive skips pause the session after the plain-default limit of 4 with a short summary that says skipped items gave no mastery credit and offers Change topic scope and Back to study activities, with both controls full width and at least 44px tall on phone widths (E11, E12).

## Review later

Due items appear in a review list with the reason they are due. Spacing and interleaving guide the order.

- A Review later surface is reachable from the study screen and lists due items from `buildSpacedReviewQueue` in deterministic order, capped at `FLOW_REVIEW_LIMIT`.
- Each item shows its topic, item label, a plain reason ("due for review after N days" or "below the 80% mastery criterion"), and the due timing.
- One primary control starts a review session from the due items; mixed topics stay the default order and first-exposure blocked practice stays available.
- An empty list says so in one calm line and offers the normal study action; no dead end.
- Secondary detail stays collapsible so one primary task stays on screen (E9).
- Review later controls are full width and at least 44px tall on phone widths (320px and 390px) (E12).

## Learning check

A dedicated Learning check screen is reachable from the Study screen and returns to Study activities. It shows two separate counts only, with no percentage score, trend line, or placeholder data (LC-MEAS-002, LC-MEAS-003, LC-REPORT-002).

- First attempts: correct of total for attempts solved independently.
- Delayed recall after 3 or more days: correct of total for eligible delayed attempts.
- Assisted, revealed, skipped, and abandoned attempts are excluded from both counts.
- A topic with too little data shows one calm line: "Not enough attempts yet to show this."
- One primary action only: review this topic, or study the next topic.

## Mastery

Mastery is shown as state and trend, not as a score alone. The learner can see what to do next.

- A dedicated Mastery screen is reachable from the Study screen and returns to Study activities; it reuses the persisted mastery data (`me_` keys and existing mastery modules) for per-topic state and trend, and never invents a score or placeholder trend (E1, E10, E11).
- "Mastered" is defined by the real 80% mastery criterion from code (`MASTERY_CRITERION` / `FLOW_MASTERY_CRITERION`), stated in one plain sentence (E1).
- Weak spots are listed worst first, capped to the review limit, each with a plain reason (E1, E10, E11).
- One clear next action is derived from the state (practice the weakest topic, review a due item, refresh mastered topics, or start a short session), alongside the existing Study entry (E9, E10, E11).
- No chart is shown without a text summary beside it; charts are omitted where they do not earn their place (E11).
- On phone widths (320px and 390px) the screen stacks in one column, controls are full width and at least 44px tall, and there is no horizontal overflow (E12).
- Keyboard and screen-reader users get DOM order matching visual order, labeled controls, a live region for state changes, and semantic foreground/background tokens meeting WCAG 2.2 AA in light and dark themes; reduced motion is respected (E12).

## Atlas and spatial views

The atlas supports navigation and orientation. Spatial views stay readable on narrow screens and support keyboard navigation.

- A dedicated Atlas screen is reachable from the Study screen and returns to Study activities; it is built only from the curriculum topic structure and persisted mastery data, with no invented score, trend, topic, coordinate, or placeholder geometry (E9, E12).
- The screen shows where the learner is now (current study target and topic), where other topics sit relative to it as a grouped outline by area or family, each topic's state in plain words, and one clear next action that starts study on the chosen topic (E9, E12).
- Every visual has a text summary beside it; where no honest spatial data exists, a grouped outline or list is used instead of a map (E9, E11).
- Labels are plain English with no shaming words; an empty state says so in one calm line and offers the normal study action, so there is no dead end (E11, E12).
- The Atlas screen and existing spatial views stay readable at 320px and 390px: one column, full-width controls at least 44px tall, no horizontal overflow, and wrapping text (E12).
- Keyboard and screen-reader users get DOM order matching visual order, labeled controls, visible focus rings, a live region for state changes, semantic foreground and background tokens meeting WCAG 2.2 AA in light and dark themes, and reduced motion through the shared media query (E12).

## Phone

Primary actions are reachable with one hand. Text remains readable. Panels stack vertically.

- First-view panels and session-start controls stack in one column; primary controls span the width with a touch target of at least 44px and the start control sits at the end of the session-start area (E9, E12).
- Body and control text stays at readable sizes with wrapping labels and no horizontal overflow at 320px and 390px (E12).
- Wrong-answer feedback and its three action controls stack in one column at 320px and 390px, with full-width controls at least 44px tall (E9, E12).
- The Review later control on the first view has a touch target of at least 44px (E12).

## Keyboard and screen reader

Focus order follows the visual order. All controls have labels. Reduced motion is respected. Contrast meets WCAG 2.2 AA.

- First-view and session-start DOM order matches the visual stacking order, and native `<details>`/`<summary>` values keep collapsed panels keyboard-operable with visible focus rings (E12).
- Every first-view and session-start control has an accessible name; new surfaces use semantic foreground and background tokens that meet WCAG 2.2 AA in light and dark themes (E12).
- Reduced motion suppresses panel and transition animation through the shared media query (E12).
- Wrong-answer feedback receives focus after a wrong submission, has an accessible name and live status region, and uses semantic foreground and background tokens that meet WCAG 2.2 AA in light and dark themes (E12).