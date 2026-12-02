# Nala — registro de verificação visual

Estado atual: animações, tooltips, menu recolhível e notificações documentados na revisão de 2026-12-01 abaixo. As seções anteriores preservam o histórico; regras de layout e cores antigas não são normativas para a implementação atual.

## Escopo e referência

Pedido: melhorar a página de login usando a ideia e a arte da imagem fornecida, com identidade exclusivamente Financefy. A referência é inspiração, não uma exigência de reprodução pixel a pixel.

- Referência: `/var/folders/yk/zk6t2x0x17q3r0kq7n8s0tz40000gn/T/codex-clipboard-b7c31b35-647c-400d-840d-126ed54e9c9c.png` — 1280 × 720 px, estado de cadastro.
- Implementação: `http://127.0.0.1:5180/`, `src/pages/Auth.tsx` e `src/pages/Auth.css`.
- Comparação geral no mesmo estado: `.impeccable/review/desktop-register.jpg`, viewport e imagem 1280 × 720, densidade efetiva 1 px por CSS px.
- Evidência final legível: `.impeccable/review/desktop-register-readable.jpg`, viewport 1280 × 700, captura de página inteira 1265 × 714. Os 15 px de diferença horizontal são a barra de rolagem. Sem redimensionamento do raster. Esta captura suplementa a comparação de composição em 1280 × 720 porque o navegador integrado reduziu a nitidez da captura sem rolagem.
- Referência e evidência final foram abertas juntas na mesma entrada de comparação. Textos, campos, ícones e detalhes da arte estão legíveis na captura suplementar, dispensando novos recortes. O recorte inicial de formulário foi descartado como evidência de detalhe por baixa nitidez.
- Outros estados: `.impeccable/review/desktop-login.jpg` (1280 × 720), `mobile-login.jpg` (390 × 844), `mobile-register.jpg` (viewport 390 × 844; página inteira 375 × 931), `tablet-register.jpg` (820 × 1180), `mobile-narrow-register.jpg` (viewport 320 × 740; página inteira 305 × 915).

## Superfícies verificadas

- **Tipografia:** Montserrat local preservada; pesos 400/600/700, títulos em duas linhas e rótulos legíveis. Inputs com 16 px no celular. Hierarquia consistente com a referência e com a marca existente.
- **Layout:** arte na metade esquerda e formulário de até 470 px à direita; campos alinhados, controles de senha com alvo de 44 px, botão de 50 px. Em até 980 px, cabeçalho compacto e formulário centralizado sem recortes de arte ou rolagem horizontal. Rolagem vertical natural no cadastro mobile.
- **Cores:** verde floresta, sálvia e superfície clara. Texto secundário e placeholders finais têm contraste 5,31:1; botão branco sobre verde, 8,24:1. Foco de teclado visível.
- **Imagem:** ilustração original gerada com Image Gen a partir da referência, sem nomes de marcas ou logos; os textos e valores ilustrativos foram acrescentados na revisão abaixo. JPEG 1122 × 1402, aproximadamente 432 KB. Planta, moedas, caminho e gráficos mantêm a direção artística. Logo Financefy existente preservado. Ícones Lucide existentes mantidos.
- **Conteúdo:** somente Financefy na interface; nome mantido no cadastro porque é exigido pela API. Confirmação de senha adicionada. Mensagem de privacidade preserva os fatos do produto, sem copiar alegações de criptografia da referência.

Diferenças intencionais: ilustração própria com os detalhes textuais da referência, inclusão do campo de nome, fonte existente do produto e cabeçalho compacto em telas menores. O contorno orgânico foi aplicado na revisão solicitada abaixo. Não há P0/P1/P2 abertos.

## Histórico de correções

1. Cadastro em 1280 × 720 inicialmente ocupava 742 px; espaços verticais foram reduzidos em telas baixas, preservando inputs de 50 px. Medição posterior: página 1280 × 720, sem rolagem vertical nesse viewport.
2. Em tablet 820 × 1180 a arte era cortada excessivamente (`tablet-register-before.jpg`). O breakpoint foi ajustado para 980 px; `tablet-register.jpg` confirma o formulário centralizado e a marca no cabeçalho.
3. Placeholder inicial tinha contraste 4,25:1; foi alterado para `--auth-muted`, atingindo 5,31:1. Cor computada final confirmada no navegador: rgb(98, 107, 101), fundo rgb(250, 251, 249). Captura final legível refeita após essa alteração.

Capturas temporariamente deformadas após redimensionar o navegador foram rejeitadas e refeitas após recarregar; não foram usadas para aprovar o resultado.

## Interações e verificações

- Alternância login/cadastro e limpeza de campos/senhas ao trocar o fluxo.
- Mostrar/ocultar senha e confirmação independentemente.
- Bloqueio de confirmação divergente, mensagem e foco no campo correspondente.
- Campos obrigatórios e navegação por Tab com foco visível.
- Erro de credenciais incorretas.
- Login real com conta temporária, abertura do dashboard e logout.
- Cadastro com senhas iguais chegando à API e exibindo corretamente erro de e-mail já cadastrado.
- Conta temporária e dados associados removidos após os testes.
- Console consultado sem erros ou avisos retornados pelo navegador.
- Detector visual executado uma vez: nenhum achado.
- `npm run build`: aprovado. Permanecem avisos de comentários de dependências Zod e tamanho de bundle, sem erro de compilação.
- `git diff --check`: aprovado.

Limites: a criação bem-sucedida da conta foi exercitada pela API para preparar o teste; o cadastro positivo completo pela interface e estados de rede lenta não foram simulados. O teste no navegador usou o fluxo de login real e os erros de cadastro descritos acima. Não foi feita uma matriz de navegadores externos.

## Revisão — curvatura da referência

- Pedido adicional: aplicar a mesma curvatura lateral da referência `/var/folders/yk/zk6t2x0x17q3r0kq7n8s0tz40000gn/T/codex-clipboard-0b17172f-0656-4de7-9044-4c084f737f75.png` (1280 × 720).
- A máscara vetorial `public/images/auth-curve-mask.svg` acompanha o contorno do painel da referência e escala junto à arte. A ilustração raster permanece a mesma.
- A primeira inspeção revelou corte no cartão superior direito. O cartão foi extraído dos pixels da própria ilustração, com transparência, em `auth-growth-card.png`, e sobreposto sem máscara para preservar o efeito flutuante da referência.
- Evidência final: `.impeccable/review/desktop-curve.jpg`, captura integral com viewport 1280 × 700 (1265 × 714 px por exclusão da barra de rolagem), comparada junto à referência. O cartão está completo e as inflexões superior, central e inferior acompanham a referência. Tipografia, cores e formulário mantidos.
- Mobile 390 × 844 conferido visualmente: cabeçalho preservado, as duas camadas da ilustração ocultas e largura de documento igual à viewport.
- Build e `git diff --check` aprovados. Não foram repetidos testes de autenticação, pois a alteração é exclusivamente visual.
- final result: passed


## Revisão — detalhes dos cards ilustrados

- Pedido: acrescentar as escritas e os detalhes da referência `/var/folders/yk/zk6t2x0x17q3r0kq7n8s0tz40000gn/T/codex-clipboard-94be721f-2dd2-40c4-9a19-3a062768be7d.png`.
- Edição feita com Image Gen integrado sobre a ilustração existente, preservando a composição. Prompt exato: `.impeccable/review/auth-details-prompt.txt`.
- Assets finais atualizados: `public/images/auth-growth.jpg` e `public/images/auth-growth-card.png`, ambos com canvas 1122 × 1402. A segunda camada foi extraída da arte editada para manter o cartão completo sobre a curva.
- Card de meta: ícone de alvo, “Suas metas”, “Viagem dos sonhos”, “72%”. Card de gastos: “Gastos do mês” e “R$ 3.460”. Card de patrimônio: ícone de barras, “Evolução do patrimônio” e selo “+12,4%” com seta.
- Evidência: `.impeccable/review/desktop-card-details.jpg`, captura integral em viewport 1280 × 700 (1265 × 714 px de página, barra de rolagem excluída). Referência 1280 × 720 aberta junto com a captura final para comparação. A diferença de altura e a barra foram consideradas; não houve redimensionamento do raster para comparar os cards.
- Tipografia impressa segue a perspectiva dos cartões e está legível no tamanho de exibição. Paleta, layout, curvatura, composição e marca Financefy preservados. Todos os rótulos e percentuais solicitados estão presentes; os números são parte da ilustração de exemplo, sem ligação com dados de usuários.
- As duas imagens foram confirmadas como carregadas no navegador, com as dimensões esperadas. Nenhuma alteração em código de autenticação ou CSS nesta revisão; testes funcionais e build não foram repetidos para a troca dos assets.
- final result: passed


