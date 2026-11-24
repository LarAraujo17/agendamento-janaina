// src/middlewares/so-admin.js
// Libera a rota SÓ para o perfil admin. Use sempre DEPOIS do middleware auth:
//   router.use(auth, soAdmin)
//
// Camadas:
//  1) o perfil vem do TOKEN (req.usuario.perfil), nunca do corpo da requisição;
//  2) como admin é o perfil mais poderoso, confirmamos também no banco que a conta continua
//     ativa e continua admin. Assim, um admin rebaixado ou desativado perde o acesso na hora,
//     sem esperar o token expirar.

const usuarioModel = require('../models/usuario.model');

function negar(req, res, motivo) {
  // Tentativa negada vai para o log de segurança (sem corpo, sem query string).
  console.warn(
    JSON.stringify({
      nivel: 'seguranca',
      evento: 'acesso_admin_negado',
      motivo,
      usuario: req.usuario ? req.usuario.id : null,
      metodo: req.method,
      rota: req.path,
      quando: new Date().toISOString(),
    })
  );
  return res.status(403).json({ erro: 'Acesso negado.' });
}

async function soAdmin(req, res, next) {
  try {
    if (!req.usuario || req.usuario.perfil !== 'admin') return negar(req, res, 'perfil_no_token');

    const atual = await usuarioModel.buscarPorId(req.usuario.id);
    if (!atual || !atual.ativo || atual.perfil !== 'admin') return negar(req, res, 'perfil_no_banco');

    return next();
  } catch (erro) {
    return next(erro);
  }
}

module.exports = soAdmin;
