// src/utils/erro-http.js
// Erro "esperado" de regra de negócio, com o status HTTP e uma mensagem SEGURA para o cliente.
// Ex.: throw new ErroHttp(409, 'Horário sem vagas.')
// O tratador de erros responde com a mensagem; qualquer outro erro vira 500 genérico.

class ErroHttp extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.name = 'ErroHttp';
    this.status = status;
  }
}

module.exports = ErroHttp;
