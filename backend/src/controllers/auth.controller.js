// src/controllers/auth.controller.js
// Cadastro e login. Fluxo: routes -> controller -> model -> MySQL.

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const usuarioModel = require('../models/usuario.model');

// "Custo" do bcrypt: quanto maior, mais lento (e mais difícil de quebrar). 12 é um bom equilíbrio.
const CUSTO_BCRYPT = 12;

// Hash de uma senha qualquer, usado só quando o e-mail não existe.
// Assim o login demora quase o mesmo tempo com e-mail certo ou errado
// e ninguém descobre quais e-mails estão cadastrados medindo o tempo da resposta.
const HASH_FALSO = '$2b$12$JUivhL/yY0ho3UX/m/Vl2O5ta06ix34Lsp1SYXlg3jsrcFhFfYuua';

// Gera o token. Guardamos só o necessário: id (sub) e perfil.
// Nunca coloque senha ou dados pessoais dentro do token: ele pode ser lido por quem o tiver.
function gerarToken(usuario) {
  return jwt.sign({ perfil: usuario.perfil }, process.env.JWT_SECRET, {
    subject: String(usuario.id),
    expiresIn: process.env.JWT_EXPIRES_IN || '2h',
    algorithm: 'HS256',
  });
}

// POST /auth/cadastro
async function cadastro(req, res, next) {
  try {
    const { nome, email, senha } = req.body; // já validado pelo zod

    const senhaHash = await bcrypt.hash(senha, CUSTO_BCRYPT);
    const usuario = await usuarioModel.criarCliente({ nome, email, senhaHash });

    return res.status(201).json({ usuario, token: gerarToken(usuario) });
  } catch (erro) {
    // E-mail repetido (índice único do banco).
    if (erro.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ erro: 'Não foi possível cadastrar com esses dados.' });
    }
    return next(erro);
  }
}

// POST /auth/login
async function login(req, res, next) {
  try {
    const { email, senha } = req.body;

    const usuario = await usuarioModel.buscarPorEmail(email);

    // Sempre rodamos o bcrypt.compare, mesmo sem usuário (ver HASH_FALSO).
    const senhaConfere = await bcrypt.compare(senha, usuario ? usuario.senha_hash : HASH_FALSO);

    // Mensagem única para "e-mail não existe", "senha errada" e "conta inativa".
    if (!usuario || !senhaConfere || !usuario.ativo) {
      return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
    }

    // Quem já existia sem agência/conta ganha as dele no primeiro login (depois disso, não muda mais).
    const conta = await usuarioModel.garantirContaBancaria(usuario.id);

    const dados = {
      id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil,
      agencia: conta.agencia, conta: conta.conta,
    };
    return res.json({ usuario: dados, token: gerarToken(dados) });
  } catch (erro) {
    return next(erro);
  }
}

module.exports = { cadastro, login };
