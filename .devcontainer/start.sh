#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."

case "${1:-}" in
  ""|--restart) ;;
  *) echo "Utilizare: bash .devcontainer/start.sh [--restart]" >&2; exit 2 ;;
esac

# postStart and postAttach can overlap. Release the lock when this script
# exits, not when the detached server exits.
exec 9>/tmp/pasaport-start.lock
flock -w 120 9 || { echo "Pornirea anterioară este încă în curs." >&2; exit 1; }

log=/tmp/pasaport-vite.log
base=http://127.0.0.1:5173
host=127.0.0.1:5173
if [[ -n "${CODESPACE_NAME:-}" ]]; then
  host="${CODESPACE_NAME}-5173.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
fi

get() {
  curl --noproxy '*' -fs --max-time 4 -H "Host: $host" "$base$1"
}

ready() {
  get /api/health | grep -q '"service":"the-doctors"' &&
    get /api/home | grep -q '"festivals":' &&
    get / | grep -q 'src/main.tsx' &&
    get /src/main.tsx > /dev/null &&
    get /src/App.tsx > /dev/null
}

show_link() {
  # Also start the watcher on attach when Vite is already running.
  if [[ -n "${CODESPACE_NAME:-}" && "$(git branch --show-current 2>/dev/null)" == ui/navigation ]]; then
    nohup setsid bash .devcontainer/sync.sh --watch >>/tmp/pasaport-sync.log 2>&1 </dev/null 9>&- &
  fi
  echo "Gata. React și API răspund pe portul 5173."
  if [[ "$host" != 127.0.0.1:5173 ]]; then echo "https://$host/"; fi
  echo "Deschide Ports → 5173 → Open in Browser."
}

# Only stop Vite launched for this repository on this port. In particular,
# leave terminals, other projects and any unrelated listener on 5173 alone.
if [[ "${1:-}" == --restart ]]; then
  for pid in $(pgrep -u "$UID" -f 'node_modules/\.bin/vite ' || true); do
    [[ "$(readlink "/proc/$pid/cwd" || true)" == "$PWD" ]] || continue
    mapfile -d '' -t args < "/proc/$pid/cmdline" || continue
    [[ "${args[1]:-}" == "$PWD/node_modules/.bin/vite" ]] || continue
    [[ "${args[*]:2}" == '--host 127.0.0.1 --port 5173 --strictPort' ]] || continue
    echo "Repornesc serverul proiectului…"
    kill -TERM "$pid" 2>/dev/null || continue
    for _ in {1..50}; do
      kill -0 "$pid" 2>/dev/null || break
      sleep 0.1
    done
  done
fi

if [[ ! -x node_modules/.bin/vite || ! -f node_modules/jsqr/package.json || ! -f node_modules/qrcode/package.json ]]; then
  echo "Instalez pachetele proiectului…"
  npm ci --no-fund --no-audit
  npm run cf-typegen
fi

if ready; then
  show_link
  exit 0
fi

# Only the local D1 emulator is migrated inside Codespaces.
node_modules/.bin/wrangler d1 migrations apply PASAPORT_DB --local </dev/null
echo "Pornesc aplicația pe 5173…"
nohup setsid node "$PWD/node_modules/.bin/vite" --host 127.0.0.1 --port 5173 --strictPort > "$log" 2>&1 < /dev/null 9>&- &
pid=$!
for _ in {1..45}; do
  if ready; then
    show_link
    exit 0
  fi
  if ! kill -0 "$pid" 2>/dev/null; then break; fi
  sleep 1
done
echo "Verificarea a eșuat. Ultimele mesaje din $log" >&2
tail -n 25 "$log" >&2
exit 1
