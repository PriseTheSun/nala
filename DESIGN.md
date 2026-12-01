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
    backgroundColor: "{colors.light}"
    textColor: "{colors.primary}"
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
---

# Design System: Nala

## Overview

Nala — Inteligência em controle financeiro é a identidade confirmada para a aplicação existente. Este documento registra o sistema implementado; não propõe uma nova direção visual nem uma metáfora de marca. A fonte normativa é a implementação atual, considerando `src/theme.css`, carregado após `src/styles.css` e os estilos de autenticação, e `src/bot-motion.css`, carregado por último para as variantes do bot. Esta atualização incorpora a nova marca e o modo escuro aprovados.

Montserrat, os verdes e as superfícies tonais unem os módulos financeiros, as configurações e a Nala.AI nos temas claro e escuro. Bordas discretas e espaço entre seções organizam formulários e informações. O chat ocupa a viewport completa, com histórico próprio, sem a barra lateral ou a barra superior financeiras.

**Key Characteristics:**
- Montserrat em toda a interface, com hierarquia por tamanho e peso.
- Verde para ações e estados selecionados, com contraste adaptado aos temas claro e escuro.
- Painéis com raio de superfície e ritmo entre seções compartilhados.
- Chat em tela cheia com navegação própria; módulos financeiros conectados por breadcrumbs.

Extração de `src/theme.css`, `src/styles.css`, `src/pages/Auth.css`, `src/App.tsx`, `src/pages/Dashboard.tsx`, `src/pages/Settings.tsx`, `src/pages/Auth.tsx`, componentes compartilhados e `src/lib/theme.tsx`/`store.tsx`. A marca vetorial deriva da imagem fornecida “Apresentação da identidade visual nala.png”. PRODUCT.md permanece ausente; não foi criada uma nova tese de produto.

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

Estados funcionais: `focus` é usado no seletor de mês; os contornos globais existentes preservam `control-focus`. `danger` colore erros e ações destrutivas, enquanto o botão de exclusão mantém `danger-button`; `warning` identifica avisos. O selo positivo reutiliza `light` e `primary`. `surface-raised` diferencia menus e notificações no tema escuro.

## Typography

**Família:** Montserrat, com fallback sans-serif. Os papéis da abertura YAML registram os estilos compartilhados observados, sem impor uma nova escala proporcional.

- **Headline:** título de página no desktop. Reduz para 24 px em até 1000 px e 23 px em até 900 px.
- **Title:** título de painel; os títulos internos também usam variantes locais de 14 e 15 px.
- **Body:** tamanho base do documento. Descrições de página e diversas linhas de interface usam 14 px; textos da biblioteca usam 13 px com entrelinha 1,8.
- **Label:** rótulos comuns e botões. O seletor de modelo tem rótulo próprio de 13 px e peso 600.
- **Help:** instruções curtas e metadados. Textos de ajuda devem continuar legíveis e associados ao campo.
- **Auth display:** título específico de login/cadastro, sem promover seu tamanho à aplicação inteira.

## Layout

As rotas financeiras autenticadas usam uma barra lateral fixa de 246 px, barra superior de 70 px e conteúdo central com largura máxima de 1600 px. Acima de 900 px, o controle logo após o breadcrumb, na barra superior, recolhe a barra lateral para 80 px e ajusta a margem do conteúdo; a preferência persiste por navegador em `nala-sidebar-collapsed`. A assinatura vira símbolo de 36 × 36 px, os links mantêm ícones e tooltips, e perfil e saída ficam na base. O conteúdo tem padding de 22 px no topo, 34 px nas laterais e 36 px no rodapé. Em até 900 px, a navegação mantém um drawer de 250 px com botão de fechar, independente da preferência desktop; o conteúdo perde a margem lateral, a barra superior passa a 60 px e o padding do conteúdo fica em 18 px 16 px 30 px.

O ritmo compartilhado entre painéis é `surface-gap`. Painéis têm padding de 23 px no desktop e 19 px 16 px em até 900 px. Configurações ocupa toda a largura disponível da área de conteúdo; não usar a largura máxima antiga de 900 px para essa página. Formulários com duas colunas passam a uma em até 900 px.

A rota Nala.AI usa um `main` próprio com altura `100dvh`, sem menu financeiro, topbar financeira ou padding externo. As mensagens rolam internamente. O histórico próprio tem 260 px no desktop; em até 900 px, recolhe e abre sobre a conversa com largura `min(280px, 85%)`. O cabeçalho local tem mínimo de 96 px e padding de 18 px 32 px; no celular, 88 px e 14 px 16 px. Mostra breadcrumbs e o título da conversa, com acesso ao histórico e ao tema. Autores continuam identificados para leitores de tela sem nomes repetidos nas mensagens.

O seletor de mês aparece apenas nas ações do dashboard, antes de “Novo lançamento”. Em até 900 px, essas ações ficam abaixo do título; em até 520 px, o seletor divide a linha com o botão e adapta sua largura. O período selecionado é compartilhado entre as rotas e persiste por conta em `nala-month:<userId>`; esse armazenamento guarda somente a preferência de período, não registros financeiros.

A galeria de avatares usa dez colunas de até 72 px, cinco em até 1200 px e cinco colunas flexíveis em até 700 px. As ações e editores de texto empilham no celular. A autenticação mantém duas áreas no desktop; em até 980 px, oculta a arte e usa um cabeçalho compacto sobre o formulário.

## Elevation & Depth

