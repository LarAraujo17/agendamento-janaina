import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Platform, useColorScheme } from 'react-native'
import * as SecureStore from 'expo-secure-store'
import { aplicarTema, type TemaId } from './theme'

// Preferências de acessibilidade e aparência. Valem para o app inteiro e ficam salvas no aparelho.
//  - tema: automático (segue o aparelho), claro ou escuro
//  - tamanho: tamanho da letra (0 a 3), aplicado em TODOS os textos pelo componente Text (components/Txt.tsx)
//  - contraste: alto contraste (funciona junto com claro ou escuro)
//  - leitor: leitura de avisos em voz alta para quem usa TalkBack/VoiceOver
//  - libras: preferência por agências com intérprete de Libras (fica salva; ainda não filtra a lista de agências)
//  - vibracao: vibra ao mostrar um aviso

export type ModoTema = 'auto' | 'claro' | 'escuro'

export type Prefs = {
  tema: ModoTema
  tamanho: number
  contraste: boolean
  leitor: boolean
  libras: boolean
  vibracao: boolean
}

export const PADRAO: Prefs = { tema: 'claro', tamanho: 1, contraste: false, leitor: true, libras: false, vibracao: false }

// Do menor ao maior. O índice é o valor de "tamanho".
export const TAMANHOS = [
  { nome: 'Pequeno', escala: 0.85 },
  { nome: 'Normal', escala: 1 },
  { nome: 'Grande', escala: 1.2 },
  { nome: 'Muito grande', escala: 1.4 },
]

const CHAVE = 'janaina.acessibilidade'
const noWeb = Platform.OS === 'web'

async function ler(): Promise<Prefs> {
  try {
    const texto = noWeb ? globalThis.localStorage?.getItem(CHAVE) ?? null : await SecureStore.getItemAsync(CHAVE)
    if (!texto) return PADRAO
    const lido = JSON.parse(texto) as Partial<Prefs>
    const tamanho = Number.isInteger(lido.tamanho) && lido.tamanho! >= 0 && lido.tamanho! < TAMANHOS.length ? lido.tamanho! : PADRAO.tamanho
    const tema: ModoTema = lido.tema === 'auto' || lido.tema === 'escuro' || lido.tema === 'claro' ? lido.tema : PADRAO.tema
    return {
      tema, tamanho,
      contraste: lido.contraste === true,
      leitor: lido.leitor !== false,
      libras: lido.libras === true,
      vibracao: lido.vibracao === true,
    }
  } catch {
    return PADRAO
  }
}

async function gravar(prefs: Prefs): Promise<void> {
  try {
    const texto = JSON.stringify(prefs)
    if (noWeb) globalThis.localStorage?.setItem(CHAVE, texto)
    else await SecureStore.setItemAsync(CHAVE, texto)
  } catch {
    // Se o aparelho não deixar gravar, a preferência vale só nesta sessão.
  }
}

type Ctx = {
  prefs: Prefs
  /** Multiplicador do tamanho da letra (0.85, 1, 1.2 ou 1.4). */
  escala: number
  /** Tema que está valendo agora (já considerando "automático" e alto contraste). */
  temaId: TemaId
  escuro: boolean
  atualizar: (parcial: Partial<Prefs>) => void
  restaurar: () => void
}

const AcessibilidadeContext = createContext<Ctx | null>(null)

export function AcessibilidadeProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(PADRAO)
  const [carregado, setCarregado] = useState(false)
  const sistema = useColorScheme()

  useEffect(() => {
    let vivo = true
    ler().then(p => { if (vivo) { setPrefs(p); setCarregado(true) } })
    return () => { vivo = false }
  }, [])

  const escuro = prefs.tema === 'escuro' || (prefs.tema === 'auto' && sistema === 'dark')
  const temaId: TemaId = escuro
    ? (prefs.contraste ? 'escuro-contraste' : 'escuro')
    : (prefs.contraste ? 'claro-contraste' : 'claro')

  // Troca as cores ANTES de desenhar os filhos (eles leem "colors" ao serem desenhados).
  aplicarTema(temaId)

  const atualizar = useCallback((parcial: Partial<Prefs>) => {
    setPrefs(atual => {
      const novo = { ...atual, ...parcial }
      gravar(novo)
      return novo
    })
  }, [])

  const restaurar = useCallback(() => atualizar(PADRAO), [atualizar])

  const valor = useMemo<Ctx>(() => ({
    prefs, escala: TAMANHOS[prefs.tamanho].escala, temaId, escuro, atualizar, restaurar,
  }), [prefs, temaId, escuro, atualizar, restaurar])

  // Enquanto lê as preferências salvas (alguns milissegundos), não desenha nada: evita piscar no tema errado.
  if (!carregado) return null
  return <AcessibilidadeContext.Provider value={valor}>{children}</AcessibilidadeContext.Provider>
}

export function useAcessibilidade() {
  const ctx = useContext(AcessibilidadeContext)
  if (!ctx) throw new Error('useAcessibilidade precisa estar dentro de AcessibilidadeProvider')
  return ctx
}
