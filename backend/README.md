# Janaína — back-end (API)

API do app **Janaína**, assistente de agendamento de atendimento bancário presencial com apoio de IA (protótipo acadêmico do Squad 32, parceria UCB e Porto Digital).

A pessoa conta o que precisa, a IA **sugere** o serviço do catálogo, e a pessoa escolhe agência e horário e confirma. Nada de IA cria, altera ou cancela agendamento: só as rotas de `/agendamentos`, e só pelo próprio usuário.

- **Stack:** Node.js 20+, Express 4, MySQL (`mysql2`), JWT, bcrypt, zod, helmet, cors, express-rate-limit
- **Fluxo interno:** `routes → controllers → models → MySQL` (validação com zod entre a rota e o controller)
- **Dados de exemplo:** agências, endereços e tempos são **fictícios**. Nada aqui é dado real do Banco do Brasil.

---

## Como rodar

### 1. Requisitos
- Node.js 20 ou mais novo
- MySQL 8 (ou o MySQL do XAMPP) com o servidor ligado

### 2. Instalar
```bash
cd backend
npm install
```

### 3. Configurar o `.env`
```bash
cp .env.example .env
```
Abra o `.env` e preencha, no mínimo:

| Variável | O que colocar |
|---|---|
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | usuário, senha e nome do banco (`janaina`). No XAMPP o usuário é `root` e a senha costuma ser vazia |
| `JWT_SECRET` | frase longa e aleatória, **mínimo 32 caracteres** |
| `DADOS_CHAVE_AES` | 64 caracteres hexadecimais (32 bytes) |
| `IA_MODO` | `mock` para desenvolver (respostas fixas, sem custo) |

Para gerar `JWT_SECRET` e `DADOS_CHAVE_AES`:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"   # JWT_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # DADOS_CHAVE_AES
```

Todas as variáveis:

| Variável | Padrão | Para que serve |
|---|---|---|
| `PORT` | `3333` | porta da API |
| `NODE_ENV` | `development` | ambiente |
| `DB_HOST` / `DB_PORT` | `localhost` / `3306` | endereço do MySQL |
| `DB_FUSO` | `-03:00` | fuso usado em `CURDATE()`/`NOW()` (Brasília) |
| `TRUST_PROXY` | `0` | quantos proxies confiáveis estão na frente da API (afeta o rate limit; em Render/Railway costuma ser `1`) |
| `JWT_EXPIRES_IN` | `2h` | validade do token |
| `CORS_ORIGINS` | `http://localhost:8081,...` | origens liberadas (vale para web/Expo Web; o app no celular não envia `Origin`) |
| `IA_MODO` | `mock` | `mock` ou `real` |
| `IA_PROVEDOR`, `IA_MODELO`, `IA_API_KEY` | — | só no modo `real` (a chave fica **só** no servidor). Em vez de `IA_API_KEY` dá para usar `ANTHROPIC_API_KEY` ou `OPENAI_API_KEY`, conforme o provedor |
| `IA_TIMEOUT_MS` | `8000` | espera máxima pelo provedor (1000 a 30000) |

### 4. Criar o banco
```bash
mysql -u root -p < sql/schema.sql          # CUIDADO: recria o banco "janaina" do zero
mysql -u root -p janaina < sql/seed.sql
mysql -u root -p janaina < sql/seed_respostas.sql
```
No phpMyAdmin do XAMPP dá para importar os três arquivos, nessa ordem.

**Já tinha o banco criado antes da foto de perfil e dos números de agência/conta?** Em vez do `schema.sql` (que apaga tudo), rode uma vez `mysql -u root -p janaina < sql/migracao_perfil.sql`. Quem já tinha conta ganha agência e conta no próximo login.

O `seed.sql` cria o admin de desenvolvimento e **horários dos próximos 14 dias** (segunda a sexta, 09h às 16h). Como as datas são relativas ao dia em que você roda o seed, **rode de novo depois de uns dias** (ou crie horários pela rota de admin) quando acabarem os horários.

> **Admin de desenvolvimento:** `admin@janaina.local` / `Janaina@Temp2026`. A senha é temporária e está no repositório: **troque antes de qualquer uso fora da sua máquina**.

