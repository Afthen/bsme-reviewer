/**
 * app.js
 * Application Lifecycle & Multi-Tier Topic Orchestrator.
 */

import { TOPIC_MANIFEST, TOPIC_EQUATION_MANIFEST, loadEquationManifest, hasTopic, loadTopic, loadTopics } from "./src/topics/index.js";
import { MCQ_MANIFEST, hasMcqSet, loadMcqSets } from "./src/mcq/index.js";
import {
  listCustomManifests, loadCustomSet, saveCustomSetFromFile, deleteCustomSet
} from "./src/mcq/custom_store.js";
import { getSetsReviewSummary } from "./src/mcq/engine.js";
import { generateProblem } from "./src/core/problem_gen.js";
import { setupTreeDropdown } from "./src/ui/tree_dropdown.js";
import { pickWeakestTopic } from "./src/core/topic_mix.js";
import {
  loadMastery, configureMasteryModel, configureMasteryPool,
  buildEquationMaterialProjection, getDecayedMastery, getMasteryDetails,
  exportMasteryJSON, importMasteryJSON, parseMasteryPayload
} from "./src/mastery/index.js";
import { renderProblemView, PROBLEM_SESSION_CHANGED_EVENT } from "./src/ui/problem_view.js";
import {
  saveProblemSession, restoreProblemSession, clearProblemSession
} from "./src/core/problem_session.js";
import { renderMcqSets, getCurrentMcqSetId } from "./src/ui/mcq_view.js";
import { initSidebarView } from "./src/ui/sidebar_view.js";
import { updateMcqMasterySidebar } from "./src/ui/mcq_mastery_sidebar.js";
import { MASTERY_CHANGED_EVENT } from "./src/ui/mastery_events.js";
import {
  initTopicMasteryTree, updateTopicMasteryTree, openTopicMasteryTree
} from "./src/ui/topic_mastery_tree.js";

const SELECTED_TOPICS_KEY = "bsme.selectedTopicIds";
const SELECTED_MCQS_KEY = "bsme.selectedMcqIds";
const APP_MODE_KEY = "bsme.appMode";
const masteryFor = _topic => {
  const lookup = equation => getDecayedMastery(equation);
  lookup.details = equation => getMasteryDetails(equation);
  return lookup;
};
const topicMasteryDetailsFor = _topic => equation => getMasteryDetails(equation);
let equationManifest = TOPIC_EQUATION_MANIFEST;
let equationManifestPromise = null;
let masteryModelHasFullInventory = equationManifest.length > 0;
const observedTopicInventory = new Map();
let selectionMaterialManifest = [];

async function ensureEquationManifest() {
  if (equationManifest.length > 0) {
    configureMasteryModel(equationManifest);
    masteryModelHasFullInventory = true;
    return equationManifest;
  }
  if (!equationManifestPromise) {
    equationManifestPromise = loadEquationManifest().then(manifest => {
      equationManifest = manifest;
      configureMasteryModel(equationManifest);
      masteryModelHasFullInventory = true;
      updateTopicMasteryTree({
        manifest: TOPIC_MANIFEST,
        topics: equationManifest,
        selectedTopicIds,
        getMastery: equation => getMasteryDetails(equation)
      });
      return equationManifest;
    }).finally(() => {
      equationManifestPromise = null;
    });
  }
  return equationManifestPromise;
}

function openTopicMasteryTreeWithEquations() {
  openTopicMasteryTree();
  ensureEquationManifest().catch(error => {
    console.error("Could not load equation mastery inventory:", error);
  });
}

function loadSelectedTopicIds() {
  try {
    const raw = localStorage.getItem(SELECTED_TOPICS_KEY);
    if (raw === null) return [];
    const ids = JSON.parse(raw);
    if (Array.isArray(ids)) {
      return ids.filter(hasTopic);
    }
  } catch (_) { /* fallback to empty selection */ }
  return [];
}

