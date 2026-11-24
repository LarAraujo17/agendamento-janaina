import React from 'react'
import { useNav } from '../../navigation'
import { useBooking } from '../../booking'
import { Screen, StateView } from '../../components/ui'

// 60 - Global / Erro genérico
// Aparece em erro 5xx da API. A "referência" é o código curto que o servidor registra no log.
export default function ErroGenerico() {
  const { replace } = useNav()
  const { retryTo, referencia, set } = useBooking()
  const corpo = 'Tivemos um problema inesperado. Tente novamente em instantes.'
  return (
    <Screen title="Erro genérico" subtitle="Algo deu errado">
      <StateView icon="alert-circle-outline" heading="Não foi possível continuar"
        body={referencia ? `${corpo}\n\nSe o problema continuar, informe o código ${referencia} ao suporte.` : corpo}
        primary="Tentar novamente" onPrimary={() => { set({ retryTo: null, referencia: null }); replace(retryTo ?? 'home') }}
        secondary="Ir para o início" onSecondary={() => { set({ retryTo: null, referencia: null }); replace('home') }} />
    </Screen>
  )
}