### 5. Ligar
```bash
npm run dev     # reinicia sozinho ao salvar
# ou: npm start
```
Teste: abra `http://localhost:3333/saude` e deve aparecer `{"status":"ok","servico":"janaina-backend"}`.

---

## Rotas

Rotas protegidas exigem `Authorization: Bearer <token>`. O `token` vem do cadastro ou do login.

| Método | Rota | Acesso | O que faz |
|---|---|---|---|
| GET | `/saude` | público | confere se a API está no ar |
| POST | `/auth/cadastro` | público | cria conta de **cliente** e devolve `{ usuario, token }` |
| POST | `/auth/login` | público | devolve `{ usuario, token }`; `usuario` inclui `agencia` e `conta` (gerados na primeira vez e depois fixos) |
| GET | `/perfil` | cliente | nome, e-mail, agência, conta e foto do usuário logado |
| PUT | `/perfil/foto` | cliente | salva a foto de perfil (`{ foto: "data:image/jpeg;base64,..." }`, JPG/PNG/WebP, até ~1 MB) |
| DELETE | `/perfil/foto` | cliente | remove a foto de perfil |
| GET | `/servicos` | cliente | lista o catálogo de serviços |
| GET | `/servicos/:id/documentos` | cliente | documentos que o cliente deve levar |
| POST | `/servicos/interpretar` | cliente | a IA **sugere** o serviço a partir de um texto livre |
| GET | `/agencias` | cliente | agências ativas (com `?lat=&lng=` ordena por distância e devolve `distancia_km`) |
| GET | `/horarios?agenciaId=&data=AAAA-MM-DD` | cliente | horários **com vaga** em um dia |
| POST | `/agendamentos` | cliente | cria agendamento `{ servicoId, horarioId }` |
| GET | `/agendamentos` | cliente | lista **só os do usuário logado** |
| PUT | `/agendamentos/:id` | cliente | reagenda `{ horarioId }` (o protocolo continua o mesmo) |
| DELETE | `/agendamentos/:id` | cliente | cancela (o registro fica, a vaga é liberada) |
| POST | `/agendamentos/:id/checkin` | cliente | check-in no dia, a partir de 1 h antes |
| POST | `/chat` | cliente | dúvidas: a IA escolhe **qual resposta oficial** serve |
| GET/POST/PUT/DELETE | `/admin/agencias` | admin | gerencia agências (DELETE = desativar) |
| GET/POST/PUT/DELETE | `/admin/servicos` | admin | gerencia o catálogo |
| GET/POST/PUT/DELETE | `/admin/horarios` | admin | gerencia horários (POST cria em lote) |
| GET | `/admin/agendamentos` | admin | todos os agendamentos, com filtros e paginação |
| PUT | `/admin/agendamentos/:id` | admin | muda o status (`checkin`, `concluido`, `cancelado`) |

### Exemplos de resposta

`POST /servicos/interpretar` tem três resultados possíveis:

```jsonc
// 1) a IA entendeu
{ "status": "ok", "servico": { "id": 1, "codigo": "atualizacao_cadastral", "nome": "Atualização cadastral", "tempo_estimado": 20 },
  "confianca": 0.9, "resumo": "..." }

// 2) não entendeu (confiança abaixo de 0,6, "indefinido" ou qualquer falha da IA)
{ "status": "nao_entendeu", "mensagem": "Não consegui entender o que você precisa. ..." }

// 3) o texto tinha dado sensível (CPF, cartão, senha, token): NÃO vai à IA e NÃO é guardado
{ "status": "bloqueado", "aviso": "Por segurança, não envie CPF, dados de cartão, senhas, tokens ou códigos. ..." }
```

`POST /agendamentos` (201):
```jsonc
{ "agendamento": { "id": 7, "protocolo": "JAN-20261125-K4M9XP", "status": "agendado", "data": "2026-11-25", "hora": "10:00",
  "servico": { "id": 1, "codigo": "...", "nome": "...", "tempo_estimado": 20 },
  "agencia": { "id": 3, "nome": "...", "endereco": "...", "cidade": "...", "uf": "DF" } } }
```

### Erros

