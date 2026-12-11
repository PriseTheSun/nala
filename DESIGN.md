---
name: Nala
description: Inteligência em controle financeiro
colors:
  primary: "#205d48"
  primary-hover: "#184b39"
  canvas: "#fafbf8"
  surface: "#ffffff"
  surface-raised: "#ffffff"
  border: "#dce5de"
  light: "#edf3ee"
  text: "#25352e"
  muted: "#5e7065"
  on-accent: "#ffffff"
  focus: "#6c9c80"
  control-focus: "#86b49c"
  danger: "#ad4139"
  danger-button: "#a84a43"
  warning: "#866026"
  dark-primary: "#9bc8aa"
  dark-canvas: "#101915"
  dark-surface: "#16241d"
  dark-surface-raised: "#1c2e24"
  dark-border: "#344a3c"
  dark-light: "#21342a"
  dark-text: "#e6efe8"
  dark-muted: "#a8b9ae"
  dark-danger: "#f2a399"
  dark-warning: "#e7c18a"
  dark-focus: "#9bc8aa"
  dark-button-primary: "#89b99b"
  dark-button-hover: "#a3ccb1"
  dark-button-text: "#102218"
  auth-paper: "#fafbf9"
  auth-ink: "#202c26"
  auth-muted: "#626b65"
  auth-green: "#245842"
  auth-brand-description: "#e0e9dd"
  income: "#146c43"
  income-soft: "#e8f5ed"
  income-border: "#b5dcc4"
  expense: "#b93835"
  expense-soft: "#fff0ee"
  expense-border: "#efc3bd"
  pending-soft: "#fff5da"
  pending-border: "#e6d09a"
  expense-category-1: "#b43c3a"
  expense-category-2: "#d05a50"
  expense-category-3: "#a54a64"
  expense-category-4: "#b66c35"
  expense-category-5: "#a7543a"
  expense-category-6: "#bd6451"
  expense-category-7: "#8f3a4b"
  expense-category-8: "#bb604d"
  expense-category-9: "#9e6560"
  dark-income: "#79d9a4"
  dark-income-soft: "#163c2b"
  dark-income-border: "#31664a"
  dark-expense: "#ff9a91"
  dark-expense-soft: "#422825"
  dark-expense-border: "#80514a"
  dark-pending-soft: "#3c321c"
  dark-pending-border: "#796136"
  dark-expense-category-1: "#ff9a91"
  dark-expense-category-2: "#e67d70"
  dark-expense-category-3: "#d58ca1"
  dark-expense-category-4: "#dfa568"
  dark-expense-category-5: "#cc896e"
  dark-expense-category-6: "#e6ab9a"
  dark-expense-category-7: "#bd7888"
  dark-expense-category-8: "#d98b75"
  dark-expense-category-9: "#cda09a"
typography:
  headline:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "27px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.7
  label:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "14px"
    fontWeight: 500
  help:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.6
  chat-draft-title:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "15px"
    fontWeight: 600
  chat-draft-input:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "13px"
    fontWeight: 400
  chat-meta:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "11px"
    fontWeight: 400
  chat-suggestion:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
  auth-display:
    fontFamily: "Montserrat, sans-serif"
    fontSize: "clamp(30px, 3vw, 42px)"
    fontWeight: 700
    lineHeight: 1.18
    letterSpacing: "-0.035em"
rounded:
  control: "8px"
  surface: "12px"
  navigation: "6px"
  badge: "5px"
  modal: "14px"
  avatar: "50%"
  suggestion: "20px"
  scrollbar: "4px"
spacing:
  control-gap: "8px"
  compact-gap: "12px"
  mobile-inset: "16px"
  surface-gap: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.control}"
    typography: "{typography.label}"
    padding: "10px 15px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    typography: "{typography.label}"
    padding: "10px 15px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    typography: "{typography.label}"
    padding: "10px 15px"
  button-danger:
    backgroundColor: "{colors.danger-button}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.control}"
    typography: "{typography.label}"
    padding: "10px 15px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
    width: "100%"
  navigation-active:
    backgroundColor: "{colors.light}"
    textColor: "{colors.primary}"
    rounded: "{rounded.navigation}"
    padding: "10px 12px"
  badge-success:
    backgroundColor: "{colors.income-soft}"
    textColor: "{colors.income}"
    rounded: "{rounded.badge}"
    padding: "5px 8px"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.surface}"
    padding: "23px"
  model-selector:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "10px 34px 10px 12px"
    width: "100%"
  avatar-filter-selected:
    backgroundColor: "{colors.light}"
    textColor: "{colors.primary}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  button-primary-dark:
    backgroundColor: "{colors.dark-button-primary}"
    textColor: "{colors.dark-button-text}"
    rounded: "{rounded.control}"
    typography: "{typography.label}"
    padding: "10px 15px"
  button-primary-dark-hover:
    backgroundColor: "{colors.dark-button-hover}"
  conversation-menu:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.surface}"
    padding: "6px"
  toast:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.surface}"
  chat-draft:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.surface}"
    padding: "20px"
  chat-suggestion:
    backgroundColor: "{colors.income-soft}"
    textColor: "{colors.income}"
    rounded: "{rounded.suggestion}"
    typography: "{typography.chat-suggestion}"
    padding: "7px 13px"
  chat-suggestion-hover:
    backgroundColor: "{colors.income-soft}"
    textColor: "{colors.income}"
