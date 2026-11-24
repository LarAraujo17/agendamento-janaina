// Cores do app. Existem 4 paletas: claro, escuro e as duas versões de alto contraste.
//
// "colors" é UM objeto só, importado por todas as telas. Quando a pessoa troca o tema,
// aplicarTema() troca os valores dentro dele e o App se redesenha (veja acessibilidade.tsx).
// Por isso as telas continuam usando colors.ink, colors.bg etc. normalmente.
//
// Nomes que enganam no tema escuro (de propósito, para as telas antigas continuarem certas):
//   white = superfície (cartões, campos)   navy = cor de destaque (botões, links, ícones)
//   ink   = texto principal                 bg   = fundo da tela
// Para cores que NÃO devem mudar com o tema (marca Banco do Brasil), use brand / onBrand / onYellow.

const claro = {
  yellow: '#FCFC30',
  navy: '#0A2A85',
  ink: '#0B1B4D',
  bg: '#F4F6FB',
  white: '#FFFFFF',
  muted: '#5B6480',
  border: '#E3E6F0',
  soft: '#E8ECFA',
  danger: '#C62828',
  dangerSoft: '#FDECEC',
  success: '#1E8E4E',
  successSoft: '#E6F6EC',
  // fixas (iguais em todos os temas)
  brand: '#0A2A85',
  onBrand: '#FFFFFF',
  onYellow: '#0A2A85',
  // extras que antes estavam "chumbados" nas telas
  toggleOff: '#C9CFE0',
  aiBg: '#FFFDD0',
  aiBorder: '#F0EC7A',
  mapBg: '#DDE6F7',
  mapDot: '#2F7BFF',
  splashSub: '#C9D3F5',
}

export type Paleta = typeof claro

const escuro: Paleta = {
  ...claro,
  navy: '#9DB4FF',
  ink: '#E8ECFA',
  bg: '#0E1220',
  white: '#1A2036',
  muted: '#A3ACC9',
  border: '#2B3350',
  soft: '#252D4D',
  danger: '#FF8A80',
  dangerSoft: '#3A1F24',
  success: '#5BE08F',
  successSoft: '#17301F',
  toggleOff: '#454E70',
  aiBg: '#2B2A12',
  aiBorder: '#5C5A1E',
  mapBg: '#1D2740',
}

const claroContraste: Paleta = {
  ...claro,
  navy: '#00155F',
  ink: '#000000',
  bg: '#FFFFFF',
  white: '#FFFFFF',
  muted: '#222222',
  border: '#4A4A4A',
  soft: '#DCE3FF',
  danger: '#8B0000',
  dangerSoft: '#FFE3E3',
  success: '#005C28',
  successSoft: '#D5F2E0',
  toggleOff: '#6B6B6B',
  aiBg: '#FFFBB0',
  aiBorder: '#6B6700',
  mapBg: '#CBD8F5',
  brand: '#00155F',
  onYellow: '#00155F',
}

const escuroContraste: Paleta = {
  ...claro,
  navy: '#C7D6FF',
  ink: '#FFFFFF',
  bg: '#000000',
  white: '#0A0A0A',
  muted: '#E2E2E2',
  border: '#B5B5B5',
  soft: '#1C2340',
  danger: '#FF9B94',
  dangerSoft: '#3D1519',
  success: '#7DF5A8',
  successSoft: '#0F3320',
  toggleOff: '#6E6E6E',
  aiBg: '#2E2D0A',
  aiBorder: '#8A8720',
  mapBg: '#18213A',
}

export type TemaId = 'claro' | 'escuro' | 'claro-contraste' | 'escuro-contraste'

const paletas: Record<TemaId, Paleta> = {
  claro, escuro, 'claro-contraste': claroContraste, 'escuro-contraste': escuroContraste,
}

export const colors: Paleta = { ...claro }

export const radius = { sm: 10, md: 16, lg: 24 }

// Componentes que usam StyleSheet.create no topo do arquivo registram aqui uma função
// que refaz os estilos, para que eles acompanhem a troca de tema.
const refazedores: Array<() => void> = []

export function registrarEstilos(refazer: () => void) {
  refazedores.push(refazer)
  refazer()
}

let temaAtual: TemaId | null = null

/** Troca as cores de todo o app. Chamada pelo AcessibilidadeProvider; não precisa chamar nas telas. */
export function aplicarTema(id: TemaId) {
  if (temaAtual === id) return
  temaAtual = id
  Object.assign(colors, paletas[id])
  refazedores.forEach(f => f())
}
