// src/validators/perfil.validator.js
// Validação da foto de perfil (PUT /perfil/foto).
// A foto chega como "data URI" (data:image/jpeg;base64,...) dentro do JSON.

const { z } = require('zod');

// ~1,4 MB de texto base64 = ~1 MB de imagem. O app já manda a foto reduzida.
const TAMANHO_MAXIMO = 1_400_000;

const fotoSchema = z.object({
  foto: z
    .string({ required_error: 'Envie a foto.' })
    .max(TAMANHO_MAXIMO, 'A foto é grande demais. Escolha uma menor.')
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/, 'Formato de foto inválido. Use JPG, PNG ou WebP.'),
});

module.exports = { fotoSchema, TAMANHO_MAXIMO };