## Revisão — Nala, personalização e experiências compartilhadas (2026-11-30)

- Escopo: refinamento da aplicação existente e identidade “Nala — Inteligência em controle financeiro”. As revisões Financefy acima são histórico preservado, não a identidade vigente.
- Autoridade visual: código atual e contrato preservado de Montserrat, verde `#205d48`, fundo `#f7f9f7`, painéis brancos com borda `#e5eae6`, raio de superfície de 12 px e ritmo de 24 px. Não houve PRODUCT.md ou comp aprovado usado como referência nesta etapa.
- Resultado implementado: configurações na largura integral da área de conteúdo; Nala.AI com navegação compartilhada; seletor de modelo em configurações, gerenciador e chat; criação, edição e exclusão de prompts e guardrails em texto; vinte avatares, seleção aleatória e upload de imagem de perfil. Marca atualizada para Nala e logo anterior removido.
- Componentes e regras compartilhadas: `src/components/Avatar.tsx`, `ProfilePictureEditor.tsx`, `AIModelSelector.tsx`, `AIChat.tsx`, `src/pages/Settings.tsx`, `AIManager.tsx`, `src/App.tsx` e bloco final “Shared Nala surfaces” em `src/styles.css`. A autenticação preserva sua composição local em `src/pages/Auth.css`.

### Evidência visual final

Viewports informados pela execução de QA: desktop 1440 × 1000 e mobile 390 × 844. As imagens de página inteira podem exceder a altura da viewport; a largura de 1425/375 px exclui a faixa de rolagem de 15 px. Dimensões de arquivo verificadas com `sips`, sem redimensionamento:

| Superfície | Desktop | Mobile |
| --- | --- | --- |
| Configurações | `.impeccable/review/nala-settings-desktop.png` — 1425 × 1937 | `.impeccable/review/nala-settings-mobile.png` — 375 × 2417 |
| Gerenciador de IA | `.impeccable/review/nala-ai-desktop.png` — 1425 × 1252 | `.impeccable/review/nala-ai-mobile.png` — 375 × 2094 |
| Nala.AI | `.impeccable/review/nala-chat-desktop.png` — 1425 × 1002 | `.impeccable/review/nala-chat-mobile.png` — 390 × 844 |

Os seis arquivos têm extensão `.png`, mas conteúdo JPEG, conforme inspeção do formato real. São os arquivos de evidência fornecidos pela execução; não foram convertidos nesta etapa documental.

O finish-reviewer independente retornou **SHIP**, sem findings materiais para os oito requisitos avaliados. Esse resultado foi recebido da revisão da implementação; esta etapa documental não executou nova inspeção no navegador nem ampliou o escopo da revisão.

### Verificações da implementação

Resultados fornecidos pela execução principal:

- `npm test`: 42 testes aprovados.
- `npm run build`, `npm run test:api`, `npm run test:ai-config` e `npm run security:check`: aprovados.
- `npm run test:personalization`: duas chamadas reais ao GPT-5.4 mini confirmaram mudança das instruções de prompt/guardrail na mesma conversa.
- Build final confirmou os vinte avatares no diretório de distribuição. Conta temporária de QA removida após os testes.

### Documentação do sistema

- `DESIGN.md` criado em scan mode a partir dos tokens e componentes finais; frontmatter contém os tokens normativos e o corpo descreve as variantes e o comportamento responsivo observado.
- `.impeccable/design.json` criado no schemaVersion 2, com metadados, sombras, movimento, breakpoints e dez exemplos autocontidos de componentes. As rampas tonais derivadas servem apenas à visualização do painel; não acrescentam cores normativas ao aplicativo. Não foi inventado um Creative North Star.
- Nenhum código ou asset foi alterado pela etapa de documentação. Os resultados funcionais acima são os reportados pela implementação, sem repetição de testes nesta etapa.

final result: passed — SHIP da revisão independente, sem pendências materiais reportadas.

## 2026-11-30 — Chat com área completa e controles simplificados

Escopo: ocupar toda a área restante abaixo da topbar, remover seletor de modelo da rota do chat, mover mês abaixo da logo global e retirar nomes repetidos. Cabeçalho interno passa a mostrar o título da conversa; autores permanecem disponíveis para leitores de tela. Configurações e gerenciador mantêm o seletor de modelo.

Verificação visual via CUA em 1440×900, 390×844 e 1024×640: documento sem overflow horizontal ou vertical, chat até a borda inferior do viewport e campo de envio visível. Desktop: chat x246/y70, 1194×830; celular: x0/y60, 390×784. Revisados estado vazio, mensagens com conteúdo sintético, histórico aberto e seletor de mês abaixo da logo no menu móvel. Mês avançou pela seta; nenhuma chamada paga à IA foi necessária. Console sem erros; conta temporária e conversa removidas ao terminar.

Build TypeScript/Vite aprovado. Revisão independente estática: SHIP, sem regressão material identificada. Detector executado uma vez: avisos de fonte e animação existentes fora do escopo; variantes locais de 15px (título secundário) e 11px (mês compacto) preservam a escala já utilizada no aplicativo. Nenhuma mudança de identidade ou de backend.


## 2026-11-30 — Marca vetorial, temas e chat em tela cheia

Esta revisão substitui as descrições anteriores de chat abaixo da topbar, histórico de 220 px e mês abaixo da logo. A implementação atual usa chat em `100dvh`, sem shell financeiro, histórico próprio de 260 px no desktop e recolhível em até 900 px. O seletor de mês aparece apenas no dashboard, antes de “Novo lançamento”, e compartilha a preferência entre rotas. A identidade vetorial deriva de `/Users/erikaraujo/Downloads/Apresentação da identidade visual nala.png`.

### Resultado implementado

- Temas claro, escuro e sistema com preferência `nala-theme`, aplicação antes da primeira pintura e contraste próprio para botões e superfícies. O mês persiste por conta em `nala-month:<userId>`; somente a preferência de período vai para esse armazenamento.
- Breadcrumbs clicáveis, ações de favoritar/renomear/excluir conversas, confirmação de exclusão e Sonner no canto inferior direito. Favoritas aparecem primeiro; nomes personalizados são preservados. O servidor verifica o proprietário, recusa exclusão durante resposta pendente (409) e remove mensagens associadas ao excluir.
- Bot do Lucide nos estados entrada, pensando, erro, resposta recebida e espera. O estado de resposta recebida dura 2600 ms após a resposta completa, sem streaming. Pausa de animação fora da viewport ou com documento oculto; CSS de movimento reduzido.
- SVGs completos claro/escuro/monocromático, símbolo compacto e favicon adaptativo em `public/brand`/`public/nala.svg`. Wordmark em curvas de Montserrat Bold e licença OFL. Autenticação usa a marca negativa sobre verde em ambos os temas; contraste mobile corrigido na captura final. Ilustrações raster e avatares mantêm sua proveniência anterior; não houve ImageGen nesta revisão.

### Evidência da revisão visual

O agente de revisão visual informou inspeção de 18 capturas válidas, sem findings visuais materiais. A única pendência reportada foi a documentação desatualizada de layout/período, corrigida nesta etapa. Este passe documental não abriu navegador nem repetiu a inspeção das imagens.

