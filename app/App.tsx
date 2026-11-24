import React from 'react'
import { View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { AcessibilidadeProvider, useAcessibilidade } from './src/acessibilidade'
import { SessaoProvider } from './src/sessao'
import { NavProvider, useNav } from './src/navigation'
import { BookingProvider } from './src/booking'
import { Router } from './src/screens'
import { BottomNav } from './src/components/extra'
import { Toast } from './src/components/ui'

function Shell() {
  const { screen } = useNav()
  const { temaId, escuro } = useAcessibilidade()
  return (
    <View style={{ flex: 1 }}>
      <StatusBar style={escuro ? 'light' : 'dark'} />
      {/* A "key" faz o app redesenhar quando o tema muda, para todas as telas pegarem as cores novas. */}
      <View key={temaId} style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>
          <Router screen={screen} />
        </View>
        <BottomNav />
        <Toast />
      </View>
    </View>
  )
}

export default function App() {
  return (
    <AcessibilidadeProvider>
      <SessaoProvider>
        <NavProvider>
          <BookingProvider>
            <Shell />
          </BookingProvider>
        </NavProvider>
      </SessaoProvider>
    </AcessibilidadeProvider>
  )
}
