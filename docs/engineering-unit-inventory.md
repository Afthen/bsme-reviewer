# Engineering Unit Inventory

This is the source-backed coverage matrix for the shared engineering unit registry. It is an inventory and implementation checklist, not a claim that every listed form is already executable in the application.

The goal is complete coverage by **quantity family and representation model**. Compound units should be composed from registered atoms where the algebra is exact; the registry should not grow a separate hardcoded entry for every possible numerator/denominator combination.

## 1. Coverage rules

1. Cover the seven SI base quantities, the 22 SI derived units with special names, and the complete SI decimal-prefix set under BIPM rules.
2. Use NIST SP 811 Appendix B.8 and B.9 as the baseline for non-SI, customary, legacy, and discipline-specific conversion forms. NIST explicitly warns that many listed forms are obsolete or not recommended; retain useful historical/engineering forms with a status instead of presenting every form as preferred practice.
3. Use the applicable ISO/IEC, ASME, and ASTM standards for specialist quantities, test scales, and engineering designations. Record the exact edition and amendment before implementing a specialist family.
4. Every unit must resolve to the intended dimension and quantity kind. Equal dimensional vectors do not imply interchangeable meanings.
5. Every conversion must declare its model: linear, affine, logarithmic, contextual/reference-condition dependent, empirical, or lookup/designation-only.
6. The matrix lists common engineering forms, not every algebraic combination. All compound expressions must still be tested for dimensional and quantity-kind correctness.
7. The project's `Δ` temperature marker is a semantic annotation for an interval; it is not an SI unit symbol or a prefix. The official SI unit for a temperature interval is kelvin (K).

## 2. SI foundation

The seven base units are metre (m), kilogram (kg), second (s), ampere (A), kelvin (K), mole (mol), and candela (cd).

The 22 SI derived units with special names and symbols are radian (rad), steradian (sr), hertz (Hz), newton (N), pascal (Pa), joule (J), watt (W), coulomb (C), volt (V), farad (F), ohm (Ω), siemens (S), weber (Wb), tesla (T), henry (H), degree Celsius (°C), lumen (lm), lux (lx), becquerel (Bq), gray (Gy), sievert (Sv), and katal (kat).

The current SI decimal-prefix set spans quecto (q, 10⁻³⁰), ronto (r, 10⁻²⁷), yocto (y, 10⁻²⁴), zepto (z, 10⁻²¹), atto (a, 10⁻¹⁸), femto (f, 10⁻¹⁵), pico (p, 10⁻¹²), nano (n, 10⁻⁹), micro (µ, 10⁻⁶), milli (m, 10⁻³), centi (c, 10⁻²), deci (d, 10⁻¹), deca (da, 10¹), hecto (h, 10²), kilo (k, 10³), mega (M, 10⁶), giga (G, 10⁹), tera (T, 10¹²), peta (P, 10¹⁵), exa (E, 10¹⁸), zetta (Z, 10²¹), yotta (Y, 10²⁴), ronna (R, 10²⁷), and quetta (Q, 10³⁰).

Prefix availability is unit-specific. In particular, prefixes attach to gram rather than kilogram; time units such as minute and hour are not prefixable SI units; and affine temperature points must not be treated as multiplicative intervals. Do not infer prefix permission merely because a spelling can be tokenized. Binary prefixes (Ki, Mi, Gi, Ti, etc.) are a separate IEC-defined family and must never be conflated with decimal SI prefixes.

## 3. Engineering-wide quantity-family matrix

