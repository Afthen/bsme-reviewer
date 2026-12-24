/**
 * Flashcard carousel and formula-variable isolation interaction.
 * The canonical equation and algebra operations remain owned by the CAS layer.
 */
import { isolateVariable, type VariableDatabase } from "../cas/algebra.js";
import { casToTex } from "../cas/latex.js";
import type { VariableMetadata } from "../cas/algebra.js";

interface CarouselVariant {
  readonly baseFormula?: string;
  readonly canonicalTex?: string;
}

export interface CarouselRelation {
  readonly id?: string;
  readonly name?: string;
  readonly nodes?: readonly string[];
  readonly solvable?: readonly string[];
  readonly baseFormula?: string;
  readonly canonicalTex?: string;
  readonly variants?: Readonly<Record<string, CarouselVariant | undefined>>;
}

interface CarouselSystem {
  readonly sys?: string | null;
  readonly _u?: Readonly<Record<string, string | undefined>>;
}

let activeKeyDownHandler: ((event: KeyboardEvent) => void) | null = null;

/** Facade re-export preserves the established UI import boundary. */
export { attachTooltips } from "./tooltip_view.js";

export function openCarouselForVariable(
  varKey: string,
  relations: readonly CarouselRelation[] = [],
  varsDb: VariableDatabase = {},
  system: CarouselSystem = {},
  initialRelId: string | null = null
): void {
  const matchingRels = relations.filter(relation => relation.nodes?.includes(varKey));
  if (matchingRels.length === 0) return;

  const carouselModal = document.getElementById("view-carousel");
  if (!carouselModal) return;
  const modal: HTMLElement = carouselModal;

  modal.classList.add("active");

  let currentRelIdx = 0;
  if (initialRelId) {
    const index = matchingRels.findIndex(relation => relation.id === initialRelId);
    if (index >= 0) currentRelIdx = index;
  }

  let isolatedTarget: string | null = null;

  const varTitleEl = document.getElementById("c-var-title");
  const counterEl = document.getElementById("c-counter");
  const dimEl = document.getElementById("c-dimension");
  const formulaEl = document.getElementById("c-formula");
  const notesEl = document.getElementById("c-notes");
  const varsContainerEl = document.getElementById("c-vars-container");
  const prevBtn = document.getElementById("c-prev");
  const nextBtn = document.getElementById("c-next");
  const dotsEl = document.getElementById("c-dots");
  const backBtn = document.getElementById("btn-back-to-problem");

  function closeModal(): void {
    modal.classList.remove("active");
    if (activeKeyDownHandler) {
      document.removeEventListener("keydown", activeKeyDownHandler);
      activeKeyDownHandler = null;
    }
  }

  if (activeKeyDownHandler) {
    document.removeEventListener("keydown", activeKeyDownHandler);
  }

  activeKeyDownHandler = (event: KeyboardEvent): void => {
    if (event.key === "Escape") closeModal();
    if (event.key === "ArrowLeft") prevBtn?.click();
    if (event.key === "ArrowRight") nextBtn?.click();
  };
  document.addEventListener("keydown", activeKeyDownHandler);

  modal.onclick = (event: MouseEvent): void => {
    if (event.target === carouselModal) closeModal();
  };

  if (backBtn) backBtn.onclick = closeModal;

  function renderCard(): void {
    const relation = matchingRels[currentRelIdx];
    if (!relation) return;
    const meta: VariableMetadata = varsDb[varKey] ?? {};
    const allowableTargets = relation.solvable ?? relation.nodes ?? [];

    if (varTitleEl) {
      varTitleEl.innerHTML = `${meta.name || varKey} &nbsp;<span style="color: var(--accent-math)">$${meta.symbol || varKey}$</span>`;
    }

    if (counterEl) counterEl.textContent = `${currentRelIdx + 1} / ${matchingRels.length}`;

    if (dimEl) {
      const unit = system._u?.[varKey] || meta.unit || "";
      dimEl.textContent = `${meta.dimension || "Dimensionless"}${unit ? ` (${unit})` : ""}`;
    }

    if (notesEl) notesEl.textContent = relation.name || "";

    const activeVariant = system.sys ? relation.variants?.[system.sys] ?? null : null;
    const baseFormula = activeVariant?.baseFormula || relation.baseFormula || "";

    if (!isolatedTarget) {
      const canonicalTex = activeVariant?.canonicalTex || relation.canonicalTex || casToTex(baseFormula, varsDb);
      if (formulaEl) formulaEl.innerHTML = `$$${canonicalTex}$$`;
    } else {
      const isolated = isolateVariable(baseFormula, isolatedTarget, varsDb);
      const targetSymbol = varsDb[isolatedTarget]?.symbol || isolatedTarget;
      if (formulaEl) formulaEl.innerHTML = `$$${targetSymbol} = ${casToTex(isolated.isolatedRhs, varsDb)}$$`;
    }

    if (varsContainerEl) {
      varsContainerEl.innerHTML = allowableTargets.map(targetVar => {
        const targetMeta = varsDb[targetVar] ?? {};
        const isActive = targetVar === isolatedTarget;
        return `<button class="var-pill ${isActive ? "active" : ""}" data-target="${targetVar}">$${targetMeta.symbol || targetVar}$</button>`;
      }).join(" ");

      varsContainerEl.querySelectorAll<HTMLButtonElement>(".var-pill").forEach(button => {
        button.addEventListener("click", () => {
          const target = button.dataset.target;
          if (!target) return;
          isolatedTarget = isolatedTarget === target ? null : target;
          renderCard();
        });
      });
    }

    if (dotsEl) {
      dotsEl.innerHTML = matchingRels.map((_, index) =>
        `<span class="dot ${index === currentRelIdx ? "active" : ""}"></span>`
      ).join("");
    }

    window.renderMathInElement?.(modal, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false }
      ],
      throwOnError: false
    });
  }

  if (prevBtn) {
    prevBtn.onclick = (): void => {
      currentRelIdx = (currentRelIdx - 1 + matchingRels.length) % matchingRels.length;
      isolatedTarget = null;
      renderCard();
    };
  }

  if (nextBtn) {
    nextBtn.onclick = (): void => {
      currentRelIdx = (currentRelIdx + 1) % matchingRels.length;
      isolatedTarget = null;
      renderCard();
    };
  }

  renderCard();
}
