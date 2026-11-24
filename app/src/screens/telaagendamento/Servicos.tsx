import React, { useEffect, useMemo, useState } from 'react'
import { useNav } from '../../navigation'
import { useBooking, useFalha } from '../../booking'
import { api, type Servico } from '../../services/api'
import { Card, Field, P, Row, Screen } from '../../components/ui'
import { Skeleton } from '../../components/extra'

const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// 19 - Agendamento / Lista de serviços (GET /servicos)
export default function Servicos() {
  const { go } = useNav()
  const { set } = useBooking()
  const falha = useFalha()
  const [lista, setLista] = useState<Servico[] | null>(null)
  const [busca, setBusca] = useState('')

  useEffect(() => {
    let ativo = true
    api.servicos().then(l => { if (ativo) setLista(l) }).catch(e => { if (ativo) falha(e, 'services') })
    return () => { ativo = false }
  }, [])

  const filtrada = useMemo(() => {
    if (!lista) return null
    const q = semAcento(busca.trim())
    return q ? lista.filter(s => semAcento(`${s.nome} ${s.descricao ?? ''}`).includes(q)) : lista
  }, [lista, busca])

  function escolher(s: Servico) {
    set({ servico: s, resumo: null, agencia: null, data: null, horario: null })
    go('agency')
  }

  return (
    <Screen title="Lista de serviços" subtitle="Todos os serviços" step={1}>
      <Field placeholder="Buscar serviço" icon="search-outline" value={busca} onChangeText={setBusca} autoCapitalize="none" />
      {filtrada === null ? <Skeleton linhas={4} /> : filtrada.length === 0 ? (
        <P center>Nenhum serviço encontrado para essa busca.</P>
      ) : (
        <Card>
          {filtrada.map(s => (
            <Row key={s.id} icon="document-text-outline" title={s.nome} text={s.descricao} onPress={() => escolher(s)} />
          ))}
        </Card>
      )}
    </Screen>
  )
}
