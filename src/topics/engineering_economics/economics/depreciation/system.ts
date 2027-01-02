interface O { readonly sys?: string; }
export function createEconomicsDepreciationSystem({ sys = "SI" }: O = {}) {
  const FC=1200000; const SV=200000; const n=5;
  const d=(FC-SV)/n;
  const values={d};
  const _u={d:"currency"};
  const _names={d:"Annual Depreciation"};
  return {sys,...values,_u,_names};
}
