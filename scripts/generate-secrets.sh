#!/usr/bin/env bash
set -euo pipefail

echo "=== Генерация секретов для production ==="
echo ""
echo "SECRET_KEY=$(openssl rand -hex 32)"
echo "POSTGRES_PASSWORD=$(openssl rand -base64 24 | tr -d '/+=' | head -c 32)"
echo "SUPERADMIN_PASSWORD=$(openssl rand -base64 18 | tr -d '/+=' | head -c 20)"
echo ""
echo "Скопируйте значения в .env и храните SUPERADMIN_PASSWORD в менеджере паролей."
