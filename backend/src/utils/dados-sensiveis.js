// src/utils/dados-sensiveis.js
// Limpeza de texto e detecção de dado sensível ANTES de qualquer coisa ser enviada à IA.
// Detecta: token/chave de API, senha/código de segurança, CPF e número de cartão.
//
// A regra é "na dúvida, bloqueia": é melhor pedir para a pessoa reescrever do que mandar um segredo à IA.
// Mas "esqueci minha senha" (sem informar a senha) NÃO é bloqueado: é justamente um pedido legítimo.
// Nenhum desses detectores é perfeito: eles reduzem o risco, não o eliminam.

// Normaliza e limpa o texto do cliente:
//  - NFKC: transforma variações (ex.: dígitos "１２３" de largura total) em caracteres normais;
//  - remove caracteres de controle e invisíveis;
//  - troca < e > por espaço (para ninguém "fechar" a marcação <pedido> enviada à IA);
//  - junta espaços repetidos.
function limparTexto(texto) {
  return String(texto)
    .normalize('NFKC')
    .replace(/[\u0000-\u001F\u007F\u200B-\u200F\u2028\u2029\uFEFF]/g, ' ')
    .replace(/[<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Remove acentos e põe em minúsculas (usado nas buscas por palavra-chave do modo mock).
function normalizarBusca(texto) {
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

const somenteDigitos = (s) => s.replace(/\D/g, '');

// CPF válido pelos dois dígitos verificadores (e que não seja 111.111.111-11 etc.).
function cpfValido(digitos) {
  if (digitos.length !== 11 || /^(\d)\1{10}$/.test(digitos)) return false;
  const calcular = (quantidade, pesoInicial) => {
    let soma = 0;
    for (let i = 0; i < quantidade; i += 1) soma += Number(digitos[i]) * (pesoInicial - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return calcular(9, 10) === Number(digitos[9]) && calcular(10, 11) === Number(digitos[10]);
}

// Algoritmo de Luhn: os números de cartão passam nele.
function luhnValido(digitos) {
  let soma = 0;
  let dobrar = false;
  for (let i = digitos.length - 1; i >= 0; i -= 1) {
    let n = Number(digitos[i]);
    if (dobrar) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    soma += n;
    dobrar = !dobrar;
  }
  return soma % 10 === 0;
}

const RE_JWT = /eyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]*/;
const RE_CHAVE_API = /(?<![\w-])(?:sk|pk|rk|ghp|gho|xox[abp])[-_][\w-]{12,}/i;
const RE_BEARER = /\bbearer\s+[\w.~+/-]{8,}/i;
// Sequência longa sem espaços (32+ letras/números): parece token ou chave, não uma palavra.
const RE_SEQUENCIA_LONGA = /(?<![\w-])[A-Za-z0-9_-]{32,}(?![\w-])/;

const PALAVRAS_SEGREDO =
  '(?:senha|password|passwd|pin|token|cvv|cvc|c[oó]digo\\s+de\\s+(?:seguran[cç]a|verifica[cç][aã]o|acesso|autentica[cç][aã]o)|c[oó]digo\\s+sms)';
// "senha: abc", "senha = xyz"  |  "senha é 1234", "senha eh abc@1"
const RE_SEGREDO_COM_VALOR = new RegExp(
  `\\b${PALAVRAS_SEGREDO}\\s*(?:([:=])|\\b(?:[eé]|eh|is)\\b)\\s*["']?(\\S{3,})`,
  'i'
);
// "senha 1234", "token numero 123456": palavra de segredo seguida (de perto) de 3+ dígitos
const RE_SEGREDO_COM_NUMERO = new RegExp(`\\b${PALAVRAS_SEGREDO}\\b[^\\d\\n]{0,12}\\d{3,}`, 'i');

function temSegredo(texto) {
  if (RE_SEGREDO_COM_NUMERO.test(texto)) return true;
  const m = texto.match(RE_SEGREDO_COM_VALOR);
  if (!m) return false;
  const [, separador, valor] = m;
  // Com ":" ou "=" qualquer valor conta. Com "é", só se o valor parecer uma senha (tem número ou símbolo),
  // para não bloquear frases como "minha senha é difícil de lembrar".
  if (separador) return true;
  return /[0-9!@#$%^&*()_+=[\]{};:'",.<>/?\\|`~-]/.test(valor);
}

function temCpf(texto) {
  const candidatos = texto.match(/(?<!\d)\d{3}[.\s]?\d{3}[.\s]?\d{3}[-\s]?\d{2}(?!\d)/g) || [];
  return candidatos.some((c) => /[.-]/.test(c) || cpfValido(somenteDigitos(c)));
}

function temCartao(texto) {
  const candidatos = texto.match(/(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g) || [];
  return candidatos.some((c) => {
    const digitos = somenteDigitos(c);
    if (digitos.length < 13 || digitos.length > 19) return false;
    return luhnValido(digitos) || /^\d{4}[ -]\d{4}[ -]\d{4}/.test(c);
  });
}

// Devolve o TIPO do dado encontrado ('token', 'senha', 'cpf', 'cartao') ou null se estiver limpo.
function detectarDadoSensivel(texto) {
  const t = limparTexto(texto);
  if (RE_JWT.test(t) || RE_CHAVE_API.test(t) || RE_BEARER.test(t) || RE_SEQUENCIA_LONGA.test(t)) return 'token';
  if (temSegredo(t)) return 'senha';
  if (temCpf(t)) return 'cpf';
  if (temCartao(t)) return 'cartao';
  return null;
}

module.exports = { limparTexto, normalizarBusca, detectarDadoSensivel, cpfValido, luhnValido };
