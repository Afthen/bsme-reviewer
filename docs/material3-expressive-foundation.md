# Material 3 Expressive design foundation

This doc is the design token layer for the BSME Reviewer. It records the tokens and the seed colour. It does not change calculations, generation, or tests.

## 1. Principles

Material 3 Expressive uses bold colour, expressive type, larger shapes, and clear motion. The app should feel like a study tool that is easy to scan and use on phone and desktop. Reseam (reseam.app and the Reseam Manager app) sets the tone: a strong seed colour, clear surface layers, full-width mobile controls, and calm motion. Less is more.

## 2. Seed colour

The seed colour is indigo. Indigo signals precision and engineering and fits the BSME Reviewer.

## 3. Token layer

All tokens are CSS custom properties with the `md-sys-` prefix. Light and dark themes define the same roles. The tokens live in `styles/base.css`. They do not clash with existing app tokens such as `--bg` and `--primer-radius-md`.

### 3.1 Colour roles

Primary roles come from the indigo seed. Other roles use fixed values that keep WCAG AA contrast (4.5:1 for normal text) in both themes.

| Role | Light | Dark |
|---|---|---|
| `md-sys-color-primary` | `#4355b9` | `#b8c3ff` |
| `md-sys-color-on-primary` | `#ffffff` | `#0f1f6b` |
| `md-sys-color-primary-container` | `#dee0ff` | `#2c3e9c` |
| `md-sys-color-on-primary-container` | `#001159` | `#dee0ff` |
| `md-sys-color-surface` | `#fbf8ff` | `#121318` |
| `md-sys-color-on-surface` | `#1a1b21` | `#e4e1e9` |
| `md-sys-color-on-surface-variant` | `#5b5d72` | `#c6c5d6` |
| `md-sys-color-surface-container` | `#f0eef8` | `#1e1f25` |
| `md-sys-color-surface-container-high` | `#e7e4ef` | `#282930` |
| `md-sys-color-surface-container-highest` | `#dddbe6` | `#33343b` |
| `md-sys-color-outline` | `#77778b` | `#9090a4` |
| `md-sys-color-outline-variant` | `#c6c5d6` | `#464653` |
| `md-sys-color-success` | `#146c43` | `#8fd9b0` |
| `md-sys-color-success-container` | `#c6f0d8` | `#154c33` |
| `md-sys-color-error` | `#b3261e` | `#ff8a80` |
| `md-sys-color-on-error` | `#ffffff` | `#000000` |
| `md-sys-color-error-container` | `#f9dedd` | `#3d0000` |
| `md-sys-color-on-error-container` | `#410e0b` | `#ffdad4` |

### 3.2 Type scale

| Token | Size |
|---|---|
| `md-sys-typescale-title-large` | `22px` |
| `md-sys-typescale-title-medium` | `18px` |
| `md-sys-typescale-body-large` | `15px` |
| `md-sys-typescale-body-medium` | `13px` |
| `md-sys-typescale-label-large` | `12px` |
| `md-sys-typescale-label-small` | `11px` |

### 3.3 Shape

| Token | Radius |
|---|---|
| `md-sys-shape-small` | `4px` |
| `md-sys-shape-medium` | `12px` |
| `md-sys-shape-large` | `24px` |
| `md-sys-shape-full` | `9999px` |

### 3.4 Spacing

Base step is 4px. Steps: 4, 8, 12, 16, 20, 24, 28, 32 px. Tokens are `md-sys-spacing-1` through `md-sys-spacing-8`.

### 3.5 Motion

| Token | Value |
|---|---|
| `md-sys-motion-duration-short` | `100ms` |
| `md-sys-motion-duration-medium` | `250ms` |
| `md-sys-motion-duration-long` | `400ms` |
| `md-sys-motion-easing-standard` | `cubic-bezier(0.2, 0, 0, 1)` |
| `md-sys-motion-easing-emphasis` | `cubic-bezier(0.3, 0, 0.8, 0.15)` |
| `md-sys-motion-easing-deceleration` | `cubic-bezier(0.05, 0.7, 0.1, 1)` |

Reduced motion: when `prefers-reduced-motion: reduce` is set, all animations and transitions run at 0.01ms or are disabled.

## 4. Constraints

- Keep the existing theme control and its storage key `bsme.themeMode`. Modes remain `system`, `light`, `dark`.
- Keep `--mastery-accent` sourced at runtime from `getOklabMasteryColor(1)`.
- Keep WCAG AA contrast in both themes.
- Do not add a bundler, framework, or icon font.
- Do not touch `.github/workflows` or test files.

## 5. First application

The Study screen is the first screen that uses these tokens. Other screens keep their current look. The rollout to other screens is a later task.