Todo erro vem como `{ "erro": "mensagem" }`.

| Código | Quando |
|---|---|
| 400 | dados inválidos (vem `detalhes: [{ campo, mensagem }]`, sem devolver o valor digitado) ou JSON quebrado |
| 401 | sem token, token inválido/vencido, ou e-mail/senha errados no login |
| 403 | rota de admin com token que não é de admin, ou origem CORS não permitida |
| 404 | rota, agendamento, horário ou agência inexistente |
| 409 | regra de negócio: sem vagas, horário que já passou, conflito de dia e hora, status que não permite a ação |
| 429 | rate limit |
| 500 | erro inesperado: `{ erro, referencia }`. A `referencia` aparece no log do servidor |

---

## Segurança (o que está implementado)

- **Senhas:** bcrypt custo 12. Login com mensagem única e tempo parecido para e-mail certo ou errado.
- **Token:** JWT HS256 com `sub` e `perfil`, validade de 2 h. Só HS256 é aceito.
- **Perfil e usuário nunca vêm do corpo:** o cadastro público sempre cria `cliente` (campos fora do schema são descartados pelo zod) e os controllers usam sempre `req.usuario`, vindo do token.
- **Admin em duas camadas:** `auth` + `soAdmin`, e o `soAdmin` confere no banco que a conta continua ativa e admin. Cada alteração é registrada em `logs_admin`.
- **Entrada:** validação com zod em corpo, query e parâmetros. SQL sempre parametrizado (`?`).
- **Vagas:** criar e reagendar usam transação com `SELECT ... FOR UPDATE`, então duas pessoas não pegam a última vaga ao mesmo tempo. O banco impede protocolo repetido (índice único).
- **IA:** a chave fica só no `.env` do servidor. A resposta do modelo é validada em código (JSON, serviço do catálogo, confiança 0 a 1, resumo curto e sem link ou dado sensível). O tempo estimado vem do banco, não da IA. O chat só entrega textos da tabela `respostas_oficiais`.
- **Dado sensível:** CPF, cartão, senha e token no texto são barrados antes da IA.
- **Rate limit:** geral (300 por 15 min por IP), login (10 falhas por 15 min), cadastro (5 por hora) e IA (20 por 10 min **por usuário**).
- **HTTP:** helmet, CORS restrito, corpo JSON de até 10 kb, `Cache-Control: no-store`, `X-Powered-By` desligado.
- **Erros e logs:** o cliente recebe mensagem genérica; os detalhes vão só para o log, sem corpo da requisição e sem query string.

---

## IA: modo `mock` e modo `real`

- **`mock`** (padrão): respostas **simuladas** por palavra-chave. Não chama provedor nenhum. Use para desenvolver e para rodar a coleção do Postman.
- **`real`**: chama o provedor definido em `IA_PROVEDOR` (`anthropic` ou `openai`) com o modelo de `IA_MODELO`. Exige `IA_MODELO` e a chave (`IA_API_KEY`, ou `ANTHROPIC_API_KEY` / `OPENAI_API_KEY`). Confira o nome exato do modelo na documentação do provedor (ex.: `claude-haiku-5-5`).

Em qualquer modo, falha, timeout, JSON inválido ou confiança baixa viram `nao_entendeu`, e o app oferece a lista de serviços.

**A resposta diz se foi simulada:** toda resposta de `POST /servicos/interpretar` e `POST /chat` traz `"ia_modo": "mock"` ou `"real"`. O app usa esse campo para avisar "Modo demonstração" quando a IA está simulada.

**Conferir a IA real antes de apresentar:**
```bash
# com IA_MODO=real e a chave no .env
npm run ia:teste
npm run ia:teste -- "esqueci minha senha do app"
```
Mostra a resposta bruta do modelo, o resultado depois da validação em código e a linha `[ia] uso: ... tokens_entrada=... tokens_saida=...` (só números; serve para o cálculo de [`docs/custo-ia.md`](../docs/custo-ia.md)).

**Prompts:** texto completo em [`../prompts/`](../prompts/) (`classificacao.md` e `chat.md`); código em `src/prompts/`.

---

## Testar