function loadSelectedMcqIds() {
  try {
    const raw = localStorage.getItem(SELECTED_MCQS_KEY);
    if (raw) {
      const ids = JSON.parse(raw);
      if (Array.isArray(ids)) return ids;
    }
  } catch (_) {}
  return [];
}

function loadAppMode() {
  try {
    return localStorage.getItem(APP_MODE_KEY) === "mcq" ? "mcq" : "problems";
  } catch (_) {
    return "problems";
  }
}

let appMode = loadAppMode();
let selectedTopicIds = loadSelectedTopicIds();
let selectedMcqIds = loadSelectedMcqIds();
let customMcqManifests = [];
const liveMcqCounts = new Map();
let currentTopic = null;
let currentProblem = null;
let selectionSeq = 0;

export { TOPIC_MANIFEST, loadTopic };

async function getSelectedTopics() {
  const topics = await loadTopics(selectedTopicIds);
  for (const topic of topics) observedTopicInventory.set(topic.id, topic);

  if (!masteryModelHasFullInventory && observedTopicInventory.size > 0) {
    const observedProjection = buildEquationMaterialProjection(
      [...observedTopicInventory.values()]
    );
    configureMasteryModel(observedProjection.topics);
  }

  selectionMaterialManifest = buildEquationMaterialProjection(topics).topics;
  configureMasteryPool(topics);
  return topics;
}

function setMcqSelected(id, on) {
  if (on) {
    if (!selectedMcqIds.includes(id)) selectedMcqIds.push(id);
  } else {
    selectedMcqIds = selectedMcqIds.filter(x => x !== id);
  }
  try {
    localStorage.setItem(SELECTED_MCQS_KEY, JSON.stringify(selectedMcqIds));
  } catch (_) {}
}

function getAllMcqManifests() {
  return [...MCQ_MANIFEST, ...customMcqManifests];
}

async function getSelectedMcqSets() {
  const repoIds = selectedMcqIds.filter(hasMcqSet);
  const customIds = selectedMcqIds.filter(id => customMcqManifests.some(m => m.id === id));
  const [repoSets, customSets] = await Promise.all([
    loadMcqSets(repoIds),
    Promise.all(customIds.map(loadCustomSet))
  ]);
  return [...repoSets, ...customSets.filter(Boolean)];
}

function openDropdown() {
  document.getElementById("topic-dropdown-menu")?.classList.add("active");
  document.getElementById("topic-dropdown-toggle")?.classList.add("active");
}

function closeDropdown() {
  document.getElementById("topic-dropdown-menu")?.classList.remove("active");
  document.getElementById("topic-dropdown-toggle")?.classList.remove("active");
}

function initDropdownShell() {
  const container = document.getElementById("topic-dropdown-container");
  const toggleBtn = document.getElementById("topic-dropdown-toggle");
  const menu = document.getElementById("topic-dropdown-menu");
  if (!container || !toggleBtn || !menu) return;

  toggleBtn.addEventListener("click", () => {
    const isOpen = menu.classList.toggle("active");
    toggleBtn.classList.toggle("active", isOpen);
  });

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-opens-dropdown]")) return;
    if (!container.contains(e.target)) {
      closeDropdown();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeDropdown();
  });
}

function clearSelectionPrompt() {
  document.getElementById("selection-prompt")?.remove();
  document.getElementById("view-problem")?.classList.remove("is-empty");
}

function renderSelectionPrompt() {
  const view = document.getElementById("view-problem");
  if (!view) return;

  document.getElementById("selection-prompt")?.remove();
  const wrap = document.createElement("div");
  wrap.id = "selection-prompt";
  wrap.className = "selection-prompt";

  const heading = document.createElement("h2");
  heading.textContent = "No topics in review set";

  const body = document.createElement("p");
  body.textContent =
    "Open the checklist and tick every topic you want to review. Problems are " +
    "drawn from the whole set and target your weakest equations first — " +
    "ideal for board exam prep. Your selection is remembered between sessions.";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn";
  btn.textContent = "Choose topics & view mastery";
  btn.addEventListener("click", openTopicMasteryTreeWithEquations);

  wrap.append(heading, body, btn);
  view.classList.add("is-empty");
  view.prepend(wrap);
}

