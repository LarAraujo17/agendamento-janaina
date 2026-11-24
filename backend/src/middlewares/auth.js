// src/middlewares/auth.js
// Protege rotas: exige um token JWT válido no cabeçalho
//   Authorization: Bearer <token>
// Se estiver tudo certo, coloca em req.usuario o { id, perfil } que veio DENTRO do token.
// Os controllers devem usar SEMPRE req.usuario, e nunca id/perfil vindos do corpo da requisição.

const jwt = require('jsonwebtoken');

function auth(req, res, next) {
  const cabecalho = req.headers.authorization || '';
  const [tipo, token] = cabecalho.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ erro: 'Autenticação necessária.' });
  }

  try {
    // Aceitamos só HS256 (o mesmo usado para assinar): barra tokens forjados com outro algoritmo.
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });

    req.usuario = { id: Number(payload.sub), perfil: payload.perfil };
    return next();
  } catch (erro) {
    // Expirado, adulterado, malformado... para o cliente é tudo igual.
    return res.status(401).json({ erro: 'Sessão inválida ou expirada. Faça login novamente.' });
  }
}

module.exports = auth;
