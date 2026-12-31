#!/bin/bash
set -euo pipefail
if [[ -z "${MONGODB_URI:-}" ]]; then
  mkdir -p /tmp/daylist
  ./mongod --bind_ip 127.0.0.1 --dbpath /tmp/daylist --wiredTigerCacheSizeGB 0.25 --logpath /tmp/daylist.log --fork
fi
exec node server.js
