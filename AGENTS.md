# Trabalho neste repositório

- A cada commit, atualize a versão do app e descreva as mudanças em português no changelog. Use `npm run release:prepare -- patch "Descrição"` (ou `minor`/`major` conforme o impacto), revise e inclua `package.json`, `package-lock.json`, `src/data/releases.json` e `CHANGELOG.md` no mesmo commit.
- A página do app usa `src/data/releases.json` como fonte do histórico. O hook `.githooks/pre-commit` valida a versão e os arquivos no índice. Em novos clones, execute `npm run hooks:install`.
- Teste as mudanças antes de realizar um commit. Não publique nem faça push sem solicitação do usuário.
- Preserve o diretório não rastreado `nala_app/`.
