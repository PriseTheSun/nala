---
name: Nala
description: Inteligência em controle financeiro
colors:
  primary: "#205d48"
  primary-hover: "#184b39"
  canvas: "#f7f9f7"
  surface: "#ffffff"
  border: "#e5eae6"
  light: "#f0f5f1"
  text: "#25352e"
  muted: "#63736a"
  input-border: "#dfe6e0"
  input-text: "#29382f"
  focus: "#86b49c"
  danger: "#a84a43"
  error: "#a12d2d"
  success-surface: "#eaf4ec"
  success-text: "#32794d"
  auth-paper: "#fafbf9"
  auth-ink: "#202c26"
  auth-muted: "#626b65"
  auth-green: "#245842"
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
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    typography: "{typography.label}"
    padding: "10px 15px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "#344a3c"
    rounded: "{rounded.control}"
    typography: "{typography.label}"
    padding: "10px 15px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "#69796f"
    rounded: "{rounded.control}"
    typography: "{typography.label}"
    padding: "10px 15px"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    typography: "{typography.label}"
    padding: "10px 15px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.input-text}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
    width: "100%"
  navigation-active:
    backgroundColor: "#eaf2ec"
    textColor: "{colors.primary}"
    rounded: "{rounded.navigation}"
    padding: "10px 12px"
  badge-success:
    backgroundColor: "{colors.success-surface}"
    textColor: "{colors.success-text}"
    rounded: "{rounded.badge}"
    padding: "5px 8px"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.surface}"
    padding: "23px"
  model-selector:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.input-text}"
    rounded: "{rounded.control}"
    padding: "10px 34px 10px 12px"
    width: "100%"
  avatar-filter-selected:
    backgroundColor: "{colors.light}"
    textColor: "{colors.primary}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
---

# Design System: Nala

## Overview

Nala — Inteligência em controle financeiro é a identidade confirmada para a aplicação existente. Este documento registra o sistema implementado; não propõe uma nova direção visual nem uma metáfora de marca. A fonte normativa é o CSS atual, considerando a cascata e o bloco final “Shared Nala surfaces”.

Montserrat, o verde principal e o fundo claro unem os módulos financeiros, as configurações e a Nala.AI. Painéis brancos, bordas discretas e espaço entre seções organizam formulários e informações. O chat mantém a navegação da aplicação e acrescenta um histórico de conversas dentro do seu painel.

**Key Characteristics:**
- Montserrat em toda a interface, com hierarquia por tamanho e peso.
- Verde principal para ações e estados selecionados; superfícies claras e bordas suaves.
- Painéis com raio de superfície e ritmo entre seções compartilhados.
- Configurações, biblioteca de textos e conversa integradas à navegação da Nala.

Extração de `src/styles.css`, `src/pages/Auth.css`, `src/components/ui.tsx`, `src/App.tsx`, `src/pages/Settings.tsx`, `src/pages/AIManager.tsx` e componentes compartilhados de avatar, modelo e conversa. Não há PRODUCT.md ou comp aprovado usado como autoridade nesta documentação.

## Colors

A paleta combina verde escuro com superfícies quase brancas e neutros levemente verdes. Os valores da abertura YAML são normativos; os nomes abaixo explicam sua aplicação.

### Primary

- **Verde Nala** (`primary`): ações principais, seleção e destaque funcional. `primary-hover` é o estado de passagem do botão principal.
- **Verde de autenticação** (`auth-green`): variante local existente dos formulários de entrada e cadastro, sem substituir o token do aplicativo.

### Neutral

- **Fundo do aplicativo** (`canvas`) e **superfície** (`surface`): diferenciam o espaço de trabalho dos painéis, navegação e controles.
- **Borda suave** (`border`) e **fundo selecionado claro** (`light`): limites dos painéis e seleção de filtros.
- **Texto principal** (`text`) e **texto auxiliar** (`muted`): conteúdo e ajuda. Descrições de página e painel ainda usam a variante local presente no CSS; não presumir que todos os textos secundários apontem para `muted`.
- **Campo** (`input-border`, `input-text`): contorno e conteúdo dos controles.
- **Autenticação** (`auth-paper`, `auth-ink`, `auth-muted`): tokens locais do formulário com arte lateral.

