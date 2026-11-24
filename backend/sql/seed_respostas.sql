-- sql/seed_respostas.sql
-- Respostas oficiais do POST /chat. Execute DEPOIS do schema.sql e do seed.sql:
--   mysql -u root -p janaina < sql/seed_respostas.sql
-- São textos de EXEMPLO sobre o funcionamento do próprio app (não são regras reais do banco).
-- Troque pelos textos oficiais do projeto quando tiver. A IA só escolhe entre estas respostas;
-- o texto mostrado ao cliente é sempre o da coluna "resposta".
-- "palavras_chave" (sem acento, minúsculas, separadas por vírgula) são usadas pelo modo mock.

USE janaina;

INSERT INTO respostas_oficiais (pergunta, resposta, palavras_chave) VALUES
('Como agendo um atendimento?',
 'Escolha o serviço, a agência, o dia e o horário e confirme. Ao final você recebe um protocolo no formato JAN-AAAAMMDD-XXXXXX.',
 'agendar,agendamento,marcar,novo atendimento'),
('Como cancelo um agendamento?',
 'Em Meus agendamentos, abra o atendimento com status "agendado" e escolha cancelar. A vaga volta a ficar disponível para outras pessoas.',
 'cancelar,desmarcar,cancelamento'),
('Como reagendo um atendimento?',
 'Em Meus agendamentos, abra o atendimento e escolha outro horário. O protocolo continua o mesmo. Só é possível reagendar atendimentos com status "agendado" que ainda não passaram.',
 'reagendar,remarcar,trocar horario,mudar horario,mudar o dia'),
('Como faço o check-in?',
 'O check-in é feito pelo app no dia do atendimento, a partir de 1 hora antes do horário agendado.',
 'check-in,checkin,chegada,cheguei'),
('Quais documentos devo levar?',
 'Ao escolher o serviço, o app mostra a lista de documentos. Leve os documentos listados para o seu serviço.',
 'documento,documentos,levar,preciso levar'),
('Quanto tempo demora o atendimento?',
 'O tempo estimado aparece na tela do serviço. É uma estimativa e pode variar.',
 'quanto tempo,demora,duracao,tempo estimado'),
('O assistente pede minha senha ou código?',
 'Não. O Janaína nunca pede senha, token ou código por aqui. Não compartilhe esses dados com ninguém, nem com o assistente.',
 'senha,token,codigo,seguranca,golpe,cpf,cartao'),
('Como falo com um atendente?',
 'Para falar com uma pessoa, procure o atendimento presencial da agência ou os canais oficiais do banco.',
 'atendente,humano,pessoa,falar com alguem,ajuda');
