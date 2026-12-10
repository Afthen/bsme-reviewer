# Coupling models: assumptions, synthetic fixtures, and validity boundaries

## Purpose and status

The coupling topics are teaching models for selected nominal load paths. Their equations and ground-truth systems are independently checked for arithmetic consistency, but the topics are **not complete coupling-selection or design-code calculators**. A passing equation/ground-truth test does not establish that a selected material, allowable stress, application factor, geometry, or operating limit is suitable for a real installation.

The numerical inputs below are illustrative synthetic scenarios unless a source is explicitly identified. They must not be presented as manufacturer ratings, recommended design values, or code-compliant allowables.

## SI and US fixture contract

The coupling examples use two independent synthetic operating scenarios, not two unit-system projections of one physical fixture:

| Input | SI scenario | US scenario |
|---|---:|---:|
| Shaft speed | 1200 rpm | 1200 rpm |
| Input power | 20 kW | 25 hp |
| Service/design factor | 1.25 (illustrative) | 1.25 (illustrative) |

The input powers are not equivalent: 25 hp is approximately 18.64 kW, not 20 kW. Therefore normalized SI and US torque/design-torque values are expected to differ. The factor (K_s=1.25) is a synthetic teaching input; it is not tied to a named application class or a design-standard recommendation.

The flexible torsional-behavior leaf also uses independent synthetic stiffness values:

- SI: (25{,}000\;\mathrm{N\,m/rad}).
- US: (20{,}000\;\mathrm{lbf\,in/rad}).

These values are not unit-equivalent. Converting the SI value gives approximately (221{,}269\;\mathrm{lbf\,in/rad}), not (20{,}000\;\mathrm{lbf\,in/rad}). The values are hypothetical inputs, not sourced catalog data. The linear relation (T=k_{tc}\theta) is only a simplified teaching model; no product-specific linear operating envelope, temperature range, fatigue limit, or torque-angle curve is claimed.

## Leaf-model boundaries

### Rigid flange coupling

The current model covers nominal bolt-circle load sharing, bolt shear, annular hub torsion, nominal flange-junction shear, and shaft-key tangential load. It does not model bolt preload, joint separation, prying, bolt-group stiffness/load redistribution, fatigue, stress concentrations, material allowables, or a complete flange/shaft design standard.

### Rigid sleeve coupling

The current model covers nominal annular sleeve torsion and key load. It does not model interference fit, contact pressure, fretting, keyway stress concentration, fatigue, material allowables, or manufacturing tolerances.

### Flexible bushed-pin coupling

The current model covers nominal equal pin-load sharing, pin shear, cantilever bending, and projected bush bearing pressure. It does not model unequal load sharing from clearances/compliance, impact, pin/bush fatigue, bearing allowable pressure, lubrication, wear, or manufacturer operating limits.

### Flexible torsional behavior

The current model is a linear torsional spring with elastic-energy calculation. Its stiffness values are hypothetical synthetic inputs. No specific elastomer, coupling size, catalog stiffness, damping curve, temperature dependence, or allowable continuous/peak torque envelope is represented.

### Single Cardan joint

The kinematic leaf models the ideal single-Hooke-joint velocity relationship and its angular-speed variation. The JTEKT industrial drive-shaft engineering reference documents the ideal relation and its derivative (technical PDF, p. 12): https://documents-jtekt-prod.s3.amazonaws.com/filer_public/75/7c/757cc3f8-4721-4acb-8329-b4157e52468b/b2021ex_drive_shafts_for_steel_and_industrial_applications.pdf#page=12. This supports the ideal kinematic relation; it does not establish shaft-life, torque-capacity, lubrication, bearing, vibration, or permissible operating-angle ratings.

## Source status

- The JTEKT reference above supports the ideal Cardan kinematics only.
- The historical *Modern Engineering Practice* coupling reference provides a useful basic flange-coupling load-path description (bolt-circle force and keyed hub), but is not treated here as a contemporary design standard or as a source for material allowables: https://upload.wikimedia.org/wikipedia/commons/8/81/Modern_engineering_practice-_a_reference_library.._%28IA_modernengineerin11ameriala%29.pdf#page=182.
- Lovejoy's S-Flex product information describes the elastomeric sleeve as the torque-transmitting flexible element and its deformation under torsional shock/misalignment, but the cited page does not source the numeric stiffness values used in this topic: https://www.lovejoy-inc.com/products/s-flex-couplings/.

The repository still lacks a fully traceable intended textbook/standard source for the selected flange, sleeve, pin/bush, key, and allowable-stress design conventions, and a product-specific source for flexible torsional stiffness. Do not infer those values from the current synthetic fixtures.

## Verification contract

The independent arithmetic tests in `test/couplings_test.js` are retained. They verify the implemented nominal equations against separately written arithmetic; they do not validate the model assumptions or prove a real coupling is safe. The SI/US fixture test explicitly verifies that the two synthetic cases are not being treated as equivalent unit projections.