function renderTopicBadge(topic) {
  const view = document.getElementById("view-problem");
  if (!view) return;

  let badge = document.getElementById("topic-badge");
  if (!badge) {
    badge = document.createElement("div");
    badge.id = "topic-badge";
    badge.className = "topic-badge";
    view.prepend(badge);
  }

  const categoryPath = Array.isArray(topic.categoryPath) && topic.categoryPath.length
    ? topic.categoryPath
    : (topic.category ? [topic.category] : []);
  badge.textContent = categoryPath.length
    ? `${topic.subject} · ${categoryPath.join(" · ")}: ${topic.title}`
    : `${topic.subject}: ${topic.title}`;
}

function renderCurrentProblem() {
  if (!currentTopic || !currentProblem) return;
  renderProblemView(
    currentProblem,
    currentProblem.solverRelations || currentTopic.solverRelations,
    currentTopic.id,
    currentProblem.equations || currentTopic.equations
  );
  renderTopicBadge(currentTopic);
}

function renderMcqEmptyPrompt() {
  const view = document.getElementById("view-mcq");
  if (!view) return;
  view.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.id = "mcq-selection-prompt";
  wrap.className = "selection-prompt";

  const heading = document.createElement("h2");
  heading.textContent = "No quiz sets selected";

  const body = document.createElement("p");
  body.textContent =
    "Open the set checklist to tick curated quiz banks or upload your own .json / .zip reviewer.";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn";
  btn.textContent = "Choose quiz sets";
  btn.dataset.opensDropdown = "1";
  btn.addEventListener("click", openDropdown);

  wrap.append(heading, body, btn);
  view.classList.add("is-empty");
  view.appendChild(wrap);
}

async function refreshMcqMode() {
  const sets = await getSelectedMcqSets();
  for (const s of sets) {
    const qCount = s.questions?.length ?? s.count ?? 0;
    liveMcqCounts.set(s.id, qCount);
    const leaf = document.querySelector(`.topic-leaf[data-mcq-id="${s.id}"] .topic-leaf-title`);
    if (leaf) {
      leaf.textContent = `${s.title} (${qCount})`;
    }
  }
  const view = document.getElementById("view-mcq");
  if (!view) return;
  if (sets.length === 0) {
    renderMcqEmptyPrompt();
  } else {
    view.classList.remove("is-empty");
    renderMcqSets(sets);
  }
  updateMcqSidebar(sets);
}

function updateMcqSidebar(sets) {
  const sidebarTitle = document.querySelector("#sidebar-drawer .sidebar-title");
  if (sidebarTitle) sidebarTitle.textContent = "Quiz Set Mastery";

  const summaries = new Map(
    getSetsReviewSummary(sets).map(summary => [summary.id, summary])
  );
  const allEntries = sets
    .map(s => {
      const summary = summaries.get(s.id) || {
        total: s.questions?.length ?? s.count ?? 0,
        seen: 0,
        mastery: 0
      };
      return {
        id: s.id,
        name: `${s.title} (${summary.seen}/${summary.total})`,
        mastery: {
          score: summary.mastery,
          hasAttempts: summary.seen > 0
        }
      };
    })
    .sort((a, b) => a.mastery.score - b.mastery.score);

  const activeId = getCurrentMcqSetId();
  const currentEntries = allEntries.filter(e => e.id === activeId);

  updateMcqMasterySidebar(
    currentEntries.length > 0 ? currentEntries : allEntries,
    allEntries,
    e => e.mastery,
    { currentLabel: "Current Set", allLabel: "All Selected" }
  );
}