Estados funcionais: `focus` identifica a navegação por teclado; `danger` indica exclusão; `error` acompanha erro textual; `success-surface` e `success-text` compõem o selo positivo. Não há uma segunda paleta de marca estabelecida.

## Typography

**Família:** Montserrat, com fallback sans-serif. Os papéis da abertura YAML registram os estilos compartilhados observados, sem impor uma nova escala proporcional.

- **Headline:** título de página no desktop. Reduz para 24 px em até 1000 px e 23 px em até 900 px.
- **Title:** título de painel; os títulos internos também usam variantes locais de 14 e 15 px.
- **Body:** tamanho base do documento. Descrições de página e diversas linhas de interface usam 14 px; textos da biblioteca usam 13 px com entrelinha 1,8.
- **Label:** rótulos comuns e botões. O seletor de modelo tem rótulo próprio de 13 px e peso 600.
- **Help:** instruções curtas e metadados. Textos de ajuda devem continuar legíveis e associados ao campo.
- **Auth display:** título específico de login/cadastro, sem promover seu tamanho à aplicação inteira.

## Layout

A área autenticada usa uma barra lateral fixa de 246 px, barra superior de 70 px e conteúdo central com largura máxima de 1600 px. O conteúdo tem padding de 22 px no topo, 34 px nas laterais e 36 px no rodapé. Em até 900 px, a navegação vira um painel acionável, o conteúdo perde a margem lateral, a barra superior passa a 60 px e o padding do conteúdo fica em 18 px 16 px 30 px.

O ritmo compartilhado entre painéis é `surface-gap`. Painéis têm padding de 23 px no desktop e 19 px 16 px em até 900 px. Configurações ocupa toda a largura disponível da área de conteúdo; não usar a largura máxima antiga de 900 px para essa página. Formulários com duas colunas passam a uma em até 900 px.

A Nala.AI permanece dentro da área autenticada. A conversa ocupa toda a largura e altura disponíveis abaixo da barra superior, sem padding externo, borda de painel ou altura mínima que gere rolagem da página. O shell usa `100dvh` e o conteúdo flexível distribui a altura restante; as mensagens rolam internamente. O histórico tem 220 px; em até 1200 px, abre sobre a conversa. O cabeçalho interno mostra o título da conversa; autores continuam identificados para leitores de tela sem nomes repetidos nas mensagens.

A galeria de avatares usa dez colunas de até 72 px, cinco em até 1200 px e cinco colunas flexíveis em até 700 px. As ações e editores de texto empilham no celular. A autenticação mantém duas áreas no desktop; em até 980 px, oculta a arte e usa um cabeçalho compacto sobre o formulário.

## Elevation & Depth

Painéis comuns são planos, separados por borda e fundo. Não recebem sombra no bloco final de estilos. A profundidade permanece nos elementos sobrepostos existentes: modal (`0 20px 90px #0b1f1830`), informação flutuante do chat (`0 8px 35px #273d1f18`) e botão principal (`0 1px 2px #163c2010`, sombra discreta). O modal usa fundo escurecido e desfoque de 3 px.

Botões e links transitam cor, fundo e sombra em 160 ms. A navegação móvel usa transformação em 200 ms. `prefers-reduced-motion: reduce` elimina transições e animações e desliga a rolagem suave.

## Shapes

Os raios normativos distinguem painel (`surface`), controle (`control`), navegação (`navigation`), selo (`badge`), modal (`modal`) e avatar circular (`avatar`). Bordas dos painéis e campos têm 1 px; a seleção de avatar usa borda de 2 px. Fotos usam recorte central com `object-fit: cover` dentro do círculo.

A máscara orgânica e a arte da autenticação são elementos locais desse fluxo. Sua forma não é um requisito para os painéis da área autenticada.

## Components

### Buttons

