// src/utils/erro-ia.js
// Falha técnica no fluxo de IA (provedor fora do ar, timeout, resposta inválida...).
// "codigo" é um texto curto e SEGURO (ex.: "timeout", "http_401", "json_invalido"): vai para o logs_ia.
// Nunca coloque aqui a chave da API, o texto do cliente ou o corpo da resposta do provedor.

class ErroIA extends Error {
  constructor(codigo) {
    super(codigo);
    this.name = 'ErroIA';
    this.codigo = codigo;
  }
}

module.exports = ErroIA;
