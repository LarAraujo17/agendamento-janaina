// Escolher a foto de perfil na galeria ou na câmera.
// Usa o pacote expo-image-picker. Se ele ainda não foi instalado, devolve "indisponivel"
// em vez de derrubar o app (instale com:  npx expo install expo-image-picker).

export type Origem = 'galeria' | 'camera'
export type ResultadoFoto =
  | { ok: true; dataUri: string }
  | { ok: false; motivo: 'cancelou' | 'permissao' | 'grande' | 'indisponivel' | 'erro' }

// Mesmo limite que o servidor aceita (validators/perfil.validator.js), com uma folga.
const TAMANHO_MAXIMO = 1_300_000

declare const require: (nome: string) => any

function carregarPicker(): any | null {
  try {
    return require('expo-image-picker')
  } catch {
    return null
  }
}

function tipoDaImagem(mime?: string | null): 'jpeg' | 'png' | 'webp' {
  const m = (mime ?? '').toLowerCase()
  if (m.includes('png')) return 'png'
  if (m.includes('webp')) return 'webp'
  return 'jpeg'
}

export async function escolherFoto(origem: Origem): Promise<ResultadoFoto> {
  const Picker = carregarPicker()
  if (!Picker) return { ok: false, motivo: 'indisponivel' }

  try {
    const opcoes = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.5, base64: true }
    let r: any
    if (origem === 'camera') {
      const permissao = await Picker.requestCameraPermissionsAsync()
      if (!permissao.granted) return { ok: false, motivo: 'permissao' }
      r = await Picker.launchCameraAsync(opcoes)
    } else {
      r = await Picker.launchImageLibraryAsync(opcoes)
    }
    if (r.canceled) return { ok: false, motivo: 'cancelou' }

    const arquivo = r.assets?.[0]
    if (!arquivo?.base64) return { ok: false, motivo: 'erro' }
    if (arquivo.base64.length > TAMANHO_MAXIMO) return { ok: false, motivo: 'grande' }

    return { ok: true, dataUri: `data:image/${tipoDaImagem(arquivo.mimeType)};base64,${arquivo.base64}` }
  } catch {
    return { ok: false, motivo: 'erro' }
  }
}
