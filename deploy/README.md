# Nala na VPS

Destino: `https://nala.logichouse.io`, VPS `189.12.120.114`.

Um push na `main` executa testes, build e verificação de segredos no GitHub Actions. Após aprovação desses passos, uma chave exclusiva de implantação solicita à VPS a publicação daquele SHA. Pull requests só executam os checks.

O usuário SSH `nala-deploy` aceita apenas `deploy <sha completo>`. Ele não tem terminal interativo, encaminhamento de portas ou acesso à chave administrativa. A VPS verifica que o commit pertence ao histórico de `origin/main`, serializa os deploys e constrói imagens identificadas pelo SHA. Os autores com permissão para alterar a `main` controlam o código implantado: mantenha esse acesso restrito.

## Serviços e dados

- Caddy entrega o frontend, encaminha `/api` e renova o HTTPS automaticamente.
- A API roda como usuário `node`, atrás de um único proxy, sem porta publicada no host.
- PostgreSQL 17 usa um volume persistente e uma rede interna, sem porta pública.
- Somente 80/443 são publicados pelo Compose. A administração SSH usa 22.
- `/opt/nala/shared/runtime.env` guarda as configurações do servidor, com permissão 600. Nunca copie esse arquivo para o Git.
- `/opt/nala/releases/<sha>` contém cada versão; `/opt/nala/current` aponta para a versão que passou pela verificação pública.

Antes de migrar o banco, o deploy grava um dump em `/opt/nala/backups`. A migração usa uma credencial temporária, removida ao terminar; a API usa o papel restrito `nala_app`. Se o novo serviço falhar após a migração, o deploy tenta restaurar os containers anteriores. Migrações não são desfeitas automaticamente: escreva mudanças compatíveis com a versão anterior. Uma atualização pode causar uma breve indisponibilidade durante a recriação dos containers.

Os backups ficam na mesma VPS, sem cópia externa e sem remoção automática. São proteção para alterações de aplicação, não para perda do servidor. Monitore espaço e estabeleça uma cópia externa antes de armazenar dados importantes. Nunca use `docker compose down -v` neste ambiente.

## Operação

Conecte como administrador e execute:

```bash
python3 /opt/nala/manager.py status
python3 /opt/nala/manager.py backup
```

O cadastro exige confirmação prévia por e-mail: **Comece por aqui** → informar e-mail → abrir a mensagem → **Confirmar e-mail e continuar** → preencher nome e senha. Toda nova conta começa sem dados financeiros. A aplicação ainda não possui recuperação de senha por e-mail.

A tela que iniciou a solicitação acompanha a confirmação e a conclusão a cada cinco segundos enquanto visível. Ao abrir o link no celular, o PC informa que o e-mail foi confirmado e aguarda a conclusão; depois oferece **Entrar neste dispositivo**, com o e-mail preenchido e a senha obrigatória. Recarregar `/cadastro` retoma uma solicitação válida. Falhas de rede usam espera crescente, abas ocultas pausam as consultas e pedidos vencidos oferecem um novo link.

O acompanhamento usa um cookie próprio HttpOnly/Secure/SameSite=Strict e um segredo aleatório independente, guardado no banco somente como hash, com duração máxima de 30 minutos (15 para o link e até 15 para concluir). Ele observa exclusivamente a tentativa iniciada naquele navegador, não pesquisa contas por e-mail e não concede comprovante de cadastro nem sessão. A conclusão é gravada na mesma transação da conta e vinculada ao comprovante exato usado. Reenvios não associam observadores de outros navegadores ao link novo; a troca de endereço revoga o observador anterior. O endpoint de andamento limita consultas por IP e não permite cache. Tentativas anteriores à implantação desse acompanhamento não recebem observadores retroativamente.

## Confirmação de e-mail

O envio usa a API HTTPS do Resend. Não é necessário instalar SMTP na VPS nem contratar uma caixa postal. Antes de publicar esta versão:

