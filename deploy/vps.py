#!/usr/bin/env python3
"""Operations for the dedicated Nala VPS. Run as root; never stores secrets in Git."""
import argparse
import datetime as dt
import fcntl
import gzip
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import sys
import time
import urllib.request
from urllib.parse import urlparse

BASE = Path("/opt/nala")
REPO = BASE / "repository"
ENV_FILE = BASE / "shared/runtime.env"
REMOTE = "https://github.com/PriseTheSun/nala.git"
DOMAIN = "nala.logichouse.io"


def run(args, *, data=None, capture=False, env=None, quiet=False):
    result = subprocess.run([str(x) for x in args], input=data, text=True,
                            stdout=subprocess.PIPE if capture or quiet else None,
                            stderr=subprocess.PIPE if quiet else None, env=env)
    if result.returncode:
        raise RuntimeError(f"Operação falhou ({Path(str(args[0])).name}); a publicação foi interrompida.")
    return result.stdout.strip() if capture else None


def environment():
    values = {}
    for line in ENV_FILE.read_text().splitlines():
        if line and not line.startswith("#"):
            key, value = line.split("=", 1)
            values[key] = value
    return values


def compose_args(release):
    return ["docker", "compose", "--project-name", "nala-production", "--env-file", ENV_FILE,
            "--project-directory", release, "-f", release / "compose.production.yaml"]


def compose(release, *args, capture=False, data=None, extra_env=None, quiet=False):
    env = {**os.environ, "NALA_REVISION": release.name, **(extra_env or {})}
    return run([*compose_args(release), *args], data=data, capture=capture, env=env, quiet=quiet)


def sql(release, statement):
    return compose(release, "exec", "-T", "--user", "postgres", "postgres", "psql", "-X", "-qAt",
                   "-v", "ON_ERROR_STOP=1", "-U", "nala", "-d", "nala", data=statement,
                   capture=True, quiet=True)


def setup():
    for directory in [BASE, BASE / "shared", BASE / "releases", BASE / "backups"]:
        directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    if not ENV_FILE.exists():
        password = secrets.token_hex(32)
        with ENV_FILE.open("x") as output:
            output.write(f"NALA_DOMAIN={DOMAIN}\nDATABASE_URL=postgresql://nala_app:{password}@postgres:5432/nala?schema=public\nOPENAI_MODEL=gpt-4.1-mini\n")
        ENV_FILE.chmod(0o600)
    # An empty, protected mount keeps AI optional on a fresh deployment.
    secrets_directory = BASE / "shared/secrets"
    secrets_directory.mkdir(mode=0o700, exist_ok=True)
    if secrets_directory.is_symlink():
        raise RuntimeError("Diretório de segredos inválido.")
    ai_directory = secrets_directory / "openai"
    ai_directory.mkdir(mode=0o750, exist_ok=True)
    if ai_directory.is_symlink():
        raise RuntimeError("Diretório de segredos inválido.")
    os.chown(ai_directory, 0, 1000)
    ai_directory.chmod(0o750)
    key_file = ai_directory / "api_key"
    if not key_file.exists():
        with key_file.open("x"):
            pass
        os.chown(key_file, 0, 1000)
        key_file.chmod(0o440)


def current_release():
    current = BASE / "current"
    if not current.is_symlink():
        return None
    resolved = current.resolve(strict=True)
    if resolved.parent != BASE / "releases" or not re.fullmatch(r"[0-9a-f]{40}", resolved.name):
        raise RuntimeError("O caminho da versão atual é inválido.")
    return resolved


def backup(release):
    stamp = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    destination = BASE / "backups" / f"nala-{stamp}.sql.gz"
    env = {**os.environ, "NALA_REVISION": release.name}
    process = subprocess.Popen([str(x) for x in [*compose_args(release), "exec", "-T", "--user", "postgres",
                                "postgres", "pg_dump", "-U", "nala", "-d", "nala", "--no-owner", "--no-acl"]],
                               stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=env)
    try:
        with gzip.open(destination, "wb") as output:
            shutil.copyfileobj(process.stdout, output)
        if process.wait() != 0:
            raise RuntimeError("O backup do banco falhou; nenhuma migração será executada.")
    except Exception:
        destination.unlink(missing_ok=True)
        raise
    print(f"Backup salvo: {destination}", flush=True)


