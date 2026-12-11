# Nala — Inteligência em controle financeiro

Publicação na VPS e deploy automático pelo GitHub: [guia de operação](deploy/README.md).

Aplicação local com React 19 + TypeScript, componentes Radix no estilo Shadcn/UI, Tailwind, Montserrat, Lucide e Recharts. API NestJS, autenticação por sessão e PostgreSQL com Prisma.

## Executar

Requisitos: Node.js 22 ou 24, npm e Docker em execução.

```sh
npm install
npm run db:up
npm run db:generate
npm run db:migrate
npm run dev
```

O provisionamento local cria uma credencial aleatória de execução e atualiza `DATABASE_URL` no `.env` com permissão 600. Preserva as demais configurações. A API usa `nala_app`, com acesso aos dados. O papel proprietário das migrações, `nala_migrator`, não aceita login direto. O instalador usa uma credencial temporária para executar o Prisma e remove esse papel ao terminar. A administração local requer acesso ao Docker. A porta do banco escuta somente em loopback.

Ao atualizar uma instalação existente, pare a API antiga, mantenha o volume e execute `npm run db:up`, `npm run db:generate` e `npm run db:migrate` antes de reiniciar a API. A atualização preserva os registros, encerra as sessões anteriores e desativa a senha do antigo papel administrativo do Compose. Para implantações próprias, aplique `prisma migrate deploy` com a credencial de migração do operador e forneça à API apenas a credencial de execução. A API rejeita papéis administrativos na inicialização.

- Aplicação: http://127.0.0.1:5180
- API: http://127.0.0.1:3010/api/health
- PostgreSQL: `127.0.0.1:5440`, banco `nala`

A marca do aplicativo é Nala, com o módulo de conversa Nala.AI. Banco, volume Docker e cookie de sessão são preservados. O identificador técnico `com.financefy.local.openai-api-key` no Chaves do macOS permanece compatível com a credencial já configurada.

O cadastro é aberto, sem convite administrativo, e exige confirmar o e-mail antes de criar a conta. Use **Comece por aqui**, informe o e-mail e abra a mensagem da Nala. No link, clique em **Confirmar e-mail e continuar**; então informe nome, senha de pelo menos 10 caracteres e confirmação da senha. O e-mail confirmado fica bloqueado para edição. Ao criar a conta, a sessão é iniciada automaticamente. Toda nova conta inicia sem lançamentos, recorrências ou metas, sem dados fictícios. Não existe usuário ou senha padrão. Os prompts padrão são configurações do assistente e não acrescentam movimentações ou saldos.

