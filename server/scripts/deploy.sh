#!/bin/sh
set -eu
command -v flyctl >/dev/null 2>&1 || { echo 'Install and authenticate the Fly CLI first.'; exit 1; }
npm run prisma:generate
npm run check
# Fly runs migrations in the release machine using its configured DATABASE_URL.
flyctl deploy
