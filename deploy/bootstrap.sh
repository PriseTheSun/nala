#!/bin/bash
set -euo pipefail
# Run as root on the dedicated VPS after copying vps.py and ssh-command.sh to /tmp/nala-setup.
# The only argument is the public key that GitHub Actions will use.
[[ $(id -u) == 0 && $# == 1 && $1 == ssh-ed25519\ * ]] || { echo 'Execute como root e informe a chave pública de deploy.' >&2; exit 1; }
command -v docker >/dev/null
docker compose version >/dev/null
command -v python3 >/dev/null
command -v sudo >/dev/null
install -d -m 700 /opt/nala
install -m 600 /tmp/nala-setup/vps.py /opt/nala/manager.py
id nala-deploy >/dev/null 2>&1 || useradd --create-home --shell /bin/bash nala-deploy
install -d -o nala-deploy -g nala-deploy -m 700 /home/nala-deploy/.ssh
install -o root -g root -m 755 /tmp/nala-setup/ssh-command.sh /usr/local/sbin/nala-ssh
cat > /usr/local/sbin/nala-deploy <<'WRAPPER'
#!/bin/bash
set -euo pipefail
[[ $# == 1 && $1 =~ ^[a-f0-9]{40}$ ]] || exit 1
exec /usr/bin/python3 /opt/nala/manager.py deploy "$1"
WRAPPER
chmod 755 /usr/local/sbin/nala-deploy
printf '%s\n' 'nala-deploy ALL=(root) NOPASSWD: /usr/local/sbin/nala-deploy *' > /etc/sudoers.d/nala-deploy
chmod 440 /etc/sudoers.d/nala-deploy
visudo -cf /etc/sudoers.d/nala-deploy
key_line="restrict,command=\"/usr/local/sbin/nala-ssh\" $1"
touch /home/nala-deploy/.ssh/authorized_keys
if ! grep -Fqx -- "$key_line" /home/nala-deploy/.ssh/authorized_keys; then
  printf '%s\n' "$key_line" >> /home/nala-deploy/.ssh/authorized_keys
fi
chown nala-deploy:nala-deploy /home/nala-deploy/.ssh/authorized_keys
chmod 600 /home/nala-deploy/.ssh/authorized_keys
echo 'Acesso de publicação configurado.'
