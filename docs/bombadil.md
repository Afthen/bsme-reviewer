# Bombadil browser property tests

Run the Bombadil specs on Linux or in a Linux container with one command:

```bash
bash scripts/bombadil/run.sh
```

Requirements: Linux, Node 22, npm, and Chromium available to Bombadil. The script builds the app, installs `@antithesishq/bombadil@0.9.0`, starts the static server, and runs `bombadil/bsme-reviewer.spec.ts`.

Bombadil cannot run on Windows. Use GitHub Actions or a Linux workspace there.
