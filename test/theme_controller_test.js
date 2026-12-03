import test from "node:test";
import assert from "node:assert/strict";
import { initializeThemeController } from "../src/ui/theme_controller.js";
import { getOklabMasteryColor } from "../src/ui/mastery_colors.js";

class FakeButton {
  constructor() { this.listeners = {}; this.attributes = {}; this.dataset = {}; this.textContent = ""; this.title = ""; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  removeEventListener(name) { delete this.listeners[name]; }
  setAttribute(name, value) { this.attributes[name] = value; }
  click() { this.listeners.click?.(); }
}

class FakeMediaQuery {
  constructor(matches) { this.matches = matches; this.listeners = new Set(); }
  addEventListener(name, callback) { if (name === "change") this.listeners.add(callback); }
  removeEventListener(name, callback) { if (name === "change") this.listeners.delete(callback); }
  change(matches) {
    this.matches = matches;
    for (const callback of this.listeners) callback({ matches });
  }
}

function createStorage(initial = null) {
  const values = new Map(initial ? [["bsme.themeMode", initial]] : []);
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    values
  };
}

test("theme defaults to System and follows device appearance changes", () => {
  const root = { dataset: {}, style: { values: {}, setProperty(name, value) { this.values[name] = value; } } };
  const button = new FakeButton();
  const storage = createStorage();
  const mediaQuery = new FakeMediaQuery(true);
  const controller = initializeThemeController({ root, button, storage, mediaQuery });
  assert.equal(controller.getMode(), "system");
  assert.equal(controller.getResolvedTheme(), "dark");
  assert.equal(root.dataset.theme, "dark");
  assert.match(button.textContent, /System · Dark/);

  mediaQuery.change(false);
  assert.equal(controller.getResolvedTheme(), "light");
  assert.equal(root.dataset.theme, "light");
  assert.match(button.textContent, /System · Light/);
  controller.dispose();
});

test("explicit theme overrides system changes and cycles back to System", () => {
  const root = { dataset: {}, style: { values: {}, setProperty(name, value) { this.values[name] = value; } } };
  const button = new FakeButton();
  const storage = createStorage();
  const mediaQuery = new FakeMediaQuery(false);
  const controller = initializeThemeController({ root, button, storage, mediaQuery });

  button.click();
  assert.equal(controller.getMode(), "light");
  assert.equal(root.dataset.theme, "light");
  mediaQuery.change(true);
  assert.equal(root.dataset.theme, "light");

  button.click();
  assert.equal(controller.getMode(), "dark");
  assert.equal(root.dataset.theme, "dark");
  button.click();
  assert.equal(controller.getMode(), "system");
  assert.equal(root.dataset.theme, "dark");
  assert.equal(storage.getItem("bsme.themeMode"), "system");
  controller.dispose();
});

test("saved Light or Dark override is restored on startup", () => {
  const root = { dataset: {}, style: { values: {}, setProperty(name, value) { this.values[name] = value; } } };
  const button = new FakeButton();
  const controller = initializeThemeController({
    root, button, storage: createStorage("light"), mediaQuery: new FakeMediaQuery(true)
  });
  assert.equal(controller.getMode(), "light");
  assert.equal(root.dataset.theme, "light");
  controller.dispose();
});

test("iOS accent is derived from the exact maximum-mastery color", () => {
  const root = { dataset: {}, style: { values: {}, setProperty(name, value) { this.values[name] = value; } } };
  const button = new FakeButton();
  const controller = initializeThemeController({ root, button, storage: createStorage(), mediaQuery: new FakeMediaQuery(false) });
  assert.equal(root.style.values["--mastery-accent"], getOklabMasteryColor(1));
  controller.setMode("dark");
  assert.equal(root.style.values["--mastery-accent"], getOklabMasteryColor(1));
  controller.dispose();
});
