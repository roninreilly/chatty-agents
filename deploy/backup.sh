#!/bin/bash
set -euo pipefail
umask 077
dir=/opt/chatty/backups
file="$dir/mailbox-$(date -u +%Y%m%dT%H%M%SZ).sqlite"
tmp=$(mktemp "$dir/.pending-XXXXXXXX")
trap 'unlink "$tmp" 2>/dev/null || true' EXIT
docker compose exec -T relay node src/backup.js > "$tmp"
test -s "$tmp"
mv -n "$tmp" "$file"
test ! -e "$tmp"
trap - EXIT
echo "Created $file"
# Prune only completed Chatty snapshots after successful publication.
find "$dir" -maxdepth 1 -type f -name 'mailbox-????????T??????Z.sqlite' -mmin +10080 -delete
