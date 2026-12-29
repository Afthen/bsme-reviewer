import test from "node:test";
import assert from "node:assert/strict";
import {
  getSpatialGeometryBounds,
  transformSpatialGeometry
} from "../src/core/spatial/spatial_geometry.js";

const translate = [1, 0, 0, 1, 10, 20];

test("spatial geometry transforms points, circles, lines, arrows, and point collections", () => {
  assert.deepEqual(
    transformSpatialGeometry({ kind: "point", position: { x: 1, y: 2 } }, translate),
    { kind: "point", position: { x: 11, y: 22 } }
  );
  assert.deepEqual(
    transformSpatialGeometry({ kind: "circle", center: { x: 1, y: 2 }, radius: 4 }, translate),
    { kind: "circle", center: { x: 11, y: 22 }, radius: 4 }
  );
  assert.deepEqual(
    transformSpatialGeometry({ kind: "line", from: { x: 0, y: 0 }, to: { x: 5, y: 0 } }, translate),
    { kind: "line", from: { x: 10, y: 20 }, to: { x: 15, y: 20 } }
  );
  assert.deepEqual(
    transformSpatialGeometry({ kind: "arrow", from: { x: 0, y: 0 }, to: { x: 0, y: 5 } }, translate),
    { kind: "arrow", from: { x: 10, y: 20 }, to: { x: 10, y: 25 } }
  );
  assert.deepEqual(
    transformSpatialGeometry({ kind: "polyline", points: [{ x: 0, y: 0 }, { x: 5, y: 5 }] }, translate),
    { kind: "polyline", points: [{ x: 10, y: 20 }, { x: 15, y: 25 }] }
  );
});

test("rotated rectangles become polygons rather than losing their orientation", () => {
  const rotation = [0, 1, -1, 0, 0, 0];
  const transformed = transformSpatialGeometry(
    { kind: "rectangle", x: 0, y: 0, width: 10, height: 4 },
    rotation
  );
  assert.equal(transformed.kind, "polygon");
  assert.deepEqual(transformed.points, [
    { x: 0, y: 0 }, { x: 0, y: 10 }, { x: -4, y: 10 }, { x: -4, y: 0 }
  ]);
});

test("geometry bounds are derived from the transformed primitive coordinates", () => {
  assert.deepEqual(getSpatialGeometryBounds({
    kind: "polygon",
    points: [{ x: -2, y: 1 }, { x: 8, y: -3 }, { x: 4, y: 7 }]
  }), { x: -2, y: -3, width: 10, height: 10 });
  assert.deepEqual(getSpatialGeometryBounds({
    kind: "arrow",
    from: { x: 3, y: 9 },
    to: { x: -1, y: 2 }
  }), { x: -1, y: 2, width: 4, height: 7 });
  assert.deepEqual(getSpatialGeometryBounds({
    kind: "line",
    from: { x: 0, y: 4 },
    to: { x: 10, y: 4 }
  }), { x: 0, y: 4, width: 10, height: 0 });
});

test("unsupported or geometrically invalid transforms fail explicitly", () => {
  assert.throws(
    () => transformSpatialGeometry({ kind: "circle", center: { x: 0, y: 0 }, radius: 2 }, [2, 0, 0, 1, 0, 0]),
    error => error.code === "invalid-spatial-geometry"
  );
  assert.throws(
    () => transformSpatialGeometry({ kind: "polygon", points: [{ x: 0, y: 0 }, { x: 1, y: 1 }] }, translate),
    error => error.code === "invalid-spatial-geometry"
  );
  assert.throws(
    () => getSpatialGeometryBounds({ kind: "unknown" }),
    error => error.code === "invalid-spatial-geometry"
  );
});


test("derived bounds and transformed radii reject finite-input overflow", () => {
  assert.throws(
    () => getSpatialGeometryBounds({ kind: "circle", center: { x: 1e308, y: 0 }, radius: 1e308 }),
    error => error.code === "invalid-spatial-geometry"
  );
  assert.throws(
    () => getSpatialGeometryBounds({ kind: "rectangle", x: 1e308, y: 0, width: 1e308, height: 1 }),
    error => error.code === "invalid-spatial-geometry"
  );
  assert.throws(
    () => getSpatialGeometryBounds({ kind: "polyline", points: [{ x: -1e308, y: 0 }, { x: 1e308, y: 0 }] }),
    error => error.code === "invalid-spatial-geometry"
  );
  assert.throws(
    () => transformSpatialGeometry({ kind: "circle", center: { x: 0, y: 0 }, radius: 2 }, [1e308, 0, 0, 1e308, 0, 0]),
    error => error.code === "invalid-spatial-geometry"
  );
});
