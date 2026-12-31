# Security playbook

## When it applies

Use this playbook when you change input handling, persistence, imports, external content, authentication, or anything that crosses a trust boundary.

## Checks to run

- `npm run verify:types`
- `npm run audit` if available for the changed path.
- Validate all untrusted inputs at runtime (TypeScript types are not runtime validation).
- Check for secrets or credentials in the diff before pushing.

## Words to use

- Say what was validated and how. Say "not checked" when a check was not run. Do not claim a security property without evidence.

## What must never happen

- Never commit secrets, credentials, tokens, or personal data.
- Never use `eval`, `new Function`, or runtime code generation for formulas or content.
- Never trust persisted data, browser input, imports, or external content without runtime validation.
- Never bypass a security or governance check to merge faster.
