// src/routes/agencias.routes.js
// Montada em /agencias. Exige login.

const { Router } = require('express');
const auth = require('../middlewares/auth');
const validar = require('../middlewares/validar');
const { agenciasQuerySchema } = require('../validators/catalogo.validator');
const agenciasController = require('../controllers/agencias.controller');

const router = Router();

router.use(auth);

router.get('/', validar(agenciasQuerySchema, 'query'), agenciasController.listar);

module.exports = router;
