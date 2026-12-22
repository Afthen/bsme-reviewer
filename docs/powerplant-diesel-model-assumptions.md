# Powerplant Diesel model assumptions and evidence boundary

**Status:** current source contract for the three Diesel teaching topics.  
**Evidence class:** deterministic model consistency and independent textbook oracle; not empirical engine validation.

## Model classification

| Topic | Classification | Meaning |
|---|---|---|
| Ideal Diesel cycle | Idealized teaching model | Air-standard cycle with constant specific heats and sampled compression/cutoff ratios. |
| Diesel engine performance | Synthetic teaching model | Internally consistent brake/indicated/friction power, fuel-energy, efficiency, and generator-output exercises. |
| Diesel heat balance | Synthetic teaching model | Internally consistent fuel-energy partitions and cooling-water heat-transfer exercises. |

None of these generated topics is an empirical engine model. Their sampled values must not be presented as measured, typical, certified, or representative performance data.

## Ideal air-standard Diesel cycle

The generated model fixes k = 1.4, cp = 1.0062 kJ/(kg K), cv = 0.7186 kJ/(kg K), and T1 = 300 K. Compression and cutoff ratios are sampled from finite exercise sets. These are explicit constant-property assumptions, not a claim that air properties remain constant over a real engine's temperature range.

The independent numerical oracle uses Çengel and Boles, *Thermodynamics: An Engineering Approach*, 5th edition (2006), Chapter 9, Problem 9-50E (constant-room-temperature-specific-heat variant), printed page 542. Its customary-unit case uses cp = 0.240, cv = 0.171 Btu/(lbm degree R), k = 1.4, T1 = 540 degree R, compression ratio 18.2, and T3 = 3000 degree R. The oracle independently reconstructs states and heat/work values; it does not use the generator's sampled state. This worked example supports an independent check, but does not make the generated SI constants empirical property data.

## Diesel engine performance

The generator samples brake power from 1000–3000 kW, mechanical efficiency from 0.82–0.90, heating value from 42,000–45,000 kJ/kg, brake thermal efficiency from 0.35–0.42, and generator efficiency from 0.92–0.96.

These are synthetic scenario inputs. The system derives indicated power, friction power, fuel-energy rate, fuel mass flow, indicated thermal efficiency, BSFC, ISFC, and electrical output so the exercise is internally consistent. No cited engine test, fuel certificate, manufacturer map, or operating-condition dataset establishes these sampled ranges as representative. Do not use them for real equipment selection or performance prediction.

## Diesel heat balance

The heat-balance generator samples fuel-energy input and percentage allocations for indicated power, cooling water, and exhaust; the residual radiation/unaccounted fraction closes the total to 100%. It uses a constant water specific heat of 4.187 kJ/(kg K) and a sampled cooling-water temperature rise to derive mass flow.

The fractions and operating point are synthetic teaching inputs, not a measured test result. Physical checks establish nonnegative partitioning, percentage closure, and consistency of Qcw = mcw cp,w deltaT; they do not establish empirical validity.

## Verification boundary

The Powerplant regression suite includes independent Diesel-cycle numerical reconstruction, engine power/fuel-energy/efficiency closure, heat-partition and cooling-water closure, and unit-projection checks. These establish algebraic and physical consistency within the stated assumptions, not field accuracy or empirical calibration.

Future changes that claim representative performance must add traceable property/engine/fuel sources with operating conditions and an independently computed reference case. Do not tune model assumptions to fit a selected example or silently replace synthetic assumptions with empirical claims.
