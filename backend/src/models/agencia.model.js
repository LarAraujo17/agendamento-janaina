// src/models/agencia.model.js
// Consultas da tabela "agencias".

const { pool } = require('../config/db');

// Lista agências ativas.
// Com lat/lng: calcula a distância em km (fórmula de Haversine, em linha reta) e ordena da mais perto para a mais longe.
// Sem lat/lng: ordena por nome.
async function listarAtivas({ lat, lng } = {}) {
  if (lat !== undefined && lng !== undefined) {
    const [linhas] = await pool.execute(
      `SELECT id, nome, endereco, cidade, uf, latitude, longitude,
              ROUND(6371 * ACOS(LEAST(1, GREATEST(-1,
                COS(RADIANS(?)) * COS(RADIANS(latitude)) * COS(RADIANS(longitude) - RADIANS(?))
                + SIN(RADIANS(?)) * SIN(RADIANS(latitude))
              ))), 2) AS distancia_km
         FROM agencias
        WHERE ativo = 1
        ORDER BY distancia_km, nome`,
      [lat, lng, lat]
    );
    return linhas;
  }

  const [linhas] = await pool.execute(
    'SELECT id, nome, endereco, cidade, uf, latitude, longitude FROM agencias WHERE ativo = 1 ORDER BY nome'
  );
  return linhas;
}

module.exports = { listarAtivas };
