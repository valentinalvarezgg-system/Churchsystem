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
echo "OK backup $FILE tablas=$TABLES usercopy=$USERS_COPY bytes=$(stat -f%z "$FILE" 2>/dev/null || stat -c%s "$FILE")"
