// src/models/admin-agencias.model.js
// Agências no painel admin. Nada é apagado de verdade: "excluir" = desativar (ativo = 0),
// para não quebrar o histórico de agendamentos.

const { pool } = require('../config/db');
const ErroHttp = require('../utils/erro-http');
const { comTransacao } = require('../utils/transacao');
const { montarAtualizacao } = require('../utils/sql-atualizacao');
const { registrarAcao } = require('./admin-log.model');

const COLUNAS_EDITAVEIS = ['nome', 'endereco', 'cidade', 'uf', 'latitude', 'longitude', 'ativo'];
const SELECT = 'SELECT id, nome, endereco, cidade, uf, latitude, longitude, ativo FROM agencias';
const formatar = (a) => ({ ...a, ativo: a.ativo === 1 });

async function listar() {
  const [linhas] = await pool.execute(`${SELECT} ORDER BY nome`);
  return linhas.map(formatar);
}

async function buscarPorId(id) {
  const [linhas] = await pool.execute(`${SELECT} WHERE id = ? LIMIT 1`, [id]);
  return linhas[0] ? formatar(linhas[0]) : null;
}

async function criar(adminId, d) {
  const novoId = await comTransacao(async (conexao) => {
    const [r] = await conexao.execute(
      'INSERT INTO agencias (nome, endereco, cidade, uf, latitude, longitude) VALUES (?, ?, ?, ?, ?, ?)',
      [d.nome, d.endereco, d.cidade, d.uf, d.latitude, d.longitude]
    );
    await registrarAcao(conexao, { adminId, acao: 'criar', entidade: 'agencia', entidadeId: r.insertId });
    return r.insertId;
  });
  return buscarPorId(novoId);
}

// Altera campos (ou desativa, com campos = { ativo: false }).
async function alterar(adminId, id, campos, acao) {
  await comTransacao(async (conexao) => {
    const [existe] = await conexao.execute('SELECT id FROM agencias WHERE id = ? LIMIT 1 FOR UPDATE', [id]);
    if (existe.length === 0) throw new ErroHttp(404, 'Agência não encontrada.');

    // Não deixa desativar agência que ainda tem atendimentos futuros ativos.
    if (campos.ativo === false) {
      const [c] = await conexao.execute(
        `SELECT COUNT(*) AS total
           FROM agendamentos a
           JOIN horarios h ON h.id = a.horario_id
          WHERE a.agencia_id = ? AND a.status IN ('agendado', 'checkin')
            AND (h.data > CURDATE() OR (h.data = CURDATE() AND h.hora > CURTIME()))`,
        [id]
      );
      if (Number(c[0].total) > 0) {
        throw new ErroHttp(409, 'Esta agência tem atendimentos futuros ativos. Cancele-os antes de desativá-la.');
      }
    }

    const { set, valores } = montarAtualizacao(campos, COLUNAS_EDITAVEIS);
    await conexao.execute(`UPDATE agencias SET ${set} WHERE id = ?`, [...valores, id]);
    await registrarAcao(conexao, { adminId, acao, entidade: 'agencia', entidadeId: id });
  });
  return buscarPorId(id);
}

const atualizar = (adminId, id, campos) => alterar(adminId, id, campos, 'atualizar');
const desativar = (adminId, id) => alterar(adminId, id, { ativo: false }, 'desativar');

module.exports = { listar, criar, atualizar, desativar };
