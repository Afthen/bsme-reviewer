import { DIMENSIONS } from "../../../../core/physics/dimensions.js";
export const CASH_FLOW_VARS_DB = Object.freeze({
    P: { name: "Initial Capital Investment", symbol: "P", dimension: DIMENSIONS.CURRENCY, unit: "PHP" },
    F: { name: "Future Equivalent Worth", symbol: "F", dimension: DIMENSIONS.CURRENCY, unit: "PHP" },
    A_annual: { name: "Equivalent Uniform Annual Amount", symbol: "A", dimension: DIMENSIONS.CURRENCY, unit: "PHP" },
    S: { name: "End-of-Life Salvage Value", symbol: "S", dimension: DIMENSIONS.CURRENCY, unit: "PHP" },
    D_annual: { name: "Annual Straight-Line Depreciation", symbol: "D", dimension: DIMENSIONS.CURRENCY, unit: "PHP" },
    BV: { name: "Book Value at End of Study Period", symbol: "BV", dimension: DIMENSIONS.CURRENCY, unit: "PHP" },
    PV_benefits: { name: "Present Worth of Net Operating Benefits", symbol: "PW_B", dimension: DIMENSIONS.CURRENCY, unit: "PHP" },
    NPV: { name: "Net Present Worth", symbol: "NPV", dimension: DIMENSIONS.CURRENCY, unit: "PHP" },
    i: { name: "Effective Interest Rate per Year", symbol: "i", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", typical: [0.05, 0.15], domain: { min: 0.001, max: 0.5 } },
    n: { name: "Number of Annual Periods", symbol: "n", dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", isInteger: true, typical: [5, 15], domain: { min: 1, max: 40, integer: true } }
});
