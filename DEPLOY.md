# Deploy — Render and Fly.io (both options prepared)

The repo can be deployed on **Render** (currently: service `church-system-s7hp`,
free plan, see `render.yaml`) or on **Fly.io** (`Dockerfile` + `fly.toml`,
prepared and **not deployed yet**). The two configs coexist without stepping on
each other: only one should receive traffic/DNS at a time. Note: the backend's
internal cron jobs run on every instance — if both are active against the same
database, they would duplicate tasks (trial expiration, scheduled emails, etc.).
Healthy flow: test the new one on its subdomain (`*.fly.dev` / `*.onrender.com`),
and when you cut over, shut down or scale the previous one to zero.

## Render (current)

- `render.yaml` Blueprint, free plan, ohio region, health check `/health`.
- Real service hostname: `church-system-s7hp.onrender.com` (the old
  `church-system.onrender.com` was incorrect; already fixed in config/scripts).
- Free plan limitations: spin-down after 15 min without traffic (~1 min to
  start up), ephemeral filesystem (uploads are lost on redeploy/restart),
  750 h/month per workspace. Official documentation: not recommended for
  production; it serves as an alternative origin while the public website depends
  on the local Cloudflare tunnel.

## Fly.io (prepared, not deployed) — no local Docker

The build happens on Fly's remote builders (`fly deploy --remote-only`)
or in GitHub Actions: **you don't need to install Docker on your Mac**.

Steps to activate it (one time only):

1. Create an account at <https://fly.io/> and add a card (Free plan: $5/month of
   usage included; the `shared-cpu-2x` 512MB machine in `iad` costs ~$4.39/month).
2. Create the app (if `church-system-arg` is taken, choose another name and
   update `app =` in `fly.toml` and `ALLOWED_ORIGINS`):
   `fly apps create church-system-arg`
3. Create the uploads volume: `fly volumes create church_uploads --region iad --size 1`
4. Load secrets (the same `sync:false` ones from `render.yaml`):
   `fly secrets set DATABASE_URL=… JWT_SECRET=… QR_SECRET=… RESEND_API_KEY=…`
   (Postgres stays on Neon; no Fly Postgres needed).
5. Deploy: manual button in GitHub Actions (*Deploy Fly.io (manual)*, requires
   the `FLY_API_TOKEN` secret) or `fly deploy --remote-only` from a machine
   with `flyctl`.
6. Test `https://church-system-arg.fly.dev/health` → `{"status":"ok"}`.
7. Domain cutover: `fly certs add churchsystem.com.ar` and edit DNS only
   at the end (CNAME as Fly indicates; first DNS-only, then proxy if you
   want). Verify with `pnpm verify:prod` / module smoke tests before considering
   the origin switch done.

Cost/limit notes: if usage exceeds the included $5, Fly switches to
*Pay As You Go* and bills the overage — set up spending alerts. Region
`gru` (São Paulo) = ~$7.09/month for the same machine: closer, but outside
the free credit.