| Family | SI/coherent forms | Common customary, legacy, and specialist forms | Required semantic treatment |
|---|---|---|---|
| Length, area, volume | m, m², m³; mm, cm, km; L, mL | in, ft, yd, mi, nmi, U.S. survey foot (ftUS), mil/thou; ft², in², mi², acre, hectare; in³, ft³, yd³, mi³; U.S./Imperial gallon, U.S. dry/liquid pint and quart, U.S./Imperial fluid ounce and gill, cup, tablespoon, teaspoon, bushel, peck, cord, petroleum barrel, acre-foot, stere, register ton | Distinguish international and survey foot; acre and acre-foot use the U.S. survey foot; U.S. and Imperial capacity units; dry and liquid capacity; register ton is volume, not mass; nominal designations from actual dimensions |
| Plane/solid angle | rad, sr | degree (°), arcminute (′), arcsecond (″), gon/grad, revolution/turn, angular mil | Angle is a quantity kind even though radian is dimensionless in SI; do not collapse angular displacement into cycle count |
| Time, frequency, rotation | s, Hz | min, h, day, year; rpm, r/min, rps, cycles/min, CPM | Distinguish frequency (cycles/s), angular frequency (rad/s), and rotational speed (rev/min); do not equate rpm and rad/s numerically |
| Velocity and acceleration | m/s, m/s² | km/h, ft/s, mph, knot, ft/s², in/s², standard gravity gₙ, Gal | gₙ is an acceleration; g is also used as gram in mass contexts; preserve context and symbol meaning |
| Mass, linear/areal density, and mass moment | kg, g, t, kg/m, kg/m², kg·m² | mg, µg, oz, lbm, grain (gr), slug, short ton, long ton, lbm/ft, lbm/ft², lbm·ft², lbm·in², slug·ft² | Mass is not force; distinguish avoirdupois and troy mass, short/long/metric ton, linear/areal density, and mass moment of inertia from area moment of inertia |
| Area moments and section properties | m², m³, m⁴ | mm², mm³, mm⁴, in², in³, in⁴ | First/second area moment, polar area moment, section modulus, and radius of gyration are distinct; none is mass moment of inertia |
| Force and force-per-length | N, kN, MN, N/m | dyn, pdl, kgf/kp, gf, ozf, lbf, kip, short/long ton-force, lbf/in, lbf/ft | Keep lbf, lbm, slug, kgf, and poundal distinct; force per length (spring rate/line load) is not force multiplied by length |
| Pressure, stress, strain, and modulus | Pa, kPa, MPa, GPa, N/m², strain (1), µε | bar, mbar, atm, Torr, mmHg, psi, psf, ksf, ksi, kgf/cm², inH₂O, mmH₂O, ftH₂O, microstrain (µε) | Pressure/stress share dimensions but may have different application meaning; strain is dimensionless; gauge, absolute, and differential are reference modes, not unit atoms; water-column conversions require a declared convention |
| Torque, work, energy, and energy density | N·m, J, kJ, MJ, Wh, kWh, J/m³ | lbf·ft, lbf·in, kgf·m, ft·lbf, erg, cal, kcal, Btu, Btu/ft³, therm, quad | Torque and energy both reduce to force × length but are different quantity kinds; distinguish Btu International Table, thermochemical, mean, and reference-temperature variants; distinguish calorie variants |
| Power and heat rate | W, kW, MW, J/s | mechanical hp, metric hp, electrical hp, boiler hp, water hp, Btu/h, kcal/h, refrigeration ton | Horsepower variants are not one universal unit; refrigeration ton is a cooling-capacity rate (power), not a mass unit |
| Thermodynamic state and temperature | K, °C, ΔK | °F, °R, Δ°C, Δ°F, Δ°R | Absolute temperature points and temperature intervals require separate quantity kinds and conversion models; offsets apply only to points; Δ is a project annotation, not part of the official SI unit symbol |
| Thermal properties and heat transfer | J/K, J/(kg·K), W/(m·K), W/m², W/(m²·K), m²/s, K/W, m²·K/W, K⁻¹ | Btu/°F, Btu/(lbm·°F), Btu/(h·ft·°F), Btu/(h·ft²), Btu/(h·ft²·°F), h·°F/Btu, h·ft²·°F/Btu, °F⁻¹ | Heat capacity and entropy share J/K but are different quantity kinds; specific heat capacity and specific entropy share J/(kg·K) but are different quantity kinds; thermal conductivity, diffusivity, heat-transfer coefficient, total thermal resistance, and area-specific thermal insulance are distinct |
| Fluid properties, hydraulics, and porous media | Pa·s, m²/s, kg/m³, m³/kg, N/m, m³/s, m² | P, cP, St, cSt, lbm/(ft·s), lbm/(ft·h), pdl·s/ft², lbf·s/ft², lbf·s/in², slug/(ft·s), ft²/s, rhe, slug/ft³, lbm/ft³, ft³/lbm, lbf/ft, cfm, gpm, gph, mH₂O, ftH₂O, inH₂O, darcy, millidarcy, perm | Dynamic and kinematic viscosity differ; density and specific gravity differ; specific volume is volume per mass (not volume); N/m can mean surface tension or force-per-length and must retain quantity kind; distinguish intrinsic permeability from vapor permeance; actual and standard flow differ |
| Mass, volume, and molar flow | kg/s, kg/h, m³/s, m³/h, mol/s, mol/h | lbm/s, lbm/h, t/h, L/min, cfm, SCFM, U.S./Imperial gpm, bbl/day, Nm³/h, scf/min | SCFM/Nm³/h require stated standard temperature and pressure; do not treat standard-volume flow as actual-volume flow |
| Electrical quantities | A, C, V, Ω, S, F, H, W, VA, var, Wh, varh | mA, kA, Ah, mAh, kV, kΩ, MΩ, µF, nF, pF, mH, µH, kWh, kVA, kvar | Charge (C/Ah), energy (Wh), real power (W), apparent power (VA), and reactive power (var) are distinct |
| Magnetism and electromagnetic fields | T, Wb, A/m, H/m | gauss (G), maxwell (Mx), oersted (Oe), gilbert (Gb), legacy CGS electromagnetic forms | Flux, flux density, field strength, magnetomotive force, and permeability must remain distinct; preserve CGS conventions when supported |
| Chemistry and process composition | mol, kmol, mol/m³, mol/L, kg/m³ | mmol/L, g/L, ppm, ppb, wt%, vol%, mol%, normality, °Brix, API gravity, °Baumé | ppm/ppb require a stated basis (mass, volume, or amount); pH and API/°Baumé/°Brix are not ordinary linear units |
| Dimensionless and characteristic numbers | 1, %, ‰ | ppm, ppb, specific gravity, Reynolds, Mach, Prandtl, Nusselt, Grashof, Rayleigh, Weber, Froude, Euler, Stanton | Dimensionless does not mean semantically interchangeable; percentage is a scaled ratio; characteristic numbers have defined quantity constructions |
| Acoustics and vibration | Pa, Hz, m/s², m/s | µPa, dB SPL, dB re stated reference, phon, sone, mm/s RMS, in/s, g, CPM | Decibels require an explicit reference and logarithmic model; phon and sone are psychoacoustic scales; vibration amplitude and frequency are separate |
| Photometry and radiometry | cd, lm, lx, cd/m², W/m², W/sr, W/(m²·sr) | nit, foot-candle, foot-lambert, phot, stilb, lambert | Photometric and radiometric quantities are not interchangeable; preserve spectral/solid-angle meaning |
| Radiology | Bq, Gy, Sv, C/kg | Ci, rad, rem, R (roentgen), dps | Activity, absorbed dose, equivalent dose, and exposure are different quantity kinds; do not use a single generic “radiation” dimension |
| Information and digital engineering | bit, byte (B), bit/s | octet, kbit/s, Mbit/s, MB/s, baud (Bd), kB, KiB, MiB, GiB | Bit rate is not baud; decimal SI prefixes and binary IEC prefixes are distinct; byte and bit must never be conflated |
| HVAC, psychrometrics, and buildings | Pa, W, W/m², W/(m²·K), kg/kg dry air, kJ/kg dry air, m³/kg dry air | in.w.g, ft.w.g, cfm, L/s, TR, Btu/h, ACH, %RH, lbm/lbm dry air, Btu/lbm dry air, ft³/lbm dry air, I-P R-value | Relative humidity, humidity ratio, dew point, wet-bulb/dry-bulb temperature, enthalpy, and specific volume are separate properties; air-flow and load units must state their basis |
| Manufacturing, materials, and drawings | mm, µm, N, MPa, GPa | in, thou, µin, TPI, AWG, SWG, kcmil, circular mil, gear module, diametral pitch, NPS, DN, pipe schedule, Rockwell HR, Brinell HBW, Vickers HV, Knoop HK, Shore A/D, Mohs, Ra/Rz | Many are nominal designations, test scales, or empirical indices rather than linearly convertible units; retain the governing standard and test method |

