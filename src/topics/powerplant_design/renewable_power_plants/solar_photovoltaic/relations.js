/**
 * Canonical photovoltaic conversion and sampled-resource energy-yield equations.
 * The numerical clipping constraint is enforced by the ground-truth model; f_clip
 * exposes its realized limiting factor as a normal dimensionless equation variable.
 */
import { defineRelation, compileRelations } from "../../../../core/relation_builder.js";
import { DEFAULT_QUADRATURE_METHOD } from "../../../../core/numerical_quadrature.js";
import { uniformQuadratureFormula } from "../../../../core/numerical_quadrature.js";

function systemUnits(formula, si, us) {
  return {
    requiredUnits: si,
    variants: {
      SI: { formula, requiredUnits: si },
      US: { formula, requiredUnits: us }
    }
  };
}

export function createSolarPvRelations(count = 12, method = DEFAULT_QUADRATURE_METHOD) {
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError("A PV irradiance profile requires a positive safe-integer interval count.");
  }
  const sampleCount = count + 1;
  const siSamples = {};
  const usSamples = {};
  for (let i = 1; i <= sampleCount; i++) {
    siSamples["G_" + i] = "kW/m^2";
    siSamples["P_dc_" + i] = "kW";
    siSamples["P_ac_unclipped_" + i] = "kW";
    siSamples["P_ac_" + i] = "kW";
    usSamples["G_" + i] = "Btu/(h*ft^2)";
    usSamples["P_dc_" + i] = "Btu/h";
    usSamples["P_ac_unclipped_" + i] = "Btu/h";
    usSamples["P_ac_" + i] = "Btu/h";
  }
  const sampleRelations = [
    defineRelation({
      id: "eq_solar_pv_dc_power_sample",
      name: "PV DC Power from Plane-of-Array Irradiance",
      formula: "P_dc_i = G_i * A_array * eta_module",
      canonicalTex: "P_{DC,i}=G_iA\\eta_{module}",
      indexed: true,
      ...systemUnits(
        "P_dc_i = G_i * A_array * eta_module",
        { ...siSamples, A_array: "m^2", eta_module: "dimless" },
        { ...usSamples, A_array: "ft^2", eta_module: "dimless" }
      )
    }, { count: sampleCount }),
    defineRelation({
      id: "eq_solar_pv_unclipped_ac_sample",
      name: "Unclipped AC Power after Inverter and System Losses",
      formula: "P_ac_unclipped_i = P_dc_i * eta_inverter * eta_derate",
      canonicalTex: "P_{AC,u,i}=P_{DC,i}\\eta_{inv}f_{derate}",
      indexed: true,
      ...systemUnits(
        "P_ac_unclipped_i = P_dc_i * eta_inverter * eta_derate",
        { P_ac_unclipped_i: "kW", P_dc_i: "kW", eta_inverter: "dimless", eta_derate: "dimless" },
        { P_ac_unclipped_i: "Btu/h", P_dc_i: "Btu/h", eta_inverter: "dimless", eta_derate: "dimless" }
      )
    }, { count: sampleCount }),
    defineRelation({
      id: "eq_solar_pv_clipped_ac_sample",
      name: "Delivered AC Power after Inverter Rating Limit",
      formula: "P_ac_i = P_ac_unclipped_i * f_clip_i",
      canonicalTex: "P_{AC,i}=P_{AC,u,i}f_{clip,i}",
      indexed: true,
      ...systemUnits(
        "P_ac_i = P_ac_unclipped_i * f_clip_i",
        { P_ac_i: "kW", P_ac_unclipped_i: "kW", f_clip_i: "dimless" },
        { P_ac_i: "Btu/h", P_ac_unclipped_i: "Btu/h", f_clip_i: "dimless" }
      )
    }, { count: sampleCount }),
    defineRelation({
      id: "eq_solar_pv_dc_power",
      name: "Peak PV DC Power",
      formula: "P_dc = G_solar * A_array * eta_module",
      canonicalTex: "P_{DC}=G_{peak}A\\eta_{module}"
    }),
    defineRelation({
      id: "eq_solar_pv_unclipped_ac_peak",
      name: "Peak Unclipped AC Power",
      formula: "P_ac_unclipped = P_dc * eta_inverter * eta_derate",
      canonicalTex: "P_{AC,u}=P_{DC}\\eta_{inv}f_{derate}",
      derivation: {
        title: "Apply inverter efficiency and balance-of-system derating to peak DC power",
        nodes: [
          { id: "dc", equationId: "eq_solar_pv_dc_power" },
          { id: "unclipped", equationId: "eq_solar_pv_unclipped_ac_peak" }
        ],
        edges: [{ from: "dc", to: "unclipped", operation: "apply inverter conversion efficiency and system derating" }]
      }
    }),
    defineRelation({
      id: "eq_solar_pv_ac_power",
      name: "Peak Delivered AC Power",
      formula: "P_ac = P_ac_unclipped * f_clip",
      canonicalTex: "P_{AC}=P_{AC,u}f_{clip}",
      derivation: {
        title: "Apply the realized inverter output-limiting factor to the unclipped AC power",
        nodes: [
          { id: "unclipped", equationId: "eq_solar_pv_unclipped_ac_peak" },
          { id: "clipped", equationId: "eq_solar_pv_ac_power" }
        ],
        edges: [{ from: "unclipped", to: "clipped", operation: "apply the inverter's realized clipping factor" }]
      }
    }),
    defineRelation({
      id: "eq_solar_pv_period",
      name: "Solar Profile Duration",
      formula: "t_sun = N_intervals * dt",
      canonicalTex: "T_{sun}=n\\Delta t"
    }),
    defineRelation({
      id: "eq_solar_pv_irradiation",
      name: "Plane-of-Array Irradiation from Irradiance Profile",
      formula: uniformQuadratureFormula(Array.from({ length: count + 1 }, (_, i) => "G_" + (i + 1)), "dt", method, "H_solar"),
      canonicalTex: "H_{solar}=\\int_{t_0}^{t_1}G(t)\\,dt",
      ...systemUnits(
        uniformQuadratureFormula(Array.from({ length: count + 1 }, (_, i) => "G_" + (i + 1)), "dt", method, "H_solar"),
        { H_solar: "kWh/m^2", dt: "h", ...Object.fromEntries(Array.from({ length: count + 1 }, (_, i) => ["G_" + (i + 1), "kW/m^2"])) },
        { H_solar: "Btu/ft^2", dt: "h", ...Object.fromEntries(Array.from({ length: count + 1 }, (_, i) => ["G_" + (i + 1), "Btu/(h*ft^2)"])) }
      )
    }),
    defineRelation({
      id: "eq_solar_pv_incident_energy",
      name: "Solar Energy Incident on the PV Array",
      formula: "E_solar_incident = H_solar * A_array",
      canonicalTex: "E_{solar}=H_{solar}A"
    }),
    defineRelation({
      id: "eq_solar_pv_energy",
      name: "Electrical Energy Yield from AC Power Profile",
      formula: uniformQuadratureFormula(Array.from({ length: count + 1 }, (_, i) => "P_ac_" + (i + 1)), "dt", method, "E_gen"),
      canonicalTex: "E_{gen}=\\int_{t_0}^{t_1}P_{AC}(t)\\,dt",
      ...systemUnits(
        uniformQuadratureFormula(Array.from({ length: count + 1 }, (_, i) => "P_ac_" + (i + 1)), "dt", method, "E_gen"),
        { E_gen: "kWh", dt: "h", ...Object.fromEntries(Array.from({ length: count + 1 }, (_, i) => ["P_ac_" + (i + 1), "kW"])) },
        { E_gen: "Btu", dt: "h", ...Object.fromEntries(Array.from({ length: count + 1 }, (_, i) => ["P_ac_" + (i + 1), "Btu/h"])) }
      )
    }),
    defineRelation({
      id: "eq_solar_pv_average_power",
      name: "Average AC Power over the Solar Profile",
      formula: "P_avg = E_gen / t_sun",
      canonicalTex: "P_{avg}=\\frac{E_{gen}}{T_{sun}}"
    }),
    defineRelation({
      id: "eq_solar_pv_rated_energy",
      name: "Rated AC Energy over the Solar Profile",
      formula: "E_rated = P_ac_rated * t_sun",
      canonicalTex: "E_{rated}=P_{AC,rated}T_{sun}"
    }),
    defineRelation({
      id: "eq_solar_pv_capacity_factor",
      name: "PV Capacity Factor",
      formula: "CF = E_gen / E_rated",
      canonicalTex: "CF=\\frac{E_{gen}}{E_{rated}}",
      derivation: {
        title: "Compare actual AC energy with the energy available at rated inverter output over the same interval",
        nodes: [
          { id: "actual", equationId: "eq_solar_pv_energy" },
          { id: "rated", equationId: "eq_solar_pv_rated_energy" },
          { id: "factor", equationId: "eq_solar_pv_capacity_factor" }
        ],
        edges: [
          { from: "actual", to: "factor", operation: "use integrated AC generation as the numerator" },
          { from: "rated", to: "factor", operation: "use rated inverter power times elapsed duration as the denominator" }
        ]
      }
    }),
    defineRelation({
      id: "eq_solar_pv_yield_ratio",
      name: "Array-to-AC Energy Yield Ratio",
      formula: "eta_yield = E_gen / E_solar_incident",
      canonicalTex: "\\eta_{yield}=\\frac{E_{gen}}{E_{solar}}"
    })
  ];
  return compileRelations(sampleRelations);
}

export const SOLAR_PV_RELATIONS = createSolarPvRelations();
