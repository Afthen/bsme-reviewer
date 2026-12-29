import { convertUnitValue } from "../../cas/units/index.js";

interface TopicReferenceEntry {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly allowableShearStressPsi: number;
  readonly calculatedK: number;
  readonly standardK: number;
  readonly source?: string;
}

interface TopicReferencePanel {
  readonly element: HTMLDetailsElement;
  getSelectedApplicationId(): string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function formatNumber(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return "—";
  return Number.isInteger(value)
    ? value.toLocaleString("en-US")
    : value.toLocaleString("en-US", { maximumFractionDigits: digits });
}

function validEntry(entry: unknown): entry is TopicReferenceEntry {
  if (!isRecord(entry)) return false;
  return typeof entry.id === "string" && entry.id.length > 0 &&
    typeof entry.label === "string" && entry.label.length > 0 &&
    typeof entry.description === "string" &&
    typeof entry.allowableShearStressPsi === "number" && Number.isFinite(entry.allowableShearStressPsi) && entry.allowableShearStressPsi > 0 &&
    typeof entry.calculatedK === "number" && Number.isFinite(entry.calculatedK) && entry.calculatedK > 0 &&
    typeof entry.standardK === "number" && Number.isFinite(entry.standardK) && entry.standardK > 0 &&
    (entry.source === undefined || typeof entry.source === "string");
}

export function renderTopicReferencePanel(
  container: HTMLElement | null | undefined,
  referenceData: unknown,
  currentApplicationId: string | null = null
): TopicReferencePanel | null {
  if (!container || typeof document === "undefined") return null;
  if (!isRecord(referenceData)) {
    container.replaceChildren();
    return null;
  }

  const entries = Object.values(referenceData).filter(validEntry);
  if (entries.length === 0) {
    container.replaceChildren();
    return null;
  }

  const selectedEntry = entries.find(entry => entry.id === currentApplicationId) ?? entries[0];
  if (!selectedEntry) return null;
  let selectedId = selectedEntry.id;

  const details = document.createElement("details");
  details.className = "topic-reference-panel";
  details.open = false;

  const summary = document.createElement("summary");
  summary.className = "topic-reference-summary";
  summary.textContent = "Shaft application reference";
  details.appendChild(summary);

  const current = document.createElement("p");
  current.className = "topic-reference-current";
  current.textContent = `Current generated problem: ${selectedEntry.label}`;
  details.appendChild(current);

  const note = document.createElement("p");
  note.className = "topic-reference-note";
  note.textContent = "Select a row to inspect its reference values. This reference selection does not change the generated problem.";
  details.appendChild(note);

  const tableWrap = document.createElement("div");
  tableWrap.className = "topic-reference-table-wrap";
  const table = document.createElement("table");
  table.className = "topic-reference-table";
  table.setAttribute("aria-label", "Shaft application allowable shear stress reference");

  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  for (const label of ["Application", "Allowable shear stress Sₛ", "Calculated k", "Standard k", "Source"]) {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = label;
    headerRow.appendChild(cell);
  }
  thead.appendChild(headerRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  const selection = document.createElement("p");
  selection.className = "topic-reference-selection";
  selection.setAttribute("aria-live", "polite");

  const rows = new Map<string, HTMLTableRowElement>();
  const buttons = new Map<string, HTMLButtonElement>();

  const updateSelection = (id: string): void => {
    const entry = entries.find(item => item.id === id);
    if (!entry) return;
    selectedId = entry.id;
    for (const [rowId, row] of rows) {
      row.classList.toggle("is-selected", rowId === selectedId);
      buttons.get(rowId)?.setAttribute("aria-pressed", String(rowId === selectedId));
    }
    const stressMpa = convertUnitValue(entry.allowableShearStressPsi, "psi", "MPa");
    selection.textContent =
      `Selected reference: ${entry.label} — ${formatNumber(entry.allowableShearStressPsi, 0)} psi (${stressMpa.toFixed(2)} MPa); calculated k = ${formatNumber(entry.calculatedK)}; standard k = ${formatNumber(entry.standardK)}; source ${entry.source || "not specified"}.`;
  };

  for (const entry of entries) {
    const row = document.createElement("tr");
    row.dataset.applicationId = entry.id;

    const applicationCell = document.createElement("td");
    const selectButton = document.createElement("button");
    selectButton.type = "button";
    selectButton.className = "topic-reference-select";
    selectButton.dataset.applicationId = entry.id;
    selectButton.textContent = entry.label;
    selectButton.setAttribute("aria-pressed", "false");
    selectButton.addEventListener("click", () => updateSelection(entry.id));
    const description = document.createElement("span");
    description.className = "topic-reference-description";
    description.textContent = entry.description;
    applicationCell.append(selectButton, description);
    row.appendChild(applicationCell);

    const stressCell = document.createElement("td");
    const stressMpa = convertUnitValue(entry.allowableShearStressPsi, "psi", "MPa");
    stressCell.textContent = `${formatNumber(entry.allowableShearStressPsi, 0)} psi (${stressMpa.toFixed(2)} MPa)`;
    row.appendChild(stressCell);

    for (const value of [entry.calculatedK, entry.standardK, entry.source || "—"]) {
      const cell = document.createElement("td");
      cell.textContent = typeof value === "number" ? formatNumber(value) : value;
      row.appendChild(cell);
    }

    rows.set(entry.id, row);
    buttons.set(entry.id, selectButton);
    tbody.appendChild(row);
  }

  table.appendChild(tbody);
  tableWrap.appendChild(table);
  details.append(tableWrap, selection);
  container.replaceChildren(details);
  updateSelection(selectedId);

  return {
    element: details,
    getSelectedApplicationId: () => selectedId
  };
}
