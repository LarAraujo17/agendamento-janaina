// src/controllers/perfil.controller.js
// Perfil do próprio usuário. REGRA: o usuário é SEMPRE req.usuario.id (vem do token).

const usuarioModel = require('../models/usuario.model');
const ErroHttp = require('../utils/erro-http');

// GET /perfil  -> nome, e-mail, agência, conta e foto
async function ver(req, res, next) {
  try {
    const usuario = await usuarioModel.buscarPerfil(req.usuario.id);
    if (!usuario) throw new ErroHttp(404, 'Usuário não encontrado.');
    return res.json({ usuario });
  } catch (erro) {
    return next(erro);
  }
}

// PUT /perfil/foto  { foto: "data:image/jpeg;base64,..." }
async function salvarFoto(req, res, next) {
  try {
    await usuarioModel.salvarFoto(req.usuario.id, req.body.foto);
    const usuario = await usuarioModel.buscarPerfil(req.usuario.id);
    return res.json({ usuario });
  } catch (erro) {
    return next(erro);
  }
}

// DELETE /perfil/foto
async function removerFoto(req, res, next) {
  try {
    await usuarioModel.salvarFoto(req.usuario.id, null);
    const usuario = await usuarioModel.buscarPerfil(req.usuario.id);
    return res.json({ usuario });
  } catch (erro) {
    return next(erro);
  }
}

module.exports = { ver, salvarFoto, removerFoto };
