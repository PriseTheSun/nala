import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import dotenv from "dotenv";

export function checkSecrets(root) {
  const envPath = path.join(root, ".env");
  const failures = [];
  let local = {};
  if (fs.existsSync(envPath)) {
    const meta = fs.lstatSync(envPath);
    if (!meta.isFile()) {
      failures.push("O .env precisa ser um arquivo regular, sem link simbólico.");
    } else {
      if (process.platform !== "win32" && (meta.mode & 0o077) !== 0)
        failures.push("O .env permite acesso de outros usuários. Use chmod 600 .env.");
      local = dotenv.parse(fs.readFileSync(envPath));
    }
  }
  if (local.OPENAI_API_KEY_SOURCE === "keychain" && local.OPENAI_API_KEY?.trim())
    failures.push("Remova a cópia da chave do .env ao usar o Chaves do macOS.");

  // Check Git's effective rules and index; .gitignore cannot untrack a file.
  const ignored = spawnSync("git", ["check-ignore", "--no-index", "--quiet", ".env"], {
    cwd: root,
    stdio: "ignore",
  });
  if (ignored.status !== 0)
    failures.push("O .env precisa estar excluído do Git.");
  const tracked = spawnSync("git", ["ls-files", "-z", "--cached", "--", ".env", ".env.*"], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  if (tracked.status !== 0)
    failures.push("Não foi possível verificar o índice do Git.");
  else if (tracked.stdout.split("\0").some((file) => file && file !== ".env.example"))
    failures.push("Há arquivo de ambiente rastreado pelo Git. Remova-o do índice e revise o histórico.");

  const knownSecrets = [local.OPENAI_API_KEY, process.env.OPENAI_API_KEY, local.RESEND_API_KEY, process.env.RESEND_API_KEY]
    .map((value) => value?.trim())
    .filter(Boolean);
  const secretPattern = /\b(?:sk-|re_)[A-Za-z0-9_-]{20,}\b/;
  const bundleDir = path.join(root, "dist") + path.sep;
  const sourceDirectory = path.resolve(root).split(path.sep).join("/") + "/src/";
  function scan(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (["node_modules", ".git"].includes(entry.name) || entry.isSymbolicLink())
        continue;
      const absolute = path.join(directory, entry.name);
      if (absolute === envPath) continue;
      if (entry.isDirectory()) scan(absolute);
      else if (entry.isFile()) {
        const content = fs.readFileSync(absolute);
        if (absolute.startsWith(bundleDir) && content.includes(Buffer.from(sourceDirectory)))
          failures.push(`Caminho local do código no pacote web: ${path.relative(root, absolute)}`);
        if (
          secretPattern.test(content.toString("utf8")) ||
          knownSecrets.some((secret) => content.includes(Buffer.from(secret)))
        )
          failures.push(`Possível credencial fora do .env: ${path.relative(root, absolute)}`);
      }
    }
  }
  scan(root);
  return failures;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
    const failures = checkSecrets(root);
    if (failures.length) {
      for (const failure of failures) console.error(failure);
      process.exitCode = 1;
    } else {
      console.log("Verificação concluída: permissões e exclusão do Git corretas; nenhuma chave detectada no código, documentação ou build.");
    }
  } catch {
    // Never print raw parser/filesystem errors that may contain input data.
    console.error("Não foi possível concluir a verificação de segredos.");
    process.exitCode = 1;
  }
}
