interface O { readonly sys?: string; }
export function createEconomicsCapitalizedCostSystem({ sys = "SI" }: O = {}) {
  const FC=500000; const A=50000; const i=0.10;
  const CC=FC+A/i;
  const values={CC};
  const _u={CC:"currency"};
  const _names={CC:"Capitalized Cost"};
  return {sys,...values,_u,_names};
}
