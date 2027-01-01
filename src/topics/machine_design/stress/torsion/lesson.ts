import type { Lesson } from "@core/study/lesson_gate.js";
/**
 * src/topics/machine_design/stress/torsion/lesson.js
 * Lesson for the MESL machine-design topic "Torsion of Circular Members".
 * Every relation is taken from the topic relations; no content is invented.
 */
export const torsionLesson: Lesson = Object.freeze({
  topicId: "stress_torsion",
  title: "Torsion of Circular Members",
  parts: Object.freeze([
    Object.freeze({
      kind: "key-idea",
      heading: "Key idea",
      body: Object.freeze([
        "A torque twists a circular shaft.",
        "Shear stress grows linearly from the centre to the outer radius.",
        "The polar moment of inertia measures the shaft's resistance to twist.",
        "Angle of twist is torque times length divided by modulus times polar moment."
      ])
    }),
    Object.freeze({
      kind: "relations",
      heading: "Relations with plain meaning",
      body: Object.freeze(["Each relation names the symbol, the formula, and what it means."]),
      relations: Object.freeze([
        Object.freeze({ symbol: "J", formula: "J = (pi * d^4) / 32", meaning: "Polar moment of inertia for a solid circular shaft." }),
        Object.freeze({ symbol: "tau", formula: "tau = (T * r) / J", meaning: "Torsional shear stress at radius r." }),
        Object.freeze({ symbol: "Z_p", formula: "Z_p = J / r", meaning: "Polar section modulus." }),
        Object.freeze({ symbol: "theta", formula: "theta = (T * L) / (G * J)", meaning: "Angle of twist of a shaft segment." }),
        Object.freeze({ symbol: "n_t", formula: "n_t = S_sy / tau", meaning: "Torsional factor of safety against shear yield." })
      ])
    }),
    Object.freeze({
      kind: "worked-example",
      heading: "Worked example",
      body: Object.freeze([
        "The torque is carried by shear over the cross section.",
        "Peak stress occurs at the outer radius.",
        "Twist follows from the torque-twist relation.",
        "Each step is symbolic. No invented numbers are shown."
      ]),
      steps: Object.freeze([
        Object.freeze({ step: "Polar moment", content: "J = (pi * d^4) / 32." }),
        Object.freeze({ step: "Shear stress", content: "tau = (T * r) / J." }),
        Object.freeze({ step: "Angle of twist", content: "theta = (T * L) / (G * J)." })
      ])
    }),
    Object.freeze({
      kind: "check-question",
      heading: "Check question",
      body: Object.freeze([
        "If the shaft diameter doubles, what happens to the polar moment of inertia J?",
        "It grows by a factor of 16, because J scales with diameter to the fourth power."
      ])
    })
  ])
});
