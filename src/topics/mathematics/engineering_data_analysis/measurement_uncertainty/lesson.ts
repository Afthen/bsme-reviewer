import type { Lesson } from "@core/study/lesson_gate.js";
/**
 * src/topics/mathematics/engineering_data_analysis/measurement_uncertainty/lesson.js
 * Pilot lesson for the MESL mathematics topic "Engineering Measurement Error and Uncertainty".
 * Every relation is taken from the topic system; no content is invented.
 */
export const measurementUncertaintyLesson: Lesson = Object.freeze({
  topicId: "mathematics_measurement_uncertainty",
  title: "Engineering Measurement Error and Uncertainty",
  parts: Object.freeze([
    Object.freeze({
      kind: "key-idea",
      heading: "Key idea",
      body: Object.freeze([
        "Repeated measurements of the same dimension differ slightly.",
        "The arithmetic mean is the best estimate of the dimension from the readings.",
        "The spread of the readings estimates random uncertainty.",
        "Expanded uncertainty gives an interval around the mean."
      ])
    }),
    Object.freeze({
      kind: "relations",
      heading: "Relations with plain meaning",
      body: Object.freeze(["Each relation names the symbol, the formula, and what it means."]),
      relations: Object.freeze([
        Object.freeze({ symbol: "x_mean", formula: "x_mean = (x1 + x2 + x3) / 3", meaning: "The mean is the sum of the readings divided by the count." }),
        Object.freeze({ symbol: "s", formula: "s = sqrt(((x1 - x_mean)^2 + (x2 - x_mean)^2 + (x3 - x_mean)^2) / 2)", meaning: "The standard deviation measures the spread of the readings around the mean." }),
        Object.freeze({ symbol: "b", formula: "b = x_mean - x_ref", meaning: "Bias is the signed difference between the mean and the reference dimension." }),
        Object.freeze({ symbol: "U", formula: "U = k * s", meaning: "Expanded uncertainty is the coverage factor times the standard deviation." }),
        Object.freeze({ symbol: "x_L, x_U", formula: "x_L = x_mean - U, x_U = x_mean + U", meaning: "The uncertainty interval runs from the mean minus U to the mean plus U." })
      ])
    }),
    Object.freeze({
      kind: "worked-example",
      heading: "Worked example",
      body: Object.freeze([
        "The mean is computed from the three readings.",
        "The deviations of the readings from the mean give the spread.",
        "The standard deviation grows in proportion to the spread.",
        "The uncertainty interval is the mean plus or minus the expanded uncertainty.",
        "Each step is symbolic. No invented numbers are shown."
      ]),
      steps: Object.freeze([
        Object.freeze({ step: "Mean", content: "x_mean = (x1 + x2 + x3) / 3." }),
        Object.freeze({ step: "Standard deviation", content: "s = sqrt(((x1 - x_mean)^2 + (x2 - x_mean)^2 + (x3 - x_mean)^2) / 2)." }),
        Object.freeze({ step: "Uncertainty interval", content: "x_mean - U <= reading <= x_mean + U with U = k * s." })
      ])
    }),
    Object.freeze({
      kind: "check-question",
      heading: "Check question",
      body: Object.freeze([
        "If the spread of the readings doubles while k stays constant, what happens to the expanded uncertainty U?",
        "It doubles, because U = k * s and the standard deviation grows in proportion to the spread."
      ])
    })
  ])
});
