// test/admin.test.js
// Testes da camada de admin que não precisam de banco: middleware so-admin, montagem do UPDATE,
// transições de status e a garantia de que auth + soAdmin protegem TODAS as rotas /admin.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function falso(relativo, exportacoes) {
  const caminho = require.resolve(relativo);
  require.cache[caminho] = { id: caminho, filename: caminho, loaded: true, exports: exportacoes };
}

// Banco e model de usuário falsos.
let usuarioNoBanco = null;
falso('../src/config/db', { pool: {} });
falso('../src/models/usuario.model', { buscarPorId: async () => usuarioNoBanco });

const soAdmin = require('../src/middlewares/so-admin');
const { montarAtualizacao } = require('../src/utils/sql-atualizacao');
const { transicaoPermitida } = require('../src/models/admin-agendamentos.model');

function executar(usuarioDoToken) {
  const req = { usuario: usuarioDoToken, method: 'GET', path: '/admin/agencias' };
  const res = { status(c) { this.codigo = c; return this; }, json(b) { this.corpo = b; return this; } };
  let passou = false;
  return soAdmin(req, res, () => { passou = true; }).then(() => ({ passou, res }));
}

const silenciar = (fn) => async () => {
  const original = console.warn;
  console.warn = () => {};
  try { await fn(); } finally { console.warn = original; }
};

test('so-admin: admin ativo passa', async () => {
  usuarioNoBanco = { id: 1, perfil: 'admin', ativo: 1 };
  const { passou } = await executar({ id: 1, perfil: 'admin' });
  assert.equal(passou, true);
});

test('so-admin: cliente recebe 403', silenciar(async () => {
  usuarioNoBanco = { id: 2, perfil: 'cliente', ativo: 1 };
  const { passou, res } = await executar({ id: 2, perfil: 'cliente' });
  assert.equal(passou, false);
  assert.equal(res.codigo, 403);
}));

test('so-admin: admin rebaixado no banco perde o acesso mesmo com token antigo', silenciar(async () => {
  usuarioNoBanco = { id: 1, perfil: 'cliente', ativo: 1 };
  const { passou, res } = await executar({ id: 1, perfil: 'admin' });
  assert.equal(passou, false);
  assert.equal(res.codigo, 403);
}));

test('so-admin: admin desativado ou inexistente é barrado', silenciar(async () => {
  usuarioNoBanco = { id: 1, perfil: 'admin', ativo: 0 };
  assert.equal((await executar({ id: 1, perfil: 'admin' })).passou, false);
  usuarioNoBanco = null;
  assert.equal((await executar({ id: 1, perfil: 'admin' })).passou, false);
}));

test('so-admin: sem usuário no pedido é barrado', silenciar(async () => {
  assert.equal((await executar(undefined)).passou, false);
}));

test('montarAtualizacao usa só colunas permitidas e converte boolean', () => {
  const r = montarAtualizacao(
    { nome: 'X', ativo: false, perfil: 'admin', '1=1; --': 'x' },
    ['nome', 'ativo', 'capacidade']
  );
  assert.equal(r.set, 'nome = ?, ativo = ?');
  assert.deepEqual(r.valores, ['X', 0]);
});

test('transições de status do agendamento', () => {
  assert.equal(transicaoPermitida('agendado', 'checkin'), true);
  assert.equal(transicaoPermitida('agendado', 'cancelado'), true);
  assert.equal(transicaoPermitida('checkin', 'concluido'), true);
  assert.equal(transicaoPermitida('cancelado', 'agendado'), false);
  assert.equal(transicaoPermitida('concluido', 'cancelado'), false);
  assert.equal(transicaoPermitida('inexistente', 'checkin'), false);
});

test('admin.routes: auth e soAdmin vêm antes de qualquer rota', () => {
  const codigo = fs.readFileSync(path.join(__dirname, '..', 'src', 'routes', 'admin.routes.js'), 'utf8');
  const protecao = codigo.indexOf('router.use(auth, soAdmin)');
  const primeiraRota = codigo.search(/router\.(get|post|put|delete)\(/);
  assert.ok(protecao > -1, 'falta router.use(auth, soAdmin)');
  assert.ok(protecao < primeiraRota, 'a proteção precisa vir antes da primeira rota');
});

test('app.js monta /admin pelo admin.routes', () => {
  const codigo = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  assert.match(codigo, /app\.use\('\/admin', require\('\.\/routes\/admin\.routes'\)\)/);
});

test('cadastro nunca cria admin: o INSERT fixa o perfil cliente', () => {
  const codigo = fs.readFileSync(path.join(__dirname, '..', 'src', 'models', 'usuario.model.js'), 'utf8');
  assert.match(codigo, /INSERT INTO usuarios[^`'"]*'cliente'/);
});
