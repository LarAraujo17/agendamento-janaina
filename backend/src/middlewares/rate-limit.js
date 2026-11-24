// src/middlewares/rate-limit.js
// Limites de requisições (rate limit): barram robôs e tentativas de adivinhar senha.
// Ao estourar o limite, a API responde 429 ("Too Many Requests") e a pessoa precisa esperar a janela passar.
//
// Atenção: o contador fica na MEMÓRIA do servidor. Serve para o protótipo (uma instância só).
// Com várias instâncias, seria preciso um armazenamento compartilhado (ex.: Redis).

const rateLimit = require('express-rate-limit');

function criarLimitador({ janelaMinutos, max, mensagem, chave, ignorarSucessos = false }) {
  const opcoes = {
    windowMs: janelaMinutos * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-7', // envia os cabeçalhos RateLimit-* para o app saber quanto resta
    legacyHeaders: false,
    skipSuccessfulRequests: ignorarSucessos,
    handler: (req, res) => res.status(429).json({ erro: mensagem }),
  };
  // Só define a chave se foi informada (senão vale o padrão: o IP de quem chama).
  if (chave) opcoes.keyGenerator = chave;
  return rateLimit(opcoes);
}

// Geral: vale para a API toda (por IP). Folgado, só para barrar abuso.
const limitadorGeral = criarLimitador({
  janelaMinutos: 15,
  max: 300,
  mensagem: 'Muitas requisições. Aguarde alguns minutos e tente de novo.',
});

// Login: bem mais rígido. Só as tentativas que FALHAM contam (login certo não gasta o limite).
const limitadorLogin = criarLimitador({
  janelaMinutos: 15,
  max: 10,
  ignorarSucessos: true,
  mensagem: 'Muitas tentativas de login. Aguarde 15 minutos e tente de novo.',
});

// Cadastro: evita criação de contas em massa.
const limitadorCadastro = criarLimitador({
  janelaMinutos: 60,
  max: 5,
  mensagem: 'Muitos cadastros a partir desta conexão. Tente de novo mais tarde.',
});

// IA: cada chamada custa dinheiro, então o limite é por USUÁRIO (vem do token), não por IP.
// Use sempre DEPOIS do middleware auth. (Será aplicado nas rotas de IA na etapa 7.)
const limitadorIA = criarLimitador({
  janelaMinutos: 10,
  max: 20,
  chave: (req) => (req.usuario ? `usuario:${req.usuario.id}` : 'sem-usuario'),
  mensagem: 'Você usou o assistente muitas vezes seguidas. Aguarde alguns minutos.',
});

module.exports = { limitadorGeral, limitadorLogin, limitadorCadastro, limitadorIA };
