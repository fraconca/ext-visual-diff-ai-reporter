/**
 * Visual Diff AI Reporter — printable report builder.
 * Pure string builder with no DOM access, so it can be unit tested in Node
 * and injected before content.js in the extension's isolated world.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.VisualDiffPrintReport = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isSafeColor(value) {
    const text = String(value ?? "").trim();
    return /^#[0-9a-f]{3,8}$/i.test(text) || /^rgba?\(\s*[\d.,\s%]+\)$/i.test(text);
  }

  function valueCell(value) {
    const text = String(value ?? "");
    const swatch = isSafeColor(text)
      ? `<span class="swatch" style="background:${escapeHtml(text)}"></span>`
      : "";
    return `${swatch}<code>${escapeHtml(text)}</code>`;
  }

  function elementLabel(change) {
    const classes = String(change.classes || "").trim().split(/\s+/).filter(Boolean);
    return classes.length ? `${change.tag}.${classes.join(".")}` : String(change.tag || "elemento");
  }

  function sourceLabel(source) {
    if (!source) return "—";
    const line = source.line ? `:${source.line}` : "";
    return `${source.file || "—"}${line} → ${source.selector || "—"}`;
  }

  function groupChanges(changes) {
    const groups = new Map();
    changes.forEach((change) => {
      if (!groups.has(change.selector)) groups.set(change.selector, []);
      groups.get(change.selector).push(change);
    });
    return [...groups.entries()];
  }

  function buildPrintReportHtml(report) {
    const changes = Array.isArray(report?.changes) ? report.changes : [];
    const notes = Array.isArray(report?.notes) ? report.notes : [];
    const groups = groupChanges(changes);
    const title = report?.title || "Relatório de alterações visuais";

    const summaryRows = changes
      .map(
        (change, index) => `<tr>
          <td>${index + 1}</td>
          <td><code>${escapeHtml(elementLabel(change))}</code></td>
          <td><code>${escapeHtml(change.property)}</code></td>
          <td class="before">${valueCell(change.oldValue)}</td>
          <td class="after">${valueCell(change.newValue)}</td>
        </tr>`,
      )
      .join("");

    const groupSections = groups
      .map(([selector, group], groupIndex) => {
        const first = group[0];
        const rows = group
          .map(
            (change, index) => `<tr>
              <td>${index + 1}</td>
              <td><code>${escapeHtml(change.property)}</code></td>
              <td class="before">${valueCell(change.oldValue)}</td>
              <td class="after">${valueCell(change.newValue)}</td>
              <td>${escapeHtml(change.time || "—")}</td>
            </tr>`,
          )
          .join("");
        const elementNotes = notes.filter((note) => note.selector === selector);
        const notesHtml = elementNotes.length
          ? `<div class="notes">${elementNotes
              .map((note) => `<p><strong>Nota:</strong> ${escapeHtml(note.text)}</p>`)
              .join("")}</div>`
          : "";
        return `<section class="element">
          <h3>${groupIndex + 1}. <code>${escapeHtml(elementLabel(first))}</code></h3>
          <p class="meta"><strong>Seletor:</strong> <code>${escapeHtml(selector)}</code></p>
          <p class="meta"><strong>Origem do estilo:</strong> <code>${escapeHtml(sourceLabel(first.source))}</code></p>
          <table>
            <thead><tr><th>#</th><th>Propriedade</th><th>Antes</th><th>Depois</th><th>Hora</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
          ${notesHtml}
        </section>`;
      })
      .join("");

    const orphanNotes = notes.filter(
      (note) => !changes.some((change) => change.selector === note.selector),
    );
    const orphanNotesHtml = orphanNotes.length
      ? `<section>
          <h2>Notas sem alteração associada</h2>
          ${orphanNotes
            .map(
              (note) => `<div class="note">
                <p class="meta"><code>${escapeHtml(note.selector)}</code> · ${escapeHtml(note.time || "—")}</p>
                <p>${escapeHtml(note.text)}</p>
              </div>`,
            )
            .join("")}
        </section>`
      : "";

    const emptyHtml = changes.length
      ? ""
      : `<p class="empty">Nenhuma alteração registrada nesta sessão.</p>`;

    return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)} · Visual Diff AI Reporter</title>
<style>
  @page { size: A4; margin: 16mm; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #171a14; font: 13px/1.55 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
  header { border-top: 6px solid #b8e62e; padding-top: 14px; margin-bottom: 22px; }
  h1 { margin: 0 0 4px; font-size: 24px; line-height: 1.2; }
  h2 { margin: 28px 0 10px; font-size: 16px; border-bottom: 1px solid #d9ddd2; padding-bottom: 6px; }
  h3 { margin: 0 0 8px; font-size: 14px; }
  p { margin: 6px 0; }
  .subtitle { color: #5c6455; margin: 0; }
  .meta { color: #444b3d; font-size: 12px; overflow-wrap: anywhere; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0 16px; font-size: 12px; }
  th, td { border: 1px solid #d9ddd2; padding: 6px 8px; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
  th { background: #f2f4ec; font-weight: 650; }
  code { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 11.5px; }
  .before code { color: #7a8172; text-decoration: line-through; }
  .after code { font-weight: 650; }
  .swatch { display: inline-block; width: 11px; height: 11px; margin-right: 6px; border: 1px solid #b9beb0; border-radius: 3px; vertical-align: -1px; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  .element { break-inside: avoid; border: 1px solid #d9ddd2; border-radius: 8px; padding: 14px 16px 4px; margin: 14px 0; }
  .notes, .note { background: #f7f9f1; border-left: 3px solid #b8e62e; padding: 8px 12px; margin: 10px 0 14px; }
  .empty { border: 1px dashed #b9beb0; border-radius: 8px; padding: 18px; color: #5c6455; text-align: center; }
  footer { margin-top: 30px; padding-top: 10px; border-top: 1px solid #d9ddd2; color: #7a8172; font-size: 11px; }
  @media print { a { color: inherit; text-decoration: none; } }
</style>
</head>
<body>
  <header>
    <h1>Relatório de alterações visuais</h1>
    <p class="subtitle">Gerado por Visual Diff AI Reporter${report?.version ? ` v${escapeHtml(report.version)}` : ""} · documento para impressão, PDF e email</p>
  </header>

  <section>
    <h2>Contexto da sessão</h2>
    <table>
      <tbody>
        <tr><th>Página</th><td>${escapeHtml(title)}</td></tr>
        <tr><th>URL</th><td><code>${escapeHtml(report?.url || "—")}</code></td></tr>
        <tr><th>Viewport</th><td>${escapeHtml(report?.viewport || "—")}</td></tr>
        <tr><th>Alterações</th><td>${changes.length}</td></tr>
        <tr><th>Notas</th><td>${notes.length}</td></tr>
        <tr><th>Gerado em</th><td>${escapeHtml(report?.generatedAt || "—")}</td></tr>
      </tbody>
    </table>
  </section>

  ${emptyHtml}

  ${
    changes.length
      ? `<section>
    <h2>Resumo das alterações</h2>
    <table>
      <thead><tr><th>#</th><th>Elemento</th><th>Propriedade</th><th>Antes</th><th>Depois</th></tr></thead>
      <tbody>${summaryRows}</tbody>
    </table>
  </section>
  <section>
    <h2>Alterações por elemento</h2>
    ${groupSections}
  </section>`
      : ""
  }

  ${orphanNotesHtml}

  <footer>Visual Diff AI Reporter · ${changes.length} alteração(ões) · gerado localmente, sem servidor e sem analytics.</footer>
</body>
</html>`;
  }

  return { buildPrintReportHtml, escapeHtml };
});
