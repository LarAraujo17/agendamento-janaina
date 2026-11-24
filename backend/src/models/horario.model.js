// src/models/horario.model.js
// Consultas da tabela "horarios".

const { pool } = require('../config/db');

// Horários de uma agência em um dia, só os que AINDA TÊM VAGA.
// vagas = capacidade - agendamentos ativos (agendado ou checkin) naquele horário.
// Agendamento cancelado libera a vaga.
// Horários que já passaram hoje não aparecem.
// Obs.: CURDATE()/CURTIME() seguem o fuso da sessão (DB_FUSO, padrão -03:00), definido em db.js.
async function listarDisponiveis(agenciaId, data) {
  const [linhas] = await pool.execute(
    `SELECT h.id,
            h.data,
            TIME_FORMAT(h.hora, '%H:%i') AS hora,
            h.capacidade,
            h.capacidade - COUNT(a.id) AS vagas
       FROM horarios h
       LEFT JOIN agendamentos a
              ON a.horario_id = h.id AND a.status IN ('agendado', 'checkin')
      WHERE h.agencia_id = ?
        AND h.data = ?
        AND h.ativo = 1
        AND (h.data > CURDATE() OR (h.data = CURDATE() AND h.hora > CURTIME()))
      GROUP BY h.id, h.data, h.hora, h.capacidade
     HAVING vagas > 0
      ORDER BY h.hora`,
    [agenciaId, data]
  );
  return linhas;
}

module.exports = { listarDisponiveis };