Configure `RESEND_API_KEY` e `REGISTRATION_EMAIL_FROM` somente no servidor, conforme o [guia de envio](deploy/README.md#confirmação-de-e-mail). Sem essas variáveis, solicitar o link retorna indisponibilidade; o login de contas existentes continua funcionando. Não há modo de aprovação automática nem link exposto pela API. A migração mantém os usuários existentes e deixa `emailVerifiedAt` nulo para eles, sem afirmar que seus endereços já foram verificados.

Cada link e autorização de cadastro vale 15 minutos. O link fica no fragmento da URL e é removido ao abrir a página. A confirmação requer um POST explícito para não consumir o link em pré-visualizações de e-mail. O servidor guarda somente hashes dos tokens e entrega a autorização de cadastro em cookie HttpOnly, SameSite=Strict e Secure em produção, com prefixo `__Host-`. A autorização é consumida na mesma transação que cria usuário, estado financeiro e sessão. Há limite persistente de um envio por minuto e três por hora para cada endereço, além de 90 envios por 24 horas para a aplicação e cinco solicitações por hora por IP. O limite por IP é local à instância; os limites por endereço e global sobrevivem a reinícios. Reenvios válidos substituem o link anterior. Não há inclusão automática em listas de marketing.

Os testes de integração de cadastro usam exclusivamente um banco descartável em loopback cujo nome termina em `_test`, com `NALA_REGISTRATION_TESTS=1`. `server/registration.integration.test.ts` cobre a API e transações reais, sem enviar e-mails. Os demais scripts de API criam apenas comprovantes sintéticos nesse banco; não existe atalho correspondente no servidor. O CI prepara esse banco com credencial fictícia e um papel de execução restrito.

Os processos HTTP escutam somente em loopback. O banco usa um volume Docker persistente e não compartilha o serviço do Vizta. `docker compose stop` interrompe o banco sem apagar os dados. Evite `docker compose down -v` se quiser preservá-los.

## Funcionalidades

- Dashboard com receitas, despesas, fluxo financeiro, categorias e próximos compromissos, sem indicador de saldo disponível.
- Entradas, saídas, parcelamentos em até 120 vezes e recorrências mensais, sem exigir cadastro de conta ou cartão.
- Busca, filtros, coluna de parcelas, menu de ações com confirmação de pagamento/recebimento, edição individual, cancelamento individual ou de um parcelamento completo e exportação CSV.
- Metas financeiras com registro manual de aportes.
- Relatórios e Visão anual em Movimentações, com curvas de receitas e despesas de janeiro a dezembro.
- Análise mensal pela Nala em Movimentações, salva automaticamente por conta e mês, com histórico de versões, síntese, observações e próximos passos.
- Chat em tela inteira com IA (OpenAI por padrão e outros provedores na configuração local), histórico por usuário no PostgreSQL, favoritos, renomeação, exclusão, respostas com contexto, reenvio após falha, prompts editáveis e regras protegidas no servidor.
- Rascunhos editáveis no chat para lançamentos, metas e recorrências mensais, com criação somente após revisar e clicar em **Salvar registro**.
- Temas claro, escuro e do sistema, navegação por breadcrumb e notificações Sonner no canto inferior esquerdo.
- Notificações internas, perfil, troca de senha, backup/importação JSON e auditoria no PostgreSQL.

## Regras financeiras

Valores são armazenados como inteiros em centavos. No parcelamento, o usuário informa o número de parcelas (2 a 120) e o valor exato de cada parcela. Esses campos começam vazios; o sistema repete o valor informado e exibe o total da multiplicação, sem rateio ou arredondamento entre parcelas. Datas mensais preservam o dia original, ajustando-o ao último dia dos meses mais curtos. Apenas a primeira parcela pode ser confirmada no cadastro; as seguintes ficam previstas.

Todos os campos monetários ativos usam a mesma máscara de reais (`R$ 1.234,56`), incluindo lançamentos, metas/aportes e rascunhos do chat. A conversão usa strings decimais e centavos inteiros, preservando a precisão e os limites de validação.

No formulário, **Número de parcelas** fica ao lado de **Categoria** e só é habilitado ao escolher **Parcelado**. O total aparece como um resumo textual abaixo das opções de frequência. Ao editar uma parcela existente, esse espaço mostra **Parcela atual**.

Em **Lançamentos do mês**, a coluna Parcelas mostra a posição e o total (ex.: **2 de 12**), ou um traço para registros não parcelados. O menu de três pontos fica na coluna **Ações**, na extremidade direita e separado de Valor, reunindo editar, excluir e **Marcar como pago/recebido**. A confirmação salva a data de hoje, altera somente aquele registro e mantém vencimento, valor e vínculo com o parcelamento/recorrência. **Marcar como pendente** desfaz a confirmação. Na edição de um lançamento parcelado, **Parcela atual** permite informar um inteiro entre 1 e o total existente, sem renumerar ou alterar as demais parcelas. Compras vinculadas a cartões e pagamentos históricos de fatura mantêm as restrições anteriores à alteração direta de status.

A listagem tem **12 lançamentos por página**, com intervalo exibido, total de resultados e navegação Anterior/Próxima. Alterar o mês, a busca ou os filtros volta à primeira página; alterações que reduzem a lista ajustam a página automaticamente. A exportação inclui todos os lançamentos filtrados, e os indicadores/análise continuam considerando o mês completo.

A lista do mês atual soma aos vencimentos desse mês as receitas e despesas anteriores ainda pendentes e vencidas. O vencimento original continua visível; não se cria outro lançamento, não se altera seu valor e não se carrega o resultado restante do mês anterior. Depois da confirmação, o registro anterior permanece consultável na lista do mês da baixa, com sua data de pagamento/recebimento, e deixa de ser carregado como pendência nos meses seguintes. Meses futuros não recebem pendências antecipadamente. A exportação respeita a mesma lista filtrada. Os totais dessa visão de acompanhamento não devem ser somados entre meses: o histórico por vencimento e a Visão anual continuam contando cada lançamento uma única vez.

Contas, Cartões e Faturas, Orçamento e Investimentos foram retirados da navegação, das rotas e dos cadastros do chat. Seus registros históricos continuam preservados nos dados e backups. Novas receitas e despesas não exigem vínculos com esses módulos; lançamentos antigos mantêm os vínculos existentes.

A aba **Visão anual** em Movimentações (`/movimentacoes?view=year`), os relatórios e o resumo mensal usam as mesmas receitas e despesas ativas, agrupadas pelo mês de vencimento. O gráfico compara os doze meses do ano: receitas em curva verde contínua e despesas em curva vermelha tracejada, com valores em reais no tooltip e na tabela. **Previstos** inclui pendências; **Confirmados** considera somente receitas recebidas e despesas pagas. Indicadores anuais e destaques de maior receita/despesa acompanham essa escolha. Empates mostram todos os meses envolvidos; meses sem registros ficam sem pontos/valores, sem presumir equilíbrio financeiro.

O seletor de ano mantém o mês de referência global e troca apenas seu ano. Abrir uma linha mensal seleciona esse mês, limpa os filtros da lista e mostra seus lançamentos. Gráfico e tabela têm rolagem interna no celular. Transferências e pagamentos de faturas históricas não contam novamente como receita ou despesa; cancelados não entram nos totais. O resultado não representa saldo bancário. O módulo separado de Fluxo de caixa foi removido; seu endereço antigo redireciona para a Visão anual, e o atalho do dashboard foi atualizado. A análise com IA continua mensal, disponível nas visualizações de lançamentos e recorrências.

Recorrências são expandidas até os próximos 12 meses, preservando ocorrências já existentes ou canceladas. A leitura e a gravação limitam o trabalho agregado, a lista final a 50.000 lançamentos e o tamanho do documento expandido ao orçamento de uma gravação. Se uma base antiga exceder o limite, a tela permite baixar o original e restaurar uma cópia ajustada. Despesas futuras não cadastradas não são inferidas. Meses sem registros mostram zero. Metas são acompanhamentos manuais; registrar aportes não movimenta dinheiro. Não há integração bancária, corretora ou pagamento real.

## IA

O chat responde usando a OpenAI por padrão, ou o provedor temporário escolhido na aba, e considera as últimas 20 trocas completas da conversa, em ordem. O histórico integral fica no PostgreSQL e pode ser reaberto pela lista de conversas; a URL identifica a conversa para restaurá-la após recarregar. Cada conta acessa apenas seu próprio histórico. Respostas pendentes ou com erro aparecem na conversa e podem ser retomadas; repetir o mesmo identificador de uma mensagem concluída retorna a resposta salva sem uma nova chamada ao provedor.

Sem uma chave configurada no servidor, a API retorna um erro 503 explícito. Não existe resposta demonstrativa substituindo a IA. O indicador distingue chave configurada de conexão verificada por uma resposta real. O módulo Nala.AI ocupa toda a tela, incluindo o espaço usado pelo menu financeiro e pela barra superior nas demais rotas. Possui histórico próprio no desktop e painel recolhível no celular, sem seletor de modelo. O mês é escolhido em **Visão geral** ou **Movimentações**, ao lado de **Novo lançamento**, e serve de referência para todas as rotas; a preferência é conservada neste navegador, separadamente por conta. No rodapé do histórico, avatar e nome levam às configurações; o ícone ao lado tem o rótulo “Voltar às finanças” e retorna ao dashboard. O período financeiro e os detalhes de privacidade ficam em “Sobre este chat”.

O chat mostra até três tags discretas de próximos passos. Na tela inicial, elas são calculadas a partir dos registros e do período selecionado, priorizando situações que precisam de atenção; sem registros, oferecem ajuda para começar. Durante a conversa, as sugestões vêm da IA a cada resposta, acompanhando a última troca e os dados faltantes; se a resposta não trouxer sugestões, a lista fica vazia. Após salvar, as tags mudam para continuar organizando ou conferir o que mudou. No celular, os próximos passos têm rolagem horizontal. O chat responde à pergunta atual; todos os textos da biblioteca e dos guardrails são carregados novamente a cada mensagem e aplicados conforme o contexto.

Ao identificar uma intenção de cadastro, a Nala prepara logo um rascunho com os campos conhecidos e pergunta pelos dados que faltam. É possível completar o formulário ou continuar conversando. As edições atuais acompanham a próxima mensagem e são preservadas no contexto de reenvio após falha. O formulário mais recente permite revisar e clicar em **Salvar registro**; nenhuma mensagem da IA, por si só, cria o registro. Depois do salvamento, um recibo informa o módulo e oferece **Ver registro**, e o estado React recebe os dados atualizados imediatamente.

Esse fluxo cria receitas/despesas, metas e recorrências mensais. Editar ou excluir registros existentes e cadastrar parcelamentos continua nos módulos próprios. Lançamentos futuros devem ficar previstos. Rascunhos antigos de módulos removidos permanecem no histórico, mas não podem criar novos registros. Metas são registros manuais, sem movimentação bancária.

As ações de cada conversa permitem favoritar, renomear e excluir. Favoritos aparecem primeiro; um título escolhido pelo usuário não é substituído pela primeira pergunta. A exclusão pede confirmação e remove as mensagens em cascata; uma resposta ainda em processamento bloqueia a exclusão. Todas as alterações verificam o proprietário no servidor.

A URL do chat permanece em `/orientacao-financeira`. Somente o UUID da conversa e a identificação da conta ficam no estado de navegação da aba (`history.state`), sem mensagens, dados financeiros ou credenciais. Recarregar e usar Voltar/Avançar restaura a seleção daquela entrada; outra conta ignora a seleção anterior. Links antigos com `?conversa=...` são validados e substituídos pela URL limpa, sem acrescentar uma entrada no histórico. Copiar a URL para uma nova aba abre o chat sem selecionar uma conversa; o histórico lateral permite reabri-la. A API continua verificando sessão e propriedade em cada operação: ocultar o UUID não concede acesso nem substitui autorização.

O Bot da Lucide tem estados de entrada, pensando, erro, resposta recebida e aguardando interação. Cada estado tem três variações em **Configurações → Aparência → Animações da Nala.AI**, com prévias, pausa, repetição e escolha por teclado. A seleção é aplicada ao chat e guardada neste navegador em `nala-bot-motion`. As animações respeitam a preferência de movimento reduzido e pausam fora da tela ou com a aba oculta. A resposta chega completa; a animação de resposta recebida não simula transmissão de texto em tempo real.

Para configurar ou substituir a chave com entrada oculta, execute:

```sh
npm run ai:configure
```

No macOS, o comando solicita a chave sem eco no terminal e a armazena no **Chaves do macOS (Keychain)**, no item `com.financefy.local.openai-api-key`. O segredo passa pela entrada padrão do utilitário nativo, sem argumentos de processo ou histórico do shell. O comando verifica a gravação e remove a configuração em texto da chave no `.env`, mantendo somente `OPENAI_API_KEY_SOURCE=keychain`. As demais configurações do banco e da aplicação são preservadas; o arquivo é substituído de forma atômica com permissão `600`.

O backend lê o Chaves na próxima solicitação, incluindo após uma troca de chave. Se o chaveiro estiver bloqueado ou indisponível, a IA fica sem credencial; ela não reutiliza uma chave antiga do ambiente. O Chaves protege o armazenamento, mas o servidor precisa acessar o segredo na memória durante as chamadas. Isso não protege contra comprometimento da conta local ou do processo do servidor.

Em outros sistemas, o comando mantém a chave no `.env` ignorado pelo Git e com permissão restrita. Nesse caso, o arquivo continua sendo texto no disco. Não passe a chave como argumento de terminal nem cole em chats. Na VPS, use o [armazenamento protegido e a entrada oculta](deploy/README.md#segredo-de-ia-na-vps). A API recebe somente o caminho do arquivo:

```dotenv
OPENAI_API_KEY_FILE=/run/secrets/nala-openai/api_key
```

Em desenvolvimento, a API relê a configuração de IA do `.env` na próxima solicitação, sem reinício. O caminho do arquivo é resolvido a partir do projeto, independentemente do diretório de execução. Com `NODE_ENV=production`, o servidor não carrega o `.env` nem o Chaves: as variáveis necessárias, incluindo `DATABASE_URL` e o caminho do segredo, devem ser injetadas pelo ambiente. Reinicie o processo após alterar variáveis; a rotação atômica do arquivo de segredo dispensa reinício. A chave não vai para o frontend nem para os backups financeiros. O chat envia a pergunta, até 20 trocas recentes com rascunhos e recibos, as instruções pessoais, a data, o período e os totais financeiros. A opção de detalhes, desmarcada por padrão e válida para uma mensagem, inclui categorias, metas, recorrências e até 60 lançamentos do mês com descrição, data e valor. O histórico de aportes e os identificadores internos do documento financeiro ficam fora dessa seleção. O aplicativo não acrescenta e-mail nem senha. Não envie informações sensíveis nas mensagens. A integração é validada com dados fictícios. O backup financeiro JSON não inclui conversas nem análises mensais; o backup operacional do PostgreSQL deve incluí-las.

O cliente OpenAI padrão usa HTTPS com destino fixo, bloqueia redirecionamentos e envia `store: false`. Os adaptadores temporários seguem os formatos de cada provedor, descritos na seção de IA local. A chave vai somente no cabeçalho de autenticação. Credenciais presentes por engano no texto são removidas antes do envio; mensagens brutas de erro do provedor não são expostas nem registradas pelo cliente. Isso não altera as políticas de retenção operacional da OpenAI.

Se uma chave for compartilhada em um chat ou outro local indevido, revogue-a no painel da OpenAI e gere uma substituta. Configure a nova credencial diretamente com `npm run ai:configure`, sem enviá-la em mensagens. Apagar o chat ou mudar o armazenamento local não invalida a credencial compartilhada.

`npm run security:check` verifica as permissões locais, as regras efetivas e o índice do Git, além de procurar credenciais OpenAI no código, documentação e build, mesmo sem chave no `.env`. O verificador relata apenas o caminho do arquivo, nunca o valor encontrado. Ele verifica os arquivos atuais; não certifica o histórico do Git nem cópias externas.

### Modelo, prompts e guardrails

O usuário escolhe o modelo em **Configurações** ou **Gerenciador de IA**. A preferência é persistida por conta e usada pelo servidor na próxima resposta. O catálogo consulta a disponibilidade da conta OpenAI e filtra os modelos de texto suportados pelo cliente: GPT-4.1 mini, GPT-4.1, GPT-5.4 mini, GPT-5.4 nano e GPT-5.4. Essa credencial padrão permanece no servidor. A configuração temporária da aba pode substituir o provedor e o modelo sem alterar a preferência salva. Referências de compatibilidade: [GPT-5.4](https://developers.openai.com/api/docs/guides/latest-model?model=gpt-5.4), [GPT-4.1 mini](https://developers.openai.com/api/docs/models/gpt-4.1-mini).

Prompts e guardrails são listas pessoais de título e texto, com criação, leitura, edição e exclusão. Cada chamada lê as listas atuais do PostgreSQL, inclusive em conversas existentes; a versão mais recente de cada prompt é incluída. As instruções gerais orientam chat e análise mensal, enquanto o guardrail **Análise mensal de movimentações** se aplica somente à análise do mês. A ativação antiga dos prompts não exclui silenciosamente textos da biblioteca. Excluir um texto remove sua aplicação nas próximas mensagens, preservando o histórico já respondido. Cada texto aceita até 10.000 caracteres; as duas listas juntas aceitam até 40.000 caracteres. As proteções de privacidade, credenciais e isolamento continuam no servidor.

### Análise mensal em Movimentações

O botão **Analisar com IA**, à direita das abas no desktop e fixo no canto inferior esquerdo no mobile, abre um drawer pelo lado direito e carrega primeiro as análises salvas do mês. O titular escolhe **Analisar mês** ou **Atualizar análise** para enviar os dados indicados na tela e gerar uma resposta usando o modelo da conta. O drawer tem rolagem interna, fechamento por Escape, botão ou clique externo e adapta-se ao celular. A API lê o estado autenticado e calcula os mesmos agregados da lista: vencimentos do mês, pendências anteriores no mês atual e baixas anteriores realizadas no mês consultado; os filtros da lista não limitam essa análise. O campo `carried` discrimina os vencimentos anteriores já incluídos nos totais, sem somá-los novamente. São enviados totais em centavos, valores confirmados/pendentes, categorias, quantidade de registros e data de referência, sem descrições individuais nem dados de contas ou cartões. Confirmações e reversões invalidam a análise anterior, preservando-a no histórico até atualizar. A chave continua exclusivamente no servidor.

A análise também recebe as metas atuais da conta (identificador, nome, objetivo, valor reservado e prazo), os aportes já registrados no mês e cenários calculados pelo sistema. Quando as instruções pedem gráficos de progresso ou poupar para uma meta, a IA pode selecionar até três metas fornecidas. O servidor valida os identificadores e monta os dados dos gráficos; o modelo não fornece valores nem código para desenhá-los. Metas inexistentes ou repetidas são rejeitadas. Sem metas, a instrução protegida pede explicar essa ausência, sem inventar objetivos.

O planejamento distingue a referência com receitas já recebidas do restante previsto, que também inclui receitas a receber. Em ambos os cálculos são descontadas todas as despesas ativas do mês e os aportes em metas registrados no mês até a data da análise, com piso zero. Receitas pendentes permitem um cenário condicionado à sua confirmação, sem serem apresentadas como dinheiro recebido. A simulação começa com **10% como exemplo ajustável**, não uma taxa ideal ou preferência presumida. O controle de 0 a 100% altera apenas a simulação exibida, sem registrar aportes nem modificar o relatório salvo. O valor é calculado em centavos inteiros e limitado ao que falta para a meta; a orientação mostra quanto separar e quanto restaria do resultado previsto fora dessa meta.

Cada gráfico compara **Já reservado** com **Após o aporte simulado**, com valores maiores e escala em reais explicitamente indicada. A escala acompanha os valores comparados para manter pequenos aportes legíveis; o avanço em relação ao objetivo completo aparece separadamente em percentual, com até duas casas e indicação para valores menores que 0,01%. Se ambos os valores forem zero, uma explicação substitui as barras vazias. A referência não é saldo disponível, pode não refletir obrigações não registradas ou valores já reservados de outras formas, e não realiza nenhum aporte. Cenários de metas diferentes são alternativas para o mesmo valor, não aportes simultâneos. Não há juros, repetição mensal ou previsão de data de conclusão.

As metas representam o cadastro na data da análise, mesmo quando o mês consultado é histórico. As bases dos gráficos e o percentual inicial são salvos junto ao texto e preservam os valores daquela geração; reabrir restaura a simulação inicial. Versões antigas, somente textuais ou com gráficos baseados apenas em receitas recebidas, continuam acessíveis sem mudar seus números. Após mudar um guardrail ou uma meta, clique em **Atualizar análise** no rodapé para gerar outra versão com os dados atuais. Uma instrução em texto não cria componentes arbitrários: os gráficos suportados nesta análise são as comparações de metas descritas acima.

O resultado apresenta síntese, até três observações e até três próximos passos. **Instruções da análise** abre diretamente **Gerenciador de IA → Guardrails**. O guardrail específico é instalado uma única vez nas contas existentes; pode ser editado, excluído e restaurado pelo gerenciador. Edições são preservadas. Em meses vazios, o drawer permite consultar análises anteriores ou explica como começar; não chama a IA. Falhas na consulta oferecem **Tentar carregar novamente**, e falhas na geração oferecem **Tentar novamente**, sem resposta fictícia. A análise não cria lançamentos.

Cada resposta é salva automaticamente no PostgreSQL antes de ser entregue ao navegador, com proprietário, mês, data, modelo e quantidade de lançamentos analisados. Fica disponível após recarregar ou entrar novamente na conta. **Análises salvas** permite escolher versões anteriores; **Atualizar análise** cria uma nova versão sem substituir as anteriores. A consulta é paginada em grupos de vinte e não chama o provedor de IA. O servidor continua a geração e o salvamento se o navegador fechar durante a solicitação, desde que o processo da API continue ativo.

Mudanças relevantes nos registros, modelo ou instruções exibem um aviso de desatualização, preservando a análise para consulta. Isso também se aplica a mudanças durante a geração. Trocar o mês consulta seu próprio histórico. `GET /api/ai/monthly-analysis/:month` exige sessão e restringe os registros à conta e mês; `POST /api/ai/monthly-analysis` aceita mês e identificador opcional de solicitação, exige origem permitida e limita a frequência. Repetir uma solicitação já concluída retorna o registro salvo, sem nova chamada à IA. As regras protegidas distinguem resultado de saldo disponível, exigem cautela com dados incompletos e impedem orientação a módulos removidos.

### Imagem de perfil

O perfil permite enviar JPG, PNG ou WebP de até 5 MB, com recorte central e conversão local para JPEG de 384 × 384 pixels antes da gravação. O arquivo original e seus metadados não são armazenados. A imagem é salva no perfil da conta e exibida na navegação.

Há 20 avatares cartoon em `public/avatars/`: dez masculinos e dez femininos. A sugestão inicial escolhe aleatoriamente na coleção correspondente quando o primeiro nome está na lista reconhecida; nomes ambíguos ou desconhecidos usam a coleção completa. Isso é uma sugestão visual, não um cadastro de gênero. A escolha é persistida e pode ser substituída por qualquer avatar ou foto. Backups antigos recebem os novos campos sem apagar seus dados; listas explicitamente vazias continuam vazias. Prompts de geração e origem built-in ImageGen constam em `public/avatars/prompts.json`.

O assistente prepara propostas de novos registros; a criação depende do botão **Salvar registro**, da sessão autenticada e da validação do servidor. Ele não movimenta dinheiro nem edita ou exclui registros existentes por mensagem. Regras de sistema precedem prompts personalizados; isso não garante a ausência de erros de um modelo.

## Aparência e marca

A sidebar financeira pode ser recolhida para uma faixa de ícones de 80 px no desktop. O botão imediatamente antes do breadcrumb, na barra superior, alterna os estados e a preferência fica em `nala-sidebar-collapsed`. As colunas da lateral e do conteúdo acompanham a mudança em 260 ms, respeitando movimento reduzido. No celular, o menu continua como um painel sobreposto. O perfil e o botão de sair ficam na sidebar financeira; a barra superior não mostra o avatar nem o indicador “Tudo salvo”. As ações compartilham tooltips Radix, exibidos por ponteiro ou foco de teclado. Os toasts Sonner ficam sempre no canto inferior esquerdo, com margem de 24 px no desktop e 16 px no celular.

O botão de sol/lua alterna os temas claro e escuro. **Configurações → Aparência** também permite acompanhar o sistema. A escolha fica neste navegador e é aplicada antes da primeira renderização. Os temas compartilham os mesmos componentes, com cores semânticas para superfícies, texto, bordas, controles, gráficos e notificações.

A logo vetorial está em `public/brand/`, com versões clara, escura, monocromática e símbolo compacto. O favicon `public/nala.svg` acompanha o tema do sistema. Os SVGs usam curvas vetoriais e letras convertidas em contornos, sem imagens embutidas ou dependência de fonte. Consulte `public/brand/README.md` para proporções e uso.

## Persistência e segurança

O PostgreSQL guarda usuários, sessões, auditoria, conversas, análises mensais e o estado financeiro de cada usuário. As análises têm índice por conta/mês/data, versões preservadas e exclusão em cascata junto à conta; são independentes da gravação do estado financeiro. Conversas e mensagens têm índices por proprietário/conversa e data, exclusão em cascata junto ao usuário e reserva transacional curta para impedir respostas simultâneas na mesma conversa. A chamada ao provedor de IA ocorre fora da transação. O estado financeiro usa um documento JSONB validado por Zod, com revisão otimista para evitar sobrescritas entre abas. Os cálculos são compartilhados pelo cliente e pelo servidor; o endpoint `/api/finance/summary` executa os cálculos no backend. Nenhum dado financeiro é persistido em `localStorage`.

O endpoint de salvar um rascunho exige autenticação e confere o proprietário da conversa, a etapa atual, o tipo e os campos permitidos, os módulos disponíveis e as regras financeiras. A resposta do modelo nunca é aplicada como uma alteração arbitrária de estado. Criação do registro, incremento da revisão, auditoria do servidor e recibo são gravados na mesma transação, com bloqueio da conversa e do estado financeiro. Repetir o salvamento da mesma etapa, inclusive de forma concorrente, devolve o recibo original sem duplicar o registro. As proteções de revisão continuam impedindo que uma gravação antiga de outra aba sobrescreva esse resultado.

Senhas usam scrypt com salt; tokens de sessão aleatórios são armazenados por hash e entregues em cookies HttpOnly/SameSite. As sessões têm duração absoluta de 45 minutos após o login, sem renovação por atividade. A API aplica o prazo em cada requisição e a aba é encerrada ao atingir o limite, mesmo sem interação. A atualização limita sessões anteriores a no máximo mais 45 minutos. A troca de senha invalida as sessões anteriores. Cada sessão fica vinculada à versão da senha verificada. Operações autenticadas exigem o cabeçalho `X-Nala-User` com o ID obtido em `GET /api/auth/me`. A API verifica a coincidência com a sessão antes de acessar dados. Escritas exigem origem autorizada, os endpoints de autenticação/IA têm limitação de frequência e a auditoria é gerada no servidor, sem ser substituída por importações.

Ainda não há recuperação de senha por e-mail, MFA, liquidação parcial, integração bancária, cotações automáticas, workspaces com mais de dois participantes ou execução autônoma de planos pela IA. A confirmação de e-mail aplica-se a novos cadastros. A publicação requer HTTPS, domínio/origem, infraestrutura de segredos, backups operacionais e configuração do serviço de envio conforme o guia de operação.

## Verificar

```sh
npm test
npm run test:api  # Requer API e banco em execução. Usa e remove contas temporárias.
npm run test:personalization # Perfil, avatar, modelo e CRUD; sem chamadas pagas.
npm run test:conversations # Favoritos, renomeação, exclusão e isolamento; sem chamadas pagas.
npm run test:chat-actions # Rascunhos, validação, isolamento, idempotência e recibos; sem chamadas pagas.
npm run test:monthly-analysis # Guardrail, persistência, versões, paginação e isolamento; sem chamadas pagas.
npm run test:ai-config # Verifica ausência de chave em uma API isolada, sem alterar o .env.
npm run build
npm run security:check
npm audit
```

Com uma chave configurada, `test:api` não faz chamadas pagas por padrão. Para testar o fluxo completo usando apenas dados fictícios: `NALA_TEST_LIVE_AI=1 npm run test:api`.

Os testes financeiros cobrem valores exatos de parcelas, fim de mês, transferências, cartão/fatura, projeções, recorrências, cancelamentos e importação. Os testes monetários cobrem conversão sem ponto flutuante, máscara brasileira, valores negativos e campos vazios. Os testes HTTP cobrem autenticação, isolamento por usuário, revisão concorrente, validação, auditoria, origem, logout, troca de senha, isolamento de conversas, recuperação de resposta interrompida e, no modo de teste real, memória entre mensagens e reenvio sem duplicação.

`test:chat-actions` usa contas temporárias para verificar criação revisada, campos obrigatórios, isolamento, salvamentos concorrentes idempotentes, recibos, conflitos de revisão e preservação do formulário editado em reenvios. Para validar a experiência manualmente, peça uma meta incompleta, altere um valor no formulário, complete o prazo pelo chat, salve e abra **Ver registro**. Confira também erro por valor inválido, retorno às finanças, temas claro/escuro e formulário de uma coluna no celular. As verificações visuais e seus limites estão em `design-qa.md`.

## Organização

- `src/pages`: telas dos módulos.
- `src/components`: componentes visuais e formulários.
- `src/lib/finance.ts`: cálculos financeiros determinísticos.
- `src/lib/model.ts`: contratos e validação de dados.
- `src/lib/chat-actions.ts`: catálogo, contratos e validação dos cadastros pelo chat.
- `server/main.ts`: API NestJS, autenticação, persistência e integração de IA.
- `server/chat-actions.ts`: resposta estruturada, aplicação transacional e recibos dos rascunhos.
- `src/lib/monthly-analysis.ts`, `server/monthly-analysis.ts` e `server/monthly-analysis-history.ts`: agregados mensais, análise estruturada e histórico persistente.
- `prisma`: schema e migrações do PostgreSQL.
- `scripts/test-api.mjs`: testes de integração HTTP.

Os overrides de `deepmerge-ts` e `effect` atualizam dependências transitivas da CLI Prisma 6 para versões corrigidas, mantendo a compatibilidade da aplicação com o schema usado aqui.

Para verificar o modelo selecionado e a aplicação de alterações nos prompts e guardrails com dados fictícios: `NALA_TEST_LIVE_AI=1 npm run test:personalization`. Esse modo realiza duas chamadas à OpenAI.

## Changelog e versão do app

O menu **Changelog e versão** mostra o histórico de `src/data/releases.json`. A versão atual deve ser a mesma no `package.json` e no `package-lock.json`. Antes de cada commit, execute:

```sh
npm run release:prepare -- patch "Descrição da mudança"
# Use minor para funcionalidades novas; major para alterações incompatíveis.
git add package.json package-lock.json src/data/releases.json CHANGELOG.md
```

Revise o histórico junto às alterações de código. `npm run hooks:install` instala neste clone um pre-commit que verifica os arquivos **staged** e bloqueia commits sem incremento de versão ou com histórico divergente. O comando respeita hooks já configurados. O CI também verifica a versão em relação ao commit anterior. Hooks locais não são transportados pelo clone nem impedem o uso deliberado de `--no-verify`. O script prepara arquivos; não faz commit, push ou publicação.

## Chave própria de IA no ambiente local

**Configurações → Inteligência artificial** e **Gerenciador de IA → Modelo de inteligência** permitem escolher **OpenAI, Google Gemini, Anthropic/Claude, Groq, DeepSeek, OpenRouter ou Outra API compatível / IA local**. Cole a chave e clique em **Usar chave**. O formato é identificado no navegador para OpenAI (prefixos de projeto/serviço e assinatura legada), Google Gemini (`AIza` e `AQ.`), Anthropic/Claude, Groq, OpenRouter e DeepSeek (prefixo `sk-` seguido de 32 letras minúsculas ou dígitos). A tag aparece ao colar o token, antes de clicar em **Usar chave**, sem consultar serviços. A identificação é uma sugestão pelo formato; o acesso só é confirmado ao consultar o catálogo daquele provedor. Depois, uma tag identifica a IA e o seletor lista os modelos retornados. Chave/provedor e provedor/modelo ficam lado a lado, empilhando apenas em telas de até 360 px. Chaves que não correspondem aos formatos reconhecidos revelam a seleção manual sem enviar o token. O prefixo `sk-` sozinho não determina o provedor. **Escolher provedor** também permite configurar outra API ou IA local sem autenticação. A escolha manual preserva a chave digitada. Colar outra chave reconhecida retoma a identificação automática mesmo após escolher um provedor; um endpoint personalizado explicitamente configurado é preservado. Não há tentativas em múltiplos provedores, nem fallback após uma rejeição. A seleção vale imediatamente nesta aba e não renova o prazo da chave. **Trocar chave** abre o formulário novamente; **Remover** descarta a configuração. Tokens não precisam começar com `sk-`. O recurso aparece somente em desenvolvimento, acessível por loopback, sem proxy de produção. Provedor, modelo, URL e chave ficam somente na memória da aba, sem localStorage, sessionStorage, IndexedDB, cookie ou armazenamento no servidor. Expiram em até 45 minutos; recarregar, fechar a aba, trocar a senha ou encerrar a sessão os descarta.

O campo de chave é limpo após a ativação, sem requisição de gravação. `GET /api/ai/local-key` retorna apenas a disponibilidade do recurso. `GET /api/ai/local-models` consulta o catálogo com a chave explícita, antes de selecionar um modelo; não usa cache de credenciais nem envia contexto financeiro. Falhas de autenticação ou catálogo vazio mantêm o formulário disponível para nova tentativa, sem ativar a chave. Somente status/modelos, chat e análise mensal recebem os cabeçalhos `X-Nala-Local-AI-*`. A API usa a credencial explícita daquela requisição e o modelo temporário, sem alterar a preferência salva na conta. O seletor passa a mostrar o modelo desta aba. As análises registram o modelo efetivamente utilizado, mas não a chave nem a URL. Retirar a configuração restaura a configuração padrão; uma falha no provedor escolhido não aciona outro provedor nem usa a chave do servidor como fallback.

Os provedores predefinidos usam destinos fixos. A opção **Outra API compatível** usa Chat Completions com autenticação Bearer, URL base HTTPS pública ou HTTP/HTTPS em localhost, e permite escolher JSON, JSON Schema ou apenas instruções de formato. Servidores sem autenticação no próprio computador aceitam chave vazia: por exemplo Ollama em `http://127.0.0.1:11434/v1` ou LM Studio em `http://127.0.0.1:1234/v1`. A descoberta de modelos usa `GET /models` (Claude com paginação e OpenRouter com [`GET /models/user`](https://openrouter.ai/docs/api/api-reference/models/list-models-filtered-by-user-provider-preferences-privacy-settings-and-guardrails)). A API personalizada precisa expor um catálogo compatível. APIs com outro protocolo/autenticação precisam de adaptador; apenas colar uma chave não garante compatibilidade. Não inclua credenciais na URL. Destinos de rede privada e metadados são recusados, com exceção explícita do loopback para IA local; o endereço DNS é validado e fixado na conexão. Redirecionamentos não são seguidos. O modelo precisa produzir o JSON do chat/análise; respostas são validadas antes de salvar ou exibir.

Chat e análise mensal usam o mesmo adaptador. Gemini utiliza sua [API de compatibilidade](https://aistudio.google.com/docs/openai); Claude utiliza a [API Messages com ferramentas estruturadas](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview); [Groq](https://console.groq.com/docs/api-reference), [DeepSeek](https://api-docs.deepseek.com/api/create-chat-completion/) e [OpenRouter](https://openrouter.ai/docs/api_reference/overview) usam seus endpoints de Chat Completions. O contexto financeiro vai ao provedor escolhido, sujeito às políticas e custos desse provedor. Não registre cabeçalhos `X-Nala-Local-AI-*` em proxies/diagnóstico. O recurso continua bloqueado em produção e conexões externas.

O comando `npm run ai:configure` continua específico para a credencial OpenAI padrão no Keychain do macOS. A seleção de outros provedores acontece no campo temporário, para testes locais em uma máquina confiável. Não distribua chaves no código frontend; produção continua usando o gerenciador de segredos do servidor. Referência: [boas práticas da OpenAI](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety).

## Compartilhamento de módulos

1. Em **Configurações → Compartilhamento de módulos**, informe o e-mail e escolha **Movimentações**, **Metas** e/ou **Relatórios** pelos switches. Não é necessário dar um nome ao compartilhamento. Pelo menos um módulo deve estar ativo.
2. O convite por e-mail informa os módulos e explica que os dados existentes e futuros serão compartilhados. O destinatário entra com o e-mail convidado e confirma explicitamente o aceite. Antes disso, nenhum módulo é liberado. O link vale por 72 horas.
3. **Movimentações** reúne receitas e despesas de ambos diretamente em **Lançamentos do mês**, com avatar e nome do autor. Não existe uma aba separada de compartilhadas nem é preciso copiar lançamentos. Filtros, paginação, valores do mês, visão anual e CSV consideram os registros autorizados; o CSV inclui a autoria. Recorrências compartilhadas aparecem como ocorrências na lista, enquanto a gestão das regras continua com o autor. Ações de editar, confirmar e excluir ficam disponíveis somente para quem criou o lançamento.
4. **Metas** mostra os objetivos autorizados na tela habitual, identificados pelo autor. Cada pessoa registra aportes somente nas próprias metas. **Relatórios** combina totais, gráficos e categorias: a API desse módulo não devolve os lançamentos individuais. Quando há dados compartilhados, a exportação é um resumo por indicador e categoria.
5. Qualquer participante pode encerrar em Configurações. Os dados da outra pessoa deixam de aparecer e os próprios registros são preservados. Para mudar o conjunto de módulos, encerre e envie outro convite para obter um novo aceite. Autorizações são bilaterais: o compartilhamento entre A e B não libera os contatos de B para A.

O dashboard, as configurações, credenciais, conversas e contexto da IA continuam pessoais. Os dados recebidos por compartilhamento não são gravados no documento financeiro do destinatário nem incluídos no seu backup JSON. A análise com IA continua usando apenas seus registros pessoais, com indicação na tela de Movimentações quando a lista está compartilhada.

Convite enviado/recebido, aceite e encerramento geram notificações persistentes no sininho, mesmo que os alertas financeiros estejam desligados. As notificações atualizam a cada 30 segundos. Os módulos compartilhados atualizam a cada 15 segundos e ao recuperar o foco; consultas e escritas verificam as permissões no servidor a cada solicitação. A revogação bloqueia o acesso imediatamente no servidor. Cópias anteriormente exportadas não podem ser recolhidas.

Novas receitas e despesas geram avisos para o autor e os participantes com Movimentações ativas. Abrange lançamentos manuais, parcelas, novas recorrências, importações e registros confirmados pelo chat. Edições, baixas e a reapresentação de projeções existentes não geram avisos duplicados. Os avisos e a intenção de envio de e-mail são gravados na mesma transação do lançamento. Metas/Relatórios isolados não recebem detalhes de movimentações.

O worker da API tenta entregar os e-mails a cada 15 segundos, com fila persistente em `AppNotification`, retentativas graduais e chave de idempotência por aviso. O e-mail contém um aviso e link autenticado; autor, descrição e valor ficam no sininho/app. E-mails ainda pendentes para a outra pessoa são cancelados se o compartilhamento for revogado. Falhas não desfazem o lançamento nem apagam o aviso. Sem configuração de e-mail, a fila aguarda; falhas repetidas ficam em `emailStatus = failed` para acompanhamento operacional. A janela de repetição respeita as [24 horas de idempotência do Resend](https://resend.com/changelog/idempotency-keys).

O envio usa a configuração do cadastro (`RESEND_API_KEY`, `REGISTRATION_EMAIL_FROM`, `APP_ORIGIN`). Sem ela, o convite informa indisponibilidade e não concede acesso. O token fica armazenado por hash e chega pelo fragmento da URL, removido ao abrir e transferido para cookie HttpOnly antes do login. Limites persistentes: cinco convites por remetente/hora, três por destinatário/hora e noventa por dia na aplicação; tentativas com falha de envio também contam.

A migração `20261211020000_sharing_modules` adiciona as permissões à estrutura de compartilhamento. Convites antigos mantêm o consentimento original, restrito aos registros selecionados, sem liberar módulos completos automaticamente. Esses registros anteriores aparecem na listagem mensal, com autoria; cópias idênticas a originais já visíveis não são contadas novamente. Cópias com alterações independentes são preservadas. Endereços antigos com `view=shared` redirecionam para Lançamentos do mês. O backup operacional PostgreSQL deve incluir `SharedLedger`, `SharedTransaction` e `AppNotification`.

Os testes de integração utilizam exclusivamente banco descartável `_test`, e-mails simulados e nenhuma chamada paga de IA. Cobrem escopo por módulo, aceite, autoria, privacidade dos relatórios, revogação, compatibilidade dos convites anteriores e ausência de acesso transitivo.
