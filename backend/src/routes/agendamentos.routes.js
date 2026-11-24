// src/routes/agendamentos.routes.js
// Montada em /agendamentos. Exige login em todas as rotas.
// Importante: nenhuma rota de IA cria, altera ou cancela agendamento. Só estas aqui, e só pelo próprio usuário.

const { Router } = require('express');
const auth = require('../middlewares/auth');
const validar = require('../middlewares/validar');
const { idParamSchema } = require('../validators/catalogo.validator');
const { criarAgendamentoSchema, reagendarSchema } = require('../validators/agendamento.validator');
const controller = require('../controllers/agendamentos.controller');

const router = Router();

router.use(auth);

router.post('/', validar(criarAgendamentoSchema), controller.criar);
router.get('/', controller.listar);
router.put('/:id', validar(idParamSchema, 'params'), validar(reagendarSchema), controller.reagendar);
router.delete('/:id', validar(idParamSchema, 'params'), controller.cancelar);
router.post('/:id/checkin', validar(idParamSchema, 'params'), controller.checkin);

module.exports = router;
