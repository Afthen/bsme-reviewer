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

Feedback names the principle or assumption. The learner can retry, see a worked example, or move on. The next action is explicit.

## Skip

Skip is always available. Skip records no mastery credit and moves to the next item.

## Review later

Due items appear in a review list with the reason they are due. Spacing and interleaving guide the order.

## Mastery

Mastery is shown as state and trend, not as a score alone. The learner can see what to do next.

## Atlas and spatial views

The atlas supports navigation and orientation. Spatial views stay readable on narrow screens and support keyboard navigation.

## Phone

Primary actions are reachable with one hand. Text remains readable. Panels stack vertically.

- First-view panels and session-start controls stack in one column; primary controls span the width with a touch target of at least 44px and the start control sits at the end of the session-start area (E9, E12).
- Body and control text stays at readable sizes with wrapping labels and no horizontal overflow at 320px and 390px (E12).

## Keyboard and screen reader

Focus order follows the visual order. All controls have labels. Reduced motion is respected. Contrast meets WCAG 2.2 AA.

- First-view and session-start DOM order matches the visual stacking order, and native `<details>`/`<summary>` values keep collapsed panels keyboard-operable with visible focus rings (E12).
- Every first-view and session-start control has an accessible name; new surfaces use semantic foreground and background tokens that meet WCAG 2.2 AA in light and dark themes (E12).
- Reduced motion suppresses panel and transition animation through the shared media query (E12).