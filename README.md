# Janaína

Assistente de agendamento de atendimento bancário presencial com apoio de IA (protótipo acadêmico do Squad 32). A pessoa conta o que precisa, a IA sugere o serviço do catálogo, e a pessoa escolhe agência e horário e confirma.

## Estrutura

```
janaina/
├── app/        App React Native/Expo (já ligado à API)
├── backend/    API Node/Express/MySQL (com sql/, postman/ e testes)
├── .gitignore
└── README.md
```

Detalhes de cada parte: [`app/README.md`](app/README.md) e [`backend/README.md`](backend/README.md).

## Como rodar (em ordem)

**Requisitos:** Node.js 20+, MySQL 8 (ou o do XAMPP) ligado.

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
cp .env.example .env   # ajuste EXPO_PUBLIC_API_URL (veja abaixo)
npx expo start -c
```

`EXPO_PUBLIC_API_URL` (porta padrão 3333):

| Onde o app roda | Endereço |
|---|---|
| Celular de verdade (Expo Go) | `http://<IP do computador>:3333` (mesma rede Wi-Fi) |
| Emulador Android | `http://10.0.2.2:3333` |
| Simulador iOS / Expo Web | `http://localhost:3333` |

### 4. Usuário de teste
No Postman, importe `backend/postman/janaina.postman_collection.json` e use a pasta **"1. Autenticação"** para criar um usuário de teste.

## Segredos
Os arquivos `.env` nunca vão para o Git; só os `.env.example` são versionados.
