// src/services/api.ts
// ÚNICO arquivo do app que fala com a API (back-end). As telas nunca usam fetch direto.
//
// O que ele faz:
//  - lê o endereço da API em EXPO_PUBLIC_API_URL;
//  - guarda o token de login no expo-secure-store (Keychain no iOS, Keystore no Android);
//  - manda "Authorization: Bearer <token>" em toda rota protegida;
//  - transforma qualquer falha num ApiError com um "tipo" que as telas sabem tratar:
//      rede     -> sem internet, API fora do ar ou demora demais (tela "Sem conexão")
//      sessao   -> token vencido ou inválido (tela "Sessão expirada")
//      servidor -> erro 5xx (tela "Erro genérico", com a referência para o suporte)
//      limite   -> 429, muitas requisições (mensagem ao usuário)
//      regra    -> 4xx com mensagem segura da API (ex.: "Este horário não tem mais vagas.")
//      config   -> EXPO_PUBLIC_API_URL não foi definida (só acontece em desenvolvimento)

import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'

// O Expo troca "process.env.EXPO_PUBLIC_*" pelo valor na hora do build: escreva exatamente assim.
const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '')

// A API pode demorar até ~8 s (limite da IA no servidor) + banco. Passou disso, tratamos como falha de rede.
const TEMPO_MAXIMO_MS = 15000

// ---------- tipos (espelham as respostas do back-end) ----------

export type Servico = { id: number; codigo: string; nome: string; descricao?: string; tempo_estimado: number }
export type Agencia = {
  id: number; nome: string; endereco: string; cidade: string; uf: string
  latitude?: number; longitude?: number; distancia_km?: number
}
export type Horario = { id: number; data: string; hora: string; capacidade: number; vagas: number }
export type Agendamento = {
  id: number; protocolo: string; status: 'agendado' | 'checkin' | 'cancelado' | 'concluido'
  data: string; hora: string; checkin_em: string | null; criado_em: string
  servico: Servico
  agencia: Pick<Agencia, 'id' | 'nome' | 'endereco' | 'cidade' | 'uf'>
}
export type Usuario = {
  id: number; nome: string; email: string; perfil: 'cliente' | 'atendente' | 'admin'
  agencia?: string | null // 4 dígitos, gerada pelo servidor
  conta?: string | null   // 5 dígitos + dígito verificador, ex.: 48213-7
  foto?: string | null    // data URI da foto de perfil (só vem em GET /perfil)
}

// "ia_modo" vem em TODA resposta de IA: "mock" = resposta SIMULADA pelo servidor (sem provedor de IA);
// "real" = resposta de um modelo de IA de verdade. O app usa isso para nunca passar simulação por real.
export type IaModo = 'mock' | 'real'

export type RespostaInterpretar =
  | { status: 'ok'; servico: Servico; confianca: number; resumo: string; ia_modo?: IaModo }
  | { status: 'nao_entendeu'; mensagem: string; ia_modo?: IaModo }
  | { status: 'bloqueado'; aviso: string; ia_modo?: IaModo }

export type RespostaChat =
  | { status: 'ok'; resposta: string; oferecer_atendente: false; ia_modo?: IaModo }
  | { status: 'sem_resposta'; resposta: string; oferecer_atendente: true; ia_modo?: IaModo }
  | { status: 'bloqueado'; aviso: string; oferecer_atendente: false; ia_modo?: IaModo }

// ---------- erro padronizado ----------

export type TipoErro = 'rede' | 'sessao' | 'servidor' | 'limite' | 'regra' | 'config'

export class ApiError extends Error {
  tipo: TipoErro
  status?: number
  referencia?: string // código curto que o servidor devolve no erro 500 (para informar ao suporte)

  constructor(tipo: TipoErro, mensagem: string, extra: { status?: number; referencia?: string } = {}) {
    super(mensagem)
    this.name = 'ApiError'
    this.tipo = tipo
    this.status = extra.status
    this.referencia = extra.referencia
  }
}

