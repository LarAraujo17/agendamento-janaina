import React, { useState } from 'react'
import { Pressable, View } from 'react-native'
import { Text } from '../../components/Txt'
import { useNav } from '../../navigation'
import { colors } from '../../theme'
import { Button, Card, Field, Icon, Notice, Screen, TextLink, Trust } from '../../components/ui'
import { ApiError, api } from '../../services/api'
import { useFalha } from '../../booking'
import { useSessao } from '../../sessao'

// Formulário usado por Login (05) e LoginErro (06)
// Entra pela API (POST /auth/login) com e-mail e senha. O token fica no expo-secure-store.
// A tela 06 (error) continua sendo só a demonstração do protótipo.
export function LoginForm({ error }: { error?: boolean }) {
  const { go } = useNav()
  const falha = useFalha()
  const { entrou } = useSessao()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function entrar() {
    if (error) { go('blocked'); return }
    if (!email.trim() || !senha) { setErro('Informe o e-mail e a senha.'); return }
    setErro(null)
    setEnviando(true)
    try {
      entrou(await api.entrar(email.trim(), senha))
      setSenha('')
      go('consent') // a API não tem verificação por SMS; segue para Termos e LGPD
    } catch (e) {
      if (e instanceof ApiError && (e.tipo === 'regra' || e.tipo === 'limite')) setErro(e.message)
      else falha(e, 'login')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Screen bare>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 }}>
        <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 26, fontWeight: '800', color: colors.onYellow }}>J</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 12, color: colors.muted }}>Banco do Brasil</Text>
          <Text style={{ fontSize: 20, fontWeight: '700', color: colors.ink }}>Olá, eu sou a Janaína</Text>
          <Text style={{ fontSize: 14, color: colors.muted }}>Vamos acessar sua conta com segurança.</Text>
        </View>
      </View>
      <Field label="E-mail" placeholder="Digite seu email" icon="mail-outline" keyboardType="email-address" autoCapitalize="none"
        value={email} onChangeText={setEmail} />
      <Field label="Senha" placeholder="Digite sua senha" icon="lock-closed-outline" secure autoCapitalize="none"
        value={senha} onChangeText={setSenha} />
      {error ? <Notice icon="alert-circle-outline" tone="error">Senha incorreta. Você tem mais 2 tentativas.</Notice> : null}
      {erro ? <Notice icon="alert-circle-outline" tone="error">{erro}</Notice> : null}
      <Button onPress={entrar} disabled={enviando}>{enviando ? 'Entrando...' : 'Entrar'}</Button>
      <Button variant="secondary" icon="finger-print" onPress={() => go('biometric')}>Entrar com biometria</Button>
            <TextLink onPress={() => go('recover')}>Esqueci minha senha ou acesso</TextLink>
      <TextLink onPress={() => go('signup')}>Criar conta</TextLink>
      <Trust />
      <Card>
        <Pressable onPress={() => go('human-help')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
          <Icon name="help-circle-outline" />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '600', color: colors.ink }}>Preciso de ajuda</Text>
            <Text style={{ fontSize: 13, color: colors.muted }}>Fale com a Janaína ou com uma pessoa</Text>
          </View>
          <Icon name="chevron-forward" size={20} color={colors.muted} />
        </Pressable>
      </Card>
    </Screen>
  )
}

// 05 - Acesso / Login
export default function Login() { return <LoginForm /> }
