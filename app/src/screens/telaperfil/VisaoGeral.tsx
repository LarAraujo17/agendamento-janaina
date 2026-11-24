import React, { useState } from 'react'
import { Pressable, View } from 'react-native'
import { Text } from '../../components/Txt'
import { useNav } from '../../navigation'
import { colors } from '../../theme'
import { Card, Icon, Row, Screen, type IconName } from '../../components/ui'
import { H3 } from '../../components/extra'
import { Avatar } from '../../components/Avatar'
import { ApiError, api } from '../../services/api'
import { useFalha } from '../../booking'
import { textoConta, useSessao } from '../../sessao'
import { escolherFoto, type Origem } from '../../utils/foto'

function AcaoFoto({ icon, label, onPress, disabled }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.soft, opacity: disabled ? 0.5 : 1 }}>
      <Icon name={icon} size={16} />
      <Text style={{ color: colors.navy, fontWeight: '600', fontSize: 13 }}>{label}</Text>
    </Pressable>
  )
}

const AVISO_FOTO = {
  permissao: 'Permita o acesso à câmera para tirar a foto.',
  grande: 'A foto é grande demais. Escolha uma menor.',
  indisponivel: 'Envio de foto indisponível: instale o expo-image-picker.',
  erro: 'Não foi possível abrir a foto. Tente de novo.',
} as const

// 41 - Perfil / Visão geral
export default function VisaoGeral() {
  const { go, notify } = useNav()
  const falha = useFalha()
  const { usuario, definirFoto } = useSessao()
  const [enviando, setEnviando] = useState(false)

  function tratarErro(e: unknown) {
    if (e instanceof ApiError && (e.tipo === 'regra' || e.tipo === 'limite')) notify(e.message)
    else falha(e, 'profile')
  }

  async function trocarFoto(origem: Origem) {
    if (enviando) return
    const r = await escolherFoto(origem)
    if (!r.ok) {
      if (r.motivo !== 'cancelou') notify(AVISO_FOTO[r.motivo])
      return
    }
    setEnviando(true)
    try {
      const atualizado = await api.salvarFoto(r.dataUri)
      definirFoto(atualizado.foto ?? r.dataUri)
      notify('Foto de perfil atualizada')
    } catch (e) {
      tratarErro(e)
    } finally {
      setEnviando(false)
    }
  }

  async function removerFoto() {
    if (enviando) return
    setEnviando(true)
    try {
      await api.removerFoto()
      definirFoto(null)
      notify('Foto de perfil removida')
    } catch (e) {
      tratarErro(e)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Screen title="Visão geral" subtitle="Meu perfil">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar tamanho={72} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 20, fontWeight: '700', color: colors.ink }}>{usuario?.nome ?? 'Visitante'}</Text>
          <Text style={{ color: colors.muted }}>{textoConta(usuario)}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <AcaoFoto icon="images-outline" label={enviando ? 'Enviando...' : 'Escolher foto'} onPress={() => trocarFoto('galeria')} disabled={enviando} />
        <AcaoFoto icon="camera-outline" label="Tirar foto" onPress={() => trocarFoto('camera')} disabled={enviando} />
        {usuario?.foto ? <AcaoFoto icon="trash-outline" label="Remover" onPress={removerFoto} disabled={enviando} /> : null}
      </View>
      <Card>
        <Row icon="person-outline" title="Dados pessoais" onPress={() => go('personal-data')} />
        <Row icon="call-outline" title="Telefone e e-mail" onPress={() => go('contact')} />
        <Row icon="business-outline" title="Agência preferida" onPress={() => go('preferred-agency')} />
      </Card>
      <H3>Preferências e segurança</H3>
      <Card>
        <Row icon="lock-closed-outline" title="Segurança" onPress={() => go('security')} />
        <Row icon="notifications-outline" title="Notificações" onPress={() => go('notification-settings')} />
        <Row icon="shield-checkmark-outline" title="Privacidade e dados" onPress={() => go('privacy')} />
        <Row icon="eye-outline" title="Acessibilidade" onPress={() => go('accessibility')} />
        <Row icon="settings-outline" title="Idioma e aparência" onPress={() => go('appearance')} />
      </Card>
      <H3>Suporte</H3>
      <Card>
        <Row icon="help-circle-outline" title="Ajuda e atendimento" onPress={() => go('help')} />
        <Row icon="settings-outline" title="Sobre o aplicativo" onPress={() => go('about')} />
      </Card>
      <Pressable onPress={() => go('logout')} style={{ alignItems: 'center', padding: 12 }}>
        <Text style={{ color: colors.danger, fontWeight: '700' }}>Sair da conta</Text>
      </Pressable>
    </Screen>
  )
}
