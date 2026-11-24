// src/models/agendamento.model.js
// Tudo sobre a tabela "agendamentos". Aqui ficam as regras que precisam de transação
// (criar e reagendar), para duas pessoas não pegarem a mesma última vaga ao mesmo tempo.
//
// Como evitamos "furar" a capacidade:
//  1) abrimos uma transação;
//  2) travamos a linha do horário (SELECT ... FOR UPDATE): quem chega depois espera;
//  3) contamos as vagas usadas e só então gravamos.
// Leituras que decidem algo dentro da transação também usam FOR UPDATE: assim elas enxergam
// o dado mais recente, e não uma "foto" antiga do banco.

const { pool } = require('../config/db');
const { comTransacao } = require('../utils/transacao');
const ErroHttp = require('../utils/erro-http');
const { gerarProtocolo } = require('../utils/protocolo');

// Estes status ocupam vaga. "cancelado" e "concluido" não ocupam.
const STATUS_QUE_OCUPAM_VAGA = "('agendado', 'checkin')";

// Check-in abre quanto tempo antes do horário (formato TIME do MySQL). Valor de exemplo do protótipo.
const ANTECEDENCIA_CHECKIN = '01:00:00';

// Trecho SQL reutilizado: o horário "h" ainda está no futuro?
const HORARIO_NO_FUTURO = '(h.data > CURDATE() OR (h.data = CURDATE() AND h.hora > CURTIME()))';

// ---------- utilitários ----------

// Monta o objeto que o app recebe (agrupado, sem campos internos).
function formatar(l) {
  return {
    id: l.id,
    protocolo: l.protocolo,
    status: l.status,
    data: l.data,
    hora: l.hora,
    checkin_em: l.checkin_em,
    criado_em: l.criado_em,
    servico: {
      id: l.servico_id,
      codigo: l.servico_codigo,
      nome: l.servico_nome,
      tempo_estimado: l.tempo_estimado,
    },
    agencia: {
      id: l.agencia_id,
      nome: l.agencia_nome,
      endereco: l.agencia_endereco,
      cidade: l.agencia_cidade,
      uf: l.agencia_uf,
    },
  };
}

const SELECT_COMPLETO = `
  SELECT a.id, a.protocolo, a.status, a.checkin_em, a.criado_em,
         s.id AS servico_id, s.codigo AS servico_codigo, s.nome AS servico_nome, s.tempo_estimado,
         g.id AS agencia_id, g.nome AS agencia_nome, g.endereco AS agencia_endereco,
         g.cidade AS agencia_cidade, g.uf AS agencia_uf,
         h.data, TIME_FORMAT(h.hora, '%H:%i') AS hora
    FROM agendamentos a
    JOIN servicos  s ON s.id = a.servico_id
    JOIN agencias  g ON g.id = a.agencia_id
    JOIN horarios  h ON h.id = a.horario_id`;

// ---------- consultas ----------

// Lista SÓ os agendamentos do usuário informado (que vem do token).
async function listarDoUsuario(usuarioId) {
  const [linhas] = await pool.execute(
    `${SELECT_COMPLETO} WHERE a.usuario_id = ? ORDER BY h.data DESC, h.hora DESC, a.id DESC`,
    [usuarioId]
  );
  return linhas.map(formatar);
}

// Busca um agendamento; só devolve se for do usuário (senão, null).
async function buscarDoUsuario(id, usuarioId) {
  const [linhas] = await pool.execute(`${SELECT_COMPLETO} WHERE a.id = ? AND a.usuario_id = ? LIMIT 1`, [
    id,
    usuarioId,
  ]);
  return linhas[0] ? formatar(linhas[0]) : null;
}

// ---------- regras compartilhadas por criar e reagendar ----------

