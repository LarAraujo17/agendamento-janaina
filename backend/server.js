// server.js
// Ponto de entrada: carrega o .env, confere o essencial e liga o servidor.
// Toda a configuração do Express fica em src/app.js (facilita testar).

require('dotenv').config();

const app = require('./src/app');
const { testarConexao } = require('./src/config/db');
const { validarConfiguracaoIA } = require('./src/services/ia.service');

// Variáveis que o servidor exige para ligar (outras serão exigidas nas etapas seguintes).
const obrigatorias = ['JWT_SECRET', 'DB_USER', 'DB_NAME'];
const faltando = obrigatorias.filter((nome) => !process.env[nome]);

if (faltando.length > 0) {
  console.error(`[config] Variáveis ausentes no .env: ${faltando.join(', ')}`);
  process.exit(1);
}

if (process.env.JWT_SECRET.length < 32) {
  console.error('[config] JWT_SECRET precisa ter pelo menos 32 caracteres.');
  process.exit(1);
}

const problemasIA = validarConfiguracaoIA();
if (problemasIA.length > 0) {
  problemasIA.forEach((p) => console.error(`[config] ${p}`));
  process.exit(1);
}
console.log(`[janaina] IA em modo "${(process.env.IA_MODO || 'mock').toLowerCase()}"`);

const porta = Number(process.env.PORT) || 3333;
let servidor;

async function iniciar() {
  // Só liga a API se o banco estiver respondendo.
  try {
    await testarConexao();
    console.log('[janaina] Banco de dados conectado.');
  } catch (erro) {
    console.error('[janaina] Não foi possível conectar ao MySQL:', erro.message);
    process.exit(1);
  }

  servidor = app.listen(porta, () => {
    console.log(`[janaina] API rodando na porta ${porta} (${process.env.NODE_ENV || 'development'})`);
  });

  // Corta requisições que demoram demais (protege contra conexões "penduradas").
  servidor.requestTimeout = 30000;
  servidor.headersTimeout = 20000;
}

iniciar();

// Desligamento educado (Ctrl+C ou parada do servidor): termina o que está em andamento.
function encerrar(sinal) {
  console.log(`[janaina] ${sinal} recebido, encerrando...`);
  if (servidor) servidor.close(() => process.exit(0));
  else process.exit(0);
}
process.on('SIGINT', () => encerrar('SIGINT'));
process.on('SIGTERM', () => encerrar('SIGTERM'));

// Rede de segurança: erros que ninguém tratou. Registra e derruba o processo (o ideal é um gerenciador reiniciá-lo).
process.on('unhandledRejection', (motivo) => {
  console.error('[janaina] Promessa rejeitada sem tratamento:', motivo);
  process.exit(1);
});
process.on('uncaughtException', (erro) => {
  console.error('[janaina] Exceção não tratada:', erro);
  process.exit(1);
});
