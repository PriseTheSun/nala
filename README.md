# Nala — Inteligência em controle financeiro

Aplicação local com React + TypeScript, componentes Radix no estilo Shadcn/UI, Tailwind, Montserrat, Lucide e Recharts. API NestJS, autenticação por sessão e PostgreSQL com Prisma.

## Executar

Requisitos: Node.js 22 ou 24, npm e Docker em execução.

```sh
npm install
cp .env.example .env
# Defina a mesma senha em POSTGRES_PASSWORD e DATABASE_URL.
npm run db:up
npm run db:generate
npm run db:migrate
npm run dev
```

Neste ambiente, o `.env` já foi criado com uma senha aleatória, as migrações foram aplicadas e o banco está ativo. Não substitua esse arquivo pelo exemplo se pretende manter o banco existente.

- Aplicação: http://127.0.0.1:5180
- API: http://127.0.0.1:3010/api/health
- PostgreSQL: `127.0.0.1:5440`, banco `nala`

A marca do aplicativo é Nala, com o módulo de conversa Nala.AI. Banco, volume Docker e cookie de sessão são preservados. O identificador técnico `com.financefy.local.openai-api-key` no Chaves do macOS permanece compatível com a credencial já configurada.

Use **Comece por aqui** na tela inicial para cadastrar sua conta. Toda nova conta inicia com contas, cartões, lançamentos, recorrências, orçamentos, metas e investimentos vazios, sem dados fictícios. Não existe usuário ou senha padrão. Os prompts padrão são configurações do assistente e não acrescentam movimentações ou saldos.

Os processos HTTP escutam somente em loopback. O banco usa um volume Docker persistente e não compartilha o serviço do Vizta. `docker compose stop` interrompe o banco sem apagar os dados. Evite `docker compose down -v` se quiser preservá-los.

## Funcionalidades

- Dashboard com indicadores, fluxo financeiro, categorias, próximos compromissos e orçamento.
- Entradas, saídas, transferências, parcelamentos em até 120 vezes e recorrências mensais.
- Busca, filtros, confirmação, edição individual, cancelamento individual ou de um parcelamento completo e exportação CSV.
- Contas com saldo inicial e saldos calculados; cartões, limites, faturas presentes/futuras, pagamento e reversão do pagamento.
- Orçamento por categoria/mês, cópia do mês anterior, metas com registro de aportes e acompanhamento manual de investimentos.
- Relatórios e projeção de caixa de 3, 6 ou 12 meses.
- Chat em tela inteira com a OpenAI, histórico por usuário no PostgreSQL, favoritos, renomeação, exclusão, respostas com contexto, reenvio após falha, prompts editáveis e regras protegidas no servidor.
- Temas claro, escuro e do sistema, navegação por breadcrumb e notificações Sonner no canto inferior esquerdo.
- Notificações internas, perfil, troca de senha, backup/importação JSON e auditoria no PostgreSQL.

## Regras financeiras

Valores são armazenados como inteiros em centavos. Os centavos residuais de parcelamentos são distribuídos nas primeiras parcelas. Datas mensais preservam o dia original, ajustando-o ao último dia dos meses mais curtos. Apenas a primeira parcela pode ser confirmada no cadastro; as seguintes ficam previstas.

Transferências não contam como receita ou despesa. Compras no cartão entram na competência informada como **primeiro vencimento**; não há associação automática a uma fatura a partir da data de compra. O fechamento do cartão é informativo nesta versão. O saldo bancário muda quando a fatura é paga. O pagamento não cria uma segunda despesa. Compras de faturas já pagas não podem ser editadas ou excluídas pela interface sem desfazer o pagamento.

Recorrências são expandidas em uma janela futura de 12 meses e conforme o horizonte das projeções, preservando ocorrências já existentes ou canceladas. Despesas variáveis futuras não cadastradas não são inferidas. Metas e investimentos são acompanhamentos manuais; registrar aportes ou atualizar ativos não movimenta contas automaticamente. Não há integração bancária, corretora ou pagamento real.

## IA