function applyAppMode(mode) {
  appMode = mode;
  try { localStorage.setItem(APP_MODE_KEY, mode); } catch (_) {}

  document.querySelectorAll("#app-mode-switch .mode-switch-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  });

  const viewProblem = document.getElementById("view-problem");
  const viewMcq = document.getElementById("view-mcq");
  const viewCarousel = document.getElementById("view-carousel");
  viewCarousel?.classList.remove("active");

  const topicDropdown = document.getElementById("topic-dropdown-container");
  if (topicDropdown) topicDropdown.style.display = mode === "mcq" ? "" : "none";

  if (mode === "mcq") {
    viewProblem?.classList.remove("active");
    viewMcq?.classList.add("active");
    setupMcqSelector();
    refreshMcqMode();
  } else {
    viewMcq?.classList.remove("active");
    viewProblem?.classList.add("active");
    // Remove MCQ-only scope/flat-view controls; problem mode has one tree.
    document.getElementById("sidebar-scope-toggle-bar")?.remove();
    const sidebarTitle = document.querySelector("#sidebar-drawer .sidebar-title");
    if (sidebarTitle) sidebarTitle.textContent = "Topics & Mastery";
    updateTopicMasteryTree({ manifest: TOPIC_MANIFEST, topics: equationManifest, selectedTopicIds });
    restoreOrGenerateProblem();
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  if (masteryModelHasFullInventory) configureMasteryModel(equationManifest);
  loadMastery();
  customMcqManifests = await listCustomManifests();
  initDropdownShell();
  initSidebarView([], () => 0, []);
  document.addEventListener("bsme:sidebar-opened", () => {
    ensureEquationManifest().catch(error => {
      console.error("Could not load equation mastery inventory:", error);
    });
  });
  initTopicMasteryTree({
    manifest: TOPIC_MANIFEST,
    topics: equationManifest,
    selectedTopicIds,
    getMastery: (relation, topic) => getMasteryDetails(relation, topic),
    onSelectionChange: onTopicSelectionChange
  });
  setupHeaderActions();

  document.querySelectorAll("#app-mode-switch .mode-switch-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      if (btn.dataset.mode && btn.dataset.mode !== appMode) {
        applyAppMode(btn.dataset.mode);
      }
    });
  });

  document.addEventListener(PROBLEM_SESSION_CHANGED_EVENT, () => {
    if (appMode === "problems" && currentTopic && currentProblem) {
      saveProblemSession(currentTopic.id, currentProblem);
    }
  });

  document.addEventListener(MASTERY_CHANGED_EVENT, async () => {
    if (appMode === "mcq") {
      const sets = await getSelectedMcqSets();
      updateMcqSidebar(sets);
    } else {
      updateTopicMasteryTree({
        manifest: TOPIC_MANIFEST,
        topics: equationManifest,
        selectedTopicIds,
        getMastery: (relation, topic) => getMasteryDetails(relation, topic)
      });
    }
  });

  const btnBack = document.getElementById("btn-back-to-problem");
  if (btnBack) {
    btnBack.addEventListener("click", () => {
      document.getElementById("view-carousel")?.classList.remove("active");
      document.getElementById("view-problem")?.classList.add("active");
    });
  }

  applyAppMode(appMode);
});

async function onTopicSelectionChange(ids = []) {
  selectedTopicIds = [...new Set(ids)].filter(hasTopic);
  try {
    localStorage.setItem(SELECTED_TOPICS_KEY, JSON.stringify(selectedTopicIds));
  } catch (_) {}

  updateTopicMasteryTree({ selectedTopicIds });

  if (selectedTopicIds.length === 0) {
    selectionSeq++;
    currentTopic = null;
    currentProblem = null;
    clearProblemSession();
    renderSelectionPrompt();
    return;
  }

  // Keep the current problem stable while its topic remains selected, but
  // update the active material pool so subsequent work uses the new review set.
  if (!currentTopic || !selectedTopicIds.includes(currentTopic.id)) {
    await generateNewProblem();
  } else {
    await getSelectedTopics();
  }
}

