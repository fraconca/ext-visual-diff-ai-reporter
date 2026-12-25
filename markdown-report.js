/**
 * Visual Diff AI Reporter — Markdown report builder.
 * Pure string builder with no DOM access, so it can be unit tested in Node
 * and injected before content.js in the extension's isolated world, like
 * print-report.js and json-report.js. The session context (url, title,
 * viewport, generatedAt) is passed in by the caller.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.VisualDiffMarkdownReport = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function text(value) {
    return value === null || value === undefined ? "" : String(value);
  }

  // Table cells: a pipe or a line break in a value would break the row.
  function cell(value) {
    return text(value).replace(/\|/g, "\\|").replace(/\r\n|\r|\n/g, "<br>");
  }

  function codeCell(value) {
    return `\`${cell(value).replace(/`/g, "'")}\``;
  }

  function elementLabel(change) {
    const classes = text(change.classes).trim().split(/\s+/).filter(Boolean);
    const tag = text(change.tag) || "elemento";
    return classes.length ? `${tag}.${classes.join(".")}` : tag;
  }

  function sourceLabel(source) {
    if (!source || (!source.file && !source.selector)) return "Origem não identificada";
    if (source.kind === "inline") {
      return `Estilo inline em \`${text(source.file)}\` → \`${text(source.selector)}\``;
    }
    const line = source.line ? `:${source.line}` : "";
    return `\`${text(source.file)}${line}\` → seletor \`${text(source.selector)}\``;
  }

  // Every note is quoted, including line breaks inside the note text.
  function quoteNotes(notes) {
    if (!notes.length) return ["> —"];
    return notes.flatMap((note) =>
      text(note.text)
        .split(/\r\n|\r|\n/)
        .map((line) => `> ${line}`),
    );
  }

  function buildMarkdownReport(report) {
    const changes = Array.isArray(report?.changes) ? report.changes : [];
    const notes = Array.isArray(report?.notes) ? report.notes : [];

    const groups = new Map();
    changes.forEach((change) => {
      const selector = text(change.selector);
      if (!groups.has(selector)) groups.set(selector, []);
      groups.get(selector).push(change);
    });
    const orphanNotes = notes.filter((note) => !groups.has(text(note.selector)));

    const lines = [
      "# Visual Edits Report",
      "",
      "> Gerado por **Visual Diff AI Reporter** · Chrome Manifest V3  ",
      "> Relatório técnico de before/after para consumo direto por agentes de código.",
      "",
      "## 1. Contexto da sessão",
      "",
      "| Campo | Valor |",
      "| --- | --- |",
      `| URL | ${codeCell(report?.url)} |`,
      `| Title | ${cell(report?.title) || "—"} |`,
      `| Viewport | ${codeCell(report?.viewport)} |`,
      `| Alterações | \`${changes.length}\` |`,
      `| Notas | \`${notes.length}\` |`,
      `| Capturado em | ${codeCell(report?.generatedAt)} |`,
      "",
      "## 2. Resumo das alterações",
      "",
      "| # | Elemento | Propriedade | Antes | Depois |",
      "| --- | --- | --- | --- | --- |",
      ...changes.map(
        (change, index) =>
          `| ${index + 1} | ${codeCell(elementLabel(change))} | ${codeCell(change.property)} | ${codeCell(change.oldValue)} | ${codeCell(change.newValue)} |`,
      ),
      "",
      "## 3. Alterações por elemento",
      "",
    ];

    if (!groups.size) lines.push("_Nenhuma alteração registrada nesta sessão._", "");

    let groupIndex = 0;
    groups.forEach((group, selector) => {
      groupIndex += 1;
      const first = group[0];
      const elementNotes = notes.filter((note) => text(note.selector) === selector);
      lines.push(
        `### 3.${groupIndex} \`${elementLabel(first)}\``,
        "",
        "**Elemento / Seletor**",
        "",
        `\`${selector}\``,
        "",
        "**Estrutura HTML renderizada**",
        "",
        "```html",
        text(first.html) || "<element></element>",
        "```",
        "",
        "**Origem do estilo**",
        "",
        sourceLabel(first.source),
        "",
        "**Alterações solicitadas (diff)**",
        "",
        "| # | Propriedade | Antes | Depois |",
        "| --- | --- | --- | --- |",
        ...group.map(
          (change, index) =>
            `| ${index + 1} | ${codeCell(change.property)} | ${codeCell(change.oldValue)} | ${codeCell(change.newValue)} |`,
        ),
        "",
        "**Instrução adicional**",
        "",
        ...quoteNotes(elementNotes),
        "",
        "---",
        "",
      );
    });

    // Notes on elements without changes used to vanish from the .md export
    // (the JSON export already kept them as orphanNotes).
    if (orphanNotes.length) {
      lines.push("### Notas sem alteração associada", "");
      orphanNotes.forEach((note) => {
        lines.push(`**Seletor** \`${text(note.selector)}\``, "", ...quoteNotes([note]), "");
      });
      lines.push("---", "");
    }

    lines.push(
      "## 4. Instruções para o agente",
      "",
      "1. Localize cada seletor no código-fonte e altere **somente** as propriedades listadas.",
      "2. Preserve classes, estrutura do DOM e a media query de origem.",
      "3. Em alterações `innerText`, use o valor marcado como **Depois** como conteúdo final.",
      "",
      `_Visual Diff AI Reporter · ${changes.length} alteração(ões) · gerado localmente._`,
    );
    return lines.join("\n") + "\n";
  }

  return { buildMarkdownReport };
});
