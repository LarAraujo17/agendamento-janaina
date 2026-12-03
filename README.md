# Janaína

Assistente de agendamento de atendimento bancário presencial com apoio de IA (protótipo acadêmico do Squad 32).
A pessoa conta o que precisa, a IA **sugere** o serviço do catálogo, e a pessoa escolhe agência e horário e confirma.
A IA nunca cria nem altera um agendamento sozinha.

## Estrutura

```
janaina/
├── app/        App React Native/Expo (ligado à API)
├── backend/    API Node/Express/MySQL (com sql/, postman/, scripts/ e testes)
├── prompts/    Texto completo dos prompts da IA (classificacao.md e chat.md)
├── docs/       Custo da IA, equipe, mudança de stack, prompts testados, IA real x simulada
├── .gitignore
└── README.md
```

Detalhes de cada parte: [`app/README.md`](app/README.md) e [`backend/README.md`](backend/README.md).

## Requisitos

| Item | Para quê |
|---|---|
| Node.js 20 ou mais novo (e npm) | back-end e app |
| MySQL 8 (ou o do XAMPP) ligado | banco de dados |
| Expo Go no celular (ou emulador Android/simulador iOS) | rodar o app |
| Conta e chave de API da **Anthropic** ou da **OpenAI** | **só** para a IA real (`IA_MODO=real`). Sem chave, a IA roda **simulada** |

## Variáveis de ambiente

Os arquivos `.env` nunca vão para o Git; só os `.env.example` são versionados. Copie cada `.env.example` para `.env` e preencha.

### Back-end (`backend/.env`)

| Variável | Obrigatória | O que colocar |
|---|---|---|
| `DB_USER`, `DB_PASSWORD`, `DB_NAME` | sim | usuário, senha e nome do banco (`janaina`). No XAMPP: `root`, senha vazia |
| `JWT_SECRET` | sim | frase aleatória com **no mínimo 32 caracteres** |
| `DADOS_CHAVE_AES` | sim | 64 caracteres hexadecimais (32 bytes) |
| `IA_MODO` | não (padrão `mock`) | `mock` = IA **simulada**, sem provedor e sem custo; `real` = chama o modelo de verdade |
| `IA_PROVEDOR` | só no modo `real` | `anthropic` ou `openai` |
| `IA_MODELO` | só no modo `real` | nome exato do modelo no provedor, ex.: `claude-haiku-5-5` |
| `ANTHROPIC_API_KEY` ou `OPENAI_API_KEY` | só no modo `real` | chave do provedor escolhido. A chave fica **só no servidor**, nunca no app. (`IA_API_KEY` também funciona e tem prioridade) |
| `IA_TIMEOUT_MS` | não (padrão 8000) | espera máxima pelo provedor, de 1000 a 30000 |

Para gerar os segredos:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"   # JWT_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # DADOS_CHAVE_AES
```
A lista completa (porta, CORS, proxy...) está em [`backend/.env.example`](backend/.env.example).

### App (`app/.env`)

| Variável | Obrigatória | O que colocar |
|---|---|---|
| `EXPO_PUBLIC_API_URL` | sim | endereço da API (porta padrão 3333). Variáveis `EXPO_PUBLIC_*` ficam **dentro do app**: **nunca** coloque chave de IA aqui |

| Onde o app roda | Valor de `EXPO_PUBLIC_API_URL` |
|---|---|
| Celular de verdade (Expo Go) | `http://<IP do computador>:3333` (mesma rede Wi-Fi) |
| Emulador Android | `http://10.0.2.2:3333` |
| Simulador iOS / Expo Web | `http://localhost:3333` |

## Como rodar (em ordem)

### 1. Banco de dados
Rode, nesta ordem, no seu MySQL:
1. `backend/sql/schema.sql` (se já tinha o banco de antes da foto de perfil, rode só `backend/sql/migracao_perfil.sql`)
2. `backend/sql/seed.sql`
3. `backend/sql/seed_respostas.sql`

### 2. Back-end
```bash
cd backend
npm install
cp .env.example .env   # abra o .env e preencha (banco, JWT_SECRET, DADOS_CHAVE_AES...)
npm run dev
```

### 3. App
```bash
cd app
npm install
npx expo install expo-secure-store expo-image-picker
cp .env.example .env   # ajuste EXPO_PUBLIC_API_URL (tabela acima)
npx expo start -c
```

### 4. Usuário de teste
No Postman, importe `backend/postman/janaina.postman_collection.json` e use a pasta **"1. Autenticação"** para criar um usuário de teste.

## IA: real ou simulada?

| `IA_MODO` | O que acontece | O que o app mostra |
|---|---|---|
| `mock` (padrão) | o servidor responde por **palavras-chave**; nenhum modelo é chamado | aviso **"Modo demonstração"** na tela Pedido e **"Resposta simulada"** no chat |
| `real` | o servidor chama o modelo configurado, valida o JSON em código e devolve o resultado | sem aviso: a resposta veio do modelo |

**Para ligar a IA real**, no `backend/.env`:
```env
IA_MODO=real
IA_PROVEDOR=anthropic
IA_MODELO=claude-haiku-5-5
ANTHROPIC_API_KEY=sua-chave-aqui
```
Confira antes de usar: `cd backend && npm run ia:teste` (mostra a resposta bruta do modelo, o resultado depois da validação e os tokens gastos).

**Onde a IA é usada:** classificação do pedido na tela **Pedido** (`POST /servicos/interpretar`) e escolha de resposta no **chat** (`POST /chat`).
Em ambos, o texto do cliente é tratado como dado, dado sensível (CPF, cartão, senha, token) é barrado antes de chegar à IA,
a resposta do modelo só vale se passar na validação em código, e confiança abaixo de 0,6 vira "não entendi" (o app oferece a lista de serviços).

## Prompts

O texto completo dos prompts está na pasta [`prompts/`](prompts/):
[`classificacao.md`](prompts/classificacao.md) (tela Pedido) e [`chat.md`](prompts/chat.md) (chat da Janaína), com os parâmetros, a validação da saída
e o histórico de versões (v1 → v2 → v3, um commit por versão). Um teste automático garante que esses arquivos são iguais ao prompt usado no código.

## Documentação do projeto

- [`docs/custo-ia.md`](docs/custo-ia.md): custo da IA por 10 mil, 100 mil e 1 milhão de pedidos por mês, comparando um modelo menor e um maior.
- [`docs/mudanca-de-stack.md`](docs/mudanca-de-stack.md): por que a stack mudou da parcial (Flutter, NestJS, PostgreSQL, GPT-4.1) para a final.
- [`docs/prompts-testados.md`](docs/prompts-testados.md): onde as versões v1 e v2 dos prompts foram testadas.
- [`docs/ia-real-ou-simulada.md`](docs/ia-real-ou-simulada.md): o que está implementado e o que dizer na apresentação.
- [`docs/equipe.md`](docs/equipe.md): cada integrante e o que fez.

## Testes

```bash
cd backend && npm test
```
Não precisam de MySQL, de internet nem de chave: usam banco falso e um provedor de IA falso.

## Segredos

Os arquivos `.env` nunca vão para o Git; só os `.env.example` são versionados. Nunca coloque chave de IA no app.
