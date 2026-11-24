// src/routes/servicos.routes.js
// Montada em /servicos. Exige login (token) em todas as rotas.

const { Router } = require('express');
const auth = require('../middlewares/auth');
const validar = require('../middlewares/validar');
const { limitadorIA } = require('../middlewares/rate-limit');
const { idParamSchema } = require('../validators/catalogo.validator');
const { interpretarSchema } = require('../validators/ia.validator');
const servicosController = require('../controllers/servicos.controller');
const iaController = require('../controllers/ia.controller');

const router = Router();

router.use(auth);

router.get('/', servicosController.listar);
router.get('/:id/documentos', validar(idParamSchema, 'params'), servicosController.documentos);

// IA: só SUGERE o serviço. Não cria nem altera nenhum agendamento.
router.post('/interpretar', limitadorIA, validar(interpretarSchema), iaController.interpretar);

module.exports = router;
