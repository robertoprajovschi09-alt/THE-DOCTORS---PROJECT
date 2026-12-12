#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."

# The same hook may run on container start and when VS Code connects.
# Check the actual Worker before starting a second Vite instance.
log=/tmp/pasaport-vite.log
health=http://127.0.0.1:5173/api/health
ready() {
  curl --noproxy '*' -fs --max-time 2 "$health" | grep -q '"service":"the-doctors"'
}

if [[ -n "${CODESPACE_NAME:-}" && -n "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-}" ]]; then
  export __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS="${CODESPACE_NAME}-5173.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}"
fi

if ready; then
  echo "Pașaport rulează deja pe portul 5173."
  exit 0
fi

if [[ ! -x node_modules/.bin/vite ]]; then
  echo "Lipsesc dependențele. Rulează npm ci și apoi bash .devcontainer/start.sh." >&2
  exit 1
fi

nohup npm run dev -- --host 127.0.0.1 --port 5173 --strictPort > "$log" 2>&1 < /dev/null &
pid=$!
for _ in {1..30}; do
  if ready; then
    echo "Pașaport a pornit. Deschide Ports → 5173."
    exit 0
  fi
  if ! kill -0 "$pid" 2>/dev/null; then break; fi
  sleep 1
done
echo "Serverul nu a răspuns pe portul 5173. Ultimele mesaje din $log" >&2
tail -n 15 "$log" >&2
exit 1
