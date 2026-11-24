// src/middlewares/validar.js
// Valida a entrada com um schema do zod antes de chegar ao controller.
// Se passar, o dado vira a versão LIMPA (sem campos extras, e-mail em minúsculo, números já convertidos).
// Se falhar, responde 400 com o campo e a mensagem (nunca devolve o valor digitado).
//
// Uso nas rotas:
//   validar(loginSchema)                  -> valida o corpo (req.body)  [padrão]
//   validar(horariosQuerySchema, 'query') -> valida ?parametros (req.query)
//   validar(idParamSchema, 'params')      -> valida :parametros da URL (req.params)

const FONTES_PERMITIDAS = ['body', 'query', 'params'];

function validar(schema, fonte = 'body') {
  if (!FONTES_PERMITIDAS.includes(fonte)) {
    throw new Error(`validar: fonte inválida "${fonte}"`);
  }

  return (req, res, next) => {
    const resultado = schema.safeParse(req[fonte]);

    if (!resultado.success) {
      return res.status(400).json({
        erro: 'Dados inválidos.',
        detalhes: resultado.error.issues.map((i) => ({
          campo: i.path.join('.'),
          mensagem: i.message,
        })),
      });
    }

    req[fonte] = resultado.data;
    next();
  };
}

module.exports = validar;
