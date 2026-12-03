import React, { useEffect, useState } from 'react'
import { View } from 'react-native'
import { useNav } from '../../navigation'
import { useBooking, useFalha } from '../../booking'
import { api } from '../../services/api'
import { colors } from '../../theme'
import { Button, H2, Icon, Notice, P, Screen } from '../../components/ui'
import { AI } from '../../components/extra'

// 17 - Agendamento / IA analisando
// Chama POST /servicos/interpretar. A IA só SUGERE: a pessoa confirma antes de seguir.
export default function IAAnalisando() {
  const { go, replace } = useNav()
  const { texto, servico, resumo, iaModo, set } = useBooking()
  const falha = useFalha()
  const [pronto, setPronto] = useState(false)

  useEffect(() => {
    if (!texto.trim()) { replace('request'); return }
    let ativo = true // se a pessoa sair da tela, ignoramos a resposta que chegar depois
    api.interpretar(texto)
      .then(r => {
        if (!ativo) return
        if (r.status === 'ok') {
          set({ servico: r.servico, resumo: r.resumo, aviso: null, iaModo: r.ia_modo ?? null })
          setPronto(true)
          return
        }
        if (r.status === 'bloqueado') {
          // Tinha dado sensível: não guardamos o texto no app.
          set({ aviso: r.aviso, texto: '', servico: null, resumo: null, iaModo: r.ia_modo ?? null })
        } else {
          set({ aviso: r.mensagem, servico: null, resumo: null, iaModo: r.ia_modo ?? null })
        }
        replace('ai-failed')
      })
      .catch(e => { if (ativo) falha(e, 'ai-loading') })
    return () => { ativo = false }
  }, [])

  if (pronto && servico) {
    return (
      <Screen title="Entendi seu pedido" subtitle="Confirme se é isso" step={1}>
        <View style={{ alignItems: 'center', gap: 12, paddingTop: 8 }}>
          <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="sparkles-outline" size={34} color={colors.onYellow} />
          </View>
          <H2>{servico.nome}</H2>
          <P center>Esse atendimento leva cerca de {servico.tempo_estimado} minutos.</P>
        </View>
        {resumo ? <AI title="Eu entendi assim:" text={resumo} /> : null}
        {iaModo === 'mock' ? (
          <Notice icon="information-circle-outline">
            Modo demonstração: esta sugestão foi simulada pelo servidor com regras simples, não por um modelo de IA.
          </Notice>
        ) : null}
        <Button onPress={() => go('agency')}>Está certo, continuar</Button>
        <Button variant="secondary" onPress={() => go('services')}>Não é isso, escolher na lista</Button>
      </Screen>
    )
  }

  return (
    <Screen title="IA analisando" subtitle="Entendendo seu pedido" step={1}>
      <View style={{ alignItems: 'center', gap: 12, paddingTop: 16 }}>
        <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="sparkles-outline" size={34} color={colors.onYellow} />
        </View>
        <H2>Só um instante...</H2>
        <P center>A Janaína está encontrando o atendimento mais adequado para você.</P>
      </View>
      {[1, 2, 3].map(i => <View key={i} style={{ height: 52, borderRadius: 12, backgroundColor: colors.border, opacity: 1 - i * 0.2 }} />)}
    </Screen>
  )
}
