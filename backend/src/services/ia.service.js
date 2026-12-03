// src/services/ia.service.js
// ÚNICO arquivo que fala com o provedor de IA (Anthropic ou OpenAI). Nenhum outro arquivo faz isso.
// A chave (IA_API_KEY) fica só aqui, lida do .env, e nunca é enviada ao app nem escrita em log.
//
// Dois modos (IA_MODO no .env):
//   mock = respostas fixas, sem chamar provedor nenhum (grátis, para desenvolver e testar);
//   real = chama o provedor definido em IA_PROVEDOR com o modelo IA_MODELO.
//
// Chave da API (só no servidor): IA_API_KEY; se estiver vazia, usa ANTHROPIC_API_KEY (provedor
// anthropic) ou OPENAI_API_KEY (provedor openai). Assim o .env aceita os nomes oficiais dos provedores.
//
// Este serviço devolve o TEXTO BRUTO da IA. Quem valida é src/validators/ia.validator.js.
// A IA SÓ SUGERE: nada aqui cria, altera ou cancela agendamento.

const ErroIA = require('../utils/erro-ia');
const { normalizarBusca } = require('../utils/dados-sensiveis');
const { montarPromptClassificador } = require('../prompts/classificador');
const { montarPromptChat } = require('../prompts/chat');

const MAX_TOKENS = 400;
const TEMPERATURA = 0;
const TIMEOUT_PADRAO_MS = 8000;

const modoAtual = () => (process.env.IA_MODO || 'mock').trim().toLowerCase();
const provedorAtual = () => (process.env.IA_PROVEDOR || '').trim().toLowerCase();
const timeoutMs = () => Number(process.env.IA_TIMEOUT_MS) || TIMEOUT_PADRAO_MS;

// Chave do provedor: IA_API_KEY tem prioridade; senão, a variável oficial do provedor escolhido.
function chaveApi() {
  const geral = (process.env.IA_API_KEY || '').trim();
  if (geral) return geral;
  const doProvedor = provedorAtual() === 'openai' ? process.env.OPENAI_API_KEY : process.env.ANTHROPIC_API_KEY;
  return (doProvedor || '').trim();
}

// Modelos de raciocínio da OpenAI (o1, o3, gpt-5...) recusam "temperature"; mandar o campo daria erro 400.
const aceitaTemperatura = (modelo) => !/^(o\d|gpt-5)/i.test(String(modelo || ''));

// Registra só os NÚMEROS de uso (tokens). Nunca o texto do cliente nem a resposta do provedor.
// Serve para calcular o custo real (veja docs/custo-ia.md).
function registrarUso(provedor, entrada, saida) {
  if (Number.isFinite(entrada) && Number.isFinite(saida)) {
    console.log(`[ia] uso: provedor=${provedor} modelo=${process.env.IA_MODELO} tokens_entrada=${entrada} tokens_saida=${saida}`);
  }
}

// Confere o .env de IA ao ligar o servidor. Devolve a lista de problemas (vazia = tudo certo).
function validarConfiguracaoIA() {
  const problemas = [];
  const modo = modoAtual();

  if (!['mock', 'real'].includes(modo)) problemas.push('IA_MODO deve ser "mock" ou "real".');

  if (modo === 'real') {
    if (!['anthropic', 'openai'].includes(provedorAtual())) problemas.push('IA_PROVEDOR deve ser "anthropic" ou "openai".');
    if (!process.env.IA_MODELO) problemas.push('IA_MODELO é obrigatório no modo real.');
    if (!chaveApi()) problemas.push('Chave da IA ausente: preencha IA_API_KEY (ou ANTHROPIC_API_KEY / OPENAI_API_KEY) no modo real.');
  }

  const t = process.env.IA_TIMEOUT_MS;
  if (t !== undefined && t !== '' && (!Number.isInteger(Number(t)) || Number(t) < 1000 || Number(t) > 30000)) {
    problemas.push('IA_TIMEOUT_MS deve ser um número inteiro entre 1000 e 30000.');
  }

  return problemas;
}

// ---------- MODO MOCK (respostas fixas, sem provedor) ----------

// Palavras-chave (sem acento, minúsculas) de cada serviço do catálogo.
const MOCK_PALAVRAS_POR_SERVICO = {
  atualizacao_cadastral: ['endereco', 'cadastro', 'atualizar', 'telefone', 'celular', 'email', 'meus dados', 'comprovante de residencia', 'mudei'],
  senhas_acessos: ['senha', 'acesso', 'login', 'bloqueado', 'bloqueou', 'esqueci', 'token', 'aplicativo', 'nao consigo entrar'],
  abertura_conta: ['abrir conta', 'abertura de conta', 'conta nova', 'criar conta', 'nova conta', 'abrir uma conta'],
  emprestimos_financiamento: ['emprestimo', 'financiamento', 'financiar', 'credito', 'parcela', 'crédito'].map(normalizarBusca),
};

