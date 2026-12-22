const EPSILON = 1e-9;
export class SpatialGeometryError extends TypeError {
    path;
    code = "invalid-spatial-geometry";
    constructor(path, message) {
        super(`Invalid spatial geometry at ${path}: ${message}`);
        this.path = path;
        this.name = "TypeError";
    }
}
function fail(path, message) {
    throw new SpatialGeometryError(path, message);
}
function record(value, path) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return fail(path, "expected an object");
    }
    return value;
}
function finiteNumber(value, path) {
    if (typeof value !== "number" || !Number.isFinite(value)) {
        return fail(path, "expected a finite number");
    }
    return value;
}
function finitePoint(value, path) {
    const point = record(value, path);
    finiteNumber(point.x, `${path}.x`);
    finiteNumber(point.y, `${path}.y`);
}
function transformPoint(matrix, value, path) {
    finitePoint(value, path);
    const [a, b, c, d, e, f] = matrix;
    const transformed = {
        x: a * value.x + c * value.y + e,
        y: b * value.x + d * value.y + f
    };
    finitePoint(transformed, path);
    return transformed;
}
function validateMatrix(value, path) {
    if (!Array.isArray(value) || value.length !== 6 ||
        !value.every(entry => typeof entry === "number" && Number.isFinite(entry))) {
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
function pointsBounds(values, path) {
    if (!Array.isArray(values) || values.length === 0)
        fail(path, "at least one point is required");
    values.forEach((point, index) => finitePoint(point, `${path}[${index}]`));
    const points = values;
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
export function transformSpatialGeometry(value, matrixValue, path = "geometry") {
    const geometry = record(value, path);
    validateMatrix(matrixValue, `${path}.matrix`);
    const matrix = matrixValue;
    const [a, b, c, d] = matrix;
    const xScale = Math.hypot(a, b);
    const yScale = Math.hypot(c, d);
    const dot = a * c + b * d;
    const kind = geometry.kind;
    if (kind === "point") {
        return { ...geometry, kind, position: transformPoint(matrix, geometry.position, `${path}.position`) };
    }
    if (kind === "circle") {
        if (Math.abs(xScale - yScale) > EPSILON || Math.abs(dot) > EPSILON || xScale <= EPSILON) {
            fail(path, "circle geometry requires a nonzero uniform orthogonal transform");
        }
        const sourceRadius = finiteNumber(geometry.radius, `${path}.radius`);
        if (sourceRadius <= 0)
            fail(`${path}.radius`, "radius must be positive");
        const radius = sourceRadius * xScale;
        if (!Number.isFinite(radius) || radius <= 0)
            fail(`${path}.radius`, "transformed radius must remain positive and finite");
        const center = transformPoint(matrix, geometry.center, `${path}.center`);
        checkedBounds({ x: center.x - radius, y: center.y - radius, width: radius * 2, height: radius * 2 }, path);
        return { ...geometry, kind, center, radius };
    }
    if (kind === "rectangle") {
        const x = finiteNumber(geometry.x, `${path}.x`);
        const y = finiteNumber(geometry.y, `${path}.y`);
        const width = finiteNumber(geometry.width, `${path}.width`);
        const height = finiteNumber(geometry.height, `${path}.height`);
        if (width <= 0 || height <= 0)
            fail(path, "rectangle dimensions must be positive");
        const corners = [
            { x, y },
            { x: x + width, y },
            { x: x + width, y: y + height },
            { x, y: y + height }
        ].map((point, index) => transformPoint(matrix, point, `${path}.corners[${index}]`));
        if (Math.abs(b) <= EPSILON && Math.abs(c) <= EPSILON && a > 0 && d > 0) {
            const bounds = pointsBounds(corners, path);
            return { ...geometry, kind, x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height };
        }
        const { x: _x, y: _y, width: _width, height: _height, ...rest } = geometry;
        return { ...rest, kind: "polygon", points: corners };
    }
    if (kind === "line" || kind === "arrow") {
        return {
            ...geometry,
            kind,
            from: transformPoint(matrix, geometry.from, `${path}.from`),
            to: transformPoint(matrix, geometry.to, `${path}.to`)
        };
    }
    if (kind === "polyline" || kind === "polygon") {
        const points = geometry.points;
        if (!Array.isArray(points) || points.length < (kind === "polygon" ? 3 : 2)) {
            fail(`${path}.points`, `${kind} geometry has too few points`);
        }
        return {
            ...geometry,
            kind,
            points: points.map((point, index) => transformPoint(matrix, point, `${path}.points[${index}]`))
        };
    }
    return fail(`${path}.kind`, `unsupported geometry kind [${String(kind)}]`);
}
export function getSpatialGeometryBounds(value, path = "geometry") {
    const geometry = record(value, path);
    const kind = geometry.kind;
    if (kind === "point") {
        const position = geometry.position;
        finitePoint(position, `${path}.position`);
        return { x: position.x, y: position.y, width: 0, height: 0 };
    }
    if (kind === "circle") {
        const center = geometry.center;
        finitePoint(center, `${path}.center`);
        const radius = finiteNumber(geometry.radius, `${path}.radius`);
        if (radius <= 0)
            fail(`${path}.radius`, "radius must be positive");
        return checkedBounds({
            x: center.x - radius,
            y: center.y - radius,
            width: radius * 2,
            height: radius * 2
        }, path);
    }
    if (kind === "rectangle") {
        const x = finiteNumber(geometry.x, `${path}.x`);
        const y = finiteNumber(geometry.y, `${path}.y`);
        const width = finiteNumber(geometry.width, `${path}.width`);
        const height = finiteNumber(geometry.height, `${path}.height`);
        if (width <= 0 || height <= 0)
            fail(path, "rectangle dimensions must be positive");
        return pointsBounds([
            { x, y },
            { x: x + width, y },
            { x: x + width, y: y + height },
            { x, y: y + height }
        ], path);
    }
    if (kind === "line" || kind === "arrow") {
        return pointsBounds([geometry.from, geometry.to], path);
    }
    if (kind === "polyline" || kind === "polygon") {
        const points = geometry.points;
        if (!Array.isArray(points) || points.length < (kind === "polygon" ? 3 : 2)) {
            fail(`${path}.points`, `${kind} geometry has too few points`);
        }
        return pointsBounds(points, `${path}.points`);
    }
    return fail(`${path}.kind`, `unsupported geometry kind [${String(kind)}]`);
}
