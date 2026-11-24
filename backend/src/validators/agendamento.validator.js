// src/validators/agendamento.validator.js
// Corpo das rotas de agendamento. Note o que NÃO existe aqui: usuário e perfil.
// Eles vêm sempre do token (req.usuario), nunca do corpo.

const { z } = require('zod');

const idNumero = (rotulo) =>
  z
    .number({ required_error: `Informe ${rotulo}.`, invalid_type_error: `${rotulo} deve ser um número.` })
    .int('Deve ser um número inteiro.')
    .positive('Deve ser maior que zero.')
    .max(2147483647, 'Número muito grande.');

// POST /agendamentos  (a agência vem do próprio horário escolhido)
const criarAgendamentoSchema = z.object({
  servicoId: idNumero('o serviço'),
  horarioId: idNumero('o horário'),
});

// PUT /agendamentos/:id  (reagendar: escolher outro horário)
const reagendarSchema = z.object({
  horarioId: idNumero('o novo horário'),
});

module.exports = { criarAgendamentoSchema, reagendarSchema };
