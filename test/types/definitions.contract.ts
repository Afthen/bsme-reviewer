import {
  BASE_UNITS,
  PREFIXES,
  convertUnitValue,
  getUnitAtomBag,
  getUnitKind,
  resolveUnitToken,
  type ResolvedUnitToken,
  type UnitAtomBag,
  type UnitKind
} from "../../src/cas/units/definitions.js";

const gram = BASE_UNITS.gram;
if (gram) {
  const scale: number = gram.baseScale;
  const symbol: string = gram.symbol;
  void [scale, symbol];
}
const kilo = PREFIXES.k;
if (kilo) {
  const factor: number = kilo.scale;
  void factor;
}
const resolution: ResolvedUnitToken = resolveUnitToken("kg");
const kind: UnitKind = getUnitKind("°C");
const bag: UnitAtomBag = getUnitAtomBag("m/s^2");
const converted: number = convertUnitValue(1, "m", "cm");
void [resolution, kind, bag, converted];

// @ts-expect-error Boolean temperature-difference flags were removed from the typed API.
convertUnitValue(1, "°C", "K", true);
// @ts-expect-error Unit kinds are a closed domain.
const invalidKind: UnitKind = "affine";
void invalidKind;
