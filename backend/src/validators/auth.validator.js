// src/validators/auth.validator.js
// Regras de validação (zod) das rotas de autenticação.
// Campos que não estão no schema (ex.: "perfil") são descartados pelo zod.

const { z } = require('zod');

// E-mail: sem espaços nas pontas, sempre minúsculo (evita "Ana@x.com" e "ana@x.com" virarem contas diferentes).
const email = z
  .string({ required_error: 'Informe o e-mail.' })
  .trim()
  .toLowerCase()
  .max(160, 'E-mail muito longo.')
  .email('E-mail inválido.');

const cadastroSchema = z.object({
  nome: z
    .string({ required_error: 'Informe o nome.' })
    .trim()
    .min(2, 'Nome muito curto.')
    .max(120, 'Nome muito longo.'),
  email,
  // Máximo 72: o bcrypt ignora o que passa de 72 bytes.
  senha: z
    .string({ required_error: 'Informe a senha.' })
    .min(8, 'A senha precisa ter pelo menos 8 caracteres.')
    .max(72, 'A senha pode ter no máximo 72 caracteres.')
    .regex(/[A-Za-z]/, 'A senha precisa ter pelo menos uma letra.')
    .regex(/[0-9]/, 'A senha precisa ter pelo menos um número.'),
});

// No login NÃO repetimos as regras da senha (não ensina nada a quem está tentando adivinhar).
const loginSchema = z.object({
  email,
  senha: z.string({ required_error: 'Informe a senha.' }).min(1, 'Informe a senha.').max(72),
});

module.exports = { cadastroSchema, loginSchema };