---

# Design System: Nala

## Overview

Nala — Inteligência em controle financeiro é a identidade confirmada para a aplicação existente. Este documento registra o sistema implementado; não propõe uma nova direção visual nem uma metáfora de marca. A fonte normativa é a implementação atual, considerando `src/theme.css`, carregado após `src/styles.css` e os estilos de autenticação, e `src/bot-motion.css`, carregado por último para as variantes do bot. Rascunhos e sugestões do chat preservam a marca e os temas aprovados.

Montserrat, os verdes e as superfícies tonais unem os módulos financeiros, as configurações e a Nala.AI nos temas claro e escuro. Bordas discretas e espaço entre seções organizam formulários e informações. O chat ocupa a viewport completa, com histórico próprio, sem a barra lateral ou a barra superior financeiras.

**Key Characteristics:**
- Montserrat em toda a interface, com hierarquia por tamanho e peso.
- Verde para ações e estados selecionados, com contraste adaptado aos temas claro e escuro.
- Painéis com raio de superfície e ritmo entre seções compartilhados.
- Chat em tela cheia com navegação própria; módulos financeiros conectados por breadcrumbs.

Extração de `src/theme.css`, `src/styles.css`, `src/pages/Auth.css`, `src/App.tsx`, `src/pages/Dashboard.tsx`, `src/pages/Transactions.tsx`, `src/components/TransactionActions.tsx`, `src/components/AnnualMovements.tsx`, `src/lib/monthly-movements.ts`, `src/lib/monthly-analysis.ts`, `src/lib/annual-movements.ts`, `src/lib/finance.ts`, `src/pages/Settings.tsx`, `src/pages/Auth.tsx`, componentes compartilhados e `src/lib/theme.tsx`/`store.tsx`. A marca vetorial deriva da imagem fornecida “Apresentação da identidade visual nala.png”. PRODUCT.md permanece ausente; não foi criada uma nova tese de produto.

## Colors

A paleta combina verdes com superfícies quase brancas no tema claro e superfícies verdes profundas no tema escuro. Os valores da abertura YAML são normativos; tokens com prefixo `dark-` registram os valores de `html[data-theme="dark"]`.

### Primary

- **Verde Nala** (`primary`): ações principais, seleção e destaque funcional. `primary-hover` é o estado de passagem do botão principal.
- **Verde de autenticação** (`auth-green`): variante local do formulário claro. No modo escuro segue `dark-primary`.
- **Ação no tema escuro** (`dark-button-primary`, `dark-button-hover`, `dark-button-text`): fundo e texto específicos do botão principal; não confundir com o verde usado em ícones e links.

### Neutral

- **Fundo do aplicativo** (`canvas`) e **superfície** (`surface`): diferenciam o espaço de trabalho dos painéis, navegação e controles.
- **Borda suave** (`border`) e **fundo selecionado claro** (`light`): limites dos painéis e seleção de filtros.
- **Texto principal** (`text`) e **texto auxiliar** (`muted`): conteúdo e ajuda, com equivalentes `dark-` para manter legibilidade.
- **Campo**: reutiliza `surface`, `border` e `text`; não possui uma paleta independente.
- **Autenticação** (`auth-paper`, `auth-ink`, `auth-muted`): tokens locais do formulário claro com arte lateral; no tema escuro recebem canvas, texto e texto auxiliar do aplicativo. A descrição junto à marca usa `auth-brand-description` sobre verde nos dois temas.

Estados funcionais: `focus` é usado no seletor de mês; os contornos globais existentes preservam `control-focus`. `danger` colore erros e ações destrutivas, enquanto o botão de exclusão mantém `danger-button`; `warning` identifica avisos. O selo positivo usa `income`, `income-soft` e `income-border`. `surface-raised` diferencia menus e notificações no tema escuro.

### Financial meaning

Entradas e receitas usam `income`; saídas, despesas e pagamentos de fatura usam `expense`, incluindo valores, ícones, indicadores e séries dos gráficos. Os sufixos `-soft` e `-border` definem fundos e bordas suaves. Resultado positivo usa verde e negativo usa vermelho; transferências e cancelamentos permanecem neutros. Sinais +/−, setas, títulos e legendas acompanham as cores. O gráfico de categorias de despesas usa nove tons quentes `expense-category-*`, com legenda textual; sem dados, usa a borda neutra do tema.

Tags de categoria acompanham a direção financeira. Tags de status identificam concluído/pago em verde, previsto/pendente em âmbar (`warning`, `pending-soft`, `pending-border`) e atrasado em vermelho. A cor do status descreve a situação, enquanto a cor do valor descreve entrada ou saída. Cada tema possui valores próprios; despesas permanecem distinguíveis das ações destrutivas do token `danger`.

## Typography

**Família:** Montserrat, com fallback sans-serif. Os papéis da abertura YAML registram os estilos compartilhados observados, sem impor uma nova escala proporcional.

