import React, { useState } from 'react'
import { useNav } from '../../navigation'
import { Button, Field, Notice, Screen, TextLink } from '../../components/ui'
import { ApiError, api } from '../../services/api'
import { useFalha } from '../../booking'
import { useSessao } from '../../sessao'

// Criar conta: chama POST /auth/cadastro. A API já devolve o token, então a pessoa entra direto.
export default function Cadastro() {
  const { go } = useNav()
  const falha = useFalha()
  const { entrou } = useSessao()
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [confirma, setConfirma] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  function validar(): string | null {
    if (nome.trim().length < 2) return 'Informe seu nome.'
    if (!email.includes('@')) return 'Informe um e-mail válido.'
    if (senha.length < 8) return 'A senha precisa ter pelo menos 8 caracteres.'
    if (!/[A-Za-z]/.test(senha) || !/[0-9]/.test(senha)) return 'A senha precisa ter letra e número.'
    if (senha !== confirma) return 'As senhas não são iguais.'
    return null
  }

  async function criar() {
    const problema = validar()
    if (problema) { setErro(problema); return }
    setErro(null)
    setEnviando(true)
    try {
      entrou(await api.cadastrar(nome.trim(), email.trim(), senha))
      setSenha('')
      setConfirma('')
      go('consent') // conta criada e já logada: segue para Termos e LGPD
    } catch (e) {
      if (e instanceof ApiError && (e.tipo === 'regra' || e.tipo === 'limite')) setErro(e.message)
      else falha(e, 'signup')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Screen title="Criar conta" subtitle="Preencha seus dados para começar.">
      <Field label="Nome" placeholder="Seu nome" icon="person-outline" autoCapitalize="words"
        value={nome} onChangeText={setNome} />
      <Field label="E-mail" placeholder="voce@email.com" icon="mail-outline" keyboardType="email-address" autoCapitalize="none"
        value={email} onChangeText={setEmail} />
      <Field label="Senha" placeholder="Mínimo 8 caracteres, com letra e número" icon="lock-closed-outline" secure autoCapitalize="none"
        value={senha} onChangeText={setSenha} />
      <Field label="Confirmar senha" placeholder="Repita a senha" icon="lock-closed-outline" secure autoCapitalize="none"
        value={confirma} onChangeText={setConfirma} />
      {erro ? <Notice icon="alert-circle-outline" tone="error">{erro}</Notice> : null}
      <Button onPress={criar} disabled={enviando}>{enviando ? 'Criando...' : 'Criar conta'}</Button>
      <TextLink onPress={() => go('login')}>Já tenho conta</TextLink>
    </Screen>
  )
}