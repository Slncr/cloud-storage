#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SSL_DIR="$ROOT_DIR/deploy/ssl"
DOMAIN="${1:-localhost}"

mkdir -p "$SSL_DIR"

openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout "$SSL_DIR/privkey.pem" \
  -out "$SSL_DIR/fullchain.pem" \
  -subj "/CN=$DOMAIN"

echo "Сертификаты созданы в $SSL_DIR"
echo "Для production используйте Let's Encrypt (certbot)."