function setupMcqSelector() {
  const manifests = getAllMcqManifests();
  setupTreeDropdown({
    items: manifests,
    defaultSubject: "General",
    pluralNoun: "quiz sets",
    dataAttr: "mcqId",
    isItemSelected: (id) => selectedMcqIds.includes(id),
    setItemSelected: setMcqSelected,
    getItemTitle: (m) => {
      const count = liveMcqCounts.get(m.id) ?? m.count;
      return `${m.title} (${count})`;
    },
    getToggleLabel: (selected) => {
      if (selected.length === 0) return "Select quiz sets…";
      if (selected.length === 1) return selected[0].title;
      return `${selected.length} quiz sets selected`;
    },
    renderLeafExtra: (m, leaf) => {
      if (m.isCustom) {
        const del = document.createElement("button");
        del.type = "button";
        del.className = "menu-mini-btn";
        del.textContent = "✕";
        del.style.marginLeft = "auto";
        del.addEventListener("click", async e => {
          e.preventDefault();
          e.stopPropagation();
          await deleteCustomSet(m.id);
          setMcqSelected(m.id, false);
          customMcqManifests = await listCustomManifests();
          setupMcqSelector();
          refreshMcqMode();
        });
        leaf.appendChild(del);
      }
    },
    extraFooterButtons: [
      {
        text: "+ Add Quiz (.json / .zip)",
        onClick: (e) => {
          e.stopPropagation();
          document.getElementById("mcq-file-input")?.click();
        }
      }
    ],
    onCommit: async () => {
      refreshMcqMode();
    }
  });
}