- **Headline:** título de página no desktop. Reduz para 24 px em até 1000 px e 23 px em até 900 px.
- **Title:** título de painel; os títulos internos também usam variantes locais de 14 e 15 px.
- **Body:** tamanho base do documento. Descrições de página e diversas linhas de interface usam 14 px; textos da biblioteca usam 13 px com entrelinha 1,8.
- **Label:** rótulos comuns e botões. O seletor de modelo tem rótulo próprio de 13 px e peso 600.
- **Help:** instruções curtas e metadados. Textos de ajuda devem continuar legíveis e associados ao campo.
- **Chat:** título do rascunho, campos, metadados e tags têm papéis locais documentados na abertura YAML. Em até 600 px, os campos do rascunho usam 16 px; os tamanhos menores não substituem a tipografia base do aplicativo.
- **Auth display:** título específico de login/cadastro, sem promover seu tamanho à aplicação inteira.

## Layout

As rotas financeiras autenticadas usam barra superior de 70 px e conteúdo central com largura máxima de 1600 px. Acima de 900 px, a barra lateral sticky e o conteúdo compartilham as colunas do grid: a lateral expandida mede 220 px entre 901 e 1250 px, 246 px entre 1251 e 1599 px e 260 px a partir de 1600 px. O controle imediatamente antes do breadcrumb, na barra superior, recolhe a primeira coluna para 80 px; a preferência persiste por navegador em `nala-sidebar-collapsed`. A assinatura vira símbolo de 36 × 36 px, os links mantêm ícones e tooltips, e perfil e saída ficam na base. O conteúdo tem padding de 22 px no topo, 34 px nas laterais e 36 px no rodapé. Em até 900 px, a navegação mantém um drawer de 250 px com botão de fechar, independente da preferência desktop; o conteúdo perde a margem lateral, a barra superior passa a 60 px e o padding do conteúdo fica em 18 px 16 px 30 px.

O ritmo compartilhado entre painéis é `surface-gap`. Painéis têm padding de 23 px no desktop e 19 px 16 px em até 900 px. Configurações ocupa toda a largura disponível da área de conteúdo; não usar a largura máxima antiga de 900 px para essa página. Formulários com duas colunas passam a uma em até 900 px.

A rota Nala.AI usa um `main` próprio com altura `100dvh`, sem menu financeiro, topbar financeira ou padding externo. As mensagens rolam internamente. O histórico próprio tem 260 px no desktop; em até 900 px, recolhe e abre sobre a conversa com largura `min(280px, 85%)`. O cabeçalho local tem mínimo de 96 px e padding de 18 px 32 px; no celular, 88 px e 14 px 16 px. Mostra breadcrumbs e o título da conversa, com acesso ao histórico e ao tema. Autores continuam identificados para leitores de tela sem nomes repetidos nas mensagens.

O rascunho fica junto à resposta, com duas colunas de campos e intervalo de 16 px. Em até 600 px, usa uma coluna, intervalo de 14 px, padding de 16 px e ações empilhadas. Tags de próximos passos ficam antes do compositor; nesse mesmo breakpoint seguem uma linha rolável horizontalmente, com cada item limitado a 85% da largura e scrollbar discreta de 3 px. As sugestões iniciais permanecem centralizadas e podem quebrar linha.

O seletor de mês aparece nas ações do dashboard e de Movimentações, antes de “Novo lançamento”. Na aba Visão anual, dá lugar ao seletor de ano, que altera somente o ano do período global e preserva o mês. Em até 900 px, essas ações ficam abaixo do título; em até 520 px, o seletor divide a linha com o botão e adapta sua largura. O período selecionado é compartilhado entre as rotas e persiste por conta em `nala-month:<userId>`; esse armazenamento guarda somente a preferência de período, não registros financeiros.

O gráfico anual ocupa 320 px de altura e preserva largura mínima de 600 px para mostrar janeiro a dezembro. Em até 700 px, passa a 280 px de altura, mostra instrução de rolagem horizontal e empilha os destaques de maior receita e despesa. Gráfico e tabela rolam em suas próprias regiões, sem ampliar a página.

A galeria de avatares usa dez colunas de até 72 px, cinco em até 1200 px e cinco colunas flexíveis em até 700 px. As ações e editores de texto empilham no celular. A autenticação mantém duas áreas no desktop; em até 980 px, oculta a arte e usa um cabeçalho compacto sobre o formulário.

## Elevation & Depth

Painéis comuns são planos, separados por borda e fundo. Não recebem sombra no bloco final de estilos. A profundidade permanece nos elementos sobrepostos existentes: modal (`0 20px 90px #0b1f1830`), informação flutuante do chat (`0 8px 35px #273d1f18`) e botão principal (`0 1px 2px #163c2010`, sombra discreta). O modal usa fundo escurecido e desfoque de 3 px. O menu de conversa usa `0 12px 32px #0002` e o toast usa `0 8px 28px #0002`, ambos sobre `surface-raised`.

Botões e links transitam cor, fundo e sombra em 160 ms; as tags do chat usam 140 ms com `ease-out`. A navegação móvel usa transformação em 200 ms. No desktop, as colunas da lateral e do conteúdo transitam juntas em 260 ms com `cubic-bezier(0.16, 1, 0.3, 1)`; rótulos reaparecem por opacidade em 180 ms. `prefers-reduced-motion: reduce` elimina transições e animações, inclusive essa expansão, e desliga a rolagem suave.

## Shapes

Os raios normativos distinguem painel (`surface`), controle (`control`), navegação (`navigation`), selo (`badge`), modal (`modal`), avatar circular (`avatar`) e tag do chat (`suggestion`). O raio `scrollbar` pertence ao indicador fino de rolagem das tags. Bordas dos painéis e campos têm 1 px; a seleção de avatar usa borda de 2 px. Fotos usam recorte central com `object-fit: cover` dentro do círculo.

