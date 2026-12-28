import { always } from "@antithesishq/bombadil";
import { extract } from "@antithesishq/bombadil/browser";

// Keep Bombadil's general browser diagnostics and semantic action generators.
// The test runs in an isolated, disposable browser context against the real
// static application served from the exact PR checkout.
export * from "@antithesishq/bombadil/browser/defaults";

const documentTitle = extract(state => state.document.title ?? "");
const hasMainLandmark = extract(
  state => state.document.querySelector("main") !== null
);
const hasWorkspaceNavigation = extract(
  state => state.document.querySelector('nav[aria-label="Workspace navigation"]') !== null
);

export const retainsApplicationTitle = always(
  () => documentTitle.current === "Engineering Reviewer & Graph Solver"
);

export const retainsMainLandmark = always(
  () => hasMainLandmark.current
);

export const retainsWorkspaceNavigation = always(
  () => hasWorkspaceNavigation.current
);
