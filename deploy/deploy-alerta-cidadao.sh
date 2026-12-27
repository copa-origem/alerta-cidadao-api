#!/usr/bin/env bash
set -euo pipefail

REPO=/root/alerta-cidadao-api
COMPOSE="$REPO/deploy/docker-compose.yml"

cd "$REPO"

git fetch --quiet origin main
git reset --quiet --hard origin/main

if ! docker compose -f "$COMPOSE" up -d --build --wait --wait-timeout 180; then
  docker compose -f "$COMPOSE" logs --tail 40 api >&2
  exit 1
fi

docker image prune -f > /dev/null

echo "deploy ok: $(git rev-parse --short HEAD)"
