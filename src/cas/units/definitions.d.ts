/**
 * Temporary strict declaration for the legacy JavaScript unit-conversion
 * boundary. Remove when src/cas/units/definitions.js is migrated to TypeScript.
 */
export type ResolvedUnitToken =
  | { readonly expression: string; readonly prefix?: never; readonly base?: never }
  | { readonly expression?: undefined; readonly prefix: string | null; readonly base: string };

export function resolveUnitToken(tokenBody: string, dimension?: string | null): ResolvedUnitToken;

export function convertUnitValue(
  value: number,
  fromUnit: string,
  toUnit: string,
  dimension?: string | null
): number;
