// src/models/servico.model.js
// Consultas das tabelas "servicos" e "documentos_servico".

const { pool } = require('../config/db');

// Serviços ativos do catálogo. O tempo estimado vem SEMPRE daqui (nunca da IA).
async function listarAtivos() {
  const [linhas] = await pool.execute(
    'SELECT id, codigo, nome, descricao, tempo_estimado FROM servicos WHERE ativo = 1 ORDER BY id'
  );
  return linhas;
}

async function buscarAtivoPorId(id) {
  const [linhas] = await pool.execute(
    'SELECT id, codigo, nome, descricao, tempo_estimado FROM servicos WHERE id = ? AND ativo = 1 LIMIT 1',
    [id]
  );
  return linhas[0] || null;
}

// Documentos que o cliente deve levar para o serviço.
async function listarDocumentos(servicoId) {
  const [linhas] = await pool.execute(
    'SELECT id, descricao, obrigatorio FROM documentos_servico WHERE servico_id = ? ORDER BY ordem, id',
    [servicoId]
  );
  // O banco guarda 0/1; para o app é mais natural true/false.
  return linhas.map((d) => ({ ...d, obrigatorio: d.obrigatorio === 1 }));
}

module.exports = { listarAtivos, buscarAtivoPorId, listarDocumentos };
