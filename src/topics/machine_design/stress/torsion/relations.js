/**
 * src/topics/machine_design/stress/torsion/relations.js
 * General elastic torsion relations: power-torque-speed, solid & hollow polar inertia,
 * torsional shear stress, angle of twist, and indeterminate composite compatibility.
 */
import { defineRelation, compileRelations } from "../../../../core/knowledge/relation_builder.js";
import { defineEquation } from "../../../../core/knowledge/equation.js";
const TORSION_FOUNDATION_EQUATIONS = Object.freeze([
    defineEquation({
        id: "eq_torsion_kinematic_shear_strain",
        name: "Circular-Shaft Shear-Strain Kinematics",
        kind: "definition",
        mastery: false,
        canonicalTex: "\\gamma(\\rho) = \\frac{\\rho\\theta}{L_1}"
    }),
    defineEquation({
        id: "eq_torsion_shear_hookes_law",
        name: "Linear-Elastic Shear Constitutive Law",
        kind: "definition",
        mastery: false,
        canonicalTex: "\\tau(\\rho) = G_1\\gamma(\\rho)"
    }),
    defineEquation({
        id: "eq_torsion_torque_resultant",
        name: "Torque Resultant of Cross-Sectional Shear Stress",
        kind: "definition",
        mastery: false,
        canonicalTex: "T_1 = \\int_A \\tau(\\rho)\\,\\rho\\,dA"
    }),
    defineEquation({
        id: "eq_torsion_polar_moment_definition",
        name: "Polar Second Moment of Area Definition",
        kind: "definition",
        mastery: false,
        canonicalTex: "J_1 = \\int_A \\rho^2\\,dA"
    }),
    defineEquation({
        id: "eq_torsion_substituted_torque_integral",
        name: "Torque Integral After Applying the Shear Law",
        kind: "definition",
        mastery: false,
        canonicalTex: "T_1 = \\frac{G_1\\theta}{L_1}\\int_A \\rho^2\\,dA"
    }),
    defineEquation({
        id: "eq_torsion_integrated_torque_twist",
        name: "Elastic Circular-Shaft Torque-Twist Relation",
        kind: "definition",
        mastery: false,
        canonicalTex: "T_1 = \\frac{G_1J_1\\theta}{L_1}"
    }),
    defineEquation({
        id: "eq_torsion_stress_distribution",
        name: "Elastic Circular-Shaft Shear-Stress Distribution",
        kind: "definition",
        mastery: false,
        canonicalTex: "\\tau(\\rho) = \\frac{T_1\\rho}{J_1}"
    }),
    defineEquation({
        id: "eq_torsion_annular_area_element",
        name: "Differential Area of a Circular Annulus",
        kind: "definition",
        mastery: false,
        canonicalTex: "dA = 2\\pi\\rho\\,d\\rho"
    }),
    defineEquation({
        id: "eq_torsion_solid_polar_integral",
        name: "Solid-Circle Polar Moment Integral",
        kind: "definition",
        mastery: false,
        canonicalTex: "J_1 = 2\\pi\\int_0^{r_1} \\rho^3\\,d\\rho"
    }),
    defineEquation({
        id: "eq_torsion_solid_polar_eval_radius",
        name: "Evaluated Solid-Circle Polar Moment Integral",
        kind: "definition",
        mastery: false,
        canonicalTex: "J_1 = \\frac{\\pi r_1^4}{2}"
    }),
    defineEquation({
        id: "eq_torsion_solid_polar_substitution",
        name: "Solid-Circle Polar Moment in Diameter Form Before Simplification",
        kind: "definition",
        mastery: false,
        canonicalTex: "J_1 = \\frac{\\pi}{2}\\left(\\frac{d_1}{2}\\right)^4"
    }),
    defineEquation({
        id: "eq_torsion_polar_section_modulus_definition",
        name: "Polar Section Modulus Definition",
        kind: "definition",
        mastery: false,
        canonicalTex: "Z_{p1} = \\frac{J_1}{r_1}"
    }),
    defineEquation({
        id: "eq_torsion_solid_section_modulus_substitution",
        name: "Solid Polar Section Modulus Before Simplification",
        kind: "definition",
        mastery: false,
        canonicalTex: "Z_{p1} = \\frac{\\pi d_1^4/32}{d_1/2}"
    })
]);
export const TORSION_RELATIONS = compileRelations([
    defineRelation({
        id: "eq_stress_tor_omega",
        name: "Angular Velocity from Rotational Speed",
        canonicalTex: "\\omega = n",
        formula: "omega = n"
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
        derivation: {
            title: "Deriving the polar moment for a solid circular section",
            introduction: "Build the solid-circle result from the polar-area definition and the geometry of a differential annulus.",
            assumptions: [
                "The cross-section is a solid circle.",
                "The radial coordinate is measured from the center of the cross-section."
            ],
            steps: [
                {
                    label: "Start with the definition of polar second moment of area",
                    explanation: "The polar moment weights every cross-sectional area element by the square of its distance from the shaft axis.",
                    equationId: "eq_torsion_polar_moment_definition"
                },
                {
                    label: "Express a differential ring's area",
                    explanation: "A thin annulus has circumference 2πρ and thickness dρ.",
                    equationId: "eq_torsion_annular_area_element"
                },
                {
                    label: "Substitute the annular area element and integrate to the outer radius",
                    explanation: "The solid circle spans from the axis to r_1.",
                    equationId: "eq_torsion_solid_polar_integral"
                },
                {
                    label: "Evaluate the radial integral",
                    explanation: "Integrating ρ³ from zero to r_1 gives the radius form.",
                    equationId: "eq_torsion_solid_polar_eval_radius"
                },
                {
                    label: "Use the repository's radius-diameter relation",
                    explanation: "Replace r_1 with the solid-circle outer radius d_1/2.",
                    equationId: "eq_stress_tor_solid_rad"
                },
                {
                    label: "Substitute the radius and simplify",
                    explanation: "This is the diameter expression immediately before simplification.",
                    equationId: "eq_torsion_solid_polar_substitution"
                },
                {
                    label: "Obtain the repository's canonical solid-circle formula",
                    explanation: "Simplifying the fourth power gives the relation used by the topic solver.",
                    equationId: "eq_stress_tor_solid_j"
                }
            ]
        }
    }),
    defineRelation({
        id: "eq_stress_tor_solid_zp",
        name: "Solid Polar Section Modulus",
        canonicalTex: "Z_{p1} = \\frac{\\pi d_1^3}{16}",
        formula: "Z_p1 = (pi * (d_1^3)) / 16",
        derivation: {
            title: "Deriving the polar section modulus of a solid circular shaft",
            introduction: "The polar section modulus combines the section's polar moment with its outer-fiber radius.",
            assumptions: ["The cross-section is a solid circle of diameter d_1."],
            steps: [
                {
                    label: "Start with the polar section modulus definition",
                    explanation: "The section modulus is the polar moment divided by the distance to the outermost fiber.",
                    equationId: "eq_torsion_polar_section_modulus_definition"
                },
                {
                    label: "Use the solid-circle polar moment already defined in this topic",
                    explanation: "The area geometry has already been reduced to the canonical solid-circle polar moment.",
                    equationId: "eq_stress_tor_solid_j"
                },
                {
                    label: "Use the solid-circle outer radius",
                    explanation: "The outer-fiber distance is half the diameter.",
                    equationId: "eq_stress_tor_solid_rad"
                },
                {
                    label: "Substitute the existing geometric relations",
                    explanation: "Insert J_1 = πd_1⁴/32 and r_1 = d_1/2.",
                    equationId: "eq_torsion_solid_section_modulus_substitution"
                },
                {
                    label: "Simplify to the canonical section modulus",
                    explanation: "Cancel one diameter factor and reduce the numerical coefficient.",
                    equationId: "eq_stress_tor_solid_zp"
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
        derivation: {
            title: "Deriving the circular-shaft torsion formula from elasticity and equilibrium",
            introduction: "The stress relation follows from deformation kinematics, the linear-elastic shear law, and torque equilibrium.",
            assumptions: [
                "A straight, prismatic circular shaft is under pure Saint-Venant torsion.",
                "The material is homogeneous, isotropic, and linearly elastic, with shear modulus G_1.",
                "Strains are small; cross-sections remain plane and rotate about the shaft axis.",
                "Stress concentrations, end effects, and non-circular warping effects are outside this idealized model."
            ],
            steps: [
                {
                    label: "1. Kinematics: relate shear strain to the twist",
                    explanation: "A point at radius ρ moves tangentially by ρθ over length L_1, so its shear strain is proportional to ρ.",
                    equationId: "eq_torsion_kinematic_shear_strain"
                },
                {
                    label: "2. Constitutive law: apply Hooke's law in shear",
                    explanation: "Within the linear-elastic range, shear stress is the shear modulus times engineering shear strain.",
                    equationId: "eq_torsion_shear_hookes_law"
                },
                {
                    label: "3. Equilibrium: express the applied torque as a stress resultant",
                    explanation: "Each area element contributes a moment equal to its shear stress times its radius.",
                    equationId: "eq_torsion_torque_resultant"
                },
                {
                    label: "4. Substitute the elastic stress distribution into equilibrium",
                    explanation: "Using the kinematic and constitutive relations makes G_1θ/L_1 constant over the cross-section.",
                    equationId: "eq_torsion_substituted_torque_integral"
                },
                {
                    label: "5. Identify the polar second moment of area",
                    explanation: "The remaining area integral is exactly the polar second moment J_1.",
                    equationId: "eq_torsion_polar_moment_definition"
                },
                {
                    label: "6. Obtain the torque-twist relation",
                    explanation: "Replace the integral with J_1 to relate torque to twist.",
                    equationId: "eq_torsion_integrated_torque_twist"
                },
                {
                    label: "7. Eliminate twist per unit length",
                    explanation: "Solving the torque-twist relation for G_1θ/L_1 and substituting into the local stress law gives the radial stress distribution.",
                    equationId: "eq_torsion_stress_distribution"
                },
                {
                    label: "8. Evaluate at the outer surface",
                    explanation: "At the outer fiber ρ = r_1, the stress reaches its maximum; this is the existing solid-shaft relation used by the topic.",
                    equationId: "eq_stress_tor_solid_stress_j"
                }
            ]
        }
    }),
    defineRelation({
        id: "eq_stress_tor_solid_stress_zp",
        name: "Solid Torsional Shear Stress (T/Zp)",
        canonicalTex: "\\tau_1 = \\frac{T_1}{Z_{p1}}",
        formula: "tau_1 = T_1 / Z_p1",
        derivation: {
            title: "Deriving the section-modulus form of torsional stress",
            introduction: "The compact T/Z_p form follows directly from the existing outer-fiber stress relation and the definition of polar section modulus.",
            assumptions: ["The shaft is circular and follows the linear-elastic torsion model."],
            steps: [
                {
                    label: "Start with the existing outer-fiber torsional stress relation",
                    explanation: "The solid-shaft relation gives maximum stress at the outer radius.",
                    equationId: "eq_stress_tor_solid_stress_j"
                },
                {
                    label: "Define the polar section modulus",
                    explanation: "Collect J_1/r_1 into the geometric section modulus.",
                    equationId: "eq_torsion_polar_section_modulus_definition"
                },
                {
                    label: "Substitute the definition",
                    explanation: "Replacing J_1/r_1 with Z_{p1} gives the alternate form already used by this topic.",
                    equationId: "eq_stress_tor_solid_stress_zp"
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
export const TORSION_EQUATIONS = Object.freeze([
    ...TORSION_RELATIONS,
    ...TORSION_FOUNDATION_EQUATIONS
]);
