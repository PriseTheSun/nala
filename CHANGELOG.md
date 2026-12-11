# Changelog da Nala

## 0.6.2 — 2026-12-11

- Notificação após configurar a API orienta a selecionar o modelo, com fechamento ao escolher o modelo ou remover a chave.

## 0.6.1 — 2026-12-11

- Alinhamento de categorias, valores completos e percentuais nos gráficos, com barras junto de cada registro, totais na mesma coluna e remoção de legendas duplicadas.
- Ajuste compartilhado entre chat, comparações por categoria e simulações de metas, preservando a escala dos valores, o Apache ECharts e a leitura no celular.

## 0.6.0 — 2026-12-11

- Gráficos nas respostas da Nala.AI: progresso de metas, distribuição de despesas, comparação de receitas e despesas e gastos recorrentes.
- Apache ECharts como biblioteca global dos gráficos, substituindo Recharts no dashboard, relatórios e visão anual e padronizando barras de metas e simulações.
- Escolha automática de um único formato adequado aos dados, sem seletor de barras ou pizza, com gráficos centralizados no celular e adaptação aos temas claro e escuro.
- Gráficos calculados no servidor a partir dos registros pessoais, sem aceitar números ou código da IA, e preservados junto da mensagem como retrato daquele momento. Tooltips sem HTML e valores acessíveis em texto.

## 0.5.6 — 2026-12-11

- Chat sem checkbox, com sugestões contextuais da IA em tags menores e envio direto ao clicar, protegido contra envios duplicados.
- Integração do chat aos registros atuais de movimentações, metas e recorrências, com distinção entre consultas e propostas de cadastro.
- Contexto financeiro limitado a campos selecionados do usuário autenticado, indicação de listas parciais, aviso de privacidade atualizado e testes de validação.

## 0.5.5 — 2026-12-11

- Identificação de chaves DeepSeek ao colar o token, com tag imediata do provedor e carregamento dos modelos ao usar a chave.

## 0.5.4 — 2026-12-11

- Correção da identificação automática de chaves Google AQ., com suporte ao formato AIza e substituição da seleção manual anterior ao colar outra chave reconhecida.

## 0.5.3 — 2026-12-11

- Identificação automática do provedor pelo formato da chave de IA, seleção manual para formatos ambíguos e campos lado a lado com adaptação para telas pequenas.

## 0.5.2 — 2026-12-11

- Chat com URL limpa, seleção da conversa no estado de navegação da aba e compatibilidade com links antigos, preservando o isolamento por usuário.

## 0.5.1 — 2026-12-11

- Configuração de IA simplificada: tag do provedor e seletor de modelos após informar a chave, com consulta ao catálogo e credencial temporária apenas na aba.

## 0.5.0 — 2026-12-11

- IA local com seleção de OpenAI, Gemini, Claude, Groq, DeepSeek, OpenRouter e APIs compatíveis, incluindo servidores locais.
- Provedor, modelo, URL e chave temporários na aba, usados no chat e na análise mensal sem alterar a preferência salva da conta.

## 0.4.0 — 2026-12-11

- Avisos de novas receitas e despesas no sininho e por e-mail, com fila persistente, retentativas e respeito à revogação.
- Botão Analisar com IA no canto inferior direito do mobile, com ícone do robô contrastante.
- Chave de teste de IA somente na memória da aba e sessão com duração máxima de 45 minutos.

## 0.3.0 — 2026-12-11

- Compartilhamento por switches de Movimentações, Metas e Relatórios, com consentimento específico no convite.
- Lançamentos compartilhados integrados à lista mensal, com avatar e nome do autor e edição restrita ao criador.
- Metas e relatórios compartilhados nas telas habituais, preservando a privacidade dos demais módulos.

## 0.2.0 — 2026-12-10

- Área de movimentações compartilhadas com convite por e-mail, autoria e revogação por qualquer participante.
- Notificações de convite, aceite e encerramento do compartilhamento.
- Chave própria da OpenAI por sessão para testes no ambiente local.
- Botão Analisar com IA fixo no canto inferior esquerdo no mobile.
- Página de changelog e versão do app com verificação a cada commit.

## 0.1.0 — 2026-12-10

- Versão inicial do histórico: finanças pessoais, Nala.AI e layouts responsivos.
