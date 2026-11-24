// src/controllers/admin.controller.js
// Rotas do painel admin. O admin é SEMPRE req.usuario.id (do token). Cada alteração é registrada em logs_admin.
// Erros de regra (ErroHttp) são repassados com next(erro) ao tratador central.

const agencias = require('../models/admin-agencias.model');
const servicos = require('../models/admin-servicos.model');
const horarios = require('../models/admin-horarios.model');
const agendamentos = require('../models/admin-agendamentos.model');

// Envolve um handler para não repetir try/catch em todas as funções.
const rota = (funcao) => async (req, res, next) => {
  try {
    await funcao(req, res);
  } catch (erro) {
    next(erro);
  }
};

// O app envia tempoEstimado (camelCase); a coluna se chama tempo_estimado.
function paraColunasServico(corpo) {
  const { tempoEstimado, ...resto } = corpo;
  return tempoEstimado === undefined ? resto : { ...resto, tempo_estimado: tempoEstimado };
}

// ---------- agências ----------
const listarAgencias = rota(async (req, res) => res.json({ agencias: await agencias.listar() }));
const criarAgencia = rota(async (req, res) =>
  res.status(201).json({ agencia: await agencias.criar(req.usuario.id, req.body) })
);
const atualizarAgencia = rota(async (req, res) =>
  res.json({ agencia: await agencias.atualizar(req.usuario.id, req.params.id, req.body) })
);
const desativarAgencia = rota(async (req, res) =>
  res.json({ agencia: await agencias.desativar(req.usuario.id, req.params.id) })
);

// ---------- serviços ----------
const listarServicos = rota(async (req, res) => res.json({ servicos: await servicos.listar() }));
const criarServico = rota(async (req, res) =>
  res.status(201).json({ servico: await servicos.criar(req.usuario.id, paraColunasServico(req.body)) })
);
const atualizarServico = rota(async (req, res) =>
  res.json({ servico: await servicos.atualizar(req.usuario.id, req.params.id, paraColunasServico(req.body)) })
);
const desativarServico = rota(async (req, res) =>
  res.json({ servico: await servicos.desativar(req.usuario.id, req.params.id) })
);

// ---------- horários ----------
const listarHorarios = rota(async (req, res) =>
  res.json({ horarios: await horarios.listar(req.query.agenciaId, req.query.data) })
);
const criarHorarios = rota(async (req, res) => {
  const { agenciaId, data, horas, capacidade } = req.body;
  const horasUnicas = [...new Set(horas)]; // evita tentar criar o mesmo horário duas vezes
  const resultado = await horarios.criarLote(req.usuario.id, { agenciaId, data, horas: horasUnicas, capacidade });
  return res.status(201).json(resultado);
});
const atualizarHorario = rota(async (req, res) =>
  res.json({ horario: await horarios.atualizar(req.usuario.id, req.params.id, req.body) })
);
const desativarHorario = rota(async (req, res) =>
  res.json({ horario: await horarios.desativar(req.usuario.id, req.params.id) })
);

// ---------- agendamentos ----------
const listarAgendamentos = rota(async (req, res) => res.json(await agendamentos.listar(req.query)));
const mudarStatusAgendamento = rota(async (req, res) =>
  res.json({
    agendamento: await agendamentos.mudarStatus({
      adminId: req.usuario.id,
      id: req.params.id,
      novoStatus: req.body.status,
    }),
  })
);

module.exports = {
  listarAgencias, criarAgencia, atualizarAgencia, desativarAgencia,
  listarServicos, criarServico, atualizarServico, desativarServico,
  listarHorarios, criarHorarios, atualizarHorario, desativarHorario,
  listarAgendamentos, mudarStatusAgendamento,
};