// Trava o horário e confere se dá para agendar nele. Devolve { id, agencia_id }.
// "ignorarAgendamentoId" = agendamento que está sendo movido (0 quando é um novo).
async function validarEReservarHorario(conexao, { horarioId, usuarioId, ignorarAgendamentoId }) {
  // Trava a linha do horário até o fim da transação.
  const [horarios] = await conexao.execute(
    `SELECT h.id, h.agencia_id, h.data, h.hora, h.capacidade, h.ativo, ${HORARIO_NO_FUTURO} AS futuro
       FROM horarios h
      WHERE h.id = ?
      LIMIT 1
      FOR UPDATE`,
    [horarioId]
  );
  const horario = horarios[0];

  if (!horario || !horario.ativo) throw new ErroHttp(404, 'Horário não encontrado.');
  if (!horario.futuro) throw new ErroHttp(409, 'Este horário já passou. Escolha outro.');

  const [agencias] = await conexao.execute('SELECT id FROM agencias WHERE id = ? AND ativo = 1 LIMIT 1', [
    horario.agencia_id,
  ]);
  if (agencias.length === 0) throw new ErroHttp(404, 'Agência não encontrada.');

  // Vagas já ocupadas neste horário.
  const [contagem] = await conexao.execute(
    `SELECT COUNT(*) AS total FROM agendamentos
      WHERE horario_id = ? AND status IN ${STATUS_QUE_OCUPAM_VAGA} AND id <> ?
        FOR UPDATE`,
    [horarioId, ignorarAgendamentoId]
  );
  if (Number(contagem[0].total) >= horario.capacidade) {
    throw new ErroHttp(409, 'Este horário não tem mais vagas. Escolha outro.');
  }

  // A mesma pessoa não pode ter dois atendimentos ativos no mesmo dia e hora (mesmo em agências diferentes).
  const [conflito] = await conexao.execute(
    `SELECT a.id FROM agendamentos a
       JOIN horarios h2 ON h2.id = a.horario_id
      WHERE a.usuario_id = ? AND a.status IN ${STATUS_QUE_OCUPAM_VAGA}
        AND h2.data = ? AND h2.hora = ? AND a.id <> ?
      LIMIT 1
        FOR UPDATE`,
    [usuarioId, horario.data, horario.hora, ignorarAgendamentoId]
  );
  if (conflito.length > 0) {
    throw new ErroHttp(409, 'Você já tem um atendimento neste mesmo dia e horário.');
  }

  return { id: horario.id, agencia_id: horario.agencia_id };
}

// ---------- operações ----------

// POST /agendamentos
async function criar({ usuarioId, servicoId, horarioId }) {
  const [servicos] = await pool.execute('SELECT id FROM servicos WHERE id = ? AND ativo = 1 LIMIT 1', [servicoId]);
  if (servicos.length === 0) throw new ErroHttp(404, 'Serviço não encontrado.');

  const novoId = await comTransacao(async (conexao) => {
    const horario = await validarEReservarHorario(conexao, { horarioId, usuarioId, ignorarAgendamentoId: 0 });

    // O protocolo é aleatório: no raríssimo caso de repetir, o banco recusa (índice único) e tentamos outro.
    for (let tentativa = 0; tentativa < 5; tentativa += 1) {
      try {
        const [resultado] = await conexao.execute(
          `INSERT INTO agendamentos (protocolo, usuario_id, servico_id, agencia_id, horario_id, status)
           VALUES (?, ?, ?, ?, ?, 'agendado')`,
          [gerarProtocolo(), usuarioId, servicoId, horario.agencia_id, horario.id]
        );
        return resultado.insertId;
      } catch (erro) {
        const protocoloRepetido = erro.code === 'ER_DUP_ENTRY' && String(erro.message).includes('uq_agendamentos_protocolo');
        if (!protocoloRepetido) throw erro;
      }
    }
    throw new Error('Não foi possível gerar um protocolo único.');
  });

  return buscarDoUsuario(novoId, usuarioId);
}

