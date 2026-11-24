import React from 'react'
import { Pressable, Text as TextoFixo, View } from 'react-native'
import { Text } from '../../components/Txt'
import { useNav } from '../../navigation'
import { colors } from '../../theme'
import { TAMANHOS, useAcessibilidade } from '../../acessibilidade'
import { Button, Card, Screen, TextLink, Toggle } from '../../components/ui'
import { H3 } from '../../components/extra'

// Tamanho da letra "A" mostrada em cada botão (fixo, não muda com a escolha).
const AMOSTRAS = [13, 17, 21, 25]

// 48 - Perfil / Acessibilidade
// Tudo aqui vale na hora, no app inteiro, e fica salvo no aparelho (veja acessibilidade.tsx).
export default function Acessibilidade() {
  const { notify } = useNav()
  const { prefs, escuro, atualizar, restaurar } = useAcessibilidade()
  return (
    <Screen title="Acessibilidade">
      <H3>Leitura e visual</H3>
      <Card>
        <View style={{ padding: 14, gap: 10 }}>
          <Text style={{ fontWeight: '600', color: colors.ink }}>Tamanho do texto</Text>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
            {TAMANHOS.map((t, i) => {
              const ativo = prefs.tamanho === i
              return (
                <Pressable key={t.nome} onPress={() => atualizar({ tamanho: i })} accessibilityRole="button"
                  accessibilityLabel={`Texto ${t.nome}`} accessibilityState={{ selected: ativo }}
                  style={{ width: 52, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: ativo ? colors.navy : colors.soft }}>
                  <TextoFixo style={{ fontSize: AMOSTRAS[i], fontWeight: '700', color: ativo ? colors.white : colors.navy }}>A</TextoFixo>
                </Pressable>
              )
            })}
          </View>
          <Text style={{ color: colors.muted, fontSize: 13 }}>{TAMANHOS[prefs.tamanho].nome} · Seu atendimento está confirmado.</Text>
        </View>
        <Toggle label="Modo escuro" text="Fundo escuro, mais confortável à noite"
          value={escuro} onChange={on => atualizar({ tema: on ? 'escuro' : 'claro' })} />
        <Toggle label="Alto contraste" text="Cores mais fortes para ler com facilidade"
          value={prefs.contraste} onChange={on => atualizar({ contraste: on })} />
        <Toggle label="Compatível com leitor de tela" text="Avisos lidos em voz alta (TalkBack e VoiceOver)"
          value={prefs.leitor} onChange={on => atualizar({ leitor: on })} />
      </Card>
      <H3>Atendimento</H3>
      <Card>
        <Toggle label="Atendimento em Libras" text="Priorizar agências com intérprete"
          value={prefs.libras} onChange={on => atualizar({ libras: on })} />
        <Toggle label="Avisos por vibração" text="O aparelho vibra quando aparece um aviso"
          value={prefs.vibracao} onChange={on => atualizar({ vibracao: on })} />
      </Card>
      <Button onPress={() => notify('Preferências de acessibilidade salvas')}>Salvar preferências</Button>
      <TextLink onPress={() => { restaurar(); notify('Preferências restauradas para o padrão') }}>Restaurar padrão</TextLink>
    </Screen>
  )
}
