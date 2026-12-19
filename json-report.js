/**
 * Visual Diff AI Reporter — JSON report builder.
 * Pure object builder with no DOM access, so it can be unit tested in Node
 * and injected before content.js in the extension's isolated world.
 * The schema is versioned: consumers should check `schemaVersion` before
 * parsing, and fields are only added within a major schema version.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.VisualDiffJsonReport = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SCHEMA_VERSION = 1;

  function text(value) {
    return value === null || value === undefined ? "" : String(value);
  }

  function classesOf(change) {
    return text(change.classes).trim().split(/\s+/).filter(Boolean);
  }

  function sourceOf(source) {
    if (!source) return null;
    return {
      kind: text(source.kind) || null,
      file: text(source.file) || null,
      line: source.line === null || source.line === undefined ? null : source.line,
      selector: text(source.selector) || null,
    };
  }

  function changeOf(change) {
    return {
      id: text(change.id) || null,
      property: text(change.property),
      before: text(change.oldValue),
      after: text(change.newValue),
      source: sourceOf(change.source),
      time: text(change.time) || null,
    };
  }

  function noteOf(note) {
    return {
      id: text(note.id) || null,
      selector: text(note.selector),
      text: text(note.text),
      time: text(note.time) || null,
    };
  }

  function buildJsonReport(report) {
    const changes = Array.isArray(report?.changes) ? report.changes : [];
    const notes = Array.isArray(report?.notes) ? report.notes : [];

    const groups = new Map();
    changes.forEach((change) => {
      const selector = text(change.selector);
      if (!groups.has(selector)) groups.set(selector, []);
      groups.get(selector).push(change);
    });

    const elements = [...groups.entries()].map(([selector, group]) => {
      const first = group[0];
      return {
        selector,
        tag: text(first.tag),
        classes: classesOf(first),
        html: text(first.html) || null,
        changes: group.map(changeOf),
        notes: notes.filter((note) => text(note.selector) === selector).map(noteOf),
      };
    });

    const groupedSelectors = new Set(groups.keys());
    const orphanNotes = notes
      .filter((note) => !groupedSelectors.has(text(note.selector)))
      .map(noteOf);

    return {
      schemaVersion: SCHEMA_VERSION,
      generator: {
        name: "Visual Diff AI Reporter",
        version: text(report?.version) || null,
      },
      session: {
        title: text(report?.title) || null,
        url: text(report?.url) || null,
        viewport: text(report?.viewport) || null,
        generatedAt: text(report?.generatedAt) || null,
      },
      summary: {
        changes: changes.length,
        elements: elements.length,
        notes: notes.length,
      },
      elements,
      orphanNotes,
    };
  }

  function buildJsonReportText(report) {
    return JSON.stringify(buildJsonReport(report), null, 2) + "\n";
  }

  return { SCHEMA_VERSION, buildJsonReport, buildJsonReportText };
});
