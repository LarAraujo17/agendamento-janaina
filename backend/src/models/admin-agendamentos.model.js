// src/models/admin-agendamentos.model.js
// Agendamentos no painel admin: o admin enxerga os de TODOS os usuários, filtra e muda o status.

const { pool } = require('../config/db');
const ErroHttp = require('../utils/erro-http');
const { comTransacao } = require('../utils/transacao');
const { registrarAcao } = require('./admin-log.model');

// De qual status para quais é permitido mudar. "cancelado" e "concluido" são finais.
const TRANSICOES = {
  agendado: ['checkin', 'concluido', 'cancelado'],
  checkin: ['concluido', 'cancelado'],
  cancelado: [],
  concluido: [],
};

function transicaoPermitida(de, para) {
  return Array.isArray(TRANSICOES[de]) && TRANSICOES[de].includes(para);
}

const SELECT_ADMIN = `
  SELECT a.id, a.protocolo, a.status, a.checkin_em, a.criado_em,
         u.id AS usuario_id, u.nome AS usuario_nome, u.email AS usuario_email,
         s.id AS servico_id, s.codigo AS servico_codigo, s.nome AS servico_nome,
         g.id AS agencia_id, g.nome AS agencia_nome,
         h.data, TIME_FORMAT(h.hora, '%H:%i') AS hora
    FROM agendamentos a
    JOIN usuarios u ON u.id = a.usuario_id
    JOIN servicos s ON s.id = a.servico_id
    JOIN agencias g ON g.id = a.agencia_id
    JOIN horarios h ON h.id = a.horario_id`;

function formatar(l) {
  return {
    id: l.id,
    protocolo: l.protocolo,
    status: l.status,
    data: l.data,
    hora: l.hora,
    checkin_em: l.checkin_em,
    criado_em: l.criado_em,
    usuario: { id: l.usuario_id, nome: l.usuario_nome, email: l.usuario_email },
    servico: { id: l.servico_id, codigo: l.servico_codigo, nome: l.servico_nome },
    agencia: { id: l.agencia_id, nome: l.agencia_nome },
  };
}

// Lista com filtros opcionais (status, data, agenciaId) e paginação.
async function listar({ status, data, agenciaId, pagina, limite } = {}) {
  const onde = [];
  const params = [];
  if (status) { onde.push('a.status = ?'); params.push(status); }
  if (data) { onde.push('h.data = ?'); params.push(data); }
  if (agenciaId) { onde.push('a.agencia_id = ?'); params.push(agenciaId); }
  const filtro = onde.length > 0 ? `WHERE ${onde.join(' AND ')}` : '';

  // LIMIT/OFFSET entram no texto do SQL porque o MySQL não aceita "?" nesses dois pontos de forma confiável
  // em consultas preparadas. É seguro: os dois valores são forçados a número inteiro dentro de limites fixos.
  const lim = Math.min(Math.max(Number.parseInt(limite, 10) || 20, 1), 100);
  const pag = Math.max(Number.parseInt(pagina, 10) || 1, 1);
  const deslocamento = (pag - 1) * lim;

  const [total] = await pool.execute(
    `SELECT COUNT(*) AS total FROM agendamentos a JOIN horarios h ON h.id = a.horario_id ${filtro}`,
    params
  );
  const [linhas] = await pool.execute(
    `${SELECT_ADMIN} ${filtro} ORDER BY h.data DESC, h.hora DESC, a.id DESC LIMIT ${lim} OFFSET ${deslocamento}`,
    params
  );

  return {
    agendamentos: linhas.map(formatar),
    paginacao: { pagina: pag, limite: lim, total: Number(total[0].total) },
  };
}

async function buscarPorId(id) {
  const [linhas] = await pool.execute(`${SELECT_ADMIN} WHERE a.id = ? LIMIT 1`, [id]);
  return linhas[0] ? formatar(linhas[0]) : null;
}

// Muda o status respeitando as transições permitidas. O check-in feito pelo admin também registra o horário.
async function mudarStatus({ adminId, id, novoStatus }) {
  await comTransacao(async (conexao) => {
    const [linhas] = await conexao.execute('SELECT id, status FROM agendamentos WHERE id = ? LIMIT 1 FOR UPDATE', [id]);
    if (linhas.length === 0) throw new ErroHttp(404, 'Agendamento não encontrado.');

    const atual = linhas[0].status;
    if (!transicaoPermitida(atual, novoStatus)) {
      throw new ErroHttp(409, `Não é possível mudar o status de "${atual}" para "${novoStatus}".`);
    }

    if (novoStatus === 'checkin') {
      await conexao.execute("UPDATE agendamentos SET status = 'checkin', checkin_em = NOW() WHERE id = ?", [id]);
    } else {
      await conexao.execute('UPDATE agendamentos SET status = ? WHERE id = ?', [novoStatus, id]);
    }
    await registrarAcao(conexao, { adminId, acao: `status_${novoStatus}`, entidade: 'agendamento', entidadeId: id });
  });
  return buscarPorId(id);
}

module.exports = { TRANSICOES, transicaoPermitida, listar, mudarStatus };
