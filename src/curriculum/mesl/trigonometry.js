/**
 * MESL plane and spherical trigonometry knowledge.
 *
 * Each source relation has an independent model scope. Side lengths, plane
 * angles, spherical angular distances, and dimensionless trig ratios retain
 * their own unit/dimension semantics.
 */
import { DIMENSIONS } from "../../core/physics/dimensions.js";
const OPENSTAX_PRECALCULUS = Object.freeze({
    citation: "OpenStax, Precalculus 2e, trigonometric functions, right triangles, laws of sines and cosines",
    url: "https://openstax.org/details/books/precalculus-2e"
});
const TODHUNTER_SPHERICAL = Object.freeze({
    citation: "I. Todhunter, Spherical Trigonometry: For the Use of Colleges and Schools, spherical laws and spherical excess",
    url: "https://www.gutenberg.org/ebooks/19770"
});
function quantity(name, symbol, dimension, unit, semanticRole, provenance, aliases = []) {
    return Object.freeze({ name, symbol, dimension, unit, semanticRole, provenance, aliases });
}
function trigonometryModel(input) {
    return Object.freeze({
        subject: "Mathematical Foundations",
        category: "MESL",
        ...input
    });
}
const length = (name, symbol) => quantity(name, symbol, DIMENSIONS.LENGTH, "m", "triangle-side-length", OPENSTAX_PRECALCULUS);
const planeAngle = (name, symbol) => quantity(name, symbol, DIMENSIONS.ANGLE, "rad", "plane-angle", OPENSTAX_PRECALCULUS);
const sphericalAngle = (name, symbol) => quantity(name, symbol, DIMENSIONS.ANGLE, "rad", "spherical-angular-distance", TODHUNTER_SPHERICAL);
const ratio = (name, symbol) => quantity(name, symbol, DIMENSIONS.DIMENSIONLESS, "dimless", "trigonometric-ratio", OPENSTAX_PRECALCULUS);
export const MESL_TRIGONOMETRY_TOPICS = Object.freeze([
    trigonometryModel({
        id: "mesl-plane-trig-sine-ratio",
        title: "MESL — Right-Triangle Sine",
        varsDb: {
            o: length("Opposite side", "o"),
            h: length("Hypotenuse", "h"),
            s: ratio("Sine of the acute angle", "sin θ")
        },
        equations: [{
                id: "right-triangle-sine",
                name: "Right-triangle sine ratio",
                baseFormula: "s = o / h",
                kind: "trigonometric-definition",
                assumptions: ["The triangle is right-angled and the referenced angle is acute."],
                provenance: OPENSTAX_PRECALCULUS
            }],
        constraints: [
            { variable: "h", positive: true, provenance: OPENSTAX_PRECALCULUS },
            { variable: "s", min: 0, max: 1, provenance: OPENSTAX_PRECALCULUS }
        ]
    }),
    trigonometryModel({
        id: "mesl-plane-trig-cosine-ratio",
        title: "MESL — Right-Triangle Cosine",
        varsDb: {
            a: length("Adjacent side", "a"),
            h: length("Hypotenuse", "h"),
            c: ratio("Cosine of the acute angle", "cos θ")
        },
        equations: [{
                id: "right-triangle-cosine",
                name: "Right-triangle cosine ratio",
                baseFormula: "c = a / h",
                kind: "trigonometric-definition",
                assumptions: ["The triangle is right-angled and the referenced angle is acute."],
                provenance: OPENSTAX_PRECALCULUS
            }],
        constraints: [
            { variable: "h", positive: true, provenance: OPENSTAX_PRECALCULUS },
            { variable: "c", min: 0, max: 1, provenance: OPENSTAX_PRECALCULUS }
        ]
    }),
    trigonometryModel({
        id: "mesl-plane-trig-tangent-ratio",
        title: "MESL — Right-Triangle Tangent",
        varsDb: {
            o: length("Opposite side", "o"),
            a: length("Adjacent side", "a"),
            t: ratio("Tangent of the acute angle", "tan θ")
        },
        equations: [{
                id: "right-triangle-tangent",
                name: "Right-triangle tangent ratio",
                baseFormula: "t = o / a",
                kind: "trigonometric-definition",
                assumptions: ["The triangle is right-angled and the referenced angle is acute."],
                provenance: OPENSTAX_PRECALCULUS
            }],
        constraints: [
            { variable: "a", positive: true, provenance: OPENSTAX_PRECALCULUS },
            { variable: "t", positive: true, provenance: OPENSTAX_PRECALCULUS }
        ]
    }),
    trigonometryModel({
        id: "mesl-plane-trig-pythagorean-identity",
        title: "MESL — Pythagorean Trigonometric Identity",
        varsDb: {
            s: ratio("Sine of an angle", "sin θ"),
            c: ratio("Cosine of an angle", "cos θ")
        },
        equations: [{
                id: "sine-cosine-square-identity",
                name: "Fundamental Pythagorean identity",
                baseFormula: "s^2 + c^2 = 1",
                kind: "trigonometric-identity",
                provenance: OPENSTAX_PRECALCULUS
            }]
    }),
    trigonometryModel({
        id: "mesl-plane-trig-law-of-sines",
        title: "MESL — Plane Law of Sines",
        varsDb: {
            a: length("Side opposite angle A", "a"),
            b: length("Side opposite angle B", "b"),
            A: planeAngle("Angle A", "A"),
            B: planeAngle("Angle B", "B")
        },
        equations: [{
                id: "plane-law-of-sines",
                name: "Law of sines",
                baseFormula: "a / sin(A) = b / sin(B)",
                kind: "triangle-law",
                assumptions: ["A and B are interior angles of a non-degenerate plane triangle."],
                provenance: OPENSTAX_PRECALCULUS
            }],
        constraints: [
            { variable: "a", positive: true, provenance: OPENSTAX_PRECALCULUS },
            { variable: "b", positive: true, provenance: OPENSTAX_PRECALCULUS },
            { variable: "A", min: 0, minInclusive: false, max: Math.PI, maxInclusive: false, provenance: OPENSTAX_PRECALCULUS },
            { variable: "B", min: 0, minInclusive: false, max: Math.PI, maxInclusive: false, provenance: OPENSTAX_PRECALCULUS }
        ]
    }),
    trigonometryModel({
        id: "mesl-plane-trig-law-of-cosines",
        title: "MESL — Plane Law of Cosines",
        varsDb: {
            a: length("First known side", "a"),
            b: length("Second known side", "b"),
            c: length("Side opposite included angle", "c"),
            C: planeAngle("Included angle", "C")
        },
        equations: [{
                id: "plane-law-of-cosines",
                name: "Law of cosines",
                baseFormula: "c^2 = a^2 + b^2 - 2 * a * b * cos(C)",
                kind: "triangle-law",
                assumptions: ["C is the included interior angle between sides a and b."],
                provenance: OPENSTAX_PRECALCULUS
            }],
        constraints: [
            { variable: "a", positive: true, provenance: OPENSTAX_PRECALCULUS },
            { variable: "b", positive: true, provenance: OPENSTAX_PRECALCULUS },
            { variable: "c", positive: true, provenance: OPENSTAX_PRECALCULUS },
            { variable: "C", min: 0, minInclusive: false, max: Math.PI, maxInclusive: false, provenance: OPENSTAX_PRECALCULUS }
        ]
    }),
    trigonometryModel({
        id: "mesl-spherical-trig-law-of-cosines",
        title: "MESL — Spherical Law of Cosines",
        varsDb: {
            a: sphericalAngle("Spherical side a", "a"),
            b: sphericalAngle("Spherical side b", "b"),
            c: sphericalAngle("Spherical side c", "c"),
            A: sphericalAngle("Spherical angle A", "A")
        },
        equations: [{
                id: "spherical-law-of-cosines",
                name: "Spherical law of cosines for sides",
                baseFormula: "cos(a) = cos(b) * cos(c) + sin(b) * sin(c) * cos(A)",
                kind: "spherical-triangle-law",
                assumptions: ["a, b, and c are central angles of a non-degenerate spherical triangle."],
                provenance: TODHUNTER_SPHERICAL
            }],
        constraints: [
            { variable: "a", min: 0, minInclusive: false, max: Math.PI, maxInclusive: false, provenance: TODHUNTER_SPHERICAL },
            { variable: "b", min: 0, minInclusive: false, max: Math.PI, maxInclusive: false, provenance: TODHUNTER_SPHERICAL },
            { variable: "c", min: 0, minInclusive: false, max: Math.PI, maxInclusive: false, provenance: TODHUNTER_SPHERICAL },
            { variable: "A", min: 0, minInclusive: false, max: Math.PI, maxInclusive: false, provenance: TODHUNTER_SPHERICAL }
        ]
    }),
    trigonometryModel({
        id: "mesl-spherical-trig-law-of-sines",
        title: "MESL — Spherical Law of Sines",
        varsDb: {
            a: sphericalAngle("Spherical side a", "a"),
            b: sphericalAngle("Spherical side b", "b"),
            A: sphericalAngle("Spherical angle A", "A"),
            B: sphericalAngle("Spherical angle B", "B")
        },
        equations: [{
                id: "spherical-law-of-sines",
                name: "Spherical law of sines",
                baseFormula: "sin(a) / sin(A) = sin(b) / sin(B)",
                kind: "spherical-triangle-law",
                assumptions: ["The triangle is non-degenerate and all side/angle measures lie strictly between zero and π."],
                provenance: TODHUNTER_SPHERICAL
            }],
        constraints: [
            { variable: "a", min: 0, minInclusive: false, max: Math.PI, maxInclusive: false, provenance: TODHUNTER_SPHERICAL },
            { variable: "b", min: 0, minInclusive: false, max: Math.PI, maxInclusive: false, provenance: TODHUNTER_SPHERICAL },
            { variable: "A", min: 0, minInclusive: false, max: Math.PI, maxInclusive: false, provenance: TODHUNTER_SPHERICAL },
            { variable: "B", min: 0, minInclusive: false, max: Math.PI, maxInclusive: false, provenance: TODHUNTER_SPHERICAL }
        ]
    }),
    trigonometryModel({
        id: "mesl-spherical-trig-excess",
        title: "MESL — Spherical Excess",
        varsDb: {
            E: sphericalAngle("Spherical excess", "E"),
            A: sphericalAngle("First interior angle", "A"),
            B: sphericalAngle("Second interior angle", "B"),
            C: sphericalAngle("Third interior angle", "C")
        },
        equations: [{
                id: "spherical-excess",
                name: "Spherical excess",
                baseFormula: "E = A + B + C - pi",
                kind: "spherical-triangle-invariant",
                assumptions: ["A, B, and C are the interior angles of a non-degenerate spherical triangle, measured in radians."],
                provenance: TODHUNTER_SPHERICAL
            }],
        constraints: [
            { variable: "E", positive: true, provenance: TODHUNTER_SPHERICAL },
            { variable: "A", positive: true, provenance: TODHUNTER_SPHERICAL },
            { variable: "B", positive: true, provenance: TODHUNTER_SPHERICAL },
            { variable: "C", positive: true, provenance: TODHUNTER_SPHERICAL }
        ]
    }),
    trigonometryModel({
        id: "mesl-trig-inclined-member-vertical-projection",
        title: "MESL — Inclined Member Vertical Projection",
        varsDb: {
            memberLength: length("Inclined member length", "L"),
            inclination: planeAngle("Inclination from the horizontal", "θ"),
            verticalProjection: length("Vertical projection", "h")
        },
        equations: [{
                id: "inclined-member-vertical-projection",
                name: "Vertical projection from member length and inclination",
                baseFormula: "verticalProjection = memberLength * sin(inclination)",
                kind: "engineering-dimension-recovery",
                solverCapable: true,
                provenance: OPENSTAX_PRECALCULUS
            }],
        constraints: [
            { variable: "memberLength", positive: true, provenance: OPENSTAX_PRECALCULUS },
            { variable: "inclination", min: 0, minInclusive: false, max: Math.PI / 2, maxInclusive: false, provenance: OPENSTAX_PRECALCULUS }
        ],
        assumptions: [
            "The member is a straight planar segment with known positive length. Inclination is measured from the positive horizontal axis in radians and lies strictly between zero and pi/2.",
            "The vertical projection is a positive length. The model does not represent signed direction, offsets, compound mechanisms, or three-dimensional orientation."
        ]
    }),
    trigonometryModel({
        id: "mesl-trig-inclined-member-horizontal-projection",
        title: "MESL — Inclined Member Horizontal Projection",
        varsDb: {
            memberLength: length("Inclined member length", "L"),
            inclination: planeAngle("Inclination from the horizontal", "θ"),
            horizontalProjection: length("Horizontal projection", "r")
        },
        equations: [{
                id: "inclined-member-horizontal-projection",
                name: "Horizontal projection from member length and inclination",
                baseFormula: "horizontalProjection = memberLength * cos(inclination)",
                kind: "engineering-dimension-recovery",
                solverCapable: true,
                provenance: OPENSTAX_PRECALCULUS
            }],
        constraints: [
            { variable: "memberLength", positive: true, provenance: OPENSTAX_PRECALCULUS },
            { variable: "inclination", min: 0, minInclusive: false, max: Math.PI / 2, maxInclusive: false, provenance: OPENSTAX_PRECALCULUS }
        ],
        assumptions: [
            "The member is a straight planar segment with known positive length. Inclination is measured from the positive horizontal axis in radians and lies strictly between zero and pi/2.",
            "The horizontal projection is a positive length. The model does not represent signed direction, offsets, compound mechanisms, or three-dimensional orientation."
        ]
    })
]);