function mockClassificar(texto) {
  const t = normalizarBusca(texto);
  const pontos = Object.entries(MOCK_PALAVRAS_POR_SERVICO)
    .map(([codigo, palavras]) => ({ codigo, total: palavras.filter((p) => t.includes(p)).length }))
    .filter((x) => x.total > 0)
    .sort((a, b) => b.total - a.total);

  // Um vencedor claro -> confiança alta. Empate ou nada encontrado -> indefinido.
  if (pontos.length > 0 && (pontos.length === 1 || pontos[0].total > pontos[1].total)) {
    return JSON.stringify({ servico: pontos[0].codigo, confianca: 0.9, resumo: 'Pedido identificado (modo simulado).' });
  }
  return JSON.stringify({ servico: 'indefinido', confianca: 0.2, resumo: 'Não ficou claro (modo simulado).' });
}

function mockEscolherResposta(mensagem, respostas) {
  const t = normalizarBusca(mensagem);
  let melhor = { id: null, total: 0 };
  for (const r of respostas) {
    const palavras = String(r.palavras_chave || '')
      .split(',')
      .map((p) => normalizarBusca(p).trim())
      .filter(Boolean);
    const total = palavras.filter((p) => t.includes(p)).length;
    if (total > melhor.total) melhor = { id: r.id, total };
  }
  return JSON.stringify(
    melhor.id === null ? { resposta_id: null, confianca: 0 } : { resposta_id: melhor.id, confianca: 0.9 }
  );
}

// ---------- MODO REAL (provedor) ----------

async function chamarAnthropic({ system, usuario }) {
  const resposta = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': chaveApi(),
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: process.env.IA_MODELO,
      max_tokens: MAX_TOKENS,
      temperature: TEMPERATURA,
      system,
      messages: [{ role: 'user', content: usuario }],
    }),
    redirect: 'error',
    signal: AbortSignal.timeout(timeoutMs()),
  });
  if (!resposta.ok) throw new ErroIA(`http_${resposta.status}`);
  const dados = await resposta.json();
  if (dados.usage) registrarUso('anthropic', dados.usage.input_tokens, dados.usage.output_tokens);
  const bloco = Array.isArray(dados.content) ? dados.content.find((b) => b.type === 'text') : null;
  return bloco ? bloco.text : '';
}

async function chamarOpenAI({ system, usuario }) {
  const resposta = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${chaveApi()}`,
    },
    body: JSON.stringify({
      model: process.env.IA_MODELO,
      max_completion_tokens: MAX_TOKENS,
      ...(aceitaTemperatura(process.env.IA_MODELO) ? { temperature: TEMPERATURA } : {}),
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: usuario },
      ],
    }),
    redirect: 'error',
    signal: AbortSignal.timeout(timeoutMs()),
  });
  if (!resposta.ok) throw new ErroIA(`http_${resposta.status}`);
  const dados = await resposta.json();
  if (dados.usage) registrarUso('openai', dados.usage.prompt_tokens, dados.usage.completion_tokens);
  return dados.choices && dados.choices[0] && dados.choices[0].message ? dados.choices[0].message.content : '';
}

// Chama o provedor e traduz qualquer falha para um código curto e seguro (ErroIA).
async function chamarProvedor(prompt) {
  try {
    return provedorAtual() === 'openai' ? await chamarOpenAI(prompt) : await chamarAnthropic(prompt);
  } catch (erro) {
    if (erro instanceof ErroIA) throw erro;
    if (erro.name === 'TimeoutError' || erro.name === 'AbortError') throw new ErroIA('timeout');
    if (erro instanceof SyntaxError) throw new ErroIA('resposta_invalida_provedor');
    throw new ErroIA('rede');
  }
}

// ---------- Funções usadas pelos controllers ----------

// Classifica o pedido num serviço do catálogo. Devolve o texto bruto (JSON) da IA.
async function classificarPedido({ texto, catalogo }) {
  if (modoAtual() === 'mock') return mockClassificar(texto);
  return chamarProvedor(montarPromptClassificador(catalogo, texto));
}

// Escolhe qual resposta oficial responde à mensagem. Devolve o texto bruto (JSON) da IA.
async function escolherRespostaChat({ mensagem, respostas }) {
  if (modoAtual() === 'mock') return mockEscolherResposta(mensagem, respostas);
  return chamarProvedor(montarPromptChat(respostas, mensagem));
}

module.exports = { validarConfiguracaoIA, classificarPedido, escolherRespostaChat, modo: modoAtual };
