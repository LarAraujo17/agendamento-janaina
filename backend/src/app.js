// src/app.js
// Monta a aplicação Express (sem ligar a porta). O server.js é quem liga.
// Fluxo do projeto: routes -> controllers -> models -> MySQL.

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const ErroHttp = require('./utils/erro-http');
const { limitadorGeral } = require('./middlewares/rate-limit');
const { naoEncontrado, tratadorErros } = require('./middlewares/erros');

const app = express();

// Esconde o cabeçalho "X-Powered-By: Express" (não entrega a tecnologia usada).
app.disable('x-powered-by');

// Atrás de proxy/hospedagem (Render, Nginx...), o IP real do cliente vem num cabeçalho.
// TRUST_PROXY = quantos proxies confiáveis existem na frente da API (0 = nenhum, o padrão).
// Se isto estiver errado, o rate limit vê todo mundo como o mesmo IP.
const saltosProxy = Number.parseInt(process.env.TRUST_PROXY, 10);
if (Number.isInteger(saltosProxy) && saltosProxy > 0) {
  app.set('trust proxy', saltosProxy);
}

// helmet: cabeçalhos de segurança HTTP padrão.
app.use(helmet());

// CORS restrito: só as origens listadas em CORS_ORIGINS no .env.
// Requisições sem "Origin" (app mobile, Postman) passam normalmente.
const origensPermitidas = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origem, callback) {
      if (!origem || origensPermitidas.includes(origem)) return callback(null, true);
      return callback(new ErroHttp(403, 'Origem não permitida.'));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  })
);

// Rota de saúde: fica ANTES do rate limit para monitoramento não ser bloqueado.
app.get('/saude', (req, res) => {
  res.json({ status: 'ok', servico: 'janaina-backend' });
});

// Limite geral de requisições por IP.
app.use(limitadorGeral);

// As respostas têm dados pessoais e tokens: proíbe guardar em cache.
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// Perfil (foto): fica ANTES do leitor de JSON padrão porque aceita um corpo maior (a foto em base64).
// O auth vem primeiro: quem não está logado nem chega a enviar o corpo grande.
app.use('/perfil', require('./middlewares/auth'), express.json({ limit: '1600kb' }), require('./routes/perfil.routes'));

// Corpo JSON com limite pequeno: nossas requisições são curtas.
app.use(express.json({ limit: '10kb' }));

// Rotas da API
app.use('/auth', require('./routes/auth.routes'));
app.use('/servicos', require('./routes/servicos.routes'));
app.use('/agencias', require('./routes/agencias.routes'));
app.use('/horarios', require('./routes/horarios.routes'));
app.use('/agendamentos', require('./routes/agendamentos.routes'));
app.use('/chat', require('./routes/chat.routes'));
// POST /servicos/interpretar (IA) está em routes/servicos.routes.js
app.use('/admin', require('./routes/admin.routes')); // só perfil admin

// Sempre por último: 404 e tratador central de erros.
app.use(naoEncontrado);
app.use(tratadorErros);

module.exports = app;