| Grupo | Evidências em `.impeccable/review/` |
| --- | --- |
| Desktop — autenticação e dashboard | `refresh-auth-dark.jpg`, `refresh-dashboard-dark.jpg`, `refresh-dashboard-light.jpg` |
| Desktop — chat | `refresh-chat-empty-light.jpg`, `refresh-chat-toast-light.jpg`, `refresh-chat-dark.jpg` |
| Desktop — configurações | `refresh-settings-dark.jpg` (página inteira) |
| Mobile 390 × 844 — autenticação | `refresh-auth-mobile-dark.jpg`, `refresh-auth-mobile-light.jpg` (contraste final) |
| Mobile 390 × 844 — chat e ações | `refresh-chat-mobile-dark.jpg`, `refresh-chat-menu-mobile-dark.jpg`, `refresh-delete-mobile-dark.jpg`, `refresh-chat-mobile-light.jpg` |
| Mobile 390 × 844 — estados do bot | `refresh-chat-thinking-mobile.jpg`, `refresh-chat-error-mobile.jpg` |
| Mobile 390 × 844 — dashboard e configurações | `refresh-dashboard-mobile-light.jpg`, `refresh-dashboard-mobile-dark.jpg`, `refresh-settings-mobile-dark.jpg` (página inteira) |

Capturas de página inteira podem exceder a altura da viewport. As dimensões exatas dos arquivos não foram medidas novamente neste passe; a validade das capturas e a inspeção visual são os resultados fornecidos pelo revisor.

### Validação funcional e limites

Resultados reportados pela execução principal: 42 testes unitários em sete arquivos aprovados; `test:api`, `test:conversations`, build e verificação de segurança aprovados. Os testes de conversas cobriram autenticação, isolamento por conta, validação, favorito, nome personalizado, conflito 409 e exclusão em cascata. Na interface foram exercitados tema e mês após recarregar, breadcrumbs, menus, renomear e favoritar. Uma resposta sintética e o estado pensando foram exercitados; a fase de resposta recebida foi conferida em código, sem captura específica. Movimento reduzido foi conferido em código, sem emulação no navegador. A conta temporária de QA foi removida.

O detector foi executado uma vez (`refresh-detector.json`): 174 registros, dos quais 171 advisories, incluindo diferenças herdadas dos tokens antigos e os novos tokens escuros aprovados; os dois registros de uso recorrente de Montserrat são intencionais por continuidade da identidade. A transição de largura apontada foi removida. Esses números não representam 174 defeitos visuais confirmados. O detector não foi repetido nesta etapa.

### Documentação atualizada

`DESIGN.md` e `.impeccable/design.json` foram sincronizados com a cascata final e os componentes atuais; o sidecar conserva schemaVersion 2 e exemplos autocontidos, com cores adaptáveis por custom properties e uma amostra explícita do botão escuro. Rampas tonais derivadas são somente metadados de visualização. PRODUCT.md permanece ausente. Este passe alterou somente os três arquivos de documentação, preservando seções não relacionadas e o histórico de evidências.

Resultado deste passe: o revisor independente classificou a atualização documental como **resolved**, sem pendências nesse item, e retornou **disposition: ship**. Esse veredito final cobre somente a correção documental; a avaliação visual permanece a da revisão inicial das 18 capturas. Não houve nova inspeção visual ou execução de testes nesta etapa.


## 2026-12-01 — Animações, tooltips e navegação recolhível

Escopo delimitado: Sonner sempre no canto inferior esquerdo; quinze animações do bot selecionáveis em Aparência; tooltips compartilhados; recolhimento da barra lateral financeira no desktop; remoção do avatar e dos rótulos de salvamento da topbar; perfil lateral como link para configurações. Fonte, paleta e temas permanecem os mesmos. A indicação anterior de toast inferior direito e os tempos antigos do bot são histórico, substituídos por esta revisão.

### Implementação documentada

- Sonner: afastamento de 24 px no desktop e 16 px no celular.
- Bot: três variantes por estado, quinze radios em cinco grupos, pausa/reprodução e repetição de prévias. Preferência por navegador em `nala-bot-motion`; 30 px no cabeçalho e 40 px na recepção. Entrada com estado de 1100 ms e animação de 1000 ms. Resposta recebida por 2600 ms após resposta completa, sem streaming. Erros reais limitados a dois ciclos; prévias de entrada/erro em ciclos de 2800 ms. Pausa fora da viewport, com aba oculta ou por controle; movimento reduzido elimina animações e exibe aviso.
- Tooltips Radix em portal: provider global com atraso de 350 ms e intervalo sem atraso de 100 ms; hover e foco de teclado. Botão compartilhado com `forwardRef` e texto inferido; ações nativas relevantes usam o mesmo wrapper.
- Sidebar: acima de 900 px pode recolher para 80 px, com símbolo de marca, ícones e tooltips, perfil/saída na base; preferência `nala-sidebar-collapsed`. No celular permanece drawer de 250 px com fechamento. Topbar sem avatar ou estado de salvamento; perfil lateral leva a configurações.

### Revisão independente e capturas

O agente independente `impeccable_finish_reviewer_motion` retornou **SHIP**, sem correções, após revisar código e dez capturas válidas. Este passe documental não repetiu a inspeção visual.

| Grupo | Evidências em `.impeccable/review/` |
| --- | --- |
| Desktop — navegação | `motion-expanded-desktop.jpg` (escuro, 1440 × 1000), `motion-collapsed-desktop.jpg` (claro), `motion-tooltip-desktop.jpg` (foco por teclado em “Visão geral”) |
| Desktop — galeria e toast | `motion-gallery-toast-desktop.jpg` (claro, após rolagem), `motion-gallery-dark-desktop.jpg` (página inteira, quinze opções) |
| Desktop — chat | `motion-chat-desktop.jpg` (menu aberto) |
| Mobile — chat e navegação | `motion-chat-mobile.jpg` (390 × 844), `motion-sidebar-mobile.jpg` (drawer) |
| Mobile — galeria | `motion-gallery-mobile-dark.jpg` (após rolagem), `motion-gallery-mobile-light.jpg` (página inteira) |

As capturas foram validadas pela execução principal e pelo revisor; suas dimensões de arquivo não foram medidas novamente nesta etapa. Capturas de página inteira podem exceder a viewport.

### Verificações reportadas e limites

No navegador, foram confirmados quinze radios em cinco grupos e nomes de animação nas quinze variantes; execução das prévias visíveis, pausa fora da viewport e pausa de todas pelo controle. A escolha “Acenar” aplicou variante 3 e transformação ao bot do chat; ArrowRight selecionou “Explorar”. Preferências de animação e sidebar de 80 px sobreviveram ao recarregamento. A topbar teve zero avatares e nenhum rótulo de salvamento. Tooltip por foco de teclado, abertura/fechamento de modal e abertura de renomear com cancelamento funcionaram.

O Sonner foi observado à esquerda e embaixo, a 16 px no celular. Não houve overflow nas larguras verificadas de 375/390 px; o compositor terminou em y=803 dentro da viewport de 844 px. Consulta ao console retornou lista de erros vazia. Movimento reduzido foi conferido somente em CSS: o ambiente de teste não estava com essa preferência ativa. Não houve novas chamadas reais à IA; backend não alterado.

Resultados fornecidos pela execução principal: 42 testes em sete arquivos, build, verificação de segurança e `git diff --check` aprovados. Detector executado uma vez (`motion-detector.json`): onze registros, dez advisories e um aviso de Montserrat preservada. Não foi executado novo detector neste passe documental. A execução principal confirmou a remoção da conta temporária de QA e de seu arquivo local de credenciais.

### Passe documental

Somente `DESIGN.md`, `.impeccable/design.json` e este registro foram atualizados. Tokens de cor, tipografia, temas e exemplos de componentes não afetados foram preservados. PRODUCT.md permanece ausente. JSON do sidecar, referências dos tokens, headings canônicos e whitespace do diff foram verificados; testes funcionais e navegador não foram repetidos.

Resultado reportado da revisão independente: **SHIP**, sem fixes no escopo destas seis alterações.


## 2026-12-01 — Controle lateral após o breadcrumb

O botão de recolher/expandir saiu da área da marca e passou a ser o elemento imediatamente após o breadcrumb na barra superior. Handler, preferência persistida, tooltip, rótulo e estado acessível foram preservados. O controle continua oculto até 900 px, conforme a regra móvel existente.

