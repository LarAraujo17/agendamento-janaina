// src/controllers/servicos.controller.js
// Serviços e documentos. Fluxo: routes -> controller -> model -> MySQL.

const servicoModel = require('../models/servico.model');

// GET /servicos
async function listar(req, res, next) {
  try {
    const servicos = await servicoModel.listarAtivos();
    return res.json({ servicos });
  } catch (erro) {
    return next(erro);
  }
}

// GET /servicos/:id/documentos
async function documentos(req, res, next) {
  try {
    const { id } = req.params; // já validado e convertido para número

    const servico = await servicoModel.buscarAtivoPorId(id);
    if (!servico) {
      return res.status(404).json({ erro: 'Serviço não encontrado.' });
    }

    const lista = await servicoModel.listarDocumentos(id);
    return res.json({ servico_id: servico.id, documentos: lista });
  } catch (erro) {
    return next(erro);
  }
}

module.exports = { listar, documentos };
