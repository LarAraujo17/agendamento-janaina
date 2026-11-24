// src/routes/horarios.routes.js
// Montada em /horarios. Exige login.

const { Router } = require('express');
const auth = require('../middlewares/auth');
const validar = require('../middlewares/validar');
const { horariosQuerySchema } = require('../validators/catalogo.validator');
const horariosController = require('../controllers/horarios.controller');

const router = Router();

router.use(auth);

router.get('/', validar(horariosQuerySchema, 'query'), horariosController.listar);

module.exports = router;
