# SpriteForge — Planejamento inicial

## Decisões arquiteturais

- Aplicação React + TypeScript + Vite, executada integralmente no navegador.
- Estado do projeto separado da interface em um modelo tipado versionado.
- Canvas/API de renderização isolada em módulos futuros; nesta etapa a fundação cria o modelo e o shell.
- SFT será mantido como formato textual independente da implementação visual.
- IndexedDB será reservado à persistência completa; nenhum dado gráfico dependerá exclusivamente de localStorage.
- Arquivo `spriteforge.html` é preservado como protótipo legado até a migração ser validada.

## Modelo de dados versionado

O modelo atual contém metadados do projeto, resolução, FPS, paleta compartilhada e uma lista de frames. Cada frame contém camadas independentes com pixels, visibilidade e estado de bloqueio.

O campo `schemaVersion` permite migrações explícitas. Limites iniciais seguros:

- Dimensão máxima: 512 × 512.
- Máximo de frames: 500.
- Máximo de camadas: 64.
- Máximo de pixels por projeto: 262.144 por frame/camada.

## Especificação inicial SFT

Formato planejado:

```text
#SPRITEFORGE 2
#SIZE largura altura

#PALETTE
.=transparent
1=#171717

#FRAME 1
#LAYER Camada 1 visible=1 locked=0
<altura linhas de exatamente largura caracteres>
#ENDLAYER
```

Regras:

- `#SPRITEFORGE 2` identifica a versão suportada.
- `#SIZE` define largura e altura.
- `.` representa transparência.
- Cada símbolo deve existir uma única vez na paleta.
- Cada mapa deve ter exatamente a largura e altura declaradas.
- Cores HEX devem ser válidas.
- Paletas podem ser compartilhadas por todos os frames.
- Arquivos com símbolos ausentes, dimensões inválidas, diretivas duplicadas ou estruturas não fechadas serão rejeitados com número de linha.

## Critérios de aceitação por etapa

### Etapa 1 — Fundação
- Projeto React/TypeScript/Vite executável.
- Estrutura modular criada.
- Modelo tipado do projeto e testes básicos.
- Layout principal responsivo preservando a identidade visual.

### Etapa 2 — Editor visual
- Canvas com desenho preciso, ferramentas essenciais, zoom, grade e histórico.

### Etapa 3 — Camadas
- CRUD, visibilidade, bloqueio e composição independente.

### Etapa 4 — Animação
- Frames completos, duplicação, exclusão, reordenação e reprodução por FPS.

### Etapa 5 — SFT
- Parser e serializer seguros, validação por linha e sincronização bidirecional com debounce.

### Etapa 6 — Importação/exportação
- PNG, spritesheets e projetos SFT importáveis/exportáveis.

### Etapa 7 — Persistência
- IndexedDB, autosave, recuperação, renomeação, duplicação e exclusão.

### Etapa 8 — Qualidade
- Testes unitários, integração, interface, exportação e reauditoria AppSec.

## Riscos e controles

- Arquivos grandes podem consumir memória: limites rígidos de dimensões, frames e camadas.
- Texto importado não executa código: parsing declarativo apenas.
- Entrada malformada não descarta estado válido: parser deverá operar por tentativa e manter o último estado válido.
- Remoção de cores usadas exige confirmação e substituição.
- Exportação deve preservar transparência.
