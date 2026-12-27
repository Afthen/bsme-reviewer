function assertFiniteVector3(vector, label) {
    if (typeof vector !== "object" || vector === null) {
        throw new TypeError(label + " must be a 3D vector object.");
    }
    for (const component of ["x", "y", "z"]) {
        if (typeof vector[component] !== "number" || !Number.isFinite(vector[component])) {
            throw new TypeError(label + "." + component + " must be a finite number.");
        }
    }
}
function finiteResult(value, operation) {
    if (!Number.isFinite(value)) {
        throw new RangeError(operation + " produced a non-finite result.");
    }
    return value;
}
/** Return the scalar dot product of two vectors expressed in a common frame. */
export function dotProduct3(left, right) {
    assertFiniteVector3(left, "left");
    assertFiniteVector3(right, "right");
    return finiteResult(left.x * right.x + left.y * right.y + left.z * right.z, "3D vector dot product");
}
/** Return the right-handed cross product left × right without mutating inputs. */
export function crossProduct3(left, right) {
    assertFiniteVector3(left, "left");
    assertFiniteVector3(right, "right");
    return Object.freeze({
        x: finiteResult(left.y * right.z - left.z * right.y, "3D vector cross product x-component"),
        y: finiteResult(left.z * right.x - left.x * right.z, "3D vector cross product y-component"),
        z: finiteResult(left.x * right.y - left.y * right.x, "3D vector cross product z-component")
    });
}
