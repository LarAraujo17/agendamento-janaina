-- sql/migracao_perfil.sql
-- Para quem JÁ tem o banco "janaina" criado (não apaga nada, ao contrário do schema.sql).
-- Adiciona a foto de perfil e os números de agência/conta dos usuários.
-- Executar UMA vez:  mysql -u root -p janaina < sql/migracao_perfil.sql
-- Quem já existia recebe agência e conta no próximo login.

USE janaina;

ALTER TABLE usuarios
  ADD COLUMN agencia_numero CHAR(4) NULL AFTER ativo,
  ADD COLUMN conta_numero   VARCHAR(8) NULL AFTER agencia_numero,
  ADD COLUMN foto           MEDIUMTEXT NULL AFTER conta_numero,
  ADD UNIQUE KEY uq_usuarios_conta (agencia_numero, conta_numero);
