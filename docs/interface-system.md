# iOS interface system

## Platform target

The current interface target is a close reproduction of Apple's iOS visual and interaction language. This is a temporary platform baseline; BSME Reviewer's distinct product identity is intentionally deferred until the reproduction is complete. Do not dilute the target into a generic rounded-card web design.

## Navigation and layout

- Use an iOS navigation bar with a compact title, translucent material, and a subtle separator. Keep the primary navigation hierarchy shallow. Toolbar utilities use compact icon-only controls with accessible names rather than web-style text pills.
- On desktop and tablet, adapt the iPad split-view model: a persistent navigation/sidebar column and a content detail area.
- On iPhone-width layouts, present the sidebar as a full-screen navigation surface with safe-area insets, its own title row, and an explicit close action. Do not use a narrow desktop drawer floating over the phone.
- Respect `env(safe-area-inset-*)` and dynamic viewport height. Keep the main content scrollable without creating horizontal page overflow.
- Use large-title hierarchy for primary activity landing screens and compact titles for nested content.

## Typography and surfaces

- Use the system UI font stack, preferring Apple's system fonts where available: `-apple-system`, `BlinkMacSystemFont`, and `system-ui`.
- Use iOS grouped backgrounds and inset grouped surfaces. Use native separator weights, restrained shadows, and the platform's standard corner geometry rather than applying one radius to every element.
- Use consistent label tiers: primary label, secondary label, tertiary label, and placeholder. Keep dense engineering data readable without turning every value into a card.
- Navigation bars, grouped lists, settings rows, sheets, menus, alerts, and form controls should follow iOS proportions and spacing.

## Controls and interaction

- Study Modes are independent multi-select choices, not tabs. Present them as the compact grouped mode chips shown in the user reference (one full-width row per mode inside a single inset group), with immediate selected state and a trailing checkmark. Do not replace this pattern with a switch control or a separate session-builder panel.
- Curriculum selection uses iOS list checkmarks, disclosure controls, and indeterminate parent state. Topic and MCQ leaves share one hierarchy while retaining their typed identity.
- Use native iOS segmented-control proportions, picker rows, text fields, sliders, buttons, and touch feedback where those controls are appropriate.
- Primary actions use the shared accent. Destructive actions use the semantic destructive color, not the shared accent.
- Provide visible pressed, selected, disabled, focus, and error states. Interactive targets should be at least 44 points high where practical.
- Use short, purposeful transitions and honor `prefers-reduced-motion`. Do not animate state changes in ways that delay or obscure the result.

## Color and source of truth

- The app-wide accent is derived at runtime from the exact maximum-mastery endpoint: `getOklabMasteryColor(1)`.
- `theme_controller.js` owns the `--mastery-accent` CSS custom property. The iOS blue semantic tokens and accent surfaces reference this property; do not duplicate a hex or RGB value in CSS, JavaScript, or component code.
- The accent is theme-independent. Light and dark appearances must use the same maximum-mastery endpoint.
- Keep semantic success, warning, error, and destructive colors separate from the shared accent.
- Use perceptually uniform mastery colors for mastery values. Do not replace the mastery scale with the shared accent.

## Component coverage

The shared layer applies to navigation, sidebar and curriculum hierarchy, Study Mode selection rows, mastery rows, problem and solution surfaces, MCQ setup and question states, equation identification, unit conversion, reference tables, carousels, tooltips, dialogs, import/export feedback, and direct activity launch surfaces.

## Verification and boundaries

- The iOS layer owns platform-level tokens, typography, surfaces, controls, responsive navigation, and interaction feedback. Feature modules own domain-specific state and content.
- This is a presentation and interaction contract only. It must not change problem generation, engineering calculations, answer evaluation, learner-knowledge isolation, MCQ scoring, mastery semantics, or persistence ownership.
- Test both light and dark themes, desktop and mobile breakpoints, keyboard and touch interaction, safe-area behavior, and horizontal overflow. Automated browser assertions are necessary; visual acceptance requires actual desktop/mobile artifact inspection when that check is authorized.
