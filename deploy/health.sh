#!/bin/bash
set -euo pipefail
host=${CHATTY_DOMAIN:?Missing CHATTY_DOMAIN}
# Recover an unhealthy process, never restart an unrelated service on a TLS error.
id=$(docker compose ps -q relay)
test -n "$id"
if [ "$(docker inspect -f '{{.State.Health.Status}}' "$id")" = unhealthy ]; then
  echo 'Relay unhealthy. Restarting just the Chatty relay.' >&2
  docker compose restart --no-deps relay
fi
response=$(curl --noproxy '*' --silent --show-error --fail --max-time 10 --retry 2 --retry-connrefused \
  --resolve "$host:443:127.0.0.1" "https://$host/health")
test "$response" = '{"ok":true}'
used=$(df -P /opt/chatty | awk 'NR==2 {gsub(/%/,"",$5);print $5}')
if ((used >= 85)); then
  echo "Disk usage at $used%" >&2
  exit 1
fi
