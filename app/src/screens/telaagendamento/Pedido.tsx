import React from 'react'
import { View } from 'react-native'
import { Text, TextInput } from '../../components/Txt'
import { useNav } from '../../navigation'
import { useBooking } from '../../booking'
import { colors } from '../../theme'
import { Button, H2, Notice, P, Screen, TextLink } from '../../components/ui'

const MAX = 400 // o back-end também recusa mais que 400 caracteres

// 16 - Agendamento / Pedido
export default function Pedido() {
  const { go, notify } = useNav()
  const { texto, set } = useBooking()
  return (
    <Screen title="Pedido" subtitle="Conte com suas palavras" step={1}>
      <H2>O que você precisa resolver?</H2>
      <P>Escreva como se estivesse falando com uma pessoa. A Janaína encontra o serviço certo.</P>
      <View style={{ backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 12 }}>
        <TextInput multiline maxLength={MAX} value={texto} onChangeText={t => set({ texto: t })}
          placeholder="Ex.: preciso atualizar meu endereço e telefone na conta." placeholderTextColor="#9AA3BD"
          style={{ minHeight: 90, fontSize: 16, color: colors.ink, textAlignVertical: 'top' }} />
        <Text style={{ alignSelf: 'flex-end', fontSize: 12, color: colors.muted }}>{texto.length}/{MAX}</Text>
      </View>
      <Notice>Não envie CPF, dados de cartão, senhas ou códigos. Conte só o que você precisa resolver.</Notice>
      <Button variant="secondary" icon="mic-outline" onPress={() => notify('Gravação de voz iniciada')}>Falar em vez de digitar</Button>
      <Button disabled={!texto.trim()} onPress={() => go('ai-loading')}>Continuar</Button>
      <TextLink onPress={() => go('services')}>Prefiro escolher em uma lista</TextLink>
    </Screen>
  )
}
