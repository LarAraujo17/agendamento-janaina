// src/validators/ia.validator.js
// Duas coisas:
//  1) validar o que ENTRA nas rotas de IA (zod);
//  2) validar, em código, o que a IA DEVOLVE. A resposta do modelo nunca é confiável:
//     só usamos se for JSON válido, com serviço do catálogo, confiança entre 0 e 1 e resumo curto e limpo.

const { z } = require('zod');
const ErroIA = require('../utils/erro-ia');
const { limparTexto, detectarDadoSensivel } = require('../utils/dados-sensiveis');

// Abaixo disto (ou "indefinido", ou qualquer falha) a resposta ao cliente é "nao_entendeu".
const LIMIAR_CONFIANCA = 0.6;
const MAX_CARACTERES_PEDIDO = 400;
const MAX_CARACTERES_RESUMO = 140;

// ---------- 1) Entrada ----------

// O texto é limpo (sem caracteres de controle, sem < >) e DEPOIS medido: no máximo 400 caracteres.
const textoLimpo = (rotulo) =>
  z
    .string({ required_error: `Informe ${rotulo}.`, invalid_type_error: `${rotulo} deve ser um texto.` })
    .transform(limparTexto)
    .pipe(
      z
        .string()
        .min(1, `Informe ${rotulo}.`)
        .max(MAX_CARACTERES_PEDIDO, `Use no máximo ${MAX_CARACTERES_PEDIDO} caracteres.`)
    );

// POST /servicos/interpretar
const interpretarSchema = z.object({ texto: textoLimpo('o seu pedido') });

// POST /chat
const chatSchema = z.object({ mensagem: textoLimpo('a sua mensagem') });

// ---------- 2) Saída da IA ----------

// Aceita JSON puro (ou dentro de uma cerca ```json, que alguns modelos usam) e converte.
function extrairJson(bruto) {
  if (typeof bruto !== 'string' || bruto.trim() === '') throw new ErroIA('resposta_vazia');
  let texto = bruto.trim();
  const cerca = texto.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (cerca) texto = cerca[1];
  try {
    return JSON.parse(texto);
  } catch (_) {
    throw new ErroIA('json_invalido');
  }
}

const ehObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const ehConfianca = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;

// Valida a resposta do classificador. Devolve { servico, confianca, resumo } ou lança ErroIA.
// "codigosValidos" = códigos do catálogo que estão no banco.
function validarClassificacao(bruto, codigosValidos) {
  const obj = extrairJson(bruto);
  if (!ehObjeto(obj)) throw new ErroIA('schema_invalido');

  if (typeof obj.servico !== 'string') throw new ErroIA('schema_invalido');
  if (obj.servico !== 'indefinido' && !codigosValidos.includes(obj.servico)) {
    throw new ErroIA('servico_fora_do_catalogo');
  }

  if (!ehConfianca(obj.confianca)) throw new ErroIA('confianca_invalida');

  if (typeof obj.resumo !== 'string') throw new ErroIA('schema_invalido');
  const resumo = limparTexto(obj.resumo);
  if (resumo.length > MAX_CARACTERES_RESUMO) throw new ErroIA('resumo_invalido');
  if (/https?:\/\/|www\./i.test(resumo) || detectarDadoSensivel(resumo)) throw new ErroIA('resumo_invalido');

  return { servico: obj.servico, confianca: obj.confianca, resumo };
}

// Valida a escolha do chat: { resposta_id: número | null, confianca }.
// "idsValidos" = ids das respostas oficiais ativas.
function validarEscolhaChat(bruto, idsValidos) {
  const obj = extrairJson(bruto);
  if (!ehObjeto(obj)) throw new ErroIA('schema_invalido');

  if (obj.resposta_id !== null && !Number.isInteger(obj.resposta_id)) throw new ErroIA('schema_invalido');
  if (obj.resposta_id !== null && !idsValidos.includes(obj.resposta_id)) throw new ErroIA('resposta_fora_da_base');

  if (!ehConfianca(obj.confianca)) throw new ErroIA('confianca_invalida');

  return { respostaId: obj.resposta_id, confianca: obj.confianca };
}

module.exports = {
  LIMIAR_CONFIANCA,
  MAX_CARACTERES_PEDIDO,
  interpretarSchema,
  chatSchema,
  validarClassificacao,
  validarEscolhaChat,
};
