# Onde os prompts foram testados (v1, v2 e v3)

> **O grupo precisa preencher esta página com o que realmente aconteceu.** Não escreva aqui um ambiente que vocês não usaram.

## Como os prompts v1 e v2 foram testados

Escolha **uma** frase verdadeira e apague as outras:

- "Testamos a v1 e a v2 colando o prompt no **ChatGPT / Claude pela interface do chat**, sem API e sem chave. Por isso as respostas dos exemplos são concretas, mesmo sem chave contratada no projeto."
- "Testamos a v1 e a v2 chamando a API do provedor X com o modelo Y."
- PREENCHER (outro caso)

Data aproximada dos testes: PREENCHER · Quem testou: PREENCHER

## E a v3 (versão atual)?

- **Código:** a v3 é a que está em [`backend/src/prompts/`](../backend/src/prompts/) e em [`prompts/`](../prompts/).
- **Sem chave** (`IA_MODO=mock`): o servidor responde por regras de palavra-chave. É uma **simulação** e o app avisa isso na tela.
- **Com chave** (`IA_MODO=real`): o servidor chama o modelo de verdade. Dá para conferir antes da apresentação com `npm run ia:teste` (veja o README).
- **Testes automáticos** (`npm test`): provam a montagem da requisição e a validação da resposta usando um provedor **falso**;
  eles não são testes do modelo.
