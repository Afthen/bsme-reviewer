# Lessons before practice: pilot

## Purpose
Learners say the Study flow jumps straight into problems, with no reading material first. This pilot puts a short lesson before practice on one topic. The first session on a new topic starts with the lesson. The pilot runs on one topic before any wider writing.

This doc is a design record. It changes no app behavior. It touches no code, no tests, and no workflows.

## 1. Lesson format
A lesson has four parts. A learner reads each part in order.

Part 1: key idea. One sentence states the key idea. Two to three short sentences explain it in plain words. Target time: 45 seconds.

Part 2: relations with plain meaning. Each part names one real relation from `src/topics/<topic>/relations.ts`. It gives the symbol, the formula, and one plain sentence of what it means. Target time: 60 to 90 seconds.

Part 3: worked example. The lesson works through the topic system in `src/topics/<topic>/system.ts` step by step. It uses only the default inputs and the real relations of that system. It shows each step symbolically. It shows no invented numbers. Target time: 90 to 120 seconds.

Part 4: when to use it. One to two sentences state when this topic applies in practice. Target time: 30 seconds.

Total: about four to five minutes.

Source rule. Every fact in a lesson comes from `src/topics` and `src/curriculum`. No topic content is invented. The app uses no LLM for lesson text or any other content (AGENTS.md: no AI, ML, or LLM features).

## 2. Pilot lesson word for word: Ideal Simple Rankine Cycle

Topic: `powerplant_design_rankine_cycle`, "Ideal Simple Rankine Cycle". Subject: Powerplant Design. Category: Steam Power Plants. This topic has real relations and a real system, so generated problem and equation-selection activities exist over it.

### Part 1: key idea
A Rankine cycle turns heat into work with water and steam. A boiler adds heat. A turbine makes work. A condenser removes heat. A pump sends water back to the boiler.

### Part 2: relations with plain meaning
Ideal pump: s2 = s1. An ideal pump changes pressure with no entropy change.
Pump work input: w_pump = h2 - h1. The pump work input is the enthalpy rise across the pump.
Boiler heat input: q_boiler = h3 - h2. The boiler adds heat equal to the enthalpy rise from pump outlet to boiler outlet.
Ideal turbine: s4 = s3. An ideal turbine expands steam with no entropy change.
Turbine work output: w_turbine = h3 - h4. The turbine work output is the enthalpy drop across the turbine.
Condenser heat rejection: q_condenser = h4 - h1. The condenser removes heat equal to the enthalpy drop from turbine outlet to condenser outlet.
Net cycle work: w_net = w_turbine - w_pump. Net work is turbine work minus pump work input.
Thermal efficiency: eta_th = w_net / q_boiler. Efficiency is net work divided by boiler heat input.
Energy closure: q_boiler = w_net + q_condenser. Boiler heat input balances net work and condenser heat rejection.

### Part 3: worked example
Step 1: State 1. Water leaves the condenser as saturated liquid at condenser pressure. Default condenser pressure: p_cond = 0.008 MPa. Read h1 and s1 from the steam state.
Step 2: State 2. The pump raises pressure to boiler pressure with no entropy change: s2 = s1. Default boiler pressure: p_boiler = 8 MPa. Read h2. Compute pump work input: w_pump = h2 - h1.
Step 3: State 3. The boiler heats water to boiler outlet temperature as superheated vapor. Default boiler outlet temperature: T3 = 773.15 K. Read h3. Compute boiler heat input: q_boiler = h3 - h2.
Step 4: State 4. The turbine expands to condenser pressure with no entropy change: s4 = s3. Read h4 and vapor quality x4. Compute turbine work output: w_turbine = h3 - h4.
Step 5: Cycle results. Compute net work: w_net = w_turbine - w_pump. Compute condenser heat rejection: q_condenser = h4 - h1. Compute thermal efficiency: eta_th = w_net / q_boiler. Check energy closure: q_boiler = w_net + q_condenser.

### Part 4: when to use it
Use this topic for steam power plants that generate work from boiler heat. Examples are steam turbine plants and heat-recovery cycles.

## 3. How the Learn step fits the study screen
Where it opens. The Learn step opens as the first activity of the first Study session on a new topic. It opens inside the Study screen, before the first problem. A learner can also open it anytime from the topic screen through a Learn control. The existing recipe hook is the `sequenceGroup: "lesson"` group in `src/core/study/study_session.ts:151-153` (recipe "recall-choose-apply": MCQ choose, equation-selection choose, problem apply).

How a learner skips it. A skip control is always visible on the Learn step. Skipping moves to the first problem. A skip records no mastery credit, the same as a skip on a problem screen (credit "none" in `completeStudyActivity`).

How it counts toward mastery. It does not count. Completion is recorded as seen, but it adds no mastery points and changes no mastery state. Repeat sessions on the same topic start with problems. The Learn step stays available on demand. Reason: retrieval practice is the primary study action (evidence E2). The lesson supports practice; it is not practice.

## 4. Evidence citations
Evidence comes from `docs/learning-ux-evidence.md`. Each finding is tied to a part of the lesson or flow.

| Evidence ID | Finding | Where it applies in this pilot |
|---|---|---|
| E1 | Mastery learning: learners reach a high criterion before advancing. | First session on a new topic starts with the lesson; mastery state stays visible. |
| E2 | Retrieval practice improves retention more than rereading. | The lesson is short; the first problem follows immediately; practice stays the primary action. |
| E4 | Interleaving aids discrimination; mixed evidence notes it can hurt novices, so first exposure can stay blocked. | First session on a new topic is blocked: lesson, then practice. Review sessions stay interleaved. |
| E5 | Worked examples reduce cognitive load for novices; they must not replace the problem. | Part 3 worked example; the first problem still follows the lesson. |
| E6 | Self-explanation improves understanding. | Part 1 key idea and Part 2 plain-meaning relations let the learner restate the idea in own words. |
| E9 | Cognitive load limits simultaneous demands; one primary task per screen. | One part at a time; short sentences; one primary task on the Learn screen. |
| E11 | Self-regulated learning needs visible progress and goals. | Skip shows what happened and what is next; session progress stays visible. |
| E12 | Accessibility is part of usability: WCAG 2.2. | Keyboard order, focus, labels, contrast, and reduced motion on the Learn step. |

Mixed or thin evidence note from the source doc: worked examples fade as mastery grows, and hint timing is tunable. The pilot treats these as tunable, not fixed.

## 5. Open questions for Afthen
These need your taste before the pilot writes code.

1. Which topic comes after `powerplant_design_rankine_cycle` if the pilot extends?
2. Should Learn completion be a hard gate before the first problem on a new topic, or a soft recommendation the learner can skip? The draft skips always, with no credit.
3. Is the four-to-five-minute total too long for one topic?
4. Should repeat sessions show the Learn step as an optional control on the topic screen, or hide it after first completion?
5. Confirm no mastery credit for Learn: completion recorded as seen only; skip records credit "none".
6. Do you approve the ASD-STE100 voice of the pilot lesson, or should it match another existing screen voice?
7. Should the lesson appear in the topic detail screen before the Study start control?

## Scope limits
- One topic only: `powerplant_design_rankine_cycle`.
- No app behavior change in this doc.
- No LLM content anywhere in the app.
- WCAG AA stays the contract for the Learn screen.
