// test/perfil.test.js
// Testes sem banco: gerador de agência/conta e validação da foto.

const test = require('node:test');
const assert = require('node:assert/strict');
const { gerarAgencia, gerarConta, digitoConta } = require('../src/utils/conta-bancaria');
const { fotoSchema } = require('../src/validators/perfil.validator');

test('agência tem 4 dígitos', () => {
  for (let i = 0; i < 200; i += 1) assert.match(gerarAgencia(), /^[1-9]\d{3}$/);
});

test('conta tem 5 dígitos, hífen e dígito verificador correto', () => {
  for (let i = 0; i < 200; i += 1) {
    const conta = gerarConta();
    assert.match(conta, /^\d{5}-[0-9X]$/);
    const [base, dv] = conta.split('-');
    assert.equal(digitoConta(base), dv);
  }
});

test('foto: aceita data URI de imagem e recusa o resto', () => {
  assert.ok(fotoSchema.safeParse({ foto: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==' }).success);
  assert.ok(!fotoSchema.safeParse({ foto: 'data:text/html;base64,PGgxPg==' }).success);
  assert.ok(!fotoSchema.safeParse({ foto: 'https://exemplo.com/foto.jpg' }).success);
  assert.ok(!fotoSchema.safeParse({}).success);
  assert.ok(!fotoSchema.safeParse({ foto: `data:image/png;base64,${'A'.repeat(1_500_000)}` }).success);
});
