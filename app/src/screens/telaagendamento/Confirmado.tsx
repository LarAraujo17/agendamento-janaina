import React, { useEffect } from 'react'
import { View } from 'react-native'
import { Text } from '../../components/Txt'
import { useNav } from '../../navigation'
import { useBooking } from '../../booking'
import type { Agendamento } from '../../services/api'
import { partesDaData } from '../../utils/datas'
import { colors } from '../../theme'
import { Button, Card, Icon, Screen } from '../../components/ui'
import { AI } from '../../components/extra'

// Usado por Confirmado (26) e Reagendado (32).
// Com "dados" mostra o agendamento que a API acabou de criar; sem "dados", mostra o exemplo do protótipo.
export function ConfirmadoView({ rescheduled, dados }: { rescheduled?: boolean; dados?: Agendamento }) {
  const { go, notify } = useNav()
  const d = dados ? partesDaData(dados.data) : null
  return (
    <Screen bare>
      <View style={{ alignItems: 'center', gap: 8, paddingTop: 20 }}>
        <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="checkmark" size={38} color={colors.white} />
        </View>
        <Text style={{ fontSize: 12, color: colors.success, fontWeight: '700' }}>{rescheduled ? 'Novo horário confirmado' : 'Agendamento confirmado'}</Text>
        <Text style={{ fontSize: 26, fontWeight: '800', color: colors.ink }}>{rescheduled ? 'Tudo certo de novo!' : 'Atendimento confirmado!'}</Text>
        <Text style={{ color: colors.muted }}>Seu horário está reservado.</Text>
      </View>
      <Card style={{ padding: 16, gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <View style={{ width: 56, height: 64, borderRadius: 14, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: colors.yellow, fontSize: 22, fontWeight: '800' }}>{d ? d.numero : '28'}</Text>
            <Text style={{ color: colors.onBrand, fontSize: 11 }}>{d ? d.mes : 'MAI'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: colors.ink, fontSize: 16 }}>{dados && d ? `${d.semana}, ${dados.hora}` : 'Quarta-feira, 10:30'}</Text>
            <Text style={{ color: colors.muted }}>{dados ? dados.agencia.nome : 'Agência Setor Bancário Sul'}</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>{dados ? `${dados.agencia.endereco} · ${dados.agencia.cidade}-${dados.agencia.uf}` : 'SBS Quadra 1, Bloco A · Brasília-DF'}</Text>
          </View>
        </View>
        <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 }}>
          <Text style={{ fontSize: 12, color: colors.muted }}>Protocolo</Text>
          <Text style={{ fontWeight: '700', color: colors.ink }}>{dados ? dados.protocolo : 'JAN-20250528-184726'}</Text>
        </View>
      </Card>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Button variant="secondary" icon="share-outline" onPress={() => notify('Comprovante pronto para compartilhar')}>Compartilhar</Button></View>
        <View style={{ flex: 1 }}><Button variant="secondary" icon="calendar-outline" onPress={() => notify('Adicionado à agenda do celular')}>Adicionar</Button></View>
      </View>
      <AI title="Quer chegar com tudo pronto?" text={dados ? 'Confira os documentos necessários para este atendimento.' : 'Confira os 2 documentos necessários para este atendimento.'} action="Ver o que levar" onAction={() => go('documents')} />
      <Button onPress={() => go('home')}>Ir para o início</Button>
    </Screen>
  )
}

// 26 - Agendamento / Confirmado
export default function Confirmado() {
  const { confirmado, reset } = useBooking()
  // Ao sair desta tela, limpa o agendamento em andamento para o próximo pedido começar do zero.
  useEffect(() => () => reset(), [reset])
  return <ConfirmadoView dados={confirmado ?? undefined} />
}