O chat responde usando a OpenAI e considera as últimas 20 trocas completas da conversa, em ordem. O histórico integral fica no PostgreSQL e pode ser reaberto pela lista de conversas; a URL identifica a conversa para restaurá-la após recarregar. Cada conta acessa apenas seu próprio histórico. Respostas pendentes ou com erro aparecem na conversa e podem ser retomadas; repetir o mesmo identificador de uma mensagem concluída retorna a resposta salva sem uma nova chamada ao provedor.

Sem uma chave configurada no servidor, a API retorna um erro 503 explícito. Não existe resposta demonstrativa substituindo a IA. O indicador distingue chave configurada de conexão verificada por uma resposta real. O módulo Nala.AI ocupa toda a tela, incluindo o espaço usado pelo menu financeiro e pela barra superior nas demais rotas. Possui histórico próprio no desktop e painel recolhível no celular, sem seletor de modelo. O mês é escolhido em **Visão geral**, ao lado de **Novo lançamento**, e serve de referência para todas as rotas; a preferência é conservada neste navegador, separadamente por conta. O link “Voltar às finanças” retorna ao dashboard. O período financeiro e os detalhes de privacidade ficam em “Sobre este chat”. O chat mostra até três bullets clicáveis calculados a partir dos registros do usuário e do período selecionado, priorizando atrasos, saldo negativo, déficit e orçamento ultrapassado, seguidos por sobra prevista, categorias e metas. Sem registros, mostra sugestões para começar, sem inferir uma situação financeira positiva. Durante uma conversa, os bullets ficam recolhidos em “Sugestões para o seu momento”. O chat responde à pergunta atual; todos os textos da biblioteca e dos guardrails são carregados novamente a cada mensagem e aplicados conforme o contexto.

As ações de cada conversa permitem favoritar, renomear e excluir. Favoritos aparecem primeiro; um título escolhido pelo usuário não é substituído pela primeira pergunta. A exclusão pede confirmação e remove as mensagens em cascata; uma resposta ainda em processamento bloqueia a exclusão. Todas as alterações verificam o proprietário no servidor.

O Bot da Lucide tem estados de entrada, pensando, erro, resposta recebida e aguardando interação. Cada estado tem três variações em **Configurações → Aparência → Animações da Nala.AI**, com prévias, pausa, repetição e escolha por teclado. A seleção é aplicada ao chat e guardada neste navegador em `nala-bot-motion`. As animações respeitam a preferência de movimento reduzido e pausam fora da tela ou com a aba oculta. A resposta chega completa; a animação de resposta recebida não simula transmissão de texto em tempo real.

Para configurar ou substituir a chave com entrada oculta, execute:

```sh
npm run ai:configure
```

No macOS, o comando solicita a chave sem eco no terminal e a armazena no **Chaves do macOS (Keychain)**, no item `com.financefy.local.openai-api-key`. O segredo passa pela entrada padrão do utilitário nativo, sem argumentos de processo ou histórico do shell. O comando verifica a gravação e remove a configuração em texto da chave no `.env`, mantendo somente `OPENAI_API_KEY_SOURCE=keychain`. As demais configurações do banco e da aplicação são preservadas; o arquivo é substituído de forma atômica com permissão `600`.

O backend lê o Chaves na próxima solicitação, incluindo após uma troca de chave. Se o chaveiro estiver bloqueado ou indisponível, a IA fica sem credencial; ela não reutiliza uma chave antiga do ambiente. O Chaves protege o armazenamento, mas o servidor precisa acessar o segredo na memória durante as chamadas. Isso não protege contra comprometimento da conta local ou do processo do servidor.

Em outros sistemas, o comando mantém a chave no `.env` ignorado pelo Git e com permissão restrita. Nesse caso, o arquivo continua sendo texto no disco. Não passe a chave como argumento de terminal nem cole em chats. Para produção, injete a credencial usando o gerenciador de segredos da hospedagem:

```dotenv
OPENAI_API_KEY=sua-chave
```

Em desenvolvimento, a API relê a configuração de IA do `.env` na próxima solicitação, sem reinício. O caminho do arquivo é resolvido a partir do projeto, independentemente do diretório de execução. Com `NODE_ENV=production`, o servidor não carrega o `.env` nem o Chaves: todas as variáveis necessárias, incluindo `DATABASE_URL`, devem ser injetadas pelo ambiente. Reinicie o processo após alterá-las. A chave não vai para o frontend nem para os backups financeiros. O provedor recebe a pergunta, o histórico recente, o mês selecionado e um resumo de valores por categoria, metas e projeções; o aplicativo não acrescenta e-mail nem senha. Não envie informações sensíveis nas mensagens. A integração é validada com dados fictícios. O backup financeiro JSON não inclui as conversas; o backup operacional do PostgreSQL deve incluí-las.

