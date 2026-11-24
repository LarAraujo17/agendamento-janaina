import React, { useState } from 'react'
import { View } from 'react-native'
import { useNav } from '../../navigation'
import { useBooking } from '../../booking'
import { colors } from '../../theme'
import { Button, Field, H2, Icon, Notice, P, Screen } from '../../components/ui'

// 18 - Agendamento / IA não entendeu
// Chega aqui quando a API responde "nao_entendeu" (confiança baixa, falha da IA) ou "bloqueado" (dado sensível).
export default function IANaoEntendeu() {
  const { go } = useNav()
  const { aviso, set } = useBooking()
  const [detalhes, setDetalhes] = useState('')
  const [erro, setErro] = useState<string | null>(null)

  function tentarDeNovo() {
    if (!detalhes.trim()) { setErro('Escreva um pouco mais para eu entender.'); return }
    setErro(null)
    set({ texto: detalhes.trim(), aviso: null })
    go('ai-loading')
  }

  return (
    <Screen title="IA não entendeu" subtitle="Vamos tentar de outro jeito" step={1}>
      <View style={{ alignItems: 'center', gap: 10 }}>
        <View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="chatbubble-ellipses-outline" size={32} />
        </View>
        <H2>Não consegui entender bem</H2>
        <P center>{aviso ?? 'Conte um pouco mais. Por exemplo: “quero trocar meu telefone cadastrado”.'}</P>
      </View>
      <Field label="Dê mais detalhes" placeholder="Escreva aqui..." value={detalhes} onChangeText={setDetalhes} maxLength={400} autoCapitalize="sentences" />
      {erro ? <Notice icon="alert-circle-outline" tone="error">{erro}</Notice> : null}
      <Button onPress={tentarDeNovo}>Tentar novamente</Button>
      <Button variant="secondary" onPress={() => go('services')}>Escolher na lista de serviços</Button>
    </Screen>
  )
}
