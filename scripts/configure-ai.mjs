import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Writable } from "node:stream";
import { createInterface } from "node:readline";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const destination = path.join(root, ".env");

async function readSecret() {
  if (!process.stdin.isTTY) {
    let input = "";
    for await (const chunk of process.stdin) {
      input += chunk;
      if (input.length > 2048) throw new Error("Entrada muito longa.");
    }
    return input.trim();
  }
  // readline writes into a silent stream; the key is never echoed or included
  // in process arguments, shell history or the command's output.
  const silent = new Writable({
    write(_chunk, _encoding, done) {
      done();
    },
  });
  const reader = createInterface({
    input: process.stdin,
    output: silent,
    terminal: true,
  });
  process.stdout.write(
    "Cole a chave secreta e pressione Enter (entrada oculta):\n",
  );
  return new Promise((resolve, reject) => {
    reader.question("", (value) => {
      reader.close();
      resolve(value.trim());
    });
    reader.on("SIGINT", () => {
      reader.close();
      reject(new Error("Configuração cancelada."));
    });
  });
}

try {
  if (process.argv.length > 2)
    throw new Error("Não passe a chave como argumento. Use a entrada oculta.");
  const secret = await readSecret();
  if (!/^sk-[A-Za-z0-9_-]{20,}$/.test(secret))
    throw new Error(
      "Informe a chave secreta completa, sem espaços ou conteúdo adicional.",
    );
  const exists = fs.existsSync(destination);
  if (exists && fs.lstatSync(destination).isSymbolicLink())
    throw new Error(
      "O arquivo de configuração não pode ser um link simbólico.",
    );
  const original = exists
    ? fs.readFileSync(destination, "utf8")
    : fs.readFileSync(path.join(root, ".env.example"), "utf8");
  const lines = original
    .split(/\r?\n/)
    .filter((line) => !/^\s*(?:export\s+)?OPENAI_API_KEY\s*=/.test(line));
  const next = `${lines.join("\n").trimEnd()}\nOPENAI_API_KEY=${secret}\n`;
  if (exists) fs.chmodSync(destination, 0o600);
  fs.writeFileSync(destination, next, { mode: 0o600 });
  fs.chmodSync(destination, 0o600);
  console.log(
    "Chave salva no .env com permissão 600. Nenhum segredo foi exibido. A API local lê a configuração na próxima mensagem.",
  );
} catch (error) {
  // All messages here are authored locally; never include supplied input.
  console.error(
    error instanceof Error &&
      /Entrada muito longa|Configuração cancelada|Não passe a chave|Informe a chave|link simbólico/.test(
        error.message,
      )
      ? error.message
      : "Não foi possível salvar a configuração com segurança.",
  );
  process.exitCode = 1;
}
