# Interface System

## Current design target

The current interface target is a close reproduction of Apple's iOS visual and interaction language. This is intentionally a temporary platform baseline; the BSME Reviewer product identity is deferred until the iOS reproduction is complete.

## Source of truth

- `styles/ios.css` is the final, app-wide presentation layer and is loaded after the feature stylesheets.
- Existing feature styles continue to own domain-specific layout and state semantics. The iOS layer owns platform-level tokens, typography, surfaces, controls, and interaction feedback.
- Existing theme state remains authoritative. The same component contract must render correctly in both light and dark appearances. `--mastery-accent` is set by the theme controller from the canonical maximum-mastery endpoint and is theme-independent.

## Platform rules

- Use the system UI font stack so Apple platforms resolve to San Francisco; use the browser's system fallback elsewhere.
- Use iOS semantic colors and grouped backgrounds. The shared accent is derived at runtime from `getOklabMasteryColor(1)`; never duplicate its value in CSS or feature code. Preserve semantic success, warning, and destructive colors.
- Use native iOS control proportions, radii, separators, selection treatments, and touch feedback.
- Use translucent material only for navigation and transient overlays; content surfaces remain legible and appropriately opaque.
- Respect device safe areas, touch targets, keyboard focus, forced colors, and reduced-motion preferences.
- Desktop layouts should adapt the iPad/sidebar model rather than imitate a narrow phone viewport.

## Component coverage

The shared layer applies to navigation, sidebar and topic hierarchy, study mode selection, mastery rows, problem and solution surfaces, MCQ setup and question states, equation identification, unit conversion, reference tables, carousels, tooltips, dialogs, and import/export feedback.

## Invariants

This is a presentation and interaction contract only. It must not change problem generation, engineering calculations, answer evaluation, learner-knowledge isolation, MCQ scoring, mastery semantics, or persistence ownership. Feature-specific UI may add structure when required, but it must use the shared platform tokens and component language.

## Verification

Visual changes require real-app desktop and mobile browser inspection. Verify representative normal, selected, disabled, error, success, modal, and navigation states. Confirm that existing tests and full audit remain green; a CSS-only diff is not considered visually accepted without screenshot inspection.
