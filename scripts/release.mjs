import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const format = entries => '# Changelog da Nala\n\n' + entries.map(e => `## ${e.version} — ${e.date}\n\n${e.changes.map(c => '- ' + c).join('\n')}`).join('\n\n') + '\n';
const version = value => { if (!/^\d+\.\d+\.\d+$/.test(value)) throw new Error('Use uma versão major.minor.patch.'); return value.split('.').map(Number); };
try {
  const mode = process.argv[2];
  if (mode === 'prepare') {
    const pkg = read('package.json'), entries = read('src/data/releases.json');
    const [major, minor, patch] = version(pkg.version);
    const bump = process.argv[3] || 'patch';
    const next = { major: `${major + 1}.0.0`, minor: `${major}.${minor + 1}.0`, patch: `${major}.${minor}.${patch + 1}` }[bump];
    const changes = process.argv.slice(4).map(s => s.trim()).filter(Boolean);
    if (!next || !changes.length) throw new Error('Uso: npm run release:prepare -- patch|minor|major "Descrição da mudança" ["Outra mudança"]');
    const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date());
    entries.unshift({ version: next, date, changes });
    pkg.version = next;
    const lock = read('package-lock.json'); lock.version = next; lock.packages[''].version = next;
    for (const [file, data] of [['package.json', pkg], ['package-lock.json', lock], ['src/data/releases.json', entries]]) fs.writeFileSync(path.join(root, file), JSON.stringify(data, null, 2) + '\n');
    fs.writeFileSync(path.join(root, 'CHANGELOG.md'), format(entries));
    console.log(`Versão ${next} preparada. Revise e inclua os quatro arquivos no commit.`);
  } else if (mode === 'check') {
    const staged = process.argv.includes('--staged');
    const get = file => staged ? JSON.parse(git('show', ':' + file)) : read(file);
    const pkg = get('package.json'), lock = get('package-lock.json'), entries = get('src/data/releases.json');
    const previous = JSON.parse(git('show', 'HEAD' + (staged ? '' : '^') + ':package.json')).version;
    const current = version(pkg.version), old = version(previous);
    const index = current.findIndex((v,i) => v !== old[i]);
    if (index < 0 || current[index] < old[index]) throw new Error('Atualize a versão antes do commit: npm run release:prepare -- patch "Descrição da mudança".');
    if (!entries[0]?.changes?.length || entries[0].version !== pkg.version || lock.version !== pkg.version || lock.packages[''].version !== pkg.version) throw new Error('Changelog, versão do app e lockfile devem estar sincronizados.');
    const markdown = staged ? git('show', ':CHANGELOG.md') : fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').trim();
    if (markdown !== format(entries).trim()) throw new Error('CHANGELOG.md difere do histórico exibido no app. Use release:prepare.');
    console.log(`Changelog e versão ${pkg.version} verificados.`);
  } else if (mode === 'install') {
    let configured = ''; try { configured = git('config', '--local', '--get', 'core.hooksPath'); } catch { /* unset */ }
    if (configured && configured !== '.githooks') throw new Error('Já existe um diretório de hooks. Integre o verificador sem sobrescrever seus hooks.');
    const defaultHook = path.join(root, git('rev-parse', '--git-path', 'hooks/pre-commit'));
    if (!configured && fs.existsSync(defaultHook)) throw new Error('Já existe um pre-commit. Integre o verificador ao hook existente.');
    fs.chmodSync(path.join(root, '.githooks/pre-commit'), 0o755);
    git('config', '--local', 'core.hooksPath', '.githooks');
    console.log('Verificação de versão instalada para este clone.');
  } else throw new Error('Comando de release inválido.');
} catch (error) { console.error(error.message); process.exitCode = 1; }
