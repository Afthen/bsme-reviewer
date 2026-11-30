/**
 * Shared Lewis form-factor tables for standard full-depth involute teeth.
 *
 * Y is the module/diametral-pitch form used by sigma = Ft / (b m Y).
 * Source table: MIT 2.007 Design and Manufacturing I, "Strength of Gears",
 * Lewis-factor table for 14.5° and 20° involute teeth.
 *
 * For helical gears, pass the formative (virtual) tooth count, not actual teeth.
 */
const TABLES = Object.freeze({
  "14.5": Object.freeze([
    [16, 0.255], [17, 0.264], [18, 0.270], [19, 0.277], [20, 0.283],
    [22, 0.292], [24, 0.302], [26, 0.308], [28, 0.314], [30, 0.318],
    [32, 0.322], [34, 0.325], [36, 0.329], [38, 0.332], [40, 0.336],
    [45, 0.340], [50, 0.346], [55, 0.352], [60, 0.355], [65, 0.358],
    [70, 0.360], [75, 0.361], [80, 0.363], [90, 0.366], [100, 0.368],
    [150, 0.375], [200, 0.378], [300, 0.382]
  ]),
  "20": Object.freeze([
    [16, 0.295], [17, 0.302], [18, 0.308], [19, 0.314], [20, 0.320],
    [22, 0.330], [24, 0.337], [26, 0.344], [28, 0.352], [30, 0.358],
    [32, 0.364], [34, 0.370], [36, 0.377], [38, 0.383], [40, 0.389],
    [45, 0.399], [50, 0.408], [55, 0.415], [60, 0.421], [65, 0.425],
    [70, 0.429], [75, 0.433], [80, 0.436], [90, 0.442], [100, 0.446],
    [150, 0.458], [200, 0.463], [300, 0.471]
  ])
});

export function minimumFullDepthPinionTeeth(pressureAngleDeg) {
  const angle = Number(pressureAngleDeg);
  if (!(angle > 0 && angle < 90)) throw new RangeError("Pressure angle must be between 0° and 90°.");
  return Math.ceil(2 / (Math.sin((angle * Math.PI) / 180) ** 2));
}

export function lookupLewisFormFactor(pressureAngleDeg, formativeTeeth) {
  const table = TABLES[String(Number(pressureAngleDeg))];
  const teeth = Number(formativeTeeth);
  if (!table) throw new RangeError(`Unsupported Lewis pressure angle: ${pressureAngleDeg}°`);
  if (!Number.isFinite(teeth) || teeth < table[0][0]) {
    throw new RangeError(`Formative tooth count ${formativeTeeth} is below the tabulated range.`);
  }

  const exact = table.find(([count]) => count === teeth);
  if (exact) return exact[1];

  for (let index = 1; index < table.length; index++) {
    const [upperTeeth, upperY] = table[index];
    const [lowerTeeth, lowerY] = table[index - 1];
    if (teeth <= upperTeeth) {
      const fraction = (teeth - lowerTeeth) / (upperTeeth - lowerTeeth);
      return lowerY + fraction * (upperY - lowerY);
    }
  }

  // Beyond the final finite entry, use the tabulated rack limit.
  const last = table[table.length - 1][1];
  return pressureAngleDeg === 14.5 ? 0.390 : 0.484;
}
