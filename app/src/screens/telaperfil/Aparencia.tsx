import React from 'react'
import { Pressable, View } from 'react-native'
import { Text } from '../../components/Txt'
import { colors } from '../../theme'
import { useAcessibilidade, type ModoTema } from '../../acessibilidade'
import { Card, Icon, Screen } from '../../components/ui'
import { H3 } from '../../components/extra'

// 49 - Perfil / Idioma e aparência
export default function Aparencia() {
  const { prefs, atualizar } = useAcessibilidade()
  const options: [ModoTema, string, string][] = [
    ['auto', 'Automática', 'Segue o ajuste do aparelho'],
    ['claro', 'Claro', 'Fundo claro'],
    ['escuro', 'Escuro', 'Mais confortável à noite'],
  ]
  return (
    <Screen title="Idioma e aparência">
      <H3>Idioma</H3>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 14 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '600', color: colors.ink }}>Português (Brasil)</Text>
            <Text style={{ color: colors.muted, fontSize: 13 }}>Idioma atual</Text>
          </View>
          <Icon name="checkmark" />
        </View>
      </Card>
      <H3>Aparência</H3>
      <Card>
        {options.map(([modo, t, d]) => (
          <Pressable key={modo} onPress={() => atualizar({ tema: modo })} accessibilityRole="radio"
            accessibilityState={{ selected: prefs.tema === modo }}
            style={{ flexDirection: 'row', alignItems: 'center', padding: 14 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '600', color: colors.ink }}>{t}</Text>
              <Text style={{ color: colors.muted, fontSize: 13 }}>{d}</Text>
            </View>
            {prefs.tema === modo ? <Icon name="checkmark" /> : null}
          </Pressable>
        ))}
      </Card>
    </Screen>
  )
}
