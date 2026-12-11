import { randomBytes, createHash } from "node:crypto";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parse } from "dotenv";
import { z } from "zod";
import { assertRuntimeRole } from "../server/database-role.mjs";
import { PrismaClient } from "@prisma/client";

const root = fileURLToPath(new URL("../", import.meta.url));
const envFile = new URL("../.env", import.meta.url);
const pendingFile = new URL("../.env.nala-runtime-pending", import.meta.url);
const connection = (user, password) => `postgresql://${user}:${password}@127.0.0.1:5440/nala?schema=public`;
const randomSecret = () => randomBytes(32).toString("hex");

function sql(input) {
  const result = spawnSync("docker", ["compose", "exec", "-T", "--user", "postgres", "postgres",
    "psql", "-X", "-qAt", "-v", "ON_ERROR_STOP=1", "-U", "nala", "-d", "nala"],
    { cwd: root, input, encoding: "utf8", timeout: 60000, stdio: ["pipe", "pipe", "pipe"] });
  // PostgreSQL diagnostics can include a credential-bearing statement.
  if (result.status !== 0) throw new Error("Falha no provisionamento SQL. Confira se o banco local está pronto e se o operador tem acesso ao Docker.");
  return result.stdout.trim();
}
function readConfig(file) {
  if (!fs.existsSync(file)) return "";
  if (!fs.lstatSync(file).isFile()) throw new Error("O arquivo de configuração precisa ser um arquivo regular.");
  return fs.readFileSync(file, "utf8");
}
async function configure() {
  const settings = parse(readConfig(envFile));
  let password;
  if (settings.DATABASE_URL) {
    const url = new URL(settings.DATABASE_URL);
    if (!["localhost", "127.0.0.1"].includes(url.hostname) || url.port !== "5440" || url.pathname !== "/nala" || !["nala", "nala_app"].includes(url.username))
      throw new Error("Esta instalação não usa o Compose local padrão. Use a migração de implantação descrita no README.");
    if (url.username === "nala_app") password = decodeURIComponent(url.password);
  }
  if (!password) {
    if (!fs.existsSync(pendingFile)) {
      try { fs.writeFileSync(pendingFile, randomSecret(), { flag: "wx", mode: 0o600 }); }
      catch (error) { if (error.code !== "EEXIST") throw error; }
    }
    password = readConfig(pendingFile).trim();
  }
  if (!/^[0-9a-f]{64}$/.test(password)) throw new Error("A credencial local do papel nala_app deve ter o formato gerado pelo instalador.");
  const migrationUser = "nala_deploy_" + randomBytes(10).toString("hex");
  const migrationPassword = randomSecret();
  sql(`BEGIN;
    SELECT pg_advisory_xact_lock(147203817);
    DO $roles$ BEGIN
      IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='nala_migrator') THEN CREATE ROLE nala_migrator NOLOGIN; END IF;
      IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='nala_app') THEN
        CREATE ROLE nala_app LOGIN PASSWORD '${password}';
      END IF;
    END $roles$;
    GRANT CONNECT ON DATABASE nala TO nala_migrator, nala_app;
    ALTER SCHEMA public OWNER TO nala_migrator;
    REVOKE CREATE ON SCHEMA public FROM PUBLIC, nala_app;
    GRANT USAGE ON SCHEMA public TO nala_app;
    DO $owners$ DECLARE item record; BEGIN
      FOR item IN SELECT relname FROM pg_class WHERE relnamespace='public'::regnamespace AND relkind='r'
        AND relowner='nala'::regrole AND relname IN ('User','Session','FinanceState','AuditLog','Conversation','ChatTurn','MonthlyAnalysis','RegistrationInvite','_prisma_migrations')
      LOOP EXECUTE format('ALTER TABLE public.%I OWNER TO nala_migrator', item.relname); END LOOP;
      IF to_regtype('public."ChatTurnStatus"') IS NOT NULL THEN ALTER TYPE public."ChatTurnStatus" OWNER TO nala_migrator; END IF;
    END $owners$;
    CREATE ROLE ${migrationUser} LOGIN PASSWORD '${migrationPassword}' VALID UNTIL '${new Date(Date.now()+3600000).toISOString()}';
    GRANT nala_migrator TO ${migrationUser};
    ALTER ROLE ${migrationUser} SET role = 'nala_migrator';
    COMMIT;`);
  try {
    const migrated = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"],
      { cwd: root, env: { ...process.env, DATABASE_URL: connection(migrationUser, migrationPassword) }, stdio: ["ignore", "pipe", "pipe"], timeout: 120000 });
    if (migrated.status !== 0) throw new Error("A migração do Prisma não foi concluída. Confira o status das migrações antes de tentar novamente.");
    sql(`GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "User","Session","FinanceState","AuditLog","Conversation","ChatTurn","MonthlyAnalysis","RegistrationChallenge","RegistrationGrant","RegistrationSendLimit","RegistrationWatch","SharedLedger","SharedTransaction","AppNotification" TO nala_app;
      GRANT SELECT, DELETE ON TABLE "RegistrationInvite" TO nala_app;`);
    // Keep an existing volume's password intact unless this installation can actually log in.
    const db = new PrismaClient({ datasourceUrl: connection("nala_app",password) });
    try { await assertRuntimeRole(db); await db.$queryRaw`SELECT 1 FROM "User" LIMIT 1`; }
    finally { await db.$disconnect(); }
    const original = readConfig(envFile) || fs.readFileSync(new URL("../.env.example",import.meta.url),"utf8");
    const kept = original.split(/\r?\n/).filter(line => !/^\s*(?:export\s+)?(?:DATABASE_URL|POSTGRES_PASSWORD)\s*=/.test(line));
    const temp = fileURLToPath(envFile) + "." + randomSecret() + ".tmp";
    try {
      fs.writeFileSync(temp, kept.join("\n").trimEnd() + "\nDATABASE_URL=" + connection("nala_app", password) + "\n", { mode: 0o600, flag: "wx" });
      fs.renameSync(temp,envFile);
    } finally { fs.rmSync(temp,{force:true}); }
    // Socket administration through Docker remains available. Disable legacy password access.
    sql("ALTER ROLE nala PASSWORD NULL;");
    fs.rmSync(pendingFile,{force:true});
    console.log("Banco atualizado. A API usa o papel restrito nala_app.");
  } finally {
    sql(`DROP ROLE IF EXISTS ${migrationUser};`);
  }
}
function invite(address) {
  const email = z.string().trim().email().max(254).parse(address).toLowerCase();
  const token = randomSecret();
  const encoded = Buffer.from(email).toString("base64");
  const hash = createHash("sha256").update(token).digest("hex");
  sql(`INSERT INTO "RegistrationInvite" ("email","tokenHash","expiresAt")
    VALUES (convert_from(decode('${encoded}','base64'),'UTF8'),'${hash}',(CURRENT_TIMESTAMP AT TIME ZONE 'UTC') + interval '24 hours')
    ON CONFLICT ("email") DO UPDATE SET "tokenHash"=EXCLUDED."tokenHash", "expiresAt"=EXCLUDED."expiresAt";`);
  console.log("Convite pessoal válido por 24 horas:\n" + token);
}

try {
  if (process.argv[2] === "migrate") await configure();
  else if (process.argv[2] === "invite") invite(process.argv[3]);
  else throw new Error("Use db:migrate ou auth:invite -- email.");
} catch (error) {
  console.error(error instanceof Error && !error.name.includes("Prisma") && error.name !== "TypeError" && error.name !== "ZodError"
    ? error.message : "Falha ao conferir o acesso do banco ou os parâmetros da operação.");
  process.exitCode = 1;
}
