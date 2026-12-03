# Water and steam properties

The Powerplant Design Rankine-cycle topic uses the pinned IAPWS-IF97 implementation vendored under `src/vendor/iapws-if97/`. The upstream code is kept intact; project code must use the normalized boundary in `src/core/steam_properties/` rather than importing vendor symbols directly.

## Pinned upstream artifact

- Package: `iapws-if97` 2.8.0
- Repository: https://github.com/jltonghui/iapws-if97
- Tag: `v2.8.0`
- Commit: `6df97fe5536d4ec3356b162988b0a6d70afcfdd7`
- npm archive: https://registry.npmjs.org/iapws-if97/-/iapws-if97-2.8.0.tgz
- Published SHA-512 integrity: `sha512-QrxE4ruLSWUvr1pWpGTvhVASo6psLaEXWOJKxJrV7DOOIJidQEnnB2F/hoevFhmGwZ0zSKIMwbYSoeoq9BRFtg==`
- License: MIT; the upstream license is retained beside the vendored distribution.

The archive digest was compared to the npm registry integrity metadata by GitHub Actions before the vendor files were committed. The packaged ESM entry point, declarations, and MIT license were inspected in the same archive.

## Project adapter boundary

`querySteamState()` accepts the supported independently known pairs `PT`, `PH`, `PS`, `Px`, and `Tx`. All inputs and returned values use the upstream SI engineering units:

- Pressure: MPa
- Temperature: K
- Specific volume: m³/kg
- Enthalpy and internal energy: kJ/kg
- Entropy: kJ/(kg·K)
- Vapor quality: dimensionless vapor mass fraction, 0–1

Every result contains one region/phase classification and coherent thermodynamic fields. Saturation liquid/vapor endpoints are included only when the state is on the saturation line. Vendor exceptions are converted into a project-owned error code; unsupported query pairs and malformed inputs fail explicitly.

Do not introduce generic conversions into the property service. SI/US output is handled by `projectTopicSystem()` at the topic representation boundary.

## Current Rankine operating envelope

The first cycle increment is intentionally narrower than the full IF97 formulation. It generates a subcritical, superheated simple Rankine cycle:

- Condenser pressure: 0.001–0.02 MPa.
- Boiler pressure: 2–10 MPa.
- Boiler outlet temperature: 673.15–773.15 K (400–500 °C).
- State 1: saturated liquid at condenser pressure.
- State 2: ideal isentropic pump outlet at boiler pressure (`s₂ = s₁`).
- State 3: superheated boiler outlet at boiler pressure.
- State 4: ideal isentropic turbine outlet at condenser pressure (`s₄ = s₃`), within the two-phase region.

The selected envelope keeps the cycle's superheated boiler outlet within Region 2 and the exhaust within Region 4. It avoids relying on unverified Region 3 saturation-boundary functions and excludes the critical neighborhood. The general property adapter can identify other IF97 regions, but the Rankine generator rejects operating points outside this tested cycle envelope. It does not extrapolate.

## Physical balances

Specific quantities are computed from the four IF97 state enthalpies:

- Pump input: `w_p = h₂ − h₁`
- Boiler heat input: `q_in = h₃ − h₂`
- Turbine output: `w_t = h₃ − h₄`
- Condenser rejection: `q_out = h₄ − h₁`
- Net cycle work: `w_net = w_t − w_p`
- Thermal efficiency: `η_th = w_net / q_in`

The generator independently checks both isentropic constraints and the overall energy closure `q_in = w_net + q_out`. It does not call the algebra solver to generate its own answer. The incompressible `v_f Δp` pump approximation is not silently substituted.

## Normative references

- IAPWS, R7-97(2012), Industrial Formulation 1997: https://iapws.org/technical-guidance/release/IF97-Rev
- IAPWS, SR3-03(2014), Region 3 backward equations: https://iapws.org/documents/release/Supp-Tphs3-2014
- IAPWS, SR4-04(2014), Region 3 and wet-steam backward functions: https://iapws.org/documents/release/Supp-phs3-2014
- IAPWS, SR5-05(2016), Region 3 v(p,T) backward equation: https://iapws.org/documents/release/Supp-VPT3-2016

The upstream package's own verification corpus is supporting evidence. Official IAPWS releases and their printed verification tables remain the normative numerical reference.
