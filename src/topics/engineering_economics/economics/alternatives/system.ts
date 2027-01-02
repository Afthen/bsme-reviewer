interface O { readonly sys?: string; }
export function createEconomicsAlternativesSystem({ sys = "SI" }: O = {}) {
  const i=0.10,n=5;
  const factor=(1-Math.pow(1+i,-n))/i;
  const P_A=100000+20000*factor;
  const P_B=150000+12000*factor;
  const values={P_A,P_B};
  const _u={P_A:"currency",P_B:"currency"};
  const _names={P_A:"Present Worth A",P_B:"Present Worth B"};
  return {sys,...values,_u,_names};
}
