// src/controllers/agencias.controller.js

const agenciaModel = require('../models/agencia.model');

// GET /agencias            -> ordenadas por nome
// GET /agencias?lat=&lng=  -> ordenadas por distância (campo distancia_km)
async function listar(req, res, next) {
  try {
    const { lat, lng } = req.query; // já validados
    const agencias = await agenciaModel.listarAtivas({ lat, lng });
    return res.json({ agencias });
  } catch (erro) {
    return next(erro);
  }
}

module.exports = { listar };