A máscara orgânica e a arte da autenticação são elementos locais desse fluxo. Sua forma não é um requisito para os painéis da área autenticada.

## Components

### Buttons

Botões principais, outline, ghost e danger compartilham Montserrat, padding e raio de controle. No tema escuro, o botão principal usa sua combinação específica de fundo claro e texto verde profundo. A altura mínima normal é 40 px. O botão principal escurece ao passar o ponteiro; outline altera fundo e borda; ghost ganha fundo suave e texto verde. Desabilitados têm opacidade 0,5 e cursor de indisponibilidade. O foco global é contorno de 3 px com afastamento de 3 px. Botões somente com ícone e botões do chat possuem medidas locais; não tratar 40 px como garantia de todos os alvos.

### Cards / Containers

Painéis usam a superfície do tema, borda suave, raio de superfície e ausência de sombra. O cabeçalho alinha conteúdo pelo topo, mantém descrição abaixo do título e permite quebra de ações quando necessário. A biblioteca de IA usa linhas separadas por borda e espaçamento de 24 px, com conteúdo textual integral e quebra de palavras longas.

### Inputs / Fields

Campos comuns usam a superfície do tema, têm altura mínima de 42 px, padding de 10 px 12 px e raio de controle. Labels ficam acima, ajuda abaixo e erros são escritos em texto. Textareas da biblioteca podem ser redimensionados verticalmente, com mínimo de 180 px. Login/cadastro conserva controles de 50 px e sua regra local de foco; os inputs usam 16 px em até 980 px.

Campos monetários ativos usam `MoneyInput`, compartilhado pelos lançamentos, metas/aportes e rascunhos do chat. A máscara mostra `R$ 1.234,56`, com dois centavos, separador de milhar, teclado decimal e numerais tabulares. Reutiliza a aparência de `Input`; no celular usa 16 px. Valor vazio continua vazio, sem assumir zero. Os limites produzem mensagens de validação. O valor enviado e mantido no estado é inteiro em centavos.

Parcelamentos exigem número de parcelas entre 2 e 120 e valor exato da parcela, ambos sem valor inicial presumido. O valor de um lançamento simples não preenche automaticamente o parcelado. O resumo anuncia quantidade × valor e total exato; não há estimativa nem distribuição de centavos. A edição individual usa o rótulo “Valor desta parcela” e permite alterar “Parcela atual”, um inteiro obrigatório entre 1 e o total existente, informado na dica do campo. Alterar esse número não renumera as demais parcelas nem muda seus valores ou vencimentos.

Categoria e Número de parcelas compartilham duas colunas, inclusive no celular. O campo de quantidade permanece visível e desabilitado em Uma vez/Todo mês; selecionar Parcelado o habilita e o torna obrigatório. Na edição de uma parcela, o mesmo espaço contém Parcela atual habilitado; registros simples mantêm a quantidade desabilitada. O antigo painel destacado foi removido: quantidade, valor e total aparecem em um resumo textual discreto, com 12 px e entrelinha 1,6, abaixo das opções de frequência. Os botões de frequência expõem a seleção com `aria-pressed`.

### Navigation

A navegação financeira por grupo usa ícone e rótulo; o item ativo tem fundo `light`, texto `primary` e peso 600. Os breadcrumbs usam links reais para ancestrais e `aria-current` no contexto atual. No chat, “Visão geral” retorna ao dashboard e “Nala.AI” abre uma nova conversa quando há uma conversa selecionada; o título selecionado fica no cabeçalho logo abaixo. O histórico do chat é independente do menu financeiro. O mês não aparece em nenhum menu: seus controles ficam no dashboard e em Movimentações e compartilham a mesma preferência. O perfil no rodapé da barra lateral é um link para configurações. A barra superior financeira não exibe avatar nem os rótulos “Tudo salvo”/“Salvando…”.

Movimentações reúne as abas Lançamentos do mês, Visão anual e Recorrências, nessa ordem. A consulta `?view=year` abre a visão anual e mantém a seleção após recarregar. Fluxo de caixa não tem item próprio no menu; sua rota anterior redireciona para `/movimentacoes?view=year`. O link “Ver visão anual”, no painel “No seu radar” do dashboard, leva ao mesmo destino.

O rodapé do histórico do chat também mostra avatar e nome, com link para configurações. Ao lado, “Voltar às finanças” é um link para o dashboard com alvo de 40 × 40 px e ícone `LogOut` girado 180°; sua ação é retornar às finanças, sem encerrar a sessão.

### Chips

Selos são compactos, com raio `badge`, padding de 5 px 8 px e texto de 12 px. Os tons verde, vermelho e âmbar usam texto, fundo suave e borda de seus papéis financeiros; o tom neutro usa a borda do tema. Selos de status não substituem mensagens explicativas.

As sugestões do chat são tags clicáveis com fundo `income-soft`, texto `income`, borda `income-border` e altura mínima de 36 px. Sugestões de atenção usam âmbar com os tokens de pendência. Hover reforça a borda com a cor do texto; o foco segue o contorno global e o estado desabilitado tem opacidade 0,55. Até três sugestões são produzidas pela IA conforme a última troca e os dados faltantes. A tela inicial usa sugestões baseadas no estado financeiro; uma resposta sem sugestões mantém a lista vazia. Após salvar, as tags oferecem continuar organizando ou conferir o que mudou. Não há bullets nem disclosure de sugestões.