The table is a coverage checklist. A symbol appearing here is not permission to add it as an unrestricted parser alias. The canonical registry must define its meaning, prefix policy, context, and quantity kind.

## 4. Nonlinear, contextual, and designation-only forms

These categories must not be forced into a simple scale-factor conversion:

- **Affine points:** °C, °F, and °R absolute temperature. Interval units use zero offset. The project's Δ marker is metadata/notation for an interval.
- **Logarithmic levels:** dB SPL, dB intensity, and related levels require a declared reference quantity and logarithmic model.
- **Reference-condition quantities:** SCFM, standard/normal cubic metres, gas density at standard conditions, and similar forms require explicit reference temperature and pressure.
- **Fluid-column pressure:** mmH₂O, inH₂O, and ftH₂O depend on the adopted water-density and gravity convention. Preserve the standard/convention.
- **Empirical process scales:** Saybolt seconds, Engler, API gravity, Baumé, and Brix require their defined test or reference conditions.
- **Material test scales:** Rockwell, Brinell, Vickers, Knoop, Shore, and Mohs values are method-dependent; do not implement a universal linear conversion between scales.
- **Nominal/manufacturing designations:** NPS, DN, pipe schedule, AWG/SWG, sheet-metal gauge, drill number/letter sizes, thread series, and gear DP/module require their controlling dimensional standard or lookup table.
- **Composition ratios:** ppm, ppb, percent concentration, normality, and specific gravity need an explicit basis or definition.
- **Reference modes:** gauge/absolute/differential pressure, RMS/peak amplitude, and dry-air/moist-air basis are metadata about the measured quantity, not interchangeable unit symbols.

