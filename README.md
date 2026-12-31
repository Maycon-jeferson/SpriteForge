# SpriteForge

SpriteForge é um editor local de pixel art com foco futuro em edição visual e textual. A base atual foi iniciada em React + TypeScript + Vite.

## Executar

```bash
npm install
npm run dev
```

## Validar

```bash
npm test
npm run build
```

## Estrutura

- `src/core/sprite`: modelo versionado do projeto.
- `src/App.tsx`: shell visual da aplicação.
- `src/styles.css`: tema e layout responsivo.
- `docs/architecture.md`: decisões arquiteturais e plano das etapas.
- `spriteforge.html`: protótipo legado preservado durante a migração.

## Etapa 2 — Editor visual

A versão atual inclui Canvas de alta precisão, zoom, grade, lápis, borracha, preenchimento,
conta-gotas, linha, retângulo, retângulo preenchido, espelhamento, limpar, redimensionar,
desfazer/refazer e exportação PNG com transparência.