### Chat drafts

A resposta pode preparar um formulário parcial para lançamento de receita/despesa, meta ou recorrência mensal, sem solicitar conta ou cartão. O contêiner usa superfície, borda e raio compartilhados, com título, marcador “Rascunho” e instrução para revisar. Campos desconhecidos ficam vazios; a pessoa pode completar pelo formulário ou pela conversa. Edições atuais acompanham a próxima mensagem e seu reenvio após falha, preservando esse contexto. Só o rascunho da etapa mais recente permanece editável; etapas anteriores mostram um resumo.

“Salvar registro” é a ação explícita que valida e cria o registro. Durante o envio, os campos e a ação ficam desabilitados; erros permanecem no formulário com `role="alert"`. O sucesso troca o formulário por recibo com `role="status"`, módulo de destino e “Ver registro”, e atualiza os dados financeiros exibidos. A IA não edita nem exclui registros existentes.

Lançamentos futuros ficam previstos. Parcelamentos continuam no módulo Movimentações e exigem quantidade e valor exato da parcela. Rascunhos históricos de módulos removidos mantêm o resumo, mas ficam indisponíveis para novos cadastros.

### Model selector

O seletor aparece em configurações e no gerenciador de IA, com largura máxima de 440 px. A rota do chat não exibe seletor, mas utiliza a preferência salva na conta. Carregamento, modelo indisponível e erro de consulta têm estados explícitos. A escolha é salva na conta e informa as próximas respostas do chat e análises mensais.

### Profile image

O avatar comum mede 35 px; a versão pequena, 29 px; o preview do editor, 96 px, reduzindo para 72 px em até 700 px. A galeria contém vinte ilustrações (dez em cada grupo) e filtros “Todos”, “Masculinos” e “Femininos”. O usuário pode escolher qualquer ilustração. Upload aceita JPG, PNG ou WebP de até 5 MB, com preparação e erro informados. Imagem ausente ou que falha usa as duas primeiras letras do nome como fallback.

### Text library

Prompts e guardrails compartilham abas, listagem, editor de título/texto e ações de criar, editar e excluir. A exclusão usa confirmação; o editor mostra contagem de caracteres, erro e salvamento. A interface informa que os textos gerais salvos passam a orientar chat e análise mensal, inclusive em conversas existentes. O guardrail “Análise mensal de movimentações” tem o selo Movimentações e orienta especificamente a análise do mês. O link “Instruções da análise” abre essa aba; se a regra for excluída, o gerenciador oferece recriá-la. Preservar esse feedback ao acrescentar novos estados.

### Monthly transaction list

A coluna Parcelas apresenta “N de total” com numerais tabulares e sem quebra de linha; lançamentos simples mostram travessão com o rótulo acessível “Não parcelado”. A tabela mantém rolagem horizontal interna no celular. O vencimento original permanece visível; quando o lançamento vem de um mês anterior, uma linha auxiliar de 12 px em âmbar informa “De [mês e ano]”. Após a baixa, outra linha mostra “Pago em” ou “Recebido em” e a data de confirmação. Valores de receita continuam verdes e de despesa vermelhos; o status confirmado usa verde independentemente da direção financeira.

A tabela usa 16 px de padding horizontal nas células, mantendo os valores alinhados à direita. Descrição recebe 32% da largura, mínimo de 240 px e quebra de texto longo. A coluna Ações fica na extremidade direita, com título visível, largura mínima de 72 px e padding horizontal de 8 px. Cabeçalho e menu alinham à direita, separados de Valor pelo espaçamento, sem linha vertical. A rolagem horizontal permanece interna no celular.

A lista exibe até doze lançamentos por página, depois da busca e dos filtros. O rodapé apresenta intervalo/total, mês e controles Anterior/Próxima com Página N de total, tooltips e extremos desabilitados. Mudanças de mês, busca, filtros ou visualização retornam à primeira página; remoções e mudanças de status mantêm uma página válida. Os controles ficam à direita no desktop e ocupam uma segunda linha no celular. A nota de vencimentos anteriores permanece abaixo. Exportação usa todos os resultados filtrados; indicadores e análise usam o mês completo, independentemente da página.

O menu de reticências reutiliza o botão ghost de 40 px, tooltip com o nome do lançamento e menu Radix em portal com a superfície elevada compartilhada. Aberto, o gatilho recebe fundo suave e texto verde. Receitas e despesas sem cartão oferecem “Marcar como recebido” ou “Marcar como pago”; após a confirmação, a opção vira “Marcar como pendente”. A confirmação usa a data atual e altera somente o lançamento escolhido; desfazer remove a data de baixa. Vencimento, valor, grupo de parcelas e vínculo de recorrência são preservados. “Editar lançamento” abre o editor existente e “Excluir lançamento” abre a confirmação, sem excluir ao abrir o menu. Pagamentos de fatura históricos não exibem esse menu; lançamentos vinculados a cartão não oferecem a baixa individual. Ações ficam desabilitadas durante o salvamento.

No mês atual real, a lista e os indicadores incluem receitas e despesas ativas pendentes com vencimento anterior ao mês. Essa inclusão não transporta o resultado líquido nem o saldo do mês passado e não replica registros. Uma baixa de vencimento antigo permanece na lista do mês em que foi confirmada; não continua sendo carregada nos meses seguintes. Meses passados ou futuros não recebem pendências antigas ainda abertas. A data e o registro originais continuam preservados.