### Testes automáticos
```bash
npm test
```
Cobrem a camada de IA (validação da resposta, bloqueio de dado sensível, fluxo de `interpretar` e `chat`, o caminho do modo `real` com um provedor falso e a igualdade entre `prompts/*.md` e o código) e a de admin (middleware `soAdmin`, montagem do UPDATE, transições de status e proteção de todas as rotas `/admin`). Usam banco falso: não precisam do MySQL.

### Coleção do Postman
Arquivo: [`postman/janaina.postman_collection.json`](postman/janaina.postman_collection.json)

1. No Postman: **Import** → escolha o arquivo.
2. Confira a variável `baseUrl` da coleção (padrão `http://localhost:3333`).
3. Com a API no ar e o banco populado (`schema`, `seed`, `seed_respostas`) e `IA_MODO=mock`, clique em **Run collection** e rode **na ordem**.

A coleção tem 50 requisições em 7 pastas (saúde, autenticação, catálogo, IA, agendamentos, admin, segurança e erros). Ela cria um cliente novo a cada execução, guarda tokens e ids nas variáveis e confere status e conteúdo de cada resposta, inclusive os casos que **precisam** ser recusados (sem token, token falso, cliente em rota de admin, JSON quebrado, tentativa de virar admin pelo cadastro).

Observações:
- **Check-in:** só abre no dia do atendimento. Como a coleção agenda para outro dia, o esperado é `409` (o teste aceita 200 ou 409).
- **Limites:** cada execução gasta 1 cadastro (limite de 5 por hora) e algumas falhas de login. Se aparecer `429`, espere ou reinicie a API (os contadores ficam na memória).
- **Sem horários:** se `GET /horarios` vier vazio, rode o `seed.sql` de novo.
- **Admin:** as variáveis `adminEmail` e `adminSenha` da coleção usam a senha temporária do seed. Se você trocou a senha, atualize aí.

---

## Conectando o app (Expo)

No app, crie o `.env` com `EXPO_PUBLIC_API_URL` apontando para esta API:

| Onde o app roda | Endereço |
|---|---|
| Celular de verdade (Expo Go) | `http://IP-DO-SEU-COMPUTADOR:3333` (mesma rede Wi-Fi) |
| Emulador Android | `http://10.0.2.2:3333` |
| Simulador iOS ou Expo Web | `http://localhost:3333` |

Para o celular alcançar o computador, libere a porta 3333 no firewall. O app no celular não envia `Origin`, então o CORS não atrapalha. Para o **Expo Web**, mantenha a origem do navegador em `CORS_ORIGINS`. Detalhes no README do app.

---

## Estrutura

```
backend/
├── server.js               liga o servidor (confere .env e banco)
├── sql/                    schema.sql, seed.sql, seed_respostas.sql
├── postman/                coleção de testes das rotas
├── test/                   testes automáticos (node --test)
└── src/
    ├── app.js              monta o Express (helmet, cors, rate limit, rotas, erros)
    ├── config/db.js        pool do MySQL
    ├── routes/             uma por área (auth, servicos, agencias, horarios, agendamentos, chat, admin)
    ├── controllers/        recebe a requisição e responde
    ├── models/             consultas SQL e regras com transação
    ├── validators/         schemas do zod (entrada) e validação da resposta da IA (saída)
    ├── middlewares/        auth, so-admin, validar, rate-limit, erros
    ├── services/ia.service.js   único arquivo que fala com o provedor de IA
    ├── prompts/            instruções enviadas à IA
    └── utils/              protocolo, dados sensíveis, transação, erros
```

---

## Limitações conhecidas (protótipo)

- O rate limit guarda os contadores **na memória**: com mais de uma instância seria preciso um armazenamento compartilhado (ex.: Redis).
- Não há renovação de token (refresh): ao vencer (2 h), a pessoa entra de novo.
- Não há verificação em duas etapas, recuperação de senha nem exclusão de conta pela API.
- A fila de espera e as notificações do protótipo ainda não existem no back-end.
- Em produção: HTTPS obrigatório, `NODE_ENV=production`, `TRUST_PROXY` correto, senha do admin trocada e `CORS_ORIGINS` só com o que você usa.
