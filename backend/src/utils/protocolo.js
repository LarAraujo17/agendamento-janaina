// src/utils/protocolo.js
// Gera o protocolo do agendamento no formato JAN-AAAAMMDD-XXXXXX (19 caracteres).
//   AAAAMMDD = data de criação (fuso de Brasília)
//   XXXXXX   = 6 caracteres aleatórios (crypto, não Math.random)
// O alfabeto não tem O/0 nem I/1 para ninguém confundir ao ler o protocolo em voz alta.
// A unicidade é garantida pelo banco (índice único); quem cria tenta de novo se repetir.

const { randomInt } = require('crypto');

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Data de hoje em Brasília, como AAAAMMDD.
function dataCompacta() {
  const texto = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date()); // "2026-11-20"
  return texto.replaceAll('-', '');
}

function gerarProtocolo() {
  let sufixo = '';
  for (let i = 0; i < 6; i += 1) {
    sufixo += ALFABETO[randomInt(ALFABETO.length)];
  }
  return `JAN-${dataCompacta()}-${sufixo}`;
}

module.exports = { gerarProtocolo };
