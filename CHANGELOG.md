# Changelog

Todas as mudanças relevantes deste projeto serão documentadas aqui.
O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/)
e o versionamento segue [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [Não publicado]

### Adicionado

- Testes de validação do pacote em `tests/manifest.test.mjs`, executáveis
  com `node --test`, sem dependências: manifest MV3 e formato da versão,
  chaves `__MSG_` presentes nos seis locales dentro dos limites do Chrome
  (nome até 75 e descrição até 132 caracteres), arquivos referenciados e
  injetados existentes, ícones PNG válidos, permissões no mínimo prometido
  e comando de teclado declarado.
- Testes unitários do gerador do relatório Markdown, executáveis com
  `node --test`, sem dependências.

### Corrigido

- Descrição em francês (`_locales/fr_FR`) tinha 135 caracteres, acima do
  limite de 132 do Chrome para a descrição curta, o que pode travar a
  publicação do pacote na Chrome Web Store. Encurtada para 113 caracteres,
  mantendo o sentido.

### Alterado

- O gerador do relatório `.md` saiu do `content.js` para o módulo puro
  `markdown-report.js`, no mesmo padrão do imprimível e do JSON. De quebra,
  o `.md` agora inclui todas as notas de cada elemento e as notas sem
  alteração associada, que antes se perdiam na exportação (o JSON já as
  mantinha), e valores com `|` ou quebra de linha não quebram mais as
  tabelas do relatório.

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
