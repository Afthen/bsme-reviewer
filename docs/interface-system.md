# GitHub interface system

## Platform target

The app-wide visual and interaction target is GitHub.com product UI, implemented through the current Primer Product UI patterns. This is a close reproduction of GitHub's interface language, not a generic "GitHub-themed" reskin. Do not invent a separate BSME visual identity until the GitHub reproduction is coherent.

Official references:
- [Primer Product UI](https://primer.style/product/)
- [Foundations](https://primer.style/product/getting-started/foundations/)
- [Color](https://primer.style/product/getting-started/foundations/color/)
- [Typography](https://primer.style/product/getting-started/foundations/typography/)
- [Layout](https://primer.style/product/getting-started/foundations/layout/)
- [Responsive behavior](https://primer.style/product/getting-started/foundations/responsive/)
- [Components](https://primer.style/product/components/)
- [ActionList](https://primer.style/product/components/action-list/guidelines/)
- [PageHeader](https://primer.style/product/components/page-header/guidelines/)
- [NavList](https://primer.style/product/components/nav-list/guidelines/)
- [UnderlineNav](https://primer.style/product/components/underline-nav/guidelines/)
- [TreeView](https://primer.style/product/components/tree-view/guidelines/)
- [Breadcrumbs](https://primer.style/product/components/breadcrumbs/guidelines/)
- [BlankSlate](https://primer.style/product/components/blank-slate/guidelines/)

The app is a static ES-module application. Implement the necessary Primer semantic tokens and component patterns in the existing CSS architecture; do not add a React runtime or an unnecessary framework dependency just to copy the UI. The legacy `@primer/css` repository is in KTLO mode; prefer the current Primer Product UI guidance.

## App shell and navigation

- Use GitHub's dark global app header, compact navigation controls, clear app identity, and a consistent content/context hierarchy. The moon/theme-toggle control is intentionally absent; the theme controller still resolves the system preference and applies any previously saved theme mode.
- Use PageHeader title/description hierarchy with Breadcrumbs on activity surfaces. The sidebar uses a functional NavList for Study, Curriculum, and Data; do not substitute decorative tabs.
- Mobile navigation should behave like GitHub's responsive drawer: a compact overlay panel with an unobscured page context, not a full-screen sheet.
- Keep the curriculum sidebar wide enough for useful taxonomy context, and wrap long subject/category/topic/bank labels rather than hiding them behind ellipses. The mobile drawer remains bounded by the viewport and must not create horizontal page overflow.
- Keep the app's existing information architecture. Do not add decorative tabs, search fields, repo controls, or other features that have no real behavior.
- Main content should use GitHub canvas surfaces and a readable content width. Avoid empty oversized cards and excessive nested panels.

## Foundations

- Use Primer semantic color roles: canvas default/muted/inset, foreground default/muted/subtle, border default/muted/emphasis, accent, success, attention, danger, and neutral.
- Light and dark themes must use the corresponding Primer-like palette. The global app header remains GitHub's dark charcoal treatment.
- The shared accent is sourced at runtime from the exact maximum-mastery endpoint, `getOklabMasteryColor(1)`, as explicitly requested. `theme_controller.js` owns `--mastery-accent`; the Primer accent role references it. Do not duplicate its color in CSS, JavaScript, or component code.
- Semantic success, attention, danger, and destructive colors remain distinct from the shared accent.
- Use GitHub's system typography stack: `-apple-system`, `BlinkMacSystemFont`, `"Segoe UI"`, Helvetica, Arial, sans-serif. Body text is compact and information-dense; headings follow PageHeader hierarchy.
- Use a 4px-based spacing scale, compact 6px control/panel geometry, restrained shadows, and clear one-pixel separators. Avoid frosted glass, oversized radii, and unnecessary card-on-card nesting.

## Components and interaction

- Buttons follow Primer hierarchy: neutral default, green primary for decisive actions, danger for destructive actions, and icon-only toolbar utilities with accessible names.
- Use a Primer checkbox ActionList for independently selectable activity types, BlankSlate for genuinely empty states, UnderlineNav for the exclusive MCQ Study/Exam view choice, and TreeView semantics for the shared curriculum. The curriculum tree exposes checked/mixed/expanded states and Arrow, Home, End, and Space keyboard behavior.
- Use the local Octicons subset in `src/ui/octicons.js` as the single icon source. Do not layer CSS-drawn duplicates or pseudo-element chevrons over hydrated Octicons; each disclosure renders exactly one Octicon. Its path data is sourced from the MIT-licensed `primer/octicons` project; no remote icon font or runtime CDN is required. Interface controls must have accessible names independent of their icons. Sidebar NavList icons use fixed 16px icon slots and are centered within each row.
- Inputs, selects, checkboxes, radios, sliders, segmented controls, badges, tokens/chips, tables, progress indicators, menus, dialogs, popovers, and feedback surfaces use consistent Primer geometry and states.
- Activity types remain independent multi-select choices and persist immediately. Label the selector **Activities**, not Study Modes: Problem Generation, MCQ Review, Equation Identification, and Unit Conversion are activity types, not mutually exclusive study modes. Explain that the selection applies to the next session; selecting an activity does not launch it. Labels remain on one line; chips may wrap as whole controls.
- The main Study Launcher begins with a persistent Study/Test segmented selector before its activity list. It is a launch preference, independent from the sidebar's activity-type multi-select and the Curriculum selection. Each choice exposes its selected state accessibly; changing it does not change either independent selection.
- The Study first view shows the current study target, mastery state (summary plus per-topic state and trend), and one clear next action. Session flow details and recent sessions are collapsed `<details>` panels. Session start states the goal and expected length (default 10 questions, a plain default) and offers a labeled **Change topic scope** control before the single start control. Primary mobile controls span the width with at least a 44px target; panels stack vertically and DOM order matches visual order (see [Learning UX flows](learning-ux-flows.md), evidence E1, E9, E10, E11, E12).
- Study mode shows all selected activity types. Test mode shows only selected Problem Generation and MCQ Review; hidden Equation Identification and Unit Conversion selections remain intact and reappear when Study mode is restored.
- Activity rows contain descriptions and selection controls, not question-count or timer settings. One primary launch CTA sits at the bottom of the launcher and is labeled **Start Study session** or **Start Test session** to match the selected launch mode. A session-level **Questions per session** control is always visible for both launch modes, independent of MCQ selection. Test alone exposes one optional **Total Test time limit** control; Study has no timer control. Keep both controls keyboard/touch accessible, labeled, compact, and responsive.
- The planner distributes the finite quota deterministically and fairly across selected activity/topic/bank lanes. MCQ items are bank-scoped and counted individually; an exhausted MCQ pool redistributes remaining mixed-session capacity to other selected activities. The session bar shows question progress, and only Test shows its whole-session countdown. Interrupted work resumes automatically from the persisted immutable plan; no resume-confirmation interstitial is inserted.
- Curriculum selection is a shared hierarchy containing generated-problem topic leaves and MCQ-bank leaves. MCQ leaves use the same student-facing topic row, percentage, and progress-bar presentation as generated-topic leaves; the evidence source remains type-specific. Parent selection and indeterminate state cover both leaf types; previously imported legacy banks remain removable there, while new uploads are not exposed to students.
- The shared curriculum is a typed projection over independent authoritative registries. Do not merge topic IDs, MCQ bank IDs, question content, scoring, or mastery ledgers.
- Project each MCQ bank's manifest denominator and ledger evidence whether or not it is selected. A populated bank with no attempts displays **Not assessed · 0/n**. Preserve the deterministic low-to-high mastery order, but never let checkbox selection or partial loading change its sort inputs; only a real mastery-ledger change may update the order.
- Provide visible hover, active, selected, disabled, focus, loading, success, warning, and error states. Preserve keyboard navigation, touch usability, accessible labels, and reduced-motion behavior.

## Component coverage

The shared layer applies consistently to the app header, sidebar/NavList, PageHeaders and Breadcrumbs, Study Mode checkbox ActionList, curriculum TreeView, problem generator, solution steps, MCQ setup/study/exam/summary, equation identification, unit conversion, reference tables, carousels, tooltips, dialogs, import/export, and all direct activity launch surfaces.

Feature styles own domain-specific layout and content; the GitHub layer owns shared visual tokens, navigation, controls, surfaces, and interaction states.

## Verification and boundaries

- The GitHub layer is presentation-only. It must not change engineering calculations, problem generation, answer evaluation, learner-knowledge isolation, MCQ scoring, mastery semantics, or persistence ownership.
- Test light and dark themes, desktop and mobile navigation, keyboard and touch interaction, 320px minimum viewport, and horizontal overflow.
- Automated browser assertions and performance checks are required. The user waived manual screenshot inspection for this task; do not claim manual visual acceptance.
- Remove superseded platform styles, tokens, tests, and verification scripts. Do not maintain two competing design systems.
