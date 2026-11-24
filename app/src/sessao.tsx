import React, { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { api, type Usuario } from './services/api'

// Quem está logado. Fica só na memória (o token é que fica guardado no aparelho, em services/api.ts).
// As telas leem o nome, a agência, a conta e a foto daqui.

type Ctx = {
  usuario: Usuario | null
  /** Chamar logo depois do login/cadastro. Guarda o usuário e busca a foto em segundo plano. */
  entrou: (u: Usuario) => void
  /** Troca a foto no estado (null = sem foto). */
  definirFoto: (foto: string | null) => void
  /** Esquece o usuário (sair da conta). */
  limpar: () => void
}

const SessaoContext = createContext<Ctx | null>(null)

export function SessaoProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null)

  const entrou = useCallback((u: Usuario) => {
    setUsuario(u)
    // A foto não vem no login (para ele ser leve): busca em segundo plano. Se falhar, fica sem foto.
    api.perfil().then(p => setUsuario(p)).catch(() => {})
  }, [])

  const definirFoto = useCallback((foto: string | null) => {
    setUsuario(u => (u ? { ...u, foto } : u))
  }, [])

  const limpar = useCallback(() => setUsuario(null), [])

  const valor = useMemo(() => ({ usuario, entrou, definirFoto, limpar }), [usuario, entrou, definirFoto, limpar])
  return <SessaoContext.Provider value={valor}>{children}</SessaoContext.Provider>
}

export function useSessao() {
  const ctx = useContext(SessaoContext)
  if (!ctx) throw new Error('useSessao precisa estar dentro de SessaoProvider')
  return ctx
}

/** "Mariana de Souza" -> "MS" */
export function iniciais(nome?: string | null): string {
  const partes = (nome ?? '').trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return 'J'
  const primeira = partes[0][0]
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : ''
  return (primeira + ultima).toUpperCase()
}

/** "Mariana de Souza" -> "Mariana" */
export function primeiroNome(nome?: string | null): string {
  return (nome ?? '').trim().split(/\s+/)[0] || 'você'
}

/** "Ag. 3598 · Conta 48213-7" (ou um traço enquanto a conta ainda não chegou) */
export function textoConta(u?: Usuario | null): string {
  if (!u?.agencia || !u?.conta) return 'Ag. — · Conta —'
  return `Ag. ${u.agencia} · Conta ${u.conta}`
}

/** "Bom dia" até 11h59, "Boa tarde" até 17h59, "Boa noite" depois (hora do aparelho) */
export function saudacao(agora: Date = new Date()): string {
  const h = agora.getHours()
  if (h < 12) return 'Bom dia'
  if (h < 18) return 'Boa tarde'
  return 'Boa noite'
}