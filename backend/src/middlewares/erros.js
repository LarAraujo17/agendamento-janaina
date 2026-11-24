// src/middlewares/erros.js
// Tratamento central de erros. Regra: o CLIENTE recebe uma mensagem genérica (e segura);
// os DETALHES (mensagem técnica, pilha, código do MySQL) vão só para o log do servidor.

const crypto = require('crypto');
const ErroHttp = require('../utils/erro-http');

// 404: nenhuma rota respondeu.
function naoEncontrado(req, res) {
  res.status(404).json({ erro: 'Rota não encontrada.' });
}

// Registra o erro no log, SEM corpo da requisição (pode ter senha) e SEM query string (pode ter localização).
function registrar(err, req, referencia) {
  console.error(
    JSON.stringify({
      nivel: 'erro',
      referencia,
      quando: new Date().toISOString(),
      metodo: req.method,
      rota: req.path,
      usuario: req.usuario ? req.usuario.id : null,
      codigo: err.code || null,
      mensagem: err.message,
      pilha: err.stack,
    })
  );
}

// O Express reconhece um tratador de erros pelos 4 parâmetros (err, req, res, next).
// eslint-disable-next-line no-unused-vars
function tratadorErros(err, req, res, next) {
  // Se a resposta já começou a ser enviada, só o Express pode encerrar a conexão.
  if (res.headersSent) return next(err);

  // Erro de regra de negócio, com mensagem segura (ex.: "Este horário não tem mais vagas.").
  if (err instanceof ErroHttp) {
    return res.status(err.status).json({ erro: err.message });
  }

  // Erros de leitura do corpo da requisição (culpa do cliente, não do servidor).
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ erro: 'Requisição muito grande.' });
  }

  // Qualquer outro erro 4xx vindo de biblioteca: devolve o status, mas com texto genérico.
  const status = err.status || err.statusCode;
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    return res.status(status).json({ erro: 'Requisição inválida.' });
  }

  // Erro inesperado (bug, banco fora do ar...). O cliente recebe só uma referência para informar ao suporte.
  const referencia = crypto.randomBytes(4).toString('hex');
  registrar(err, req, referencia);
  return res.status(500).json({
    erro: 'Erro interno. Tente novamente mais tarde.',
    referencia,
  });
}

module.exports = { naoEncontrado, tratadorErros };
