// src/controllers/horarios.controller.js

const horarioModel = require('../models/horario.model');

// GET /horarios?agenciaId=&data=AAAA-MM-DD
async function listar(req, res, next) {
  try {
    const { agenciaId, data } = req.query; // já validados
    const horarios = await horarioModel.listarDisponiveis(agenciaId, data);
    return res.json({ horarios });
  } catch (erro) {
    return next(erro);
  }
}

module.exports = { listar };
