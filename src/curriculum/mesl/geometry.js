/**
 * MESL plane/solid and analytic geometry knowledge.
 *
 * The model preserves physical dimensions for lengths, areas, and volumes.
 * Coordinate-geometry relations are scoped independently so repeated symbols
 * cannot imply identity between unrelated geometric quantities.
 */
import { DIMENSIONS } from "../../core/physics/dimensions.js";
const OPENSTAX_PREALGEBRA = Object.freeze({
    citation: "OpenStax, Prealgebra 2e, section 9.6, circles, area, volume of rectangular solids, cylinders, cones, and spheres",
    url: "https://openstax.org/books/prealgebra-2e/pages/9-6-solve-geometry-applications-volume-and-surface-area"
});
const EUCLID = Object.freeze({
    citation: "Euclid, The First Six Books of the Elements, plane geometry and the Pythagorean theorem",
    url: "https://www.gutenberg.org/ebooks/21076"
});
const OPENSTAX_PRECALCULUS = Object.freeze({
    citation: "OpenStax, Precalculus 2e, analytic geometry, lines, circles, and conic sections",
    url: "https://openstax.org/details/books/precalculus-2e"
});
function quantity(name, symbol, dimension, unit, semanticRole, provenance) {
    return Object.freeze({ name, symbol, dimension, unit, semanticRole, provenance });
}
function geometryModel(input) {
    return Object.freeze({
        subject: "Mathematical Foundations",
        category: "MESL",
        ...input
    });
}
const length = (name, symbol, provenance = OPENSTAX_PRECALCULUS) => quantity(name, symbol, DIMENSIONS.LENGTH, "m", "geometric-length", provenance);
const area = (name, symbol) => quantity(name, symbol, DIMENSIONS.AREA, "m^2", "geometric-area", OPENSTAX_PREALGEBRA);
const volume = (name, symbol) => quantity(name, symbol, DIMENSIONS.VOLUME, "m^3", "geometric-volume", OPENSTAX_PREALGEBRA);
const dimensionless = (name, symbol) => quantity(name, symbol, DIMENSIONS.DIMENSIONLESS, "dimless", "dimensionless-coordinate-ratio", OPENSTAX_PRECALCULUS);
export const MESL_GEOMETRY_TOPICS = Object.freeze([
    geometryModel({
        id: "mesl-plane-geometry-pythagorean",
        title: "MESL — Pythagorean Theorem",
        varsDb: {
            a: length("First perpendicular leg", "a", EUCLID),
            b: length("Second perpendicular leg", "b", EUCLID),
            c: length("Hypotenuse", "c", EUCLID)
        },
        equations: [{
                id: "pythagorean-theorem",
                name: "Pythagorean theorem",
                baseFormula: "c^2 = a^2 + b^2",
                kind: "plane-geometry-identity",
                assumptions: ["a and b are perpendicular legs of a right triangle and c is its hypotenuse."],
                provenance: EUCLID
            }],
        constraints: [
            { variable: "a", positive: true, provenance: EUCLID },
            { variable: "b", positive: true, provenance: EUCLID }
        ]
    }),
    geometryModel({
        id: "mesl-plane-geometry-circle-area",
        title: "MESL — Circle Area",
        varsDb: {
            A: area("Area of the circle", "A"),
            r: length("Circle radius", "r", OPENSTAX_PREALGEBRA)
        },
        equations: [{
                id: "circle-area",
                name: "Area of a circle",
                baseFormula: "A = pi * r^2",
                kind: "plane-geometry-measure",
                provenance: OPENSTAX_PREALGEBRA
            }],
        constraints: [
            { variable: "r", positive: true, provenance: OPENSTAX_PREALGEBRA }
        ]
    }),
    geometryModel({
        id: "mesl-solid-geometry-rectangular-prism",
        title: "MESL — Rectangular Prism Volume",
        varsDb: {
            V: volume("Prism volume", "V"),
            l: length("Prism length", "l", OPENSTAX_PREALGEBRA),
            w: length("Prism width", "w", OPENSTAX_PREALGEBRA),
            h: length("Prism height", "h", OPENSTAX_PREALGEBRA)
        },
        equations: [{
                id: "rectangular-prism-volume",
                name: "Volume of a rectangular prism",
                baseFormula: "V = l * w * h",
                kind: "solid-geometry-measure",
                provenance: OPENSTAX_PREALGEBRA
            }],
        constraints: [
            { variable: "l", positive: true, provenance: OPENSTAX_PREALGEBRA },
            { variable: "w", positive: true, provenance: OPENSTAX_PREALGEBRA },
            { variable: "h", positive: true, provenance: OPENSTAX_PREALGEBRA }
        ]
    }),
    geometryModel({
        id: "mesl-solid-geometry-cylinder",
        title: "MESL — Cylinder Volume",
        varsDb: {
            V: volume("Cylinder volume", "V"),
            r: length("Cylinder radius", "r", OPENSTAX_PREALGEBRA),
            h: length("Cylinder height", "h", OPENSTAX_PREALGEBRA)
        },
        equations: [{
                id: "cylinder-volume",
                name: "Volume of a cylinder",
                baseFormula: "V = pi * r^2 * h",
                kind: "solid-geometry-measure",
                provenance: OPENSTAX_PREALGEBRA
            }],
        constraints: [
            { variable: "r", positive: true, provenance: OPENSTAX_PREALGEBRA },
            { variable: "h", positive: true, provenance: OPENSTAX_PREALGEBRA }
        ]
    }),
    geometryModel({
        id: "mesl-solid-geometry-cone",
        title: "MESL — Cone Volume",
        varsDb: {
            V: volume("Cone volume", "V"),
            r: length("Cone base radius", "r", OPENSTAX_PREALGEBRA),
            h: length("Cone height", "h", OPENSTAX_PREALGEBRA)
        },
        equations: [{
                id: "cone-volume",
                name: "Volume of a cone",
                baseFormula: "V = (pi * r^2 * h) / 3",
                kind: "solid-geometry-measure",
                provenance: OPENSTAX_PREALGEBRA
            }],
        constraints: [
            { variable: "r", positive: true, provenance: OPENSTAX_PREALGEBRA },
            { variable: "h", positive: true, provenance: OPENSTAX_PREALGEBRA }
        ]
    }),
    geometryModel({
        id: "mesl-solid-geometry-sphere",
        title: "MESL — Sphere Volume",
        varsDb: {
            V: volume("Sphere volume", "V"),
            r: length("Sphere radius", "r", OPENSTAX_PREALGEBRA)
        },
        equations: [{
                id: "sphere-volume",
                name: "Volume of a sphere",
                baseFormula: "V = (4 * pi * r^3) / 3",
                kind: "solid-geometry-measure",
                provenance: OPENSTAX_PREALGEBRA
            }],
        constraints: [
            { variable: "r", positive: true, provenance: OPENSTAX_PREALGEBRA }
        ]
    }),
    geometryModel({
        id: "mesl-analytic-geometry-distance",
        title: "MESL — Coordinate Distance",
        varsDb: {
            x: length("First point x-coordinate", "x"),
            y: length("First point y-coordinate", "y"),
            u: length("Second point x-coordinate", "u"),
            v: length("Second point y-coordinate", "v"),
            d: length("Distance between points", "d")
        },
        equations: [{
                id: "coordinate-distance",
                name: "Distance between two Cartesian points",
                baseFormula: "d^2 = (u - x)^2 + (v - y)^2",
                kind: "analytic-geometry-relation",
                provenance: OPENSTAX_PRECALCULUS
            }],
        constraints: [
            { variable: "d", nonNegative: true, provenance: OPENSTAX_PRECALCULUS }
        ]
    }),
    geometryModel({
        id: "mesl-analytic-geometry-slope",
        title: "MESL — Slope Between Two Points",
        varsDb: {
            x: length("First point x-coordinate", "x"),
            y: length("First point y-coordinate", "y"),
            u: length("Second point x-coordinate", "u"),
            v: length("Second point y-coordinate", "v"),
            m: dimensionless("Line slope", "m")
        },
        equations: [{
                id: "two-point-slope",
                name: "Slope between two Cartesian points",
                baseFormula: "m = (v - y) / (u - x)",
                kind: "analytic-geometry-relation",
                assumptions: ["The two points have distinct x-coordinates."],
                provenance: OPENSTAX_PRECALCULUS
            }]
    }),
    geometryModel({
        id: "mesl-analytic-geometry-line",
        title: "MESL — Slope-Intercept Line",
        varsDb: {
            x: length("Independent coordinate", "x"),
            y: length("Dependent coordinate", "y"),
            m: dimensionless("Line slope", "m"),
            b: length("Vertical intercept", "b")
        },
        equations: [{
                id: "slope-intercept-line",
                name: "Slope-intercept equation of a line",
                baseFormula: "y = m * x + b",
                kind: "analytic-geometry-relation",
                provenance: OPENSTAX_PRECALCULUS
            }]
    }),
    geometryModel({
        id: "mesl-analytic-geometry-circle",
        title: "MESL — Analytic Circle",
        varsDb: {
            x: length("Point x-coordinate", "x"),
            y: length("Point y-coordinate", "y"),
            h: length("Circle center x-coordinate", "h"),
            k: length("Circle center y-coordinate", "k"),
            r: length("Circle radius", "r")
        },
        equations: [{
                id: "analytic-circle",
                name: "Standard equation of a circle",
                baseFormula: "(x - h)^2 + (y - k)^2 = r^2",
                kind: "conic-equation",
                provenance: OPENSTAX_PRECALCULUS
            }],
        constraints: [
            { variable: "r", positive: true, provenance: OPENSTAX_PRECALCULUS }
        ]
    }),
    geometryModel({
        id: "mesl-analytic-geometry-parabola",
        title: "MESL — Analytic Parabola",
        varsDb: {
            x: length("Point x-coordinate", "x"),
            y: length("Point y-coordinate", "y"),
            p: length("Focal parameter", "p")
        },
        equations: [{
                id: "standard-parabola",
                name: "Standard horizontal parabola",
                baseFormula: "y^2 = 4 * p * x",
                kind: "conic-equation",
                assumptions: ["The vertex is at the origin and the axis is horizontal."],
                provenance: OPENSTAX_PRECALCULUS
            }],
        constraints: [
            { variable: "p", positive: true, provenance: OPENSTAX_PRECALCULUS }
        ]
    }),
    geometryModel({
        id: "mesl-analytic-geometry-ellipse",
        title: "MESL — Analytic Ellipse",
        varsDb: {
            x: length("Point x-coordinate", "x"),
            y: length("Point y-coordinate", "y"),
            h: length("Ellipse center x-coordinate", "h"),
            k: length("Ellipse center y-coordinate", "k"),
            a: length("Horizontal semi-axis", "a"),
            b: length("Vertical semi-axis", "b")
        },
        equations: [{
                id: "standard-ellipse",
                name: "Standard equation of an axis-aligned ellipse",
                baseFormula: "((x - h)^2 / a^2) + ((y - k)^2 / b^2) = 1",
                kind: "conic-equation",
                provenance: OPENSTAX_PRECALCULUS
            }],
        constraints: [
            { variable: "a", positive: true, provenance: OPENSTAX_PRECALCULUS },
            { variable: "b", positive: true, provenance: OPENSTAX_PRECALCULUS }
        ]
    }),
    geometryModel({
        id: "mesl-analytic-geometry-hyperbola",
        title: "MESL — Analytic Hyperbola",
        varsDb: {
            x: length("Point x-coordinate", "x"),
            y: length("Point y-coordinate", "y"),
            h: length("Hyperbola center x-coordinate", "h"),
            k: length("Hyperbola center y-coordinate", "k"),
            a: length("Transverse semi-axis", "a"),
            b: length("Conjugate semi-axis", "b")
        },
        equations: [{
                id: "standard-hyperbola",
                name: "Standard equation of a horizontal hyperbola",
                baseFormula: "((x - h)^2 / a^2) - ((y - k)^2 / b^2) = 1",
                kind: "conic-equation",
                assumptions: ["The center is (h,k) and the transverse axis is horizontal."],
                provenance: OPENSTAX_PRECALCULUS
            }],
        constraints: [
            { variable: "a", positive: true, provenance: OPENSTAX_PRECALCULUS },
            { variable: "b", positive: true, provenance: OPENSTAX_PRECALCULUS }
        ]
    })
]);
