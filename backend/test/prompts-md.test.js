// test/prompts-md.test.js
// Garante que a pasta prompts/ (o que o avaliador lê) é IGUAL ao prompt que o servidor envia.
// Se alguém mudar o prompt no código e esquecer o .md (ou o contrário), este teste falha.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { montarPromptClassificador } = require('../src/prompts/classificador');
const { montarPromptChat } = require('../src/prompts/chat');

const PASTA = path.join(__dirname, '..', '..', 'prompts');

// Pega o primeiro bloco ```text ... ``` que vem depois do título "Prompt completo".
function blocoDoPrompt(arquivo) {
  const md = fs.readFileSync(path.join(PASTA, arquivo), 'utf8');
  const depois = md.slice(md.indexOf('## Prompt completo'));
  const m = depois.match(/```text\n([\s\S]*?)\n```/);
  assert.ok(m, `${arquivo}: bloco do prompt não encontrado`);
  return m[1];
}

// Mesmos dados do sql/seed.sql e do sql/seed_respostas.sql.
const CATALOGO = [
  { codigo: 'atualizacao_cadastral', nome: 'Atualização cadastral', descricao: 'Atualizar dados pessoais, endereço e contatos.' },
  { codigo: 'senhas_acessos', nome: 'Senhas e acessos', descricao: 'Ajuda com senhas, acessos e cadastro de dispositivos.' },
  { codigo: 'abertura_conta', nome: 'Abertura de conta', descricao: 'Abrir uma conta nova.' },
  { codigo: 'emprestimos_financiamento', nome: 'Empréstimos e financiamento', descricao: 'Conversar sobre crédito, empréstimo e financiamento.' },
];
const PERGUNTAS = [
  'Como agendo um atendimento?', 'Como cancelo um agendamento?', 'Como reagendo um atendimento?', 'Como faço o check-in?',
  'Quais documentos devo levar?', 'Quanto tempo demora o atendimento?', 'O assistente pede minha senha ou código?', 'Como falo com um atendente?',
].map((pergunta, i) => ({ id: i + 1, pergunta }));

test('prompts/classificacao.md é idêntico ao prompt do código', () => {
  assert.equal(blocoDoPrompt('classificacao.md'), montarPromptClassificador(CATALOGO, 'x').system);
});

test('prompts/chat.md é idêntico ao prompt do código', () => {
  assert.equal(blocoDoPrompt('chat.md'), montarPromptChat(PERGUNTAS, 'x').system);
});