Botões principais, outline, ghost e danger compartilham Montserrat, padding e raio de controle. A altura mínima normal é 40 px. O botão principal escurece ao passar o ponteiro; outline altera fundo e borda; ghost ganha fundo suave e texto verde. Desabilitados têm opacidade 0,5 e cursor de indisponibilidade. O foco global é contorno de 3 px com afastamento de 3 px. Botões somente com ícone e botões do chat possuem medidas locais; não tratar 40 px como garantia de todos os alvos.

### Cards / Containers

Painéis usam superfície branca, borda suave, raio de superfície e ausência de sombra. O cabeçalho alinha conteúdo pelo topo, mantém descrição abaixo do título e permite quebra de ações quando necessário. A biblioteca de IA usa linhas separadas por borda e espaçamento de 24 px, com conteúdo textual integral e quebra de palavras longas.

### Inputs / Fields

Campos comuns são brancos, têm altura mínima de 42 px, padding de 10 px 12 px e raio de controle. Labels ficam acima, ajuda abaixo e erros são escritos em texto. Textareas da biblioteca podem ser redimensionados verticalmente, com mínimo de 180 px. Login/cadastro conserva controles de 50 px e sua regra local de foco; os inputs usam 16 px em até 980 px.

### Navigation

A navegação por grupo usa ícone e rótulo; o item ativo tem fundo verde claro, texto no verde principal e peso 600. Nala.AI usa o mesmo menu, barra superior e contexto de período das demais páginas. O mês fica abaixo da logo no menu principal, inclusive no menu móvel. O menu principal móvel e o histórico do chat são controles distintos.

### Chips

Selos são compactos, com raio `badge`, padding de 5 px 8 px e texto de 12 px. O selo positivo usa os tokens `success-surface` e `success-text`; os demais tons continuam definidos no componente existente. Selos de status não substituem mensagens explicativas.

### Model selector

O seletor aparece em configurações e no gerenciador de IA, com largura máxima de 440 px. A rota do chat não exibe seletor, mas utiliza a preferência salva na conta. Carregamento, modelo indisponível e erro de consulta têm estados explícitos. A escolha é salva na conta e informa as próximas respostas.

### Profile image

O avatar comum mede 35 px; a versão pequena, 29 px; o preview do editor, 96 px, reduzindo para 72 px em até 700 px. A galeria contém vinte ilustrações (dez em cada grupo) e filtros “Todos”, “Masculinos” e “Femininos”. O usuário pode escolher qualquer ilustração. Upload aceita JPG, PNG ou WebP de até 5 MB, com preparação e erro informados. Imagem ausente ou que falha usa as duas primeiras letras do nome como fallback.

### Text library

Prompts e guardrails compartilham abas, listagem, editor de título/texto e ações de criar, editar e excluir. A exclusão usa confirmação; o editor mostra contagem de caracteres, erro e salvamento. A interface informa que os textos salvos passam a orientar a próxima resposta, inclusive em conversas existentes. Preservar esse feedback ao acrescentar novos estados.

## Do's and Don'ts

### Do:
- Do usar Nala e Nala.AI nas superfícies atuais, com a assinatura “Inteligência em controle financeiro”.
- Do preservar Montserrat, os tokens de cor e os raios compartilhados ao criar novas superfícies.
- Do reutilizar os componentes de painel, botão, campo, modelo e avatar antes de criar variantes.
- Do manter rótulos acessíveis, foco visível, feedback de salvamento e respeito à preferência de movimento reduzido.
- Do usar a largura disponível do conteúdo para os painéis de configurações e preservar a navegação compartilhada no chat.

### Don't:
- Don't reintroduzir Financefy como marca da interface; referências históricas em registros de QA não definem a identidade atual.
- Don't tratar as cores locais da autenticação como substitutas do verde principal do aplicativo.
- Don't adicionar sombra aos painéis comuns; a implementação usa borda e contraste de superfície.
- Don't fixar a galeria de avatares em dez colunas no celular nem cortar o texto salvo da biblioteca.
- Don't interpretar a sugestão visual de avatar pelo nome como dado de gênero da pessoa.
