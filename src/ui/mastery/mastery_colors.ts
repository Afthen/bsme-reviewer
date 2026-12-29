type Rgb = readonly [number, number, number];
type Lab = readonly [number, number, number];
interface PerceptualPath {
  readonly coordinates: Float64Array;
  readonly cumulativeDistance: Float64Array;
  readonly totalDistance: number;
}

/**
 * src/ui/mastery/mastery_colors.js
 * Blackbody-temperature mastery palette with perceptually uniform progress.
 *
 * The blackbody locus is projected through the CIE 1931 2-degree observer,
 * converted to linear sRGB for display-gamut clipping and peak normalisation,
 * and represented in Oklab. Mastery is parameterized by perceptual arc length,
 * not by linear Kelvin or mired, so equal mastery changes produce approximately
 * equal colour differences along this constrained warm-to-white path.
 *
 * The arc-length metric is W3C CSS Color 4's ΔEOKr2: a lightness toe plus
 * doubled Oklab a/b differences. This is a perceptually motivated approximation,
 * not a guarantee of identical appearance on uncalibrated displays or contexts.
 */

export const MASTERY_TEMP_LOW_K = 1000;
export const MASTERY_TEMP_HIGH_K = 6500;

const HC_OVER_K = 1.4387769e7; // second radiation constant c2, in nm*K
const PERCEPTUAL_PATH_SEGMENTS = 2048;

function lobe(lambda: number, mu: number, sigmaLow: number, sigmaHigh: number): number {
  const s = lambda < mu ? sigmaLow : sigmaHigh;
  const d = (lambda - mu) / s;
  return Math.exp(-0.5 * d * d);
}

/** Piecewise multi-Gaussian fit of the CIE 1931 2-degree observer (Wyman, Sloan, and Shirley, 2013). */
function cieXYZ(lambda: number): Rgb {
  return [
    1.056 * lobe(lambda, 599.8, 37.9, 31.0)
      + 0.362 * lobe(lambda, 442.0, 16.0, 26.7)
      - 0.065 * lobe(lambda, 501.1, 20.4, 26.2),
    0.821 * lobe(lambda, 568.8, 46.9, 40.5)
      + 0.286 * lobe(lambda, 530.9, 16.3, 31.1),
    1.217 * lobe(lambda, 437.0, 11.8, 36.0)
      + 0.681 * lobe(lambda, 459.0, 26.0, 13.8)
  ];
}

/** Blackbody chromaticity as sRGB-gamut-clipped, peak-normalised linear-light RGB. */
export function blackbodyLinearRgb(kelvin: number): Rgb {
  let X = 0, Y = 0, Z = 0;
  for (let lambda = 360; lambda <= 830; lambda += 5) {
    const radiance = Math.pow(lambda, -5) / Math.expm1(HC_OVER_K / (lambda * kelvin));
    const [x, y, z] = cieXYZ(lambda);
    X += radiance * x;
    Y += radiance * y;
    Z += radiance * z;
  }
  const r = 3.2406 * X - 1.5372 * Y - 0.4986 * Z;
  const g = -0.9689 * X + 1.8758 * Y + 0.0415 * Z;
  const b = 0.0557 * X - 0.2040 * Y + 1.0570 * Z;
  // Clip out-of-gamut negative channels, then set the brightest channel to 1.
  const rgb = [r, g, b].map(v => Math.max(0, v)) as [number, number, number];
  const peak = Math.max(...rgb) || 1;
  return rgb.map(v => v / peak) as [number, number, number];
}

/** Linear sRGB -> Oklab (Ottosson). */
function linearRgbToOklab([r, g, b]: Rgb): Lab {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
  ];
}

function oklabLightnessToe(lightness: number): number {
  const K1 = 0.206;
  const K2 = 0.03;
  const K3 = (1 + K1) / (1 + K2);
  const q = K3 * lightness - K1;
  return 0.5 * (q + Math.sqrt(q * q + 4 * K2 * K3 * lightness));
}

function inverseOklabLightnessToe(toedLightness: number): number {
  const K1 = 0.206;
  const K2 = 0.03;
  const K3 = (1 + K1) / (1 + K2);
  return toedLightness * (toedLightness + K1)
    / (K3 * (toedLightness + K2));
}

/** ΔEOKr2 coordinates: toe(L), 2a, 2b. */
function toPerceptualCoordinates([L, a, b]: Lab): Lab {
  return [oklabLightnessToe(L), 2 * a, 2 * b];
}

function distanceInPerceptualCoordinates(left: Lab, right: Lab): number {
  const d0 = left[0] - right[0];
  const d1 = left[1] - right[1];
  const d2 = left[2] - right[2];
  return Math.sqrt(d0 * d0 + d1 * d1 + d2 * d2);
}

