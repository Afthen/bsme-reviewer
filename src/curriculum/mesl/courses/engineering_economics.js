import { DIMENSIONS } from "../../../core/physics/dimensions.js";
const LIBRETEXTS_BREAK_EVEN = Object.freeze({
    citation: "Susan Johnson, Engineering Economics, §12.5: Break Even Point, Johnson County Community College / Engineering LibreTexts (CC BY-NC 4.0)",
    url: "https://eng.libretexts.org/Courses/Johnson_County_Community_College/Engineering_Orientation/12%3A_Engineering_Economics/12.05%3A_Break_Even_Point"
});
const LIBRETEXTS_ECONOMICS_PROBLEM = Object.freeze({
    citation: "Susan Johnson, Engineering Economics, §12.8: End-of-Chapter Problem 3, Johnson County Community College / Engineering LibreTexts (CC BY-NC 4.0)",
    url: "https://eng.libretexts.org/Courses/Johnson_County_Community_College/Engineering_Orientation/12%3A_Engineering_Economics/12.08%3A_End-of-Chapter_Assignments"
});
const LIBRETEXTS_ROI = Object.freeze({
    citation: "Susan Johnson, Engineering Economics, §12.6: Return on Investment, Johnson County Community College / Engineering LibreTexts (CC BY-NC 4.0)",
    url: "https://eng.libretexts.org/Courses/Johnson_County_Community_College/Engineering_Orientation/12%3A_Engineering_Economics/12.06%3A_Return_on_Investment"
});
function currency(name, symbol, semanticRole, provenance = LIBRETEXTS_BREAK_EVEN) {
    return Object.freeze({
        name,
        symbol,
        dimension: DIMENSIONS.CURRENCY,
        unit: "USD",
        engineeringConceptId: "finance.currency-amount",
        semanticRole,
        provenance
    });
}
function scalar(name, symbol, semanticRole, unit = "dimless") {
    return Object.freeze({
        name,
        symbol,
        dimension: DIMENSIONS.DIMENSIONLESS,
        unit,
        engineeringConceptId: "finance." + semanticRole,
        semanticRole,
        provenance: LIBRETEXTS_BREAK_EVEN
    });
}
function economicsModel(input) {
    return Object.freeze({
        subject: "Engineering Economics",
        category: "MESL Course",
        ...input
    });
}
export const MESL_ENGINEERING_ECONOMICS_TOPICS = Object.freeze([
    economicsModel({
        id: "mesl-engineering-economics-break-even",
        title: "MESL Engineering Economics — Break-Even Production Analysis",
        assumptions: [
            "One product is produced and sold at a constant selling price per unit.",
            "Variable production cost per unit and total fixed cost remain constant over the stated production period.",
            "Break-even volume is the continuous threshold at which total revenue equals total cost; an operational whole-unit target is rounded upward when required.",
            "Taxes, financing, discounting, capacity limits, and changes in product mix are excluded.",
            "Monetary inputs retain the USD unit used by the cited worked example; no currency conversion is implied."
        ],
        varsDb: {
            fixedCost: currency("Total fixed production cost", "F", "fixed-cost"),
            variableCostPerUnit: currency("Variable production cost per unit", "v", "variable-cost-per-unit"),
            sellingPricePerUnit: currency("Selling price per unit", "p", "selling-price-per-unit"),
            contributionMarginPerUnit: currency("Contribution margin per unit", "m", "contribution-margin-per-unit"),
            breakEvenVolume: scalar("Continuous break-even production volume", "Q_BE", "break-even-volume"),
            productionVolume: Object.freeze({
                ...scalar("Actual production and sales volume", "Q", "production-volume"),
                isInteger: true,
                domain: Object.freeze({ min: 0, integer: true })
            }),
            totalRevenue: currency("Total sales revenue", "R", "total-revenue", LIBRETEXTS_ECONOMICS_PROBLEM),
            totalVariableCost: currency("Total variable production cost", "VC", "total-variable-cost", LIBRETEXTS_ECONOMICS_PROBLEM),
            totalCost: currency("Total production cost", "TC", "total-cost", LIBRETEXTS_ECONOMICS_PROBLEM),
            netProfit: currency("Net operating profit before excluded items", "π", "net-profit", LIBRETEXTS_ECONOMICS_PROBLEM)
        },
        equations: [
            {
                id: "unit-contribution-margin",
                name: "Contribution margin per unit",
                baseFormula: "contributionMarginPerUnit = sellingPricePerUnit - variableCostPerUnit",
                kind: "economic-definition",
                solverCapable: true,
                provenance: LIBRETEXTS_BREAK_EVEN
            },
            {
                id: "break-even-condition",
                name: "Break-even condition",
                baseFormula: "totalRevenue = totalCost",
                kind: "economic-condition",
                solverCapable: false,
                provenance: LIBRETEXTS_BREAK_EVEN
            },
            {
                id: "break-even-production-volume",
                name: "Break-even production volume",
                baseFormula: "breakEvenVolume = fixedCost / contributionMarginPerUnit",
                kind: "economic-equivalence",
                solverCapable: true,
                assumptions: ["Selling price per unit must exceed variable cost per unit, giving a positive contribution margin."],
                provenance: LIBRETEXTS_BREAK_EVEN
            },
            {
                id: "production-total-revenue",
                name: "Total production revenue",
                baseFormula: "totalRevenue = sellingPricePerUnit * productionVolume",
                kind: "economic-definition",
                solverCapable: true,
                provenance: LIBRETEXTS_ECONOMICS_PROBLEM
            },
            {
                id: "production-total-variable-cost",
                name: "Total variable production cost",
                baseFormula: "totalVariableCost = variableCostPerUnit * productionVolume",
                kind: "economic-definition",
                solverCapable: true,
                provenance: LIBRETEXTS_ECONOMICS_PROBLEM
            },
            {
                id: "production-total-cost",
                name: "Total production cost",
                baseFormula: "totalCost = fixedCost + totalVariableCost",
                kind: "economic-definition",
                solverCapable: true,
                provenance: LIBRETEXTS_ECONOMICS_PROBLEM
            },
            {
                id: "production-net-profit",
                name: "Net operating profit",
                baseFormula: "netProfit = totalRevenue - totalCost",
                kind: "economic-definition",
                solverCapable: true,
                provenance: LIBRETEXTS_ECONOMICS_PROBLEM
            }
        ],
        constraints: [
            { variable: "fixedCost", positive: true, provenance: LIBRETEXTS_BREAK_EVEN },
            { variable: "variableCostPerUnit", nonNegative: true, provenance: LIBRETEXTS_BREAK_EVEN },
            { variable: "sellingPricePerUnit", positive: true, provenance: LIBRETEXTS_BREAK_EVEN },
            { variable: "contributionMarginPerUnit", positive: true, provenance: LIBRETEXTS_BREAK_EVEN },
            { variable: "breakEvenVolume", positive: true, provenance: LIBRETEXTS_BREAK_EVEN },
            { variable: "productionVolume", nonNegative: true, integer: true, provenance: LIBRETEXTS_ECONOMICS_PROBLEM },
            { left: "sellingPricePerUnit", operator: ">", rightVariable: "variableCostPerUnit", provenance: LIBRETEXTS_BREAK_EVEN }
        ]
    }),
    economicsModel({
        id: "mesl-engineering-economics-simple-roi",
        title: "MESL Engineering Economics — Simple Return on Investment",
        assumptions: [
            "Simple return on investment is net gain divided by initial investment cost, expressed as a percentage.",
            "The ratio applies to the stated evaluation period; it is not annualized unless that period is one year.",
            "This simple ratio is not internal rate of return, minimum acceptable rate of return, net present worth, or discounted cash-flow analysis.",
            "Monetary inputs retain the USD unit used by the cited worked example; no currency conversion is implied."
        ],
        varsDb: {
            investmentCost: currency("Initial investment cost", "C_0", "investment-cost", LIBRETEXTS_ROI),
            netGain: currency("Net gain over the stated evaluation period", "G", "net-gain", LIBRETEXTS_ROI),
            roiPercent: scalar("Simple return on investment", "ROI", "simple-return-on-investment", "%")
        },
        equations: [{
                id: "simple-return-on-investment",
                name: "Simple return on investment",
                baseFormula: "roiPercent = (netGain / investmentCost) * 100",
                kind: "economic-ratio",
                solverCapable: true,
                provenance: LIBRETEXTS_ROI
            }],
        constraints: [
            { variable: "investmentCost", positive: true, provenance: LIBRETEXTS_ROI }
        ]
    })
]);
