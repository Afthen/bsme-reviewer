/**
 * Pure numeric 3D vector operations.
 *
 * Components in each input vector must use a consistent unit and Cartesian
 * frame. Physical dimensions and unit compatibility are enforced by the
 * engineering knowledge model that consumes these primitives.
 */
export interface Vector3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

function assertFiniteVector3(vector: Vector3, label: string): void {
  if (typeof vector !== "object" || vector === null) {
    throw new TypeError(label + " must be a 3D vector object.");
  }
  for (const component of ["x", "y", "z"] as const) {
    if (typeof vector[component] !== "number" || !Number.isFinite(vector[component])) {
      throw new TypeError(label + "." + component + " must be a finite number.");
    }
  }
}

function finiteResult(value: number, operation: string): number {
  if (!Number.isFinite(value)) {
    throw new RangeError(operation + " produced a non-finite result.");
  }
  return value;
}

/** Return the scalar dot product of two vectors expressed in a common frame. */
export function dotProduct3(left: Vector3, right: Vector3): number {
  assertFiniteVector3(left, "left");
  assertFiniteVector3(right, "right");
  return finiteResult(
    left.x * right.x + left.y * right.y + left.z * right.z,
    "3D vector dot product"
  );
}

/** Return the right-handed cross product left × right without mutating inputs. */
export function crossProduct3(left: Vector3, right: Vector3): Vector3 {
  assertFiniteVector3(left, "left");
  assertFiniteVector3(right, "right");
  return Object.freeze({
    x: finiteResult(left.y * right.z - left.z * right.y, "3D vector cross product x-component"),
    y: finiteResult(left.z * right.x - left.x * right.z, "3D vector cross product y-component"),
    z: finiteResult(left.x * right.y - left.y * right.x, "3D vector cross product z-component")
  });
}