Quando há vencimentos anteriores incluídos, os indicadores discriminam o valor próprio do mês e o valor anterior já somado. Um aviso informativo aparece antes dos filtros, com título de 14 px, explicação de 13 px limitada a 75ch e separador discreto. Ele explica a composição e que a visão anual conta cada lançamento somente no seu vencimento original. Dashboard e Relatórios continuam usando a base por vencimento; os totais mensais com essa inclusão não devem ser somados para reconstruir o anual.

### Gráficos compartilhados

Apache ECharts é o único motor de gráficos do projeto. `src/lib/echarts.ts` registra apenas barras, linhas, pizza, grade, tooltip, acessibilidade e renderizador SVG; `EChart` compartilha tema, resize e descarte de instâncias. Rótulos e valores dos registros são dados, nunca código, HTML ou opções livres. Os tooltips usam texto vetorial (`richText`) e os gráficos não animam. Valores completos permanecem disponíveis em texto ou tabela, inclusive para leitores de tela.

A aplicação escolhe um único formato, sem seletor de barras/pizza. Metas, recorrências e comparações de receitas/despesas usam barras. Distribuições por categoria usam pizza somente com duas a cinco partes e participação mínima de 5%; os demais casos usam barras. Séries temporais mantêm linhas ou colunas conforme a comparação. Os zeros são reais, e meses sem lançamentos permanecem lacunas; não criar valores artificiais para preencher gráficos vazios.

No chat, cada gráfico acompanha a resposta e preserva os registros daquele momento. A IA indica somente a fonte e, quando necessário, nomes de metas; o servidor autenticado calcula os valores. Figuras usam superfície, borda e raio de 12 px, rótulos de 12 px e valores tabulares. No celular, ocupam toda a largura da conversa, com margens laterais iguais, sem o recuo reservado ao avatar. A pizza fica centralizada e a legenda passa para baixo; categoria, valor e percentual mantêm colunas comuns. Nas comparações em barras, cada categoria aparece uma vez, com valor completo e percentual alinhados na mesma linha e a barra logo abaixo. Todas as barras partem da mesma margem e usam a mesma escala em reais. Nomes longos quebram sem deslocar a coluna dos valores. Os valores das metas ficam alinhados em linhas.

### Monthly analysis and annual movements

Movimentações oferece “Analisar com IA” à direita da barra de abas em Lançamentos do mês e Recorrências. O botão fica oculto na Visão anual, pois a análise continua sendo mensal. A barra compartilha a linha divisória, com ações em extremidades opostas; em até 700 px, o botão ocupa uma segunda linha alinhada à direita. O antigo painel entre indicadores e abas foi removido.

A análise mensal usa a mesma coleção completa da lista e dos indicadores: vencimentos do mês, pendências anteriores somente no mês atual e baixas de vencimentos antigos feitas no mês selecionado. Busca e filtros não alteram essa base. O agregado de vencimentos anteriores é informado separadamente, mas já está incluído nos totais e não pode ser somado outra vez. A assinatura versão 4 identifica essa base; análises antigas mantêm conteúdo e valores salvos, com aviso de desatualização quando necessário. O texto padrão do guardrail acompanha a regra, sem reescrever instruções personalizadas já existentes.

A análise abre em um drawer Radix pela direita, com largura de até 560 px e altura de 100dvh; no celular ocupa a largura disponível. Cabeçalho e rodapé permanecem visíveis e o conteúdo rola internamente. A entrada usa 280 ms com curva exponencial de saída, e o fechamento 180 ms; movimento reduzido elimina ambas. O foco inicial vai ao título, fica contido no drawer e retorna ao botão ao fechar; Escape, botão fechar e clique externo permitem sair. O fundo usa o overlay existente, sem desfoque.

Abrir carrega as análises salvas da conta e do mês; só solicita a primeira geração automaticamente quando não há histórico e existem lançamentos. Cada resposta é persistida no servidor antes de aparecer como salva. Reabrir, recarregar e entrar novamente permitem consultar o histórico sem chamar a IA. O seletor “Análises salvas”, acima do texto, mostra data, horário, modelo e a indicação “Mais recente”; permite carregar versões anteriores em grupos de vinte. “Atualizar análise” cria uma nova versão e preserva as anteriores.

No rodapé fixo, “Instruções da análise” fica à esquerda e “Atualizar análise” à direita. Ambos usam o mesmo estilo de link: Montserrat 12 px/600, verde semântico, ícone de 15 px, fundo transparente e sublinhado no hover. A área de interação tem ao menos 40 px de altura. Os rótulos podem quebrar no celular mantendo as extremidades; a ação fica desabilitada durante consulta/geração e oferece a recuperação correspondente em caso de erro. A explicação sobre preservar versões permanece no corpo.

Quando solicitados nas instruções, até três gráficos de metas aparecem após os próximos passos. O planejamento abre com restante previsto e receitas a receber; explica a condição de recebimento e a referência com valores já recebidos. Um slider de 0 a 100%, inicialmente 10% como exemplo ajustável, recalcula as simulações sem criar aportes. O controle tem 40 px de altura e operação por teclado. Os valores de resumo e o percentual selecionado usam 20 px para facilitar a leitura; essa escala já existe nos indicadores do aplicativo. A escolha é temporária e a versão salva conserva o percentual inicial.