Verificação no navegador: recolher resultou em sidebar de 80 px; expandir restaurou a lateral. DOM confirmou breadcrumb como irmão anterior e nenhum controle duplicado na sidebar. Captura `collapse-breadcrumb.jpg` registra a posição em Configurações. Build e diff-check aprovados; scans de layout anterior e posterior sem achados. Conta temporária de QA e arquivo de credenciais removidos.


## 2026-12-01 — Chat com rascunhos e controle lateral antes do breadcrumb

Escopo: a Nala.AI prepara formulários parciais editáveis para conta, receita/despesa, cartão, orçamento, meta, investimento e recorrência mensal. Pergunta pelos dados faltantes, recebe os campos atualmente editados e conserva esse contexto em reenvios. A criação depende de **Salvar registro**; o servidor valida autenticação, proprietário, campos e regras financeiras, grava registro, auditoria e recibo em uma transação e devolve o estado atualizado ao React. Salvamentos repetidos ou concorrentes da mesma etapa são idempotentes. O fluxo não edita nem exclui registros existentes; orçamento da mesma categoria e mês é rejeitado como duplicado.

Até três tags de próximos passos substituem os bullets e o disclosure antigos. Na recepção, usam o estado financeiro; durante a conversa, são produzidas pela IA por resposta, e uma lista vazia permanece vazia. Depois de salvar, oferecem continuar organizando ou conferir o que mudou. Avatar e nome ficam no rodapé do histórico, junto ao retorno ao dashboard com `LogOut` girado 180°. O controle financeiro agora fica imediatamente **antes** do breadcrumb, substituindo a posição registrada na seção anterior.

### Implementação documentada

- Formulário: superfície e borda dos temas existentes, raio de 12 px, duas colunas e intervalo de 16 px. Em até 600 px, uma coluna, padding de 16 px, intervalo de 14 px, inputs de 16 px e ações empilhadas. Erro usa `role="alert"`; recibo usa `role="status"` e oferece “Ver registro”.
- Tags: raio de 20 px, altura mínima de 36 px, fundo transparente, texto auxiliar e hover nos tokens existentes. No celular, os próximos passos rolam horizontalmente com scrollbar fina de 3 px.
- Sidebar: grid compartilhado com o conteúdo, transição de 260 ms com `cubic-bezier(0.16, 1, 0.3, 1)`, recolhimento para 80 px e larguras expandidas responsivas existentes de 220/246/260 px. Movimento reduzido desliga transição e animação dos rótulos.
- Cartão: data/primeira data se torna “Primeiro vencimento”, com ajuda para informar o vencimento da fatura. O servidor rejeita lançamentos futuros confirmados e cobranças em faturas já pagas, inclusive sobreposição de recorrência com fatura paga. Parcelamentos e transferências seguem no módulo Movimentações.
- Persistência: a migração `20261201120000_chat_interactions` acrescenta `ChatTurn.interaction`; o recibo e o rascunho revisado acompanham o histórico. React 19 e TypeScript já eram a base da aplicação.

### Evidências e revisão independente

A execução principal reportou verificação em 1440 × 1000, nos temas claro e escuro, e em 390 × 844. O agente `impeccable_finish_reviewer_active_chat` retornou **SHIP**, sem problemas materiais no escopo capturado de formulário de meta, sugestões, rodapé do chat e sidebar. A observação P3 sobre texto genérico de validação é uma melhoria de clareza, sem bloqueio. Este passe documental não abriu o navegador nem repetiu a inspeção das imagens.

| Grupo | Evidências em `.impeccable/review/` |
| --- | --- |
| Chat desktop — claro e escuro | `desktop.png`, `desktop-dark.png` |
| Chat mobile — conversa, formulário e histórico | `mobile.png`, `mobile-form-top.png`, `mobile-sidebar.png` |
| Navegação financeira | `sidebar-collapsed.png`, `sidebar-expanded-dark.png` |
| Recibo da meta salva no chat | `mobile-saved.png` |

Os sete tipos de formulário foram conferidos no código; as capturas deste passe exercitam a meta. O rótulo condicional de vencimento do cartão foi conferido em fonte, sem captura específica de cartão. Movimento reduzido foi conferido em CSS, sem emulação da preferência do sistema. Não se estende o veredito visual a formulários não capturados.

### Verificações reportadas e limites

A execução principal confirmou chamadas reais à OpenAI que produziram uma meta incompleta na primeira resposta, pediram o prazo e preencheram a data na seguinte. Após uma correção no contexto, o objetivo editado no formulário para R$ 8.500 foi preservado. O fluxo na interface salvou a meta e exibiu esse valor imediatamente no módulo, conforme estado de acessibilidade observado após a navegação, sem captura específica dessa página. Também foram observados alerta por valor negativo, retorno às finanças, breadcrumb como irmão imediatamente seguinte ao controle, sidebar recolhida de 80 px e transição computada de 260 ms. Não houve erros de console. As chamadas reais foram reportadas pela execução principal e não repetidas pelo revisor.

Verificação final reportada: build, **51 testes unitários em oito arquivos**, `test:chat-actions` e `security:check` aprovados. `test:api` e `test:conversations` também passaram antes das últimas validações financeiras pontuais; esses fluxos não foram alterados por elas. A integração de ações cobre autenticação, isolamento, campos obrigatórios, idempotência concorrente, conflito de revisão, recibos e contexto editado em reenvios. O build manteve os avisos anteriores de chunk grande e anotação pure do Zod, sem falha. `git diff --check` foi aprovado pela execução principal.

O detector reportado em `detector.json` contém 16 registros: um aviso de Montserrat intencional, preservada pela identidade existente, e quinze advisories de tamanhos/raios. Os novos papéis tipográficos do chat e os raios das tags/scrollbar foram documentados; diferenças anteriores não foram reinterpretadas como defeitos confirmados nem alteradas neste escopo. O detector não foi repetido pelo passe documental.

A execução principal confirmou a remoção da conta sintética de QA pelo ID e e-mail exatos, a exclusão do arquivo local de credenciais e o fechamento da aba de teste. As capturas foram preservadas.

### Passe documental

Somente `DESIGN.md`, `.impeccable/design.json`, `README.md` e este registro foram atualizados nesta etapa. A identidade, as cores, os exemplos e as seções não relacionados foram preservados; PRODUCT.md permanece ausente. O README agora descreve o cadastro revisado, o contexto financeiro enviado ao provedor, a criação transacional, os limites da IA, a migração e o comando `test:chat-actions`. O sidecar mantém schemaVersion 2 e acrescenta comportamento responsivo, movimento e exemplos autocontidos de tag e rascunho. JSON, referências dos tokens, headings canônicos e whitespace do diff foram verificados; não houve novo build, execução funcional ou geração de assets neste passe.

## 2026-12-01 — Cores financeiras e tags

Aplicados tokens próprios de receita (verde), despesa (vermelho) e pendência (âmbar), com texto, fundo suave e borda adaptados aos temas claro e escuro. Valores, ícones, indicadores, faturas, recorrências e gráficos compartilham esses papéis. Categorias de despesas usam tons quentes; tags de categoria acompanham a direção financeira e tags de status representam concluído, pendente, atrasado ou cancelado. Sugestões do chat usam verde suave ou âmbar quando exigem atenção. Sinais, setas, rótulos e legendas continuam presentes.

Conferência visual em 1440 × 1000 (claro/escuro) e 390 × 844 (claro), com dados sintéticos. Evidências em `.impeccable/review/colors/`: `dashboard-light.png`, `dashboard-dark.png`, `transactions-light.png`, `transactions-dark.png`, `chat-mobile.png`, `mobile-table.png` e `reports-light.png`. O primeiro passe encontrou um cabeçalho acessível de tabela posicionado em relação à viewport, causando overflow no celular; `.table-scroll` agora estabelece o contexto relativo. A confirmação registrou largura documental de 375 px em viewport de 390 px, mantendo a rolagem horizontal interna da tabela. Relatórios exibiu legenda textual Receitas/Despesas e consulta final ao console sem erros.

Contraste calculado entre texto e fundo suave: verde/vermelho/âmbar de 5,75/5,15/5,20 no claro e 7,16/6,58/7,44 no escuro. Todos superam 4,5:1; não houve simulação de deficiência de visão de cores. `npm run build` e `git diff --check` aprovados. Permanecem os avisos anteriores de chunk grande e anotação pure do Zod. Não foram adicionados nem repetidos testes funcionais para esta alteração visual.