// ---------- token (expo-secure-store) ----------

const CHAVE_TOKEN = 'janaina.token'
const noWeb = Platform.OS === 'web' // o SecureStore não existe no navegador

let token: string | null = null
let tokenCarregado = false

export async function obterToken(): Promise<string | null> {
  if (tokenCarregado) return token
  try {
    token = noWeb ? null : await SecureStore.getItemAsync(CHAVE_TOKEN)
  } catch {
    token = null
  }
  tokenCarregado = true
  return token
}

async function guardarToken(novo: string): Promise<void> {
  token = novo
  tokenCarregado = true
  if (noWeb) return // no navegador o token fica só na memória (some ao recarregar a página)
  try {
    await SecureStore.setItemAsync(CHAVE_TOKEN, novo)
  } catch {
    // Se o aparelho não deixar gravar, o app continua funcionando nesta sessão.
  }
}

export async function limparToken(): Promise<void> {
  token = null
  tokenCarregado = true
  if (noWeb) return
  try {
    await SecureStore.deleteItemAsync(CHAVE_TOKEN)
  } catch {
    // nada a fazer
  }
}

// ---------- chamada base ----------

type Opcoes = {
  corpo?: unknown
  consulta?: Record<string, string | number>
  /** false = rota pública (login). Um 401 aqui significa "dados errados", não "sessão vencida". */
  protegida?: boolean
}

async function chamar<T>(metodo: 'GET' | 'POST' | 'PUT' | 'DELETE', caminho: string, op: Opcoes = {}): Promise<T> {
  const protegida = op.protegida !== false

  if (!API_URL) {
    throw new ApiError('config', 'EXPO_PUBLIC_API_URL não está definida. Crie o arquivo .env (veja o .env.example) e reinicie com: npx expo start -c')
  }

  const cabecalhos: Record<string, string> = { Accept: 'application/json' }
  if (op.corpo !== undefined) cabecalhos['Content-Type'] = 'application/json'
  if (protegida) {
    const t = await obterToken()
    if (t) cabecalhos.Authorization = `Bearer ${t}`
  }

  let url = `${API_URL}${caminho}`
  if (op.consulta) {
    const qs = new URLSearchParams(Object.entries(op.consulta).map(([k, v]) => [k, String(v)])).toString()
    if (qs) url += `?${qs}`
  }

  const controle = new AbortController()
  const relogio = setTimeout(() => controle.abort(), TEMPO_MAXIMO_MS)

  let resposta: Response
  try {
    resposta = await fetch(url, {
      method: metodo,
      headers: cabecalhos,
      body: op.corpo !== undefined ? JSON.stringify(op.corpo) : undefined,
      signal: controle.signal,
    })
  } catch {
    // fetch só "estoura" por falha de rede, API fora do ar ou tempo esgotado.
    throw new ApiError('rede', 'Não foi possível falar com o servidor. Verifique sua conexão.')
  } finally {
    clearTimeout(relogio)
  }

  // O corpo pode não ser JSON (ex.: página de erro de um proxy). Nesse caso tratamos como erro do servidor.
  let dados: any = null
  try {
    dados = await resposta.json()
  } catch {
    dados = null
  }

  if (resposta.ok) {
    if (dados === null) throw new ApiError('servidor', 'Resposta inesperada do servidor.', { status: resposta.status })
    return dados as T
  }

  const mensagemApi: string | undefined = typeof dados?.erro === 'string' ? dados.erro : undefined
  const primeiroDetalhe: string | undefined = Array.isArray(dados?.detalhes) ? dados.detalhes[0]?.mensagem : undefined
  const mensagem = primeiroDetalhe ?? mensagemApi

  if (resposta.status === 401 && protegida) {
    await limparToken() // token vencido ou inválido: apaga para não reenviar
    throw new ApiError('sessao', mensagemApi ?? 'Sessão expirada. Entre novamente.', { status: 401 })
  }
  if (resposta.status === 429) {
    throw new ApiError('limite', mensagemApi ?? 'Muitas tentativas. Aguarde alguns minutos.', { status: 429 })
  }
  if (resposta.status >= 500) {
    throw new ApiError('servidor', mensagemApi ?? 'Erro no servidor. Tente novamente em instantes.', {
      status: resposta.status,
      referencia: typeof dados?.referencia === 'string' ? dados.referencia : undefined,
    })
  }
  throw new ApiError('regra', mensagem ?? 'Não foi possível concluir. Tente novamente.', { status: resposta.status })
}