Cada figura tem nome/objetivo, orientação concreta de quanto separar e quanto restaria, duas barras de “Já reservado” e “Após o aporte simulado”, percentual do objetivo e valor ainda faltante. A escala em reais é declarada e acompanha os valores comparados, sem representar a meta inteira; isso mantém um aporte pequeno legível diante de uma meta grande. O progresso total aparece separadamente, com até duas casas decimais e indicação “menos de 0,01%” quando necessário. Duas séries zeradas cedem lugar a uma explicação. A reserva usa o tom secundário e o cenário usa receita/verde, com rótulos independentes da cor. Barras de 12 px com rótulos e valores completos alinhados acima, valores e orientação em 16 px, textos secundários em 14 px e intervalo de 32 px entre figuras. Título e objetivo ficam em linhas próprias; a figura é separada por uma borda superior simples. No celular, os textos quebram naturalmente e o corpo mantém rolagem interna.

Uma nota distingue simulação de saldo disponível ou aporte executado; múltiplas metas são alternativas para o mesmo valor. As bases e a simulação inicial fazem parte da versão salva e não recebem dados atuais ao consultar o histórico. Versões anteriores mantêm seus números e explicam a atualização necessária para incluir receitas a receber. Mudanças nas metas também mostram o aviso de desatualização. O Gerenciador de IA informa o suporte a gráficos de metas e a necessidade de atualizar análises após editar instruções.

Consulta e geração têm estados de carregamento separados, com o Bot animado. Falha de consulta oferece “Tentar carregar novamente”; falha de geração oferece “Tentar novamente”. A geração fica desabilitada no mês vazio, mas o histórico continua acessível. Alterações nos dados relevantes, modelo ou instruções mostram aviso em âmbar com ícone e texto, sem apagar a resposta, inclusive quando ocorrem durante a geração. O mês selecionado determina o histórico consultado. Síntese, observações e próximos passos usam uma coluna, intervalo de 24 px e os tokens dos temas existentes. Os metadados informam salvamento automático, data, modelo e quantidade de registros. O rodapé explica o mês completo e permite abrir as instruções.

A Visão anual compara os doze meses do ano selecionado pelas receitas e despesas ativas registradas, agrupadas pelo vencimento original, sem aplicar os filtros da lista. Cada lançamento entra uma única vez; a inclusão de pendências e baixas antigas na lista mensal não duplica o anual nem transfere valores para o mês da baixa. “Previstos” inclui recebidos, pagos e pendentes; “Confirmados” considera somente receitas recebidas e despesas pagas. A escolha atualiza indicadores anuais, curvas, destaques e tabela. Os indicadores também discriminam recebido/pago e pendente; o resultado é receitas menos despesas, sem representar saldo disponível.

Receitas usam curva verde contínua e despesas curva vermelha tracejada, com pontos, legenda textual e unidade R$ explícita. O tooltip mostra mês e valores; a descrição acessível e a tabela oferecem os valores completos, com links de navegação operáveis por teclado. Meses sem lançamentos aparecem como lacunas nas curvas e travessões na tabela; ausência de registros não indica equilíbrio. O ano vazio mostra uma explicação e “Novo lançamento”. Os destaques preservam todos os meses empatados no maior valor positivo; seus valores de 18 px e numerais tabulares reutilizam a tipografia já existente, sem criar um token global. Abrir um mês pela tabela atualiza o período global, limpa busca/tipo/status e volta a Lançamentos do mês. Consultar a visão anual não grava dados financeiros nem chama a IA.

O dashboard mostra somente receitas e despesas na faixa de indicadores, com duas colunas e uma em até 700 px. Não mostra saldo disponível, patrimônio investido nem orçamento. Contas, Cartões e Faturas, Orçamento e Investimentos não têm rotas ou itens de navegação ativos; seus dados históricos são preservados.

### Appearance

O tema aceita “Claro”, “Escuro” e “Sistema” em configurações. O controle rápido alterna claro/escuro na autenticação, na barra financeira e no chat, com rótulo acessível que anuncia a ação. A preferência fica em `nala-theme`; sem escolha salva, segue o sistema e acompanha suas mudanças. `public/theme-init.js` aplica o tema antes da primeira pintura, e o provider mantém `data-theme` e `color-scheme` no elemento HTML.

### Brand

A assinatura vetorial mantém a folha arredondada, as três barras ascendentes, a curva de crescimento e o wordmark `nala.` da referência fornecida. `public/brand` contém assinatura clara, negativa e monocromática, além do símbolo compacto; `public/nala.svg` é o favicon adaptativo. O wordmark usa Montserrat Bold convertida em curvas, com licença SIL OFL incluída. Preservar a proporção do SVG; o componente exibe a assinatura em 144 × 40 px, ou 134 × 38 px no histórico do chat, e o símbolo em 40 × 40 px. A autenticação usa explicitamente a versão negativa sobre verde em ambos os temas. As ilustrações raster da autenticação e os avatares existentes mantêm a proveniência anterior; os novos assets de marca são vetoriais.

### Conversation actions

