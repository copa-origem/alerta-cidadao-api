# Deploy

Production stack on the VPS: API, PostgreSQL, RabbitMQ and Redis.

No service publishes a port on the host. The shared Caddy in `/opt/edge` reaches
the API through the external `edge` network and terminates TLS.

## First install

1. Create a DNS `A` record for `api-alerta.rafaelrangelalmeida.com` pointing to the VPS
   and wait for it to resolve.
2. Clone the repository into `/root/alerta-cidadao-api`.
3. Create `deploy/.env` from `deploy/.env.example` and put the Firebase service
   account in `deploy/firebase-config.json`. Neither is versioned.
4. Install the deploy script and run it. Migrations run when the API starts:
   ```bash
   install -m 755 /root/alerta-cidadao-api/deploy/deploy-alerta-cidadao.sh /usr/local/bin/deploy-alerta-cidadao
   deploy-alerta-cidadao
   ```
5. Seed the categories, only once:
   ```bash
   docker exec alerta-cidadao-api node dist/prisma/seed.js
   ```
6. Append `deploy/Caddyfile.add` to `/opt/edge/Caddyfile`, then validate and reload:
   ```bash
   docker exec caddy caddy validate --config /etc/caddy/Caddyfile
   docker exec -w /etc/caddy caddy caddy reload
   ```

If `deploy-alerta-cidadao.sh` changes, repeat the `install` command: CI runs the
copy in `/usr/local/bin`.

## GitHub Actions

`Deploy` runs after `CI` passes on `main`, or manually from the Actions tab.

| Name | Kind | Value |
| --- | --- | --- |
| `VPS_SSH_KEY` | Secret | Private key restricted to `deploy-alerta-cidadao` |
| `VPS_HOST` | Secret | VPS IP or hostname |
| `HEALTHCHECK_URL` | Variable | `https://api-alerta.rafaelrangelalmeida.com/api-json` |

Use a key created only for this project, restricted in `/root/.ssh/authorized_keys`:

```
command="/usr/local/bin/deploy-alerta-cidadao",no-port-forwarding,no-X11-forwarding,no-agent-forwarding,no-pty ssh-ed25519 ...
```
