#!/bin/bash
set -euo pipefail
# The GitHub key can only request publication of a commit, never an interactive shell.
if [[ ${SSH_ORIGINAL_COMMAND:-} =~ ^deploy\ ([a-f0-9]{40})$ ]]; then
  exec sudo -n /usr/local/sbin/nala-deploy "${BASH_REMATCH[1]}"
fi
echo 'Comando permitido: deploy seguido do SHA completo do commit.' >&2
exit 1
