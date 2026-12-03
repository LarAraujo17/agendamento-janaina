# IA real ou simulada: o que dizer na apresentação

## O que existe no código

| Parte | Estado |
|---|---|
| Chamada ao provedor (Anthropic ou OpenAI), com a chave **só no servidor** | Implementada em `backend/src/services/ia.service.js` |
| Classificação da tela **Pedido** (`POST /servicos/interpretar`) | Implementada, com a validação do JSON em código |
| Chat (`POST /chat`), ligado à tela Ajuda/Chat do app | Implementado |
| Teste da chamada com um provedor falso (sem chave) | `npm test` |
| Conferência com um provedor de verdade | `npm run ia:teste` (precisa de chave) |

Toda resposta do servidor traz `ia_modo`: `"real"` ou `"mock"`. Em `mock`, o app mostra o aviso **"Modo demonstração"** na tela Pedido
e **"Resposta simulada"** no chat. Assim a simulação nunca aparece como se fosse a IA de verdade.

## Antes da apresentação

1. Preencha no `backend/.env`: `IA_MODO=real`, `IA_PROVEDOR=anthropic`, `IA_MODELO=claude-haiku-5-5` e a chave (`ANTHROPIC_API_KEY`).
2. Rode `npm run ia:teste` e veja a resposta bruta do modelo e o resultado depois da validação.
3. Suba a API (`npm run dev`) e faça um pedido no app: sem o aviso "Modo demonstração", a resposta veio do modelo.
4. Anote os tokens da linha `[ia] uso:` e atualize [`custo-ia.md`](custo-ia.md).

## O que falar

- **Com chave e `ia_modo` = real:** "A classificação do pedido chama um modelo de IA de verdade. A chave fica só no servidor, a resposta é validada em código e abaixo de 0,6 de confiança o app oferece a lista de serviços."
- **Sem chave (modo mock):** "Nesta demonstração a IA está **simulada**: o servidor responde por palavras-chave. O código que chama o modelo real, o prompt (pasta `prompts/`) e a validação da resposta já estão implementados e testados com um provedor falso; falta só a chave." Mostre o prompt e a validação.
- **Nunca** diga que uma resposta em modo mock veio de um modelo de IA.
