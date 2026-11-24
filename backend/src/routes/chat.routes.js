// src/routes/chat.routes.js
// Montada em /chat. Exige login e tem limite de uso por usuário (a IA custa dinheiro).

const { Router } = require('express');
const auth = require('../middlewares/auth');
const validar = require('../middlewares/validar');
const { limitadorIA } = require('../middlewares/rate-limit');
const { chatSchema } = require('../validators/ia.validator');
const iaController = require('../controllers/ia.controller');

const router = Router();

router.use(auth);

router.post('/', limitadorIA, validar(chatSchema), iaController.chat);

module.exports = router;
