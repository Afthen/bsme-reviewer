/**
 * src/ui/mastery_colors.js
 * Blackbody-temperature mastery palette, represented in Oklab.
 *
 * Mastery maps linearly in mired (reciprocal kelvin) from 1000 K to 6500 K.
 * Each temperature is integrated through the CIE 1931 2-degree observer,
 * converted to linear sRGB for display-gamut clipping and peak normalization,
 * and then represented in Oklab.
 *
 * This is a deliberately stylized display palette, not a simulation of a
 * blackbody's absolute brightness or a perceptually uniform temperature ramp.
 */

export const MASTERY_TEMP_LOW_K = 1000;
export const MASTERY_TEMP_HIGH_K = 6500;

const HC_OVER_K = 1.4387769e7; // second radiation constant c2, in nm*K

function lobe(lambda, mu, sigmaLow, sigmaHigh) {
  const s = lambda < mu ? sigmaLow : sigmaHigh;
  const d = (lambda - mu) / s;
  return Math.exp(-0.5 * d * d);
}

/** Piecewise multi-Gaussian fit of the CIE 1931 2-degree observer (Wyman, Sloan, and Shirley, 2013). */
function cieXYZ(lambda) {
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
export function blackbodyLinearRgb(kelvin) {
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
  const rgb = [r, g, b].map(v => Math.max(0, v));
  const peak = Math.max(...rgb) || 1;
  return rgb.map(v => v / peak);
}

/** Linear sRGB -> Oklab (Ottosson). */
function linearRgbToOklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
  ];
}

/** Colour temperature (K) for a mastery fraction, linearly spaced in mired. */
export function masteryToKelvin(mastery = 0) {
  const m = Number.isFinite(mastery) ? Math.max(0, Math.min(1, mastery)) : 0;
  const miredLow = 1e6 / MASTERY_TEMP_LOW_K;
  const miredHigh = 1e6 / MASTERY_TEMP_HIGH_K;
  return 1e6 / (miredLow + m * (miredHigh - miredLow));
}

/** Oklab triple [L, a, b] for a mastery fraction in [0, 1]. */
export function getMasteryOklab(mastery = 0) {
  return linearRgbToOklab(blackbodyLinearRgb(masteryToKelvin(mastery)));
}

export function getOklabMasteryColor(mastery = 0) {
  const [L, a, b] = getMasteryOklab(mastery);
  return "oklab(" + L.toFixed(3) + " " + a.toFixed(3) + " " + b.toFixed(3) + ")";
}