Detector executado uma vez (`colors/detector.json`): seis registros, incluindo o aviso de Montserrat intencional e cinco advisories de tamanhos/raios. Documentação de tokens, chips e comportamento financeiro atualizada em `DESIGN.md` e `.impeccable/design.json`. Conta sintética removida pelo ID e e-mail exatos, arquivo de credenciais apagado, viewport restaurada e aba de QA fechada. Nenhuma chamada à IA nesta verificação.

## 2026-12-01 — Parcelas explícitas e máscara monetária

O lançamento parcelado agora exige quantidade (2–120) e valor exato de cada parcela, ambos inicialmente vazios. O valor de um lançamento simples não é reaproveitado como valor da parcela. `createInstallments` repete o valor informado em centavos, preserva vencimentos e confirma somente a primeira parcela quando solicitado. O resumo mostra quantidade, valor unitário e total; foram removidos rateio, estimativa e distribuição de centavos. Parcelas já persistidas não foram migradas.

`MoneyInput` centraliza a máscara brasileira em todos os campos monetários: lançamentos, saldo inicial, limite de cartão, orçamento, metas/aportes, investimentos e rascunhos da Nala.AI. Usa `react-number-format` para digitação/cursor e helpers de strings para conversão exata entre reais e centavos. O estado e os campos de formulário enviados permanecem em centavos; saldo inicial admite negativo, limites continuam validados e vazio não é convertido automaticamente em zero. O chat conserva os centavos recebidos e editados, sem segunda conversão. No celular, a tipografia monetária é 16 px.

Validação: 66 testes em nove arquivos e build aprovados. Novos casos cobrem valor exato por parcela, um centavo por parcela, quantidades/valores inválidos, datas mensais e conversão monetária, incluindo negativos e vazio. Permanecem os avisos anteriores de chunk grande e anotação pure do Zod. Não houve alteração nas APIs nem nova chamada ao provedor de IA.

Conferência no navegador em 1440 × 1000 (claro e escuro) e 390 × 844 (claro). Foram verificados campos de parcelamento inicialmente vazios, digitação de `33,33`, quantidade 3, total R$ 99,99 e bloqueio de parcela zero. A leitura posterior da API confirmou três parcelas de 3333 centavos em dezembro/janeiro/fevereiro. Também confirmou saldo inicial -123456, meta criada pelo formulário do chat com objetivo 234567 e reserva 1234, seguida de aporte de 567, resultando em reserva 1801. Os demais campos monetários usam o mesmo componente e foram conferidos em fonte; não houve captura separada de cada módulo. Consulta final ao console sem erros.

Evidências em `.impeccable/review/money/`: `installments-desktop.png`, `installments-mobile.png`, `installments-mobile-details.png`, `account-dark.png` e `chat-dark.png`. Detector executado uma vez: seis registros preexistentes no escopo, um aviso de Montserrat intencional e cinco advisories de cor, tamanhos e raios; nenhum aponta o novo componente. Tokens e identidade preservados. Documentação e sidecar atualizados para o comportamento financeiro. Conta sintética e credenciais removidas, aba fechada e viewport/tema restaurados. `git diff --check` aprovado.

## 2026-12-01 — Navegação simplificada, fluxo integrado e análise mensal

Removidos do dashboard o saldo disponível, o patrimônio investido e o orçamento. Contas, Cartões e Faturas, Orçamento e Investimentos saíram da navegação, das rotas e dos tipos de cadastro permitidos no chat; seus dados históricos foram preservados. Receitas, despesas e recorrências novas não dependem mais de conta ou cartão. A API rejeita rascunhos de módulos removidos, preservando recibos já aplicados.

Fluxo de caixa usa `movementProjection`, baseado nas mesmas movimentações ativas por vencimento de `monthSummary`. O padrão é o mês selecionado, com alternativas de 3/6/12 meses; confirmado e pendente são separados, o acumulado começa em zero e não inclui saldo bancário. Transferências, cancelamentos e pagamentos de faturas históricas não duplicam resultados. Cada linha abre Movimentações e define o mês global. Relatórios e contexto do chat também usam esse cálculo.

Movimentações ganhou a ação explícita Analisar mês, com estados vazio, carregando, erro e resultado. A análise usa o modelo atual, agregados completos do mês autenticado e instruções atuais. O guardrail Análise mensal de movimentações é instalado uma vez, pode ser editado/excluído/restaurado no Gerenciador de IA e não é aplicado ao chat comum. Alterações relevantes invalidam o resultado local; uma revisão alterada durante a chamada é rejeitada pela API. A rota aceita somente o mês, verifica sessão/origem e compartilha a limitação de frequência da IA. Nenhum resultado fictício substitui falhas.

O passe visual cobriu 1440 × 1000 em claro e 390 × 844 em escuro/claro. Evidências em `.impeccable/review/simplified/`: dashboard.png, cashflow.png, analysis-light.png, analysis-mobile-dark.png, cashflow-mobile-dark.png, cashflow-mobile-final.png e analysis-final.png. O primeiro passe revelou o cabeçalho comprimido do fluxo no celular; título e seletor agora empilham. A confirmação mostrou o cabeçalho completo. O painel de análise usa componentes/tokens existentes, síntese até 75ch, duas colunas que passam a uma em até 700 px. Largura documental observada de 375 px para viewport de 390 px, sem overflow da página; tabelas mantêm rolagem interna.

Uma conta sintética sem contas bancárias cadastrou 3 parcelas de R$ 33,33 pela interface. Dezembro mostrou receitas R$ 5.000,00, despesas R$ 1.033,33, pendências R$ 233,33 e resultado previsto R$ 3.966,67 tanto em Movimentações quanto no fluxo. Janeiro mostrou R$ 183,33 em despesas, e o link mensal manteve o período global. Duas chamadas reais à OpenAI com dados sintéticos verificaram a instrução editada para iniciar com “Neste mês”. A primeira resposta chamou resultado de saldo e inferiu prioridade dos impostos; as regras protegidas foram reforçadas em um único lote. A segunda distinguiu resultados previsto/confirmado e não atribuiu essa prioridade. Isso verifica a amostra, não garante ausência de erros futuros do modelo.

Filtro da lista preservou a análise do mês completo. Trocar o mês invalidou a resposta; editar uma despesa de R$ 200 para R$ 250 também invalidou, e a API confirmou despesas R$ 1.083,33, pendências R$ 283,33 e resultado R$ 3.916,67. Mês vazio desabilitou a ação. A consulta final ao console não mostrou erros. A API confirmou a persistência do guardrail editado e das três parcelas exatas sem accountId/cardId.

Verificações: 72 testes em 11 arquivos aprovados; depois do lote final, os dez testes dos três arquivos afetados de análise/contexto passaram novamente. Build, test:chat-actions, test:monthly-analysis, security:check e git diff --check aprovados. A integração cobre autenticação, origem, isolamento por usuário, mês inválido, rejeição de agregados enviados pelo cliente, persistência/exclusão da instrução e fluxo de lançamentos sem conta. Permanecem os avisos anteriores do build sobre chunk acima de 500 kB e comentários pure do Zod.

Detector executado uma vez: cinco registros em detector.json, sendo um aviso de Montserrat intencional e quatro advisories anteriores de tamanhos/raios. Nenhum aponta o painel novo. README, DESIGN.md e sidecar atualizados para o escopo vigente. Ao concluir, tema claro/viewport restaurados, aba de teste fechada, usuário sintético removido pelo ID/e-mail exatos e arquivo local de credenciais apagado. Nenhuma implantação ou alteração de credenciais foi realizada.

## 2026-12-01 — Análise mensal em drawer lateral

O botão Analisar com IA passou para a extremidade direita da barra de abas Lançamentos do mês/Recorrências. O painel inline foi removido. O botão abre um drawer Radix pela direita, até 560 px de largura e 100dvh de altura, com cabeçalho/rodapé fixos e conteúdo rolável. Em até 700 px, o botão quebra para a linha seguinte alinhado à direita; no celular, o drawer ocupa a largura disponível. Animações de 280 ms na abertura e 180 ms no fechamento respeitam movimento reduzido. A análise, seus guardrails e a API não tiveram alterações de cálculo ou regras.

