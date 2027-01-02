export interface SysOpts { readonly sys?: string | null; readonly rng?: () => number; }
export interface Sys { readonly sys: string; readonly x: number; readonly y: number; readonly _names: Readonly<Record<string,string>>; readonly _u: Readonly<Record<string,string>>; }
export function createSystem({ sys = null, rng = Math.random }: SysOpts = {}): Sys {
  const x = 1; const y = 1;
  return { sys: sys || "SI", x, y, _names: { x: "X", y: "Y" }, _u: { x: "dimless", y: "dimless" } };
}
