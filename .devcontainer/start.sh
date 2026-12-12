#!/usr/bin/env bash
set -eu

# Allow only this codespace's forwarded host in addition to Vite's local defaults.
if [[ -n "${CODESPACE_NAME:-}" && -n "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-}" ]]; then
  export __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS="${CODESPACE_NAME}-5173.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}"
fi

nohup npm run dev -- --host 127.0.0.1 --port 5173 --strictPort > /tmp/pasaport-vite.log 2>&1 < /dev/null &
