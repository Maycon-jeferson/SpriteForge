# Instruções para Copilot

Ao alterar este projeto React com TypeScript, siga estas diretrizes:

## Clean Code e React

- Mantenha componentes pequenos e focados na interface. Extraia lógica de negócio, estado complexo e efeitos para custom hooks quando isso melhorar a coesão; não crie hooks apenas para mover código trivial.
- Use `PascalCase` para componentes, `use` no início dos nomes de hooks, `handle` para manipuladores de eventos e `on` para props de eventos.
- Dê nomes descritivos às variáveis booleanas, usando prefixos como `is`, `has`, `should` ou `can`.
- Evite valores mágicos: extraia limites e configurações fixas para constantes nomeadas em `UPPER_SNAKE_CASE`.
- Prefira retornos antecipados para estados inválidos, vazios, de carregamento ou erro; evite condicionais aninhadas e ternários complexos no JSX.
- Dê nomes claros às condições de renderização com múltiplos critérios.
- Divida componentes quando o JSX ou as responsabilidades crescerem demais. Prefira composição com `children` a prop drilling excessivo.
- Mantenha props e retornos de hooks explicitamente tipados; prefira tipos precisos a casts que contornem a verificação do TypeScript.

## Comentários e manutenção

- Escreva código autodocumentado; não comente ações que já estejam claras pelos nomes.
- Comente brevemente apenas o motivo de uma regra de negócio, workaround, expressão complexa ou efeito colateral não óbvio.
- Ao criar ou refatorar `src/App.tsx`, organize responsabilidades em blocos lógicos e identifique as seções principais com comentários curtos em português.
- Ao criar ou alterar `src/styles.css`, agrupe as regras por finalidade: variáveis e temas, estilos base, layout, componentes, diálogos e responsividade. Identifique as seções e os breakpoints com comentários curtos em português; não comente cada seletor ou declaração.
- Mantenha regras de estilo próximas da seção correspondente. Ao reorganizar CSS, preserve a ordem da cascata e não altere especificidade ou comportamento visual sem que isso faça parte do pedido.
- Não mantenha código morto ou blocos antigos comentados.
- Preserve o comportamento e os padrões existentes. Faça alterações cirúrgicas, sem refatorações alheias ao pedido.
- Reutilize helpers e padrões já existentes antes de introduzir abstrações novas.
- Adicione ou atualize testes focados para comportamentos introduzidos ou corrigidos.
- Execute a validação mais específica que cubra a alteração, como testes relevantes e `npm run build`.
