import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const { buildMarkdownReport } = require("../markdown-report.js");

const report = {
  title: "Loja",
  url: "https://example.com/",
  viewport: "1440 × 900 px",
  generatedAt: "25/12/2026, 14:30:00",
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
      time: "14:28",
    },
    {
      id: "change-2",
      selector: "main > h1.hero",
      tag: "h1",
      classes: "hero title",
      html: '<h1 class="hero title">Comprar</h1>',
      property: "innerText",
      oldValue: "Comprar | agora",
      newValue: "Comprar\nagora",
      source: { kind: "inline", file: "conteúdo do DOM", line: "text node", selector: "main > h1.hero" },
      time: "14:29",
    },
  ],
  notes: [
    { id: "note-1", selector: "main > h1.hero", text: "Manter contraste AA", time: "14:29" },
    { id: "note-2", selector: "main > h1.hero", text: "Não mexer no espaçamento", time: "14:29" },
    { id: "note-3", selector: "footer .legal", text: "Revisar texto legal", time: "14:30" },
  ],
};

test("buildMarkdownReport emits session context, summary and per-element diff", () => {
  const md = buildMarkdownReport(report);
  assert.ok(md.startsWith("# Visual Edits Report\n"));
  assert.ok(md.includes("| URL | `https://example.com/` |"));
  assert.ok(md.includes("| Viewport | `1440 × 900 px` |"));
  assert.ok(md.includes("| Alterações | `2` |"));
  assert.ok(md.includes("### 3.1 `h1.hero.title`"));
  assert.ok(md.includes("`theme.css:42` → seletor `.hero`"));
  assert.ok(md.includes("## 4. Instruções para o agente"));
  assert.ok(md.endsWith("gerado localmente._\n"));
});

test("buildMarkdownReport escapes pipes and line breaks inside table cells", () => {
  const md = buildMarkdownReport(report);
  assert.ok(md.includes("`Comprar \\| agora`"));
  assert.ok(md.includes("`Comprar<br>agora`"));
});

test("buildMarkdownReport keeps every note, including orphans", () => {
  const md = buildMarkdownReport(report);
  assert.ok(md.includes("> Manter contraste AA"));
  assert.ok(md.includes("> Não mexer no espaçamento"));
  assert.ok(md.includes("### Notas sem alteração associada"));
  assert.ok(md.includes("**Seletor** `footer .legal`"));
  assert.ok(md.includes("> Revisar texto legal"));
});

test("buildMarkdownReport handles an empty session with notes only", () => {
  const md = buildMarkdownReport({
    title: "",
    url: "https://example.com/",
    viewport: "800 × 600 px",
    generatedAt: "25/12/2026, 14:30:00",
    changes: [],
    notes: [{ id: "note-1", selector: "footer .legal", text: "Revisar texto legal" }],
  });
  assert.ok(md.includes("| Title | — |"));
  assert.ok(md.includes("_Nenhuma alteração registrada nesta sessão._"));
  assert.ok(md.includes("> Revisar texto legal"));
});

test("buildMarkdownReport survives missing classes and missing style source", () => {
  const md = buildMarkdownReport({
    title: "Página",
    url: "https://example.com/",
    viewport: "800 × 600 px",
    generatedAt: "25/12/2026, 14:30:00",
    changes: [
      {
        selector: "main > p",
        tag: "p",
        classes: "",
        html: "",
        property: "font-size",
        oldValue: "16px",
        newValue: "18px",
      },
    ],
    notes: [],
  });
  assert.ok(md.includes("| 1 | `p` | `font-size` |"));
  assert.ok(md.includes("### 3.1 `p`"));
  assert.ok(md.includes("Origem não identificada"));
  assert.ok(md.includes("> —"));
});
