// test/ia.test.js
// Testes da camada de IA (rodam sem banco e sem internet, em modo mock).
// Para rodar:  npm test
// Os models são substituídos por versões falsas, então nada aqui toca o MySQL.

process.env.IA_MODO = 'mock';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// ---- models falsos (em memória) ----
const CATALOGO = [
  { id: 1, codigo: 'atualizacao_cadastral', nome: 'Atualização cadastral', descricao: 'x', tempo_estimado: 20 },
  { id: 2, codigo: 'senhas_acessos', nome: 'Senhas e acessos', descricao: 'x', tempo_estimado: 15 },
  { id: 3, codigo: 'abertura_conta', nome: 'Abertura de conta', descricao: 'x', tempo_estimado: 40 },
  { id: 4, codigo: 'emprestimos_financiamento', nome: 'Empréstimos e financiamento', descricao: 'x', tempo_estimado: 45 },
];
const RESPOSTAS = [
  { id: 10, pergunta: 'Como cancelo?', resposta: 'TEXTO OFICIAL DE CANCELAMENTO', palavras_chave: 'cancelar,desmarcar' },
  { id: 11, pergunta: 'Como falo com atendente?', resposta: 'TEXTO OFICIAL ATENDENTE', palavras_chave: 'atendente,humano' },
];
const registros = { pedidos: [], logs: [] };

function falso(relativo, exportacoes) {
  const caminho = require.resolve(relativo);
  require.cache[caminho] = { id: caminho, filename: caminho, loaded: true, exports: exportacoes };
}
falso('../src/models/servico.model', { listarAtivos: async () => CATALOGO });
falso('../src/models/ia.model', {
  registrarPedido: async (d) => registros.pedidos.push(d),
  registrarLog: async (d) => registros.logs.push(d),
  listarRespostasOficiais: async () => RESPOSTAS,
});

const { detectarDadoSensivel, cpfValido, luhnValido } = require('../src/utils/dados-sensiveis');
const { validarClassificacao, validarEscolhaChat } = require('../src/validators/ia.validator');
const ErroIA = require('../src/utils/erro-ia');
const ia = require('../src/controllers/ia.controller');

function chamar(controlador, corpo) {
  registros.pedidos.length = 0;
  registros.logs.length = 0;
  const req = { usuario: { id: 7, perfil: 'cliente' }, body: corpo };
  const res = { json(b) { this.corpo = b; return this; } };
  return controlador(req, res, (erro) => { throw erro; }).then(() => res.corpo);
}

// ---------- detecção de dado sensível ----------
test('bloqueia CPF, cartão, senha e token', () => {
  assert.equal(detectarDadoSensivel('meu cpf é 529.982.247-25'), 'cpf');
  assert.equal(detectarDadoSensivel('cpf 52998224725'), 'cpf');
  assert.equal(detectarDadoSensivel('cartão 4111 1111 1111 1111'), 'cartao');
  assert.equal(detectarDadoSensivel('minha senha é 1234'), 'senha');
  assert.equal(detectarDadoSensivel('senha: abcdef'), 'senha');
  assert.equal(detectarDadoSensivel('o cvv 123'), 'senha');
  assert.equal(detectarDadoSensivel('Bearer abcdefghijklmnop'), 'token');
  assert.equal(detectarDadoSensivel('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.assinatura'), 'token');
  assert.equal(detectarDadoSensivel('１２３.４５６.７８９-０９'), 'cpf'); // dígitos de largura total
});

test('não bloqueia pedidos legítimos', () => {
  assert.equal(detectarDadoSensivel('esqueci minha senha'), null);
  assert.equal(detectarDadoSensivel('minha senha é difícil de lembrar'), null);
  assert.equal(detectarDadoSensivel('quero atualizar meu endereço'), null);
  assert.equal(detectarDadoSensivel('preciso abrir uma conta, tenho 2 documentos'), null);
});

test('validadores de CPF e Luhn', () => {
  assert.equal(cpfValido('52998224725'), true);
  assert.equal(cpfValido('11111111111'), false);
  assert.equal(luhnValido('4111111111111111'), true);
  assert.equal(luhnValido('4111111111111112'), false);
});

// ---------- validação da saída da IA ----------
const CODIGOS = CATALOGO.map((s) => s.codigo);

test('validarClassificacao aceita resposta correta (inclusive em cerca ```json)', () => {
  const ok = '{"servico":"abertura_conta","confianca":0.8,"resumo":"Quer abrir conta"}';
  assert.equal(validarClassificacao(ok, CODIGOS).servico, 'abertura_conta');
  assert.equal(validarClassificacao('```json\n' + ok + '\n```', CODIGOS).confianca, 0.8);
});

