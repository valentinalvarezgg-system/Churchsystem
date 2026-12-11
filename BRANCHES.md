# Política de branches — Church System

## Branch canonica

- `master` es el branch operativo y canonico del proyecto.
- Contiene la historia completa previa y el backend, frontend, Prisma, tests y configuración Render actuales.
- Los deploys y cambios funcionales deben partir de `master`.

## Branches históricas preservadas

- `main` es una línea histórica divergente (`73258c3`).
- Contiene una estructura diferente y otros archivos; no se mezcla automáticamente con `master`.
- Debe conservarse durante la migración para evitar pérdida de código.
- Los branches del repositorio viejo `valentinalvarezgg-system/Churchsystem` fueron archivados sin merge:
  - `archive/old-churchsystem-master`
  - `archive/old-claude-code-review`
  - `archive/old-cloudflare-workers`
  - `archive/old-codex-payments`
  - `archive/main-2026-12-11`

Regla: no reemplazar archivos de `master` con otra línea en bloque. Cualquier funcionalidad útil debe portarse mediante diff/PR pequeño y validación explícita.
