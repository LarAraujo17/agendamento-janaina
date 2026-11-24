import React, { useEffect, useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import { Text } from '../../components/Txt'
import { useNav } from '../../navigation'
import { useBooking, useFalha } from '../../booking'
import { api, type Agencia as AgenciaApi } from '../../services/api'
import { colors } from '../../theme'
import { Field, P, Screen } from '../../components/ui'
import { AgencyCard, Skeleton } from '../../components/extra'

const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// 20 - Agendamento / Agência (GET /agencias)
export default function Agencia() {
  const { go, replace } = useNav()
  const { set } = useBooking()
  const falha = useFalha()
  const [lista, setLista] = useState<AgenciaApi[] | null>(null)
  const [busca, setBusca] = useState('')

  useEffect(() => {
    let ativo = true
    api.agencias()
      .then(l => {
        if (!ativo) return
        if (l.length === 0) replace('agency-empty')
        else setLista(l)
      })
      .catch(e => { if (ativo) falha(e, 'agency') })
    return () => { ativo = false }
  }, [])

  const filtrada = useMemo(() => {
    if (!lista) return null
    const q = semAcento(busca.trim())
    return q ? lista.filter(a => semAcento(`${a.nome} ${a.cidade} ${a.endereco}`).includes(q)) : lista
  }, [lista, busca])

  function escolher(a: AgenciaApi) {
    set({ agencia: a, data: null, horario: null })
    go('schedule')
  }

  return (
    <Screen title="Agência" subtitle="Escolha onde ser atendido" step={2}>
      <View style={{ flexDirection: 'row', backgroundColor: colors.soft, borderRadius: 12, padding: 4 }}>
        <View style={{ flex: 1, backgroundColor: colors.white, borderRadius: 9, padding: 10, alignItems: 'center' }}><Text style={{ fontWeight: '700', color: colors.navy }}>Lista</Text></View>
        <Pressable onPress={() => go('agencies')} style={{ flex: 1, padding: 10, alignItems: 'center' }}><Text style={{ color: colors.muted }}>Mapa</Text></Pressable>
      </View>
      <Field placeholder="Buscar por nome ou cidade" icon="search-outline" value={busca} onChangeText={setBusca} autoCapitalize="none" />
      {filtrada === null ? <Skeleton linhas={3} altura={110} /> : filtrada.length === 0 ? (
        <P center>Nenhuma agência encontrada para essa busca.</P>
      ) : (
        filtrada.map(a => (
          <AgencyCard key={a.id} name={a.nome} address={`${a.endereco} · ${a.cidade}-${a.uf}`}
            distance={a.distancia_km !== undefined ? `${a.distancia_km.toString().replace('.', ',')} km` : null}
            status={null} hours={null} onPress={() => escolher(a)} />
        ))
      )}
    </Screen>
  )
}
