# SpriteForge Text Format (SFT) v2

SFT é um formato de texto declarativo para sprites e animações. O conteúdo importado é
interpretado somente como dado; nunca é avaliado nem executado.

## Estrutura

```text
#SPRITEFORGE 2
#SIZE largura altura

#PALETTE
.=transparent
1=#171717

#FRAME 1
#LAYER Nome da camada visible=1 locked=0
<altura linhas, cada uma com exatamente largura símbolos>
#ENDLAYER

#FPS 6
```

Consulte [`examples/animated-character.sft`](../examples/animated-character.sft) para um sprite
completo de três frames, pronto para importar no editor.

## Diretivas

- `#SPRITEFORGE 2` deve ser a primeira linha. Outras versões são rejeitadas.
- `#SIZE largura altura` é obrigatório. Cada dimensão é um inteiro entre 1 e 512.
- `#PALETTE` inicia a paleta compartilhada. Cada entrada segue o formato `símbolo=#RRGGBB`.
- `.=transparent` declara o pixel transparente reservado. Se omitido, `.` é adicionado como
  transparência. Esse símbolo não pode receber uma cor.
- Símbolos da paleta são caracteres ASCII visíveis, exceto `#` e `=`.
  A paleta aceita no máximo 256 símbolos, incluindo a transparência.
- `#FRAME número` inicia um frame. Os números devem ser positivos e únicos. A ordem da animação
  é a ordem dos frames no arquivo; são permitidos até 500 frames.
- `#LAYER nome visible=0|1 locked=0|1` inicia uma camada. `locked` pode ser omitido e assume
  `0`. Cada frame pode conter até 64 camadas.
- O mapa de cada camada deve ter exatamente `altura` linhas; cada linha deve ter exatamente
  `largura` símbolos.
- `#ENDLAYER` encerra a camada.
- `#FPS número` é opcional, assume 6 e aceita inteiros de 1 a 30.

A ordem das camadas no arquivo é de baixo para cima. A paleta é compartilhada por todos os
frames e camadas.

## Validação e limites

O parser rejeita versões não suportadas, diretivas de dimensão ou seções de paleta duplicadas,
símbolos repetidos, cores inválidas, números de frame inválidos, camadas sem encerramento,
mapas com dimensões erradas e símbolos ausentes na paleta. Os erros incluem número de linha.
São retornados no máximo 100 erros, mais um aviso resumido quando há erros adicionais.

O tamanho máximo do SFT é 4 MB. Scripts, HTML ou outros conteúdos executáveis não são aceitos.
Texto inválido não substitui o último desenho válido.

## Fluxo de edição

- Alterações textuais são interpretadas após um debounce.
- Alterações visuais são serializadas de volta para SFT.
- Pressione **Interpretar** com o editor vazio para carregar e aplicar o exemplo integrado.
- Use **Importar .SFT** para selecionar um arquivo local.
- Use **Imagem para SFT** para importar imagens PNG, JPEG, WebP e outros formatos aceitos pelo
  navegador. Antes de converter, a prévia permite ajustar largura/altura dos frames, margens e
  espaçamento, e mostra a grade resultante. Faixas totalmente transparentes podem preencher esses
  valores automaticamente; confirme para converter as células em uma única sequência de animação,
  em ordem de leitura. JPEG e imagens sem separadores transparentes exigem ajuste manual da grade.
- A exportação SFT preserva paleta, dimensões, FPS, frames, camadas, visibilidade e bloqueio.
