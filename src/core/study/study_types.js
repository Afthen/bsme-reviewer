/** Canonical contracts shared by the Study planner and command boundary. */
export const STUDY_ACTIVITY_TYPES = Object.freeze([
    "problem",
    "mcq",
    "equation-selection",
    "unit-conversion"
]);
export function isStudyActivityType(value) {
    return typeof value === "string" &&
        STUDY_ACTIVITY_TYPES.includes(value);
}