O cliente do provedor usa HTTPS com destino fixo, bloqueia redirecionamentos e envia `store: false`. A chave vai somente no cabeçalho de autenticação. Credenciais presentes por engano no texto são removidas antes do envio; mensagens brutas de erro do provedor não são expostas nem registradas pelo cliente. Isso não altera as políticas de retenção operacional da OpenAI.

Se uma chave for compartilhada em um chat ou outro local indevido, revogue-a no painel da OpenAI e gere uma substituta. Configure a nova credencial diretamente com `npm run ai:configure`, sem enviá-la em mensagens. Apagar o chat ou mudar o armazenamento local não invalida a credencial compartilhada.

`npm run security:check` verifica as permissões locais, as regras efetivas e o índice do Git, além de procurar credenciais OpenAI no código, documentação e build, mesmo sem chave no `.env`. O verificador relata apenas o caminho do arquivo, nunca o valor encontrado. Ele verifica os arquivos atuais; não certifica o histórico do Git nem cópias externas.

### Modelo, prompts e guardrails

O usuário escolhe o modelo em **Configurações** ou **Gerenciador de IA**. A preferência é persistida por conta e usada pelo servidor na próxima resposta. O catálogo consulta a disponibilidade da conta OpenAI e filtra os modelos de texto suportados pelo cliente: GPT-4.1 mini, GPT-4.1, GPT-5.4 mini, GPT-5.4 nano e GPT-5.4. A chave permanece exclusivamente no servidor. Referências de compatibilidade: [GPT-5.4](https://developers.openai.com/api/docs/guides/latest-model?model=gpt-5.4), [GPT-4.1 mini](https://developers.openai.com/api/docs/models/gpt-4.1-mini).

Prompts e guardrails são listas pessoais de título e texto, com criação, leitura, edição e exclusão. Cada chamada do chat lê as listas atuais do PostgreSQL, inclusive em conversas existentes; a versão mais recente de cada prompt é incluída. A ativação antiga dos prompts não exclui silenciosamente textos da biblioteca. Excluir um texto remove sua aplicação nas próximas mensagens, preservando o histórico já respondido. Cada texto aceita até 10.000 caracteres; as duas listas juntas aceitam até 40.000 caracteres. As proteções de privacidade, credenciais e isolamento continuam no servidor.

### Imagem de perfil

O perfil permite enviar JPG, PNG ou WebP de até 5 MB, com recorte central e conversão local para JPEG de 384 × 384 pixels antes da gravação. O arquivo original e seus metadados não são armazenados. A imagem é salva no perfil da conta e exibida na navegação.

Há 20 avatares cartoon em `public/avatars/`: dez masculinos e dez femininos. A sugestão inicial escolhe aleatoriamente na coleção correspondente quando o primeiro nome está na lista reconhecida; nomes ambíguos ou desconhecidos usam a coleção completa. Isso é uma sugestão visual, não um cadastro de gênero. A escolha é persistida e pode ser substituída por qualquer avatar ou foto. Backups antigos recebem os novos campos sem apagar seus dados; listas explicitamente vazias continuam vazias. Prompts de geração e origem built-in ImageGen constam em `public/avatars/prompts.json`.

O assistente não dispõe de ferramentas para movimentar dinheiro ou alterar lançamentos. Regras de sistema precedem prompts personalizados; isso não garante a ausência de erros de um modelo.

## Aparência e marca

A sidebar financeira pode ser recolhida para uma faixa de ícones de 80 px no desktop. O botão logo após o breadcrumb, na barra superior, alterna os estados e a preferência fica em `nala-sidebar-collapsed`. No celular, o menu continua como um painel sobreposto. O perfil e o botão de sair ficam somente na sidebar; a barra superior não mostra o avatar nem o indicador “Tudo salvo”. As ações compartilham tooltips Radix, exibidos por ponteiro ou foco de teclado. Os toasts Sonner ficam sempre no canto inferior esquerdo, com margem de 24 px no desktop e 16 px no celular.

O botão de sol/lua alterna os temas claro e escuro. **Configurações → Aparência** também permite acompanhar o sistema. A escolha fica neste navegador e é aplicada antes da primeira renderização. Os temas compartilham os mesmos componentes, com cores semânticas para superfícies, texto, bordas, controles, gráficos e notificações.

A logo vetorial está em `public/brand/`, com versões clara, escura, monocromática e símbolo compacto. O favicon `public/nala.svg` acompanha o tema do sistema. Os SVGs usam curvas vetoriais e letras convertidas em contornos, sem imagens embutidas ou dependência de fonte. Consulte `public/brand/README.md` para proporções e uso.

## Persistência e segurança

O PostgreSQL guarda usuários, sessões, auditoria, conversas e o estado financeiro de cada usuário. Conversas e mensagens têm índices por proprietário/conversa e data, exclusão em cascata junto ao usuário e reserva transacional curta para impedir respostas simultâneas na mesma conversa. A chamada à OpenAI ocorre fora da transação. O estado financeiro usa um documento JSONB validado por Zod, com revisão otimista para evitar sobrescritas entre abas. Os cálculos são compartilhados pelo cliente e pelo servidor; o endpoint `/api/finance/summary` executa os cálculos no backend. Nenhum dado financeiro é persistido em `localStorage`.

Senhas usam scrypt com salt; tokens de sessão aleatórios são armazenados por hash e entregues em cookies HttpOnly/SameSite. As sessões expiram após 7 dias. A troca de senha invalida as sessões anteriores. Escritas exigem origem autorizada, os endpoints de autenticação/IA têm limitação de frequência e a auditoria é gerada no servidor, sem ser substituída por importações.

Esta é uma primeira versão full stack para execução local, não uma implantação pública de produção. Ainda não há recuperação de senha por e-mail, verificação de endereço, MFA, liquidação parcial, integração bancária, cotações automáticas, multiusuários por workspace ou execução de planos pela IA. Para publicar, prepare HTTPS, domínio/origem, infraestrutura de segredos, backups operacionais e serviço de recuperação de conta.

## Verificar

```sh
npm test
npm run test:api  # Requer API e banco em execução. Usa e remove contas temporárias.
npm run test:personalization # Perfil, avatar, modelo e CRUD; sem chamadas pagas.
npm run test:conversations # Favoritos, renomeação, exclusão e isolamento; sem chamadas pagas.
npm run test:ai-config # Verifica ausência de chave em uma API isolada, sem alterar o .env.
npm run build
npm run security:check
npm audit
```

Com uma chave configurada, `test:api` não faz chamadas pagas por padrão. Para testar o fluxo completo usando apenas dados fictícios: `NALA_TEST_LIVE_AI=1 npm run test:api`.

Os testes financeiros cobrem arredondamento de parcelas, fim de mês, transferências, cartão/fatura, projeções, recorrências, cancelamentos e importação. Os testes HTTP cobrem autenticação, isolamento por usuário, revisão concorrente, validação, auditoria, origem, logout, troca de senha, isolamento de conversas, recuperação de resposta interrompida e, no modo de teste real, memória entre mensagens e reenvio sem duplicação.

## Organização

- `src/pages`: telas dos módulos.
- `src/components`: componentes visuais e formulários.
- `src/lib/finance.ts`: cálculos financeiros determinísticos.
- `src/lib/model.ts`: contratos e validação de dados.
- `server/main.ts`: API NestJS, autenticação, persistência e integração de IA.
- `prisma`: schema e migrações do PostgreSQL.
- `scripts/test-api.mjs`: testes de integração HTTP.

Os overrides de `deepmerge-ts` e `effect` atualizam dependências transitivas da CLI Prisma 6 para versões corrigidas, mantendo a compatibilidade da aplicação com o schema usado aqui.

Para verificar o modelo selecionado e a aplicação de alterações nos prompts e guardrails com dados fictícios: `NALA_TEST_LIVE_AI=1 npm run test:personalization`. Esse modo realiza duas chamadas à OpenAI.
