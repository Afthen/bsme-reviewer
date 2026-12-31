# Physical domain playbook

## When it applies

Use this playbook when you change units, formulas, dimensional analysis, solver admission, physical constraints, or any engineering calculation.

## Checks to run

- `npm run verify:types`
- The physical constraints and unit tests for the changed path.
- Verify dimensional analysis and quantity-kind semantics still hold.
- Verify independently computed numerical ground truth where applicable.

## Words to use

- Say "verified against" when you compared to an independent oracle. Say "not verified" when you did not.

## What must never happen

- Never use `eval`, `new Function`, regex formula rewriting, or runtime CAS dependencies.
- Never silently change a physical constant, unit conversion, or constraint.
- Never drop dimensional or domain validation to make a calculation pass.
- Never present a model result as a proof about production code.
