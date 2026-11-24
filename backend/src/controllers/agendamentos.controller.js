// src/controllers/agendamentos.controller.js
// REGRA: o usuário é SEMPRE req.usuario.id (vem do token). Nunca ler usuário/perfil do corpo.
// Erros de regra (ErroHttp) são tratados no tratador de erros; aqui só repassamos com next(erro).

const agendamentoModel = require('../models/agendamento.model');

// POST /agendamentos
async function criar(req, res, next) {
  try {
    const { servicoId, horarioId } = req.body;
    const agendamento = await agendamentoModel.criar({
      usuarioId: req.usuario.id,
      servicoId,
      horarioId,
    });
    return res.status(201).json({ agendamento });
  } catch (erro) {
    return next(erro);
  }
}

// GET /agendamentos  (só os do usuário logado)
async function listar(req, res, next) {
  try {
    const agendamentos = await agendamentoModel.listarDoUsuario(req.usuario.id);
    return res.json({ agendamentos });
  } catch (erro) {
    return next(erro);
  }
}

// PUT /agendamentos/:id  (reagendar)
async function reagendar(req, res, next) {
  try {
    const agendamento = await agendamentoModel.reagendar({
      id: req.params.id,
      usuarioId: req.usuario.id,
      novoHorarioId: req.body.horarioId,
    });
    return res.json({ agendamento });
  } catch (erro) {
    return next(erro);
  }
}

// DELETE /agendamentos/:id  (cancelar)
async function cancelar(req, res, next) {
  try {
    const agendamento = await agendamentoModel.cancelar({
      id: req.params.id,
      usuarioId: req.usuario.id,
    });
    return res.json({ agendamento });
  } catch (erro) {
    return next(erro);
  }
}

// POST /agendamentos/:id/checkin
async function checkin(req, res, next) {
  try {
    const agendamento = await agendamentoModel.fazerCheckin({
      id: req.params.id,
      usuarioId: req.usuario.id,
    });
    return res.json({ agendamento });
  } catch (erro) {
    return next(erro);
  }
}

module.exports = { criar, listar, reagendar, cancelar, checkin };
