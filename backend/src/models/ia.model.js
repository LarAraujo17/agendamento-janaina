// src/models/ia.model.js
// Registro de uso da IA (pedidos_ia e logs_ia) e leitura das respostas oficiais do chat.
// Este arquivo NÃO mexe em agendamentos: a IA só sugere.

const { pool } = require('../config/db');

// Guarda o pedido já filtrado. Pedido bloqueado por dado sensível NÃO guarda o texto (texto = null).
async function registrarPedido({ usuarioId, texto, servicoSugerido, confianca, status }) {
  await pool.execute(
    'INSERT INTO pedidos_ia (usuario_id, texto_filtrado, servico_sugerido, confianca, status) VALUES (?, ?, ?, ?, ?)',
    [usuarioId, texto, servicoSugerido, confianca, status]
  );
}

// Registro técnico de cada uso: qual rota, qual resultado e, se houve falha, um código curto (sem texto do cliente).
async function registrarLog({ usuarioId, rota, resultado, falha }) {
  await pool.execute('INSERT INTO logs_ia (usuario_id, rota, resultado, falha) VALUES (?, ?, ?, ?)', [
    usuarioId,
    rota,
    resultado,
    falha || null,
  ]);
}

// Base de respostas oficiais ativas (o chat só responde com o que está aqui).
async function listarRespostasOficiais() {
  const [linhas] = await pool.execute(
    'SELECT id, pergunta, resposta, palavras_chave FROM respostas_oficiais WHERE ativo = 1 ORDER BY id'
  );
  return linhas;
}

module.exports = { registrarPedido, registrarLog, listarRespostasOficiais };
