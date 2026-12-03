import React, { createContext, useCallback, useContext, useState } from 'react'
import { ApiError, type Agencia, type Agendamento, type Horario, type IaModo, type Servico } from './services/api'
import { useNav } from './navigation'
import type { ScreenId } from './screens/names'

// Estado do agendamento em andamento (Pedido -> agência -> horário -> revisão -> confirmação).
// Fica só na memória do app; nada daqui vai para o armazenamento do aparelho.

type Estado = {
  texto: string                 // o que a pessoa escreveu no Pedido
  resumo: string | null         // resumo curto devolvido pela IA
  servico: Servico | null
  agencia: Agencia | null
  data: string | null           // AAAA-MM-DD
  horario: Horario | null
  confirmado: Agendamento | null
  aviso: string | null          // mensagem da tela "IA não entendeu" (não entendeu ou dado sensível)
  iaModo: IaModo | null         // "mock" = a sugestão da IA foi SIMULADA pelo servidor (a tela avisa a pessoa)
  retryTo: ScreenId | null      // para onde "Tentar novamente" volta depois de uma falha
  referencia: string | null     // código do erro 500, para informar ao suporte
}

const VAZIO: Estado = {
  texto: '', resumo: null, servico: null, agencia: null, data: null, horario: null,
  confirmado: null, aviso: null, iaModo: null, retryTo: null, referencia: null,
}

type Ctx = Estado & { set: (parcial: Partial<Estado>) => void; reset: () => void }

const BookingContext = createContext<Ctx | null>(null)

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [estado, setEstado] = useState<Estado>(VAZIO)
  const set = useCallback((parcial: Partial<Estado>) => setEstado(e => ({ ...e, ...parcial })), [])
  const reset = useCallback(() => setEstado(VAZIO), [])
  return <BookingContext.Provider value={{ ...estado, set, reset }}>{children}</BookingContext.Provider>
}

export function useBooking() {
  const ctx = useContext(BookingContext)
  if (!ctx) throw new Error('useBooking precisa estar dentro de BookingProvider')
  return ctx
}

/**
 * Decide o que fazer quando uma chamada à API falha. "onde" é a tela que falhou
 * (o "Tentar novamente" das telas de erro volta para ela).
 *  - sem conexão  -> tela "Sem conexão"
 *  - sessão       -> tela "Sessão expirada"
 *  - erro 5xx ou erro inesperado -> tela "Erro genérico" (com a referência para o suporte)
 *  - demais (regra, limite, config) -> mensagem curta na tela
 */
export function useFalha() {
  const { replace, notify } = useNav()
  const { set } = useBooking()
  return useCallback((erro: unknown, onde: ScreenId) => {
    const e = erro instanceof ApiError ? erro : null
    if (e?.tipo === 'rede') { set({ retryTo: onde }); replace('offline'); return }
    if (e?.tipo === 'sessao') { replace('expired'); return }
    if (!e || e.tipo === 'servidor') { set({ retryTo: onde, referencia: e?.referencia ?? null }); replace('error'); return }
    notify(e.message)
  }, [replace, notify, set])
}
