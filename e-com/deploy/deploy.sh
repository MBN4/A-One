#!/usr/bin/env bash
# Zero-downtime-ish deploy script for the droplet (PM2 route). For the Docker
# route, just: docker compose pull && docker compose up -d --build.
#
# Usage: ./deploy/deploy.sh
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

echo "==> Pulling latest code"
git pull --ff-only

echo "==> Installing dependencies"
npm ci

echo "==> Running database migrations (DIRECT connection, not the pooler)"
DATABASE_URL="${DATABASE_URL_DIRECT:?DATABASE_URL_DIRECT must be set}" npx prisma migrate deploy

# Optional: only meaningful on first boot against an empty database.
if [ "${RUN_SEED:-false}" = "true" ]; then
  echo "==> Seeding database"
  npx prisma db seed
fi

echo "==> Building"
npm run build

echo "==> Restarting processes (PM2)"
npx pm2 startOrReload deploy/ecosystem.config.js --update-env
npx pm2 save

echo "==> Health check"
sleep 3
curl -fsS http://127.0.0.1:3000/api/health || {
  echo "Health check failed — check 'pm2 logs'"; exit 1;
}

echo "==> Deploy complete"