## 5. Source map

| Authority | Source | Inventory role |
|---|---|---|
| BIPM | [The International System of Units (SI Brochure), 9th ed., version 4.01 (June 2026)](https://www.bipm.org/en/si-brochure-9) | SI base/derived units, prefixes, non-SI unit status, symbol and quantity conventions |
| NIST | [SP 811 Appendix B.8](https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8) and [B.9 by kind of quantity](https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9) | Broad non-SI/customary inventory, conversion factors, and quantity-family audit checklist |
| ISO/IEC | [ISO/TC 12 catalogue for quantities and units](https://www.iso.org/committee/46202/x/catalogue/); [ISO 80000-1:2022 General](https://www.iso.org/standard/76921.html); [Part 3 Space and time](https://www.iso.org/standard/64974.html); [Part 4 Mechanics](https://www.iso.org/standard/64975.html); [Part 5 Thermodynamics](https://www.iso.org/standard/64976.html); [IEC 80000-6:2022 Electromagnetism](https://www.iso.org/standard/77846.html); [Part 7 Light and radiation](https://www.iso.org/standard/64977.html); [Part 8 Acoustics](https://www.iso.org/standard/64978.html); [Part 9 Physical chemistry and molecular physics](https://www.iso.org/standard/64979.html); [Part 10 Atomic and nuclear physics](https://www.iso.org/standard/64980.html); [Part 11 Characteristic numbers](https://www.iso.org/standard/64982.html); [Part 12 Condensed matter physics](https://www.iso.org/standard/63480.html) | Quantity names, symbols, definitions, and unit conventions across scientific/engineering domains; check amendments and current work items in the catalogue |
| IEC | IEC 80000-13:2025 Information science and technology; IEC/DIS 80000-15 Logarithmic and related quantities (under development) | Digital/information quantities and future logarithmic-quantity conventions; do not treat a draft as a published normative standard |
| ASME | [Y14.5-2018 (R2024) Dimensioning and Tolerancing](https://www.asme.org/codes-standards/find-codes-standards/dimensioning-and-tolerancing) and [B36.10M-2018 pipe dimensions](https://www.asme.org/codes-standards/find-codes-standards/b36-10m-welded-seamless-wrought-steel-pipe) | Drawing/designation systems and nominal pipe dimensions |
| ASTM | [E18-25 Rockwell](https://store.astm.org/standards/e18), [E10-23 Brinell](https://store.astm.org/e0010-23.html), [E384-22 microindentation](https://store.astm.org/e0384-22.html), [D2240-15(2021) durometer](https://store.astm.org/d2240-15r21.html) | Material hardness test scales and their method-dependent meanings |

The ISO/IEC 80000 series has parts and amendments with different publication dates; some parts are under revision and new parts are under development. Check the live catalogue before implementing a specialist family. This matrix does not replace access to the normative text. Standards and handbooks are authoritative references, not permission to reproduce protected tables.

## 6. Implementation audit checklist

For each unit or designation added to the repository:

- [ ] Canonical name, symbol, and accepted aliases are explicit.
- [ ] Dimension vector and quantity kind are independently verified.
- [ ] Linear scale, affine offset, logarithmic reference, context, or lookup model is explicit.
- [ ] Prefix policy is sourced and unit-specific.
- [ ] Ambiguous customary spellings have dimension/context hints (for example lbm versus lbf).
- [ ] Picker, sampler, factor-label, and parser roles are explicit; algebraic convertibility alone does not make a form selectable.
- [ ] Source, edition/version, and any reference condition are recorded.
- [ ] Status is marked preferred, accepted, legacy, obsolete, contextual, or designation-only.
- [ ] Round-trip, cross-system, invalid-alias, quantity-kind, and dimensional rejection tests exist.
- [ ] No topic equation embeds a unit conversion factor that belongs in the shared registry.

## 7. Coverage status

This document defines the inventory target. It does not claim that every family above is already registered or selectable. Implementation status must be established by comparing the inventory against the canonical unit registry and its tests; missing families should become explicit, source-backed work items rather than being inferred from a passing subset of tests.