Cada conversa tem menu de ações com favoritar/desfavoritar, renomear e excluir. Favoritas aparecem primeiro; dentro de cada grupo, prevalece a atualização mais recente. O diálogo de nome aceita até 100 caracteres e preserva nomes personalizados após novas respostas. Excluir exige confirmação e informa a remoção das mensagens; erros ficam no diálogo, e ações ocupadas são desabilitadas. As mudanças são persistidas com verificação de proprietário no servidor; uma resposta pendente impede exclusão com erro 409.

### Bot feedback

O ícone é o `Bot` do Lucide, com traço de 1,7: 30 px no cabeçalho do chat, 40 px na recepção e 48 px nas prévias. Os cinco estados têm três variantes cada, selecionáveis em Configurações → Aparência → “Animações da Nala.AI”. O disclosure contém cinco grupos de três radios, controles “Pausar prévias”/“Reproduzir prévias” e “Repetir”. As escolhas são aplicadas ao chat e persistem por navegador em `nala-bot-motion`; a primeira variante de cada estado é o padrão.

| Estado | Variantes | Duração da animação no chat |
| --- | --- | --- |
| Entrada | Boas-vindas, Desenhar, Aproximar | 1000 ms; o estado de entrada dura 1100 ms |
| Pensando | Analisar, Processar, Explorar | Ciclos de 2000, 1200 e 2800 ms, respectivamente |
| Erro | Negar, Alertar, Recuar | Dois ciclos de 800, 900 e 1000 ms, respectivamente |
| Respondendo | Conversar, Explicar, Celebrar | Ciclos de 900, 1300 e 1400 ms; o gesto auxiliar de Conversar usa 600 ms |
| Aguardando interação | Respirar, Observar, Acenar | Ciclos de 3000, 3600 e 3200 ms; Respirar também pisca em 4000 ms |

“Respondendo” identifica a apresentação de uma resposta já recebida: o estado dura 2600 ms após a resposta completa, sem streaming. As prévias de entrada e erro usam ciclos contínuos de 2800 ms para comparação; os erros no chat permanecem finitos. A área de status anuncia o estado com `aria-live="polite"`; o ícone é decorativo.

A galeria mantém três opções por linha, com superfície, borda e seleção nos tokens existentes. Em até 520 px, reduz espaçamento e padding para caber no celular. Animações pausam fora da viewport, com documento oculto ou pelo controle da galeria. Movimento reduzido elimina as animações e mostra um aviso na galeria, preservando estado e cor; o indicador de carregamento também respeita essa preferência.

### Tooltips

As ações usam tooltip Radix em portal, visível por hover ou foco de teclado, com provider global de 350 ms de atraso e intervalo de 100 ms sem repetir o atraso. O botão compartilhado encaminha a referência do elemento e deriva o texto do tooltip explícito, título, rótulo acessível ou texto do botão, nessa ordem; `tooltip={false}` o desativa. Ações nativas e links relevantes recebem o mesmo wrapper. O tooltip complementa os rótulos acessíveis.

O balão usa texto do tema como fundo e canvas como cor do texto, raio de 6 px, padding de 8 px 11 px e texto de 12 px. A largura máxima é `min(280px, calc(100vw - 24px))`, com quebra de palavras, distância de 7 px do alvo e margem de colisão de 12 px. Os links da barra lateral mostram o tooltip à direita, inclusive quando reduzidos a ícones.

### Notifications

O componente usa Sonner real sempre no canto inferior esquerdo, com afastamento de 24 px no desktop e 16 px no celular. Segue o tema, usa superfície elevada, borda e raio de superfície, e duração padrão de 5000 ms. Sucesso, erro, informação, aviso e carregamento têm ícones Lucide; o contêiner e o botão de fechar possuem rótulos acessíveis. Toasts complementam os erros e estados contextuais dos formulários.

## Do's and Don'ts

### Do:
- Do usar Nala e Nala.AI nas superfícies atuais, com a assinatura “Inteligência em controle financeiro”.
- Do preservar Montserrat, os tokens de cor e os raios compartilhados ao criar novas superfícies.
- Do reutilizar os componentes de painel, botão, campo, modelo e avatar antes de criar variantes.
- Do manter rótulos acessíveis, foco visível, feedback de salvamento e respeito à preferência de movimento reduzido.
- Do usar a largura disponível para configurações e a viewport completa para o chat, com histórico e cabeçalho próprios.
- Do compartilhar o mesmo período entre os controles do dashboard e de Movimentações, preservando o mês ao trocar o ano e abrindo o período correspondente pela tabela anual.
- Do usar as variantes SVG da marca e os tokens correspondentes ao tema.
- Do preservar os campos editados durante a conversa e manter revisão, salvamento explícito e recibo no fluxo de rascunhos.

### Don't:
- Don't reintroduzir Financefy como marca da interface; referências históricas em registros de QA não definem a identidade atual.
- Don't tratar as cores locais da autenticação como substitutas do verde principal do aplicativo.
- Don't adicionar sombra aos painéis comuns; a implementação usa borda e contraste de superfície.
- Don't fixar a galeria de avatares em dez colunas no celular nem cortar o texto salvo da biblioteca.
- Don't interpretar a sugestão visual de avatar pelo nome como dado de gênero da pessoa.
- Don't reintroduzir a navegação financeira ou o seletor de modelo no chat.
- Don't descrever a animação de resposta recebida como streaming; a resposta chega completa.
- Don't apresentar uma proposta da IA como registro salvo antes da confirmação pelo formulário.
