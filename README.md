# SpriteForge

SpriteForge é um editor local-first de pixel art para criar sprites em camadas e animações. Edite
visualmente ou no formato textual SFT, salve projetos no dispositivo e exporte imagens sem precisar
de conta ou backend.

## Tech Stack

- React 19 e TypeScript 5.9
- Vite 7
- Vitest e Testing Library
- Tauri 2 e Rust para o aplicativo desktop opcional

## Arquitetura e estrutura

- `src/App.tsx`: interface e orquestração do editor.
- `src/core/animation`: operações de frames e animações.
- `src/core/export`: renderização e exportação de PNG e spritesheets.
- `src/core/layers`: operações de camadas.
- `src/core/sft`: parsing, validação, serialização e conversão de imagens SFT.
- `src/core/sprite`: modelo do projeto e operações de desenho.
- `src/core/storage`: persistência local com IndexedDB.
- `src/*.test.tsx` e `src/core/**/*.test.ts`: testes próximos ao código correspondente.
- `public/icons`: ícones da interface.
- `src-tauri`: configuração e código Rust do aplicativo desktop.
- `docs`: documentação da arquitetura e do formato SFT.
- `examples`: projetos de exemplo.

## Como rodar localmente

Requisitos: Node.js e npm.

```bash
git clone https://github.com/Maycon-jeferson/SpriteForge.git
cd SpriteForge
npm install
npm run dev
```

O Vite informa no terminal o endereço local para abrir no navegador. Não é necessário configurar
um arquivo `.env`: o projeto não depende de variáveis de ambiente para executar localmente.

### Aplicativo desktop no Windows

Além de Node.js e npm, instale Rust com suporte a MSVC e Visual Studio Build Tools com a carga de
trabalho de desenvolvimento para desktop com C++. Em seguida, na raiz do projeto:

```bash
npm install
npm run desktop:dev
```

Para gerar o instalador:

```bash
npm run desktop:build
```

O instalador NSIS é gerado em `src-tauri/target/release/bundle/nsis/`. Ele inclui o instalador
offline do WebView2 e tem aproximadamente 287 MiB nesta versão.

## Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento web do Vite. |
| `npm run build` | Executa a verificação TypeScript e gera o build web em `dist/`. |
| `npm run preview` | Serve localmente o build web já gerado. |
| `npm test` | Executa os testes uma vez com Vitest. |
| `npm run desktop:dev` | Inicia o aplicativo desktop Tauri em modo de desenvolvimento. |
| `npm run desktop:build` | Gera o pacote desktop de produção. |
| `npm run tauri -- <comando>` | Encaminha um comando diretamente para a CLI do Tauri. |

Não há script de lint configurado no `package.json`.

## Funcionalidades

- Desenho em Canvas com lápis, borracha, preenchimento, conta-gotas, linha, retângulo e espelhamento.
- Zoom, grade, desfazer/refazer e exportação PNG com transparência.
- Camadas com criação, duplicação, reordenação, visibilidade e bloqueio.
- Animação com múltiplos frames, reprodução por FPS e visualização opcional do frame anterior.
- Edição textual SFT com validação e sincronização com o editor visual.
- Importação e exportação de projetos SFT, PNGs por frame e spritesheets horizontais ou verticais.
- Salvamento local em IndexedDB e recuperação do último snapshot.

Os projetos e snapshots permanecem no navegador ou WebView do dispositivo. O SFT é validado como
formato declarativo; conteúdo importado não é executado.

## Documentação adicional

- [Arquitetura e decisões técnicas](docs/architecture.md)
- [Formato e guia SFT](docs/sft-format.md)
- [Exemplo de sprite animado](examples/animated-character.sft)
