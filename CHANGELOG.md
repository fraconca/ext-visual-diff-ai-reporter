# Changelog

Todas as mudanças relevantes deste projeto serão documentadas aqui.
O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/)
e o versionamento segue [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [Não publicado]

### Adicionado

- Botão **Exportar (.json)**, que baixa o relatório estruturado em JSON com
  schema versionado (`schemaVersion`), contexto da sessão, resumo, alterações
  agrupadas por elemento com antes/depois e origem do estilo, notas vinculadas
  e notas sem alteração associada, para consumo por scripts e agentes.
- Botão **Imprimir relatório**, que gera uma página formatada para A4 com o
  contexto da sessão, o resumo das alterações, o antes/depois por elemento e
  as notas, pronta para imprimir, salvar em PDF ou enviar por email.
- Testes unitários do gerador do relatório imprimível, executáveis com
  `node --test`, sem dependências.

## [1.0.0]

### Adicionado

- Inspetor visual em Shadow DOM fechado, injetado sob demanda.
- Edição ao vivo de conteúdo, tipografia, cores e espaçamentos.
- Notas vinculadas a elementos e exportação do relatório em Markdown.
