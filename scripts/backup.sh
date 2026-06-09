#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-7}"

POSTGRES_USER="${POSTGRES_USER:?POSTGRES_USER is required}"
POSTGRES_PASSWORD="${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}"
POSTGRES_DB="${POSTGRES_DB:?POSTGRES_DB is required}"
POSTGRES_HOST="${POSTGRES_HOST:-db}"

INSECURE_PASSWORDS="cloudstorage_secret postgres password"
if echo "$INSECURE_PASSWORDS" | grep -qw "$POSTGRES_PASSWORD"; then
  echo "Refusing to backup with a default database password" >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"

echo "[$(date)] Starting backup..."

PGPASSWORD="$POSTGRES_PASSWORD" pg_dump \
  -h "$POSTGRES_HOST" \
  -U "$POSTGRES_USER" \
  -d "$POSTGRES_DB" \
  -Fc \
  -f "$BACKUP_DIR/db_${TIMESTAMP}.dump"

if [ -d "${UPLOADS_DIR:-./uploads}" ]; then
  tar -czf "$BACKUP_DIR/uploads_${TIMESTAMP}.tar.gz" -C "${UPLOADS_DIR:-./uploads}" .
fi

find "$BACKUP_DIR" -type f -mtime +"$RETENTION_DAYS" -delete

echo "[$(date)] Backup complete: $BACKUP_DIR"
