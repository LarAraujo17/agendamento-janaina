# Custo da IA (Janaína)

Cálculo do custo da IA por volume de pedidos, com os preços **oficiais da Anthropic** (tabela de preços de 09/11/2026,
conferida em 02/12/2026). Preços em dólares por 1 milhão de tokens (MTok), sem cache e sem lote.

## Escolha

- **Provedor:** Anthropic (API Claude). O servidor também aceita OpenAI (`IA_PROVEDOR=openai`), mas o cálculo usa um só provedor.
- **Modelo menor (escolhido):** Claude Haiku 5.5 (`claude-haiku-5-5`).
- **Modelo maior (comparação):** Claude Sonnet 5.5 (`claude-sonnet-5-5`).

| Modelo | Entrada (por MTok) | Saída (por MTok) | Fonte oficial |
|---|---|---|---|
| Claude Haiku 5.5 (prompts até 100 mil tokens) | US$ 0,10 | US$ 0,50 | [anthropic.com/claude/haiku](https://anthropic.com/claude/haiku) |
| Claude Sonnet 5.5 | US$ 2,00 | US$ 10,00 | [Tabela oficial de preços (PDF, 09/11/2026)](https://assets.claude.com/aebb79ac9765c5dabd2aa7225d82ef0018306c08.pdf) e [documentação de preços](https://platform.claude.com/docs/en/about-claude/pricing) |

Preços mudam. Antes da apresentação, confira de novo a página de preços.

## Tokens por chamada

Os prompts são os de [`prompts/`](../prompts/). O servidor faz **1 chamada de classificação por pedido** (tela Pedido).

| Chamada | Entrada (tokens) | Saída (tokens) | Como foi estimado |
|---|---|---|---|
| Classificação do pedido | **500** | **60** | prompt de sistema com 4 serviços ≈ 1.200 caracteres (≈ 360 tokens) + pedido de até 400 caracteres (≈ 130 tokens); a saída é um JSON curto |
| Mensagem do chat (opcional) | 350 | 20 | prompt com 8 perguntas ≈ 900 caracteres (≈ 280 tokens) + mensagem; a saída é só `{"resposta_id":…,"confianca":…}` |

**Isto é uma estimativa** (≈ 3,3 caracteres por token em português), feita sem o contador oficial de tokens.
O valor real aparece em cada chamada real do servidor, na linha `[ia] uso: ... tokens_entrada=... tokens_saida=...`
(só números, nunca o texto do cliente). Para medir: `cd backend && npm run ia:teste` com `IA_MODO=real`, depois troque os números da tabela acima.

## Fórmula

```
custo por chamada = (tokens de entrada × preço de entrada + tokens de saída × preço de saída) ÷ 1.000.000
custo por mês     = custo por chamada × pedidos por mês
```

Exemplo, classificação com Haiku 5.5: (500 × 0,10 + 60 × 0,50) ÷ 1.000.000 = **US$ 0,00008** por pedido.

## Resultado: classificação do pedido (1 chamada por pedido)

| Pedidos por mês | Haiku 5.5 | Sonnet 5.5 |
|---|---|---|
| Custo por pedido | US$ 0,00008 | US$ 0,0016 |
| 10 mil | **US$ 0,80** | US$ 16,00 |
| 100 mil | **US$ 8,00** | US$ 160,00 |
| 1 milhão | **US$ 80,00** | US$ 1.600,00 |

Se cada pedido também usar **1 mensagem de chat** (350 tokens de entrada e 20 de saída), o total por pedido passa a US$ 0,000125 (Haiku)
e US$ 0,0025 (Sonnet): em 1 milhão de pedidos, **US$ 125** e **US$ 2.500**.

**Pior caso:** se o modelo sempre gastasse o teto de saída configurado (`max_tokens` = 400), o custo por chamada seria US$ 0,00025 (Haiku) e US$ 0,005 (Sonnet).
Em 1 milhão de pedidos: US$ 250 e US$ 5.000. O teto de saída existe justamente para limitar esse risco.

## Trade-off custo × qualidade

- O Sonnet 5.5 custa **20 vezes mais** que o Haiku 5.5 nesta tarefa (a mesma razão vale para entrada e saída).
- A tarefa é **simples e bem delimitada**: escolher 1 entre poucos serviços de um catálogo fechado e devolver um JSON curto.
  É o tipo de trabalho em que um modelo menor costuma bastar; o maior só compensaria se o catálogo crescesse muito
  (dezenas de serviços parecidos) ou se os pedidos fossem longos e ambíguos.
- O sistema **não depende só da qualidade do modelo**: a resposta é validada em código, abaixo de 0,6 de confiança vira "não entendi"
  e a pessoa pode escolher o serviço numa lista. Um erro do modelo menor custa um clique a mais, não um agendamento errado
  (a IA só sugere; quem confirma é a pessoa).
- O limite de uso por usuário (20 chamadas a cada 10 minutos) coloca um teto no gasto por pessoa, mesmo com um usuário mal-intencionado.
- **Decisão:** usar o Haiku 5.5 e só trocar para o Sonnet 5.5 se o teste de qualidade abaixo mostrar que o menor erra demais.

### Teste de qualidade (a preencher pelo grupo)

Monte 30 pedidos de exemplo (inclua alguns confusos, fora do catálogo e com tentativa de enganar a IA), rode os dois modelos
(`IA_MODELO=claude-haiku-5-5` e depois `IA_MODELO=claude-sonnet-5-5`, com `npm run ia:teste -- "pedido"`) e anote:

| Modelo | Acertos em 30 pedidos | Virou "não entendi" | Erros graves |
|---|---|---|---|
| Haiku 5.5 | PREENCHER | PREENCHER | PREENCHER |
| Sonnet 5.5 | PREENCHER | PREENCHER | PREENCHER |

Não apresente a taxa de acerto antes de medir.
