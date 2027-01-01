import type { Lesson } from "@core/study/lesson_gate.js";
/**
 * src/topics/machine_design/stress/combined_loading/lesson.js
 * Lesson for the MESL machine-design topic "Combined Axial, Bending & Torsion".
 * Every relation is taken from the topic relations; no content is invented.
 */
export const combinedLoadingLesson: Lesson = Object.freeze({
  topicId: "stress_combined_loading",
  title: "Combined Axial, Bending & Torsion",
  parts: Object.freeze([
    Object.freeze({
      kind: "key-idea",
      heading: "Key idea",
      body: Object.freeze([
        "Real members often carry axial, bending, and torsion together.",
        "Stresses from each load add on the critical side.",
        "Principal stresses and von Mises stress combine the effects.",
        "A single equivalent stress lets you compare against yield."
      ])
    }),
    Object.freeze({
      kind: "relations",
      heading: "Relations with plain meaning",
      body: Object.freeze(["Each relation names the symbol, the formula, and what it means."]),
      relations: Object.freeze([
        Object.freeze({ symbol: "sigma_x", formula: "sigma_x = sigma_a + sigma_b", meaning: "Combined normal stress on the tension side." }),
        Object.freeze({ symbol: "tau_t", formula: "tau_t = T / Z_p", meaning: "Torsional shear stress from torque." }),
        Object.freeze({ symbol: "tau_max", formula: "tau_max = sqrt(((sigma_x / 2)^2) + (tau_t^2))", meaning: "Maximum in-plane shear stress." }),
        Object.freeze({ symbol: "sigma_vm", formula: "sigma_vm = sqrt((sigma_x^2) + 3 * (tau_t^2))", meaning: "von Mises equivalent stress." }),
        Object.freeze({ symbol: "n", formula: "n = S_y / sigma_vm", meaning: "Factor of safety against yield." })
      ])
    }),
    Object.freeze({
      kind: "worked-example",
      heading: "Worked example",
      body: Object.freeze([
        "Compute axial, bending, and torsional stresses separately.",
        "Add normal stresses on the critical side.",
        "Combine with shear to get von Mises stress.",
        "Each step is symbolic. No invented numbers are shown."
      ]),
      steps: Object.freeze([
        Object.freeze({ step: "Normal stress", content: "sigma_x = sigma_a + sigma_b." }),
        Object.freeze({ step: "Shear stress", content: "tau_t = T / Z_p." }),
        Object.freeze({ step: "von Mises", content: "sigma_vm = sqrt((sigma_x^2) + 3 * (tau_t^2))." })
      ])
    }),
    Object.freeze({
      kind: "check-question",
      heading: "Check question",
      body: Object.freeze([
        "If the torque is zero, what does the von Mises stress reduce to?",
        "It reduces to the absolute normal stress, because the shear term vanishes."
      ])
    })
  ])
});
