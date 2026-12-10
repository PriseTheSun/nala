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

O cadastro é aberto, sem necessidade de convite. Use **Comece por aqui** na tela de acesso e informe nome, e-mail, senha de pelo menos 10 caracteres e confirmação da senha. Nenhum e-mail é enviado e nenhuma caixa postal é criada. Toda nova conta começa sem dados financeiros. A aplicação ainda não possui recuperação de senha por e-mail.

Para configurar a chave de IA, edite `OPENAI_API_KEY` diretamente no arquivo protegido `/opt/nala/shared/runtime.env` dentro da VPS. Não a passe como argumento de comando. Publique novamente pela ação manual **Run workflow** no GitHub para recriar a API com o valor atualizado. Deixar a chave vazia mantém as funções financeiras e faz a IA informar que não está configurada.

## Configuração do GitHub

Ambiente: `production`, limitado à branch `main`. Variável do repositório: `NALA_VPS_HOST`. Secrets do ambiente: `NALA_DEPLOY_SSH_KEY` e `NALA_SSH_KNOWN_HOSTS`. A chave privada administrativa fica somente neste computador; não é enviada ao GitHub. A chave do deploy é específica deste repositório e sua parte pública tem comando SSH forçado na VPS.

A configuração local (`compose.yaml`, `.env` e scripts locais) continua independente. A produção usa `compose.production.yaml`. As rotinas de implantação ficam em `deploy/vps.py`; o bootstrap instala uma cópia em `/opt/nala/manager.py` e cada deploy bem-sucedido atualiza essa cópia.
