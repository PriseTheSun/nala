import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Writable } from "node:stream";
import { createInterface } from "node:readline";
import { randomBytes } from "node:crypto";
import { saveOpenAIKeychain } from "../server/keychain.mjs";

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
  if (!/^sk-[A-Za-z0-9_-]{20,2045}$/.test(secret))
    throw new Error(
      "Informe a chave secreta completa, sem espaços ou conteúdo adicional.",
    );
  const exists = fs.existsSync(destination);
  if (exists && !fs.lstatSync(destination).isFile())
    throw new Error(
      "O arquivo de configuração não pode ser um link simbólico.",
    );
  const original = exists
    ? fs.readFileSync(destination, "utf8")
    : fs.readFileSync(path.join(root, ".env.example"), "utf8");
  const useKeychain = process.platform === "darwin";
  if (useKeychain) saveOpenAIKeychain(secret);
  const lines = original
    .split(/\r?\n/)
    .filter((line) => !/^\s*(?:export\s+)?OPENAI_API_KEY(?:_SOURCE)?\s*=/.test(line));
  const setting = useKeychain
    ? "OPENAI_API_KEY_SOURCE=keychain"
    : `OPENAI_API_KEY=${secret}`;
  const next = `${lines.join("\n").trimEnd()}\n${setting}\n`;
  const temporary = `${destination}.${randomBytes(8).toString("hex")}.tmp`;
  try {
    fs.writeFileSync(temporary, next, { mode: 0o600, flag: "wx" });
    fs.renameSync(temporary, destination);
  } finally {
    fs.rmSync(temporary, { force: true });
  }
  console.log(
    useKeychain
      ? "Chave salva no Chaves do macOS. O .env contém apenas a referência, com permissão 600. A API local lê a configuração na próxima mensagem."
      : "Chave salva no .env com permissão 600. A API local lê a configuração na próxima mensagem. Em produção, use um gerenciador de segredos.",
  );
} catch (error) {
  // All messages here are authored locally; never include supplied input.
  console.error(
    error instanceof Error &&
      /Entrada muito longa|Configuração cancelada|Não passe a chave|Informe a chave|link simbólico|Não foi possível salvar a chave no Chaves/.test(
        error.message,
      )
      ? error.message
      : "Não foi possível salvar a configuração com segurança.",
  );
  process.exitCode = 1;
}