/** Temperature along the blackbody path, initially parameterized linearly in mired. */
function temperatureAtPathFraction(fraction: number): number {
  const miredLow = 1e6 / MASTERY_TEMP_LOW_K;
  const miredHigh = 1e6 / MASTERY_TEMP_HIGH_K;
  return 1e6 / (miredLow + fraction * (miredHigh - miredLow));
}

/*
 * Build an arc-length lookup table once at module initialization. Dense sampling
 * makes the polyline a close approximation of the continuous blackbody locus.
 * Rendering then requires only a binary search and interpolation, not spectral
 * integration for every tree row or UI refresh.
 */
const PERCEPTUAL_PATH: PerceptualPath = (() => {
  const coordinates = new Float64Array((PERCEPTUAL_PATH_SEGMENTS + 1) * 3);
  const cumulativeDistance = new Float64Array(PERCEPTUAL_PATH_SEGMENTS + 1);
  let previous: Lab | null = null;

  for (let i = 0; i <= PERCEPTUAL_PATH_SEGMENTS; i++) {
    const temperature = temperatureAtPathFraction(i / PERCEPTUAL_PATH_SEGMENTS);
    const point = toPerceptualCoordinates(
      linearRgbToOklab(blackbodyLinearRgb(temperature))
    );
    const offset = i * 3;
    coordinates[offset] = point[0];
    coordinates[offset + 1] = point[1];
    coordinates[offset + 2] = point[2];

    if (previous) {
      cumulativeDistance[i] = cumulativeDistance[i - 1]!
        + distanceInPerceptualCoordinates(previous, point);
    }
    previous = point;
  }

  return {
    coordinates,
    cumulativeDistance,
    totalDistance: cumulativeDistance[PERCEPTUAL_PATH_SEGMENTS]!
  };
})();

/** Locate a mastery fraction on the perceptually arc-length-parameterized path. */
function locatePerceptualPath(mastery: number): { segmentIndex: number; segmentFraction: number } {
  const amount = Number.isFinite(mastery)
    ? Math.max(0, Math.min(1, mastery))
    : 0;
  const targetDistance = amount * PERCEPTUAL_PATH.totalDistance;
  let low = 1;
  let high = PERCEPTUAL_PATH_SEGMENTS;

  // Lower-bound search: find the first cumulative distance >= target.
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (PERCEPTUAL_PATH.cumulativeDistance[middle]! < targetDistance) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }

  const segmentIndex = low - 1;
  const startDistance = PERCEPTUAL_PATH.cumulativeDistance[segmentIndex]!;
  const endDistance = PERCEPTUAL_PATH.cumulativeDistance[segmentIndex + 1]!;
  const segmentFraction = endDistance > startDistance
    ? (targetDistance - startDistance) / (endDistance - startDistance)
    : 0;

  return { segmentIndex, segmentFraction };
}

/** Colour temperature (K) corresponding to a mastery fraction on the perceptual ramp. */
export function masteryToKelvin(mastery: number = 0): number {
  const { segmentIndex, segmentFraction } = locatePerceptualPath(mastery);
  const pathFraction = (segmentIndex + segmentFraction) / PERCEPTUAL_PATH_SEGMENTS;
  const temperature = temperatureAtPathFraction(pathFraction);
  return Math.min(MASTERY_TEMP_HIGH_K, Math.max(MASTERY_TEMP_LOW_K, temperature));
}

/** Oklab triple [L, a, b] for a mastery fraction in [0, 1]. */
export function getMasteryOklab(mastery: number = 0): Lab {
  const { segmentIndex, segmentFraction } = locatePerceptualPath(mastery);
  const offset = segmentIndex * 3;
  const nextOffset = offset + 3;
  const t = segmentFraction;

  // Interpolate in ΔEOKr2 coordinates, then invert its lightness toe.
  const toedL = PERCEPTUAL_PATH.coordinates[offset]!
    + t * (PERCEPTUAL_PATH.coordinates[nextOffset]! - PERCEPTUAL_PATH.coordinates[offset]!);
  const a = (PERCEPTUAL_PATH.coordinates[offset + 1]!
    + t * (PERCEPTUAL_PATH.coordinates[nextOffset + 1]! - PERCEPTUAL_PATH.coordinates[offset + 1]!)) / 2;
  const b = (PERCEPTUAL_PATH.coordinates[offset + 2]!
    + t * (PERCEPTUAL_PATH.coordinates[nextOffset + 2]! - PERCEPTUAL_PATH.coordinates[offset + 2]!)) / 2;

  return [inverseOklabLightnessToe(toedL), a, b];
}

export function getOklabMasteryColor(mastery: number = 0): string {
  const [L, a, b] = getMasteryOklab(mastery);
  return "oklab(" + L.toFixed(5) + " " + a.toFixed(5) + " " + b.toFixed(5) + ")";
}
