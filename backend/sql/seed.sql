-- sql/seed.sql
-- Dados iniciais FICTÍCIOS para desenvolvimento. Execute depois do schema.sql:
--   mysql -u root -p janaina < sql/seed.sql
-- Nada aqui é dado real do Banco do Brasil: agências, endereços e tempos são exemplos.

USE janaina;

-- ------------------------------------------------------------
-- Primeiro admin.
-- E-mail: admin@janaina.local   Senha TEMPORÁRIA: Janaina@Temp2026
-- TROQUE essa senha antes de qualquer uso fora da sua máquina.
-- (o hash abaixo é bcrypt, custo 12; a senha em si não está no banco)
-- ------------------------------------------------------------
INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES
('Administrador Janaína', 'admin@janaina.local',
 '$2b$12$JUivhL/yY0ho3UX/m/Vl2O5ta06ix34Lsp1SYXlg3jsrcFhFfYuua', 'admin');

-- ------------------------------------------------------------
-- Catálogo fechado de serviços (tempo_estimado em minutos: valores de exemplo)
-- ------------------------------------------------------------
INSERT INTO servicos (codigo, nome, descricao, tempo_estimado) VALUES
('atualizacao_cadastral',      'Atualização cadastral',        'Atualizar dados pessoais, endereço e contatos.', 20),
('senhas_acessos',             'Senhas e acessos',             'Ajuda com senhas, acessos e cadastro de dispositivos.', 15),
('abertura_conta',             'Abertura de conta',            'Abrir uma conta nova.', 40),
('emprestimos_financiamento',  'Empréstimos e financiamento',  'Conversar sobre crédito, empréstimo e financiamento.', 45);

-- ------------------------------------------------------------
-- Agências FICTÍCIAS (coordenadas aproximadas de centros de cidades, só para testar a ordenação por distância)
-- ------------------------------------------------------------
INSERT INTO agencias (nome, endereco, cidade, uf, latitude, longitude) VALUES
('Agência Exemplo Centro',   'Rua Exemplo, 100 - Centro',         'Goiânia',  'GO', -16.678600, -49.253900),
('Agência Exemplo Setor Sul','Av. Exemplo Sul, 200 - Setor Sul',  'Goiânia',  'GO', -16.696900, -49.265300),
('Agência Exemplo Asa Sul',  'SQS Exemplo, Bloco A - Asa Sul',    'Brasília', 'DF', -15.826700, -47.921800);

-- ------------------------------------------------------------
-- Documentos por serviço (lista GENÉRICA de exemplo; confirmar com a fonte oficial antes de publicar)
-- ------------------------------------------------------------
INSERT INTO documentos_servico (servico_id, descricao, obrigatorio, ordem)
SELECT s.id, d.descricao, d.obrigatorio, d.ordem
FROM servicos s
JOIN (
  SELECT 'atualizacao_cadastral' AS codigo, 'Documento de identificação oficial com foto' AS descricao, 1 AS obrigatorio, 1 AS ordem
  UNION ALL SELECT 'atualizacao_cadastral', 'Comprovante de residência atual', 1, 2
  UNION ALL SELECT 'senhas_acessos',        'Documento de identificação oficial com foto', 1, 1
  UNION ALL SELECT 'senhas_acessos',        'Celular usado no acesso ao aplicativo', 0, 2
  UNION ALL SELECT 'abertura_conta',        'Documento de identificação oficial com foto', 1, 1
  UNION ALL SELECT 'abertura_conta',        'Comprovante de residência', 1, 2
  UNION ALL SELECT 'abertura_conta',        'Comprovante de renda', 0, 3
  UNION ALL SELECT 'emprestimos_financiamento', 'Documento de identificação oficial com foto', 1, 1
  UNION ALL SELECT 'emprestimos_financiamento', 'Comprovante de residência', 1, 2
  UNION ALL SELECT 'emprestimos_financiamento', 'Comprovante de renda', 1, 3
) d ON d.codigo = s.codigo;

-- ------------------------------------------------------------
-- Horários: próximos 14 dias, segunda a sexta, das 09:00 às 16:00 (de hora em hora), para todas as agências.
-- Usa data de hoje (CURDATE), então os horários sempre ficam no futuro quando você roda o seed.
-- WEEKDAY(): 0 = segunda ... 4 = sexta.
-- ------------------------------------------------------------
INSERT INTO horarios (agencia_id, data, hora, capacidade)
WITH RECURSIVE dias (n) AS (
  SELECT 1
  UNION ALL SELECT n + 1 FROM dias WHERE n < 14
),
horas (h) AS (
  SELECT 9
  UNION ALL SELECT h + 1 FROM horas WHERE h < 16
)
SELECT a.id, DATE_ADD(CURDATE(), INTERVAL dias.n DAY), MAKETIME(horas.h, 0, 0), 2
FROM agencias a
CROSS JOIN dias
CROSS JOIN horas
WHERE WEEKDAY(DATE_ADD(CURDATE(), INTERVAL dias.n DAY)) < 5;
