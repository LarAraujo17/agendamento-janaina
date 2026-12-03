// src/controllers/ia.controller.js
// Rotas de IA. REGRAS:
//  - o usuário vem do token (req.usuario), nunca do corpo;
//  - dado sensível é barrado ANTES de chegar à IA;
//  - a resposta da IA é validada em código; qualquer falha vira "nao_entendeu" (ou "sem_resposta" no chat);
//  - o tempo estimado vem da tabela servicos, nunca da IA;
//  - a IA SÓ SUGERE: nenhum código deste arquivo cria, altera ou cancela agendamento;
//  - toda resposta traz "ia_modo" ("mock" ou "real"): o app usa isso para avisar quando a resposta é SIMULADA.

const servicoModel = require('../models/servico.model');
const iaModel = require('../models/ia.model');
const iaService = require('../services/ia.service');
const ErroIA = require('../utils/erro-ia');
const { detectarDadoSensivel } = require('../utils/dados-sensiveis');
const { LIMIAR_CONFIANCA, validarClassificacao, validarEscolhaChat } = require('../validators/ia.validator');

const AVISO_SEGURANCA =
  'Por segurança, não envie CPF, dados de cartão, senhas, tokens ou códigos. ' +
  'Conte só o que você precisa resolver. Exemplo: "quero atualizar meu endereço".';

const MENSAGEM_NAO_ENTENDEU =
  'Não consegui entender o que você precisa. Escolha o serviço na lista ou descreva de outro jeito.';

const MENSAGEM_SEM_RESPOSTA =
  'Não encontrei uma resposta oficial para isso. Posso encaminhar você a um atendente.';

// Campo que acompanha toda resposta de IA. "mock" = resposta simulada (sem provedor); "real" = veio do modelo.
const meta = () => ({ ia_modo: iaService.modo() });

// O registro de uso nunca pode derrubar a resposta ao cliente: se falhar, só vai para o log do servidor.
async function registrarSeguro(funcao, dados) {
  try {
    await funcao(dados);
  } catch (erro) {
    console.error('[ia] falha ao registrar uso:', erro.message);
  }
}

// Código curto e seguro da falha (para o logs_ia).
const codigoDaFalha = (erro) => (erro instanceof ErroIA ? erro.codigo : 'erro_inesperado');

// POST /servicos/interpretar   corpo: { texto }
async function interpretar(req, res, next) {
  try {
    const usuarioId = req.usuario.id;
    const texto = req.body.texto; // já limpo e com no máximo 400 caracteres

    // 1) Dado sensível: NÃO vai à IA, NÃO é guardado.
    if (detectarDadoSensivel(texto)) {
      await registrarSeguro(iaModel.registrarPedido, {
        usuarioId, texto: null, servicoSugerido: null, confianca: null, status: 'bloqueado',
      });
      await registrarSeguro(iaModel.registrarLog, { usuarioId, rota: 'interpretar', resultado: 'bloqueado' });
      return res.json({ status: 'bloqueado', aviso: AVISO_SEGURANCA, ...meta() });
    }

    // 2) Pergunta à IA (ou ao modo mock) e valida a resposta.
    const catalogo = await servicoModel.listarAtivos();
    let classificacao = null;
    let falha = null;

    try {
      const bruto = await iaService.classificarPedido({ texto, catalogo });
      classificacao = validarClassificacao(bruto, catalogo.map((s) => s.codigo));
    } catch (erro) {
      falha = codigoDaFalha(erro);
      if (falha === 'erro_inesperado') console.error('[ia] erro inesperado:', erro.message);
    }

    // 3) "indefinido", confiança baixa ou qualquer falha -> nao_entendeu.
    const servico =
      classificacao && classificacao.servico !== 'indefinido' && classificacao.confianca >= LIMIAR_CONFIANCA
        ? catalogo.find((s) => s.codigo === classificacao.servico)
        : null;

    if (!servico) {
      await registrarSeguro(iaModel.registrarPedido, {
        usuarioId,
        texto,
        servicoSugerido: null,
        confianca: classificacao ? classificacao.confianca : null,
        status: 'nao_entendeu',
      });
      await registrarSeguro(iaModel.registrarLog, { usuarioId, rota: 'interpretar', resultado: 'nao_entendeu', falha });
      return res.json({ status: 'nao_entendeu', mensagem: MENSAGEM_NAO_ENTENDEU, ...meta() });
    }

    // 4) Sugestão válida. O tempo estimado vem do banco (catálogo), não da IA.
    await registrarSeguro(iaModel.registrarPedido, {
      usuarioId, texto, servicoSugerido: servico.codigo, confianca: classificacao.confianca, status: 'ok',
    });
    await registrarSeguro(iaModel.registrarLog, { usuarioId, rota: 'interpretar', resultado: 'ok' });

    return res.json({
      status: 'ok',
      servico: { id: servico.id, codigo: servico.codigo, nome: servico.nome, tempo_estimado: servico.tempo_estimado },
      confianca: classificacao.confianca,
      resumo: classificacao.resumo,
      ...meta(),
    });
  } catch (erro) {
    return next(erro);
  }
}

// POST /chat   corpo: { mensagem }
// A IA só escolhe QUAL resposta oficial serve; o texto entregue sempre vem da tabela respostas_oficiais.
async function chat(req, res, next) {
  try {
    const usuarioId = req.usuario.id;
    const mensagem = req.body.mensagem;

    if (detectarDadoSensivel(mensagem)) {
      await registrarSeguro(iaModel.registrarLog, { usuarioId, rota: 'chat', resultado: 'bloqueado' });
      return res.json({ status: 'bloqueado', aviso: AVISO_SEGURANCA, oferecer_atendente: false, ...meta() });
    }

    const respostas = await iaModel.listarRespostasOficiais();
    let escolha = null;
    let falha = null;

    if (respostas.length > 0) {
      try {
        const bruto = await iaService.escolherRespostaChat({ mensagem, respostas });
        escolha = validarEscolhaChat(bruto, respostas.map((r) => r.id));
      } catch (erro) {
        falha = codigoDaFalha(erro);
        if (falha === 'erro_inesperado') console.error('[ia] erro inesperado:', erro.message);
      }
    }

    const oficial =
      escolha && escolha.respostaId !== null && escolha.confianca >= LIMIAR_CONFIANCA
        ? respostas.find((r) => r.id === escolha.respostaId)
        : null;

    // Não soube responder: oferece o atendente humano.
    if (!oficial) {
      await registrarSeguro(iaModel.registrarLog, { usuarioId, rota: 'chat', resultado: 'sem_resposta', falha });
      return res.json({ status: 'sem_resposta', resposta: MENSAGEM_SEM_RESPOSTA, oferecer_atendente: true, ...meta() });
    }

    await registrarSeguro(iaModel.registrarLog, { usuarioId, rota: 'chat', resultado: 'ok' });
    return res.json({ status: 'ok', resposta: oficial.resposta, oferecer_atendente: false, ...meta() });
  } catch (erro) {
    return next(erro);
  }
}

module.exports = { interpretar, chat };
