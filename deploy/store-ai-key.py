#!/usr/bin/env python3
"""Rotate the VPS-only AI secret through hidden input or SSH stdin, never argv."""
import getpass
import os
from pathlib import Path
import re
import stat
import sys
import tempfile

SHARED = Path("/opt/nala/shared")


def atomic_write(path, content, mode, group=0):
    if path.exists() or path.is_symlink():
        meta = path.lstat()
        if not stat.S_ISREG(meta.st_mode) or meta.st_uid != 0 or meta.st_nlink != 1:
            raise RuntimeError("Destino inválido.")
    fd, temporary = tempfile.mkstemp(prefix=".secret-", dir=path.parent)
    try:
        with os.fdopen(fd, "w") as output:
            os.fchown(output.fileno(), 0, group)
            os.fchmod(output.fileno(), mode)
            output.write(content)
            output.flush()
            os.fsync(output.fileno())
        os.replace(temporary, path)
        directory_fd = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY)
        try:
            os.fsync(directory_fd)
        finally:
            os.close(directory_fd)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def main():
    if os.geteuid() != 0 or len(sys.argv) != 1:
        raise RuntimeError("Execute como administrador, sem argumentos.")
    os.umask(0o077)
    # These directories are outside every release and protected by root's parent.
    for path, mode, group in [(SHARED, 0o700, 0), (SHARED / "secrets", 0o700, 0),
                              (SHARED / "secrets/openai", 0o750, 1000)]:
        path.mkdir(mode=mode, exist_ok=True)
        meta = path.lstat()
        if not stat.S_ISDIR(meta.st_mode) or meta.st_uid != 0:
            raise RuntimeError("Diretório inválido.")
        os.chown(path, 0, group)
        os.chmod(path, mode)
    secret = getpass.getpass("Nova chave OpenAI (entrada oculta): ") if sys.stdin.isatty() else sys.stdin.read(2050)
    secret = secret.strip()
    if not re.fullmatch(r"sk-[A-Za-z0-9_-]{20,2045}", secret):
        raise RuntimeError("Chave inválida.")
    atomic_write(SHARED / "secrets/openai/api_key", secret + "\n", 0o440, 1000)
    env = SHARED / "runtime.env"
    meta = env.lstat()
    if not stat.S_ISREG(meta.st_mode) or meta.st_uid != 0 or meta.st_nlink != 1:
        raise RuntimeError("Ambiente inválido.")
    # Keep exactly one persistent copy. Other provider credentials stay unchanged.
    lines = [line for line in env.read_text().splitlines() if not line.startswith("OPENAI_API_KEY=")]
    atomic_write(env, "\n".join(lines) + "\n", 0o600)
    print("Segredo da IA armazenado com acesso restrito. A API com montagem de segredo lê a alteração na próxima solicitação.")


if __name__ == "__main__":
    try:
        main()
    except Exception:
        print("Não foi possível armazenar a chave com segurança; nenhum valor foi registrado.", file=sys.stderr)
        sys.exit(1)
