import type { Lesson } from "@core/study/lesson_gate.js";
/**
 * src/topics/machine_design/stress/beam_bending_shear/lesson.js
 * Lesson for the MESL machine-design topic "Beam Bending & Transverse Shear".
 * Every relation is taken from the topic relations; no content is invented.
 */
export const beamBendingShearLesson: Lesson = Object.freeze({
  topicId: "stress_beam_bending_shear",
  title: "Beam Bending & Transverse Shear",
  parts: Object.freeze([
    Object.freeze({
      kind: "key-idea",
      heading: "Key idea",
      body: Object.freeze([
        "A transverse load bends a beam and creates shear.",
        "Bending stress is largest at the extreme fibres.",
        "Transverse shear stress is largest near the neutral axis.",
        "The section modulus relates bending moment to peak bending stress."
      ])
    }),
    Object.freeze({
      kind: "relations",
      heading: "Relations with plain meaning",
      body: Object.freeze(["Each relation names the symbol, the formula, and what it means."]),
      relations: Object.freeze([
        Object.freeze({ symbol: "M", formula: "M = (F * L) / 4", meaning: "Bending moment for a simply supported beam with a centre load." }),
        Object.freeze({ symbol: "I", formula: "I = (b * h^3) / 12", meaning: "Second moment of area for a rectangular section." }),
        Object.freeze({ symbol: "Z", formula: "Z = (b * h^2) / 6", meaning: "Section modulus for a rectangular section." }),
        Object.freeze({ symbol: "tau_max", formula: "tau_max = (V * Q) / (I * b)", meaning: "Transverse shear stress at a point in the section." }),
        Object.freeze({ symbol: "n_b", formula: "n_b = S_y / sigma_b", meaning: "Bending factor of safety." })
      ])
    }),
    Object.freeze({
      kind: "worked-example",
      heading: "Worked example",
      body: Object.freeze([
        "The load creates a bending moment and shear force.",
        "Peak bending stress follows from moment divided by section modulus.",
        "Peak shear stress follows from the transverse shear formula.",
        "Each step is symbolic. No invented numbers are shown."
      ]),
      steps: Object.freeze([
        Object.freeze({ step: "Moment", content: "M = (F * L) / 4." }),
        Object.freeze({ step: "Bending stress", content: "sigma_b = M / Z." }),
        Object.freeze({ step: "Shear stress", content: "tau_max = (V * Q) / (I * b)." })
      ])
    }),
    Object.freeze({
      kind: "check-question",
      heading: "Check question",
      body: Object.freeze([
        "If the beam depth h doubles while width stays constant, what happens to the section modulus Z?",
        "It quadruples, because Z scales with h squared."
      ])
    })
  ])
});
