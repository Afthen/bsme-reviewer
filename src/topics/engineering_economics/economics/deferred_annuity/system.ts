interface O { readonly sys?: string; }
export function createEconomicsDeferredAnnuitySystem({ sys = "SI" }: O = {}) {
  const A = 10000; const i = 0.10; const n = 5; const d = 2;
  const factor = (1 - Math.pow(1+i, -n)) / i;
  const P = A * factor * Math.pow(1+i, -d);
  const values = { A, i, n, d, P };
  const _u = { A: "currency", i: "dimless", n: "dimless", d: "dimless", P: "currency" };
  const _names = { A: "Annuity Payment", i: "Interest Rate per Period", n: "Number of Payments", d: "Deferral Periods", P: "Present Worth" };
  return { sys, ...values, _u, _names };
}
