// src/utils/conta-bancaria.js
// Gera o número de agência e de conta de um cliente (dados FICTÍCIOS do protótipo).
//  - agência: 4 dígitos (1000 a 9999)
//  - conta:   5 dígitos + dígito verificador (ex.: "48213-7")
// Usa crypto.randomInt (aleatório de verdade), nunca Math.random.

const { randomInt } = require('node:crypto');

function gerarAgencia() {
  return String(randomInt(1000, 10000));
}

// Dígito verificador no estilo "módulo 11": pesos 2..6 da direita para a esquerda.
// Resto 10 vira "X" (como em contas reais).
function digitoConta(base) {
  const pesos = [2, 3, 4, 5, 6];
  let soma = 0;
  for (let i = 0; i < base.length; i += 1) {
    soma += Number(base[base.length - 1 - i]) * pesos[i % pesos.length];
  }
  const resto = soma % 11;
  const dv = 11 - resto;
  if (dv === 11) return '0';
  if (dv === 10) return 'X';
  return String(dv);
}

function gerarConta() {
  const base = String(randomInt(10000, 100000));
  return `${base}-${digitoConta(base)}`;
}

module.exports = { gerarAgencia, gerarConta, digitoConta };
