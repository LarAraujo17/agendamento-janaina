// src/models/admin-log.model.js
// Log de ações do admin (tabela logs_admin): quem fez o quê, em qual registro e quando.
// É gravado DENTRO da mesma transação da alteração: ou grava a alteração e o log, ou nenhum dos dois.
// Não guarda dados pessoais, só ids.

async function registrarAcao(conexao, { adminId, acao, entidade, entidadeId = null }) {
  await conexao.execute('INSERT INTO logs_admin (admin_id, acao, entidade, entidade_id) VALUES (?, ?, ?, ?)', [
    adminId,
    acao,
    entidade,
    entidadeId,
  ]);
}

module.exports = { registrarAcao };
