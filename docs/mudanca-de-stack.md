# Mudança de stack: da parcial para a entrega final

Na entrega parcial a proposta era **Flutter + NestJS + PostgreSQL + GPT-4.1**. A entrega final usa **React Native/Expo + Node/Express + MySQL**,
com o provedor de IA configurável. A mudança foi deliberada e está explicada abaixo.

| Camada | Parcial | Final | Por que mudamos |
|---|---|---|---|
| App mobile | Flutter | React Native (Expo) | A atividade pede app em React Native, e era a tecnologia que a equipe sabia usar *(confirmar com o grupo)*; aprender Dart/Flutter em paralelo colocaria em risco a entrega do app funcionando. O Expo Go também deixa qualquer pessoa testar o app no celular sem instalar nada. |
| Back-end | NestJS | Node.js + Express | Mesma linguagem do app (JavaScript/TypeScript), menos conceitos para aprender e uma API pequena, com rotas → controllers → models → MySQL, fácil de explicar e testar. *(confirmar com o grupo)* |
| Banco de dados | PostgreSQL | MySQL (XAMPP/phpMyAdmin) | O ambiente do XAMPP/phpMyAdmin já estava rodando; os dados do projeto (serviços, agências, horários, agendamentos) cabem bem num modelo relacional simples. *(confirmar com o grupo)* |
| IA | GPT-4.1 | Provedor configurável (`IA_PROVEDOR`: Anthropic ou OpenAI) e modelo escolhido por custo | O prompt e a validação não dependem de um modelo específico. A escolha do modelo foi feita pelo custo e pela dificuldade da tarefa (veja [`custo-ia.md`](custo-ia.md)). |

## O que **não** mudou

- O problema, as personas (Carlos, Ana e Patrícia) e as histórias de usuário.
- A arquitetura de segurança da proposta: um **servidor intermediário guarda a chave da IA** (o app nunca a vê), a resposta da IA é **validada em código**,
  há **limiar de confiança 0,6** e **limite de requisições por usuário**.
- A IA **só sugere**; a pessoa confirma antes de qualquer agendamento.

## Aprendizado (para o item de aprendizados da apresentação)

Escolher tecnologia pelo que o grupo consegue **entregar e explicar**, e não só pelo que parecia melhor no papel, fez o projeto avançar:
o app, a API, o banco e a camada de IA funcionam de ponta a ponta. A troca também mostrou o valor de manter a IA isolada num único arquivo
no servidor (`ia.service.js`): trocar de modelo ou de provedor virou mudar uma linha do `.env`, sem mexer no app.
