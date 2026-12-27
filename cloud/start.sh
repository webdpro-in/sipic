#!/bin/sh
# Closes the way to private networks before anything runs, then gives up all special rights.
set -e
block() { iptables -A OUTPUT -d "$1" -j REJECT; }
iptables -F OUTPUT
iptables -A OUTPUT -o lo -j ACCEPT
iptables -A OUTPUT -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT
if [ -n "$SIPIC_BROWSER" ]; then iptables -A OUTPUT -d "$(getent ahostsv4 "$SIPIC_BROWSER" | awk 'NR==1{print $1}')" -p tcp --dport 9222 -j ACCEPT; fi
for n in 0.0.0.0/8 10.0.0.0/8 100.64.0.0/10 169.254.0.0/16 172.16.0.0/12 192.168.0.0/16 224.0.0.0/3; do block "$n"; done
if ip6tables -L OUTPUT >/dev/null 2>&1; then ip6tables -F OUTPUT; ip6tables -A OUTPUT -o lo -j ACCEPT; ip6tables -A OUTPUT -j REJECT; fi
[ -d /data ] && chown node:node /data
exec setpriv --reuid=node --regid=node --init-groups --bounding-set=-all --inh-caps=-all --no-new-privs env HOME=/home/node "$@"
