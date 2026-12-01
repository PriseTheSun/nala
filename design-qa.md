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