def migrate(release):
    runtime_url = environment()["DATABASE_URL"]
    parsed = urlparse(runtime_url)
    password = parsed.password or ""
    if parsed.hostname != "postgres" or parsed.username != "nala_app" or not re.fullmatch(r"[0-9a-f]{64}", password):
        raise RuntimeError("DATABASE_URL deve usar a credencial de execução gerada para este ambiente.")
    migration_user = "nala_deploy_" + secrets.token_hex(10)
    migration_password = secrets.token_hex(32)
    expires = (dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=1)).isoformat()
    sql(release, f"""BEGIN;
SELECT pg_advisory_xact_lock(147203817);
DO $roles$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='nala_migrator') THEN CREATE ROLE nala_migrator NOLOGIN; END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='nala_app') THEN CREATE ROLE nala_app LOGIN PASSWORD '{password}'; END IF;
END $roles$;
GRANT CONNECT ON DATABASE nala TO nala_migrator, nala_app;
ALTER SCHEMA public OWNER TO nala_migrator;
REVOKE CREATE ON SCHEMA public FROM PUBLIC, nala_app;
GRANT USAGE ON SCHEMA public TO nala_app;
CREATE ROLE {migration_user} LOGIN PASSWORD '{migration_password}' VALID UNTIL '{expires}';
GRANT nala_migrator TO {migration_user};
ALTER ROLE {migration_user} SET role = 'nala_migrator';
COMMIT;
""")
    try:
        migration_url = f"postgresql://{migration_user}:{migration_password}@postgres:5432/nala?schema=public"
        compose(release, "run", "--rm", "--no-deps", "-T", "-e", "DATABASE_URL", "ops",
                "./node_modules/.bin/prisma", "migrate", "deploy",
                extra_env={"DATABASE_URL": migration_url}, quiet=True)
        sql(release, """GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "User","Session","FinanceState","AuditLog","Conversation","ChatTurn","MonthlyAnalysis","RegistrationChallenge","RegistrationGrant","RegistrationSendLimit","RegistrationWatch","SharedLedger","SharedTransaction","AppNotification" TO nala_app;
GRANT SELECT, DELETE ON TABLE "RegistrationInvite" TO nala_app;
ALTER ROLE nala PASSWORD NULL;
""")
        check = """import { PrismaClient } from '@prisma/client';
import { assertRuntimeRole } from './server/database-role.mjs';
const db = new PrismaClient();
try { await assertRuntimeRole(db); await db.$queryRaw`SELECT 1 FROM "User" LIMIT 1`; }
finally { await db.$disconnect(); }
"""
        compose(release, "run", "--rm", "--no-deps", "-T", "-e", "DATABASE_URL", "ops",
                "node", "--input-type=module", "-e", check,
                extra_env={"DATABASE_URL": runtime_url}, quiet=True)
    finally:
        sql(release, f"DROP ROLE IF EXISTS {migration_user};")
    print("Migrações aplicadas e permissões restritas da API verificadas.", flush=True)


def verify_public_site():
    domain = environment()["NALA_DOMAIN"]
    for attempt in range(30):
        try:
            with urllib.request.urlopen(f"https://{domain}/api/health", timeout=5) as response:
                status = json.load(response)
            with urllib.request.urlopen(f"https://{domain}/", timeout=5) as response:
                html = response.read().decode()
            if status.get("status") == "ok" and status.get("database") == "postgresql" and "/assets/" in html and "Nala" in html:
                return
        except Exception:
            pass
        time.sleep(2)
    raise RuntimeError("A verificação pública de HTTPS, frontend e API não passou.")


