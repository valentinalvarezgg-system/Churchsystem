#!/bin/bash
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
exec "$DIR/runtime/node/darwin/bin/node" "$DIR/app/backend/launcher.mjs"
