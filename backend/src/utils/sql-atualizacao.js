// src/utils/sql-atualizacao.js
// Monta a parte "SET coluna = ?, ..." de um UPDATE.
// SEGURANÇA: os NOMES das colunas vêm só da lista "colunasPermitidas" (escrita por nós), nunca do cliente.
// Os VALORES vão sempre como parâmetros (?).

function montarAtualizacao(campos, colunasPermitidas) {
  const partes = [];
  const valores = [];

  for (const coluna of colunasPermitidas) {
    if (Object.prototype.hasOwnProperty.call(campos, coluna) && campos[coluna] !== undefined) {
      partes.push(`${coluna} = ?`);
      const valor = campos[coluna];
      valores.push(typeof valor === 'boolean' ? (valor ? 1 : 0) : valor);
    }
  }

  return { set: partes.join(', '), valores };
}

module.exports = { montarAtualizacao };
