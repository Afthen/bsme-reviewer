/**
 * Temporary strict declaration for the legacy JavaScript unit-conversion
 * boundary. Remove when src/cas/units/definitions.js is migrated to TypeScript.
 */
export function convertUnitValue(
  value: number,
  fromUnit: string,
  toUnit: string,
  dimension?: string | null
): number;
