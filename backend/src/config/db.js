// src/config/db.js
// Conexão com o MySQL usando um "pool": um grupo de conexões reaproveitadas,
// bem mais eficiente do que abrir uma conexão nova a cada requisição.
//
// REGRA DE OURO: todo valor que vem do usuário entra na consulta por "?" (parametrizada).
//   Certo:   pool.execute('SELECT * FROM usuarios WHERE email = ?', [email])
//   Errado:  pool.query(`SELECT * FROM usuarios WHERE email = '${email}'`)   // abre brecha para SQL Injection

require('dotenv').config(); // garante o .env carregado mesmo se este arquivo for importado antes do server.js

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  // DATE/DATETIME voltam como texto ("2026-11-25"), sem mudança de fuso escondida.
  dateStrings: true,
  // DECIMAL (latitude, longitude, confianca) volta como número, não como texto.
  decimalNumbers: true,
});

// Fuso da sessão MySQL. CURDATE(), CURTIME() e NOW() (usados para "horário já passou" e check-in)
// seguem este fuso. Padrão: Brasília (-03:00, sem horário de verão). Troque com DB_FUSO no .env.
const FUSO = process.env.DB_FUSO || '-03:00';
if (!/^[+-]\d{2}:\d{2}$/.test(FUSO)) {
  throw new Error('DB_FUSO inválido. Use o formato -03:00');
}
// Roda uma vez em cada conexão nova do pool.
pool.pool.on('connection', (conexao) => {
  conexao.query(`SET time_zone = '${FUSO}'`);
});

// Confere se o banco responde. Usada ao ligar o servidor.
async function testarConexao() {
  const [linhas] = await pool.query('SELECT 1 AS ok');
  return linhas[0].ok === 1;
}

module.exports = { pool, testarConexao };
