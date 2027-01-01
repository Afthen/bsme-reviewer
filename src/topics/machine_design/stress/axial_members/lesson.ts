import type { Lesson } from "@core/study/lesson_gate.js";
/**
 * src/topics/machine_design/stress/axial_members/lesson.js
 * Lesson for the MESL machine-design topic "Axial Stress & Indeterminate Bars".
 * Every relation is taken from the topic relations; no content is invented.
 */
export const axialMembersLesson: Lesson = Object.freeze({
  topicId: "stress_axial_members",
  title: "Axial Stress & Indeterminate Bars",
  parts: Object.freeze([
    Object.freeze({
      kind: "key-idea",
      heading: "Key idea",
      body: Object.freeze([
        "An axial load stretches or shortens a bar.",
        "Stress is the load divided by the cross-sectional area.",
        "Strain is the change in length divided by the original length.",
        "When a bar is fixed at both ends, the reactions are indeterminate and need compatibility."
      ])
    }),
    Object.freeze({
      kind: "relations",
      heading: "Relations with plain meaning",
      body: Object.freeze(["Each relation names the symbol, the formula, and what it means."]),
      relations: Object.freeze([
        Object.freeze({ symbol: "sigma", formula: "sigma = P / A", meaning: "Axial stress is the axial load divided by the area." }),
        Object.freeze({ symbol: "epsilon", formula: "epsilon = delta / L", meaning: "Axial strain is the length change divided by the original length." }),
        Object.freeze({ symbol: "k", formula: "k = (A * E) / L", meaning: "Axial stiffness is area times modulus divided by length." }),
        Object.freeze({ symbol: "delta", formula: "delta = P / k", meaning: "Elongation is load divided by stiffness." }),
        Object.freeze({ symbol: "sigma_vm", formula: "sigma = R / A", meaning: "Segment stress is the segment reaction divided by its area." })
      ])
    }),
    Object.freeze({
      kind: "worked-example",
      heading: "Worked example",
      body: Object.freeze([
        "The bar carries an axial load P.",
        "Stress in each segment follows from its reaction and area.",
        "For a fixed-fixed bar, compatibility gives the junction displacement.",
        "Each step is symbolic. No invented numbers are shown."
      ]),
      steps: Object.freeze([
        Object.freeze({ step: "Stress", content: "sigma = P / A." }),
        Object.freeze({ step: "Stiffness", content: "k = (A * E) / L." }),
        Object.freeze({ step: "Elongation", content: "delta = P / k." })
      ])
    }),
    Object.freeze({
      kind: "check-question",
      heading: "Check question",
      body: Object.freeze([
        "If the cross-sectional area doubles while the load stays constant, what happens to the axial stress?",
        "It halves, because stress is load divided by area."
      ])
    })
  ])
});
