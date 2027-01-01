# Problem Statement Audit

Audit of a representative sample of learner-facing generated problem statements. Each sample shows the exact rendered learner-facing text for two generated problems (seed 1 and seed 2) of a topic, with topic id and source file. No app code or statement text was changed.

Builder under audit: `src/core/problem/problem_statement.ts` (`buildProblemStatementDocument`, `renderProblemStatementDocument`, `renderSystemFact`, `renderGoalsParagraph`, `formatGivenFactContent`). Topics supply the system noun and variable metadata.

## 1. `hvac_air_properties` — `src/topics/hvac/air_properties/index.ts`

Seed 1:
> A psychrometric moist air sample is the system under study. Assume the stated values are exact. The supplied specifications for a psychrometric moist air sample are: Psychrometric Reference Pressure (P_ref = 100 kPa), Saturation Vapor Pressure (P_sat = 5,800 Pa), Barometric Pressure (P_baro = 100 kPa), Saturation Pressure at Wet Bulb (P'_sat = 2.05 kN/m^2), Latent Heat Capacity (Q_l = 14,810.5 J/s), Sensible Heat Capacity (q_s = 25,548.9 N·m/s), Ventilated Psychrometer Equivalent Temperature Scale (T_scale = 1,510.57 ΔK), Dry-Bulb Temperature (DBT = 35.5 °C), Ventilated-Psychrometer Wet-Bulb Reading (2–10 m/s airflow) (t_wb = 295 K). Determine: Actual Vapor Pressure (e) in kPa and Relative Humidity (RH). This result governs the psychrometric moist air sample.

Seed 2:
> Determine Vapor Pressure (P_w) in kPa and Degree of Saturation (φ) for a psychrometric moist air sample. This result governs the psychrometric moist air sample. Psychrometric Reference Pressure (P_ref = 100 kPa), Saturation Vapor Pressure (P_g = 6,200 Pa), Total Atmospheric Pressure (P_baro = 0.1 MPa), Saturation Pressure at Wet Bulb (P'_sat = 2.65 kPa), Latent Heat Load (Q_l = 10.3796 kW), Sensible Heat Capacity (q_s = 20.7059 kW), Ventilated Psychrometer Equivalent Temperature Scale (T_scale = 1,510.57 ΔK), Dry Bulb Temp (T_db = 310 K), Ventilated-Psychrometer Wet-Bulb Reading (2–10 m/s airflow) (t_wb = 295 K).

Verdict: list of givens with no physical scenario; assumption sentence present in seed 1 only (question-first layout in seed 2 omits the system/assumption block); units vary across samples (Pa vs kPa vs MPa for the same kind of pressure); names vary for the same quantity (Barometric/Total Atmospheric Pressure).

## 2. `powerplant_design_diesel_cycle` — `src/topics/powerplant_design/internal_combustion_engines/diesel_cycle/index.ts`

Seed 1:
> A ideal air-standard Diesel cycle is the system under study. Assume the stated values are exact. The supplied specifications for an ideal air-standard Diesel cycle are: Heat Added per Unit Mass (q_A = 500 kJ/kg), Heat Rejected per Unit Mass (q_R = 166.466 kJ/kg), Intake Temperature (T_in = 27 °C), Exhaust Temperature (T_exh = 258.617 °C), Net Cycle Work (w_net = 333.534 kJ/kg), c_p of Air (c_p = 1.0062 kJ/(kg·ΔK)), Adiabatic Index (γ = 1.4), Compression Ratio (r = 19.5). Determine: State 2 Temperature (T_2) in K and State 3 Temperature (T_max) in K. This result governs the ideal air-standard Diesel cycle.

Seed 2:
> Determine Isentropic Expansion Ratio (r_e) and Cycle Compression Ratio (r_k) for an ideal air-standard Diesel cycle. This result governs the ideal air-standard Diesel cycle. Heat Added per Unit Mass (q_A = 1,039.38 kJ/kg), Specific Heat Rejected (q_rej = 353.339 kJ/kg), Point 3 Temperature (T_max = 2,050 K), State 4 Temperature (T_exh = 790 K), Net Work per Unit Mass (w_net = 686.042 kJ/kg), Isentropic Exponent (γ = 1.4), Cut-off Ratio (ρ = 2.05).

Verdict: grammar error ("A ideal" instead of "An ideal"); list of givens; no physical situation (no engine rating, load, or application); system noun is a classification, not a scenario; assumption omitted in seed 2.

## 3. `stress_combined_loading` — `src/topics/machine_design/stress/combined_loading/index.ts`

Seed 1:
> A circular bar under combined axial, bending, and torsional loads is the system under study. Assume the stated values are exact. The supplied specifications for a circular bar under combined axial, bending, and torsional loads are: Internal Bending Moment (M = 1,350 J), Eccentric Axial Load (P = 45,000 N), Yield Strength (S_yp = 3,200 bar), Applied Torque (M_t = 0.895 kN·m), Outer-Fiber Shear Stress (τ_xy = 71.5 MPa). Determine: Torsional Section Modulus (Z_p) in mm^3 and Solid Member Diameter (D) in mm. This result governs the circular bar under combined axial, bending, and torsional loads.

Seed 2:
> Determine Circular Bar Diameter (D) in mm, Outer Fiber Distance (y_max) in cm, Flexural Stress (σ_b) in N/mm^2, and Mean Axial Component (σ_a) in bar for a circular bar under combined axial, bending, and torsional loads. This result governs the circular bar under combined axial, bending, and torsional loads. Second Moment of Area (I = 125,000 mm^4), Bending Moment (M_b = 1.4 kN·m), Tensile Yield Strength (S_yp = 320 N/mm^2), Twisting Moment (M_t = 900 N·m), Internal Shear Force (V = 12 kN), Minimum Fiber Normal Stress (σ_min = -180 MPa).

Verdict: better physical situation (load types named) but still no scenario (no machine, member role, or safety requirement); units mixed for the same dimension (bar vs MPa vs N/mm^2); "Internal Bending Moment" in joules is a unit error; assumption omitted in seed 2.

## 4. `shafting_rigidity_deflection` — `src/topics/machine_design/shafting/rigidity_deflection/index.ts`

Seed 1:
> A stiffness-critical transmission shaft is the system under study. Assume the stated values are exact. The supplied specifications for a stiffness-critical transmission shaft are: Young's Modulus (E = 200 GPa), Resultant Transverse Load (F = 4.272 kN), Horizontal Transverse Load (F_h = 1.5 kN), Allowable Lateral Deflection (δ_allow = 0.245 mm), Horizontal Lateral Deflection (δ_h = 0.056 mm), Vertical Lateral Deflection (δ_v = 0.15 mm). Determine: Lateral Shaft Deflection (y) in mm and Deflection Rigidity Factor (n_δ). This result governs the stiffness-critical transmission shaft.

Seed 2:
> Determine Shaft Span Length (L) in mm and Total Radial Load (F) in kN for a stiffness-critical transmission shaft. This result governs the stiffness-critical transmission shaft. Young's Modulus (E = 195,000 MPa), Horizontal Transverse Load (F_h = 1.5 kN), Vertical Radial Force (F_v = 4 kN), Second Moment of Area (I_x = 55.5497 cm^4), Slope-Required Moment of Inertia (I_θ = 49 cm^4), Left Span Segment (a = 35.5 cm), Load Distance from Bearing B (b = 0.235 m), Bearing Misalignment Limit (θ_allow = 0.00105 rad).

Verdict: physical situation implied (transmission shaft, bearings) but no scenario or requirement; list of givens; assumption omitted in seed 2; unit mixing (GPa vs MPa, cm vs m).

## 5. `springs_helical_coil` — `src/topics/machine_design/springs/helical_coil/index.ts`

Seed 1:
> A helical coil spring (round wire) is the system under study. Assume the stated values are exact. The supplied specifications for a helical coil spring (round wire) are: Mean Spring Diameter (D_m = 79.5 mm), Spring Force (F = 500 N), Free Length (L_f = 27 cm), Initial Load (P_1 = 300 kg·m/s^2), Spring Wire Diameter (d_w = 9.5 mm). Determine: Coil Index (C) and Shear Stress Factor (K_s). This result governs the helical coil spring (round wire).

Seed 2:
> Determine Initial Deflection (y_1) in mm and Unloaded Length (L_f) in m for a helical coil spring (round wire). This result governs the helical coil spring (round wire). Coil Index (C = 8), Inner Diameter (ID = 70 mm), Mean Spring Diameter (D = 80 mm), Initial Operating Length (L_1 = 255 mm), Deflection Change (Δδ = 1.55 cm), Deflection 2 (y_2 = 30.5 mm).

Verdict: physical situation named but no application or requirement; list of givens; assumption omitted in seed 2; "kg·m/s^2" for a load is an odd unit choice.

## 6. `spur_gears` — `src/topics/machine_design/spur_gears/index.ts`

Seed 1:
> A spur gear drive is the system under study. Assume the stated values are exact. The supplied specifications for a spur gear drive are: Backlash (B = 0.175 mm), Deformation Factor (C_d = 400 kN/m), Gear Pitch Diameter (d_2 = 0.415 m), Base Circle Diameter (D_b = 131.557 mm), Number of Teeth on Pinion (N_1 = 28 teeth), Gear Ratio (VR = 2.75). Determine: Driver Diameter (d_1) in mm and Diametral Pitch (DP) in teeth/in. This result governs the spur gear drive.

Seed 2:
> Determine Gear Teeth (N_g) in teeth, Module (m) in cm, Driver Diameter (D_1) in m, and Pitch Index (DP) in teeth/in for a spur gear drive. This result governs the spur gear drive. Backlash (B = 0.14 mm), Center Distance (c_d = 22.5 cm), Tooth Error Factor (C = 400,000 N/m), Base Circle Diameter (D_b = 123.923 mm), Ratio Factor for Gearing (Q = 1.5), Number of Teeth on Pinion (N_p = 32 teeth).

Verdict: physical situation named but no machine, speed, or power requirement; list of givens; assumption omitted in seed 2; names vary for the same quantity (Gear Teeth vs Number of Teeth, Pitch Index vs Diametral Pitch).

## 7. `threaded_bolted_joints_preload` — `src/topics/machine_design/threaded_members/bolted_joints/preloaded_joint/index.ts`

Seed 1:
> A preloaded bolted joint under an external axial tensile load is the system under study. Assume the stated values are exact. The supplied specifications for a preloaded bolted joint under an external axial tensile load are: Thread Tensile-Stress Area (A_t = 2.45 cm^2), Joint Stiffness Constant (C = 0.205), Initial Bolt Preload (F_i = 29.5 kN), Bolt Proof Load (F_p = 147,000 kg·m/s^2), Applied Axial Load per Bolt (P = 9,500 N), Fastener Proof Stress (S_p = 6,000 bar), Fastener Stiffness (k_b = 20,394.3 kg_f/mm). Determine: Resultant Bolt Tensile Load (F_b) in N and Bolt Tensile Stress (σ_b) in kN/m^2. This result governs the preloaded bolted joint under an external axial tensile load.

Seed 2:
> Determine Bolt Load Fraction (C) and Fastener Preload (F_i) in N for a preloaded bolted joint under an external axial tensile load. This result governs the preloaded bolted joint under an external axial tensile load. Tensile Stress Area (A_t = 245 mm^2), Resultant Bolt Tensile Load (F_b = 31,500 N), Fastener Proof Load (F_p = 147,000 N), External Tensile Load per Bolt (P = 9,500 kg·m/s^2), Bolt Proof Strength (S_p = 6,000 bar), Fastener Stiffness (k_b = 195,000 N/mm), Clamped-Member Stiffness (k_m = 795,000 N/mm).

Verdict: physical situation named (external axial tensile load) but no joint purpose or safety requirement; list of givens; assumption omitted in seed 2; units for the same kind of quantity differ (N vs kg·m/s^2, bar for stress, mixed stiffness units).

## 8. `pv_thin_walled_cylinders` — `src/topics/machine_design/pressure_vessels/thin_walled_cylinders/index.ts`

Seed 1:
> A thin-walled cylindrical pressure vessel is the system under study. Assume the stated values are exact. The supplied specifications for a thin-walled cylindrical pressure vessel are: Young's Modulus (E = 200,000 MPa), Vessel Length (L = 600 cm), Yield Strength (S_yp = 260,000 kPa), Internal Pressure (P_i = 1.75 MPa), Internal Radius (r_i = 950 mm), Axial Membrane Stress (σ_a = 745 bar), Gross Plate Thickness (t_g = 1.45 cm). Determine: Wall Thickness (h_w) in cm and Corrosion Allowance (c_a) in cm. This result governs the thin-walled cylindrical pressure vessel.

Seed 2:
> Determine Shell Thickness (h_w) in cm and Inside Radius (r_i) in cm for a thin-walled cylindrical pressure vessel. This result governs the thin-walled cylindrical pressure vessel. Average Diameter (D_m = 1.97835 m), Modulus of Elasticity (E_y = 200,000 N/mm^2), Vessel Length (L_v = 6,000 mm), Corrosion Allowance (CA = 0.295 cm), Internal Operating Pressure (p_i = 1,750 kN/m^2), Axial Membrane Stress (σ_2 = 74,500 kPa), Nominal Wall Thickness (t_g = 1.45 cm).

Verdict: physical situation named but no service, fluid, or code requirement; list of givens; assumption omitted in seed 2; units for the same dimension vary (MPa vs kPa vs bar vs N/mm^2).

## 9. `manufacturing_machining_parameters` — `src/topics/manufacturing/machining/machining_parameters/index.ts`

Seed 1:
> A constant-feed machining pass with a rectangular chip cross-section is the system under study. Assume the stated values are exact. The supplied specifications for a constant-feed machining pass with a rectangular chip cross-section are: Material Volume Removed (V_removed = 88.5 mL), Effective Cutting Length (L_c = 1,450 mm), Effective Cutting Width (w = 1.95 cm), Material Removal Rate (MRR = 0.89 L/h). Determine: Depth of Cut (d) in m and Linear Feed Rate (v_f) in m/s. This result governs the constant-feed machining pass with a rectangular chip cross-section.

Seed 2:
> Determine Linear Feed Rate (v_f) in m/s and Ideal Cutting Time (t_m) in s for a constant-feed machining pass with a rectangular chip cross-section. This result governs the constant-feed machining pass with a rectangular chip cross-section. Material Removal Rate (MRR = 0.665 L/h), Depth of Cut (d = 0.215 cm), Effective Cutting Width (w = 1.3 cm), Effective Cutting Length (L_c = 1,600 mm).

Verdict: physical situation named but no machine, tool, or material context; list of givens; assumption omitted in seed 2; unit mixing (mL, mm, cm, m, L/h) in the same statement.

## 10. `mathematics_measurement_uncertainty` — `src/topics/mathematics/engineering_data_analysis/measurement_uncertainty/index.ts`

Seed 1:
> A three repeated dimensional measurements compared with a calibrated reference dimension is the system under study. Assume the stated values are exact. The supplied specifications for a three repeated dimensional measurements compared with a calibrated reference dimension are: Coefficient of Variation (CV = 5.05306 × 10^-4), Measurement Bias (b = -0.049726 mm), Coverage Factor (k = 2), First Repeated Measurement (x_1 = 72 mm), Second Repeated Measurement (x_2 = 7.2 cm), Third Repeated Measurement (x_3 = 72 mm), Lower Expanded-Uncertainty Bound (x_L = 7.2 cm). Determine: Arithmetic Mean (x_bar) in cm and Expanded Measurement Uncertainty (U) in mm. This result governs the three repeated dimensional measurements compared with a calibrated reference dimension.

Seed 2:
> Determine Arithmetic Mean (x_bar) in cm and Lower Expanded-Uncertainty Bound (x_L) in cm for a three repeated dimensional measurements compared with a calibrated reference dimension. This result governs the three repeated dimensional measurements compared with a calibrated reference dimension. Coefficient of Variation (CV = 3.03116 × 10^-4), Expanded Measurement Uncertainty (U = 0.0485 mm), Measurement Bias (b = -0.0175 mm), Coverage Factor (k = 2), First Repeated Measurement (x_1 = 8 cm), Second Repeated Measurement (x_2 = 80 mm), Third Repeated Measurement (x_3 = 8 cm).

Verdict: grammar error ("A three repeated..." should be "Three repeated..."); system noun is a procedure description, not a scenario; list of givens; assumption omitted in seed 2; unit mixing (mm and cm) for the same measured dimension.

## Cross-cutting verdicts

- Prose vs. list of givens: every sample is a comma-separated list of "Name (symbol = value unit)" items inside one paragraph. There is no narrative sentence linking quantities to a situation.
- Physical situation/context: the system noun is usually a classification ("A spur gear drive", "A helical coil spring"). Only load type or function is hinted; no scenario, duty, or requirement is stated.
- Assumptions/units in sentences: "Assume the stated values are exact." appears only when the system block renders (non-question-first layout). Units are attached to each value, but the same dimension uses different units across samples and sometimes wrong units (bending moment in joules).
- Naming system/goal/why it matters: system nouns are awkward or ungrammatical; goals are named; "This result governs the [noun]." is a filler with no engineering reason.

## Five most common problems and the builder behind them

1. Ungrammatical or awkward system noun and article ("A ideal", "A three repeated..."). Built by `renderSystemFact` in `src/core/problem/problem_statement.ts`, which derives the article from the first letter of the topic noun.
2. Statement rendered as a list of givens, not prose. Built by `formatGivenFactContent` and `joinInlineGroups` in `src/core/problem/problem_statement.ts`, which join given facts with ", ".
3. Missing physical scenario/context beyond the noun. The noun comes from the topic (`topic.title`/`topic.id` passed as `topicConfig` to `buildProblemStatementDocument`); the builder never receives a scenario string.
4. Assumption sentence omitted in question-first layout. Built by `renderSystemFact`, which only renders the system/assumption block when `candidate.layout !== "question-first"`; `renderGoalsParagraph` adds no assumption.
5. Filler closing with no engineering rationale ("This result governs the ..."). Built by `renderGoalsParagraph` in `src/core/problem/problem_statement.ts`, which appends "This result governs the " + noun.
