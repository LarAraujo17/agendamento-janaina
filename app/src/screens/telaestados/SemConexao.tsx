import React from 'react'
import { useNav } from '../../navigation'
import { useBooking } from '../../booking'
import { Screen, StateView } from '../../components/ui'

// 59 - Global / Sem conexão
// "Tentar novamente" volta para a tela que falhou (guardada em retryTo) e ela refaz a chamada.
export default function SemConexao() {
  const { replace, back } = useNav()
  const { retryTo, set } = useBooking()
  return (
    <Screen title="Sem conexão">
      <StateView icon="cloud-offline-outline" heading="Você está sem internet"
        body="Verifique sua conexão e tente novamente. Seus dados continuam protegidos."
        primary="Tentar novamente" onPrimary={() => { set({ retryTo: null }); replace(retryTo ?? 'home') }}
        secondary="Voltar" onSecondary={back} />
    </Screen>
  )
}
