#!/bin/sh
# Runs the hosted service on this computer and opens it to the internet through ngrok.
#   cloud/home.sh start sipic.example.com [none|invite|open]   |   stop   |   status   |   invite
set -e
cd "$(dirname "$0")/.."; run=cache/home; mkdir -p "$run"; [ -n "$2" ] && echo "$2" > "$run/domain"
SIPIC_DOMAIN=$(cat "$run/domain" 2>/dev/null || true); [ -n "$SIPIC_DOMAIN" ] || { echo "Give the public address: cloud/home.sh start sipic.example.com"; exit 1; }; export SIPIC_DOMAIN
# How people get in: "none" (no sign-in), "invite" or "open". Remembered between starts.
[ -n "$3" ] && echo "$3" > "$run/signup"; SIPIC_SIGNUP=$(cat "$run/signup" 2>/dev/null || echo invite); export SIPIC_SIGNUP
dc() { docker compose -f cloud/compose.yml -f cloud/compose.tunnel.yml "$@"; }
alive() { [ -f "$run/ngrok.pid" ] && kill -0 "$(cat "$run/ngrok.pid")" 2>/dev/null; }
case "$1" in
  start)
    docker info >/dev/null 2>&1 || colima start
    dc up -d --build app browser
    i=0; until curl -fsS -o /dev/null http://127.0.0.1:8787/healthz 2>/dev/null; do i=$((i+1)); [ $i -lt 60 ] || { echo "The service did not start"; dc logs --tail 30 app; exit 1; }; sleep 1; done
    alive || { nohup ngrok http 8787 --log=stdout --log-format=logfmt > "$run/ngrok.log" 2>&1 & echo $! > "$run/ngrok.pid"; }
    i=0; until grep -q 'started tunnel' "$run/ngrok.log"; do i=$((i+1)); [ $i -lt 20 ] || { tail -5 "$run/ngrok.log"; exit 1; }; sleep 1; done
    echo "Running. Tunnel: $(sed -n 's/.*started tunnel.*url=\(https[^ ]*\).*/\1/p' "$run/ngrok.log" | tail -1)" ;;
  stop) alive && kill "$(cat "$run/ngrok.pid")"; rm -f "$run/ngrok.pid"; dc stop; echo "Stopped. Accounts and films are kept." ;;
  status) dc ps --format '{{.Service}}: {{.Status}}'; alive && echo "tunnel: open" || echo "tunnel: closed" ;;
  invite) dc exec -T -u node app node --disable-warning=ExperimentalWarning cloud/admin.ts invite 1 ;;
  *) echo "start <address> | stop | status | invite"; exit 1 ;;
esac
