// src/models/admin-servicos.model.js
// Serviços no painel admin. O "codigo" é o identificador que a IA devolve e NÃO pode ser alterado depois de criado
// (mudar o código quebraria o histórico de pedidos). "Excluir" = desativar.

const { pool } = require('../config/db');
const ErroHttp = require('../utils/erro-http');
const { comTransacao } = require('../utils/transacao');
const { montarAtualizacao } = require('../utils/sql-atualizacao');
const { registrarAcao } = require('./admin-log.model');

const COLUNAS_EDITAVEIS = ['nome', 'descricao', 'tempo_estimado', 'ativo'];
const SELECT = 'SELECT id, codigo, nome, descricao, tempo_estimado, ativo FROM servicos';
const formatar = (s) => ({ ...s, ativo: s.ativo === 1 });

async function listar() {
  const [linhas] = await pool.execute(`${SELECT} ORDER BY id`);
  return linhas.map(formatar);
}

async function buscarPorId(id) {
  const [linhas] = await pool.execute(`${SELECT} WHERE id = ? LIMIT 1`, [id]);
  return linhas[0] ? formatar(linhas[0]) : null;
}

async function criar(adminId, d) {
  try {
    const novoId = await comTransacao(async (conexao) => {
      const [r] = await conexao.execute(
        'INSERT INTO servicos (codigo, nome, descricao, tempo_estimado) VALUES (?, ?, ?, ?)',
        [d.codigo, d.nome, d.descricao, d.tempo_estimado]
      );
      await registrarAcao(conexao, { adminId, acao: 'criar', entidade: 'servico', entidadeId: r.insertId });
      return r.insertId;
    });
    return await buscarPorId(novoId);
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') throw new ErroHttp(409, 'Já existe um serviço com este código.');
    throw erro;
  }
}

async function alterar(adminId, id, campos, acao) {
  await comTransacao(async (conexao) => {
    const [existe] = await conexao.execute('SELECT id FROM servicos WHERE id = ? LIMIT 1 FOR UPDATE', [id]);
    if (existe.length === 0) throw new ErroHttp(404, 'Serviço não encontrado.');

    const { set, valores } = montarAtualizacao(campos, COLUNAS_EDITAVEIS);
    await conexao.execute(`UPDATE servicos SET ${set} WHERE id = ?`, [...valores, id]);
    await registrarAcao(conexao, { adminId, acao, entidade: 'servico', entidadeId: id });
  });
  return buscarPorId(id);
}

const atualizar = (adminId, id, campos) => alterar(adminId, id, campos, 'atualizar');
const desativar = (adminId, id) => alterar(adminId, id, { ativo: false }, 'desativar');

module.exports = { listar, criar, atualizar, desativar };