Painéis comuns são planos, separados por borda e fundo. Não recebem sombra no bloco final de estilos. A profundidade permanece nos elementos sobrepostos existentes: modal (`0 20px 90px #0b1f1830`), informação flutuante do chat (`0 8px 35px #273d1f18`) e botão principal (`0 1px 2px #163c2010`, sombra discreta). O modal usa fundo escurecido e desfoque de 3 px. O menu de conversa usa `0 12px 32px #0002` e o toast usa `0 8px 28px #0002`, ambos sobre `surface-raised`.

Botões e links transitam cor, fundo e sombra em 160 ms. A navegação móvel usa transformação em 200 ms. `prefers-reduced-motion: reduce` elimina transições e animações e desliga a rolagem suave.

## Shapes

Os raios normativos distinguem painel (`surface`), controle (`control`), navegação (`navigation`), selo (`badge`), modal (`modal`) e avatar circular (`avatar`). Bordas dos painéis e campos têm 1 px; a seleção de avatar usa borda de 2 px. Fotos usam recorte central com `object-fit: cover` dentro do círculo.

A máscara orgânica e a arte da autenticação são elementos locais desse fluxo. Sua forma não é um requisito para os painéis da área autenticada.

## Components

### Buttons

Botões principais, outline, ghost e danger compartilham Montserrat, padding e raio de controle. No tema escuro, o botão principal usa sua combinação específica de fundo claro e texto verde profundo. A altura mínima normal é 40 px. O botão principal escurece ao passar o ponteiro; outline altera fundo e borda; ghost ganha fundo suave e texto verde. Desabilitados têm opacidade 0,5 e cursor de indisponibilidade. O foco global é contorno de 3 px com afastamento de 3 px. Botões somente com ícone e botões do chat possuem medidas locais; não tratar 40 px como garantia de todos os alvos.

### Cards / Containers

Painéis usam a superfície do tema, borda suave, raio de superfície e ausência de sombra. O cabeçalho alinha conteúdo pelo topo, mantém descrição abaixo do título e permite quebra de ações quando necessário. A biblioteca de IA usa linhas separadas por borda e espaçamento de 24 px, com conteúdo textual integral e quebra de palavras longas.

### Inputs / Fields

Campos comuns usam a superfície do tema, têm altura mínima de 42 px, padding de 10 px 12 px e raio de controle. Labels ficam acima, ajuda abaixo e erros são escritos em texto. Textareas da biblioteca podem ser redimensionados verticalmente, com mínimo de 180 px. Login/cadastro conserva controles de 50 px e sua regra local de foco; os inputs usam 16 px em até 980 px.

### Navigation

A navegação financeira por grupo usa ícone e rótulo; o item ativo tem fundo `light`, texto `primary` e peso 600. Os breadcrumbs usam links reais para ancestrais e `aria-current` no contexto atual. No chat, “Visão geral” retorna ao dashboard e “Nala.AI” abre uma nova conversa quando há uma conversa selecionada; o título selecionado fica no cabeçalho logo abaixo. O histórico do chat é independente do menu financeiro. O mês não aparece em nenhum menu: seu único controle é o dashboard. O perfil no rodapé da barra lateral é um link para configurações. A barra superior financeira não exibe avatar nem os rótulos “Tudo salvo”/“Salvando…”.

### Chips

Selos são compactos, com raio `badge`, padding de 5 px 8 px e texto de 12 px. O selo positivo usa os tokens `light` e `primary`; os demais tons continuam definidos no componente existente. Selos de status não substituem mensagens explicativas.

### Model selector

O seletor aparece em configurações e no gerenciador de IA, com largura máxima de 440 px. A rota do chat não exibe seletor, mas utiliza a preferência salva na conta. Carregamento, modelo indisponível e erro de consulta têm estados explícitos. A escolha é salva na conta e informa as próximas respostas.

### Profile image

O avatar comum mede 35 px; a versão pequena, 29 px; o preview do editor, 96 px, reduzindo para 72 px em até 700 px. A galeria contém vinte ilustrações (dez em cada grupo) e filtros “Todos”, “Masculinos” e “Femininos”. O usuário pode escolher qualquer ilustração. Upload aceita JPG, PNG ou WebP de até 5 MB, com preparação e erro informados. Imagem ausente ou que falha usa as duas primeiras letras do nome como fallback.

### Text library

Prompts e guardrails compartilham abas, listagem, editor de título/texto e ações de criar, editar e excluir. A exclusão usa confirmação; o editor mostra contagem de caracteres, erro e salvamento. A interface informa que os textos salvos passam a orientar a próxima resposta, inclusive em conversas existentes. Preservar esse feedback ao acrescentar novos estados.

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
- Do manter o seletor de mês somente no dashboard e compartilhar o período selecionado entre as rotas.
- Do usar as variantes SVG da marca e os tokens correspondentes ao tema.

### Don't:
- Don't reintroduzir Financefy como marca da interface; referências históricas em registros de QA não definem a identidade atual.
- Don't tratar as cores locais da autenticação como substitutas do verde principal do aplicativo.
- Don't adicionar sombra aos painéis comuns; a implementação usa borda e contraste de superfície.
- Don't fixar a galeria de avatares em dez colunas no celular nem cortar o texto salvo da biblioteca.
- Don't interpretar a sugestão visual de avatar pelo nome como dado de gênero da pessoa.
- Don't reintroduzir a navegação financeira ou o seletor de modelo no chat.
- Don't descrever a animação de resposta recebida como streaming; a resposta chega completa.
