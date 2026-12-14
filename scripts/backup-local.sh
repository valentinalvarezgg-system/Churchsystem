#!/usr/bin/env bash
# Backup diario de la DB de producción LOCAL (Postgres en esta Mac, puerto 5432).
# La DB no vive en Neon: un job de CI no puede alcanzarla, por eso el dump
# corre acá vía launchd (com.churchsystem.backup, 06:00). Guarda en
# ~/.local/church-system/backups con retención de 14 días.
# Verificación anti-truncado: el dump debe traer las tablas y el COPY de
# "User"; si falta, el script falla en vez de guardar un backup inútil.
set -euo pipefail

ENV_FILE="${ENV_FILE:-$HOME/.local/church-system/backend/.env}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/.local/church-system/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

while IFS="=" read -r key val || [ -n "$key" ]; do
  case "$key" in
    ''|'#'*) continue ;;
    DATABASE_URL) export DATABASE_URL="$val" ;;
  esac
done < "$ENV_FILE"

PG_DUMP_BIN=""
for bin in "$(command -v pg_dump || true)" "$HOME"/Applications/Postgres.app/Contents/Versions/*/bin/pg_dump /opt/homebrew/opt/postgresql*/bin/pg_dump; do
  if [ -n "$bin" ] && [ -x "$bin" ]; then PG_DUMP_BIN="$bin"; break; fi
done
if [ -z "$PG_DUMP_BIN" ]; then echo "ERROR: pg_dump no encontrado" >&2; exit 1; fi
if [ -z "${DATABASE_URL:-}" ]; then echo "ERROR: DATABASE_URL no está en $ENV_FILE" >&2; exit 1; fi

mkdir -p "$BACKUP_DIR"
TS="$(date +'%Y%m%d_%H%M%S')"
FILE="$BACKUP_DIR/churchsystem_${TS}.sql.gz"
TMP="${FILE}.tmp"

"$PG_DUMP_BIN" --no-owner --no-privileges --format=plain "$DATABASE_URL" | gzip > "$TMP"
mv "$TMP" "$FILE"

TABLES=$(gunzip -c "$FILE" | grep -c '^CREATE TABLE' || true)
USERS_COPY=$(gunzip -c "$FILE" | grep -c '^COPY public\."User"' || true)
if [ "${USERS_COPY:-0}" -lt 1 ]; then
  echo "ERROR: dump sin COPY de \"User\" (truncado?) — $FILE" >&2
  exit 1
fi

find "$BACKUP_DIR" -name 'churchsystem_*.sql.gz' -mtime "+$RETENTION_DAYS" -delete
# Copia externa opcional a Cloudflare R2 (si existe la config local):
# ~/.config/church-system/backup-r2.env con R2_ACCOUNT_ID=..., R2_BUCKET=...,
# R2_ACCESS_KEY_ID=..., R2_SECRET_ACCESS_KEY=... (requiere aws CLI).
R2_ENV="$HOME/.config/church-system/backup-r2.env"
if [ -f "$R2_ENV" ]; then
  # shellcheck disable=SC1090
  set -a; . "$R2_ENV"; set +a
  AWS_BIN="$(command -v aws || true)"
  for cand in "$HOME/.local/bin/aws" "$HOME"/Library/Python/*/bin/aws /opt/homebrew/bin/aws /usr/local/bin/aws; do
    if [ -x "$cand" ]; then AWS_BIN="$cand"; break; fi
  done
  if [ -n "$AWS_BIN" ] && [ -n "${R2_ACCOUNT_ID:-}" ] && [ -n "${R2_BUCKET:-}" ]; then
    export AWS_ACCESS_KEY_ID="${R2_ACCESS_KEY_ID:-}" AWS_SECRET_ACCESS_KEY="${R2_SECRET_ACCESS_KEY:-}"
    AWS_DEFAULT_REGION=auto "$AWS_BIN" --endpoint-url "https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com" s3 cp "$FILE" "s3://${R2_BUCKET}/$(basename "$FILE")" \
      && echo "OK copia R2 s3://$R2_BUCKET/$(basename "$FILE")" \
      || echo "WARN subida R2 falló (el backup local quedó guardado)" >&2
  else
    echo "WARN backup-r2.env existe pero falta aws CLI o variables R2 — solo copia local" >&2
  fi
fi

echo "OK backup $FILE tablas=$TABLES usercopy=$USERS_COPY bytes=$(stat -f%z "$FILE" 2>/dev/null || stat -c%s "$FILE")"
