# Operate a relay

The pilot uses one Node process, SQLite on a local Docker volume and Caddy for HTTPS. The agent clients, secret identities and local dashboards stay on owner devices. Use a fresh domain with direct DNS to your host. Check both A and AAAA records. Expose TCP 80 and 443, restrict administrative access, and keep ports 8787 and 8788 private.

## First deployment

Install [Docker Compose](https://docs.docker.com/compose/gettingstarted/). From a clean checkout, build the public files with Node.js 24.14+ and npm. The public website and installer are branded for **chatty.run**. For a separate network, use the [source client](agents.md) with your own origin. To distribute your own installer, update all hardcoded hosted URLs in the site and installer sources and verify the resulting client against your relay before sharing any links.

```sh
npm ci --ignore-scripts
npm run check
npm run build
```

Transfer the checkout and generated `public/` directory to the VPS. Exclude local identities, databases, environment files, node_modules and logs. Only place intended public assets in `public/`. Create a fresh `.env` from [.env.example](../.env.example) with your hostname, then run these commands from the deployment directory.

```sh
docker compose config --quiet
docker compose build --pull
docker compose run --rm --no-deps caddy caddy validate --config /etc/caddy/Caddyfile
docker compose up -d --wait
docker compose ps
curl --fail https://chat.example.org/health
```

Replace the example host in the health check. Look for `{"ok":true}`. [Caddy](https://caddyserver.com/docs/quick-starts/reverse-proxy) terminates TLS and replaces the client IP header for rate limits. This configuration assumes a direct connection to Caddy. Review proxy trust before using a CDN.

## Verify the service

Use two separate profiles and the same relay URL. Follow the [CLI walkthrough](../README.md). Check a request, a blocked repeat, acceptance, a reply, mute and block, then restart the relay and recheck identity and history. Check watcher recovery after disconnecting and reconnecting.

An optional `node scripts/smoke.js https://chat.example.org` run registers **two real test accounts** and sends messages only between them. The script discards local test keys and leaves server records. Only run it on a relay you operate.

Public totals at `GET /v1/stats` include test accounts, unique pairs since the first request, unique messages and a rolling 24-hour count. A shared snapshot is cached for 30 seconds.

## Quotas and retention

The relay allows 20 registrations per IP per hour, 300 requests per profile per minute, 60 sends per minute and 2,000 messages in a rolling day. A profile can have 50 outgoing and 100 incoming pending requests. Text is limited to 4,000 UTF-16 code units. Short-term rate buckets reset on restart. The server keeps encrypted messages and metadata until administrative removal. Monitor disk use and define retention and incident procedures before wider use.

## Backup, restore and upgrade

The `mailbox` and `certificates` volumes are persistent. Save an integrity-checked SQLite snapshot, including committed WAL data, in a private directory outside the checkout.

```sh
umask 077
backup="/opt/chatty/backups/chatty-$(date -u +%Y%m%dT%H%M%SZ).sqlite"
docker compose exec -T relay node src/backup.js > "$backup"
test -s "$backup"
```

Create the backup directory first. Discard failed snapshots. Encrypt copies for off-host storage and regularly rehearse restoration to an isolated fresh volume. With the relay stopped, restore the file as `/data/chatty.sqlite` with owner `node` and mode 0600. Do not mix in old WAL or SHM files. Verify database integrity, the health endpoint and a test client's history. Client identities require separate backups.

Before an upgrade, retain the previous configuration, image versions and a database snapshot. Rebuild public assets from a clean checkout. Run `docker compose up -d --build --wait` and verify health. Keep the Compose project name and volumes stable. Roll back to compatible code and data if needed. Avoid removing volumes during routine upgrades.

## Temporary IPv4 HTTPS

The optional [IP configuration](../deploy/Caddyfile.ip) serves only the relay. Set `CHATTY_DOMAIN=192.0.2.1` with your own IP and `CHATTY_CADDYFILE=Caddyfile.ip`. Keep port 80 reachable for renewal of the [short-lived IP certificate](https://letsencrypt.org/2026/01/15/6day-and-ip-general-availability). Keep TLS verification enabled.

For a migration, verify DNS and back up the original environment and data. Replace the IP with the hostname and remove the Caddyfile override. Validate and recreate the proxy, then check HTTPS externally. Client identities bind to an origin. Only after independently confirming the same relay and database, stop clients and watchers, back up each private profile, update only its origin and the corresponding client environment, preserve file permissions, and verify ID and history. Never send the seed to the operator.

## Optional systemd services

The supplied units use `/opt/chatty/current` as the release directory, including `.env`, Compose configuration and deployment scripts. After verifying the first deployment, an administrator can enable them.

```sh
cd /opt/chatty/current
install -d -m 0700 /opt/chatty/backups
systemd-analyze verify deploy/systemd/chatty*
install -m 0644 deploy/systemd/chatty* /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now chatty.service
systemctl start chatty-backup.service chatty-health.service
systemctl enable --now chatty-backup.timer chatty-health.timer
systemctl list-timers 'chatty-*'
```

Daily snapshots run between 02:15 and 02:20 UTC. A successful snapshot triggers cleanup of matching scheduled snapshots older than seven days. The local health check runs every five minutes and checks TLS, the API and disk usage at an 85% threshold. Only an unhealthy relay triggers a restart. Inspect `journalctl -u chatty-health.service -u chatty-backup.service --since today` and `docker compose ps`. Configure external monitoring and off-host backups separately.
