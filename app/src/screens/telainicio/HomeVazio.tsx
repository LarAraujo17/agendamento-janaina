import React from 'react'
import { View } from 'react-native'
import { Text } from '../../components/Txt'
import { useNav } from '../../navigation'
import { colors } from '../../theme'
import { primeiroNome, saudacao, useSessao } from '../../sessao'
import { Screen, StateView } from '../../components/ui'

// 14 - Início / Estado vazio
export default function HomeVazio() {
  const { go } = useNav()
  const { usuario } = useSessao()
  return (
    <Screen title="Início">
      <View>
        <Text style={{ color: colors.muted }}>{saudacao()}</Text>
        <Text style={{ fontSize: 28, fontWeight: '800', color: colors.ink }}>{primeiroNome(usuario?.nome)}</Text>
      </View>
      <StateView icon="calendar-outline" heading="Sua agenda está livre"
        body="Quando precisar ir a uma agência, agende por aqui e evite filas."
        primary="Agendar atendimento" onPrimary={() => go('request')} />
    </Screen>
  )
}
