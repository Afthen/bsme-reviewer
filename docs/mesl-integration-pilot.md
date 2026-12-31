# MESL Integrative lesson pilot: cantilever beam deflection

## Purpose

This pilot puts a short lesson before practice on one MESL topic, following the diesel pilot (docs/lessons-pilot.md). The first Study session on the chosen topic starts with the lesson. The learner reads, then practices. This doc is a plan. It changes no app behavior.

## 1. Topic

Topic: `mesl-som-cantilever-end-load-deflection` — MESL Strength of Materials, "Cantilever Beam Deflection under an End Load".

Formula: δ = P * L³ / (3 * E * I).

Why integrative: this topic is the natural bridge between statics and mechanics of materials. The end load P and span L come from statics equilibrium of a fixed-end beam. Young's modulus E and second moment of area I come from material and section properties. The result, tip deflection δ, is a physical deformation that neither statics nor materials alone produces. One topic carries the full chain: load → internal moment → section stiffness → deflection.

## 2. Lesson outline

Four parts. Target total: four to five minutes.

Part 1: key idea. A cantilever is a beam fixed at one end and free at the other. A transverse load at the free end bends the beam. The tip deflects downward. The stiffer the beam (larger E, larger I) and the shorter the span (smaller L), the smaller the deflection.

Part 2: relations with plain meaning. End load P (newtons), span L (metres), Young's modulus E (pascals), second moment of area I (metres⁴), tip deflection δ (metres). Each part names the symbol, the unit, and one plain sentence of what it means.

Part 3: worked example. Step through the cantilever formula symbolically with only the default inputs and real relations. Show each step: moment at the fixed end M = P * L, curvature from M/EI, integrate to tip deflection δ = P * L³ / (3 * E * I). Show steps symbolically. No invented numbers.

Part 4: check question. One question asks what happens to tip deflection if span L doubles while P, E, I stay constant. Answer: deflection grows by a factor of 8 (L³). One defensible answer; no invented numeric choices.

## 3. Where the lesson sits in the flow

- Opens from Study before the first practice problem on a new topic.
- Skip is always visible on the Learn step; skipping moves to the first problem.
- Learn completion is recorded as seen only; it adds no mastery credit and changes no mastery state. Repeat sessions start with problems. The Learn step stays available on demand.
- Retrieval practice stays the primary study action (evidence E2). The lesson supports practice; it is not practice.

## 4. What must be true before the second pilot starts

- The diesel pilot's Learn step code (branch feat/lessons-learn-step) is merged to main.
- The merged main SHA runs the full check suite green: strict TypeScript, build, the two new Learn step tests, and the size check.
- The docs/lessons-pilot.md design record is merged (PR #1111).

## 5. Out of scope

- No app code or styles in this doc.
- No generated JavaScript committed; build output stays generated.
- No mastery credit, no score, no trend for Learn completion.
- No topic content beyond one MESL topic; no wider rollout until this pilot reviews.
- No LLM or AI-generated lesson text anywhere.
- No empirical claim that sampled values represent real beam performance.
