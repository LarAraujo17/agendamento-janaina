# Janaína (React Native + Expo): 63 telas

Protótipo navegável do assistente de agendamento da Janaína (Banco do Brasil).

## Como rodar
```
npm install
npx expo start ou npx expo start --tunnel
```
Depois escaneie o QR code com o Expo Go, ou use `npm run android`, `npm run ios` ou `npm run web`.

> Se o `npm install` reclamar do `package-lock.json`, rode `npx expo install @expo/vector-icons` para sincronizar a dependência dos ícones.

## Ligando o app ao back-end

O fluxo **Pedido → agência → horário → revisão → confirmação** conversa com a API (veja o README do back-end). As demais telas continuam com dados de exemplo do protótipo.

### 1. Instalar o armazenamento seguro do token
```
npx expo install expo-secure-store
```
(O token de login fica no `expo-secure-store`: Keychain no iOS e Keystore no Android. No Expo Web ele fica só na memória, porque o navegador não tem esse recurso.)

### 1b. Instalar o seletor de foto (foto de perfil)
```
npx expo install expo-image-picker
```
(Sem ele o app funciona normalmente; só o envio da foto de perfil avisa que está indisponível. Em build próprio, adicione `"expo-image-picker"` em `plugins` no `app.json` para configurar as permissões de câmera e galeria.)

### Acessibilidade e aparência
Perfil > Acessibilidade e Perfil > Idioma e aparência funcionam no app inteiro e ficam salvas no aparelho: modo escuro (ou automático), alto contraste, tamanho da letra (4 níveis), avisos por vibração e leitura de avisos para leitor de tela. O código está em `src/acessibilidade.tsx` (preferências), `src/theme.ts` (paletas) e `src/components/Txt.tsx` (`Text` e `TextInput` que escalam a letra: as telas devem importá-los daí, e não de `react-native`).

### 2. Apontar para a API
```
cp .env.example .env
```
Edite `EXPO_PUBLIC_API_URL` e **reinicie limpando o cache**: `npx expo start -c`.

| Onde o app roda | Endereço |
|---|---|
| Celular de verdade (Expo Go) | `http://IP-DO-SEU-COMPUTADOR:3333` (celular e computador na mesma rede) |
| Emulador Android | `http://10.0.2.2:3333` |
| Simulador iOS ou Expo Web | `http://localhost:3333` |

> Variáveis `EXPO_PUBLIC_*` ficam **dentro do app**, onde qualquer pessoa pode ler. Coloque só o endereço da API. Nunca chave de IA, senha ou segredo (a chave da IA fica só no servidor).

### 3. Entrar
O login usa **e-mail e senha** (a API não usa agência e conta). Como o app ainda não tem tela de cadastro, crie a conta pela coleção do Postman (`POST /auth/cadastro`) ou com:
```
curl -X POST http://localhost:3333/auth/cadastro -H "Content-Type: application/json" \
  -d '{"nome":"Seu Nome","email":"voce@email.com","senha":"Senha1234"}'
```
Depois do login o app segue para Termos e LGPD. A verificação por SMS do protótipo (tela 10) foi pulada, porque a API não tem essa etapa.

### Como o app trata as falhas
| Situação | O que acontece |
|---|---|
| A IA não entendeu, ou o texto tinha dado sensível | tela **IA não entendeu**, com o aviso da API e campo para detalhar (o texto sensível não fica guardado no app) |
| Sem internet, API fora do ar ou demora de mais de 15 s | tela **Sem conexão**; "Tentar novamente" volta para a tela que falhou e refaz a chamada |
| Erro 5xx do servidor | tela **Erro genérico**, com o código de referência para informar ao suporte |
| Token vencido (2 h) | tela **Sessão expirada** |
| Regra de negócio (ex.: horário sem vaga) | mensagem na própria tela, sem sair dela |

### Arquivos da integração
```
src/services/api.ts   único arquivo que fala com a API: token, erros padronizados e as rotas usadas
src/booking.tsx       estado do agendamento em andamento + useFalha() (decide para onde ir em cada falha)
src/utils/datas.ts    datas "AAAA-MM-DD" sem problema de fuso
.env.example          modelo do .env
```

## Estrutura
```
.
├── App.tsx              entrada do app: NavProvider + Router + BottomNav + Toast
├── index.ts             registerRootComponent(App)
├── app.json / package.json / tsconfig.json
├── assets/              ícones e splash
└── src/
    ├── navigation.tsx   go, back, replace, notify (sem biblioteca de rotas)
    ├── theme.ts         cores e raios
    ├── components/
    │   ├── ui.tsx       Screen, Button, Card, Field, Row, Toggle, StateView, Toast...
    │   └── extra.tsx    AI, AgencyCard, Summary, Chips, BottomNav...
    └── screens/
        ├── index.tsx    Router + catálogo (junta todas as seções)
        ├── names.ts     lista das telas (id, nome, seção) e o tipo ScreenId
        └── tela*/       uma pasta por seção, um arquivo por tela
```

## Pastas de telas
```
src/screens/
  telaentrada/            01-12  Splash, Onboarding1-3, Login, LoginErro, ContaBloqueada, RecuperarSenha,
                                 Biometria, DuasEtapas, Termos, Permissoes
  telainicio/             13-15  Home, HomeVazio, Notificacoes
  telaagendamento/        16-27  Pedido, IAAnalisando, IANaoEntendeu, Servicos, Agencia, SemAgencias,
                                 LocalizacaoNegada, Horario, SemHorarios, Revisao, Confirmado, FilaEspera
  telameusagendamentos/   28-35, 63  Lista, Detalhe, Reagendar, Cancelar, Reagendado, CheckIn,
                                 EmAtendimento, Avaliar, Comprovante
  teladocumentos/         36-38  OQueLevar, DetalheDocumento, TudoPronto
  telaagencias/           39-40  Mapa, DetalheAgencia
  telaperfil/             41-51  VisaoGeral, DadosPessoais, EditarContato, AgenciaPreferida, Seguranca,
                                 NotificacoesConfig, Privacidade, Acessibilidade, Aparencia, Sair, ExcluirConta
  telaajuda/              52-57  Central, FalarComPessoa, Chat, ContatoHumano, SegurancaGolpes, Sobre
  telaestados/            58-62  Carregamento, SemConexao, ErroGenerico, Manutencao, SessaoExpirada
```
Cada pasta tem um `index.ts` que liga o id da tela ao componente; `src/screens/index.tsx` junta tudo.
Da Home, o link "Ver mapa completo do protótipo" abre o catálogo com todas as telas.

## Para adicionar uma tela
1. Inclua o id em `src/screens/names.ts`.
2. Crie o arquivo na pasta da seção.
3. Registre no `index.ts` da pasta (o TypeScript avisa se algum id ficar sem componente).

## Verificar tipos
```
npx tsc --noEmit
```
