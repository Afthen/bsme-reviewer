interface O { readonly sys?: string; }
export function createMeLawsRa8495BoardSystem({ sys = "SI" }: O = {}) {
  const values = { x: 1 };
  const _u = { x: "dimless" };
  const _names = { x: "Sample Quantity" };
  return { sys, ...values, _u, _names };
}
