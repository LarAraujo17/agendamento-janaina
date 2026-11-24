// src/models/admin-horarios.model.js
// Horários no painel admin. "Excluir" = desativar. Mostra também quantas vagas estão ocupadas.

const { pool } = require('../config/db');
const ErroHttp = require('../utils/erro-http');
const { comTransacao } = require('../utils/transacao');
const { montarAtualizacao } = require('../utils/sql-atualizacao');
const { registrarAcao } = require('./admin-log.model');

const COLUNAS_EDITAVEIS = ['capacidade', 'ativo'];
const HORARIO_NO_FUTURO = '(h.data > CURDATE() OR (h.data = CURDATE() AND h.hora > CURTIME()))';

const SELECT_COM_OCUPACAO = `
  SELECT h.id, h.agencia_id, h.data, TIME_FORMAT(h.hora, '%H:%i') AS hora, h.capacidade, h.ativo,
         (SELECT COUNT(*) FROM agendamentos a
           WHERE a.horario_id = h.id AND a.status IN ('agendado', 'checkin')) AS ocupadas
    FROM horarios h`;
const formatar = (h) => ({ ...h, ativo: h.ativo === 1, ocupadas: Number(h.ocupadas) });

// Todos os horários (ativos ou não) de uma agência em um dia.
async function listar(agenciaId, data) {
  const [linhas] = await pool.execute(`${SELECT_COM_OCUPACAO} WHERE h.agencia_id = ? AND h.data = ? ORDER BY h.hora`, [
    agenciaId,
    data,
  ]);
  return linhas.map(formatar);
}

async function buscarPorId(id) {
  const [linhas] = await pool.execute(`${SELECT_COM_OCUPACAO} WHERE h.id = ? LIMIT 1`, [id]);
  return linhas[0] ? formatar(linhas[0]) : null;
}

// Cria vários horários de uma vez para uma agência e um dia. Os que já existem são ignorados.
async function criarLote(adminId, { agenciaId, data, horas, capacidade }) {
  return comTransacao(async (conexao) => {
    const [ag] = await conexao.execute('SELECT id FROM agencias WHERE id = ? AND ativo = 1 LIMIT 1', [agenciaId]);
    if (ag.length === 0) throw new ErroHttp(404, 'Agência não encontrada.');

    const criados = [];
    let ignorados = 0;

    for (const hora of horas) {
      try {
        const [r] = await conexao.execute(
          'INSERT INTO horarios (agencia_id, data, hora, capacidade) VALUES (?, ?, ?, ?)',
          [agenciaId, data, `${hora}:00`, capacidade]
        );
        criados.push({ id: r.insertId, hora });
      } catch (erro) {
        if (erro.code !== 'ER_DUP_ENTRY') throw erro;
        ignorados += 1; // já existia esse horário
      }
    }

    await registrarAcao(conexao, { adminId, acao: 'criar_lote', entidade: 'horario', entidadeId: null });
    return { criados, ignorados };
  });
}

async function alterar(adminId, id, campos, acao) {
  await comTransacao(async (conexao) => {
    const [linhas] = await conexao.execute(
      `SELECT h.id, ${HORARIO_NO_FUTURO} AS futuro FROM horarios h WHERE h.id = ? LIMIT 1 FOR UPDATE`,
      [id]
    );
    if (linhas.length === 0) throw new ErroHttp(404, 'Horário não encontrado.');

    const [c] = await conexao.execute(
      `SELECT COUNT(*) AS total FROM agendamentos
        WHERE horario_id = ? AND status IN ('agendado', 'checkin') FOR UPDATE`,
      [id]
    );
    const ocupadas = Number(c[0].total);

    if (campos.ativo === false && linhas[0].futuro && ocupadas > 0) {
      throw new ErroHttp(409, 'Este horário tem atendimentos ativos. Cancele-os antes de desativá-lo.');
    }
    if (campos.capacidade !== undefined && campos.capacidade < ocupadas) {
      throw new ErroHttp(409, `Este horário já tem ${ocupadas} atendimento(s) ativo(s); a capacidade não pode ser menor.`);
    }

    const { set, valores } = montarAtualizacao(campos, COLUNAS_EDITAVEIS);
    await conexao.execute(`UPDATE horarios SET ${set} WHERE id = ?`, [...valores, id]);
    await registrarAcao(conexao, { adminId, acao, entidade: 'horario', entidadeId: id });
  });
  return buscarPorId(id);
}

const atualizar = (adminId, id, campos) => alterar(adminId, id, campos, 'atualizar');
const desativar = (adminId, id) => alterar(adminId, id, { ativo: false }, 'desativar');

module.exports = { listar, criarLote, atualizar, desativar };