def deploy(revision):
    if not re.fullmatch(r"[0-9a-f]{40}", revision):
        raise RuntimeError("Informe o SHA completo do commit.")
    if not REPO.exists():
        run(["git", "clone", "--single-branch", "--branch", "main", REMOTE, REPO])
    run(["git", "-C", REPO, "fetch", "origin", "main"])
    run(["git", "-C", REPO, "merge-base", "--is-ancestor", revision, "origin/main"], quiet=True)
    release = BASE / "releases" / revision
    previous = current_release()
    if not release.exists():
        staging = BASE / "releases" / (revision + ".tmp")
        if staging.exists():
            shutil.rmtree(staging)
        staging.mkdir()
        archive = subprocess.Popen(["git", "-C", str(REPO), "archive", revision], stdout=subprocess.PIPE)
        extracted = subprocess.run(["tar", "-xf", "-", "-C", str(staging)], stdin=archive.stdout)
        archive.stdout.close()
        if archive.wait() or extracted.returncode:
            raise RuntimeError("Não foi possível extrair o commit.")
        staging.rename(release)
    print(f"Construindo versão {revision}.", flush=True)
    compose(release, "build", "--pull", "api", "web")
    compose(release, "up", "-d", "--wait", "--wait-timeout", "120", "postgres")
    backup(release)
    migrate(release)
    try:
        compose(release, "up", "-d", "--no-deps", "--wait", "--wait-timeout", "150", "api", "web")
        verify_public_site()
    except Exception:
        if previous and previous != release:
            print("Verificação falhou; restaurando os containers da versão anterior. O banco não será revertido automaticamente.", flush=True)
            compose(previous, "up", "-d", "--no-deps", "--wait", "--wait-timeout", "150", "api", "web")
        raise
    target = BASE / "current.next"
    target.unlink(missing_ok=True)
    target.symlink_to(release)
    target.replace(BASE / "current")
    shutil.copyfile(release / "deploy/vps.py", BASE / "manager.py.next")
    (BASE / "manager.py.next").replace(BASE / "manager.py")
    (BASE / "deployment.json").write_text(json.dumps({"revision": revision, "previous": previous.name if previous else None,
        "url": f"https://{environment()['NALA_DOMAIN']}", "deployedAt": dt.datetime.now(dt.timezone.utc).isoformat()}, indent=2) + "\n")
    print(f"Publicado e verificado: https://{environment()['NALA_DOMAIN']} ({revision})", flush=True)


def invite(release, email):
    if not re.fullmatch(r"[^\s@]{1,100}@[^\s@]{1,150}\.[^\s@]{2,63}", email) or len(email) > 254:
        raise RuntimeError("Informe um endereço de e-mail válido.")
    email_hex = email.strip().lower().encode().hex()
    token = secrets.token_hex(32)
    digest = hashlib.sha256(token.encode()).hexdigest()
    sql(release, f"""INSERT INTO "RegistrationInvite" ("email","tokenHash","expiresAt")
VALUES (convert_from(decode('{email_hex}','hex'),'UTF8'),'{digest}',(CURRENT_TIMESTAMP AT TIME ZONE 'UTC') + interval '24 hours')
ON CONFLICT ("email") DO UPDATE SET "tokenHash"=EXCLUDED."tokenHash", "expiresAt"=EXCLUDED."expiresAt";""")
    print(token)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["deploy", "backup", "invite", "status"])
    parser.add_argument("value", nargs="?")
    args = parser.parse_args()
    if os.geteuid() != 0:
        raise RuntimeError("Execute esta ferramenta como administrador da VPS.")
    os.umask(0o077)
    setup()
    with (BASE / "deploy.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if args.action == "deploy":
            deploy(args.value or "")
            return
        release = current_release()
        if release is None:
            raise RuntimeError("Ainda não existe uma publicação concluída.")
        if args.action == "backup":
            backup(release)
        elif args.action == "invite":
            invite(release, args.value or "")
        elif args.action == "status":
            compose(release, "ps")
            verify_public_site()
            print((BASE / "deployment.json").read_text())


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        # Never print subprocess environments or credential-bearing SQL diagnostics.
        print(str(error) if isinstance(error, RuntimeError) else "Falha na operação da VPS; consulte o estado dos serviços.", file=sys.stderr)
        sys.exit(1)
