# Learning UX evidence

This document records the research used for the learner-facing interface overhaul. It follows [Learning Design](learning-design.md) and [Adaptive Learning Evidence](adaptive-learning-evidence.md). It adds no AI or machine-learning features.

## Scope and limits

The evidence below is general learning research. It is not a claim that any feature improves outcomes in this app. Where evidence is mixed or thin, that is stated. Product invariants in `docs/learning-design.md` remain normative.

## Findings and decisions

| ID | Finding | Citation | Screen or flow decision |
|---|---|---|---|
| E1 | Mastery learning improves achievement when learners reach a high criterion before advancing. | Bloom, B. S. (1968). Learning for mastery. *Evaluation Comment*, 1(2), 1-12. | Mastery tree and topic selection show a clear mastery state and next step. A learner should not be forced to advance before meeting the criterion. |
| E2 | Retrieval practice improves long-term retention more than rereading. | Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning. *Psychological Science*, 17(3), 249-255. | The primary study action is answering a problem, not reading. Review screens ask for an answer before showing support. |
| E3 | Spaced review improves retention over massed review. | Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks. *Psychological Bulletin*, 132(3), 354-380. | Review queue shows due items first. Session end states when and what comes back. |
| E4 | Interleaving similar topics aids discrimination. | Rohrer, D., & Taylor, K. (2007). The shuffling of mathematics problems improves learning. *Instructional Science*, 35(6), 481-498. | Mixed-topic sessions are the default for review. Blocked practice remains available for first exposure. |
| E5 | Worked examples reduce cognitive load for novices. | Sweller, J., & Cooper, G. A. (1985). The use of worked examples as a substitute for problem solving in learning algebra. *Cognition and Instruction*, 2(1), 59-89. | A worked example can be shown before or after a failed attempt. It must not replace the problem. |
| E6 | Self-explanation improves understanding. | Chi, M. T. H., Bassok, M., Lewis, M. W., Reimann, P., & Glaser, R. (1989). Self-explanations. *Cognitive Science*, 13(2), 145-182. | Structured prediction and selection prompts are used instead of free-form text, per LD-CON-004. |
| E7 | Formative feedback should be specific and timely. | Hattie, J., & Timperley, H. (2007). The power of feedback. *Review of Educational Research*, 77(1), 81-112. | Wrong-answer feedback names the principle and shows the next action. It does not only show correct or incorrect. |
| E8 | Concept inventories show stable misconceptions. | Hestenes, D., Wells, M., & Swackhamer, G. (1992). Force Concept Inventory. *The Physics Teacher*, 30(3), 141-158. | MCQ distractors come from documented misconception patterns, not arbitrary errors. |
| E9 | Cognitive load limits simultaneous demands. | Sweller, J. (1988). Cognitive load during problem solving. *Cognitive Science*, 12(2), 257-285. | One primary task per screen. Secondary detail is collapsible. |
| E10 | Deliberate practice needs focused repetition with feedback. | Ericsson, K. A., Krampe, R. T., & Tesch-Römer, C. (1993). The role of deliberate practice. *Psychological Review*, 100(3), 363-406. | Sessions have a clear repeat loop: attempt, feedback, retry or next. |
| E11 | Self-regulated learning needs visible progress and goals. | Zimmerman, B. J. (2002). Becoming a self-regulated learner. *Theory Into Practice*, 41(2), 64-70. | Mastery state and session progress are visible. The learner can pause and resume. |
| E12 | Accessibility is part of usability. | W3C. (2023). *Web Content Accessibility Guidelines (WCAG) 2.2*. | Keyboard order, contrast, reduced motion, and screen-reader labels are required checks. |

## Mixed or thin evidence

- The size of the spacing benefit depends on the material and delay. The app should let intervals be tuned and evaluated.
- Interleaving can hurt novices on very new material. First exposure can stay blocked.
- Worked examples can reduce active problem solving if overused. They are faded as mastery grows.
- Concept-inventory findings are domain specific. Distractors must be validated per topic.

## Evidence to screen table

| Screen or flow | Driving evidence |
|---|---|
| First view | E1, E9, E11, E12 |
| Study session start | E1, E9, E10, E11, E12 |
| Answering a problem | E2, E6, E9 |
| Wrong answer handling | E5, E7, E8, E10, E12 |
| Review later | E3, E4 |
| MCQ Review | E2, E3, E4, E8 |
| Mastery view | E1, E10, E11 |
| Atlas and spatial views | E9, E12 |
| Phone layout | E9, E12 |
| Skip | E7, E10, E11, E12 |
## Study screen decisions

- Problem first, answer input primary: E2, E9.
- Formative feedback names the principle and next action: E7.
- Hints are on request, one at a time: E5, E9.
- Worked example after a wrong answer plus a short self-explanation prompt: E5, E6.
- Skip is always available on the problem screen, with a keyboard shortcut and on-screen hint: E10, E12.
- Skip records no mastery credit and shows one calm line naming what happened and what is next: E7, E10, E11.
- Repeated skips pause the session with a short summary and a change-topic action: E11, E12.
- Session progress stays in one small place in the session bar: E11.
- Labels, focus, contrast, and a live feedback region: E12.
- Mixed or thin: hint timing and worked-example frequency are tunable (E5).
- Wrong-answer feedback names the principle or assumption and the plain reason the answer is wrong, not only the correct result: E7, E8.
- Wrong-answer feedback offers retry, worked example, and move on, with the primary control chosen deterministically from attempt count and worked-example state: E5, E7, E10. The exact primary order is a plain default.
- Showing a worked example after a wrong answer reveals assumptions and steps and opens the self-explanation prompt: E5, E6.
- Focus moves to the wrong-answer feedback, a live status region announces it, every control is labeled, and phone actions stack at 320px and 390px with 44px touch targets: E12.

## Home and topic screen decisions

- Home shows one next action and why: E1, E9, E11.
- Home shows mastery state per topic: E1, E11.
- Topic list shows progress and mastery on each item: E1, E10.
- A tap opens the topic detail with coverage and one start control: E9.
- Every screen has a way back: E12.
- Shared spacing, button shapes, and focus ring with the study screen: E12.

## First view and session start decisions

- First view shows the current study target, mastery state (summary plus per-topic state and trend), and one clear next action: E1, E9, E11, E12.
- Session flow policy details and recent sessions stay in collapsed `<details>` panels so one primary task stays on screen: E9.
- Session start states the goal and expected length; the 10-question default is a plain default with no direct citation: E10, E11.
- A labeled Change topic scope control is available before starting, so the learner can adjust the target scope: E1, E11.
- Primary actions are full-width, at least 44px tall, and placed with one-handed phone reach; first-view panels stack vertically: E9, E12.
- Focus order follows visual order, controls have labels, reduced motion is respected, and new surfaces use contrast-checked semantic tokens: E12.

## Progress, mastery, and spatial view decisions

- Progress view shows done and left in plain words and numbers: E1, E11.
- No chart without a text summary beside it: E11.
- Mastery view shows per-topic and per-skill mastery and the meaning of mastered: E1, E11.
- Mastery view includes an honest weak-spot list: E1.
- Spatial view is keyboard-reachable with a text list alternative: E12.
- The text alternative carries the same facts as the graphic: E12.