1. Crie a conta do Resend e adicione o domínio de envio `nala.logichouse.io` (região São Paulo, se disponível na conta).
2. Adicione **somente os registros DNS retornados pelo Resend** para esse subdomínio e aguarde a verificação. Preserve o registro A de `nala`, os registros Reach e o SPF/DMARC da raiz. Não crie um segundo SPF no mesmo nome.
3. Desative **open tracking** e **click tracking** nesse domínio: links de confirmação não devem ser rastreados ou reescritos. Configure TLS obrigatório (`enforced`).
4. Gere uma chave com permissão **Sending access**, restrita ao domínio de envio. A aplicação não precisa de permissão para administrar domínios, contatos ou a conta.
5. Edite `/opt/nala/shared/runtime.env` diretamente no servidor (permissão 600), adicionando `RESEND_API_KEY` e `REGISTRATION_EMAIL_FROM=noreply@nala.logichouse.io`. Não envie a chave pelo chat, argumentos de linha de comando, Git ou logs. Em desenvolvimento, use o `.env` local protegido.
6. Publique a versão com o fluxo novo; o deploy aplica a migração e concede acesso somente às novas tabelas necessárias ao papel `nala_app`. Verifique um envio real para um endereço controlado antes de anunciar o cadastro.

Sem credencial ou remetente, o pedido de confirmação retorna HTTP 503 e nunca libera o cadastro. Contas existentes continuam podendo entrar. Sem receber a mensagem não existe validação: nem parâmetros como `verified=true`, nem o antigo convite administrativo substituem o comprovante. Os tokens expiram após 15 minutos, são armazenados apenas como hash e consumidos atomicamente. Não registre corpos de requisições de autenticação, cookies ou mensagens do provedor em ferramentas de observabilidade.

O limite inicial global é 90 tentativas de envio por janela de 24 horas, conservador para o plano gratuito; tentativas com falha também contam. Há limites por endereço e IP. O contador por IP reside na instância; os demais ficam no PostgreSQL. Ao escalar o tráfego, revise tanto esses limites quanto a cota contratada antes de alterá-los. Registros expirados são removidos no próximo pedido de envio aceito; backups do banco podem conservar os hashes até a sua própria expiração/retenção.

## Segredo de IA na VPS

A chave OpenAI fica em `/opt/nala/shared/secrets/openai/api_key`, fora das versões e do `runtime.env`. O arquivo é `root:1000` com permissão `440`; os diretórios pais restringem acesso no host. Somente a API recebe a pasta por montagem somente para leitura em `/run/secrets/nala-openai`. O container recebe apenas `OPENAI_API_KEY_FILE`, portanto `docker inspect` não contém o valor da chave de IA. O frontend, o PostgreSQL e o container de manutenção não recebem essa montagem.

Para configurar ou substituir a chave, conecte à VPS como administrador e execute:

```bash
python3 /opt/nala/current/deploy/store-ai-key.py
```

A entrada é oculta. Não passe a chave como argumento nem pelo chat. O script grava atomicamente e remove a cópia antiga do `runtime.env`. A API relê o arquivo na próxima solicitação, sem reinício. Arquivo ausente, inválido, público ou gravável pelo grupo deixa a IA indisponível; não há fallback para uma chave antiga do ambiente. Em uma instalação nova, o provisionamento cria um arquivo vazio para manter a IA opcional.

Este é armazenamento local protegido, não um cofre externo com KMS, auditoria e rotação automática. Administradores root/Docker e a própria API precisam conseguir ler o segredo. Após uma troca, revogue a chave anterior no provedor. Chaves já compartilhadas em chat também precisam ser revogadas, mesmo se a conversa for apagada.

## Configuração do GitHub

Ambiente: `production`, limitado à branch `main`. Variável do repositório: `NALA_VPS_HOST`. Secrets do ambiente: `NALA_DEPLOY_SSH_KEY` e `NALA_SSH_KNOWN_HOSTS`. A chave privada administrativa fica somente neste computador; não é enviada ao GitHub. A chave do deploy é específica deste repositório e sua parte pública tem comando SSH forçado na VPS.

A configuração local (`compose.yaml`, `.env` e scripts locais) continua independente. A produção usa `compose.production.yaml`. As rotinas de implantação ficam em `deploy/vps.py`; o bootstrap instala uma cópia em `/opt/nala/manager.py` e cada deploy bem-sucedido atualiza essa cópia.
