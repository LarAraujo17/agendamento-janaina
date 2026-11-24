import React from 'react'
import { useNav } from '../../navigation'
import { Screen, StateView } from '../../components/ui'
import { api } from '../../services/api'
import { useBooking } from '../../booking'
import { useSessao } from '../../sessao'

// 50 - Perfil / Sair
export default function Sair() {
  const { go } = useNav()
  const { limpar } = useSessao()
  const { reset } = useBooking()

  // Apaga o token do aparelho e esquece quem estava logado (inclusive um agendamento em andamento).
  async function sair() {
    await api.sair()
    limpar()
    reset()
    go('login')
  }

  return (
    <Screen title="Sair da conta">
      <StateView icon="lock-closed-outline" heading="Deseja sair agora?"
        body="Você precisará entrar novamente para ver seus agendamentos e dados."
        primary="Sim, sair" onPrimary={sair}
        secondary="Continuar conectado" onSecondary={() => go('profile')} />
    </Screen>
  )
}
