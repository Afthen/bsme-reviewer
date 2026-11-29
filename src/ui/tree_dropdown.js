export function setupTreeDropdown({
  items,
  defaultSubject = "General",
  pluralNoun = "items",
  dataAttr = "id",
  isItemSelected,
  setItemSelected,
  onCommit,
  getItemTitle,
  getToggleLabel,
  renderLeafExtra,
  extraFooterButtons = []
}) {
  const container = document.getElementById("topic-dropdown-container");
  if (!container) return;

  const toggleBtn = document.getElementById("topic-dropdown-toggle");
  const label = document.getElementById("topic-dropdown-label");
  const menu = document.getElementById("topic-dropdown-menu");

  const subjects = {};
  items.forEach(item => {
    const subj = item.subject || defaultSubject;
    if (!subjects[subj]) subjects[subj] = { categories: new Map(), standalone: [] };
    const path = Array.isArray(item.categoryPath) && item.categoryPath.length
      ? item.categoryPath
      : (item.category ? [item.category] : []);
    if (path.length === 0) {
      subjects[subj].standalone.push(item);
      return;
    }
    let branches = subjects[subj].categories;
    let node = null;
    for (const segment of path) {
      const key = String(segment).trim();
      if (!key) continue;
      if (!branches.has(key)) branches.set(key, { name: key, children: new Map(), items: [] });
      node = branches.get(key);
      branches = node.children;
    }
    node?.items.push(item);
  });

  menu.innerHTML = "";
  const leafBoxes = [];
  const groupBoxes = [];
  let footerCount = null;

  const hasChecked = root => root.querySelector(".topic-checkbox:checked") !== null;

  function updateDropdownLabel() {
    const selected = items.filter(it => isItemSelected(it.id));
    if (getToggleLabel) {
      label.textContent = getToggleLabel(selected);
    } else if (selected.length === 0) {
      label.textContent = `Select ${pluralNoun}…`;
    } else if (selected.length === 1) {
      const it = selected[0];
      const path = Array.isArray(it.categoryPath) && it.categoryPath.length
        ? it.categoryPath
        : (it.category ? [it.category] : []);
      label.textContent = path.length ? `${path.join(" · ")}: ${it.title}` : it.title;
    } else {
      label.textContent = `${selected.length} ${pluralNoun} selected`;
    }
    toggleBtn.title = selected.map(it => it.title).join(", ");
    if (footerCount) {
      footerCount.textContent = `${selected.length} of ${items.length} ${pluralNoun} in review set`;
    }
  }

  function syncGroupBoxes() {
    groupBoxes.forEach(({ box, collectLeaves }) => {
      const leaves = collectLeaves();
      if (leaves.length === 0) {
        box.checked = false;
        box.indeterminate = false;
        return;
      }
      const on = leaves.filter(b => b.checked).length;
      box.checked = on === leaves.length;
      box.indeterminate = on > 0 && on < leaves.length;
    });
  }

  async function commitSelection() {
    syncGroupBoxes();
    updateDropdownLabel();
    if (onCommit) await onCommit();
  }

  function createLeaf(item, levelClass) {
    const leaf = document.createElement("label");
    leaf.className = `topic-item topic-leaf ${levelClass}`;
    leaf.dataset[dataAttr] = item.id;
    leaf.dataset.id = item.id;

    const box = document.createElement("input");
    box.type = "checkbox";
    box.className = "topic-checkbox";
    box.dataset[dataAttr] = item.id;
    box.dataset.id = item.id;
    box.checked = isItemSelected(item.id);

    const title = document.createElement("span");
    title.className = "topic-leaf-title";
    title.textContent = getItemTitle ? getItemTitle(item) : item.title;

    leaf.append(box, title);

    if (renderLeafExtra) {
      renderLeafExtra(item, leaf);
    }

    leaf.classList.toggle("checked", box.checked);
    leafBoxes.push(box);

    box.addEventListener("change", () => {
      setItemSelected(item.id, box.checked);
      leaf.classList.toggle("checked", box.checked);
      commitSelection();
    });

    return leaf;
  }

  function createGroupBox(collectLeaves) {
    const box = document.createElement("input");
    box.type = "checkbox";
    box.className = "group-checkbox";
    box.addEventListener("click", e => e.stopPropagation());
    box.addEventListener("change", () => {
      const leaves = collectLeaves();
      leaves.forEach(b => {
        b.checked = box.checked;
        b.closest(".topic-leaf")?.classList.toggle("checked", box.checked);
        setItemSelected(b.dataset.id, box.checked);
      });
      commitSelection();
    });

    groupBoxes.push({ box, collectLeaves });
    return box;
  }

  function renderCategoryNode(node, depth = 0) {
    const catGroup = document.createElement("div");
    catGroup.className = `category-group category-depth-${depth}`;
    const catHeader = document.createElement("div");
    catHeader.className = "category-header";
    const catBox = createGroupBox(() => Array.from(catGroup.querySelectorAll(".topic-checkbox")));
    const catChevron = document.createElement("span");
    catChevron.className = "category-chevron";
    catChevron.textContent = "▶";
    const catNameSpan = document.createElement("span");
    catNameSpan.textContent = node.name;
    catHeader.append(catBox, catChevron, catNameSpan);
    catHeader.addEventListener("click", (e) => {
      e.stopPropagation();
      catGroup.classList.toggle("open");
    });
    const catList = document.createElement("div");
    catList.className = "category-list";
    for (const child of node.children.values()) {
      catList.appendChild(renderCategoryNode(child, depth + 1));
    }
    node.items.forEach(item => catList.appendChild(createLeaf(item, "level-3")));
    catGroup.append(catHeader, catList);
    if (hasChecked(catGroup)) catGroup.classList.add("open");
    return catGroup;
  }

  for (const [subjName, { categories, standalone }] of Object.entries(subjects)) {
    const subjectGroup = document.createElement("div");
    subjectGroup.className = "subject-group";
    const subjectHeader = document.createElement("div");
    subjectHeader.className = "subject-header";
    const subjectBox = createGroupBox(() => Array.from(subjectGroup.querySelectorAll(".topic-checkbox")));
    const subjectChevron = document.createElement("span");
    subjectChevron.className = "subject-chevron";
    subjectChevron.textContent = "▶";
    const subjectName = document.createElement("span");
    subjectName.textContent = subjName;
    subjectHeader.append(subjectBox, subjectChevron, subjectName);
    subjectHeader.addEventListener("click", (e) => {
      e.stopPropagation();
      subjectGroup.classList.toggle("open");
    });
    const subjectList = document.createElement("div");
    subjectList.className = "topic-list";
    for (const categoryNode of categories.values()) {
      subjectList.appendChild(renderCategoryNode(categoryNode));
    }
    standalone.forEach(item => subjectList.appendChild(createLeaf(item, "level-2")));
    subjectGroup.append(subjectHeader, subjectList);
    if (hasChecked(subjectGroup)) subjectGroup.classList.add("open");
    menu.appendChild(subjectGroup);
  }

  // Footer: live count, extra buttons, Select all & Deselect all buttons
  const footer = document.createElement("div");
  footer.className = "topic-menu-footer";
  footerCount = document.createElement("span");
  footerCount.className = "topic-menu-count";

  const btnWrap = document.createElement("div");
  btnWrap.style.display = "flex";
  btnWrap.style.gap = "0.35rem";
  btnWrap.style.alignItems = "center";
  btnWrap.style.flexWrap = "wrap";
  btnWrap.style.justifyContent = "flex-end";

  extraFooterButtons.forEach(btnConfig => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "menu-mini-btn";
    btn.textContent = btnConfig.text;
    btn.addEventListener("click", btnConfig.onClick);
    btnWrap.appendChild(btn);
  });

  const selectAllBtn = document.createElement("button");
  selectAllBtn.type = "button";
  selectAllBtn.className = "menu-mini-btn";
  selectAllBtn.textContent = "Select all";
  selectAllBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    leafBoxes.forEach(b => {
      b.checked = true;
      b.closest(".topic-leaf")?.classList.add("checked");
      setItemSelected(b.dataset.id, true);
    });
    commitSelection();
  });

  const deselectAllBtn = document.createElement("button");
  deselectAllBtn.type = "button";
  deselectAllBtn.className = "menu-mini-btn";
  deselectAllBtn.textContent = "Deselect all";
  deselectAllBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    leafBoxes.forEach(b => {
      b.checked = false;
      b.closest(".topic-leaf")?.classList.remove("checked");
      setItemSelected(b.dataset.id, false);
    });
    commitSelection();
  });

  btnWrap.append(selectAllBtn, deselectAllBtn);
  footer.append(footerCount, btnWrap);
  menu.appendChild(footer);

  syncGroupBoxes();
  updateDropdownLabel();
}
