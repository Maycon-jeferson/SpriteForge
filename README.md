# SpriteForge

Editor local-first de pixel art com Canvas, camadas, animação, edição textual SFT e exportação.
Construído em React, TypeScript e Vite; os projetos permanecem no navegador e não exigem conta
ou backend.

## Executar

```bash
npm install
npm run dev
```

## Validar

```bash
npm test
npm run build
npm run preview
```

`npm run build` gera a versão de produção em `dist/`; `npm run preview` serve esse build localmente.

## Aplicativo desktop offline (Windows)

O aplicativo desktop usa Tauri para empacotar a interface web e executá-la numa janela nativa do
Windows. Os recursos da interface são locais, e os projetos continuam sendo armazenados no
navegador/WebView da máquina, sem conta ou backend.

O instalador NSIS inclui o instalador offline do WebView2. Assim, ele pode ser instalado sem
internet mesmo quando o WebView2 não estiver presente; esse componente aumenta o arquivo para
cerca de 287 MiB nesta primeira versão. Em versões futuras do Windows, o WebView2 pode já vir
incluído no sistema.

Para desenvolver no desktop, instale Rust com MSVC e o Visual Studio Build Tools com a carga de
trabalho C++. Use `npm run desktop:dev` para abrir o aplicativo e `npm run desktop:build` para gerar
o instalador em `src-tauri/target/release/bundle/nsis/`. Os scripts npm, a configuração Tauri e o
projeto Rust ficam em `package.json` e `src-tauri/`.

## Estrutura

- `src/core/sprite`: modelo versionado do projeto.
- `src/core/sft`: parser, validação e serialização do SFT.
- `src/core/storage`: IndexedDB e validação de dados persistidos.
- `src/core/export`: geração de PNG e spritesheets.
- `src/App.tsx`: shell visual da aplicação.
- `src/styles.css`: tema e layout responsivo.
- `docs/architecture.md`: arquitetura e critérios das etapas.
- `docs/sft-format.md`: especificação e guia do SFT.
- `examples/animated-character.sft`: sprite animado de exemplo.
- `spriteforge.html`: protótipo legado preservado durante a migração.

## Etapa 2 — Editor visual

A versão atual inclui Canvas de alta precisão, zoom, grade, lápis, borracha, preenchimento,
conta-gotas, linha, retângulo, retângulo preenchido, espelhamento, limpar, redimensionar,
desfazer/refazer e exportação PNG com transparência.
Para navegar no Canvas, arraste com Espaço ou botão do meio, use Ctrl+roda para ampliar sob
o cursor, H para mão, Z para zoom, Alt+clique para reduzir, +/- para ajustar o zoom e Ctrl+0
para enquadrar o sprite.

## Etapa 3 — Sistema de camadas

O frame atual permite criar, duplicar, renomear, excluir, selecionar, mostrar, ocultar,
bloquear e alterar a ordem das camadas. A composição respeita a ordem visual e o desenho
alvo é sempre a camada ativa.

## Etapa 4 — Animação e timeline

A aplicação permite adicionar, duplicar, excluir, selecionar e reordenar frames. Cada frame
mantém suas próprias camadas. A reprodução respeita o FPS configurado e a ordem da timeline.
O frame anterior pode ser exibido como fantasma opcional sobre o Canvas, sem ser incluído no desenho ou exportação.

## Etapa 5 — Linguagem textual SFT

O projeto pode ser editado no formato SFT em um painel textual dedicado. O parser valida
versão, dimensões, paleta, frames, camadas e mapas de pixels, com erros indicando a linha.
Texto válido atualiza o visual após debounce; texto inválido preserva o último projeto válido.
O painel também mostra a contagem de linhas e marcadores numerados sincronizados com a rolagem,
para o texto atual ou o exemplo placeholder.
O editor tem altura fixa e rolagem interna para não alterar o layout da página.

## Etapa 6 — Importação e exportação

O aplicativo exporta o frame atual, todos os frames em PNG separados e spritesheets horizontais
ou verticais com transparência. Projetos completos podem ser importados e exportados como SFT,
com limite de 4 MB e validação antes da substituição do projeto atual.

## Etapa 7 — Persistência local

Projetos e snapshots de recuperação são armazenados no IndexedDB. O autosave é indicado na
barra superior; o painel Projetos permite criar, abrir, renomear, duplicar, excluir e salvar
projetos. No início, o SpriteForge restaura o último snapshot salvo automaticamente.

## Etapa 8 — Qualidade e segurança

Testes unitários e de integração cobrem o editor, SFT, camadas, frames, armazenamento e
exportação. A entrada SFT tem limite de tamanho, número limitado de erros reportados, validação
de símbolos/versões e não executa conteúdo importado. PNGs e spritesheets têm limite de área.

## Etapa 9 — Finalização

O guia SFT e o sprite de exemplo acompanham o projeto. Execute `npm test` e `npm run build`
antes de distribuir; o build pode ser conferido localmente com `npm run preview`.
A barra de ferramentas mostra ícones com rótulos acessíveis; Configurações permite ajustar
o tamanho do texto de 12 a 32 px, alternar entre temas escuro e claro e escolher português
ou inglês. Em telas menores, o tamanho aplicado é limitado para manter os controles visíveis;
o limite atual aparece nas configurações. A timeline apresenta miniaturas dos frames em uma faixa visual.
