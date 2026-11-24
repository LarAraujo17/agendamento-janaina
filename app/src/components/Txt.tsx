import React, { createContext, useContext } from 'react'
import {
  StyleSheet, Text as RNText, TextInput as RNTextInput,
  type TextInputProps, type TextProps,
} from 'react-native'
import { useAcessibilidade } from '../acessibilidade'

// Text e TextInput do app: iguais aos do React Native, mas respeitam o "tamanho da letra"
// escolhido em Perfil > Acessibilidade. Todas as telas importam daqui, nunca de 'react-native'.

const dentroDeTexto = createContext(false)

function escalar(valor: number | undefined, escala: number) {
  return valor === undefined ? undefined : Math.round(valor * escala * 10) / 10
}

export function Text({ style, ...resto }: TextProps) {
  const { escala } = useAcessibilidade()
  const aninhado = useContext(dentroDeTexto)
  let final = style
  if (escala !== 1) {
    const plano = StyleSheet.flatten(style) ?? {}
    // Texto sem fontSize usa o padrão (14). Se estiver dentro de outro Text, herda o tamanho do pai (que já é escalado).
    const base = plano.fontSize ?? (aninhado ? undefined : 14)
    final = { ...plano, fontSize: escalar(base, escala), lineHeight: escalar(plano.lineHeight, escala) }
  }
  return (
    <dentroDeTexto.Provider value>
      <RNText {...resto} style={final} />
    </dentroDeTexto.Provider>
  )
}

export function TextInput({ style, ...resto }: TextInputProps) {
  const { escala } = useAcessibilidade()
  let final = style
  if (escala !== 1) {
    const plano = StyleSheet.flatten(style) ?? {}
    if (plano.fontSize !== undefined) final = { ...plano, fontSize: escalar(plano.fontSize, escala) }
  }
  return <RNTextInput {...resto} style={final} />
}
