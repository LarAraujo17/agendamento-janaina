-- sql/schema.sql
-- Estrutura do banco do app Janaína (protótipo acadêmico, Squad 32).
-- Requer MySQL 8+. Para executar:  mysql -u root -p < sql/schema.sql
-- ATENÇÃO: o DROP DATABASE abaixo apaga tudo. Serve para recriar o banco em desenvolvimento.

DROP DATABASE IF EXISTS janaina;
CREATE DATABASE janaina CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ci;
USE janaina;

-- ------------------------------------------------------------
-- usuarios: clientes, atendentes e admins.
-- O perfil só é definido pelo back-end (cadastro público sempre cria "cliente").
-- senha_hash guarda o resultado do bcrypt, nunca a senha.
-- ------------------------------------------------------------
CREATE TABLE usuarios (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome        VARCHAR(120) NOT NULL,
  email       VARCHAR(160) NOT NULL,
  senha_hash  VARCHAR(100) NOT NULL,
  perfil      ENUM('cliente','atendente','admin') NOT NULL DEFAULT 'cliente',
  ativo       TINYINT(1) NOT NULL DEFAULT 1,
  -- Agência e conta (fictícias) são geradas pelo back-end no cadastro/primeiro login.
  agencia_numero CHAR(4) NULL,
  conta_numero   VARCHAR(8) NULL,
  -- Foto de perfil: data URI (data:image/jpeg;base64,...) já validada pela API.
  foto        MEDIUMTEXT NULL,
  criado_em   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_email (email),
  UNIQUE KEY uq_usuarios_conta (agencia_numero, conta_numero)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- servicos: catálogo fechado de serviços.
-- "codigo" é o identificador que a IA pode devolver; tempo_estimado (minutos) vem daqui.
-- ------------------------------------------------------------
CREATE TABLE servicos (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo          VARCHAR(40)  NOT NULL,
  nome            VARCHAR(100) NOT NULL,
  descricao       VARCHAR(255) NOT NULL,
  tempo_estimado  SMALLINT UNSIGNED NOT NULL COMMENT 'minutos',
  ativo           TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_servicos_codigo (codigo)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- agencias: latitude/longitude permitem ordenar por distância.
-- ------------------------------------------------------------
CREATE TABLE agencias (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome       VARCHAR(120) NOT NULL,
  endereco   VARCHAR(200) NOT NULL,
  cidade     VARCHAR(80)  NOT NULL,
  uf         CHAR(2)      NOT NULL,
  latitude   DECIMAL(9,6) NOT NULL,
  longitude  DECIMAL(9,6) NOT NULL,
  ativo      TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  KEY idx_agencias_cidade (cidade, ativo)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- horarios: vagas oferecidas por agência, dia e hora.
-- "capacidade" = quantos atendimentos cabem naquele horário.
-- ------------------------------------------------------------
CREATE TABLE horarios (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  agencia_id  INT UNSIGNED NOT NULL,
  data        DATE NOT NULL,
  hora        TIME NOT NULL,
  capacidade  TINYINT UNSIGNED NOT NULL DEFAULT 1,
  ativo       TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_horarios_agencia_data_hora (agencia_id, data, hora),
  KEY idx_horarios_data (data),
  CONSTRAINT fk_horarios_agencia FOREIGN KEY (agencia_id) REFERENCES agencias (id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- agendamentos: protocolo no formato JAN-AAAAMMDD-XXXXXX (19 caracteres).
-- A checagem de vagas (capacidade) é feita no código, dentro de uma transação (etapa 5).
-- ------------------------------------------------------------
CREATE TABLE agendamentos (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  protocolo   CHAR(19) NOT NULL,
  usuario_id  INT UNSIGNED NOT NULL,
  servico_id  INT UNSIGNED NOT NULL,
  agencia_id  INT UNSIGNED NOT NULL,
  horario_id  INT UNSIGNED NOT NULL,
  status      ENUM('agendado','checkin','cancelado','concluido') NOT NULL DEFAULT 'agendado',
  checkin_em  DATETIME NULL,
  criado_em   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_agendamentos_protocolo (protocolo),
  KEY idx_agendamentos_usuario (usuario_id, status),
  KEY idx_agendamentos_horario (horario_id, status),
  KEY idx_agendamentos_agencia (agencia_id),
  KEY idx_agendamentos_servico (servico_id),
  CONSTRAINT fk_agend_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id),
  CONSTRAINT fk_agend_servico FOREIGN KEY (servico_id) REFERENCES servicos (id),
  CONSTRAINT fk_agend_agencia FOREIGN KEY (agencia_id) REFERENCES agencias (id),
  CONSTRAINT fk_agend_horario FOREIGN KEY (horario_id) REFERENCES horarios (id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- documentos_servico: o que levar para cada serviço.
-- ------------------------------------------------------------
CREATE TABLE documentos_servico (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  servico_id   INT UNSIGNED NOT NULL,
  descricao    VARCHAR(200) NOT NULL,
  obrigatorio  TINYINT(1) NOT NULL DEFAULT 1,
  ordem        TINYINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_documentos_servico (servico_id, ordem),
  CONSTRAINT fk_documentos_servico FOREIGN KEY (servico_id) REFERENCES servicos (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- pedidos_ia: cada pedido interpretado pela IA.
-- Guarda SÓ o texto já filtrado. Pedido bloqueado por dado sensível NÃO guarda o texto.
-- ------------------------------------------------------------
CREATE TABLE pedidos_ia (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id        INT UNSIGNED NULL,
  texto_filtrado    VARCHAR(400) NULL,
  servico_sugerido  VARCHAR(40) NULL,
  confianca         DECIMAL(3,2) NULL,
  status            ENUM('ok','nao_entendeu','bloqueado') NOT NULL,
  criado_em         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pedidos_ia_usuario (usuario_id, criado_em),
  CONSTRAINT fk_pedidos_ia_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- logs_ia: registro técnico de cada uso das rotas de IA (sem o texto do cliente).
-- ------------------------------------------------------------
CREATE TABLE logs_ia (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id  INT UNSIGNED NULL,
  rota        VARCHAR(40) NOT NULL,
  resultado   VARCHAR(30) NOT NULL,
  falha       VARCHAR(255) NULL,
  criado_em   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_logs_ia_data (criado_em),
  CONSTRAINT fk_logs_ia_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- respostas_oficiais: base de respostas do POST /chat (a IA só responde com base nisto).
-- Será preenchida na etapa 7.
-- ------------------------------------------------------------
CREATE TABLE respostas_oficiais (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  pergunta        VARCHAR(200) NOT NULL,
  resposta        VARCHAR(600) NOT NULL,
  palavras_chave  VARCHAR(200) NULL,
  ativo           TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- logs_admin: quem (admin) fez o quê. Usado nas rotas /admin (etapa 8).
-- ------------------------------------------------------------
CREATE TABLE logs_admin (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id    INT UNSIGNED NOT NULL,
  acao        VARCHAR(60) NOT NULL,
  entidade    VARCHAR(40) NOT NULL,
  entidade_id INT UNSIGNED NULL,
  criado_em   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_logs_admin_admin (admin_id, criado_em),
  CONSTRAINT fk_logs_admin_usuario FOREIGN KEY (admin_id) REFERENCES usuarios (id)
) ENGINE=InnoDB;
