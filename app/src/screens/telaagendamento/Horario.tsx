import React, { useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { Text } from '../../components/Txt'
import { useNav } from '../../navigation'
import { useBooking, useFalha } from '../../booking'
import { api, type Horario as HorarioApi } from '../../services/api'
import { colors } from '../../theme'
import { Button, Card, Icon, Notice, Screen, StateView, TextLink } from '../../components/ui'
import { AI, H3, Skeleton } from '../../components/extra'
import { DATA_LIMITE, deISO, mesEAno, paraISO, primeiroDiaUtil, semanasDoMes } from '../../utils/datas'

// 23 - Agendamento / Horário (GET /horarios?agenciaId=&data=)
// O reagendamento (HorarioView acima) continua com dados de exemplo: ele é da seção "Meus agendamentos".
export default function Horario() {
  const { go } = useNav()
  const { agencia, data, horario, set } = useBooking()
  const falha = useFalha()
  const [dia, setDia] = useState<string>(() => data ?? primeiroDiaUtil())
  const [visivel, setVisivel] = useState(() => { const d = deISO(dia); return { ano: d.getFullYear(), mes: d.getMonth() } })
  const [lista, setLista] = useState<HorarioApi[] | null>(null)
  const [escolhidoId, setEscolhidoId] = useState<number | null>(horario?.id ?? null)

  const hoje = new Date()
  const limite = deISO(DATA_LIMITE)
  const naoVoltar = visivel.ano === hoje.getFullYear() && visivel.mes === hoje.getMonth()
  const naoAvancar = visivel.ano === limite.getFullYear() && visivel.mes === limite.getMonth()

  function mudarMes(delta: number) {
    const d = new Date(visivel.ano, visivel.mes + delta, 1)
    setVisivel({ ano: d.getFullYear(), mes: d.getMonth() })
  }

  useEffect(() => {
    if (!agencia) return
    let ativo = true
    setLista(null)
    api.horarios(agencia.id, dia)
      .then(l => { if (ativo) setLista(l) })
      .catch(e => { if (ativo) falha(e, 'schedule') })
    return () => { ativo = false }
  }, [agencia, dia])

  if (!agencia) {
    return (
      <Screen title="Horário" subtitle="Escolha o dia e o horário" step={3}>
        <StateView icon="business-outline" heading="Escolha uma agência primeiro"
          body="Para ver os horários, precisamos saber onde você quer ser atendido."
          primary="Escolher agência" onPrimary={() => go('agency')} />
      </Screen>
    )
  }

  const escolhido = lista?.find(h => h.id === escolhidoId) ?? null

  function continuar() {
    if (!escolhido) return
    set({ data: dia, horario: escolhido })
    go('review')
  }

  return (
    <Screen title="Horário" subtitle="Escolha o dia e o horário" step={3}>
      <Card style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon name="business-outline" />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '700', color: colors.ink }}>{agencia.nome}</Text>
          <Text style={{ color: colors.muted, fontSize: 13 }}>{agencia.endereco} · {agencia.cidade}-{agencia.uf}</Text>
        </View>
        <Pressable onPress={() => go('agency')}><Text style={{ color: colors.navy, fontWeight: '600' }}>Alterar</Text></Pressable>
      </Card>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable onPress={() => mudarMes(-1)} disabled={naoVoltar} accessibilityLabel="Mês anterior" style={{ padding: 8, opacity: naoVoltar ? 0.3 : 1 }}>
          <Icon name="chevron-back" />
        </Pressable>
        <Text style={{ fontSize: 20, fontWeight: '700', color: colors.ink }}>{mesEAno(paraISO(new Date(visivel.ano, visivel.mes, 1)))}</Text>
        <Pressable onPress={() => mudarMes(1)} disabled={naoAvancar} accessibilityLabel="Próximo mês" style={{ padding: 8, opacity: naoAvancar ? 0.3 : 1 }}>
          <Icon name="chevron-forward" />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((l, i) => (
          <Text key={i} style={{ flex: 1, textAlign: 'center', color: colors.muted, fontSize: 12 }}>{l}</Text>
        ))}
      </View>
      {semanasDoMes(visivel.ano, visivel.mes).map((semana, i) => (
        <View key={i} style={{ flexDirection: 'row' }}>
          {semana.map((c, j) => c === null ? <View key={j} style={{ flex: 1, height: 44 }} /> : (
            <Pressable key={j} disabled={!c.habilitado} onPress={() => { setDia(c.iso); setEscolhidoId(null) }}
              accessibilityRole="button" style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: c.iso === dia ? colors.navy : 'transparent' }}>
                <Text style={{ fontWeight: '600', opacity: c.habilitado ? 1 : 0.35, color: c.iso === dia ? colors.white : colors.ink }}>{c.numero}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      ))}
      <Notice icon="calendar-outline">Agendamentos abertos até 30 de junho de 2027.</Notice>

      <H3>Horários disponíveis</H3>
      {lista === null ? <Skeleton linhas={2} altura={48} /> : lista.length === 0 ? (
        <Notice icon="time-outline">Não há horários livres neste dia. Escolha outro dia acima.</Notice>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {lista.map(h => {
            const ativo = h.id === escolhidoId
            return (
              <Pressable key={h.id} onPress={() => setEscolhidoId(h.id)} accessibilityRole="button" accessibilityState={{ selected: ativo }}
                style={{ width: '30%', paddingVertical: 12, borderRadius: 10, alignItems: 'center', backgroundColor: ativo ? colors.navy : colors.white, borderWidth: 1, borderColor: ativo ? colors.navy : colors.border }}>
                <Text style={{ fontWeight: '600', color: ativo ? colors.white : colors.ink }}>{h.hora}</Text>
              </Pressable>
            )
          })}
        </View>
      )}
      <Button disabled={!escolhido} onPress={continuar}>Continuar</Button>
    </Screen>
  )
}