// src/routes/perfil.routes.js
// Montada em /perfil (no app.js, com auth + leitor de JSON próprio, maior que o padrão por causa da foto).

const { Router } = require('express');
const validar = require('../middlewares/validar');
const { fotoSchema } = require('../validators/perfil.validator');
const controller = require('../controllers/perfil.controller');

const router = Router();

router.get('/', controller.ver);
router.put('/foto', validar(fotoSchema), controller.salvarFoto);
router.delete('/foto', controller.removerFoto);

module.exports = router;
