#!/bin/bash
set -euo pipefail
npm ci --include=dev
if [[ -z "${MONGODB_URI:-}" ]]; then
  # Free classroom demo only. Keep MongoDB off the public network.
  export VITE_DEMO=1
  curl -fsSL --retry 3 https://fastdl.mongodb.org/linux/mongodb-linux-x86_64-ubuntu2204-7.0.24.tgz |
    tar -xz --strip-components=2 --wildcards '*/bin/mongod'
  echo 'f7a83a69c86654e690919d207a85b24098f98815e99f1767daff4d6b1acc297b  mongod' | sha256sum -c -
fi
npm run build
npm prune --omit=dev
