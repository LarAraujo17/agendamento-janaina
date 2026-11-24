import React from 'react'
import { useNav } from '../../navigation'
import { Button, Card, Notice, P, Screen } from '../../components/ui'
import { DataRow } from '../../components/extra'
import { textoConta, useSessao } from '../../sessao'

// 42 - Perfil / Dados pessoais
export default function DadosPessoais() {
  const { go } = useNav()
  const { usuario } = useSessao()
  return (
    <Screen title="Dados pessoais">
      <Notice>Seus dados estão protegidos e nunca mostramos informações completas.</Notice>
      <Card>
        <DataRow label="Nome completo" value={usuario?.nome ?? '—'} />
        <DataRow label="E-mail" value={usuario?.email ?? '—'} />
        <DataRow label="CPF" value="•••.482.•••-19" />
        <DataRow label="Data de nascimento" value="12/08/1991" />
        <DataRow label="Conta" value={textoConta(usuario)} />
      </Card>
      <P>Para alterar nome ou documento, agende um atendimento.</P>
      <Button onPress={() => go('request')}>Agendar alteração cadastral</Button>
    </Screen>
  )
}
