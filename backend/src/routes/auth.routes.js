// src/routes/auth.routes.js
// Rotas públicas de autenticação (montadas em /auth no app.js).
// Os limitadores vêm ANTES da validação: tentativas inválidas também contam.

const { Router } = require('express');
const validar = require('../middlewares/validar');
const { limitadorLogin, limitadorCadastro } = require('../middlewares/rate-limit');
const { cadastroSchema, loginSchema } = require('../validators/auth.validator');
const authController = require('../controllers/auth.controller');

const router = Router();

router.post('/cadastro', limitadorCadastro, validar(cadastroSchema), authController.cadastro);
router.post('/login', limitadorLogin, validar(loginSchema), authController.login);

module.exports = router;
