/**
 * Shared Oklab mastery colour interpolation.
 */
export function getOklabMasteryColor(mastery = 0) {
  const m = Math.max(0, Math.min(1, mastery));
  const low = [0.63, 0.22, 0.12];
  const mid = [0.75, 0.06, 0.16];
  const high = [0.72, -0.17, 0.14];
  const from = m < 0.5 ? low : mid;
  const to = m < 0.5 ? mid : high;
  const t = m < 0.5 ? m / 0.5 : (m - 0.5) / 0.5;
  const L = from[0] + t * (to[0] - from[0]);
  const a = from[1] + t * (to[1] - from[1]);
  const b = from[2] + t * (to[2] - from[2]);
  return `oklab(${L.toFixed(3)} ${a.toFixed(3)} ${b.toFixed(3)})`;
}