// ---------- rotas usadas pelo app ----------

export const api = {
  /** POST /auth/login. Guarda o token no SecureStore. */
  async entrar(email: string, senha: string): Promise<Usuario> {
    const r = await chamar<{ usuario: Usuario; token: string }>('POST', '/auth/login', {
      corpo: { email, senha },
      protegida: false,
    })
    await guardarToken(r.token)
    return r.usuario
  },

  /** POST /auth/cadastro. Cria a conta de cliente e já guarda o token (entra direto). */
  async cadastrar(nome: string, email: string, senha: string): Promise<Usuario> {
    const r = await chamar<{ usuario: Usuario; token: string }>('POST', '/auth/cadastro', {
      corpo: { nome, email, senha },
      protegida: false,
    })
    await guardarToken(r.token)
    return r.usuario
  },

  /** Apaga o token do aparelho. */
  sair: limparToken,

  /** GET /perfil: nome, e-mail, agência, conta e foto do usuário logado. */
  async perfil(): Promise<Usuario> {
    return (await chamar<{ usuario: Usuario }>('GET', '/perfil')).usuario
  },

  /** PUT /perfil/foto. "foto" é um data URI (data:image/jpeg;base64,...). */
  async salvarFoto(foto: string): Promise<Usuario> {
    return (await chamar<{ usuario: Usuario }>('PUT', '/perfil/foto', { corpo: { foto } })).usuario
  },

  /** DELETE /perfil/foto */
  async removerFoto(): Promise<Usuario> {
    return (await chamar<{ usuario: Usuario }>('DELETE', '/perfil/foto')).usuario
  },

  /** POST /servicos/interpretar. A IA só SUGERE o serviço; quem decide é a pessoa. */
  interpretar(texto: string): Promise<RespostaInterpretar> {
    return chamar('POST', '/servicos/interpretar', { corpo: { texto } })
  },

  /** POST /chat. A IA só ESCOLHE uma resposta oficial; o texto vem sempre da base do servidor. */
  chat(mensagem: string): Promise<RespostaChat> {
    return chamar('POST', '/chat', { corpo: { mensagem } })
  },

  /** GET /servicos */
  async servicos(): Promise<Servico[]> {
    return (await chamar<{ servicos: Servico[] }>('GET', '/servicos')).servicos
  },

  /** GET /agencias (com lat/lng devolve também distancia_km, ordenado por distância) */
  async agencias(local?: { lat: number; lng: number }): Promise<Agencia[]> {
    const consulta = local ? { lat: local.lat.toFixed(6), lng: local.lng.toFixed(6) } : undefined
    return (await chamar<{ agencias: Agencia[] }>('GET', '/agencias', { consulta })).agencias
  },

  /** GET /horarios?agenciaId=&data=AAAA-MM-DD (só horários com vaga) */
  async horarios(agenciaId: number, data: string): Promise<Horario[]> {
    return (await chamar<{ horarios: Horario[] }>('GET', '/horarios', { consulta: { agenciaId, data } })).horarios
  },

  /** POST /agendamentos. A agência vem do próprio horário; o usuário vem do token. */
  async criarAgendamento(servicoId: number, horarioId: number): Promise<Agendamento> {
    return (await chamar<{ agendamento: Agendamento }>('POST', '/agendamentos', { corpo: { servicoId, horarioId } })).agendamento
  },
}