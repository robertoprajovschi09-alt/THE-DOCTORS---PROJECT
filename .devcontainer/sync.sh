#!/usr/bin/env bash
# Only advance Roberto's checkout. Never push, stash or resolve conflicts here.
set -eu
cd "$(dirname "$0")/.."
branch=ui/navigation
gitdir=$(git rev-parse --absolute-git-dir)
export GIT_TERMINAL_PROMPT=0

can_update() {
  local marker changes
  for marker in index.lock MERGE_HEAD CHERRY_PICK_HEAD REVERT_HEAD BISECT_START rebase-apply rebase-merge sequencer; do
    [[ ! -e "$gitdir/$marker" ]] || return 1
  done
  changes=$(git --no-optional-locks status --porcelain --untracked-files=normal) || return 1
  [[ -z "$changes" && "$(git branch --show-current)" == "$branch" ]]
}

sync_once() {
  local before target
  can_update || { echo "Pauză. Verifică ramura și modificările locale cu git status."; return; }
  # Leave FETCH_HEAD alone for manual pulls. Avoid printing remote URLs or credentials.
  if ! timeout 25s git fetch --no-tags --no-recurse-submodules --no-write-fetch-head \
      origin "refs/heads/$branch:refs/remotes/origin/$branch" >/dev/null 2>&1; then
    echo "GitHub nu a răspuns la sincronizare. Verifică accesul la origin."
    return 1
  fi
  before=$(git rev-parse HEAD)
  target=$(git rev-parse "refs/remotes/origin/$branch")
  if [[ "$before" != "$target" ]]; then
    git merge-base --is-ancestor "$before" "$target" ||
      { echo "Pauză. Există commituri locale pe care GitHub nu le are."; return; }
    # A user can edit files or change branches while the network request runs.
    can_update || { echo "Pauză. Verifică ramura și modificările locale cu git status."; return; }
    if ! git merge --ff-only --no-autostash --no-overwrite-ignore "$target" >/dev/null 2>&1; then
      echo "Actualizarea a fost oprită. Verifică git status."
      return 1
    fi
    if ! git diff --quiet "$before" "$target" -- package.json package-lock.json migrations wrangler.jsonc; then
      echo "S-au schimbat dependențele sau baza locală. Rulează npm ci și bash .devcontainer/start.sh --restart."
    fi
  fi
  echo "$branch la zi · ${target:0:8}"
}

case "${1:---once}" in
  --once) sync_once ;;
  --watch)
    [[ -n "${CODESPACE_NAME:-}" ]] || exit 0
    exec 8>"$gitdir/pasaport-sync.lock"
    flock -n 8 || exit 0
    last=''
    while [[ -d "$gitdir" ]]; do
      message=$(sync_once 8>&-) || :
      if [[ "$message" != "$last" ]]; then
        printf '%s %s\n' "$(date -u +%FT%TZ)" "$message"
        last=$message
      fi
      sleep 35 8>&-
    done
    ;;
  *) echo "Utilizare: bash .devcontainer/sync.sh [--once|--watch]" >&2; exit 2 ;;
esac