test('validarClassificacao rejeita respostas inválidas', () => {
  const casos = {
    'não é JSON': 'claro! aqui está',
    'serviço fora do catálogo': '{"servico":"cartao_credito","confianca":0.9,"resumo":"x"}',
    'confiança acima de 1': '{"servico":"abertura_conta","confianca":1.5,"resumo":"x"}',
    'confiança como texto': '{"servico":"abertura_conta","confianca":"0.9","resumo":"x"}',
    'resumo longo demais': JSON.stringify({ servico: 'abertura_conta', confianca: 0.9, resumo: 'a'.repeat(141) }),
    'resumo com CPF': '{"servico":"abertura_conta","confianca":0.9,"resumo":"cpf 529.982.247-25"}',
    'resumo com link': '{"servico":"abertura_conta","confianca":0.9,"resumo":"veja https://x.com"}',
    'lista em vez de objeto': '[1,2]',
  };
  for (const [nome, bruto] of Object.entries(casos)) {
    assert.throws(() => validarClassificacao(bruto, CODIGOS), ErroIA, nome);
  }
});

test('validarEscolhaChat só aceita ids da base', () => {
  assert.equal(validarEscolhaChat('{"resposta_id":10,"confianca":0.9}', [10, 11]).respostaId, 10);
  assert.equal(validarEscolhaChat('{"resposta_id":null,"confianca":0}', [10, 11]).respostaId, null);
  assert.throws(() => validarEscolhaChat('{"resposta_id":99,"confianca":0.9}', [10, 11]), ErroIA);
});

// ---------- fluxo completo em modo mock ----------
test('interpretar: pedido claro -> ok, com tempo vindo do catálogo', async () => {
  const r = await chamar(ia.interpretar, { texto: 'quero atualizar meu endereço' });
  assert.equal(r.status, 'ok');
  assert.equal(r.servico.codigo, 'atualizacao_cadastral');
  assert.equal(r.servico.tempo_estimado, 20);
  assert.equal(registros.pedidos[0].status, 'ok');
  assert.equal(registros.pedidos[0].usuarioId, 7);
});

test('interpretar: dado sensível -> bloqueado e o texto NÃO é guardado', async () => {
  const r = await chamar(ia.interpretar, { texto: 'meu cpf é 529.982.247-25 e quero abrir conta' });
  assert.equal(r.status, 'bloqueado');
  assert.ok(r.aviso);
  assert.equal(registros.pedidos[0].texto, null);
  assert.equal(registros.logs[0].resultado, 'bloqueado');
});

test('interpretar: pedido sem sentido -> nao_entendeu', async () => {
  const r = await chamar(ia.interpretar, { texto: 'blablabla xyz' });
  assert.equal(r.status, 'nao_entendeu');
  assert.equal(registros.pedidos[0].status, 'nao_entendeu');
});

test('chat: devolve o TEXTO OFICIAL da tabela', async () => {
  const r = await chamar(ia.chat, { mensagem: 'quero cancelar meu agendamento' });
  assert.equal(r.status, 'ok');
  assert.equal(r.resposta, 'TEXTO OFICIAL DE CANCELAMENTO');
  assert.equal(r.oferecer_atendente, false);
});

test('chat: sem resposta -> oferece atendente humano', async () => {
  const r = await chamar(ia.chat, { mensagem: 'qual a previsão do tempo?' });
  assert.equal(r.status, 'sem_resposta');
  assert.equal(r.oferecer_atendente, true);
});

test('chat: dado sensível -> bloqueado', async () => {
  const r = await chamar(ia.chat, { mensagem: 'minha senha é 9876' });
  assert.equal(r.status, 'bloqueado');
});

// ---------- a IA só sugere ----------
test('nenhum arquivo de IA mexe em agendamentos', () => {
  const raiz = path.join(__dirname, '..', 'src');
  for (const arq of ['controllers/ia.controller.js', 'models/ia.model.js', 'services/ia.service.js']) {
    const codigo = fs.readFileSync(path.join(raiz, arq), 'utf8');
    assert.doesNotMatch(codigo, /require\([^)]*agendamento/i, `${arq} importa agendamento`);
    assert.doesNotMatch(codigo, /(INSERT INTO|UPDATE|DELETE FROM)\s+agendamentos/i, `${arq} altera agendamentos`);
  }
});

test('só o ia.service.js fala com o provedor', () => {
  const raiz = path.join(__dirname, '..', 'src');
  const arquivos = [];
  (function varrer(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const caminho = path.join(dir, e.name);
      if (e.isDirectory()) varrer(caminho);
      else if (e.name.endsWith('.js')) arquivos.push(caminho);
    }
  })(raiz);
  for (const arq of arquivos) {
    if (arq.endsWith('ia.service.js')) continue;
    const codigo = fs.readFileSync(arq, 'utf8');
    assert.doesNotMatch(codigo, /api\.anthropic\.com|api\.openai\.com|IA_API_KEY/, `${arq} fala com o provedor`);
  }
});
