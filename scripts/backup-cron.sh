#!/bin/sh
set -eu

echo "Backup scheduler started (daily at 03:00 UTC)"

while true; do
  HOUR=$(date -u +%H)
  MINUTE=$(date -u +%M)
  if [ "$HOUR" = "03" ] && [ "$MINUTE" = "00" ]; then
    BACKUP_DIR=/backups UPLOADS_DIR=/uploads POSTGRES_HOST=db /bin/sh /backup.sh || true
    sleep 60
  fi
  sleep 30
done
