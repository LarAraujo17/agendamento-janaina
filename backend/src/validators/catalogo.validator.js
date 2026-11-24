// src/validators/catalogo.validator.js
// Validação das rotas de serviços, agências e horários.
// Parâmetros de URL e query chegam como TEXTO; aqui conferimos o formato e convertemos.

const { z } = require('zod');

// Número inteiro positivo vindo como texto ("12" -> 12). Rejeita "abc", "-1", "1.5", "" e listas (?id=1&id=2).
const idInteiro = z
  .string({ required_error: 'Parâmetro obrigatório.', invalid_type_error: 'Valor inválido.' })
  .regex(/^\d{1,10}$/, 'Deve ser um número inteiro positivo.')
  .transform(Number)
  .pipe(z.number().int().positive('Deve ser maior que zero.').max(2147483647, 'Número muito grande.'));

// Número decimal vindo como texto ("-16.68" -> -16.68), com limites.
const decimal = (min, max) =>
  z
    .string({ invalid_type_error: 'Valor inválido.' })
    .regex(/^-?\d{1,3}(\.\d{1,10})?$/, 'Número inválido.')
    .transform(Number)
    .pipe(z.number().min(min, `Mínimo ${min}.`).max(max, `Máximo ${max}.`));

// Data no formato AAAA-MM-DD e que realmente exista (rejeita 2026-02-31).
const dataISO = z
  .string({ required_error: 'Informe a data.', invalid_type_error: 'Valor inválido.' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato AAAA-MM-DD.')
  .refine((texto) => {
    const d = new Date(`${texto}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texto;
  }, 'Data inexistente.');

// /servicos/:id/documentos
const idParamSchema = z.object({ id: idInteiro });

// /agencias?lat=&lng=  (os dois juntos ou nenhum)
const agenciasQuerySchema = z
  .object({
    lat: decimal(-90, 90).optional(),
    lng: decimal(-180, 180).optional(),
  })
  .refine((q) => (q.lat === undefined) === (q.lng === undefined), {
    message: 'Informe lat e lng juntos.',
    path: ['lat'],
  });

// Agenda aberta só até esta data (pode mudar com AGENDA_ATE no .env)
const dataLimiteAgenda = () => process.env.AGENDA_ATE || '2027-06-30';

// /horarios?agenciaId=&data=
const horariosQuerySchema = z.object({
  agenciaId: idInteiro,
  data: dataISO.refine((d) => d <= dataLimiteAgenda(), 'Os agendamentos estão abertos até junho de 2027.'),
});

module.exports = { idInteiro, dataISO, idParamSchema, agenciasQuerySchema, horariosQuerySchema };
