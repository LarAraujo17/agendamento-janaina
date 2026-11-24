// src/routes/admin.routes.js
// Montada em /admin. TODAS as rotas exigem login (auth) E perfil admin (soAdmin).
// A linha router.use(auth, soAdmin) vem ANTES de qualquer rota: nenhuma rota abaixo escapa dela.

const { Router } = require('express');
const auth = require('../middlewares/auth');
const soAdmin = require('../middlewares/so-admin');
const validar = require('../middlewares/validar');
const { idParamSchema } = require('../validators/catalogo.validator');
const v = require('../validators/admin.validator');
const c = require('../controllers/admin.controller');

const router = Router();

router.use(auth, soAdmin);

// Agências
router.get('/agencias', c.listarAgencias);
router.post('/agencias', validar(v.agenciaCriarSchema), c.criarAgencia);
router.put('/agencias/:id', validar(idParamSchema, 'params'), validar(v.agenciaAtualizarSchema), c.atualizarAgencia);
router.delete('/agencias/:id', validar(idParamSchema, 'params'), c.desativarAgencia);

// Serviços
router.get('/servicos', c.listarServicos);
router.post('/servicos', validar(v.servicoCriarSchema), c.criarServico);
router.put('/servicos/:id', validar(idParamSchema, 'params'), validar(v.servicoAtualizarSchema), c.atualizarServico);
router.delete('/servicos/:id', validar(idParamSchema, 'params'), c.desativarServico);

// Horários
router.get('/horarios', validar(v.horariosQuerySchema, 'query'), c.listarHorarios);
router.post('/horarios', validar(v.horariosCriarSchema), c.criarHorarios);
router.put('/horarios/:id', validar(idParamSchema, 'params'), validar(v.horarioAtualizarSchema), c.atualizarHorario);
router.delete('/horarios/:id', validar(idParamSchema, 'params'), c.desativarHorario);

// Agendamentos (de todos os usuários)
router.get('/agendamentos', validar(v.agendamentosQuerySchema, 'query'), c.listarAgendamentos);
router.put('/agendamentos/:id', validar(idParamSchema, 'params'), validar(v.agendamentoStatusSchema), c.mudarStatusAgendamento);

module.exports = router;
