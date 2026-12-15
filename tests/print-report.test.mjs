import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const { buildPrintReportHtml, escapeHtml } = require("../print-report.js");

const report = {
  version: "1.0.0",
  title: "Loja <script>alert(1)</script>",
  url: "https://example.com/?q=<b>",
  viewport: "1440 × 900 px",
  generatedAt: "14/12/2026, 21:13",
  changes: [
    {
      selector: "main > h1.hero",
      tag: "h1",
      classes: "hero title",
      property: "color",
      oldValue: "#111111",
      newValue: "#D7FB57",
      source: { file: "theme.css", line: 42, selector: ".hero" },
      time: "21:10",
    },
    {
      selector: "main > h1.hero",
      tag: "h1",
      classes: "hero title",
      property: "innerText",
      oldValue: "Comprar",
      newValue: "Comprar agora <agora>",
      source: { file: "conteúdo do DOM", line: "text node", selector: "main > h1.hero" },
      time: "21:11",
    },
  ],
  notes: [
    { selector: "main > h1.hero", text: "Manter contraste AA", time: "21:12" },
    { selector: "footer .legal", text: "Revisar texto legal", time: "21:12" },
  ],
};

test("escapeHtml escapes markup and quotes", () => {
  assert.equal(escapeHtml(`<a href="x">'&'</a>`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
});

test("buildPrintReportHtml renders a printable A4 document", () => {
  const html = buildPrintReportHtml(report);
  assert.match(html, /@page \{ size: A4;/);
  assert.match(html, /Relatório de alterações visuais/);
  assert.match(html, /Resumo das alterações/);
  assert.match(html, /Alterações por elemento/);
  assert.match(html, /h1\.hero\.title/);
  assert.match(html, /theme\.css:42/);
  assert.match(html, /Manter contraste AA/);
  assert.match(html, /Notas sem alteração associada/);
  assert.match(html, /Revisar texto legal/);
});

test("buildPrintReportHtml never injects page or user markup", () => {
  const html = buildPrintReportHtml(report);
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /Comprar agora &lt;agora&gt;/);
});

test("buildPrintReportHtml shows a color swatch only for safe colors", () => {
  const html = buildPrintReportHtml(report);
  assert.match(html, /class="swatch" style="background:#D7FB57"/);

  const unsafe = buildPrintReportHtml({
    ...report,
    changes: [{ ...report.changes[0], newValue: "red; } body { display:none" }],
    notes: [],
  });
  assert.doesNotMatch(unsafe, /style="background:red/);
});

test("buildPrintReportHtml handles an empty session", () => {
  const html = buildPrintReportHtml({ title: "Página", changes: [], notes: [] });
  assert.match(html, /Nenhuma alteração registrada nesta sessão/);
  assert.doesNotMatch(html, /Resumo das alterações/);
});
