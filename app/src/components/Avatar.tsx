import React from 'react'
import { Image, Text, View } from 'react-native'
import { colors } from '../theme'
import { iniciais, useSessao } from '../sessao'

// Foto de perfil redonda. Sem foto, mostra as iniciais do nome de quem está logado.
// (As iniciais usam o Text do React Native, sem escala, para não estourar o círculo.)
export function Avatar({ tamanho = 64 }: { tamanho?: number }) {
  const { usuario } = useSessao()
  const base = { width: tamanho, height: tamanho, borderRadius: tamanho / 2 }
  if (usuario?.foto) {
    return <Image source={{ uri: usuario.foto }} style={[base, { backgroundColor: colors.soft }]} accessibilityLabel="Sua foto de perfil" />
  }
  return (
    <View style={[base, { backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' }]} accessibilityLabel="Foto de perfil não definida">
      <Text style={{ color: colors.yellow, fontWeight: '800', fontSize: tamanho * 0.34 }}>{iniciais(usuario?.nome)}</Text>
    </View>
  )
}
