// scripts/testar-ia.js
// Faz UMA chamada de teste à IA usando o mesmo código do servidor (prompt + chamada + validação em código).
// Não precisa de banco: usa o catálogo do sql/seed.sql. Serve para:
//   - conferir se a chave e o modelo do .env funcionam, ANTES da apresentação;
//   - ver o JSON bruto que o modelo devolveu e o resultado depois da validação;
//   - medir os tokens reais (a linha "[ia] uso: ..." alimenta o cálculo em docs/custo-ia.md).
//
// Uso:   npm run ia:teste                       (usa a frase de exemplo)
//        npm run ia:teste -- "esqueci minha senha do app"
// Precisa de IA_MODO=real no .env. Em modo mock, ele avisa que a resposta é SIMULADA.

require('dotenv').config();

const iaService = require('../src/services/ia.service');
const { validarClassificacao, LIMIAR_CONFIANCA } = require('../src/validators/ia.validator');
const { detectarDadoSensivel } = require('../src/utils/dados-sensiveis');

// Mesmo catálogo do sql/seed.sql.
const CATALOGO = [
  { id: 1, codigo: 'atualizacao_cadastral', nome: 'Atualização cadastral', descricao: 'Atualizar dados pessoais, endereço e contatos.' },
  { id: 2, codigo: 'senhas_acessos', nome: 'Senhas e acessos', descricao: 'Ajuda com senhas, acessos e cadastro de dispositivos.' },
  { id: 3, codigo: 'abertura_conta', nome: 'Abertura de conta', descricao: 'Abrir uma conta nova.' },
  { id: 4, codigo: 'emprestimos_financiamento', nome: 'Empréstimos e financiamento', descricao: 'Conversar sobre crédito, empréstimo e financiamento.' },
];

const texto = process.argv.slice(2).join(' ').trim() || 'Mudei de casa e preciso atualizar meu endereço no cadastro.';

async function main() {
  const problemas = iaService.validarConfiguracaoIA();
  if (problemas.length > 0) {
    problemas.forEach((p) => console.error(`[config] ${p}`));
    process.exit(1);
  }

  const modo = iaService.modo();
  console.log(`Modo da IA: ${modo}${modo === 'mock' ? '  (RESPOSTA SIMULADA: nenhum provedor será chamado)' : `  (${process.env.IA_PROVEDOR} / ${process.env.IA_MODELO})`}`);
  console.log(`Pedido: "${texto}"\n`);

  if (detectarDadoSensivel(texto)) {
    console.log('Bloqueado: o pedido tem dado sensível e nunca iria à IA.');
    return;
  }

  let bruto;
  try {
    bruto = await iaService.classificarPedido({ texto, catalogo: CATALOGO });
  } catch (erro) {
    console.error(`Falha ao chamar a IA: ${erro.codigo || erro.message}`);
    process.exit(1);
  }
  console.log('Resposta BRUTA do modelo:\n' + bruto + '\n');

  try {
    const v = validarClassificacao(bruto, CATALOGO.map((s) => s.codigo));
    const aceita = v.servico !== 'indefinido' && v.confianca >= LIMIAR_CONFIANCA;
    console.log('Depois da validação em código:', v);
    console.log(aceita ? '=> o app mostraria este serviço como sugestão.' : `=> viraria "nao_entendeu" (indefinido ou confiança < ${LIMIAR_CONFIANCA}).`);
  } catch (erro) {
    console.log(`Validação RECUSOU a resposta (${erro.codigo}) => o app mostraria "nao_entendeu".`);
  }
}

main();