Abrir inicia a análise quando há dados; fechar e reabrir conserva a resposta. Atualizar análise solicita novamente e erros oferecem Tentar novamente. Mês vazio abre uma explicação e desabilita a geração. O primeiro passe revelou que o foco automático no botão fechar abria seu tooltip e consumia o primeiro Escape. O ajuste colocou o foco inicial no título; a confirmação mostrou fechamento com um Escape e retorno ao gatilho. Também foram verificados botão fechar, clique externo, ciclo de foco entre controles, troca de abas e leitura com rolagem interna.

Conferência em 1440 × 1000 claro e 390 × 844 escuro, incluindo uma chamada real à IA com dados sintéticos. Reabrir mostrou exatamente o mesmo resultado e horário. No celular, o drawer mediu 390 px, alinhado à direita da viewport, sem overflow horizontal. Evidências em `.impeccable/review/analysis-drawer/`: toolbar-desktop.png, drawer-desktop.png, drawer-mobile-dark.png, drawer-mobile-scroll.png, toolbar-mobile.png e empty-mobile-final.png. As capturas iniciais do resultado ainda mostram o tooltip anterior ao ajuste de foco; a captura final do estado vazio confirma o foco corrigido.

Build aprovado após a correção, com os avisos anteriores de chunk grande e comentários pure do Zod. Scans de layout antes/depois retornaram zero achados; git diff --check aprovado. Não foram adicionados testes unitários para a mudança de apresentação. Console sem erros. README, DESIGN e sidecar descrevem a nova superfície. Tema/viewport restaurados, aba fechada, conta sintética removida pelo ID/e-mail exatos e arquivo local de credenciais excluído.

## 2026-12-01 — Salvamento automático e histórico das análises

Cada análise mensal agora é salva no PostgreSQL com conta, mês, conteúdo, data, modelo, quantidade de registros e assinatura dos dados/instruções utilizados. Resultado e auditoria são gravados na mesma transação antes da resposta de sucesso. A migração aditiva `20261201190000_monthly_analysis_history` foi aplicada, e o cliente Prisma foi regenerado. Nenhum lançamento existente foi alterado pela migração. Solicitações já concluídas retornam o resultado salvo quando reenviadas com o mesmo identificador.

O drawer consulta primeiro o histórico autenticado do mês e seleciona a versão mais recente. O seletor permite consultar versões anteriores, com paginação em grupos de vinte. Atualizar cria uma nova versão. Consultas não chamam a IA e não consomem o limite de geração. Mudanças nos dados, modelo ou instruções preservam as respostas e exibem aviso em âmbar, incluindo mudanças durante a geração. A assinatura considera a versão atual dos prompts e não invalida a análise apenas pela passagem de um dia; mudanças reais de pendências/vencimentos continuam detectadas. Falhas de leitura e geração têm ações de recuperação distintas.

Uma conta sintética gerou duas análises reais: primeiro receitas de R$ 5.000,00 e despesas de R$ 1.500,00; depois despesas de R$ 1.600,00. Recarregar e reabrir recuperou exatamente o mesmo identificador da primeira análise. Editar o lançamento preservou seu texto e mostrou o aviso; atualizar criou a segunda versão com resultado de R$ 3.400,00. Selecionar a primeira recuperou o resultado anterior de R$ 3.500,00 e seu aviso. A conferência final no banco encontrou duas versões. As respostas reais são evidências da integração nesta amostra, não garantia de precisão futura da IA.

Passe visual único em 1440 × 1000 claro e 390 × 844 escuro. Evidências em `.impeccable/review/saved-analysis/`: `desktop-saved.png`, `desktop-history.png`, `mobile-dark-history.png` e `mobile-dark-actions.png`. Seletor, aviso, texto, metadados e botão foram legíveis; o botão ficou acessível por teclado e rolagem interna. No celular, largura do drawer de 390 px e scrollWidth de 389 px, sem overflow horizontal. Não foi necessária correção visual adicional. Tema e viewport restaurados, aba fechada, conta sintética removida por ID/e-mail exatos e arquivo de credenciais apagado.

Validações: suíte completa com 74 testes em onze arquivos aprovada; após ajustar a assinatura para a versão atual do prompt e acrescentar esse caso, os nove testes dos dois arquivos de análise passaram. Integração `test:monthly-analysis`, build e `security:check` aprovados após o ajuste. A integração cobre persistência após reconexão, isolamento de conta/mês, cursor estrangeiro, reenvio de solicitação concluída, aviso após edição, versões preservadas, falha de provedor sem registro parcial, paginação sem duplicações e consultas fora da cota de geração. O build mantém apenas os avisos anteriores de tamanho do chunk e comentários pure do Zod.

Detector executado uma vez em fonte: seis registros, sendo o aviso de Montserrat intencional e cinco advisories anteriores de tamanhos/raios em `theme.css`; nenhum aponta o seletor ou aviso novos. A identidade existente foi preservada. README, DESIGN e sidecar descrevem o histórico persistente e deixam explícito que o backup financeiro JSON não inclui as análises; o backup operacional do PostgreSQL deve incluí-las.

## 2026-12-01 — Ações no rodapé da análise

“Atualizar análise” foi movido para a direita do rodapé fixo, no lado oposto a “Instruções da análise”. As ações compartilham cor, peso, tamanho, ícones e fundo transparente; o botão mantém tooltip, foco e estados desabilitado/carregando/erro. O texto sobre preservar versões continua no corpo. A lógica de geração e salvamento não foi alterada.

Passe único em 1440 × 1000 claro e 390 × 844 escuro, com análise sintética previamente gravada e nenhuma chamada ao provedor. Capturas: `.impeccable/review/analysis-footer/desktop.png` e `mobile-dark.png`. As ações ficaram na mesma linha em extremidades opostas, com altura de 40 px; os estilos computados no desktop foram iguais (12 px, peso 600, verde e fundo transparente). No celular, clientWidth e scrollWidth de 389 px, sem overflow, e Tab de Instruções levou a Atualizar análise. Build aprovado, com os avisos preexistentes de chunk e comentários pure do Zod. Nenhum teste novo para esta alteração de apresentação. Tema/viewport restaurados e aba de QA fechada.

## 2026-12-01 — Guardrail com metas e gráficos

Diagnóstico: a instrução atual já era enviada em cada geração, mas o contexto mensal não incluía metas, o JSON aceitava apenas síntese/observações/próximos passos e a interface não tinha renderização de gráficos. Consultar uma análise salva também preservava a instrução da geração anterior. O fluxo agora inclui metas atuais e cenários calculados, aceita até três IDs de metas no retorno da IA e constrói as figuras no servidor/React com valores autenticados. IDs inexistentes ou repetidos são rejeitados. O histórico salva os números dos cenários e continua aceitando relatórios antigos sem gráficos. A assinatura considera alterações nas metas; o aviso e o Gerenciador explicam o uso de Atualizar análise após editar a instrução.

Os cenários excluem receitas pendentes e subtraem todas as despesas do mês e os aportes registrados no mês até a data da análise. O aporte fica limitado ao que falta para cada meta. Cada figura é uma alternativa para o mesmo valor; não é saldo bancário, previsão de rendimento ou aporte realizado. Figuras de duas séries usam rótulos, valores e percentuais, sem depender somente de cor. No celular, o nome e o objetivo quebram naturalmente.

O teste real usou somente conta e dados sintéticos: receita confirmada R$ 5.000,00, receita pendente R$ 1.000,00, despesa confirmada R$ 1.500,00, despesa pendente R$ 500,00 e aportes registrados R$ 300,00. Referência calculada R$ 2.700,00. As duas metas passaram, nos cenários, de R$ 1.000,00 para R$ 3.700,00 e de R$ 2.000,00 para R$ 4.700,00. A primeira chamada usou o texto enviado pelo usuário e selecionou ambos os gráficos, mas confundiu na síntese o líquido pendente com receita a receber. As instruções protegidas receberam uma distinção explícita entre esses campos em um único ajuste.

