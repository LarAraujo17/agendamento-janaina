// src/validators/admin.validator.js
// Validação das rotas /admin. Reaproveita ids, datas e consultas do catálogo.

const { z } = require('zod');
const { idInteiro, dataISO, horariosQuerySchema } = require('./catalogo.validator');

const inteiro = (rotulo, min, max) =>
  z
    .number({ required_error: `Informe ${rotulo}.`, invalid_type_error: `${rotulo} deve ser um número.` })
    .int('Deve ser um número inteiro.')
    .min(min, `Mínimo ${min}.`)
    .max(max, `Máximo ${max}.`);

// Pelo menos um campo no PUT (senão não há o que alterar).
const algumCampo = (o) => Object.keys(o).length > 0;
const MSG_ALGUM_CAMPO = { message: 'Informe ao menos um campo para alterar.' };

// Data de hoje em Brasília (AAAA-MM-DD) para barrar horários criados no passado.
const hojeBrasilia = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());

const dataNaoPassada = dataISO
  .refine((d) => d >= hojeBrasilia(), 'A data não pode estar no passado.')
  .refine((d) => d <= (process.env.AGENDA_ATE || '2027-06-30'), 'A data passa do fim da agenda (junho de 2027).');

// ---------- agências ----------
const campoAgencia = {
  nome: z.string().trim().min(2, 'Nome muito curto.').max(120, 'Nome muito longo.'),
  endereco: z.string().trim().min(2, 'Endereço muito curto.').max(200, 'Endereço muito longo.'),
  cidade: z.string().trim().min(2, 'Cidade muito curta.').max(80, 'Cidade muito longa.'),
  uf: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{2}$/, 'Use a sigla do estado com 2 letras.')
    .transform((s) => s.toUpperCase()),
  latitude: z.number({ invalid_type_error: 'Latitude inválida.' }).min(-90).max(90),
  longitude: z.number({ invalid_type_error: 'Longitude inválida.' }).min(-180).max(180),
};

const agenciaCriarSchema = z.object({
  nome: campoAgencia.nome,
  endereco: campoAgencia.endereco,
  cidade: campoAgencia.cidade,
  uf: campoAgencia.uf,
  latitude: campoAgencia.latitude,
  longitude: campoAgencia.longitude,
});

const agenciaAtualizarSchema = z
  .object({
    nome: campoAgencia.nome.optional(),
    endereco: campoAgencia.endereco.optional(),
    cidade: campoAgencia.cidade.optional(),
    uf: campoAgencia.uf.optional(),
    latitude: campoAgencia.latitude.optional(),
    longitude: campoAgencia.longitude.optional(),
    ativo: z.boolean().optional(),
  })
  .refine(algumCampo, MSG_ALGUM_CAMPO);

// ---------- serviços ----------
const campoServico = {
  nome: z.string().trim().min(2, 'Nome muito curto.').max(100, 'Nome muito longo.'),
  descricao: z.string().trim().min(2, 'Descrição muito curta.').max(255, 'Descrição muito longa.'),
  tempoEstimado: inteiro('o tempo estimado (minutos)', 1, 480),
};

const servicoCriarSchema = z.object({
  codigo: z
    .string({ required_error: 'Informe o código.' })
    .trim()
    .regex(/^[a-z][a-z0-9_]{2,39}$/, 'Código: minúsculas, números e _, de 3 a 40 caracteres, começando por letra.'),
  nome: campoServico.nome,
  descricao: campoServico.descricao,
  tempoEstimado: campoServico.tempoEstimado,
});

// O código NÃO pode ser alterado.
const servicoAtualizarSchema = z
  .object({
    nome: campoServico.nome.optional(),
    descricao: campoServico.descricao.optional(),
    tempoEstimado: campoServico.tempoEstimado.optional(),
    ativo: z.boolean().optional(),
  })
  .refine(algumCampo, MSG_ALGUM_CAMPO);

// ---------- horários ----------
const horaTexto = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use o formato HH:MM (ex.: 09:30).');

const horariosCriarSchema = z.object({
  agenciaId: z.number({ required_error: 'Informe a agência.', invalid_type_error: 'A agência deve ser um número.' })
    .int().positive().max(2147483647),
  data: dataNaoPassada,
  horas: z.array(horaTexto).min(1, 'Informe ao menos um horário.').max(24, 'No máximo 24 horários por vez.'),
  capacidade: inteiro('a capacidade', 1, 50).default(1),
});

const horarioAtualizarSchema = z
  .object({
    capacidade: inteiro('a capacidade', 1, 50).optional(),
    ativo: z.boolean().optional(),
  })
  .refine(algumCampo, MSG_ALGUM_CAMPO);

// ---------- agendamentos ----------
const numeroTexto = (min, max) =>
  z
    .string()
    .regex(/^\d{1,6}$/, 'Deve ser um número inteiro.')
    .transform(Number)
    .pipe(z.number().int().min(min).max(max));

const agendamentosQuerySchema = z.object({
  status: z.enum(['agendado', 'checkin', 'cancelado', 'concluido']).optional(),
  data: dataISO.optional(),
  agenciaId: idInteiro.optional(),
  pagina: numeroTexto(1, 100000).optional(),
  limite: numeroTexto(1, 100).optional(),
});

const agendamentoStatusSchema = z.object({
  status: z.enum(['checkin', 'concluido', 'cancelado'], {
    errorMap: () => ({ message: 'Status deve ser checkin, concluido ou cancelado.' }),
  }),
});

module.exports = {
  agenciaCriarSchema,
  agenciaAtualizarSchema,
  servicoCriarSchema,
  servicoAtualizarSchema,
  horariosCriarSchema,
  horarioAtualizarSchema,
  horariosQuerySchema, // reaproveitado: ?agenciaId=&data=
  agendamentosQuerySchema,
  agendamentoStatusSchema,
};
