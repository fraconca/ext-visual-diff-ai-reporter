import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const { SCHEMA_VERSION, buildJsonReport, buildJsonReportText } = require("../json-report.js");

const report = {
  version: "1.0.0",
  title: "Loja",
  url: "https://example.com/",
  viewport: "1440 × 900 px",
  generatedAt: "2026-12-18T19:10:00-03:00",
  changes: [
    {
      id: "change-1",
      selector: "main > h1.hero",
      tag: "h1",
      classes: "hero title",
      html: '<h1 class="hero title">Comprar</h1>',
      property: "color",
      oldValue: "#111111",
      newValue: "#D7FB57",
      source: { kind: "stylesheet", file: "theme.css", line: 42, selector: ".hero" },
      time: "19:08",
    },
    {
      id: "change-2",
      selector: "main > h1.hero",
      tag: "h1",
      classes: "hero title",
      html: '<h1 class="hero title">Comprar</h1>',
      property: "innerText",
      oldValue: "Comprar",
      newValue: "Comprar agora",
      source: { kind: "inline", file: "conteúdo do DOM", line: "text node", selector: "main > h1.hero" },
      time: "19:09",
    },
  ],
  notes: [
    { id: "note-1", selector: "main > h1.hero", text: "Manter contraste AA", time: "19:09" },
    { id: "note-2", selector: "footer .legal", text: "Revisar texto legal", time: "19:10" },
  ],
};

test("buildJsonReport emits a versioned schema with session and summary", () => {
  const json = buildJsonReport(report);
  assert.equal(json.schemaVersion, SCHEMA_VERSION);
  assert.equal(json.generator.name, "Visual Diff AI Reporter");
  assert.equal(json.generator.version, "1.0.0");
  assert.equal(json.session.url, "https://example.com/");
  assert.deepEqual(json.summary, { changes: 2, elements: 1, notes: 2 });
});

test("buildJsonReport groups changes by element with before and after", () => {
  const json = buildJsonReport(report);
  assert.equal(json.elements.length, 1);
  const [element] = json.elements;
  assert.equal(element.selector, "main > h1.hero");
  assert.deepEqual(element.classes, ["hero", "title"]);
  assert.equal(element.changes.length, 2);
  assert.equal(element.changes[0].before, "#111111");
  assert.equal(element.changes[0].after, "#D7FB57");
  assert.equal(element.changes[0].source.file, "theme.css");
  assert.equal(element.changes[0].source.line, 42);
  assert.equal(element.notes.length, 1);
  assert.equal(element.notes[0].text, "Manter contraste AA");
});

test("buildJsonReport keeps notes without changes as orphanNotes", () => {
  const json = buildJsonReport(report);
  assert.equal(json.orphanNotes.length, 1);
  assert.equal(json.orphanNotes[0].selector, "footer .legal");
});

test("buildJsonReport handles an empty session", () => {
  const json = buildJsonReport({ title: "Página", changes: [], notes: [] });
  assert.deepEqual(json.summary, { changes: 0, elements: 0, notes: 0 });
  assert.deepEqual(json.elements, []);
  assert.deepEqual(json.orphanNotes, []);
});

test("buildJsonReportText produces parseable JSON with a trailing newline", () => {
  const text = buildJsonReportText(report);
  assert.ok(text.endsWith("\n"));
  assert.equal(JSON.parse(text).schemaVersion, SCHEMA_VERSION);
});