Na confirmação, a instrução foi editada pela interface para iniciar com “Pelas movimentações registradas”. A segunda chamada adotou o início solicitado, informou R$ 1.000,00 a receber, R$ 500,00 a pagar, resultado previsto R$ 4.000,00 e confirmado R$ 3.500,00, mantendo os gráficos. Recarregar recuperou o mesmo identificador, texto e figuras. O banco confirmou duas versões e os valores calculados. Essa amostra valida a integração; não garante obediência perfeita nem ausência de erros futuros no texto do modelo. Os valores dos gráficos são determinísticos.

Passe visual em 1440 × 1000 claro e 390 × 844 escuro, seguido apenas da confirmação do ajuste de instrução. Evidências em `.impeccable/review/analysis-goals/`: `desktop-initial.png`, `mobile-dark-initial.png`, `desktop-final.png`, `final-state.txt` e `result.json`. No celular, clientWidth e scrollWidth de 389 px, sem overflow. Ações do rodapé mantidas nas extremidades. Não foi necessária correção de layout.

Quatorze testes dos dois arquivos de análise, integração `test:monthly-analysis`, build e `security:check` aprovados. Os casos novos cobrem contexto atual, gráficos autenticados, metas inventadas/duplicadas, receita pendente, aportes anteriores, limite do objetivo, ausência de margem, metas concluídas, mudança de assinatura e compatibilidade do histórico. A integração também confirma a preservação dos valores dos gráficos após editar a meta. O build conserva os avisos anteriores de chunk grande e comentários pure do Zod. Detector executado uma vez: seis registros preexistentes em `theme.css` (Montserrat da marca e cinco advisories de tamanhos/raios), nenhum nos gráficos novos. Tema e viewport restaurados, aba fechada e conta/credenciais sintéticas removidas por identificação exata. Nenhum guardrail da conta real foi reescrito.

## 2026-12-01 — Planejamento condicionado e gráficos legíveis

O cenário anterior zerava o aporte quando a receita ainda estava a receber, mesmo com resultado previsto positivo, e as barras na escala do objetivo ocultavam aportes pequenos. O planejamento agora distingue a referência com receitas recebidas do restante previsto com todas as receitas, descontando despesas e aportes registrados. Receitas pendentes permitem uma simulação explicitamente condicionada à confirmação. A interface começa com 10% como exemplo ajustável, não taxa ideal, e permite explorar de 0 a 100% sem registrar aportes nem reescrever o relatório salvo. O texto mostra quanto separar e quanto restaria fora da meta. O servidor orienta a IA a incluir esse próximo passo quando solicitado pelo guardrail.

As barras comparam os valores em reais em uma escala local declarada; o percentual relativo à meta inteira aparece separadamente, com duas casas ou indicação de menos de 0,01%. Valores maiores e rótulos independentes da cor permitem leitura mesmo com uma meta elevada. Duas séries zeradas são substituídas por uma explicação. O histórico preserva números antigos e apresenta a atualização necessária para usar o novo planejamento. Reabrir uma versão restaura seu percentual inicial.

Uma chamada real com conta sintética reproduziu a imagem: receita prevista de R$ 9.000,00, despesa de R$ 3.000,00, ambas pendentes, e meta de R$ 450.000,00 sem reserva. A análise orientou separar R$ 600,00 como exemplo de 10%, condicionado ao recebimento. A interface mostrou R$ 5.400,00 restantes e progresso de 0% para 0,13%. Alterar pelo teclado para 20% mostrou R$ 1.200,00 e R$ 4.800,00 restantes; 0% exibiu a explicação sem barras vazias. Recarregar recuperou a mesma análise salva. A conferência no banco confirmou uma única análise, os dois lançamentos inalterados, reserva zero e nenhum aporte criado. Essa amostra comprova a integração, sem garantir precisão futura do texto gerado.

Passe visual único em 1440 × 1000 claro e 390 × 844 escuro, sem necessidade de correção adicional. Evidências em `.impeccable/review/analysis-planning/`: `desktop.png`, `mobile-dark.png`, `mobile-chart.png` e `result.json`. No celular, clientWidth e scrollWidth de 389 px, sem overflow horizontal. Tema e viewport restaurados, aba fechada, conta sintética removida por ID/e-mail exatos e arquivo local de credenciais apagado.

Dezesseis testes dos dois arquivos de análise, integração `test:monthly-analysis`, build e `security:check` aprovados. Os testes cobrem receitas pendentes, déficit, percentual zero, centavos, limites de precisão, limite da meta e compatibilidade dos relatórios antigos. O build mantém os avisos anteriores de chunk grande e comentários pure do Zod. Detector executado uma vez: oito registros em `theme.css`, seis anteriores e dois advisories de 20 px para os novos valores de resumo/percentual. O tamanho reutiliza indicadores existentes e está documentado como escolha de legibilidade. README, DESIGN e sidecar atualizados; nenhum guardrail da conta real foi reescrito.

## 2026-12-01 — Visão anual integrada às Movimentações

Fluxo de caixa deixou de ser um módulo separado. A aba Visão anual, entre Lançamentos do mês e Recorrências, compara janeiro a dezembro por vencimento; o seletor altera o ano do período global preservando o mês. “Previstos” e “Confirmados” atualizam indicadores, curvas, maiores valores e tabela. Receitas usam verde contínuo e despesas vermelho tracejado, com legenda, unidade R$, tooltip e inspeção por teclado. Meses sem registros mantêm lacunas/travessões e empates de maior valor são preservados. A tabela abre o mês e limpa os filtros da lista. A rota antiga redireciona e o dashboard aponta para a visão anual; a análise mensal fica oculta somente nessa aba. A consulta não grava dados financeiros.

QA funcional com 25 lançamentos sintéticos em doze meses: receitas/despesas previstas de R$ 117.200,00/R$ 70.900,00 e resultado de R$ 46.300,00; confirmadas de R$ 94.200,00/R$ 58.100,00 e resultado de R$ 36.100,00. Maior receita prevista em dezembro (R$ 14.000,00), maior despesa em agosto (R$ 9.800,00) e maior receita confirmada em setembro (R$ 12.500,00). Abrir agosto mostrou R$ 9.000,00/R$ 9.800,00 e resultado de −R$ 800,00. Ano 2027 vazio, redirecionamento legado e seleção anual após recarregar verificados. Os 25 lançamentos permaneceram inalterados; nenhuma chamada à IA. Conta sintética removida por identificação exata e credenciais locais apagadas.

Passe visual em 1440 × 1000 claro e 390 × 844 escuro. Evidências em `.impeccable/review/annual-movements/`: `desktop.png`, `desktop-full.png`, `mobile-dark.png` e `mobile-chart.png`. A captura de viewport é a referência do shell; o desvanecimento da lateral na imagem de página inteira é artefato de captura. Largura da página igual à largura rolável: 1440 px no desktop e 375 px úteis no celular, com scrollbar de 15 px. O gráfico móvel mantém 600 px dentro de região de 309 px; gráfico e tabela rolam internamente. Console sem erros. Revisão final: SHIP, sem defeitos materiais. Tema e viewport restaurados; aba de QA fechada.

Dezenove testes em três arquivos de visão anual/análise mensal/servidor, `npm run build`, `security:check` e `git diff --check` aprovados. Detector executado uma vez: nove registros, oito anteriores e um advisory para os valores anuais de 18 px, reutilizados da tipografia existente. Nenhum token foi alterado e não houve nova execução do detector. DESIGN e sidecar atualizados para o comportamento integrado, com JSON validado; histórico de QA preservado.

## 2026-12-01 — Parcelas, ações e vencimentos anteriores na lista mensal

A lista mensal ganhou a coluna Parcelas (“N de total” ou travessão) e menu de reticências para confirmar pagamento/recebimento, desfazer para pendente, editar e abrir a confirmação de exclusão. O gatilho de 40 px, tooltip, menu Radix em portal e superfícies são compartilhados. Receitas mantêm verde e despesas vermelho; vencimentos antigos ganham uma linha auxiliar âmbar. A baixa usa a data atual e muda somente o lançamento selecionado, preservando vencimento, valor, grupo de parcelas e recorrência.

