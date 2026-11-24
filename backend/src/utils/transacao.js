// src/utils/transacao.js
// Executa "funcao" dentro de uma transação do MySQL: confirma (commit) se tudo der certo
// e desfaz (rollback) se qualquer passo der erro. A função recebe a conexão da transação.

const { pool } = require('../config/db');

async function comTransacao(funcao) {
  const conexao = await pool.getConnection();
  try {
    await conexao.beginTransaction();
    const resultado = await funcao(conexao);
    await conexao.commit();
    return resultado;
  } catch (erro) {
    try {
      await conexao.rollback();
    } catch (_) {
      /* se o rollback falhar, o erro original é o que importa */
    }
    throw erro;
  } finally {
    conexao.release();
  }
}

module.exports = { comTransacao };
