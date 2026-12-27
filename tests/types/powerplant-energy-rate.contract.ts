import { closeEnergyRateBalance } from "../../src/topics/powerplant_design/common/energy_rate_balance.js";

const valid = closeEnergyRateBalance({
  terms: [
    { id: "fuel", direction: "in", rate: 100 },
    { id: "shaft", direction: "out", rate: 40 },
    { id: "loss", direction: "out", rate: null }
  ]
});
const residual: number = valid.residual;
const resolvedRate: number | undefined = valid.terms[0]?.rate;
void residual;
void resolvedRate;

// @ts-expect-error Directions are a closed in/out domain.
closeEnergyRateBalance({ terms: [{ id: "invalid", direction: "sideways", rate: 1 }] });

// @ts-expect-error Rates must be numeric or explicitly unknown.
closeEnergyRateBalance({ terms: [{ id: "invalid", direction: "in", rate: "100" }] });