Conforme a decisão confirmada pelo usuário, somente receitas e despesas antigas ainda pendentes entram no mês atual real; não há transporte do resultado líquido anterior. Baixas de vencimentos antigos ficam no mês da confirmação e deixam de ser carregadas nos seguintes. Indicadores discriminam valores do mês e anteriores; o aviso antes dos filtros explica essa composição. A análise mensal usa a mesma coleção completa, com agregado anterior separado e já incluído nos totais. Assinatura versão 4, histórico preservado e aviso de desatualização mantêm a distinção entre versões. O guardrail padrão foi atualizado sem reescrever textos personalizados existentes. Visão anual conta cada registro uma vez no vencimento original; Dashboard e Relatórios mantêm a base por vencimento.

QA no navegador com conta sintética em dezembro de 2026: despesa anterior de novembro de R$ 250,00 mais R$ 250,00 de dezembro resultaram em R$ 500,00; receita anterior de R$ 1.000,00 mais R$ 9.000,00 de dezembro resultaram em R$ 10.000,00. A lista mostrou somente quatro registros, sem incluir a parcela de janeiro de 2027. Foram verificados pagar/desfazer/pagar novamente a despesa antiga, receber a receita antiga, recarregar e filtrar pagos/recebidos. A interface conservou os vencimentos de novembro e mostrou baixas em 1º de dezembro. Editar/cancelar e abrir/cancelar a confirmação de exclusão funcionaram. A conferência no banco confirmou cinco lançamentos preservados, dois pagos e parcelas de dezembro/janeiro ainda previstas. Nenhuma chamada à IA.

Passe visual único em lote, sem necessidade de correção. Evidências em `.impeccable/review/transaction-actions/`: `desktop-menu.png` (1440 × 1000), `desktop-paid.png` (página inteira de 1425 × 1238), `mobile-menu-dark.png` (390 × 844) e `mobile-installments-dark.png` (375 × 812, conteúdo mais estreito). O desvanecimento da lateral na captura de página inteira é artefato de captura. Revisão final: SHIP, sem problemas materiais. Viewport e tema restaurados, aba de QA fechada, conta sintética removida pelo ID/e-mail exatos e arquivo `qa.json` apagado.

Quarenta e dois testes em cinco arquivos (`finance`, `annual-movements`, `monthly-movements`, `monthly-analysis` e `server/monthly-analysis`), integração `test:monthly-analysis`, build, `security:check` e `git diff --check` aprovados. Detector executado uma vez: nove registros preexistentes em `transaction-actions/detector.json`, sem apontar novos estilos. DESIGN e sidecar receberam somente a extensão comportamental; tokens, estilos e histórico anterior, inclusive o recurso anual documentado hoje, foram preservados. JSON validado e diff conferido; não houve nova rodada de testes ou revisão visual para esta atualização documental.

## 2026-12-01 — Coluna de ações e edição da parcela atual

O menu de reticências ocupa a última coluna, Ações, com título visível, alinhamento à direita, largura mínima de 84 px, respiro final de 8 px e separador vertical discreto. Valor conserva 24 px de padding à direita. A edição de lançamentos parcelados oferece Parcela atual com o número existente e dica do total. O campo aceita somente inteiro obrigatório entre 1 e o total; não renumera outros registros nem altera seus valores ou vencimentos.

QA em conta sintética: edição de 2 para 3 em um lançamento de três parcelas, salvamento e recarga mantiveram 3 de 3. Zero, 4, 1,5 e campo vazio foram rejeitados pela validação; tentar salvar 4 manteve o editor aberto. A conferência no banco confirmou exatamente uma edição bem-sucedida, somente o número do lançamento escolhido alterado e os outros dois registros intactos. A conta de teste foi removida por ID/e-mail exatos, e o arquivo local de credenciais foi apagado. Nenhuma chamada à IA.

Passe visual único em 1440 × 1000 claro e 390 × 844 escuro. Evidências em `.impeccable/review/installment-edit/`: `desktop-actions.png`, `desktop-editor.png`, `mobile-actions-dark.png` e `mobile-editor-dark.png`. Menu, cabeçalho e valores ficaram separados; tabela móvel manteve rolagem interna. Campo e dica legíveis no modal móvel, com clientWidth e scrollWidth de 343 px. Console sem erros. Sem correção visual adicional; tema/viewport restaurados e aba fechada.

Build aprovado, com os avisos preexistentes sobre chunk grande e comentários pure do Zod. Não foram adicionados testes unitários para este ajuste de apresentação e metadado; validação, salvamento real e persistência foram conferidos pela interface e banco. Detector executado uma vez: nove registros preexistentes em `installment-edit/detector.json`, sem achados sobre os controles novos. README, DESIGN e sidecar receberam apenas a documentação desse comportamento.

## 2026-12-01 — Espaçamento da tabela sem divisor de ações

Removido o separador vertical da coluna Ações. Células passam a compartilhar 16 px de padding horizontal; Descrição recebe 32% da largura e mínimo de 240 px, com quebra de texto longo. Ações usa 72 px e padding horizontal de 8 px, mantendo menu e título à direita. Os números continuam alinhados à direita. Somente o CSS da tabela mensal e sua documentação foram alterados.

Conferência visual no navegador existente, sem editar dados. Os estilos computados confirmaram borda vertical de 0 px, padding de 16 px nas seis colunas e 8 px em Ações. Em viewport móvel de 390 × 844, documento e largura rolável mediram 375 px; a tabela de 848 px permaneceu em uma área rolável interna de 309 px. A viewport original foi restaurada. Scans de layout antes/depois sem achados, JSON do design válido e diff sem erros. Nenhum teste unitário adicional para esta alteração exclusivamente visual.

## 2026-12-01 — Parcelas junto à categoria e paginação mensal

Número de parcelas passou para a mesma linha de Categoria, inclusive no celular. Fica desabilitado para Uma vez/Todo mês e é habilitado com validação obrigatória ao selecionar Parcelado. A edição de uma parcela existente preserva Parcela atual nesse espaço. O painel destacado foi substituído por resumo textual de quantidade, valor e total. Os botões de frequência expõem aria-pressed.

A listagem mensal usa doze registros por página, com intervalo/total, mês, Anterior/Próxima e Página N de total. Filtros, busca, mês e visualização reiniciam a página; redução de resultados mantém uma página válida. Indicadores e análise permanecem mensais, e a exportação continua usando toda a coleção filtrada. Rodapé se reorganiza no celular.

Conta sintética com 25 lançamentos confirmou páginas de 12, 12 e 1, últimos controles desabilitados, busca com um resultado, filtro com doze, filtro vazio e mudança de mês. Campo de parcelas inicialmente desabilitado, habilitado em Parcelado e novamente desabilitado em Todo mês; quantidade 1, 121 e 2,5 inválida. Cadastro real de três parcelas de R$ 33,33 mostrou total de R$ 99,99. A conferência no banco encontrou as três parcelas exatas nos meses dezembro/janeiro/fevereiro e a parcela anterior preservada. Na lista filtrada de pendências, duas baixas reduziram 26 para 24 resultados e corrigiram a página 3 para 2. Nenhuma chamada à IA.

Passe visual em 1440 × 1000 claro e 390 × 844 escuro. Evidências em `.impeccable/review/pagination-installments/`: `desktop-pagination.png`, `desktop-disabled.png`, `mobile-pagination-dark.png` e `mobile-form-dark.png`. No celular, documento e scrollWidth de 375 px; campos Categoria/Parcelas alinhados em y=401, cada um com 146 px, região de 303 px sem overflow. Navegação Anterior confirmada após estabilizar a troca de viewport. Console sem erros. Tema e viewport restaurados, aba fechada, conta sintética removida por ID/e-mail exatos e credenciais locais apagadas.

Build, security:check, JSON do design e diff check aprovados; build mantém os avisos anteriores de chunk e comentários pure do Zod. Sem testes unitários que espelhem o componente: os fluxos e a persistência foram verificados na interface/banco. Detector executado uma vez nos quatro arquivos de interface, incluindo o CSS legado: cem registros, todos anteriores a esta mudança; nenhum aponta o campo, resumo ou paginação novos. README, DESIGN e sidecar atualizados, preservando tokens e histórico anterior.
