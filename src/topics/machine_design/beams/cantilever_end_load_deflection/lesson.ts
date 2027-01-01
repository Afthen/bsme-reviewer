import type { Lesson } from "@core/study/lesson_gate.js";
/**
 * src/topics/machine_design/beams/cantilever_end_load_deflection/lesson.js
 * Pilot lesson for the MESL cantilever deflection topic.
 * Every fact comes from the topic relations and system; no content is invented.
 */
export const cantileverEndLoadDeflectionLesson: Lesson = Object.freeze({
  topicId: "mesl-som-cantilever-end-load-deflection",
  title: "Cantilever Beam Deflection under an End Load",
  parts: Object.freeze([
    Object.freeze({
      kind: "key-idea",
      heading: "Key idea",
      body: Object.freeze([
        "A cantilever is a beam fixed at one end and free at the other.",
        "A transverse load at the free end bends the beam.",
        "The tip deflects downward.",
        "The stiffer the beam (larger E, larger I) and the shorter the span (smaller L), the smaller the deflection."
      ])
    }),
    Object.freeze({
      kind: "relations",
      heading: "Relations with plain meaning",
      body: Object.freeze(["Each relation names the symbol, the unit, and what it means."]),
      relations: Object.freeze([
        Object.freeze({ symbol: "P", formula: "P", meaning: "Transverse end load, in newtons (N)." }),
        Object.freeze({ symbol: "L", formula: "L", meaning: "Cantilever length, in metres (m)." }),
        Object.freeze({ symbol: "E", formula: "E", meaning: "Young's modulus, in pascals (Pa)." }),
        Object.freeze({ symbol: "I", formula: "I", meaning: "Second moment of area, in metres to the fourth (m^4)." }),
        Object.freeze({ symbol: "delta", formula: "delta", meaning: "Tip deflection magnitude, in metres (m)." })
      ])
    }),
    Object.freeze({
      kind: "worked-example",
      heading: "Worked example",
      body: Object.freeze([
        "The end load creates a moment M = P * L at the fixed end.",
        "Curvature is M divided by E times I.",
        "Integrating the curvature along the span gives the tip deflection.",
        "Tip deflection: delta = P * L^3 / (3 * E * I).",
        "Each step is symbolic. No invented numbers are shown."
      ]),
      steps: Object.freeze([
        Object.freeze({ step: "Moment at the fixed end", content: "M = P * L." }),
        Object.freeze({ step: "Curvature", content: "M / (E * I)." }),
        Object.freeze({ step: "Tip deflection", content: "delta = P * L^3 / (3 * E * I)." })
      ])
    }),
    Object.freeze({
      kind: "check-question",
      heading: "Check question",
      body: Object.freeze([
        "If the span L doubles while P, E, and I stay constant, what happens to the tip deflection?",
        "It grows by a factor of 8, because deflection scales with L cubed."
      ])
    })
  ])
});
