/**
 * Source-grounded Wind Powerplant lecture outline and worked-example reference.
 * Source: Engr. John Yesua S. Hermo, Power Plant Design: Wind Powerplant, Videos 1–6.
 * Values and classifications below are lecture material, not measured turbine data.
 */
export const WIND_POWERPLANT_CURRICULUM = Object.freeze({
    source: "Engr. John Yesua S. Hermo — Power Plant Design: Wind Powerplant (Videos 1–6)",
    videos: Object.freeze([
        Object.freeze({ video: 1, sections: Object.freeze([
                "Introduction and history",
                "Wind turbine types",
                "Performance curve: cut-in, rated, and cut-out speeds",
                "Wind power potential"
            ]) }),
        Object.freeze({ video: 2, sections: Object.freeze(["Worked Problem 1: wind power potential"]) }),
        Object.freeze({ video: 3, sections: Object.freeze(["Wind power density (WPD)", "Worked Problem 2 introduced"]) }),
        Object.freeze({ video: 4, sections: Object.freeze(["Worked Problem 2: average wind speed and site comparison"]) }),
        Object.freeze({ video: 5, sections: Object.freeze([
                "Overall and component efficiencies",
                "Power coefficient and shaft power",
                "Turbine energy balance and exit velocity",
                "Flow of air across the turbine"
            ]) }),
        Object.freeze({ video: 6, sections: Object.freeze(["Betz limit"]) })
    ]),
    classifications: Object.freeze({
        axisOfRotation: Object.freeze({
            horizontalAxis: Object.freeze({
                label: "Horizontal Axis Wind Turbines (HAWTs)",
                bladeConfigurations: Object.freeze([
                    "Single bladed", "Double bladed", "Three bladed",
                    "U.S. farm windmill multi-bladed", "Bicycle multi-bladed"
                ]),
                rotorOrientationAndSpecial: Object.freeze([
                    "Up-wind", "Down-wind", "Multi-rotor", "Enfield Andreau",
                    "Sail wing", "Counter-rotating blades"
                ]),
                crossWindAndAugmentedFlow: Object.freeze([
                    "Cross-wind Savonius", "Cross-wind paddles", "Diffuser",
                    "Concentrator", "Unconfined vortex"
                ])
            }),
            verticalAxis: Object.freeze({
                label: "Vertical Axis Wind Turbines (VAWTs)",
                dragType: Object.freeze(["Savonius", "Multi-bladed Savonius", "Plates with shield", "Cupped"]),
                liftType: Object.freeze(["Phi-Darrieus", "Delta-Darrieus", "Giromill", "Turbine"]),
                other: Object.freeze(["Deflector", "Sunlight", "Venturi", "Confined vortex"]),
                combinations: Object.freeze([
                    "Savonius / Phi-Darrieus", "Split Savonius", "Magnus", "Airfoil"
                ])
            })
        }),
        torqueProducingMechanism: Object.freeze(["Lift", "Drag"]),
        lectureSpellingNote: "The slides spell Darrieus as 'Darieus'; canonical spelling is used here."
    }),
    performanceCurve: Object.freeze({
        orderedRegions: Object.freeze(["Cut-in speed", "Rated speed", "Cut-out speed"]),
        explanation: Object.freeze({
            cutIn: "Minimum wind speed at which useful power can be generated.",
            rated: "Wind speed at which rated power is delivered.",
            cutOut: "Maximum production wind speed; the turbine is stopped above this speed for protection."
        }),
        modelBoundary: "The generated-problem model uses an explicitly idealized constant-Cp curve with cut-in, rated-power limiting, and cut-out. It is not an empirical turbine power curve."
    }),
    windPowerDensitySiteRatings: Object.freeze([
        Object.freeze({ label: "Poor", comparison: "<", value: 100, unit: "W/m^2" }),
        Object.freeze({ label: "Good", comparison: "approximately", value: 400, unit: "W/m^2" }),
        Object.freeze({ label: "Great", comparison: ">", value: 700, unit: "W/m^2" })
    ]),
    efficiency: Object.freeze({
        typicalRotorPowerCoefficient: Object.freeze([0.30, 0.40]),
        betzMaximum: 16 / 27
    }),
    workedExamples: Object.freeze({
        problem1: Object.freeze({
            diameter: 90, diameterUnit: "ft",
            windSpeed: 20, windSpeedUnit: "ft/s",
            ambientTemperature: 75, temperatureUnit: "°F",
            rankineTemperatureUsed: 535, rankineTemperatureUnit: "°R",
            temperatureConversion: "The lecture uses T(°R) = T(°F) + 460.",
            ambientPressure: 14.5, pressureUnit: "psia",
            specificGasConstant: 53.34, gasConstantUnit: "ft*lb_f/(lb_m*Δ°R)",
            expectedAirDensity: 0.07317, densityUnit: "lb_m/ft^3",
            expectedSweptArea: 6362, areaUnit: "ft^2",
            expectedMassFlow: 9310, massFlowUnit: "lb_m/s",
            expectedAvailablePower: 78.5, powerUnit: "kW"
        }),
        problem2: Object.freeze({
            density: 1.18, densityUnit: "kg/m^3",
            siteA: Object.freeze({ windPowerDensity: 250, diameter: 40, averageWindSpeed: 7.51 }),
            siteB: Object.freeze({ windPowerDensity: 500, diameter: 20, averageWindSpeed: 9.46 }),
            powerPotentialRatioAtoB: 2
        })
    })
});
