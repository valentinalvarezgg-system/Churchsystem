# Church System — Deploy & Setup

## Architecture

```
GitHub (main)
    │
    └─► GitHub Actions (build + deploy)
              │
              └─► VPS via SSH
                    /var/www/church-system
                    ├── backend/   (Node + Express)
                    ├── frontend/  (React + Vite → dist/)
                    └── .env       (secretos, nunca en git)

nginx → :80/:443   →  frontend/dist/  (archivos estáticos)
                   →  :4000           (proxy /api/* al backend)
PM2 gestiona el proceso Node
```

---

## First setup (only once)

### 1 — From your Mac: generate the deploy SSH key

```bash
chmod +x scripts/setup-ssh-mac.sh
# Editá SSH_HOST dentro del script con la IP de tu servidor
./scripts/setup-ssh-mac.sh
```

The script:
- Generates `~/.ssh/church-system-deploy` (ed25519)
- Copies it to the server via `ssh-copy-id`
- Prints the private key to paste into GitHub Secrets

### 2 — On the server: provision

```bash
# Conectate al servidor
ssh Valentin@TU_IP

# Descargar y ejecutar el script de setup
curl -fsSL https://raw.githubusercontent.com/valentinalvarezgg-system/churchsystem/main/scripts/setup-server.sh | bash
```

The script installs: `git`, `Node 20`, `pnpm`, `pm2`, `nginx`, clones the repo, runs the first build, and starts the process.

### 3 — GitHub Secrets

Go to `Settings → Secrets and variables → Actions → New repository secret`:

| Secret | Value |
|--------|-------|
| `SSH_HOST` | Server IP or domain |
| `SSH_USER` | `Valentin` |
| `SSH_PORT` | `22` (or the SSH port you use) |
| `SSH_PRIVATE_KEY` | Contents of `~/.ssh/church-deploy` (printed by `setup-ssh-mac.sh`) |

### 4 — Environment variables on the server

Edit `/var/www/church-system/backend/.env`:

```env
NODE_ENV=production
PORT=3000
JWT_SECRET=<generar con: openssl rand -hex 32>

# Email
RESEND_API_KEY=<de resend.com>
EMAIL_FROM=noreply@tudominio.com

# MercadoPago
MP_ACCESS_TOKEN=<de mercadopago>
MP_WEBHOOK_SECRET=<de mercadopago>

# Google OAuth
GOOGLE_CLIENT_ID=<de google cloud console>
GOOGLE_CLIENT_SECRET=<de google cloud console>
GOOGLE_CALLBACK_URL=https://tudominio.com/auth/google/callback

# Stripe
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# PayPal
PAYPAL_CLIENT_ID=
PAYPAL_CLIENT_SECRET=
PAYPAL_ENV=live

# Transferencia manual
TRANSFERENCIA_BANCO=Banco Ejemplo
TRANSFERENCIA_ALIAS=church.system
TRANSFERENCIA_CBU=0000000000000000000000
TRANSFERENCIA_TITULAR=Nombre Titular
TRANSFERENCIA_CUIT=20-12345678-9

# Reportes
OWNER_REPORTS_EMAIL=admin@tudominio.com
SUPPORT_EMAIL=soporte@tudominio.com

# QR permanentes
QR_SECRET=<generar con: openssl rand -hex 32>

# CORS
FRONTEND_URL=https://tudominio.com
```

After editing it:
```bash
pm2 restart church-system --update-env
```

### 5 — SSL with Let's Encrypt

```bash
# Reemplazá tudominio.com con tu dominio real
certbot --nginx -d tudominio.com -d www.tudominio.com
```

---

## Automatic deploy (normal flow)

Every `git push origin main` triggers GitHub Actions automatically:

1. **Build job**: installs deps + `pnpm build` for the frontend on an Ubuntu runner
2. **Deploy job**: SSH to the server → `git pull` → installs deps → `pm2 restart`

`frontend/dist/` is also committed to git for safety (Render serves it directly), so the deploy works even if Actions fails.

### Force a manual deploy from the server

```bash
ssh root@TU_IP
cd /var/www/church-system
git pull origin main
cd backend && pnpm install
cd ../frontend && pnpm install && pnpm build
pm2 restart church-system
```

---

## Diagnostics

```bash
# Estado completo
bash scripts/diagnostico.sh

# Con logs
bash scripts/diagnostico.sh --logs

# PM2 interactivo
pm2 monit

# Logs en tiempo real
pm2 logs church-system
```

---

## Rollback

```bash
ssh root@TU_IP
cd /var/www/church-system

# Ver commits recientes
git log --oneline -10

# Volver a un commit específico
git checkout <hash-del-commit>
pm2 restart church-system

# Para volver al estado normal:
git checkout main
git pull origin main
pm2 restart church-system
```

---

## Structure of deploy.yml

```
.github/workflows/deploy.yml
├── on: push to main
├── job: build
│   ├── checkout
│   ├── setup Node 20
│   ├── pnpm install + pnpm build (frontend)
│   └── upload artifact (frontend/dist)
└── job: deploy (needs: build)
    ├── checkout
    ├── download artifact (frontend/dist)
    └── SSH action → servidor
        ├── cd /var/www/church-system
        ├── git pull origin main
        ├── cd frontend && pnpm install && pnpm build
        ├── cd ../backend && pnpm install
        └── pm2 restart church-system || pm2 start ...
```

---

## Common troubleshooting

| Problem | Probable cause | Fix |
|----------|---------------|-----|
| Deploy fails with "Permission denied (publickey)" | SSH_PRIVATE_KEY copied incorrectly | Copy the full contents including `-----BEGIN/END-----` |
| App doesn't start after deploy | .env missing or incomplete | `cat /var/www/church-system/backend/.env` |
| Frontend doesn't update | dist/ not committed | `cd frontend && pnpm build && cd .. && git add frontend/dist/ && git commit` |
| Port 4000 doesn't respond | PM2 down | `pm2 list` → `pm2 restart church-system` |
| 502 error in nginx | App is not on :4000 | `pm2 logs church-system` to see the error |
| Database doesn't connect | DATABASE_URL incorrect | Verify with `psql $DATABASE_URL` |
| Stripe webhooks don't arrive | STRIPE_WEBHOOK_SECRET wrong | Verify in Stripe Dashboard → Webhooks |
