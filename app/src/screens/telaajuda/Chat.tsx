import React, { useEffect, useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, View } from 'react-native'
import { Text, TextInput } from '../../components/Txt'
import { useNav } from '../../navigation'
import { useFalha } from '../../booking'
import { colors } from '../../theme'
import { primeiroNome, useSessao } from '../../sessao'
import { Icon } from '../../components/ui'
import { api, ApiError, type IaModo } from '../../services/api'
import type { ScreenId } from '../names'

const MAX = 400 // o back-end também recusa mais que 400 caracteres

type Mensagem = {
  id: number
  de: 'eu' | 'janaina'
  texto: string
  iaModo?: IaModo // "mock" = resposta simulada pelo servidor (aparece um aviso embaixo da mensagem)
  atendente?: boolean // oferece o botão "Falar com atendente"
}

const SUGESTOES = ['Quais documentos preciso levar?', 'Como cancelo um agendamento?', 'Como faço o check-in?']

// 54 - Ajuda / Chat com Janaína
// Chama POST /chat. A IA só escolhe uma resposta oficial da base; o texto mostrado vem sempre dela.
const Bubble = ({ me, children }: { me?: boolean; children: string }) => (
  <View style={{ alignSelf: me ? 'flex-end' : 'flex-start', maxWidth: '82%', padding: 12, borderRadius: 16, backgroundColor: me ? colors.navy : colors.white, borderWidth: me ? 0 : 1, borderColor: colors.border }}>
    <Text style={{ color: me ? colors.white : colors.ink, lineHeight: 20 }}>{children}</Text>
  </View>
)

export default function Chat() {
  const { go, back } = useNav()
  const { usuario } = useSessao()
  const falha = useFalha()
  const [mensagens, setMensagens] = useState<Mensagem[]>([])
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const proximoId = useRef(1)
  const rolagem = useRef<ScrollView>(null)
  const ativo = useRef(true)

  useEffect(() => () => { ativo.current = false }, [])

  const adicionar = (m: Omit<Mensagem, 'id'>) =>
    setMensagens(lista => [...lista, { ...m, id: proximoId.current++ }])

  async function enviar(conteudo: string) {
    const msg = conteudo.trim()
    if (!msg || enviando) return
    setTexto('')
    adicionar({ de: 'eu', texto: msg })
    setEnviando(true)
    try {
      const r = await api.chat(msg)
      if (!ativo.current) return
      if (r.status === 'bloqueado') {
        adicionar({ de: 'janaina', texto: r.aviso, iaModo: r.ia_modo })
      } else {
        adicionar({ de: 'janaina', texto: r.resposta, iaModo: r.ia_modo, atendente: r.oferecer_atendente })
      }
    } catch (e) {
      if (!ativo.current) return
      if (e instanceof ApiError && e.tipo === 'sessao') { falha(e, 'chat'); return }
      const aviso = e instanceof ApiError ? e.message : 'Não consegui responder agora. Tente de novo em instantes.'
      adicionar({ de: 'janaina', texto: aviso, atendente: true })
    } finally {
      if (ativo.current) setEnviando(false)
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, backgroundColor: colors.white }}>
        <Pressable onPress={back}><Icon name="chevron-back" /></Pressable>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontWeight: '800', color: colors.onYellow }}>J</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '700', color: colors.ink, fontSize: 16 }}>Janaína</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>Assistente virtual · responde dúvidas do app</Text>
        </View>
        <Pressable onPress={() => go('human-contact')}><Icon name="person-outline" /></Pressable>
      </View>
      <ScrollView ref={rolagem} onContentSizeChange={() => rolagem.current?.scrollToEnd({ animated: true })} contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Bubble>{`Olá, ${primeiroNome(usuario?.nome)}. Como posso ajudar com seu atendimento?`}</Bubble>
        {mensagens.length === 0 ? (
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {SUGESTOES.map(s => (
              <Pressable key={s} onPress={() => enviar(s)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.soft }}>
                <Text style={{ color: colors.navy, fontWeight: '600' }}>{s}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        {mensagens.map(m => (
          <View key={m.id} style={{ gap: 6, alignItems: m.de === 'eu' ? 'flex-end' : 'flex-start' }}>
            <Bubble me={m.de === 'eu'}>{m.texto}</Bubble>
            {m.iaModo === 'mock' ? (
              <Text style={{ color: colors.muted, fontSize: 11 }}>Resposta simulada (modo demonstração, sem IA de verdade)</Text>
            ) : null}
            {m.atendente ? (
              <Pressable onPress={() => go('human-contact')} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.soft }}>
                <Text style={{ color: colors.navy, fontWeight: '600' }}>Falar com atendente</Text>
              </Pressable>
            ) : null}
          </View>
        ))}
        {enviando ? <Text style={{ color: colors.muted, fontSize: 12 }}>Janaína está digitando...</Text> : null}
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {([['Ver checklist completo', 'documents'], ['Falar com atendente', 'human-contact']] as [string, ScreenId][]).map(([l, to]) => (
            <Pressable key={l} onPress={() => go(to)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.soft }}>
              <Text style={{ color: colors.navy, fontWeight: '600' }}>{l}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={{ color: colors.muted, fontSize: 11 }}>Por segurança, não envie CPF, cartão, senhas ou códigos.</Text>
      </ScrollView>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, backgroundColor: colors.white }}>
          <TextInput
            value={texto} onChangeText={setTexto} maxLength={MAX} editable={!enviando}
            onSubmitEditing={() => enviar(texto)} returnKeyType="send"
            placeholder="Digite sua mensagem"
            style={{ flex: 1, height: 44, borderRadius: 22, backgroundColor: colors.bg, paddingHorizontal: 16 }} />
          <Pressable onPress={() => enviar(texto)} disabled={enviando || !texto.trim()} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center', opacity: enviando || !texto.trim() ? 0.5 : 1 }}>
            <Icon name="arrow-forward" color={colors.white} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
