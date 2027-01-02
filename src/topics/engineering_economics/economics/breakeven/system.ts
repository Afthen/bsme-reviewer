interface O { readonly sys?: string; }
export function createEconomicsBreakevenSystem({ sys = "SI" }: O = {}) {
  const FC=800000; const p=50; const v=30;
  const Q=FC/(p-v);
  const values={Q};
  const _u={Q:"units"};
  const _names={Q:"Break-Even Quantity"};
  return {sys,...values,_u,_names};
}
