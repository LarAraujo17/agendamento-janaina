// Funções de data usadas no agendamento. As datas da API vêm como "AAAA-MM-DD" (texto).
// Montamos a data com ano/mês/dia separados (e não com new Date("AAAA-MM-DD")) para o fuso do
// aparelho não "empurrar" o dia para trás ou para frente.

const DIAS_CURTOS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
const DIAS_LONGOS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado']
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

const doisDigitos = (n: number) => String(n).padStart(2, '0')

export function paraISO(d: Date): string {
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`
}

export function deISO(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a, m - 1, d)
}

export type Dia = { iso: string; letra: string; numero: number; fimDeSemana: boolean }

/** Hoje e os próximos dias (total = quantidade de dias a mostrar). */
export function proximosDias(total: number): Dia[] {
  const hoje = new Date()
  return Array.from({ length: total }, (_, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + i)
    const dow = d.getDay()
    return { iso: paraISO(d), letra: DIAS_CURTOS[dow], numero: d.getDate(), fimDeSemana: dow === 0 || dow === 6 }
  })
}

/** "2026-11-25" -> "Quarta-feira, 25 de novembro" */
export function dataLonga(iso: string): string {
  const d = deISO(iso)
  return `${DIAS_LONGOS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`
}

/** "2026-11-25" -> "Novembro de 2026" */
export function mesEAno(iso: string): string {
  const d = deISO(iso)
  const mes = MESES[d.getMonth()]
  return `${mes.charAt(0).toUpperCase()}${mes.slice(1)} de ${d.getFullYear()}`
}

/** "2026-11-25" -> { numero: '25', mes: 'NOV', semana: 'Quarta-feira' } */
export function partesDaData(iso: string) {
  const d = deISO(iso)
  return { numero: String(d.getDate()), mes: MESES[d.getMonth()].slice(0, 3).toUpperCase(), semana: DIAS_LONGOS[d.getDay()] }
}

// Último dia em que dá para agendar. Tem que ser igual ao do backend (AGENDA_ATE).
export const DATA_LIMITE = '2027-06-30'

export type Celula = { iso: string; numero: number; habilitado: boolean } | null

/** Monta o mês em semanas de 7 células. Dias de fora do mês viram null. */
export function semanasDoMes(ano: number, mes: number): Celula[][] {
  const hoje = paraISO(new Date())
  const celulas: Celula[] = new Array<Celula>(new Date(ano, mes, 1).getDay()).fill(null)
  const ultimo = new Date(ano, mes + 1, 0).getDate()
  for (let d = 1; d <= ultimo; d++) {
    const data = new Date(ano, mes, d)
    const iso = paraISO(data)
    const dow = data.getDay()
    celulas.push({ iso, numero: d, habilitado: iso >= hoje && iso <= DATA_LIMITE && dow !== 0 && dow !== 6 })
  }
  while (celulas.length % 7) celulas.push(null)
  const semanas: Celula[][] = []
  for (let i = 0; i < celulas.length; i += 7) semanas.push(celulas.slice(i, i + 7))
  return semanas
}

/** Primeiro dia útil a partir de hoje (e dentro do limite). */
export function primeiroDiaUtil(): string {
  const hoje = new Date()
  for (let i = 0; i < 10; i++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + i)
    if (d.getDay() !== 0 && d.getDay() !== 6) return paraISO(d)
  }
  return paraISO(hoje)
}