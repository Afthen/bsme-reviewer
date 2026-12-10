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

## Source status and scope of evidence

The following references support the *nominal mechanics* and help identify the boundary of the current teaching models. They do not automatically supply the material allowables, service conditions, or safety factors needed for a real design.

- **Rigid flange coupling:** Robert L. Mott, Edward M. Vavrek, and Jyhwen Wang, *Machine Elements in Mechanical Design*, 6th ed. (Pearson, 2021 update), Chapter 11, §11-7 “Couplings,” p. 487, Eqs. 11-20 and 11-21. The text derives bolt-circle force from torque and radius, then nominal bolt shear. Publisher metadata: https://www.pearson.com/en-us/subject-catalog/p/Mott-Machine-Elements-in-Mechanical-Design-6th-Edition/P200000001541/9780137561452. A source copy containing the equation is available at https://ftp.idu.ac.id/wp-content/uploads/ebook/tdg/DESIGN%20SISTEM%20DAYA%20GERAK/Machine%20Elements%20in%20Mechanical%20Design.pdf#page=503.
- **Sleeve/muff, flange, and bushed-pin couplings:** R.S. Khurmi and J.K. Gupta, *A Textbook of Machine Design* (S.I. Units), 14th edition / first multicolour edition (2005), Chapter 13 “Keys and Coupling”: §13.14, pp. 480–481 (sleeve treated as a hollow shaft; key shear/crushing); §13.17, pp. 486–488 (flange hub, key, flange-junction shear, and bolt-group torque); §13.19, pp. 499–500 (bush projected bearing load, pin shear, and cantilever bending). The title/edition and section text are available at https://elibrary.gssss.co.in/ebooks/a-textbook-of-machine-design/download/4e6a553d#page=501. These are textbook nominal-design procedures and illustrative values, not a substitute for selecting material allowables and application-specific limits.
- **Bushed-pin load path:** the Khurmi & Gupta §13.19 discussion explicitly models the bush as a projected bearing area and the pin portion as a cantilever under distributed bush load. NPTEL, *Design of Machine Elements*, Module 5, §5.2.2.2F, independently describes the bush load as a distributed load producing pin bending: https://archive.nptel.ac.in/content/storage2/courses/112105125/pdf/module-5%20lesson-2.pdf#page=8.
- **Service-factor selection:** AGMA 922-A96, *Load Classification and Service Factors for Flexible Couplings*, is an information sheet for classifying application loads and suggested service factors; its scope explicitly says applicability is to standard couplings defined by AGMA 510.03 and directs specific applications to manufacturer recommendations. It was reaffirmed April 14, 2025. It does not justify a universal (K_s=1.25): https://members.agma.org/ItemDetail?Category=STANDARDS&iProductCode=922_A96.
- **Manufacturer selection context:** Lovejoy, *S-Flex Endurance Couplings Catalog*, Rev. C (2026), pp. SF-6–SF-9, requires driver power/speed, shaft sizes/keyways, application/equipment description, and environment; it calculates design torque from nominal torque multiplied by an application service factor, then checks sleeve material, rated torque, and maximum RPM. Its application-factor chart varies with application and driver type. The cited sections list torque/rpm, temperature, misalignment, and torsional wind-up data but do not provide the numeric torsional stiffness used by this topic. Catalog: https://www.lovejoy-inc.com/wp-content/uploads/2026/02/11181-S-Flex-Catalog-Rev-C-2-2026.pdf.
- **Single Cardan joint:** the JTEKT industrial drive-shaft engineering reference above supports the ideal kinematic relation and derivative only; it does not establish shaft-life, torque-capacity, lubrication, bearing, vibration, or permissible operating-angle ratings.

### What remains unsourced

The references now identify the nominal textbook equations and load paths. The repository still does not have a traceable governing material specification/allowable for the current flange, sleeve, key, pin, or bush inputs; a justified application category for the synthetic (K_s); or a specific flexible-coupling product/size/material whose catalog data could replace the hypothetical torsional stiffness. Do not copy example allowables or empirical proportions into the model as universal limits. The current stiffness values remain explicitly hypothetical rather than being retrofitted to an unrelated catalog product.

## Verification contract

The independent arithmetic tests in `test/couplings_test.js` are retained. They verify the implemented nominal equations against separately written arithmetic; they do not validate the model assumptions or prove a real coupling is safe. The SI/US fixture test explicitly verifies that the two synthetic cases are not being treated as equivalent unit projections.
