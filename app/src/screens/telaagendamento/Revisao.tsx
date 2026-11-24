import React, { useState } from 'react'
import { useNav } from '../../navigation'
import { useBooking, useFalha } from '../../booking'
import { ApiError, api } from '../../services/api'
import { dataLonga } from '../../utils/datas'
import { Button, Card, H2, Notice, Screen, StateView, Trust } from '../../components/ui'
import { Summary } from '../../components/extra'

// 25 - Agendamento / Revisão
// Confirmar = POST /agendamentos { servicoId, horarioId }. A agência vem do horário; o usuário vem do token.
export default function Revisao() {
  const { go, replace } = useNav()
  const { servico, agencia, data, horario, set } = useBooking()
  const falha = useFalha()
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  if (!servico || !agencia || !data || !horario) {
    return (
      <Screen title="Revisão" subtitle="Revise seu agendamento" step={4}>
        <StateView icon="document-text-outline" heading="Faltam informações"
          body="Para revisar, escolha o serviço, a agência e o horário."
          primary="Começar o pedido" onPrimary={() => go('request')} />
      </Screen>
    )
  }

  const confirmar = async () => {
    if (enviando) return // evita dois toques seguidos criarem dois agendamentos
    setEnviando(true)
    setErro(null)
    try {
      const agendamento = await api.criarAgendamento(servico.id, horario.id)
      set({ confirmado: agendamento })
      replace('confirmed') // replace: o "voltar" não leva de novo à revisão
    } catch (e) {
      if (e instanceof ApiError && (e.tipo === 'regra' || e.tipo === 'limite')) setErro(e.message) // ex.: "Este horário não tem mais vagas."
      else falha(e, 'review')
      setEnviando(false)
    }
  }

  return (
    <Screen title="Revisão" subtitle="Revise seu agendamento" step={4}>
      <H2>Está tudo certo?</H2>
      <Card>
        <Summary icon="calendar-outline" label="Data e horário" value={`${dataLonga(data)} · ${horario.hora}`} onChange={() => go('schedule')} />
        <Summary icon="business-outline" label="Agência" value={`${agencia.nome} · ${agencia.cidade}-${agencia.uf}`} onChange={() => go('agency')} />
        <Summary icon="chatbubble-ellipses-outline" label="Motivo" value={`${servico.nome} · cerca de ${servico.tempo_estimado} min`} onChange={() => go('request')} />
      </Card>
      <Notice icon="time-outline">Chegue com 10 minutos de antecedência. Você poderá fazer check-in pelo aplicativo.</Notice>
      {erro ? <Notice icon="alert-circle-outline" tone="error">{erro}</Notice> : null}
      <Trust />
      <Button disabled={enviando} onPress={confirmar}>{enviando ? 'Confirmando...' : 'Confirmar agendamento'}</Button>
    </Screen>
  )
}
