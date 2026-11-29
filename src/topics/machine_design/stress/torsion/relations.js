/**
 * src/topics/machine_design/stress/torsion/relations.js
 * General elastic torsion relations: power-torque-speed, solid & hollow polar inertia,
 * torsional shear stress, angle of twist, and indeterminate composite compatibility.
 */

import { defineRelation, compileRelations } from "../../../../core/relation_builder.js";

export const TORSION_RELATIONS = compileRelations([
  defineRelation({
    id: "eq_stress_tor_omega",
    name: "Angular Velocity from Rotational Speed",
    canonicalTex: "\\omega = 2 \\pi n",
    formula: "omega = 2 * pi * n"
  }),
  defineRelation({
    id: "eq_stress_tor_power",
    name: "Transmitted Power from Torque & Angular Velocity",
    canonicalTex: "P = T_0 \\omega",
    formula: "P = T_0 * omega"
  }),
  defineRelation({
    id: "eq_stress_tor_solid_rad",
    name: "Solid Circular Outer Radius",
    canonicalTex: "r_1 = \\frac{d_1}{2}",
    formula: "r_1 = d_1 / 2"
  }),
  defineRelation({
    id: "eq_stress_tor_solid_j",
    name: "Solid Circular Polar Moment of Inertia",
    canonicalTex: "J_1 = \\frac{\\pi d_1^4}{32}",
    formula: "J_1 = (pi * (d_1^4)) / 32",
    formulaDerivation: {
      title: "Deriving the polar moment for a solid circular section",
      introduction: "The polar moment of area is a geometric integral: each area element is weighted by the square of its distance from the shaft axis.",
      assumptions: [
        "The cross-section is a solid circle of diameter d_1.",
        "The radial coordinate is measured from the center of the circular section."
      ],
      steps: [
        {
          label: "Start with the geometric definition",
          explanation: "The polar second moment of area is the integral of squared radius over the cross-sectional area.",
          tex: "J_1 = \\int_A \\rho^2 \\, dA"
        },
        {
          label: "Use a differential annulus",
          explanation: "A thin ring at radius ρ has circumference 2πρ and thickness dρ, so its area is dA = 2πρ dρ.",
          tex: "dA = 2\\pi\\rho\\,d\\rho"
        },
        {
          label: "Integrate from the center to the outer radius",
          explanation: "Substitute the annular area element and integrate over the full radius d_1/2.",
          tex: "J_1 = 2\\pi\\int_0^{d_1/2} \\rho^3\\,d\\rho = 2\\pi\\left[\\frac{\\rho^4}{4}\\right]_0^{d_1/2}"
        },
        {
          label: "Evaluate and express in terms of diameter",
          explanation: "Evaluating the limits gives the standard solid-circle polar moment.",
          tex: "J_1 = \\frac{\\pi}{2}\\left(\\frac{d_1}{2}\\right)^4 = \\boxed{\\frac{\\pi d_1^4}{32}}"
        }
      ]
    }
  }),
  defineRelation({
    id: "eq_stress_tor_solid_zp",
    name: "Solid Polar Section Modulus",
    canonicalTex: "Z_{p1} = \\frac{\\pi d_1^3}{16}",
    formula: "Z_p1 = (pi * (d_1^3)) / 16",
    formulaDerivation: {
      title: "Deriving the polar section modulus of a solid circular shaft",
      introduction: "The polar section modulus is the polar moment of area divided by the distance to the outermost fiber.",
      assumptions: ["The cross-section is a solid circle of diameter d_1."],
      steps: [
        {
          label: "Start with the geometric definition",
          explanation: "For torsion, the polar section modulus is J_1/c, where c is the outer radius.",
          tex: "Z_{p1} = \\frac{J_1}{c}"
        },
        {
          label: "Substitute the solid-circle geometry",
          explanation: "Use the area-integral result J_1 = πd_1⁴/32 and the outer radius c = d_1/2.",
          tex: "Z_{p1} = \\frac{\\pi d_1^4/32}{d_1/2}"
        },
        {
          label: "Simplify",
          explanation: "Cancel one power of diameter and simplify the numerical factor.",
          tex: "Z_{p1} = \\boxed{\\frac{\\pi d_1^3}{16}}"
        }
      ]
    }
  }),
  defineRelation({
    id: "eq_stress_tor_solid_stiff",
    name: "Solid Segment Torsional Stiffness",
    canonicalTex: "k_{t1} = \\frac{G_1 J_1}{L_1}",
    formula: "k_t1 = (G_1 * J_1) / L_1"
  }),
  defineRelation({
    id: "eq_stress_tor_solid_torque",
    name: "Solid Segment Torque-Twist",
    canonicalTex: "T_1 = k_{t1} \\theta",
    formula: "T_1 = k_t1 * theta"
  }),
  defineRelation({
    id: "eq_stress_tor_solid_twist",
    name: "Solid Segment Angle of Twist",
    canonicalTex: "\\theta = \\frac{T_1 L_1}{G_1 J_1}",
    formula: "theta = (T_1 * L_1) / (G_1 * J_1)"
  }),
  defineRelation({
    id: "eq_stress_tor_solid_stress_j",
    name: "Solid Torsional Shear Stress (Tr/J)",
    canonicalTex: "\\tau_1 = \\frac{T_1 r_1}{J_1}",
    formula: "tau_1 = (T_1 * r_1) / J_1",
    formulaDerivation: {
      title: "Deriving the circular-shaft torsion formula from elasticity and equilibrium",
      introduction: "The stress relation is obtained from the deformation of a circular shaft, the linear-elastic shear law, and torque equilibrium—not from algebraic rearrangement of the final equation.",
      assumptions: [
        "A straight, prismatic circular shaft is under pure Saint-Venant torsion.",
        "The material is homogeneous, isotropic, and linearly elastic, with shear modulus G.",
        "Strains are small; cross-sections remain plane and rotate about the shaft axis.",
        "Stress concentrations, end effects, and non-circular warping effects are outside this idealized model."
      ],
      steps: [
        {
          label: "1. Kinematics: shear strain varies with radius",
          explanation: "For a shaft segment of length L twisted through angle θ, a point at radial distance ρ moves tangentially by ρθ. Its engineering shear strain is therefore proportional to its radius.",
          tex: "\\gamma(\\rho) = \\frac{\\rho\\theta}{L}"
        },
        {
          label: "2. Constitutive law: apply Hooke's law in shear",
          explanation: "Within the linear-elastic range, shear stress equals shear modulus times shear strain.",
          tex: "\\tau(\\rho) = G\\gamma(\\rho) = \\frac{G\\rho\\theta}{L}"
        },
        {
          label: "3. Equilibrium: sum the moments of the shear stresses",
          explanation: "Each shear-stress element contributes a torque τ(ρ)ρ dA about the shaft axis. Integrating over the section gives the applied torque.",
          tex: "T_1 = \\int_A \\tau(\\rho)\\,\\rho\\,dA = \\frac{G\\theta}{L}\\int_A \\rho^2\\,dA"
        },
        {
          label: "4. Identify the polar moment of area",
          explanation: "The integral is the polar moment J_1. This gives the torque–twist relation and lets us eliminate the unknown twist per unit length.",
          tex: "J_1 = \\int_A \\rho^2\\,dA, \\qquad T_1 = \\frac{GJ_1\\theta}{L} \\quad\\Longrightarrow\\quad \\frac{G\\theta}{L} = \\frac{T_1}{J_1}"
        },
        {
          label: "5. Substitute back into the stress distribution",
          explanation: "Replace Gθ/L in the elastic stress expression with the value obtained from torque equilibrium.",
          tex: "\\tau(\\rho) = \\frac{G\\rho\\theta}{L} = \\frac{T_1\\rho}{J_1}"
        },
        {
          label: "6. Evaluate the maximum stress at the outer surface",
          explanation: "The stress increases linearly with radius, so its maximum occurs at the outer-fiber radius c (r_1 in this topic).",
          tex: "\\tau_{max} = \\frac{T_1 c}{J_1} = \\frac{T_1 r_1}{J_1}"
        },
        {
          label: "7. Specialize to a solid circular shaft",
          explanation: "For a solid circle, the outer radius is d_1/2 and the area integral gives J_1 = πd_1⁴/32.",
          tex: "c = r_1 = \\frac{d_1}{2}, \\qquad J_1 = \\frac{\\pi d_1^4}{32}"
        },
        {
          label: "8. Obtain the diameter form",
          explanation: "Substituting the geometric expressions into τ_max = T_1c/J_1 and simplifying yields the familiar diameter equation.",
          tex: "\\tau_{max} = \\frac{T_1(d_1/2)}{\\pi d_1^4/32} = \\boxed{\\frac{16T_1}{\\pi d_1^3}}"
        }
      ]
    }
  }),
  defineRelation({
    id: "eq_stress_tor_solid_stress_zp",
    name: "Solid Torsional Shear Stress (T/Zp)",
    canonicalTex: "\\tau_1 = \\frac{T_1}{Z_{p1}}",
    formula: "tau_1 = T_1 / Z_p1",
    formulaDerivation: {
      title: "Deriving the section-modulus form of torsional stress",
      introduction: "This compact form is a consequence of the maximum-stress equation and the definition of polar section modulus.",
      assumptions: ["The shaft is circular and follows the linear-elastic torsion model."],
      steps: [
        {
          label: "Start from the outer-fiber torsion stress",
          explanation: "The maximum shear stress occurs at the outer radius c.",
          tex: "\\tau_{max} = \\frac{T_1c}{J_1}"
        },
        {
          label: "Define the polar section modulus",
          explanation: "Group the cross-sectional geometry into the polar section modulus Z_p1 = J_1/c.",
          tex: "Z_{p1} = \\frac{J_1}{c}"
        },
        {
          label: "Substitute the definition",
          explanation: "Replacing J_1/c with Z_p1 gives the compact stress equation.",
          tex: "\\tau_{max} = \\frac{T_1}{J_1/c} = \\boxed{\\frac{T_1}{Z_{p1}}}"
        }
      ]
    }
  }),
  defineRelation({
    id: "eq_stress_tor_hollow_rad",
    name: "Hollow Circular Outer Radius",
    canonicalTex: "r_o = \\frac{D_o}{2}",
    formula: "r_o = D_o / 2"
  }),
  defineRelation({
    id: "eq_stress_tor_hollow_ratio",
    name: "Hollow Diameter Ratio",
    canonicalTex: "k_d = \\frac{D_i}{D_o}",
    formula: "k_d = D_i / D_o"
  }),
  defineRelation({
    id: "eq_stress_tor_hollow_j",
    name: "Hollow Circular Polar Moment of Inertia",
    canonicalTex: "J_2 = \\frac{\\pi (D_o^4 - D_i^4)}{32}",
    formula: "J_2 = (pi * ((D_o^4) - (D_i^4))) / 32"
  }),
  defineRelation({
    id: "eq_stress_tor_hollow_zp",
    name: "Hollow Polar Section Modulus",
    canonicalTex: "Z_{p2} = \\frac{J_2}{r_o}",
    formula: "Z_p2 = J_2 / r_o"
  }),
  defineRelation({
    id: "eq_stress_tor_hollow_stiff",
    name: "Hollow Segment Torsional Stiffness",
    canonicalTex: "k_{t2} = \\frac{G_2 J_2}{L_2}",
    formula: "k_t2 = (G_2 * J_2) / L_2"
  }),
  defineRelation({
    id: "eq_stress_tor_hollow_torque",
    name: "Hollow Segment Torque-Twist",
    canonicalTex: "T_2 = k_{t2} \\theta",
    formula: "T_2 = k_t2 * theta"
  }),
  defineRelation({
    id: "eq_stress_tor_hollow_stress",
    name: "Hollow Torsional Shear Stress",
    canonicalTex: "\\tau_2 = \\frac{T_2 r_o}{J_2}",
    formula: "tau_2 = (T_2 * r_o) / J_2"
  }),
  defineRelation({
    id: "eq_stress_tor_equil",
    name: "Fixed-End Torque Equilibrium",
    canonicalTex: "T_0 = T_1 + T_2",
    formula: "T_0 = T_1 + T_2"
  }),
  defineRelation({
    id: "eq_stress_tor_keq",
    name: "Parallel Equivalent Torsional Stiffness",
    canonicalTex: "k_{t,eq} = k_{t1} + k_{t2}",
    formula: "k_teq = k_t1 + k_t2"
  }),
  defineRelation({
    id: "eq_stress_tor_twist_eq",
    name: "Junction Twist Angle",
    canonicalTex: "\\theta = \\frac{T_0}{k_{t,eq}}",
    formula: "theta = T_0 / k_teq"
  }),
  defineRelation({
    id: "eq_stress_tor_kser",
    name: "Series Equivalent Torsional Stiffness",
    canonicalTex: "\\frac{1}{k_{t,ser}} = \\frac{1}{k_{t1}} + \\frac{1}{k_{t2}}",
    formula: "1 / k_tser = 1 / k_t1 + 1 / k_t2"
  }),
  defineRelation({
    id: "eq_stress_tor_twist_ser",
    name: "Total Unrestrained Series Twist Angle",
    canonicalTex: "\\theta_{ser} = \\frac{T_0}{k_{t,ser}}",
    formula: "theta_ser = T_0 / k_tser"
  }),
  defineRelation({
    id: "eq_stress_tor_fos",
    name: "Torsional Shear Factor of Safety",
    canonicalTex: "n_t = \\frac{S_{sy}}{\\tau_1}",
    formula: "n_t1 = S_sy / tau_1"
  })
]);
