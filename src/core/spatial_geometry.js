const EPSILON = 1e-9;

function fail(path, message) {
  const error = new TypeError(`Invalid spatial geometry at ${path}: ${message}`);
  error.code = "invalid-spatial-geometry";
  error.path = path;
  throw error;
}

function finitePoint(point, path) {
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    fail(path, "expected a point with finite x and y coordinates");
  }
}

function transformPoint(matrix, point, path) {
  finitePoint(point, path);
  const [a, b, c, d, e, f] = matrix;
  const transformed = {
    x: a * point.x + c * point.y + e,
    y: b * point.x + d * point.y + f
  };
  finitePoint(transformed, path);
  return transformed;
}

function validateMatrix(matrix, path) {
  if (!Array.isArray(matrix) || matrix.length !== 6 || matrix.some(value => !Number.isFinite(value))) {
    fail(path, "expected a finite six-value affine matrix");
  }
}

function checkedBounds(bounds, path) {
  if (![bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite) ||
      bounds.width < 0 || bounds.height < 0 ||
      !Number.isFinite(bounds.x + bounds.width) ||
      !Number.isFinite(bounds.y + bounds.height)) {
    fail(path, "derived geometry bounds must remain finite and non-negative");
  }
  return bounds;
}

function pointsBounds(points, path) {
  if (!Array.isArray(points) || points.length === 0) fail(path, "at least one point is required");
  points.forEach((point, index) => finitePoint(point, `${path}[${index}]`));
  const xs = points.map(point => point.x);
  const ys = points.map(point => point.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  return checkedBounds({ x: minX, y: minY, width: maxX - minX, height: maxY - minY }, path);
}

/**
 * Apply a resolved composition matrix to a renderer-neutral geometry record.
 * Rotated rectangles become polygons; circles require a uniform, orthogonal
 * transform because an affine ellipse is a distinct geometry primitive.
 */
export function transformSpatialGeometry(geometry, matrix, path = "geometry") {
  if (!geometry || typeof geometry !== "object" || Array.isArray(geometry)) {
    fail(path, "expected a geometry object");
  }
  validateMatrix(matrix, `${path}.matrix`);
  const [a, b, c, d] = matrix;
  const xScale = Math.hypot(a, b);
  const yScale = Math.hypot(c, d);
  const dot = a * c + b * d;

  if (geometry.kind === "point") {
    return { ...geometry, position: transformPoint(matrix, geometry.position, `${path}.position`) };
  }
  if (geometry.kind === "circle") {
    if (Math.abs(xScale - yScale) > EPSILON || Math.abs(dot) > EPSILON || xScale <= EPSILON) {
      fail(path, "circle geometry requires a nonzero uniform orthogonal transform");
    }
    if (!Number.isFinite(geometry.radius) || geometry.radius <= 0) fail(`${path}.radius`, "radius must be positive");
    const radius = geometry.radius * xScale;
    if (!Number.isFinite(radius) || radius <= 0) fail(`${path}.radius`, "transformed radius must remain positive and finite");
    const center = transformPoint(matrix, geometry.center, `${path}.center`);
    checkedBounds({ x: center.x - radius, y: center.y - radius, width: radius * 2, height: radius * 2 }, path);
    return { ...geometry, center, radius };
  }
  if (geometry.kind === "rectangle") {
    for (const key of ["x", "y", "width", "height"]) {
      if (!Number.isFinite(geometry[key])) fail(`${path}.${key}`, "rectangle coordinates and dimensions must be finite");
    }
    if (geometry.width <= 0 || geometry.height <= 0) fail(path, "rectangle dimensions must be positive");
    const corners = [
      { x: geometry.x, y: geometry.y },
      { x: geometry.x + geometry.width, y: geometry.y },
      { x: geometry.x + geometry.width, y: geometry.y + geometry.height },
      { x: geometry.x, y: geometry.y + geometry.height }
    ].map((point, index) => transformPoint(matrix, point, `${path}.corners[${index}]`));
    if (Math.abs(b) <= EPSILON && Math.abs(c) <= EPSILON && a > 0 && d > 0) {
      const bounds = pointsBounds(corners, path);
      return { ...geometry, x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height };
    }
    const { x, y, width, height, ...rest } = geometry;
    return { ...rest, kind: "polygon", points: corners };
  }
  if (geometry.kind === "line" || geometry.kind === "arrow") {
    return {
      ...geometry,
      from: transformPoint(matrix, geometry.from, `${path}.from`),
      to: transformPoint(matrix, geometry.to, `${path}.to`)
    };
  }
  if (geometry.kind === "polyline" || geometry.kind === "polygon") {
    if (!Array.isArray(geometry.points) || geometry.points.length < (geometry.kind === "polygon" ? 3 : 2)) {
      fail(`${path}.points`, geometry.kind + " geometry has too few points");
    }
    return {
      ...geometry,
      points: geometry.points.map((point, index) => transformPoint(matrix, point, `${path}.points[${index}]`))
    };
  }
  fail(`${path}.kind`, `unsupported geometry kind [${geometry.kind}]`);
}

export function getSpatialGeometryBounds(geometry, path = "geometry") {
  if (!geometry || typeof geometry !== "object" || Array.isArray(geometry)) {
    fail(path, "expected a geometry object");
  }
  if (geometry.kind === "point") {
    finitePoint(geometry.position, `${path}.position`);
    return { x: geometry.position.x, y: geometry.position.y, width: 0, height: 0 };
  }
  if (geometry.kind === "circle") {
    finitePoint(geometry.center, `${path}.center`);
    if (!Number.isFinite(geometry.radius) || geometry.radius <= 0) fail(`${path}.radius`, "radius must be positive");
    return checkedBounds({
      x: geometry.center.x - geometry.radius,
      y: geometry.center.y - geometry.radius,
      width: geometry.radius * 2,
      height: geometry.radius * 2
    }, path);
  }
  if (geometry.kind === "rectangle") {
    for (const key of ["x", "y", "width", "height"]) {
      if (!Number.isFinite(geometry[key])) fail(`${path}.${key}`, "rectangle coordinates and dimensions must be finite");
    }
    if (geometry.width <= 0 || geometry.height <= 0) fail(path, "rectangle dimensions must be positive");
    return pointsBounds([
      { x: geometry.x, y: geometry.y },
      { x: geometry.x + geometry.width, y: geometry.y },
      { x: geometry.x + geometry.width, y: geometry.y + geometry.height },
      { x: geometry.x, y: geometry.y + geometry.height }
    ], path);
  }
  if (geometry.kind === "line" || geometry.kind === "arrow") {
    return pointsBounds([geometry.from, geometry.to], path);
  }
  if (geometry.kind === "polyline" || geometry.kind === "polygon") {
    if (!Array.isArray(geometry.points) || geometry.points.length < (geometry.kind === "polygon" ? 3 : 2)) {
      fail(`${path}.points`, geometry.kind + " geometry has too few points");
    }
    return pointsBounds(geometry.points, `${path}.points`);
  }
  fail(`${path}.kind`, `unsupported geometry kind [${geometry.kind}]`);
}