function setupHeaderActions() {
  const status = document.getElementById("mastery-transfer-status");
  const announce = (message, kind = "info") => {
    if (!status) return;
    status.textContent = message;
    status.dataset.state = kind;
  };

  const exportBtn = document.getElementById("btn-export");
  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      try {
        const blob = new Blob([exportMasteryJSON()], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `bsme-mastery-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        announce("Mastery data exported. Keep the JSON file somewhere safe to transfer it to another device.", "success");
      } catch (error) {
        announce(`Export failed: ${error.message}`, "error");
      }
    });
  }

  const importBtn = document.getElementById("btn-import");
  const fileInput = document.getElementById("mastery-file-input");
  const dialog = document.getElementById("mastery-import-dialog");
  const summary = document.getElementById("mastery-import-summary");
  const mergeBtn = document.getElementById("btn-confirm-mastery-merge");
  const cancelBtn = document.getElementById("btn-cancel-mastery-merge");
  let pendingPayload = null;

  const closeImportDialog = () => {
    pendingPayload = null;
    if (dialog?.open) dialog.close();
    if (fileInput) fileInput.value = "";
  };

  if (importBtn && fileInput && dialog && summary && mergeBtn && cancelBtn) {
    importBtn.addEventListener("click", () => fileInput.click());
    cancelBtn.addEventListener("click", closeImportDialog);
    dialog.addEventListener("click", event => {
      if (event.target === dialog) closeImportDialog();
    });
    dialog.addEventListener("close", () => {
      pendingPayload = null;
      fileInput.value = "";
    });

    mergeBtn.addEventListener("click", async () => {
      if (!pendingPayload) return;
      mergeBtn.disabled = true;
      try {
        const result = importMasteryJSON(pendingPayload);
        if (!result.success) {
          announce(`Import failed: ${result.reason}`, "error");
          closeImportDialog();
          return;
        }
        closeImportDialog();
        announce("Progress merged. Existing local progress was preserved; repeated imports of the same file will not add it again.", "success");
        updateTopicMasteryTree({
          manifest: TOPIC_MANIFEST,
          topics: equationManifest,
          selectedTopicIds,
          getMastery: (relation, topic) => getMasteryDetails(relation, topic)
        });
        if (appMode === "mcq") {
          const sets = await getSelectedMcqSets();
          updateMcqSidebar(sets);
        }
        document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));
      } catch (error) {
        announce(`Import failed: ${error.message}`, "error");
        closeImportDialog();
      } finally {
        mergeBtn.disabled = false;
      }
    });

    fileInput.addEventListener("change", event => {
      const file = event.target.files?.[0];
      if (!file) return;
      if (file.size > 10 * 1024 * 1024) {
        announce("This file is larger than the 10 MB import limit.", "error");
        fileInput.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => {
        announce("The selected file could not be read. Try exporting it again.", "error");
        fileInput.value = "";
      };
      reader.onload = () => {
        const payload = String(reader.result || "");
        const parsed = parseMasteryPayload(payload);
        if (!parsed.success) {
          announce(`This file could not be imported: ${parsed.reason}`, "error");
          fileInput.value = "";
          return;
        }
        pendingPayload = payload;
        const formulaCount = parsed.version === 4
          ? Object.keys(parsed.newState).length
          : Object.values(parsed.masteryReplicas).reduce((sum, shard) => sum + Object.keys(shard.records || {}).length, 0);
        const mcqCount = parsed.version === 4
          ? Object.keys(parsed.mcqMastery || {}).length
          : Object.values(parsed.mcqReplicas).reduce((sum, shard) => sum + Object.keys(shard.questions || {}).length, 0);
        summary.textContent = `${file.name} · ${formulaCount} formula mastery records · ${mcqCount} MCQ records. Your current progress will be kept and merged with this file.`;
        dialog.showModal();
        mergeBtn.focus();
      };
      reader.readAsText(file);
    });
  }

  const mcqFileInput = document.getElementById("mcq-file-input");
  if (mcqFileInput) {
    mcqFileInput.addEventListener("change", async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const saved = await saveCustomSetFromFile(file);
        customMcqManifests = await listCustomManifests();
        setMcqSelected(saved.id, true);
        if (appMode === "mcq") {
          setupMcqSelector();
          refreshMcqMode();
        }
      } catch (err) {
        alert(`Could not load quiz file: ${err.message}`);
      } finally {
        mcqFileInput.value = "";
      }
    });
  }

  const nextBtn = document.getElementById("btn-generate-next");
  if (nextBtn) {
    nextBtn.addEventListener("click", () => generateNewProblem());
  }
}

async function restoreOrGenerateProblem() {
  if (selectedTopicIds.length === 0) {
    await generateNewProblem();
    return;
  }

  const seq = ++selectionSeq;
  const pool = await getSelectedTopics();
  if (seq !== selectionSeq) return;

  const restored = restoreProblemSession(pool, selectedTopicIds);
  if (!restored) {
    clearProblemSession();
    await generateNewProblem();
    return;
  }

  currentTopic = restored.topic;
  currentProblem = restored.problem;
  clearSelectionPrompt();
  renderCurrentProblem(pool);
}

async function generateNewProblem() {
  if (selectedTopicIds.length === 0) {
    selectionSeq++;
    currentTopic = null;
    currentProblem = null;
    clearProblemSession();
    renderSelectionPrompt();
    openTopicMasteryTreeWithEquations();
    return;
  }

  const seq = ++selectionSeq;
  const pool = await getSelectedTopics();
  if (seq !== selectionSeq) return;

  if (pool.length === 0) {
    currentTopic = null;
    currentProblem = null;
    clearProblemSession();
    renderSelectionPrompt();
    openDropdown();
    return;
  }

  clearSelectionPrompt();
  const topic = pickWeakestTopic(pool, topicMasteryDetailsFor, TOPIC_MANIFEST, Math.random, selectionMaterialManifest) || pool[0];
  currentTopic = topic;
  currentProblem = generateProblem(topic, masteryFor(topic));
  saveProblemSession(topic.id, currentProblem);
  renderCurrentProblem(pool);
}