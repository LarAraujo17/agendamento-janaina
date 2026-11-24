// src/models/usuario.model.js
// Único lugar que conversa com a tabela "usuarios".
// Todas as consultas são parametrizadas (?).

const { pool } = require('../config/db');
const { gerarAgencia, gerarConta } = require('../utils/conta-bancaria');

// Busca por e-mail (usada no login). Traz o hash da senha: NÃO devolva isto ao cliente.
async function buscarPorEmail(email) {
  const [linhas] = await pool.execute(
    'SELECT id, nome, email, senha_hash, perfil, ativo, agencia_numero, conta_numero FROM usuarios WHERE email = ? LIMIT 1',
    [email]
  );
  return linhas[0] || null;
}

// Busca por id (usada para reconfirmar o perfil de quem acessa rotas de admin).
async function buscarPorId(id) {
  const [linhas] = await pool.execute('SELECT id, perfil, ativo FROM usuarios WHERE id = ? LIMIT 1', [id]);
  return linhas[0] || null;
}

// Dados do perfil (nome, e-mail, agência, conta e foto). Nunca traz o hash da senha.
async function buscarPerfil(id) {
  const [linhas] = await pool.execute(
    'SELECT id, nome, email, perfil, agencia_numero AS agencia, conta_numero AS conta, foto FROM usuarios WHERE id = ? LIMIT 1',
    [id]
  );
  return linhas[0] || null;
}

// Garante que o usuário tenha agência e conta (dados fictícios do protótipo).
// Gera UMA vez e guarda: o número não muda a cada login. Se já tem, só devolve.
// O índice único (agência + conta) barra repetição; se acontecer, sorteia de novo.
async function garantirContaBancaria(id) {
  for (let tentativa = 0; tentativa < 10; tentativa += 1) {
    const [linhas] = await pool.execute(
      'SELECT agencia_numero, conta_numero FROM usuarios WHERE id = ? LIMIT 1',
      [id]
    );
    const atual = linhas[0];
    if (!atual) return null;
    if (atual.agencia_numero && atual.conta_numero) {
      return { agencia: atual.agencia_numero, conta: atual.conta_numero };
    }

    try {
      await pool.execute(
        'UPDATE usuarios SET agencia_numero = ?, conta_numero = ? WHERE id = ? AND conta_numero IS NULL',
        [gerarAgencia(), gerarConta(), id]
      );
    } catch (erro) {
      if (erro.code !== 'ER_DUP_ENTRY') throw erro;
      // número repetido: tenta outro na próxima volta
    }
  }
  throw new Error('Não foi possível gerar agência e conta.');
}

// Guarda a foto (data URI já validada) ou apaga (null).
async function salvarFoto(id, foto) {
  await pool.execute('UPDATE usuarios SET foto = ? WHERE id = ?', [foto, id]);
}

// Cria um usuário. O perfil é SEMPRE "cliente": ninguém vira admin pelo cadastro.
// (admins e atendentes são criados direto no banco ou pelas rotas /admin, etapa 8)
async function criarCliente({ nome, email, senhaHash }) {
  const [resultado] = await pool.execute(
    "INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES (?, ?, ?, 'cliente')",
    [nome, email, senhaHash]
  );
  const conta = await garantirContaBancaria(resultado.insertId);
  return { id: resultado.insertId, nome, email, perfil: 'cliente', agencia: conta.agencia, conta: conta.conta };
}

module.exports = { buscarPorEmail, buscarPorId, buscarPerfil, garantirContaBancaria, salvarFoto, criarCliente };