// PUT /agendamentos/:id  -> muda para outro horário (o protocolo continua o mesmo)
async function reagendar({ id, usuarioId, novoHorarioId }) {
  await comTransacao(async (conexao) => {
    // Trava só a linha do agendamento ("OF a"), sem travar o horário antigo (evita impasse entre duas trocas).
    const [atuais] = await conexao.execute(
      `SELECT a.id, a.status, a.horario_id, ${HORARIO_NO_FUTURO} AS futuro
         FROM agendamentos a
         JOIN horarios h ON h.id = a.horario_id
        WHERE a.id = ? AND a.usuario_id = ?
        LIMIT 1
          FOR UPDATE OF a`,
      [id, usuarioId]
    );
    const atual = atuais[0];

    if (!atual) throw new ErroHttp(404, 'Agendamento não encontrado.');
    if (atual.status !== 'agendado') {
      throw new ErroHttp(409, 'Só é possível reagendar um atendimento com status "agendado".');
    }
    if (!atual.futuro) throw new ErroHttp(409, 'Este atendimento já passou e não pode ser reagendado.');
    if (atual.horario_id === novoHorarioId) throw new ErroHttp(409, 'Você já está neste horário.');

    const horario = await validarEReservarHorario(conexao, {
      horarioId: novoHorarioId,
      usuarioId,
      ignorarAgendamentoId: id,
    });

    await conexao.execute('UPDATE agendamentos SET horario_id = ?, agencia_id = ? WHERE id = ?', [
      horario.id,
      horario.agencia_id,
      id,
    ]);
  });

  return buscarDoUsuario(id, usuarioId);
}

// DELETE /agendamentos/:id  -> cancela (o registro fica, com status "cancelado", e a vaga é liberada)
async function cancelar({ id, usuarioId }) {
  // UPDATE condicional: só cancela se for do usuário E ainda estiver "agendado". Atômico, sem corrida.
  const [resultado] = await pool.execute(
    "UPDATE agendamentos SET status = 'cancelado' WHERE id = ? AND usuario_id = ? AND status = 'agendado'",
    [id, usuarioId]
  );

  if (resultado.affectedRows === 0) {
    const existente = await buscarDoUsuario(id, usuarioId);
    if (!existente) throw new ErroHttp(404, 'Agendamento não encontrado.');
    throw new ErroHttp(409, 'Só é possível cancelar um atendimento com status "agendado".');
  }

  return buscarDoUsuario(id, usuarioId);
}

// POST /agendamentos/:id/checkin  -> só no dia do atendimento, a partir de 1h antes do horário
async function fazerCheckin({ id, usuarioId }) {
  const [linhas] = await pool.execute(
    `SELECT a.status,
            (h.data = CURDATE()) AS e_hoje,
            (CURTIME() >= SUBTIME(h.hora, ?)) AS janela_aberta
       FROM agendamentos a
       JOIN horarios h ON h.id = a.horario_id
      WHERE a.id = ? AND a.usuario_id = ?
      LIMIT 1`,
    [ANTECEDENCIA_CHECKIN, id, usuarioId]
  );
  const ag = linhas[0];

  if (!ag) throw new ErroHttp(404, 'Agendamento não encontrado.');
  if (ag.status !== 'agendado') {
    throw new ErroHttp(409, 'O check-in só vale para atendimento com status "agendado".');
  }
  if (!ag.e_hoje) throw new ErroHttp(409, 'O check-in só pode ser feito no dia do atendimento.');
  if (!ag.janela_aberta) throw new ErroHttp(409, 'O check-in abre 1 hora antes do horário agendado.');

  // De novo condicional pelo status, para dois toques seguidos não registrarem duas vezes.
  const [resultado] = await pool.execute(
    "UPDATE agendamentos SET status = 'checkin', checkin_em = NOW() WHERE id = ? AND usuario_id = ? AND status = 'agendado'",
    [id, usuarioId]
  );
  if (resultado.affectedRows === 0) {
    throw new ErroHttp(409, 'O check-in só vale para atendimento com status "agendado".');
  }

  return buscarDoUsuario(id, usuarioId);
}

module.exports = { listarDoUsuario, buscarDoUsuario, criar, reagendar, cancelar, fazerCheckin };
