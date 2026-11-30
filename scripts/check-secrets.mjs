import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(root, ".env");
const failures = [];
const meta = fs.lstatSync(envPath);
if (meta.isSymbolicLink())
  failures.push("O .env não pode ser um link simbólico.");
if (process.platform !== "win32" && (meta.mode & 0o077) !== 0)
  failures.push(
    "O .env permite acesso de outros usuários. Use chmod 600 .env.",
  );
const secret = dotenv.parse(fs.readFileSync(envPath)).OPENAI_API_KEY?.trim();
const ignore = fs.readFileSync(path.join(root, ".gitignore"), "utf8");
if (!ignore.split(/\r?\n/).includes(".env*") || /^!\.env\s*$/m.test(ignore))
  failures.push("O .env precisa estar excluído do Git.");

function scan(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (["node_modules", ".git"].includes(entry.name) || entry.isSymbolicLink())
      continue;
    const absolute = path.join(directory, entry.name);
    if (absolute === envPath) continue;
    if (entry.isDirectory()) scan(absolute);
    else if (secret && fs.readFileSync(absolute).includes(Buffer.from(secret)))
      failures.push(
        `Credencial encontrada fora do .env: ${path.relative(root, absolute)}`,
      );
  }
}
scan(root);
if (failures.length) {
  for (const failure of failures) console.error(failure);
  process.exitCode = 1;
} else {
  console.log(
    `Proteções verificadas: permissão restrita no .env, exclusão do Git e ${secret ? "chave ausente do código, documentação e build" : "nenhuma chave configurada"}.`,
  );
}
